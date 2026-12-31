/* الدفعة 6: محرك الامتحانات، بنك الغلطات، الامتحانات الشاملة، محرر الأسئلة */
const TYPES = { mcq: 'اختياري', tf: 'صح وخطأ', fill: 'أكمل', order: 'ترتيب', match: 'توصيل', essay: 'مقالي' };
const EXKEY = () => `mt_ex2_${state.user.id}_${state.ex.sid}`;
const answered = v => Array.isArray(v) ? v.some(Boolean) : v !== undefined && String(v).trim() !== '';
const mmss2 = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

// ===== 64+65+74: بدء وحل وحفظ =====
async function beginExam(ref, practice = false) {
  const r = await MT.sb.rpc('exam_begin', { p_ref: String(ref), p_practice: practice });
  const d = r.data;
  if (r.error || !d?.ok) return toast(d?.msg || 'تعذر فتح الامتحان، راجع النت');
  state.ex = d;
  let local = {};
  try { local = JSON.parse(localStorage.getItem(EXKEY())) || {}; } catch (e) {}
  state.ex.ans = { ...d.draft, ...local, ...d.checked };
  state.ex.fb = {};
  state.ex.end = d.seconds_left == null ? null : Date.now() + d.seconds_left * 1000;
  // ترتيب البداية لأسئلة الترتيب
  d.questions.forEach(q => { if (q.type === 'order' && !state.ex.ans[q.id]) state.ex.ans[q.id] = [...q.items]; });
  state.examStart[d.ref] = Date.now();
  CQ = 0;
  const h = '#/exam/' + d.ref;
  location.hash === h ? render() : location.hash = h;
}
const examStart = lid => beginExam(lid);

let dirty = false, saveT;
function setAns(qid, v) {
  state.ex.ans[qid] = v;
  dirty = true;
  try { localStorage.setItem(EXKEY(), JSON.stringify(state.ex.ans)); } catch (e) {}
  clearTimeout(saveT); saveT = setTimeout(saveDraft, 3000);
  progressBar();
}
async function saveDraft() {
  if (!state.ex || !dirty) return netState();
  dirty = false;
  const r = await MT.sb.rpc('exam_save', { p_sid: state.ex.sid, p_answers: state.ex.ans });
  if (r.error) dirty = true;
  netState(!!r.error);
}
function netState(failed) {
  const el = $('#net');
  if (!el) return;
  const off = !navigator.onLine || failed;
  el.hidden = !off;
  el.textContent = '⚠️ النت فاصل. إجاباتك محفوظة على الجهاز، متقفلش الصفحة. لو وقت الامتحان خلص قبل ما النت يرجع هيتحسب آخر حفظ وصل.';
}
addEventListener('offline', () => netState());
addEventListener('online', () => { netState(); dirty = !!state.ex; saveDraft(); });
setInterval(() => { if (state.ex && location.hash.startsWith('#/exam/')) saveDraft(); }, 15000);

function progressBar() {
  const qs = state.ex.questions;
  let n = 0;
  qs.forEach((q, i) => { const ok = answered(state.ex.ans[q.id]); n += ok; $('#qn' + i)?.classList.toggle('dn', ok); });
  if ($('#qp')) $('#qp').style.width = n / qs.length * 100 + '%';
  if ($('#qc')) $('#qc').textContent = `تم حل ${n} من ${qs.length} سؤال`;
}

