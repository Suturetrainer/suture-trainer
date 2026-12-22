// Keeps the app working offline. Fresh files are used whenever there is a connection.
const CACHE = 'suture-trainer-v6';
const FILES = [
  './', 'product.html', 'how-to-use.html', 'videos.html', 'patterns.html', 'stitch.html', 'universities.html',
  'faq.html', 'contact.html', 'order.html', 'install.html',
  'style.css?v=6', 'layout.js?v=6', 'app.js?v=6', 'config.js?v=6', 'manifest.webmanifest',
  'assets/figtree-latin-wght-normal.woff2', 'assets/figtree-latin-wght-italic.woff2',
  'assets/alexandria-arabic-wght-normal.woff2', 'assets/alexandria-latin-wght-normal.woff2',
  'assets/hero.jpg', 'assets/hero-ar.jpg', 'assets/hero-mobile.jpg', 'assets/guided.png', 'assets/blank.png',
  'assets/belt.jpg', 'assets/fix-thigh.jpg', 'assets/fix-arm.jpg', 'assets/fix-table.jpg', 'assets/blindfold.jpg', 'assets/wordmark-white.png', 'assets/icon.svg', 'assets/app-192.png', 'assets/app-512.png',
];
self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('suture-trainer-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const { request } = e;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  e.respondWith(fetch(request).then(res => {
    if (res.ok) {
      const copy = res.clone();
      e.waitUntil(caches.open(CACHE).then(c => c.put(request, copy)));
    }
    return res;
  }).catch(async () => (await caches.match(request, { ignoreSearch: true }))
    || (request.mode === 'navigate' && await caches.match('./')) || Response.error()));
});
