/* الدفعة 4: الوحدات، متابعة المشاهدة، السيرفرات البديلة، عارض الملازم، انتهاء الاشتراك */

// ===== 45+47+48: وقت المشاهدة الفعلي =====
const lessonById = id => allLessons().find(x => String(x.id) === String(id));
const speed = () => { const s = +localStorage.getItem('mt_speed'); return [1, 1.25, 1.5, 2].includes(s) ? s : 1; };
const nextSpeed = r => { const R = [1, 1.25, 1.5, 2], n = R[(R.indexOf(r) + 1) % R.length]; try { localStorage.setItem('mt_speed', n); } catch (e) {} return n; };

// بتتنده كل ثانية والفيديو شغال. القفز للأمام والصفحة المخفية مابيتحسبوش
function beat(cur, dur, rate) {
  const l = lessonById(pl.lid);
  if (!l || !dur || document.hidden || !location.hash.startsWith('#/class/')) { pl.prev = null; return; }
  const d = pl.prev == null ? 0 : cur - pl.prev;
  pl.prev = cur; pl.pos = cur; pl.dur = dur;
  if (d > 0 && d <= rate * 1.6 + 0.5) { pl.w += d; pl.pending += d; }
  pl.t = Math.max(pl.t, Math.min(1, pl.w / dur) * (l.duration || 120) * 60);
  tick(0);
  if (Date.now() - pl.sent > 10000) flushWatch();
}
async function flushWatch() {
  const lid = pl.lid, delta = Math.floor(pl.pending || 0);
  if (!lid || !delta || !state.user) return;
  pl.pending -= delta; pl.sent = Date.now();
  const r = await MT.sb.rpc('mt_watch_beat', { p_lesson_id: String(lid), p_position: Math.floor(pl.pos || 0), p_duration: Math.floor(pl.dur || 0), p_delta: delta });
  if (pl.lid === lid && r.data?.views_left != null) { pl.shown = r.data.views_left; viewsBadge(); }
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { pauseMedia(); flushWatch(); pl.prev = null; } });
addEventListener('hashchange', flushWatch);

function viewsBadge() {
  const el = $('#vleft');
  if (el) el.textContent = pl.shown == null ? '' : 'المشاهدات المتبقية: ' + pl.shown;
}
function resumeAt(dur) {
  const s = pl.resume;
  if (!(s > 5 && s < dur * 0.95)) return 0;
  toast('هنكمل من الدقيقة ' + mmss(s));
  return s;
}

// ===== 51: السيرفرات =====
function serverBar() {
  viewsBadge();
  const box = $('.pl');
  if (!box || $('#srv') || !state.curMedia?.alt || pl.left === 0) return;
  box.insertAdjacentHTML('afterend', `<div id="srv" class="row srv">${[0, 1].map(i => `<button class="btn s ${pl.srv === i ? '' : 'ot'}" onclick="useServer(${i})">سيرفر ${i + 1}</button>`).join('')}</div>`);
}
function useServer(i) {
  const box = $('.pl');
  if (!box || pl.srv === i) return;
  flushWatch(); stopWatch();
  pl.srv = i; pl.prev = null; pl.resume = pl.pos || pl.resume;
  [...box.children].forEach(c => c.classList.contains('wm') || c.remove());
  delete box.dataset.ready;
  $('#srv')?.remove();
  guard();
}

// ===== 46: المدة من المشغل =====
function syncDuration(lid, sec) {
  const l = lessonById(lid);
  if (state.user?.role !== 'admin' || !l || !(sec > 0) || l.duration_sec === Math.round(sec)) return;
  l.duration_sec = Math.round(sec); l.duration = Math.max(1, Math.round(sec / 60));
  MT.sb.rpc('mt_set_duration', { p_lesson_id: String(lid), p_sec: Math.round(sec) }).then(() => {});
}
function ytDuration(url) {
  const id = ytid(url);
  if (!id) return Promise.resolve(0);
  return new Promise(done => {
    const host = document.createElement('div');
    host.style.cssText = 'position:fixed;left:-999px;width:200px;height:120px';
    host.innerHTML = '<div></div>';
    document.body.append(host);
    let p, timer;
    const end = v => { clearInterval(timer); clearTimeout(limit); try { p?.destroy(); } catch (e) {} host.remove(); done(Math.round(v || 0)); };
    const limit = setTimeout(() => end(0), 8000);
    const make = () => { p = new YT.Player(host.firstChild, { videoId: id, events: {
      onReady: () => timer = setInterval(() => p.getDuration() > 0 && end(p.getDuration()), 300), onError: () => end(0) } }); };
    if (window.YT?.Player) return make();
    window.onYouTubeIframeAPIReady = make;
    if (!$('#yta')) { const s = document.createElement('script'); s.id = 'yta'; s.src = 'https://www.youtube.com/iframe_api'; document.head.append(s); }
  });
}

