// Zahi School desktop: opens the online system in its own window (no browser bar).
// Same data as the mobile app and website. Printing (receipts, challans, result cards) uses Windows printers.
const { app, BrowserWindow, Menu, shell, dialog, ipcMain, session, net } = require('electron');
const path = require('path');
const fs = require('fs');

const DEFAULT_URL = 'https://school.zahi.pk';
const cfgFile = () => path.join(app.getPath('userData'), 'config.json');
const loadCfg = () => { try { return JSON.parse(fs.readFileSync(cfgFile(), 'utf8')); } catch { return {}; } };
const saveCfg = c => { try { fs.writeFileSync(cfgFile(), JSON.stringify(c)); } catch {} };
const homeUrl = () => loadCfg().url || DEFAULT_URL;
const BACKUP_URL = 'https://zahi-school.sajji007.workers.dev';
const ALLOWED = /^https:\/\/(([a-z0-9-]+\.)?zahi\.pk|zahi-school\.sajji007\.workers\.dev)(\/|$)/i;
// Some internet lines block zahi.pk now and then. The program then uses the same server through its
// second address (workers.dev). Same data, same logins; only the address differs.
async function probe(base, tries = 1, ms = 3000) {
  for (let i = 0; i < tries; i++) {
    try { const r = await Promise.race([net.fetch(base + '/version.json?p=' + Date.now(), { cache: 'no-store' }), new Promise((_, j) => setTimeout(() => j(new Error('timeout')), ms))]); if (r.ok) return true; } catch {}
  }
  return false;
}
// Fast start: the address that worked last time is tried first (2.5 s). Otherwise all addresses are
// tried at the same time and the first to answer wins. After 3 s the app opens anyway from the
// copy saved on the laptop (offline mode), so the window never waits long.
async function pickServer() {
  const c = loadCfg(), main = homeUrl(), last = c.last && ALLOWED.test(c.last) ? c.last : null;
  if (last && await probe(last, 1, 2500)) return last;
  const cands = [...new Set([main, BACKUP_URL])];
  const won = await new Promise(res => {
    let left = cands.length; const t = setTimeout(() => res(null), 3000);
    cands.forEach(u => probe(u, 1, 3000).then(ok => { if (ok) { clearTimeout(t); res(u); } else if (--left === 0) { clearTimeout(t); res(null); } }));
  });
  if (won) { saveCfg({ ...loadCfg(), last: won }); return won; }
  return last || main;
}
let current = null;

let win;
// Some internet lines cut connections by looking at the site name (school.zahi.pk) in the request.
// Like Chrome, use encrypted DNS + Encrypted Client Hello so the site name is hidden from the line.
app.commandLine.appendSwitch('enable-features', 'EncryptedClientHello,UseDnsHttpsSvcb');
let failCount = 0;

// Connection test (Help menu / tapping the orange "offline" bar): shows exactly what fails, e.g.
// ERR_NAME_NOT_RESOLVED (DNS), ERR_CERT_... (antivirus/clock), ERR_CONNECTION_RESET (blocked by a firewall/ISP).
async function netTest() {
  const urls = ['https://school.zahi.pk/version.json', BACKUP_URL + '/version.json', 'https://apex.zahi.pk/version.json', 'https://zahi.pk/', 'https://www.google.com/generate_204', 'https://www.cloudflare.com/cdn-cgi/trace'];
  const out = [`Zahi School ${app.getVersion()} · ${new Date().toLocaleString()} · using ${current || '-'}`];
  for (const u of urls) {
    const t = Date.now();
    try { const r = await Promise.race([net.fetch(u + (u.includes('?') ? '&' : '?') + 't=' + t, { cache: 'no-store' }), new Promise((_, j) => setTimeout(() => j(new Error('timeout 10s')), 10000))]); out.push(`OK ${r.status} ${Date.now() - t}ms  ${u}`); }
    catch (e) { out.push(`FAIL ${e.message}  ${u}`); }
  }
  try { const p = await session.defaultSession.resolveProxy('https://school.zahi.pk'); out.push('proxy: ' + p); } catch {}
  return out.join('\n');
}
ipcMain.handle('net-test', () => netTest());

