/* الدفعة 5: الإعلانات، الالتزام اليومي، المفضلة، المنظم، الإحالة، المكافآت، استعادة الحساب */
const rpcj = async (name, args) => {
  const r = await MT.sb.rpc(name, args);
  return r.error ? { ok: false, msg: 'تعذر التنفيذ، جرّب تاني' } : r.data;
};
const card = (title, body) => `<div class="card" style="margin-bottom:14px"><h3>${title}</h3>${body}</div>`;
const myCourses = () => state.courses.filter(c => enrolled(c.id));

// ===== 54: شريط الإعلانات =====
let news = null, newsAt = 0;
const seenNews = () => { try { return JSON.parse(localStorage.getItem('mt_news')) || []; } catch (e) { return []; } };
async function newsBar() {
  if (!state.user) return;
  if (!news || Date.now() - newsAt > 60000) {
    newsAt = Date.now();
    const r = await MT.announcements();
    if (!r.ok) return;
    news = r.data;
  }
  const list = news.filter(n => !n.grade || state.user.role === 'admin' || n.grade === state.user.grade);
  const top = $('.top'), lay = $('.lay');
  if (!top || !lay || $('#nbtn') || !list.length) return;
  const unseen = list.filter(n => !seenNews().includes(n.id)).length;
  top.querySelector('.row').insertAdjacentHTML('afterbegin', `<button id="nbtn" class="notif-btn" aria-label="إعلانات المنصة" aria-expanded="false">📢<span class="notif-badge" ${unseen ? '' : 'hidden'}>${unseen}</span></button>`);
  lay.insertAdjacentHTML('beforebegin', `<div id="nbar" hidden>${list.map(n => `<div class="li"><div><b>${esc(n.title)}</b><div class="mu">${esc(n.body || '')}</div></div></div>`).join('')}</div>`);
  $('#nbtn').onclick = () => {
    const bar = $('#nbar');
    bar.hidden = !bar.hidden;
    $('#nbtn').setAttribute('aria-expanded', !bar.hidden);
    if (!bar.hidden) {
      $('#nbtn .notif-badge').hidden = true;
      try { localStorage.setItem('mt_news', JSON.stringify(list.map(n => n.id))); } catch (e) {}
    }
  };
}

// ===== 56: وضع التركيز =====
function focusButton() {
  const cls = $('.cls');
  if (!cls) return document.documentElement.classList.remove('focus');
  if ($('#focusBtn')) return;
  cls.insertAdjacentHTML('beforebegin', '<button id="focusBtn" class="btn s ot" style="margin-bottom:8px">⛶ توسيع شاشة المذاكرة</button>');
  const b = $('#focusBtn'), label = () => b.textContent = document.documentElement.classList.contains('focus') ? 'إظهار القوائم' : '⛶ توسيع شاشة المذاكرة';
  b.onclick = () => { document.documentElement.classList.toggle('focus'); label(); };
  label();
}

// ===== 57: الالتزام والأوسمة والمهام =====
const BADGES = [['🔥', '3 أيام متتالية', d => d.best >= 3], ['🚀', 'أسبوع كامل', d => d.best >= 7], ['👑', '30 يوم', d => d.best >= 30],
  ['📘', '10 حصص', d => d.lessons_done >= 10], ['📝', '10 امتحانات', d => d.exams >= 10], ['💯', 'درجة نهائية', d => d.perfect >= 1]];
