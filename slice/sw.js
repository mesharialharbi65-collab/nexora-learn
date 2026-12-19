// درس ومرح — ديرتي offline cache (scope: /play/slice/). Network first for code so updates land; cache as fallback.
const CACHE = 'dm-slice-v21';
const CORE = ['./', 'index.html', 'slice.css?v=8', 'game.js?v=20', 'city.js?v=4', 'data/diratiCatalog.js?v=3', 'art/pix/people.png?v=1', 'art/pix/animals.png?v=1', 'art/pix/pix.json?v=2', 'qe.js?v=3', 'mastery.js?v=1', 'art.js?v=9', 'iso-layout.js?v=3', 'iso-art.js?v=3', 'audio.js?v=2', 'shell.js?v=1', 'parent.js?v=3', 'board.js?v=5', 'map.js?v=2', 'sync.js?v=4', 'menu.js?v=3', 'pixi-view.js?v=2', 'vendor/pixi.min.mjs?v=8.23.0', 'cloud.js?v=1', 'kidtest.js?v=1',
  'gen/math-arrays.json', 'gen/en-plural.json', 'gen/math-mine.json', 'gen/math-balance-add.json', 'gen/math-balance-mul.json', 'gen/math-saw.json', 'gen/en-saw.json',
  '/world/a/saqqor_idle-s.webp', '/world/a/saqqor_cheer-s.webp', '/world/a/saqqor_point-s.webp', '/world/a/saqqor_wave-s.webp', '/world/a/saqqor_jump-s.webp'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE).catch(() => {}))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('dm-slice-') && x !== CACHE).map(x => caches.delete(x))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok && new URL(e.request.url).origin === location.origin) { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: false }).then(r => r || caches.match(e.request, { ignoreSearch: true }))));
});
