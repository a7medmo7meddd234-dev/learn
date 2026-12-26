/* =====================================================================
   app-core.js — النواة: الإعدادات، الحالة، الدوال المساعدة، المصادقة،
   المحفظة، قاعة المذاكرة، الملاحظات، التقييمات، الإشعارات، وحماية الفيديو
   ===================================================================== */

// ==================== 1. إعدادات المنصة والتواصل ====================
const DEFAULT_SETTINGS = {
  site_name: 'أكاديمية التميز',
  whatsapp_number: '201000000000',
  telegram_url: 'https://t.me',
  pay_number: '',
  hero_title: 'افهم العربي صح وحقق الدرجة النهائية!',
  hero_subtitle: 'شرح مبسط، امتحانات بمؤقت، محفظة وأكواد شحن، ومتابعة لولي الأمر. كل ده في مكان واحد.',
  teacher_image: ''
};

let SITE_NAME = DEFAULT_SETTINGS.site_name;
let WHATSAPP_NUMBER = DEFAULT_SETTINGS.whatsapp_number;
let TELEGRAM_URL = DEFAULT_SETTINGS.telegram_url;
let PAY_NUMBER = DEFAULT_SETTINGS.pay_number;
let WHATSAPP_LINK = `https://wa.me/${WHATSAPP_NUMBER}`;
let HERO_TITLE = DEFAULT_SETTINGS.hero_title;
let HERO_SUBTITLE = DEFAULT_SETTINGS.hero_subtitle;
let TEACHER_IMAGE = DEFAULT_SETTINGS.teacher_image;

function applySettings(s) {
  const cfg = { ...DEFAULT_SETTINGS, ...(s || {}) };
  SITE_NAME = String(cfg.site_name || '').trim() || DEFAULT_SETTINGS.site_name;
  WHATSAPP_NUMBER = String(cfg.whatsapp_number || '').replace(/\D/g, '') || DEFAULT_SETTINGS.whatsapp_number;
  TELEGRAM_URL = String(cfg.telegram_url || '').trim() || DEFAULT_SETTINGS.telegram_url;
  PAY_NUMBER = String(cfg.pay_number ?? '').trim();
  WHATSAPP_LINK = `https://wa.me/${WHATSAPP_NUMBER}`;
  HERO_TITLE = String(cfg.hero_title || '').trim() || DEFAULT_SETTINGS.hero_title;
  HERO_SUBTITLE = String(cfg.hero_subtitle || '').trim() || DEFAULT_SETTINGS.hero_subtitle;
  TEACHER_IMAGE = String(cfg.teacher_image || '').trim();
  state.settings = {
    site_name: SITE_NAME,
    whatsapp_number: WHATSAPP_NUMBER,
    telegram_url: TELEGRAM_URL,
    pay_number: PAY_NUMBER,
    hero_title: HERO_TITLE,
    hero_subtitle: HERO_SUBTITLE,
    teacher_image: TEACHER_IMAGE
  };
  document.title = `${SITE_NAME} | تعلم اللغة العربية`;
  const og = document.querySelector('meta[property="og:title"]');
  if (og) og.setAttribute('content', SITE_NAME);
  const tg = document.querySelector('a.tg');
  if (tg) tg.href = TELEGRAM_URL;
}

// ==================== 2. الثوابت وحالة التطبيق ====================
const $ = q => document.querySelector(q);
const q$ = s => document.querySelectorAll(s);
const H = () => location.hash.slice(2).split('/');
const N = n => Number(n || 0).toLocaleString('en-US');
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const AL = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const PH = /^01[0125][0-9]{8}$/;
const PASS = 50;
const MAXV = 3;
const EXAM_MIN = 10;

let state = {
  user: null,
  settings: { ...DEFAULT_SETTINGS },
  courses: [],
  lessons: {},
  enrollments: [],
  progress: {},
  transactions: [],
  results: [],
  notes: [],
  notifications: [],
  tickets: [],
  ticketMsgs: {},
  leaderboard: [],
  drafts: {},
  examStart: {},
  examQs: {},
  curMedia: null,
  adminData: { students: [], vouchers: [], essays: [], tickets: [], coupons: [], audit: [], finStats: null }
};

let notifCount = 0;
let revCache = {};
let revStars = 5;
let pl = { t: 0, i: null, lid: null, lastSave: 0 };
let CTAB = 'pdf';
let noteCache = {};
let autoTried = {};
let MC = {};
let CQ = 0;
let SQ = '';

// ==================== 3. دوال مساعدة عامة ====================
const SB = () => MT.sb;
const me = () => state.user;
const toast = m => {
  const t = $('#toast');
  if (!t) return;
  t.textContent = m;
  t.classList.add('show');
  clearTimeout(toast.i);
  toast.i = setTimeout(() => t.classList.remove('show'), 3200);
};
function confetti() {
  for (let i = 0; i < 70; i++) {
    const s = document.createElement('i');
    s.className = 'cf';
    s.style.cssText = `left:${Math.random() * 100}vw;background:hsl(${Math.random() * 360},80%,60%);animation-duration:${1.6 + Math.random() * 1.6}s;animation-delay:${Math.random() * .4}s`;
    document.body.appendChild(s);
    setTimeout(() => s.remove(), 3800);
  }
}
const av = (n, h) => `<div class="av" style="background:linear-gradient(135deg,hsl(${h},65%,40%),hsl(${h + 40},70%,58%))">${(n || 'ط')[0]}</div>`;
const allLessons = () => Object.values(state.lessons).flat();
const best = lid => Math.max(0, ...state.results.filter(r => r.lesson_id === lid && r.status === 'graded').map(r => Number(r.score) || 0));
const enrolled = cid => state.enrollments.some(e => e.course_id === cid);
const waLink = (p, t) => {
  let n = String(p || '').replace(/\D/g, '');
  if (n.startsWith('0')) n = '20' + n.slice(1);
  return `https://wa.me/${n}?text=${encodeURIComponent(t || '')}`;
};
const theme = () => {
  const d = document.documentElement;
  d.dataset.t = d.dataset.t === 'd' ? '' : 'd';
  localStorage.th = d.dataset.t;
};
function dl(t, n) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([t], { type: 'text/csv;charset=utf-8' }));
  a.download = n;
  a.click();
}
const ytid = u => {
  const m = String(u || '').match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#\s]*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})/);
  return m ? m[1] : '';
};
const opts = (a, sel) => '<option value="">اختار…</option>' + a.map(x => `<option value="${x.id}" ${x.id === sel ? 'selected' : ''}>${esc(x.title)}</option>`).join('');
const bad = r => r.error?.message || (r.data?.ok === false ? r.data.msg : '');
const alertM = (t, m) => modal({ t, m, y: 'تمام' });
const thread = id => (state.ticketMsgs[id] || []).map(m => `<div class="msg ${m.sender_role === 'admin' ? 'a' : ''}">${m.sender_role === 'admin' ? 'الدعم' : 'الطالب'}: ${esc(m.body)}</div>`).join('');
const msgs = list => Promise.all((list || []).map(async t => {
  const r = await MT.ticketMessages(t.id);
  if (r.ok) state.ticketMsgs[t.id] = r.data;
}));

