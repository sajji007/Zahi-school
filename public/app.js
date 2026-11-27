// Zahi School — app v2 (talks to the server at /api)
{
const SUBJ = ['اردو', 'ریاضی', 'انگریزی', 'سائنس', 'اسلامیات', 'معاشرتی علوم', 'کمپیوٹر', 'ناظرہ'];
const TESTS = ['ماہانہ ٹیسٹ', 'سہ ماہی امتحان', 'ششماہی امتحان', 'سالانہ امتحان'];
const DAYS = ['', 'پیر', 'منگل', 'بدھ', 'جمعرات', 'جمعہ', 'ہفتہ'];
const EXP_CAT = ['تنخواہ', 'بجلی', 'گیس / پانی', 'کرایہ', 'اسٹیشنری', 'مرمت', 'ٹرانسپورٹ', 'دیگر'];
const AT = { P: 'حاضر', A: 'غیر حاضر', L: 'چھٹی' };
const COLORS = ['#1D4ED8', '#0F766E', '#7C3AED', '#B91C1C', '#C2410C', '#15803D', '#0E7490', '#1F2937'];

const IP = {
  home: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z',
  users: 'M16 19v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1M9 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM22 19v-1a4 4 0 0 0-3-3.9M16 4.1a3 3 0 0 1 0 5.8',
  check: 'M9 11l3 3 8-8M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9',
  cash: 'M3 7h18v10H3zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 10v.01M18 14v.01',
  book: 'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM8 7h7M8 11h5',
  award: 'M12 15a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM8.5 14L7 22l5-3 5 3-1.5-8',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
  wallet: 'M3 7a2 2 0 0 1 2-2h13v4M3 7v10a2 2 0 0 0 2 2h15V9H5a2 2 0 0 1-2-2zM16 14h.01',
  inbox: 'M4 13h4l2 3h4l2-3h4M4 13l2-8h12l2 8v6H4z',
  mega: 'M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1zM15 9a3 3 0 0 1 0 6M18 6a7 7 0 0 1 0 12',
  teacher: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',
  layers: 'M12 3l9 5-9 5-9-5zM3 13l9 5 9-5',
  gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1',
  key: 'M15 7a4 4 0 1 1-3.9 5H3v3h3v3h3v-3h2.1A4 4 0 0 1 15 7z',
  out: 'M10 17l5-5-5-5M15 12H3M21 3v18',
  grid: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  idcard: 'M3 5h18v14H3zM8 11a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM5 16a3 3 0 0 1 6 0M14 9h4M14 13h4',
  msg: 'M21 12a8 8 0 0 1-11.6 7.1L4 20l1.2-4.6A8 8 0 1 1 21 12z',
  cal: 'M4 5h16v15H4zM4 9h16M8 3v4M16 3v4',
  print: 'M6 9V3h12v6M6 18H4v-7h16v7h-2M6 14h12v7H6z',
};
const icon = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${IP[n] || ''}"/></svg>`;

const MOD = {
  dash: ['ڈیش بورڈ', 'home'], students: ['طلبہ', 'users'], att: ['حاضری', 'check'], staffAtt: ['اساتذہ کی حاضری', 'idcard'],
  fees: ['فیس', 'cash'], marks: ['امتحان کے نمبر', 'award'], hw: ['ہوم ورک', 'book'], tt: ['ٹائم ٹیبل', 'clock'],
  exp: ['اخراجات', 'wallet'], inbox: ['درخواستیں', 'inbox'], ann: ['اعلانات', 'mega'], teachers: ['اساتذہ', 'teacher'],
  classes: ['کلاسیں', 'layers'], settings: ['سیٹنگز', 'gear'], password: ['پاس ورڈ', 'key'], menu: ['مینو', 'grid'],
  pHome: ['ہوم', 'home'], pHw: ['ہوم ورک', 'book'], pResult: ['رزلٹ', 'award'], pFee: ['فیس', 'cash'], pTT: ['ٹائم ٹیبل', 'clock'],
  pLeave: ['چھٹی کی درخواست', 'cal'], pMsg: ['اسکول کو پیغام', 'msg'],
};
const MENU = {
  admin: ['dash', 'students', 'att', 'staffAtt', 'fees', 'marks', 'hw', 'tt', 'exp', 'inbox', 'ann', 'teachers', 'classes', 'settings', 'password'],
  teacher: ['att', 'hw', 'marks', 'tt', 'inbox', 'ann', 'password'],
  parent: ['pHome', 'pHw', 'pResult', 'pFee', 'pTT', 'pLeave', 'pMsg', 'password'],
};
const BOTTOM = { admin: ['dash', 'students', 'fees', 'inbox', 'menu'], teacher: ['att', 'hw', 'marks', 'inbox', 'menu'], parent: ['pHome', 'pHw', 'pResult', 'pFee', 'menu'] };
const PARENT_OF = { stuForm: 'students', stuView: 'students', receipt: 'fees', report: 'students', admForm: 'students' };

let brand = null, token = null, me = null, view = 'login', P = {}, S = {}, armed = '', badges = {};
try { token = localStorage.getItem('zs_token'); const th = localStorage.getItem('zs_theme'); if (th) document.documentElement.dataset.theme = th; } catch (e) {}

const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rs = n => Number(n || 0).toLocaleString('en-US');
const fmtD = s => { if (!s) return ''; const [, m, d] = s.split('-'); return `${+d}/${+m}`; };
const fullD = s => s ? new Date(s + 'T00:00:00').toLocaleDateString('ur-PK', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
const mName = m => new Date(m + '-01T00:00:00').toLocaleDateString('ur-PK', { month: 'long', year: 'numeric' });
const mShort = m => new Date(m + '-01T00:00:00').toLocaleDateString('ur-PK', { month: 'short' });
const longDate = () => new Date().toLocaleDateString('ur-PK', { weekday: 'long', day: 'numeric', month: 'long' });
const grade = p => p >= 90 ? 'A+' : p >= 80 ? 'A' : p >= 70 ? 'B' : p >= 60 ? 'C' : p >= 50 ? 'D' : 'F';
const phone92 = p => { let d = String(p || '').replace(/\D/g, ''); if (d.startsWith('0')) d = '92' + d.slice(1); return d; };
const wa = (p, t) => `https://wa.me/${phone92(p)}?text=${encodeURIComponent(t)}`;
const waBtn = (p, t, label = 'واٹس ایپ') => `<a class="wa" href="${esc(wa(p, t))}" target="_blank" rel="noopener">${label}</a>`;
const school = () => me?.school?.name || '';
const sig = () => `\n— ${school()}`;
const classes = () => me?.classes || [];
const clsName = id => classes().find(c => c.id == id)?.name || '';
const role = () => me?.user?.role;
const today = () => me?.today || new Date().toISOString().slice(0, 10);
const curDay = () => P.day || Math.min(6, Math.max(1, new Date().getDay() || 1));

function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('show'); clearTimeout(e._t); e._t = setTimeout(() => e.classList.remove('show'), 2400); }
function setToken(t) { token = t; try { t ? localStorage.setItem('zs_token', t) : localStorage.removeItem('zs_token'); } catch (e) {} }
const logoOf = () => me?.school?.logo || brand?.logo || null;
const logoImg = (size, extra = '') => logoOf() ? `<img src="${esc(logoOf())}" alt="${esc(school() || brand?.name || '')} لوگو" style="width:${size}px;height:${size}px;object-fit:contain;border-radius:50%;${extra}">` : '';
function shrinkImage(file) {
  return new Promise((ok, no) => {
    const r = new FileReader();
    r.onload = () => { const im = new Image(); im.onload = () => { const s = Math.min(1, 256 / Math.max(im.width, im.height)); const c = document.createElement('canvas'); c.width = Math.round(im.width * s); c.height = Math.round(im.height * s); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); let d = c.toDataURL('image/webp', 0.85); if (!d.startsWith('data:image/webp')) d = c.toDataURL('image/png'); ok(d); }; im.onerror = no; im.src = r.result; };
    r.onerror = no; r.readAsDataURL(file);
  });
}
function applyColor() { const c = me?.school?.color || brand?.color || '#1D4ED8'; document.documentElement.style.setProperty('--acc', c); const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = c; }

async function api(method, path, body) {
  const r = await fetch(path, { method, headers: { 'content-type': 'application/json', ...(token ? { authorization: 'Bearer ' + token } : {}) }, body: body ? JSON.stringify(body) : undefined });
  let d = {}; try { d = await r.json(); } catch (e) {}
  if (r.status === 401 && path !== '/api/login') { setToken(null); me = null; go('login'); throw new Error(d.error || 'دوبارہ لاگ ان کریں'); }
  if (!r.ok) throw new Error(d.error || 'کچھ غلط ہو گیا');
  return d;
}
const GET = p => api('GET', p), POST = (p, b) => api('POST', p, b || {}), DEL = p => api('DELETE', p);

