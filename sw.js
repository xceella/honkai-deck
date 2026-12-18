const CACHE_NAME = 'honkai-deck-v26';
const STATIC_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/styles.css?v=26',
  './css/extras.css?v=26',
  './css/hsr-gradients.css?v=26',
  './css/planner.css?v=26',
  './css/planner-float.css?v=26',
  './js/app.js?v=26',
  './js/starfield.js',
  './js/data-loader.js',
  './js/text-format.js',
  './js/relics-view.js',
  './js/cones-view.js',
  './js/roster-view.js',
  './js/planner-engine.js',
  './js/planner-view.js',
  './data/manifest.json',
  './data/relic_rules.json',
  './data/cone_rules.json',
  './data/signature_cones.json',
  './data/character_rules.json',
  './data/pros_cons_1.json',
  './data/pros_cons_2.json',
  './assets/icon.svg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);
  if (url.origin === self.location.origin) {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          if (response && response.status === 200) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }
          return response;
        })
        .catch(() => caches.match(event.request))
    );
  }
});