// ==================== 4. شروط فتح المحاضرات والمزامنة ====================
function unlock(l) {
  if (!l) return { ok: 0, why: 'المحاضرة غير موجودة' };
  if (state.user?.role === 'admin' || l.is_free_preview) return { ok: 1 };
  if (!enrolled(l.course_id)) return { ok: 0, why: 'اشترك في الكورس أولاً لفتح هذه المحاضرة' };
  if (l.pre_lesson_id) {
    const need = Number(l.min_score || PASS);
    const prevScore = best(l.pre_lesson_id);
    if (prevScore < need) {
      const prev = allLessons().find(x => x.id === l.pre_lesson_id);
      return { ok: 0, why: `يجب الحصول على ${need}% على الأقل في امتحان «${prev?.title || 'المحاضرة السابقة'}» لفتح هذه المحاضرة` };
    }
  }
  return { ok: 1 };
}

async function fetchSettings() {
  const r = await MT.sb.from('settings').select('*').eq('id', 1).maybeSingle();
  if (!r.error && r.data) applySettings(r.data);
  else applySettings(state.settings);
  return r;
}

async function syncAll(silent = false) {
  const [, cRes, lbRes] = await Promise.all([fetchSettings(), MT.courses(), MT.leaderboard(10)]);
  if (cRes.ok) state.courses = cRes.data || [];
  if (lbRes.ok) state.leaderboard = lbRes.data || [];
  await Promise.all(state.courses.map(async c => {
    const lRes = await MT.lessons(c.id);
    if (lRes.ok) state.lessons[c.id] = lRes.data || [];
  }));
  if (state.user) {
    const [uRes, eRes, pRes, rRes, tRes, txRes] = await Promise.all([
      MT.me(), MT.myEnrollments(), MT.myProgress(), MT.myResults(), MT.myTickets(), MT.myTransactions()
    ]);
    if (uRes.ok) state.user = uRes.data;
    if (eRes.ok) state.enrollments = eRes.data || [];
    if (pRes.ok) { state.progress = {}; (pRes.data || []).forEach(p => state.progress[p.lesson_id] = p); }
    if (rRes.ok) state.results = rRes.data || [];
    if (tRes.ok) state.tickets = tRes.data || [];
    if (txRes.ok) state.transactions = txRes.data || [];
    await Promise.all([msgs(state.tickets), refreshNotifications()]);
  }
  if (!silent) render();
}

// ==================== 5. النوافذ المنبثقة، الفلاتر، الكروت، والفوتر ====================
const LG = '<i><svg viewBox="0 0 32 32" width="26" height="26" aria-hidden="true"><path d="M3 12 16 5l13 7-13 7z" fill="#F59E0B"/><path d="M8 16.5V22c0 2.2 3.6 4 8 4s8-1.8 8-4v-5.5L16 21z" fill="#fff"/><path d="M29 12v9" stroke="#F59E0B" stroke-width="2" stroke-linecap="round"/></svg></i>';

function modal(o) {
  return new Promise(r => {
    const m = document.createElement('div');
    m.className = 'mdl';
    m.innerHTML = `<div class="mb" role="dialog" aria-modal="true"><h3>${esc(o.t)}</h3><p class="mu">${esc(o.m || '')}</p>${o.f ? `<input id="mi" ${o.num ? 'type="number" inputmode="numeric"' : ''} value="${esc(o.val ?? '')}" placeholder="${esc(o.ph || '')}">` : ''}<div class="row" style="margin-top:14px"><button class="btn" id="my">${esc(o.y || 'تأكيد')}</button><button class="btn ot" id="mn">إلغاء</button></div></div>`;
    document.body.appendChild(m);
    const i = m.querySelector('#mi');
    (i || m.querySelector('#my')).focus();
    if (i && o.val !== undefined && o.val !== '') i.select();
    const x = v => { m.remove(); r(v); };
    m.querySelector('#my').onclick = () => x(o.f ? i.value.trim() : true);
    m.querySelector('#mn').onclick = () => x(null);
    m.onclick = e => { if (e.target === m) x(null); };
    m.onkeydown = e => {
      if (e.key === 'Enter') m.querySelector('#my').click();
      if (e.key === 'Escape') x(null);
    };
  });
}

