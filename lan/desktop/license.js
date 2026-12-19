// License for the school computer. A key is made by Zahi Apps (License Maker) for one computer's
// Machine Code: it carries the school name and, if any, the last day it works. It is checked here
// without internet (digital signature), so it cannot be edited or moved to another computer.
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const { execSync } = require('child_process');

const PUBLIC_KEY = `-----BEGIN PUBLIC KEY-----
MCowBQYDK2VwAyEAjlqaVCvF/K92BqQTosJjD00nXzmdcAwJAqlUXktoY88=
-----END PUBLIC KEY-----`;

const B32 = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O, 1/I
function machineCode() {
  let id = '';
  if (process.platform === 'win32') {
    try { id = (execSync('reg query HKLM\\SOFTWARE\\Microsoft\\Cryptography /v MachineGuid', { encoding: 'utf8', windowsHide: true }).match(/MachineGuid\s+REG_SZ\s+(\S+)/) || [])[1] || ''; } catch {}
  }
  if (!id) id = [os.hostname(), os.cpus()[0]?.model, os.totalmem()].join('|');
  const h = crypto.createHash('sha256').update('zahi-school-lan|' + id.toLowerCase()).digest();
  let s = ''; for (let i = 0; i < 16; i++) s += B32[h[i] % 32];
  return s.match(/.{4}/g).join('-');
}
const b64u = s => Buffer.from(s.replace(/-/g, '+').replace(/_/g, '/'), 'base64');
const todayStr = () => new Date().toLocaleDateString('en-CA');

function parse(key) {
  const k = String(key || '').replace(/\s+/g, '');
  const [p, sig] = k.split('.');
  if (!p || !sig) return null;
  const body = b64u(p);
  if (!crypto.verify(null, body, PUBLIC_KEY, b64u(sig))) return null;
  try { return JSON.parse(body.toString('utf8')); } catch { return null; }
}

function createLicense(file) {
  const code = machineCode();
  const load = () => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return {}; } };
  const save = d => { try { fs.writeFileSync(file, JSON.stringify(d)); } catch {} };
  let state = load(), cache = null;

  function status() {
    if (cache && cache.at > Date.now() - 60000) return cache.v;
    let v;
    const d = state.key ? parse(state.key) : null;
    if (!state.key) v = { ok: false, code, message: 'لائسنس درکار ہے' };
    else if (!d) v = { ok: false, code, message: 'لائسنس کی چابی درست نہیں' };
    else if (d.m !== code) v = { ok: false, code, message: 'یہ لائسنس اس کمپیوٹر کا نہیں' };
    else {
      // Clock turned back? Use the latest date this program has ever seen.
      const t = todayStr(), seen = state.seen && state.seen > t ? state.seen : t;
      if (seen !== state.seen) { state.seen = seen; save(state); }
      const expired = !!(d.e && seen > d.e);
      v = { ok: true, code, school: d.s, expires: d.e || '', expired, serial: d.n || '', message: expired ? 'لائسنس کی مدت ختم ہو گئی' : '' };
    }
    cache = { at: Date.now(), v };
    return v;
  }
  function activate(key) {
    const d = parse(key);
    if (!d) return { ok: false, message: 'یہ چابی درست نہیں — پوری چابی کاپی کر کے لگائیں' };
    if (d.m !== code) return { ok: false, message: 'یہ چابی کسی اور کمپیوٹر کے لیے بنی ہے' };
    // a new key may only renew the same school (or be the first one)
    const old = state.key ? parse(state.key) : null;
    if (old && old.s !== d.s) return { ok: false, message: `یہ کمپیوٹر "${old.s}" کے نام لائسنس شدہ ہے` };
    if (old && old.m === code && d.e && (!old.e || d.e < old.e)) return { ok: false, message: 'یہ چابی پہلے والے لائسنس سے پرانی / کم مدت کی ہے' };
    state.key = String(key).replace(/\s+/g, ''); save(state); cache = null;
    return { ok: true, ...status() };
  }
  return { code, status, activate };
}
module.exports = { createLicense, machineCode, parse, PUBLIC_KEY };
