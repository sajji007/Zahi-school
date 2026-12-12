// Gives the school app (and only it) access to: backup files, copying a picture for WhatsApp, license.
const { contextBridge, ipcRenderer } = require('electron');
if (location.origin === 'http://127.0.0.1:8787') {
  contextBridge.exposeInMainWorld('zahiDesktop', {
    saveBackup: (name, text) => ipcRenderer.invoke('save-backup', String(name), String(text)),
    onBackupNow: cb => ipcRenderer.on('backup-now', () => cb()),
    copyImage: dataUrl => ipcRenderer.invoke('copy-image', String(dataUrl)),
  });
}
if (location.protocol === 'file:') {
  contextBridge.exposeInMainWorld('zahiLicense', {
    status: () => ipcRenderer.invoke('lic-status'),
    activate: key => ipcRenderer.invoke('lic-activate', String(key)),
    copyCode: () => ipcRenderer.invoke('lic-copy'),
    openApp: () => ipcRenderer.invoke('open-app'),
  });
}
