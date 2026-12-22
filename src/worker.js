// Zahi School — server (Cloudflare Worker + D1)
import SCHEMA from '../schema.sql';
import { registerModules, MODULE_MIGRATIONS } from './modules.js';

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const fail = (msg, status = 400) => json({ error: msg }, status);

// Lets the Android app (package pk.zahi.school) open this site full-screen, without a browser bar.
// Fingerprints: our upload key, plus Google Play's signing key once Play shows it (App integrity page).
const ASSETLINKS = JSON.stringify([{
  relation: ['delegate_permission/common.handle_all_urls'],
  target: { namespace: 'android_app', package_name: 'pk.zahi.school', sha256_cert_fingerprints: ["03:DB:6D:6F:07:15:8B:95:59:9C:AA:B2:39:64:1A:45:40:1B:B0:06:CD:F2:C1:1D:A1:90:A3:4B:68:03:1F:68"] },
}]);

// Pakistan time (UTC+5)
const pkNow = () => new Date(Date.now() + 5 * 3600 * 1000);
const today = () => pkNow().toISOString().slice(0, 10);
const thisMonth = () => today().slice(0, 7);
const lastMonths = (n = 3) => {
  const out = [];
  const d = pkNow();
  d.setUTCDate(1);
  for (let i = 0; i < n; i++) {
    out.push(d.toISOString().slice(0, 7));
    d.setUTCMonth(d.getUTCMonth() - 1);
  }
  return out;
};
const normPhone = p => {
  let d = String(p || '').replace(/\D/g, '');
  if (d.startsWith('92')) d = '0' + d.slice(2);
  if (d.length === 10 && d.startsWith('3')) d = '0' + d;
  return d;
};
const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
const randHex = n => hex(crypto.getRandomValues(new Uint8Array(n)));
const randPin = () => String(1000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 9000));

async function hashPass(pass, salt) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: 100000 }, key, 256);
  return hex(bits);
}
async function newUser(db, school_id, role, name, phone, pass) {
  const salt = randHex(16);
  const h = await hashPass(pass, salt);
  return db.prepare('INSERT INTO users (school_id, role, name, phone, pass_hash, salt) VALUES (?,?,?,?,?,?)')
    .bind(school_id, role, name, normPhone(phone), h, salt).run();
}

// Column changes to existing tables. Append only; never edit an old entry.
const MIGRATIONS = [
  ['ALTER TABLE students ADD COLUMN dob TEXT', 'ALTER TABLE students ADD COLUMN gender TEXT', 'ALTER TABLE students ADD COLUMN address TEXT',
   'ALTER TABLE students ADD COLUMN adm_no TEXT', 'ALTER TABLE students ADD COLUMN adm_date TEXT'],
  ['ALTER TABLE schools ADD COLUMN color TEXT', 'ALTER TABLE schools ADD COLUMN phone TEXT', 'ALTER TABLE schools ADD COLUMN address TEXT'],
  ['ALTER TABLE schools ADD COLUMN slug TEXT'],
  ['ALTER TABLE schools ADD COLUMN logo TEXT'],
  // new roles (accountant, super): SQLite cannot change a CHECK, so the users table is rebuilt
  ["CREATE TABLE users_new (id INTEGER PRIMARY KEY AUTOINCREMENT, school_id INTEGER NOT NULL, role TEXT NOT NULL CHECK (role IN ('admin','teacher','parent','accountant','super')), name TEXT NOT NULL, phone TEXT NOT NULL, pass_hash TEXT NOT NULL, salt TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1, created TEXT NOT NULL DEFAULT (datetime('now')), salary INTEGER NOT NULL DEFAULT 0)",
   'INSERT INTO users_new (id, school_id, role, name, phone, pass_hash, salt, active, created) SELECT id, school_id, role, name, phone, pass_hash, salt, active, created FROM users',
   'DROP TABLE users', 'ALTER TABLE users_new RENAME TO users', 'CREATE INDEX IF NOT EXISTS users_phone ON users(phone)',
   'ALTER TABLE schools ADD COLUMN active INTEGER NOT NULL DEFAULT 1',
   'ALTER TABLE expenses ADD COLUMN user_id INTEGER', 'ALTER TABLE expenses ADD COLUMN salary_month TEXT'],
  // v6: per-user permissions (JSON list of module keys) and the school's WhatsApp message language
  ['ALTER TABLE users ADD COLUMN perms TEXT', 'ALTER TABLE schools ADD COLUMN msg_lang TEXT'],
  ...MODULE_MIGRATIONS, // v7+: newer modules (src/modules.js)
];
// A school's own address, e.g. apex.zahi.pk -> the school whose slug is "apex".
// school.zahi.pk (and anything else) is the shared door for every school.
const SHARED_HOSTS = new Set(['school', 'www', 'localhost', '127']);
async function hostSchool(db, url) {
  // School's own laptop (LAN/offline version): there is exactly one school.
  if (globalThis.ZAHI_LOCAL) return db.prepare('SELECT id, name, color, logo FROM schools ORDER BY id LIMIT 1').first();
  const sub = url.hostname.split('.')[0].toLowerCase();
  if (SHARED_HOSTS.has(sub) || !url.hostname.includes('.')) return null;
  return db.prepare('SELECT id, name, color, logo FROM schools WHERE slug = ?').bind(sub).first();
}
// *.zahi.pk is routed to this worker so a new school's link works as soon as the super admin types it.
// Any other subdomain (www, the products site, future work) is passed through untouched.
const NOT_FOUND_PAGE = `<!DOCTYPE html><html lang="ur" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Zahi School</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#F1F5F9;font:17px/1.9 system-ui,'Segoe UI',sans-serif;color:#0F172A;text-align:center;padding:20px}a{display:inline-block;margin-top:12px;padding:10px 22px;border-radius:10px;background:#1D4ED8;color:#fff;text-decoration:none}</style></head>
<body><div><h1 style="font-size:22px">یہ لنک کسی اسکول کا نہیں ہے</h1><p>This link does not belong to any school.<br>اپنے اسکول کا درست لنک استعمال کریں، یا یہاں سے لاگ ان کریں:</p><a href="https://school.zahi.pk">school.zahi.pk</a></div></body></html>`;
const slugCache = new Map();
async function isSchoolSlug(db, sub) {
  const c = slugCache.get(sub);
  if (c && c.t > Date.now() - (c.v ? 60000 : 10000)) return c.v;
  let v = false;
  try { v = !!(await db.prepare('SELECT id FROM schools WHERE slug = ?').bind(sub).first()); } catch (e) { v = sub === 'apex'; }
  slugCache.set(sub, { v, t: Date.now() });
  return v;
}
let schemaReady = false;
async function ensureSchema(db) {
  if (schemaReady) return;
  const stmts = SCHEMA.split(';').map(s => s.replace(/--.*$/gm, '').trim()).filter(Boolean);
  await db.batch(stmts.map(s => db.prepare(s)));
  const row = await db.prepare("SELECT v FROM meta WHERE school_id = 0 AND k = 'schema'").first();
  let v = row ? +row.v : 0;
  while (v < MIGRATIONS.length) {
    for (const q of MIGRATIONS[v]) {
      try { await db.prepare(q).run(); } catch (e) { if (!/duplicate column/i.test(String(e.message))) throw e; }
    }
    v++;
    await db.prepare("INSERT INTO meta (school_id, k, v) VALUES (0, 'schema', ?) ON CONFLICT(school_id, k) DO UPDATE SET v = excluded.v").bind(String(v)).run();
  }
  schemaReady = true;
}
const daysAgo = n => { const d = pkNow(); d.setUTCDate(d.getUTCDate() - n); return d.toISOString().slice(0, 10); };
const mustClass = async (db, user, id) => !!(await db.prepare('SELECT id FROM classes WHERE id = ? AND school_id = ?').bind(id, user.school_id).first());

async function auth(req, db) {
  const h = req.headers.get('authorization') || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : '';
  if (!token) return null;
  const row = await db.prepare(
    `SELECT u.id, u.school_id, u.role, u.name, u.phone, u.perms FROM sessions s JOIN users u ON u.id = s.user_id LEFT JOIN schools sc ON sc.id = u.school_id
     WHERE s.token = ? AND s.expires > datetime('now') AND u.active = 1 AND (u.role = 'super' OR sc.active = 1)`).bind(token).first();
  return row ? { ...row, token } : null;
}