const qById = id => state.ex.questions.find(q => String(q.id) === String(id));
function pick(id, j) { setAns(id, j); redrawQ(id); }
function setMatch(id, i, v) { const a = [...(state.ex.ans[id] || qById(id).lefts.map(() => ''))]; a[i] = v; setAns(id, a); }
function moveItem(id, i, d) {
  const a = [...state.ex.ans[id]];
  if (i + d < 0 || i + d >= a.length) return;
  [a[i], a[i + d]] = [a[i + d], a[i]];
  setAns(id, a); redrawQ(id);
}
async function essayImg(id, inp) {
  const f = inp.files[0];
  if (!f) return;
  toast('جاري رفع الصورة...');
  const up = await uploadMedia(f, 'essays/' + state.user.id);
  if (!up.ok) return toast(up.msg);
  setAns(id, ((state.ex.ans[id] || '') + ` [img]${up.url}[/img]`).trim());
  redrawQ(id);
}
function qInput(q) {
  const id = q.id, v = state.ex.ans[id], lock = state.ex.checked[id] !== undefined ? 'disabled' : '';
  if (q.type === 'essay') return `<textarea oninput="setAns(${id},this.value)">${esc(v || '')}</textarea>${v?.includes('[img]') ? qText(v) : ''}<label class="btn s ot">📷 ارفع صورة الإجابة<input type="file" accept="image/*" hidden onchange="essayImg(${id},this)"></label>`;
  if (q.type === 'fill') return `<input ${lock} value="${esc(v || '')}" placeholder="اكتب الإجابة" oninput="setAns(${id},this.value)">`;
  if (q.type === 'order') return (v || []).map((x, i) => `<div class="li"><span>${i + 1}. ${qText(x)}</span><span class="row"><button class="btn s ot" ${lock} onclick="moveItem(${id},${i},-1)" aria-label="لفوق">↑</button><button class="btn s ot" ${lock} onclick="moveItem(${id},${i},1)" aria-label="لتحت">↓</button></span></div>`).join('');
  if (q.type === 'match') return q.lefts.map((l, i) => `<label>${qText(l)}<select ${lock} onchange="setMatch(${id},${i},this.value)"><option value="">اختار</option>${q.rights.map(r => `<option value="${esc(r)}" ${v?.[i] === r ? 'selected' : ''}>${esc(r)}</option>`).join('')}</select></label>`).join('');
  return (q.options || []).map((x, j) => [x, j]).sort((a, b) => mix(state.user.id + id + ':' + a[1]) - mix(state.user.id + id + ':' + b[1]))
    .map(([x, j]) => `<button ${lock} class="op ${v === j ? 'on' : ''}" onclick="pick(${id},${j})">${qText(x)}</button>`).join('');
}
const solutionText = (q, s) => q.type === 'match' ? s.map(p => p.join(' ← ')).join('، ') : q.type === 'order' ? s.join(' ثم ') : q.type === 'fill' ? s.join(' أو ') : q.options[s];
function qBody(q, i) {
  const fb = state.ex.fb[q.id], instant = state.ex.mode !== 'exam' && q.type !== 'essay';
  return `${q.passage ? `<div class="psg">${qText(q.passage)}</div>` : ''}<b>${i + 1}. ${qText(q.question_text)}</b> <small class="mu">(${q.points} درجة)</small>${qInput(q)}
    ${instant && !fb ? `<button class="btn s ot" onclick="checkQ(${q.id},this)">${state.ex.checked[q.id] === undefined ? 'تأكيد الإجابة' : 'عرض التصحيح'}</button>` : ''}
    ${fb ? `<div class="msg ${fb.correct ? 'ok' : 'err'}">${fb.correct ? '✅ صح' : '❌ الصح: ' + qText(String(solutionText(q, fb.solution)))}${fb.explanation ? `<br>💡 ${esc(fb.explanation)}` : ''}</div>` : ''}`;
}
function redrawQ(id) {
  const i = state.ex.questions.findIndex(q => String(q.id) === String(id)), el = $('.q_' + id);
  if (el) el.innerHTML = qBody(state.ex.questions[i], i);
}
async function checkQ(id, btn) {
  if (!answered(state.ex.ans[id])) return toast('جاوب الأول');
  btn.disabled = true;
  const r = await MT.sb.rpc('exam_check', { p_sid: state.ex.sid, p_qid: String(id), p_answer: state.ex.ans[id] });
  if (r.error || !r.data.ok) { btn.disabled = false; return toast(r.data?.msg || 'راجع النت'); }
  state.ex.checked[id] = state.ex.ans[id] = r.data.answer;
  state.ex.fb[id] = r.data;
  redrawQ(id);
}

