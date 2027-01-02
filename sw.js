const CACHE = "mis-paginas-v4.4-001";
const shell = [
  "./",
  "index.html",
  "config.json",
  "catalog.json",
  "revisions.json",
  "style.css",
  "app.js",
  "library.js",
  "profiles.js",
  "studio.js",
  "intelligence.js",
  "custody.js",
  "polish.css",
  "workspace.js",
  "workspace.css",
  "studio.css",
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
    "library.js",
    "profiles.js",
    "studio.js",
    "intelligence.js",
    "custody.js",
    "polish.css",
    "workspace.js",
    "workspace.css",
    "studio.css",
    "style.css",
    "catalog.json",
    "revisions.json",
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
        if (
          !core &&
          url.searchParams.has("v") &&
          !url.searchParams.has("repair")
        ) {
          const cached = await cache.match(key.href);
          if (
            cached &&
            new URL(cached.url).searchParams.get("v") ===
              url.searchParams.get("v")
          )
            return cached;
        }
        const response = await fetch(url.href, {
          cache:
            core || url.searchParams.has("v") || url.searchParams.has("repair")
              ? "no-store"
              : "default",
          signal: AbortSignal.timeout(8000),
        });
        if (
          !response.ok ||
          (/\.js$/.test(path) &&
            !response.headers.get("content-type")?.includes("javascript")) ||
          (/\.css$/.test(path) &&
            !response.headers.get("content-type")?.includes("css"))
        )
          throw Error();
        if (
          url.searchParams.has("repair") &&
          !response.headers.get("content-type")?.startsWith("image/")
        )
          throw Error();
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

self.addEventListener("message", (event) => {
  if (event.data !== "renew") return;
  event.waitUntil(
    (async () => {
      try {
        const cache = await caches.open(CACHE);
        const old = await cache.keys();
        await cache.addAll(
          shell.map((path) => new Request(path, { cache: "reload" })),
        );
        const keep = new Set(
          shell.map((path) => new URL(path, self.registration.scope).href),
        );
        await Promise.all(
          old.filter((r) => !keep.has(r.url)).map((r) => cache.delete(r)),
        );
        event.ports[0].postMessage(true);
      } catch {
        event.ports[0].postMessage(false);
      }
    })(),
  );
});