function head(t, sub) { $('#ttl').innerHTML = esc(t) + (sub ? `<small>${esc(sub)}</small>` : ''); document.title = t + ' · زاہی اسکول'; }
function navR() {
  const n = $('#nav'), side = $('#side'), h = $('#hBtn');
  if (!me) { n.hidden = true; side.innerHTML = ''; h.hidden = true; return; }
  const cur = PARENT_OF[view] || view, b = k => badges[k] ? `<span class="badge">${badges[k]}</span>` : '';
  n.hidden = false;
  n.innerHTML = BOTTOM[role()].map(k => `<button data-go="${k}" class="${k === cur ? 'on' : ''}">${icon(MOD[k][1])}${MOD[k][0].split(' ')[0]}${b(k)}</button>`).join('');
  side.innerHTML = `<div class="brand">${logoImg(44) || `<div class="logo">${esc(school().trim()[0] || 'ز')}</div>`}<div><b>${esc(school())}</b><span>${esc(me.user.name)} · ${{ admin: 'انتظامیہ', teacher: 'ٹیچر', parent: 'والدین' }[role()]}</span></div></div>`
    + MENU[role()].map(k => `<button data-go="${k}" class="${k === cur ? 'on' : ''}">${icon(MOD[k][1])}${MOD[k][0]}${b(k)}</button>`).join('')
    + `<button data-act="logout">${icon('out')}لاگ آؤٹ</button>`;
  h.hidden = false; h.innerHTML = icon('out'); h.setAttribute('aria-label', 'لاگ آؤٹ'); h.dataset.act = 'logout';
}
function go(v, p = {}) { view = v; P = p; armed = ''; render(); window.scrollTo(0, 0); }
let rid = 0;
async function render() {
  const my = ++rid;
  if (!me && !['login', 'setup'].includes(view)) view = 'login';
  navR();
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
const chips = (list, cur, act) => `<div class="chips">${list.map(([v, t]) => `<button class="chip${String(v) === String(cur) ? ' on' : ''}" data-act="${act}" data-v="${esc(v)}">${esc(t)}</button>`).join('')}</div>`;
const clsChips = cur => chips(classes().map(c => [c.id, c.name]), cur, 'cls');
const curCls = () => P.c || S.c || classes()[0]?.id;
const noClass = () => `<div class="empty">ابھی کوئی کلاس نہیں بنی۔${role() === 'admin' ? '<br>"کلاسیں" میں جا کر پہلے کلاس بنائیں۔' : ' اسکول انتظامیہ سے کلاس بنوائیں۔'}</div>${role() === 'admin' ? '<button class="btn sm" data-go="classes">کلاس بنائیں</button>' : ''}`;
const stat = (l, v, color, sub) => `<div class="card stat"><span>${l}</span><b${color ? ` style="color:${color}"` : ''}>${v}</b>${sub ? `<i>${sub}</i>` : ''}</div>`;
const attBar = a => `<div class="bar"><i style="width:${a.total ? Math.round(a.present / a.total * 100) : 0}%"></i></div>`;
const bars = (rows, lbl, val, fmt = x => x) => { const max = Math.max(1, ...rows.map(val)); return `<div class="chart">${rows.map(r => `<div><b>${fmt(val(r))}</b><i style="height:${Math.round(val(r) / max * 100)}%"></i><s>${lbl(r)}</s></div>`).join('')}</div>`; };
const lvPill = s => ({ pending: '<span class="pill lv">زیر غور</span>', approved: '<span class="pill ok">منظور</span>', rejected: '<span class="pill no">نامنظور</span>' }[s]);
const ttTable = rows => `<div class="tbl"><div class="tr hd" style="grid-template-columns:1fr 2fr 2fr 1fr"><span>پیریڈ</span><span>مضمون</span><span>ٹیچر</span><span>وقت</span></div>${rows.map(r => `<div class="tr" style="grid-template-columns:1fr 2fr 2fr 1fr"><span class="num">${r.period}</span><span>${esc(r.subject)}</span><span>${esc(r.teacher)}</span><span class="num">${esc(r.time)}</span></div>`).join('') || '<div class="empty">اس دن کا ٹائم ٹیبل ابھی نہیں بنا</div>'}</div>`;
async function refreshBadges() {
  try {
    if (role() === 'admin') { const [l, m] = await Promise.all([GET('/api/leaves?status=pending'), GET('/api/messages')]); badges = { inbox: l.length + m.length }; }
    else if (role() === 'teacher') { const l = await GET('/api/leaves?status=pending'); badges = { inbox: l.length }; }
    navR();
  } catch (e) {}
}

const V = {
login() {
  head(brand ? brand.name : 'زاہی اسکول', brand ? 'اسکول، اساتذہ اور والدین کے لیے' : 'اسکول، اساتذہ اور والدین — ایک ایپ میں');
  return `${logoOf() ? `<div style="text-align:center">${logoImg(120, 'background:#fff;box-shadow:var(--sh)')}</div>` : ''}<div class="card" style="max-width:460px;width:100%;margin:0 auto;gap:10px">
  <form id="lf" style="display:flex;flex-direction:column;gap:10px">
  <label class="f">موبائل نمبر<input name="phone" inputmode="tel" required class="num" placeholder="03001234567" autocomplete="username"></label>
  <label class="f">پاس ورڈ / PIN<input name="password" type="password" required autocomplete="current-password"></label>
  <button class="btn" type="submit">لاگ ان</button></form>
  <div class="note">والدین: اسکول کا دیا ہوا 4 ہندسوں والا PIN لکھیں۔ ٹیچر اور انتظامیہ: اپنا پاس ورڈ۔</div></div>
  ${brand ? '' : '<button class="link" data-go="setup">نیا اسکول رجسٹر کریں (صرف زاہی ایپس کے لیے)</button>'}`;
},
setup() {
  head('نیا اسکول', 'اسکول اور اس کا ایڈمن اکاؤنٹ بنائیں');
  return `<form id="suf" class="card" style="gap:10px;max-width:460px;width:100%;margin:0 auto">
  <label class="f">سیٹ اپ کی چابی (SETUP_KEY)<input name="key" type="password" required></label>
  <label class="f">اسکول کا نام<input name="school" required></label>
  <label class="f">اسکول کا لنک (انگریزی، اختیاری) — مثلاً apex لکھیں تو apex.zahi.pk<input name="slug" dir="ltr" class="num" pattern="[a-z0-9-]*"></label>
  <label class="f">پرنسپل / ایڈمن کا نام<input name="name" required></label>
  <label class="f">ایڈمن کا موبائل نمبر<input name="phone" inputmode="tel" required class="num"></label>
  <label class="f">ایڈمن کا پاس ورڈ (کم از کم 6 حروف)<input name="password" type="password" minlength="6" required></label>
  <button class="btn" type="submit">اسکول بنائیں</button></form>
  <button class="btn o sm" data-go="login">واپس</button>`;
},
menu() {
  head('مینو', school());
  return `<div class="tiles">${MENU[role()].map(k => `<button class="tile" data-go="${k}">${icon(MOD[k][1])}${MOD[k][0]}${badges[k] ? `<span class="badge">${badges[k]}</span>` : ''}</button>`).join('')}
  <button class="tile" data-act="logout">${icon('out')}لاگ آؤٹ</button></div>
  <button class="btn o sm" data-act="theme">رات / دن کا انداز بدلیں</button>`;
},

async dash() {
  head(`السلام علیکم، ${me.user.name}`, longDate());
  const [d, s] = await Promise.all([GET('/api/dashboard'), GET('/api/insights')]);
  badges.inbox = s.pendingLeaves + s.openMessages;
  const pct = d.total ? Math.round(d.present / d.total * 100) : 0, net = s.money.income - s.money.expense;
  const alert = (cls, title, list, line, action) => list.length ? `<div class="card alert ${cls}"><b style="font-size:14px">${title} (${list.length})</b>${list.slice(0, 6).map(x => `<div class="li"><button class="link" data-act="stuView" data-id="${x.id}" style="text-decoration:none;color:inherit;text-align:start">${esc(x.name)} <span class="note">· ${esc(x.class_name)}</span></button><span style="display:flex;gap:6px;align-items:center">${line(x)}${action ? action(x) : ''}</span></div>`).join('')}${list.length > 6 ? `<span class="note">اور ${list.length - 6} مزید</span>` : ''}</div>` : '';
  const alerts = [
    alert('', 'مسلسل غیر حاضر', s.absentStreak, x => `<span class="pill no">${x.days} دن</span>`, x => waBtn(x.phone, `السلام علیکم ${x.father} صاحب،\n${x.name} پچھلے ${x.days} دن سے اسکول نہیں آ رہا/رہی۔ خیریت ہے؟ مہربانی فرما کر اسکول سے رابطہ کریں۔${sig()}`, 'پوچھیں')),
    alert('w', 'کم حاضری (75% سے کم)', s.lowAttendance, x => `<span class="pill lv">${x.pct}%</span>`),
    alert('', 'فیس کے نادہندہ (2+ مہینے)', s.defaulters, x => `<span class="pill no">${x.months} مہینے</span>`, x => waBtn(x.phone, `السلام علیکم ${x.father} صاحب،\n${x.name} کی ${x.months} مہینوں کی فیس باقی ہے۔ مہربانی فرما کر جلد جمع کروا دیں۔${sig()}`, 'یاد دہانی')),
    alert('w', 'کمزور طلبہ (50% سے کم)', s.weak, x => `<span class="pill lv">${x.pct}%</span>`),
    alert('g', 'کلاس کے ٹاپر', s.toppers, x => `<span class="pill ok">${x.pct}%</span>`),
  ].join('');
  return `<div class="grid2 g-auto">${stat('کل طلبہ', d.total)}${stat('آج حاضر', `${d.present} <span style="font-size:13px">(${pct}%)</span>`, 'var(--good)')}${stat('اس مہینے فیس وصول', rs(d.collected), '', `${d.dueCount} طلبہ کی باقی`)}${stat('اس مہینے بچت', rs(net), net < 0 ? 'var(--bad)' : 'var(--good)', `اخراجات ${rs(s.money.expense)}`)}</div>
  ${s.pendingLeaves || s.openMessages ? `<button class="row" data-go="inbox"><span class="t"><b>${s.pendingLeaves} چھٹی کی درخواستیں · ${s.openMessages} پیغامات</b><span>والدین جواب کا انتظار کر رہے ہیں</span></span><span class="pill no">دیکھیں</span></button>` : ''}
  <div class="two"><div class="card"><b style="font-size:14px">پچھلے 7 دن کی حاضری (%)</b>${s.attendanceTrend.length ? bars(s.attendanceTrend, r => fmtD(r.date), r => Math.round(r.p / r.t * 100)) : '<div class="empty">ابھی حاضری نہیں لگی</div>'}</div>
  <div class="card"><b style="font-size:14px">ماہانہ فیس وصولی</b>${s.feeTrend.length ? bars(s.feeTrend, r => mShort(r.month), r => r.amt, v => v >= 1000 ? Math.round(v / 1000) + 'k' : v) : '<div class="empty">ابھی کوئی فیس درج نہیں</div>'}</div></div>
  <div class="h2"><span>اسمارٹ الرٹس</span><span class="note">جن پر آج توجہ چاہیے</span></div>
  ${alerts || '<div class="card alert g"><b style="font-size:14px">سب ٹھیک ہے</b><span class="note">کوئی مسلسل غیر حاضر، نادہندہ یا کمزور طالب علم نظر نہیں آیا۔</span></div>'}
  <div class="h2"><span>آج کی حاضری — کلاس وار</span></div>
  <div class="two">${d.classes.map(c => `<div class="row"><span class="t"><b>${esc(c.name)}</b><span>${c.total} طلبہ</span></span>${c.marked ? `<span class="pill ${c.present === c.total ? 'ok' : 'lv'}">${c.present}/${c.total}</span>` : `<button class="pill no" style="border:0;cursor:pointer" data-act="attFor" data-v="${c.id}">ابھی باقی</button>`}</div>`).join('') || noClass()}</div>`;
},

async students() {
  if (!classes().length) { head('طلبہ'); return noClass(); }
  const q = (P.q || '').trim(), c = curCls();
  head('طلبہ', q ? 'تمام کلاسوں میں تلاش' : clsName(c));
  const list = await GET('/api/students?' + (q ? 'q=' + encodeURIComponent(q) : 'class_id=' + c));
  return `<div class="grid2"><button class="btn" data-act="newStu">${icon('users')} نیا داخلہ</button><button class="btn o" data-go="classes">کلاسیں / پروموشن</button></div>
  <label class="f">تلاش (تمام کلاسیں)<input id="q" value="${esc(q)}" placeholder="نام، والد، رول یا فون"></label>${q ? '' : clsChips(c)}
  <div class="note">${list.length} طلبہ</div><div class="two">
  ${list.map(s => `<button class="row" data-act="stuView" data-id="${s.id}"><span class="t"><b>${esc(s.name)}</b><span>${q ? esc(s.class_name) + ' · ' : ''}رول <span class="num">${s.roll ?? '—'}</span> · والد: ${esc(s.father)}</span></span>${s.paid ? '<span class="pill ok">فیس ادا</span>' : '<span class="pill no">فیس باقی</span>'}</button>`).join('') || '<div class="empty">کوئی طالب علم نہیں</div>'}</div>`;
},
async stuForm() {
  if (!classes().length) { head('نیا داخلہ'); return noClass(); }
  const s = P.id ? await GET('/api/students/' + P.id) : { name: '', father: '', phone: '', class_id: curCls(), roll: '', fee: '', gender: '' };
  head(P.id ? 'معلومات بدلیں' : 'نیا داخلہ');
  return `<form id="stf" class="card" style="gap:10px">
  <div class="grid2"><label class="f">طالب علم کا نام *<input name="name" required value="${esc(s.name)}"></label>
  <label class="f">والد کا نام *<input name="father" required value="${esc(s.father)}"></label></div>
  <label class="f">والدین کا موبائل (واٹس ایپ) *<input name="phone" required inputmode="tel" class="num" value="${esc(s.phone)}" placeholder="03001234567"></label>
  <div class="grid2"><label class="f">کلاس<select name="class_id">${classes().map(c => `<option value="${c.id}"${c.id == s.class_id ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
  <label class="f">رول نمبر<input name="roll" type="number" class="num" value="${esc(s.roll ?? '')}"></label></div>
  <div class="grid2"><label class="f">ماہانہ فیس (روپے) *<input name="fee" type="number" min="0" required class="num" value="${esc(s.fee)}"></label>
  <label class="f">جنس<select name="gender"><option value="">—</option><option${s.gender === 'لڑکا' ? ' selected' : ''}>لڑکا</option><option${s.gender === 'لڑکی' ? ' selected' : ''}>لڑکی</option></select></label></div>
  <div class="grid2"><label class="f">تاریخ پیدائش<input name="dob" type="date" class="num" value="${esc(s.dob || '')}"></label>
  <label class="f">داخلہ نمبر<input name="adm_no" class="num" value="${esc(s.adm_no || '')}"></label></div>
  <div class="grid2"><label class="f">تاریخ داخلہ<input name="adm_date" type="date" class="num" value="${esc(s.adm_date || '')}"></label>
  <label class="f">پتہ<input name="address" value="${esc(s.address || '')}"></label></div>
  <button class="btn" type="submit">محفوظ کریں</button></form>
  <button class="btn o sm" ${P.id ? `data-act="stuView" data-id="${P.id}"` : 'data-go="students"'}>واپس</button>`;
},
async stuView() {
  const s = await GET('/api/students/' + P.id); S.stu = s;
  head(s.name, `${s.class_name} · رول ${s.roll ?? '—'}`);
  const tn = P.tn || S.tn || TESTS[0], rows = s.results.filter(r => r.name === tn);
  const got = rows.reduce((a, r) => a + (r.marks ?? 0), 0), tot = rows.filter(r => r.marks != null).reduce((a, r) => a + r.total, 0);
  const pinBox = P.pin ? `<div class="box">والدین کا PIN: <span class="pin">${esc(P.pin)}</span><br><span class="note">یہ PIN صرف ابھی نظر آ رہا ہے۔ والدین کو بھیج دیں۔</span><br>${waBtn(s.phone, loginMsg(s, P.pin), 'PIN واٹس ایپ پر بھیجیں')}</div>` : '';
  return `${pinBox}<div class="two"><div class="card"><span class="note">والد: ${esc(s.father)} · <span class="num">${esc(s.phone)}</span> · ماہانہ فیس <span class="num">${rs(s.fee)}</span></span>
  ${s.adm_no || s.dob ? `<span class="note">${s.adm_no ? 'داخلہ نمبر ' + esc(s.adm_no) : ''}${s.dob ? ' · پیدائش ' + fullD(s.dob) : ''}</span>` : ''}
  <div class="grid2">${waBtn(s.phone, `السلام علیکم ${s.father} صاحب،${sig()}`, 'والدین کو واٹس ایپ')}<button class="chip" data-act="editStu" data-id="${s.id}">معلومات بدلیں</button></div>
  <div class="grid2"><button class="chip" data-act="openPrint" data-v="admForm">داخلہ فارم پرنٹ</button><button class="chip" data-act="openPrint" data-v="report">رزلٹ کارڈ پرنٹ</button></div></div>
  <div class="grid2">${stat('آج', s.today ? AT[s.today] : 'ابھی نہیں لگی', s.today === 'P' ? 'var(--good)' : s.today ? 'var(--bad)' : 'var(--mut)')}<div class="card stat"><span>اس مہینے حاضری</span><b>${s.attendance.present}/${s.attendance.total}</b>${attBar(s.attendance)}</div></div></div>
  <div class="card"><b style="font-size:13px">فیس — پچھلے 3 مہینے</b>${s.fees.map(f => `<div style="display:flex;justify-content:space-between;font-size:13px"><span>${mName(f.month)}</span>${f.paid ? `<span class="pill ok">ادا ${fmtD(f.paid.paid_date)}</span>` : '<span class="pill no">باقی</span>'}</div>`).join('')}</div>
  ${chips(TESTS.map(t => [t, t]), tn, 'tn')}
  ${rows.length ? `<div class="tbl"><div class="tr hd"><span>مضمون</span><span>حاصل</span><span>کل</span><span>گریڈ</span></div>${rows.map(r => `<div class="tr"><span>${esc(r.subject)}</span><span class="num">${r.marks ?? '—'}</span><span class="num">${r.total}</span><span class="num">${r.marks != null ? grade(r.marks / r.total * 100) : '—'}</span></div>`).join('')}</div>
  <div class="note">کل ${got}/${tot}${tot ? ` (${Math.round(got / tot * 100)}%)` : ''} · کلاس پوزیشن ${s.positions[tn] ?? '—'}</div>
  ${waBtn(s.phone, resultText(s, tn), 'رزلٹ والدین کو واٹس ایپ کریں')}` : '<div class="empty">اس امتحان کے نمبر ابھی درج نہیں ہوئے</div>'}
  <form id="cmf" class="card" style="gap:6px"><label class="f">رزلٹ کارڈ کے لیے ٹیچر کا تبصرہ<textarea name="comment">${esc(s.comment)}</textarea></label><button class="btn sm" type="submit">تبصرہ محفوظ کریں</button></form>
  ${role() === 'admin' ? `<div class="grid2"><button class="btn o sm" data-act="resetPin" data-id="${s.id}">والدین کا نیا PIN</button>
  <button class="btn r sm" data-act="delStu" data-id="${s.id}">${armed === 'ds' ? 'یقین ہے؟ دوبارہ دبائیں' : 'اسکول سے خارج کریں'}</button></div>` : ''}
  <button class="btn o sm" data-go="students">واپس</button>`;
},
admForm() {
  const s = S.stu; head('داخلہ فارم', s.name);
  return `<div class="noprint grid2"><button class="btn" data-act="print">${icon('print')} پرنٹ / PDF</button><button class="btn o" data-act="stuView" data-id="${s.id}">واپس</button></div>
  <div class="paper">${logoImg(64, 'display:block;margin:0 auto 6px')}<h2>${esc(school())}</h2><div class="sub">${esc(me.school.address || '')} ${me.school.phone ? '· ' + esc(me.school.phone) : ''}</div><div class="sub" style="font-size:15px;margin-top:6px"><b>داخلہ فارم</b></div>
  <table>${[['داخلہ نمبر', s.adm_no], ['تاریخ داخلہ', fullD(s.adm_date)], ['طالب علم کا نام', s.name], ['والد کا نام', s.father], ['جنس', s.gender], ['تاریخ پیدائش', fullD(s.dob)], ['کلاس', s.class_name], ['رول نمبر', s.roll], ['موبائل نمبر', s.phone], ['پتہ', s.address], ['ماہانہ فیس', rs(s.fee) + ' روپے']].map(([k, v]) => `<tr><th style="width:35%">${k}</th><td>${esc(v ?? '')}</td></tr>`).join('')}</table>
  <div class="sign"><span>دستخط والد / سرپرست</span><span>دستخط پرنسپل</span></div></div>`;
},
report() {
  const s = S.stu, tn = P.tn || S.tn || TESTS[0], rows = s.results.filter(r => r.name === tn && r.marks != null);
  head('رزلٹ کارڈ', s.name);
  return `<div class="noprint">${chips(TESTS.map(t => [t, t]), tn, 'tn')}</div><div class="noprint grid2"><button class="btn" data-act="print">${icon('print')} پرنٹ / PDF</button><button class="btn o" data-act="stuView" data-id="${s.id}">واپس</button></div>
  ${rows.length ? reportPaper(s, tn, rows) : '<div class="empty">اس امتحان کے نمبر ابھی درج نہیں ہوئے</div>'}`;
},

classes() {
  head('کلاسیں', school());
  const opts = classes().map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('');
  return `<form id="clf" class="grid2" style="align-items:end"><label class="f">نئی کلاس<input name="name" required placeholder="مثلاً کلاس 5"></label><button class="btn sm" type="submit">شامل کریں</button></form>
  <div class="two">${classes().map(c => `<div class="row"><span class="t"><b>${esc(c.name)}</b></span><button class="chip" data-act="delCls" data-id="${c.id}">${armed === 'dc' + c.id ? 'یقین ہے؟' : 'مٹائیں'}</button></div>`).join('') || '<div class="empty">ابھی کوئی کلاس نہیں</div>'}</div>
  ${classes().length > 1 ? `<form id="prf" class="card" style="gap:8px"><b style="font-size:14px">پروموشن — پوری کلاس اگلی کلاس میں</b><span class="note">نئے سال پر: پہلے سب سے بڑی کلاس آگے بھیجیں، پھر نیچے والی، تاکہ کلاسیں آپس میں نہ ملیں۔</span>
  <div class="grid2"><label class="f">اس کلاس کے سب طلبہ<select name="from">${opts}</select></label><label class="f">اس کلاس میں بھیجیں<select name="to">${opts}</select></label></div>
  <button class="btn sm o" type="submit">پروموٹ کریں</button></form>` : ''}`;
},

async fees() {
  const m = P.m || me.months[0], f = P.f || 'due', c = P.fc || 'all';
  head('فیس', mName(m));
  const d = await GET('/api/fees?month=' + m);
  const inCls = d.students.filter(s => c === 'all' || s.class_name === clsName(c));
  const list = inCls.filter(s => f === 'due' ? s.amount == null : f === 'paid' ? s.amount != null : true);
  const coll = inCls.reduce((a, s) => a + (s.amount || 0), 0), dueL = inCls.filter(s => s.amount == null);
  return `<div class="grid3">${stat('وصول', rs(coll), 'var(--good)')}${stat('باقی', rs(dueL.reduce((a, s) => a + s.fee, 0)), 'var(--bad)')}${stat('طلبہ باقی', dueL.length)}</div>
  ${chips(me.months.map(x => [x, mName(x)]), m, 'fM')}${chips([['all', 'سب کلاسیں'], ...classes().map(x => [x.id, x.name])], c, 'fC')}${chips([['due', 'باقی'], ['paid', 'ادا شدہ'], ['all', 'سب']], f, 'fF')}
  <div class="two">${list.map(s => `<div class="row"><span class="t"><b>${esc(s.name)}</b><span>${esc(s.class_name)} · <span class="num">${rs(s.amount ?? s.fee)}</span> روپے</span></span>
   ${s.amount != null ? `<span style="display:flex;gap:6px"><button class="chip" data-act="receipt" data-id="${s.id}">رسید</button><button class="pill ok" style="border:0;cursor:pointer" data-act="unpay" data-id="${s.id}">${armed === 'up' + s.id ? 'واپس لیں؟' : 'ادا ' + fmtD(s.paid_date) + ' ✕'}</button></span>`
   : `<span style="display:flex;gap:6px">${waBtn(s.phone, `السلام علیکم ${s.father} صاحب،\n${s.name} (${s.class_name}) کی ${mName(m)} کی فیس ${rs(s.fee)} روپے ابھی باقی ہے۔ مہربانی فرما کر جلد جمع کروا دیں۔${sig()}`, 'یاد دہانی')}<button class="chip" data-act="pay" data-id="${s.id}">وصول</button></span>`}</div>`).join('') || '<div class="empty">کوئی نہیں</div>'}</div>`;
},
receipt() {
  const s = P.s, m = P.m;
  head('فیس کی رسید', s.name);
  const no = `${m.replace('-', '')}-${s.id}`;
  return `<div class="noprint grid3"><button class="btn" data-act="print">${icon('print')} پرنٹ</button>${waBtn(s.phone, `السلام علیکم ${s.father} صاحب،\n${s.name} (${s.class_name}) کی ${mName(m)} کی فیس ${rs(s.amount)} روپے وصول ہو گئی۔ رسید نمبر ${no}، تاریخ ${fmtD(s.paid_date)}۔ شکریہ!${sig()}`, 'رسید واٹس ایپ کریں')}<button class="btn o" data-go="fees">واپس</button></div>
  <div class="paper">${logoImg(64, 'display:block;margin:0 auto 6px')}<h2>${esc(school())}</h2><div class="sub">${esc(me.school.address || '')} ${me.school.phone ? '· ' + esc(me.school.phone) : ''}</div><div class="sub" style="font-size:15px;margin-top:6px"><b>فیس کی رسید</b></div>
  <table>${[['رسید نمبر', no], ['تاریخ', fullD(s.paid_date)], ['طالب علم', s.name], ['والد', s.father], ['کلاس', s.class_name], ['مہینہ', mName(m)], ['رقم', rs(s.amount) + ' روپے']].map(([k, v]) => `<tr><th style="width:35%">${k}</th><td>${esc(v)}</td></tr>`).join('')}</table>
  <div class="sign"><span>وصول کنندہ</span><span>مہر اسکول</span></div></div>`;
},

async ann() {
  const admin = role() === 'admin';
  head('اعلانات', admin ? 'سب والدین کو ایک ساتھ' : 'اسکول کے اعلانات');
  const list = await GET('/api/announcements');
  return `${admin ? `<form id="anf" class="card" style="gap:8px"><label class="f">نیا اعلان<textarea name="text" required></textarea></label>
  <label class="f">کس کو؟<select name="class_id"><option value="">سب والدین</option>${classes().map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select></label>
  <button class="btn sm" type="submit">اعلان بھیجیں</button></form>` : ''}
  ${list.map(a => `<div class="card"><div style="display:flex;justify-content:space-between"><span class="pill in">${a.class_name ? esc(a.class_name) : 'سب والدین'}</span><span class="note num">${fmtD(a.date)}</span></div><span style="font-size:14px;white-space:pre-line">${esc(a.text)}</span>
  ${admin ? `<div style="display:flex;justify-content:space-between;align-items:center"><span class="note">${a.seen} / ${a.target} والدین نے دیکھا</span><button class="chip" data-act="delAnn" data-id="${a.id}">${armed === 'da' + a.id ? 'یقین ہے؟' : 'مٹائیں'}</button></div>` : ''}</div>`).join('') || '<div class="empty">ابھی کوئی اعلان نہیں</div>'}`;
},

async inbox() {
  const admin = role() === 'admin', tab = admin ? (P.tab || 'leaves') : 'leaves';
  head('درخواستیں', 'والدین کی طرف سے');
  let html = admin ? chips([['leaves', 'چھٹی کی درخواستیں'], ['msgs', 'پیغامات']], tab, 'tab') : '';
  if (tab === 'leaves') {
    const st = P.st || 'pending', list = await GET('/api/leaves?status=' + st);
    html += chips([['pending', 'زیر غور'], ['all', 'سب']], st, 'st') + (list.map(l => `<div class="card"><div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:14px">${esc(l.name)} <span class="note">· ${esc(l.class_name)}</span></b>${lvPill(l.status)}</div>
    <span class="note">${fullD(l.from_date)}${l.to_date !== l.from_date ? ' سے ' + fullD(l.to_date) + ' تک' : ''}</span><span style="font-size:14px;white-space:pre-line">${esc(l.reason)}</span>
    ${l.status === 'pending' ? `<div class="grid2"><button class="btn sm" data-act="leave" data-id="${l.id}" data-v="approved">منظور کریں</button><button class="btn sm r" data-act="leave" data-id="${l.id}" data-v="rejected">نامنظور</button></div><span class="note">منظوری پر ان دنوں کی حاضری خود "چھٹی" لگ جائے گی۔</span>` : waBtn(l.phone, `السلام علیکم ${l.father} صاحب،\n${l.name} کی چھٹی کی درخواست ${l.status === 'approved' ? 'منظور' : 'نامنظور'} کر دی گئی ہے۔${sig()}`, 'والدین کو بتائیں')}</div>`).join('') || '<div class="empty">کوئی درخواست نہیں</div>');
  } else {
    const open = P.open !== '0', list = await GET('/api/messages?open=' + (open ? 1 : 0));
    html += chips([['1', 'جواب باقی'], ['0', 'سب']], open ? '1' : '0', 'open') + (list.map(m => `<div class="card"><div style="display:flex;justify-content:space-between"><b style="font-size:14px">${esc(m.father)} <span class="note">(${esc(m.name)} · ${esc(m.class_name)})</span></b><span class="note num">${fmtD(m.date)}</span></div>
    <span style="font-size:14px;white-space:pre-line">${esc(m.text)}</span>
    ${m.reply ? `<div class="box"><b style="font-size:12px">جواب (${fmtD(m.reply_date)}):</b> ${esc(m.reply)}</div>` : `<form class="rpf" data-id="${m.id}" style="display:flex;flex-direction:column;gap:6px"><label class="f">جواب<textarea name="reply" required style="height:64px"></textarea></label><div class="grid2"><button class="btn sm" type="submit">جواب بھیجیں</button>${waBtn(m.phone, `السلام علیکم ${m.father} صاحب،${sig()}`, 'واٹس ایپ پر بات کریں')}</div></form>`}</div>`).join('') || '<div class="empty">کوئی پیغام نہیں</div>');
  }
  return html;
},

async teachers() {
  head('اساتذہ', school());
  const list = await GET('/api/teachers');
  const box = P.pass ? `<div class="box">ٹیچر کا پاس ورڈ: <span class="pin">${esc(P.pass)}</span><br>${waBtn(P.tphone, `السلام علیکم،\n${school()} کی ایپ میں آپ کا اکاؤنٹ بن گیا ہے۔\nلنک: ${location.origin}\nموبائل: ${P.tphone}\nپاس ورڈ: ${P.pass}`, 'واٹس ایپ پر بھیجیں')}</div>` : '';
  return `${box}<div class="two"><form id="tf" class="card" style="gap:8px"><b style="font-size:14px">نیا ٹیچر</b>
  <label class="f">نام<input name="name" required></label><label class="f">موبائل نمبر<input name="phone" inputmode="tel" required class="num"></label>
  <label class="f">پاس ورڈ (خالی چھوڑیں تو خود بن جائے گا)<input name="password" minlength="4"></label><button class="btn sm" type="submit">اکاؤنٹ بنائیں</button></form>
  <div style="display:flex;flex-direction:column;gap:8px">${list.map(t => `<div class="row"><span class="t"><b>${esc(t.name)}</b><span class="num">${esc(t.phone)}</span></span><button class="chip" data-act="delT" data-id="${t.id}">${armed === 'dt' + t.id ? 'یقین ہے؟' : 'ہٹائیں'}</button></div>`).join('') || '<div class="empty">ابھی کوئی ٹیچر نہیں</div>'}
  <button class="btn o sm" data-go="staffAtt">اساتذہ کی حاضری</button></div></div>`;
},
async staffAtt() {
  const date = P.date || today();
  head('اساتذہ کی حاضری', date === today() ? longDate() : fullD(date));
  if (!P.data || P.dataKey !== 's' + date) { P.data = await GET('/api/staff-att?date=' + date); P.dataKey = 's' + date; P.draft = Object.fromEntries(P.data.staff.map(s => [s.id, s.status || 'P'])); }
  const st = P.data.staff;
  return `<label class="f">تاریخ<input type="date" id="attDate" class="num" value="${date}" max="${today()}"></label>
  <div class="two">${st.map(s => `<div class="row"><span class="t"><b>${esc(s.name)}</b><span>اس مہینے ${s.month.p}/${s.month.t} دن حاضر</span></span><span class="seg">${Object.entries(AT).map(([k, l]) => `<button class="${P.draft[s.id] === k ? 's' + k : ''}" data-act="mark" data-id="${s.id}" data-k="${k}">${l}</button>`).join('')}</span></div>`).join('') || '<div class="empty">پہلے "اساتذہ" میں ٹیچرز کے اکاؤنٹ بنائیں</div>'}</div>
  ${st.length ? `<button class="btn" data-act="saveStaff">حاضری محفوظ کریں</button>` : ''}`;
},

async exp() {
  const m = P.m || me.months[0];
  head('اخراجات', mName(m));
  const d = await GET('/api/expenses?month=' + m);
  const total = d.items.reduce((a, x) => a + x.amount, 0), net = d.income - total;
  const byCat = Object.entries(d.items.reduce((a, x) => (a[x.category] = (a[x.category] || 0) + x.amount, a), {})).sort((a, b) => b[1] - a[1]);
  return `<div class="grid3">${stat('فیس آمدنی', rs(d.income), 'var(--good)')}${stat('اخراجات', rs(total), 'var(--bad)')}${stat('بچت', rs(net), net < 0 ? 'var(--bad)' : 'var(--good)')}</div>
  ${chips(me.months.map(x => [x, mName(x)]), m, 'fM')}
  <div class="two"><form id="exf" class="card" style="gap:8px"><b style="font-size:14px">نیا خرچ</b>
  <div class="grid2"><label class="f">قسم<select name="category">${EXP_CAT.map(c => `<option>${c}</option>`).join('')}</select></label><label class="f">رقم<input name="amount" type="number" min="1" required class="num"></label></div>
  <div class="grid2"><label class="f">تاریخ<input name="date" type="date" class="num" value="${today()}" max="${today()}"></label><label class="f">تفصیل<input name="note" placeholder="مثلاً مس صائمہ کی تنخواہ"></label></div>
  <button class="btn sm" type="submit">درج کریں</button></form>
  ${byCat.length ? `<div class="card"><b style="font-size:14px">قسم وار</b>${byCat.map(([k, v]) => `<div style="font-size:13px"><div style="display:flex;justify-content:space-between"><span>${esc(k)}</span><b class="num">${rs(v)}</b></div><div class="bar"><i style="width:${Math.round(v / total * 100)}%;background:var(--acc)"></i></div></div>`).join('')}</div>` : ''}</div>
  ${d.items.map(x => `<div class="row"><span class="t"><b>${esc(x.category)} · <span class="num">${rs(x.amount)}</span></b><span>${fmtD(x.date)}${x.note ? ' · ' + esc(x.note) : ''}</span></span><button class="chip" data-act="delExp" data-id="${x.id}">${armed === 'de' + x.id ? 'یقین ہے؟' : 'مٹائیں'}</button></div>`).join('') || '<div class="empty">اس مہینے کوئی خرچ درج نہیں</div>'}`;
},

settings() {
  head('اسکول کی سیٹنگز');
  const col = P.color || me.school.color || COLORS[0];
  return `<form id="sf" class="card" style="gap:10px"><label class="f">اسکول کا نام (میسج، رسید اور رزلٹ میں جائے گا)<input name="name" required value="${esc(school())}"></label>
  <div class="grid2"><label class="f">اسکول کا فون<input name="phone" class="num" value="${esc(me.school.phone || '')}"></label><label class="f">پتہ<input name="address" value="${esc(me.school.address || '')}"></label></div>
  <div class="f note">اسکول کا لوگو</div>
  <div style="display:flex;gap:12px;align-items:center">${(P.logo ?? logoOf()) ? `<img src="${esc(P.logo ?? logoOf())}" alt="لوگو" style="width:72px;height:72px;object-fit:contain;border-radius:50%;background:#fff;border:1px solid var(--line)">` : '<span class="note">ابھی کوئی لوگو نہیں</span>'}
  <label class="btn o sm" style="width:auto;cursor:pointer">لوگو چنیں<input type="file" id="logoIn" accept="image/*" hidden></label>${(P.logo ?? logoOf()) ? '<button type="button" class="chip" data-act="rmLogo">ہٹائیں</button>' : ''}</div>
  <div class="f note">اسکول کا رنگ</div><div class="chips">${COLORS.map(c => `<button type="button" class="sw${c === col ? ' on' : ''}" style="background:${c}" data-act="color" data-v="${c}" aria-label="رنگ ${c}"></button>`).join('')}</div>
  <button class="btn sm" type="submit">محفوظ کریں</button></form>
  <button class="btn o sm" data-act="theme">رات / دن کا انداز بدلیں</button>
  <div class="card"><b style="font-size:14px">ایپ کا لنک</b><span class="num" dir="ltr">${esc(location.origin)}</span><span class="note">یہی لنک ٹیچرز اور والدین کو دیں۔ موبائل میں "Add to Home screen" کر لیں تو ایپ کی طرح کھلے گا۔</span></div>`;
},
password() {
  head('پاس ورڈ بدلیں');
  return `<form id="pwf" class="card" style="gap:8px;max-width:460px"><label class="f">پرانا پاس ورڈ / PIN<input name="old" type="password" required></label><label class="f">نیا پاس ورڈ<input name="new" type="password" minlength="4" required></label><button class="btn sm" type="submit">بدلیں</button></form>`;
},

async att() {
  if (!classes().length) { head('حاضری'); return noClass(); }
  const c = curCls(), date = P.date || today();
  head('حاضری — ' + clsName(c), date === today() ? longDate() : fullD(date));
  if (!P.data || P.dataKey !== c + date) { P.data = await GET(`/api/attendance?class_id=${c}&date=${date}`); P.dataKey = c + date; P.draft = Object.fromEntries(P.data.students.map(s => [s.id, s.status || 'P'])); P.saved = P.data.students.some(s => s.status); }
  const d = P.draft, cnt = k => Object.values(d).filter(v => v === k).length, st = P.data.students;
  const absent = P.saved ? st.filter(s => d[s.id] === 'A') : [];
  return `${clsChips(c)}<div class="grid2"><label class="f">تاریخ<input type="date" id="attDate" class="num" value="${date}" max="${today()}"></label><button class="btn o sm" data-act="allP" style="align-self:end">سب حاضر</button></div>
  <div class="note" style="display:flex;justify-content:space-between"><span style="color:var(--good)">حاضر ${cnt('P')}</span><span style="color:var(--bad)">غیر حاضر ${cnt('A')}</span><span style="color:var(--wfg)">چھٹی ${cnt('L')}</span></div>
  <div class="two">${st.map(s => `<div class="row"><span class="t"><b>${esc(s.name)}</b><span>رول <span class="num">${s.roll ?? '—'}</span></span></span><span class="seg">${Object.entries(AT).map(([k, l]) => `<button class="${d[s.id] === k ? 's' + k : ''}" data-act="mark" data-id="${s.id}" data-k="${k}">${l}</button>`).join('')}</span></div>`).join('') || '<div class="empty">اس کلاس میں کوئی طالب علم نہیں</div>'}</div>
  ${st.length ? `<button class="btn" data-act="saveAtt">${P.saved ? 'حاضری دوبارہ محفوظ کریں' : 'حاضری محفوظ کریں'}</button>` : ''}
  ${absent.length ? `<div class="card" style="gap:6px"><b style="font-size:13px">غیر حاضر بچوں کے والدین کو اطلاع</b>${absent.map(s => `<div style="display:flex;justify-content:space-between;align-items:center"><span>${esc(s.name)}</span>${waBtn(s.phone, `السلام علیکم ${s.father} صاحب،\n${s.name} آج (${fmtD(date)}) اسکول میں غیر حاضر ہے۔${sig()}`)}</div>`).join('')}</div>` : ''}`;
},
async hw() {
  if (!classes().length) { head('ہوم ورک'); return noClass(); }
  const c = curCls();
  head('ہوم ورک — ' + clsName(c), longDate());
  const list = await GET('/api/homework?class_id=' + c);
  return `${clsChips(c)}<div class="two"><form id="hwf" class="card" style="gap:8px"><label class="f">مضمون<select name="subject">${SUBJ.map(s => `<option>${s}</option>`).join('')}</select></label>
  <label class="f">آج کا کام<textarea name="text" required placeholder="مثلاً سبق 8 پڑھیں اور سوال 1 سے 5 لکھیں"></textarea></label><button class="btn sm" type="submit">والدین کو بھیجیں</button></form>
  <div style="display:flex;flex-direction:column;gap:8px">${list.map(h => `<div class="card"><div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:14px">${esc(h.subject)}</b><span class="note num">${fmtD(h.date)} <button class="chip" data-act="delHw" data-id="${h.id}">مٹائیں</button></span></div><span style="font-size:13px;white-space:pre-line">${esc(h.text)}</span></div>`).join('') || '<div class="empty">ابھی کوئی ہوم ورک نہیں</div>'}</div></div>`;
},
async marks() {
  if (!classes().length) { head('نمبر'); return noClass(); }
  const c = curCls(), sb = P.s || S.s || SUBJ[0], tn = P.tn || S.tn || TESTS[0];
  head('امتحان کے نمبر', `${tn} · ${clsName(c)} · ${sb}`);
  const d = await GET(`/api/marks?class_id=${c}&name=${encodeURIComponent(tn)}&subject=${encodeURIComponent(sb)}`);
  const total = d.total ?? (tn === TESTS[0] ? 50 : 100);
  const filled = d.students.filter(s => s.marks != null), avg = filled.length ? Math.round(filled.reduce((a, s) => a + s.marks, 0) / filled.length / total * 100) : null;
  return `${chips(TESTS.map(t => [t, t]), tn, 'tn')}${clsChips(c)}${chips(SUBJ.map(s => [s, s]), sb, 'subj')}
  <div class="grid2"><label class="f">کل نمبر<input id="mkTotal" type="number" min="1" class="num" value="${total}"></label>${stat('کلاس اوسط', avg == null ? '—' : avg + '%')}</div>
  <div class="tbl"><div class="mk tr hd" style="grid-template-columns:2fr 1fr"><span>طالب علم</span><span>حاصل کردہ نمبر</span></div>
  ${d.students.map(s => `<div class="mk"><label for="mk_${s.id}" style="font-size:14px">${esc(s.name)}</label><input id="mk_${s.id}" data-sid="${s.id}" type="number" min="0" class="num" value="${s.marks ?? ''}"></div>`).join('') || '<div class="empty">کوئی طالب علم نہیں</div>'}</div>
  <button class="btn" data-act="saveMarks">محفوظ کریں</button><div class="note">محفوظ کرتے ہی والدین کے رزلٹ کارڈ میں نظر آئیں گے۔</div>`;
},
async tt() {
  if (!classes().length) { head('ٹائم ٹیبل'); return noClass(); }
  const c = curCls(), day = curDay();
  head('ٹائم ٹیبل — ' + clsName(c));
  if (!P.rows || P.ttKey !== c) { P.rows = await GET('/api/timetable?class_id=' + c); P.ttKey = c; }
  const rows = P.rows.filter(r => r.day == day).sort((a, b) => a.period - b.period), admin = role() === 'admin';
  return `${clsChips(c)}${chips(DAYS.slice(1).map((d, i) => [i + 1, d]), day, 'day')}
  ${admin && P.edit ? `<div class="card" style="gap:8px">${rows.map((r, i) => `<div class="grid3" style="align-items:end"><label class="f">پیریڈ ${r.period} — مضمون<input data-tt="${i}" data-k="subject" value="${esc(r.subject)}"></label><label class="f">ٹیچر<input data-tt="${i}" data-k="teacher" value="${esc(r.teacher)}"></label><label class="f">وقت<input data-tt="${i}" data-k="time" class="num" value="${esc(r.time)}" placeholder="8:00"></label></div>`).join('') || '<div class="note">اس دن کوئی پیریڈ نہیں — "+ پیریڈ" دبائیں</div>'}
    <div class="grid2"><button class="btn sm o" data-act="ttAdd">+ پیریڈ</button><button class="btn sm o" data-act="ttCopy">یہ دن باقی دنوں پر لگائیں</button></div><button class="btn" data-act="ttSave">محفوظ کریں</button><span class="note">مضمون خالی چھوڑ دیں تو وہ پیریڈ ہٹ جائے گا۔</span></div>`
    : `${ttTable(rows)}${admin ? '<button class="btn o sm" data-act="ttEdit">ٹائم ٹیبل بنائیں / بدلیں</button>' : ''}`}`;
},

async pHome() {
  P.fresh = true;
  const k = await kid(); if (!k) return noKid();
  head(`السلام علیکم، ${k.father} صاحب`, `${k.name} · ${k.class_name} · رول ${k.roll ?? '—'}`);
  const fee = k.fees[0], hw = k.homework.filter(h => h.date === S.pToday), tt = k.timetable.filter(r => r.day == new Date().getDay());
  return `${kidChips(k)}<div class="grid2 g-auto">${stat('آج', k.today ? AT[k.today] : 'ابھی نہیں لگی', k.today === 'P' ? 'var(--good)' : k.today ? 'var(--bad)' : 'var(--mut)')}
  <div class="card stat"><span>اس مہینے حاضری</span><b>${k.attendance.present}/${k.attendance.total}</b>${attBar(k.attendance)}</div>
  ${stat('اس مہینے کی فیس', fee.paid ? 'ادا ہو گئی' : rs(k.fee) + ' باقی', fee.paid ? 'var(--good)' : 'var(--wfg)')}
  ${stat('تازہ رزلٹ', latestPct(k))}</div>
  <div class="grid2"><button class="btn o sm" data-go="pLeave">${icon('cal')} چھٹی کی درخواست</button><button class="btn o sm" data-go="pMsg">${icon('msg')} اسکول کو پیغام</button></div>
  <div class="two"><div style="display:flex;flex-direction:column;gap:8px"><div class="h2"><span>آج کا ہوم ورک</span><button class="chip" data-go="pHw">سب دیکھیں</button></div>
  ${hw.map(h => `<div class="row"><span class="t"><b>${esc(h.subject)}</b><span>${esc(h.text)}</span></span></div>`).join('') || '<div class="empty">آج کوئی ہوم ورک نہیں</div>'}
  ${tt.length ? `<div class="h2"><span>آج کا ٹائم ٹیبل</span></div><div class="card">${tt.map(r => `<div style="display:flex;justify-content:space-between;font-size:13px"><span>${r.period}. ${esc(r.subject)}</span><span class="note num">${esc(r.time)}</span></div>`).join('')}</div>` : ''}</div>
  <div style="display:flex;flex-direction:column;gap:8px"><div class="h2"><span>اعلانات</span></div>${k.announcements.slice(0, 4).map(a => `<div class="card"><span style="font-size:14px;white-space:pre-line">${esc(a.text)}</span><span class="note num">${fmtD(a.date)}</span></div>`).join('') || '<div class="empty">کوئی اعلان نہیں</div>'}</div></div>`;
},
async pHw() {
  const k = await kid(); if (!k) return noKid();
  head('ہوم ورک', `${k.name} · ${k.class_name}`);
  return kidChips(k) + (k.homework.map(h => `<div class="card"><div style="display:flex;justify-content:space-between"><b style="font-size:14px">${esc(h.subject)}</b><span class="note num">${fmtD(h.date)}</span></div><span style="font-size:13px;white-space:pre-line">${esc(h.text)}</span></div>`).join('') || '<div class="empty">ابھی کوئی ہوم ورک نہیں</div>');
},
async pResult() {
  const k = await kid(); if (!k) return noKid();
  const tn = P.tn || TESTS[0], rows = k.results.filter(r => r.name === tn && r.marks != null);
  head('رزلٹ کارڈ', `${k.name} · ${tn}`);
  return `${kidChips(k)}<div class="noprint">${chips(TESTS.map(t => [t, t]), tn, 'tn')}</div>${rows.length ? `${reportPaper(k, tn, rows)}<div class="noprint grid2"><button class="btn o sm" data-act="print">${icon('print')} پرنٹ / PDF</button><button class="btn o sm" data-act="copyRes">رزلٹ کاپی کریں</button></div>` : '<div class="empty">اس امتحان کا رزلٹ ابھی نہیں آیا</div>'}`;
},
async pFee() {
  const k = await kid(); if (!k) return noKid();
  head('فیس', `${k.name} · ${k.class_name}`);
  return `${kidChips(k)}${stat('ماہانہ فیس', rs(k.fee) + ' روپے')}
  <div class="card"><b style="font-size:13px">پچھلے مہینے</b>${k.fees.map(f => `<div style="display:flex;justify-content:space-between;font-size:13px"><span>${mName(f.month)}</span>${f.paid ? `<span class="pill ok">ادا — ${fmtD(f.paid.paid_date)}</span>` : '<span class="pill no">باقی</span>'}</div>`).join('')}</div>
  <div class="note">فیس جمع ہوتے ہی اسکول یہاں درج کر دیتا ہے۔</div>`;
},
async pTT() {
  const k = await kid(); if (!k) return noKid();
  const day = curDay();
  head('ٹائم ٹیبل', `${k.name} · ${k.class_name}`);
  return `${kidChips(k)}${chips(DAYS.slice(1).map((d, i) => [i + 1, d]), day, 'day')}${ttTable(k.timetable.filter(r => r.day == day))}`;
},
async pLeave() {
  P.fresh = true; const k = await kid(); if (!k) return noKid();
  head('چھٹی کی درخواست', `${k.name} · ${k.class_name}`);
  return `${kidChips(k)}<form id="lvf" class="card" style="gap:8px"><div class="grid2"><label class="f">کب سے<input name="from_date" type="date" required class="num" value="${S.pToday}"></label><label class="f">کب تک<input name="to_date" type="date" required class="num" value="${S.pToday}"></label></div>
  <label class="f">وجہ<textarea name="reason" required placeholder="مثلاً بخار کی وجہ سے"></textarea></label><button class="btn sm" type="submit">درخواست بھیجیں</button></form>
  <div class="h2"><span>پچھلی درخواستیں</span></div>${k.leaves.map(l => `<div class="row"><span class="t"><b>${fullD(l.from_date)}${l.to_date !== l.from_date ? ' — ' + fullD(l.to_date) : ''}</b><span>${esc(l.reason)}</span></span>${lvPill(l.status)}</div>`).join('') || '<div class="empty">کوئی درخواست نہیں</div>'}`;
},
async pMsg() {
  P.fresh = true; const k = await kid(); if (!k) return noKid();
  head('اسکول کو پیغام', `${k.name} · ${k.class_name}`);
  return `${kidChips(k)}<form id="msf" class="card" style="gap:8px"><label class="f">پیغام / شکایت / سوال<textarea name="text" required></textarea></label><button class="btn sm" type="submit">بھیجیں</button></form>
  ${k.messages.map(m => `<div class="card"><span class="note num">${fmtD(m.date)}</span><span style="font-size:14px;white-space:pre-line">${esc(m.text)}</span>${m.reply ? `<div class="box"><b style="font-size:12px">اسکول کا جواب:</b> ${esc(m.reply)}</div>` : '<span class="pill lv" style="align-self:flex-start">جواب کا انتظار</span>'}</div>`).join('')}`;
},
};

function reportPaper(s, tn, rows) {
  const got = rows.reduce((a, r) => a + r.marks, 0), tot = rows.reduce((a, r) => a + r.total, 0), pct = tot ? Math.round(got / tot * 100) : 0;
  return `<div class="paper">${logoImg(64, 'display:block;margin:0 auto 6px')}<h2>${esc(school())}</h2><div class="sub">${esc(me.school.address || '')}</div><div class="sub" style="font-size:15px;margin-top:6px"><b>رزلٹ کارڈ — ${esc(tn)}</b></div>
  <table><tr><th>نام</th><td>${esc(s.name)}</td><th>کلاس</th><td>${esc(s.class_name)}</td></tr><tr><th>والد</th><td>${esc(s.father)}</td><th>رول نمبر</th><td>${esc(s.roll ?? '')}</td></tr></table>
  <table><tr><th>مضمون</th><th>کل نمبر</th><th>حاصل</th><th>گریڈ</th></tr>${rows.map(r => `<tr><td>${esc(r.subject)}</td><td>${r.total}</td><td>${r.marks}</td><td>${grade(r.marks / r.total * 100)}</td></tr>`).join('')}
  <tr><th>کل</th><th>${tot}</th><th>${got}</th><th>${grade(pct)}</th></tr></table>
  <table><tr><th>فیصد</th><td>${pct}%</td><th>کلاس پوزیشن</th><td>${s.positions[tn] ?? '—'}</td></tr><tr><th>حاضری (اس مہینے)</th><td colspan="3">${s.attendance.present} / ${s.attendance.total}</td></tr>${s.comment ? `<tr><th>ٹیچر کا تبصرہ</th><td colspan="3">${esc(s.comment)}</td></tr>` : ''}</table>
  <div class="sign"><span>دستخط کلاس ٹیچر</span><span>دستخط پرنسپل</span><span>دستخط والدین</span></div></div>`;
}
function latestPct(k) {
  for (const tn of [...TESTS].reverse()) { const r = k.results.filter(x => x.name === tn && x.marks != null); if (r.length) { const g = r.reduce((a, x) => a + x.marks, 0), t = r.reduce((a, x) => a + x.total, 0); return Math.round(g / t * 100) + '%'; } }
  return '—';
}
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
async function loadMe() { me = await GET('/api/me'); applyColor(); }
async function busy(b, fn) {
  if (b) b.classList.add('spin');
  try { await fn(); } catch (e) { toast(e.message); } finally { if (b) b.classList.remove('spin'); }
}
function collectTT() { const rows = P.rows.filter(r => r.day == curDay()).sort((a, b) => a.period - b.period); document.querySelectorAll('[data-tt]').forEach(i => { const r = rows[+i.dataset.tt]; if (r) r[i.dataset.k] = i.value; }); }
async function logout() { try { await POST('/api/logout'); } catch (e) {} setToken(null); me = null; S = {}; badges = {}; applyColor(); go('login'); }

document.addEventListener('click', e => {
  const g = e.target.closest('[data-go]'); if (g) { go(g.dataset.go); return; }
  const b = e.target.closest('[data-act]'); if (!b) return;
  const a = b.dataset.act, id = b.dataset.id, v = b.dataset.v;
  const twoTap = key => { if (armed === key) return true; armed = key; render(); return false; };
  if (!['delStu', 'delAnn', 'delT', 'delCls', 'unpay', 'delExp'].includes(a)) armed = '';
  busy(b, async () => {
    switch (a) {
      case 'retry': render(); break;
      case 'logout': await logout(); break;
      case 'theme': { const r = document.documentElement, cur = r.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'); r.dataset.theme = cur === 'dark' ? 'light' : 'dark'; try { localStorage.setItem('zs_theme', r.dataset.theme); } catch (err) {} break; }
      case 'print': window.print(); break;
      case 'cls': if (P.edit) collectTT(); P = { ...P, c: +v, data: null, rows: null, edit: false }; S.c = +v; render(); break;
      case 'attFor': S.c = +v; go('att'); break;
      case 'tn': P.tn = v; S.tn = v; render(); break;
      case 'subj': P.s = v; S.s = v; render(); break;
      case 'day': if (P.edit) collectTT(); P.day = +v; render(); break;
      case 'kid': S.kid = +v; render(); break;
      case 'fM': P.m = v; render(); break;
      case 'fF': P.f = v; render(); break;
      case 'fC': P.fc = v; render(); break;
      case 'tab': P.tab = v; render(); break;
      case 'st': P.st = v; render(); break;
      case 'open': P.open = v; render(); break;
      case 'rmLogo': P.logo = ''; render(); break;
      case 'color': P.color = v; document.documentElement.style.setProperty('--acc', v); document.querySelectorAll('.sw').forEach(x => x.classList.toggle('on', x.dataset.v === v)); break;
      case 'newStu': go('stuForm'); break;
      case 'editStu': go('stuForm', { id }); break;
      case 'stuView': go('stuView', { id }); break;
      case 'openPrint': go(v, { tn: S.tn }); break;
      case 'resetPin': { const r = await POST(`/api/students/${id}/pin`); P.pin = r.pin; render(); break; }
      case 'delStu': if (twoTap('ds')) { await DEL('/api/students/' + id); toast('طالب علم خارج'); go('students'); } break;
      case 'pay': await POST('/api/fees/pay', { student_id: +id, month: P.m || me.months[0] }); toast('فیس وصول'); render(); break;
      case 'receipt': { const m = P.m || me.months[0]; const d = await GET('/api/fees?month=' + m); go('receipt', { s: d.students.find(x => x.id == id), m }); break; }
      case 'unpay': if (twoTap('up' + id)) { await POST('/api/fees/unpay', { student_id: +id, month: P.m || me.months[0] }); armed = ''; toast('وصولی واپس'); render(); } break;
      case 'delAnn': if (twoTap('da' + id)) { await DEL('/api/announcements/' + id); armed = ''; toast('اعلان مٹا دیا'); render(); } break;
      case 'delT': if (twoTap('dt' + id)) { await DEL('/api/teachers/' + id); armed = ''; toast('ٹیچر ہٹا دیا'); render(); } break;
      case 'delCls': if (twoTap('dc' + id)) { await DEL('/api/classes/' + id); armed = ''; await loadMe(); toast('کلاس مٹا دی'); render(); } break;
      case 'delExp': if (twoTap('de' + id)) { await DEL('/api/expenses/' + id); armed = ''; toast('خرچ مٹا دیا'); render(); } break;
      case 'delHw': await DEL('/api/homework/' + id); toast('مٹا دیا'); render(); break;
      case 'mark': P.draft[id] = b.dataset.k; P.saved = false; render(); break;
      case 'allP': Object.keys(P.draft).forEach(k => P.draft[k] = 'P'); P.saved = false; render(); break;
      case 'saveAtt': await POST('/api/attendance', { class_id: curCls(), date: P.date || today(), items: P.draft }); P.saved = true; toast('حاضری محفوظ — والدین کو نظر آئے گی'); render(); break;
      case 'saveStaff': await POST('/api/staff-att', { date: P.date || today(), items: P.draft }); P.data = null; toast('اساتذہ کی حاضری محفوظ'); render(); break;
      case 'saveMarks': {
        const total = +$('#mkTotal').value; if (!(total > 0)) { toast('کل نمبر لکھیں'); break; }
        const marks = {}; document.querySelectorAll('[data-sid]').forEach(i => { marks[i.dataset.sid] = i.value === '' ? '' : Math.min(total, Math.max(0, +i.value)); });
        await POST('/api/marks', { class_id: curCls(), name: P.tn || S.tn || TESTS[0], subject: P.s || S.s || SUBJ[0], total, marks }); toast('نمبر محفوظ ہو گئے'); render(); break;
      }
      case 'leave': await POST('/api/leaves/' + id, { status: v }); toast(v === 'approved' ? 'درخواست منظور' : 'درخواست نامنظور'); await refreshBadges(); render(); break;
      case 'ttEdit': P.edit = true; render(); break;
      case 'ttAdd': { collectTT(); const day = curDay(); const n = P.rows.filter(r => r.day == day).length; P.rows.push({ day, period: n + 1, subject: '', teacher: '', time: '' }); render(); break; }
      case 'ttCopy': { collectTT(); const src = P.rows.filter(r => r.day == curDay()); P.rows = [1, 2, 3, 4, 5, 6].flatMap(d => src.map(r => ({ ...r, day: d }))); toast('سب دنوں پر لگا دیا — محفوظ کرنا نہ بھولیں'); render(); break; }
      case 'ttSave': collectTT(); await POST('/api/timetable', { class_id: curCls(), rows: P.rows.filter(r => String(r.subject).trim()) }); P.rows = null; P.edit = false; toast('ٹائم ٹیبل محفوظ'); render(); break;
      case 'copyRes': { const k = await kid(); try { await navigator.clipboard.writeText(resultText(k, P.tn || TESTS[0])); toast('رزلٹ کاپی ہو گیا'); } catch (err) { toast('کاپی نہیں ہو سکا'); } break; }
    }
  });
});
document.addEventListener('change', async e => {
  if (e.target.id === 'attDate') { P.date = e.target.value; P.data = null; render(); }
  if (e.target.id === 'logoIn' && e.target.files[0]) { try { P.logo = await shrinkImage(e.target.files[0]); render(); toast('لوگو لگ گیا — "محفوظ کریں" دبائیں'); } catch (err) { toast('یہ تصویر نہیں کھل سکی'); } }
});
document.addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target, v = Object.fromEntries(new FormData(f)), btn = f.querySelector('[type=submit]');
  busy(btn, async () => {
    if (f.classList.contains('rpf')) { await POST(`/api/messages/${f.dataset.id}/reply`, v); toast('جواب بھیج دیا'); await refreshBadges(); render(); return; }
    switch (f.id) {
      case 'lf': { const r = await POST('/api/login', v); setToken(r.token); await loadMe(); S = {}; go({ admin: 'dash', teacher: 'att', parent: 'pHome' }[role()]); refreshBadges(); break; }
      case 'suf': await POST('/api/setup', v); toast('اسکول بن گیا — اب لاگ ان کریں'); go('login'); break;
      case 'stf': { const r = await POST('/api/students', { ...v, id: P.id ? +P.id : undefined, class_id: +v.class_id }); toast('محفوظ ہو گیا'); S.c = +v.class_id; go('stuView', { id: r.id, pin: r.pin }); break; }
      case 'cmf': await POST(`/api/students/${P.id}/comment`, v); toast('تبصرہ محفوظ'); break;
      case 'anf': await POST('/api/announcements', { text: v.text, class_id: v.class_id ? +v.class_id : null }); toast('اعلان بھیج دیا'); render(); break;
      case 'hwf': await POST('/api/homework', { ...v, class_id: curCls() }); toast('ہوم ورک بھیج دیا'); render(); break;
      case 'tf': { const r = await POST('/api/teachers', v); P.pass = r.password; P.tphone = v.phone; toast('ٹیچر کا اکاؤنٹ بن گیا'); render(); break; }
      case 'clf': { const r = await POST('/api/classes', v); await loadMe(); S.c = r.id; toast('کلاس شامل'); render(); break; }
      case 'prf': { if (armed !== 'pr') { armed = 'pr'; btn.textContent = 'یقین ہے؟ دوبارہ دبائیں'; return; } armed = ''; const r = await POST('/api/promote', { from: +v.from, to: +v.to }); toast(`${r.moved} طلبہ آگے بھیج دیے`); render(); break; }
      case 'sf': await POST('/api/school', { ...v, color: P.color || me.school.color, ...(P.logo !== undefined ? { logo: P.logo } : {}) }); await loadMe(); P.logo = undefined; toast('محفوظ'); render(); break;
      case 'pwf': await POST('/api/password', v); toast('پاس ورڈ بدل گیا'); go(role() === 'parent' ? 'pHome' : 'menu'); break;
      case 'exf': await POST('/api/expenses', v); toast('خرچ درج ہو گیا'); render(); break;
      case 'lvf': { const k = await kid(); await POST('/api/leaves', { ...v, student_id: k.id }); toast('درخواست بھیج دی'); render(); break; }
      case 'msf': { const k = await kid(); await POST('/api/messages', { ...v, student_id: k.id }); toast('پیغام بھیج دیا'); render(); break; }
    }
  });
});

if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
(async () => {
  try { brand = await GET('/api/brand'); applyColor(); } catch (e) {}
  if (token) { try { await loadMe(); view = { admin: 'dash', teacher: 'att', parent: 'pHome' }[role()]; refreshBadges(); } catch (e) { setToken(null); me = null; } }
  render();
})();
}
