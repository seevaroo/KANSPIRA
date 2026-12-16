const CACHE_NAME = 'kantin-smkn20-v78';
const APP_SHELL = [
  './',
  './index.html',
  './guru.html',
  './admin.html',
  './pages/aspirasi.html',
  './pages/aspirasi-terkirim.html',
  './pages/faq.html',
  './pages/about.html',
  './pages/offline.html',
  './pages/maintenance.html',
  './pages/kuota-habis.html',
  './pages/tutup-akhir-pekan.html',
  './style.css',
  './css/base.css',
  './css/home.css',
  './css/aspirasi.css',
  './css/dashboard.css',
  './css/pages.css',
  './css/responsive.css',
  './app.js',
  './manifest.json',
  './manifest-guru.json',
  './manifest-admin.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon.svg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Anti-cache: jangan pernah cache API Google Apps Script
  if (
    url.hostname.includes('script.google.com') ||
    url.hostname.includes('script.googleusercontent.com')
  ) {
    return;
  }

  // Navigation requests: network-first, then cached page, then offline.html
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          return response;
        })
        .catch(() => caches.match(request).then((cached) => cached || caches.match('./pages/offline.html')))
    );
    return;
  }

  // Same-origin assets: network-first for app.js (so MAINTENANCE_MODE/version updates apply immediately), cache-first for others
  if (url.origin === self.location.origin) {
    if (url.pathname.endsWith('/app.js')) {
      event.respondWith(
        fetch(request)
          .then((response) => {
            if (response && response.status === 200) {
              const copy = response.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
            }
            return response;
          })
          .catch(() => caches.match(request))
      );
      return;
    }

    event.respondWith(
      caches.match(request).then((cached) => {
        const networkFetch = fetch(request)
          .then((response) => {
            if (response && response.status === 200) {
              const copy = response.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
            }
            return response;
          })
          .catch(() => cached);

        return cached || networkFetch;
      })
    );
  }
});