async function loadToday() {
  const d = await rpcj('mt_dashboard'), t = await MT.sb.from('todos').select('*').order('created_at').limit(50), el = $('#today');
  if (!el) return;
  if (d.streak === undefined) return el.textContent = 'تعذر التحميل';
  const task = (done, text) => `<div class="li"><span>${done ? '✅' : '⬜'} ${text}</span></div>`;
  const todos = (t.data || []).filter(x => !x.done_on || x.done_on === d.today);
  el.innerHTML = `<p><b>🔥 ${d.streak}</b> يوم متتالي · أعلى رقم ${d.best}</p>
    <div class="badges">${BADGES.map(([i, n, ok]) => `<span class="bdg ${ok(d) ? '' : 'off'}">${i} ${n}</span>`).join('')}</div>
    <h4>مهام النهارده</h4>${task(d.watched, 'شاهد جزء من حصة')}${task(d.examined, 'حل امتحان أو واجب')}
    ${todos.map(x => `<div class="li"><label><input type="checkbox" ${x.done_on ? 'checked' : ''} onchange="toggleTodo(${x.id},this.checked)"> ${esc(x.body)}</label><button class="btn s ot" onclick="delTodo(${x.id})" aria-label="حذف">×</button></div>`).join('')}
    <div class="row"><input id="todoIn" maxlength="200" placeholder="مهمة جديدة"><button class="btn s" onclick="addTodo()">أضف</button></div>`;
}
const cairoDay = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });
const after = async (q, reload) => { const r = await q; if (r.error) return toast('فشل الحفظ'); reload(); };
const addTodo = () => { const body = $('#todoIn').value.trim(); if (body) after(MT.sb.from('todos').insert({ body }), loadToday); };
const toggleTodo = (id, on) => after(MT.sb.from('todos').update({ done_on: on ? cairoDay() : null }).eq('id', id), loadToday);
const delTodo = id => after(MT.sb.from('todos').delete().eq('id', id), loadToday);

// ===== 58: المفضلة =====
const isMarked = id => (state.marks || []).includes(String(id));
async function lessonStar(lid) {
  const on = isMarked(lid);
  const r = on ? await MT.sb.from('bookmarks').delete().eq('lesson_id', lid)
    : await MT.sb.from('bookmarks').upsert({ lesson_id: String(lid) }, { onConflict: 'user_id,lesson_id', ignoreDuplicates: true });
  if (r.error) return toast('فشل الحفظ');
  state.marks = on ? state.marks.filter(x => x !== String(lid)) : [...(state.marks || []), String(lid)];
  const b = $('#starBtn');
  if (b) b.textContent = on ? '☆ أضف للمفضلة' : '★ في المفضلة';
  toast(on ? 'اتشالت من المفضلة' : 'اتحفظت في المفضلة ⭐');
  if (location.hash === '#/bookmarks') loadMarks();
}
async function loadMarks() {
  const [b, q] = await Promise.all([MT.sb.from('bookmarks').select('lesson_id'), MT.sb.from('saved_questions').select('*').order('created_at', { ascending: false })]);
  if (b.error || q.error) return $('#mkl') && ($('#mkl').textContent = 'تعذر التحميل');
  state.marks = b.data.map(x => String(x.lesson_id));
  if ($('#mkl')) $('#mkl').innerHTML = state.marks.map(id => {
    const l = lessonById(id);
    return l ? `<div class="li"><span>${esc(l.title)}</span><span class="row"><button class="btn s" onclick="openVideo('${esc(id)}')">افتح</button><button class="btn s ot" onclick="lessonStar('${esc(id)}')">شيل</button></span></div>` : '';
  }).join('') || '<p class="mu">لسه مفيش حصص محفوظة</p>';
  if ($('#mkq')) $('#mkq').innerHTML = q.data.map(x => `<div class="li"><div>${qText(x.body)}</div><span class="row"><a class="btn s ot" href="#/review/${esc(x.result_id)}">المراجعة</a><button class="btn s ot" onclick="dropQuestion('${esc(x.result_id)}','${esc(x.question_id)}')">شيل</button></span></div>`).join('') || '<p class="mu">من صفحة مراجعة الامتحان دوس ☆ على السؤال الصعب</p>';
}
const dropQuestion = (r, q) => after(MT.sb.from('saved_questions').delete().eq('result_id', r).eq('question_id', q), loadMarks);
function saveQuestion(btn, result_id, question_id, body) {
  btn.disabled = true;
  after(MT.sb.from('saved_questions').upsert({ result_id, question_id, body: body.slice(0, 4000) }, { onConflict: 'user_id,result_id,question_id' }), () => btn.textContent = '★ محفوظ');
}

