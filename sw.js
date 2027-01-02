/* ==========================================================================
   ayat-world Service Worker — Edge & Offline Resilience for 1M+ Visitors
   Caches versioned static JS/CSS/data/vendor/audio assets locally so repeat
   page views avoid hammering origin servers while keeping HTML fresh.
   ========================================================================== */
const CACHE_PREFIX = 'ayat-world-static-';
const CACHE_NAME = CACHE_PREFIX + 'v20270101r';

const CORE_PRECACHE = [
  'vendor/three/three.min.js',
  'data/surahs-meta.js',
  'data/game-catalog.js',
  'data/reciters-catalog.js',
  'data/quran-uthmani.json',
  'data/surahs-meta.json',
  'css/main.css?v=20261231d',
  'css/animations.css?v=20261230e',
  'css/whiteboard.css?v=20261231f',
  'css/math-master.css?v=20261231g',
  'css/library.css?v=20261231d',
  'css/ceremony.css?v=20261231d',
  'css/games-hub.css?v=20270101q',
  'js/auth-gate.js?v=20270101q',
  'js/main.js?v=20270101r',
  'js/core/quran-library.js?v=20270101d',
  'js/core/reciters-library.js?v=20261230z',
  'js/core/pdf-hd-viewer.js?v=20261231d',
  'js/core/digital-library.js?v=20270101d',
  'js/ui/library-screen.js?v=20270101d',
  'js/ui/ceremony-screen.js?v=20270101q',
  'js/ui/games-screen.js?v=20270101e',
  'js/games/games-remote.js?v=20270101m',
  'js/games/listen-choose-letter-3d.js?v=20270101n',
  'js/games/quran-train-3d.js?v=20270101r',
  'assets/images/brand-ayat-academy.jpg?v=20261230d',
  'assets/images/whatsapp-plush-3d.png?v=20270101q',
  'assets/images/car-yellow-rear.png?v=20261230w',
  'assets/images/train-1car-right.png?v=20270101p',
  'assets/images/train-2car-right.png?v=20270101p',
  'assets/images/train-full-right.png?v=20270101k',
  'assets/images/train-empty-right.png?v=20270101k',
  'assets/images/train-seat-cab.png?v=20270101k',
  'assets/images/train-seat-pink.png?v=20270101k',
  'assets/images/train-seat-purple.png?v=20270101k',
  'assets/images/train-kid-front-1.png?v=20270101m',
  'assets/images/train-kid-front-2.png?v=20270101m',
  'assets/images/train-kid-front-3.png?v=20270101m',
  'assets/images/tree-cartoon.png?v=20261231t'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => Promise.allSettled(CORE_PRECACHE.map((url) => cache.add(url))))
      .catch(() => {})
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((k) => k.startsWith(CACHE_PREFIX) && k !== CACHE_NAME)
          .map((k) => caches.delete(k))
      ))
      .catch(() => {})
      .then(() => self.clients.claim())
  );
});

function isCacheableStaticPath(pathname) {
  return /\/(js|css|data|vendor|assets)\//i.test(pathname);
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (!req || req.method !== 'GET') return;
  let url;
  try {
    url = new URL(req.url);
  } catch (_e) {
    return;
  }
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith('/sw.js')) return;

  // HTML documents: Network-first so latest deploys apply immediately, fallback cleanly offline
  if (req.mode === 'navigate' || /\.html?$/i.test(url.pathname) || url.pathname.endsWith('/')) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok && res.type === 'basic') {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(req))
    );
    return;
  }

  // Static app bundles, data files, images & letter MP3s: Stale-While-Revalidate (instant zero-latency serve)
  if (isCacheableStaticPath(url.pathname)) {
    event.respondWith(
      caches.open(CACHE_NAME).then((cache) =>
        cache.match(req).then((cached) => {
          const networkFetch = fetch(req)
            .then((res) => {
              if (res && res.ok && res.type === 'basic') {
                cache.put(req, res.clone()).catch(() => {});
              }
              return res;
            })
            .catch(() => cached);
          return cached || networkFetch;
        })
      )
    );
  }
});
