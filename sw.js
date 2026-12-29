"use strict";
/* 职途 ZHITU Service Worker：静态资源缓存优先，数据文件网络优先 */
const CACHE = "zhitu-v1";
const ASSETS = ["./", "./index.html", "./admin.html", "./css/style.css", "./js/common.js", "./js/app.js", "./js/admin.js", "./manifest.webmanifest", "./icons/icon.svg", "./icons/icon-maskable.svg"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  if (url.pathname.endsWith("data/jobs.json")) {
    e.respondWith(fetch(e.request).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy));
      return res;
    }).catch(() => caches.match(e.request)));
    return;
  }
  e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request)));
});
