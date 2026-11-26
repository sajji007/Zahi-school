// Zahi School — server (Cloudflare Worker + D1)
import SCHEMA from '../schema.sql';

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const fail = (msg, status = 400) => json({ error: msg }, status);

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

let schemaReady = false;
async function ensureSchema(db) {
  if (schemaReady) return;
  const stmts = SCHEMA.split(';').map(s => s.replace(/--.*$/gm, '').trim()).filter(Boolean);
  await db.batch(stmts.map(s => db.prepare(s)));
  schemaReady = true;
}

async function auth(req, db) {
  const h = req.headers.get('authorization') || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : '';
  if (!token) return null;
  const row = await db.prepare(
    `SELECT u.id, u.school_id, u.role, u.name, u.phone FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token = ? AND s.expires > datetime('now') AND u.active = 1`).bind(token).first();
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
const ANY = ['admin', 'teacher', 'parent'];

// --- public ---
on('POST', '/api/setup', null, async ({ db, body, env }) => {
  if (!env.SETUP_KEY) return fail('SETUP_KEY ابھی سیٹ نہیں کی گئی', 403);
  if (body.key !== env.SETUP_KEY) return fail('سیٹ اپ کی چابی غلط ہے', 403);
  const { school, name, phone, password } = body;
  if (!school || !name || !phone || !password || String(password).length < 6) return fail('تمام خانے بھریں، پاس ورڈ کم از کم 6 حروف');
  const s = await db.prepare('INSERT INTO schools (name) VALUES (?)').bind(school).run();
  const sid = s.meta.last_row_id;
  await newUser(db, sid, 'admin', name, phone, password);
  return json({ ok: true, school_id: sid });
});

on('POST', '/api/login', null, async ({ db, body }) => {
  const phone = normPhone(body.phone);
  const pass = String(body.password || '');
  if (!phone || !pass) return fail('فون اور پاس ورڈ لکھیں');
  const { results } = await db.prepare('SELECT * FROM users WHERE phone = ? AND active = 1').bind(phone).all();
  for (const u of results) {
    if ((await hashPass(pass, u.salt)) === u.pass_hash) {
      const token = randHex(32);
      await db.prepare("INSERT INTO sessions (token, user_id, expires) VALUES (?,?,datetime('now','+30 days'))").bind(token, u.id).run();
      return json({ token });
    }
  }
  return fail('فون نمبر یا پاس ورڈ / PIN غلط ہے', 401);
});

// --- any logged-in user ---
on('POST', '/api/logout', ANY, async ({ db, user }) => {
  await db.prepare('DELETE FROM sessions WHERE token = ?').bind(user.token).run();
  return json({ ok: true });
});
on('GET', '/api/me', ANY, async ({ db, user }) => {
  const school = await db.prepare('SELECT id, name FROM schools WHERE id = ?').bind(user.school_id).first();
  const { results: classes } = await db.prepare('SELECT id, name FROM classes WHERE school_id = ? ORDER BY name').bind(user.school_id).all();
  return json({ user: { id: user.id, role: user.role, name: user.name, phone: user.phone }, school, classes, today: today(), months: lastMonths() });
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
  await db.prepare('UPDATE schools SET name = ? WHERE id = ?').bind(body.name, user.school_id).run();
  return json({ ok: true });
});
on('POST', '/api/classes', ADMIN, async ({ db, user, body }) => {
  const name = String(body.name || '').trim();
  if (!name) return fail('کلاس کا نام لکھیں');
  const ex = await db.prepare('SELECT id FROM classes WHERE school_id = ? AND name = ?').bind(user.school_id, name).first();
  if (ex) return fail('یہ کلاس پہلے سے ہے');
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
  const { results } = await db.prepare("SELECT id, name, phone FROM users WHERE school_id = ? AND role = 'teacher' AND active = 1 ORDER BY name").bind(user.school_id).all();
  return json(results);
});
on('POST', '/api/teachers', ADMIN, async ({ db, user, body }) => {
  if (!body.name || !body.phone) return fail('نام اور فون لکھیں');
  const pass = body.password && String(body.password).length >= 4 ? String(body.password) : randPin() + randPin();
  await newUser(db, user.school_id, 'teacher', body.name, body.phone, pass);
  return json({ ok: true, password: pass });
});
on('DELETE', '/api/teachers/:id', ADMIN, async ({ db, user, p }) => {
  await db.prepare("UPDATE users SET active = 0 WHERE id = ? AND school_id = ? AND role = 'teacher'").bind(p.id, user.school_id).run();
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
on('GET', '/api/students', STAFF, async ({ db, user, url }) => {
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
  if (!class_id || !name || !father || !phone) return fail('تمام ضروری خانے بھریں');
  const cls = await db.prepare('SELECT id FROM classes WHERE id = ? AND school_id = ?').bind(class_id, user.school_id).first();
  if (!cls) return fail('کلاس نہیں ملی');
  const ph = normPhone(phone);
  let newId = id;
  if (id) {
    await db.prepare('UPDATE students SET class_id=?, name=?, father=?, phone=?, roll=?, fee=? WHERE id=? AND school_id=?')
      .bind(class_id, name, father, ph, roll || null, +fee || 0, id, user.school_id).run();
  } else {
    const r = await db.prepare('INSERT INTO students (school_id, class_id, name, father, phone, roll, fee) VALUES (?,?,?,?,?,?,?)')
      .bind(user.school_id, class_id, name, father, ph, roll || null, +fee || 0).run();
    newId = r.meta.last_row_id;
  }
  // parent account for this phone (one per phone per school)
  let pin = null;
  const parent = await db.prepare("SELECT id FROM users WHERE school_id = ? AND role = 'parent' AND phone = ? AND active = 1").bind(user.school_id, ph).first();
  if (!parent) { pin = randPin(); await newUser(db, user.school_id, 'parent', father, ph, pin); }
  return json({ id: newId, pin });
});
on('GET', '/api/students/:id', STAFF, async ({ db, user, p }) => {
  const s = await db.prepare('SELECT s.*, c.name class_name FROM students s JOIN classes c ON c.id = s.class_id WHERE s.id = ? AND s.school_id = ? AND s.active = 1').bind(p.id, user.school_id).first();
  if (!s) return fail('طالب علم نہیں ملا', 404);
  return json(await studentDetail(db, s));
});
on('POST', '/api/students/:id/comment', STAFF, async ({ db, user, p, body }) => {
  await db.prepare('UPDATE students SET comment = ? WHERE id = ? AND school_id = ?').bind(String(body.comment || ''), p.id, user.school_id).run();
  return json({ ok: true });
});
on('POST', '/api/students/:id/pin', ADMIN, async ({ db, user, p }) => {
  const s = await db.prepare('SELECT phone, father FROM students WHERE id = ? AND school_id = ?').bind(p.id, user.school_id).first();
  if (!s) return fail('نہیں ملا', 404);
  const pin = randPin(), salt = randHex(16);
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
on('DELETE', '/api/homework/:id', STAFF, async ({ db, user, p }) => {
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
on('GET', '/api/fees', ADMIN, async ({ db, user, url }) => {
  const m = url.searchParams.get('month') || thisMonth();
  const { results } = await db.prepare(`SELECT s.id, s.name, s.father, s.phone, s.fee, c.name class_name, f.amount, f.paid_date FROM students s
    JOIN classes c ON c.id = s.class_id LEFT JOIN fees f ON f.student_id = s.id AND f.month = ?
    WHERE s.school_id = ? AND s.active = 1 ORDER BY c.name, s.roll`).bind(m, user.school_id).all();
  return json({ month: m, students: results });
});
on('POST', '/api/fees/pay', ADMIN, async ({ db, user, body }) => {
  const s = await db.prepare('SELECT fee FROM students WHERE id = ? AND school_id = ?').bind(body.student_id, user.school_id).first();
  if (!s) return fail('نہیں ملا', 404);
  const amt = body.amount != null && body.amount !== '' ? +body.amount : s.fee;
  await db.prepare('INSERT INTO fees (school_id, student_id, month, amount, paid_date) VALUES (?,?,?,?,?) ON CONFLICT(student_id, month) DO UPDATE SET amount = excluded.amount, paid_date = excluded.paid_date')
    .bind(user.school_id, body.student_id, body.month || thisMonth(), amt, today()).run();
  return json({ ok: true });
});
on('POST', '/api/fees/unpay', ADMIN, async ({ db, user, body }) => {
  await db.prepare('DELETE FROM fees WHERE student_id = ? AND month = ? AND school_id = ?').bind(body.student_id, body.month, user.school_id).run();
  return json({ ok: true });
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
    out.push({ ...d, homework: hw, announcements: ann });
  }
  return json({ kids: out, today: today() });
});

// ---------- main ----------
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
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
          if (!r.roles.includes(user.role)) return fail('اس کام کی اجازت نہیں', 403);
        }
        let body = {};
        if (req.method === 'POST') { try { body = await req.json(); } catch { body = {}; } }
        return await r.fn({ db, env, req, url, user, body, p });
      }
      return fail('نہیں ملا', 404);
    } catch (e) {
      console.error(e);
      return fail('سرور میں مسئلہ: ' + (e.message || e), 500);
    }
  },
};
