/**
 * Main renderer class for speech-to-text functionality
 */
class SpeechToTextRenderer {
  constructor() {
    // Recording state
    this.isListening = false;
    this.mediaRecorder = null;
    this.audioChunks = [];
    this.apiKey = "OPENAI_API_KEY"; // Replace it with your OpenAI API key

    // UI state
    this.mode = "idle"; // idle | recording | processing
    this.logs = []; // {text, ts: Date}
    this.MAX_LOG = 40;

    this.initializeElements();
    this.setupEventListeners();
    this.renderLog();
  }

  /**
   * Initialize DOM element references
   */
  initializeElements() {
    // New elements
    this.app = document.getElementById("app");
    this.miniBadge = document.getElementById("miniBadge");
    this.overlay = document.getElementById("overlay");
    this.toggleSizeBtn = document.getElementById("toggleSize");
    this.clearBtn = document.getElementById("clearBtn");
    this.micBtn = document.getElementById("micBtn");
    this.wave = document.getElementById("wave");
    // this.statusText = document.getElementById("statusText");
    this.logEl = document.getElementById("log");
  }

  /**
   * Setup event listeners for UI and IPC
   */
  setupEventListeners() {
    // Mini/Expanded toggle
    this.toggleSizeBtn.addEventListener("click", () => this.toggleSize());
    this.miniBadge.addEventListener("click", () => this.toggleSize());

    // Keyboard shortcut 'm' for toggle
    document.addEventListener("keydown", (e) => {
      if (e.key.toLowerCase() === "m") {
        this.toggleSize();
      }
    });

    // Clear button
    this.clearBtn.addEventListener("click", () => this.clearLogs());
    document.addEventListener("keydown", (e) => {
      if (e.key.toLowerCase() === "l") {
        this.clearLogs();
      }
    });

    // Mic button
    this.micBtn.addEventListener("click", () => {
      if (this.mode === "idle") {
        this.startListening();
      } else if (this.mode === "recording") {
        this.stopListening();
      }
    });

    // Log actions (copy)
    this.logEl.addEventListener("click", (e) => this.handleLogActions(e));

    // Electron IPC listeners (preserve existing functionality)
    window.electronAPI.onToggleListening((_, isListening) => {
      if (isListening !== this.isListening) {
        this.toggleListening();
      }
    });

    window.electronAPI.onControlKeyPressed(() => {
      if (!this.isListening) {
        this.startListening();
      }
    });

    window.electronAPI.onControlKeyReleased(() => {
      if (this.isListening) {
        this.stopListening();
      }
    });
  }

  /**
   * Toggle between mini and expanded view
   */
  toggleSize() {
    const isMini = this.app.classList.toggle("mini");
    this.app.classList.toggle("expanded", !isMini);
  }

  /**
   * Set UI mode (idle, recording, processing)
   * @param {string} m - Mode to set
   */
  setMode(m) {
    this.mode = m;
    this.micBtn.className = m;
    // this.statusText.textContent =
    //   m === "idle" ? "Idle" : m === "recording" ? "Recording…" : "Processing…";
    this.wave.style.opacity = m === "recording" ? "1" : "0";
  }

  /**
   * Toggle between recording and idle states (for F9 hotkey)
   */
  async toggleListening() {
    if (this.isListening) {
      this.stopListening();
    } else {
      this.startListening();
    }
  }

  /**
   * Start recording audio from microphone
   */
  async startListening() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

      this.mediaRecorder = new MediaRecorder(stream);
      this.audioChunks = [];

      this.mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          this.audioChunks.push(event.data);
        }
      };

      this.mediaRecorder.onstop = () => {
        this.processAudio();
        stream.getTracks().forEach((track) => track.stop());
      };

      this.mediaRecorder.start();
      this.isListening = true;
      this.setMode("recording");
    } catch (error) {
      this.pushTranscript("Error: Failed to access microphone");
      this.setMode("idle");
    }
  }

  /**
   * Stop recording audio
   */
  stopListening() {
    if (this.mediaRecorder && this.mediaRecorder.state === "recording") {
      this.mediaRecorder.stop();
    }
    this.isListening = false;
  }

  /**
   * Process recorded audio and transcribe it
   */
  async processAudio() {
    if (this.audioChunks.length === 0) {
      this.setMode("idle");
      return;
    }

    this.setMode("processing");

    try {
      const audioBlob = new Blob(this.audioChunks, { type: "audio/webm" });
      const text = await this.transcribeAudio(audioBlob);

      if (text.trim()) {
        this.pushTranscript(text);
        this.setMode("idle");
        await this.typeText(text);
      } else {
        this.setMode("idle");
      }
    } catch (error) {
      console.error(error);
      this.pushTranscript("Error: Transcription failed");
      this.setMode("idle");
    }
  }

  /**
   * Transcribe audio using OpenAI Whisper API
   * @param {Blob} audioBlob - The audio data to transcribe
   * @returns {Promise<string>} - The transcribed text
   */
  async transcribeAudio(audioBlob) {
    const formData = new FormData();
    formData.append("file", audioBlob, "audio.webm");
    formData.append("model", "whisper-1");
    formData.append("language", "en");

    const response = await fetch("https://api.openai.com/v1/audio/transcriptions", {
      method: "POST",
      headers: { Authorization: `Bearer ${this.apiKey}` },
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error?.message || "Transcription failed");
    }

    const result = await response.json();
    return result.text;
  }

  /**
   * Type the transcribed text at cursor position
   * @param {string} text - The text to type
   */
  async typeText(text) {
    try {
      const result = await window.electronAPI.typeText(text);
      if (!result.success) {
        throw new Error(result.error);
      }
    } catch (error) {
      // Silent error - already handled by main process
    }
  }

  /**
   * Push transcript to log
   * @param {string} text - The transcribed text
   */
  pushTranscript(text) {
    this.logs.unshift({ text, ts: new Date() });
    if (this.logs.length > this.MAX_LOG) this.logs.pop();
    this.renderLog();
    this.showOverlay(text);
  }

  /**
   * Render log
   */
  renderLog() {
    const html = this.logs
      .map((m, idx) => `
        <div class="msg" data-idx="${idx}">
          <div class="msg-text">${m.text}</div>
          <div class="row-actions">
            <button class="act-btn" data-act="copy" title="Copy">⎘</button>
          </div>
        </div>`
      )
      .join("");
    this.logEl.innerHTML = html;
  }

  /**
   * Handle log action buttons (copy)
   * @param {Event} e - Click event
   */
  handleLogActions(e) {
    const btn = e.target.closest(".act-btn");
    if (!btn) return;

    const row = e.target.closest(".msg");
    const idx = +row.dataset.idx;
    const act = btn.dataset.act;

    if (act === "copy") {
      navigator.clipboard.writeText(this.logs[idx].text);
      this.showOverlay("Copied to clipboard");
    }
  }

  /**
   * Show overlay notification
   * @param {string} msg - Message to display
   */
  showOverlay(msg) {
    this.overlay.textContent = msg;
    this.overlay.classList.add("show");
    setTimeout(() => this.overlay.classList.remove("show"), 5000);
  }

  /**
   * Clear all logs
   */
  clearLogs() {
    this.logs = [];
    this.renderLog();
  }
}

document.addEventListener("DOMContentLoaded", () => {
  new SpeechToTextRenderer();
});