// Daily backups: Documents\Zahi School Backup\<school>-YYYY-MM-DD.json, last 30 days kept per school.
const backupDir = () => path.join(app.getPath('documents'), 'Zahi School Backup');
ipcMain.handle('save-backup', (e, name, text) => {
  if (!ALLOWED.test(e.senderFrame.url)) throw new Error('not allowed');
  JSON.parse(text);
  const safe = name.replace(/[^a-z0-9-]/gi, '').slice(0, 40) || 'school';
  const day = new Date().toLocaleDateString('en-CA');
  fs.mkdirSync(backupDir(), { recursive: true });
  const file = path.join(backupDir(), `${safe}-${day}.json`);
  fs.writeFileSync(file, text);
  const mine = fs.readdirSync(backupDir()).filter(f => f.startsWith(safe + '-') && f.endsWith('.json')).sort();
  mine.slice(0, Math.max(0, mine.length - 30)).forEach(f => { try { fs.unlinkSync(path.join(backupDir(), f)); } catch {} });
  return file;
});
function open() {
  win = new BrowserWindow({
    width: 1280, height: 820, minWidth: 900, minHeight: 600, title: 'Zahi School',
    icon: path.join(__dirname, 'build', 'icon.png'), backgroundColor: '#F2F4F8', show: false,
    webPreferences: { contextIsolation: true, sandbox: true, spellcheck: false, preload: path.join(__dirname, 'preload.js') },
  });
  win.once('ready-to-show', () => { if (!win.isVisible()) { win.maximize(); win.show(); } });
  setTimeout(() => { if (!win.isVisible()) { win.maximize(); win.show(); } }, 1500);
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/i.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!ALLOWED.test(url) && !url.startsWith('file:')) { e.preventDefault(); if (/^https?:/i.test(url)) shell.openExternal(url); } });
  // A failed first load (Wi-Fi still connecting after wake-up, a slow line) is retried a few times before the offline page.
  win.webContents.on('did-fail-load', (e, code, desc, url, isMain) => {
    if (!isMain || code === -3) return;
    if (++failCount <= 3) { setTimeout(async () => { current = await pickServer(); win.loadURL(current); }, 2000 * failCount); return; }
    failCount = 0; win.loadFile(path.join(__dirname, 'offline.html'), { query: { to: homeUrl() } });
  });
  win.webContents.on('did-finish-load', () => { if (!win.webContents.getURL().startsWith('file:')) failCount = 0; });
  win.loadFile(path.join(__dirname, 'loading.html')); // shows at once, while the best address is found (max ~3 s)
  pickServer().then(u => { current = u; win.loadURL(u); });
}
// Every minute: if the address in use stops answering and the other one works, move to it.
setInterval(async () => {
  if (!win || !current) return;
  if (await probe(current, 2, 5000)) return;
  const other = current === BACKUP_URL ? homeUrl() : BACKUP_URL;
  if (await probe(other, 1, 5000)) { current = other; saveCfg({ ...loadCfg(), last: other }); win.loadURL(other); }
}, 60000);

const links = [['school.zahi.pk (سب اسکول)', 'https://school.zahi.pk'], ['apex.zahi.pk', 'https://apex.zahi.pk']];
const useBackup = () => { current = BACKUP_URL; saveCfg({ ...loadCfg(), last: BACKUP_URL }); win.loadURL(BACKUP_URL); };
function menu() {
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: 'Zahi School', submenu: [
      { label: 'Home', accelerator: 'Alt+Home', click: async () => { current = await pickServer(); win.loadURL(current); } },
      { label: 'Reload', accelerator: 'F5', click: () => win.reload() },
      { label: 'Print', accelerator: 'Ctrl+P', click: () => win.webContents.print({ printBackground: true }) },
      { type: 'separator' },
      { label: 'Backup now', accelerator: 'Ctrl+B', click: () => win.webContents.send('backup-now') },
      { label: 'Open backup folder', click: () => { fs.mkdirSync(backupDir(), { recursive: true }); shell.openPath(backupDir()); } },
      { type: 'separator' },
      { label: 'Use backup server (if zahi.pk is blocked)', click: () => useBackup() },
      { label: 'School link', submenu: links.map(([t, u]) => ({ label: t, type: 'radio', checked: homeUrl() === u, click: () => { saveCfg({ ...loadCfg(), url: u, last: u }); current = u; win.loadURL(u); } })) },
      { type: 'separator' },
      { label: 'Exit', role: 'quit' },
    ] },
    { label: 'View', submenu: [{ role: 'zoomIn', accelerator: 'Ctrl+=' }, { role: 'zoomOut' }, { role: 'resetZoom' }, { role: 'togglefullscreen' }] },
    { label: 'Help', submenu: [{ label: 'Internet check', click: async () => dialog.showMessageBox(win, { title: 'Internet check', message: 'Internet check', detail: await netTest() }) },{ label: 'About', click: () => dialog.showMessageBox(win, { title: 'Zahi School', message: 'Zahi School ' + app.getVersion(), detail: 'Zahi Apps — school management.\n' + homeUrl() }) }] },
  ]));
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.whenReady().then(async () => {
    try { app.configureHostResolver({ secureDnsMode: 'secure', secureDnsServers: ['https://cloudflare-dns.com/dns-query', 'https://dns.google/dns-query'], enableBuiltInResolver: true }); } catch {}
    try { await session.defaultSession.clearCache(); } catch {}
    // new program version: drop the old saved copy of the app so the newest one always loads
    const c = loadCfg();
    if (c.appVer !== app.getVersion()) { try { await session.defaultSession.clearStorageData({ storages: ['serviceworkers', 'cachestorage'] }); } catch {} saveCfg({ ...c, appVer: app.getVersion() }); }
    menu(); open();
  });
  app.on('window-all-closed', () => app.quit());
}
