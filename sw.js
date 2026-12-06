// Akıntıya Karşı — çevrimdışı önbellek. Sürümü değiştirince eski önbellek silinir.
const CACHE = 'akinti-v2';
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'privacy.html', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

// Sayfa: önce ağ (güncel sürüm), olmazsa önbellek. Diğer dosyalar (three.js, yazı tipleri, simgeler): önce önbellek.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Aynı alan adındaki başka projelerin (ör. /500/) sayfalarına dokunma: yalnızca oyunun kendi dosyaları.
  const own = url.origin === location.origin && (/^\/(index\.html|privacy\.html|manifest\.webmanifest|sw\.js)?$/.test(url.pathname) || url.pathname.startsWith('/icons/'));
  const cacheable = own || /(^|\.)(jsdelivr\.net|googleapis\.com|gstatic\.com)$/.test(url.hostname);
  if (!cacheable) return;
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(req, copy)); return r; })
      .catch(() => caches.match(req).then(r => r || caches.match('index.html'))));
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => {
    if (r.ok || r.type === 'opaque') { const copy = r.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return r;
  })));
});
