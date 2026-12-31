/* الدفعة 3: الصفوف، الأرقام، الأزرار العائمة، معاينة الزوار، محرر الصفحة الرئيسية، التثبيت */
const DEFAULT_GRADES = [{ name: 'أولى ثانوي' }, { name: 'تانية ثانوي' }, { name: 'تالتة ثانوي' }];
const grades = () => (state.settings.grades?.length ? state.settings.grades : DEFAULT_GRADES).map(g => g.name);
const gradeOpts = sel => grades().map(g => `<option ${g === sel ? 'selected' : ''}>${esc(g)}</option>`).join('');
const safeUrl = u => /^https:\/\//i.test(String(u || '').trim()) ? String(u).trim() : '';

// 36
const normPhone = p => String(p || '').replace(/[\s()-]/g, '').replace(/^00/, '+');
const validLocal = p => { try { return new RegExp(state.settings.phone_pattern).test(p); } catch (e) { return false; } };
const validPhone = p => { const n = normPhone(p); return validLocal(n) || /^\+[1-9]\d{7,14}$/.test(n); };

// 40
function updateFloat() {
  const u = state.user, g = state.settings.grades?.find(x => x.name === u?.grade);
  const tg = $('a.tg'), link = safeUrl(g?.telegram) || safeUrl(TELEGRAM_URL);
  if (tg) {
    tg.href = link;
    tg.hidden = !link || /^https:\/\/t\.me\/?$/.test(link);
    tg.title = g?.telegram ? 'جروب ' + u.grade : 'تليجرام';
  }
}
const waText = () => state.user ? `?text=${encodeURIComponent(`أنا ${state.user.name} (${state.user.grade || ''}) كود ${state.user.student_code || ''}`)}` : '';
const socialLinks = () => (state.settings.socials || []).filter(s => safeUrl(s.url))
  .map(s => `<a href="${esc(safeUrl(s.url))}" target="_blank" rel="noopener noreferrer">${esc(s.label)}</a>`).join('');

// 38
function previewPage(cid, lid) {
  const c = state.courses.find(x => x.id === cid);
  const top = `<div class="top"><a class="logo" href="#/">${LG}<span>${esc(SITE_NAME)}</span></a><div class="row">${state.user ? `<a class="btn s" href="#/home">حسابي</a>` : `<a class="btn ot s2" href="#/login">دخول</a><a class="btn s2" href="#/register">إنشاء حساب</a>`}</div></div>`;
  if (!c) return top + '<div class="wrap"><div class="card">الكورس مش موجود. <a href="#/">الرئيسية</a></div></div>';
  const ls = state.lessons[c.id] || [], cur = ls.find(l => String(l.id) === lid && l.is_free_preview);
  if (cur) setTimeout(() => loadPreview(cur.id));
  return `${top}<div class="wrap"><h1>${esc(c.title)}</h1><p class="mu">${esc(c.grade || '')} · ${c.price > 0 ? N(c.price) + ' جنيه' : 'مجاني'} · ${ls.length} حصة</p><p>${esc(c.description || '')}</p>
    ${cur ? `<h2>${esc(cur.title)}</h2><div class="pl" id="pv"></div><div id="pvf"></div>` : ''}
    <div class="card" style="margin-top:14px">${ls.map(l => l.is_free_preview
      ? `<a class="li" href="#/preview/${esc(c.id)}/${esc(l.id)}"><span>▶️ ${esc(l.title)}</span><span class="tag">معاينة مجانية</span></a>`
      : `<div class="li"><span>🔒 ${esc(l.title)}</span>${l.price > 0 && state.user ? `<button class="btn s" onclick="buyLesson('${esc(l.id)}')">اشتري ${N(l.price)} جنيه</button>` : ''}</div>`).join('') || '<p class="mu">الحصص هتنزل قريب</p>'}</div>
    <a class="btn m b" href="#/register" style="margin-top:14px">سجّل واشترك في الكورس</a></div>${FOOT()}`;
}
async function loadPreview(lid) {
  const r = await MT.sb.rpc('preview_lesson', { p_lesson_id: String(lid) }), box = $('#pv');
  if (!box) return;
  const d = r.data, yt = ytid(d?.video_url), dr = gdid(d?.video_url);
  const src = yt ? `https://www.youtube-nocookie.com/embed/${yt}?rel=0` : dr ? `https://drive.google.com/file/d/${dr}/preview` : '';
  box.innerHTML = src ? `<iframe src="${src}" allow="autoplay;encrypted-media;fullscreen" sandbox="allow-scripts allow-same-origin allow-presentation"></iframe>`
    : `<span style="color:#fff">${esc(d?.msg || 'المعاينة مش متاحة دلوقتي')}</span>`;
  if (safeUrl(d?.pdf_url)) $('#pvf').innerHTML = `<a class="btn ot" href="${esc(safeUrl(d.pdf_url))}" target="_blank" rel="noopener noreferrer">تحميل الملزمة</a>`;
}

