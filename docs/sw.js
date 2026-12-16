'use strict';
// Cache only the fixed, same-origin application shell. Never cache input or third-party resources.
const PREFIX = 'scamshield-shell:' + self.registration.scope + ':';
const CACHE = PREFIX + '2.0-public1';
const FILES = ['index.html','style.css','engine.js','i18n.js','script.js','qr.js','pwa.js','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/maskable-512.png','vendor/jsqr-1.4.0/jsQR.js'];
const URLS = FILES.map(file => new URL(file, self.registration.scope).href);
const INDEX = URLS[0];
const HOME = new URL('./', self.registration.scope).href;
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(URLS.map(url => new Request(url, {cache:'reload', credentials:'same-origin'})));
  })());
  // A new version waits until existing app windows close to avoid mixing versions.
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key.startsWith(PREFIX) && key !== CACHE) await caches.delete(key);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  const url = request.url;
  const key = request.mode === 'navigate' && (url === HOME || url === INDEX) ? INDEX : URLS.includes(url) ? url : null;
  if (!key) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(key);
    return cached || fetch(request);
  })());
});
