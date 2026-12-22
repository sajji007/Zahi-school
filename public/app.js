const APP_VERSION = '6.1';
// ---- Language: Urdu (default) or English. English swaps every known Urdu phrase on screen as it appears. ----
let LANG = (() => { try { return localStorage.getItem('zlang') || 'ur'; } catch (e) { return 'ur'; } })();
let trRe = null;
const UL = 'ء-ي٠-٩ٱ-ۓۺ-ۿ';
function trText(t) {
  if (!t || !/[؀-ۿ]/.test(t)) return t;
  const D = window.ZS_EN || {};
  if (!trRe) trRe = new RegExp(`(?<![${UL}])(${Object.keys(D).sort((a, b) => b.length - a.length).map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?![${UL}])`, 'g');
  return t.replace(trRe, m => D[m]).replace(/۔/g, '.').replace(/،/g, ',').replace(/؟/g, '?');
}
function trNode(root) {
  if (LANG !== 'en' || !root) return;
  if (root.nodeType === 3) { if (!root.parentElement?.closest('.notr,script,style,textarea')) { const n = trText(root.nodeValue); if (n !== root.nodeValue) root.nodeValue = n; } return; }
  if (root.nodeType !== 1 || root.closest('.notr,script,style')) return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); const list = [];
  while (w.nextNode()) list.push(w.currentNode);
  list.forEach(trNode);
  [root, ...root.querySelectorAll('[placeholder],[aria-label],[title]')].forEach(e => ['placeholder', 'aria-label', 'title'].forEach(a => { const v = e.getAttribute && e.getAttribute(a); if (v && /[؀-ۿ]/.test(v)) e.setAttribute(a, trText(v)); }));
}
const trObs = new MutationObserver(ms => {
  if (LANG !== 'en') return;
  for (const m of ms) { if (m.type === 'characterData') trNode(m.target); else m.addedNodes.forEach(trNode); }
  if (/[؀-ۿ]/.test(document.title)) document.title = trText(document.title);
});
function applyLang() {
  const en = LANG === 'en';
  document.documentElement.lang = en ? 'en' : 'ur'; document.documentElement.dir = en ? 'ltr' : 'rtl';
  document.body.classList.toggle('en', en);
  const b = document.getElementById('lgBtn'); if (b) { b.textContent = en ? 'اردو' : 'English'; b.setAttribute('aria-label', en ? 'اردو میں بدلیں' : 'Switch to English'); }
  if (en) trNode(document.body);
}
function setLang(l) { LANG = l; try { localStorage.setItem('zlang', l); } catch (e) {} applyLang(); document.dispatchEvent(new Event('zlang')); }
trObs.observe(document.body, { subtree: true, childList: true, characterData: true });
applyLang();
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
  search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.3-4.3',
  chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  ledger: 'M5 3h14v18H5zM9 7h6M9 11h6M9 15h4',
  school: 'M3 21h18M5 21V10l7-5 7 5v11M9 21v-6h6v6',
  file: 'M14 3H6v18h12V7zM14 3v4h4M9 13h6M9 17h6',
};
const icon = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${IP[n] || ''}"/></svg>`;

const MOD = {
  dash: ['ڈیش بورڈ', 'home'], students: ['طلبہ', 'users'], att: ['حاضری', 'check'], staffAtt: ['اساتذہ کی حاضری', 'idcard'],
  fees: ['فیس', 'cash'], marks: ['امتحان کے نمبر', 'award'], hw: ['ہوم ورک', 'book'], tt: ['ٹائم ٹیبل', 'clock'],
  exp: ['اخراجات', 'wallet'], inbox: ['درخواستیں', 'inbox'], ann: ['اعلانات', 'mega'], teachers: ['صارفین اور اجازتیں', 'teacher'],
  classes: ['کلاسیں', 'layers'], settings: ['سیٹنگز', 'gear'], password: ['پاس ورڈ', 'key'], menu: ['مینو', 'grid'],
  pHome: ['ہوم', 'home'], pHw: ['ہوم ورک', 'book'], pResult: ['رزلٹ', 'award'], pFee: ['فیس', 'cash'], pTT: ['ٹائم ٹیبل', 'clock'],
  pLeave: ['چھٹی کی درخواست', 'cal'], pMsg: ['اسکول کو پیغام', 'msg'],
  accHome: ['حساب کا خلاصہ', 'chart'], accounts: ['اکاؤنٹس', 'ledger'], reports: ['رپورٹس اور پرنٹ', 'file'], superHome: ['تمام اسکول', 'school'],
};
const MENU = {
  admin: ['dash', 'students', 'att', 'staffAtt', 'fees', 'accounts', 'exp', 'marks', 'hw', 'tt', 'reports', 'inbox', 'ann', 'teachers', 'classes', 'settings', 'password'],
  teacher: ['att', 'hw', 'marks', 'tt', 'reports', 'inbox', 'ann', 'password'],
  accountant: ['accHome', 'fees', 'accounts', 'exp', 'students', 'password'],
  parent: ['pHome', 'pHw', 'pResult', 'pFee', 'pTT', 'pLeave', 'pMsg', 'password'],
  super: ['superHome', 'password'],
};
const SEC = { dash: 'مین', accHome: 'مین', att: 'تعلیم', fees: 'مالیات', reports: 'رابطہ اور رپورٹس', teachers: 'انتظام', password: 'اکاؤنٹ' };
const PERM_KEYS = ['dash', 'students', 'att', 'staffAtt', 'fees', 'accounts', 'exp', 'marks', 'hw', 'tt', 'reports', 'inbox', 'ann', 'classes'];
const DEF_PERMS = { teacher: ['att', 'hw', 'marks', 'tt', 'reports', 'inbox', 'ann'], accountant: ['fees', 'accounts', 'exp', 'students'] };
const BOTTOM = { admin: ['dash', 'students', 'fees', 'inbox', 'menu'], teacher: ['att', 'hw', 'marks', 'inbox', 'menu'], accountant: ['accHome', 'fees', 'accounts', 'exp', 'menu'], parent: ['pHome', 'pHw', 'pResult', 'pFee', 'menu'], super: ['superHome', 'password'] };
const HOME = { admin: 'dash', teacher: 'att', accountant: 'accHome', parent: 'pHome', super: 'superHome' };
const ROLE_NAME = { admin: 'انتظامیہ', teacher: 'ٹیچر', parent: 'والدین', accountant: 'اکاؤنٹنٹ', super: 'زاہی ایپس' };
const INC_CAT = ['داخلہ فیس', 'امتحانی فیس', 'جرمانہ', 'کتابیں / یونیفارم', 'عطیہ', 'دیگر'];
const PARENT_OF = { stuForm: 'students', stuView: 'students', receipt: 'fees', report: 'students', admForm: 'students', cert: 'students', challans: 'reports', idCards: 'reports' };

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
// ---- WhatsApp messages: whole message in the school's chosen language (Urdu or English) ----
const msgLang = () => me?.school?.msg_lang === 'en' ? 'en' : 'ur';
const enMonth = m => new Date(m + '-01T00:00:00').toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
const MSG = {
  absentDays: { ur: v => `السلام علیکم ${v.father} صاحب،\n${v.name} پچھلے ${v.days} دن سے اسکول نہیں آ رہا/رہی۔ خیریت ہے؟ مہربانی فرما کر اسکول سے رابطہ کریں۔`,
    en: v => `Assalam-o-Alaikum ${v.father},\n${v.name} has not come to school for the last ${v.days} days. We hope all is well. Please contact the school.` },
  dueMonths: { ur: v => `السلام علیکم ${v.father} صاحب،\n${v.name} کی ${v.months} مہینوں کی فیس باقی ہے۔ مہربانی فرما کر جلد جمع کروا دیں۔`,
    en: v => `Assalam-o-Alaikum ${v.father},\n${v.name}'s fee for ${v.months} months is due. Kindly pay it soon.` },
  birthday: { ur: v => `السلام علیکم ${v.father} صاحب،\n${v.name} کو سالگرہ بہت مبارک ہو! اللہ تعالیٰ ڈھیروں خوشیاں دے۔`,
    en: v => `Assalam-o-Alaikum ${v.father},\nHappy birthday to ${v.name}! May Allah bless them with lots of happiness.` },
  leave: { ur: v => `السلام علیکم ${v.father} صاحب،\n${v.name} کی چھٹی کی درخواست ${v.status === 'approved' ? 'منظور' : 'نامنظور'} کر دی گئی ہے۔`,
    en: v => `Assalam-o-Alaikum ${v.father},\n${v.name}'s leave request has been ${v.status === 'approved' ? 'approved' : 'rejected'}.` },
  hello: { ur: v => `السلام علیکم ${v.father} صاحب،`, en: v => `Assalam-o-Alaikum ${v.father},` },
  feeDue: { ur: v => `السلام علیکم ${v.father} صاحب،\n${v.name} (${v.cls}) کی ${mName(v.m)} کی فیس ${rs(v.amount)} روپے ابھی باقی ہے۔ مہربانی فرما کر جلد جمع کروا دیں۔`,
    en: v => `Assalam-o-Alaikum ${v.father},\nThe fee of Rs ${rs(v.amount)} for ${v.name} (${v.cls}) for ${enMonth(v.m)} is still due. Kindly pay it soon.` },
  receipt: { ur: v => `السلام علیکم ${v.father} صاحب،\n${v.name} (${v.cls}) کی ${mName(v.m)} کی فیس ${rs(v.amount)} روپے وصول ہو گئی۔\nرسید نمبر: ${v.no}\nتاریخ: ${fmtD(v.date)}\nشکریہ!`,
    en: v => `Assalam-o-Alaikum ${v.father},\nFee of Rs ${rs(v.amount)} for ${v.name} (${v.cls}) for ${enMonth(v.m)} has been received.\nReceipt no: ${v.no}\nDate: ${v.date}\nThank you!` },
  absentToday: { ur: v => `السلام علیکم ${v.father} صاحب،\n${v.name} آج (${fmtD(v.date)}) اسکول میں غیر حاضر ہے۔`,
    en: v => `Assalam-o-Alaikum ${v.father},\n${v.name} is absent from school today (${v.date}).` },
  staffAcc: { ur: v => `السلام علیکم،\n${school()} کی ایپ میں آپ کا اکاؤنٹ بن گیا ہے۔\nموبائل: ${v.phone}\nپاس ورڈ: ${v.pass}\nلنک:\n${location.origin}`,
    en: v => `Assalam-o-Alaikum,\nYour account in the ${school()} app is ready.\nMobile: ${v.phone}\nPassword: ${v.pass}\nLink:\n${location.origin}` },
  parentLogin: { ur: v => `السلام علیکم ${v.father} صاحب،\n${school()} کی ایپ میں ${v.name} کی حاضری، ہوم ورک، فیس اور رزلٹ دیکھیں۔\nموبائل نمبر: ${v.phone}\nPIN: ${v.pin}\nلنک:\n${location.origin}`,
    en: v => `Assalam-o-Alaikum ${v.father},\nSee ${v.name}'s attendance, homework, fees and results in the ${school()} app.\nMobile number: ${v.phone}\nPIN: ${v.pin}\nLink:\n${location.origin}` },
};
// Urdu text in WhatsApp: start every line right-to-left and keep English names/numbers as one piece,
// so a name like "Ali Hassan" does not jumble the line. Link lines are left untouched.
function urLines(t) {
  return t.split('\n').map(l => /https?:\/\//.test(l) || !l.trim() ? l : '‏' + l.replace(/[A-Za-z0-9][A-Za-z0-9 .,'()\/:+#&-]*[A-Za-z0-9)]|[A-Za-z0-9]/g, m => '⁦' + m + '⁩')).join('\n');
}
function msg(key, v) {
  const en = msgLang() === 'en', t = MSG[key][en ? 'en' : 'ur'](v) + (key === 'staffAcc' || key === 'parentLogin' ? `\n— ${school()}` : sig());
  return en ? trText(t) : urLines(t);
}
const classes = () => me?.classes || [];
const clsName = id => classes().find(c => c.id == id)?.name || '';
const role = () => me?.user?.role;
const localDay = () => new Date().toLocaleDateString('en-CA');
const today = () => (offline ? localDay() : me?.today) || localDay();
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
// ---- colour themes (Campus look; each device keeps its own choice) ----
const THEMED = !!getComputedStyle(document.documentElement).getPropertyValue('--c1').trim();
const THEMES = [
  ['campus', '4 رنگ — کیمپس (نیلا، سنہرا، سبز، گلابی)', ['#1D4ED8', '#F59E0B', '#16A34A', '#DB2777'], '#0B2A6B'],
  ['rainbow', '4 رنگ — قوسِ قزح', ['#E11D48', '#F59E0B', '#0D9488', '#7C3AED'], '#3B0764'],
  ['garden', '4 رنگ — باغ', ['#15803D', '#EAB308', '#0EA5E9', '#F97316'], '#14532D'],
  ['royal', '3 رنگ — شاہی', ['#6D28D9', '#DB2777', '#F59E0B'], '#2E1065'],
  ['ocean', '3 رنگ — سمندر', ['#0369A1', '#0D9488', '#F59E0B'], '#082F49'],
  ['sunset', '3 رنگ — شام', ['#EA580C', '#DB2777', '#7C3AED'], '#431407'],
  ['bluegold', '2 رنگ — نیلا اور سنہرا', ['#1D4ED8', '#F59E0B'], '#0B2A6B'],
  ['greengold', '2 رنگ — سبز اور سنہرا', ['#15803D', '#EAB308'], '#14532D'],
  ['maroon', '2 رنگ — مہرون اور سنہرا', ['#9F1239', '#D97706'], '#4C0519'],
  ['tealorange', '2 رنگ — فیروزی اور نارنجی', ['#0F766E', '#EA580C'], '#042F2E'],
  ['purplepink', '2 رنگ — جامنی اور گلابی', ['#7C3AED', '#EC4899'], '#2E1065'],
  ['blue', '1 رنگ — نیلا', ['#1D4ED8'], '#0B2A6B'],
  ['green', '1 رنگ — سبز', ['#15803D'], '#14532D'],
  ['purple', '1 رنگ — جامنی', ['#7C3AED'], '#2E1065'],
  ['red', '1 رنگ — مہرون', ['#B91C1C'], '#450A0A'],
  ['teal', '1 رنگ — فیروزی', ['#0F766E'], '#042F2E'],
  ['charcoal', '1 رنگ — سیاہ / گرے', ['#334155'], '#0F172A'],
  ['school', '1 رنگ — اسکول کا اپنا رنگ', null, null],
];
const shadeHex = (h, f) => { h = String(h).replace('#', ''); if (h.length === 3) h = h.replace(/./g, c => c + c); let [r, g, b] = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); [r, g, b] = [r, g, b].map(c => Math.round(f < 0 ? c * (1 + f) : c + (255 - c) * f)); return '#' + [r, g, b].map(c => c.toString(16).padStart(2, '0')).join(''); };
function themeId() { try { return localStorage.getItem('zth') || 'campus'; } catch (e) { return 'campus'; } }
function applyTheme() {
  if (!THEMED) return;
  const t = THEMES.find(x => x[0] === themeId()) || THEMES[0], st = document.documentElement.style;
  const sc = me?.school?.color || brand?.color || '#1D4ED8';
  const cols = t[2] || [sc], navy = t[3] || shadeHex(sc, -.55);
  for (let i = 0; i < 4; i++) { const c = cols[i % cols.length]; st.setProperty('--c' + (i + 1), c); st.setProperty('--c' + (i + 1) + 'd', shadeHex(c, -.3)); }
  st.setProperty('--navy', navy); st.setProperty('--c1l', shadeHex(cols[0], .35)); st.setProperty('--acc', cols[0]); st.setProperty('--acc2', cols[0]); st.setProperty('--soft', shadeHex(cols[0], .88));
  const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = navy;
}
function themePicker() {
  let m = document.getElementById('thBox');
  if (!m) { m = document.createElement('div'); m.id = 'thBox'; m.className = 'modal'; document.body.appendChild(m); }
  const cur = themeId(), groups = ['4 رنگ', '3 رنگ', '2 رنگ', '1 رنگ'];
  m.innerHTML = `<div class="card" style="gap:10px;max-width:560px;width:100%;max-height:90vh;overflow:auto"><b style="font-size:17px">🎨 رنگ / تھیم چنیں</b><span class="note">یہ پسند صرف اس موبائل / کمپیوٹر پر لگے گی۔</span>
  ${groups.map(g => `<b style="font-size:14px;margin-top:4px">${g}</b><div class="thgrid">${THEMES.filter(t => t[1].startsWith(g)).map(t => { const cols = t[2] || [me?.school?.color || '#1D4ED8']; return `<button class="thopt${t[0] === cur ? ' on' : ''}" data-act="setTheme" data-v="${t[0]}"><span class="sw">${cols.map(c => `<i style="background:${c}"></i>`).join('')}</span>${esc(t[1].split('— ')[1])}</button>`; }).join('')}</div>`).join('')}
  <button class="btn o sm" onclick="this.closest('.modal').hidden=true">بند کریں</button></div>`;
  m.hidden = false;
}
function applyColor() { if (THEMED) { applyTheme(); return; } const c = me?.school?.color || brand?.color || '#1D4ED8'; document.documentElement.style.setProperty('--acc', c); const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = c; }

// Mobile networks drop requests now and then: wait up to 25s, and retry twice before giving up.
async function fetchRetry(path, opt, tries = 4, wait = 12000) {
  for (let i = 0; ; i++) {
    const ac = new AbortController(), t = setTimeout(() => ac.abort(), wait);
    try { return await fetch(BASE() + path, { ...opt, signal: ac.signal, cache: 'no-store' }); }
    catch (e) { if (i >= tries - 1) { const x = new Error('سرور سے رابطہ نہیں ہو سکا۔ چند سیکنڈ بعد دوبارہ کوشش کریں۔'); x.net = true; throw x; } await new Promise(r => setTimeout(r, 600 * (i + 1))); }
    finally { clearTimeout(t); }
  }
}

