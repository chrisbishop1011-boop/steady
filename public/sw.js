/*
 * Steady's service worker.
 *
 * It deliberately caches only public static assets (icons, manifest). Habit
 * pages are per-user, so HTML and server-action responses always go to the
 * network and are never written to a cache that another person on the same
 * device could read. Offline, navigations get a plain notice instead.
 */

const CACHE = "steady-static-v1";

const PRECACHE = [
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-512-maskable.png",
  "/apple-touch-icon.png",
  "/manifest.webmanifest",
];

const OFFLINE_HTML = `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Offline · Steady</title>
<style>
  :root { color-scheme: light dark; }
  body { margin:0; min-height:100dvh; display:grid; place-items:center;
         font-family: ui-sans-serif, system-ui, -apple-system, sans-serif;
         background:#fff; color:#1b1324; text-align:center; padding:2rem; }
  @media (prefers-color-scheme: dark) { body { background:#130c1c; color:#f5f2f8; } }
  h1 { font-size:1.125rem; margin:0 0 .5rem; }
  p { margin:0; color:#847c90; font-size:.875rem; max-width:22rem; }
</style></head>
<body><div><h1>You&rsquo;re offline</h1>
<p>Steady needs a connection to load your week. Your ticks are saved on the server, so nothing is lost.</p>
</div></body></html>`;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting())
      .catch(() => undefined),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Public static assets: cache first.
  if (url.pathname.startsWith("/icons/") || PRECACHE.includes(url.pathname)) {
    event.respondWith(
      caches.match(request).then(
        (hit) =>
          hit ??
          fetch(request).then((response) => {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy));
            return response;
          }),
      ),
    );
    return;
  }

  // Page loads: network only, with an offline notice as the fallback.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(
        () =>
          new Response(OFFLINE_HTML, {
            status: 503,
            headers: { "Content-Type": "text/html; charset=utf-8" },
          }),
      ),
    );
  }
});
