// الشبكة أولاً (عشان التحديثات توصل)، والكاش وقت انقطاع النت. طلبات Supabase مش بتتخزن
const CACHE = 'mt-v29';
const SHELL = ['./', 'index.html', 'style.css', 'config.js', 'loader.js', 'mutamayez-api.js', 'app-core.js', 'app-security.js', 'app-public.js', 'app-classroom.js', 'app-student.js', 'exam.js', 'app-admin.js', 'app-final.js', 'app-center.js', 'landing.js', 'student.js', 'admin.js', 'app-views.js', 'manifest.json', 'icon-192.png'];

self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
  .then(() => self.clients.claim())));

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || (url.origin !== location.origin && url.hostname !== 'cdn.jsdelivr.net')) return;
  e.respondWith(fetch(req).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  }).catch(() => caches.match(req, { ignoreSearch: true })
    .then(hit => hit || (req.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
});
