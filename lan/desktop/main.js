// Zahi School (LAN) — the school's own computer. This program IS the server: the school's data is
// kept on this computer, and the phones of teachers and office staff connect to it over the school
// WiFi. No internet is needed. Printing uses this computer's printers.
const { app, BrowserWindow, Menu, shell, dialog, ipcMain, clipboard, nativeImage } = require('electron');
const path = require('path');
const fs = require('fs');
const { startServer } = require('./server/server');
const { createLicense } = require('./license');

const PORT = 8787;
const ORIGIN = `http://127.0.0.1:${PORT}`;
let win, srv, lic;

if (!app.requestSingleInstanceLock()) { app.quit(); }
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });

const dataDir = () => path.join(app.getPath('userData'), 'data');
const backupDir = () => path.join(app.getPath('documents'), 'Zahi School Backup');

// Whole database copied once a day to Documents\Zahi School Backup (last 30 kept).
function dbBackup(force) {
  try {
    const src = path.join(dataDir(), 'zahi-school.db');
    if (!fs.existsSync(src)) return null;
    if (srv) srv.db.save();
    fs.mkdirSync(backupDir(), { recursive: true });
    const day = new Date().toLocaleDateString('en-CA');
    const dst = path.join(backupDir(), `zahi-school-${day}.db`);
    if (!force && fs.existsSync(dst)) return dst;
    fs.copyFileSync(src, dst);
    const all = fs.readdirSync(backupDir()).filter(f => /^zahi-school-\d{4}-\d\d-\d\d\.db$/.test(f)).sort();
    all.slice(0, Math.max(0, all.length - 30)).forEach(f => { try { fs.unlinkSync(path.join(backupDir(), f)); } catch {} });
    return dst;
  } catch (e) { return null; }
}

const fromApp = e => { try { return new URL(e.senderFrame.url).origin === ORIGIN || e.senderFrame.url.startsWith('file:'); } catch { return false; } };
ipcMain.handle('save-backup', (e, name, text) => {
  if (!fromApp(e)) throw new Error('not allowed');
  JSON.parse(text);
  const safe = String(name).replace(/[^a-z0-9-]/gi, '').slice(0, 40) || 'school';
  const day = new Date().toLocaleDateString('en-CA');
  fs.mkdirSync(backupDir(), { recursive: true });
  const file = path.join(backupDir(), `${safe}-${day}.json`);
  fs.writeFileSync(file, text);
  const mine = fs.readdirSync(backupDir()).filter(f => f.startsWith(safe + '-') && f.endsWith('.json')).sort();
  mine.slice(0, Math.max(0, mine.length - 30)).forEach(f => { try { fs.unlinkSync(path.join(backupDir(), f)); } catch {} });
  return file;
});
ipcMain.handle('copy-image', (e, dataUrl) => { if (!fromApp(e)) throw new Error('not allowed'); clipboard.writeImage(nativeImage.createFromDataURL(String(dataUrl))); return true; });
ipcMain.handle('lic-status', () => lic.status());
ipcMain.handle('lic-activate', async (e, key) => {
  const r = lic.activate(key);
  if (r.ok && !r.expired) setTimeout(() => win && win.loadURL(ORIGIN + '/'), 600);
  return r;
});
ipcMain.handle('lic-copy', () => { clipboard.writeText(lic.code); return true; });
ipcMain.handle('open-app', () => { if (lic.status().ok) win.loadURL(ORIGIN + '/'); });

function showLicense() { win.loadFile(path.join(__dirname, 'license.html')); }

function open() {
  win = new BrowserWindow({
    width: 1280, height: 820, minWidth: 900, minHeight: 600, title: 'Zahi School',
    icon: path.join(__dirname, 'build', 'icon.png'), backgroundColor: '#F2F4F8', show: false,
    webPreferences: { contextIsolation: true, sandbox: true, spellcheck: false, preload: path.join(__dirname, 'preload.js') },
  });
  win.once('ready-to-show', () => { win.maximize(); win.show(); });
  // WhatsApp and other links open outside, in the browser / WhatsApp app.
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^(https?|whatsapp|mailto|tel):/i.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith(ORIGIN) && !url.startsWith('file:')) { e.preventDefault(); if (/^https?:/i.test(url)) shell.openExternal(url); } });
  // Closing the window stops the school server: warn, because phones then cannot connect.
  win.on('close', e => {
    if (app.isQuitting) return;
    const r = dialog.showMessageBoxSync(win, { type: 'question', buttons: ['ہاں، بند کریں', 'نہیں'], defaultId: 1, cancelId: 1, title: 'Zahi School',
      message: 'پروگرام بند کریں؟', detail: 'بند کرنے سے اسکول کے موبائل اس کمپیوٹر سے نہیں جڑ سکیں گے (وہ آف لائن چلتے رہیں گے)۔' });
    if (r !== 0) e.preventDefault(); else { app.isQuitting = true; dbBackup(); }
  });
  const st = lic.status();
  if (st.ok) win.loadURL(ORIGIN + '/'); else showLicense();
}

function menu() {
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: 'Zahi School', submenu: [
      { label: 'ہوم', accelerator: 'Ctrl+H', click: () => lic.status().ok ? win.loadURL(ORIGIN + '/') : showLicense() },
      { label: 'دوبارہ لوڈ', accelerator: 'F5', click: () => win.webContents.reload() },
      { label: 'پرنٹ', accelerator: 'Ctrl+P', click: () => win.webContents.print() },
      { type: 'separator' },
      { label: 'ابھی بیک اپ بنائیں', accelerator: 'Ctrl+B', click: () => { const f = dbBackup(true); win.webContents.send('backup-now'); dialog.showMessageBox(win, { message: f ? 'بیک اپ محفوظ ہو گیا' : 'بیک اپ نہیں بن سکا', detail: f || '' }); } },
      { label: 'بیک اپ فولڈر کھولیں', click: () => { fs.mkdirSync(backupDir(), { recursive: true }); shell.openPath(backupDir()); } },
      { label: 'لائسنس', click: () => showLicense() },
      { type: 'separator' },
      { label: 'بند کریں', click: () => app.quit() },
    ] },
    { label: 'View', submenu: [{ role: 'zoomIn' }, { role: 'zoomOut' }, { role: 'resetZoom' }, { role: 'togglefullscreen' }] },
  ]));
}

app.whenReady().then(async () => {
  lic = createLicense(path.join(app.getPath('userData'), 'license.json'));
  try {
    srv = await startServer({ dataDir: dataDir(), wwwDir: path.join(__dirname, 'www'), port: PORT, wasmFile: path.join(__dirname, 'server', 'sql-wasm.wasm'), license: () => lic.status() });
  } catch (e) {
    dialog.showErrorBox('Zahi School', e.code === 'EADDRINUSE' ? 'Zahi School پہلے سے کھلا ہے (یا پورٹ 8787 کوئی اور پروگرام استعمال کر رہا ہے)۔' : 'سرور شروع نہیں ہو سکا: ' + e.message);
    app.quit(); return;
  }
  menu(); open();
  dbBackup(); setInterval(() => dbBackup(), 6 * 3600 * 1000);
});
app.on('before-quit', () => { app.isQuitting = true; try { srv && srv.close(); } catch {} });
app.on('window-all-closed', () => app.quit());
