'use strict';
// Cache only a fixed, same-origin application shell. Never cache user input.
// Cloudflare Pages redirects index.html to its directory URL. Precache the
// canonical directory URL instead, with redirects forbidden for offline files.
const PREFIX = 'scamshield-shell:' + self.registration.scope + ':';
const CACHE = PREFIX + '2.0-public2';
const FILES = ['./','style.css','engine.js','i18n.js','script.js','qr.js','pwa.js','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/maskable-512.png','vendor/jsqr-1.4.0/jsQR.js'];
const URLS = FILES.map(file => new URL(file, self.registration.scope).href);
const HOME = URLS[0];
const INDEX = new URL('index.html', self.registration.scope).href;

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // addAll is atomic. If any resource fails, retain the previous worker.
    await cache.addAll(URLS.map(url => new Request(url, {
      cache:'reload', credentials:'same-origin', mode:'same-origin', redirect:'error'
    })));
    // This targeted repair can take over after the complete shell is cached.
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    try {
      for (const key of await caches.keys()) {
        if (key.startsWith(PREFIX) && key !== CACHE) await caches.delete(key);
      }
    } catch (_) { /* Cleanup failure must not block online use. */ }
    await self.clients.claim();
  })());
});

async function networkFirst(request, key, isNavigation) {
  let networkResponse;
  try {
    networkResponse = await fetch(request);
    // Preserve normal HTTP responses and browser-handled redirects.
    if (networkResponse.status < 500) return networkResponse;
  } catch (_) { /* Offline or network failure: try the installed shell. */ }
  try {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(key);
    // A redirected response is not valid for a navigation with redirect=manual.
    if (cached && cached.ok && !cached.redirected) return cached;
  } catch (_) { /* A storage error must not turn a successful network fetch into an error. */ }
  if (networkResponse) return networkResponse;
  return new Response(isNavigation
    ? 'ScamShield MY: Offline files are unavailable. Reconnect to the internet and reload. / Fail luar talian tidak tersedia. Sambung ke internet dan muat semula.'
    : 'Offline resource unavailable.', {
    status:503, headers:{'Content-Type':'text/plain; charset=utf-8', 'Cache-Control':'no-store'}
  });
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  const url = new URL(request.url);
  const isNavigation = request.mode === 'navigate';
  // Queries are not cached; the home shell can still serve as an offline fallback.
  const canonical = url.origin + url.pathname;
  const key = isNavigation && (canonical === HOME || canonical === INDEX)
    ? HOME : URLS.includes(request.url) ? request.url : null;
  if (!key) return;
  event.respondWith(networkFirst(request, key, isNavigation));
});