// 34+35+36: محرر القوائم في لوحة التحكم
const EDIT = {
  grades: ['الصفوف والمراحل (بالترتيب من الأصغر)', [['name', 'اسم الصف'], ['telegram', 'رابط جروب تليجرام (اختياري)']]],
  features: ['مميزات المنصة', [['icon', 'رمز'], ['title', 'العنوان'], ['text', 'الوصف']]],
  faq: ['الأسئلة الشائعة', [['q', 'السؤال'], ['a', 'الإجابة']]],
  socials: ['روابط السوشيال', [['label', 'الاسم'], ['url', 'https://']]]
};
const editRow = (k, v = {}) => `<div class="er">${EDIT[k][1].map(([f, ph]) => `<input data-f="${f}" placeholder="${ph}" aria-label="${ph}" value="${esc(v[f] || '')}">`).join('')}<button class="btn s ot" onclick="moveRow(this)" aria-label="لفوق">↑</button><button class="btn s r" onclick="this.parentElement.remove()" aria-label="حذف">×</button></div>`;
const moveRow = b => { const r = b.parentElement; r.previousElementSibling && r.parentElement.insertBefore(r, r.previousElementSibling); };
const addRow = k => $('#ed_' + k).insertAdjacentHTML('beforeend', editRow(k));
const readRows = k => [...document.querySelectorAll(`#ed_${k} .er`)]
  .map(r => Object.fromEntries([...r.querySelectorAll('input')].map(i => [i.dataset.f, i.value.trim()])))
  .filter(o => o[EDIT[k][1][k === 'features' ? 1 : 0][0]]);

async function saveContent(btn) {
  const p = { country_code: $('#st_cc').value.replace(/\D/g, ''), phone_pattern: $('#st_pp').value.trim() };
  Object.keys(EDIT).forEach(k => p[k] = readRows(k));
  if (!p.country_code) return toast('اكتب كود الدولة');
  try { if (!p.phone_pattern.startsWith('^') || !p.phone_pattern.endsWith('$')) throw 0; new RegExp(p.phone_pattern); }
  catch (e) { return toast('صيغة الرقم لازم تكون regex من ^ لحد $'); }
  if (!p.grades.length) return toast('لازم صف واحد على الأقل');
  if (new Set(p.grades.map(g => g.name)).size !== p.grades.length) return toast('فيه صف متكرر');
  if ([...p.socials.map(s => s.url), ...p.grades.map(g => g.telegram)].some(u => u && !safeUrl(u))) return toast('الروابط لازم تبدأ بـ https://');
  btn.disabled = true;
  const r = await MT.sb.from('settings').update(p).eq('id', 1).select().single();
  btn.disabled = false;
  if (r.error) return alertM('فشل الحفظ', r.error.message);
  applySettings(r.data);
  toast('تم الحفظ ✅');
  render();
}

// 39: التثبيت
let installEvt = null;
function installButton() {
  if ($('#inst') || matchMedia('(display-mode: standalone)').matches) return;
  const b = document.createElement('button');
  b.id = 'inst'; b.className = 'btn s'; b.textContent = 'ثبّت التطبيق';
  b.onclick = async () => {
    if (!installEvt) return alertM('تثبيت التطبيق', 'من زرار المشاركة في Safari اختار «إضافة إلى الشاشة الرئيسية»');
    installEvt.prompt(); await installEvt.userChoice; installEvt = null; b.remove();
  };
  document.body.append(b);
}
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; installButton(); });
addEventListener('appinstalled', () => $('#inst')?.remove());
if (/iphone|ipad/i.test(navigator.userAgent) && !navigator.standalone) installButton();
