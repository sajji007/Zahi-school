// Zahi School — school's own server (runs inside the Windows program).
// Same server code as school.zahi.pk, but the data is in a file on this laptop and the phones
// in the school reach it over the school's WiFi (LAN). No internet needed.
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { openDb } = require('./d1');

globalThis.ZAHI_LOCAL = true;

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.woff': 'font/woff', '.webmanifest': 'application/manifest+json', '.wasm': 'application/wasm', '.ico': 'image/x-icon' };
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, content-type', 'access-control-allow-methods': 'GET, POST, DELETE, OPTIONS', 'access-control-max-age': '86400', 'access-control-allow-private-network': 'true' };

// Addresses of this laptop on the school WiFi / LAN (what the phones connect to).
function lanAddresses() {
  const out = [];
  for (const [name, list] of Object.entries(os.networkInterfaces())) {
    for (const a of list || []) {
      if (a.family !== 'IPv4' || a.internal) continue;
      if (/^169\.254\./.test(a.address)) continue; // no network
      if (/vmware|virtualbox|vEthernet|hyper-v|docker|wsl|loopback/i.test(name)) continue;
      out.push(a.address);
    }
  }
  // home/school routers first (192.168.x.x), then 10.x and 172.16-31.x
  return out.sort((a, b) => (b.startsWith('192.168.') ? 1 : 0) - (a.startsWith('192.168.') ? 1 : 0));
}

const json = (res, data, status = 200) => { res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...CORS }); res.end(JSON.stringify(data)); };

/**
 * opts: { dataDir, wwwDir, port, wasmFile, license: () => {ok, school, expired, ...} }
 */
async function startServer(opts) {
  // The school logic can come from an installed update (opts.workerFile) instead of the built-in copy.
  const worker = require(opts.workerFile || './worker.cjs').default;
  const wwwDirs = opts.wwwDirs || [opts.wwwDir];
  const dbFile = path.join(opts.dataDir, 'zahi-school.db');
  const db = await openDb(dbFile, opts.wasmFile);
  const env = { DB: db, SETUP_KEY: 'local', ASSETS: null };
  const lic = opts.license || (() => ({ ok: true }));
  await worker.fetch(new Request('http://local/api/brand'), env); // creates / upgrades the tables

  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://local');
      if (req.method === 'OPTIONS') { res.writeHead(204, CORS); return res.end(); }

      // Phones look for the school server with this.
      if (url.pathname === '/api/lan/ping') {
        const sc = await db.prepare('SELECT id, name, color FROM schools ORDER BY id LIMIT 1').first();
        return json(res, { app: 'zahi-school-lan', school: sc, time: Date.now() });
      }
      if (url.pathname === '/api/lan/info') return json(res, { addresses: lanAddresses(), port: server.address().port, license: lic(), version: opts.version || '' });

      if (url.pathname.startsWith('/api/')) {
        const L = lic();
        const hasSchool = !!(await db.prepare('SELECT id FROM schools LIMIT 1').first());
        // Only one school per laptop, created once (by the admin, after the license is entered).
        if (url.pathname === '/api/setup' && hasSchool) return json(res, { error: 'اسکول پہلے سے بنا ہوا ہے۔ لاگ ان کریں۔' }, 403);
        if (/^\/api\/(setup-super|super\/)/.test(url.pathname)) return json(res, { error: 'یہ آپشن آف لائن ورژن میں نہیں' }, 404);
        if (!L.ok) return json(res, { error: L.message || 'لائسنس درکار ہے', license: true }, 402);
        // Expired license: the school can still see and back up its data, but not add or change anything.
        if (L.expired && req.method !== 'GET' && !['/api/login', '/api/logout'].includes(url.pathname)) return json(res, { error: 'لائسنس کی مدت ختم ہو گئی ہے — نیا لائسنس لگوائیں۔ آپ کا ڈیٹا محفوظ ہے اور دیکھا جا سکتا ہے۔', license: true }, 402);
        if (url.pathname === '/api/setup') { // school name comes from the license
          const chunks = []; for await (const c of req) chunks.push(c);
          let b = {}; try { b = JSON.parse(Buffer.concat(chunks).toString() || '{}'); } catch {}
          b.key = 'local'; if (L.school) b.school = L.school; delete b.slug;
          return pipe(res, await worker.fetch(new Request('http://local' + url.pathname, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }), env));
        }
        const chunks = []; for await (const c of req) chunks.push(c);
        const body = chunks.length ? Buffer.concat(chunks) : undefined;
        const headers = {}; for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string') headers[k] = v;
        const r = new Request('http://local' + url.pathname + url.search, { method: req.method, headers, body: ['GET', 'HEAD'].includes(req.method) ? undefined : body });
        return pipe(res, await worker.fetch(r, env));
      }

      // the app's own files
      // updated files first, then the built-in ones
      let f = null;
      for (const dir of [...wwwDirs, null]) {
        if (!dir) { f = null; break; }
        const c = path.normalize(path.join(dir, decodeURIComponent(url.pathname)));
        if (!c.startsWith(path.normalize(dir))) { res.writeHead(403); return res.end(); }
        if (fs.existsSync(c) && !fs.statSync(c).isDirectory()) { f = c; break; }
      }
      if (!f) f = wwwDirs.map(d => path.join(d, 'index.html')).find(x => fs.existsSync(x));
      res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-cache', ...CORS });
      fs.createReadStream(f).pipe(res);
    } catch (e) {
      console.error(e);
      try { json(res, { error: 'سرور میں مسئلہ: ' + (e.message || e) }, 500); } catch {}
    }
  });

  async function pipe(res, r) {
    const h = { ...CORS }; r.headers.forEach((v, k) => { h[k] = v; });
    res.writeHead(r.status, h);
    res.end(Buffer.from(await r.arrayBuffer()));
  }

  await new Promise((ok, no) => { server.once('error', no); server.listen(opts.port || 8787, '0.0.0.0', ok); });
  return { server, db, port: server.address().port, lanAddresses, close: () => { db.save(); server.close(); } };
}
module.exports = { startServer, lanAddresses };
