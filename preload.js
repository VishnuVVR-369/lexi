const { contextBridge, ipcRenderer } = require("electron");

/**
 * Expose safe IPC methods to the renderer process
 */
contextBridge.exposeInMainWorld("electronAPI", {
  /**
   * Listen for toggle listening events from main process
   * @param {Function} callback - Callback function to handle toggle events
   */
  onToggleListening: (callback) => {
    ipcRenderer.on("toggle-listening", callback);
  },

  /**
   * Listen for Control key pressed events from main process
   * @param {Function} callback - Callback function to handle Control key press
   */
  onControlKeyPressed: (callback) => {
    ipcRenderer.on("control-key-pressed", callback);
  },

  /**
   * Listen for Control key released events from main process
   * @param {Function} callback - Callback function to handle Control key release
   */
  onControlKeyReleased: (callback) => {
    ipcRenderer.on("control-key-released", callback);
  },

  /**
   * Request to type text at cursor position
   * @param {string} text - The text to type
   * @returns {Promise<{success: boolean}>}
   */
  typeText: (text) => {
    return ipcRenderer.invoke("type-text", text);
  },
});
