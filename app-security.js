/* الدفعة 1: المشغل المحمي، العلامة المائية، أدوات المطور، مراقبة الامتحان، صور خاصة، Sentry */

// ===== 15: Sentry =====
(() => {
  const dsn = window.MT_CONFIG?.SENTRY_DSN;
  if (!dsn) return;
  const s = document.createElement('script');
  s.src = 'https://browser.sentry-cdn.com/8.55.0/bundle.min.js';
  s.crossOrigin = 'anonymous';
  s.onload = () => Sentry.init({
    dsn, sendDefaultPii: false,
    beforeSend: e => JSON.parse(JSON.stringify(e).replace(/01[0125]\d{8}/g, '[phone]'))
  });
  document.head.append(s);
})();

// ===== 6: فك الرابط (جوه المشغل بس، من غير تخزينه) =====
async function decryptUrl(m) {
  if (!m?.enc) return m?.video_url || '';
  const bin = x => Uint8Array.from(atob(x.replace(/\s/g, '')), c => c.charCodeAt(0));
  const { data } = await MT.sb.auth.getSession();
  const part = data.session.access_token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
  const sid = JSON.parse(atob(part)).session_id || '';
  const raw = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(sid + ':' + await MT.fingerprint()));
  const key = await crypto.subtle.importKey('raw', raw, 'AES-CBC', false, ['decrypt']);
  return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-CBC', iv: bin(m.iv) }, key, bin(m.enc)));
}