// ---- Desktop (Windows program) offline mode ----
// Every screen's data is kept on the laptop. With no internet the laptop shows the saved copy, and fees,
// attendance, expenses, income, marks, homework, announcements and salaries are saved in a queue,
// then sent to the online system by themselves as soon as the internet is back.
const DESK = !!window.zahiDesktop;
// LAN version (school's own laptop server): the Windows program is the server; phones in the school
// reach it over the school WiFi and work offline outside the school (changes are sent when back).
const LAN = window.ZAHI_LAN || null, LANPHONE = !!(LAN && LAN.phone);
let LANINFO = null; // school computer: its WiFi address and license
const BASE = () => { if (!LANPHONE) return ''; try { return localStorage.getItem('zsrv') || ''; } catch (e) { return ''; } };
// Offline mode: the Windows program, and the app when installed on a laptop/phone (home-screen icon).
const OFF = LAN ? LANPHONE : (DESK || matchMedia('(display-mode: standalone)').matches || navigator.standalone === true);
let offline = false, syncing = null;
const QUEUE_OK = [/^\/api\/fees\/(un)?pay$/, /^\/api\/attendance$/, /^\/api\/staff-att$/, /^\/api\/expenses$/, /^\/api\/incomes$/, /^\/api\/marks$/, /^\/api\/homework$/, /^\/api\/announcements$/, /^\/api\/salaries\/pay$/];
const ls = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } } };
const qGet = () => ls.get('zq', []), qSet = q => { ls.set('zq', q); offBar(); };
function cacheSet(path, d) {
  if (ls.set('zc:' + path, d)) return;
  try { Object.keys(localStorage).filter(k => k.startsWith('zc:')).forEach(k => localStorage.removeItem(k)); } catch (e) {}
  ls.set('zc:' + path, d);
}
function cacheClear() { try { Object.keys(localStorage).filter(k => k.startsWith('zc:')).forEach(k => localStorage.removeItem(k)); } catch (e) {} }
function offBar() {
  if (!OFF) return;
  let b = document.getElementById('offBar');
  if (!b) { b = document.createElement('div'); b.id = 'offBar'; b.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:99;padding:6px 12px;text-align:center;font-size:14px;color:#fff;cursor:pointer'; b.onclick = () => offline ? netDiag() : syncNow(true); document.body.appendChild(b); }
  const n = qGet().length, probs = ls.get('zqp', []).length;
  b.hidden = !offline && !n && !probs;
  b.style.background = offline ? '#B45309' : probs && !n ? '#B91C1C' : '#1D4ED8';
  b.textContent = offline ? `${LANPHONE ? 'آف لائن — اسکول کے سسٹم سے رابطہ نہیں (اسکول کے وائی فائی سے باہر)' : 'آف لائن — انٹرنیٹ بند ہے'}۔ کام جاری رکھیں${n ? `، ${n} اندراج محفوظ ہیں جو نیٹ آتے ہی آن لائن ہو جائیں گے` : ''}`
    : n ? `${n} آف لائن اندراج آن لائن بھیجے جا رہے ہیں…` : `${probs} آف لائن اندراج آن لائن نہیں جا سکے — دیکھنے کے لیے دبائیں`;
}
// Is the server really unreachable? Ask the browser first, then try a tiny file (two quick tries).
let lastNetErr = '';
async function reachable() {
  for (let i = 0; i < 2; i++) {
    try { const ac = new AbortController(), t = setTimeout(() => ac.abort(), 6000); const r = await fetch(LANPHONE ? BASE() + '/api/lan/ping?t=' + Date.now() : '/version.json?ping=' + Date.now(), { cache: 'no-store', signal: ac.signal }); clearTimeout(t); if (r.ok) return true; lastNetErr = 'HTTP ' + r.status; } catch (e) { lastNetErr = String(e && e.message || e); }
    await new Promise(r => setTimeout(r, 800));
  }
  if (LANPHONE) lanRediscover();
  return false;
}
// ---- phones: find the school computer on the WiFi ----
const lanUrl = a => { a = String(a || '').trim().replace(/\/+$/, ''); if (!a) return ''; if (!/^https?:\/\//.test(a)) a = 'http://' + a; if (!/:\d+$/.test(a.replace(/^https?:\/\//, ''))) a += ':8787'; return a; };
async function lanPing(base, ms = 1500) {
  const ac = new AbortController(), t = setTimeout(() => ac.abort(), ms);
  try { const r = await fetch(base + '/api/lan/ping?t=' + Date.now(), { cache: 'no-store', signal: ac.signal }); const d = await r.json(); return d.app === 'zahi-school-lan' ? d : null; } catch (e) { return null; } finally { clearTimeout(t); }
}
async function lanScan(onProgress) {
  const nets = [];
  try { const ip = window.zahiPhone?.wifiIp && await window.zahiPhone.wifiIp(); if (ip) nets.push(ip.split('.').slice(0, 3).join('.')); } catch (e) {}
  const saved = BASE().match(/\/\/(\d+\.\d+\.\d+)\.\d+/); if (saved) nets.push(saved[1]);
  nets.push('192.168.1', '192.168.0', '192.168.10', '192.168.100', '192.168.18', '192.168.2', '192.168.8', '10.0.0', '192.168.43', '192.168.137');
  const want = ls.get('zbrand', null)?.id;
  for (const n of [...new Set(nets)]) {
    onProgress && onProgress(n + '.x');
    for (let i = 1; i < 255; i += 85) {
      const hits = await Promise.all(Array.from({ length: Math.min(85, 255 - i) }, (_, k) => { const b = `http://${n}.${i + k}:8787`; return lanPing(b, 1800).then(d => d && (!want || !d.school || d.school.id === want) ? b : null); }));
      const h = hits.find(Boolean); if (h) return h;
    }
  }
  return null;
}
let lastRedisc = 0;
async function lanRediscover() {
  if (!LANPHONE || Date.now() - lastRedisc < 120000) return; lastRedisc = Date.now();
  const ip = window.zahiPhone?.wifiIp ? await window.zahiPhone.wifiIp().catch(() => null) : null;
  if (!ip) return; // not on WiFi: nothing to look for
  const b = await lanScan(); if (b && b !== BASE()) { try { localStorage.setItem('zsrv', b); } catch (e) {} setOffline(false); syncNow(); if (me) render(); }
}
async function lanConnect(base) {
  const d = await lanPing(base, 4000);
  if (!d) throw new Error('اس پتے پر اسکول کا کمپیوٹر نہیں ملا۔ وائی فائی اور پروگرام چیک کریں۔');
  try { localStorage.setItem('zsrv', base); } catch (e) {}
  brand = d.school; ls.set('zbrand', brand); applyColor(); setOffline(false);
  toast('اسکول کے کمپیوٹر سے جڑ گیا' + (d.school ? ': ' + d.school.name : ''));
  if (token) { try { await loadMe(); go(HOME[role()]); return; } catch (e) {} }
  go('login');
}
async function netDiag() {
  toast('انٹرنیٹ چیک ہو رہا ہے…');
  const ok = await reachable();
  let d = ok ? 'سرور سے رابطہ ٹھیک ہے' : 'سرور تک رابطہ نہیں ہو رہا: ' + lastNetErr;
  if (LANPHONE) d += '\nاسکول کا کمپیوٹر: ' + (BASE() || '—') + '\nاسکول کے وائی فائی سے جڑیں اور اسکول کا کمپیوٹر (Zahi School پروگرام) کھلا ہونا چاہیے۔';
  if (window.zahiDesktop && window.zahiDesktop.netTest) { try { d += '\n' + await window.zahiDesktop.netTest(); } catch (e) {} }
  if (ok) { setOffline(false); syncNow(); if (me) render(); }
  alertBox('انٹرنیٹ چیک', d);
}
function alertBox(t, body) {
  let m = document.getElementById('diagBox');
  if (!m) { m = document.createElement('div'); m.id = 'diagBox'; m.className = 'modal'; document.body.appendChild(m); }
  m.innerHTML = `<div class="card" style="gap:10px;max-width:460px"><b style="font-size:16px">${esc(t)}</b><pre style="white-space:pre-wrap;direction:ltr;text-align:left;font:12px/1.5 monospace;margin:0">${esc(body)}</pre><span class="note">اس کا اسکرین شاٹ زاہی ایپس کو بھیج دیں</span><button class="btn sm" onclick="this.closest('.modal').hidden=true">ٹھیک ہے</button></div>`;
  m.hidden = false;
}
function setOffline(v) { if (offline !== v) { offline = v; offBar(); } }
function patchLocal(path, b) {
  const edit = (key, fn) => { const d = ls.get('zc:' + key); if (d) { fn(d); cacheSet(key, d); } };
  if (path === '/api/fees/pay' || path === '/api/fees/unpay') edit('/api/fees?month=' + b.month, d => d.students.forEach(s => { if (s.id === b.student_id) { s.amount = path.endsWith('/pay') ? (b.amount ?? s.fee) : null; s.paid_date = path.endsWith('/pay') ? b.paid_date : null; } }));
  if (path === '/api/attendance') edit(`/api/attendance?class_id=${b.class_id}&date=${b.date}`, d => d.students.forEach(s => { if (b.items[s.id]) s.status = b.items[s.id]; }));
  if (path === '/api/staff-att') edit('/api/staff-att?date=' + b.date, d => (d.staff || []).forEach(s => { if (b.items[s.id]) s.status = b.items[s.id]; }));
}
async function syncNow(show) {
  if (show && !qGet().length && ls.get('zqp', []).length) { go('syncProbs'); return; }
  if (syncing) return syncing;
  syncing = (async () => {
    let sent = 0;
    for (let q = qGet(); q.length; q = qGet()) {
      const it = q[0]; let r;
      try { r = await fetchRetry(it.path, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + token }, body: JSON.stringify(it.body) }, 2, 20000); }
      catch (e) { setOffline(!(await reachable())); break; }
      if (r.status === 401 || r.status >= 500) break;
      if (!r.ok) { let d = {}; try { d = await r.json(); } catch (e) {} ls.set('zqp', [...ls.get('zqp', []), { ...it, error: d.error || 'نامنظور' }]); }
      qSet(qGet().filter(x => x.id !== it.id)); sent++;
    }
    if (sent) { setOffline(false); cacheClear(); toast(`${sent} آف لائن اندراج آن لائن ہو گئے`); if (me) render(); }
    offBar();
  })().finally(() => { syncing = null; });
  return syncing;
}
if (OFF) {
  window.addEventListener('online', async () => { if (await reachable()) { setOffline(false); syncNow(); if (me) render(); } });
  setInterval(async () => {
    if (!token) return;
    if (qGet().length) return syncNow();
    if (offline && await reachable()) { setOffline(false); if (me) render(); }
  }, 30000);
  // While offline, look again every 10 s so the app comes back by itself as soon as the line works.
  setInterval(async () => { if (token && offline && !qGet().length && await reachable()) { setOffline(false); if (me) render(); } }, 10000);
}

async function api(method, path, body) {
  if (OFF && token && method === 'GET' && qGet().length && !offline) await syncNow();
  let r;
  try { r = await fetchRetry(path, { method, headers: { 'content-type': 'application/json', ...(token ? { authorization: 'Bearer ' + token } : {}) }, body: body ? JSON.stringify(body) : undefined }, offline ? 1 : OFF && method === 'GET' && ls.get('zc:' + path) !== undefined ? 2 : method === 'GET' || path === '/api/login' ? 4 : 3, offline ? 8000 : OFF && method === 'GET' ? 9000 : 12000); }
  catch (e) {
    if (!OFF || !e.net) throw e;
    setOffline(!(await reachable()));
    if (method === 'GET') {
      let c = ls.get('zc:' + path);
      const am = path.match(/^\/api\/(attendance\?class_id=\d+|staff-att\?)&?date=(.+)$/);
      if (c === undefined && am) { // a new day while offline: start from the same class's list, all unmarked
        const k = Object.keys(localStorage).find(k => k.startsWith('zc:/api/' + am[1] + (am[1].endsWith('?') ? '' : '&')));
        if (k) { c = ls.get(k); c.date = am[2]; (c.students || c.staff || []).forEach(x => { x.status = null; }); }
      }
      if (c !== undefined) return c; const x = new Error('انٹرنیٹ بند ہے اور یہ صفحہ پہلے کبھی نہیں کھولا گیا۔ نیٹ آنے پر کھولیں۔'); x.net = true; throw x; }
    if (token && method === 'POST' && QUEUE_OK.some(x => x.test(path))) {
      const b = { ...(body || {}) };
      if (path === '/api/fees/pay') b.paid_date = today();
      if (/^\/api\/(expenses|incomes)$/.test(path) && !b.date) b.date = today();
      if (/^\/api\/(attendance|staff-att)$/.test(path) && !b.date) b.date = today();
      qSet([...qGet(), { id: Date.now() + '-' + Math.random().toString(36).slice(2, 7), path, body: b, t: Date.now() }]);
      patchLocal(path, b);
      if (!offline) setTimeout(() => syncNow(), 3000);
      return { ok: true, offline: true };
    }
    throw new Error('انٹرنیٹ بند ہے۔ یہ کام نیٹ آنے پر کریں۔ (فیس، حاضری، خرچ، آمدنی، نمبر اور تنخواہ آف لائن بھی درج ہو جاتے ہیں)');
  }
  let d = {}; try { d = await r.json(); } catch (e) {}
  if (r.status === 401 && path !== '/api/login') { setToken(null); me = null; go('login'); throw new Error(d.error || 'دوبارہ لاگ ان کریں'); }
  if (!r.ok) throw new Error(d.error || 'کچھ غلط ہو گیا');
  if (OFF) { if (offline) { setOffline(false); if (qGet().length) syncNow(); } if (method === 'GET') cacheSet(path, d); }
  return d;
}

// Restore: first save today's data (desktop), then replace it with the chosen backup, part by part.
async function restoreRun() {
  const b = P.rsData; if (!b) return;
  if (offline || (OFF && qGet().length)) { toast('پہلے انٹرنیٹ آنے دیں'); return; }
  const prog = t => { P.rs = t; render(); };
  if (DESK) { prog('موجودہ ڈیٹا کا بیک اپ بن رہا ہے…'); await dailyBackup(true); }
  prog('واپس لایا جا رہا ہے… پروگرام بند نہ کریں');
  await POST('/api/restore/start', { school_id: b.school.id });
  const order = ['classes', 'students', 'tests', 'marks', 'attendance', 'homework', 'fees', 'announcements', 'timetable', 'expenses', 'staff_att', 'leaves', 'messages', 'incomes', 'rec'];
  const total = order.reduce((a, t) => a + (b.tables[t] || []).length, 0) || 1; let done = 0;
  for (const t of order) {
    const rows = b.tables[t] || [];
    // parts of up to 200 rows and about 4 MB (records can carry small files)
    for (let i = 0; i < rows.length;) {
      let n = 0, size = 0;
      while (i + n < rows.length && n < 200 && (n === 0 || size + JSON.stringify(rows[i + n]).length < 4e6)) { size += JSON.stringify(rows[i + n]).length; n++; }
      await POST('/api/restore/rows', { table: t, rows: rows.slice(i, i + n) });
      i += n; done += n; prog(`واپس لایا جا رہا ہے… ${Math.round(done * 100 / total)}% — پروگرام بند نہ کریں`);
    }
  }
  cacheClear(); await loadMe(); P.rsData = null;
  prog('✓ ڈیٹا واپس آ گیا۔ فائل کی تاریخ: ' + esc(new Date(b.exported_at).toLocaleString('ur-PK')));
  toast('ڈیٹا واپس آ گیا'); warmCache();
}

// Desktop: keep the main screens' data on the laptop, so they open even with no internet.
async function warmCache() {
  if (!OFF || !me || offline) return;
  const r = role(), m = me.months, t = today(), L = [];
  if (['admin', 'accountant'].includes(r)) L.push('/api/fees?month=' + m[0], '/api/fees?month=' + m[1], '/api/expenses?month=' + m[0], '/api/accounts/day', '/api/incomes?month=' + m[0], '/api/salaries?month=' + m[0]);
  if (r === 'admin') L.push('/api/dashboard', '/api/teachers', '/api/staff-att?date=' + t, '/api/announcements');
  if (['admin', 'teacher', 'accountant'].includes(r)) for (const c of me.classes || []) L.push('/api/students?class_id=' + c.id);
  if (['admin', 'teacher'].includes(r)) for (const c of me.classes || []) L.push(`/api/attendance?class_id=${c.id}&date=${t}`);
  for (const p of L) { if (offline) break; try { await api('GET', p); } catch (e) {} }
}
if (OFF) setInterval(() => warmCache(), 1800000);

// Desktop: save a backup of the whole school to the laptop once a day (and from the menu "Backup now").
async function dailyBackup(force) {
  if (!DESK || !me || !['admin', 'accountant'].includes(role())) return;
  const key = 'zb:' + me.school.id;
  if (!force && ls.get(key) === today()) return;
  try {
    const d = await fetchRetry('/api/backup', { headers: { authorization: 'Bearer ' + token } }, 2);
    if (!d.ok) throw new Error();
    const r = await window.zahiDesktop.saveBackup((me.school.slug || 'school-' + me.school.id), await d.text());
    ls.set(key, today());
    if (force) toast('بیک اپ محفوظ: ' + r);
  } catch (e) { if (force) toast('بیک اپ نہیں بن سکا — انٹرنیٹ چیک کریں'); }
}
if (DESK) { window.zahiDesktop.onBackupNow(() => dailyBackup(true)); setInterval(() => dailyBackup(), 3600000); }
const GET = p => api('GET', p), POST = (p, b) => api('POST', p, b || {}), DEL = p => api('DELETE', p);

function head(t, sub) { $('#ttl').innerHTML = esc(t) + (sub ? `<small>${esc(sub)}</small>` : ''); document.title = t + ' · زاہی اسکول'; }
function navR() {
  setTimeout(instUI, 0);
  const n = $('#nav'), side = $('#side'), h = $('#hBtn');
  document.body.classList.toggle('auth', !me);
  if (!me) { n.hidden = true; side.innerHTML = ''; h.hidden = true; return; }
  const cur = PARENT_OF[view] || view, b = k => badges[k] ? `<span class="badge">${badges[k]}</span>` : '';
  n.hidden = false;
  n.innerHTML = BOTTOM[role()].map(k => `<button data-go="${k}" class="${k === cur ? 'on' : ''}">${icon(MOD[k][1])}${MOD[k][0].split(' ')[0]}${b(k)}</button>`).join('');
  side.innerHTML = `<div class="brand">${logoImg(44) || `<div class="logo">${esc(school().trim()[0] || 'ز')}</div>`}<div><b>${esc(school())}</b><span>${esc(me.user.name)} · ${ROLE_NAME[role()]}</span></div></div>`
    + MENU[role()].map(k => (SEC[k] ? `<div class="sec">${SEC[k]}</div>` : '') + `<button data-go="${k}" class="${k === cur ? 'on' : ''}">${icon(MOD[k][1])}${MOD[k][0]}${b(k)}</button>`).join('')
    + `<button data-act="logout">${icon('out')}لاگ آؤٹ</button><div class="ver">Zahi School · ورژن ${LAN && LANINFO?.version ? LANINFO.version : APP_VERSION}${LAN && !LANPHONE && LANINFO?.addresses?.length ? `<br>موبائل کے لیے پتا: <b class="num" dir="ltr">${esc(LANINFO.addresses[0])}</b>` : ''}</div>`;
  h.hidden = false; h.innerHTML = icon('out'); h.setAttribute('aria-label', 'لاگ آؤٹ'); h.dataset.act = 'logout';
  const sb = $('#sBtn'); if (sb) { sb.hidden = !['admin', 'accountant'].includes(role()); if (!sb.innerHTML) sb.innerHTML = icon('search'); }
}
function go(v, p = {}) { view = v; P = p; armed = ''; render(); window.scrollTo(0, 0); }
let rid = 0;
async function render() {
  const my = ++rid;
  if (!me && !['login', 'setup', 'setupSuper', 'connect'].includes(view)) view = 'login';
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
// The chosen class is remembered on this device, so every screen opens on the same class.
const clsKey = () => 'zcls:' + (me?.school?.id || '') + ':' + (me?.user?.id || '');
function setCls(v) { S.c = +v; try { localStorage.setItem(clsKey(), String(+v)); } catch (e) {} }
const curCls = () => { const v = P.c || S.c || +(localStorage.getItem(clsKey()) || 0); return classes().some(c => c.id == v) ? +v : classes()[0]?.id; };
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

// ---- Parent notices as a picture (2 colours: school colour + dark ink on white) ----
// Fee receipt, fee reminder, absence notice and result card go to WhatsApp as an image with a short
// caption. Announcements, homework and other messages stay as text.
const IMGQ = new Map(); let imgSeq = 0;
const waImg = (phone, kind, data, text, label) => { const k = 'i' + (++imgSeq); IMGQ.set(k, { phone, kind, data, text }); if (IMGQ.size > 400) IMGQ.delete(IMGQ.keys().next().value); return `<button type="button" class="wa" data-act="waimg" data-id="${k}">${label}</button>`; };
const IL = {
  ur: { receipt: 'فیس کی رسید', due: 'فیس کی یاد دہانی', absent: 'غیر حاضری کی اطلاع', result: 'رزلٹ کارڈ', no: 'رسید نمبر', date: 'تاریخ', student: 'طالب علم', father: 'والد', cls: 'کلاس', month: 'مہینہ', amount: 'رقم', paid: 'وصول ہو گئی', unpaid: 'ابھی باقی ہے', rs: 'روپے', subject: 'مضمون', got: 'حاصل', total: 'کل', grade: 'گریڈ', pct: 'فیصد', pos: 'پوزیشن', remark: 'ٹیچر کا تبصرہ', absentLine: 'آج اسکول میں غیر حاضر ہے', thanks: 'شکریہ', please: 'مہربانی فرما کر جلد جمع کروا دیں', sum: 'مجموعی', test: 'امتحان', sale: 'خریداری کی رسید', payslip: 'تنخواہ کی سلپ', item: 'چیز', qty: 'تعداد', price: 'قیمت', staff: 'اسٹاف', role: 'عہدہ', salary: 'تنخواہ', present: 'حاضر دن', absent: 'غیر حاضر / چھٹی', advance: 'ایڈوانس', net: 'ادا شدہ تنخواہ' },
  en: { receipt: 'FEE RECEIPT', due: 'FEE REMINDER', absent: 'ABSENCE NOTICE', result: 'RESULT CARD', no: 'Receipt no', date: 'Date', student: 'Student', father: 'Father', cls: 'Class', month: 'Month', amount: 'Amount', paid: 'RECEIVED', unpaid: 'DUE', rs: 'Rs', subject: 'Subject', got: 'Marks', total: 'Total', grade: 'Grade', pct: 'Percent', pos: 'Position', remark: "Teacher's remarks", absentLine: 'is absent from school today', thanks: 'Thank you', please: 'Kindly pay it soon', sum: 'Total', test: 'Exam', sale: 'PURCHASE RECEIPT', payslip: 'SALARY SLIP', item: 'Item', qty: 'Qty', price: 'Price', staff: 'Staff', role: 'Role', salary: 'Salary', present: 'Days present', absent: 'Absent / leave', advance: 'Advance', net: 'Salary paid' },
};
async function drawNotice(kind, d) {
  const en = msgLang() === 'en', L = IL[en ? 'en' : 'ur'];
  const C = me?.school?.color || '#1D4ED8', INK = '#1F2937', W = 1080, PAD = 60;
  const FONT = en ? 'system-ui, "Segoe UI", Arial, sans-serif' : '"Noto Nastaliq Urdu", serif';
  try { await Promise.all([document.fonts.load(`700 40px "Noto Nastaliq Urdu"`), document.fonts.load(`400 30px "Noto Nastaliq Urdu"`)]); } catch (e) {}
  const lh = en ? 1.5 : 2.1; // Nastaliq needs tall lines
  // rows: [label, value] pairs, or a marks table
  let rows = [], table = null, big = null, note = null;
  const mon = m => en ? enMonth(m) : mName(m);
  if (kind === 'receipt') { rows = [[L.no, d.no], [L.date, en ? d.date : fullD(d.date)], [L.student, d.name], [L.father, d.father], [L.cls, d.cls], [L.month, mon(d.m)]]; big = [L.amount, `${rs(d.amount)} ${L.rs}`, L.paid]; note = L.thanks; }
  if (kind === 'due') { rows = [[L.student, d.name], [L.father, d.father], [L.cls, d.cls], [L.month, mon(d.m)]]; big = [L.amount, `${rs(d.amount)} ${L.rs}`, L.unpaid]; note = L.please; }
  if (kind === 'absent') { rows = [[L.student, d.name], [L.father, d.father], [L.cls, d.cls], [L.date, en ? d.date : fullD(d.date)]]; note = `${d.name} ${L.absentLine}`; }
  if (kind === 'sale') { rows = [[L.no, '#' + d.no], [L.date, en ? d.date : fullD(d.date)], [L.student, d.name], [L.cls, d.cls]]; d.tcols = [L.item, L.qty, L.price, L.amount]; table = (d.items || []).map(x => ({ cells: [x.name, x.qty, rs(x.price), rs(x.qty * x.price)] })); big = [L.amount, `${rs(d.total)} ${L.rs}`, L.paid]; note = L.thanks; }
  if (kind === 'payslip') { rows = [[L.staff, d.name], [L.role, d.role], [L.month, mon(d.m)], [L.date, d.date ? (en ? d.date : fullD(d.date)) : '—'], [L.salary, rs(d.salary)], ...(d.present != null ? [[L.present, d.present], [L.absent, `${d.absent || 0} / ${d.leave || 0}`]] : []), ...(d.advance ? [[L.advance, rs(d.advance)]] : [])]; big = [L.net, `${rs(d.paid)} ${L.rs}`, L.paid]; }
  if (kind === 'result') { rows = [[L.student, d.name], [L.father, d.father], [L.cls, d.cls], [L.test, d.test]]; table = d.rows; big = [L.sum, `${d.got} / ${d.tot}`, `${d.pct ?? '—'}%  ·  ${L.pos} ${d.pos ?? '—'}`]; note = d.comment ? `${L.remark}: ${d.comment}` : null; }
  const fs = 34, rowH = Math.round(fs * lh) + 14, headH = 230;
  const H = headH + 40 + rows.length * rowH + (table ? (table.length + 1) * rowH + 30 : 0) + (big ? 200 : 0) + (note ? rowH * 2 : 0) + 120;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const x = cv.getContext('2d'); x.direction = en ? 'ltr' : 'rtl'; x.textBaseline = 'middle';
  const R = en ? PAD : W - PAD, Lx = en ? W - PAD : PAD, al = en ? 'left' : 'right', ar = en ? 'right' : 'left';
  const font = (w, s) => { x.font = `${w} ${s}px ${FONT}`; };
  const fit = (t, max, w, s) => { font(w, s); let str = String(t ?? ''); while (x.measureText(str).width > max && str.length > 2) str = str.slice(0, -2); return str === String(t ?? '') ? str : str + '…'; };
  const rr = (X, Y, w, h, r) => { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); };
  x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
  // header band in the school colour
  x.fillStyle = C; x.fillRect(0, 0, W, headH);
  const logo = me?.school?.logo;
  let tx = R;
  if (logo) {
    try { const im = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = logo; });
      const s = 130, lx = en ? PAD : W - PAD - s, ly = 34;
      x.save(); x.beginPath(); x.arc(lx + s / 2, ly + s / 2, s / 2 + 6, 0, 7); x.fillStyle = '#fff'; x.fill(); x.beginPath(); x.arc(lx + s / 2, ly + s / 2, s / 2, 0, 7); x.clip(); x.drawImage(im, lx, ly, s, s); x.restore();
      tx = en ? PAD + s + 30 : W - PAD - s - 30; } catch (e) {}
  }
  x.fillStyle = '#fff'; x.textAlign = al; font(700, 50); x.fillText(fit(school(), W - 2 * PAD - 170, 700, 50), tx, 80);
  font(400, 26); x.globalAlpha = .9; x.fillText(fit([me?.school?.address, me?.school?.phone].filter(Boolean).join(' · '), W - 2 * PAD - 170, 400, 26), tx, 150); x.globalAlpha = 1;
  // title pill
  let y = headH + 10; font(700, 36); const tw = x.measureText(L[kind]).width + 70;
  x.fillStyle = INK; rr(W / 2 - tw / 2, y - 40, tw, 80, 40); x.fill(); x.fillStyle = '#fff'; x.textAlign = 'center'; x.fillText(L[kind], W / 2, y);
  y += 70;
  // label : value rows
  for (const [k, v] of rows) {
    x.strokeStyle = '#E5E7EB'; x.lineWidth = 2; x.beginPath(); x.moveTo(PAD, y + rowH / 2); x.lineTo(W - PAD, y + rowH / 2); x.stroke();
    x.textAlign = al; x.fillStyle = C; font(700, fs); x.fillText(k, R, y);
    x.textAlign = ar; x.fillStyle = INK; font(400, fs); x.fillText(fit(v, W * 0.55, 400, fs), Lx, y);
    y += rowH;
  }
  if (table) {
    y += 20; const cols = en ? [PAD + 10, W - PAD - 420, W - PAD - 260, W - PAD - 100] : [W - PAD - 10, PAD + 420, PAD + 260, PAD + 100];
    x.fillStyle = C; x.fillRect(PAD, y - rowH / 2, W - 2 * PAD, rowH);
    x.fillStyle = '#fff'; font(700, fs - 2);
    (d.tcols || [L.subject, L.got, L.total, L.grade]).forEach((t, i) => { x.textAlign = i ? 'center' : al; x.fillText(t, cols[i], y); });
    y += rowH;
    table.forEach((r, j) => {
      if (j % 2) { x.fillStyle = '#F3F4F6'; x.fillRect(PAD, y - rowH / 2, W - 2 * PAD, rowH); }
      x.fillStyle = INK; font(400, fs - 2);
      (r.cells || [r.subject, r.marks ?? '—', r.total, r.marks != null ? grade(r.marks / r.total * 100) : '—']).forEach((t, i) => { x.textAlign = i ? 'center' : al; x.fillText(i ? String(t) : fit(t, 380, 400, fs - 2), cols[i], y); });
      y += rowH;
    });
  }
  if (big) {
    y += 30; x.strokeStyle = C; x.lineWidth = 4; rr(PAD, y, W - 2 * PAD, 150, 24); x.stroke();
    x.textAlign = al; x.fillStyle = C; font(700, 34); x.fillText(big[0], R - (en ? -30 : 30), y + 50);
    x.fillStyle = INK; font(400, 26); x.fillText(big[2], R - (en ? -30 : 30), y + 110);
    x.textAlign = ar; x.fillStyle = INK; x.font = `800 64px system-ui, "Segoe UI", Arial, sans-serif`; x.direction = 'ltr'; x.fillText(big[1], Lx + (en ? -30 : 30) * (en ? 1 : 1), y + 75); x.direction = en ? 'ltr' : 'rtl';
    y += 190;
  }
  if (note) { x.textAlign = 'center'; x.fillStyle = INK; font(400, 30); x.fillText(fit(note, W - 2 * PAD, 400, 30), W / 2, y + 10); y += rowH; }
  // trim to the content, then the footer band
  const H2 = Math.min(H, Math.round(y + 40 + 70)), cv2 = document.createElement('canvas'); cv2.width = W; cv2.height = H2;
  const z = cv2.getContext('2d'); z.drawImage(cv, 0, 0);
  z.fillStyle = C; z.fillRect(0, H2 - 70, W, 70); z.fillStyle = '#fff'; z.textAlign = 'center'; z.textBaseline = 'middle'; z.font = `500 24px system-ui, "Segoe UI", Arial, sans-serif`;
  z.fillText(`${new Date().toLocaleDateString('en-GB')}  ·  Zahi School`, W / 2, H2 - 35);
  return cv2;
}
async function sendNotice(k) {
  const it = IMGQ.get(k); if (!it) return;
  const cv = await drawNotice(it.kind, it.data);
  const b64 = cv.toDataURL('image/png');
  const name = `${it.kind}-${Date.now()}.png`;
  if (window.zahiPhone?.shareWhatsApp) { await window.zahiPhone.shareWhatsApp(phone92(it.phone), b64.split(',')[1], it.text || ''); return; }
  if (window.zahiDesktop?.copyImage) {
    await window.zahiDesktop.copyImage(b64);
    showNotice(b64, it, 'تصویر کاپی ہو گئی۔ واٹس ایپ میں چیٹ کھلتے ہی Ctrl + V دبا کر بھیج دیں۔');
    return;
  }
  const blob = await new Promise(r => cv.toBlob(r, 'image/png')), file = new File([blob], name, { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], text: it.text || '' }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  showNotice(b64, it, 'تصویر ڈاؤن لوڈ کر کے واٹس ایپ پر بھیج دیں۔');
}
// Preview with buttons (desktop / browsers that cannot share a picture directly)
function showNotice(b64, it, hint) {
  let m = document.getElementById('imgBox');
  if (!m) { m = document.createElement('div'); m.id = 'imgBox'; m.className = 'modal'; document.body.appendChild(m); }
  const wa = `https://wa.me/${phone92(it.phone)}?text=${encodeURIComponent(it.text || '')}`;
  m.innerHTML = `<div class="card" style="gap:10px;max-width:440px;max-height:92vh;overflow:auto"><img src="${b64}" alt="" style="width:100%;border-radius:10px;border:1px solid var(--line)"><span class="note">${esc(hint)}</span>
  <div class="grid2"><a class="btn sm" href="${esc(wa)}" target="_blank" rel="noopener">واٹس ایپ کھولیں</a><a class="btn o sm" href="${b64}" download="zahi-${it.kind}.png">تصویر محفوظ کریں</a></div><button class="btn o sm" onclick="this.closest('.modal').hidden=true">بند کریں</button></div>`;
  m.hidden = false;
}

