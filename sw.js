/* Service worker: makes the app installable and keeps the app shell, fonts and stroke data in the cache.
   Change VERSION whenever you upload new files, so phones drop the old cache. */
var VERSION = "hsk-pwa-v10";
var SHELL = ["./", "index.html", "config.js", "api.js", "pwa.js", "manifest.json",
  "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) {
    return Promise.all(SHELL.map(function (u) { return c.add(u).catch(function () {}); }));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

function keep(req, res) {
  if (res && (res.ok || res.type === "opaque")) {
    var copy = res.clone();
    caches.open(VERSION).then(function (c) { c.put(req, copy); }).catch(function () {});
  }
  return res;
}

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;                       // API calls (POST) are never touched
  var url = new URL(req.url);
  if (/(^|\.)script\.google(usercontent)?\.com$/.test(url.hostname)) return;   // never cache the backend

  if (url.origin === self.location.origin) {
    // own files: network first (updates arrive at once), cache when offline
    e.respondWith(fetch(req).then(function (r) { return keep(req, r); }).catch(function () {
      return caches.match(req).then(function (m) {
        return m || (req.mode === "navigate" ? caches.match("index.html") : Response.error());
      });
    }));
    return;
  }
  // fonts, hanzi-writer library and stroke data: cache first, refresh in the background
  e.respondWith(caches.match(req).then(function (m) {
    var net = fetch(req).then(function (r) { return keep(req, r); }).catch(function () { return m; });
    return m || net;
  }));
});