// ---------- route table ----------
const routes = [];
const on = (method, path, roles, fn) => {
  const keys = [];
  const re = new RegExp('^' + path.replace(/:(\w+)/g, (_, k) => { keys.push(k); return '(\\d+)'; }) + '$');
  routes.push({ method, re, keys, roles, fn });
};
const STAFF = ['admin', 'teacher'];
const ADMIN = ['admin'];
const FIN = ['admin', 'accountant'];
const OFFICE = ['admin', 'teacher', 'accountant'];
const SUPER = ['super'];
const ANY = ['admin', 'teacher', 'parent', 'accountant', 'super'];
const STAFF_ROLES = "('teacher','accountant')";
// ---- Users & Permissions ----
// A teacher/accountant with a permissions list (set by the admin) may use exactly those modules.
// Deleting, reversing and editing old records always stays with the school admin only.
const PERMS = ['dash', 'students', 'att', 'staffAtt', 'fees', 'accounts', 'exp', 'marks', 'hw', 'tt', 'reports', 'inbox', 'ann', 'classes'];
const READ_STUDENTS = ['students', 'att', 'fees', 'marks', 'hw', 'reports'];
const PERM_MAP = [
  [/^\/api\/fees\/unpay$/, null], [/^\/api\/salaries\/unpay$/, null],
  [/^\/api\/fees/, ['fees']], [/^\/api\/(expenses|incomes)/, ['exp']], [/^\/api\/(accounts|salaries)/, ['accounts']],
  [/^\/api\/attendance\/month/, ['att', 'reports']], [/^\/api\/attendance/, ['att']], [/^\/api\/staff-att/, ['staffAtt']],
  [/^\/api\/results/, ['marks', 'reports']], [/^\/api\/marks/, ['marks']], [/^\/api\/homework/, ['hw']], [/^\/api\/timetable/, ['tt']],
  [/^\/api\/announcements/, ['ann']], [/^\/api\/(messages|leaves)/, ['inbox']], [/^\/api\/(classes|promote)/, ['classes']],
  [/^\/api\/students\/\d+\/comment$/, ['marks', 'students']], [/^\/api\/students\/\d+\/pin$/, null],
  [/^\/api\/students/, 'S'], [/^\/api\/(dashboard|insights)$/, ['dash']],
];
function permCheck(user, method, path, body) {
  if (!['teacher', 'accountant'].includes(user.role) || !user.perms) return null; // old-style account: role rules apply
  let perms; try { perms = JSON.parse(user.perms); } catch { return null; }
  const hit = PERM_MAP.find(([re]) => re.test(path));
  if (!hit) return null;
  if (hit[1] === null || method === 'DELETE' || (body && body.id && method === 'POST' && /^\/api\/(expenses|incomes|classes|students)$/.test(path))) return false;
  const need = hit[1] === 'S' ? (method === 'GET' ? READ_STUDENTS : ['students']) : hit[1];
  return need.some(k => perms.includes(k));
}

// --- public ---
on('POST', '/api/setup', null, async ({ db, body, env }) => {
  if (!env.SETUP_KEY) return fail('SETUP_KEY ابھی سیٹ نہیں کی گئی', 403);
  if (body.key !== env.SETUP_KEY) return fail('سیٹ اپ کی چابی غلط ہے', 403);
  const { school, name, phone, password } = body;
  if (!school || !name || !phone || !password || String(password).length < 6) return fail('تمام خانے بھریں، پاس ورڈ کم از کم 6 حروف');
  const slug = String(body.slug || '').toLowerCase().replace(/[^a-z0-9-]/g, '') || null;
  if (slug && (SHARED_HOSTS.has(slug) || await db.prepare('SELECT id FROM schools WHERE slug = ?').bind(slug).first())) return fail('یہ لنک کا نام پہلے سے استعمال میں ہے');
  const s = await db.prepare('INSERT INTO schools (name, slug) VALUES (?, ?)').bind(school, slug).run();
  const sid = s.meta.last_row_id;
  await newUser(db, sid, 'admin', name, phone, password);
  return json({ ok: true, school_id: sid });
});

on('GET', '/api/brand', null, async ({ db, url }) => json(await hostSchool(db, url)));

on('POST', '/api/login', null, async ({ db, body, url }) => {
  const phone = normPhone(body.phone);
  const pass = String(body.password || '');
  if (!phone || !pass) return fail('فون اور پاس ورڈ لکھیں');
  const hs = await hostSchool(db, url);
  const { results } = hs
    ? await db.prepare('SELECT * FROM users WHERE phone = ? AND active = 1 AND school_id = ?').bind(phone, hs.id).all()
    : await db.prepare('SELECT * FROM users WHERE phone = ? AND active = 1').bind(phone).all();
  let blocked = false;
  for (const u of results) {
    if ((await hashPass(pass, u.salt)) === u.pass_hash) {
      if (u.role !== 'super') {
        const sc = await db.prepare('SELECT active FROM schools WHERE id = ?').bind(u.school_id).first();
        if (!sc || !sc.active) { blocked = true; continue; }
      }
      const token = randHex(32);
      await db.prepare("INSERT INTO sessions (token, user_id, expires) VALUES (?,?,datetime('now','+30 days'))").bind(token, u.id).run();
      return json({ token });
    }
  }
  if (blocked) return fail('اس اسکول کا اکاؤنٹ عارضی طور پر بند ہے۔ زاہی ایپس سے رابطہ کریں۔', 403);
  return fail('فون نمبر یا پاس ورڈ / PIN غلط ہے', 401);
});

// --- any logged-in user ---
on('POST', '/api/logout', ANY, async ({ db, user }) => {
  await db.prepare('DELETE FROM sessions WHERE token = ?').bind(user.token).run();
  return json({ ok: true });
});
on('GET', '/api/me', ANY, async ({ db, user }) => {
  const school = user.role === 'super' ? { id: 0, name: 'زاہی ایپس', color: '#111827' } : await db.prepare('SELECT id, name, slug, color, phone, address, logo, msg_lang FROM schools WHERE id = ?').bind(user.school_id).first();
  const { results: classes } = await db.prepare('SELECT id, name FROM classes WHERE school_id = ? ORDER BY name').bind(user.school_id).all();
  let perms = null; try { perms = user.perms ? JSON.parse(user.perms) : null; } catch {}
  return json({ user: { id: user.id, role: user.role, name: user.name, phone: user.phone, perms }, school, classes, today: today(), months: lastMonths() });
});
on('POST', '/api/password', ANY, async ({ db, user, body }) => {
  const u = await db.prepare('SELECT salt, pass_hash FROM users WHERE id = ?').bind(user.id).first();
  if ((await hashPass(String(body.old || ''), u.salt)) !== u.pass_hash) return fail('پرانا پاس ورڈ غلط ہے');
  if (String(body.new || '').length < 4) return fail('نیا پاس ورڈ کم از کم 4 حروف');
  const salt = randHex(16);
  await db.prepare('UPDATE users SET pass_hash = ?, salt = ? WHERE id = ?').bind(await hashPass(String(body.new), salt), salt, user.id).run();
  return json({ ok: true });
});

// --- admin: school, classes, teachers ---
on('POST', '/api/school', ADMIN, async ({ db, user, body }) => {
  if (!body.name) return fail('نام لکھیں');
  const color = /^#[0-9a-fA-F]{6}$/.test(body.color || '') ? body.color : null;
  await db.prepare('UPDATE schools SET name = ?, color = ?, phone = ?, address = ? WHERE id = ?').bind(body.name, color, body.phone || '', body.address || '', user.school_id).run();
  if (body.msg_lang !== undefined) await db.prepare('UPDATE schools SET msg_lang = ? WHERE id = ?').bind(body.msg_lang === 'en' ? 'en' : 'ur', user.school_id).run();
  if (body.logo !== undefined) {
    const logo = String(body.logo || '');
    if (logo && (!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(logo) || logo.length > 300000)) return fail('لوگو کی تصویر درست نہیں یا بہت بڑی ہے');
    await db.prepare('UPDATE schools SET logo = ? WHERE id = ?').bind(logo || null, user.school_id).run();
  }
  return json({ ok: true });
});
on('POST', '/api/classes', ADMIN, async ({ db, user, body }) => {
  const name = String(body.name || '').trim();
  if (!name) return fail('کلاس کا نام لکھیں');
  const ex = await db.prepare('SELECT id FROM classes WHERE school_id = ? AND name = ?').bind(user.school_id, name).first();
  if (ex && ex.id !== +body.id) return fail('یہ کلاس پہلے سے ہے');
  if (body.id) { await db.prepare('UPDATE classes SET name = ? WHERE id = ? AND school_id = ?').bind(name, +body.id, user.school_id).run(); return json({ id: +body.id }); }
  const r = await db.prepare('INSERT INTO classes (school_id, name) VALUES (?,?)').bind(user.school_id, name).run();
  return json({ id: r.meta.last_row_id });
});
on('DELETE', '/api/classes/:id', ADMIN, async ({ db, user, p }) => {
  const n = await db.prepare('SELECT COUNT(*) n FROM students WHERE class_id = ? AND active = 1').bind(p.id).first();
  if (n.n) return fail('اس کلاس میں طلبہ ہیں، پہلے انہیں دوسری کلاس میں بھیجیں');
  await db.prepare('DELETE FROM classes WHERE id = ? AND school_id = ?').bind(p.id, user.school_id).run();
  return json({ ok: true });
});
on('GET', '/api/teachers', ADMIN, async ({ db, user }) => {
  const { results } = await db.prepare(`SELECT id, name, phone, role, salary, perms FROM users WHERE school_id = ? AND role IN ${STAFF_ROLES} AND active = 1 ORDER BY role DESC, name`).bind(user.school_id).all();
  return json(results);
});
on('POST', '/api/teachers', ADMIN, async ({ db, user, body }) => {
  if (!body.name || !body.phone) return fail('نام اور فون لکھیں');
  const role = body.role === 'accountant' ? 'accountant' : 'teacher';
  const ex = await db.prepare(`SELECT id FROM users WHERE school_id = ? AND phone = ? AND role IN ${STAFF_ROLES} AND active = 1`).bind(user.school_id, normPhone(body.phone)).first();
  if (ex) return fail('اس نمبر کا اکاؤنٹ پہلے سے ہے');
  const pass = body.password && String(body.password).length >= 4 ? String(body.password) : randPin() + randPin();
  const r = await newUser(db, user.school_id, role, body.name, body.phone, pass);
  if (+body.salary > 0) await db.prepare('UPDATE users SET salary = ? WHERE id = ?').bind(Math.round(+body.salary), r.meta.last_row_id).run();
  if (Array.isArray(body.perms)) await db.prepare('UPDATE users SET perms = ? WHERE id = ?').bind(JSON.stringify(body.perms.filter(k => PERMS.includes(k))), r.meta.last_row_id).run();
  return json({ ok: true, password: pass });
});
on('POST', '/api/teachers/:id', ADMIN, async ({ db, user, p, body }) => {
  const u = await db.prepare(`SELECT * FROM users WHERE id = ? AND school_id = ? AND role IN ${STAFF_ROLES} AND active = 1`).bind(p.id, user.school_id).first();
  if (!u) return fail('نہیں ملا', 404);
  const phone = body.phone ? normPhone(body.phone) : u.phone;
  if (phone !== u.phone && await db.prepare(`SELECT id FROM users WHERE school_id = ? AND phone = ? AND role IN ${STAFF_ROLES} AND active = 1 AND id != ?`).bind(user.school_id, phone, u.id).first()) return fail('اس نمبر کا اکاؤنٹ پہلے سے ہے');
  const perms = Array.isArray(body.perms) ? JSON.stringify(body.perms.filter(k => PERMS.includes(k))) : u.perms;
  await db.prepare('UPDATE users SET name = ?, phone = ?, role = ?, salary = ?, perms = ? WHERE id = ?').bind(String(body.name || u.name), phone,
    body.role === 'accountant' || body.role === 'teacher' ? body.role : u.role, body.salary !== undefined ? Math.max(0, Math.round(+body.salary || 0)) : u.salary, perms, u.id).run();
  if (perms !== u.perms || phone !== u.phone) await db.prepare('DELETE FROM sessions WHERE user_id = ?').bind(u.id).run();
  return json({ ok: true });
});
on('POST', '/api/teachers/:id/password', ADMIN, async ({ db, user, p, body }) => {
  const u = await db.prepare(`SELECT id FROM users WHERE id = ? AND school_id = ? AND role IN ${STAFF_ROLES} AND active = 1`).bind(p.id, user.school_id).first();
  if (!u) return fail('نہیں ملا', 404);
  if (body.password && String(body.password).length < 4) return fail('پاس ورڈ کم از کم 4 حروف');
  const pass = body.password ? String(body.password) : randPin() + randPin(), salt = randHex(16);
  await db.prepare('UPDATE users SET pass_hash = ?, salt = ? WHERE id = ?').bind(await hashPass(pass, salt), salt, u.id).run();
  await db.prepare('DELETE FROM sessions WHERE user_id = ?').bind(u.id).run();
  return json({ password: pass });
});
on('DELETE', '/api/teachers/:id', ADMIN, async ({ db, user, p }) => {
  await db.prepare(`UPDATE users SET active = 0 WHERE id = ? AND school_id = ? AND role IN ${STAFF_ROLES}`).bind(p.id, user.school_id).run();
  await db.prepare('DELETE FROM sessions WHERE user_id = ?').bind(p.id).run();
  return json({ ok: true });
});