function form(t, fs) {
  return new Promise(res => {
    const m = document.createElement('div');
    m.className = 'mdl';
    m.innerHTML = `<div class="mb"><h3>${esc(t)}</h3>${fs.map(([k, l, v]) => `<label>${l}</label><input name="${k}" value="${esc(v || '')}">`).join('')}<div class="row"><button class="btn">حفظ</button><button class="btn ot">إلغاء</button></div></div>`;
    document.body.append(m);
    const [y, n] = m.querySelectorAll('button');
    y.onclick = () => {
      const o = {};
      m.querySelectorAll('input').forEach(i => o[i.name] = i.value.trim());
      m.remove();
      res(o);
    };
    n.onclick = () => { m.remove(); res(null); };
  });
}

const FL = ['الكل', 'أولى ثانوي', 'تانية ثانوي', 'تالتة ثانوي', 'المجانية', 'الباقات'];
let F = { q: '', g: 'الكل' };
let PT = { base: () => 1, card: () => '' };
const fm = c => (F.g === 'الكل' || (F.g === 'المجانية' ? c.type === 'free' : F.g === 'الباقات' ? c.type === 'pack' : c.grade === F.g)) && (!F.q || ((c.title || '') + ' ' + (c.description || '') + ' ' + (c.grade || '')).includes(F.q));
const fbar = () => `<div class="fb"><input id="sq" type="search" placeholder="🔍 دوّر على كورس بالاسم..." oninput="F.q=this.value.trim();paint()"><div class="tabs">${FL.map(x => `<a data-g="${x}" class="${F.g == x ? 'on' : ''}" href="javascript:void(0)" onclick="F.g='${x}';paint()">${x}</a>`).join('')}</div></div>`;
function paint() {
  const e = $('#cg');
  if (!e) return;
  e.innerHTML = state.courses.filter(c => PT.base(c) && fm(c)).map(PT.card).join('') || '<div class="card">مفيش كورسات مطابقة. جرّب تغيّر البحث أو التصفية.</div>';
  document.querySelectorAll('.fb .tabs a').forEach(a => a.classList.toggle('on', a.dataset.g === F.g));
}
const go = id => { dr(0); document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }); };
const dr = o => { $('#dr')?.classList.toggle('open', !!o); $('#dim')?.classList.toggle('open', !!o); };
const FOOT = () => `<footer class="ft" id="ct"><div class="fg"><div><a class="logo" style="color:#fff">${LG}<span>${esc(SITE_NAME)}</span></a><p>منصة تعليمية لطلاب الثانوية العامة: شرح مبسط، امتحانات بمؤقت، ومتابعة مستمرة مع ولي الأمر.</p></div><div><b>روابط سريعة</b><a href="#/">الرئيسية</a><a href="#/courses/platform">الكورسات</a><a href="#/register">إنشاء حساب</a></div><div><b>الدعم الفني</b><a href="${esc(WHATSAPP_LINK)}" target="_blank" rel="noopener noreferrer">واتساب للدعم</a><a href="${esc(TELEGRAM_URL)}" target="_blank" rel="noopener noreferrer">قناة تليجرام</a></div></div><div class="cp">جميع الحقوق محفوظة © ${esc(SITE_NAME)} ${new Date().getFullYear()} · نسخة 8</div></footer>`;

function cover(c) {
  if (c?.image_url) return `<img src="${esc(c.image_url)}" alt="${esc(c.title || '')}" loading="lazy" style="width:100%;height:100%;object-fit:cover;display:block">`;
  const h = c.hue || 170;
  return `<svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice"><rect width="320" height="180" fill="hsl(${h},45%,24%)"/><circle cx="40" cy="190" r="120" fill="hsl(${h},50%,32%)"/><rect y="164" width="320" height="6" fill="#E3A72F"/><text x="160" y="100" font-size="26" font-weight="700" fill="#fff" text-anchor="middle">${esc(String(c.title || '').slice(0, 24))}</text></svg>`;
}

const cardL = c => {
  const ls = state.lessons[c.id] || [];
  return `<div class="cc rv"><div class="cv">${cover(c)}<span class="bdg ${c.type == 'pack' ? 'gd' : ''}">${c.type == 'free' ? 'مجاني' : c.type == 'pack' ? 'باقة 🔥' : (c.rating ? '⭐ ' + c.rating : 'جديد')}</span><span class="gr">${esc(c.grade)}</span></div><b>${esc(c.title)}</b><div class="mu">⭐ ${c.rating || 'جديد'} · 👥 ${N(c.students_count)} طالب · 🎬 ${ls.length} حصة</div><div class="row sp">${c.price > 0 ? `<span class="pr">${N(c.price)} جنيه</span>` : '<span class="tag">مجاني</span>'}</div><a class="btn m" href="#/register">اشترك الآن</a></div>`;
};

function cardC(c) {
  const e = enrolled(c.id), ls = state.lessons[c.id] || [], dn = ls.filter(x => state.progress[x.id]?.is_done).length, pc = ls.length ? Math.round(dn / ls.length * 100) : 0;
  return `<div class="cc rv"><div class="cv">${cover(c)}<span class="bdg ${c.type == 'pack' ? 'gd' : ''}">${c.type == 'free' ? 'مجاني' : c.type == 'pack' ? 'باقة 🔥' : (c.rating ? '⭐ ' + c.rating : 'جديد')}</span><span class="gr">${esc(c.grade)}</span></div><b>${esc(c.title)}</b><div class="mu">⭐ ${c.rating || 'جديد'} · 👥 ${N(c.students_count)} طالب · 🎬 ${ls.length} حصة</div><p class="mu">${esc(c.description || '')}</p><div class="row sp">${c.price > 0 ? `<span class="pr">${N(c.price)} جنيه</span>` : '<span class="tag">مجاني</span>'}${e ? `<div class="ring" style="--p:${pc}" title="تقدمك"><b>${pc}%</b></div>` : ''}</div>${e ? `<div class="pb"><i style="width:${pc}%"></i></div><a class="btn o" href="#/course/${c.id}">الدخول للكورس</a>` : `<button class="btn m" onclick="buy('${c.id}')">${c.price > 0 ? 'اشترك الآن' : 'اشترك مجاناً'}</button>`}</div>`;
}

