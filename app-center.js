/* الدفعة 8: السنتر، التسعير، الأكواد، الإيصالات، الكتب، اللايف، البنك، الشركاء، الدفع */
const admin$ = () => state.user?.role === 'admin';
const fill = (id, html) => { const el = $('#' + id); if (el) el.innerHTML = html; };
const sel = (id, list, cur, first) => `<select id="${id}">${first === undefined ? '' : `<option value="">${first}</option>`}${list.map(x => `<option value="${esc(x.id)}" ${String(cur ?? '') === String(x.id) ? 'selected' : ''}>${esc(x.title || x.name)}</option>`).join('')}</select>`;
const save = async (q, then) => { const r = await q; if (r.error) return toast(r.error.message); toast('تم ✅'); then?.(r); };
const run = async (name, args, then) => { const r = await rpcx(name, args); if (r.error || r.ok === false) return toast(r.msg || r.error || 'فشل'); then?.(r); };
const row = (left, right = '') => `<div class="li"><span>${left}</span><span class="row">${right}</span></div>`;
const empty = '<p class="mu">لا يوجد</p>';
const script = src => new Promise((res, rej) => { if (document.querySelector(`script[src="${src}"]`)) return res(); const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => { s.remove(); rej(); }; document.head.append(s); });
const pro = () => state.settings.plan === 'pro';

window.MT_CENTER = id => state.courses.find(c => String(c.id) === String(id))?.center;

// ===== تحميل بيانات الطالب (بيتنده من syncAll) =====
async function loadExtras() {
  document.documentElement.classList.toggle('basic', !pro());
  if (!state.user) return;
  const [g, l] = await Promise.all([MT.sb.from('lesson_grants').select('lesson_id').eq('user_id', state.user.id), MT.sb.from('live_sessions').select('*').gte('starts_at', new Date(Date.now() - 3 * 36e5).toISOString()).order('starts_at').limit(10)]);
  if (!g.error) state.grants = new Set(g.data.map(x => String(x.lesson_id)));
  state.live = l.data || [];
  // 100: سعر السنتر
  if (state.user.study_type === 'center') state.courses.forEach(c => { if (c.center_price != null && c.price > 0) { c.center = true; c.price = +c.center_price; } });
}

// ===== 98+99: المجموعات والحضور =====
let groups = [];
async function loadGroups() {
  const r = await MT.sb.from('groups').select('*').order('id');
  if (!r.error) groups = r.data;
  fill('grl', groups.map(g => row(`${esc(g.name)}<br><small class="mu">${esc(g.grade || '')} · ${esc(g.schedule || '')}</small>`, `<button class="btn s ot" onclick="groupList(${g.id})">الطلاب</button><button class="btn s r" onclick="delGroup(${g.id})">حذف</button>`)).join('') || empty);
}
const addGroup = () => { const name = $('#grn').value.trim(); if (name) save(MT.sb.from('groups').insert({ name, grade: $('#grg').value || null, schedule: $('#grs').value.trim() }), loadGroups); };
async function delGroup(id) { if (await modal({ t: 'حذف المجموعة', y: 'احذف' })) save(MT.sb.from('groups').delete().eq('id', id), loadGroups); }
async function groupList(id) {
  const r = await MT.sb.from('profiles').select('name, phone').eq('group_id', id).order('name');
  popup('<h3>طلاب المجموعة</h3>' + (r.data?.map(s => row(esc(s.name), esc(s.phone))).join('') || empty));
}
async function setStudy(id) {
  save(MT.sb.rpc('admin_set_study', { p_user: id, p_type: $('#stype').value, p_group: +$('#sgroup').value || null }), () => { T.students = 0; });
}
const attendCard = () => card('حضور السنتر (QR)', `<select id="atl"><option value="">حضور من غير فتح حصة</option>${opts(allLessons())}</select><div class="row"><button class="btn" onclick="scanQR()">📷 امسح الكود</button><input id="atc" dir="ltr" placeholder="أو اكتب كود الطالب"><button class="btn ot" onclick="attend($('#atc').value)">تسجيل</button></div><video id="qrv" playsinline muted hidden style="width:100%;max-width:360px"></video><div id="atlog"></div>`);
async function attend(code) {
  if (!code.trim()) return;
  const r = await rpcx('center_attend', { p_code: code, p_lesson_id: $('#atl')?.value || '' });
  $('#atlog')?.insertAdjacentHTML('afterbegin', `<p class="${r.ok ? 'ok' : 'err'}">${esc(r.ok ? '✅ ' + r.name : r.msg || r.error)}</p>`);
}
let scanStream;
async function scanQR() {
  const v = $('#qrv');
  if (scanStream) return stopScan();
  try {
    await script('https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js');
    scanStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
  } catch (e) { return toast('الكاميرا مش متاحة، اكتب الكود'); }
  v.srcObject = scanStream; v.hidden = false; await v.play();
  const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });
  let last = '', at = 0;
  const tickScan = () => {
    if (!v.isConnected || !scanStream) return stopScan();
    if (v.videoWidth) {
      c.width = v.videoWidth; c.height = v.videoHeight; x.drawImage(v, 0, 0);
      const q = jsQR(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height);
      if (q?.data && (q.data !== last || Date.now() - at > 5000)) { last = q.data; at = Date.now(); attend(q.data); }
    }
    setTimeout(tickScan, 250);
  };
  tickScan();
}
function stopScan() { scanStream?.getTracks().forEach(t => t.stop()); scanStream = null; if ($('#qrv')) $('#qrv').hidden = true; }
addEventListener('hashchange', stopScan);
async function drawMyQR() {
  try { await script('https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js'); } catch (e) { return; }
  const q = qrcode(0, 'M'); q.addData(String(state.user.student_code)); q.make();
  fill('myqr', q.createSvgTag({ cellSize: 6, margin: 12, scalable: false }));
}