function examPage(ref) {
  const x = state.ex;
  if (!x || x.ref !== ref) { location.hash = '#/home'; return ''; }
  setTimeout(() => {
    progressBar(); netState();
    if (!x.end) return;
    const tick2 = () => {
      const left = Math.max(0, x.end - Date.now()) / 1000;
      if ($('#tm')) $('#tm').textContent = mmss2(left);
      if (!left) { clearInterval(window.xt); submitExam(true); }
    };
    window.xt = setInterval(tick2, 1000); tick2();
  });
  return `<div class="card exh"><div class="row sp"><h2>${esc(x.title)}</h2><div class="tm" id="tm">${x.end ? '' : 'مفتوح'}</div></div><div class="pb" style="margin-top:8px"><i id="qp" style="width:0"></i></div><p class="mu" id="qc"></p><p class="err" id="net" hidden></p><div class="qb">${x.questions.map((q, i) => `<a id="qn${i}" href="javascript:void(showQ(${i}))">${i + 1}</a>`).join('')}</div></div>`
    + x.questions.map((q, i) => `<div class="card q q_${q.id}" style="margin-top:12px;${i === CQ ? '' : 'display:none'}">${qBody(q, i)}</div>`).join('')
    + '<div class="row sp" style="margin-top:12px"><button class="btn ot" onclick="showQ(CQ-1)">السؤال السابق</button><button class="btn" onclick="showQ(CQ+1)">السؤال التالي</button></div><button class="btn m b" style="margin-top:12px" onclick="submitExam()">تسليم</button>';
}

// ===== 69: التسليم والدرجة فوراً =====
let submitting = false;
async function submitExam(auto) {
  const x = state.ex;
  if (submitting || !x) return;
  if (!auto && !await modal({ t: 'تسليم الامتحان', m: 'متأكد إنك عاوز تسلم؟', y: 'سلّم' })) return;
  submitting = true; clearInterval(window.xt);
  const r = await MT.sb.rpc('exam_submit', { p_sid: x.sid, p_answers: x.ans });
  submitting = false;
  if (r.error) {
    netState(true);
    toast('النت فصل. إجاباتك محفوظة وهنحاول نسلم أول ما يرجع');
    return addEventListener('online', () => submitExam(true), { once: true });
  }
  if (!r.data.ok) return toast(r.data.msg);
  localStorage.removeItem(EXKEY());
  delete state.examStart[x.ref];
  state.ex = null; dirty = false;
  if (r.data.practice) { await alertM('خلصت التدريب', `درجتك ${r.data.score}%`); location.hash = '#/mistakes'; return render(); }
  if (r.data.essays) ai({ action: 'grade', result_id: r.data.result_id });
  await syncAll(true);
  toast(r.data.late ? 'الوقت خلص، اتحسب آخر حفظ' : r.data.essays ? `درجة الاختياري ${r.data.got} من ${r.data.total}، والمقالي قيد التصحيح` : `درجتك ${r.data.score}%`);
  location.hash = '#/review/' + r.data.result_id;
}
function showQ(n) {
  const a = document.querySelectorAll('.card.q');
  CQ = Math.max(0, Math.min(a.length - 1, n));
  a.forEach((e, i) => e.style.display = i === CQ ? '' : 'none');
}

