const APP_CACHE = 'calcflow-shell-v6';
const RUNTIME_CACHE = 'calcflow-runtime-v1';

const PRECACHE_URLS = [
  './',
  './index.html',
  './privacy.html',
  './percentage.html',
  './words.html',
  './password.html',
  './age.html',
  './image-compressor.html',
  './qr.html',
  './bmi.html',
  './discount-vat.html',
  './lang.js',
  './qrcode-generator.js',
  './jszip.min.js',
  './manifest.json',
  './icon.svg',
  './manus-routes.json',
  './locales/en/home.json',
  './locales/en/privacy.json',
  './locales/en/percentage.json',
  './locales/en/words.json',
  './locales/en/password.json',
  './locales/en/age.json',
  './locales/en/image-compressor.json',
  './locales/en/qr.json',
  './locales/en/bmi.json',
  './locales/en/discount-vat.json',
  './locales/ar/home.json',
  './locales/ar/privacy.json',
  './locales/ar/percentage.json',
  './locales/ar/words.json',
  './locales/ar/password.json',
  './locales/ar/age.json',
  './locales/ar/image-compressor.json',
  './locales/ar/qr.json',
  './locales/ar/bmi.json',
  './locales/ar/discount-vat.json',
  './locales/fr/home.json',
  './locales/fr/privacy.json',
  './locales/fr/percentage.json',
  './locales/fr/words.json',
  './locales/fr/password.json',
  './locales/fr/age.json',
  './locales/fr/image-compressor.json',
  './locales/fr/qr.json',
  './locales/fr/bmi.json',
  './locales/fr/discount-vat.json',
  './locales/es/home.json',
  './locales/es/privacy.json',
  './locales/es/percentage.json',
  './locales/es/words.json',
  './locales/es/password.json',
  './locales/es/age.json',
  './locales/es/image-compressor.json',
  './locales/es/qr.json',
  './locales/es/bmi.json',
  './locales/es/discount-vat.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(APP_CACHE)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => ![APP_CACHE, RUNTIME_CACHE].includes(key))
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') {
    return;
  }

  const url = new URL(request.url);

  if (url.origin !== self.location.origin) {
    event.respondWith(networkFirstExternal(request));
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(RUNTIME_CACHE).then((cache) => cache.put(request, copy));
          return response;
        })
        .catch(() => caches.match(request).then((cached) => cached || caches.match('./index.html')))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) {
        return cached;
      }

      return fetch(request).then((response) => {
        if (response && response.status === 200) {
          const copy = response.clone();
          caches.open(RUNTIME_CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      });
    })
  );
});

async function networkFirstExternal(request) {
  const cache = await caches.open(RUNTIME_CACHE);
  const cached = await cache.match(request);

  try {
    const response = await fetch(request);
    if (response && (response.ok || response.type === 'opaque')) {
      await cache.put(request, response.clone());
    }
    return response;
  } catch (error) {
    return cached || Response.error();
  }
}