// ===== 100+101+103: التسعير والجدولة والباقات =====
function pricingCard(courses) {
  const c = courses.find(x => x.id === AC), ls = state.lessons[AC] || [], packs = courses.filter(x => x.type === 'pack');
  return (c ? card('تسعير وتشغيل: ' + esc(c.title), `<label>سعر طالب السنتر (فاضي = نفس السعر)<input id="cpr" type="number" min="0" value="${c.center_price ?? ''}"></label><label><input type="checkbox" id="cauto" ${c.auto_enroll ? 'checked' : ''}> كورس تأسيس مجاني بيتفعل تلقائياً لطلاب الصف</label><button class="btn" onclick="saveCourseExtra()">حفظ</button>
      <h4>الحصة</h4>${sel('lsel', ls, '', 'اختار الحصة')}<label>سعر بيع الحصة لوحدها<input id="lpr" type="number" min="0"></label><label>تفتح في<input id="lop" type="datetime-local"></label><button class="btn" onclick="saveLessonExtra()">حفظ الحصة</button>`) : '')
    + (packs.length ? card('محتوى الباقات', sel('pk', packs) + courses.filter(x => x.type !== 'pack').map(x => `<label><input type="checkbox" class="pkc" value="${esc(x.id)}"> ${esc(x.title)}</label>`).join('') + '<div class="row"><button class="btn s ot" onclick="loadPack()">عرض الحالي</button><button class="btn" onclick="savePack()">حفظ الباقة</button></div>') : '');
}
const saveCourseExtra = () => save(MT.sb.from('courses').update({ center_price: $('#cpr').value === '' ? null : +$('#cpr').value, auto_enroll: $('#cauto').checked }).eq('id', AC), again);
function saveLessonExtra() {
  const id = $('#lsel').value, at = $('#lop').value;
  if (!id) return toast('اختار الحصة');
  save(MT.sb.from('lessons').update({ price: +$('#lpr').value || null, opens_at: at ? new Date(at).toISOString() : null }).eq('id', id), again);
}
function fillLesson(id) {
  const l = (state.lessons[AC] || []).find(x => String(x.id) === id);
  $('#lpr').value = l?.price ?? ''; $('#lop').value = l?.opens_at ? localDT(l.opens_at) : '';
}
document.addEventListener('change', e => { if (e.target.id === 'lsel') fillLesson(e.target.value); });
async function loadPack() {
  const r = await MT.sb.from('course_bundles').select('course_id').eq('bundle_id', $('#pk').value);
  if (r.error) return toast('تعذر التحميل');
  const ids = r.data.map(x => String(x.course_id));
  document.querySelectorAll('.pkc').forEach(i => i.checked = ids.includes(i.value));
}
async function savePack() {
  const id = $('#pk').value, ids = [...document.querySelectorAll('.pkc:checked')].map(i => i.value);
  if (!ids.length) return toast('اختار كورس واحد على الأقل');
  const d = await MT.sb.from('course_bundles').delete().eq('bundle_id', id);
  if (d.error) return toast('فشل الحفظ');
  save(MT.sb.from('course_bundles').insert(ids.map(course_id => ({ bundle_id: id, course_id }))));
}