// ===== 4: العلامة المائية =====
let wmObs = null, wmTimer = null, ytPlayer = null;
function pauseMedia() {
  try { ytPlayer?.pauseVideo(); } catch (e) {}
  q$('.pl video').forEach(v => v.pause());
}
function wmVisible(box, wm) {
  if (!wm || !box.contains(wm) || !wm.textContent.trim()) return false;
  const s = getComputedStyle(wm), r = wm.getBoundingClientRect(), b = box.getBoundingClientRect();
  const alpha = (s.color.match(/[\d.]+/g) || [])[3];
  for (let e = wm; e && e !== box.parentElement; e = e.parentElement) {
    const c = getComputedStyle(e);
    if (c.display === 'none' || +c.opacity < 0.5 || /opacity\(0|blur/.test(c.filter)) return false;
  }
  return s.visibility === 'visible' && parseFloat(s.fontSize) >= 10 && !(alpha !== undefined && +alpha < 0.25)
    && +s.zIndex >= 3 && s.clipPath === 'none' && s.transform === 'none' && r.width > 20 && r.height > 8
    && r.right > b.left && r.left < b.right && r.bottom > b.top && r.top < b.bottom;
}
function watchWatermark(box) {
  stopWatch();
  const wm = box.querySelector('.wm'), text = wm?.textContent;
  const check = () => {
    if (!box.isConnected) return stopWatch();
    if (wm.textContent === text && wmVisible(box, wm)) return;
    stopWatch(); pauseMedia(); ytPlayer = null;
    box.innerHTML = '<div class="pl-stop">الفيديو وقف لأن العلامة المائية اتشالت.<button class="btn s" onclick="location.reload()">إعادة التحميل</button></div>';
  };
  wmObs = new MutationObserver(check);
  wmObs.observe(box.parentElement, { subtree: true, childList: true, attributes: true, characterData: true });
  wmTimer = setInterval(check, 1000);
}
function stopWatch() { wmObs?.disconnect(); clearInterval(wmTimer); wmObs = null; }

// ===== 5: أدوات المطور (كمبيوتر) =====
let dtOpen = false;
const DESKTOP = matchMedia('(pointer:fine)').matches;
function setDt(on) {
  dtOpen = on;
  $('.pl')?.classList.toggle('dt', on);
  if (on) pauseMedia();
}
if (DESKTOP) {
  addEventListener('keydown', e => {
    const k = e.key.toUpperCase();
    if (k === 'F12' || ((e.ctrlKey || e.metaKey) && (e.shiftKey || e.altKey) && 'IJC'.includes(k)) || ((e.ctrlKey || e.metaKey) && k === 'U')) {
      e.preventDefault();
      if ($('.pl')) setDt(true);
    }
  }, true);
  const probe = new Function('debugger');
  setInterval(() => {
    if (!$('.pl') || document.hidden || state.user?.role === 'admin') return;
    const t = performance.now();
    probe(); // بتوقف التنفيذ لو الأدوات مفتوحة
    setDt(performance.now() - t > 120);
  }, 1500);
}

// ===== 6+7: المشغل =====
const toggleFs = box => document.fullscreenElement ? document.exitFullscreen()
  : box.requestFullscreen ? box.requestFullscreen() : box.classList.toggle('full');
const mmss = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');

async function guard() {
  const box = $('.pl'), lid = pl.lid, l = allLessons().find(x => x.id === lid);
  if (!box || !l || box.dataset.ready) return;
  box.dataset.ready = '1';
  ytPlayer = null;
  let url = '';
  try { url = await decryptUrl(pl.srv ? state.curMedia.alt : state.curMedia); } catch (e) { console.error('decrypt', e.name); }
  if (!box.isConnected) return;
  const say = t => box.insertAdjacentHTML('beforeend', `<div class="pl-stop">${t}</div>`);
  const fsBtn = () => {
    box.insertAdjacentHTML('beforeend', '<button class="btn s fs" aria-label="ملء الشاشة">⛶</button>');
    box.querySelector('.fs').onclick = () => toggleFs(box);
  };
  if (pl.left === 0) { say('انتهت مرات المشاهدة المسموحة لهذه الحصة'); return watchWatermark(box); }
  const id = ytid(url);
  const drive = gdid(url);
  if (drive) {
    box.insertAdjacentHTML('beforeend', `<iframe sandbox="allow-scripts allow-same-origin" allow="autoplay;encrypted-media" src="https://drive.google.com/file/d/${drive}/preview"></iframe><div class="drv-top"></div>`);
    fsBtn();
    // مفيش تتبع جوه Drive: بنحسب وقت فتح الصفحة
    let sec = 0;
    const f = box.querySelector('iframe'), i = setInterval(() => {
      if (!f.isConnected) return clearInterval(i);
      if (!document.hidden) beat(++sec, Math.max(300, (l.duration || 5) * 60), 1);
    }, 1000);
  } else if (id) {
    box.insertAdjacentHTML('beforeend', `<div class="ytc"><iframe id="yp" sandbox="allow-scripts allow-same-origin allow-presentation" allow="autoplay;encrypted-media" tabindex="-1" src="https://www.youtube-nocookie.com/embed/${id}?enablejsapi=1&controls=0&disablekb=1&fs=0&rel=0&iv_load_policy=3&playsinline=1&origin=${location.origin}"></iframe></div>
      <button class="shield" aria-label="تشغيل أو إيقاف">▶</button>
      <div class="ybar" dir="ltr"><button class="pp">▶</button><input type="range" min="0" max="1000" value="0" aria-label="موضع الفيديو"><span class="yt-t">0:00</span><button class="sp">1x</button></div>`);
    fsBtn();
    ytMount(box, id, l);
  } else if (/\.(mp4|webm|ogg)(\?|$)/i.test(url)) {
    const v = document.createElement('video');
    v.controls = true; v.playsInline = true; v.disablePictureInPicture = true;
    v.setAttribute('controlsList', 'nodownload nofullscreen noremoteplayback');
    v.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';
    v.ontimeupdate = () => !v.seeking && beat(v.currentTime, v.duration, v.playbackRate);
    v.onloadedmetadata = () => { v.currentTime = resumeAt(v.duration); v.playbackRate = speed(); syncDuration(lid, v.duration); };
    v.onplay = () => dtOpen && v.pause();
    v.src = url;
    box.append(v);
    fsBtn();
  } else say(url ? 'رابط الفيديو مش مدعوم' : state.curMedia?.enc ? 'تعذر تشغيل الفيديو، حدّث الصفحة' : 'الفيديو لسه متضافش');
  if (/\.(mp4|webm|ogg)(\?|$)/i.test(url)) {
    box.insertAdjacentHTML('beforeend', `<button class="btn s spd">${speed()}x</button>`);
    box.querySelector('.spd').onclick = e => { const v = box.querySelector('video'); v.playbackRate = nextSpeed(v.playbackRate); e.target.textContent = v.playbackRate + 'x'; };
  }
  serverBar();
  watchWatermark(box);
}

function ytMount(box, id, l) {
  const make = () => {
    if (!box.isConnected) return;
    const sh = box.querySelector('.shield'), pp = box.querySelector('.pp'), rg = box.querySelector('input'),
      tm = box.querySelector('.yt-t'), sp = box.querySelector('.sp');
    const frame = box.querySelector('#yp');
    const p = new YT.Player(frame, { events: {
      onReady() {
        ytPlayer = p;
        const from = resumeAt(p.getDuration());
        if (from) { p.seekTo(from, true); p.pauseVideo(); }
        p.setPlaybackRate(speed()); sp.textContent = speed() + 'x';
        syncDuration(l.id, p.getDuration());
        const toggle = () => { if (!dtOpen) p.getPlayerState() === 1 ? p.pauseVideo() : p.playVideo(); };
        sh.onclick = pp.onclick = toggle;
        rg.oninput = () => p.seekTo(rg.value / 1000 * p.getDuration(), true);
        sp.onclick = () => { const n = nextSpeed(p.getPlaybackRate()); p.setPlaybackRate(n); sp.textContent = n + 'x'; };
        const i = setInterval(() => {
          if (!frame.isConnected) return clearInterval(i);
          const d = p.getDuration?.();
          if (!d) return;
          rg.value = p.getCurrentTime() / d * 1000;
          tm.textContent = mmss(p.getCurrentTime()) + ' / ' + mmss(d);
          if (p.getPlayerState() !== 1) { pl.prev = null; return; }
          beat(p.getCurrentTime(), d, p.getPlaybackRate());
        }, 1000);
      },
      onStateChange(e) {
        const on = e.data === 1;
        if (on && dtOpen) p.pauseVideo();
        pp.textContent = on ? '❚❚' : '▶';
        // الغطاء المعتم وقت الإيقاف/النهاية بيخبي اقتراحات يوتيوب
        sh.classList.toggle('on', on || e.data === 3);
        sh.textContent = on ? '' : e.data === 0 ? '↻' : '▶';
      }
    } });
  };
  if (window.YT?.Player) return make();
  window.onYouTubeIframeAPIReady = make;
  if (!$('#yta')) {
    const s = document.createElement('script');
    s.id = 'yta'; s.src = 'https://www.youtube.com/iframe_api';
    document.head.append(s);
  }
}

// ===== 10: الخروج من صفحة الامتحان =====
let filePickAt = 0;
document.addEventListener('click', e => { if (e.target.closest?.('input[type=file]')) filePickAt = Date.now(); }, true);
document.addEventListener('change', e => { if (e.target.type === 'file') filePickAt = 0; }, true);
document.addEventListener('visibilitychange', () => {
  const [r, lid] = H();
  if (r !== 'exam' || !state.examStart[lid]) return;
  if (Date.now() - filePickAt < 120000) return; // الكاميرا/المعرض لرفع الإجابة
  if (document.hidden) MT.logViolation(lid, 'tab_hidden');
  else toast('خروجك من صفحة الامتحان اتسجل وهيظهر للمدرس');
});

async function loadViolations() {
  const el = $('#viol');
  if (!el || el.dataset.done) return;
  el.dataset.done = '1';
  const r = await MT.sb.from('exam_violations').select('user_id, lesson_id, at, profiles(name, phone)').order('at', { ascending: false }).limit(500);
  if (r.error) return el.textContent = 'تعذر التحميل';
  const g = {};
  r.data.forEach(v => { const k = v.user_id + v.lesson_id; (g[k] = g[k] || { ...v, n: 0 }).n++; });
  el.innerHTML = Object.values(g).map(v => `<div class="li"><span>${esc(v.profiles?.name)} (${esc(v.profiles?.phone)})<br><small class="mu">${esc(allLessons().find(l => l.id === v.lesson_id)?.title || '')} · ${new Date(v.at).toLocaleString('ar-EG')}</small></span><b class="err">${v.n} خروج</b></div>`).join('') || '<p class="mu">مفيش محاولات مسجلة</p>';
}

// ===== 12: روابط مؤقتة للصور الخاصة =====
async function signImages() {
  for (const img of q$('img[data-priv]:not([data-signed])')) {
    img.dataset.signed = '1';
    MT.sb.storage.from('exams').createSignedUrl(img.dataset.priv, 900).then(r => { if (r.data) img.src = r.data.signedUrl; });
  }
}
new MutationObserver(() => { signImages(); loadViolations(); })
  .observe(document.body, { childList: true, subtree: true });
