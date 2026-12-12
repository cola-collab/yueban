const CACHE = 'yueban-v12';
const RELEASE = '2026.12.12.3';
const ASSETS = ['./', './index.html', './style.css', './app.js','./health.mjs','./guide-ui.mjs','./guide-library.mjs','./journal.mjs','./anban-180.png','./anban-192.png','./anban-512.png', './care-data.mjs', './state.mjs', './logic.mjs', './icon.svg', './manifest.webmanifest', './vendor/open-props/sizes.min.css', './vendor/open-props/easings.min.css', './vendor/phosphor/gear-six.svg', './vendor/phosphor/calendar-dots.svg', './vendor/phosphor/hand-heart.svg', './vendor/phosphor/first-aid.svg', './vendor/phosphor/arrow-right.svg', './vendor/phosphor/arrow-left.svg', './vendor/phosphor/drop.svg'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => /^yueban-v[0-9]+$/.test(key) && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const urls=new Set(ASSETS.map(asset=>new URL(asset,self.registration.scope).href));
  if(event.request.method!=='GET'||!urls.has(event.request.url))return;
  event.respondWith(caches.open(CACHE).then(async cache=>(await cache.match(event.request))||fetch(event.request)));

});
self.addEventListener('message', event => {
  if (event.data?.type === 'VERSION') event.source?.postMessage({ type: 'YUEBAN_VERSION', version: RELEASE });
});
