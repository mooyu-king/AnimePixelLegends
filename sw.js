'use strict';
const cachePrefix = 'animepixellegends-static-';
const cacheName = cachePrefix + "b9d96fc3e15e";
const precache = ["/offline/","/assets/site.css?v=0c79f1b0d1c0","/assets/site.js?v=0c79f1b0d1c0","/assets/animepixellegends-guide-logo.webp"];
const paths = new Set(precache);

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(cacheName).then((cache) => cache.addAll(precache)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key.startsWith(cachePrefix) && key !== cacheName).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(async () => {
      const cache = await caches.open(cacheName);
      return (await cache.match('/offline/')) || Response.error();
    }));
    return;
  }

  if (paths.has(url.pathname + url.search)) {
    event.respondWith(caches.open(cacheName).then(async (cache) => (await cache.match(request)) || fetch(request)));
  }
});
