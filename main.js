const {
  app,
  BrowserWindow,
  globalShortcut,
  ipcMain,
  Menu,
  Tray,
  nativeImage,
} = require("electron");
const path = require("path");
const robot = require("robotjs");
const fs = require("fs");
const { exec } = require("child_process");
const util = require("util");
const execPromise = util.promisify(exec);
const { uIOhook, UiohookKey } = require("uiohook-napi");

/**
 * Main application class for Lexi speech-to-text
 */
class SpeechToTextApp {
  constructor() {
    this.mainWindow = null;
    this.tray = null;
    this.isListening = false;
    this.isControlPressed = false;
  }

  /**
   * Create the main application window
   */
  createWindow() {
    const iconPath = path.join(__dirname, "assets/icon.png");
    const windowOptions = {
      width: 330,
      height: 460,
      webPreferences: {
        nodeIntegration: false,
        contextIsolation: true,
        preload: path.join(__dirname, "preload.js"),
      },
      show: false,
      skipTaskbar: true,
      frame: false,
    };

    if (fs.existsSync(iconPath)) {
      windowOptions.icon = iconPath;
    }

    this.mainWindow = new BrowserWindow(windowOptions);

    this.mainWindow.loadFile("src/index.html");

    this.mainWindow.on("close", (event) => {
      if (!app.isQuitting) {
        event.preventDefault();
        this.mainWindow.hide();
      }
    });

    this.mainWindow.once("ready-to-show", () => {
      this.mainWindow.show();
    });
  }

  /**
   * Create system tray icon and menu
   */
  createTray() {
    const iconPath = path.join(__dirname, "assets/icon.png");
    const trayIcon = fs.existsSync(iconPath)
      ? nativeImage.createFromPath(iconPath)
      : nativeImage.createEmpty();
    this.tray = new Tray(trayIcon);

    const contextMenu = Menu.buildFromTemplate([
      {
        label: "Show App",
        click: () => {
          this.mainWindow.show();
        },
      },
      {
        label: "Toggle Listening (F9)",
        click: () => {
          this.toggleListening();
        },
      },
      {
        type: "separator",
      },
      {
        label: "Quit",
        click: () => {
          app.isQuitting = true;
          app.quit();
        },
      },
    ]);

    this.tray.setContextMenu(contextMenu);
    this.tray.setToolTip("Speech to Text App");

    this.tray.on("click", () => {
      this.mainWindow.isVisible()
        ? this.mainWindow.hide()
        : this.mainWindow.show();
    });
  }

  /**
   * Register global keyboard shortcuts
   */
  registerGlobalShortcuts() {
    globalShortcut.register("F9", () => this.toggleListening());
    globalShortcut.register("F10", () => {
      this.mainWindow.isVisible()
        ? this.mainWindow.hide()
        : this.mainWindow.show();
    });
  }

  /**
   * Setup Control key press-and-hold listener
   */
  setupControlKeyListener() {
    uIOhook.on('keydown', (event) => {
      // Check if left or right Control key is pressed
      if (event.keycode === UiohookKey.CtrlRight) {
        if (!this.isControlPressed) {
          this.isControlPressed = true;
          this.mainWindow.webContents.send("control-key-pressed");
        }
      }
    });

    uIOhook.on('keyup', (event) => {
      // Check if left or right Control key is released
      if (event.keycode === UiohookKey.CtrlRight) {
        if (this.isControlPressed) {
          this.isControlPressed = false;
          this.mainWindow.webContents.send("control-key-released");
        }
      }
    });

    // Start the hook
    uIOhook.start();
  }

  /**
   * Toggle recording state and notify renderer process
   */
  toggleListening() {
    this.isListening = !this.isListening;
    this.mainWindow.webContents.send("toggle-listening", this.isListening);
  }

  /**
   * Types text using AppleScript System Events
   * @param {string} text - The text to type
   * @returns {Promise<boolean>} - Success status
   */
  async typeTextWithAppleScript(text) {
    const escapedText = text
      .replace(/\\/g, '\\\\')
      .replace(/"/g, '\\"')
      .replace(/\n/g, '\\n')
      .replace(/\r/g, '\\r');

    const script = `tell application "System Events" to keystroke "${escapedText}"`;

    try {
      await execPromise(`osascript -e '${script.replace(/'/g, "'\\''")}'`);
      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * Sets up IPC handlers for communication between main and renderer processes
   */
  setupIPC() {
    ipcMain.handle("type-text", async (_, text) => {
      try {
        // this.mainWindow.hide();

        // Allow time for system to refocus previous application
        await new Promise(resolve => setTimeout(resolve, 500));

        // Try AppleScript first (more reliable on macOS)
        const appleScriptSuccess = await this.typeTextWithAppleScript(text);
        if (appleScriptSuccess) {
          return { success: true };
        }

        // Fallback to robotjs
        robot.setKeyboardDelay(2);
        robot.typeString(text);
        return { success: true };
      } catch (error) {
        return { success: false, error: error.message };
      }
    });
  }

  /**
   * Initialize the application
   */
  async initialize() {
    await app.whenReady();

    this.createWindow();
    this.createTray();
    this.registerGlobalShortcuts();
    this.setupControlKeyListener();
    this.setupIPC();

    app.on("before-quit", () => {
      app.isQuitting = true;
    });

    app.on("window-all-closed", () => {
      // Don't quit on macOS unless explicitly quitting
      if (process.platform !== "darwin" || app.isQuitting) {
        app.quit();
      }
    });

    app.on("activate", () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        this.createWindow();
      }
    });

    app.on("will-quit", () => {
      globalShortcut.unregisterAll();
      uIOhook.stop();
    });
  }
}

const speechApp = new SpeechToTextApp();
speechApp.initialize();