// --- admin: dashboard ---
on('GET', '/api/dashboard', ADMIN, async ({ db, user }) => {
  const sid = user.school_id, t = today(), m = thisMonth();
  const [tot, pres, paid, due, cls] = await db.batch([
    db.prepare('SELECT COUNT(*) n FROM students WHERE school_id = ? AND active = 1').bind(sid),
    db.prepare("SELECT COUNT(*) n FROM attendance a JOIN students s ON s.id = a.student_id WHERE a.school_id = ? AND a.date = ? AND a.status = 'P' AND s.active = 1").bind(sid, t),
    db.prepare('SELECT COALESCE(SUM(f.amount),0) amt FROM fees f JOIN students s ON s.id = f.student_id WHERE f.school_id = ? AND f.month = ? AND s.active = 1').bind(sid, m),
    db.prepare('SELECT COUNT(*) n, COALESCE(SUM(fee),0) amt FROM students s WHERE school_id = ? AND active = 1 AND NOT EXISTS (SELECT 1 FROM fees f WHERE f.student_id = s.id AND f.month = ?)').bind(sid, m),
    db.prepare(`SELECT c.id, c.name, COUNT(s.id) total,
        SUM(CASE WHEN a.status = 'P' THEN 1 ELSE 0 END) present, COUNT(a.status) marked
      FROM classes c LEFT JOIN students s ON s.class_id = c.id AND s.active = 1
      LEFT JOIN attendance a ON a.student_id = s.id AND a.date = ?
      WHERE c.school_id = ? GROUP BY c.id ORDER BY c.name`).bind(t, sid),
  ]);
  return json({ total: tot.results[0].n, present: pres.results[0].n, collected: paid.results[0].amt, dueCount: due.results[0].n, dueAmount: due.results[0].amt, classes: cls.results });
});

// --- students ---
on('GET', '/api/students', OFFICE, async ({ db, user, url }) => {
  const cid = url.searchParams.get('class_id'), q = (url.searchParams.get('q') || '').trim(), m = thisMonth();
  let sql = `SELECT s.*, c.name class_name, (SELECT 1 FROM fees f WHERE f.student_id = s.id AND f.month = ?) paid
    FROM students s JOIN classes c ON c.id = s.class_id WHERE s.school_id = ? AND s.active = 1`;
  const args = [m, user.school_id];
  if (q) { sql += ' AND (s.name LIKE ? OR s.father LIKE ? OR s.phone LIKE ? OR CAST(s.roll AS TEXT) LIKE ?)'; args.push(...Array(4).fill('%' + q + '%')); }
  else if (cid) { sql += ' AND s.class_id = ?'; args.push(cid); }
  sql += ' ORDER BY c.name, s.roll';
  const { results } = await db.prepare(sql).bind(...args).all();
  return json(results);
});
on('POST', '/api/students', ADMIN, async ({ db, user, body }) => {
  const { id, class_id, name, father, phone, roll, fee } = body;
  const ex = [body.dob || null, body.gender || null, body.address || null, body.adm_no || null, body.adm_date || null];
  if (!class_id || !name || !father || !phone) return fail('تمام ضروری خانے بھریں');
  const cls = await db.prepare('SELECT id FROM classes WHERE id = ? AND school_id = ?').bind(class_id, user.school_id).first();
  if (!cls) return fail('کلاس نہیں ملی');
  const ph = normPhone(phone);
  let newId = id;
  if (id) {
    await db.prepare('UPDATE students SET class_id=?, name=?, father=?, phone=?, roll=?, fee=?, dob=?, gender=?, address=?, adm_no=?, adm_date=? WHERE id=? AND school_id=?')
      .bind(class_id, name, father, ph, roll || null, +fee || 0, ...ex, id, user.school_id).run();
  } else {
    if (!ex[4]) ex[4] = today();
    if (!ex[3]) { // next admission number (starts at 1001)
      const mx = await db.prepare("SELECT MAX(CAST(adm_no AS INTEGER)) m FROM students WHERE school_id = ? AND adm_no GLOB '[0-9]*'").bind(user.school_id).first();
      ex[3] = String(Math.max(1000, mx.m || 0) + 1);
    }
    const r = await db.prepare('INSERT INTO students (school_id, class_id, name, father, phone, roll, fee, dob, gender, address, adm_no, adm_date) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)')
      .bind(user.school_id, class_id, name, father, ph, roll || null, +fee || 0, ...ex).run();
    newId = r.meta.last_row_id;
  }
  // parent account for this phone (one per phone per school)
  // parent login: phone + PIN. PIN = what the admin typed, else the child's admission number.
  let pin = null;
  const bp = String(body.pin || '').trim();
  if (bp && !/^\d{4,12}$/.test(bp)) return fail('PIN صرف ہندسے، 4 سے 12 تک');
  const parent = await db.prepare("SELECT id FROM users WHERE school_id = ? AND role = 'parent' AND phone = ? AND active = 1").bind(user.school_id, ph).first();
  const adm = (await db.prepare('SELECT adm_no FROM students WHERE id = ?').bind(newId).first())?.adm_no;
  if (!parent) { pin = bp || String(adm || '').padStart(4, '0'); await newUser(db, user.school_id, 'parent', father, ph, pin); }
  else if (bp) { pin = bp; const salt = randHex(16); await db.prepare('UPDATE users SET pass_hash = ?, salt = ? WHERE id = ?').bind(await hashPass(bp, salt), salt, parent.id).run(); await db.prepare('DELETE FROM sessions WHERE user_id = ?').bind(parent.id).run(); }
  return json({ id: newId, pin, sibling: !!parent && !bp, adm_no: adm });
});
on('GET', '/api/students/:id', OFFICE, async ({ db, user, p }) => {
  const s = await db.prepare('SELECT s.*, c.name class_name FROM students s JOIN classes c ON c.id = s.class_id WHERE s.id = ? AND s.school_id = ? AND s.active = 1').bind(p.id, user.school_id).first();
  if (!s) return fail('طالب علم نہیں ملا', 404);
  return json(await studentDetail(db, s));
});
on('POST', '/api/students/:id/comment', STAFF, async ({ db, user, p, body }) => {
  await db.prepare('UPDATE students SET comment = ? WHERE id = ? AND school_id = ?').bind(String(body.comment || ''), p.id, user.school_id).run();
  return json({ ok: true });
});
on('POST', '/api/students/:id/pin', ADMIN, async ({ db, user, p, body }) => {
  const s = await db.prepare('SELECT phone, father, adm_no FROM students WHERE id = ? AND school_id = ?').bind(p.id, user.school_id).first();
  if (!s) return fail('نہیں ملا', 404);
  const bp = String(body.pin || '').trim();
  if (bp && !/^\d{4,12}$/.test(bp)) return fail('PIN صرف ہندسے، 4 سے 12 تک');
  const pin = bp || String(s.adm_no || randPin()).padStart(4, '0'), salt = randHex(16);
  const ex = await db.prepare("SELECT id FROM users WHERE school_id = ? AND role = 'parent' AND phone = ? AND active = 1").bind(user.school_id, s.phone).first();
  if (ex) {
    await db.prepare('UPDATE users SET pass_hash = ?, salt = ? WHERE id = ?').bind(await hashPass(pin, salt), salt, ex.id).run();
    await db.prepare('DELETE FROM sessions WHERE user_id = ?').bind(ex.id).run();
  } else await newUser(db, user.school_id, 'parent', s.father, s.phone, pin);
  return json({ pin });
});
on('DELETE', '/api/students/:id', ADMIN, async ({ db, user, p }) => {
  await db.prepare('UPDATE students SET active = 0 WHERE id = ? AND school_id = ?').bind(p.id, user.school_id).run();
  return json({ ok: true });
});

