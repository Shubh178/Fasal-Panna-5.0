const SHELL_CACHE = "fasal-panna-shell-v26.0";
const DATA_CACHE  = "fasal-panna-data-v26.0";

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
  "./og-banner.png",
  "./fp-bundle.css?v=26.0",
  "./fp-icons.js?v=26.0",
  "./fp-core.js?v=26.0",
  "./fp-reels.js?v=26.0",
  "./fp-community.js?v=26.0",
  "./fp-connect.js?v=26.0"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then(async cache => {
      await Promise.allSettled(
        CORE_SHELL.map(async url => {
          const res = await fetch(new Request(url, { cache: "reload" }));
          if (res && res.ok) await cache.put(url, res);
        })
      );
      await self.skipWaiting();
    })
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

  /* Bypass caching for Google Apps Script, Translation APIs, Admin Console, .apk, and assetlinks */
  if (
    url.hostname.includes("script.google.com") ||
    url.hostname.includes("script.googleusercontent.com") ||
    url.hostname.includes("translate.googleapis.com") ||
    url.hostname.includes("mymemory.translated.net") ||
    url.hostname.includes("apple.com") ||
    url.hostname.includes("mzstatic.com") ||
    url.hostname.includes("deezer.com") ||
    url.hostname.includes("dzcdn.net") ||
    url.hostname.includes("spotify.com") ||
    req.destination === "audio" ||
    req.destination === "video" ||
    url.pathname.endsWith("/admin.html") ||
    url.pathname.endsWith(".apk") ||
    url.pathname.includes("/.well-known/")
  ) {
    return;
  }

  /* External Weather & RSS APIs: 5.5s network-first -> offline cache fallback */
  if (url.hostname.includes("open-meteo.com") || url.hostname.includes("rss2json.com")) {
    event.respondWith(
      caches.open(DATA_CACHE).then(async cache => {
        try {
          const ctrl = new AbortController();
          const tm = setTimeout(() => ctrl.abort(), 5500);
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

  /* 1. HTML Page Navigations: Network-First (4s timeout) -> offline shell fallback */
  if (req.mode === "navigate" || url.pathname.endsWith("/") || url.pathname.endsWith("/index.html")) {
    event.respondWith(
      caches.open(SHELL_CACHE).then(async cache => {
        try {
          const ctrl = new AbortController();
          const tm = setTimeout(() => ctrl.abort(), 4000);
          const fresh = await fetch(new Request(req, { cache: "no-cache" }), { signal: ctrl.signal });
          clearTimeout(tm);
          if (fresh && fresh.ok) {
            cache.put(req, fresh.clone());
            return fresh;
          }
        } catch (err) {}
        return (await cache.match(req, { ignoreSearch: true }))
            || (await cache.match("./index.html"))
            || Response.error();
      })
    );
    return;
  }

  /* 2. Crop/State JSON & Images: Cache-First + Background Refresh */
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

  /* 3. Root Bundle JS / CSS / Manifest: Exact version-matched Cache-First */
  event.respondWith(
    caches.open(SHELL_CACHE).then(async cache => {
      const cached = await cache.match(req);
      if (cached) {
        fetch(req).then(res => { if (res && res.ok) cache.put(req, res.clone()); }).catch(() => {});
        return cached;
      }
      try {
        const fresh = await fetch(req);
        if (fresh && fresh.ok) cache.put(req, fresh.clone());
        return fresh;
      } catch (err) {
        return (await cache.match(req, { ignoreSearch: true })) || Response.error();
      }
    })
  );
});
