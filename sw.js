const CACHE_NAME = 'vellum-v14-offline';
const SHELL = [
  './',
  './index.html',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './art/stage-1.jpg',
  './art/stage-2.jpg',
  './art/stage-3.jpg',
  './art/stage-4.jpg',
  './art/stage-5.jpg',
  './art/stage-6.jpg',
  './art/stage-7.jpg'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(SHELL)));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = e.request.url;
  // Network-first for live dictionary/frequency API calls
  if (url.includes('datamuse.com') || url.includes('wiktionary.org') || url.includes('dictionaryapi.dev')) {
    e.respondWith(fetch(e.request).catch(() => caches.match(e.request)));
    return;
  }
  // Network-first for HTML navigations so app updates apply immediately on refresh
  if (e.request.mode === 'navigate' || url.endsWith('/') || url.endsWith('/index.html')) {
    e.respondWith(
      fetch(e.request)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(e.request, copy));
          }
          return res;
        })
        .catch(() => caches.match(e.request).then((hit) => hit || caches.match('./index.html')))
    );
    return;
  }
  // Cache-first for static art, icons, and manifest
  e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request)));
});