async function studentDetail(db, s) {
  const m = thisMonth();
  const [att, fees, res, todayAtt] = await db.batch([
    db.prepare("SELECT SUM(CASE WHEN status='P' THEN 1 ELSE 0 END) p, COUNT(*) t FROM attendance WHERE student_id = ? AND date LIKE ?").bind(s.id, m + '%'),
    db.prepare('SELECT month, amount, paid_date FROM fees WHERE student_id = ?').bind(s.id),
    db.prepare(`SELECT t.id, t.name, t.subject, t.total, mk.marks FROM tests t LEFT JOIN marks mk ON mk.test_id = t.id AND mk.student_id = ?
      WHERE t.class_id = ? ORDER BY t.name, t.subject`).bind(s.id, s.class_id),
    db.prepare('SELECT status FROM attendance WHERE student_id = ? AND date = ?').bind(s.id, today()),
  ]);
  // class position per test name
  const { results: ranks } = await db.prepare(`SELECT t.name, mk.student_id, SUM(mk.marks) g FROM tests t JOIN marks mk ON mk.test_id = t.id
    JOIN students st ON st.id = mk.student_id AND st.active = 1 WHERE t.class_id = ? GROUP BY t.name, mk.student_id`).bind(s.class_id).all();
  const pos = {};
  for (const name of new Set(ranks.map(r => r.name))) {
    const list = ranks.filter(r => r.name === name).sort((a, b) => b.g - a.g);
    const i = list.findIndex(r => r.student_id === s.id);
    pos[name] = i >= 0 ? i + 1 : null;
  }
  const feeMap = Object.fromEntries(fees.results.map(f => [f.month, f]));
  return {
    ...s,
    today: todayAtt.results[0]?.status || null,
    attendance: { present: att.results[0].p || 0, total: att.results[0].t || 0 },
    fees: lastMonths().map(mm => ({ month: mm, paid: feeMap[mm] || null })),
    results: res.results,
    positions: pos,
  };
}

// --- attendance ---
on('GET', '/api/attendance', STAFF, async ({ db, user, url }) => {
  const cid = url.searchParams.get('class_id'), date = url.searchParams.get('date') || today();
  const { results } = await db.prepare(`SELECT s.id, s.name, s.roll, s.father, s.phone, a.status FROM students s
    LEFT JOIN attendance a ON a.student_id = s.id AND a.date = ? WHERE s.school_id = ? AND s.class_id = ? AND s.active = 1 ORDER BY s.roll, s.name`)
    .bind(date, user.school_id, cid).all();
  return json({ date, students: results });
});
on('POST', '/api/attendance', STAFF, async ({ db, user, body }) => {
  const date = body.date || today();
  if (date > today()) return fail('آنے والی تاریخ کی حاضری نہیں لگ سکتی');
  const items = Object.entries(body.items || {}).filter(([, v]) => ['P', 'A', 'L'].includes(v));
  if (!items.length) return fail('کوئی حاضری نہیں');
  const ids = items.map(([k]) => +k);
  const { results } = await db.prepare(`SELECT id FROM students WHERE school_id = ? AND id IN (${ids.map(() => '?').join(',')})`).bind(user.school_id, ...ids).all();
  const ok = new Set(results.map(r => r.id));
  await db.batch(items.filter(([k]) => ok.has(+k)).map(([k, v]) =>
    db.prepare('INSERT INTO attendance (school_id, student_id, date, status) VALUES (?,?,?,?) ON CONFLICT(student_id, date) DO UPDATE SET status = excluded.status')
      .bind(user.school_id, +k, date, v)));
  return json({ ok: true });
});

// --- homework ---
on('GET', '/api/homework', STAFF, async ({ db, user, url }) => {
  const { results } = await db.prepare('SELECT * FROM homework WHERE school_id = ? AND class_id = ? ORDER BY date DESC, id DESC LIMIT 60')
    .bind(user.school_id, url.searchParams.get('class_id')).all();
  return json(results);
});
on('POST', '/api/homework', STAFF, async ({ db, user, body }) => {
  if (!body.class_id || !body.subject || !body.text) return fail('مضمون اور کام لکھیں');
  const cls = await db.prepare('SELECT id FROM classes WHERE id = ? AND school_id = ?').bind(body.class_id, user.school_id).first();
  if (!cls) return fail('کلاس نہیں ملی');
  await db.prepare('INSERT INTO homework (school_id, class_id, subject, text, date) VALUES (?,?,?,?,?)').bind(user.school_id, body.class_id, body.subject, body.text, today()).run();
  return json({ ok: true });
});
on('DELETE', '/api/homework/:id', ADMIN, async ({ db, user, p }) => {
  await db.prepare('DELETE FROM homework WHERE id = ? AND school_id = ?').bind(p.id, user.school_id).run();
  return json({ ok: true });
});

// --- marks ---
on('GET', '/api/marks', STAFF, async ({ db, user, url }) => {
  const cid = url.searchParams.get('class_id'), name = url.searchParams.get('name'), subject = url.searchParams.get('subject');
  const t = await db.prepare('SELECT * FROM tests WHERE school_id = ? AND class_id = ? AND name = ? AND subject = ?').bind(user.school_id, cid, name, subject).first();
  const { results } = await db.prepare(`SELECT s.id, s.name, s.roll, mk.marks FROM students s LEFT JOIN marks mk ON mk.student_id = s.id AND mk.test_id = ?
    WHERE s.school_id = ? AND s.class_id = ? AND s.active = 1 ORDER BY s.roll, s.name`).bind(t ? t.id : -1, user.school_id, cid).all();
  return json({ total: t ? t.total : null, students: results });
});
on('POST', '/api/marks', STAFF, async ({ db, user, body }) => {
  const { class_id, name, subject } = body, total = +body.total;
  if (!class_id || !name || !subject || !(total > 0)) return fail('معلومات نامکمل ہیں');
  const cls = await db.prepare('SELECT id FROM classes WHERE id = ? AND school_id = ?').bind(class_id, user.school_id).first();
  if (!cls) return fail('کلاس نہیں ملی');
  await db.prepare('INSERT INTO tests (school_id, class_id, name, subject, total) VALUES (?,?,?,?,?) ON CONFLICT(class_id, name, subject) DO UPDATE SET total = excluded.total')
    .bind(user.school_id, class_id, name, subject, total).run();
  const t = await db.prepare('SELECT id FROM tests WHERE class_id = ? AND name = ? AND subject = ?').bind(class_id, name, subject).first();
  const { results } = await db.prepare('SELECT id FROM students WHERE school_id = ? AND class_id = ?').bind(user.school_id, class_id).all();
  const ok = new Set(results.map(r => r.id));
  const st = [];
  for (const [sid, v] of Object.entries(body.marks || {})) {
    if (!ok.has(+sid)) continue;
    if (v === '' || v === null) st.push(db.prepare('DELETE FROM marks WHERE test_id = ? AND student_id = ?').bind(t.id, +sid));
    else st.push(db.prepare('INSERT INTO marks (test_id, student_id, marks) VALUES (?,?,?) ON CONFLICT(test_id, student_id) DO UPDATE SET marks = excluded.marks')
      .bind(t.id, +sid, Math.max(0, Math.min(total, +v))));
  }
  if (st.length) await db.batch(st);
  return json({ ok: true });
});

// --- fees ---
on('GET', '/api/fees', FIN, async ({ db, user, url }) => {
  const m = url.searchParams.get('month') || thisMonth();
  const { results } = await db.prepare(`SELECT s.id, s.name, s.father, s.phone, s.fee, c.name class_name, f.amount, f.paid_date FROM students s
    JOIN classes c ON c.id = s.class_id LEFT JOIN fees f ON f.student_id = s.id AND f.month = ?
    WHERE s.school_id = ? AND s.active = 1 ORDER BY c.name, s.roll`).bind(m, user.school_id).all();
  return json({ month: m, students: results });
});
on('POST', '/api/fees/pay', FIN, async ({ db, user, body }) => {
  const s = await db.prepare('SELECT fee FROM students WHERE id = ? AND school_id = ?').bind(body.student_id, user.school_id).first();
  if (!s) return fail('نہیں ملا', 404);
  const amt = body.amount != null && body.amount !== '' ? +body.amount : s.fee;
  await db.prepare('INSERT INTO fees (school_id, student_id, month, amount, paid_date) VALUES (?,?,?,?,?) ON CONFLICT(student_id, month) DO UPDATE SET amount = excluded.amount, paid_date = excluded.paid_date')
    .bind(user.school_id, body.student_id, body.month || thisMonth(), amt, /^\d{4}-\d{2}-\d{2}$/.test(body.paid_date || '') && body.paid_date <= today() ? body.paid_date : today()).run();
  return json({ ok: true });
});
on('POST', '/api/fees/unpay', ADMIN, async ({ db, user, body }) => {
  await db.prepare('DELETE FROM fees WHERE student_id = ? AND month = ? AND school_id = ?').bind(body.student_id, body.month, user.school_id).run();
  return json({ ok: true });
});

