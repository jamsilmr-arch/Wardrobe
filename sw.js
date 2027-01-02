const CACHE = 'wardrobe-v82';
const ASSETS = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './engine.js',
  './garment-photos.js',
  './hair.js',
  './hair-photos.js',
  './beauty.js',
  './sync.js',
  './silhouette-templates.js',
  './manifest.webmanifest',
  './icons/icon.svg',
  './icons/logo.svg',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

const MEDIAPIPE_CACHE = 'mediapipe-v2'; // v2 evicts any poisoned v1 entry // face analysis model/wasm, kept across app updates

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys
        .filter((k) => k !== CACHE && k !== MEDIAPIPE_CACHE)
        .map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  // MediaPipe CDN + face model: cache-first so the ~14MB first download
  // only happens once. The photo itself is never sent anywhere.
  if (url.hostname === 'cdn.jsdelivr.net' || url.hostname === 'storage.googleapis.com') {
    e.respondWith(
      caches.open(MEDIAPIPE_CACHE).then(async (cache) => {
        const cached = await cache.match(e.request);
        if (cached) return cached;
        const res = await fetch(e.request);
        if (res.status === 200) cache.put(e.request, res.clone()).catch(() => {});
        return res;
      }),
    );
    return;
  }
  // Version check: always network so a stale client can see the newest build.
  if (url.pathname.endsWith('/version.json')) return;
  // Weather API: always network, never cache.
  if (url.origin !== self.location.origin) return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then((cached) => {
      const network = fetch(e.request).then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy));
        }
        return res;
      }).catch(() => cached);
      return cached || network;
    }),
  );
});
