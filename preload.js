const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
    // Tells the backend to open a folder dialog
    selectFolder: () => ipcRenderer.invoke('dialog:selectFolder'),
    // Tells the backend to start syncing
    syncLibraries: (myLib, friendLib, output) => ipcRenderer.invoke('app:sync', myLib, friendLib, output),
    // Listens for status updates from the backend
    onStatusUpdate: (callback) => ipcRenderer.on('sync-status', (event, message) => callback(message))
});