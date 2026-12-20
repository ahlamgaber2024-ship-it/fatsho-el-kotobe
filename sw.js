const CACHE_NAME = 'fattesho-el-kotob-v5';
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './manifest.json',
  './supabase-config.js',
  './dev-tab.html',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './audio/ambient.wav',
  './bible_questions_31.json',
  './saints_questions_40.json',
  './fathers_quotes_40.json',
  './riddles_part_1.json',
  './riddles_part_2.json',
  './fathers-1.html',
  './fathers-2.html',
  './fathers-3.html'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS_TO_CACHE)).catch(() => {})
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
  event.respondWith(
    caches.match(event.request).then((cached) => cached || fetch(event.request))
  );
});