// ===== 43: الوحدات =====
function unitsHTML(ls, cur) {
  const units = new Map();
  ls.forEach(l => { const u = l.unit || 'محتوى الكورس'; units.has(u) || units.set(u, []); units.get(u).push(l); });
  return [...units].map(([u, items], i) => `<details class="unit" ${(cur ? items.some(l => l.id === cur.id) : !i) ? 'open' : ''}><summary>${esc(u)} <small class="mu">(${items.length})</small></summary>${items.map(l => {
    const k = unlock(l), bs = best(l.id), done = state.progress[l.id]?.is_done;
    return `<div class="les ${cur?.id === l.id ? 'on' : ''}"><b>${done ? '✅' : k.ok ? '▶️' : '🔒'} ${esc(l.title)}</b><small class="mu">${k.ok ? (bs ? 'أعلى درجة: ' + bs + '%' : '') : esc(k.why)}</small>${k.ok ? `<div class="row"><button class="btn s" onclick="openVideo('${esc(l.id)}')">مشاهدة الفيديو</button><button class="btn s ot" onclick="openSheet('${esc(l.id)}')">فتح الملزمة</button><button class="btn s ot" onclick="examStart('${esc(l.id)}')">فتح الامتحان</button></div>` : ''}</div>`;
  }).join('')}</details>`).join('') || '<p class="mu">لا توجد حصص بعد.</p>';
}
function openVideo(lid) { CTAB = 'pdf'; viewLesson(lid); }
async function openSheet(lid) {
  const r = await MT.openLesson(lid);
  if (!r.ok) return toast(r.msg);
  openPdf(r.data.pdf_url);
}

// ===== 52: عارض الملازم =====
const PDFJS = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
const loadPdfJs = () => window.pdfjsLib ? Promise.resolve() : new Promise((res, rej) => {
  const s = document.createElement('script');
  s.src = PDFJS + 'pdf.min.js';
  s.onload = () => { pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.js'; res(); };
  s.onerror = rej;
  document.head.append(s);
});
async function openPdf(url) {
  if (!url) return toast('لا توجد ملزمة لهذه الحصة');
  $('#pdfv')?.remove();
  const u = state.user, mark = `${u.name} | ${u.phone} | ${u.student_code || ''}`;
  const v = document.createElement('div');
  v.id = 'pdfv';
  v.innerHTML = '<div class="pdfh"><b>الملزمة</b><button class="btn s">إغلاق</button></div><div class="pdfb">جاري التحميل…</div>';
  v.oncontextmenu = e => e.preventDefault();
  v.querySelector('button').onclick = () => v.remove();
  document.body.append(v);
  const body = v.querySelector('.pdfb'), drive = gdid(url);
  if (drive) {
    body.innerHTML = `<div class="pdfd"><iframe sandbox="allow-scripts allow-same-origin" src="https://drive.google.com/file/d/${drive}/preview"></iframe><div class="drv-top"></div><div class="pdfm">${esc(mark)}</div></div>`;
    return;
  }
  try {
    await loadPdfJs();
    const doc = await pdfjsLib.getDocument({ url, isEvalSupported: false }).promise;
    body.textContent = '';
    // الصفحة بترسم لما تقرب من الشاشة عشان الملازم الكبيرة على الموبايل
    const io = new IntersectionObserver(es => es.forEach(async e => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      const page = await doc.getPage(+e.target.dataset.n), c = e.target;
      const vp = page.getViewport({ scale: Math.min(2, 1400 / page.getViewport({ scale: 1 }).width) });
      c.width = vp.width; c.height = vp.height;
      const x = c.getContext('2d');
      await page.render({ canvasContext: x, viewport: vp }).promise;
      x.save(); x.globalAlpha = 0.18; x.fillStyle = '#d00'; x.textAlign = 'center';
      x.font = `bold ${Math.round(vp.width / 28)}px sans-serif`;
      for (let y = vp.height / 6; y < vp.height; y += vp.height / 3) {
        x.save(); x.translate(vp.width / 2, y); x.rotate(-0.4); x.fillText(mark, 0, 0); x.restore();
      }
      x.restore();
    }), { root: body, rootMargin: '600px' });
    for (let n = 1; n <= doc.numPages; n++) {
      const c = document.createElement('canvas');
      c.dataset.n = n; c.width = 700; c.height = 990;
      body.append(c); io.observe(c);
    }
  } catch (e) {
    body.textContent = 'تعذر عرض الملزمة. ارفعها من لوحة التحكم أو استخدم رابط Google Drive.';
  }
}
addEventListener('keydown', e => {
  if ($('#pdfv') && (e.ctrlKey || e.metaKey) && ['p', 's'].includes(e.key.toLowerCase())) e.preventDefault();
});
addEventListener('hashchange', () => $('#pdfv')?.remove());

// ===== 53: انتهاء الاشتراك =====
function splitEnrollments(list) {
  const now = Date.now();
  state.expired = list.filter(e => e.expires_at && Date.parse(e.expires_at) <= now);
  return list.filter(e => !state.expired.includes(e));
}
function expiryNotice(onlyId) {
  const rows = [...state.enrollments, ...(state.expired || [])]
    .filter(e => e.expires_at && (!onlyId || e.course_id === onlyId))
    .map(e => ({ c: state.courses.find(c => c.id === e.course_id), d: Math.ceil((Date.parse(e.expires_at) - Date.now()) / 864e5) }))
    .filter(x => x.c && x.d <= 7);
  return rows.map(x => `<div class="card expn">⏳ ${x.d > 0 ? `اشتراكك في «${esc(x.c.title)}» ينتهي خلال ${x.d} يوم` : `اشتراكك في «${esc(x.c.title)}» انتهى — <a href="#/courses/platform">جدده</a>`}</div>`).join('');
}
async function courseDays(id) {
  const v = await modal({ t: 'مدة الاشتراك بالأيام', m: '0 = بدون انتهاء. بتتطبق على الاشتراكات الجديدة.', f: 1, num: 1, ph: 'مثلاً 90', y: 'حفظ' });
  if (v === null || v === '' || !(+v >= 0)) return;
  const r = await MT.sb.from('courses').update({ access_days: Math.floor(+v) || null }).eq('id', id);
  if (r.error) return toast('فشل التعديل');
  toast('تم ✅'); await again();
}
