// Makes a small signed update file for Zahi School LAN (school app files + server logic).
//   node make-update.mjs <version> <private-key.pem> ["what changed"]
// Fonts and icons are left out (they come with the installed program), so the file stays small.
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import crypto from 'crypto';
import { execSync } from 'child_process';
import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
const [v, keyFile, notes = ''] = process.argv.slice(2);
if (!v || !keyFile) { console.error('usage: node make-update.mjs <version> <private-key.pem> [notes]'); process.exit(1); }
execSync('node build.mjs', { cwd: here, stdio: 'inherit' });
const files = {};
const add = (abs, rel) => { files[rel] = fs.readFileSync(abs).toString('base64'); };
const walk = (dir, rel) => { for (const f of fs.readdirSync(dir)) { const a = path.join(dir, f), r = rel + '/' + f; if (fs.statSync(a).isDirectory()) { if (!['fonts', 'icons'].includes(f)) walk(a, r); } else add(a, r); } };
walk(path.join(here, 'out/www'), 'www');
add(path.join(here, 'out/desktop/server/worker.cjs'), 'server/worker.cjs');
const min = JSON.parse(fs.readFileSync(path.join(here, 'desktop/package.json'), 'utf8')).version.split('.').slice(0, 2).join('.') + '.0';
const payload = zlib.gzipSync(Buffer.from(JSON.stringify({ app: 'zahi-school-lan', v, min, notes, files })), { level: 9 });
const sig = crypto.sign(null, payload, crypto.createPrivateKey(fs.readFileSync(keyFile)));
const out = path.join(here, 'out', `ZahiSchoolLAN-Update-${v}.zsu`);
fs.writeFileSync(out, JSON.stringify({ p: payload.toString('base64'), s: sig.toString('base64') }));
console.log(out, Math.round(fs.statSync(out).size / 1024) + ' KB', Object.keys(files).length + ' files');