// ===== المراجعة =====
const resultTitle = x => x.exam_id ? (state.exams?.find(e => e.id === x.exam_id)?.title || 'امتحان شامل') : (lessonById(x.lesson_id)?.title || 'امتحان');
function qCard(q, i, a) {
  const exp = String(q.explanation || '').trim(), shown = q.correct_answer != null || q.key;
  let body;
  if (q.options) body = q.options.map((o, j) => `<div class="op" style="${shown && j === +q.correct_answer ? 'border-color:#168a4a;background:#168a4a22' : shown && a === j ? 'border-color:#d33;background:#d3333322' : ''}">${qText(o)}${a === j ? ' (إجابتك)' : ''}</div>`).join('');
  else {
    const mine = Array.isArray(a) ? (q.type === 'match' ? (q.key?.pairs.map(p => p[0]) || q.lefts).map((l, k) => `${l} ← ${a[k] || '—'}`) : a).join('، ') : a;
    const sol = q.type === 'essay' ? q.key?.model : q.key ? solutionText(q, q.type === 'fill' ? q.key.accept : q.type === 'order' ? q.key.items : q.key.pairs) : '';
    body = `<div class="msg">${mine ? qText(String(mine)) : 'لم تجب'}</div>${sol ? `<div class="msg a">الصح: ${qText(String(sol))}</div>` : ''}`;
  }
  return `<div class="card" style="margin-top:10px">${q.passage ? `<div class="psg">${qText(q.passage)}</div>` : ''}<b>${i + 1}. ${qText(q.question_text)}</b>${body}${exp ? `<div class="msg a">💡 ${esc(exp)}</div>` : ''}${explainMedia(q.explain_url)}</div>`;
}
function reviewPage(id) {
  const x = state.results.find(z => z.id == id);
  if (!x) { location.hash = '#/account/results'; return ''; }
  setTimeout(() => showReview(id));
  const cert = x.exam_id && x.status === 'graded' && x.score >= PASS ? `<button class="btn" onclick="examCert(${x.id})">شهادة الامتحان الشامل</button>` : '';
  return `<a href="#/account/results" class="btn s ot">← النتائج</a><div class="card" style="margin:12px 0"><h2>${esc(resultTitle(x))}: ${x.status === 'graded' ? x.score + '%' : `الاختياري ${x.got_points} من ${x.total_points}`}</h2><p class="mu">${x.status === 'graded' ? 'تم التصحيح' : 'المقالي قيد التصحيح'}</p>${cert}</div><div id="rv">جاري التحميل…</div>`;
}
async function showReview(id) {
  const r = await MT.sb.rpc('exam_review', { p_result_id: +id }), el = $('#rv'), d = r.data;
  if (!el) return;
  const qs = d?.questions || [];
  if (r.error || !d.ok || !qs.length) return el.innerHTML = '<p class="mu">تفاصيل الأسئلة مش متاحة</p>';
  const x = state.results.find(z => z.id == id);
  el.innerHTML = (d.reveal ? '' : `<p class="card">⏳ الإجابات الصحيحة هتظهر ${new Date(d.reveal_at).toLocaleString('ar-EG')}</p>`)
    + qs.map((q, i) => qCard(q, i, d.answers?.[q.id]) + (d.reveal ? `<button class="btn s ot svq" data-i="${i}">☆ احفظ السؤال</button>${q.type === 'essay' || JSON.stringify(d.answers?.[q.id]) === JSON.stringify(q.correct_answer) ? '' : ` <button class="btn s ot" onclick="explainWrong(this,${+id},'${q.id}')">🤖 اشرحلي</button>`}` : '') + (x?.ai_feedback?.[q.id] ? `<div class="msg a">تصحيح آلي ${x.ai_feedback[q.id].score}/${x.ai_feedback[q.id].max}: ${esc(x.ai_feedback[q.id].note)}</div>` : '')).join('');
  el.querySelectorAll('.svq').forEach(b => b.onclick = () => { const q = qs[b.dataset.i]; saveQuestion(b, String(id), String(q.id), String(q.question_text || '')); });
}

// ===== 63: الشهادات للكورس الكامل أو الامتحان الشامل بس =====
function certificate(line, extra) {
  const c = sheet(1754, 1240), g = c.getContext('2d');
  g.strokeStyle = '#0F3D3E'; g.lineWidth = 14; g.strokeRect(50, 50, 1654, 1140);
  [[SITE_NAME, 200, 60], ['شهادة تقدير', 380, 100], ['للطالب/ة', 520, 44], [me().name, 660, 80], [line, 820, 44], [extra, 940, 64]]
    .forEach(([t, y, z]) => { g.font = `700 ${z}px sans-serif`; g.fillText(t, 877, y, 1550); });
  savePDF([c], 'certificate.pdf', 842, 595);
}
const courseDone = c => { const ls = state.lessons[c.id] || []; return ls.length > 0 && ls.every(l => state.progress[l.id]?.is_done); };
const courseCert = id => { const c = state.courses.find(x => x.id === id); if (c && courseDone(c)) certificate(`لإتمام كورس «${c.title}»`, 'بنجاح 🎓'); };
function examCert(id) { const x = state.results.find(z => z.id == id); if (x?.exam_id && x.score >= PASS) certificate(`لاجتياز «${resultTitle(x)}»`, `بنسبة ${x.score}%`); }

