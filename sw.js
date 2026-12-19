const CACHE_NAME = 'honkai-deck-v28';
const STATIC_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/styles.css?v=28',
  './css/extras.css?v=28',
  './css/hsr-gradients.css?v=28',
  './css/planner.css?v=28',
  './css/planner-float.css?v=28',
  './js/app.js?v=28',
  './js/starfield.js?v=28',
  './js/data-loader.js?v=28',
  './js/text-format.js?v=28',
  './js/relics-view.js?v=28',
  './js/cones-view.js?v=28',
  './js/roster-view.js?v=28',
  './js/planner-engine.js?v=28',
  './js/planner-view.js?v=28',
  './js/engine-contract.js?v=28',
  './js/catalog-resolver.js?v=28',
  './js/coverage.js?v=28',
  './data/manifest.json?v=28',
  './data/relic_rules.json?v=28',
  './data/cone_rules.json?v=28',
  './data/signature_cones.json?v=28',
  './data/character_rules.json?v=28',
  './data/pros_cons_1.json?v=28',
  './data/pros_cons_2.json?v=28',
  './assets/icon.svg'
];

// O worker anterior continua atendendo suas abas até o fechamento.
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(STATIC_ASSETS.map(path => new Request(path, {cache:'reload'})));
    const manifest = await (await cache.match('./data/manifest.json?v=28')).json();
    if (manifest.release !== 28 || manifest.revision !== '03907e798b46f9eb109a1f882055cdf49ce3d374')
      throw new Error('Pacote incompatível');
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => /^honkai-deck-v\d+$/.test(key) && key !== CACHE_NAME)
    .map(key => caches.delete(key)))));
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin || !url.href.startsWith(self.registration.scope)) return;
  const key = event.request.mode === 'navigate' ? './index.html' : event.request;
  event.respondWith(caches.open(CACHE_NAME).then(async cache =>
    (await cache.match(key)) ?? fetch(event.request)));
});
