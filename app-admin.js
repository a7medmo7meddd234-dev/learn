/* الدفعة 7: الذكاء الاصطناعي، تفسير الفيديو/الصوت، المساعدين، ولي الأمر، ملف الطالب، الاستيراد */
const PERMS = { students: 'الطلاب', wallet: 'شحن المحافظ', support: 'الدعم', grading: 'التصحيح' };
const ai = async body => {
  const r = await MT.sb.functions.invoke('ai', { body });
  return r.error ? { ok: false, msg: 'الذكاء الاصطناعي مش متاح' } : r.data;
};
const rpcx = async (n, a) => { const r = await MT.sb.rpc(n, a); return r.error ? { error: r.error.message } : r.data; };
function popup(html) {
  const m = document.createElement('div');
  m.className = 'mdl';
  m.innerHTML = `<div class="mb wide">${html}<button class="btn b ot close" style="margin-top:12px">إغلاق</button></div>`;
  m.querySelector('.close').onclick = () => m.remove();
  document.body.append(m);
  return m;
}
const when = t => new Date(t).toLocaleString('ar-EG', { dateStyle: 'medium', timeStyle: 'short' });

// ===== 76: تفسير فيديو أو صوت =====
function explainMedia(url) {
  const u = safeUrl(url);
  if (!u) return '';
  const y = ytid(u), d = gdid(u);
  if (y || d) return `<div class="pl" style="margin-top:8px"><iframe sandbox="allow-scripts allow-same-origin allow-presentation" allow="encrypted-media;fullscreen" src="${y ? 'https://www.youtube-nocookie.com/embed/' + y + '?rel=0' : 'https://drive.google.com/file/d/' + d + '/preview'}"></iframe></div>`;
  return `<audio controls controlsList="nodownload" preload="none" src="${esc(u)}" style="width:100%;margin-top:8px"></audio>`;
}
async function uploadExplain(file) {
  toast('جاري رفع التسجيل...');
  const up = await uploadMedia(file, 'explain');
  if (!up.ok) return toast(up.msg);
  $('#qxu').value = up.url; toast('اترفع ✅ احفظ السؤال');
}
let recorder;
async function toggleRecord(btn) {
  if (recorder?.state === 'recording') return recorder.stop();
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true }), chunks = [];
    recorder = new MediaRecorder(stream);
    recorder.ondataavailable = e => chunks.push(e.data);
    recorder.onstop = () => {
      stream.getTracks().forEach(t => t.stop()); btn.textContent = '🎙️ سجّل صوتك';
      const mp4 = recorder.mimeType.includes('mp4');
      uploadExplain(new File(chunks, mp4 ? 'explain.m4a' : 'explain.webm', { type: mp4 ? 'audio/mp4' : 'audio/webm' }));
    };
    recorder.start(); btn.textContent = '⏹️ إيقاف التسجيل';
  } catch (e) { toast('الميكروفون مش متاح'); }
}

