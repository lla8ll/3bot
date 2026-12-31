const CACHE = '3bot-v17';
const OFFLINE = '/offline.html';
const CORE = [
  '/', '/about/', '/privacy/', '/android/', '/android/page.css', '/android/update.js', '/android/releases.js',
  '/apps/3bot-blog/', '/apps/3bot-notes/', '/apps/hafizati/', '/apps/3bot-salary/', '/apps/family/', '/apps/goals/', '/apps/markabati/', '/apps/myid/',
  OFFLINE, '/3bot-ai-cover.jpg', '/styles.css', '/app.js', '/manifest.webmanifest', '/favicon.ico',
  '/icons/logo.webp', '/icons/brand-logo.webp', '/icons/favicon-16.png', '/icons/favicon-32.png', '/icons/3bot-blog.webp',
  '/icons/3bot-notes.webp', '/icons/hafizati.webp', '/icons/3bot-salary.webp', '/icons/family.webp', '/icons/goals.webp', '/icons/markabati.webp', '/icons/myid.webp', '/icons/icon-180.png',
  '/icons/icon-192.png', '/icons/icon-512.png', '/icons/icon-maskable-512.png',
  '/screenshots/3bot-blog-desktop.webp', '/screenshots/3bot-blog-mobile.webp',
  '/screenshots/3bot-notes-desktop.webp', '/screenshots/3bot-notes-mobile.webp',
  '/screenshots/hafizati-desktop.webp', '/screenshots/hafizati-mobile.webp',
  '/screenshots/3bot-salary-desktop.webp', '/screenshots/3bot-salary-mobile.webp'
];
const allowed = new Set(CORE);

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith('3bot-') && key !== CACHE)
    .map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin) return;
  const cacheable = !url.search && allowed.has(url.pathname);
  event.respondWith((async () => {
    try {
      const response = await fetch(request);
      // Only keep successful approved resources. Await storage, but a full or
      // unavailable cache must never hide a valid online response.
      if (cacheable && response.ok) {
        try { await (await caches.open(CACHE)).put(request, response.clone()); } catch {}
      }
      return response;
    } catch {
      try {
        const cache = await caches.open(CACHE);
        if (cacheable) {
          const cached = await cache.match(request);
          if (cached) return cached;
        }
        if (request.mode === 'navigate') {
          const fallback = await cache.match(OFFLINE);
          if (fallback) return fallback;
        }
      } catch {}
      if (request.mode === 'navigate') {
        return new Response('أنت غير متصل بالإنترنت. أعد المحاولة عند عودة الاتصال.', {
          status: 503, headers: {'Content-Type': 'text/plain; charset=utf-8'}
        });
      }
      return Response.error();
    }
  })());
});