// ===== 67+75: سجل المحاولات والتطور =====
function resultsBox() {
  setTimeout(loadCompare);
  const rows = state.results.slice(0, SHOWN).map(x => `<div class="li"><span><b>${esc(resultTitle(x))}</b> — ${x.status === 'graded' ? x.score + '%' : 'قيد التصحيح'}<br><small class="mu">المحاولة ${x.attempt_no || 1} · دخول ${new Date(x.started_at || x.created_at).toLocaleString('ar-EG', { dateStyle: 'medium', timeStyle: 'short' })}${x.duration_sec != null ? ` · الوقت ${mmss2(x.duration_sec)}` : ''}${x.total_q ? ` · حليت ${x.solved} من ${x.total_q}` : ''}</small></span><a class="btn s ot" href="#/review/${x.id}">مراجعة</a></div>`).join('');
  const certs = state.courses.filter(c => enrolled(c.id) && courseDone(c)).map(c => `<button class="btn s" onclick="courseCert('${esc(c.id)}')">🎓 شهادة «${esc(c.title)}»</button>`).join(' ');
  return card('سجل المحاولات', (rows || '<p class="mu">لسه مفيش نتائج</p>') + (state.results.length > SHOWN ? '<button class="btn s ot" onclick="SHOWN+=20;render()">عرض المزيد</button>' : ''))
    + card('مستواي مقارنة بالدفعة', '<div id="cmp">جاري التحميل…</div>') + (certs ? card('شهاداتي', certs) : '');
}
async function loadCompare() {
  const r = await MT.sb.rpc('mt_exam_compare'), el = $('#cmp');
  if (!el) return;
  const d = (r.data || []).slice(-15);
  if (r.error || !d.length) return el.textContent = r.error ? 'تعذر التحميل' : 'حل امتحان عشان يظهر الرسم';
  const x = i => d.length === 1 ? 160 : 10 + i * 300 / (d.length - 1), y = v => 110 - v;
  const line = (k, color, dash) => `<polyline fill="none" stroke="${color}" stroke-width="2" ${dash} points="${d.map((p, i) => p[k] == null ? '' : `${x(i)},${y(p[k])}`).join(' ')}"/>` + d.map((p, i) => p[k] == null ? '' : `<circle cx="${x(i)}" cy="${y(p[k])}" r="3" fill="${color}"/>`).join('');
  // الأقدم على اليمين
  el.innerHTML = `<svg viewBox="0 0 320 120" style="width:100%;direction:ltr" role="img" aria-label="تطور درجاتي ومتوسط الدفعة"><g transform="translate(320,0) scale(-1,1)">${line('avg', '#f59e0b', 'stroke-dasharray="5 4"')}${line('mine', '#168a4a', '')}</g></svg><p class="mu">🟢 درجتك · 🟠 متوسط الدفعة</p>`
    + d.slice().reverse().map(p => `<div class="li"><span>${esc(p.title)}</span><span>${p.mine}%${p.avg == null ? '' : ` · المتوسط ${p.avg}%`}</span></div>`).join('');
}

// ===== 66+68: صفحات الطالب =====
async function loadExams() {
  const r = await MT.sb.from('exams').select('*').order('starts_at', { ascending: false }).limit(50);
  if (!r.error) state.exams = r.data;
  const el = $('#exl');
  if (!el) return;
  const now = Date.now(), list = (r.data || []).filter(e => state.user.role === 'admin' || !e.grade || e.grade === state.user.grade);
  el.innerHTML = list.map(e => {
    const s = Date.parse(e.starts_at), end = s + e.minutes * 60000, done = state.results.find(x => x.exam_id === e.id);
    const act = done ? `<a class="btn s ot" href="#/review/${done.id}">نتيجتي</a>` : now >= s && now < end ? `<button class="btn s" onclick="beginExam('${esc(e.id)}')">ادخل الامتحان</button>` : '';
    return `<div class="li"><span><b>${esc(e.title)}</b><br><small class="mu">${new Date(s).toLocaleString('ar-EG', { dateStyle: 'full', timeStyle: 'short' })} · ${e.minutes} دقيقة</small></span><span class="row">${act}${now >= end ? `<button class="btn s ot" onclick="showRank('${esc(e.id)}')">الأوائل</button>` : ''}</span></div><div id="rk_${esc(e.id)}"></div>`;
  }).join('') || '<p class="mu">مفيش امتحانات شاملة دلوقتي</p>';
}
async function showRank(id) {
  const r = await MT.sb.rpc('mt_exam_rank', { p_exam: id }), el = $('#rk_' + id), d = r.data;
  if (!el) return;
  if (r.error || !d.ok) return toast(d?.msg || 'تعذر التحميل');
  el.innerHTML = d.top.map(t => `<div class="li"><span>${t.pos}. ${esc(t.name)}</span><span>${t.score}% · ${mmss2(t.sec)}</span></div>`).join('') + `<p class="mu">عدد الممتحنين ${d.count}${d.mine ? ` · ترتيبك ${d.mine}` : ''}</p>`;
}
async function loadMistakes() {
  const r = await MT.sb.rpc('mt_mistake_count'), el = $('#mst');
  if (!el) return;
  el.innerHTML = r.error ? 'تعذر التحميل' : r.data ? `<p>عندك <b>${r.data}</b> سؤال غلطت فيه. السؤال بيتشال لما تجاوبه صح.</p><button class="btn" onclick="beginExam('practice',true)">امتحان من غلطاتي</button>` : '<p class="ok">مفيش غلطات متسجلة 👏</p>';
}

