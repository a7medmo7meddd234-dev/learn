// يحمّل الكود الأساسي من CDN المركزي، ولو وقع يرجع للملفات المحلية
(() => {
  // 127: Safari/Samsung القديم
  if (!Array.prototype.at) Object.defineProperty(Array.prototype, 'at', { value(i) { return this[i < 0 ? this.length + i : i]; }, configurable: true, writable: true });
  const C = window.MT_CONFIG;
  const files = ['mutamayez-api.js', 'app-core.js', 'app-security.js', 'app-public.js', 'app-classroom.js', 'app-student.js', 'exam.js', 'app-admin.js', 'app-final.js', 'app-center.js', 'landing.js', 'student.js', 'admin.js', 'app-views.js']; // app-views لازم الأخير
  const load = (base, i) => {
    if (i >= files.length) return;
    const s = document.createElement('script');
    s.src = base + files[i] + (base ? '' : '?v=' + C.VERSION);
    s.onload = () => load(base, i + 1);
    s.onerror = () => base && load('', i);
    document.body.append(s);
  };
  load(C.CDN_BASE || '', 0);
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
