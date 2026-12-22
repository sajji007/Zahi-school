// Zahi School — newer modules: Front Desk, Complaints, Tasks, HR (staff leave, advances, payroll),
// Transport, Library, Stationery POS, Download Center, LMS (lessons, quizzes), Datesheet, Events,
// fee settings and the big dashboard.
//
// Most of these are lists of simple records, so they share one table ("rec"): each row has a kind,
// a status, a date, two reference numbers, a number, a title and the rest as JSON. The same code runs
// on the school's own computer (LAN, SQLite file) and later on Cloudflare (D1) unchanged.

export const MODULE_MIGRATIONS = [
  // v7
  [`CREATE TABLE IF NOT EXISTS rec (
      id INTEGER PRIMARY KEY AUTOINCREMENT, school_id INTEGER NOT NULL, kind TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT '', date TEXT NOT NULL DEFAULT '', ref1 INTEGER, ref2 INTEGER,
      num REAL NOT NULL DEFAULT 0, title TEXT NOT NULL DEFAULT '', data TEXT NOT NULL DEFAULT '{}',
      by_user INTEGER, created TEXT NOT NULL DEFAULT (datetime('now')))`,
   'CREATE INDEX IF NOT EXISTS rec_kind ON rec(school_id, kind, date)',
   'CREATE INDEX IF NOT EXISTS rec_ref ON rec(school_id, kind, ref1, ref2)',
   'ALTER TABLE students ADD COLUMN route_id INTEGER'],
];

export const MODULE_PERMS = ['front', 'complaints', 'tasks', 'hr', 'transport', 'library', 'pos', 'downloads', 'lms', 'exams2'];

// who may see / change each kind. "perm" is the module key an admin can tick for a staff member.
// own: rows a staff member sees even without the module (their own tasks, leaves, complaints).
const KINDS = {
  visitor:   { perm: 'front',      read: ['admin', 'accountant'], write: ['admin', 'accountant'] },
  complaint: { perm: 'complaints', read: ['admin'], write: ['admin', 'teacher', 'accountant', 'parent'], own: true, parentRef2: true },
  task:      { perm: 'tasks',      read: ['admin'], write: ['admin'], ownRef1: true },
  sleave:    { perm: 'hr',         read: ['admin'], write: ['admin', 'teacher', 'accountant'], ownRef1: true },
  advance:   { perm: 'hr',         read: ['admin', 'accountant'], write: ['admin', 'accountant'] },
  route:     { perm: 'transport',  read: ['admin', 'accountant', 'teacher'], write: ['admin'] },
  book:      { perm: 'library',    read: ['admin', 'teacher', 'accountant'], write: ['admin'] },
  issue:     { perm: 'library',    read: ['admin', 'teacher', 'accountant'], write: [] },
  item:      { perm: 'pos',        read: ['admin', 'accountant'], write: ['admin'] },
  sale:      { perm: 'pos',        read: ['admin', 'accountant'], write: [] },
  file:      { perm: 'downloads',  read: ['admin', 'teacher', 'accountant', 'parent'], write: ['admin', 'teacher'], parentClass: true },
  lesson:    { perm: 'lms',        read: ['admin', 'teacher', 'parent'], write: ['admin', 'teacher'], parentClass: true },
  quiz:      { perm: 'lms',        read: ['admin', 'teacher', 'parent'], write: ['admin', 'teacher'], parentClass: true },
  attempt:   { perm: 'lms',        read: ['admin', 'teacher'], write: [] },
  exam:      { perm: 'exams2',     read: ['admin', 'teacher', 'accountant', 'parent'], write: ['admin', 'teacher'], parentClass: true },
  event:     { perm: null,         read: ['admin', 'teacher', 'accountant', 'parent'], write: ['admin'] },
  tfee:      { perm: 'transport',  read: ['admin', 'accountant'], write: [] },
};
const MAX_DATA = 3 * 1024 * 1024; // files kept small (about 2 MB) so the school database stays light

