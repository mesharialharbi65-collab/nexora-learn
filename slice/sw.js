// درس ومرح — ديرتي offline cache (scope: /play/slice/). Network first for code so updates land; cache as fallback.
const CACHE = 'dm-slice-v2';
const CORE = ['./', 'index.html', 'slice.css?v=2', 'game.js?v=2', 'qe.js?v=1', 'art.js?v=2', 'shell.js?v=1', 'parent.js?v=2', 'board.js?v=2', 'map.js?v=1', 'sync.js?v=1', 'gen/math-arrays.json', 'gen/en-plural.json', 'gen/math-mine.json', 'gen/math-balance-add.json', 'gen/math-balance-mul.json', 'gen/math-saw.json', 'gen/en-saw.json',
  '/world/a/saqqor_idle-s.webp', '/world/a/saqqor_cheer-s.webp', '/world/a/saqqor_point-s.webp', '/world/a/saqqor_wave-s.webp'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE).catch(() => {}))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('dm-slice-') && x !== CACHE).map(x => caches.delete(x))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok && new URL(e.request.url).origin === location.origin) { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: false }).then(r => r || caches.match(e.request, { ignoreSearch: true }))));
});