// ===== 70+71+72: محرر الأسئلة (للأدمن) =====
let EQ = null; // السؤال اللي بيتعدل
const target = () => EL?.startsWith('x') ? { exam_id: EL, lesson_id: null } : { lesson_id: EL, exam_id: null };
const rowsHint = { mcq: 'اختيار في كل سطر، وحط * قبل الصح', tf: '', fill: 'الإجابات المقبولة، كل واحدة في سطر', order: 'العناصر بالترتيب الصحيح، كل عنصر في سطر', match: 'كل سطر: العنصر = المقابل له', essay: 'نموذج الإجابة (للتصحيح بالذكاء الاصطناعي)' };
const toLines = q => q.type === 'mcq' ? (q.options || []).map((o, j) => (j === +q.correct_answer ? '*' : '') + o).join('\n') : q.type === 'fill' ? q.key.accept.join('\n') : q.type === 'order' ? q.key.items.join('\n') : q.type === 'match' ? q.key.pairs.map(p => p.join(' = ')).join('\n') : q.key?.model || '';
function editorCard() {
  const q = EQ || { type: 'mcq', points: 1 };
  return `<div class="card qed"><h3>${EQ ? 'تعديل السؤال' : 'سؤال جديد'}</h3><div class="row"><label>النوع<select id="qtype" onchange="typeHint()">${Object.entries(TYPES).map(([k, v]) => `<option value="${k}" ${q.type === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label><label>الدرجة<input id="qpts" type="number" min="0.5" step="0.5" value="${q.points}"></label></div>
    <label>قطعة مشتركة (اختياري، بتفضل للسؤال اللي بعده)<textarea id="qpsg" rows="3">${esc(q.passage ?? window.lastPsg ?? '')}</textarea></label>
    <label>نص السؤال<textarea id="qt" rows="2">${esc(q.question_text || '')}</textarea></label>
    <label id="qrl">الإجابات<textarea id="qrows" rows="4">${esc(EQ ? toLines(q) : '')}</textarea></label>
    <label id="qtfl">الإجابة<select id="qtf"><option value="0">صح</option><option value="1" ${q.type === 'tf' && +q.correct_answer === 1 ? 'selected' : ''}>خطأ</option></select></label>
    <label>إضافة صورة (للسؤال أو لاختيار)<span class="row"><select id="qimgto"><option value="qt">السؤال</option><option value="qrows">آخر سطر في الإجابات</option><option value="qpsg">القطعة</option></select><input type="file" accept="image/*" onchange="addImage(this)"></span></label>
    <label>التفسير (اختياري)<textarea id="qexp" rows="2">${esc(q.explanation || '')}</textarea></label>
    <label>تفسير فيديو أو صوت (رابط يوتيوب/Drive أو ملف)<input id="qxu" dir="ltr" value="${esc(q.explain_url || '')}"><span class="row"><input type="file" accept="audio/*" onchange="uploadExplain(this.files[0])"><button class="btn s ot" onclick="toggleRecord(this)">🎙️ سجّل صوتك</button></span></label>
    <div class="row"><button class="btn" onclick="saveQ(this)">${EQ ? 'حفظ التعديل' : 'إضافة السؤال'}</button>${EQ ? '<button class="btn ot" onclick="EQ=null;render()">إلغاء</button>' : ''}</div></div>`;
}
function typeHint() {
  const t = $('#qtype').value;
  $('#qrl').hidden = !rowsHint[t]; $('#qtfl').hidden = t !== 'tf';
  $('#qrows').placeholder = rowsHint[t];
}
async function addImage(inp) {
  const f = inp.files[0];
  if (!f) return;
  const up = await uploadMedia(f, 'questions');
  if (!up.ok) return toast(up.msg);
  const el = $('#' + $('#qimgto').value);
  el.value = `${el.value.replace(/\n+$/, '')} [img]${up.url}[/img]`.trim();
  inp.value = ''; toast('اتضافت الصورة');
}
function buildQ() {
  const type = $('#qtype').value, text = $('#qt').value.trim(), lines = $('#qrows').value.split('\n').map(s => s.trim()).filter(Boolean);
  const points = +$('#qpts').value;
  if (!text) return 'اكتب نص السؤال';
  if (!(points > 0)) return 'الدرجة لازم تكون أكبر من صفر';
  const q = { type, question_text: text, points, passage: $('#qpsg').value.trim() || null, explanation: $('#qexp').value.trim() || null, options: null, correct_answer: null, key: null };
  if (type === 'mcq') {
    const c = lines.findIndex(x => x.startsWith('*'));
    if (lines.length < 2 || c < 0 || lines.filter(x => x.startsWith('*')).length > 1) return 'اكتب اختيارين على الأقل وعلّم واحد صح بـ *';
    q.options = lines.map(x => x.replace(/^\*\s*/, '')); q.correct_answer = c;
  } else if (type === 'tf') { q.options = ['صح', 'خطأ']; q.correct_answer = +$('#qtf').value; }
  else if (type === 'fill') { if (!lines.length) return 'اكتب الإجابة المقبولة'; q.key = { accept: lines }; }
  else if (type === 'order') { if (lines.length < 2 || new Set(lines).size !== lines.length) return 'عنصرين مختلفين على الأقل'; q.key = { items: lines }; }
  else if (type === 'match') {
    const pairs = lines.map(x => { const i = x.indexOf(' = '); return i > 0 ? [x.slice(0, i).trim(), x.slice(i + 3).trim()] : null; });
    if (pairs.length < 2 || pairs.includes(null) || new Set(pairs.map(p => p[1])).size !== pairs.length) return 'اكتب زوجين على الأقل بصيغة: عنصر = مقابل (من غير تكرار)';
    q.key = { pairs };
  }
  else if (type === 'essay' && lines.length) q.key = { model: lines.join('\n') };
  q.explain_url = $('#qxu').value.trim() || null;
  if (q.explain_url && !safeUrl(q.explain_url)) return 'رابط التفسير لازم https';
  return q;
}
async function saveQ(btn) {
  if (!EL) return toast('اختار الامتحان الأول');
  const q = buildQ();
  if (typeof q === 'string') return toast(q);
  btn.disabled = true;
  const r = EQ ? await MT.sb.from('questions').update(q).eq('id', EQ.id).select()
    : await MT.sb.from('questions').insert({ ...q, ...target(), sort_order: Math.max(0, ...QS.map(x => x.sort_order || 0)) + 1 }).select();
  btn.disabled = false;
  if (r.error || !r.data.length) return alertM('فشل الحفظ', r.error?.message || 'راجع الصلاحيات');
  window.lastPsg = q.passage || ''; EQ = null; toast('اتحفظ ✅'); await again();
}
function editQ(id) { EQ = QS.find(x => x.id === id); render(); $('.qed')?.scrollIntoView(); }
async function qDel(id) {
  if (!await modal({ t: 'مسح السؤال', y: 'امسح' })) return;
  const r = await MT.sb.from('questions').delete().eq('id', id).select();
  if (r.error || !r.data.length) return alertM('المسح فشل', r.error?.message || 'الصلاحيات مانعة');
  await again();
}
function previewExam() {
  if (!QS.length) return toast('مفيش أسئلة محفوظة');
  const m = document.createElement('div');
  m.className = 'mdl';
  m.innerHTML = `<div class="mb wide">${QS.map((q, i) => qCard(q, i)).join('')}<button class="btn b" style="margin-top:12px">إغلاق</button></div>`;
  m.querySelector(':scope > .mb > button').onclick = () => m.remove();
  document.body.append(m);
}
const localDT = v => v ? new Date(Date.parse(v) - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '';
function examEditor() {
  setTimeout(async () => { await loadAdminExams(); if ($('#qtype')) typeHint(); });
  const l = allLessons().find(x => x.id === EL);
  const settings = l ? `<div class="row"><label>النوع<select id="emode"><option value="homework">واجب (تصحيح فوري)</option><option value="exam" ${l.exam_mode === 'exam' ? 'selected' : ''}>امتحان (محاولة واحدة)</option></select></label><label>المدة بالدقائق (فاضي = مفتوح)<input id="emin" type="number" min="1" value="${l.exam_minutes || ''}"></label><label>الإجابات تظهر بعد<input id="eclose" type="datetime-local" value="${localDT(l.exam_closes)}"></label></div><button class="btn s" onclick="saveExamSettings()">حفظ إعدادات الامتحان</button>` : '';
  return card('الامتحانات الشاملة', `<input id="xtitle" placeholder="اسم الامتحان"><div class="row"><label>الصف<select id="xgrade"><option value="">كل الصفوف</option>${gradeOpts()}</select></label><label>الميعاد<input id="xat" type="datetime-local"></label><label>المدة (دقيقة)<input id="xmin" type="number" min="1" value="60"></label></div><button class="btn s" onclick="addExam()">إنشاء</button><div id="axl"></div>`)
    + card('الأسئلة', `<select id="eref" onchange="EL=this.value;EQ=null;again()"><option value="">اختار حصة أو امتحان</option><optgroup label="امتحانات شاملة">${(state.exams || []).map(e => `<option value="${esc(e.id)}" ${EL === e.id ? 'selected' : ''}>${esc(e.title)}</option>`).join('')}</optgroup><optgroup label="الحصص">${opts(allLessons(), EL)}</optgroup></select>${EL ? settings + editorCard() + `<div class="row"><button class="btn ot" onclick="previewExam()">معاينة</button></div>` + QS.map((q, i) => `<div class="card" style="margin-top:8px"><div class="row sp"><b>${i + 1}. ${qText(q.question_text)}</b><span class="tag">${TYPES[q.type] || q.type} · ${q.points} درجة</span></div>${q.passage ? '<small class="mu">📄 مرتبط بقطعة</small>' : ''}<div class="row"><button class="btn s ot" onclick="editQ(${q.id})">تعديل</button><button class="btn s ot" onclick="toBank(${q.id})">للبنك</button><button class="btn s r" onclick="qDel(${q.id})">مسح</button></div></div>`).join('') : ''}`);
}
async function loadAdminExams() {
  const had = JSON.stringify(state.exams || []);
  const r = await MT.sb.from('exams').select('*').order('starts_at', { ascending: false }).limit(100);
  if (r.error) return;
  state.exams = r.data;
  if (JSON.stringify(r.data) !== had) return render();
  if ($('#axl')) $('#axl').innerHTML = r.data.map(e => `<div class="li"><span>${esc(e.title)}<br><small class="mu">${new Date(e.starts_at).toLocaleString('ar-EG')} · ${e.minutes} دقيقة · ${esc(e.grade || 'كل الصفوف')}</small></span><button class="btn s r" onclick="delExam('${esc(e.id)}')">مسح</button></div>`).join('');
}
async function addExam() {
  const title = $('#xtitle').value.trim(), at = $('#xat').value, minutes = Math.floor(+$('#xmin').value);
  if (!title || !at || !(minutes > 0)) return toast('اكتب الاسم والميعاد والمدة');
  const id = 'x' + Date.now(), r = await MT.sb.from('exams').insert({ id, title, grade: $('#xgrade').value || null, starts_at: new Date(at).toISOString(), minutes });
  if (r.error) return alertM('فشل الإنشاء', r.error.message);
  EL = id; EQ = null; await again(); toast('اتعمل، ضيف الأسئلة ✅');
}
async function delExam(id) {
  if (!await modal({ t: 'مسح الامتحان', m: 'هيتمسح بأسئلته ونتائجه.', y: 'امسح' })) return;
  const r = await MT.sb.from('exams').delete().eq('id', id);
  if (r.error) return toast('فشل المسح');
  if (EL === id) EL = '';
  await again();
}
async function saveExamSettings() {
  const close = $('#eclose').value;
  const r = await MT.sb.from('lessons').update({ exam_mode: $('#emode').value, exam_minutes: Math.floor(+$('#emin').value) || null, exam_closes: close ? new Date(close).toISOString() : null }).eq('id', EL).select();
  if (r.error || !r.data.length) return toast('فشل الحفظ');
  toast('اتحفظ ✅'); await syncAll(true); render();
}
