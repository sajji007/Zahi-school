// Lets the school app (and only it) save backup files to this laptop.
const { contextBridge, ipcRenderer } = require('electron');
if (/^https:\/\/(([a-z0-9-]+\.)?zahi\.pk|zahi-school\.sajji007\.workers\.dev)$/i.test(location.origin)) {
  contextBridge.exposeInMainWorld('zahiDesktop', {
    saveBackup: (name, text) => ipcRenderer.invoke('save-backup', String(name), String(text)),
    onBackupNow: cb => ipcRenderer.on('backup-now', () => cb()),
    netTest: () => ipcRenderer.invoke('net-test'),
  });
}
