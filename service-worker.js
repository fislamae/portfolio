/* Offline-ready cache for the Fakhrul Islam portfolio. No online/offline UI is displayed. */
const CACHE_PREFIX = "fi-portfolio-";
const CACHE_NAME = CACHE_PREFIX + "v4";
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./documents.html",
  "./documents-upload.html",
  "./preview/index.html",
  "./manifest.json",
  "./icon.svg",
  "./assets/current-portfolio-photo.jpg",
  "./assets/logos/amazon.ico",
  "./assets/logos/amazon.svg",
  "./assets/logos/centrepoint.svg",
  "./assets/logos/centrepoint.png",
  "./assets/logos/damac.svg",
  "./assets/logos/dubai-airports.ico",
  "./assets/logos/dubai-airports.svg",
  "./assets/logos/g4s.ico",
  "./assets/logos/g4s.svg",
  "./assets/logos/kuwait-airways.png",
  "./assets/logos/kuwait-airways.svg",
  "./assets/logos/metropolitan-hotel.jpg",
  "./assets/logos/metropolitan-hotel.svg",
  "./assets/logos/nomura.ico",
  "./assets/logos/nomura.svg"
];
const ALLOWED_EXTERNAL_HOSTS = new Set(["api.github.com", "raw.githubusercontent.com"]);

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(CORE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

async function cacheSuccessfulResponse(cache, request, response) {
  if (response && response.ok && (response.type === "basic" || response.type === "cors")) {
    await cache.put(request, response.clone());
  }
  return response;
}

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  const sameOrigin = url.origin === self.location.origin;
  const approvedExternal = ALLOWED_EXTERNAL_HOSTS.has(url.hostname);
  if (!sameOrigin && !approvedExternal) return;

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      try {
        const response = await fetch(request);
        if (response && response.ok) await cache.put(request, response.clone());
        return response;
      } catch (_) {
        const exact = await cache.match(request);
        if (exact) return exact;
        if (sameOrigin) {
          const path = url.pathname;
          if (path.endsWith("/preview/") || path.endsWith("/preview")) {
            return (await cache.match("./preview/index.html")) || (await cache.match("./index.html"));
          }
          return (await cache.match("./index.html")) || (await cache.match("./"));
        }
        return new Response("This page has not been saved for offline viewing yet.", {
          status: 503,
          headers: { "Content-Type": "text/plain; charset=utf-8" }
        });
      }
    })());
    return;
  }

  if (url.hostname === "api.github.com") {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      try {
        const response = await fetch(request);
        return await cacheSuccessfulResponse(cache, request, response);
      } catch (_) {
        return (await cache.match(request)) || Response.error();
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request);
    if (cached) return cached;
    try {
      const response = await fetch(request);
      return await cacheSuccessfulResponse(cache, request, response);
    } catch (_) {
      return cached || Response.error();
    }
  })());
});