function leaders() {
  const s = state.leaderboard || [];
  return s.length
    ? s.slice(0, 5).map((u, i) => `<div class="li rv"><span class="row"><span class="md">${['🥇', '🥈', '🥉', '4', '5'][i]}</span>${av(u.name, i * 70)}${esc(u.name)}</span><span>${u.points} نقطة</span></div>`).join('')
    : '<p class="mu">لسه مفيش أوائل. كن أول واحد!</p>';
}

// ==================== 6. التسجيل، الدخول، وكلمة المرور ====================
window.togglePass = (id, btn) => {
  const el = document.getElementById(id);
  if (!el) return;
  el.type = el.type === 'password' ? 'text' : 'password';
  btn.textContent = el.type === 'password' ? '👁' : '🙈';
};

async function register() {
  const n = $('#n').value.trim(), p = $('#p').value.trim(), pp = $('#pp').value.trim(), w = $('#w').value, g = $('#g')?.value || 'تالتة ثانوي';
  let e = '';
  if (n.split(/\s+/).length < 3 || !/^[\u0600-\u06FF\s]+$/.test(n)) e = 'الاسم لازم ثلاثي أو رباعي بالعربي';
  else if (!PH.test(p)) e = 'رقم الطالب لازم يبدأ بـ 010/011/012/015';
  else if (!PH.test(pp) || pp === p) e = 'رقم ولي الأمر لازم يكون صحيح ومختلف';
  else if (w.length < 6) e = 'كلمة السر 6 حروف على الأقل';
  if (e) return $('#e').textContent = e;
  const btn = $('#regBtn');
  if (btn) { btn.disabled = true; btn.textContent = 'جاري إنشاء الحساب...'; }
  const r = await MT.signUp({ phone: p, pass: w, name: n, parent_phone: pp, grade: g });
  if (btn) { btn.disabled = false; btn.textContent = 'إنشاء الحساب'; }
  if (!r.ok) {
    const el = $('#e');
    el.className = r.msg.includes('قيد المراجعة') ? 'ok' : 'err';
    return el.textContent = r.msg;
  }
  state.user = r.data;
  await syncAll(true);
  location.hash = state.user.role === 'admin' ? '#/admin' : '#/home';
  setTimeout(() => { confetti(); toast('أهلاً بيك في ' + SITE_NAME + '! 🎉'); }, 400);
}

async function login() {
  const id = $('#lp').value.trim(), pw = $('#lw').value;
  const f = m => { const e = $('#e'); e ? e.textContent = m : toast(m); };
  const btn = $('#logBtn');
  if (btn) { btn.disabled = true; btn.textContent = 'جاري الدخول...'; }
  const r = await MT.login(id, pw);
  if (btn) { btn.disabled = false; btn.textContent = 'تسجيل الدخول'; }
  if (!r.ok) return f(r.msg);
  state.user = r.data;
  if (state.user.role === 'admin') await loadAdminData();
  await syncAll(true);
  location.hash = state.user.role === 'admin' ? '#/admin' : '#/home';
}

async function logout() {
  await MT.logout();
  MC = {}; T = {}; noteCache = {}; revCache = {}; autoTried = {}; notifCount = 0;
  state.user = null; state.enrollments = []; state.progress = {}; state.notes = []; state.notifications = [];
  location.hash = '#/login';
}

async function changePassword() {
  const nw = $('#newPass').value, cf = $('#confirmPass').value, e = $('#passError');
  if (nw.length < 6) { e.textContent = 'كلمة المرور الجديدة لازم تكون 6 أحرف على الأقل'; return; }
  if (nw !== cf) { e.textContent = 'تأكيد كلمة المرور مش مطابق'; return; }
  const r = await MT.changePassword(nw);
  if (!r.ok) { e.textContent = r.msg; return; }
  $('#newPass').value = ''; $('#confirmPass').value = ''; e.textContent = '';
  toast('تم تغيير كلمة المرور بنجاح ✅');
}

async function callDelete(body) {
  const uid = body?.self ? state.user?.id : Object.values(body || {}).find(v => typeof v === 'string' && v.length > 20);
  const { error } = await SB().rpc('delete_user_account', { target_user_id: uid });
  return error ? { ok: false, msg: 'فشل الحذف: ' + (error.message || '') } : { ok: true };
}

async function deleteMe() {
  if (!await modal({ t: 'حذف الحساب', m: 'متأكد؟ هتخسر كل بياناتك ورصيدك نهائياً.', y: 'متابعة' })) return;
  const r = await callDelete({ self: true });
  if (!r.ok) return toast(r.msg);
  await MT.logout();
  location.hash = '#/';
  location.reload();
}

// ==================== 7. المحفظة، الشراء، وطلبات الدفع ====================
async function redeem() {
  const c = $('#vc').value.trim().toUpperCase().replace(/[\s-]/g, '');
  if (!c) return $('#e').textContent = 'اكتب كود الشحن';
  const r = await MT.redeem(c);
  if (!r.ok) return $('#e').textContent = r.msg;
  toast('تم الشحن +' + r.data.val + ' جنيه 🎉');
  await syncAll();
}

async function buy(id) {
  const c = state.courses.find(x => x.id === id);
  if (!c || enrolled(id)) return;
  let cp = null;
  if (c.price > 0) {
    const ans = await modal({ t: 'عندك كوبون خصم؟', m: 'اكتب الكود لو معاك، أو سيبه فاضي وكمّل الاشتراك', f: 1, ph: 'مثال: MT10', y: 'كمّل الاشتراك' });
    if (ans === null) return;
    cp = ans || null;
  }
  const r = await MT.buyCourse(id, cp);
  if (!r.ok) return toast(r.msg);
  confetti();
  toast('تم الاشتراك بنجاح 🎉');
  await syncAll(true);
  location.hash = '#/courses/mine';
}