// ===== 78: شرح الخطأ وتوليد الأسئلة =====
async function explainWrong(btn, result_id, question_id) {
  btn.disabled = true; btn.textContent = 'جاري الشرح...';
  const r = await ai({ action: 'explain', result_id, question_id });
  if (!r.ok) { btn.disabled = false; btn.textContent = '🤖 اشرحلي'; return toast(r.msg); }
  btn.insertAdjacentHTML('afterend', `<div class="msg a">${esc(r.text)}<br><small class="mu">شرح آلي، راجعه مع المدرس لو مش متأكد</small></div>`);
  btn.remove();
}
let generated = [];
async function pdfToText(inp) {
  const f = inp.files[0];
  if (!f) return;
  try {
    await loadPdfJs();
    const doc = await pdfjsLib.getDocument({ data: await f.arrayBuffer(), isEvalSupported: false }).promise;
    let t = '';
    for (let i = 1; i <= Math.min(doc.numPages, 30) && t.length < 20000; i++) t += (await (await doc.getPage(i)).getTextContent()).items.map(x => x.str).join(' ') + '\n';
    $('#gtext').value = t.trim();
    if (!t.trim()) toast('الملف صور مش نص، الصق النص يدوي');
  } catch (e) { toast('تعذر قراءة الملف'); }
}
async function generateQs(btn) {
  const text = $('#gtext').value.trim();
  if (!EL) return toast('اختار الحصة أو الامتحان الأول');
  if (text.length < 100) return toast('النص قصير');
  btn.disabled = true;
  const r = await ai({ action: 'generate', text, count: +$('#gnum').value });
  btn.disabled = false;
  if (!r.ok) return toast(r.msg);
  generated = (r.questions || []).filter(q => q.question_text && q.options?.length >= 2 && q.options[q.correct_answer] !== undefined);
  $('#gout').innerHTML = generated.map((q, i) => `<label class="li"><span><input type="checkbox" value="${i}" checked> ${esc(q.question_text)}<br><small class="mu">✔ ${esc(q.options[q.correct_answer])} — ${esc(q.options.join(' / '))}</small></span></label>`).join('') + (generated.length ? '<button class="btn" onclick="addGenerated(this)">ضيف المحدد بعد المراجعة</button>' : '<p>مفيش أسئلة صالحة</p>');
}
async function addGenerated(btn) {
  let n = Math.max(0, ...QS.map(x => x.sort_order || 0));
  const rows = [...document.querySelectorAll('#gout input:checked')].map(i => generated[i.value]).map(q => ({ ...target(), type: 'mcq', points: 1, question_text: q.question_text, options: q.options.map(String), correct_answer: +q.correct_answer, explanation: q.explanation || null, sort_order: ++n }));
  if (!rows.length) return;
  btn.disabled = true;
  const r = await MT.sb.from('questions').insert(rows);
  if (r.error) return alertM('فشل الحفظ', r.error.message);
  toast('اتضافت ✅'); await again();
}

// ===== 77+80: التصحيح وأصعب الأسئلة =====
async function aiSuggest(btn, id) {
  btn.disabled = true;
  const r = await ai({ action: 'grade', result_id: id });
  btn.disabled = false;
  if (!r.ok) return toast(r.msg);
  if (r.graded) { toast('اتصحح آلياً ✅'); return again(); }
  const f = Object.values(r.feedback || {});
  if (!f.length) return toast('محتاج نموذج إجابة، أو الإجابة صورة');
  $('#g' + id).value = f.reduce((t, x) => t + x.score, 0);
  btn.insertAdjacentHTML('afterend', `<div class="msg a">${f.map(x => `${x.score}/${x.max}: ${esc(x.note)}`).join('<br>')}</div>`);
}
async function loadHard() {
  const d = await rpcx('mt_hard_questions'), el = $('#hard');
  if (el) el.innerHTML = d.error ? 'تعذر التحميل' : d.map(x => `<div class="li"><span>${qText(x.question)}</span><b class="err">${x.wrong}% غلط <small class="mu">(${x.n})</small></b></div>`).join('') || '<p class="mu">يظهر بعد ما 3 طلاب على الأقل يحلوا السؤال</p>';
}

// ===== 87: قوالب واتساب =====
const DEFAULT_WA = [
  { name: 'تقرير الدرجات', text: 'ولي أمر الطالب {student}\nآخر الدرجات:\n{grades}\nالنقاط: {points}\n{site}' },
  { name: 'تقرير الغياب', text: 'ولي أمر الطالب {student}\nحصص لسه ما خلصهاش:\n{absent}\nبرجاء المتابعة. {site}' }
];
const templates = () => state.settings.wa_templates?.length ? state.settings.wa_templates : DEFAULT_WA;
async function parentMessage(s) {
  if (!s.parent_phone) return toast('مفيش رقم ولي أمر');
  const [res, en, pr] = await Promise.all(['exam_results', 'enrollments', 'progress'].map(t => MT.sb.from(t).select('*').eq('user_id', s.id)));
  if (res.error || en.error || pr.error) return toast('تعذر تحميل البيانات');
  const ids = en.data.map(e => e.course_id), ls = (await MT.lessonsFor(ids)).data || [];
  const done = new Set(pr.data.filter(p => p.is_done).map(p => p.lesson_id));
  const vals = {
    student: s.name, points: s.points ?? 0, site: SITE_NAME,
    grades: res.data.sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 6).map(r => `• ${resultTitle(r)}: ${r.status === 'graded' ? r.score + '%' : 'قيد التصحيح'}`).join('\n') || 'لا يوجد',
    absent: ls.filter(l => !done.has(l.id)).slice(0, 15).map(l => '• ' + l.title).join('\n') || 'لا يوجد'
  };
  const fill = t => t.replace(/\{(student|points|site|grades|absent)\}/g, (_, k) => vals[k]);
  popup(`<h3>رسالة لولي أمر ${esc(s.name)} ${s.parent_verified ? '✅' : '(الرقم غير مؤكد)'}</h3>${templates().map(t => `<div class="card" style="margin-bottom:8px"><b>${esc(t.name)}</b><p class="mu" style="white-space:pre-wrap">${esc(fill(t.text))}</p><a class="btn s" target="_blank" rel="noopener" href="${esc(waLink(s.parent_phone, fill(t.text)))}">إرسال واتساب</a></div>`).join('')}`);
}
async function saveTemplates() {
  const wa_templates = [...document.querySelectorAll('.wat')].map(e => ({ name: e.querySelector('input').value.trim(), text: e.querySelector('textarea').value.trim() })).filter(t => t.name && t.text);
  const r = await MT.sb.from('settings').update({ wa_templates, ai_grading: $('#st_ai').value }).eq('id', 1).select().single();
  if (r.error) return toast('فشل الحفظ');
  applySettings(r.data); toast('تم ✅'); render();
}

