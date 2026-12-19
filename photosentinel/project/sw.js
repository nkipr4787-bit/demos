// Only this camera tool and its local font need to work after an offline reload.
const cacheName = 'photosentinel-camera01-v1';
const paths = ['./', './index.html', './style.css', './theme.css', './app.js', '../type.woff2',
  '../theme.css', './repo/progress.mjs', './repo/vision.mjs', './repo/camera.js'];
const urls = new Set(paths.map(path => new URL(path, self.location).href));
self.addEventListener('install', event => event.waitUntil(
  caches.open(cacheName).then(cache => cache.addAll(paths)).then(() => self.skipWaiting())
));
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || !urls.has(event.request.url)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    try {
      const response = await fetch(event.request);
      if (response.ok) await cache.put(event.request, response.clone());
      return response;
    } catch {
      return cache.match(event.request);
    }
  })());
});