const payCard = () => PAY_NUMBER
  ? `<div class="card" style="margin-top:16px"><h2>الدفع بفودافون كاش أو إنستاباي</h2><p>حوّل على <b dir="ltr">${esc(PAY_NUMBER)}</b> وبعدين ابعت البيانات دي. الرصيد بيتضاف بعد مراجعة الإدارة.</p><input id="pa" type="number" min="1" placeholder="المبلغ"><input id="pf" inputmode="numeric" placeholder="الرقم اللي حوّلت منه"><input id="pr" placeholder="رقم العملية"><button id="pb" class="btn b" onclick="payReq()">إرسال للمراجعة</button></div>`
  : '';

async function payReq() {
  const a = +$('#pa').value, f = $('#pf').value.trim(), ref = $('#pr').value.trim();
  if (!(a > 0) || !f || !ref) return toast('اكتب المبلغ والرقم ورقم العملية');
  const b = $('#pb');
  b.disabled = true;
  const r = await MT.openTicket('payment', 'طلب شحن ' + a + ' جنيه', `المبلغ: ${a}\nمن رقم: ${f}\nرقم العملية: ${ref}`);
  b.disabled = false;
  if (!r.ok) return toast(r.msg);
  ['pa', 'pf', 'pr'].forEach(i => $('#' + i).value = '');
  toast('طلبك وصل، وهيتراجع');
}

// ==================== 8. رفع الوسائط والصور ====================
async function uploadMedia(file, folder, onP) {
  const ext = (file.name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '');
  const path = `${folder}/${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await SB().storage.from('media').upload(path, file, { contentType: file.type || undefined, upsert: false });
  if (error) return { ok: false, msg: 'فشل الرفع: ' + error.message };
  onP && onP(100);
  return { ok: true, url: SB().storage.from('media').getPublicUrl(path).data.publicUrl };
}

function qText(t) {
  const s = String(t || '');
  const im = [...s.matchAll(/\[img\](https:\/\/[^\s\[]+)\[\/img\]/g)].map(m => `<img src="${esc(m[1])}" alt="" loading="lazy" style="max-width:100%;border-radius:12px;display:block;margin:10px 0">`);
  return esc(s.replace(/\[img\].+?\[\/img\]/g, '').trim()) + im.join('');
}

async function essayImg(lid, qid, inp) {
  const f = inp.files[0];
  if (!f) return;
  toast('جاري رفع الصورة...');
  const up = await uploadMedia(f, 'essays/' + state.user.id);
  if (!up.ok) return toast(up.msg);
  const d = (state.drafts[lid] = state.drafts[lid] || {});
  d[qid] = ((d[qid] || '') + ' [img]' + up.url + '[/img]').trim();
  saveEx(lid);
  toast('تم رفع الصورة ✅');
  render();
}

// ==================== 9. قاعة المذاكرة، الفيديو، الملاحظات، والتقييمات ====================
function vt(v) {
  const l = allLessons().find(x => x.id === pl.lid);
  if (!l || !v.duration || Date.now() - (vt.l || 0) < 1000) return;
  vt.l = Date.now();
  pl.t = v.currentTime / v.duration * (l.duration * 60);
  tick(0);
}
function fin() {
  const l = allLessons().find(x => x.id === pl.lid);
  if (!l) return;
  pl.t = (l.duration * 60) * 0.95;
  tick(0);
}
function tick(sp) {
  const l = allLessons().find(x => x.id === pl.lid);
  if (!state.user || !l) return clearInterval(pl.i);
  const durSec = (l.duration || 120) * 60;
  pl.t = Math.min(durSec, pl.t + sp);
  const pc = pl.t / durSec * 100;
  const p = state.progress[l.id] || (state.progress[l.id] = { position: 0, is_done: false });
  p.position = Math.floor(pl.t);
  if (pc >= 90 && !p.is_done) {
    p.is_done = true;
    confetti();
    toast('تم إكمال المحاضرة 🎉');
    MT.saveProgress(l.id, pl.t).then(() => syncAll(true));
  } else if (Date.now() - pl.lastSave > 15000) {
    pl.lastSave = Date.now();
    MT.saveProgress(l.id, pl.t);
  }
  if ($('#bar')) $('#bar').style.width = pc + '%';
  if ($('#tt')) $('#tt').textContent = Math.floor(pl.t) + '/' + durSec + ' ث';
  if (pl.t >= durSec) { clearInterval(pl.i); pl.i = null; }
}
const play = sp => { clearInterval(pl.i); pl.i = setInterval(() => tick(sp), 1000); };

function guard() {
  const box = $('.pl'), lid = pl.lid;
  const url = state.curMedia?.video_url || '';
  if (box && /^https:\/\/iframe\.mediadelivery\.net\/embed\//.test(url)) {
    const wm = box.querySelector('.wm');
    box.innerHTML = '';
    if (wm) box.append(wm);
    box.parentElement.insertAdjacentHTML('beforeend', '<button class="btn s" style="margin-top:8px" onclick="fin()">أنهيت المشاهدة</button>');
    MT.sb.functions.invoke('video-token', { body: { lessonId: lid } }).then(r => {
      if (!box.isConnected) return;
      box.insertAdjacentHTML('beforeend', `<iframe src="${esc(r.data?.url || url)}" allow="autoplay;encrypted-media"></iframe><button class="btn s fs">⛶</button>`);
      box.querySelector('.fs').onclick = () => document.fullscreenElement ? document.exitFullscreen() : box.requestFullscreen ? box.requestFullscreen() : box.classList.toggle('full');
    });
    return;
  }
  const id = ytid(url), l = allLessons().find(x => x.id === lid);
  q$('.pl video').forEach(v => { v.setAttribute('controlsList', 'nodownload'); v.disablePictureInPicture = true; });
  if (!box || !id || !l) return;
  q$('button[onclick="fin()"]').forEach(b => b.remove());
  const f = box.querySelector('iframe');
  if (!f) return;
  f.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-presentation');
  f.removeAttribute('allowfullscreen');
  f.id = 'yp';
  f.src = `https://www.youtube-nocookie.com/embed/${id}?enablejsapi=1&controls=1&fs=0&rel=0&hl=en&playsinline=1&origin=${location.origin}`;
  box.insertAdjacentHTML('beforeend', '<div class="blk top-b"></div><div class="blk logo-b"></div><div class="blk end-b" hidden></div><button class="btn s fs">⛶</button>');
  box.querySelector('.fs').onclick = () => document.fullscreenElement ? document.exitFullscreen() : box.requestFullscreen ? box.requestFullscreen() : box.classList.toggle('full');
  const make = () => {
    if (!box.isConnected) return;
    const p = new YT.Player(f, {
      events: {
        onReady() {
          const from = pl.t / (l.duration * 60);
          if (from > 0 && from < 0.95) { p.seekTo(from * p.getDuration(), true); p.pauseVideo(); }
          const i = setInterval(() => {
            if (!box.isConnected) return clearInterval(i);
            if (p.getPlayerState() !== 1 || !p.getDuration()) return;
            pl.t = p.getCurrentTime() / p.getDuration() * l.duration * 60;
            tick(0);
          }, 1000);
        },
        onStateChange(e) {
          const v = p.getVideoData().video_id;
          if (v && v !== id) { p.loadVideoById(id, pl.t / (l.duration * 60) * (p.getDuration() || 0)); return; }
          const c = box.querySelector('.end-b'), end = e.data === 0;
          c.hidden = !end && e.data !== 2;
          c.classList.toggle('paused', !end);
          c.textContent = end ? 'إعادة التشغيل' : '▶ كمّل المشاهدة';
          c.onclick = () => { if (end) p.seekTo(0); p.playVideo(); };
        }
      }
    });
  };
  if (window.YT?.Player) return make();
  window.onYouTubeIframeAPIReady = make;
  if (!$('#yta')) {
    const s = document.createElement('script');
    s.id = 'yta';
    s.src = 'https://www.youtube.com/iframe_api';
    document.head.append(s);
  }
}

