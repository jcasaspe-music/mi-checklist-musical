const CACHE = "mi-checklist-musical-v27";
const FILES = [
 "./", "./index.html", "./css/styles.css", "./js/app.js", "./js/state.js", "./js/storage.js", "./js/utils.js", "./manifest.webmanifest",
 "./checklist-musical-180-v18.png", "./checklist-musical-192-v18.png", "./checklist-musical-512-v18.png"
];

self.addEventListener("install", event => {
 // Precache the app shell. A missing optional asset must not prevent installation.
 event.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  await Promise.all(FILES.map(async file => {
   try { await cache.add(file); }
   catch (error) { console.warn("No se pudo precargar:", file, error); }
  }));
  // No activar automáticamente: la app le preguntará al usuario.
 })());
});

self.addEventListener("activate", event => {
 event.waitUntil((async () => {
  const keys = await caches.keys();
  await Promise.all(keys.filter(key => key.startsWith("mi-checklist-musical-") && key !== CACHE).map(key => caches.delete(key)));
  await self.clients.claim();
 })());
});

self.addEventListener("message", event => {
 if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("fetch", event => {
 const request = event.request;
 if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;
 if (request.mode === "navigate") {
  event.respondWith((async () => {
   try {
    const response = await fetch(request, { cache: "no-store" });
    if (response && response.ok) {
     const copy = response.clone();
     event.waitUntil(caches.open(CACHE).then(cache => cache.put(request, copy)).catch(error => console.warn("No se pudo actualizar caché de navegación", error)));
    }
    return response;
   } catch (error) {
    return (await caches.match(request)) || (await caches.match("./index.html"));
   }
  })());
  return;
 }
 event.respondWith((async () => {
  const cached = await caches.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response && response.ok) {
   const copy = response.clone();
   event.waitUntil(caches.open(CACHE).then(cache => cache.put(request, copy)).catch(error => console.warn("No se pudo guardar recurso en caché", error)));
  }
  return response;
 })());
});
