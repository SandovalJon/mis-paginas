const CACHE = "mis-paginas-v3.0-1";
const shell = [
  "./",
  "index.html",
  "config.json",
  "catalog.json",
  "style.css",
  "app.js",
  "qr.js",
  "css/all.min.css",
  "webfonts/fa-solid-900.woff2",
  "manifest.webmanifest",
  "icon-192.png",
  "icon-512.png",
  "icon-maskable-512.png",
  "apple-touch-icon.png",
];
self.addEventListener("install", (event) =>
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await cache.addAll(
        shell.map((path) => new Request(path, { cache: "reload" })),
      );
      await self.skipWaiting();
    })(),
  ),
);
self.addEventListener("activate", (event) =>
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith("mis-paginas-") && key !== CACHE)
          await caches.delete(key);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (e) => {
  if (
    !e.request.url.startsWith(self.registration.scope) ||
    e.request.method !== "GET"
  )
    return;
  e.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      const saved = await cache.match(e.request, { ignoreSearch: true });
      try {
        const r = await fetch(e.request, { signal: AbortSignal.timeout(5000) });
        if (r.ok) await cache.put(e.request, r.clone());
        return r.ok ? r : saved || r;
      } catch {
        return (
          saved ||
          (e.request.mode === "navigate" && (await cache.match("./"))) ||
          Response.error()
        );
      }
    })(),
  );
});
