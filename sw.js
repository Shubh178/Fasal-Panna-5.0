const SHELL_CACHE = "fasal-panna-shell-v15.1";
const DATA_CACHE  = "fasal-panna-data-v15.1";

const CORE_SHELL = [
  "./",
  "./index.html",
  "./privacy-policy.html",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-maskable-192.png",
  "./icon-maskable-512.png",
  "./apple-touch-icon.png",
  "./css/main.css",
  "./js/weather.js",
  "./js/data-loader.js",
  "./js/qr-share.js",
  "./js/app.js",
  "./js/analytics.js",
  "./js/live-news.js"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(SHELL_CACHE)
      .then(cache => cache.addAll(CORE_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== SHELL_CACHE && k !== DATA_CACHE).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  /* Never cache Google Apps Script API, private admin console, .apk binaries, or assetlinks */
  if (
    url.hostname.includes("script.google.com") ||
    url.hostname.includes("script.googleusercontent.com") ||
    url.pathname.endsWith("/admin.html") ||
    url.pathname.endsWith(".apk") ||
    url.pathname.includes("/.well-known/")
  ) {
    return;
  }

  /* Live Open-Meteo & Live RSS-to-JSON: fast network-first -> offline cache fallback */
  if (url.hostname.includes("open-meteo.com") || url.hostname.includes("rss2json.com")) {
    event.respondWith(
      caches.open(DATA_CACHE).then(async cache => {
        try {
          const ctrl = new AbortController();
          const tm = setTimeout(() => ctrl.abort(), 3800);
          const net = await fetch(req, { signal: ctrl.signal });
          clearTimeout(tm);
          if (net && net.ok) cache.put(req, net.clone());
          return net;
        } catch (err) {
          return (await cache.match(req)) || Response.error();
        }
      })
    );
    return;
  }

  if (url.origin !== self.location.origin) return;

  /* Instant Cache-First + Background Refresh for /data/*.json & ./assets/ */
  if (url.pathname.includes("/data/") || /\.(webp|jpe?g|png|svg)$/i.test(url.pathname)) {
    event.respondWith(
      caches.open(DATA_CACHE).then(async cache => {
        const cached = await cache.match(req, { ignoreSearch: true });
        const bgFetch = fetch(req).then(res => {
          if (res && res.ok) cache.put(req, res.clone());
          return res;
        }).catch(() => cached || Response.error());
        return cached || bgFetch;
      })
    );
    return;
  }

  /* App Shell: Stale-While-Revalidate */
  event.respondWith(
    caches.open(SHELL_CACHE).then(async cache => {
      const cached = await cache.match(req, { ignoreSearch: true });
      const fresh = fetch(req).then(res => {
        if (res && res.ok) cache.put(req, res.clone());
        return res;
      }).catch(() => cached || cache.match("./index.html"));
      return cached || fresh;
    })
  );
});
