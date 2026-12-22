// Zahi School (LAN) — the school's own computer. This program IS the server: the school's data is
// kept on this computer, and the phones of teachers and office staff connect to it over the school
// WiFi. No internet is needed. Printing uses this computer's printers.
const { app, BrowserWindow, Menu, shell, dialog, ipcMain, clipboard, nativeImage } = require('electron');
const path = require('path');
const fs = require('fs');
const { startServer } = require('./server/server');
const zlib = require('zlib');
const crypto = require('crypto');
const { createLicense, PUBLIC_KEY } = require('./license');

// ---- small update files (.zsu): the program is installed once; later updates replace only the
// school app files and the server logic, kept in the user's data folder. They are signed by
// Zahi Apps, so only genuine updates can be installed. ----
const updDir = () => path.join(app.getPath('userData'), 'update');
const verNum = v => String(v || '0').split('.').map(n => parseInt(n, 10) || 0);
const verCmp = (a, b) => { const x = verNum(a), y = verNum(b); for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d; } return 0; };
function activeUpdate() {
  try {
    const m = JSON.parse(fs.readFileSync(path.join(updDir(), 'manifest.json'), 'utf8'));
    if (verCmp(m.v, app.getVersion()) > 0 && fs.existsSync(path.join(updDir(), 'files'))) return m;
  } catch {}
  return null;
}
const currentVersion = () => (activeUpdate() || { v: app.getVersion() }).v;
function readUpdate(file) {
  const box = JSON.parse(fs.readFileSync(file, 'utf8'));
  const payload = Buffer.from(box.p, 'base64');
  if (!crypto.verify(null, payload, PUBLIC_KEY, Buffer.from(box.s, 'base64'))) throw new Error('یہ فائل زاہی ایپس کی اصل اپڈیٹ نہیں');
  const d = JSON.parse(zlib.gunzipSync(payload).toString('utf8'));
  if (d.app !== 'zahi-school-lan') throw new Error('یہ فائل Zahi School LAN کی نہیں');
  return d;
}
function installUpdate(file) {
  const d = readUpdate(file);
  if (verCmp(d.v, currentVersion()) <= 0) throw new Error(`یہ ورژن (${d.v}) پہلے سے لگا ہے یا پرانا ہے — موجودہ ورژن ${currentVersion()}`);
  if (d.min && verCmp(app.getVersion(), d.min) < 0) throw new Error(`اس اپڈیٹ کے لیے پہلے پورا پروگرام ${d.min} انسٹال کریں`);
  const tmp = updDir() + '.new';
  fs.rmSync(tmp, { recursive: true, force: true });
  for (const [rel, b64] of Object.entries(d.files)) {
    if (!/^(www|server)\/[A-Za-z0-9._\/-]+$/.test(rel) || rel.includes('..')) throw new Error('غلط فائل: ' + rel);
    const out = path.join(tmp, 'files', rel);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, Buffer.from(b64, 'base64'));
  }
  fs.writeFileSync(path.join(tmp, 'manifest.json'), JSON.stringify({ v: d.v, notes: d.notes || '', at: new Date().toISOString() }));
  if (srv) srv.db.save();
  dbBackup(true);
  fs.rmSync(updDir() + '.old', { recursive: true, force: true });
  if (fs.existsSync(updDir())) fs.renameSync(updDir(), updDir() + '.old');
  fs.renameSync(tmp, updDir());
  return d;
}
async function pickUpdate() {
  const r = await dialog.showOpenDialog(win, { title: 'اپڈیٹ فائل چنیں', filters: [{ name: 'Zahi School Update', extensions: ['zsu'] }], properties: ['openFile'] });
  if (r.canceled || !r.filePaths[0]) return;
  try {
    const d = installUpdate(r.filePaths[0]);
    await dialog.showMessageBox(win, { type: 'info', message: `اپڈیٹ ${d.v} لگ گئی`, detail: (d.notes ? d.notes + '\n\n' : '') + 'پروگرام دوبارہ کھل رہا ہے۔ آپ کا ڈیٹا اور لائسنس محفوظ ہیں۔' });
    app.isQuitting = true; saveNow(); app.relaunch(); app.exit(0);
  } catch (e) { dialog.showMessageBox(win, { type: 'error', message: 'اپڈیٹ نہیں لگ سکی', detail: e.message }); }
}

