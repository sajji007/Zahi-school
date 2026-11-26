// Zahi School — app (talks to the server at /api)
{
const SUBJ = ['اردو', 'ریاضی', 'انگریزی', 'سائنس', 'اسلامیات', 'معاشرتی علوم'];
const TESTS = ['ماہانہ ٹیسٹ', 'سہ ماہی امتحان', 'سالانہ امتحان'];
const AT = { P: 'حاضر', A: 'غیر حاضر', L: 'چھٹی' };
const NAVS = {
  admin: [['dash', 'ہوم'], ['students', 'طلبہ'], ['fees', 'فیس'], ['ann', 'اعلانات'], ['more', 'مزید']],
  teacher: [['att', 'حاضری'], ['hw', 'ہوم ورک'], ['marks', 'نمبر'], ['more', 'مزید']],
  parent: [['pHome', 'ہوم'], ['pHw', 'ہوم ورک'], ['pResult', 'رزلٹ'], ['pFee', 'فیس']],
};
const PARENT_OF = { stuForm: 'students', stuView: 'students', teachers: 'more', classes: 'more', settings: 'more', password: 'more' };

let token = null, me = null, view = 'login', P = {}, S = {}, armed = '';
try { token = localStorage.getItem('zs_token'); } catch (e) {}

const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rs = n => Number(n || 0).toLocaleString('en-US');
const fmtD = s => { if (!s) return ''; const [, m, d] = s.split('-'); return `${+d}/${+m}`; };
const mName = m => new Date(m + '-01T00:00:00').toLocaleDateString('ur-PK', { month: 'long', year: 'numeric' });
const longDate = () => new Date().toLocaleDateString('ur-PK', { weekday: 'long', day: 'numeric', month: 'long' });
const grade = p => p >= 90 ? 'A+' : p >= 80 ? 'A' : p >= 70 ? 'B' : p >= 60 ? 'C' : p >= 50 ? 'D' : 'F';
const phone92 = p => { let d = String(p || '').replace(/\D/g, ''); if (d.startsWith('0')) d = '92' + d.slice(1); return d; };
const wa = (p, t) => `https://wa.me/${phone92(p)}?text=${encodeURIComponent(t)}`;
const waBtn = (p, t, label = 'واٹس ایپ') => `<a class="wa" href="${esc(wa(p, t))}" target="_blank" rel="noopener">${label}</a>`;
const school = () => me?.school?.name || '';
const sig = () => `\n— ${school()}`;
const classes = () => me?.classes || [];
const clsName = id => classes().find(c => c.id == id)?.name || '';

function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('show'); clearTimeout(e._t); e._t = setTimeout(() => e.classList.remove('show'), 2200); }
function setToken(t) { token = t; try { t ? localStorage.setItem('zs_token', t) : localStorage.removeItem('zs_token'); } catch (e) {} }

async function api(method, path, body) {
  const r = await fetch(path, { method, headers: { 'content-type': 'application/json', ...(token ? { authorization: 'Bearer ' + token } : {}) }, body: body ? JSON.stringify(body) : undefined });
  let d = {}; try { d = await r.json(); } catch (e) {}
  if (r.status === 401 && path !== '/api/login') { setToken(null); me = null; go('login'); throw new Error(d.error || 'دوبارہ لاگ ان کریں'); }
  if (!r.ok) throw new Error(d.error || 'کچھ غلط ہو گیا');
  return d;
}
const GET = p => api('GET', p), POST = (p, b) => api('POST', p, b || {}), DEL = p => api('DELETE', p);