// ===== 86: كود ولي الأمر =====
async function otpRequest() {
  const r = await rpcx('parent_otp_request');
  toast(r.ok ? 'الإدارة هتبعت الكود على واتساب ولي أمرك' : r.msg || 'تعذر الطلب');
}
async function otpVerify() {
  const r = await rpcx('parent_otp_verify', { p_code: $('#otp').value });
  if (!r.ok) return toast(r.msg || 'تعذر التأكيد');
  toast('اتأكد رقم ولي الأمر ✅'); state.user.parent_verified = true; render();
}
async function loadOtps() {
  const d = await rpcx('staff_otps'), el = $('#otps');
  if (el) el.innerHTML = d.error ? 'تعذر التحميل' : d.map(x => `<div class="li"><span>${esc(x.name)} — ${esc(x.phone)}</span><a class="btn s" target="_blank" rel="noopener" href="${esc(waLink(x.phone, `كود تأكيد رقم ولي أمر ${x.name} في ${SITE_NAME}: ${x.code}\nاديه للطالب يكتبه في حسابه.`))}">أرسل الكود</a></div>`).join('') || '<p class="mu">مفيش طلبات</p>';
}

// ===== 91+92+94: ملف الطالب =====
async function studentAct(id, action, value) {
  const r = await rpcx('staff_student_action', { p_user: id, p_action: action, p_value: value == null ? null : String(value) });
  toast(r.ok ? 'تم ✅' : r.msg || 'فشل التنفيذ');
  return r.ok;
}
async function askPassword(id) {
  const v = await modal({ t: 'كلمة مرور جديدة للطالب', f: 1, ph: '6 حروف على الأقل', y: 'تغيير' });
  if (v) await studentAct(id, 'password', v);
}
async function showTimeline(id) {
  const d = await rpcx('mt_timeline', { p_user: id });
  if (d.error) return toast('تعذر التحميل');
  popup('<h3>سجل النشاط</h3>' + (d.map(x => `<div class="li"><span>${esc(x.text)}</span><small class="mu">${when(x.at)}</small></div>`).join('') || '<p class="mu">لا يوجد</p>'));
}

