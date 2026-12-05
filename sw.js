const CACHE = "mi-checklist-musical-v17";
const FILES = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png"];

self.addEventListener("install", event => {
 event.waitUntil(
  caches.open(CACHE)
   .then(cache => cache.addAll(FILES))
   .then(() => self.skipWaiting())
 );
});

self.addEventListener("activate", event => {
 event.waitUntil(
  caches.keys()
   .then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key))))
   .then(() => self.clients.claim())
 );
});

self.addEventListener("message", event => {
 if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("fetch", event => {
 const request = event.request;
 if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;

 // HTML navigation always checks the server first, so published versions appear
 // as soon as the device is online. Cached HTML is only the offline fallback.
 if (request.mode === "navigate") {
  event.respondWith(
   fetch(request, {cache:"no-store"})
    .then(response => {
     if (response && response.ok) {
      const copy = response.clone();
      caches.open(CACHE).then(cache => cache.put(request, copy));
     }
     return response;
    })
    .catch(async () => (await caches.match(request)) || (await caches.match("./index.html")))
  );
  return;
 }

 // App assets are served from cache, with a network fallback.
 event.respondWith(
  caches.match(request).then(cached => cached || fetch(request).then(response => {
   if (response && response.ok) {
    const copy = response.clone();
    caches.open(CACHE).then(cache => cache.put(request, copy));
   }
   return response;
  }))
 );
});