function lessonNotesHTML(lid) {
  const list = noteCache[lid] || [];
  if (!list.length) return '<p class="mu">لا توجد ملاحظات محفوظة على هذه الحصة بعد.</p>';
  return list.map(n => `<div class="li" style="align-items:flex-start"><div style="flex:1"><span class="tag" style="margin-inline-end:6px">⏱ ${Math.max(0, Number(n.minute) || 0)} د</span><div style="margin-top:4px;white-space:pre-wrap">${esc(n.content)}</div></div><button class="btn s r" onclick="delLessonNote(${n.id},'${lid}')">حذف</button></div>`).join('');
}

async function loadLessonNotes(lid) {
  if (!state.user || !lid) return;
  const r = await MT.notes(lid);
  if (r.ok) noteCache[lid] = r.data || [];
  const box = $('#notesList');
  if (box && box.dataset.lid === lid) box.innerHTML = lessonNotesHTML(lid);
}

async function addLessonNote(lid) {
  const inp = $('#noteInput');
  const content = inp ? inp.value.trim() : '';
  if (!content) return toast('اكتب ملاحظتك أولاً');
  const minInp = $('#noteMin');
  const minute = minInp && minInp.value !== '' ? Math.max(0, Math.floor(+minInp.value || 0)) : Math.max(0, Math.floor((pl.t || 0) / 60));
  const btn = $('#noteSaveBtn');
  if (btn) { btn.disabled = true; btn.textContent = 'جاري الحفظ...'; }
  const r = await MT.addNote(lid, minute, content);
  if (btn) { btn.disabled = false; btn.textContent = 'حفظ الملاحظة'; }
  if (!r.ok) return toast(r.msg);
  if (inp) inp.value = '';
  if (!noteCache[lid]) noteCache[lid] = [];
  noteCache[lid].push(r.data);
  noteCache[lid].sort((a, b) => (a.minute || 0) - (b.minute || 0));
  const box = $('#notesList');
  if (box) box.innerHTML = lessonNotesHTML(lid);
  toast('تم حفظ الملاحظة ✅');
}

async function delLessonNote(noteId, lid) {
  const r = await MT.deleteNote(noteId);
  if (!r.ok) return toast(r.msg);
  noteCache[lid] = (noteCache[lid] || []).filter(n => String(n.id) !== String(noteId));
  const box = $('#notesList');
  if (box) box.innerHTML = lessonNotesHTML(lid);
  toast('تم حذف الملاحظة');
}

function reviewsListHTML(cid) {
  const list = revCache[cid] || [];
  if (!list.length) return '<p class="mu">لا توجد تقييمات لهذا الكورس بعد. كن أول من يقيّم!</p>';
  const avg = (list.reduce((s, x) => s + Number(x.stars || 0), 0) / list.length).toFixed(1);
  return `<div class="row sp" style="margin-bottom:10px"><b>متوسط التقييم: ⭐ ${avg} / 5</b><span class="tag">${list.length} تقييم</span></div>`
    + list.map(r => `
      <div class="li" style="align-items:flex-start;flex-direction:column;gap:4px">
        <div class="row sp" style="width:100%">
          <span>${'⭐'.repeat(Math.max(1, Math.min(5, Number(r.stars) || 5)))}</span>
          <small class="mu">${r.created_at ? new Date(r.created_at).toLocaleDateString('ar-EG') : ''}</small>
        </div>
        ${r.comment ? `<div class="mu" style="white-space:pre-wrap">${esc(r.comment)}</div>` : ''}
      </div>
    `).join('');
}