// ===== 62: منظم المذاكرة =====
const DAYS = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
async function loadPlan() {
  const cid = $('#plc')?.value;
  if (!cid) return;
  const r = await MT.sb.from('study_plans').select('*').eq('course_id', cid).maybeSingle();
  const days = r.data?.days || [];
  document.querySelectorAll('#pld input').forEach(i => i.checked = days.includes(+i.value));
  $('#pln').value = r.data?.per_day || 1;
  drawPlan(cid, days, r.data?.per_day || 1);
}
// الحصص اللي لسه ما خلصتش بتتوزع على الأيام المختارة من النهارده
function drawPlan(cid, days, per) {
  const left = (state.lessons[cid] || []).filter(l => !state.progress[l.id]?.is_done), out = $('#plo');
  if (!days.length) return out.innerHTML = '<p class="mu">اختار أيام المذاكرة واحفظ</p>';
  const d = new Date(), rows = [];
  for (let i = 0; left.length && rows.length < 60 && i < 500; i++, d.setDate(d.getDate() + 1)) {
    if (!days.includes(d.getDay())) continue;
    rows.push(`<div class="li"><b>${d.toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'short' })}</b><span>${left.splice(0, per).map(l => esc(l.title)).join('، ')}</span></div>`);
  }
  out.innerHTML = rows.join('') || '<p class="ok">خلصت كل حصص الكورس 🎉</p>';
}
async function savePlan() {
  const course_id = $('#plc').value, days = [...document.querySelectorAll('#pld input:checked')].map(i => +i.value);
  const per_day = Math.min(10, Math.max(1, +$('#pln').value || 1));
  if (!days.length) return toast('اختار يوم واحد على الأقل');
  const r = await MT.sb.from('study_plans').upsert({ course_id, days, per_day }, { onConflict: 'user_id,course_id' });
  if (r.error) return toast('فشل الحفظ');
  toast('اتحفظت خطتك ✅'); drawPlan(course_id, days, per_day);
}

// ===== 61+62: المكافآت والإحالة =====
async function loadRewards() {
  const [d, rf] = await Promise.all([rpcj('mt_dashboard'), MT.sb.from('referrals').select('reward')]);
  if ($('#pts')) $('#pts').textContent = d.points ?? 0;
  if ($('#refs')) $('#refs').textContent = `${rf.data?.length || 0} سجلوا بكودك · مكافآتك ${N((rf.data || []).reduce((s, x) => s + +(x.reward || 0), 0))} جنيه`;
}
async function redeemPoints() {
  const r = await rpcj('mt_redeem_points', { p_points: Math.floor(+$('#rdp').value || 0) });
  if (!r.ok) return toast(r.msg);
  toast(`اتضاف ${r.amount} جنيه لمحفظتك ✅`); await syncAll(true); render();
}
async function giftCourse(btn) {
  const id = $('#gfc').value, phone = normPhone($('#gfp').value), c = state.courses.find(x => x.id === id);
  if (!c || !validPhone(phone)) return toast('اختار الكورس واكتب رقم صاحبك');
  if (!await modal({ t: 'تأكيد الإهداء', m: `هيتخصم ${c.price} جنيه وتروح هدية «${c.title}» للرقم ${phone}`, y: 'أهدي' })) return;
  btn.disabled = true;
  const r = await rpcj('mt_gift_course', { p_course_id: String(id), p_phone: phone });
  btn.disabled = false;
  if (!r.ok) return toast(r.msg);
  toast('الهدية وصلت 🎁'); await syncAll(true); render();
}
const shareRef = () => {
  const link = location.origin + location.pathname + '?ref=' + encodeURIComponent(state.user.student_code) + '#/register';
  navigator.clipboard?.writeText(link).then(() => toast('اتنسخ الرابط'), () => toast(link));
};
const refFromUrl = () => new URLSearchParams(location.search).get('ref') || '';

