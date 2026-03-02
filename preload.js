const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('api', {
    // Tells the backend to open a folder or file dialog
    selectFolder: () => ipcRenderer.invoke('dialog:selectFolder'),
    selectFile: () => ipcRenderer.invoke('dialog:selectFile'),
    
    // Remote List Export
    exportLibrary: (path) => ipcRenderer.invoke('app:export-list', path),
    
    // Sync Functions
    syncLibraries: (myLib, friendLib, output) => ipcRenderer.invoke('app:sync', myLib, friendLib, output),
    syncRemote: (myLib, jsonPath, output) => ipcRenderer.invoke('app:sync-remote', myLib, jsonPath, output),
    
    // Listens for status updates from the backend
    onStatusUpdate: (callback) => ipcRenderer.on('sync-status', (event, message) => callback(message))
});