const PORT = 8787;
const ORIGIN = `http://127.0.0.1:${PORT}`;
let win, srv, lic;

if (!app.requestSingleInstanceLock()) { app.quit(); }
app.on('second-instance', (e, argv) => { const z = argv.find(a => /\.zsu$/i.test(a)); if (z && win) { try { const d = installUpdate(z); dialog.showMessageBoxSync(win, { message: `اپڈیٹ ${d.v} لگ گئی`, detail: 'پروگرام دوبارہ کھل رہا ہے۔' }); app.isQuitting = true; saveNow(); app.relaunch(); app.exit(0); } catch (er) { dialog.showMessageBox(win, { type: 'error', message: 'اپڈیٹ نہیں لگ سکی', detail: er.message }); } return; } if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });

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
  // Windows shutting down / signing out: no question, just save
  win.on('query-session-end', () => { app.isQuitting = true; saveNow(); });
  win.on('session-end', () => { app.isQuitting = true; saveNow(); });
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
      { label: 'اپڈیٹ لگائیں (فائل سے)…', accelerator: 'Ctrl+U', click: () => pickUpdate() },
      { label: 'ورژن', click: () => dialog.showMessageBox(win, { message: 'Zahi School LAN', detail: `ورژن ${currentVersion()}\nپروگرام ${app.getVersion()}\nمشین کوڈ ${lic.code}` }) },
      { type: 'separator' },
      { label: 'بند کریں', click: () => app.quit() },
    ] },
    { label: 'View', submenu: [{ role: 'zoomIn' }, { role: 'zoomOut' }, { role: 'resetZoom' }, { role: 'togglefullscreen' }] },
  ]));
}

app.whenReady().then(async () => {
  lic = createLicense(path.join(app.getPath('userData'), 'license.json'));
  // started by double-clicking an update file (.zsu)
  const z0 = process.argv.slice(1).find(x => /\.zsu$/i.test(x));
  if (z0) {
    try { const d = installUpdate(z0); dialog.showMessageBoxSync({ type: 'info', title: 'Zahi School', message: `اپڈیٹ ${d.v} لگ گئی`, detail: (d.notes ? d.notes + '\n\n' : '') + 'آپ کا ڈیٹا اور لائسنس محفوظ ہیں۔' }); }
    catch (e) { dialog.showMessageBoxSync({ type: 'error', title: 'Zahi School', message: 'اپڈیٹ نہیں لگ سکی', detail: e.message }); }
    app.relaunch({ args: process.argv.slice(1).filter(x => !/\.zsu$/i.test(x)) }); app.exit(0); return;
  }
  try {
    const up = activeUpdate(), uf = p => path.join(updDir(), 'files', p);
    const wwwDirs = up && fs.existsSync(uf('www')) ? [uf('www'), path.join(__dirname, 'www')] : [path.join(__dirname, 'www')];
    const workerFile = up && fs.existsSync(uf('server/worker.cjs')) ? uf('server/worker.cjs') : path.join(__dirname, 'server', 'worker.cjs');
    srv = await startServer({ dataDir: dataDir(), wwwDirs, workerFile, version: currentVersion(), port: PORT, wasmFile: path.join(__dirname, 'server', 'sql-wasm.wasm'), license: () => lic.status() });
  } catch (e) {
    dialog.showErrorBox('Zahi School', e.code === 'EADDRINUSE' ? 'Zahi School پہلے سے کھلا ہے (یا پورٹ 8787 کوئی اور پروگرام استعمال کر رہا ہے)۔' : 'سرور شروع نہیں ہو سکا: ' + e.message);
    app.quit(); return;
  }
  menu(); open();
  dbBackup(); setInterval(() => dbBackup(), 6 * 3600 * 1000);
});
app.on('before-quit', () => { app.isQuitting = true; try { srv && srv.close(); } catch {} });
// write the database to disk now (before a restart, Windows shutdown or sign-out)
function saveNow() { try { srv && srv.db && srv.db.save(); } catch {} }
process.on('exit', saveNow);
app.on('window-all-closed', () => app.quit());
