const CACHE_NAME = 'dgn-store-v60';
const ASSETS = [
  './',
  './index.html',
  './veloura.html',
  './veloura-live.js',
  './manifest.json',
  './icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(ASSETS).catch(() => {}))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // لا نكاش طلبات الطقس أو البث المباشر أو روابط المتاجر الخارجية
  if (
    url.hostname.includes('open-meteo.com') ||
    url.hostname.includes('radiojar.com') ||
    url.hostname.includes('islamic.network') ||
    url.hostname.includes('jmia.io') ||
    url.hostname.includes('amazon.eg') ||
    url.hostname.includes('noon.com')
  ) {
    return;
  }

  // صفحات HTML والسكربتات الحية: Network First لضمان وصول التحديثات فورًا
  const isLiveScript = url.pathname.endsWith('/veloura-live.js');
  if (req.mode === 'navigate' || url.pathname.endsWith('/index.html') || url.pathname.endsWith('/veloura.html') || isLiveScript) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.status === 200 && url.origin === self.location.origin) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(req).then((cached) => cached || caches.match('./index.html')))
    );
    return;
  }

  // لباقي الملفات الثابتة: Cache First مع تحديث في الخلفية
  event.respondWith(
    caches.match(req).then((cached) => {
      const networkFetch = fetch(req)
        .then((res) => {
          if (res && res.status === 200 && url.origin === self.location.origin) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => cached || new Response('', { status: 504, statusText: 'Offline' }));

      return cached || networkFetch;
    })
  );
});