function head(t, sub) { $('#ttl').innerHTML = esc(t) + (sub ? `<small>${esc(sub)}</small>` : ''); }
function navR() {
  const n = $('#nav');
  if (!me) { n.hidden = true; $('#hBtn').hidden = true; return; }
  n.hidden = false;
  const cur = PARENT_OF[view] || view;
  n.innerHTML = NAVS[me.user.role].map(([v, t]) => `<button data-go="${v}" class="${v === cur ? 'on' : ''}">${t}</button>`).join('');
  const h = $('#hBtn'); h.hidden = me.user.role !== 'parent'; h.textContent = 'لاگ آؤٹ';
}
function go(v, p = {}) { view = v; P = p; armed = ''; render(); window.scrollTo(0, 0); }
let rid = 0;
async function render() {
  const my = ++rid;
  navR();
  if (!me && !['login', 'setup'].includes(view)) view = 'login';
  try {
    const h = await V[view]();
    if (my !== rid) return;
    if (h !== undefined) $('#m').innerHTML = h;
    const q = $('#q');
    if (q) q.oninput = () => { clearTimeout(q._t); q._t = setTimeout(() => { P.q = q.value; render().then(() => { const n = $('#q'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }); }, 350); };
  } catch (e) {
    if (my !== rid) return;
    $('#m').innerHTML = `<div class="empty">${esc(e.message)}</div><button class="btn o sm" data-act="retry">دوبارہ کوشش کریں</button>`;
  }
  navR();
}
const chips = (list, cur, act, key = 'v') => `<div class="chips">${list.map(([v, t]) => `<button class="chip${String(v) === String(cur) ? ' on' : ''}" data-act="${act}" data-${key}="${esc(v)}">${esc(t)}</button>`).join('')}</div>`;
const clsChips = cur => chips(classes().map(c => [c.id, c.name]), cur, 'cls');
const curCls = () => P.c || S.c || classes()[0]?.id;
const noClass = () => `<div class="empty">ابھی کوئی کلاس نہیں بنی۔${me.user.role === 'admin' ? '<br>"مزید ← کلاسیں" میں جا کر پہلے کلاس بنائیں۔' : ' اسکول انتظامیہ سے کلاس بنوائیں۔'}</div>`;

const V = {
// ---------- login / setup ----------
login() {
  head('زاہی اسکول', 'اسکول اور والدین کا رابطہ، ایک ایپ میں');
  return `<form id="lf" class="card" style="gap:10px">
  <label class="f">موبائل نمبر<input name="phone" inputmode="tel" required class="num" placeholder="03001234567" autocomplete="username"></label>
  <label class="f">پاس ورڈ / PIN<input name="password" type="password" required autocomplete="current-password"></label>
  <button class="btn" type="submit">لاگ ان</button></form>
  <div class="note">والدین: اسکول کا دیا ہوا 4 ہندسوں والا PIN لکھیں۔ ٹیچر اور انتظامیہ: اپنا پاس ورڈ۔</div>
  <button class="link" data-go="setup">نیا اسکول رجسٹر کریں (صرف زاہی ایپس کے لیے)</button>`;
},
setup() {
  head('نیا اسکول', 'اسکول اور اس کا ایڈمن اکاؤنٹ بنائیں');
  return `<form id="suf" class="card" style="gap:10px">
  <label class="f">سیٹ اپ کی چابی (SETUP_KEY)<input name="key" type="password" required></label>
  <label class="f">اسکول کا نام<input name="school" required></label>
  <label class="f">پرنسپل / ایڈمن کا نام<input name="name" required></label>
  <label class="f">ایڈمن کا موبائل نمبر<input name="phone" inputmode="tel" required class="num"></label>
  <label class="f">ایڈمن کا پاس ورڈ (کم از کم 6 حروف)<input name="password" type="password" minlength="6" required></label>
  <button class="btn" type="submit">اسکول بنائیں</button></form>
  <button class="btn o sm" data-go="login">واپس</button>`;
},

// ---------- admin ----------
async dash() {
  head(`السلام علیکم، ${me.user.name}`, longDate());
  const d = await GET('/api/dashboard');
  return `<div class="grid2"><div class="card stat"><span>کل طلبہ</span><b>${d.total}</b></div>
  <div class="card stat"><span>آج حاضر</span><b style="color:var(--good)">${d.present}</b></div>
  <div class="card stat"><span>اس مہینے فیس وصول</span><b>${rs(d.collected)}</b></div>
  <div class="card stat"><span>فیس باقی</span><b style="color:var(--bad)">${d.dueCount} طلبہ</b></div></div>
  <div class="h2"><span>آج کی حاضری — کلاس وار</span></div>
  ${d.classes.map(c => `<div class="row"><span class="t"><b>${esc(c.name)}</b><span>${c.total} طلبہ</span></span>${c.marked ? `<span class="pill ${c.present === c.total ? 'ok' : 'lv'}">${c.present}/${c.total}</span>` : '<span class="pill no">ابھی باقی</span>'}</div>`).join('') || noClass()}
  <div class="grid2"><button class="btn sm" data-go="ann">+ نیا اعلان</button><button class="btn sm o" data-act="newStu">+ نیا داخلہ</button></div>
  <div class="grid2"><button class="btn sm o" data-go="att">حاضری لگائیں</button><button class="btn sm o" data-go="marks">نمبر درج کریں</button></div>`;
},
async students() {
  if (!classes().length) { head('طلبہ'); return noClass(); }
  const q = (P.q || '').trim(), c = curCls();
  head('طلبہ', q ? 'تمام کلاسوں میں تلاش' : clsName(c));
  const list = await GET('/api/students?' + (q ? 'q=' + encodeURIComponent(q) : 'class_id=' + c));
  return `<label class="f">تلاش (تمام کلاسیں)<input id="q" value="${esc(q)}" placeholder="نام، والد، رول یا فون"></label>${q ? '' : clsChips(c)}
  ${list.map(s => `<button class="row" data-act="stuView" data-id="${s.id}"><span class="t"><b>${esc(s.name)}</b><span>${q ? esc(s.class_name) + ' · ' : ''}رول <span class="num">${s.roll ?? '—'}</span> · والد: ${esc(s.father)}</span></span>${s.paid ? '<span class="pill ok">فیس ادا</span>' : '<span class="pill no">فیس باقی</span>'}</button>`).join('') || '<div class="empty">کوئی طالب علم نہیں</div>'}
  <button class="btn" data-act="newStu">+ نیا داخلہ</button>`;
},
async stuForm() {
  if (!classes().length) { head('نیا داخلہ'); return noClass(); }
  const s = P.id ? await GET('/api/students/' + P.id) : { name: '', father: '', phone: '', class_id: curCls(), roll: '', fee: '' };
  head(P.id ? 'معلومات بدلیں' : 'نیا داخلہ');
  return `<form id="stf" class="card" style="gap:10px">
  <label class="f">طالب علم کا نام *<input name="name" required value="${esc(s.name)}"></label>
  <label class="f">والد کا نام *<input name="father" required value="${esc(s.father)}"></label>
  <label class="f">والدین کا موبائل (واٹس ایپ) *<input name="phone" required inputmode="tel" class="num" value="${esc(s.phone)}" placeholder="03001234567"></label>
  <div class="grid2"><label class="f">کلاس<select name="class_id">${classes().map(c => `<option value="${c.id}"${c.id == s.class_id ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
  <label class="f">رول نمبر<input name="roll" type="number" class="num" value="${esc(s.roll ?? '')}"></label></div>
  <label class="f">ماہانہ فیس (روپے) *<input name="fee" type="number" min="0" required class="num" value="${esc(s.fee)}"></label>
  <button class="btn" type="submit">محفوظ کریں</button></form>
  <button class="btn o sm" ${P.id ? `data-act="stuView" data-id="${P.id}"` : 'data-go="students"'}>واپس</button>`;
},
async stuView() {
  const s = await GET('/api/students/' + P.id);
  head(s.name, `${s.class_name} · رول ${s.roll ?? '—'}`);
  const tn = P.tn || TESTS[0], rows = s.results.filter(r => r.name === tn);
  const got = rows.reduce((a, r) => a + (r.marks ?? 0), 0), tot = rows.filter(r => r.marks != null).reduce((a, r) => a + r.total, 0);
  const pinBox = P.pin ? `<div class="box">والدین کا نیا PIN: <span class="pin">${esc(P.pin)}</span><br>${waBtn(s.phone, loginMsg(s, P.pin), 'PIN واٹس ایپ پر بھیجیں')}</div>` : '';
  return `${pinBox}<div class="card"><span class="note">والد: ${esc(s.father)} · <span class="num">${esc(s.phone)}</span> · ماہانہ فیس <span class="num">${rs(s.fee)}</span></span>
  <div class="grid2">${waBtn(s.phone, `السلام علیکم ${s.father} صاحب،${sig()}`, 'والدین کو واٹس ایپ')}<button class="chip" data-act="editStu" data-id="${s.id}">معلومات بدلیں</button></div></div>
  <div class="grid2"><div class="card stat"><span>آج</span><b style="color:${s.today === 'P' ? 'var(--good)' : s.today ? 'var(--bad)' : 'var(--mut)'}">${s.today ? AT[s.today] : 'ابھی نہیں لگی'}</b></div>
  <div class="card stat"><span>اس مہینے حاضری</span><b>${s.attendance.present}/${s.attendance.total}</b><div class="bar"><i style="width:${s.attendance.total ? Math.round(s.attendance.present / s.attendance.total * 100) : 0}%"></i></div></div></div>
  <div class="card"><b style="font-size:13px">فیس — پچھلے 3 مہینے</b>${s.fees.map(f => `<div style="display:flex;justify-content:space-between;font-size:13px"><span>${mName(f.month)}</span>${f.paid ? `<span class="pill ok">ادا ${fmtD(f.paid.paid_date)}</span>` : '<span class="pill no">باقی</span>'}</div>`).join('')}</div>
  ${chips(TESTS.map(t => [t, t]), tn, 'tn')}
  ${rows.length ? `<div class="tbl"><div class="tr hd"><span>مضمون</span><span>حاصل</span><span>کل</span><span>گریڈ</span></div>${rows.map(r => `<div class="tr"><span>${esc(r.subject)}</span><span class="num">${r.marks ?? '—'}</span><span class="num">${r.total}</span><span class="num">${r.marks != null ? grade(r.marks / r.total * 100) : '—'}</span></div>`).join('')}</div>
  <div class="note">کل ${got}/${tot}${tot ? ` (${Math.round(got / tot * 100)}%)` : ''} · کلاس پوزیشن ${s.positions[tn] ?? '—'}</div>
  ${waBtn(s.phone, resultText(s, tn), 'رزلٹ والدین کو واٹس ایپ کریں')}` : '<div class="empty">اس امتحان کے نمبر ابھی درج نہیں ہوئے</div>'}
  <form id="cmf" class="card" style="gap:6px"><label class="f">رزلٹ کارڈ کے لیے ٹیچر کا تبصرہ<textarea name="comment">${esc(s.comment)}</textarea></label><button class="btn sm" type="submit">تبصرہ محفوظ کریں</button></form>
  <button class="btn o sm" data-act="resetPin" data-id="${s.id}">والدین کا نیا PIN بنائیں</button>
  <button class="btn r sm" data-act="delStu" data-id="${s.id}">${armed === 'ds' ? 'یقین ہے؟ دوبارہ دبائیں' : 'طالب علم کو اسکول سے نکالیں'}</button>
  <button class="btn o sm" data-go="students">واپس</button>`;
},
async fees() {
  const m = P.m || me.months[0], f = P.f || 'due';
  head('فیس', mName(m));
  const d = await GET('/api/fees?month=' + m);
  const list = d.students.filter(s => f === 'due' ? s.amount == null : f === 'paid' ? s.amount != null : true);
  const coll = d.students.reduce((a, s) => a + (s.amount || 0), 0), dueL = d.students.filter(s => s.amount == null);
  return `<div class="grid3"><div class="card stat"><span>وصول</span><b style="color:var(--good)">${rs(coll)}</b></div><div class="card stat"><span>باقی</span><b style="color:var(--bad)">${rs(dueL.reduce((a, s) => a + s.fee, 0))}</b></div><div class="card stat"><span>طلبہ باقی</span><b>${dueL.length}</b></div></div>
  ${chips(me.months.map(x => [x, mName(x)]), m, 'fM')}${chips([['due', 'باقی'], ['paid', 'ادا شدہ'], ['all', 'سب']], f, 'fF')}
  ${list.map(s => `<div class="row"><span class="t"><b>${esc(s.name)}</b><span>${esc(s.class_name)} · <span class="num">${rs(s.amount ?? s.fee)}</span> روپے</span></span>
   ${s.amount != null ? `<button class="pill ok" style="border:0;cursor:pointer" data-act="unpay" data-id="${s.id}">${armed === 'up' + s.id ? 'واپس لیں؟' : 'ادا ' + fmtD(s.paid_date) + ' ✕'}</button>`
   : `<span style="display:flex;gap:6px">${waBtn(s.phone, `السلام علیکم ${s.father} صاحب،\n${s.name} (${s.class_name}) کی ${mName(m)} کی فیس ${rs(s.fee)} روپے ابھی باقی ہے۔ مہربانی فرما کر جلد جمع کروا دیں۔${sig()}`, 'یاد دہانی')}<button class="chip" data-act="pay" data-id="${s.id}">وصول</button></span>`}</div>`).join('') || '<div class="empty">کوئی نہیں</div>'}`;
},
async ann() {
  const admin = me.user.role === 'admin';
  head('اعلانات', admin ? 'سب والدین کو ایک ساتھ' : 'اسکول کے اعلانات');
  const list = await GET('/api/announcements');
  return `${admin ? `<form id="anf" class="card" style="gap:8px"><label class="f">نیا اعلان<textarea name="text" required></textarea></label>
  <label class="f">کس کو؟<select name="class_id"><option value="">سب والدین</option>${classes().map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select></label>
  <button class="btn sm" type="submit">اعلان بھیجیں</button></form>` : ''}
  ${list.map(a => `<div class="card"><div style="display:flex;justify-content:space-between"><span class="pill in">${a.class_name ? esc(a.class_name) : 'سب والدین'}</span><span class="note num">${fmtD(a.date)}</span></div><span style="font-size:14px;white-space:pre-line">${esc(a.text)}</span>
  ${admin ? `<div style="display:flex;justify-content:space-between;align-items:center"><span class="note">${a.seen} / ${a.target} والدین نے دیکھا</span><button class="chip" data-act="delAnn" data-id="${a.id}">${armed === 'da' + a.id ? 'یقین ہے؟' : 'مٹائیں'}</button></div>` : ''}</div>`).join('') || '<div class="empty">ابھی کوئی اعلان نہیں</div>'}`;
},
more() {
  head('مزید', school());
  const admin = me.user.role === 'admin';
  const item = (go, t, s) => `<button class="row" data-go="${go}"><span class="t"><b>${t}</b><span>${s}</span></span></button>`;
  return `${admin ? item('teachers', 'اساتذہ', 'ٹیچرز کے اکاؤنٹ بنائیں یا ہٹائیں') + item('classes', 'کلاسیں', 'نئی کلاس بنائیں') + item('settings', 'اسکول کی سیٹنگز', 'اسکول کا نام') + item('att', 'حاضری', 'کسی بھی کلاس کی حاضری') + item('hw', 'ہوم ورک', 'ہوم ورک دیکھیں یا بھیجیں') + item('marks', 'نمبر', 'ٹیسٹ کے نمبر درج کریں')
   : item('ann', 'اعلانات', 'اسکول کے اعلانات')}
  ${item('password', 'پاس ورڈ بدلیں', me.user.phone)}
  <button class="btn r sm" data-act="logout">لاگ آؤٹ</button>`;
},
async teachers() {
  head('اساتذہ', school());
  const list = await GET('/api/teachers');
  const box = P.pass ? `<div class="box">ٹیچر کا پاس ورڈ: <span class="pin">${esc(P.pass)}</span><br>${waBtn(P.tphone, `السلام علیکم،\n${school()} کی ایپ میں آپ کا اکاؤنٹ بن گیا ہے۔\nلنک: ${location.origin}\nموبائل: ${P.tphone}\nپاس ورڈ: ${P.pass}`, 'واٹس ایپ پر بھیجیں')}</div>` : '';
  return `${box}<form id="tf" class="card" style="gap:8px"><b style="font-size:14px">نیا ٹیچر</b>
  <label class="f">نام<input name="name" required></label><label class="f">موبائل نمبر<input name="phone" inputmode="tel" required class="num"></label>
  <label class="f">پاس ورڈ (خالی چھوڑیں تو خود بن جائے گا)<input name="password" minlength="4"></label><button class="btn sm" type="submit">اکاؤنٹ بنائیں</button></form>
  ${list.map(t => `<div class="row"><span class="t"><b>${esc(t.name)}</b><span class="num">${esc(t.phone)}</span></span><button class="chip" data-act="delT" data-id="${t.id}">${armed === 'dt' + t.id ? 'یقین ہے؟' : 'ہٹائیں'}</button></div>`).join('') || '<div class="empty">ابھی کوئی ٹیچر نہیں</div>'}`;
},
classes() {
  head('کلاسیں', school());
  return `<form id="clf" class="grid2" style="align-items:end"><label class="f">نئی کلاس<input name="name" required placeholder="مثلاً کلاس 5"></label><button class="btn sm" type="submit">شامل کریں</button></form>
  ${classes().map(c => `<div class="row"><span class="t"><b>${esc(c.name)}</b></span><button class="chip" data-act="delCls" data-id="${c.id}">${armed === 'dc' + c.id ? 'یقین ہے؟' : 'مٹائیں'}</button></div>`).join('') || '<div class="empty">ابھی کوئی کلاس نہیں</div>'}`;
},
settings() {
  head('اسکول کی سیٹنگز');
  return `<form id="sf" class="card" style="gap:8px"><label class="f">اسکول کا نام (میسج اور رزلٹ میں جائے گا)<input name="name" required value="${esc(school())}"></label><button class="btn sm" type="submit">محفوظ کریں</button></form>
  <div class="note">ایپ کا لنک (ٹیچرز اور والدین کو دیں): <span class="num" dir="ltr">${esc(location.origin)}</span></div>`;
},
password() {
  head('پاس ورڈ بدلیں');
  return `<form id="pwf" class="card" style="gap:8px"><label class="f">پرانا پاس ورڈ / PIN<input name="old" type="password" required></label><label class="f">نیا پاس ورڈ<input name="new" type="password" minlength="4" required></label><button class="btn sm" type="submit">بدلیں</button></form>`;
},

// ---------- teacher (and admin) ----------
async att() {
  if (!classes().length) { head('حاضری'); return noClass(); }
  const c = curCls(), date = P.date || me.today;
  head('حاضری — ' + clsName(c), date === me.today ? longDate() : fmtD(date));
  if (!P.data || P.dataKey !== c + date) { P.data = await GET(`/api/attendance?class_id=${c}&date=${date}`); P.dataKey = c + date; P.draft = Object.fromEntries(P.data.students.map(s => [s.id, s.status || 'P'])); P.saved = P.data.students.some(s => s.status); }
  const d = P.draft, cnt = k => Object.values(d).filter(v => v === k).length, st = P.data.students;
  const absent = P.saved ? st.filter(s => d[s.id] === 'A') : [];
  return `${clsChips(c)}<label class="f">تاریخ<input type="date" id="attDate" class="num" value="${date}" max="${me.today}"></label>
  <div class="note" style="display:flex;justify-content:space-between"><span style="color:var(--good)">حاضر ${cnt('P')}</span><span style="color:var(--bad)">غیر حاضر ${cnt('A')}</span><span style="color:var(--wfg)">چھٹی ${cnt('L')}</span></div>
  ${st.map(s => `<div class="row"><span class="t"><b>${esc(s.name)}</b><span>رول <span class="num">${s.roll ?? '—'}</span></span></span><span class="seg">${Object.entries(AT).map(([k, l]) => `<button class="${d[s.id] === k ? 's' + k : ''}" data-act="mark" data-id="${s.id}" data-k="${k}">${l}</button>`).join('')}</span></div>`).join('') || '<div class="empty">اس کلاس میں کوئی طالب علم نہیں</div>'}
  ${st.length ? `<button class="btn" data-act="saveAtt">${P.saved ? 'حاضری دوبارہ محفوظ کریں' : 'حاضری محفوظ کریں'}</button>` : ''}
  ${absent.length ? `<div class="card" style="gap:6px"><b style="font-size:13px">غیر حاضر بچوں کے والدین کو اطلاع</b>${absent.map(s => `<div style="display:flex;justify-content:space-between;align-items:center"><span>${esc(s.name)}</span>${waBtn(s.phone, `السلام علیکم ${s.father} صاحب،\n${s.name} آج (${fmtD(date)}) اسکول میں غیر حاضر ہے۔${sig()}`)}</div>`).join('')}</div>` : ''}`;
},
async hw() {
  if (!classes().length) { head('ہوم ورک'); return noClass(); }
  const c = curCls();
  head('ہوم ورک — ' + clsName(c), longDate());
  const list = await GET('/api/homework?class_id=' + c);
  return `${clsChips(c)}<form id="hwf" class="card" style="gap:8px"><label class="f">مضمون<select name="subject">${SUBJ.map(s => `<option>${s}</option>`).join('')}</select></label>
  <label class="f">آج کا کام<textarea name="text" required placeholder="مثلاً سبق 8 پڑھیں اور سوال 1 سے 5 لکھیں"></textarea></label><button class="btn sm" type="submit">والدین کو بھیجیں</button></form>
  ${list.map(h => `<div class="card"><div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:14px">${esc(h.subject)}</b><span class="note num">${fmtD(h.date)} <button class="chip" data-act="delHw" data-id="${h.id}">مٹائیں</button></span></div><span style="font-size:13px;white-space:pre-line">${esc(h.text)}</span></div>`).join('') || '<div class="empty">ابھی کوئی ہوم ورک نہیں</div>'}`;
},
async marks() {
  if (!classes().length) { head('نمبر'); return noClass(); }
  const c = curCls(), sb = P.s || S.s || SUBJ[0], tn = P.tn || S.tn || TESTS[0];
  head('نمبر درج کریں', `${tn} · ${clsName(c)}`);
  const d = await GET(`/api/marks?class_id=${c}&name=${encodeURIComponent(tn)}&subject=${encodeURIComponent(sb)}`);
  const total = d.total ?? (tn === TESTS[0] ? 50 : 100);
  return `${chips(TESTS.map(t => [t, t]), tn, 'tn')}${clsChips(c)}${chips(SUBJ.map(s => [s, s]), sb, 'subj')}
  <label class="f">کل نمبر<input id="mkTotal" type="number" min="1" class="num" value="${total}"></label>
  <div class="tbl"><div class="mk tr hd" style="grid-template-columns:2fr 1fr"><span>طالب علم</span><span>حاصل کردہ نمبر</span></div>
  ${d.students.map(s => `<div class="mk"><label for="mk_${s.id}" style="font-size:14px">${esc(s.name)}</label><input id="mk_${s.id}" data-sid="${s.id}" type="number" min="0" class="num" value="${s.marks ?? ''}"></div>`).join('') || '<div class="empty">کوئی طالب علم نہیں</div>'}</div>
  <button class="btn" data-act="saveMarks">محفوظ کریں</button><div class="note">محفوظ کرتے ہی والدین کے رزلٹ کارڈ میں نظر آئیں گے۔</div>`;
},

// ---------- parent ----------
async pHome() {
  P.fresh = true;
  const k = await kid(); if (!k) return noKid();
  head(`السلام علیکم، ${k.father} صاحب`, `${k.name} · ${k.class_name} · رول ${k.roll ?? '—'}`);
  const fee = k.fees[0], hw = k.homework.filter(h => h.date === S.pToday);
  return `${kidChips(k)}<div class="grid2"><div class="card stat"><span>آج</span><b style="color:${k.today === 'P' ? 'var(--good)' : k.today ? 'var(--bad)' : 'var(--mut)'}">${k.today ? AT[k.today] : 'ابھی نہیں لگی'}</b></div>
  <div class="card stat"><span>اس مہینے حاضری</span><b>${k.attendance.present}/${k.attendance.total}</b><div class="bar"><i style="width:${k.attendance.total ? Math.round(k.attendance.present / k.attendance.total * 100) : 0}%"></i></div></div></div>
  <div class="card"><div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:14px">اس مہینے کی فیس</b>${fee.paid ? '<span class="pill ok">ادا ہو گئی</span>' : '<span class="pill lv">باقی</span>'}</div><b class="num" style="font-size:20px">${rs(fee.paid ? fee.paid.amount : k.fee)} روپے</b></div>
  <div class="h2"><span>آج کا ہوم ورک</span><button class="chip" data-go="pHw">سب دیکھیں</button></div>
  ${hw.map(h => `<div class="row"><span class="t"><b>${esc(h.subject)}</b><span>${esc(h.text)}</span></span></div>`).join('') || '<div class="empty">آج کوئی ہوم ورک نہیں</div>'}
  <div class="h2"><span>اعلانات</span></div>${k.announcements.slice(0, 3).map(a => `<div class="card"><span style="font-size:14px;white-space:pre-line">${esc(a.text)}</span><span class="note num">${fmtD(a.date)}</span></div>`).join('') || '<div class="empty">کوئی اعلان نہیں</div>'}`;
},
async pHw() {
  const k = await kid(); if (!k) return noKid();
  head('ہوم ورک', `${k.name} · ${k.class_name}`);
  return kidChips(k) + (k.homework.map(h => `<div class="card"><div style="display:flex;justify-content:space-between"><b style="font-size:14px">${esc(h.subject)}</b><span class="note num">${fmtD(h.date)}</span></div><span style="font-size:13px;white-space:pre-line">${esc(h.text)}</span></div>`).join('') || '<div class="empty">ابھی کوئی ہوم ورک نہیں</div>');
},
async pResult() {
  const k = await kid(); if (!k) return noKid();
  const tn = P.tn || TESTS[0], rows = k.results.filter(r => r.name === tn);
  head('رزلٹ کارڈ', `${k.name} · ${tn}`);
  const got = rows.reduce((a, r) => a + (r.marks ?? 0), 0), tot = rows.filter(r => r.marks != null).reduce((a, r) => a + r.total, 0), pct = tot ? Math.round(got / tot * 100) : 0;
  return `${kidChips(k)}${chips(TESTS.map(t => [t, t]), tn, 'tn')}${rows.length ? `<div class="tbl"><div class="tr hd"><span>مضمون</span><span>حاصل</span><span>کل</span><span>گریڈ</span></div>${rows.map(r => `<div class="tr"><span>${esc(r.subject)}</span><span class="num">${r.marks ?? '—'}</span><span class="num">${r.total}</span><span class="num">${r.marks != null ? grade(r.marks / r.total * 100) : '—'}</span></div>`).join('')}</div>
  <div class="grid3"><div class="card stat"><span>کل نمبر</span><b>${got}/${tot}</b></div><div class="card stat"><span>فیصد</span><b style="color:var(--good)">${pct}%</b></div><div class="card stat"><span>کلاس پوزیشن</span><b>${k.positions[tn] ?? '—'}</b></div></div>
  ${k.comment ? `<div class="card"><b style="font-size:13px">ٹیچر کا تبصرہ</b><span style="font-size:13px">${esc(k.comment)}</span></div>` : ''}
  <button class="btn o sm" data-act="copyRes">رزلٹ کاپی کریں</button>` : '<div class="empty">اس امتحان کا رزلٹ ابھی نہیں آیا</div>'}`;
},
async pFee() {
  const k = await kid(); if (!k) return noKid();
  head('فیس', `${k.name} · ${k.class_name}`);
  return `${kidChips(k)}<div class="card"><b style="font-size:14px">ماہانہ فیس</b><b class="num" style="font-size:22px">${rs(k.fee)} روپے</b></div>
  <div class="card"><b style="font-size:13px">پچھلے مہینے</b>${k.fees.map(f => `<div style="display:flex;justify-content:space-between;font-size:13px"><span>${mName(f.month)}</span>${f.paid ? `<span class="pill ok">ادا — ${fmtD(f.paid.paid_date)}</span>` : '<span class="pill no">باقی</span>'}</div>`).join('')}</div>
  <div class="note">فیس جمع ہوتے ہی اسکول یہاں درج کر دیتا ہے۔</div>`;
},
};

// parent helpers
async function kid() {
  if (!S.parent || P.fresh) { const d = await GET('/api/parent'); S.parent = d.kids; S.pToday = d.today; P.fresh = false; }
  return S.parent.find(k => k.id == S.kid) || S.parent[0];
}
const noKid = () => (head('زاہی اسکول'), '<div class="empty">اس نمبر پر کوئی طالب علم درج نہیں۔ اسکول سے رابطہ کریں۔</div>');
const kidChips = k => S.parent.length > 1 ? chips(S.parent.map(x => [x.id, x.name]), k.id, 'kid') : '';
function resultText(s, tn) {
  const rows = s.results.filter(r => r.name === tn && r.marks != null);
  const got = rows.reduce((a, r) => a + r.marks, 0), tot = rows.reduce((a, r) => a + r.total, 0);
  return `${school()}\n${tn} — ${s.name} (${s.class_name})\n` + rows.map(r => `${r.subject}: ${r.marks}/${r.total}`).join('\n') + `\nکل: ${got}/${tot}${tot ? ` (${Math.round(got / tot * 100)}%)` : ''}\nکلاس پوزیشن: ${s.positions[tn] ?? '—'}${s.comment ? '\nٹیچر کا تبصرہ: ' + s.comment : ''}`;
}
function loginMsg(s, pin) { return `السلام علیکم ${s.father} صاحب،\n${school()} کی ایپ میں ${s.name} کی حاضری، ہوم ورک، فیس اور رزلٹ دیکھیں۔\nلنک: ${location.origin}\nموبائل نمبر: ${s.phone}\nPIN: ${pin}${sig()}`; }
async function loadMe() { me = await GET('/api/me'); }

async function busy(b, fn) {
  if (b) b.classList.add('spin');
  try { await fn(); } catch (e) { toast(e.message); } finally { if (b) b.classList.remove('spin'); }
}

document.addEventListener('click', e => {
  const g = e.target.closest('[data-go]'); if (g) { go(g.dataset.go); return; }
  const b = e.target.closest('[data-act]'); if (!b) return;
  const a = b.dataset.act, id = b.dataset.id;
  const twoTap = key => { if (armed === key) return true; armed = key; render(); return false; };
  if (!['delStu', 'delAnn', 'delT', 'delCls', 'unpay'].includes(a)) armed = '';
  busy(b, async () => {
    switch (a) {
      case 'retry': render(); break;
      case 'cls': P = { ...P, c: +b.dataset.v, data: null }; S.c = +b.dataset.v; render(); break;
      case 'tn': P.tn = b.dataset.v; S.tn = P.tn; render(); break;
      case 'subj': P.s = b.dataset.v; S.s = P.s; render(); break;
      case 'kid': S.kid = +b.dataset.v; render(); break;
      case 'fM': P.m = b.dataset.v; render(); break;
      case 'fF': P.f = b.dataset.v; render(); break;
      case 'newStu': go('stuForm'); break;
      case 'editStu': go('stuForm', { id }); break;
      case 'stuView': go('stuView', { id }); break;
      case 'resetPin': { const r = await POST(`/api/students/${id}/pin`); P.pin = r.pin; render(); break; }
      case 'delStu': if (twoTap('ds')) { await DEL('/api/students/' + id); toast('طالب علم نکال دیا'); go('students'); } break;
      case 'pay': await POST('/api/fees/pay', { student_id: +id, month: P.m || me.months[0] }); toast('فیس وصول'); render(); break;
      case 'unpay': if (twoTap('up' + id)) { await POST('/api/fees/unpay', { student_id: +id, month: P.m || me.months[0] }); armed = ''; toast('وصولی واپس'); render(); } break;
      case 'delAnn': if (twoTap('da' + id)) { await DEL('/api/announcements/' + id); armed = ''; toast('اعلان مٹا دیا'); render(); } break;
      case 'delT': if (twoTap('dt' + id)) { await DEL('/api/teachers/' + id); armed = ''; toast('ٹیچر ہٹا دیا'); render(); } break;
      case 'delCls': if (twoTap('dc' + id)) { await DEL('/api/classes/' + id); armed = ''; await loadMe(); toast('کلاس مٹا دی'); render(); } break;
      case 'delHw': await DEL('/api/homework/' + id); toast('مٹا دیا'); render(); break;
      case 'mark': P.draft[id] = b.dataset.k; P.saved = false; render(); break;
      case 'saveAtt': await POST('/api/attendance', { class_id: curCls(), date: P.date || me.today, items: P.draft }); P.saved = true; toast('حاضری محفوظ — والدین کو نظر آئے گی'); render(); break;
      case 'saveMarks': {
        const total = +$('#mkTotal').value; if (!(total > 0)) { toast('کل نمبر لکھیں'); break; }
        const marks = {}; document.querySelectorAll('[data-sid]').forEach(i => { marks[i.dataset.sid] = i.value === '' ? '' : Math.min(total, Math.max(0, +i.value)); });
        await POST('/api/marks', { class_id: curCls(), name: P.tn || S.tn || TESTS[0], subject: P.s || S.s || SUBJ[0], total, marks }); toast('نمبر محفوظ ہو گئے'); render(); break;
      }
      case 'copyRes': { const k = await kid(); try { await navigator.clipboard.writeText(resultText({ ...k }, P.tn || TESTS[0])); toast('رزلٹ کاپی ہو گیا'); } catch (err) { toast('کاپی نہیں ہو سکا'); } break; }
      case 'logout': try { await POST('/api/logout'); } catch (err) {} setToken(null); me = null; S = {}; go('login'); break;
    }
  });
});
document.addEventListener('change', e => { if (e.target.id === 'attDate') { P.date = e.target.value; P.data = null; render(); } });
document.addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target, v = Object.fromEntries(new FormData(f)), btn = f.querySelector('[type=submit]');
  busy(btn, async () => {
    switch (f.id) {
      case 'lf': { const r = await POST('/api/login', v); setToken(r.token); await loadMe(); S = {}; go({ admin: 'dash', teacher: 'att', parent: 'pHome' }[me.user.role]); break; }
      case 'suf': await POST('/api/setup', v); toast('اسکول بن گیا — اب لاگ ان کریں'); go('login'); break;
      case 'stf': { const r = await POST('/api/students', { ...v, id: P.id ? +P.id : undefined, class_id: +v.class_id }); toast('محفوظ ہو گیا'); S.c = +v.class_id; go('stuView', { id: r.id, pin: r.pin }); break; }
      case 'cmf': await POST(`/api/students/${P.id}/comment`, v); toast('تبصرہ محفوظ'); break;
      case 'anf': await POST('/api/announcements', { text: v.text, class_id: v.class_id ? +v.class_id : null }); toast('اعلان بھیج دیا'); render(); break;
      case 'hwf': await POST('/api/homework', { ...v, class_id: curCls() }); toast('ہوم ورک بھیج دیا'); render(); break;
      case 'tf': { const r = await POST('/api/teachers', v); P.pass = r.password; P.tphone = v.phone; toast('ٹیچر کا اکاؤنٹ بن گیا'); render(); break; }
      case 'clf': { const r = await POST('/api/classes', v); await loadMe(); S.c = r.id; toast('کلاس شامل'); render(); break; }
      case 'sf': await POST('/api/school', v); await loadMe(); toast('محفوظ'); render(); break;
      case 'pwf': await POST('/api/password', v); toast('پاس ورڈ بدل گیا'); go('more'); break;
    }
  });
});
$('#hBtn').onclick = () => busy(null, async () => { try { await POST('/api/logout'); } catch (e) {} setToken(null); me = null; S = {}; go('login'); });

(async () => {
  if (token) { try { await loadMe(); view = { admin: 'dash', teacher: 'att', parent: 'pHome' }[me.user.role]; } catch (e) { setToken(null); me = null; } }
  render();
})();
}
