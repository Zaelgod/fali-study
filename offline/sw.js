"use strict";
const release = "ba60825f6cfc685";
const base = new URL("./", self.location.href);
const entry = new URL("index.html", base);
const prefix = "fali-study-offline-" + base.pathname + "-";
const cacheName = prefix + release;

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const response = await fetch(new Request(entry.href, {cache: "reload"}));
    if (!response.ok || !(await response.clone().text()).includes('data-offline-release="' + release + '"')) {
      throw new Error("Study page is not ready");
    }
    const cache = await caches.open(cacheName);
    await cache.put(entry.href, response);
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(prefix) && key !== cacheName).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || event.request.mode !== "navigate" || url.origin !== base.origin) return;
  if (url.pathname !== base.pathname && url.pathname !== entry.pathname) return;
  event.respondWith((async () => {
    const cached = await caches.match(entry.href, {cacheName});
    return cached || fetch(event.request);
  })());
});
