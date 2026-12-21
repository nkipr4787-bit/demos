const prefix = 'broker-files-' + self.registration.scope + '-';
const version = prefix + 'v1';
const assets = [
  './', './index.html', './style.css', './theme.css', './app.js', './manifest.webmanifest',
  './repo/sync.mjs', './repo/sync.test.mjs', '../theme.css', '../icon.svg',
  '../display.woff2', '../poppins-400.woff2', '../poppins-500.woff2', '../poppins-600.woff2'
].map(path => new URL(path, self.registration.scope).href);

self.addEventListener('install', event => {
  event.waitUntil(caches.open(version).then(cache => cache.addAll(assets)));
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith(prefix) && k !== version).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || !assets.includes(event.request.url)) return;
  event.respondWith(caches.open(version).then(async cache => {
    const hit = await cache.match(event.request);
    return hit || fetch(event.request);
  }));
});