// --- backup: the whole school's data as one file (the desktop app saves one every day) ---
const BACKUP_TABLES = ['classes', 'students', 'attendance', 'homework', 'tests', 'fees', 'announcements', 'timetable', 'expenses', 'staff_att', 'leaves', 'messages', 'incomes', 'rec'];
on('GET', '/api/backup', FIN, async ({ db, user }) => {
  const sid = user.school_id, q = (sql, ...b) => db.prepare(sql).bind(...b).all().then(r => r.results);
  const school = await db.prepare('SELECT * FROM schools WHERE id = ?').bind(sid).first();
  const tables = {};
  for (const t of BACKUP_TABLES) tables[t] = await q(`SELECT * FROM ${t} WHERE school_id = ?`, sid);
  tables.marks = await q('SELECT m.* FROM marks m JOIN tests t ON t.id = m.test_id WHERE t.school_id = ?', sid);
  tables.users = await q('SELECT id, school_id, role, name, phone, active, salary, created FROM users WHERE school_id = ?', sid);
  return json({ app: 'Zahi School', version: 1, exported_at: new Date().toISOString(), school, tables });
});

// --- restore from a backup file (admin only, own school only). The app sends it in parts:
// start (removes the school's current data), then rows table by table. Settings and logins are kept.
const RESTORE_ORDER = ['classes', 'students', 'tests', 'marks', 'attendance', 'homework', 'fees', 'announcements', 'timetable', 'expenses', 'staff_att', 'leaves', 'messages', 'incomes', 'rec'];
const colCache = {};
async function cols(db, t) {
  if (!colCache[t]) colCache[t] = (await db.prepare(`PRAGMA table_info(${t})`).all()).results.map(c => c.name);
  return colCache[t];
}
on('POST', '/api/restore/start', ADMIN, async ({ db, user, body }) => {
  if (+body.school_id !== user.school_id) return fail('یہ بیک اپ کسی اور اسکول کا ہے — اپنے اسکول کی فائل چنیں');
  const sid = user.school_id;
  await db.batch([db.prepare('DELETE FROM marks WHERE test_id IN (SELECT id FROM tests WHERE school_id = ?)').bind(sid),
    db.prepare('DELETE FROM ann_seen WHERE ann_id IN (SELECT id FROM announcements WHERE school_id = ?)').bind(sid),
    ...RESTORE_ORDER.filter(t => t !== 'marks').map(t => db.prepare(`DELETE FROM ${t} WHERE school_id = ?`).bind(sid))]);
  return json({ ok: true });
});
on('POST', '/api/restore/rows', ADMIN, async ({ db, user, body }) => {
  const t = body.table, rows = Array.isArray(body.rows) ? body.rows.slice(0, 200) : [];
  if (!RESTORE_ORDER.includes(t)) return fail('غلط فائل');
  if (!rows.length) return json({ ok: true, n: 0 });
  const have = await cols(db, t), use = have.filter(c => c in rows[0] || c === 'school_id');
  const per = Math.max(1, Math.floor(90 / use.length)), st = [];
  const val = (r, c) => c === 'school_id' ? user.school_id : (r[c] === undefined || (typeof r[c] === 'object' && r[c] !== null) ? null : r[c]);
  for (let i = 0; i < rows.length; i += per) {
    const part = rows.slice(i, i + per), ph = part.map(() => '(' + use.map(() => '?').join(',') + ')').join(','), b = part.flatMap(r => use.map(c => val(r, c)));
    if (t === 'marks') st.push(db.prepare(`INSERT OR IGNORE INTO marks (${use.join(',')}) SELECT * FROM (VALUES ${ph}) WHERE column${use.indexOf('test_id') + 1} IN (SELECT id FROM tests WHERE school_id = ?)`).bind(...b, user.school_id));
    else st.push(db.prepare(`INSERT OR IGNORE INTO ${t} (${use.join(',')}) VALUES ${ph}`).bind(...b));
  }
  await db.batch(st);
  return json({ ok: true, n: rows.length });
});

// --- announcements ---
on('GET', '/api/announcements', STAFF, async ({ db, user }) => {
  const { results } = await db.prepare(`SELECT a.*, c.name class_name,
      (SELECT COUNT(*) FROM ann_seen x WHERE x.ann_id = a.id) seen,
      (SELECT COUNT(*) FROM students s WHERE s.school_id = a.school_id AND s.active = 1 AND (a.class_id IS NULL OR s.class_id = a.class_id)) target
    FROM announcements a LEFT JOIN classes c ON c.id = a.class_id WHERE a.school_id = ? ORDER BY a.id DESC LIMIT 50`).bind(user.school_id).all();
  return json(results);
});
on('POST', '/api/announcements', ADMIN, async ({ db, user, body }) => {
  if (!body.text) return fail('اعلان لکھیں');
  await db.prepare('INSERT INTO announcements (school_id, class_id, text, date) VALUES (?,?,?,?)').bind(user.school_id, body.class_id || null, body.text, today()).run();
  return json({ ok: true });
});
on('DELETE', '/api/announcements/:id', ADMIN, async ({ db, user, p }) => {
  await db.prepare('DELETE FROM announcements WHERE id = ? AND school_id = ?').bind(p.id, user.school_id).run();
  await db.prepare('DELETE FROM ann_seen WHERE ann_id = ?').bind(p.id).run();
  return json({ ok: true });
});

// --- promote a whole class ---
on('POST', '/api/promote', ADMIN, async ({ db, user, body }) => {
  if (!(await mustClass(db, user, body.from)) || !(await mustClass(db, user, body.to))) return fail('کلاس نہیں ملی');
  if (+body.from === +body.to) return fail('دونوں کلاسیں ایک ہی ہیں');
  const r = await db.prepare('UPDATE students SET class_id = ? WHERE class_id = ? AND school_id = ? AND active = 1').bind(body.to, body.from, user.school_id).run();
  return json({ moved: r.meta.changes });
});

// --- timetable ---
on('GET', '/api/timetable', STAFF, async ({ db, user, url }) => {
  const { results } = await db.prepare('SELECT day, period, subject, teacher, time FROM timetable WHERE school_id = ? AND class_id = ? ORDER BY day, period')
    .bind(user.school_id, url.searchParams.get('class_id')).all();
  return json(results);
});
on('POST', '/api/timetable', ADMIN, async ({ db, user, body }) => {
  if (!(await mustClass(db, user, body.class_id))) return fail('کلاس نہیں ملی');
  const rows = (body.rows || []).filter(r => r.subject && r.day >= 1 && r.day <= 6 && r.period >= 1 && r.period <= 10);
  await db.batch([
    db.prepare('DELETE FROM timetable WHERE school_id = ? AND class_id = ?').bind(user.school_id, body.class_id),
    ...rows.map(r => db.prepare('INSERT INTO timetable (school_id, class_id, day, period, subject, teacher, time) VALUES (?,?,?,?,?,?,?)')
      .bind(user.school_id, body.class_id, +r.day, +r.period, String(r.subject), String(r.teacher || ''), String(r.time || ''))),
  ]);
  return json({ ok: true });
});

// --- expenses ---
on('GET', '/api/expenses', FIN, async ({ db, user, url }) => {
  const m = url.searchParams.get('month') || thisMonth();
  const [ex, inc, oth] = await db.batch([
    db.prepare('SELECT * FROM expenses WHERE school_id = ? AND date LIKE ? ORDER BY date DESC, id DESC').bind(user.school_id, m + '%'),
    db.prepare('SELECT COALESCE(SUM(amount),0) amt FROM fees WHERE school_id = ? AND paid_date LIKE ?').bind(user.school_id, m + '%'),
    db.prepare('SELECT COALESCE(SUM(amount),0) amt FROM incomes WHERE school_id = ? AND date LIKE ?').bind(user.school_id, m + '%'),
  ]);
  return json({ month: m, items: ex.results, income: inc.results[0].amt + oth.results[0].amt, feeIncome: inc.results[0].amt, otherIncome: oth.results[0].amt });
});
on('POST', '/api/expenses', FIN, async ({ db, user, body }) => {
  const amt = Math.round(+body.amount);
  if (!body.category || !(amt > 0)) return fail('قسم اور رقم لکھیں');
  if (body.id) {
    if (user.role !== 'admin') return fail('پرانا اندراج صرف ایڈمن بدل سکتا ہے', 403);
    await db.prepare('UPDATE expenses SET date = ?, category = ?, amount = ?, note = ? WHERE id = ? AND school_id = ?').bind(body.date || today(), body.category, amt, body.note || '', +body.id, user.school_id).run();
    return json({ ok: true });
  }
  await db.prepare('INSERT INTO expenses (school_id, date, category, amount, note) VALUES (?,?,?,?,?)').bind(user.school_id, body.date || today(), body.category, amt, body.note || '').run();
  return json({ ok: true });
});
on('DELETE', '/api/expenses/:id', ADMIN, async ({ db, user, p }) => {
  await db.prepare('DELETE FROM expenses WHERE id = ? AND school_id = ?').bind(p.id, user.school_id).run();
  return json({ ok: true });
});

