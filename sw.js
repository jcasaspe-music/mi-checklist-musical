const CACHE = "mi-checklist-musical-v23";
const FILES = ["./", "./index.html", "./manifest.webmanifest", "./checklist-musical-180-v18.png", "./checklist-musical-192-v18.png", "./checklist-musical-512-v18.png"];

self.addEventListener("install", event => {
 event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES)));
 // No activar automáticamente: la app le preguntará al usuario.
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