// ===== 60: سؤال الأمان =====
function forgotPasswordPage() {
  return `<div class="auth"><div>${esc(SITE_NAME)}<br><small style="font-size:20px">استعادة الحساب</small></div><div><a class="logo" href="#/login">← الرجوع لتسجيل الدخول</a><h2 style="margin-top:20px">نسيت كلمة المرور؟</h2>
    <input id="fp" dir="ltr" inputmode="tel" placeholder="رقم الموبايل"><button class="btn ot b" onclick="showQuestion()">عرض سؤال الأمان</button>
    <div id="fq" hidden><p><b id="fqt"></b></p><input id="fa" placeholder="الإجابة"><input id="fn" type="password" placeholder="كلمة المرور الجديدة"><button class="btn b" onclick="resetPassword(this)">تغيير كلمة المرور</button></div>
    <p class="err" id="fe"></p><a href="${esc(WHATSAPP_LINK)}" target="_blank" rel="noopener noreferrer">ماضبطتش سؤال أمان؟ كلّم الدعم</a></div></div>`;
}
async function showQuestion() {
  const p = normPhone($('#fp').value);
  if (!validPhone(p)) return $('#fe').textContent = 'رقم الموبايل غير صحيح';
  const r = await MT.sb.rpc('mt_get_question', { p_phone: p });
  if (r.error) return $('#fe').textContent = 'تعذر التنفيذ';
  $('#fqt').textContent = r.data; $('#fq').hidden = false; $('#fe').textContent = '';
}
async function resetPassword(btn) {
  btn.disabled = true;
  const r = await rpcj('mt_reset_password', { p_phone: normPhone($('#fp').value), p_answer: $('#fa').value, p_new: $('#fn').value });
  btn.disabled = false;
  if (!r.ok) return $('#fe').textContent = r.msg;
  toast('اتغيرت كلمة المرور، سجّل دخول ✅'); location.hash = '#/login';
}
async function saveSecurity() {
  const r = await rpcj('mt_set_security', { p_question: $('#sq_q').value, p_answer: $('#sq_a').value, p_password: $('#sq_p').value });
  toast(r.ok ? 'اتحفظ سؤال الأمان ✅' : r.msg);
  if (r.ok) $('#sq_a').value = $('#sq_p').value = '';
}

// ===== 59: لوحة الإدارة =====
async function loadUnbinds() {
  const r = await MT.sb.from('device_unbinds').select('user_id, requested_at, profiles(name, phone)').not('requested_at', 'is', null).limit(100), el = $('#unb');
  if (!el) return;
  el.innerHTML = r.error ? 'تعذر التحميل' : r.data.map(x => `<div class="li"><span>${esc(x.profiles?.name)} (${esc(x.profiles?.phone)})</span><button class="btn s" onclick="adminUnbind('${esc(x.user_id)}')">فك الربط</button></div>`).join('') || '<p class="mu">مفيش طلبات</p>';
}
async function adminUnbind(id) {
  const r = await rpcj('admin_unbind_device', { p_user: id });
  if (!r.ok) return toast(r.msg);
  toast('اتفك الربط ✅'); loadUnbinds();
}
async function saveRules() {
  const r = await MT.sb.from('settings').update({ device_bind: $('#st_bind').checked, referral_percent: Math.min(100, Math.max(0, +$('#st_refp').value || 0)), points_per_pound: Math.max(0, Math.floor(+$('#st_ppp').value || 0)) }).eq('id', 1).select().single();
  if (r.error) return toast('فشل الحفظ');
  applySettings(r.data); toast('تم ✅'); render();
}
