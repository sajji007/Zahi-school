// Builds the LAN version from the same code as school.zahi.pk:
//   out/desktop  -> Windows program (Electron) that is also the school server
//   out/www      -> app files for the Android APK (Capacitor)
import { build } from 'esbuild';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, '..');
const out = path.join(here, 'out');
const cp = (a, b) => { fs.mkdirSync(path.dirname(b), { recursive: true }); fs.copyFileSync(a, b); };
const cpDir = (a, b, skip = () => false) => { for (const f of fs.readdirSync(a)) { const s = path.join(a, f), d = path.join(b, f); if (skip(f)) continue; fs.statSync(s).isDirectory() ? cpDir(s, d, skip) : cp(s, d); } };
fs.rmSync(out, { recursive: true, force: true });

// 1. app files (www)
const www = path.join(out, 'www');
cpDir(path.join(root, 'public'), www, f => ['sw.js', 'version.json', 'offline.html'].includes(f));
cp(path.join(here, 'lan.js'), path.join(www, 'lan.js'));
// fonts bundled (no internet)
const fdir = path.join(here, 'node_modules/@fontsource/noto-nastaliq-urdu');
let css = '';
for (const w of ['400', '700']) {
  const src = fs.readFileSync(path.join(fdir, w + '.css'), 'utf8');
  for (const block of src.split('@font-face').slice(1)) {
    const m = block.match(/url\(\.\/files\/([^)]+\.woff2)\)/); if (!m) continue;
    cp(path.join(fdir, 'files', m[1]), path.join(www, 'fonts', m[1]));
    css += '@font-face' + block.replace(/src:[^;]+;/, `src: url(/fonts/${m[1]}) format('woff2');`).replace(/\/\*[^]*?\*\//g, '');
  }
}
fs.writeFileSync(path.join(www, 'fonts', 'fonts.css'), css);
cp(path.join(fdir, 'files', 'noto-nastaliq-urdu-arabic-400-normal.woff2'), path.join(www, 'fonts', 'nastaliq-400.woff2'));
cp(path.join(fdir, 'files', 'noto-nastaliq-urdu-arabic-700-normal.woff2'), path.join(www, 'fonts', 'nastaliq-700.woff2'));
let html = fs.readFileSync(path.join(www, 'index.html'), 'utf8');
html = html.replace(/<link rel="preconnect"[^>]*>\n?/, '').replace(/<link href="https:\/\/fonts\.googleapis\.com[^>]*>/, '<link rel="stylesheet" href="/fonts/fonts.css">')
  .replace(/<link rel="manifest"[^>]*>\n?/, '').replace(/(<link rel="stylesheet" href="\/style\.css[^"]*">)/, '$1\n<link rel="stylesheet" href="/campus.css">').replace('<script src="/en.js', '<script src="/lan.js"></script>\n<script src="/en.js');
if (!html.includes('/lan.js') || !html.includes('/campus.css')) throw new Error('lan.js / campus.css not injected');
fs.writeFileSync(path.join(www, 'index.html'), html);

// 2. server: the same worker code + a SQLite file instead of Cloudflare D1
const srv = path.join(out, 'desktop', 'server');
await build({ entryPoints: [path.join(root, 'src/worker.js')], bundle: true, format: 'cjs', platform: 'node', target: 'node20', loader: { '.sql': 'text' }, outfile: path.join(srv, 'worker.cjs'), logLevel: 'warning' });
await build({ entryPoints: [path.join(here, 'server/server.js')], bundle: true, format: 'cjs', platform: 'node', target: 'node20', external: ['./worker.cjs'], outfile: path.join(srv, 'server.js'), logLevel: 'warning' });
cp(path.join(here, 'node_modules/sql.js/dist/sql-wasm.wasm'), path.join(srv, 'sql-wasm.wasm'));

// 3. Windows program
const desk = path.join(out, 'desktop');
for (const f of ['main.js', 'preload.js', 'license.js', 'license.html', 'package.json', 'installer.nsh']) cp(path.join(here, 'desktop', f), path.join(desk, f));
cpDir(path.join(root, 'desktop/build'), path.join(desk, 'build'));
cpDir(www, path.join(desk, 'www'));

// 4. Android app files
cpDir(path.join(here, 'android'), path.join(out, 'android'));
cpDir(www, path.join(out, 'android', 'www'));
console.log('built', out);
