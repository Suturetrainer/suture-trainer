// Keeps the app working offline. Fresh files are used whenever there is a connection.
const CACHE = 'suture-trainer-v30';
const FILES = [
  './', 'product.html', 'how-to-use.html', 'videos.html', 'patterns.html', 'stitch.html', 'universities.html',
  'faq.html', 'contact.html', 'order.html', 'install.html',
  'style.css?v=28', 'layout.js?v=28', 'app.js?v=28', 'config.js?v=28', 'manifest.webmanifest',
  'assets/figtree-latin-wght-normal.woff2', 'assets/figtree-latin-wght-italic.woff2',
  'assets/alexandria-arabic-wght-normal.woff2', 'assets/alexandria-latin-wght-normal.woff2',
  'assets/logo.webp', 'assets/home-5.webp', 'assets/standard-film.webp', 'assets/premium-film.webp', 'assets/boxes.jpg',
  'assets/tool-holder.webp', 'assets/tool-scissors.webp', 'assets/tool-tissue-forceps.webp', 'assets/tool-scalpel.webp', 'assets/tool-suture.webp', 'assets/guided.png', 'assets/blank.png',
  'assets/belt.jpg', 'assets/fix-thigh.jpg', 'assets/fix-thigh-film.webp', 'assets/fix-arm-2.jpg', 'assets/fix-board.jpg', 'assets/blindfold.jpg', 'assets/standard-set.webp', 'assets/premium-set.webp', 'assets/box-white-front.webp', 'assets/box-white-back.webp', 'assets/box-navy-front.webp', 'assets/box-navy-back.webp', 'assets/icon.svg', 'assets/app-192.png', 'assets/app-512.png',
];
self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('suture-trainer-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const { request } = e;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  // A film is kept after its first download, so the next visit starts it at once. A changed film gets a new file name.
  if (request.url.endsWith('.mp4')) {
    if (request.headers.has('range')) return;
    e.respondWith(caches.match(request).then(kept => kept || fetch(request).then(res => {
      if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(request, copy))); }
      return res;
    })));
    return;
  }
  // Pages skip the browser's ten-minute cache, so an update shows on the next visit.
  const page = request.mode === 'navigate';
  e.respondWith((page ? fetch(request, { cache: 'no-cache' }) : fetch(request)).then(res => {
    if (res.ok) {
      const copy = res.clone();
      e.waitUntil(caches.open(CACHE).then(c => c.put(request, copy)));
    }
    return res;
  }).catch(async () => (await caches.match(request, { ignoreSearch: true }))
    || (page && await caches.match('./')) || Response.error()));
});
