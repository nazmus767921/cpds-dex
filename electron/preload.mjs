import { contextBridge, ipcRenderer } from "electron";

contextBridge.exposeInMainWorld("cpdsDesktop", {
  isElectron: true,
  platform: process.platform,

  // File System & Shell
  openPath: (filePath) => ipcRenderer.invoke("desktop:open-path", filePath),
  showItemInFolder: (filePath) =>
    ipcRenderer.invoke("desktop:show-in-folder", filePath),

  // Native Dialogs
  showSaveDialog: (options) =>
    ipcRenderer.invoke("desktop:save-dialog", options),
  showOpenDialog: (options) =>
    ipcRenderer.invoke("desktop:open-dialog", options),

  // OS Notification
  showNotification: (payload) => ipcRenderer.invoke("desktop:notify", payload),

  // App lifecycle
  quitApp: () => ipcRenderer.invoke("desktop:quit"),

  // Taskbar Progress (0 to 1, or -1 to clear)
  setProgressBar: (progress) =>
    ipcRenderer.invoke("desktop:progress", progress),

  // Auto-updater
  getUpdateState: () => ipcRenderer.invoke("desktop:update-get-state"),
  checkForUpdates: () => ipcRenderer.invoke("desktop:update-check"),
  downloadUpdate: () => ipcRenderer.invoke("desktop:update-download"),
  installUpdate: () => ipcRenderer.invoke("desktop:update-install"),
  onUpdateState: (callback) => {
    const handler = (_event, state) => callback(state);
    ipcRenderer.on("desktop:update-state", handler);
    return () => ipcRenderer.removeListener("desktop:update-state", handler);
  },

  // Listeners from Main process
  onDownloadCompleted: (callback) => {
    const handler = (_event, data) => callback(data);
    ipcRenderer.on("desktop:download-completed", handler);
    return () =>
      ipcRenderer.removeListener("desktop:download-completed", handler);
  },
  onSearchQuery: (callback) => {
    const handler = (_event, query) => callback(query);
    ipcRenderer.on("desktop:search-query", handler);
    return () => ipcRenderer.removeListener("desktop:search-query", handler);
  },
  onNavigate: (callback) => {
    const handler = (_event, route) => callback(route);
    ipcRenderer.on("desktop:navigate", handler);
    return () => ipcRenderer.removeListener("desktop:navigate", handler);
  },
});
