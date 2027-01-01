const CACHE = "mis-paginas-v3.3-1";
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
// Una sola entrada por recurso, incluso cuando se fuerza la actualización.
self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (
    request.method !== "GET" ||
    !request.url.startsWith(self.registration.scope)
  )
    return;
  const url = new URL(request.url);
  const path = url.pathname.slice(
    new URL(self.registration.scope).pathname.length,
  );
  const core = [
    "",
    "index.html",
    "app.js",
    "style.css",
    "catalog.json",
    "config.json",
    "manifest.webmanifest",
  ].includes(path);
  const key = new URL(url);
  key.search = "";
  if (path === "index.html")
    key.pathname = new URL(self.registration.scope).pathname;
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      try {
        if (core && !url.searchParams.has("sync"))
          url.searchParams.set("sync", Date.now());
        const response = await fetch(url.href, {
          cache: core || url.searchParams.has("v") ? "no-store" : "default",
          signal: AbortSignal.timeout(8000),
        });
        if (!response.ok) throw Error();
        await cache.put(key.href, response.clone()).catch(() => {});
        return response;
      } catch {
        const saved = await cache.match(key.href);
        if (!saved) return Response.error();
        if (!core) return saved;
        const headers = new Headers(saved.headers);
        headers.set("X-Offline", "1");
        return new Response(saved.body, { headers });
      }
    })(),
  );
});