const V = {
syncProbs() {
  head('آف لائن اندراج جو نہیں گئے', 'سرور نے انہیں قبول نہیں کیا');
  const L = ls.get('zqp', []);
  const name = { '/api/fees/pay': 'فیس وصولی', '/api/fees/unpay': 'فیس واپسی', '/api/attendance': 'حاضری', '/api/staff-att': 'اساتذہ کی حاضری', '/api/expenses': 'خرچ', '/api/incomes': 'آمدنی', '/api/marks': 'نمبر', '/api/homework': 'ہوم ورک', '/api/announcements': 'اعلان', '/api/salaries/pay': 'تنخواہ' };
  return `<div class="note">یہ اندراج انٹرنیٹ بند ہونے کے دوران کیے گئے تھے مگر آن لائن جاتے وقت قبول نہیں ہوئے (مثلاً کسی اور نے پہلے ہی یہی کام کر دیا تھا)۔ چیک کر کے ضرورت ہو تو دوبارہ درج کریں۔</div>
  ${L.map(x => `<div class="row"><span class="t"><b>${name[x.path] || esc(x.path)}</b><span>${esc(new Date(x.t).toLocaleString('ur-PK'))} · ${esc(x.error)}</span></span></div>`).join('') || '<div class="empty">کوئی مسئلہ نہیں</div>'}
  ${L.length ? '<button class="btn o sm" data-act="clrProbs">ٹھیک ہے، فہرست صاف کریں</button>' : ''}`;
},
connect() {
  head('اسکول کے کمپیوٹر سے جوڑیں', 'ایک بار — پھر خود یاد رہے گا');
  const cur = BASE().replace(/^https?:\/\//, '').replace(/:8787$/, '');
  return `<div class="card" style="gap:10px;max-width:460px;width:100%;margin:0 auto">
  <span>1۔ موبائل کو <b>اسکول کے وائی فائی</b> سے جوڑیں۔</span>
  <span>2۔ اسکول کے کمپیوٹر پر <b>Zahi School</b> پروگرام کھلا ہو۔</span>
  <button class="btn" data-act="lanScan">خود تلاش کریں</button>
  ${P.scan ? `<span class="note">${esc(P.scan)}</span>` : ''}
  <form id="cnf" style="display:flex;flex-direction:column;gap:8px"><label class="f">یا کمپیوٹر کا پتا لکھیں (پروگرام میں "موبائل کے لیے پتا")<input name="addr" dir="ltr" class="num" inputmode="decimal" placeholder="192.168.1.5" value="${esc(cur)}" required></label>
  <button class="btn o" type="submit">جوڑیں</button></form></div>
  ${BASE() ? '<button class="btn o sm" data-go="login">واپس</button>' : ''}`;
},
login() {
  head(brand ? brand.name : 'زاہی اسکول', brand ? 'اسکول، اساتذہ اور والدین کے لیے' : 'اسکول، اساتذہ اور والدین — ایک ایپ میں');
  return `<div class="hero"><div class="lg">${logoOf() ? `<img src="${esc(logoOf())}" alt="">` : esc((brand ? brand.name : 'ز').trim()[0])}</div><p>خوش آمدید — اپنا موبائل نمبر اور پاس ورڈ لکھیں</p></div><div class="card" style="max-width:460px;width:100%;margin:0 auto;gap:10px">
  <form id="lf" style="display:flex;flex-direction:column;gap:10px">
  <label class="f">موبائل نمبر<input name="phone" inputmode="tel" required class="num" placeholder="03001234567" autocomplete="username"></label>
  <label class="f">پاس ورڈ / PIN<input name="password" type="password" required autocomplete="current-password"></label>
  <button class="btn" type="submit">لاگ ان</button></form>
  <div class="note">والدین: اسکول کا دیا ہوا 4 ہندسوں والا PIN لکھیں۔ ٹیچر اور انتظامیہ: اپنا پاس ورڈ۔</div></div>
  ${LANPHONE ? `<button class="link" data-go="connect">اسکول کا کمپیوٹر: <span class="num" dir="ltr">${esc(BASE().replace(/^https?:\/\//, ''))}</span> — بدلیں</button>` : brand ? '' : LAN ? '<button class="btn o" data-go="setup">پہلی بار: اسکول اور ایڈمن اکاؤنٹ بنائیں</button>' : '<button class="link" data-go="setup">نیا اسکول رجسٹر کریں (صرف زاہی ایپس کے لیے)</button>'}<button class="card instCard" data-act="install" hidden style="flex-direction:row;align-items:center;gap:12px;max-width:460px;width:100%;margin:0 auto;cursor:pointer;text-align:start"><span style="font-size:26px">📲</span><span style="display:flex;flex-direction:column"><b>ایپ انسٹال کریں</b><span class="note">موبائل کی ہوم اسکرین پر Zahi School کا آئیکن بن جائے گا</span></span></button><div class="vtag">Zahi School · ورژن ${APP_VERSION}</div>`;
},
setup() {
  head('نیا اسکول', 'اسکول اور اس کا ایڈمن اکاؤنٹ بنائیں');
  return `<form id="suf" class="card" style="gap:10px;max-width:460px;width:100%;margin:0 auto">
  ${LAN ? `<input type="hidden" name="key" value="local"><label class="f">اسکول کا نام (لائسنس کے مطابق)<input name="school" required value="${esc(LANINFO?.license?.school || '')}" ${LANINFO?.license?.school ? 'readonly' : ''}></label>` : `<label class="f">سیٹ اپ کی چابی (SETUP_KEY)<input name="key" type="password" required></label>
  <label class="f">اسکول کا نام<input name="school" required></label>
  <label class="f">اسکول کا لنک (انگریزی، اختیاری) — مثلاً apex لکھیں تو apex.zahi.pk<input name="slug" dir="ltr" class="num" pattern="[a-z0-9-]*"></label>`}
  <label class="f">پرنسپل / ایڈمن کا نام<input name="name" required></label>
  <label class="f">ایڈمن کا موبائل نمبر<input name="phone" inputmode="tel" required class="num"></label>
  <label class="f">ایڈمن کا پاس ورڈ (کم از کم 6 حروف)<input name="password" type="password" minlength="6" required></label>
  <button class="btn" type="submit">اسکول بنائیں</button></form>
  <button class="btn o sm" data-go="login">واپس</button>${LAN ? '' : '<button class="link" data-go="setupSuper">زاہی سپر ایڈمن اکاؤنٹ بنائیں</button>'}`;
},
setupSuper() {
  head('سپر ایڈمن', 'زاہی ایپس کا مالک اکاؤنٹ — تمام اسکول دیکھنے کے لیے');
  return `<form id="ssf" class="card" style="gap:10px;max-width:460px;width:100%;margin:0 auto">
  <label class="f">سیٹ اپ کی چابی (SETUP_KEY)<input name="key" type="password" required></label>
  <label class="f">آپ کا نام<input name="name" required></label>
  <label class="f">موبائل نمبر<input name="phone" inputmode="tel" required class="num"></label>
  <label class="f">پاس ورڈ (کم از کم 8 حروف، مضبوط رکھیں)<input name="password" type="password" minlength="8" required></label>
  <button class="btn" type="submit">سپر ایڈمن بنائیں</button></form><button class="btn o sm" data-go="login">واپس</button>`;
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
    alert('', 'مسلسل غیر حاضر', s.absentStreak, x => `<span class="pill no">${x.days} دن</span>`, x => waBtn(x.phone, msg('absentDays', x), 'پوچھیں')),
    alert('w', 'کم حاضری (75% سے کم)', s.lowAttendance, x => `<span class="pill lv">${x.pct}%</span>`),
    alert('', 'فیس کے نادہندہ (2+ مہینے)', s.defaulters, x => `<span class="pill no">${x.months} مہینے</span>`, x => waBtn(x.phone, msg('dueMonths', x), 'یاد دہانی')),
    alert('w', 'کمزور طلبہ (50% سے کم)', s.weak, x => `<span class="pill lv">${x.pct}%</span>`),
    alert('g', 'کلاس کے ٹاپر', s.toppers, x => `<span class="pill ok">${x.pct}%</span>`),
  ].join('');
  const notMarked = d.classes.filter(c => !c.marked).length, hr = new Date().getHours();
  const summary = [
    `${hr < 12 ? 'صبح بخیر' : hr < 17 ? 'دوپہر بخیر' : 'شام بخیر'}! آج ${d.total ? `${pct}% طلبہ حاضر ہیں` : 'ابھی کوئی طالب علم درج نہیں'}${notMarked ? `، ${notMarked} کلاسوں کی حاضری ابھی باقی ہے` : ''}۔`,
    s.absentStreak.length ? `${s.absentStreak.length} بچے مسلسل غیر حاضر ہیں — والدین سے رابطہ کریں۔` : '',
    d.dueCount ? `اس مہینے ${d.dueCount} طلبہ کی فیس باقی ہے۔` : 'اس مہینے سب کی فیس آ گئی ہے۔',
    s.pendingLeaves + s.openMessages ? `${s.pendingLeaves + s.openMessages} درخواستیں جواب کی منتظر ہیں۔` : '',
    s.birthdays.length ? `آج ${s.birthdays.map(b => b.name).join('، ')} کی سالگرہ ہے 🎂`.replace(' 🎂', '') : '',
  ].filter(Boolean).join(' ');
  return `<div class="card" style="background:var(--soft)"><b style="font-size:14px">آج کا خلاصہ</b><span style="font-size:14px">${esc(summary)}</span></div>
  <div class="tiles">${[['att', 'حاضری لگائیں'], ['fees', 'فیس وصول'], ['stuForm', 'نیا داخلہ'], ['ann', 'اعلان'], ['accounts', 'کیش بک'], ['reports', 'رپورٹس']].map(([k, t]) => `<button class="tile" data-go="${k}">${icon(MOD[k === 'stuForm' ? 'students' : k][1])}${t}</button>`).join('')}</div>
  ${s.birthdays.length ? `<div class="card alert g"><b style="font-size:14px">آج سالگرہ</b>${s.birthdays.map(b => `<div class="li"><span>${esc(b.name)} <span class="note">· ${esc(b.class_name)}</span></span>${waBtn(b.phone, msg('birthday', b), 'مبارکباد بھیجیں')}</div>`).join('')}</div>` : ''}
  <div class="grid2 g-auto">${stat('کل طلبہ', d.total)}${stat('آج حاضر', `${d.present} <span style="font-size:13px">(${pct}%)</span>`, 'var(--good)')}${stat('اس مہینے فیس وصول', rs(d.collected), '', `${d.dueCount} طلبہ کی باقی`)}${stat('اس مہینے بچت', rs(net), net < 0 ? 'var(--bad)' : 'var(--good)', `اخراجات ${rs(s.money.expense)}`)}</div>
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
  return `${can('students') ? `<div class="grid2"><button class="btn" data-act="newStu">${icon('users')} نیا داخلہ</button><button class="btn o" data-go="classes">کلاسیں / پروموشن</button></div>` : ''}
  <label class="f">تلاش (تمام کلاسیں)<input id="q" value="${esc(q)}" placeholder="نام، والد، رول یا فون"></label>${q ? '' : clsChips(c)}
  <div class="note">${list.length} طلبہ</div><div class="two">
  ${list.map(s => `<button class="row" data-act="stuView" data-id="${s.id}"><span class="t"><b>${esc(s.name)}</b><span>${q ? esc(s.class_name) + ' · ' : ''}رول <span class="num">${s.roll ?? '—'}</span> · والد: ${esc(s.father)}</span></span>${s.paid ? '<span class="pill ok">فیس ادا</span>' : '<span class="pill no">فیس باقی</span>'}</button>`).join('') || '<div class="empty">کوئی طالب علم نہیں</div>'}</div>`;
},
async stuForm() {
  if (!classes().length) { head('نیا داخلہ'); return noClass(); }
  const s = P.id ? await GET('/api/students/' + P.id) : { name: '', father: '', phone: '', class_id: curCls(), roll: '', fee: '', gender: '', ...(P.pre || {}) };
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
  <label class="f">داخلہ نمبر${P.id ? '' : ' (خالی چھوڑیں تو خود لگ جائے گا)'}<input name="adm_no" class="num" value="${esc(s.adm_no || '')}"></label></div>
  ${P.id ? '' : `<label class="f">والدین کا PIN (خالی چھوڑیں تو داخلہ نمبر ہی PIN ہوگا)<input name="pin" inputmode="numeric" pattern="[0-9]{4,12}" class="num" placeholder="مثلاً 1234"></label>`}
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
  const pinBox = P.sib ? `<div class="box">اس موبائل نمبر پر والدین کا اکاؤنٹ پہلے سے ہے (بہن/بھائی)۔ PIN وہی رہے گا جو پہلے تھا۔</div>` : P.pin ? `<div class="box">والدین کا PIN: <span class="pin">${esc(P.pin)}</span><br><span class="note">لاگ ان: والدین کا موبائل نمبر + یہ PIN۔ بھولنے پر ایڈمن یہیں سے نیا PIN لگا سکتا ہے۔</span><br>${waBtn(s.phone, loginMsg(s, P.pin), 'PIN واٹس ایپ پر بھیجیں')}</div>` : '';
  return `${pinBox}<div class="two"><div class="card"><span class="note">والد: ${esc(s.father)} · <span class="num">${esc(s.phone)}</span> · ماہانہ فیس <span class="num">${rs(s.fee)}</span></span>
  ${s.adm_no || s.dob ? `<span class="note">${s.adm_no ? 'داخلہ نمبر ' + esc(s.adm_no) : ''}${s.dob ? ' · پیدائش ' + fullD(s.dob) : ''}</span>` : ''}
  <div class="grid2">${waBtn(s.phone, msg('hello', s), 'والدین کو واٹس ایپ')}${role() === 'admin' ? `<button class="chip" data-act="editStu" data-id="${s.id}">معلومات بدلیں</button>` : ''}</div>
  <div class="grid2"><button class="chip" data-act="openPrint" data-v="admForm">داخلہ فارم پرنٹ</button><button class="chip" data-act="openPrint" data-v="report">رزلٹ کارڈ پرنٹ</button></div>
  ${role() === 'admin' ? `<div class="grid2"><button class="chip" data-act="openCert" data-v="char">کریکٹر سرٹیفکیٹ</button><button class="chip" data-act="openCert" data-v="leave">اسکول چھوڑنے کا سرٹیفکیٹ</button></div>` : ''}</div>
  <div class="grid2">${stat('آج', s.today ? AT[s.today] : 'ابھی نہیں لگی', s.today === 'P' ? 'var(--good)' : s.today ? 'var(--bad)' : 'var(--mut)')}<div class="card stat"><span>اس مہینے حاضری</span><b>${s.attendance.present}/${s.attendance.total}</b>${attBar(s.attendance)}</div></div></div>
  <div class="card"><b style="font-size:13px">فیس — پچھلے 3 مہینے</b>${s.fees.map(f => `<div style="display:flex;justify-content:space-between;font-size:13px"><span>${mName(f.month)}</span>${f.paid ? `<span class="pill ok">ادا ${fmtD(f.paid.paid_date)}</span>` : '<span class="pill no">باقی</span>'}</div>`).join('')}</div>
  ${chips(TESTS.map(t => [t, t]), tn, 'tn')}
  ${rows.length ? `<div class="tbl"><div class="tr hd"><span>مضمون</span><span>حاصل</span><span>کل</span><span>گریڈ</span></div>${rows.map(r => `<div class="tr"><span>${esc(r.subject)}</span><span class="num">${r.marks ?? '—'}</span><span class="num">${r.total}</span><span class="num">${r.marks != null ? grade(r.marks / r.total * 100) : '—'}</span></div>`).join('')}</div>
  <div class="note">کل ${got}/${tot}${tot ? ` (${Math.round(got / tot * 100)}%)` : ''} · کلاس پوزیشن ${s.positions[tn] ?? '—'}</div>
  ${waImg(s.phone, 'result', { name: s.name, father: s.father, cls: s.class_name, test: tn, rows: rows.map(r => ({ subject: r.subject, marks: r.marks, total: r.total })), got, tot, pct: tot ? Math.round(got / tot * 100) : null, pos: s.positions[tn], comment: s.comment }, resultText(s, tn), 'رزلٹ والدین کو واٹس ایپ کریں')}` : '<div class="empty">اس امتحان کے نمبر ابھی درج نہیں ہوئے</div>'}
  ${role() === 'accountant' ? '' : `<form id="cmf" class="card" style="gap:6px"><label class="f">رزلٹ کارڈ کے لیے ٹیچر کا تبصرہ<textarea name="comment">${esc(s.comment)}</textarea></label><button class="btn sm" type="submit">تبصرہ محفوظ کریں</button></form>`}
  ${role() === 'admin' ? `<div class="card" style="gap:6px"><b style="font-size:13px">والدین کا PIN بدلیں</b><span class="note">داخلہ نمبر: <span class="num">${esc(s.adm_no || '—')}</span> · PIN بھول جائیں تو یہاں نیا لگا دیں</span>
  <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:end"><label class="f" style="flex:1;min-width:120px">نیا PIN<input id="pinIn" inputmode="numeric" class="num" placeholder="4 سے 12 ہندسے"></label><button class="chip" data-act="resetPin" data-id="${s.id}">یہ PIN لگائیں</button><button class="chip" data-act="resetPin" data-id="${s.id}" data-v="adm">داخلہ نمبر کو PIN بنائیں</button></div></div>
  <div class="grid2">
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
  const E = P.ce ? classes().find(c => c.id == P.ce) : null;
  return `<form id="clf" class="grid2" style="align-items:end"${E ? ` data-id="${E.id}"` : ''}><label class="f">${E ? 'کلاس کا نیا نام' : 'نئی کلاس'}<input name="name" required placeholder="مثلاً کلاس 5" value="${E ? esc(E.name) : ''}"></label><button class="btn sm" type="submit">${E ? 'محفوظ کریں' : 'شامل کریں'}</button></form>
  <div class="two">${classes().map(c => `<div class="row"><span class="t"><b>${esc(c.name)}</b></span><span style="display:flex;gap:6px"><button class="chip" data-act="editRec" data-v="ce" data-id="${c.id}">نام بدلیں</button><button class="chip" data-act="delCls" data-id="${c.id}">${armed === 'dc' + c.id ? 'یقین ہے؟' : 'مٹائیں'}</button></span></div>`).join('') || '<div class="empty">ابھی کوئی کلاس نہیں</div>'}</div>
  ${classes().length > 1 ? `<form id="prf" class="card" style="gap:8px"><b style="font-size:14px">پروموشن — پوری کلاس اگلی کلاس میں</b><span class="note">نئے سال پر: پہلے سب سے بڑی کلاس آگے بھیجیں، پھر نیچے والی، تاکہ کلاسیں آپس میں نہ ملیں۔</span>
  <div class="grid2"><label class="f">اس کلاس کے سب طلبہ<select name="from">${opts}</select></label><label class="f">اس کلاس میں بھیجیں<select name="to">${opts}</select></label></div>
  <button class="btn sm o" type="submit">پروموٹ کریں</button></form>` : ''}`;
},

async fees() {
  const m = P.m || me.months[0], f = P.f || 'due', c = P.fc || S.fc || 'all';
  head('فیس', mName(m));
  const d = await GET('/api/fees?month=' + m);
  const inCls = d.students.filter(s => c === 'all' || s.class_name === clsName(c));
  const list = inCls.filter(s => f === 'due' ? s.amount == null : f === 'paid' ? s.amount != null : true);
  const coll = inCls.reduce((a, s) => a + (s.amount || 0), 0), dueL = inCls.filter(s => s.amount == null);
  return `<button class="btn o sm" data-act="printList" data-v="challans">${icon('print')} اس مہینے کے فیس چالان پرنٹ کریں</button><div class="grid3">${stat('وصول', rs(coll), 'var(--good)')}${stat('باقی', rs(dueL.reduce((a, s) => a + s.fee, 0)), 'var(--bad)')}${stat('طلبہ باقی', dueL.length)}</div>
  ${chips(me.months.map(x => [x, mName(x)]), m, 'fM')}${chips([['all', 'سب کلاسیں'], ...classes().map(x => [x.id, x.name])], c, 'fC')}${chips([['due', 'باقی'], ['paid', 'ادا شدہ'], ['all', 'سب']], f, 'fF')}
  <div class="two">${list.map(s => `<div class="row"><span class="t"><b>${esc(s.name)}</b><span>${esc(s.class_name)} · <span class="num">${rs(s.amount ?? s.fee)}</span> روپے</span></span>
   ${s.amount != null ? `<span style="display:flex;gap:6px"><button class="chip" data-act="receipt" data-id="${s.id}">رسید</button><button class="pill ok" style="border:0;cursor:pointer" data-act="unpay" data-id="${s.id}"${role() === 'admin' ? '' : ' disabled'}>${armed === 'up' + s.id ? 'واپس لیں؟' : 'ادا ' + fmtD(s.paid_date) + ' ✕'}</button></span>`
   : `<span style="display:flex;gap:6px">${waImg(s.phone, 'due', { name: s.name, father: s.father, cls: s.class_name, m, amount: s.fee }, msg('feeDue', { ...s, cls: s.class_name, m, amount: s.fee }), 'یاد دہانی')}<button class="chip" data-act="pay" data-id="${s.id}">وصول</button></span>`}</div>`).join('') || '<div class="empty">کوئی نہیں</div>'}</div>`;
},
receipt() {
  const s = P.s, m = P.m;
  head('فیس کی رسید', s.name);
  const no = `${m.replace('-', '')}-${s.id}`;
  return `<div class="noprint grid3"><button class="btn" data-act="print">${icon('print')} پرنٹ</button>${waImg(s.phone, 'receipt', { name: s.name, father: s.father, cls: s.class_name, m, amount: s.amount, no, date: s.paid_date }, msg('receipt', { ...s, cls: s.class_name, m, no, date: s.paid_date }), 'رسید واٹس ایپ کریں')}<button class="btn o" data-go="fees">واپس</button></div>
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
    ${l.status === 'pending' ? `<div class="grid2"><button class="btn sm" data-act="leave" data-id="${l.id}" data-v="approved">منظور کریں</button><button class="btn sm r" data-act="leave" data-id="${l.id}" data-v="rejected">نامنظور</button></div><span class="note">منظوری پر ان دنوں کی حاضری خود "چھٹی" لگ جائے گی۔</span>` : waBtn(l.phone, msg('leave', l), 'والدین کو بتائیں')}</div>`).join('') || '<div class="empty">کوئی درخواست نہیں</div>');
  } else {
    const open = P.open !== '0', list = await GET('/api/messages?open=' + (open ? 1 : 0));
    html += chips([['1', 'جواب باقی'], ['0', 'سب']], open ? '1' : '0', 'open') + (list.map(m => `<div class="card"><div style="display:flex;justify-content:space-between"><b style="font-size:14px">${esc(m.father)} <span class="note">(${esc(m.name)} · ${esc(m.class_name)})</span></b><span class="note num">${fmtD(m.date)}</span></div>
    <span style="font-size:14px;white-space:pre-line">${esc(m.text)}</span>
    ${m.reply ? `<div class="box"><b style="font-size:12px">جواب (${fmtD(m.reply_date)}):</b> ${esc(m.reply)}</div>` : `<form class="rpf" data-id="${m.id}" style="display:flex;flex-direction:column;gap:6px"><label class="f">جواب<textarea name="reply" required style="height:64px"></textarea></label><div class="grid2"><button class="btn sm" type="submit">جواب بھیجیں</button>${waBtn(m.phone, msg('hello', m), 'واٹس ایپ پر بات کریں')}</div></form>`}</div>`).join('') || '<div class="empty">کوئی پیغام نہیں</div>');
  }
  return html;
},

async teachers() {
  head('صارفین اور اجازتیں', school());
  const list = await GET('/api/teachers'), ed = P.ed ? list.find(t => t.id == P.ed) : null;
  const permsOf = t => t.perms ? JSON.parse(t.perms) : DEF_PERMS[t.role];
  const ticks = (sel, nm) => `<div class="pgrid">${PERM_KEYS.map(k => `<label class="pchk"><input type="checkbox" name="${nm}" value="${k}"${sel.includes(k) ? ' checked' : ''}>${MOD[k][0]}</label>`).join('')}</div>`;
  const box = P.pass ? `<div class="box">${esc(P.tname || '')} کا پاس ورڈ: <span class="pin">${esc(P.pass)}</span><br>${waBtn(P.tphone, msg('staffAcc', { phone: P.tphone, pass: P.pass }), 'واٹس ایپ پر بھیجیں')}</div>` : '';
  const form = ed ? `<form id="tef" data-id="${ed.id}" class="card" style="gap:8px"><b style="font-size:14px">${esc(ed.name)} — معلومات اور اجازتیں بدلیں</b>
  <div class="grid2"><label class="f">نام<input name="name" required value="${esc(ed.name)}"></label><label class="f">موبائل نمبر<input name="phone" required class="num" value="${esc(ed.phone)}"></label></div>
  <div class="grid2"><label class="f">عہدہ<select name="role"><option value="teacher"${ed.role === 'teacher' ? ' selected' : ''}>ٹیچر</option><option value="accountant"${ed.role === 'accountant' ? ' selected' : ''}>اکاؤنٹنٹ / کلرک</option></select></label><label class="f">ماہانہ تنخواہ<input name="salary" type="number" min="0" class="num" value="${ed.salary || ''}"></label></div>
  <div class="f note">یہ صارف کیا کیا کر سکتا ہے؟</div>${ticks(permsOf(ed), 'perm')}
  <label class="f">نیا پاس ورڈ (خالی چھوڑیں تو نہیں بدلے گا)<input name="password" minlength="4"></label>
  <div class="grid2"><button class="btn sm" type="submit">محفوظ کریں</button><button class="btn o sm" type="button" data-act="tEdit" data-id="">منسوخ</button></div>
  <span class="note">پرانے اندراج مٹانا یا بدلنا صرف ایڈمن (پرنسپل) کر سکتا ہے۔</span></form>`
  : `<form id="tf" class="card" style="gap:8px"><b style="font-size:14px">نیا صارف (ٹیچر / اکاؤنٹنٹ)</b>
  <div class="grid2"><label class="f">عہدہ<select name="role" id="tRole"><option value="teacher">ٹیچر</option><option value="accountant">اکاؤنٹنٹ / کلرک</option></select></label><label class="f">ماہانہ تنخواہ<input name="salary" type="number" min="0" class="num"></label></div>
  <label class="f">نام<input name="name" required></label><label class="f">موبائل نمبر<input name="phone" inputmode="tel" required class="num"></label>
  <label class="f">پاس ورڈ (خالی چھوڑیں تو خود بن جائے گا)<input name="password" minlength="4"></label>
  <div class="f note">اجازتیں — یہ صارف کیا کیا کر سکتا ہے؟</div>${ticks(DEF_PERMS.teacher, 'perm')}
  <button class="btn sm" type="submit">صارف بنائیں</button></form>`;
  return `${box}<div class="two">${form}
  <div style="display:flex;flex-direction:column;gap:8px">${list.map(t => `<div class="card" style="gap:6px"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span class="t" style="display:flex;flex-direction:column"><b style="font-size:14px">${esc(t.name)} <span class="pill in">${t.role === 'accountant' ? 'اکاؤنٹنٹ' : 'ٹیچر'}</span></b><span class="num note">${esc(t.phone)}${t.salary ? ' · تنخواہ ' + rs(t.salary) : ''}</span></span>
  <button class="chip" data-act="delT" data-id="${t.id}">${armed === 'dt' + t.id ? 'یقین ہے؟' : 'ہٹائیں'}</button></div>
  <div class="note">${permsOf(t).map(k => MOD[k]?.[0]).filter(Boolean).join('، ') || 'کوئی اجازت نہیں'}</div>
  <div style="display:flex;gap:6px;flex-wrap:wrap"><button class="chip" data-act="tEdit" data-id="${t.id}">معلومات / اجازتیں بدلیں</button><button class="chip" data-act="tPass" data-id="${t.id}" data-p="${esc(t.phone)}" data-n="${esc(t.name)}">نیا پاس ورڈ</button></div></div>`).join('') || '<div class="empty">ابھی کوئی صارف نہیں</div>'}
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
  const d = await GET('/api/expenses?month=' + m); P.items = d.items; const E = P.ee ? d.items.find(x => x.id == P.ee) : null;
  const total = d.items.reduce((a, x) => a + x.amount, 0), net = d.income - total;
  const byCat = Object.entries(d.items.reduce((a, x) => (a[x.category] = (a[x.category] || 0) + x.amount, a), {})).sort((a, b) => b[1] - a[1]);
  return `<div class="grid3">${stat('فیس آمدنی', rs(d.income), 'var(--good)')}${stat('اخراجات', rs(total), 'var(--bad)')}${stat('بچت', rs(net), net < 0 ? 'var(--bad)' : 'var(--good)')}</div>
  ${chips(me.months.map(x => [x, mName(x)]), m, 'fM')}
  <div class="two"><form id="exf" class="card" style="gap:8px"${E ? ` data-id="${E.id}"` : ''}><b style="font-size:14px">${E ? 'خرچ بدلیں' : 'نیا خرچ'}</b>
  <div class="grid2"><label class="f">قسم<select name="category">${[...new Set([...(E ? [E.category] : []), ...EXP_CAT])].map(c => `<option${E && E.category === c ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select></label><label class="f">رقم<input name="amount" type="number" min="1" required class="num" value="${E ? E.amount : ''}"></label></div>
  <div class="grid2"><label class="f">تاریخ<input name="date" type="date" class="num" value="${E ? E.date : today()}" max="${today()}"></label><label class="f">تفصیل<input name="note" placeholder="مثلاً مس صائمہ کی تنخواہ" value="${E ? esc(E.note) : ''}"></label></div>
  <div class="grid2"><button class="btn sm" type="submit">${E ? 'محفوظ کریں' : 'درج کریں'}</button>${E ? '<button class="btn o sm" type="button" data-act="editRec" data-v="ee" data-id="">منسوخ</button>' : ''}</div></form>
  ${byCat.length ? `<div class="card"><b style="font-size:14px">قسم وار</b>${byCat.map(([k, v]) => `<div style="font-size:13px"><div style="display:flex;justify-content:space-between"><span>${esc(k)}</span><b class="num">${rs(v)}</b></div><div class="bar"><i style="width:${Math.round(v / total * 100)}%;background:var(--acc)"></i></div></div>`).join('')}</div>` : ''}</div>
  ${d.items.map(x => `<div class="row"><span class="t"><b>${esc(x.category)} · <span class="num">${rs(x.amount)}</span></b><span>${fmtD(x.date)}${x.note ? ' · ' + esc(x.note) : ''}</span></span>${role() === 'admin' ? `<span style="display:flex;gap:6px"><button class="chip" data-act="editRec" data-v="ee" data-id="${x.id}">بدلیں</button><button class="chip" data-act="delExp" data-id="${x.id}">${armed === 'de' + x.id ? 'یقین ہے؟' : 'مٹائیں'}</button></span>` : ''}</div>`).join('') || '<div class="empty">اس مہینے کوئی خرچ درج نہیں</div>'}`;
},

settings() {
  head('اسکول کی سیٹنگز');
  const col = P.color || me.school.color || COLORS[0];
  const lanCard = LAN && !LANPHONE ? `<div class="card" style="gap:6px"><b style="font-size:14px">📱 موبائل جوڑیں (اسکول کا وائی فائی)</b>
  <span class="note">اساتذہ اور انتظامیہ کے موبائل میں Zahi School (LAN) ایپ کھولیں، "خود تلاش کریں" دبائیں — یا یہ پتا لکھیں:</span>
  ${(LANINFO?.addresses || []).map(a => `<b class="num" dir="ltr" style="font-size:22px">${esc(a)}</b>`).join('') || '<span class="note">یہ کمپیوٹر ابھی کسی وائی فائی / نیٹ ورک سے نہیں جڑا۔</span>'}
  <span class="note">موبائل اور یہ کمپیوٹر ایک ہی وائی فائی پر ہوں۔ اسکول کے وقت یہ پروگرام کھلا رکھیں۔ موبائل اسکول سے باہر بھی چلے گا اور واپس آتے ہی اپنے اندراج یہاں بھیج دے گا۔</span>
  ${LANINFO?.license?.school ? `<span class="note">لائسنس: ${esc(LANINFO.license.school)}${LANINFO.license.expires ? ' · ' + esc(LANINFO.license.expires) + ' تک' : ' · مستقل'}</span>` : ''}</div>` : '';
  return `${lanCard}<form id="sf" class="card" style="gap:10px"><label class="f">اسکول کا نام (میسج، رسید اور رزلٹ میں جائے گا)<input name="name" required value="${esc(school())}"${LAN ? ' readonly' : ''}></label>
  <div class="grid2"><label class="f">اسکول کا فون<input name="phone" class="num" value="${esc(me.school.phone || '')}"></label><label class="f">پتہ<input name="address" value="${esc(me.school.address || '')}"></label></div>
  <label class="f">والدین کو واٹس ایپ میسج کی زبان<select name="msg_lang"><option value="ur"${msgLang() === 'ur' ? ' selected' : ''}>اردو</option><option value="en"${msgLang() === 'en' ? ' selected' : ''}>English</option></select></label>
  <div class="f note">اسکول کا لوگو</div>
  <div style="display:flex;gap:12px;align-items:center">${(P.logo ?? logoOf()) ? `<img src="${esc(P.logo ?? logoOf())}" alt="لوگو" style="width:72px;height:72px;object-fit:contain;border-radius:50%;background:#fff;border:1px solid var(--line)">` : '<span class="note">ابھی کوئی لوگو نہیں</span>'}
  <label class="btn o sm" style="width:auto;cursor:pointer">لوگو چنیں<input type="file" id="logoIn" accept="image/*" hidden></label>${(P.logo ?? logoOf()) ? '<button type="button" class="chip" data-act="rmLogo">ہٹائیں</button>' : ''}</div>
  <div class="f note">اسکول کا رنگ</div><div class="chips">${COLORS.map(c => `<button type="button" class="sw${c === col ? ' on' : ''}" style="background:${c}" data-act="color" data-v="${c}" aria-label="رنگ ${c}"></button>`).join('')}</div>
  <button class="btn sm" type="submit">محفوظ کریں</button></form>
  <button class="btn o sm" data-act="theme">رات / دن کا انداز بدلیں</button>
  ${role() === 'admin' ? `<div class="card" style="gap:8px"><b style="font-size:14px">بیک اپ</b>
  <span class="note">${DESK ? 'یہ پروگرام روز خود بیک اپ بناتا ہے: Documents → Zahi School Backup' : 'لیپ ٹاپ والا Zahi School پروگرام روز خود بیک اپ بناتا ہے۔'} نیچے والے بٹن سے اسی فائل سے سارا ڈیٹا واپس لا سکتے ہیں (طلبہ، کلاسیں، فیس، حاضری، نمبر، اخراجات وغیرہ)۔ لاگ ان اور سیٹنگز ویسی ہی رہیں گی۔</span>
  <div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn o sm" style="width:auto" data-act="backupNow">ابھی بیک اپ بنائیں</button>
  <label class="btn o sm" style="width:auto;cursor:pointer">بیک اپ سے واپس لائیں (Restore)<input type="file" id="restoreIn" accept=".json,application/json" hidden></label></div>
  ${P.rs ? `<div class="box">${P.rs}${P.rsData ? `<br><button class="btn sm" style="margin-top:8px" data-act="doRestore">${armed === 'rs' ? 'یقین ہے؟ دوبارہ دبائیں' : 'ہاں، اس فائل سے واپس لائیں'}</button>` : ''}</div>` : ''}</div>` : ''}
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
  ${absent.length ? `<div class="card" style="gap:6px"><b style="font-size:13px">غیر حاضر بچوں کے والدین کو اطلاع</b>${absent.map(s => `<div style="display:flex;justify-content:space-between;align-items:center"><span>${esc(s.name)}</span>${waImg(s.phone, 'absent', { name: s.name, father: s.father, cls: clsName(c), date }, msg('absentToday', { ...s, date }), 'واٹس ایپ')}</div>`).join('')}</div>` : ''}`;
},
async hw() {
  if (!classes().length) { head('ہوم ورک'); return noClass(); }
  const c = curCls();
  head('ہوم ورک — ' + clsName(c), longDate());
  const list = await GET('/api/homework?class_id=' + c);
  return `${clsChips(c)}<div class="two"><form id="hwf" class="card" style="gap:8px"><label class="f">مضمون<select name="subject">${SUBJ.map(s => `<option>${s}</option>`).join('')}</select></label>
  <label class="f">آج کا کام<textarea name="text" required placeholder="مثلاً سبق 8 پڑھیں اور سوال 1 سے 5 لکھیں"></textarea></label><button class="btn sm" type="submit">والدین کو بھیجیں</button></form>
  <div style="display:flex;flex-direction:column;gap:8px">${list.map(h => `<div class="card"><div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:14px">${esc(h.subject)}</b><span class="note num">${fmtD(h.date)} ${role() === 'admin' ? `<button class="chip" data-act="delHw" data-id="${h.id}">مٹائیں</button>` : ''}</span></div><span style="font-size:13px;white-space:pre-line">${esc(h.text)}</span></div>`).join('') || '<div class="empty">ابھی کوئی ہوم ورک نہیں</div>'}</div></div>`;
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


// ---------- v3 views: super admin, accounts, reports and prints ----------
const money = (v, c) => `<b class="num"${c ? ` style="color:${c}"` : ''}>${rs(v)}</b>`;
const paperHead = title => `<div class="paper">${logoImg(64, 'display:block;margin:0 auto 6px')}<h2>${esc(school())}</h2><div class="sub">${esc(me.school.address || '')} ${me.school.phone ? '· ' + esc(me.school.phone) : ''}</div><div class="sub" style="font-size:15px;margin-top:6px"><b>${title}</b></div>`;
const printBar = back => `<div class="noprint grid2"><button class="btn" data-act="print">${icon('print')} پرنٹ / PDF</button><button class="btn o" data-go="${back}">واپس</button></div>`;
Object.assign(V, {
async superHome() {
  head('زاہی ایپس — تمام اسکول', me.user.name);
  const list = await GET('/api/super/schools');
  const tot = k => list.reduce((a, x) => a + (x[k] || 0), 0);
  return `${P.box ? `<div class="box">${P.box}</div>` : ''}<div class="grid2 g-auto">${stat('اسکول', list.length)}${stat('کل طلبہ', tot('students'))}${stat('اساتذہ / عملہ', tot('staff'))}${stat('والدین کے اکاؤنٹ', tot('parents'))}</div>
  <div class="two">${list.map(x => `<div class="card" style="gap:6px"><div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:15px">${esc(x.name)}</b>${x.active ? '<span class="pill ok">چالو</span>' : '<span class="pill no">بند</span>'}</div>
   <span class="note">${x.students} طلبہ · ${x.staff} عملہ · ${x.parents} والدین · اس مہینے فیس ${rs(x.fees_month)}</span>
   <span class="note">ایڈمن: <span class="num">${esc(x.admin || '—')}</span> · آخری حاضری: ${x.last_att ? fmtD(x.last_att) : '—'}</span>
   <a class="note num" dir="ltr" href="https://${x.slug ? esc(x.slug) : 'school'}.zahi.pk" target="_blank" rel="noopener" style="color:var(--acc2)">${x.slug ? esc(x.slug) + '.zahi.pk' : 'school.zahi.pk'}</a>
   <button class="btn sm" data-act="superEdit" data-id="${x.id}">سیٹنگز — نام، لوگو، موبائل، لنک</button>
   <form class="slugf" data-id="${x.id}" style="display:flex;gap:6px;align-items:end"><label class="f" style="flex:1">اپنا لنک (انگریزی)<input name="slug" dir="ltr" class="num" value="${esc(x.slug || '')}" placeholder="مثلاً alfalah"></label><button class="chip" type="submit">محفوظ</button></form>
   <div class="grid2"><button class="chip" data-act="adminPass" data-id="${x.id}">ایڈمن کا نیا پاس ورڈ</button><button class="chip" data-act="toggleSchool" data-id="${x.id}" data-v="${x.active ? 0 : 1}">${armed === 'ts' + x.id ? 'یقین ہے؟' : x.active ? 'اسکول بند کریں' : 'اسکول کھولیں'}</button></div></div>`).join('')}</div>
  <form id="scf" class="card" style="gap:8px"><b style="font-size:15px">نیا اسکول بنائیں</b>
  <div class="grid2"><label class="f">اسکول کا نام<input name="school" required></label><label class="f">اپنا لنک (اختیاری)<input name="slug" dir="ltr" class="num" placeholder="alfalah"></label></div>
  <div class="grid3"><label class="f">پرنسپل کا نام<input name="name" required></label><label class="f">موبائل<input name="phone" inputmode="tel" required class="num"></label><label class="f">پاس ورڈ<input name="password" minlength="6" required></label></div>
  <button class="btn sm" type="submit">اسکول بنائیں</button></form>
  <div class="card"><b style="font-size:14px">اسکول کا اپنا لنک کیسے چلتا ہے</b><span class="note">ہر اسکول school.zahi.pk سے لاگ ان کر سکتا ہے۔ اپنا لنک دینا ہو تو صرف انگریزی نام لکھیں (جیسے alfalah) — alfalah.zahi.pk فوراً چل جائے گا، اس پر صرف اسی اسکول کا لوگو اور لاگ ان ہوگا۔</span></div>`;
},
async superEdit() {
  const x = P.sc || (P.sc = await GET('/api/super/schools/' + P.id));
  head('اسکول کی سیٹنگز', x.name);
  const logo = P.logo !== undefined ? P.logo : x.logo, col = P.scColor || x.color || COLORS[0];
  return `${P.box ? `<div class="box">${P.box}</div>` : ''}<form id="sef" data-id="${x.id}" class="card" style="gap:10px">
  <label class="f">اسکول کا نام<input name="name" required value="${esc(x.name)}"></label>
  <label class="f">اسکول کا لنک (صرف انگریزی، خالی = school.zahi.pk)<input name="slug" dir="ltr" class="num" value="${esc(x.slug || '')}" placeholder="alfalah"></label>
  <div class="grid2"><label class="f">اسکول کا فون<input name="phone" class="num" value="${esc(x.phone || '')}"></label><label class="f">پتہ<input name="address" value="${esc(x.address || '')}"></label></div>
  <label class="f">والدین کو واٹس ایپ میسج کی زبان<select name="msg_lang"><option value="ur"${x.msg_lang !== 'en' ? ' selected' : ''}>اردو</option><option value="en"${x.msg_lang === 'en' ? ' selected' : ''}>English</option></select></label>
  <div class="f note">اسکول کا لوگو</div>
  <div style="display:flex;gap:12px;align-items:center">${logo ? `<img src="${esc(logo)}" alt="لوگو" style="width:72px;height:72px;object-fit:contain;border-radius:50%;background:#fff;border:1px solid var(--line)">` : '<span class="note">ابھی کوئی لوگو نہیں</span>'}
  <label class="btn o sm" style="width:auto;cursor:pointer">لوگو چنیں<input type="file" id="logoIn" accept="image/*" hidden></label>${logo ? '<button type="button" class="chip" data-act="rmLogo">ہٹائیں</button>' : ''}</div>
  <div class="f note">اسکول کا رنگ</div><div class="chips">${COLORS.map(c => `<button type="button" class="sw${c === col ? ' on' : ''}" style="background:${c}" data-act="scColor" data-v="${c}" aria-label="رنگ ${c}"></button>`).join('')}</div>
  <button class="btn" type="submit">محفوظ کریں</button></form>
  <form id="sapf" data-id="${x.id}" class="card" style="gap:8px"><b style="font-size:14px">پرنسپل / ایڈمن کا پاس ورڈ</b><label class="f">نیا پاس ورڈ (خالی چھوڑیں تو خود بن جائے گا)<input name="password" minlength="6"></label><button class="btn o sm" type="submit">پاس ورڈ بدلیں</button></form>
  <button class="btn o sm" data-go="superHome">واپس</button>`;
},
async accHome() {
  head(`السلام علیکم، ${me.user.name}`, longDate());
  const m = me.months[0], [day, ex, fees] = await Promise.all([GET('/api/accounts/day'), GET('/api/expenses?month=' + m), GET('/api/fees?month=' + m)]);
  const todayIn = day.fees.reduce((a, x) => a + x.amount, 0) + day.incomes.reduce((a, x) => a + x.amount, 0), todayOut = day.expenses.reduce((a, x) => a + x.amount, 0);
  const exp = ex.items.reduce((a, x) => a + x.amount, 0), due = fees.students.filter(x => x.amount == null);
  return `<div class="grid2 g-auto">${stat('آج کی وصولی', rs(todayIn), 'var(--good)', `${day.fees.length} فیسیں`)}${stat('آج کا خرچ', rs(todayOut), 'var(--bad)')}${stat('اس مہینے آمدنی', rs(ex.income), '', `فیس ${rs(ex.feeIncome)} · دیگر ${rs(ex.otherIncome)}`)}${stat('اس مہینے بچت', rs(ex.income - exp), ex.income - exp < 0 ? 'var(--bad)' : 'var(--good)', `اخراجات ${rs(exp)}`)}</div>
  ${stat('اس مہینے فیس باقی', `${due.length} طلبہ · ${rs(due.reduce((a, x) => a + x.fee, 0))}`, 'var(--bad)')}
  <div class="tiles">${['fees', 'accounts', 'exp', 'students'].map(k => `<button class="tile" data-go="${k}">${icon(MOD[k][1])}${MOD[k][0]}</button>`).join('')}<button class="tile" data-act="printList" data-v="challans">${icon('print')}فیس چالان</button></div>`;
},
async accounts() {
  const tab = P.tab || 'day';
  head('اکاؤنٹس', school());
  let h = chips([['day', 'روزانہ کیش بک'], ['year', 'سالانہ رپورٹ'], ['inc', 'دیگر آمدنی'], ['sal', 'تنخواہیں']], tab, 'acTab');
  if (tab === 'day') {
    const d = P.date || today(), x = await GET('/api/accounts/day?date=' + d);
    const fin = x.fees.reduce((a, r) => a + r.amount, 0), oin = x.incomes.reduce((a, r) => a + r.amount, 0), out = x.expenses.reduce((a, r) => a + r.amount, 0);
    h += `<label class="f">تاریخ<input type="date" id="acDate" class="num" value="${d}" max="${today()}"></label>
    <div class="grid3">${stat('آمدنی', rs(fin + oin), 'var(--good)')}${stat('خرچ', rs(out), 'var(--bad)')}${stat('بقایا نقد', rs(fin + oin - out), fin + oin - out < 0 ? 'var(--bad)' : '')}</div>
    ${paperHead('کیش بک — ' + fullD(d))}<table><tr><th>تفصیل</th><th>آمدنی</th><th>خرچ</th></tr>
    ${x.fees.map(r => `<tr><td>فیس: ${esc(r.name)} (${esc(r.class_name)}) — ${mName(r.month)}</td><td>${rs(r.amount)}</td><td></td></tr>`).join('')}
    ${x.incomes.map(r => `<tr><td>${esc(r.category)}${r.note ? ' — ' + esc(r.note) : ''}</td><td>${rs(r.amount)}</td><td></td></tr>`).join('')}
    ${x.expenses.map(r => `<tr><td>${esc(r.category)}${r.note ? ' — ' + esc(r.note) : ''}</td><td></td><td>${rs(r.amount)}</td></tr>`).join('')}
    <tr><th>کل</th><th>${rs(fin + oin)}</th><th>${rs(out)}</th></tr></table><div class="sign"><span>اکاؤنٹنٹ</span><span>پرنسپل</span></div></div>
    <button class="btn o sm noprint" data-act="print">${icon('print')} کیش بک پرنٹ</button>`;
  } else if (tab === 'year') {
    const y = P.y || today().slice(0, 4), x = await GET('/api/accounts/year?year=' + y);
    const T = k => x.months.reduce((a, r) => a + r[k], 0), net = T('fees') + T('other') - T('expense');
    h += chips([[String(+today().slice(0, 4) - 1), String(+today().slice(0, 4) - 1)], [today().slice(0, 4), today().slice(0, 4)]], y, 'year') + `
    <div class="grid3">${stat('کل آمدنی', rs(T('fees') + T('other')), 'var(--good)')}${stat('کل اخراجات', rs(T('expense')), 'var(--bad)')}${stat('سال کی بچت', rs(net), net < 0 ? 'var(--bad)' : 'var(--good)')}</div>
    ${x.months.length ? `<div class="card"><b style="font-size:14px">ماہانہ بچت</b>${bars(x.months, r => mShort(r.month), r => Math.max(0, r.fees + r.other - r.expense), v => v >= 1000 ? Math.round(v / 1000) + 'k' : v)}</div>` : ''}
    ${paperHead('سالانہ حساب — ' + y)}<table><tr><th>مہینہ</th><th>فیس</th><th>دیگر آمدنی</th><th>اخراجات</th><th>بچت</th></tr>${x.months.map(r => `<tr><td>${mName(r.month)}</td><td>${rs(r.fees)}</td><td>${rs(r.other)}</td><td>${rs(r.expense)}</td><td>${rs(r.fees + r.other - r.expense)}</td></tr>`).join('')}
    <tr><th>کل</th><th>${rs(T('fees'))}</th><th>${rs(T('other'))}</th><th>${rs(T('expense'))}</th><th>${rs(net)}</th></tr></table>
    ${x.categories.length ? `<table><tr><th>خرچ کی قسم</th><th>رقم</th></tr>${x.categories.map(c => `<tr><td>${esc(c.category)}</td><td>${rs(c.amt)}</td></tr>`).join('')}</table>` : ''}</div>
    <button class="btn o sm noprint" data-act="print">${icon('print')} رپورٹ پرنٹ</button>`;
  } else if (tab === 'inc') {
    const m = P.m || me.months[0], list = await GET('/api/incomes?month=' + m), E = P.ie ? list.find(x => x.id == P.ie) : null;
    h += chips(me.months.map(x => [x, mName(x)]), m, 'fM') + `<form id="incf" class="card" style="gap:8px"${E ? ` data-id="${E.id}"` : ''}><b style="font-size:14px">${E ? 'آمدنی بدلیں' : 'فیس کے علاوہ آمدنی'}</b>
    <div class="grid2"><label class="f">قسم<select name="category">${[...new Set([...(E ? [E.category] : []), ...INC_CAT])].map(c => `<option${E && E.category === c ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select></label><label class="f">رقم<input name="amount" type="number" min="1" required class="num" value="${E ? E.amount : ''}"></label></div>
    <div class="grid2"><label class="f">تاریخ<input name="date" type="date" class="num" value="${E ? E.date : today()}" max="${today()}"></label><label class="f">تفصیل<input name="note" placeholder="مثلاً علی حسن کا داخلہ" value="${E ? esc(E.note) : ''}"></label></div><div class="grid2"><button class="btn sm" type="submit">${E ? 'محفوظ کریں' : 'درج کریں'}</button>${E ? '<button class="btn o sm" type="button" data-act="editRec" data-v="ie" data-id="">منسوخ</button>' : ''}</div></form>
    ${list.map(x => `<div class="row"><span class="t"><b>${esc(x.category)} · <span class="num">${rs(x.amount)}</span></b><span>${fmtD(x.date)}${x.note ? ' · ' + esc(x.note) : ''}</span></span>${role() === 'admin' ? `<span style="display:flex;gap:6px"><button class="chip" data-act="editRec" data-v="ie" data-id="${x.id}">بدلیں</button><button class="chip" data-act="delInc" data-id="${x.id}">${armed === 'di' + x.id ? 'یقین ہے؟' : 'مٹائیں'}</button></span>` : ''}</div>`).join('') || '<div class="empty">اس مہینے کوئی دیگر آمدنی نہیں</div>'}`;
  } else {
    const m = P.m || me.months[0], x = await GET('/api/salaries?month=' + m);
    const paid = x.staff.filter(r => r.paid_id), unpaid = x.staff.filter(r => !r.paid_id);
    h += chips(me.months.map(z => [z, mName(z)]), m, 'fM') + `<div class="grid3">${stat('کل تنخواہیں', rs(x.staff.reduce((a, r) => a + (r.salary || 0), 0)))}${stat('ادا', rs(paid.reduce((a, r) => a + r.paid_amount, 0)), 'var(--good)')}${stat('باقی', unpaid.length + ' افراد', unpaid.length ? 'var(--bad)' : 'var(--good)')}</div>
    ${x.staff.map(r => `<div class="row"><span class="t"><b>${esc(r.name)} <span class="note">· ${r.role === 'accountant' ? 'اکاؤنٹنٹ' : 'ٹیچر'}</span></b><span>تنخواہ ${rs(r.salary)} · اس مہینے ${r.absents} غیر حاضریاں</span></span>
     ${r.paid_id ? `<span style="display:flex;gap:6px;align-items:center"><span class="pill ok">ادا ${fmtD(r.paid_date)} · ${rs(r.paid_amount)}</span>${role() === 'admin' ? `<button class="chip" data-act="unpaySal" data-id="${r.paid_id}">واپس</button>` : ''}</span>` : `<span style="display:flex;gap:6px;align-items:center"><input id="sal_${r.id}" type="number" class="num" value="${r.salary || ''}" style="width:96px;min-height:36px" aria-label="رقم"><button class="chip" data-act="paySal" data-id="${r.id}">ادا کریں</button></span>`}</div>`).join('') || '<div class="empty">پہلے "اساتذہ اور عملہ" میں عملہ اور ان کی تنخواہ درج کریں</div>'}
    <div class="note">ادائیگی خود "اخراجات" میں تنخواہ کے طور پر درج ہو جاتی ہے۔</div>`;
  }
  return h;
},
async reports() {
  if (!classes().length) { head('رپورٹس'); return noClass(); }
  const tab = P.tab || 'reg', c = curCls();
  head('رپورٹس اور پرنٹ', clsName(c));
  let h = chips([['reg', 'حاضری رجسٹر'], ['res', 'رزلٹ شیٹ'], ...(role() === 'admin' ? [['prn', 'چالان اور کارڈ']] : [])], tab, 'rpTab') + clsChips(c);
  if (tab === 'reg') {
    const m = P.m || me.months[0], x = await GET(`/api/attendance/month?class_id=${c}&month=${m}`);
    const days = new Date(+m.slice(0, 4), +m.slice(5), 0).getDate(), dd = Array.from({ length: days }, (_, i) => String(i + 1).padStart(2, '0'));
    const used = dd.filter(d => x.students.some(s => s.days[d]));
    h += chips(me.months.map(z => [z, mName(z)]), m, 'fM') + `<div style="overflow-x:auto">${paperHead(`حاضری رجسٹر — ${clsName(c)} — ${mName(m)}`)}
    <table style="font-size:11px"><tr><th>نام</th>${used.map(d => `<th>${+d}</th>`).join('')}<th>حاضر</th><th>غیر</th><th>%</th></tr>
    ${x.students.map(s => { const v = Object.values(s.days), p = v.filter(z => z === 'P').length, a = v.filter(z => z === 'A').length; return `<tr><td style="white-space:nowrap">${esc(s.name)}</td>${used.map(d => `<td style="text-align:center;color:${s.days[d] === 'A' ? '#B42318' : s.days[d] === 'L' ? '#92400E' : '#111'}">${{ P: '✓', A: 'غ', L: 'چ' }[s.days[d]] || ''}</td>`).join('')}<td>${p}</td><td>${a}</td><td>${v.length ? Math.round(p / v.length * 100) : '—'}</td></tr>`; }).join('')}</table>
    <div class="note" style="color:#555">✓ حاضر · غ غیر حاضر · چ چھٹی</div></div></div><button class="btn o sm noprint" data-act="print">${icon('print')} رجسٹر پرنٹ</button>`;
  } else if (tab === 'res') {
    const tn = P.tn || S.tn || TESTS[0], x = await GET(`/api/results/class?class_id=${c}&name=${encodeURIComponent(tn)}`);
    const done = x.rows.filter(r => r.tot), avg = done.length ? Math.round(done.reduce((a, r) => a + r.pct, 0) / done.length) : null;
    h += chips(TESTS.map(t => [t, t]), tn, 'tn') + (x.subjects.length ? `<div class="grid3">${stat('کلاس اوسط', avg == null ? '—' : avg + '%')}${stat('پاس (50%+)', done.filter(r => r.pct >= 50).length + '/' + done.length, 'var(--good)')}${stat('فیل', done.filter(r => r.pct < 50).length, 'var(--bad)')}</div>
    <div style="overflow-x:auto">${paperHead(`رزلٹ شیٹ — ${clsName(c)} — ${tn}`)}<table style="font-size:12px"><tr><th>پوزیشن</th><th>نام</th>${x.subjects.map(sb => `<th>${esc(sb.subject)} (${sb.total})</th>`).join('')}<th>کل</th><th>%</th><th>گریڈ</th></tr>
    ${[...x.rows].sort((a, b) => (a.pos || 999) - (b.pos || 999)).map(r => `<tr><td>${r.pos ?? '—'}</td><td style="white-space:nowrap">${esc(r.name)}</td>${x.subjects.map(sb => `<td>${r.marks[sb.subject] ?? '—'}</td>`).join('')}<td>${r.tot ? r.got + '/' + r.tot : '—'}</td><td>${r.pct ?? '—'}</td><td>${r.pct != null ? grade(r.pct) : '—'}</td></tr>`).join('')}</table>
    <div class="sign"><span>کلاس ٹیچر</span><span>پرنسپل</span></div></div></div><div class="grid2 noprint"><button class="btn sm" data-act="openPrint" data-v="classCards">${icon('award')} ہر طالب علم کا الگ رزلٹ کارڈ</button><button class="btn o sm" data-act="print">${icon('print')} رزلٹ شیٹ پرنٹ</button></div>` : '<div class="empty">اس امتحان کے نمبر ابھی درج نہیں ہوئے</div>');
  } else {
    h += `<div class="tiles"><button class="tile" data-act="printList" data-v="challans">${icon('cash')}فیس چالان</button><button class="tile" data-act="printList" data-v="idCards">${icon('idcard')}اسٹوڈنٹ کارڈ</button></div><span class="note">کلاس اوپر سے چنیں۔ سرٹیفکیٹ کے لیے طالب علم کا پروفائل کھولیں۔</span>`;
  }
  return h;
},
async classCards() {
  const c = curCls(), tn = P.tn || S.tn || TESTS[0];
  head('رزلٹ کارڈ', `${clsName(c)} · ${tn}`);
  const x = await GET(`/api/results/class?class_id=${c}&name=${encodeURIComponent(tn)}`);
  const cards = x.rows.filter(r => r.tot).sort((a, b) => (a.roll ?? 999) - (b.roll ?? 999) || a.name.localeCompare(b.name)).map(r => reportPaper(
    { ...r, class_name: clsName(c), positions: { [tn]: r.pos } }, tn,
    x.subjects.filter(sb => r.marks[sb.subject] != null).map(sb => ({ subject: sb.subject, total: sb.total, marks: r.marks[sb.subject] }))));
  return `<div class="noprint">${clsChips(c)}${chips(TESTS.map(t => [t, t]), tn, 'tn')}</div>
  <div class="noprint grid2"><button class="btn" data-act="print">${icon('print')} سب کارڈ پرنٹ (${cards.length})</button><button class="btn o" data-go="reports">واپس</button></div>
  <div class="note noprint">ہر طالب علم کا کارڈ الگ صفحے پر چھپے گا۔</div>${cards.join('') || '<div class="empty">اس امتحان کے نمبر ابھی درج نہیں ہوئے</div>'}`;
},
async challans() {
  const c = P.c || curCls(), m = P.m || me.months[0];
  head('فیس چالان', `${clsName(c)} · ${mName(m)}`);
  const d = await GET('/api/fees?month=' + m), list = d.students.filter(s => s.class_name === clsName(c));
  const due = new Date(m + '-10T00:00:00').toLocaleDateString('ur-PK', { day: 'numeric', month: 'long' });
  return `<div class="noprint">${chips(classes().map(x => [x.id, x.name]), c, 'cls')}${chips(me.months.map(x => [x, mName(x)]), m, 'fM')}</div>${printBar(role() === 'admin' ? 'reports' : 'accHome')}
  <div class="grid2">${list.map(s => `<div class="paper" style="padding:12px;break-inside:avoid">${logoImg(40, 'display:block;margin:0 auto')}<div style="text-align:center;font-weight:700">${esc(school())}</div><div class="sub">فیس چالان — ${mName(m)}</div>
  <table><tr><th>نام</th><td>${esc(s.name)}</td></tr><tr><th>والد</th><td>${esc(s.father)}</td></tr><tr><th>کلاس</th><td>${esc(s.class_name)}</td></tr><tr><th>ماہانہ فیس</th><td>${rs(s.fee)} روپے</td></tr><tr><th>آخری تاریخ</th><td>${due}</td></tr><tr><th>حالت</th><td>${s.amount != null ? 'ادا شدہ ' + fmtD(s.paid_date) : 'باقی'}</td></tr></table>
  <div class="sign" style="margin-top:18px"><span>وصول کنندہ</span><span>مہر</span></div></div>`).join('') || '<div class="empty">اس کلاس میں کوئی طالب علم نہیں</div>'}</div>`;
},
async idCards() {
  const c = P.c || curCls();
  head('اسٹوڈنٹ کارڈ', clsName(c));
  const list = await GET('/api/students?class_id=' + c), yr = today().slice(0, 4);
  return `<div class="noprint">${chips(classes().map(x => [x.id, x.name]), c, 'cls')}</div>${printBar('reports')}
  <div class="grid2">${list.map(s => `<div style="break-inside:avoid;border-radius:14px;overflow:hidden;border:1px solid #ccc;background:#fff;color:#111">
  <div style="background:var(--acc);color:#fff;padding:8px 12px;display:flex;align-items:center;gap:8px">${logoImg(36, 'background:#fff')}<b style="font-size:14px;line-height:1.6">${esc(school())}</b></div>
  <div style="padding:8px 12px;font-size:13px;line-height:1.9"><b style="font-size:16px">${esc(s.name)}</b><br>والد: ${esc(s.father)}<br>کلاس: ${esc(s.class_name)} · رول نمبر: <span class="num">${s.roll ?? '—'}</span><br>داخلہ نمبر: <span class="num">${esc(s.adm_no || '—')}</span> · فون: <span class="num">${esc(s.phone)}</span></div>
  <div style="background:#f1f1f1;padding:2px 12px;font-size:11px;display:flex;justify-content:space-between"><span>تعلیمی سال ${yr}</span><span>دستخط پرنسپل</span></div></div>`).join('') || '<div class="empty">اس کلاس میں کوئی طالب علم نہیں</div>'}</div>`;
},
cert() {
  const s = S.stu, kind = P.kind || 'char';
  head(kind === 'leave' ? 'اسکول چھوڑنے کا سرٹیفکیٹ' : 'کریکٹر سرٹیفکیٹ', s.name);
  const body = kind === 'leave'
    ? `تصدیق کی جاتی ہے کہ <b>${esc(s.name)}</b> ولد <b>${esc(s.father)}</b>، داخلہ نمبر ${esc(s.adm_no || '—')}، تاریخ پیدائش ${esc(fullD(s.dob) || '—')}، اس اسکول میں ${esc(fullD(s.adm_date) || '—')} سے ${esc(fullD(today()))} تک زیر تعلیم رہا/رہی اور ${esc(s.class_name)} کا طالب علم/طالبہ ہے۔ اسکول کے ذمے کوئی واجبات باقی نہیں۔ ہم اس کے روشن مستقبل کے لیے دعاگو ہیں۔`
    : `تصدیق کی جاتی ہے کہ <b>${esc(s.name)}</b> ولد <b>${esc(s.father)}</b>، ${esc(s.class_name)}، رول نمبر ${esc(s.roll ?? '—')}، اس اسکول کا/کی باقاعدہ طالب علم/طالبہ ہے۔ ہمارے علم کے مطابق اس کا اخلاق اور کردار اچھا ہے اور اس نے کسی ناپسندیدہ سرگرمی میں حصہ نہیں لیا۔`;
  return `<div class="noprint">${chips([['char', 'کریکٹر سرٹیفکیٹ'], ['leave', 'اسکول چھوڑنے کا سرٹیفکیٹ']], kind, 'certKind')}</div><div class="noprint grid2"><button class="btn" data-act="print">${icon('print')} پرنٹ / PDF</button><button class="btn o" data-act="stuView" data-id="${s.id}">واپس</button></div>
  ${paperHead(kind === 'leave' ? 'اسکول چھوڑنے کا سرٹیفکیٹ' : 'کریکٹر سرٹیفکیٹ')}<p style="font-size:16px;line-height:2.4;margin:20px 6px">${body}</p><div class="sub" style="text-align:start">تاریخ: ${esc(fullD(today()))}</div><div class="sign"><span>دستخط کلاس ٹیچر</span><span>دستخط و مہر پرنسپل</span></div></div>
  <div class="note noprint">چھاپنے سے پہلے عبارت چیک کر لیں؛ ضرورت ہو تو طالب علم کی معلومات میں تاریخیں درج کریں۔</div>`;
},
});

function reportPaper(s, tn, rows) {
  const got = rows.reduce((a, r) => a + r.marks, 0), tot = rows.reduce((a, r) => a + r.total, 0), pct = tot ? Math.round(got / tot * 100) : 0;
  return `<div class="paper rcard">${logoImg(64, 'display:block;margin:0 auto 6px')}<h2>${esc(school())}</h2><div class="sub">${esc(me.school.address || '')}</div><div class="sub" style="font-size:15px;margin-top:6px"><b>رزلٹ کارڈ — ${esc(tn)}</b></div>
  <table><tr><th>نام</th><td>${esc(s.name)}</td><th>کلاس</th><td>${esc(s.class_name)}</td></tr><tr><th>والد</th><td>${esc(s.father)}</td><th>رول نمبر</th><td>${esc(s.roll ?? '')}</td></tr></table>
  <table><tr><th>مضمون</th><th>کل نمبر</th><th>حاصل</th><th>گریڈ</th></tr>${rows.map(r => `<tr><td>${esc(r.subject)}</td><td>${r.total}</td><td>${r.marks}</td><td>${grade(r.marks / r.total * 100)}</td></tr>`).join('')}
  <tr><th>کل</th><th>${tot}</th><th>${got}</th><th>${grade(pct)}</th></tr></table>
  <table><tr><th>فیصد</th><td>${pct}%</td><th>کلاس پوزیشن</th><td>${s.positions[tn] ?? '—'}</td></tr><tr><th>نتیجہ</th><td colspan="3"><b>${pct >= 50 ? 'پاس' : 'فیل'}</b></td></tr>${s.attendance ? `<tr><th>حاضری (اس مہینے)</th><td colspan="3">${s.attendance.present} / ${s.attendance.total}</td></tr>` : ''}${s.comment ? `<tr><th>ٹیچر کا تبصرہ</th><td colspan="3">${esc(s.comment)}</td></tr>` : ''}</table>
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
  const rows = s.results.filter(r => r.name === tn && r.marks != null), en = msgLang() === 'en';
  const got = rows.reduce((a, r) => a + r.marks, 0), tot = rows.reduce((a, r) => a + r.total, 0), pct = tot ? Math.round(got / tot * 100) : null;
  const t = `${school()}\n${tn} — ${s.name} (${s.class_name})\n` + rows.map(r => `${r.subject}: ${r.marks}/${r.total}`).join('\n')
    + `\n${en ? 'Total' : 'کل'}: ${got}/${tot}${pct != null ? ` (${pct}%)` : ''}\n${en ? 'Class position' : 'کلاس پوزیشن'}: ${s.positions[tn] ?? '—'}${s.comment ? `\n${en ? "Teacher's remarks" : 'ٹیچر کا تبصرہ'}: ${s.comment}` : ''}`;
  return en ? trText(t) : urLines(t);
}
function loginMsg(s, pin) { return msg('parentLogin', { ...s, pin }); }
// ================= newer modules (screens) =================
// Front Desk, Complaints, Tasks, HR, Transport, Library, Stationery POS, Downloads, LMS, Datesheet,
// Events, staff "My desk", teacher home, parent extras and the new dashboard.
Object.assign(IP, {
  front: 'M4 20h16M6 20v-6a6 6 0 0 1 12 0v6M12 8V5M10 5h4',
  tool: 'M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z',
  tasks: 'M9 6h11M9 12h11M9 18h11M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2',
  hr: 'M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM16 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM2 20a6 6 0 0 1 12 0M12 20a6 6 0 0 1 10 0',
  bus: 'M5 17h14V6a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2zM5 11h14M7 20v-3M17 20v-3M8 14h.01M16 14h.01',
  lib: 'M4 4h4v16H4zM10 4h4v16h-4zM16 5l4 1-3 15-4-1z',
  bag: 'M5 8h14l-1 13H6zM9 8V6a3 3 0 0 1 6 0v2',
  down: 'M12 3v12M7 10l5 5 5-5M4 19h16',
  lms: 'M3 5h18v11H3zM8 20h8M12 16v4M10 8l5 2.5-5 2.5z',
  exam: 'M6 3h9l4 4v14H6zM9 12h7M9 16h5M9 8h3',
  desk: 'M3 10h18M5 10v10M19 10v10M8 6h8l1 4H7z',
});
Object.assign(MOD, {
  front: ['فرنٹ ڈیسک', 'front'], complaints: ['شکایات', 'tool'], tasks: ['ٹاسک', 'tasks'], hr: ['HR اور تنخواہ', 'hr'],
  transport: ['ٹرانسپورٹ', 'bus'], library: ['لائبریری', 'lib'], pos: ['اسٹیشنری / یونیفارم', 'bag'], downloads: ['ڈاؤن لوڈ سینٹر', 'down'],
  lms: ['آن لائن سبق (LMS)', 'lms'], exams2: ['ڈیٹ شیٹ اور ایڈمٹ کارڈ', 'exam'], events: ['ایونٹس اور کیلنڈر', 'cal'],
  myDesk: ['میرا ڈیسک', 'desk'], tHome: ['ہوم', 'home'],
  pExam: ['ڈیٹ شیٹ', 'exam'], pLms: ['آن لائن سبق', 'lms'], pDown: ['ڈاؤن لوڈ', 'down'], pComplaint: ['شکایت', 'tool'],
});
// The new modules show in the LAN version first; the online site (school.zahi.pk) gets them after testing.
const NEWMODS = !!LAN || (() => { try { return localStorage.getItem('zs_v6') === '1'; } catch (e) { return false; } })();
if (NEWMODS) {
MENU.admin = ['dash', 'front', 'students', 'att', 'staffAtt', 'marks', 'exams2', 'hw', 'tt', 'lms', 'library', 'fees', 'accounts', 'exp', 'pos', 'hr', 'transport', 'complaints', 'tasks', 'inbox', 'ann', 'events', 'downloads', 'reports', 'teachers', 'classes', 'settings', 'password'];
MENU.teacher = ['tHome', 'att', 'hw', 'marks', 'tt', 'lms', 'exams2', 'library', 'downloads', 'reports', 'inbox', 'ann', 'myDesk', 'password'];
MENU.accountant = ['accHome', 'fees', 'accounts', 'exp', 'pos', 'transport', 'front', 'students', 'myDesk', 'password'];
MENU.parent = ['pHome', 'pHw', 'pResult', 'pFee', 'pTT', 'pExam', 'pLms', 'pDown', 'pLeave', 'pMsg', 'pComplaint', 'password'];
BOTTOM.teacher = ['tHome', 'att', 'hw', 'marks', 'menu']; HOME.teacher = 'tHome';
for (const k of Object.keys(SEC)) delete SEC[k];
Object.assign(SEC, { dash: 'مین', students: 'طلبہ', marks: 'تعلیم', fees: 'مالیات', hr: 'انتظام', reports: 'رپورٹس اور سیٹنگز', tHome: 'مین', att: 'تعلیم', accHome: 'مین', pHome: 'مین', myDesk: 'اکاؤنٹ', password: 'اکاؤنٹ' });
SEC.att = 'تعلیم'; // teacher menu
}
PERM_KEYS.push('front', 'complaints', 'tasks', 'hr', 'transport', 'library', 'pos', 'downloads', 'lms', 'exams2');
Object.assign(PARENT_OF, { admitCards: 'exams2', posReceipt: 'pos' });

// ---------- small helpers ----------
const ST = { open: 'کھلا', follow: 'فالو اپ', progress: 'جاری', done: 'مکمل', pending: 'منتظر', ok: 'منظور', no: 'نامنظور', recovered: 'واپس', issued: 'جاری', returned: 'واپس', paid: 'ادا' };
const stPill = s => `<span class="pill ${['done', 'ok', 'returned', 'recovered', 'paid'].includes(s) ? 'ok' : ['no'].includes(s) ? 'no' : ['open', 'pending', 'issued'].includes(s) ? 'lv' : 'in'}">${esc(ST[s] || s || '—')}</span>`;
const dget = (o, k) => k.startsWith('data.') ? (o.data || {})[k.slice(5)] : o[k];
const tabs = (list, cur, act = 'tab') => `<div class="chips tabs2">${list.map(([v, t]) => `<button class="chip${v === cur ? ' on' : ''}" data-act="${act}" data-v="${v}">${t}</button>`).join('')}</div>`;
const field = (f, r) => {
  const v = r ? dget(r, f.k) ?? '' : (f.d ?? '');
  const n = `name="${f.k}"${f.req ? ' required' : ''}`;
  let inp;
  if (f.t === 'select') inp = `<select ${n}>${f.o.map(([a, b]) => `<option value="${esc(a)}"${String(a) === String(v) ? ' selected' : ''}>${esc(b)}</option>`).join('')}</select>`;
  else if (f.t === 'textarea') inp = `<textarea ${n}${f.ph ? ` placeholder="${esc(f.ph)}"` : ''}>${esc(v)}</textarea>`;
  else if (f.t === 'file') inp = `<input type="file" name="${f.k}"${f.acc ? ` accept="${f.acc}"` : ''}>`;
  else inp = `<input ${n} type="${f.t || 'text'}"${f.t === 'number' ? ' class="num" step="any"' : ''}${f.t === 'tel' ? ' inputmode="tel" class="num"' : ''} value="${esc(v)}"${f.ph ? ` placeholder="${esc(f.ph)}"` : ''}>`;
  return `<label class="f${f.wide ? ' wide' : ''}">${esc(f.l)}${f.req ? ' *' : ''}${inp}</label>`;
};
const recForm = (kind, r, fields, title, extra = '') => `<form id="recF" class="card fgrid" data-kind="${kind}" style="gap:10px"><b style="font-size:15px">${esc(title)}</b>
  ${r ? `<input type="hidden" name="id" value="${r.id}">` : ''}<div class="fg">${fields.map(f => field(f, r)).join('')}</div>${extra}
  <div class="grid2"><button class="btn sm" type="submit">محفوظ کریں</button><button class="btn o sm" type="button" data-act="formClose">بند کریں</button></div></form>`;
const staffOpts = async () => (await GET('/api/teachers').catch(() => [])).map(t => [t.id, t.name]);
const stuOpts = async () => (await GET('/api/students').catch(() => [])).map(s => [s.id, `${s.name} · ${s.class_name} · ${s.roll ?? ''}`]);
const clsOpts = (all = 'تمام کلاسیں') => [['', all], ...classes().map(c => [c.id, c.name])];
const emptyBox = t => `<div class="empty">${esc(t)}</div>`;
const fileToB64 = file => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = no; r.readAsDataURL(file); });
const addBtn = (t = '+ نیا اندراج') => `<button class="btn sm" data-act="formNew" style="max-width:260px">${t}</button>`;
const todayD = () => today();
const thisMonth = () => today().slice(0, 7);
const dayNo = () => +today().slice(8, 10);

// ---------- Front Desk ----------
const VIS_T = [['visitor', 'وزیٹر'], ['enquiry', 'داخلہ انکوائری'], ['call', 'فون کال'], ['postal', 'ڈاک / کورئیر'], ['gatepass', 'گیٹ پاس']];
const VIS_F = [{ k: 'title', l: 'نام', req: 1 }, { k: 'data.type', l: 'قسم', t: 'select', o: VIS_T }, { k: 'data.phone', l: 'فون', t: 'tel' }, { k: 'data.purpose', l: 'مقصد / تفصیل' },
  { k: 'data.class_wanted', l: 'کلاس (انکوائری کے لیے)' }, { k: 'data.follow', l: 'فالو اپ کی تاریخ', t: 'date' }, { k: 'status', l: 'حالت', t: 'select', o: [['open', 'کھلا'], ['follow', 'فالو اپ'], ['done', 'مکمل']] }, { k: 'data.note', l: 'نوٹ', t: 'textarea', wide: 1 }];

Object.assign(V, {
async front() {
  head('فرنٹ ڈیسک', 'وزیٹر، انکوائری، فون کالز، ڈاک');
  const t = P.tab || 'all', q = (P.q || '').trim();
  const list = await GET('/api/rec/visitor' + (q ? '?q=' + encodeURIComponent(q) : '?limit=300'));
  const rows = list.filter(r => t === 'all' || (r.data.type || 'visitor') === t || (t === 'today' && r.date.startsWith(today())));
  const ed = P.form ? (P.form === 'new' ? null : list.find(r => r.id == P.form)) : undefined;
  const cnt = k => list.filter(r => (r.data.type || 'visitor') === k).length;
  return `${ed !== undefined ? recForm('visitor', ed, VIS_F, ed ? 'اندراج بدلیں' : 'نیا وزیٹر / انکوائری', '') : addBtn('+ نیا وزیٹر / انکوائری')}
  <div class="grid4">${stat('آج', list.filter(r => r.date.startsWith(today())).length)}${stat('انکوائریاں', cnt('enquiry'), 'var(--c2)')}${stat('فالو اپ باقی', list.filter(r => r.status === 'follow').length, 'var(--c4)')}${stat('فون کالز', cnt('call'), 'var(--c3)')}</div>
  ${tabs([['all', 'سب'], ['today', 'آج'], ...VIS_T], t)}
  <label class="f">تلاش<input id="q" value="${esc(P.q || '')}" placeholder="نام، فون، مقصد"></label>
  ${rows.map(r => `<div class="row"><span class="t"><b>${esc(r.title)} <span class="note">· ${esc((VIS_T.find(x => x[0] === (r.data.type || 'visitor')) || [])[1] || '')}</span></b>
    <span>${esc(r.data.purpose || '')}${r.data.class_wanted ? ' · ' + esc(r.data.class_wanted) : ''} · <span class="num">${esc(r.date.replace('T', ' '))}</span>${r.data.phone ? ` · <span class="num">${esc(r.data.phone)}</span>` : ''}${r.data.follow ? ` · فالو اپ <span class="num">${fmtD(r.data.follow)}</span>` : ''}</span></span>
    <span class="acts">${stPill(r.status)}${r.data.type === 'enquiry' ? `<button class="chip" data-act="enqAdmit" data-id="${r.id}">داخلہ کریں</button>` : ''}${r.data.phone ? waBtn(r.data.phone, `السلام علیکم ${r.title} صاحب،\n— ${school()}`, 'واٹس ایپ') : ''}<button class="chip" data-act="formEdit" data-id="${r.id}">بدلیں</button></span></div>`).join('') || emptyBox('کوئی اندراج نہیں')}`;
},

// ---------- Complaints ----------
async complaints() {
  head('شکایات', 'والدین اور اسٹاف کی شکایات');
  const t = P.tab || 'open', list = await GET('/api/rec/complaint');
  const rows = list.filter(r => t === 'all' || (t === 'open' ? r.status !== 'done' : r.status === t));
  const F = [{ k: 'title', l: 'عنوان', req: 1 }, { k: 'data.from', l: 'کس کی طرف سے' }, { k: 'data.phone', l: 'فون', t: 'tel' }, { k: 'data.category', l: 'قسم', t: 'select', o: [['', '—'], ['عمارت / مرمت', 'عمارت / مرمت'], ['تعلیم', 'تعلیم'], ['ٹرانسپورٹ', 'ٹرانسپورٹ'], ['فیس', 'فیس'], ['اسٹاف', 'اسٹاف'], ['دیگر', 'دیگر']] }, { k: 'status', l: 'حالت', t: 'select', o: [['open', 'کھلا'], ['progress', 'جاری'], ['done', 'مکمل']] }, { k: 'data.detail', l: 'تفصیل', t: 'textarea', wide: 1 }];
  const ed = P.form ? (P.form === 'new' ? null : list.find(r => r.id == P.form)) : undefined;
  return `${ed !== undefined ? recForm('complaint', ed, F, ed ? 'شکایت بدلیں' : 'نئی شکایت') : addBtn('+ نئی شکایت')}
  ${tabs([['open', 'کھلی'], ['progress', 'جاری'], ['done', 'مکمل'], ['all', 'سب']], t)}
  ${rows.map(r => `<div class="card" style="gap:6px"><div class="li"><b style="font-size:14px">${esc(r.title)}</b>${stPill(r.status)}</div>
    <span class="note">${esc(r.data.from || r.data.student || '')}${r.data.category ? ' · ' + esc(r.data.category) : ''} · <span class="num">${fmtD(r.date)}</span></span>
    ${r.data.detail ? `<span style="font-size:14px">${esc(r.data.detail)}</span>` : ''}${r.data.reply ? `<span class="note">جواب: ${esc(r.data.reply)}</span>` : ''}
    <form class="cmpF" data-id="${r.id}" style="display:flex;gap:6px;flex-wrap:wrap"><input name="note" placeholder="جواب / کارروائی" style="flex:1;min-width:160px">
    <select name="status">${[['progress', 'جاری'], ['done', 'مکمل'], ['open', 'کھلا']].map(([a, b]) => `<option value="${a}">${b}</option>`).join('')}</select><button class="btn sm" type="submit" style="width:auto;padding:0 16px">محفوظ</button>
    ${r.data.phone ? waBtn(r.data.phone, `السلام علیکم،\nآپ کی شکایت "${r.title}" پر کارروائی: ${r.data.reply || ''}\n— ${school()}`, 'واٹس ایپ') : ''}</form></div>`).join('') || emptyBox('کوئی شکایت نہیں')}`;
},

// ---------- Tasks ----------
async tasks() {
  head('ٹاسک', 'کام، ذمہ دار اور تاریخ');
  const t = P.tab || 'open', [list, staff] = await Promise.all([GET('/api/rec/task'), staffOpts()]);
  const who = id => (staff.find(s => s[0] == id) || [, me.user.name])[1];
  const rows = list.filter(r => t === 'all' || (t === 'open' ? r.status !== 'done' : r.status === t)).sort((a, b) => a.date.localeCompare(b.date));
  const F = [{ k: 'title', l: 'کام', req: 1, wide: 1 }, { k: 'ref1', l: 'ذمہ دار', t: 'select', o: [['', 'میں خود (ایڈمن)'], ...staff] }, { k: 'date', l: 'آخری تاریخ', t: 'date', d: today() }, { k: 'status', l: 'حالت', t: 'select', o: [['open', 'کھلا'], ['progress', 'جاری'], ['done', 'مکمل']] }, { k: 'data.note', l: 'تفصیل', t: 'textarea', wide: 1 }];
  const ed = P.form ? (P.form === 'new' ? null : list.find(r => r.id == P.form)) : undefined;
  return `${ed !== undefined ? recForm('task', ed, F, ed ? 'ٹاسک بدلیں' : 'نیا ٹاسک') : addBtn('+ نیا ٹاسک')}
  ${tabs([['open', 'باقی'], ['done', 'مکمل'], ['all', 'سب']], t)}
  ${rows.map(r => `<div class="row"><span class="t"><b>${r.status === 'done' ? '✓ ' : ''}${esc(r.title)}</b><span>${esc(r.ref1 ? who(r.ref1) : 'ایڈمن')} · آخری تاریخ <span class="num">${fmtD(r.date)}</span>${r.date < today() && r.status !== 'done' ? ' · <b style="color:var(--bad)">دیر</b>' : ''}${r.data.note ? ' · ' + esc(r.data.note) : ''}</span></span>
    <span class="acts">${stPill(r.status)}${r.status !== 'done' ? `<button class="chip" data-act="recSt" data-k="task" data-id="${r.id}" data-v="done">مکمل</button>` : ''}<button class="chip" data-act="formEdit" data-id="${r.id}">بدلیں</button></span></div>`).join('') || emptyBox('کوئی ٹاسک نہیں')}`;
},

// ---------- HR & payroll ----------
async hr() {
  const t = P.tab || 'pay', m = P.m || thisMonth();
  head('HR اور تنخواہ', mName(m));
  const top = tabs([['pay', 'تنخواہ شیٹ'], ['leave', 'اسٹاف کی چھٹیاں'], ['adv', 'ایڈوانس']], t);
  if (t === 'leave') {
    const [list, staff] = await Promise.all([GET('/api/rec/sleave'), staffOpts()]);
    const who = id => (staff.find(s => s[0] == id) || [, '—'])[1];
    return top + (list.map(r => `<div class="row"><span class="t"><b>${esc(who(r.ref1))}</b><span><span class="num">${fmtD(r.data.from)} → ${fmtD(r.data.to)}</span> · ${esc(r.data.type || '')} · ${esc(r.data.reason || '')}</span></span>
      <span class="acts">${stPill(r.status)}${r.status === 'pending' ? `<button class="chip" data-act="recSt" data-k="sleave" data-id="${r.id}" data-v="ok">منظور</button><button class="chip" data-act="recSt" data-k="sleave" data-id="${r.id}" data-v="no">نامنظور</button>` : ''}</span></div>`).join('') || emptyBox('کوئی درخواست نہیں'));
  }
  if (t === 'adv') {
    const [list, staff] = await Promise.all([GET('/api/rec/advance'), staffOpts()]);
    const who = id => (staff.find(s => s[0] == id) || [, '—'])[1];
    const F = [{ k: 'ref1', l: 'اسٹاف', t: 'select', o: staff, req: 1 }, { k: 'num', l: 'رقم', t: 'number', req: 1 }, { k: 'date', l: 'تاریخ', t: 'date', d: today() }, { k: 'data.note', l: 'نوٹ' }, { k: 'status', l: 'حالت', t: 'select', o: [['open', 'باقی'], ['recovered', 'واپس']] }];
    const ed = P.form ? (P.form === 'new' ? null : list.find(r => r.id == P.form)) : undefined;
    return top + (ed !== undefined ? recForm('advance', ed, F, 'ایڈوانس') : addBtn('+ نیا ایڈوانس')) + (list.map(r => `<div class="row"><span class="t"><b>${esc(who(r.ref1))} · <span class="num">${rs(r.num)}</span></b><span><span class="num">${fmtD(r.date)}</span> · ${esc(r.data.note || '')}</span></span>
      <span class="acts">${stPill(r.status === 'recovered' ? 'recovered' : 'open')}${r.status !== 'recovered' ? `<button class="chip" data-act="recSt" data-k="advance" data-id="${r.id}" data-v="recovered">واپس ہو گیا</button>` : ''}<button class="chip" data-act="formEdit" data-id="${r.id}">بدلیں</button></span></div>`).join('') || emptyBox('کوئی ایڈوانس نہیں'));
  }
  const d = await GET('/api/hr/payroll?month=' + m);
  const tot = d.staff.reduce((a, s) => a + s.salary, 0), paid = d.staff.reduce((a, s) => a + (s.paid_amount || 0), 0);
  return top + `<div class="chips">${[0, 1, 2].map(k => { const x = new Date(); x.setDate(1); x.setMonth(x.getMonth() - k); const mm = x.toISOString().slice(0, 7); return `<button class="chip${mm === m ? ' on' : ''}" data-act="hrM" data-v="${mm}">${mName(mm)}</button>`; }).join('')}</div>
  <div class="grid4">${stat('اسٹاف', d.staff.length)}${stat('کل تنخواہ', rs(tot))}${stat('ادا ہو چکی', rs(paid), 'var(--good)')}${stat('باقی', rs(tot - paid), 'var(--bad)')}</div>
  <div class="tbl"><div class="tr hd" style="grid-template-columns:2fr 1fr 1fr 1fr 1fr 1.4fr"><span>اسٹاف</span><span>حاضر</span><span>غیر حاضر / چھٹی</span><span>ایڈوانس</span><span>تنخواہ</span><span></span></div>
  ${d.staff.map(s => `<div class="tr" style="grid-template-columns:2fr 1fr 1fr 1fr 1fr 1.4fr"><span><b>${esc(s.name)}</b><br><span class="note">${ROLE_NAME[s.role]}</span></span><span class="num">${s.present}</span><span class="num">${s.absent} / ${s.leave}</span><span class="num">${rs(s.advance)}</span><span class="num">${rs(s.salary)}</span>
    <span class="acts">${s.paid_amount != null ? `<span class="pill ok">ادا ${rs(s.paid_amount)}</span>${waImg(s.phone, 'payslip', { name: s.name, role: ROLE_NAME[s.role], m, salary: s.salary, paid: s.paid_amount, present: s.present, absent: s.absent, leave: s.leave, advance: s.advance, date: s.paid_date }, `${s.name} — ${mName(m)} کی تنخواہ کی سلپ`, 'پے سلپ')}` : `<button class="chip" data-act="hrPay" data-id="${s.id}" data-v="${s.salary}">ادا کریں</button>`}</span></div>`).join('') || emptyBox('کوئی اسٹاف نہیں')}</div>
  <span class="note">تنخواہ ادا کرنے پر اخراجات (کیش بک) میں خود درج ہو جاتی ہے۔ تنخواہ کی رقم "صارفین اور اجازتیں" میں ہر اسٹاف کے ساتھ لکھیں۔</span>`;
},

// ---------- Transport ----------
async transport() {
  const t = P.tab || 'routes', m = P.m || thisMonth();
  head('ٹرانسپورٹ', 'روٹ، گاڑیاں، وین فیس');
  const d = await GET('/api/transport?month=' + m), rt = id => d.routes.find(r => r.id == id);
  const top = tabs([['routes', 'روٹ اور گاڑیاں'], ['students', 'طلبہ'], ['fee', 'وین فیس']], t);
  if (t === 'students') {
    const all = await stuOpts();
    return top + `<form id="trAssign" class="card" style="gap:8px"><b style="font-size:14px">طالب علم کو روٹ پر لگائیں</b><div class="grid2"><label class="f">طالب علم<select name="student_id">${all.map(([a, b]) => `<option value="${a}">${esc(b)}</option>`).join('')}</select></label>
      <label class="f">روٹ<select name="route_id"><option value="">— روٹ سے ہٹائیں —</option>${d.routes.map(r => `<option value="${r.id}">${esc(r.title)}</option>`).join('')}</select></label></div><button class="btn sm" type="submit">محفوظ کریں</button></form>
      ${d.routes.map(r => { const ss = d.students.filter(s => s.route_id == r.id); return `<div class="card" style="gap:4px"><div class="li"><b>${esc(r.title)}</b><span class="note">${esc(r.data.vehicle || '')} · ${ss.length} طلبہ</span></div>${ss.map(s => `<div class="li"><span>${esc(s.name)} <span class="note">· ${esc(s.class_name)}</span></span>${waBtn(s.phone, `السلام علیکم ${s.father} صاحب،\n— ${school()}`)}</div>`).join('') || '<span class="note">کوئی نہیں</span>'}</div>`; }).join('') || emptyBox('پہلے روٹ بنائیں')}`;
  }
  if (t === 'fee') {
    const un = d.students.filter(s => !s.paid), pd = d.students.filter(s => s.paid);
    return top + `<div class="chips">${[0, 1, 2].map(k => { const x = new Date(); x.setDate(1); x.setMonth(x.getMonth() - k); const mm = x.toISOString().slice(0, 7); return `<button class="chip${mm === m ? ' on' : ''}" data-act="hrM" data-v="${mm}">${mName(mm)}</button>`; }).join('')}</div>
    <div class="grid4">${stat('بس پر طلبہ', d.students.length)}${stat('وین فیس ادا', pd.length, 'var(--good)')}${stat('باقی', un.length, 'var(--bad)')}${stat('وصول رقم', rs(pd.reduce((a, s) => a + (s.paid.num || 0), 0)))}</div>
    ${d.students.map(s => { const r = rt(s.route_id) || { data: {} }; return `<div class="row"><span class="t"><b>${esc(s.name)} <span class="note">· ${esc(s.class_name)}</span></b><span>${esc(r.title || '')} · <span class="num">${rs(r.data.fee || 0)}</span> روپے</span></span>
      <span class="acts">${s.paid ? `<span class="pill ok">ادا ${fmtD(s.paid.date)}</span>` : `${waBtn(s.phone, `السلام علیکم ${s.father} صاحب،\n${s.name} کی ${mName(m)} کی وین فیس ${rs(r.data.fee || 0)} روپے باقی ہے۔\n— ${school()}`, 'یاد دہانی')}<button class="chip" data-act="trPay" data-id="${s.id}">وصول</button>`}</span></div>`; }).join('') || emptyBox('کوئی طالب علم کسی روٹ پر نہیں')}`;
  }
  const F = [{ k: 'title', l: 'روٹ کا نام', req: 1 }, { k: 'data.vehicle', l: 'گاڑی (نمبر / نام)' }, { k: 'data.driver', l: 'ڈرائیور' }, { k: 'data.phone', l: 'ڈرائیور کا فون', t: 'tel' }, { k: 'data.fee', l: 'ماہانہ وین فیس', t: 'number' }, { k: 'data.stops', l: 'اسٹاپ (کومہ سے الگ)', wide: 1 }];
  const ed = P.form ? (P.form === 'new' ? null : d.routes.find(r => r.id == P.form)) : undefined;
  return top + (ed !== undefined ? recForm('route', ed, F, ed ? 'روٹ بدلیں' : 'نیا روٹ') : addBtn('+ نیا روٹ'))
    + `<div class="two">${d.routes.map(r => { const n = d.students.filter(s => s.route_id == r.id).length; return `<div class="card" style="gap:4px"><div class="li"><b style="font-size:15px">🚌 ${esc(r.title)}</b><button class="chip" data-act="formEdit" data-id="${r.id}">بدلیں</button></div>
      <span class="note">${esc(r.data.vehicle || '')} · ڈرائیور ${esc(r.data.driver || '—')} <span class="num">${esc(r.data.phone || '')}</span></span><span class="note">اسٹاپ: ${esc(r.data.stops || '—')}</span>
      <div class="li"><span>${n} طلبہ</span><b class="num">${rs(r.data.fee || 0)} روپے / مہینہ</b></div></div>`; }).join('') || emptyBox('ابھی کوئی روٹ نہیں')}</div>`;
},

// ---------- Library ----------
async library() {
  const t = P.tab || 'issued';
  head('لائبریری', 'کتابیں، جاری اور واپسی');
  const top = tabs([['issued', 'جاری کتابیں'], ['books', 'کتابوں کی فہرست'], ['issue', '+ کتاب جاری کریں']], t);
  if (t === 'books') {
    const list = await GET('/api/rec/book'), q = (P.q || '').trim();
    const F = [{ k: 'title', l: 'کتاب کا نام', req: 1 }, { k: 'data.author', l: 'مصنف / پبلشر' }, { k: 'data.code', l: 'نمبر / بارکوڈ' }, { k: 'data.category', l: 'قسم' }, { k: 'num', l: 'کاپیاں', t: 'number', d: 1 }, { k: 'data.shelf', l: 'الماری / ریک' }];
    const ed = P.form ? (P.form === 'new' ? null : list.find(r => r.id == P.form)) : undefined;
    const rows = list.filter(r => !q || (r.title + ' ' + (r.data.code || '') + ' ' + (r.data.author || '')).toLowerCase().includes(q.toLowerCase()));
    return top + (ed !== undefined ? recForm('book', ed, F, ed ? 'کتاب بدلیں' : 'نئی کتاب') : addBtn('+ نئی کتاب')) + `<label class="f">تلاش<input id="q" value="${esc(P.q || '')}" placeholder="نام، نمبر، مصنف"></label>
      ${rows.map(r => `<div class="row"><span class="t"><b>${esc(r.title)}</b><span>${esc(r.data.author || '')} · نمبر <span class="num">${esc(r.data.code || '—')}</span> · ${esc(r.data.shelf || '')}</span></span><span class="acts"><span class="pill in">${r.num} کاپی</span><button class="chip" data-act="formEdit" data-id="${r.id}">بدلیں</button></span></div>`).join('') || emptyBox('کوئی کتاب نہیں')}`;
  }
  if (t === 'issue') {
    const [books, stu] = await Promise.all([GET('/api/rec/book'), stuOpts()]);
    const due = new Date(Date.now() + 14 * 864e5).toISOString().slice(0, 10);
    return top + `<form id="libIssue" class="card" style="gap:10px"><label class="f">کتاب<select name="book_id" required>${books.map(b => `<option value="${b.id}">${esc(b.title)} (${esc(b.data.code || '')})</option>`).join('')}</select></label>
      <label class="f">طالب علم<select name="student_id" required>${stu.map(([a, b]) => `<option value="${a}">${esc(b)}</option>`).join('')}</select></label><label class="f">واپسی کی تاریخ<input type="date" name="due" value="${due}"></label><button class="btn" type="submit">جاری کریں</button></form>`;
  }
  const list = await GET('/api/rec/issue?limit=400'), iss = list.filter(r => r.status === 'issued'), od = iss.filter(r => (r.data.due || '') < today());
  return top + `<div class="grid4">${stat('جاری', iss.length)}${stat('دیر سے', od.length, 'var(--bad)')}${stat('اس مہینے واپس', list.filter(r => r.status === 'returned' && (r.data.returned || '').startsWith(thisMonth())).length, 'var(--good)')}${stat('جرمانہ', rs(list.reduce((a, r) => a + (r.num || 0), 0)))}</div>
    ${iss.sort((a, b) => (a.data.due || '').localeCompare(b.data.due || '')).map(r => { const late = (r.data.due || '') < today(); const days = late ? Math.round((new Date(today()) - new Date(r.data.due)) / 864e5) : 0; return `<div class="row"><span class="t"><b>${esc(r.title)}</b><span>${esc(r.data.student || '')} · جاری <span class="num">${fmtD(r.date)}</span> · واپسی <span class="num">${fmtD(r.data.due)}</span>${late ? ` · <b style="color:var(--bad)">${days} دن دیر</b>` : ''}</span></span>
      <span class="acts">${stPill('issued')}<button class="chip" data-act="libRet" data-id="${r.id}" data-v="${late ? days * 10 : 0}">واپس لیں${late ? ` (جرمانہ ${days * 10})` : ''}</button></span></div>`; }).join('') || emptyBox('کوئی کتاب جاری نہیں')}`;
},

// ---------- Stationery / uniform POS ----------
async pos() {
  const t = P.tab || 'sell';
  head('اسٹیشنری / یونیفارم', 'فروخت، اسٹاک');
  const top = tabs([['sell', 'فروخت کریں'], ['items', 'اشیاء اور اسٹاک'], ['sales', 'فروخت کا ریکارڈ']], t);
  if (t === 'items') {
    const list = await GET('/api/rec/item');
    const F = [{ k: 'title', l: 'چیز کا نام', req: 1 }, { k: 'data.category', l: 'قسم', t: 'select', o: [['یونیفارم', 'یونیفارم'], ['کتابیں', 'کتابیں'], ['اسٹیشنری', 'اسٹیشنری'], ['دیگر', 'دیگر']] }, { k: 'data.price', l: 'قیمتِ فروخت', t: 'number', req: 1 }, { k: 'data.cost', l: 'قیمتِ خرید', t: 'number' }, { k: 'num', l: 'اسٹاک', t: 'number' }, { k: 'data.min', l: 'کم اسٹاک کی حد', t: 'number', d: 5 }];
    const ed = P.form ? (P.form === 'new' ? null : list.find(r => r.id == P.form)) : undefined;
    return top + (ed !== undefined ? recForm('item', ed, F, ed ? 'چیز بدلیں' : 'نئی چیز') : addBtn('+ نئی چیز'))
      + list.map(r => `<div class="row"><span class="t"><b>${esc(r.title)} <span class="note">· ${esc(r.data.category || '')}</span></b><span>فروخت <span class="num">${rs(r.data.price)}</span> · خرید <span class="num">${rs(r.data.cost || 0)}</span></span></span>
      <span class="acts"><span class="pill ${r.num <= (+r.data.min || 5) ? 'no' : 'ok'}">${r.num} اسٹاک</span><button class="chip" data-act="posStock" data-id="${r.id}">+ اسٹاک</button><button class="chip" data-act="formEdit" data-id="${r.id}">بدلیں</button></span></div>`).join('') || emptyBox('ابھی کوئی چیز نہیں — "+ نئی چیز" سے شامل کریں');
  }
  if (t === 'sales') {
    const list = await GET('/api/rec/sale?from=' + thisMonth() + '-01');
    return top + `<div class="grid4">${stat('آج', rs(list.filter(r => r.date === today()).reduce((a, r) => a + r.num, 0)))}${stat('اس مہینے', rs(list.reduce((a, r) => a + r.num, 0)), 'var(--good)')}${stat('بل', list.length)}${stat('منافع (اندازہ)', rs(list.reduce((a, r) => a + (r.data.items || []).reduce((b, x) => b + (x.price - x.cost) * x.qty, 0) - (r.data.discount || 0), 0)))}</div>`
      + list.map(r => `<div class="row"><span class="t"><b>#${r.id} · ${esc(r.title)}</b><span><span class="num">${fmtD(r.date)}</span> · ${(r.data.items || []).map(x => esc(x.name) + ' ×' + x.qty).join('، ')}</span></span><span class="acts"><b class="num">${rs(r.num)}</b><button class="chip" data-act="posRc" data-id="${r.id}">رسید</button></span></div>`).join('') || emptyBox('اس مہینے کوئی فروخت نہیں');
  }
  if (!P.items) P.items = await GET('/api/rec/item');
  if (!P.stu) P.stu = await stuOpts();
  P.cart = P.cart || {};
  const cart = Object.entries(P.cart).filter(([, q]) => q > 0).map(([id, q]) => ({ it: P.items.find(i => i.id == id), q })).filter(x => x.it);
  const sub = cart.reduce((a, x) => a + x.q * (+x.it.data.price || 0), 0);
  const cats = [...new Set(P.items.map(i => i.data.category || 'دیگر'))], cat = P.cat || '';
  return top + `<div class="posw"><div><div class="chips">${[['', 'سب'], ...cats.map(c => [c, c])].map(([v, tt]) => `<button class="chip${v === cat ? ' on' : ''}" data-act="posCat" data-v="${esc(v)}">${esc(tt)}</button>`).join('')}</div>
    <div class="posg">${P.items.filter(i => !cat || (i.data.category || 'دیگر') === cat).map(i => `<button class="posi" data-act="posAdd" data-id="${i.id}"${i.num <= 0 ? ' disabled' : ''}><b>${esc(i.title)}</b><span class="num">${rs(i.data.price)}</span><i>${i.num} اسٹاک</i>${P.cart[i.id] ? `<em>${P.cart[i.id]}</em>` : ''}</button>`).join('') || emptyBox('پہلے "اشیاء اور اسٹاک" میں چیزیں شامل کریں')}</div></div>
    <form id="posF" class="card" style="gap:8px"><b style="font-size:15px">🧾 بل</b>
    ${cart.map(x => `<div class="li"><span>${esc(x.it.title)}</span><span class="acts"><button type="button" class="chip" data-act="posDec" data-id="${x.it.id}">−</button><b class="num">${x.q}</b><button type="button" class="chip" data-act="posAdd" data-id="${x.it.id}">+</button><b class="num" style="min-width:70px;text-align:end">${rs(x.q * x.it.data.price)}</b></span></div>`).join('') || '<span class="note">اوپر سے چیزیں چنیں</span>'}
    <label class="f">طالب علم (اختیاری)<select name="student_id"><option value="">— کاؤنٹر / نامعلوم —</option>${P.stu.map(([a, b]) => `<option value="${a}">${esc(b)}</option>`).join('')}</select></label>
    <div class="grid2"><label class="f">رعایت<input name="discount" type="number" class="num" min="0" value="0"></label><div class="stat" style="padding:6px 0"><span>کل</span><b class="num">${rs(sub)}</b></div></div>
    <button class="btn" type="submit"${cart.length ? '' : ' disabled'}>فروخت کریں اور رسید</button></form></div>`;
},
async posReceipt() {
  const r = await GET('/api/rec/sale/' + P.id); head('فروخت کی رسید', '#' + r.id);
  const s = r.ref2 ? (await GET('/api/students/' + r.ref2).catch(() => null)) : null;
  return `<div class="paper" style="max-width:420px;margin:0 auto"><div style="text-align:center"><b style="font-size:18px">${esc(school())}</b><div class="note">فروخت کی رسید #${r.id} · <span class="num">${fullD(r.date)}</span></div><div>${esc(r.title)}</div></div>
    <div class="tbl" style="margin-top:8px">${(r.data.items || []).map(x => `<div class="li" style="padding:4px 8px"><span>${esc(x.name)} ×${x.qty}</span><b class="num">${rs(x.qty * x.price)}</b></div>`).join('')}
    ${r.data.discount ? `<div class="li" style="padding:4px 8px"><span>رعایت</span><b class="num">−${rs(r.data.discount)}</b></div>` : ''}<div class="li" style="padding:6px 8px"><b>کل</b><b class="num">${rs(r.num)}</b></div></div>
    <div class="note" style="text-align:center;margin-top:8px">Zahi School · Zahi Tech 03018820444</div></div>
    <div class="grid2 noprint">${s ? waImg(s.phone, 'sale', { no: r.id, date: r.date, name: s.name, father: s.father, cls: s.class_name, items: r.data.items, discount: r.data.discount, total: r.num }, `${s.name} — خریداری کی رسید #${r.id}: ${rs(r.num)} روپے\n— ${school()}`, 'رسید واٹس ایپ کریں') : ''}<button class="btn o sm" data-act="print">پرنٹ</button></div>
    <button class="btn o sm noprint" data-go="pos">واپس</button>`;
},

// ---------- Download center ----------
async downloads() {
  head('ڈاؤن لوڈ سینٹر', 'نوٹس، فارم، شیڈول، تصاویر');
  const list = await GET('/api/rec/file'), cl = id => (classes().find(c => c.id == id) || {}).name || 'تمام کلاسیں';
  const canAdd = ['admin', 'teacher'].includes(role());
  const F = [{ k: 'title', l: 'عنوان', req: 1 }, { k: 'ref1', l: 'کلاس', t: 'select', o: clsOpts() }, { k: 'data.note', l: 'تفصیل', wide: 1 }, { k: 'file', l: 'فائل (2 MB تک: PDF، تصویر، Word)', t: 'file' }];
  return `${canAdd ? (P.form ? recForm('file', null, F, 'نئی فائل') : addBtn('+ نئی فائل')) : ''}
  ${list.map(r => `<div class="row"><span class="t"><b>📄 ${esc(r.title)}</b><span>${esc(cl(r.ref1))} · <span class="num">${fmtD(r.date)}</span>${r.data.note ? ' · ' + esc(r.data.note) : ''}${r.data.fname ? ` · <span class="num" dir="ltr">${esc(r.data.fname)}</span>` : ''}</span></span>
    <span class="acts">${r.data.has_file ? `<button class="chip" data-act="fileGet" data-k="file" data-id="${r.id}">ڈاؤن لوڈ</button>` : ''}${role() === 'admin' ? `<button class="chip" data-act="recDel" data-k="file" data-id="${r.id}">${armed === 'rd' + r.id ? 'یقین ہے؟' : 'مٹائیں'}</button>` : ''}</span></div>`).join('') || emptyBox('ابھی کوئی فائل نہیں')}`;
},

// ---------- LMS ----------
async lms() {
  const t = P.tab || 'lessons';
  head('آن لائن سبق (LMS)', 'سبق، نوٹس، ویڈیو لنک، ٹیسٹ');
  const top = tabs([['lessons', 'سبق اور نوٹس'], ['quiz', 'ٹیسٹ (MCQ)']], t), cl = id => (classes().find(c => c.id == id) || {}).name || 'تمام کلاسیں';
  if (t === 'quiz') {
    const [list, att] = await Promise.all([GET('/api/rec/quiz'), GET('/api/rec/attempt').catch(() => [])]);
    if (P.form) {
      const qs = P.qs || (P.qs = [{ q: '', opts: ['', '', '', ''], a: 0 }]);
      return top + `<form id="quizF" class="card" style="gap:10px"><b style="font-size:15px">نیا ٹیسٹ</b><div class="grid2"><label class="f">عنوان *<input name="title" required></label><label class="f">کلاس<select name="ref1">${clsOpts().map(([a, b]) => `<option value="${a}">${esc(b)}</option>`).join('')}</select></label></div><label class="f">مضمون<input name="subject"></label>
        ${qs.map((q, i) => `<div class="card" style="gap:6px;background:var(--soft)"><b>سوال ${i + 1}</b><input data-qi="${i}" data-qk="q" value="${esc(q.q)}" placeholder="سوال لکھیں">
        ${q.opts.map((o, j) => `<label style="display:flex;gap:6px;align-items:center"><input type="radio" name="a${i}" value="${j}"${q.a === j ? ' checked' : ''} style="width:auto;height:auto"><input data-qi="${i}" data-qo="${j}" value="${esc(o)}" placeholder="جواب ${j + 1}"></label>`).join('')}</div>`).join('')}
        <button class="btn o sm" type="button" data-act="quizAddQ">+ اور سوال</button><span class="note">درست جواب کے سامنے والا دائرہ چنیں۔</span>
        <div class="grid2"><button class="btn sm" type="submit">ٹیسٹ محفوظ کریں</button><button class="btn o sm" type="button" data-act="formClose">بند کریں</button></div></form>`;
    }
    return top + addBtn('+ نیا ٹیسٹ') + (list.map(r => { const a = att.filter(x => x.ref1 == r.id); return `<div class="row"><span class="t"><b>🧪 ${esc(r.title)}</b><span>${esc(cl(r.ref1))} · ${esc(r.data.subject || '')} · ${(r.data.questions || []).length} سوال</span></span>
      <span class="acts"><span class="pill in">${a.length} نے حل کیا${a.length ? ' · اوسط ' + Math.round(a.reduce((s, x) => s + x.num, 0) / a.length * 10) / 10 : ''}</span>${role() === 'admin' ? `<button class="chip" data-act="recDel" data-k="quiz" data-id="${r.id}">${armed === 'rd' + r.id ? 'یقین ہے؟' : 'مٹائیں'}</button>` : ''}</span></div>`; }).join('') || emptyBox('ابھی کوئی ٹیسٹ نہیں'));
  }
  const list = await GET('/api/rec/lesson');
  const F = [{ k: 'title', l: 'سبق کا عنوان', req: 1 }, { k: 'ref1', l: 'کلاس', t: 'select', o: clsOpts() }, { k: 'data.subject', l: 'مضمون' }, { k: 'data.type', l: 'قسم', t: 'select', o: [['note', 'نوٹس'], ['video', 'ویڈیو لنک'], ['worksheet', 'ورک شیٹ']] }, { k: 'data.link', l: 'ویڈیو / ویب لنک', ph: 'https://youtube.com/…' }, { k: 'data.body', l: 'سبق / نوٹس', t: 'textarea', wide: 1 }, { k: 'file', l: 'فائل (اختیاری، 2 MB تک)', t: 'file' }];
  const ed = P.form ? (P.form === 'new' ? null : list.find(r => r.id == P.form)) : undefined;
  return top + (ed !== undefined ? recForm('lesson', ed, F, ed ? 'سبق بدلیں' : 'نیا سبق') : addBtn('+ نیا سبق'))
    + `<div class="two">${list.map(r => `<div class="card" style="gap:4px"><div class="li"><b>${{ video: '🎬', worksheet: '📝' }[r.data.type] || '📘'} ${esc(r.title)}</b><button class="chip" data-act="formEdit" data-id="${r.id}">بدلیں</button></div><span class="note">${esc(cl(r.ref1))} · ${esc(r.data.subject || '')} · <span class="num">${fmtD(r.date)}</span></span>
      ${r.data.body ? `<span style="font-size:14px;white-space:pre-wrap">${esc(r.data.body.slice(0, 300))}</span>` : ''}<div class="acts">${r.data.link ? `<a class="chip" href="${esc(r.data.link)}" target="_blank" rel="noopener">لنک کھولیں</a>` : ''}${r.data.has_file ? `<button class="chip" data-act="fileGet" data-k="lesson" data-id="${r.id}">فائل</button>` : ''}</div></div>`).join('') || emptyBox('ابھی کوئی سبق نہیں')}</div>`;
},

// ---------- Datesheet & admit cards ----------
async exams2() {
  head('ڈیٹ شیٹ اور ایڈمٹ کارڈ');
  const list = await GET('/api/rec/exam'), names = [...new Set(list.map(r => r.title))], cur = P.ex || names[0] || '';
  const cl = id => (classes().find(c => c.id == id) || {}).name || 'تمام کلاسیں';
  const F = [{ k: 'title', l: 'امتحان کا نام', req: 1, d: cur || 'سہ ماہی امتحان' }, { k: 'ref1', l: 'کلاس', t: 'select', o: clsOpts() }, { k: 'data.subject', l: 'مضمون', req: 1 }, { k: 'date', l: 'تاریخ', t: 'date', d: today() }, { k: 'data.time', l: 'وقت', ph: '9:00 – 11:00' }, { k: 'data.room', l: 'کمرہ' }];
  const ed = P.form ? (P.form === 'new' ? null : list.find(r => r.id == P.form)) : undefined;
  const rows = list.filter(r => r.title === cur).sort((a, b) => a.date.localeCompare(b.date));
  const byCls = {}; rows.forEach(r => (byCls[r.ref1 || 0] ||= []).push(r));
  return `${ed !== undefined ? recForm('exam', ed, F, ed ? 'پرچہ بدلیں' : 'ڈیٹ شیٹ میں پرچہ شامل کریں') : addBtn('+ پرچہ شامل کریں')}
  ${names.length ? `<div class="chips">${names.map(n => `<button class="chip${n === cur ? ' on' : ''}" data-act="exName" data-v="${esc(n)}">${esc(n)}</button>`).join('')}</div>` : ''}
  ${Object.entries(byCls).map(([c, rr]) => `<div class="card" style="gap:4px"><div class="li"><b>${esc(cl(+c))}</b><span class="acts"><button class="chip" data-act="admit" data-id="${c}">ایڈمٹ کارڈ</button></span></div>
    ${rr.map(r => `<div class="li"><span>${esc(r.data.subject)} <span class="note">· ${esc(r.data.time || '')}${r.data.room ? ' · ' + esc(r.data.room) : ''}</span></span><span class="acts"><b class="num">${fullD(r.date)}</b><button class="chip" data-act="formEdit" data-id="${r.id}">بدلیں</button></span></div>`).join('')}</div>`).join('') || emptyBox('ابھی کوئی ڈیٹ شیٹ نہیں')}`;
},
async admitCards() {
  const c = +P.c, ex = P.ex;
  const [list, stu] = await Promise.all([GET('/api/rec/exam'), GET('/api/students?class_id=' + c)]);
  const rows = list.filter(r => r.title === ex && (!r.ref1 || r.ref1 == c)).sort((a, b) => a.date.localeCompare(b.date));
  head('ایڈمٹ کارڈ', `${ex} · ${clsName(c)}`);
  return `<div class="noprint grid2"><button class="btn sm" data-act="print">پرنٹ</button><button class="btn o sm" data-go="exams2">واپس</button></div>
  ${stu.map(s => `<div class="paper admit"><div class="li"><div>${logoImg(46)}</div><div style="text-align:center;flex:1"><b style="font-size:18px">${esc(school())}</b><div>ایڈمٹ کارڈ — ${esc(ex)}</div></div><div style="width:46px"></div></div>
    <div class="grid2" style="margin:6px 0"><span>نام: <b>${esc(s.name)}</b></span><span>والد: <b>${esc(s.father)}</b></span><span>کلاس: <b>${esc(s.class_name)}</b></span><span>رول نمبر: <b class="num">${s.roll ?? ''}</b></span></div>
    <div class="tbl">${rows.map(r => `<div class="li" style="padding:3px 8px"><span>${esc(r.data.subject)}</span><span class="num">${fullD(r.date)} · ${esc(r.data.time || '')}</span></div>`).join('')}</div>
    <div class="li" style="margin-top:18px"><span class="note">کلاس ٹیچر</span><span class="note">پرنسپل</span></div></div>`).join('') || emptyBox('اس کلاس میں کوئی طالب علم نہیں')}`;
},

// ---------- Events ----------
async events() {
  head('ایونٹس اور کیلنڈر', 'میٹنگ، چھٹیاں، تقریبات');
  const list = await GET('/api/rec/event');
  const F = [{ k: 'title', l: 'عنوان', req: 1 }, { k: 'date', l: 'تاریخ', t: 'date', d: today() }, { k: 'data.type', l: 'قسم', t: 'select', o: [['event', 'تقریب'], ['holiday', 'چھٹی'], ['meeting', 'میٹنگ'], ['exam', 'امتحان']] }, { k: 'data.note', l: 'تفصیل', wide: 1 }];
  const ed = P.form ? (P.form === 'new' ? null : list.find(r => r.id == P.form)) : undefined;
  const up = list.filter(r => r.date >= today()).sort((a, b) => a.date.localeCompare(b.date)), past = list.filter(r => r.date < today());
  const ic = { holiday: '🏖️', meeting: '👨‍👩‍👧', exam: '📝' };
  const li = r => `<div class="row"><span class="t"><b>${ic[r.data.type] || '🎉'} ${esc(r.title)}</b><span><span class="num">${fullD(r.date)}</span>${r.data.note ? ' · ' + esc(r.data.note) : ''}</span></span><span class="acts"><button class="chip" data-act="formEdit" data-id="${r.id}">بدلیں</button></span></div>`;
  return `${ed !== undefined ? recForm('event', ed, F, ed ? 'ایونٹ بدلیں' : 'نیا ایونٹ') : addBtn('+ نیا ایونٹ')}<div class="h2"><span>آنے والے</span></div>${up.map(li).join('') || emptyBox('کوئی نہیں')}${past.length ? `<div class="h2"><span>گزر چکے</span></div>${past.slice(0, 20).map(li).join('')}` : ''}`;
},

// ---------- staff: My desk ----------
async myDesk() {
  head('میرا ڈیسک', me.user.name);
  const [d, tk, cm] = await Promise.all([GET('/api/hr/me'), GET('/api/rec/task'), GET('/api/rec/complaint').catch(() => [])]);
  const t = P.tab || 'tasks';
  const top = `<div class="grid4">${stat('میری حاضری', `${d.att.P || 0}`, 'var(--good)', 'اس مہینے')}${stat('غیر حاضر', d.att.A || 0, 'var(--bad)')}${stat('چھٹیاں', d.att.L || 0)}${stat('تنخواہ', rs(d.salary))}</div>` + tabs([['tasks', 'میرے ٹاسک'], ['leave', 'چھٹی کی درخواست'], ['pay', 'پے سلپ'], ['cmp', 'شکایت']], t);
  if (t === 'leave') return top + `<form id="recF" data-kind="sleave" class="card" style="gap:8px"><div class="grid2"><label class="f">کب سے<input type="date" name="data.from" required value="${today()}"></label><label class="f">کب تک<input type="date" name="data.to" required value="${today()}"></label></div>
    <label class="f">قسم<select name="data.type"><option>بیماری</option><option>ضروری کام</option><option>سالانہ</option><option>دیگر</option></select></label><label class="f">وجہ<textarea name="data.reason" required></textarea></label><button class="btn sm" type="submit">درخواست بھیجیں</button></form>
    ${d.leaves.map(r => `<div class="row"><span class="t"><b class="num">${fmtD(r.data.from)} → ${fmtD(r.data.to)}</b><span>${esc(r.data.type || '')} · ${esc(r.data.reason || '')}</span></span>${stPill(r.status)}</div>`).join('')}`;
  if (t === 'pay') return top + (d.payslips.map(p => `<div class="row"><span class="t"><b>${mName(p.month)}</b><span>ادا <span class="num">${fmtD(p.date)}</span></span></span><span class="acts"><b class="num">${rs(p.amount)}</b>${waImg(me.user.phone, 'payslip', { name: me.user.name, role: ROLE_NAME[role()], m: p.month, salary: d.salary, paid: p.amount, date: p.date }, '', 'سلپ دیکھیں')}</span></div>`).join('') || emptyBox('ابھی کوئی تنخواہ درج نہیں'));
  if (t === 'cmp') return top + `<form id="recF" data-kind="complaint" class="card" style="gap:8px"><label class="f">عنوان *<input name="title" required></label><label class="f">تفصیل<textarea name="data.detail"></textarea></label><input type="hidden" name="data.from" value="${esc(me.user.name)}"><button class="btn sm" type="submit">شکایت بھیجیں</button></form>
    ${cm.map(r => `<div class="row"><span class="t"><b>${esc(r.title)}</b><span>${esc(r.data.reply || '')}</span></span>${stPill(r.status)}</div>`).join('')}`;
  return top + (tk.map(r => `<div class="row"><span class="t"><b>${r.status === 'done' ? '✓ ' : ''}${esc(r.title)}</b><span>آخری تاریخ <span class="num">${fmtD(r.date)}</span>${r.data.note ? ' · ' + esc(r.data.note) : ''}</span></span><span class="acts">${stPill(r.status)}${r.status !== 'done' ? `<button class="chip" data-act="recSt" data-k="task" data-id="${r.id}" data-v="done">مکمل</button>` : ''}</span></div>`).join('') || emptyBox('آپ کے ذمے کوئی ٹاسک نہیں'));
},

// ---------- teacher home ----------
async tHome() {
  const hr = new Date().getHours();
  head(`${hr < 12 ? 'صبح بخیر' : hr < 17 ? 'دوپہر بخیر' : 'شام بخیر'}، ${me.user.name}`, longDate());
  const [d, tk, ev, ann] = await Promise.all([GET('/api/hr/me').catch(() => ({ att: {}, leaves: [] })), GET('/api/rec/task').catch(() => []), GET('/api/rec/event').catch(() => []), GET('/api/announcements').catch(() => [])]);
  const open = tk.filter(r => r.status !== 'done');
  const T = [['att', 'حاضری لگائیں'], ['hw', 'ڈیلی ڈائری'], ['marks', 'نمبر درج کریں'], ['tt', 'ٹائم ٹیبل'], ['lms', 'آن لائن سبق'], ['exams2', 'ڈیٹ شیٹ'], ['library', 'لائبریری'], ['downloads', 'ڈاؤن لوڈ'], ['myDesk', 'چھٹی / پے سلپ'], ['inbox', 'درخواستیں'], ['ann', 'اعلانات'], ['reports', 'رپورٹس']].filter(([k]) => MENU.teacher.includes(k) || k === 'myDesk');
  const pres = d.att.P || 0, tot = (d.att.P || 0) + (d.att.A || 0) + (d.att.L || 0);
  return `<div class="grid4">${stat('میری حاضری', tot ? Math.round(pres / tot * 100) + '%' : '—', 'var(--good)', 'اس مہینے')}${stat('میرے ٹاسک', open.length, 'var(--c2)')}${stat('چھٹی کی درخواستیں', (d.leaves || []).filter(l => l.status === 'pending').length)}${stat('آنے والے ایونٹ', ev.filter(e => e.date >= today()).length, 'var(--c4)')}</div>
  <div class="tiles">${T.map(([k, t]) => `<button class="tile" data-go="${k}">${icon(MOD[k][1])}<span>${t}</span></button>`).join('')}</div>
  <div class="two">${open.length ? `<div class="card" style="gap:4px"><b style="font-size:14px">☑️ میرے ٹاسک</b>${open.slice(0, 5).map(r => `<div class="li"><span>${esc(r.title)}</span><button class="chip" data-act="recSt" data-k="task" data-id="${r.id}" data-v="done">مکمل</button></div>`).join('')}</div>` : ''}
  <div class="card" style="gap:4px"><b style="font-size:14px">📢 اعلانات</b>${(ann || []).slice(0, 4).map(a => `<div class="li"><span>${esc(a.text)}</span><span class="note num">${fmtD(a.date)}</span></div>`).join('') || '<span class="note">کوئی نہیں</span>'}</div>
  <div class="card" style="gap:4px"><b style="font-size:14px">📅 آنے والے</b>${ev.filter(e => e.date >= today()).slice(0, 4).map(e => `<div class="li"><span>${esc(e.title)}</span><span class="num">${fmtD(e.date)}</span></div>`).join('') || '<span class="note">کوئی نہیں</span>'}</div></div>`;
},

// ---------- parent extras ----------
async pExam() {
  head('ڈیٹ شیٹ');
  const list = await GET('/api/rec/exam'), up = list.filter(r => r.date >= today()).sort((a, b) => a.date.localeCompare(b.date));
  return up.map(r => `<div class="row"><span class="t"><b>${esc(r.data.subject)}</b><span>${esc(r.title)} · ${esc(r.data.time || '')}</span></span><b class="num">${fullD(r.date)}</b></div>`).join('') || emptyBox('ابھی کوئی ڈیٹ شیٹ نہیں');
},
async pLms() {
  const t = P.tab || 'lessons';
  head('آن لائن سبق');
  const top = tabs([['lessons', 'سبق اور نوٹس'], ['quiz', 'ٹیسٹ']], t);
  if (t === 'quiz') {
    const list = await GET('/api/rec/quiz');
    if (P.qz) {
      const q = await GET('/api/rec/quiz/' + P.qz);
      return top + `<form id="quizTake" data-id="${q.id}" class="card" style="gap:10px"><b style="font-size:15px">${esc(q.title)}</b>${(q.data.questions || []).map((x, i) => `<div class="card" style="gap:4px;background:var(--soft)"><b>${i + 1}. ${esc(x.q)}</b>${x.opts.map((o, j) => o ? `<label style="display:flex;gap:8px;align-items:center"><input type="radio" name="q${i}" value="${j}" required style="width:auto;height:auto">${esc(o)}</label>` : '').join('')}</div>`).join('')}
        <button class="btn" type="submit">جمع کروائیں</button></form>${P.score ? `<div class="card alert g"><b>نتیجہ: ${P.score}</b></div>` : ''}`;
    }
    return top + (list.map(r => `<button class="row" data-act="qzOpen" data-id="${r.id}"><span class="t"><b>🧪 ${esc(r.title)}</b><span>${esc(r.data.subject || '')} · ${(r.data.questions || []).length} سوال</span></span><span class="chip">حل کریں</span></button>`).join('') || emptyBox('ابھی کوئی ٹیسٹ نہیں'));
  }
  const list = await GET('/api/rec/lesson');
  return top + (list.map(r => `<div class="card" style="gap:4px"><b>${{ video: '🎬', worksheet: '📝' }[r.data.type] || '📘'} ${esc(r.title)}</b><span class="note">${esc(r.data.subject || '')} · <span class="num">${fmtD(r.date)}</span></span>${r.data.body ? `<span style="white-space:pre-wrap">${esc(r.data.body)}</span>` : ''}<div class="acts">${r.data.link ? `<a class="chip" href="${esc(r.data.link)}" target="_blank" rel="noopener">لنک کھولیں</a>` : ''}${r.data.has_file ? `<button class="chip" data-act="fileGet" data-k="lesson" data-id="${r.id}">فائل</button>` : ''}</div></div>`).join('') || emptyBox('ابھی کوئی سبق نہیں'));
},
async pDown() {
  head('ڈاؤن لوڈ');
  const list = await GET('/api/rec/file');
  return list.map(r => `<div class="row"><span class="t"><b>📄 ${esc(r.title)}</b><span>${esc(r.data.note || '')} · <span class="num">${fmtD(r.date)}</span></span></span>${r.data.has_file ? `<button class="chip" data-act="fileGet" data-k="file" data-id="${r.id}">ڈاؤن لوڈ</button>` : ''}</div>`).join('') || emptyBox('ابھی کوئی فائل نہیں');
},
async pComplaint() {
  head('شکایت / تجویز');
  const list = await GET('/api/rec/complaint');
  return `<form id="recF" data-kind="complaint" class="card" style="gap:8px"><label class="f">عنوان *<input name="title" required></label><label class="f">قسم<select name="data.category"><option>تعلیم</option><option>ٹرانسپورٹ</option><option>فیس</option><option>عمارت / صفائی</option><option>دیگر</option></select></label>
  <label class="f">تفصیل<textarea name="data.detail" required></textarea></label><input type="hidden" name="data.from" value="${esc(me.user.name)} (والدین)"><input type="hidden" name="data.phone" value="${esc(me.user.phone)}"><button class="btn sm" type="submit">بھیجیں</button></form>
  ${list.map(r => `<div class="row"><span class="t"><b>${esc(r.title)}</b><span>${r.data.reply ? 'جواب: ' + esc(r.data.reply) : 'جواب کا انتظار'}</span></span>${stPill(r.status)}</div>`).join('')}`;
},
});

// ---------- the new dashboard (top part) ----------
const _dashOld = V.dash;
if (NEWMODS) V.dash = async function () {
  const [d2, old] = await Promise.all([GET('/api/dash2').catch(() => null), _dashOld()]);
  if (!d2) return old;
  const k = (c, big, lab, sub, ic) => `<div class="kpi" style="--k:var(${c})"><span class="ki">${icon(ic)}</span><b class="num">${big}</b><span>${lab}</span><i>${sub}</i></div>`;
  const pct = d2.students.active ? Math.round(d2.att.present / d2.students.active * 100) : 0;
  const cash = d2.cash.slice(-14);
  const mx = Math.max(1, ...cash.map(c => Math.max(c.in, c.out)));
  const cashSvg = cash.length ? `<svg viewBox="0 0 ${cash.length * 30} 120" class="cashc" preserveAspectRatio="none">${cash.map((c, i) => `<rect x="${i * 30 + 4}" y="${110 - c.in / mx * 100}" width="10" height="${c.in / mx * 100}" rx="3" fill="var(--c1)"/><rect x="${i * 30 + 16}" y="${110 - c.out / mx * 100}" width="10" height="${c.out / mx * 100}" rx="3" fill="var(--c4)"/>`).join('')}</svg><div class="li note"><span>● آمدن (فیس + دیگر)</span><span>● خرچ</span></div>` : '<div class="empty">اس مہینے ابھی کوئی لین دین نہیں</div>';
  const quick = [['att', 'حاضری'], ['fees', 'فیس وصول'], ['stuForm', 'نیا داخلہ'], ['front', 'وزیٹر'], ['ann', 'اعلان'], ['marks', 'رزلٹ'], ['pos', 'فروخت'], ['reports', 'رپورٹس']];
  const box = (t, rows) => `<div class="card" style="gap:2px"><b style="font-size:14px">${t}</b>${rows.map(([a, b, c]) => `<div class="li"><span>${a}</span><b class="num"${c ? ` style="color:${c}"` : ''}>${b}</b></div>`).join('')}</div>`;
  const top = `<div class="kpis">${k('--c1', d2.students.active, 'طلبہ', `کل ${d2.students.total}`, 'users')}${k('--c2', d2.staff.n, 'اسٹاف', `اساتذہ ${d2.staff.teachers}`, 'teacher')}${k('--c3', d2.families.n, 'خاندان', `بہن بھائی ${d2.families.siblings}`, 'hr')}${k('--c4', rs(d2.fee.posted), 'اس مہینے فیس', mName(d2.month), 'file')}${k('--c3', rs(d2.fee.received), 'وصول', d2.fee.posted ? Math.round(d2.fee.received / d2.fee.posted * 100) + '%' : '—', 'cash')}${k('--bad', rs(d2.fee.receivable), 'باقی', `${d2.fee.defaulters} نادہندہ`, 'clock')}</div>
  <div class="tiles">${quick.filter(([q]) => MOD[q] || q === 'stuForm').map(([q, t]) => `<button class="tile" data-go="${q}">${icon((MOD[q] || ['', 'users'])[1])}<span>${t}</span></button>`).join('')}</div>
  <div class="dash3"><div class="card"><b style="font-size:14px">آمدن اور خرچ — پچھلے دن</b>${cashSvg}</div>
  <div class="card" style="gap:4px"><b style="font-size:14px">آج</b><div class="li"><span>طلبہ حاضر</span><b class="num" style="color:var(--good)">${d2.att.present} / ${d2.students.active} (${pct}%)</b></div><div class="li"><span>اسٹاف حاضر</span><b class="num">${d2.staffAtt.present} / ${d2.staff.n}</b></div>
    <div class="li"><span>آج کے وزیٹر</span><b class="num">${d2.visitorsToday}</b></div><div class="li"><span>کھلی شکایات</span><b class="num" style="color:var(--bad)">${d2.openComplaints}</b></div><div class="li"><span>آج کی فروخت</span><b class="num">${rs(d2.pos.salesToday)}</b></div></div>
  <div class="card"><b style="font-size:14px">داخلے — مہینہ وار</b>${d2.admissions.length ? bars(d2.admissions, r => mShort(r.m), r => r.n) : '<div class="empty">ابھی ریکارڈ نہیں</div>'}</div></div>
  <div class="dash4">${box('☑️ ٹاسک', d2.tasks.length ? d2.tasks.map(t => [esc(t.title), esc(t.who || 'ایڈمن')]) : [['کوئی باقی نہیں', '✓']])}
  ${box('🚌 ٹرانسپورٹ', [['روٹ', d2.transport.routes], ['بس پر طلبہ', d2.transport.students], ['وین فیس باقی', d2.transport.unpaid, 'var(--bad)']])}
  ${box('📖 لائبریری اور 🛍️ اسٹیشنری', [['جاری کتابیں', d2.library.issued], ['دیر سے', d2.library.overdue, 'var(--bad)'], ...d2.pos.low.slice(0, 2).map(x => ['کم اسٹاک: ' + esc(x.title), x.num, 'var(--bad)'])])}
  ${box('📅 آنے والے', [...d2.events.map(e => [esc(e.title), fmtD(e.date)]), ...d2.exams.map(e => [esc(e.title), fmtD(e.date)]), ...(d2.birthdays.length ? [['🎂 سالگرہ', d2.birthdays.length]] : [])].slice(0, 5).concat(d2.events.length || d2.exams.length || d2.birthdays.length ? [] : [['کوئی نہیں', '']]))}</div>`;
  return top + old;
};
// parent home: tiles to every section on top
const _pHomeOld = V.pHome;
if (NEWMODS) V.pHome = async function () {
  const old = await _pHomeOld();
  const T = [['pHw', 'ڈائری'], ['pResult', 'رزلٹ'], ['pFee', 'فیس'], ['pTT', 'ٹائم ٹیبل'], ['pExam', 'ڈیٹ شیٹ'], ['pLms', 'آن لائن سبق'], ['pDown', 'ڈاؤن لوڈ'], ['pLeave', 'چھٹی'], ['pMsg', 'پیغام'], ['pComplaint', 'شکایت']];
  return `<div class="tiles ptiles">${T.map(([k, t]) => `<button class="tile" data-go="${k}">${icon(MOD[k][1])}<span>${t}</span></button>`).join('')}</div>` + (old || '');
};

// ---------- actions for the new screens ----------
async function recSave(f, v) {
  const kind = f.dataset.kind, body = { data: {} };
  for (const [k, val] of Object.entries(v)) {
    if (val instanceof File) { if (val.size) { if (val.size > 2.2 * 1024 * 1024) throw new Error('فائل 2 MB سے بڑی ہے'); const u = await fileToB64(val); body.data.b64 = u.split(',')[1]; body.data.mime = val.type || 'application/octet-stream'; body.data.fname = val.name; } continue; }
    if (k.startsWith('data.')) body.data[k.slice(5)] = val; else body[k] = val;
  }
  if (kind === 'sleave') body.title = 'چھٹی';
  // keep an existing file / fields when editing without choosing a new one
  if (body.id) { try { const old = await GET(`/api/rec/${kind}/${body.id}`); body.data = { ...old.data, ...body.data }; } catch (e) {} }
  await POST('/api/rec/' + kind, body);
  P.form = null; toast('محفوظ ہو گیا'); render();
}
async function newModAct(a, b) {
  const id = b.dataset.id, v = b.dataset.v;
  switch (a) {
    case 'tab': P = { tab: v }; render(); return true;
    case 'formNew': P.form = 'new'; P.qs = null; render(); return true;
    case 'formEdit': P.form = id; render(); window.scrollTo(0, 0); return true;
    case 'formClose': P.form = null; render(); return true;
    case 'recSt': await POST(`/api/rec/${b.dataset.k}/${id}/status`, { status: v }); toast('محفوظ'); render(); return true;
    case 'recDel': if (armed !== 'rd' + id) { armed = 'rd' + id; render(); return true; } await DEL(`/api/rec/${b.dataset.k}/${id}`); armed = ''; toast('مٹا دیا'); render(); return true;
    case 'hrM': P.m = v; render(); return true;
    case 'hrPay': await POST('/api/salaries/pay', { user_id: +id, amount: +v, month: P.m || thisMonth() }); toast('تنخواہ ادا — کیش بک میں درج'); render(); return true;
    case 'trPay': { const r = await POST('/api/transport/pay', { student_id: +id, month: P.m || thisMonth() }); toast('وین فیس وصول: ' + rs(r.amount)); render(); return true; }
    case 'libRet': { const fine = prompt('جرمانہ (روپے) — نہ ہو تو 0', v || '0'); if (fine === null) return true; await POST('/api/lib/return', { id: +id, fine: +fine || 0 }); toast('کتاب واپس'); render(); return true; }
    case 'posCat': P.cat = v; render(); return true;
    case 'posAdd': { const it = P.items.find(i => i.id == id); if (it && (P.cart[id] || 0) < it.num) P.cart[id] = (P.cart[id] || 0) + 1; else toast('اسٹاک ختم'); render(); return true; }
    case 'posDec': P.cart[id] = Math.max(0, (P.cart[id] || 0) - 1); render(); return true;
    case 'posStock': { const q = prompt('کتنا اسٹاک آیا؟', '10'); if (!q) return true; await POST('/api/pos/stock', { id: +id, qty: +q }); toast('اسٹاک بڑھ گیا'); render(); return true; }
    case 'posRc': go('posReceipt', { id }); return true;
    case 'fileGet': { const r = await GET(`/api/rec/${b.dataset.k}/${id}`); if (!r.data.b64) { toast('فائل نہیں ملی'); return true; } const u = `data:${r.data.mime};base64,${r.data.b64}`;
      if (window.zahiPhone?.saveFile) { await window.zahiPhone.saveFile(r.data.fname || 'file', r.data.b64, r.data.mime); return true; }
      const aa = document.createElement('a'); aa.href = u; aa.download = r.data.fname || 'file'; document.body.appendChild(aa); aa.click(); aa.remove(); return true; }
    case 'quizAddQ': collectQuiz(); P.qs.push({ q: '', opts: ['', '', '', ''], a: 0 }); render(); return true;
    case 'qzOpen': P.qz = id; P.score = null; render(); return true;
    case 'exName': P.ex = v; render(); return true;
    case 'admit': { const ex = P.ex || [...document.querySelectorAll('.chips .chip.on')].map(x => x.textContent)[0]; const list = await GET('/api/rec/exam'); go('admitCards', { c: id, ex: ex || (list[0] || {}).title }); return true; }
    case 'enqAdmit': { const r = (await GET('/api/rec/visitor')).find(x => x.id == id); go('stuForm', { pre: { name: '', father: r ? r.title : '', phone: r ? r.data.phone || '' : '' } }); return true; }
  }
  return false;
}
function collectQuiz() {
  if (!P.qs) return;
  document.querySelectorAll('[data-qi]').forEach(i => { const q = P.qs[+i.dataset.qi]; if (!q) return; if (i.dataset.qk) q.q = i.value; else q.opts[+i.dataset.qo] = i.value; });
  P.qs.forEach((q, i) => { const c = document.querySelector(`[name=a${i}]:checked`); if (c) q.a = +c.value; });
}
async function newModSubmit(f, v) {
  if (f.id === 'recF') { await recSave(f, v); return true; }
  if (f.classList.contains('cmpF')) { await POST(`/api/rec/complaint/${f.dataset.id}/status`, { status: v.status, note: v.note }); toast('محفوظ'); render(); return true; }
  switch (f.id) {
    case 'trAssign': await POST('/api/transport/assign', v); toast('محفوظ'); render(); return true;
    case 'libIssue': await POST('/api/lib/issue', v); toast('کتاب جاری ہو گئی'); P = { tab: 'issued' }; render(); return true;
    case 'posF': { const items = Object.entries(P.cart).filter(([, q]) => q > 0).map(([id, qty]) => ({ id: +id, qty })); const r = await POST('/api/pos/sell', { items, student_id: v.student_id || null, discount: +v.discount || 0 }); P.cart = {}; P.items = null; toast('فروخت ہو گئی: ' + rs(r.total)); go('posReceipt', { id: r.id }); return true; }
    case 'quizF': { collectQuiz(); const qs = P.qs.filter(q => q.q.trim() && q.opts.filter(Boolean).length >= 2); if (!qs.length) throw new Error('کم از کم ایک سوال اور دو جواب لکھیں'); await POST('/api/rec/quiz', { title: v.title, ref1: v.ref1, data: { subject: v.subject, questions: qs } }); P.form = null; P.qs = null; toast('ٹیسٹ محفوظ'); render(); return true; }
    case 'quizTake': { const n = f.querySelectorAll('[name^=q]').length ? Math.max(...[...f.querySelectorAll('[name^=q]')].map(x => +x.name.slice(1))) + 1 : 0; const ans = Array.from({ length: n }, (_, i) => { const c = f.querySelector(`[name=q${i}]:checked`); return c ? +c.value : -1; }); const kk = await kid().catch(() => null); const r = await POST(`/api/quiz/${f.dataset.id}/attempt`, { answers: ans, student_id: kk ? kk.id : null }); P.score = `${r.score} / ${r.total}`; toast('نتیجہ: ' + P.score); render(); return true; }
  }
  return false;
}

const MENU0 = JSON.parse(JSON.stringify(MENU)), BOTTOM0 = JSON.parse(JSON.stringify(BOTTOM)), HOME0 = { ...HOME };
const can = k => role() === 'admin' || (me?.user?.perms ? me.user.perms.includes(k) : false);
async function loadMe() {
  me = await GET('/api/me'); applyColor();
  Object.assign(MENU, JSON.parse(JSON.stringify(MENU0))); Object.assign(BOTTOM, JSON.parse(JSON.stringify(BOTTOM0))); Object.assign(HOME, HOME0);
  const r = role(), pm = me.user.perms;
  if (pm && (r === 'teacher' || r === 'accountant')) { // admin chose this user's modules
    const L = MENU0.admin.filter(k => pm.includes(k));
    const H = r === 'teacher' ? 'tHome' : 'accHome';
    MENU[r] = [H, ...L.filter(k => k !== 'dash'), 'myDesk', 'password']; BOTTOM[r] = [H, ...L.filter(k => k !== 'dash').slice(0, 3), 'menu']; HOME[r] = H;
  }
}
async function busy(b, fn) {
  if (b) b.classList.add('spin');
  try { await fn(); } catch (e) { toast(e.message); } finally { if (b) b.classList.remove('spin'); }
}
function collectTT() { const rows = P.rows.filter(r => r.day == curDay()).sort((a, b) => a.period - b.period); document.querySelectorAll('[data-tt]').forEach(i => { const r = rows[+i.dataset.tt]; if (r) r[i.dataset.k] = i.value; }); }
async function logout() { if (OFF && qGet().length) { toast('پہلے انٹرنیٹ آنے دیں تاکہ آف لائن اندراج آن لائن ہو جائیں، پھر لاگ آؤٹ کریں'); syncNow(); return; } cacheClear(); try { await POST('/api/logout'); } catch (e) {} setToken(null); me = null; S = {}; badges = {}; applyColor(); go('login'); }

document.addEventListener('zlang', () => { render(); offBar(); });
document.addEventListener('click', e => {
  const g = e.target.closest('[data-go]'); if (g) { go(g.dataset.go); return; }
  const b = e.target.closest('[data-act]'); if (!b) return;
  const a = b.dataset.act, id = b.dataset.id, v = b.dataset.v;
  const twoTap = key => { if (armed === key) return true; armed = key; render(); return false; };
  if (!['delStu', 'delAnn', 'delT', 'delCls', 'unpay', 'delExp', 'delInc', 'toggleSchool', 'doRestore'].includes(a)) armed = '';
  busy(b, async () => {
    if (await newModAct(a, b)) return;
    switch (a) {
      case 'retry': render(); break;
      case 'waimg': await sendNotice(id); break;
      case 'theme': themePicker(); break;
      case 'setTheme': try { localStorage.setItem('zth', b.dataset.v); } catch (e) {} applyTheme(); themePicker(); toast('تھیم بدل گئی'); break;
      case 'lanScan': { P.scan = 'تلاش ہو رہی ہے…'; render(); const b2 = await lanScan(n => { P.scan = 'تلاش ہو رہی ہے… ' + n; render(); }); if (b2) { P.scan = ''; await lanConnect(b2); } else { P.scan = 'کمپیوٹر نہیں ملا۔ وائی فائی چیک کریں یا پتا خود لکھیں۔'; render(); } break; }
      case 'install': await doInstall(); break;
      case 'iosClose': document.getElementById('iosInst').hidden = true; break;
      case 'lang': setLang(LANG === 'en' ? 'ur' : 'en'); break;
      case 'logout': await logout(); break;
      case 'theme': { const r = document.documentElement, cur = r.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'); r.dataset.theme = cur === 'dark' ? 'light' : 'dark'; try { localStorage.setItem('zs_theme', r.dataset.theme); } catch (err) {} break; }
      case 'print': window.print(); break;
      case 'cls': if (P.edit) collectTT(); P = { ...P, c: +v, data: null, rows: null, edit: false }; setCls(v); render(); break;
      case 'attFor': setCls(v); go('att'); break;
      case 'tn': P.tn = v; S.tn = v; render(); break;
      case 'subj': P.s = v; S.s = v; render(); break;
      case 'day': if (P.edit) collectTT(); P.day = +v; render(); break;
      case 'kid': S.kid = +v; render(); break;
      case 'fM': P.m = v; render(); break;
      case 'fF': P.f = v; render(); break;
      case 'fC': P.fc = v; S.fc = v; if (v !== 'all') setCls(v); render(); break;
      case 'tab': P.tab = v; render(); break;
      case 'st': P.st = v; render(); break;
      case 'open': P.open = v; render(); break;
      case 'rmLogo': P.logo = ''; render(); break;
      case 'color': P.color = v; document.documentElement.style.setProperty('--acc', v); document.querySelectorAll('.sw').forEach(x => x.classList.toggle('on', x.dataset.v === v)); break;
      case 'newStu': go('stuForm'); break;
      case 'editStu': go('stuForm', { id }); break;
      case 'stuView': go('stuView', { id }); break;
      case 'openPrint': go(v, { tn: S.tn }); break;
      case 'resetPin': { const pin = v === 'adm' ? '' : (document.getElementById('pinIn')?.value || '').trim(); if (v !== 'adm' && !/^\d{4,12}$/.test(pin)) { toast('PIN صرف ہندسے، 4 سے 12 تک'); break; } const r = await POST(`/api/students/${id}/pin`, { pin }); P.pin = r.pin; P.sib = false; toast('نیا PIN لگ گیا'); render(); break; }
      case 'delStu': if (twoTap('ds')) { await DEL('/api/students/' + id); toast('طالب علم خارج'); go('students'); } break;
      case 'backupNow': if (DESK) await dailyBackup(true); else if (window.zahiPhone?.saveText) { const r = await fetchRetry('/api/backup', { headers: { authorization: 'Bearer ' + token } }, 2); toast('محفوظ: ' + await window.zahiPhone.saveText(`school-${me.school.id}-${today()}.json`, await r.text())); } else { const r = await fetchRetry('/api/backup', { headers: { authorization: 'Bearer ' + token } }, 2); const a = document.createElement('a'); a.href = URL.createObjectURL(await r.blob()); a.download = `${me.school.slug || 'school-' + me.school.id}-${today()}.json`; a.click(); toast('بیک اپ فائل ڈاؤن لوڈ ہو گئی'); } break;
      case 'doRestore': if (twoTap('rs')) { armed = ''; await restoreRun(); } break;
      case 'clrProbs': ls.set('zqp', []); offBar(); go(HOME[role()]); break;
      case 'pay': await POST('/api/fees/pay', { student_id: +id, month: P.m || me.months[0] }); toast('فیس وصول'); render(); break;
      case 'receipt': { const m = P.m || me.months[0]; const d = await GET('/api/fees?month=' + m); go('receipt', { s: d.students.find(x => x.id == id), m }); break; }
      case 'unpay': if (twoTap('up' + id)) { await POST('/api/fees/unpay', { student_id: +id, month: P.m || me.months[0] }); armed = ''; toast('وصولی واپس'); render(); } break;
      case 'delAnn': if (twoTap('da' + id)) { await DEL('/api/announcements/' + id); armed = ''; toast('اعلان مٹا دیا'); render(); } break;
      case 'delT': if (twoTap('dt' + id)) { await DEL('/api/teachers/' + id); armed = ''; toast('ٹیچر ہٹا دیا'); render(); } break;
      case 'delCls': if (twoTap('dc' + id)) { await DEL('/api/classes/' + id); armed = ''; await loadMe(); toast('کلاس مٹا دی'); render(); } break;
      case 'editRec': P[v] = id ? +id : null; render(); scrollTo(0, 0); break;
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
      case 'tEdit': P.ed = id ? +id : null; P.pass = null; render(); scrollTo(0, 0); break;
      case 'tPass': { const r = await POST(`/api/teachers/${id}/password`); P.pass = r.password; P.tphone = b.dataset.p; P.tname = b.dataset.n; toast('نیا پاس ورڈ بن گیا'); render(); break; }
      case 'acTab': P.tab = v; render(); break;
      case 'rpTab': P.tab = v; render(); break;
      case 'delInc': if (twoTap('di' + id)) { await DEL('/api/incomes/' + id); armed = ''; toast('مٹا دیا'); render(); } break;
      case 'paySal': await POST('/api/salaries/pay', { user_id: +id, month: P.m || me.months[0], amount: +($('#sal_' + id)?.value || 0) || undefined }); toast('تنخواہ ادا — اخراجات میں درج'); render(); break;
      case 'unpaySal': await DEL('/api/expenses/' + id); toast('تنخواہ کی ادائیگی واپس'); render(); break;
      case 'year': P.y = v; render(); break;
      case 'toggleSchool': if (twoTap('ts' + id)) { await POST('/api/super/schools/' + id, { active: v === '1' }); armed = ''; toast(v === '1' ? 'اسکول کھول دیا' : 'اسکول بند کر دیا'); render(); } break;
      case 'superEdit': go('superEdit', { id: +id }); break;
      case 'scColor': P.scColor = v; document.querySelectorAll('.sw').forEach(x => x.classList.toggle('on', x.dataset.v === v)); break;
      case 'adminPass': { const r = await POST(`/api/super/schools/${id}/admin-password`); P.box = `ایڈمن ${r.phone} کا نیا پاس ورڈ: <span class="pin">${esc(r.password)}</span>`; render(); break; }
      case 'openCert': go('cert', { kind: v }); break;
      case 'certKind': P.kind = v; render(); break;
      case 'printList': go(v, { c: curCls(), m: P.m || me.months[0] }); break;
      case 'search': S.c = S.c || classes()[0]?.id; go('students'); setTimeout(() => $('#q')?.focus(), 400); break;
      case 'copyRes': { const k = await kid(); try { await navigator.clipboard.writeText(resultText(k, P.tn || TESTS[0])); toast('رزلٹ کاپی ہو گیا'); } catch (err) { toast('کاپی نہیں ہو سکا'); } break; }
    }
  });
});
document.addEventListener('change', async e => {
  if (e.target.id === 'attDate') { P.date = e.target.value; P.data = null; render(); }
  if (e.target.id === 'acDate') { P.date = e.target.value; render(); }
  if (e.target.id === 'tRole') { const d = DEF_PERMS[e.target.value]; e.target.form.querySelectorAll('[name=perm]').forEach(x => { x.checked = d.includes(x.value); }); return; }
  if (e.target.id === 'restoreIn' && e.target.files[0]) {
    try {
      const b = JSON.parse(await e.target.files[0].text());
      if (b.app !== 'Zahi School' || !b.tables || !b.school) throw new Error();
      if (b.school.id !== me.school.id) { P.rs = 'یہ بیک اپ کسی اور اسکول (' + esc(b.school.name) + ') کا ہے — اپنے اسکول کی فائل چنیں۔'; P.rsData = null; render(); return; }
      P.rsData = b; const n = k => (b.tables[k] || []).length;
      P.rs = `فائل: <b>${esc(e.target.files[0].name)}</b><br>تاریخ: ${esc(new Date(b.exported_at).toLocaleString('ur-PK'))}<br>${n('students')} طلبہ، ${n('classes')} کلاسیں، ${n('fees')} فیس، ${n('attendance')} حاضری<br><b>دھیان دیں:</b> اسکول کا موجودہ ڈیٹا ہٹ کر اس فائل والا آ جائے گا۔ اس سے پہلے موجودہ ڈیٹا کا بیک اپ خود بن جائے گا۔ انٹرنیٹ چلتا رہنا چاہیے۔`;
      render();
    } catch (err) { P.rs = 'یہ Zahi School کی بیک اپ فائل نہیں ہے۔'; P.rsData = null; render(); }
  }
  if (e.target.id === 'logoIn' && e.target.files[0]) { try { P.logo = await shrinkImage(e.target.files[0]); render(); toast('لوگو لگ گیا — "محفوظ کریں" دبائیں'); } catch (err) { toast('یہ تصویر نہیں کھل سکی'); } }
});
document.addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target, v = Object.fromEntries(new FormData(f)), btn = f.querySelector('[type=submit]');
  if (f.classList.contains('slugf')) v.slug = v.slug || '';
  busy(btn, async () => {
    if (await newModSubmit(f, v)) return;
    if (f.classList.contains('rpf')) { await POST(`/api/messages/${f.dataset.id}/reply`, v); toast('جواب بھیج دیا'); await refreshBadges(); render(); return; }
    if (f.classList.contains('salf')) { await POST('/api/teachers/' + f.dataset.id, v); toast('تنخواہ محفوظ'); return; }
    switch (f.id) {
      case 'ssf': await POST('/api/setup-super', v); toast('سپر ایڈمن بن گیا — اب لاگ ان کریں'); go('login'); break;
      case 'scf': await POST('/api/super/schools', v); toast('نیا اسکول بن گیا'); P.box = `اسکول بن گیا۔ ایڈمن لاگ ان: ${esc(v.phone)} / ${esc(v.password)}${v.slug ? ` · لنک: ${esc(v.slug)}.zahi.pk (Cloudflare میں جوڑنا ہوگا)` : ' · لنک: school.zahi.pk'}`; render(); break;
      case 'sef': {
        await POST('/api/super/schools/' + f.dataset.id, { name: v.name, phone: v.phone, address: v.address, msg_lang: v.msg_lang, color: P.scColor || P.sc.color, ...(P.logo !== undefined ? { logo: P.logo } : {}) });
        await POST('/api/super/schools/' + f.dataset.id, { slug: v.slug || '' });
        toast('اسکول کی سیٹنگز محفوظ'); go('superHome'); break;
      }
      case 'sapf': { const r = await POST(`/api/super/schools/${f.dataset.id}/admin-password`, { password: v.password }); P.box = `ایڈمن ${esc(r.phone)} کا نیا پاس ورڈ: <span class="pin">${esc(r.password)}</span>`; render(); break; }
      case 'slugf': await POST('/api/super/schools/' + f.dataset.id, { slug: v.slug }); toast('لنک محفوظ'); render(); break;
      case 'incf': await POST('/api/incomes', { ...v, id: f.dataset.id ? +f.dataset.id : undefined }); toast(f.dataset.id ? 'محفوظ ہو گیا' : 'آمدنی درج ہو گئی'); P.ie = null; render(); break;
      case 'lf': { const r = await POST('/api/login', v); setToken(r.token); if (OFF) cacheClear(); await loadMe(); dailyBackup(); warmCache(); S = {}; go(HOME[role()]); refreshBadges(); break; }
      case 'cnf': await lanConnect(lanUrl(v.addr)); break;
      case 'suf': await POST('/api/setup', v); toast('اسکول بن گیا — اب لاگ ان کریں'); go('login'); break;
      case 'stf': { const r = await POST('/api/students', { ...v, id: P.id ? +P.id : undefined, class_id: +v.class_id }); toast('محفوظ ہو گیا'); setCls(v.class_id); go('stuView', { id: r.id, pin: r.pin, sib: r.sibling }); break; }
      case 'cmf': await POST(`/api/students/${P.id}/comment`, v); toast('تبصرہ محفوظ'); break;
      case 'anf': await POST('/api/announcements', { text: v.text, class_id: v.class_id ? +v.class_id : null }); toast('اعلان بھیج دیا'); render(); break;
      case 'hwf': await POST('/api/homework', { ...v, class_id: curCls() }); toast('ہوم ورک بھیج دیا'); render(); break;
      case 'tf': { const r = await POST('/api/teachers', { ...v, perms: [...f.querySelectorAll('[name=perm]:checked')].map(x => x.value) }); P.pass = r.password; P.tphone = v.phone; P.tname = v.name; toast('صارف بن گیا'); render(); break; }
      case 'tef': { await POST('/api/teachers/' + f.dataset.id, { ...v, perms: [...f.querySelectorAll('[name=perm]:checked')].map(x => x.value) }); if (v.password) { const r = await POST(`/api/teachers/${f.dataset.id}/password`, { password: v.password }); P.pass = r.password; P.tphone = v.phone; P.tname = v.name; } P.ed = null; toast('محفوظ ہو گیا'); render(); break; }
      case 'clf': { const r = await POST('/api/classes', { ...v, id: f.dataset.id ? +f.dataset.id : undefined }); await loadMe(); S.c = r.id; toast(f.dataset.id ? 'نام بدل گیا' : 'کلاس شامل'); P.ce = null; render(); break; }
      case 'prf': { if (armed !== 'pr') { armed = 'pr'; btn.textContent = 'یقین ہے؟ دوبارہ دبائیں'; return; } armed = ''; const r = await POST('/api/promote', { from: +v.from, to: +v.to }); toast(`${r.moved} طلبہ آگے بھیج دیے`); render(); break; }
      case 'sf': await POST('/api/school', { ...v, color: P.color || me.school.color, ...(P.logo !== undefined ? { logo: P.logo } : {}) }); await loadMe(); P.logo = undefined; toast('محفوظ'); render(); break;
      case 'pwf': await POST('/api/password', v); toast('پاس ورڈ بدل گیا'); go(HOME[role()]); break;
      case 'exf': await POST('/api/expenses', { ...v, id: f.dataset.id ? +f.dataset.id : undefined }); toast(f.dataset.id ? 'محفوظ ہو گیا' : 'خرچ درج ہو گیا'); P.ee = null; render(); break;
      case 'lvf': { const k = await kid(); await POST('/api/leaves', { ...v, student_id: k.id }); toast('درخواست بھیج دی'); render(); break; }
      case 'msf': { const k = await kid(); await POST('/api/messages', { ...v, student_id: k.id }); toast('پیغام بھیج دیا'); render(); break; }
    }
  });
});

// ---- Install as an app (home-screen icon) ----
// Android/Chrome: the browser's own install prompt. iPhone/iPad: Apple allows no button, so we show the 2 steps.
let instEvt = null;
const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const canInstall = () => !DESK && !isStandalone() && (!!instEvt || isIOS);
function instUI() { const b = document.getElementById('inBtn'); if (b) b.hidden = !canInstall(); document.querySelectorAll('.instCard').forEach(c => { c.hidden = !canInstall(); }); }
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); instEvt = e; instUI(); });
window.addEventListener('appinstalled', () => { instEvt = null; instUI(); toast('ایپ انسٹال ہو گئی — ہوم اسکرین پر Zahi School کا آئیکن دیکھیں'); });
async function doInstall() {
  if (instEvt) { instEvt.prompt(); const r = await instEvt.userChoice; if (r.outcome === 'accepted') instEvt = null; instUI(); return; }
  if (isIOS) {
    let m = document.getElementById('iosInst');
    if (!m) {
      m = document.createElement('div'); m.id = 'iosInst'; m.className = 'modal';
      m.innerHTML = `<div class="card" style="gap:10px;max-width:380px"><b style="font-size:16px">آئی فون پر ایپ انسٹال کریں</b>
      <div>1۔ نیچے Safari میں <b>Share</b> کا نشان دبائیں <span style="font-size:20px">⬆︎</span> (چوکور ڈبہ جس سے تیر اوپر نکل رہا ہے)</div>
      <div>2۔ نیچے سکرول کر کے <b>Add to Home Screen</b> دبائیں</div><div>3۔ اوپر <b>Add</b> دبائیں — ہوم اسکرین پر Zahi School کا آئیکن بن جائے گا</div>
      <span class="note">یہ صرف Safari میں ہوتا ہے۔ اگر Chrome میں کھولا ہے تو لنک Safari میں کھولیں۔</span><button class="btn sm" data-act="iosClose">ٹھیک ہے</button></div>`;
      document.body.appendChild(m);
    }
    m.hidden = false;
  }
}
if (!LAN && 'serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').then(r => r.update()).catch(() => {});
// Always run the newest version: if the server has a newer one, drop old saved app files and reload once.
(async () => {
  try {
    if (LAN) return;
    const r = await fetch('/version.json?t=' + Date.now(), { cache: 'no-store' }); const v = (await r.json()).v;
    if (v && v !== APP_VERSION && sessionStorage.getItem('zv') !== v) {
      sessionStorage.setItem('zv', v);
      if (window.caches) for (const k of await caches.keys()) await caches.delete(k);
      if (navigator.serviceWorker) for (const g of await navigator.serviceWorker.getRegistrations()) await g.unregister();
      location.reload();
    }
  } catch (e) {}
})();
(async () => {
  if (THEMED) { applyTheme(); const tb = document.getElementById('thBtn'); if (tb) tb.hidden = false; }
  if (LANPHONE && !BASE()) { view = 'connect'; render(); return; }
  if (LAN && !LANPHONE) { try { LANINFO = await (await fetch('/api/lan/info')).json(); } catch (e) {} }
  try { brand = await GET('/api/brand'); applyColor(); if (LANPHONE && brand) ls.set('zbrand', brand); } catch (e) { if (LANPHONE) brand = ls.get('zbrand', null); }
  if (token) { try { await loadMe(); view = HOME[role()]; refreshBadges(); dailyBackup(); warmCache(); } catch (e) { if (!e.net) { setToken(null); me = null; } } }
  if (OFF) { offBar(); if (qGet().length) syncNow(); }
  render();
})();
}