// --- staff attendance ---
on('GET', '/api/staff-att', ADMIN, async ({ db, user, url }) => {
  const date = url.searchParams.get('date') || today();
  const { results } = await db.prepare(`SELECT u.id, u.name, u.phone, a.status FROM users u LEFT JOIN staff_att a ON a.user_id = u.id AND a.date = ?
    WHERE u.school_id = ? AND u.role IN ${STAFF_ROLES} AND u.active = 1 ORDER BY u.name`).bind(date, user.school_id).all();
  const { results: month } = await db.prepare(`SELECT user_id, SUM(CASE WHEN status='P' THEN 1 ELSE 0 END) p, COUNT(*) t FROM staff_att
    WHERE school_id = ? AND date LIKE ? GROUP BY user_id`).bind(user.school_id, date.slice(0, 7) + '%').all();
  const mm = Object.fromEntries(month.map(r => [r.user_id, r]));
  return json({ date, staff: results.map(r => ({ ...r, month: mm[r.id] || { p: 0, t: 0 } })) });
});
on('POST', '/api/staff-att', ADMIN, async ({ db, user, body }) => {
  const date = body.date || today();
  if (date > today()) return fail('آنے والی تاریخ کی حاضری نہیں لگ سکتی');
  const items = Object.entries(body.items || {}).filter(([, v]) => ['P', 'A', 'L'].includes(v));
  const { results } = await db.prepare(`SELECT id FROM users WHERE school_id = ? AND role IN ${STAFF_ROLES}`).bind(user.school_id).all();
  const ok = new Set(results.map(r => r.id));
  const st = items.filter(([k]) => ok.has(+k)).map(([k, v]) => db.prepare('INSERT INTO staff_att (school_id, user_id, date, status) VALUES (?,?,?,?) ON CONFLICT(user_id, date) DO UPDATE SET status = excluded.status').bind(user.school_id, +k, date, v));
  if (st.length) await db.batch(st);
  return json({ ok: true });
});

// --- leave applications (parent -> school) ---
on('POST', '/api/leaves', ['parent'], async ({ db, user, body }) => {
  const k = await db.prepare('SELECT id FROM students WHERE id = ? AND school_id = ? AND phone = ? AND active = 1').bind(body.student_id, user.school_id, user.phone).first();
  if (!k) return fail('طالب علم نہیں ملا');
  if (!body.from_date || !body.to_date || !body.reason) return fail('تاریخیں اور وجہ لکھیں');
  if (body.to_date < body.from_date) return fail('آخری تاریخ پہلی تاریخ سے پہلے نہیں ہو سکتی');
  await db.prepare('INSERT INTO leaves (school_id, student_id, from_date, to_date, reason, created) VALUES (?,?,?,?,?,?)').bind(user.school_id, k.id, body.from_date, body.to_date, String(body.reason).slice(0, 500), today()).run();
  return json({ ok: true });
});
on('GET', '/api/leaves', STAFF, async ({ db, user, url }) => {
  const st = url.searchParams.get('status') || 'pending';
  const { results } = await db.prepare(`SELECT l.*, s.name, s.father, s.phone, c.name class_name FROM leaves l JOIN students s ON s.id = l.student_id JOIN classes c ON c.id = s.class_id
    WHERE l.school_id = ? ${st === 'all' ? '' : 'AND l.status = ?'} ORDER BY l.id DESC LIMIT 100`).bind(...(st === 'all' ? [user.school_id] : [user.school_id, st])).all();
  return json(results);
});
on('POST', '/api/leaves/:id', STAFF, async ({ db, user, p, body }) => {
  if (!['approved', 'rejected'].includes(body.status)) return fail('غلط حالت');
  const l = await db.prepare('SELECT * FROM leaves WHERE id = ? AND school_id = ?').bind(p.id, user.school_id).first();
  if (!l) return fail('درخواست نہیں ملی', 404);
  await db.prepare('UPDATE leaves SET status = ? WHERE id = ?').bind(body.status, l.id).run();
  if (body.status === 'approved') {
    const st = [];
    for (let d = new Date(l.from_date + 'T00:00:00Z'); d <= new Date(l.to_date + 'T00:00:00Z') && st.length < 60; d.setUTCDate(d.getUTCDate() + 1)) {
      if (d.getUTCDay() === 0) continue;
      st.push(db.prepare("INSERT INTO attendance (school_id, student_id, date, status) VALUES (?,?,?,'L') ON CONFLICT(student_id, date) DO UPDATE SET status = 'L'")
        .bind(user.school_id, l.student_id, d.toISOString().slice(0, 10)));
    }
    if (st.length) await db.batch(st);
  }
  return json({ ok: true });
});

// --- messages (parent -> school, school replies) ---
on('POST', '/api/messages', ['parent'], async ({ db, user, body }) => {
  const k = await db.prepare('SELECT id FROM students WHERE id = ? AND school_id = ? AND phone = ? AND active = 1').bind(body.student_id, user.school_id, user.phone).first();
  if (!k || !body.text) return fail('پیغام لکھیں');
  await db.prepare('INSERT INTO messages (school_id, student_id, text, date) VALUES (?,?,?,?)').bind(user.school_id, k.id, String(body.text).slice(0, 1000), today()).run();
  return json({ ok: true });
});
on('GET', '/api/messages', ADMIN, async ({ db, user, url }) => {
  const open = url.searchParams.get('open') !== '0';
  const { results } = await db.prepare(`SELECT m.*, s.name, s.father, s.phone, c.name class_name FROM messages m JOIN students s ON s.id = m.student_id JOIN classes c ON c.id = s.class_id
    WHERE m.school_id = ? ${open ? 'AND m.reply IS NULL' : ''} ORDER BY m.id DESC LIMIT 100`).bind(user.school_id).all();
  return json(results);
});
on('POST', '/api/messages/:id/reply', ADMIN, async ({ db, user, p, body }) => {
  if (!body.reply) return fail('جواب لکھیں');
  await db.prepare('UPDATE messages SET reply = ?, reply_date = ? WHERE id = ? AND school_id = ?').bind(String(body.reply).slice(0, 1000), today(), p.id, user.school_id).run();
  return json({ ok: true });
});

// --- smart insights for the principal ---
on('GET', '/api/insights', ADMIN, async ({ db, user }) => {
  const sid = user.school_id, m = thisMonth(), months = lastMonths(3), from7 = daysAgo(6), from6m = lastMonths(6)[5];
  const [lowAtt, recent, fees, studs, marks, trend, feeTrend, exp, pend, msgs] = await db.batch([
    db.prepare(`SELECT a.student_id id, SUM(CASE WHEN a.status='P' THEN 1 ELSE 0 END) p, COUNT(*) t FROM attendance a JOIN students s ON s.id = a.student_id AND s.active = 1
      WHERE a.school_id = ? AND a.date LIKE ? GROUP BY a.student_id HAVING t >= 5 AND p * 1.0 / t < 0.75`).bind(sid, m + '%'),
    db.prepare('SELECT student_id id, date, status FROM attendance WHERE school_id = ? AND date >= ? ORDER BY date DESC').bind(sid, daysAgo(14)),
    db.prepare(`SELECT student_id id, month FROM fees WHERE school_id = ? AND month IN (?,?,?)`).bind(sid, ...months),
    db.prepare('SELECT s.id, s.name, s.father, s.phone, s.class_id, s.adm_date, c.name class_name FROM students s JOIN classes c ON c.id = s.class_id WHERE s.school_id = ? AND s.active = 1').bind(sid),
    db.prepare(`SELECT t.id tid, t.class_id, t.name, t.total, mk.student_id, mk.marks FROM tests t JOIN marks mk ON mk.test_id = t.id WHERE t.school_id = ?`).bind(sid),
    db.prepare(`SELECT date, SUM(CASE WHEN status='P' THEN 1 ELSE 0 END) p, COUNT(*) t FROM attendance WHERE school_id = ? AND date >= ? GROUP BY date ORDER BY date`).bind(sid, from7),
    db.prepare('SELECT month, SUM(amount) amt FROM fees WHERE school_id = ? AND month >= ? GROUP BY month ORDER BY month').bind(sid, from6m),
    db.prepare('SELECT COALESCE(SUM(amount),0) amt FROM expenses WHERE school_id = ? AND date LIKE ?').bind(sid, m + '%'),
    db.prepare("SELECT COUNT(*) n FROM leaves WHERE school_id = ? AND status = 'pending'").bind(sid),
    db.prepare('SELECT COUNT(*) n FROM messages WHERE school_id = ? AND reply IS NULL').bind(sid),
  ]);
  const S = Object.fromEntries(studs.results.map(s => [s.id, s]));
  const pick = (id, extra) => S[id] ? { id, name: S[id].name, class_name: S[id].class_name, father: S[id].father, phone: S[id].phone, ...extra } : null;
  // 3 or more absences in a row (most recent marked days)
  const seq = {};
  for (const r of recent.results) (seq[r.id] ??= []).push(r.status);
  const streak = Object.entries(seq).map(([id, a]) => { let n = 0; for (const x of a) { if (x === 'A') n++; else break; } return [id, n]; }).filter(([, n]) => n >= 3).map(([id, n]) => pick(+id, { days: n })).filter(Boolean);
  // fees unpaid for 2+ of the last 3 months (ignoring months before admission)
  const paid = new Set(fees.results.map(f => f.id + '|' + f.month));
  const defaulters = studs.results.map(s => { const due = months.filter(mm => !(s.adm_date && s.adm_date.slice(0, 7) > mm) && !paid.has(s.id + '|' + mm)); return due.length >= 2 ? pick(s.id, { months: due.length }) : null; }).filter(Boolean);
  // latest test per class: weak (<50%) and toppers
  const latest = {};
  for (const r of marks.results) { const k = r.class_id; if (!latest[k] || r.tid > latest[k].tid) latest[k] = { tid: r.tid, name: r.name }; }
  const agg = {};
  for (const r of marks.results) { const L = latest[r.class_id]; if (!L || r.name !== L.name) continue; const a = (agg[r.student_id] ??= { got: 0, tot: 0, cls: r.class_id }); a.got += r.marks; a.tot += r.total; }
  const scored = Object.entries(agg).filter(([id]) => S[id]).map(([id, a]) => ({ id: +id, pct: Math.round(a.got / a.tot * 100), cls: a.cls }));
  const weak = scored.filter(x => x.pct < 50).sort((a, b) => a.pct - b.pct).map(x => pick(x.id, { pct: x.pct, test: latest[x.cls].name }));
  const toppers = [];
  for (const c of new Set(scored.map(x => x.cls))) { const best = scored.filter(x => x.cls === c).sort((a, b) => b.pct - a.pct)[0]; toppers.push(pick(best.id, { pct: best.pct, test: latest[c].name })); }
  const income = (feeTrend.results.find(f => f.month === m) || {}).amt || 0;
  return json({
    lowAttendance: lowAtt.results.map(r => pick(r.id, { pct: Math.round(r.p / r.t * 100) })).filter(Boolean),
    absentStreak: streak, defaulters, weak, toppers: toppers.filter(Boolean),
    attendanceTrend: trend.results, feeTrend: feeTrend.results,
    money: { income, expense: exp.results[0].amt },
    pendingLeaves: pend.results[0].n, openMessages: msgs.results[0].n,
    birthdays: (await db.prepare("SELECT s.id, s.name, s.father, s.phone, c.name class_name FROM students s JOIN classes c ON c.id = s.class_id WHERE s.school_id = ? AND s.active = 1 AND substr(s.dob, 6, 5) = ?").bind(sid, today().slice(5)).all()).results,
  });
});