// شراء الحصة
async function buyLesson(id) {
  const l = lessonById(id);
  if (!await modal({ t: 'شراء الحصة', m: `هيتخصم ${l.price} جنيه من محفظتك`, y: 'اشتري' })) return;
  run('mt_buy', { p_kind: 'lesson', p_id: String(id) }, async () => { toast('اتشرت ✅'); await syncAll(true); openVideo(id); });
}

// ===== 105+106+126: صفحة المحفظة =====
const walletExtras = () => card('عندك كود كورس؟', '<input id="ccode" dir="ltr" placeholder="C-XXXXXXXXXX"><button class="btn" onclick="redeemCode()">فعّل الكورس</button>')
  + card('ارفع صورة إيصال التحويل', '<input id="ramt" type="number" min="1" placeholder="المبلغ"><input id="rfrom" dir="ltr" inputmode="tel" placeholder="حولت من رقم"><input id="rimg" type="file" accept="image/*"><button class="btn" onclick="sendReceipt(this)">إرسال للمراجعة</button><div id="myrc"></div>')
  + (pro() && state.settings.pay_provider && window.MT_CONFIG.PAY_URL ? card('ادفع أونلاين', '<input id="pamt" type="number" min="10" placeholder="المبلغ (10 جنيه على الأقل)"><button class="btn" onclick="payOnline(this)">ادفع بالكارت أو المحفظة</button>') : '');