async function loadCourseReviews(cid) {
  if (!cid) return;
  const r = await MT.courseReviews(cid);
  if (r.ok) revCache[cid] = r.data || [];
  const box = $('#reviewsList');
  if (box && box.dataset.cid === cid) box.innerHTML = reviewsListHTML(cid);
}

function setRevStars(n) {
  revStars = n;
  q$('#revStars .star-btn').forEach(b => b.classList.toggle('on', Number(b.dataset.s) <= n));
}

async function submitCourseReview(cid) {
  const cmt = $('#revComment')?.value.trim() || null;
  const btn = $('#revSaveBtn');
  if (btn) { btn.disabled = true; btn.textContent = 'جاري الحفظ...'; }
  const r = await MT.rateCourse(cid, revStars, cmt);
  if (btn) { btn.disabled = false; btn.textContent = 'إرسال التقييم'; }
  if (!r.ok) return toast(r.msg);
  toast('شكراً لك! تم حفظ تقييمك ⭐');
  await loadCourseReviews(cid);
}

function courseTabBody(l, m, tabName) {
  if (!l) return '<p class="mu">اختر حصة من القائمة الجانبية لعرض محتواها.</p>';
  if (tabName === 'pdf') {
    return m?.pdf_url
      ? `<div class="row sp" style="padding:6px 0"><div><b>📄 ملزمة الحصة (PDF)</b><p class="mu" style="font-size:14px">حمّل المذكرة وتابع الشرح منها خطوة بخطوة.</p></div><a class="btn" href="${esc(m.pdf_url)}" target="_blank" rel="noopener noreferrer">تحميل الملزمة PDF</a></div>`
      : '<p class="mu">لا توجد ملزمة PDF مرفقة لهذه الحصة حالياً.</p>';
  }
  if (tabName === 'exam') {
    const bs = best(l.id);
    const need = Number(l.min_score || PASS);
    return `<div class="row sp" style="padding:6px 0"><div><b>📝 الواجب / الامتحان على الحصة</b><p class="mu" style="font-size:14px">${bs ? `أعلى درجة حققتها: <b class="${bs >= need ? 'ok' : 'err'}">${bs}%</b> · ` : ''}درجة النجاح لفتح الحصة التالية: ${need}%</p></div><button class="btn m" onclick="examStart('${l.id}')">ابدأ الواجب / الامتحان</button></div>`;
  }
  if (tabName === 'reviews') {
    return `<div>
      <div style="margin-bottom:14px">
        <b>قيّم هذا الكورس:</b>
        <div id="revStars" class="row" style="gap:4px;margin:8px 0">
          ${[1, 2, 3, 4, 5].map(n => `<button type="button" class="star-btn ${n <= revStars ? 'on' : ''}" data-s="${n}" onclick="setRevStars(${n})">★</button>`).join('')}
        </div>
        <textarea id="revComment" rows="2" placeholder="اكتب رأيك في الكورس (اختياري)"></textarea>
        <button id="revSaveBtn" class="btn" onclick="submitCourseReview('${l.course_id}')">إرسال التقييم</button>
      </div>
      <div id="reviewsList" data-cid="${l.course_id}">${reviewsListHTML(l.course_id)}</div>
    </div>`;
  }
  const curMin = Math.max(0, Math.floor((pl.t || 0) / 60));
  return `<div>
    <div class="row" style="align-items:flex-end">
      <label style="max-width:130px;flex:0 0 130px">الدقيقة<input id="noteMin" type="number" min="0" value="${curMin}"></label>
      <label style="flex:1">ملاحظتك على الحصة<input id="noteInput" placeholder="اكتب نقطة مهمة أو سؤال ترجع له لاحقاً..."></label>
      <button id="noteSaveBtn" class="btn" style="margin-bottom:10px" onclick="addLessonNote('${l.id}')">حفظ الملاحظة</button>
    </div>
    <div id="notesList" data-lid="${l.id}" style="margin-top:8px">${lessonNotesHTML(l.id)}</div>
  </div>`;
}

function setCTab(tabName, lid) {
  CTAB = tabName;
  const l = allLessons().find(x => x.id === lid);
  const m = state.curMedia;
  q$('#ctabs a').forEach(a => a.classList.toggle('on', a.dataset.tab === tabName));
  const panel = $('#cpanel');
  if (panel) panel.innerHTML = courseTabBody(l, m, tabName);
  if (tabName === 'notes' && lid) loadLessonNotes(lid);
  if (tabName === 'reviews' && l) loadCourseReviews(l.course_id);
}

// ==================== 10. الامتحانات، الدعم الفني، والإشعارات ====================
const exKey = l => 'mt_ex_' + state.user.id + '_' + l;
const saveEx = l => localStorage.setItem(exKey(l), JSON.stringify({ t: state.examStart[l], d: state.drafts[l] || {} }));

function qn(lid) {
  const d = state.drafts[lid] || {}, qs = state.examQs[lid] || [];
  let n = 0;
  qs.forEach((q, i) => {
    const ok = q.type === 'essay' ? !!String(d[q.id] || '').trim() : d[q.id] !== undefined;
    n += ok ? 1 : 0;
    const e = $('#qn' + i);
    if (e) e.classList.toggle('dn', ok);
  });
  const p = $('#qp'), c = $('#qc');
  if (p) p.style.width = (qs.length ? n / qs.length * 100 : 0) + '%';
  if (c) c.textContent = 'تم حل ' + n + ' من ' + qs.length + ' سؤال';
}

function showQ(n) {
  const a = document.querySelectorAll('.card.q');
  CQ = Math.max(0, Math.min(a.length - 1, n));
  a.forEach((e, i) => e.style.display = i === CQ ? '' : 'none');
}

function findS(v) {
  SQ = v;
  document.querySelectorAll('#stt [data-s]').forEach(r => r.hidden = !r.dataset.s.includes(v.trim()));
}