export function registerModules({ on, json, fail, today, thisMonth, PERMS }) {
  for (const k of MODULE_PERMS) if (!PERMS.includes(k)) PERMS.push(k);
  const perms = u => { try { return u.perms ? JSON.parse(u.perms) : null; } catch { return null; } };
  // role default, or the admin's ticks for this staff member
  const allowed = (u, list, perm) => {
    if (u.role === 'admin') return true;
    const p = perms(u);
    if (p && perm && ['teacher', 'accountant'].includes(u.role)) return p.includes(perm);
    return list.includes(u.role);
  };
  const parse = r => { let d = {}; try { d = JSON.parse(r.data || '{}'); } catch {} return { ...r, data: d }; };
  const kidsOf = async (db, u) => (await db.prepare('SELECT id, class_id FROM students WHERE school_id = ? AND phone = ? AND active = 1').bind(u.school_id, u.phone).all()).results;
  const addIncome = (db, sid, category, amount, note, date) => db.prepare('INSERT INTO incomes (school_id, date, category, amount, note) VALUES (?,?,?,?,?)').bind(sid, date || today(), category, Math.round(amount), note || '').run();
  const getCfg = async (db, sid, k, def) => { const r = await db.prepare('SELECT v FROM meta WHERE school_id = ? AND k = ?').bind(sid, k).first(); try { return r ? JSON.parse(r.v) : def; } catch { return def; } };
  const setCfg = (db, sid, k, v) => db.prepare('INSERT INTO meta (school_id, k, v) VALUES (?,?,?) ON CONFLICT(school_id, k) DO UPDATE SET v = excluded.v').bind(sid, k, JSON.stringify(v)).run();
  const ANYONE = ['admin', 'teacher', 'accountant', 'parent'];
  // parents get the quiz without the right answers (scored on the server)
  const hideAns = (u, r) => { if (u.role === 'parent' && r.kind === 'quiz' && Array.isArray(r.data.questions)) r.data = { ...r.data, questions: r.data.questions.map(({ a, ...q }) => q) }; return r; };

  // ---------- generic records ----------
  for (const [kind, K] of Object.entries(KINDS)) {
    on('GET', '/api/rec/' + kind, ANYONE, async ({ db, user, url }) => {
      const full = allowed(user, K.read, K.perm) && !(user.role === 'parent' && (K.parentClass || K.parentRef2));
      const q = url.searchParams, args = [user.school_id, kind];
      let sql = 'SELECT * FROM rec WHERE school_id = ? AND kind = ?';
      if (!full) {
        if (user.role === 'parent' && (K.parentClass || K.parentRef2)) {
          const kids = await kidsOf(db, user);
          if (!kids.length) return json([]);
          if (K.parentClass) { const cl = [...new Set(kids.map(k => k.class_id))]; sql += ` AND (ref1 IS NULL OR ref1 IN (${cl.map(() => '?').join(',')}))`; args.push(...cl); }
          else { sql += ` AND ref2 IN (${kids.map(() => '?').join(',')})`; args.push(...kids.map(k => k.id)); }
        } else if (K.ownRef1) { sql += ' AND ref1 = ?'; args.push(user.id); }
        else if (K.own) { sql += ' AND by_user = ?'; args.push(user.id); }
        else return fail('اس کام کی اجازت نہیں — ایڈمن سے رابطہ کریں', 403);
      }
      for (const f of ['status', 'ref1', 'ref2']) if (q.get(f)) { sql += ` AND ${f} = ?`; args.push(q.get(f)); }
      if (q.get('from')) { sql += ' AND date >= ?'; args.push(q.get('from')); }
      if (q.get('to')) { sql += ' AND date <= ?'; args.push(q.get('to')); }
      if (q.get('q')) { sql += ' AND (title LIKE ? OR data LIKE ?)'; args.push('%' + q.get('q') + '%', '%' + q.get('q') + '%'); }
      sql += ' ORDER BY ' + (['item', 'book', 'route'].includes(kind) ? 'title' : 'date DESC, id DESC') + ' LIMIT ' + Math.min(+q.get('limit') || 500, 2000);
      const { results } = await db.prepare(sql).bind(...args).all();
      // the file itself is fetched separately, lists stay light
      return json(results.map(parse).map(r => { if (r.data && r.data.b64) { r.data = { ...r.data, b64: undefined, has_file: true }; } return hideAns(user, r); }));
    });
    on('GET', '/api/rec/' + kind + '/:id', ANYONE, async ({ db, user, p }) => {
      const r = await db.prepare('SELECT * FROM rec WHERE id = ? AND school_id = ? AND kind = ?').bind(p.id, user.school_id, kind).first();
      if (!r) return fail('نہیں ملا', 404);
      const full = allowed(user, K.read, K.perm) && !(user.role === 'parent' && (K.parentClass || K.parentRef2));
      if (!full) {
        if (user.role === 'parent' && K.parentClass) { const kids = await kidsOf(db, user); if (r.ref1 && !kids.some(k => k.class_id === r.ref1)) return fail('نہیں ملا', 404); }
        else if (K.ownRef1 ? r.ref1 !== user.id : r.by_user !== user.id) return fail('نہیں ملا', 404);
      }
      return json(hideAns(user, parse(r)));
    });
    if (!K.write.length) continue;
    on('POST', '/api/rec/' + kind, ANYONE, async ({ db, user, body }) => {
      const canAll = allowed(user, K.write, K.perm);
      const ownOk = (K.own || K.ownRef1) && K.write.includes(user.role);
      if (!canAll && !ownOk && !(user.role === 'parent' && K.write.includes('parent'))) return fail('اس کام کی اجازت نہیں — ایڈمن سے رابطہ کریں', 403);
      const data = body.data && typeof body.data === 'object' ? body.data : {};
      const ds = JSON.stringify(data);
      if (ds.length > MAX_DATA) return fail('فائل بہت بڑی ہے — 2 MB تک کی فائل لگائیں');
      let ref1 = body.ref1 === '' || body.ref1 == null ? null : +body.ref1, ref2 = body.ref2 === '' || body.ref2 == null ? null : +body.ref2;
      // a staff member's own leave / a parent's complaint about their own child
      if (kind === 'sleave' && user.role !== 'admin') ref1 = user.id;
      if (user.role === 'parent') { const kids = await kidsOf(db, user); if (!kids.some(k => k.id === ref2)) ref2 = kids[0] ? kids[0].id : null; }
      const title = String(body.title || '').slice(0, 300), status = String(body.status || ''), date = /^\d{4}-\d\d-\d\d/.test(body.date || '') ? String(body.date).slice(0, 16) : today(), num = +body.num || 0;
      if (!title && !['sleave', 'advance'].includes(kind)) return fail('نام / عنوان لکھیں');
      if (body.id) {
        const old = await db.prepare('SELECT * FROM rec WHERE id = ? AND school_id = ? AND kind = ?').bind(+body.id, user.school_id, kind).first();
        if (!old) return fail('نہیں ملا', 404);
        // editing is the admin's; others may only update what is theirs (task status, own pending leave)
        if (user.role !== 'admin') {
          if (kind === 'task' && old.ref1 === user.id) { await db.prepare('UPDATE rec SET status = ?, data = ? WHERE id = ?').bind(status || old.status, JSON.stringify({ ...JSON.parse(old.data || '{}'), note: data.note || '' }), old.id).run(); return json({ ok: true, id: old.id }); }
          if (!(old.by_user === user.id && (old.status === '' || old.status === 'pending' || old.status === 'open'))) return fail('پرانا اندراج صرف ایڈمن بدل سکتا ہے', 403);
        }
        await db.prepare('UPDATE rec SET status = ?, date = ?, ref1 = ?, ref2 = ?, num = ?, title = ?, data = ? WHERE id = ?').bind(status, date, ref1, ref2, num, title, ds, old.id).run();
        return json({ ok: true, id: old.id });
      }
      const st = user.role === 'admin' ? status : (kind === 'sleave' ? 'pending' : kind === 'complaint' ? 'open' : status);
      const r = await db.prepare('INSERT INTO rec (school_id, kind, status, date, ref1, ref2, num, title, data, by_user) VALUES (?,?,?,?,?,?,?,?,?,?)')
        .bind(user.school_id, kind, st, date, ref1, ref2, num, title, ds, user.id).run();
      return json({ ok: true, id: r.meta.last_row_id });
    });
    on('POST', '/api/rec/' + kind + '/:id/status', ANYONE, async ({ db, user, p, body }) => {
      const old = await db.prepare('SELECT * FROM rec WHERE id = ? AND school_id = ? AND kind = ?').bind(p.id, user.school_id, kind).first();
      if (!old) return fail('نہیں ملا', 404);
      const mine = kind === 'task' && old.ref1 === user.id;
      if (!allowed(user, K.write, K.perm) && !mine) return fail('اس کام کی اجازت نہیں', 403);
      if (kind === 'sleave' && user.role !== 'admin') return fail('چھٹی کی منظوری صرف ایڈمن دے سکتا ہے', 403);
      const d = JSON.parse(old.data || '{}');
      if (body.note) d.reply = String(body.note).slice(0, 1000);
      d.status_at = today();
      await db.prepare('UPDATE rec SET status = ?, data = ? WHERE id = ?').bind(String(body.status || ''), JSON.stringify(d), old.id).run();
      return json({ ok: true });
    });
    on('DELETE', '/api/rec/' + kind + '/:id', ['admin'], async ({ db, user, p }) => {
      await db.prepare('DELETE FROM rec WHERE id = ? AND school_id = ? AND kind = ?').bind(p.id, user.school_id, kind).run();
      return json({ ok: true });
    });
  }

  // ---------- Stationery / uniform POS ----------
  on('POST', '/api/pos/sell', ['admin', 'accountant'], async ({ db, user, body }) => {
    if (!allowed(user, KINDS.sale.read, 'pos')) return fail('اس کام کی اجازت نہیں', 403);
    const lines = (body.items || []).filter(x => +x.qty > 0);
    if (!lines.length) return fail('کوئی چیز نہیں چنی');
    const out = [];
    for (const l of lines) {
      const it = await db.prepare("SELECT * FROM rec WHERE id = ? AND school_id = ? AND kind = 'item'").bind(+l.id, user.school_id).first();
      if (!it) return fail('چیز نہیں ملی', 404);
      if (it.num < +l.qty) return fail(`${it.title}: اسٹاک میں صرف ${it.num} ہے`);
      const d = JSON.parse(it.data || '{}');
      out.push({ id: it.id, name: it.title, qty: +l.qty, price: +d.price || 0, cost: +d.cost || 0 });
    }
    const sub = out.reduce((a, x) => a + x.qty * x.price, 0), disc = Math.max(0, Math.min(sub, Math.round(+body.discount || 0))), total = sub - disc;
    let stu = null;
    if (body.student_id) stu = await db.prepare('SELECT id, name FROM students WHERE id = ? AND school_id = ?').bind(+body.student_id, user.school_id).first();
    await db.batch(out.map(x => db.prepare('UPDATE rec SET num = num - ? WHERE id = ?').bind(x.qty, x.id)));
    const r = await db.prepare("INSERT INTO rec (school_id, kind, status, date, ref2, num, title, data, by_user) VALUES (?,'sale','paid',?,?,?,?,?,?)")
      .bind(user.school_id, today(), stu ? stu.id : null, total, stu ? stu.name : (body.customer || 'کاؤنٹر'), JSON.stringify({ items: out, subtotal: sub, discount: disc }), user.id).run();
    if (total > 0) await addIncome(db, user.school_id, 'کتابیں / یونیفارم', total, `فروخت #${r.meta.last_row_id}` + (stu ? ' — ' + stu.name : ''));
    return json({ ok: true, id: r.meta.last_row_id, total, items: out, subtotal: sub, discount: disc, student: stu });
  });
  on('POST', '/api/pos/stock', ['admin'], async ({ db, user, body }) => {
    await db.prepare("UPDATE rec SET num = num + ? WHERE id = ? AND school_id = ? AND kind = 'item'").bind(Math.round(+body.qty || 0), +body.id, user.school_id).run();
    return json({ ok: true });
  });

  // ---------- Library ----------
  on('POST', '/api/lib/issue', ['admin', 'teacher', 'accountant'], async ({ db, user, body }) => {
    if (!allowed(user, KINDS.book.read, 'library')) return fail('اس کام کی اجازت نہیں', 403);
    const b = await db.prepare("SELECT * FROM rec WHERE id = ? AND school_id = ? AND kind = 'book'").bind(+body.book_id, user.school_id).first();
    const s = await db.prepare('SELECT id, name FROM students WHERE id = ? AND school_id = ?').bind(+body.student_id, user.school_id).first();
    if (!b || !s) return fail('کتاب یا طالب علم نہیں ملا', 404);
    const out = (await db.prepare("SELECT COUNT(*) n FROM rec WHERE school_id = ? AND kind = 'issue' AND ref1 = ? AND status = 'issued'").bind(user.school_id, b.id).first()).n;
    if (out >= (b.num || 1)) return fail('اس کتاب کی تمام کاپیاں جاری ہیں');
    const due = /^\d{4}-\d\d-\d\d$/.test(body.due || '') ? body.due : (() => { const d = new Date(Date.now() + 5 * 3600e3 + 14 * 864e5); return d.toISOString().slice(0, 10); })();
    await db.prepare("INSERT INTO rec (school_id, kind, status, date, ref1, ref2, title, data, by_user) VALUES (?,'issue','issued',?,?,?,?,?,?)")
      .bind(user.school_id, today(), b.id, s.id, b.title, JSON.stringify({ student: s.name, due }), user.id).run();
    return json({ ok: true });
  });
  on('POST', '/api/lib/return', ['admin', 'teacher', 'accountant'], async ({ db, user, body }) => {
    if (!allowed(user, KINDS.book.read, 'library')) return fail('اس کام کی اجازت نہیں', 403);
    const r = await db.prepare("SELECT * FROM rec WHERE id = ? AND school_id = ? AND kind = 'issue'").bind(+body.id, user.school_id).first();
    if (!r || r.status !== 'issued') return fail('یہ کتاب جاری نہیں', 404);
    const d = JSON.parse(r.data || '{}'), fine = Math.max(0, Math.round(+body.fine || 0));
    d.returned = today(); d.fine = fine;
    await db.prepare("UPDATE rec SET status = 'returned', num = ?, data = ? WHERE id = ?").bind(fine, JSON.stringify(d), r.id).run();
    if (fine > 0) await addIncome(db, user.school_id, 'جرمانہ', fine, `لائبریری — ${r.title} (${d.student || ''})`);
    return json({ ok: true });
  });

  // ---------- Transport ----------
  on('GET', '/api/transport', ['admin', 'accountant', 'teacher'], async ({ db, user, url }) => {
    if (!allowed(user, KINDS.route.read, 'transport')) return fail('اس کام کی اجازت نہیں', 403);
    const m = url.searchParams.get('month') || thisMonth();
    const [rt, st, pd] = await db.batch([
      db.prepare("SELECT * FROM rec WHERE school_id = ? AND kind = 'route' ORDER BY title").bind(user.school_id),
      db.prepare('SELECT s.id, s.name, s.father, s.phone, s.route_id, s.roll, c.name class_name FROM students s JOIN classes c ON c.id = s.class_id WHERE s.school_id = ? AND s.active = 1 AND s.route_id IS NOT NULL ORDER BY s.name').bind(user.school_id),
      db.prepare("SELECT ref2, num, date FROM rec WHERE school_id = ? AND kind = 'tfee' AND title = ?").bind(user.school_id, m),
    ]);
    const paid = Object.fromEntries(pd.results.map(x => [x.ref2, x]));
    return json({ month: m, routes: rt.results.map(parse), students: st.results.map(s => ({ ...s, paid: paid[s.id] || null })) });
  });
  on('POST', '/api/transport/assign', ['admin'], async ({ db, user, body }) => {
    const rid = body.route_id ? +body.route_id : null;
    if (rid && !(await db.prepare("SELECT id FROM rec WHERE id = ? AND school_id = ? AND kind = 'route'").bind(rid, user.school_id).first())) return fail('روٹ نہیں ملا', 404);
    await db.prepare('UPDATE students SET route_id = ? WHERE id = ? AND school_id = ?').bind(rid, +body.student_id, user.school_id).run();
    return json({ ok: true });
  });
  on('POST', '/api/transport/pay', ['admin', 'accountant'], async ({ db, user, body }) => {
    if (!allowed(user, KINDS.tfee.read, 'transport')) return fail('اس کام کی اجازت نہیں', 403);
    const m = /^\d{4}-\d\d$/.test(body.month || '') ? body.month : thisMonth();
    const s = await db.prepare('SELECT s.id, s.name, s.route_id FROM students s WHERE s.id = ? AND s.school_id = ?').bind(+body.student_id, user.school_id).first();
    if (!s || !s.route_id) return fail('یہ طالب علم کسی روٹ پر نہیں', 404);
    const rt = await db.prepare("SELECT * FROM rec WHERE id = ? AND school_id = ? AND kind = 'route'").bind(s.route_id, user.school_id).first();
    const fee = Math.round(+body.amount || JSON.parse(rt.data || '{}').fee || 0);
    if (await db.prepare("SELECT id FROM rec WHERE school_id = ? AND kind = 'tfee' AND ref2 = ? AND title = ?").bind(user.school_id, s.id, m).first()) return fail('اس مہینے کی وین فیس پہلے وصول ہو چکی');
    await db.prepare("INSERT INTO rec (school_id, kind, status, date, ref1, ref2, num, title, by_user) VALUES (?,'tfee','paid',?,?,?,?,?,?)").bind(user.school_id, today(), rt.id, s.id, fee, m, user.id).run();
    if (fee > 0) await addIncome(db, user.school_id, 'ٹرانسپورٹ فیس', fee, `${s.name} — ${m}`);
    return json({ ok: true, amount: fee });
  });

  // ---------- LMS quiz ----------
  on('POST', '/api/quiz/:id/attempt', ['parent', 'admin', 'teacher'], async ({ db, user, p, body }) => {
    const qz = await db.prepare("SELECT * FROM rec WHERE id = ? AND school_id = ? AND kind = 'quiz'").bind(p.id, user.school_id).first();
    if (!qz) return fail('ٹیسٹ نہیں ملا', 404);
    let sid = +body.student_id || null;
    if (user.role === 'parent') { const kids = await kidsOf(db, user); const fit = kids.filter(k => !qz.ref1 || k.class_id === qz.ref1); if (!fit.some(k => k.id === sid)) sid = fit[0] ? fit[0].id : null; }
    if (!sid) return fail('طالب علم نہیں ملا');
    const qs = JSON.parse(qz.data || '{}').questions || [], ans = body.answers || [];
    const score = qs.reduce((a, q, i) => a + (+ans[i] === +q.a ? 1 : 0), 0);
    await db.prepare("DELETE FROM rec WHERE school_id = ? AND kind = 'attempt' AND ref1 = ? AND ref2 = ?").bind(user.school_id, qz.id, sid).run();
    await db.prepare("INSERT INTO rec (school_id, kind, status, date, ref1, ref2, num, title, data, by_user) VALUES (?,'attempt','done',?,?,?,?,?,?,?)")
      .bind(user.school_id, today(), qz.id, sid, score, qz.title, JSON.stringify({ answers: ans, total: qs.length }), user.id).run();
    return json({ ok: true, score, total: qs.length });
  });

  // ---------- HR: payroll sheet (salary, attendance, leaves, advances) ----------
  on('GET', '/api/hr/payroll', ['admin', 'accountant'], async ({ db, user, url }) => {
    if (!allowed(user, KINDS.advance.read, 'hr')) return fail('اس کام کی اجازت نہیں', 403);
    const m = url.searchParams.get('month') || thisMonth();
    const { results } = await db.prepare(`SELECT u.id, u.name, u.phone, u.role, COALESCE(u.salary,0) salary,
        (SELECT COUNT(*) FROM staff_att a WHERE a.user_id = u.id AND a.date LIKE ? AND a.status = 'P') present,
        (SELECT COUNT(*) FROM staff_att a WHERE a.user_id = u.id AND a.date LIKE ? AND a.status = 'A') absent,
        (SELECT COUNT(*) FROM staff_att a WHERE a.user_id = u.id AND a.date LIKE ? AND a.status = 'L') leave,
        (SELECT COALESCE(SUM(num),0) FROM rec r WHERE r.school_id = u.school_id AND r.kind = 'advance' AND r.ref1 = u.id AND r.status != 'recovered') advance,
        (SELECT e.amount FROM expenses e WHERE e.user_id = u.id AND e.salary_month = ? LIMIT 1) paid_amount,
        (SELECT e.date FROM expenses e WHERE e.user_id = u.id AND e.salary_month = ? LIMIT 1) paid_date
      FROM users u WHERE u.school_id = ? AND u.role IN ('teacher','accountant') AND u.active = 1 ORDER BY u.name`).bind(m + '%', m + '%', m + '%', m, m, user.school_id).all();
    return json({ month: m, staff: results });
  });
  // a staff member's own view: attendance this month, leaves, payslips
  on('GET', '/api/hr/me', ['teacher', 'accountant'], async ({ db, user }) => {
    const m = thisMonth();
    const [att, lv, pay] = await db.batch([
      db.prepare("SELECT status, COUNT(*) n FROM staff_att WHERE user_id = ? AND date LIKE ? GROUP BY status").bind(user.id, m + '%'),
      db.prepare("SELECT * FROM rec WHERE school_id = ? AND kind = 'sleave' AND ref1 = ? ORDER BY id DESC LIMIT 20").bind(user.school_id, user.id),
      db.prepare('SELECT salary_month month, amount, date FROM expenses WHERE user_id = ? AND salary_month IS NOT NULL ORDER BY salary_month DESC LIMIT 12').bind(user.id),
    ]);
    const u = await db.prepare('SELECT salary FROM users WHERE id = ?').bind(user.id).first();
    return json({ month: m, att: Object.fromEntries(att.results.map(x => [x.status, x.n])), leaves: lv.results.map(parse), payslips: pay.results, salary: u ? u.salary : 0 });
  });

  // ---------- fee settings: due date and late fee ----------
  on('GET', '/api/fee-config', ['admin', 'accountant', 'parent', 'teacher'], async ({ db, user }) => json(await getCfg(db, user.school_id, 'fee_cfg', { due_day: 10, late_fee: 0 })));
  on('POST', '/api/fee-config', ['admin'], async ({ db, user, body }) => {
    const v = { due_day: Math.min(28, Math.max(1, Math.round(+body.due_day || 10))), late_fee: Math.max(0, Math.round(+body.late_fee || 0)) };
    await setCfg(db, user.school_id, 'fee_cfg', v);
    return json(v);
  });

  // ---------- the big dashboard ----------
  on('GET', '/api/dash2', ['admin'], async ({ db, user }) => {
    const sid = user.school_id, t = today(), m = thisMonth();
    const q = (sql, ...a) => db.prepare(sql).bind(...a);
    const [stu, staff, fam, posted, recv, due, att, satt, cashIn, cashInc, cashOut, adm, vis, cmp, tasks, routes, bus, tdue, issued, overdue, sales, low, events, exams, bday] = await db.batch([
      q('SELECT SUM(active = 1) a, COUNT(*) n FROM students WHERE school_id = ?', sid),
      q("SELECT COUNT(*) n, SUM(role = 'teacher') t FROM users WHERE school_id = ? AND role IN ('teacher','accountant') AND active = 1", sid),
      q('SELECT COUNT(DISTINCT phone) n, COUNT(*) - COUNT(DISTINCT phone) sib FROM students WHERE school_id = ? AND active = 1', sid),
      q('SELECT COALESCE(SUM(fee),0) amt FROM students WHERE school_id = ? AND active = 1', sid),
      q('SELECT COALESCE(SUM(f.amount),0) amt FROM fees f WHERE f.school_id = ? AND f.month = ?', sid, m),
      q('SELECT COUNT(*) n, COALESCE(SUM(fee),0) amt FROM students s WHERE school_id = ? AND active = 1 AND fee > 0 AND NOT EXISTS (SELECT 1 FROM fees f WHERE f.student_id = s.id AND f.month = ?)', sid, m),
      q("SELECT COUNT(*) marked, SUM(a.status = 'P') p FROM attendance a JOIN students s ON s.id = a.student_id WHERE a.school_id = ? AND a.date = ? AND s.active = 1", sid, t),
      q("SELECT COUNT(*) marked, SUM(status = 'P') p FROM staff_att WHERE school_id = ? AND date = ?", sid, t),
      q('SELECT paid_date d, SUM(amount) amt FROM fees WHERE school_id = ? AND paid_date LIKE ? GROUP BY paid_date', sid, m + '%'),
      q('SELECT date d, SUM(amount) amt FROM incomes WHERE school_id = ? AND date LIKE ? GROUP BY date', sid, m + '%'),
      q('SELECT date d, SUM(amount) amt FROM expenses WHERE school_id = ? AND date LIKE ? GROUP BY date', sid, m + '%'),
      q("SELECT substr(adm_date,1,7) m, COUNT(*) n FROM students WHERE school_id = ? AND adm_date IS NOT NULL AND adm_date != '' GROUP BY 1 ORDER BY 1 DESC LIMIT 12", sid),
      q("SELECT COUNT(*) n FROM rec WHERE school_id = ? AND kind = 'visitor' AND date LIKE ?", sid, t + '%'),
      q("SELECT COUNT(*) n FROM rec WHERE school_id = ? AND kind = 'complaint' AND status != 'done'", sid),
      q("SELECT r.*, u.name who FROM rec r LEFT JOIN users u ON u.id = r.ref1 WHERE r.school_id = ? AND r.kind = 'task' AND r.status != 'done' ORDER BY r.date LIMIT 5", sid),
      q("SELECT COUNT(*) n FROM rec WHERE school_id = ? AND kind = 'route'", sid),
      q('SELECT COUNT(*) n FROM students WHERE school_id = ? AND active = 1 AND route_id IS NOT NULL', sid),
      q("SELECT COUNT(*) n FROM students s WHERE school_id = ? AND active = 1 AND route_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM rec r WHERE r.kind = 'tfee' AND r.ref2 = s.id AND r.title = ?)", sid, m),
      q("SELECT COUNT(*) n FROM rec WHERE school_id = ? AND kind = 'issue' AND status = 'issued'", sid),
      q("SELECT COUNT(*) n FROM rec WHERE school_id = ? AND kind = 'issue' AND status = 'issued' AND json_extract(data,'$.due') < ?", sid, t),
      q("SELECT COALESCE(SUM(num),0) amt, COUNT(*) n FROM rec WHERE school_id = ? AND kind = 'sale' AND date = ?", sid, t),
      q("SELECT title, num FROM rec WHERE school_id = ? AND kind = 'item' AND num <= COALESCE(json_extract(data,'$.min'), 5) ORDER BY num LIMIT 5", sid),
      q("SELECT date, title FROM rec WHERE school_id = ? AND kind = 'event' AND date >= ? ORDER BY date LIMIT 5", sid, t),
      q("SELECT date, title, ref1 FROM rec WHERE school_id = ? AND kind = 'exam' AND date >= ? ORDER BY date LIMIT 3", sid, t),
      q("SELECT name FROM students WHERE school_id = ? AND active = 1 AND substr(dob,6,5) = ?", sid, t.slice(5)),
    ]);
    const days = {}; const add = (rows, k) => rows.forEach(r => { const d = (r.d || '').slice(0, 10); (days[d] ||= { in: 0, out: 0 })[k] += r.amt || 0; });
    add(cashIn.results, 'in'); add(cashInc.results, 'in'); add(cashOut.results, 'out');
    const s0 = stu.results[0], f0 = fam.results[0];
    return json({
      today: t, month: m,
      students: { active: s0.a || 0, total: s0.n || 0 }, staff: { n: staff.results[0].n || 0, teachers: staff.results[0].t || 0 },
      families: { n: f0.n || 0, siblings: f0.sib || 0 },
      fee: { posted: posted.results[0].amt, received: recv.results[0].amt, receivable: due.results[0].amt, defaulters: due.results[0].n },
      att: { marked: att.results[0].marked || 0, present: att.results[0].p || 0 }, staffAtt: { marked: satt.results[0].marked || 0, present: satt.results[0].p || 0 },
      cash: Object.entries(days).sort().map(([d, v]) => ({ d, ...v })),
      admissions: adm.results.reverse(),
      visitorsToday: vis.results[0].n, openComplaints: cmp.results[0].n, tasks: tasks.results.map(parse),
      transport: { routes: routes.results[0].n, students: bus.results[0].n, unpaid: tdue.results[0].n },
      library: { issued: issued.results[0].n, overdue: overdue.results[0].n },
      pos: { salesToday: sales.results[0].amt, countToday: sales.results[0].n, low: low.results },
      events: events.results, exams: exams.results, birthdays: bday.results.map(x => x.name),
    });
  });
}