// ===== 96: الاستيراد والتصدير =====
function parseCSV(t) {
  const rows = [[]];
  let f = '', q = false;
  t = t.replace(/^\ufeff/, '').replace(/\r\n?/g, '\n');
  const sep = t.split('\n')[0].includes(';') ? ';' : ',';
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c === '"' && t[i + 1] === '"') { f += '"'; i++; } else if (c === '"') q = false; else f += c; }
    else if (c === '"') q = true;
    else if (c === sep || c === '\n') { rows.at(-1).push(f.trim()); f = ''; if (c === '\n') rows.push([]); }
    else f += c;
  }
  rows.at(-1).push(f.trim());
  const [head, ...body] = rows.filter(r => r.some(Boolean));
  const AL = { 'الاسم': 'name', 'الموبايل': 'phone', 'ولي الأمر': 'parent_phone', 'الصف': 'grade', 'المحافظة': 'governorate', 'كلمة المرور': 'password', 'العنوان': 'title', 'الدرجة': 'score', 'من': 'max' };
  const keys = head.map(h => AL[h] || h.toLowerCase());
  return body.map(r => Object.fromEntries(keys.map((k, i) => [k, (r[i] || '').replace(/^'(?=[=+\-@])/, '')])));
}
function downloadCSV(name, rows) {
  const cell = x => { let s = String(x ?? ''); if (/^[=+\-@]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\ufeff' + rows.map(r => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
  a.download = name; document.body.append(a); a.click(); a.remove();
}
// Excel بيشيل الصفر اللي في أول الرقم
const fixPhone = p => { const n = normPhone(p); return !validPhone(n) && validPhone('0' + n) ? '0' + n : n; };
async function importCSV(inp, kind) {
  const f = inp.files[0];
  inp.value = '';
  if (!f) return;
  const rows = parseCSV(await f.text()).map(r => ({ ...r, phone: fixPhone(r.phone), parent_phone: r.parent_phone ? fixPhone(r.parent_phone) : '' }));
  if (!rows.length || !rows[0].phone) return toast('الملف لازم فيه عمود الموبايل');
  if (!await modal({ t: 'استيراد', m: rows.length + ' صف. متابعة؟', y: 'استورد' })) return;
  if (kind === 'new') return createStudents(rows);
  const r = await rpcx('admin_import_rows', { p_kind: kind, p_rows: rows });
  if (!r.ok) return alertM('فشل الاستيراد', r.msg || r.error);
  await alertM('خلص الاستيراد', `${r.done} صف اتحفظ${r.missed.length ? '، ومتسابش: ' + r.missed.slice(0, 20).join('، ') : ''}`);
  await again();
}
async function createStudents(rows) {
  // عميل منفصل عشان جلسة الأدمن ماتتغيرش
  const C = window.MT_CONFIG, tmp = supabase.createClient(C.SUPABASE_URL, C.SUPABASE_ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false, storageKey: 'mt-import' } });
  const report = [['الموبايل', 'كلمة المرور', 'النتيجة']];
  for (const [i, x] of rows.entries()) {
    toast(`جاري الإنشاء ${i + 1} من ${rows.length}`);
    const pass = x.password?.length >= 6 ? x.password : Array.from(crypto.getRandomValues(new Uint32Array(8)), n => 'abcdefghjkmnpqrstuvwxyz23456789'[n % 31]).join('');
    if (!validPhone(x.phone) || !x.name) { report.push([x.phone, '', 'بيانات ناقصة']); continue; }
    const r = await tmp.auth.signUp({ email: `${x.phone}@${C.EMAIL_DOMAIN}`, password: pass, options: { data: { phone: x.phone, name: x.name, parent_phone: x.parent_phone, grade: x.grade || grades()[0], governorate: x.governorate || '' } } });
    if (r.error) { report.push([x.phone, '', r.error.message]); if (r.error.status === 429) break; continue; }
    const ok = await MT.sb.rpc('admin_approve', { p_user: r.data.user.id });
    report.push([x.phone, pass, ok.error ? 'اتعمل، محتاج تفعيل' : 'تم']);
  }
  downloadCSV('new-students.csv', report);
  await again();
}
async function exportGrades() {
  const users = await everyone(), by = Object.fromEntries(users.map(u => [u.id, u]));
  const all = [];
  for (let from = 0; ; from += 1000) {
    const r = await MT.sb.from('exam_results').select('user_id, lesson_id, exam_id, score, status, attempt_no, created_at').order('id').range(from, from + 999);
    if (r.error) return toast('تعذر التصدير');
    all.push(...r.data);
    if (r.data.length < 1000) break;
  }
  downloadCSV('grades.csv', [['الاسم', 'الموبايل', 'الامتحان', 'الدرجة', 'المحاولة', 'التاريخ'], ...all.map(x => [by[x.user_id]?.name, by[x.user_id]?.phone, resultTitle(x), x.status === 'graded' ? x.score : 'قيد التصحيح', x.attempt_no, when(x.created_at)])]);
}

// ===== 88: لوحة المساعد =====
function staffPage(u) {
  if (u.role !== 'assistant') { location.hash = '#/home'; return ''; }
  const has = p => u.perms?.includes(p);
  setTimeout(() => { has('students') && loadOtps(); has('support') && staffTickets(); has('grading') && staffEssays(); });
  return (has('students') || has('wallet') ? card('الطلاب', '<div class="row"><input id="sfq" placeholder="اسم أو رقم أو كود"><button class="btn s" onclick="staffSearch()">بحث</button></div><div id="sfl"></div>') : '')
    + (has('students') ? card('أكواد ولي الأمر', '<div id="otps"></div>') : '')
    + (has('support') ? card('الدعم', '<div id="sft"></div>') : '') + (has('grading') ? card('مقالي للتصحيح', '<div id="sfe"></div>') : '');
}
let staffList = [];
async function staffSearch() {
  const d = await rpcx('staff_students', { p_q: $('#sfq').value }), el = $('#sfl'), has = p => state.user.perms?.includes(p);
  if (d.error) return el.textContent = 'تعذر البحث';
  staffList = d;
  el.innerHTML = d.map((s, i) => `<div class="li"><span><b>${esc(s.name)}</b><br><small class="mu">${esc(s.phone)} · ${esc(s.grade || '')} · ${esc(s.governorate || '')}${s.wallet == null ? '' : ' · ' + N(s.wallet) + ' جنيه'}</small></span><span class="row">${has('students') ? `${s.is_approved ? '' : `<button class="btn s" onclick="studentAct('${s.id}','approve').then(staffSearch)">قبول</button>`}<select onchange="studentAct('${s.id}','grade',this.value)"><option value="">الصف</option>${gradeOpts(s.grade)}</select><button class="btn s ot" onclick="askPassword('${s.id}')">كلمة السر</button><button class="btn s ot" onclick="studentAct('${s.id}','unbind')">فك الجهاز</button><button class="btn s ot" onclick="showTimeline('${s.id}')">السجل</button>` : ''}${has('wallet') ? `<button class="btn s" onclick="staffCharge('${s.id}')">شحن</button>` : ''}</span></div>`).join('') || '<p class="mu">مفيش نتيجة</p>';
}
async function staffCharge(id) {
  const v = +await modal({ t: 'شحن رصيد', f: 1, num: 1, ph: 'المبلغ', y: 'شحن' });
  if (v > 0 && await studentAct(id, 'charge', v)) staffSearch();
}
async function staffTickets() {
  const d = await rpcx('staff_tickets'), el = $('#sft');
  if (!el) return;
  el.innerHTML = d.error ? 'تعذر التحميل' : d.map(t => `<div class="card" style="margin-bottom:8px"><b>${esc(t.title)}</b> — ${esc(t.name)}${(t.msgs || []).map(m => `<div class="msg ${m.role === 'admin' ? 'a' : ''}">${qText(m.body)}</div>`).join('')}<textarea id="tr_${t.id}" placeholder="الرد"></textarea><button class="btn s" onclick="staffReply('${t.id}')">رد</button> <button class="btn s ot" onclick="staffReply('${t.id}',true)">إغلاق</button></div>`).join('') || '<p class="mu">مفيش تذاكر مفتوحة</p>';
}
async function staffReply(id, close = false) {
  const r = await rpcx('staff_ticket', { p_id: String(id), p_body: $('#tr_' + id).value, p_close: close });
  if (!r.ok) return toast(r.msg || 'فشل');
  staffTickets();
}
async function staffEssays() {
  const d = await rpcx('staff_essays'), el = $('#sfe');
  if (!el) return;
  el.innerHTML = d.error ? 'تعذر التحميل' : d.map(r => `<div class="card" style="margin-bottom:8px"><b>${esc(r.name)}</b>${(r.questions || []).filter(q => q.type === 'essay').map(q => `<p>${qText(q.question_text)} (${q.points} درجة)</p><div class="msg">${qText(r.answers?.[q.id] || 'لم يجب')}</div>`).join('')}<input id="g${r.id}" type="number" placeholder="مجموع درجة المقالي"><button class="btn s ot" onclick="aiSuggest(this,${r.id})">🤖 اقتراح</button> <button class="btn s" onclick="staffGrade(${r.id})">اعتماد</button></div>`).join('') || '<p class="mu">مفيش</p>';
}
async function staffGrade(id) {
  const r = await rpcx('staff_grade', { p_result: id, p_points: $('#g' + id).value === '' ? null : +$('#g' + id).value });
  if (!r.ok) return toast(r.msg || 'فشل');
  staffEssays();
}

// ===== 88+89: إدارة المساعدين =====
async function saveAssistant(phone) {
  const p = phone || normPhone($('#asp').value), perms = phone ? [] : [...document.querySelectorAll('.asperm:checked')].map(i => i.value);
  if (!phone && !perms.length) return toast('اختار صلاحية واحدة على الأقل');
  const r = await rpcx('admin_set_assistant', { p_phone: p, p_perms: perms });
  if (!r.ok) return toast(r.msg || 'فشل');
  toast('تم ✅'); loadAssistants();
}
async function loadAssistants() {
  const r = await MT.sb.from('profiles').select('name, phone, perms').eq('role', 'assistant'), el = $('#asl');
  if (el) el.innerHTML = r.error ? 'تعذر التحميل' : r.data.map(a => `<div class="li"><span>${esc(a.name)} (${esc(a.phone)})<br><small class="mu">${a.perms.map(p => PERMS[p] || p).join('، ')}</small></span><button class="btn s r" onclick="saveAssistant('${esc(a.phone)}')">إلغاء</button></div>`).join('') || '<p class="mu">مفيش مساعدين</p>';
}
async function loadStaffLog() {
  const r = await MT.sb.from('staff_log').select('*').order('at', { ascending: false }).limit(100), el = $('#slog');
  if (!el) return;
  if (r.error) return el.textContent = 'تعذر التحميل';
  const ids = [...new Set(r.data.flatMap(x => [x.actor, x.target]).filter(Boolean))];
  const who = Object.fromEntries(((await MT.admin.byIds(ids)).data || []).map(p => [p.id, p.name]));
  el.innerHTML = r.data.map(x => `<div class="li"><span><b>${esc(who[x.actor] || '—')}</b>: ${esc(x.action)} ${esc(who[x.target] || '')}<br><small class="mu">${esc(x.details || '')}</small></span><small class="mu">${when(x.at)}</small></div>`).join('') || '<p class="mu">لا يوجد</p>';
}

// ===== 90: فلاتر الطلاب =====
const SF = { grade: '', governorate: '', banned: false };
async function setFilter(k, v) { SF[k] = v; PG.stu = 0; T.students = 0; await loadAdminData(true); render(); }

// بيتنده من app-views بعد تعريف الصفحات
function adminExtras() {
  SV.staff = (a, u) => staffPage(u);
  const acc = SV.account;
  SV.account = (a, u) => {
    setTimeout(loadOffline);
    return acc(a, u) + (u.role !== 'student' ? '' : card('تأكيد رقم ولي الأمر', u.parent_verified ? '<p class="ok">✅ الرقم مؤكد</p>' : `<p class="mu">اطلب كود، الإدارة هتبعته على واتساب ${esc(u.parent_phone || '')}</p><button class="btn ot" onclick="otpRequest()">اطلب الكود</button><input id="otp" inputmode="numeric" maxlength="6" placeholder="الكود"><button class="btn" onclick="otpVerify()">تأكيد</button>`)) + '<div id="offg"></div>';
  };
  const stuTab = AV.stu;
  AV.stu = D => {
    setTimeout(loadOtps);
    const govs = state.govList || [];
    return card('فلاتر متقدمة', `<div class="row"><select onchange="setFilter('grade',this.value)"><option value="">كل الصفوف</option>${gradeOpts(SF.grade)}</select><input placeholder="المحافظة" value="${esc(SF.governorate)}" onchange="setFilter('governorate',this.value.trim())"><label><input type="checkbox" ${SF.banned ? 'checked' : ''} onchange="setFilter('banned',this.checked)"> الموقوفين بس</label></div>`)
      + stuTab(D)
      + card('استيراد وتصدير', `<button class="btn s ot" onclick="exportGrades()">تصدير الدرجات CSV</button><label>تحديث بيانات طلاب (الموبايل، الاسم، الصف، المحافظة، ولي الأمر)<input type="file" accept=".csv" onchange="importCSV(this,'students')"></label><label>إنشاء طلاب جدد (الاسم، الموبايل، ولي الأمر، الصف، المحافظة، كلمة المرور)<input type="file" accept=".csv" onchange="importCSV(this,'new')"></label><label>درجات خارجية (الموبايل، العنوان، الدرجة، من)<input type="file" accept=".csv" onchange="importCSV(this,'grades')"></label>`)
      + card('طلبات تأكيد ولي الأمر', '<div id="otps"></div>');
  };
  const mainTab = AV.main;
  AV.main = D => { setTimeout(loadHard); return mainTab(D) + card('أصعب الأسئلة (محتاجة إعادة شرح)', '<div id="hard">جاري التحميل…</div>'); };
  const qsTab = AV.qs;
  AV.qs = D => qsTab(D) + card('توليد أسئلة بالذكاء الاصطناعي', `<input type="file" accept="application/pdf" onchange="pdfToText(this)"><textarea id="gtext" rows="5" placeholder="أو الصق نص الملزمة"></textarea><label>العدد<input id="gnum" type="number" min="1" max="15" value="5"></label><button class="btn" onclick="generateQs(this)">ولّد للمراجعة</button><div id="gout"></div>`);
  const setTab = AV.set;
  AV.set = D => {
    setTimeout(loadAssistants);
    const s = state.settings;
    return setTab(D) + card('المساعدين', `<input id="asp" dir="ltr" placeholder="موبايل حساب مسجل">${Object.entries(PERMS).map(([k, v]) => `<label><input type="checkbox" class="asperm" value="${k}"> ${v}</label>`).join('')}<button class="btn" onclick="saveAssistant()">حفظ</button><div id="asl"></div>`)
      + card('الذكاء الاصطناعي وقوالب واتساب', `<label>تصحيح المقالي<select id="st_ai">${[['off', 'متوقف'], ['suggest', 'اقتراح للمدرس'], ['auto', 'تلقائي']].map(([k, v]) => `<option value="${k}" ${s.ai_grading === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label><p class="mu">المتغيرات: {student} {grades} {absent} {points} {site}</p>${[...templates(), { name: '', text: '' }].map(t => `<div class="wat"><input placeholder="اسم قالب جديد" value="${esc(t.name)}"><textarea rows="3">${esc(t.text)}</textarea></div>`).join('')}<button class="btn" onclick="saveTemplates()">حفظ</button>`);
  };
  const logTab = AV.log;
  AV.log = D => { setTimeout(loadStaffLog); return card('نشاط المساعدين', '<div id="slog">جاري التحميل…</div>') + logTab(D); };

  const file = studentFile;
  studentFile = async id => {
    await file(id);
    const s = stu(id), box = [...document.querySelectorAll('.mdl .mb')].pop();
    if (!s || !box) return;
    box.insertAdjacentHTML('beforeend', `<div class="row" style="margin-top:8px;flex-wrap:wrap"><select aria-label="الصف">${gradeOpts(s.grade)}</select><button class="btn s ot" data-x="grade">تغيير الصف</button><button class="btn s ot" data-x="password">تغيير كلمة السر</button><button class="btn s ot" data-x="unbind">فك ربط الجهاز</button><button class="btn s ot" data-x="time">سجل النشاط</button><button class="btn s" data-x="wa">رسالة ولي الأمر</button></div>`);
    const row = box.lastElementChild;
    row.onclick = async e => {
      const x = e.target.dataset.x;
      if (x === 'grade' && await studentAct(id, 'grade', row.querySelector('select').value)) { s.grade = row.querySelector('select').value; T.students = 0; }
      if (x === 'password') askPassword(id);
      if (x === 'unbind') studentAct(id, 'unbind');
      if (x === 'time') showTimeline(id);
      if (x === 'wa') parentMessage(s);
    };
  };
}
async function loadOffline() {
  const r = await MT.sb.from('offline_grades').select('*').eq('user_id', state.user.id).order('at', { ascending: false }), el = $('#offg');
  if (el && r.data?.length) el.innerHTML = card('درجات من السنتر', r.data.map(g => `<div class="li"><span>${esc(g.title)}</span><b dir="ltr">${N(g.score)} / ${N(g.max)}</b></div>`).join(''));
}