const redeemCode = () => run('redeem_course_code', { p_code: $('#ccode').value }, async r => { toast('اتفعل: ' + r.title); await syncAll(true); location.hash = '#/courses/mine'; });
async function sendReceipt(btn) {
  const amount = +$('#ramt').value, f = $('#rimg').files[0];
  if (!(amount > 0) || !f) return toast('اكتب المبلغ وارفع الصورة');
  btn.disabled = true;
  const up = await uploadMedia(f, 'essays/' + state.user.id);
  if (!up.ok) { btn.disabled = false; return toast(up.msg); }
  const r = await MT.sb.from('receipts').insert({ amount, image: up.url, sender: $('#rfrom').value.trim() });
  btn.disabled = false;
  if (r.error) return toast('فشل الإرسال');
  toast('اتبعت للمراجعة ✅'); $('#ramt').value = ''; loadMyReceipts();
}
async function loadMyReceipts() {
  const r = await MT.sb.from('receipts').select('*').eq('user_id', state.user.id).order('at', { ascending: false }).limit(5);
  const S = { pending: 'قيد المراجعة', approved: 'اتقبل', rejected: 'اترفض' };
  fill('myrc', (r.data || []).map(x => row(`${N(x.amount)} جنيه`, S[x.status])).join(''));
}
async function payOnline(btn) {
  const amount = Math.floor(+$('#pamt').value);
  if (!(amount >= 10)) return toast('أقل مبلغ 10 جنيه');
  btn.disabled = true;
  try {
    const token = (await MT.sb.auth.getSession()).data.session.access_token;
    const r = await fetch(window.MT_CONFIG.PAY_URL.replace(/\/$/, '') + '/create', { method: 'POST', headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' }, body: JSON.stringify({ amount }) });
    const d = await r.json();
    if (!r.ok || !/^https:\/\//.test(d.url)) throw new Error(d.msg);
    location.href = d.url;
  } catch (e) { btn.disabled = false; toast('تعذر بدء الدفع'); }
}
async function loadReceipts() {
  const r = await MT.sb.from('receipts').select('*, profiles(name, phone)').eq('status', 'pending').order('at').limit(50);
  fill('rcl', r.error ? 'تعذر التحميل' : r.data.map(x => `<div class="card" style="margin-bottom:8px"><b>${esc(x.profiles?.name)}</b> ${esc(x.profiles?.phone)} · ${N(x.amount)} جنيه · من ${esc(x.sender || '—')}${qText(`[img]${x.image}[/img]`)}<button class="btn s" onclick="reviewReceipt(${x.id},true)">قبول</button> <button class="btn s r" onclick="reviewReceipt(${x.id},false)">رفض</button></div>`).join('') || empty);
}
async function reviewReceipt(id, ok) { if (await modal({ t: ok ? 'قبول وشحن الرصيد؟' : 'رفض الإيصال؟', y: 'تأكيد' })) run('admin_receipt', { p_id: id, p_ok: ok }, loadReceipts); }
let lastCodes = [];
async function genCodes() {
  run('admin_course_codes', { p_course_id: $('#gcc').value, p_count: +$('#gcn').value }, r => { lastCodes = r.codes; downloadCSV('course-codes.csv', [['الكود', 'الكورس'], ...r.codes.map(c => [c, $('#gcc').selectedOptions[0].text])]); toast('اتولدت ✅'); });
}

// ===== 113: الكتب =====
async function loadBooks() {
  const [b, o] = await Promise.all([MT.sb.from('books').select('*').order('id'), MT.sb.from('book_orders').select('*, books(title), profiles(name, phone, governorate)').order('at', { ascending: false }).limit(100)]);
  if (b.error || o.error) return fill('bkl', 'تعذر التحميل');
  const a = admin$();
  fill('bkl', b.data.filter(x => a || x.active).map(x => row(`${esc(x.title)} — ${N(x.price)} جنيه${x.active ? '' : ' (متوقف)'}`, a ? `<button class="btn s ot" onclick="toggleBook(${x.id},${!x.active})">${x.active ? 'إيقاف' : 'تشغيل'}</button>` : `<button class="btn s" onclick="orderBook(${x.id})">اطلب</button>`)).join('') || empty);
  fill('bko', o.data.filter(x => a || x.user_id === state.user.id).map(x => row(`${esc(x.books?.title)}${a ? ` — ${esc(x.profiles?.name)} (${esc(x.profiles?.phone)})<br><small class="mu">${esc(x.profiles?.governorate || '')} · ${esc(x.address)}</small>` : ''}<br><small class="mu">${esc(x.tracking || '')}</small>`, a ? `<select onchange="orderStatus(${x.id},'status',this.value)">${['جديد', 'بيتجهز', 'اتشحن', 'وصل', 'ملغي'].map(s => `<option ${s === x.status ? 'selected' : ''}>${s}</option>`).join('')}</select><input placeholder="رقم الشحنة" value="${esc(x.tracking || '')}" onchange="orderStatus(${x.id},'tracking',this.value)">` : `<span class="tag">${esc(x.status)}</span>`)).join('') || empty);
}
const addBook = () => { const title = $('#bkt').value.trim(), price = +$('#bkp').value; if (title && price >= 0) save(MT.sb.from('books').insert({ title, price }), loadBooks); };
const toggleBook = (id, active) => save(MT.sb.from('books').update({ active }).eq('id', id), loadBooks);
const orderStatus = (id, k, v) => save(MT.sb.from('book_orders').update({ [k]: v }).eq('id', id));
async function orderBook(id) {
  const address = await modal({ t: 'عنوان الشحن', m: 'المحافظة والمنطقة والشارع. الثمن بيتخصم من المحفظة', f: 1, y: 'اطلب' });
  if (address) run('order_book', { p_book: id, p_address: address }, async () => { toast('اتسجل طلبك ✅'); await syncAll(true); loadBooks(); });
}

// ===== 115: البث المباشر =====
const liveCard = () => (state.live || []).length ? card('🔴 حصص البث المباشر', state.live.map(x => row(`${esc(x.title)}<br><small class="mu">${new Date(x.starts_at).toLocaleString('ar-EG', { dateStyle: 'full', timeStyle: 'short' })}</small>`, `<a class="btn s" target="_blank" rel="noopener noreferrer" href="${esc(safeUrl(x.url))}">دخول</a>`)).join('')) : '';
async function loadLive() {
  const r = await MT.sb.from('live_sessions').select('*').order('starts_at', { ascending: false }).limit(20);
  fill('lvl', (r.data || []).map(x => row(`${esc(x.title)} · ${new Date(x.starts_at).toLocaleString('ar-EG')}`, `<button class="btn s r" onclick="delLive(${x.id})">حذف</button>`)).join('') || empty);
}
const delLive = id => save(MT.sb.from('live_sessions').delete().eq('id', id), loadLive);
function addLive() {
  const title = $('#lvt').value.trim(), at = $('#lva').value, url = safeUrl($('#lvu').value);
  if (!title || !at || !url) return toast('اكتب العنوان والميعاد ورابط https');
  save(MT.sb.from('live_sessions').insert({ course_id: $('#lvc').value, title, url, starts_at: new Date(at).toISOString() }), loadLive);
}

// ===== 114: بنك الأسئلة =====
async function toBank(id) {
  const q = QS.find(x => x.id === id), tag = await modal({ t: 'إضافة للبنك', m: 'وسم للتصنيف (مثلاً: نحو)', f: 1, y: 'أضف' });
  if (tag === null) return;
  const { id: _, created_at, ...copy } = q;
  save(MT.sb.from('questions').insert({ ...copy, lesson_id: null, exam_id: null, bank: true, tag: tag.trim() || null }));
}
const fromBank = () => { if (!EL) return toast('اختار الحصة أو الامتحان'); run('admin_from_bank', { p_ref: EL, p_tag: $('#bnt').value.trim(), p_count: +$('#bnn').value }, r => { toast('اتسحب ' + r.count); again(); }); };

// ===== 108: الكوبونات (مع الكورس) =====
function couponExtra(list) {
  return list.length ? card('ربط الكوبون بكورس', `<select id="cpk">${list.map(c => `<option value="${esc(c.code)}">${esc(c.code)}</option>`).join('')}</select>${sel('cpcid', state.adminData.allCourses || [], '', 'كل الكورسات')}<button class="btn" onclick="save(MT.sb.from('coupons').update({course_id:$('#cpcid').value||null}).eq('code',$('#cpk').value),again)">حفظ</button>`) : '';
}

// ===== 109+110: التقارير =====
async function absentReport() {
  const d = await rpcx('mt_absence', { p_course_id: $('#abc').value });
  fill('abr', d.error ? 'تعذر تحميل التقرير' : d.map(s => row(`${esc(s.name)}<br><small class="mu">${esc(s.phone)} · ${s.lessons} حصة ناقصة · ${s.homework} واجب ناقص</small>`, s.parent_phone ? `<a class="btn s ot" target="_blank" rel="noopener" href="${esc(waLink(s.parent_phone, `ولي أمر ${s.name}: لسه ناقص ${s.lessons} حصة و${s.homework} واجب. ${SITE_NAME}`))}">ولي الأمر</a>` : '')).join('') || '<p class="ok">مفيش متأخرين 👏</p>');
}
async function courseReport() {
  const d = await rpcx('mt_course_report', { p_month: $('#crm').value });
  if (d.error) return fill('crr', 'تعذر التحميل');
  fill('crr', '<h4>إيراد الكورسات</h4>' + (d.courses.map(c => row(esc(c.title), `${N(c.total)} جنيه (${c.n})`)).join('') || empty) + '<h4>نصيب الشركاء والمساعدين</h4>' + (d.partners.map(p => row(`${esc(p.name)} ${p.percent}% ${esc(p.course ? '· ' + p.course : '')}`, `${N(p.share)} جنيه <button class="btn s r" onclick="delPartner(${p.id})">×</button>`)).join('') || empty));
}
const addPartner = () => { const name = $('#ptn').value.trim(), percent = +$('#ptp').value; if (name && percent > 0) save(MT.sb.from('partners').insert({ name, percent, course_id: $('#ptc').value || null }), courseReport); };
const delPartner = id => save(MT.sb.from('partners').delete().eq('id', id), courseReport);

// ===== 112+125+126: الإعدادات =====
async function saveSetup() {
  const p = { auto_approve: $('#s_auto').checked, require_parent: $('#s_par').checked, require_governorate: $('#s_gov').checked, pay_provider: $('#s_pay').value || null };
  const r = await MT.sb.from('settings').update(p).eq('id', 1).select().single();
  if (r.error) return toast('فشل الحفظ');
  applySettings(r.data); toast('تم ✅'); render();
}

// ===== 120: رسائل أخطاء مفهومة =====
const ERRORS = [[/LICENSE_EXPIRED/, 'التسجيل متوقف، تواصل مع الإدارة'], [/MAINTENANCE/, 'الموقع تحت الصيانة'], [/COUPON_EXPIRED/, 'الكوبون انتهى'], [/SUBSCRIPTION_EXPIRED/, 'اشتراكك انتهى'],
  [/LESSON_SCHEDULED/, 'الحصة لسه ميعادها ما جاش'], [/row-level security|permission denied|42501/i, 'مالكش صلاحية للعملية دي'], [/failed to fetch|network/i, 'مفيش اتصال بالإنترنت'], [/duplicate key/i, 'البيانات دي مسجلة قبل كده'],
  [/violates|syntax|column|relation|function/i, 'حصل خطأ في الحفظ، بلّغ الدعم']];
const friendlyMsg = m => ERRORS.find(([re]) => re.test(String(m)))?.[1] || m;

// بيتنده من app-views
function centerExtras() {
  const gate = unlock;
  unlock = l => {
    if (l && !admin$() && l.opens_at && Date.parse(l.opens_at) > Date.now()) return { ok: 0, why: 'تفتح ' + new Date(l.opens_at).toLocaleString('ar-EG') };
    return l && state.grants?.has(String(l.id)) ? { ok: 1 } : gate(l);
  };
  const home = homeP;
  homeP = u => {
    const mine = allLessons().filter(l => state.grants?.has(String(l.id)) && !enrolled(l.course_id));
    return liveCard() + home(u) + (mine.length ? card('حصصي المشتراة', mine.map(l => row(esc(l.title), `<button class="btn s" onclick="openVideo('${esc(l.id)}')">افتح</button>`)).join('')) : '');
  };
  const card0 = cardC;
  cardC = c => { const h = card0(c); return (state.lessons[c.id] || []).some(l => l.price > 0) && !enrolled(c.id) ? h.replace(/<\/div>\s*$/, `<a class="btn ot" style="margin:8px" href="#/preview/${esc(c.id)}">شراء حصة منفردة</a></div>`) : h; };
  // 121: هيكل تحميل بدل النص
  const skel = () => document.querySelectorAll('[id]').forEach(e => { if (e.childElementCount === 0 && e.textContent === 'جاري التحميل…') e.innerHTML = '<span class="skl"></span><span class="skl"></span><span class="skl"></span><span class="sr">جاري التحميل…</span>'; });
  new MutationObserver(skel).observe(document.body, { childList: true, subtree: true });
  const wallet = SV.recharge;
  SV.recharge = (a, u) => { setTimeout(loadMyReceipts); return wallet(a, u) + walletExtras(); };
  SV.books = () => { setTimeout(loadBooks); return card('الكتب والملازم المطبوعة', '<div id="bkl">جاري التحميل…</div>') + card('طلباتي', '<div id="bko"></div>'); };
  const account = SV.account;
  SV.account = (a, u) => { setTimeout(drawMyQR); return account(a, u) + (u.study_type === 'center' ? card('كود الحضور', `<div id="myqr" style="text-align:center;background:#fff"></div><p style="text-align:center" dir="ltr">${esc(u.student_code)}</p>`) : ''); };
  const staff = SV.staff;
  SV.staff = (a, u) => staff(a, u) + (u.perms?.includes('students') ? attendCard() : '') + (u.perms?.includes('wallet') ? (setTimeout(() => { loadReceipts(); staffTickets(); }), card('إيصالات التحويل', '<div id="rcl"></div>') + (u.perms.includes('support') ? '' : card('تذاكر الدفع', '<div id="sft"></div>'))) : '');

  const stuTab = AV.stu;
  AV.stu = D => { setTimeout(loadGroups); return attendCard() + stuTab(D) + card('مجموعات السنتر', `<div class="row"><input id="grn" placeholder="اسم المجموعة"><select id="grg"><option value="">كل الصفوف</option>${gradeOpts()}</select><input id="grs" placeholder="المواعيد (مثلاً: السبت 4 عصراً)"><button class="btn" onclick="addGroup()">إضافة</button></div><div id="grl"></div>`); };
  const crsTab = AV.crs;
  AV.crs = D => crsTab(D) + pricingCard(D.allCourses || []) + card('بث مباشر', `${sel('lvc', D.allCourses || [])}<input id="lvt" placeholder="عنوان الحصة"><input id="lva" type="datetime-local"><input id="lvu" dir="ltr" placeholder="رابط Zoom / Meet / YouTube Live"><button class="btn" onclick="addLive()">إضافة</button><div id="lvl"></div>`) + (setTimeout(loadLive), '');
  const cpTab = AV.cp;
  AV.cp = D => { setTimeout(loadReceipts); return card('إيصالات التحويل', '<div id="rcl">جاري التحميل…</div>') + cpTab(D) + couponExtra(D.coupons || []) + card('أكواد فتح كورس', `${sel('gcc', D.allCourses || [])}<input id="gcn" type="number" min="1" max="500" value="20"><button class="btn" onclick="genCodes()">توليد وتنزيل CSV</button>`) ; };
  const qsTab = AV.qs;
  AV.qs = D => qsTab(D) + card('بنك الأسئلة', `<p class="mu">زرار «للبنك» على أي سؤال بيضيف نسخة. اختار فوق الحصة أو الامتحان ثم اسحب.</p><div class="row"><input id="bnt" placeholder="الوسم (فاضي = الكل)"><input id="bnn" type="number" min="1" max="100" value="10"><button class="btn" onclick="fromBank()">اسحب عشوائي</button></div>`);
  const tkTab = AV.tk;
  AV.tk = D => { const f = window.tkType || ''; const all = D.allTickets || []; return `<div class="tabs">${[['', 'الكل'], ['content', 'علمي'], ['technical', 'تقني'], ['payment', 'دفع']].map(([k, n]) => `<a class="${f === k ? 'on' : ''}" href="javascript:void(0)" onclick="window.tkType='${k}';render()">${n}</a>`).join('')}</div>` + tkTab({ ...D, allTickets: f ? all.filter(t => t.type === f) : all }); };
  const mainTab = AV.main;
  AV.main = D => { setTimeout(() => { loadBooks(); courseReport(); }); return `<div class="quick">${ATS.slice(1).map(([k, n]) => `<button class="btn ot" onclick="tab('${k}')">${n}</button>`).join('')}</div>` + mainTab(D)
    + card('تقرير الكورسات والشركاء', `<p class="mu">المبيعات متسجلة من وقت تشغيل ملف 15</p><input id="crm" type="month" value="${new Date().toISOString().slice(0, 7)}" onchange="courseReport()"><div id="crr"></div><div class="row"><input id="ptn" placeholder="اسم الشريك"><input id="ptp" type="number" placeholder="%">${sel('ptc', D.allCourses || state.courses, '', 'كل الكورسات')}<button class="btn" onclick="addPartner()">إضافة</button></div>`)
    + card('الكتب المطبوعة', '<div class="row"><input id="bkt" placeholder="اسم الكتاب"><input id="bkp" type="number" placeholder="السعر"><button class="btn" onclick="addBook()">إضافة</button></div><div id="bkl"></div><h4>الطلبات</h4><div id="bko"></div>'); };
  const setTab = AV.set;
  AV.set = D => { const s = state.settings; const chk = (id, v, t) => `<label><input type="checkbox" id="${id}" ${v ? 'checked' : ''}> ${t}</label>`;
    return setTab(D) + card('التسجيل والباقة', chk('s_auto', s.auto_approve, 'قبول الطلاب تلقائياً') + chk('s_par', s.require_parent, 'رقم ولي الأمر إجباري') + chk('s_gov', s.require_governorate, 'المحافظة إجبارية') + `<p>الباقة: <b>${pro() ? 'برو' : 'أساسية'}</b> <small class="mu">(الدفع الأونلاين والذكاء الاصطناعي في البرو)</small></p><label>بوابة الدفع<select id="s_pay">${[['', 'بدون'], ['paymob', 'Paymob'], ['kashier', 'Kashier'], ['fawaterk', 'Fawaterk']].map(([k, n]) => `<option value="${k}" ${s.pay_provider === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label><button class="btn" onclick="saveSetup()">حفظ</button>`); };
  const file = studentFile;
  studentFile = async id => {
    await file(id);
    const s = stu(id), box = [...document.querySelectorAll('.mdl .mb')].pop();
    if (!s || !box) return;
    await loadGroups();
    box.insertAdjacentHTML('beforeend', `<div class="row" style="margin-top:8px"><select id="stype"><option value="online">أونلاين</option><option value="center" ${s.study_type === 'center' ? 'selected' : ''}>سنتر</option></select>${sel('sgroup', groups, s.group_id, 'من غير مجموعة')}<button class="btn s" onclick="setStudy('${esc(id)}')">حفظ النوع</button></div>`);
  };
}
