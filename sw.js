// מאמן השחמט: offline cache. Bump the version to push an update.
const V = 'chess-coach-v11';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png'];
const EXT = /(^|\.)cdnjs\.cloudflare\.com$/;
const ENGINE = ['stockfish-19-lite-single.js', 'stockfish-19-lite-single.wasm'];  // optional: kept for offline use if present

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL).then(() => Promise.all(ENGINE.map(u => c.add(u).catch(() => {})))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
const keep = (req, res) => { if (res && (res.ok || res.type === 'opaque')) { const copy = res.clone(); caches.open(V).then(c => c.put(req, copy)); } return res; };
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    if (req.mode === 'navigate') {
      // page: try the network first so updates arrive, fall back to the saved copy offline
      e.respondWith(fetch(req).then(res => keep('index.html', res)).catch(() => caches.match('index.html')));
    } else {
      e.respondWith(caches.match(req).then(m => m || fetch(req).then(res => keep(req, res))));
    }
  } else if (EXT.test(url.hostname)) {
    // the Stockfish engine: cache after the first download (the app checks its fingerprint before running it)
    e.respondWith(caches.match(req).then(m => m || fetch(req).then(res => keep(req, res))));
  }
});
