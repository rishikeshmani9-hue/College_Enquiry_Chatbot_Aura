// cache-bust-1796809542
// v2
const CACHE_NAME = "aura-kkmmptc-v1";
const STATIC_ASSETS = [
  "/",
  "/static/style.css",
  "/static/script.js",
  "/static/manifest.json",
  "/static/aura_logo.png",
  "/static/campus_1.png",
  "/static/campus_2.png",
  "/static/campus_3.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.pathname === "/chat") return;

  event.respondWith(
    fetch(event.request).catch(() => caches.match(event.request))
  );
});
