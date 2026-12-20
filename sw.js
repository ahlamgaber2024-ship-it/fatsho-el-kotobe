const CACHE_NAME = 'fattishu-al-kutub-v20';
const ASSETS = [
  './',
  './index.html',
  './manifest-v20.json',
  './favicon-16.png?v=20',
  './favicon-32.png?v=20',
  './app-icon-180.png?v=20',
  './app-icon-192.png?v=20',
  './app-icon-512.png?v=20',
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