async function examStart(lid) {
  const qRes = await MT.examQuestions(lid);
  if (!qRes.ok || !qRes.data.length) return toast('الواجب لسه متضافش');
  state.examQs[lid] = qRes.data;
  const x = JSON.parse(localStorage.getItem(exKey(lid)) || 'null');
  if (x) { state.examStart[lid] = x.t; state.drafts[lid] = x.d; }
  if (!state.examStart[lid]) state.examStart[lid] = Date.now();
  saveEx(lid);
  CQ = 0;
  location.hash = '#/exam/' + lid;
}

function pick(lid, qid, idx) {
  (state.drafts[lid] = state.drafts[lid] || {})[qid] = idx;
  saveEx(lid);
  document.querySelectorAll('.q_' + qid + ' .op').forEach((b, j) => b.classList.toggle('on', j === idx));
  qn(lid);
}

function essay(lid, qid, val) {
  (state.drafts[lid] = state.drafts[lid] || {})[qid] = val;
  saveEx(lid);
  qn(lid);
}

async function submit(lid) {
  if (!state.examStart[lid]) return;
  const ans = state.drafts[lid] || {};
  clearInterval(window.xt);
  const r = await MT.submitExam(lid, ans);
  if (!r.ok) return toast(r.msg);
  localStorage.removeItem(exKey(lid));
  delete state.examStart[lid];
  delete state.drafts[lid];
  await syncAll(true);
  toast(r.data.status === 'pending_review' ? 'تم التسليم. المقالي في انتظار التصحيح' : 'تم التسليم: ' + r.data.score + '%');
  const latest = state.results.find(x => x.lesson_id === lid);
  location.hash = latest ? '#/review/' + latest.id : '#/account/results';
}

async function grade(resId) {
  const m = +$('#g' + resId).value;
  if (isNaN(m) || m < 0) return toast('اكتب درجة صحيحة');
  const r = await MT.admin.gradeEssay(resId, m);
  if (!r.ok) return toast(r.msg);
  const targetRes = (typeof RES !== 'undefined' ? RES : []).find(x => String(x.id) === String(resId))
    || (state.adminData.essays || []).find(x => String(x.id) === String(resId));
  if (targetRes?.user_id) {
    await notifySafe(
      targetRes.user_id,
      'تم تصحيح الامتحان المقالي 📝',
      `تم اعتماد درجتك في «${allLessons().find(l => l.id === targetRes.lesson_id)?.title || 'الواجب'}».`
    );
  }
  toast('تم اعتماد الدرجة ✅');
  await loadAdminData();
  render();
}

async function newTk() {
  const t = $('#tt').value.trim(), b = $('#tb').value.trim(), ty = $('#ty').value;
  if (!t || !b) return toast('اكتب العنوان والسؤال');
  const r = await MT.openTicket(ty, t, b);
  if (!r.ok) return toast(r.msg);
  toast('تم إرسال التيكيت ✅');
  await syncAll();
}

async function reply(id, adm) {
  const x = $('#r' + id).value.trim();
  if (!x) return;
  const r = adm ? await MT.admin.replyTicket(id, x) : await MT.sendTicketMessage(id, x, 'student');
  if (!r.ok) return toast(r.msg);
  const mRes = await MT.ticketMessages(id);
  if (mRes.ok) state.ticketMsgs[id] = mRes.data || [];
  if (adm) await loadAdminData();
  else await syncAll(true);
  render();
}

function updateNotifBadge() {
  const b = $('#notifBadge');
  if (!b) return;
  b.textContent = notifCount > 99 ? '99+' : notifCount;
  b.hidden = !(notifCount > 0);
}

function notifListHTML() {
  const list = state.notifications || [];
  if (!list.length) return '<p class="mu">لا توجد إشعارات حالياً</p>';
  return list.map(n => `
    <div class="li notif-item ${n.is_read ? '' : 'unread'}">
      <div style="flex:1">
        <b>${esc(n.title || 'إشعار')}</b>
        <div class="mu" style="white-space:pre-wrap">${esc(n.body || '')}</div>
        <small class="mu">${n.created_at ? new Date(n.created_at).toLocaleString('ar-EG') : ''}</small>
      </div>
      ${n.is_read ? '' : '<span class="tag" style="background:var(--t);color:#fff">جديد</span>'}
    </div>
  `).join('');
}

async function refreshNotifications() {
  if (!state.user) return;
  const r = await MT.notifications();
  if (!r.ok) return;
  state.notifications = r.data || [];
  notifCount = state.notifications.filter(n => !n.is_read).length;
  updateNotifBadge();
  const listEl = $('#notifList');
  if (listEl) listEl.innerHTML = notifListHTML();
}

async function markAllNotifsRead() {
  const r = await MT.markNotificationsRead();
  if (!r.ok) return toast(r.msg);
  state.notifications = (state.notifications || []).map(n => ({ ...n, is_read: true }));
  notifCount = 0;
  updateNotifBadge();
  toast('تم تحديد جميع الإشعارات كمقروءة ✅');
  const listEl = $('#notifList');
  if (listEl) listEl.innerHTML = notifListHTML();
}

async function notifySafe(userId, title, body) {
  if (!userId) return;
  try { await MT.admin.notify(userId, title, body); } catch (e) {}
}

async function sendStudentNotif(id, name) {
  const o = await form('إرسال إشعار لـ ' + (name || 'الطالب'), [
    ['title', 'عنوان الإشعار', ''],
    ['body', 'نص الإشعار', '']
  ]);
  if (!o) return;
  if (!o.title || !o.body) return toast('اكتب العنوان ونص الإشعار');
  const r = await MT.admin.notify(id, o.title, o.body);
  if (!r.ok) return toast(r.msg);
  toast('تم إرسال الإشعار للطالب ✅');
}