// --- setup a Zahi super admin (needs SETUP_KEY) ---
on('POST', '/api/setup-super', null, async ({ db, body, env }) => {
  if (!env.SETUP_KEY || body.key !== env.SETUP_KEY) return fail('سیٹ اپ کی چابی غلط ہے', 403);
  if (!body.name || !body.phone || String(body.password || '').length < 8) return fail('نام، فون اور کم از کم 8 حروف کا پاس ورڈ لکھیں');
  const ex = await db.prepare("SELECT id FROM users WHERE role = 'super' AND phone = ? AND active = 1").bind(normPhone(body.phone)).first();
  if (ex) return fail('اس نمبر کا سپر ایڈمن پہلے سے ہے');
  await newUser(db, 0, 'super', body.name, body.phone, String(body.password));
  return json({ ok: true });
});

// --- super admin: every school ---
on('GET', '/api/super/schools', SUPER, async ({ db }) => {
  const m = thisMonth();
  const { results } = await db.prepare(`SELECT sc.id, sc.name, sc.slug, sc.active, sc.created, sc.color,
      (SELECT COUNT(*) FROM students s WHERE s.school_id = sc.id AND s.active = 1) students,
      (SELECT COUNT(*) FROM users u WHERE u.school_id = sc.id AND u.role IN ('teacher','accountant') AND u.active = 1) staff,
      (SELECT COUNT(*) FROM users u WHERE u.school_id = sc.id AND u.role = 'parent' AND u.active = 1) parents,
      (SELECT name || ' · ' || phone FROM users u WHERE u.school_id = sc.id AND u.role = 'admin' AND u.active = 1 ORDER BY id LIMIT 1) admin,
      (SELECT MAX(date) FROM attendance a WHERE a.school_id = sc.id) last_att,
      (SELECT COALESCE(SUM(amount),0) FROM fees f WHERE f.school_id = sc.id AND f.month = ?) fees_month
    FROM schools sc ORDER BY sc.id`).bind(m).all();
  return json(results);
});
on('POST', '/api/super/schools', SUPER, async ({ db, body }) => {
  const { school, name, phone, password } = body;
  if (!school || !name || !phone || String(password || '').length < 6) return fail('تمام خانے بھریں، پاس ورڈ کم از کم 6 حروف');
  const slug = String(body.slug || '').toLowerCase().replace(/[^a-z0-9-]/g, '') || null;
  if (slug && (SHARED_HOSTS.has(slug) || await db.prepare('SELECT id FROM schools WHERE slug = ?').bind(slug).first())) return fail('یہ لنک کا نام پہلے سے استعمال میں ہے');
  const s = await db.prepare('INSERT INTO schools (name, slug) VALUES (?, ?)').bind(school, slug).run();
  await newUser(db, s.meta.last_row_id, 'admin', name, phone, String(password));
  return json({ id: s.meta.last_row_id });
});
on('GET', '/api/super/schools/:id', SUPER, async ({ db, p }) => {
  const sc = await db.prepare('SELECT id, name, slug, color, phone, address, logo, msg_lang, active FROM schools WHERE id = ?').bind(p.id).first();
  return sc ? json(sc) : fail('نہیں ملا', 404);
});
on('POST', '/api/super/schools/:id', SUPER, async ({ db, p, body }) => {
  // full school settings from the super admin: name, phone, address, colour, message language, logo
  if (body.name !== undefined) {
    if (!String(body.name).trim()) return fail('نام لکھیں');
    const color = /^#[0-9a-fA-F]{6}$/.test(body.color || '') ? body.color : null;
    await db.prepare('UPDATE schools SET name = ?, phone = ?, address = ?, color = COALESCE(?, color), msg_lang = ? WHERE id = ?')
      .bind(String(body.name).trim(), body.phone || '', body.address || '', color, body.msg_lang === 'en' ? 'en' : 'ur', p.id).run();
  }
  if (body.logo !== undefined) {
    const logo = String(body.logo || '');
    if (logo && (!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(logo) || logo.length > 300000)) return fail('لوگو کی تصویر درست نہیں یا بہت بڑی ہے');
    await db.prepare('UPDATE schools SET logo = ? WHERE id = ?').bind(logo || null, p.id).run();
  }
  if (body.active !== undefined) {
    await db.prepare('UPDATE schools SET active = ? WHERE id = ?').bind(body.active ? 1 : 0, p.id).run();
    if (!body.active) await db.prepare('DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE school_id = ?)').bind(p.id).run();
  }
  if (body.slug !== undefined) {
    const slug = String(body.slug || '').toLowerCase().replace(/[^a-z0-9-]/g, '') || null;
    if (slug && (SHARED_HOSTS.has(slug) || await db.prepare('SELECT id FROM schools WHERE slug = ? AND id <> ?').bind(slug, p.id).first())) return fail('یہ لنک کا نام پہلے سے استعمال میں ہے');
    await db.prepare('UPDATE schools SET slug = ? WHERE id = ?').bind(slug, p.id).run();
  }
  return json({ ok: true });
});
on('POST', '/api/super/schools/:id/admin-password', SUPER, async ({ db, p, body }) => {
  const a = await db.prepare("SELECT id, phone FROM users WHERE school_id = ? AND role = 'admin' AND active = 1 ORDER BY id LIMIT 1").bind(p.id).first();
  if (!a) return fail('اس اسکول کا ایڈمن نہیں ملا', 404);
  if (body.password && String(body.password).length < 6) return fail('پاس ورڈ کم از کم 6 حروف');
  const pass = body.password ? String(body.password) : randPin() + randPin(), salt = randHex(16);
  await db.prepare('UPDATE users SET pass_hash = ?, salt = ? WHERE id = ?').bind(await hashPass(pass, salt), salt, a.id).run();
  await db.prepare('DELETE FROM sessions WHERE user_id = ?').bind(a.id).run();
  return json({ phone: a.phone, password: pass });
});

