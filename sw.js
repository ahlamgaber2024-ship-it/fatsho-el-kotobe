const CACHE_NAME = 'fattishu-al-kutub-v19';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './favicon-16.png?v=19',
  './favicon-32.png?v=19',
  './favicon.png?v=19',
  './1797779182892.jpg?v=19',
  './icons/apple-touch-icon-180.png?v=19',
  './icons/icon-192.png?v=19',
  './icons/icon-512.png?v=19',
  './audio/ambient.mp3?v=16',
  './fathers-1.html',
  './fathers-2.html',
  './fathers-3.html',
  './fathers_quotes_40.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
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
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          return response;
        })
        .catch(() => caches.match(event.request))
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((response) => {
        const copy = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        return response;
      });
    })
  );
});
