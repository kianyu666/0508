const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  flashFrame: () => {
    ipcRenderer.send('flash-frame');
  }
});