// --- accounts: other income, salaries, cash book, yearly report ---
on('GET', '/api/incomes', FIN, async ({ db, user, url }) => {
  const m = url.searchParams.get('month') || thisMonth();
  const { results } = await db.prepare('SELECT * FROM incomes WHERE school_id = ? AND date LIKE ? ORDER BY date DESC, id DESC').bind(user.school_id, m + '%').all();
  return json(results);
});
on('POST', '/api/incomes', FIN, async ({ db, user, body }) => {
  const amt = Math.round(+body.amount);
  if (!body.category || !(amt > 0)) return fail('قسم اور رقم لکھیں');
  if (body.id) {
    if (user.role !== 'admin') return fail('پرانا اندراج صرف ایڈمن بدل سکتا ہے', 403);
    await db.prepare('UPDATE incomes SET date = ?, category = ?, amount = ?, note = ? WHERE id = ? AND school_id = ?').bind(body.date || today(), body.category, amt, body.note || '', +body.id, user.school_id).run();
    return json({ ok: true });
  }
  await db.prepare('INSERT INTO incomes (school_id, date, category, amount, note) VALUES (?,?,?,?,?)').bind(user.school_id, body.date || today(), body.category, amt, body.note || '').run();
  return json({ ok: true });
});
on('DELETE', '/api/incomes/:id', ADMIN, async ({ db, user, p }) => {
  await db.prepare('DELETE FROM incomes WHERE id = ? AND school_id = ?').bind(p.id, user.school_id).run();
  return json({ ok: true });
});
on('GET', '/api/salaries', FIN, async ({ db, user, url }) => {
  const m = url.searchParams.get('month') || thisMonth();
  const { results } = await db.prepare(`SELECT u.id, u.name, u.phone, u.role, u.salary,
      (SELECT e.id FROM expenses e WHERE e.user_id = u.id AND e.salary_month = ? LIMIT 1) paid_id,
      (SELECT e.amount FROM expenses e WHERE e.user_id = u.id AND e.salary_month = ? LIMIT 1) paid_amount,
      (SELECT e.date FROM expenses e WHERE e.user_id = u.id AND e.salary_month = ? LIMIT 1) paid_date,
      (SELECT COUNT(*) FROM staff_att a WHERE a.user_id = u.id AND a.date LIKE ? AND a.status = 'A') absents
    FROM users u WHERE u.school_id = ? AND u.role IN ${STAFF_ROLES} AND u.active = 1 ORDER BY u.name`).bind(m, m, m, m + '%', user.school_id).all();
  return json({ month: m, staff: results });
});
on('POST', '/api/salaries/pay', FIN, async ({ db, user, body }) => {
  const u = await db.prepare(`SELECT id, name, salary FROM users WHERE id = ? AND school_id = ? AND role IN ${STAFF_ROLES}`).bind(body.user_id, user.school_id).first();
  if (!u) return fail('نہیں ملا', 404);
  const m = body.month || thisMonth(), amt = Math.round(+(body.amount ?? u.salary));
  if (!(amt > 0)) return fail('تنخواہ کی رقم لکھیں');
  const ex = await db.prepare('SELECT id FROM expenses WHERE user_id = ? AND salary_month = ?').bind(u.id, m).first();
  if (ex) return fail('اس مہینے کی تنخواہ پہلے ادا ہو چکی ہے');
  await db.prepare("INSERT INTO expenses (school_id, date, category, amount, note, user_id, salary_month) VALUES (?,?,'تنخواہ',?,?,?,?)").bind(user.school_id, today(), amt, u.name + ' — ' + m, u.id, m).run();
  return json({ ok: true });
});
on('GET', '/api/accounts/day', FIN, async ({ db, user, url }) => {
  const d = url.searchParams.get('date') || today(), sid = user.school_id;
  const [fees, inc, exp] = await db.batch([
    db.prepare('SELECT f.amount, f.month, s.name, c.name class_name FROM fees f JOIN students s ON s.id = f.student_id JOIN classes c ON c.id = s.class_id WHERE f.school_id = ? AND f.paid_date = ? ORDER BY c.name, s.name').bind(sid, d),
    db.prepare('SELECT category, amount, note FROM incomes WHERE school_id = ? AND date = ?').bind(sid, d),
    db.prepare('SELECT category, amount, note FROM expenses WHERE school_id = ? AND date = ?').bind(sid, d),
  ]);
  return json({ date: d, fees: fees.results, incomes: inc.results, expenses: exp.results });
});
on('GET', '/api/accounts/year', FIN, async ({ db, user, url }) => {
  const y = url.searchParams.get('year') || today().slice(0, 4), sid = user.school_id;
  const [fees, inc, exp, cats] = await db.batch([
    db.prepare("SELECT substr(paid_date,1,7) m, SUM(amount) amt FROM fees WHERE school_id = ? AND paid_date LIKE ? GROUP BY m").bind(sid, y + '%'),
    db.prepare("SELECT substr(date,1,7) m, SUM(amount) amt FROM incomes WHERE school_id = ? AND date LIKE ? GROUP BY m").bind(sid, y + '%'),
    db.prepare("SELECT substr(date,1,7) m, SUM(amount) amt FROM expenses WHERE school_id = ? AND date LIKE ? GROUP BY m").bind(sid, y + '%'),
    db.prepare("SELECT category, SUM(amount) amt FROM expenses WHERE school_id = ? AND date LIKE ? GROUP BY category ORDER BY amt DESC").bind(sid, y + '%'),
  ]);
  const map = r => Object.fromEntries(r.results.map(x => [x.m, x.amt]));
  const F = map(fees), I = map(inc), E = map(exp);
  const months = Array.from({ length: 12 }, (_, i) => `${y}-${String(i + 1).padStart(2, '0')}`).filter(m => m <= thisMonth());
  return json({ year: y, months: months.map(m => ({ month: m, fees: F[m] || 0, other: I[m] || 0, expense: E[m] || 0 })), categories: cats.results });
});

// --- monthly attendance register and class result sheet ---
on('GET', '/api/attendance/month', STAFF, async ({ db, user, url }) => {
  const cid = url.searchParams.get('class_id'), m = url.searchParams.get('month') || thisMonth();
  const [st, at] = await db.batch([
    db.prepare('SELECT id, name, roll FROM students WHERE school_id = ? AND class_id = ? AND active = 1 ORDER BY roll, name').bind(user.school_id, cid),
    db.prepare('SELECT a.student_id, a.date, a.status FROM attendance a JOIN students s ON s.id = a.student_id WHERE a.school_id = ? AND s.class_id = ? AND a.date LIKE ?').bind(user.school_id, cid, m + '%'),
  ]);
  const map = {};
  for (const r of at.results) (map[r.student_id] ??= {})[r.date.slice(8)] = r.status;
  return json({ month: m, students: st.results.map(s => ({ ...s, days: map[s.id] || {} })) });
});
on('GET', '/api/results/class', STAFF, async ({ db, user, url }) => {
  const cid = url.searchParams.get('class_id'), name = url.searchParams.get('name');
  const [st, mk] = await db.batch([
    db.prepare('SELECT id, name, roll, father, comment FROM students WHERE school_id = ? AND class_id = ? AND active = 1 ORDER BY roll, name').bind(user.school_id, cid),
    db.prepare('SELECT t.subject, t.total, mk.student_id, mk.marks FROM tests t LEFT JOIN marks mk ON mk.test_id = t.id WHERE t.school_id = ? AND t.class_id = ? AND t.name = ? ORDER BY t.subject').bind(user.school_id, cid, name),
  ]);
  const subjects = [...new Map(mk.results.map(r => [r.subject, r.total])).entries()].map(([subject, total]) => ({ subject, total }));
  const rows = st.results.map(s => {
    const marks = {}; let got = 0, tot = 0;
    for (const r of mk.results) if (r.student_id === s.id && r.marks != null) { marks[r.subject] = r.marks; got += r.marks; tot += r.total; }
    return { ...s, marks, got, tot, pct: tot ? Math.round(got / tot * 100) : null };
  });
  const ranked = rows.filter(r => r.tot).sort((a, b) => b.got - a.got);
  rows.forEach(r => { r.pos = r.tot ? ranked.findIndex(x => x.id === r.id) + 1 : null; });
  return json({ name, subjects, rows });
});

// --- parent ---
on('GET', '/api/parent', ['parent'], async ({ db, user }) => {
  const { results: kids } = await db.prepare(`SELECT s.*, c.name class_name FROM students s JOIN classes c ON c.id = s.class_id
    WHERE s.school_id = ? AND s.phone = ? AND s.active = 1 ORDER BY s.name`).bind(user.school_id, user.phone).all();
  const out = [];
  for (const k of kids) {
    const d = await studentDetail(db, k);
    const { results: hw } = await db.prepare('SELECT subject, text, date FROM homework WHERE class_id = ? ORDER BY date DESC, id DESC LIMIT 20').bind(k.class_id).all();
    const { results: ann } = await db.prepare('SELECT id, text, date FROM announcements WHERE school_id = ? AND (class_id IS NULL OR class_id = ?) ORDER BY id DESC LIMIT 10').bind(user.school_id, k.class_id).all();
    if (ann.length) await db.batch(ann.map(a => db.prepare('INSERT OR IGNORE INTO ann_seen (ann_id, student_id) VALUES (?,?)').bind(a.id, k.id)));
    const [tt, lv, ms] = await db.batch([
      db.prepare('SELECT day, period, subject, teacher, time FROM timetable WHERE class_id = ? ORDER BY day, period').bind(k.class_id),
      db.prepare('SELECT * FROM leaves WHERE student_id = ? ORDER BY id DESC LIMIT 10').bind(k.id),
      db.prepare('SELECT * FROM messages WHERE student_id = ? ORDER BY id DESC LIMIT 10').bind(k.id),
    ]);
    out.push({ ...d, homework: hw, announcements: ann, timetable: tt.results, leaves: lv.results, messages: ms.results });
  }
  return json({ kids: out, today: today() });
});

registerModules({ on, json, fail, today, thisMonth, PERMS });

// ---------- main ----------
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const sub = url.hostname.split('.')[0].toLowerCase();
    // On *.zahi.pk only school.zahi.pk and links made in super admin open Zahi School.
    // Anything else goes to its own site if it has one (www, products), otherwise a "no such school" page.
    if (url.hostname.endsWith('.zahi.pk') && sub !== 'school' && !(await isSchoolSlug(env.DB, sub))) {
      try { const r = await fetch(req); if (r.status < 520) return r; } catch (e) {}
      return new Response(NOT_FOUND_PAGE, { status: 404, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
    }
    if (url.pathname === '/.well-known/assetlinks.json') return new Response(ASSETLINKS, { headers: { 'content-type': 'application/json' } });
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(req);
    const db = env.DB;
    try {
      await ensureSchema(db);
      for (const r of routes) {
        if (r.method !== req.method) continue;
        const m = url.pathname.match(r.re);
        if (!m) continue;
        const p = Object.fromEntries(r.keys.map((k, i) => [k, +m[i + 1]]));
        let user = null;
        if (r.roles) {
          user = await auth(req, db);
          if (!user) return fail('دوبارہ لاگ ان کریں', 401);
        }
        let body = {};
        if (req.method === 'POST') { try { body = await req.json(); } catch { body = {}; } }
        if (user) {
          const pc = permCheck(user, req.method, url.pathname, body);
          if (pc === false || (pc === null && !r.roles.includes(user.role))) return fail('اس کام کی اجازت نہیں — ایڈمن سے رابطہ کریں', 403);
        }
        return await r.fn({ db, env, req, url, user, body, p });
      }
      return fail('نہیں ملا', 404);
    } catch (e) {
      console.error(e);
      return fail('سرور میں مسئلہ: ' + (e.message || e), 500);
    }
  },
};
