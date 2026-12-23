const SHELL_CACHE = "fasal-panna-shell-v59.0";
const DATA_CACHE  = "fasal-panna-data-v59.0";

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
  "./fp-bundle.css?v=59.0",
  "./fp-icons.js?v=59.0",
  "./fp-core.js?v=59.0",
  "./fp-reels.js?v=59.0",
  "./fp-community.js?v=59.0",
  "./fp-connect.js?v=59.0"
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

  let url;
  try { url = new URL(req.url); } catch (e) { return; }

  /* Guard 1: Never intercept blob:, data:, or extension URLs (prevents Cache.put scheme crash!) */
  if (url.protocol !== "http:" && url.protocol !== "https:") return;

  /* Guard 2: Bypass dynamic APIs, Supabase REST/Storage, streaming media, and Admin Desk (/admin & /admin.html) */
  if (
    url.hostname.includes("supabase.co") ||
    url.hostname.includes("script.google.com") ||
    url.hostname.includes("script.googleusercontent.com") ||
    url.hostname.includes("translate.googleapis.com") ||
    url.hostname.includes("mymemory.translated.net") ||
    url.hostname.includes("apple.com") ||
    url.hostname.includes("mzstatic.com") ||
    url.hostname.includes("deezer.com") ||
    url.hostname.includes("dzcdn.net") ||
    req.destination === "audio" ||
    req.destination === "video" ||
    /\/admin(\.html)?$/i.test(url.pathname) ||
    url.pathname.endsWith(".apk") ||
    url.pathname.includes("/.well-known/")
  ) {
    return;
  }

  if (url.hostname.includes("open-meteo.com") || url.hostname.includes("rss2json.com") || url.hostname.includes("allorigins.win")) {
    event.respondWith(
      caches.open(DATA_CACHE).then(async cache => {
        try {
          const ctrl = new AbortController();
          const tm = setTimeout(() => ctrl.abort(), 5500);
          const net = await fetch(req, { signal: ctrl.signal });
          clearTimeout(tm);
          if (net && net.ok) cache.put(req, net.clone()).catch(() => {});
          return net;
        } catch (err) {
          return (await cache.match(req)) || Response.error();
        }
      })
    );
    return;
  }

  if (url.origin !== self.location.origin) return;

  /* Network-First (3.5s) for HTML, JS & CSS so updates go live automatically; Offline Cache fallback */
  if (
    req.mode === "navigate" ||
    url.pathname.endsWith("/") ||
    /\.(html|js|css)$/i.test(url.pathname)
  ) {
    event.respondWith(
      caches.open(SHELL_CACHE).then(async cache => {
        try {
          const ctrl = new AbortController();
          const tm = setTimeout(() => ctrl.abort(), 3500);
          const fresh = await fetch(new Request(req, { cache: "no-cache" }), { signal: ctrl.signal });
          clearTimeout(tm);
          if (fresh && fresh.ok) {
            cache.put(req, fresh.clone()).catch(() => {});
            return fresh;
          }
        } catch (err) {}
        return (await cache.match(req))
            || (await cache.match(req, { ignoreSearch: true }))
            || (await cache.match("./index.html"))
            || Response.error();
      })
    );
    return;
  }

  event.respondWith(
    caches.open(DATA_CACHE).then(async cache => {
      const cached = await cache.match(req, { ignoreSearch: true });
      const bgFetch = fetch(req).then(res => {
        if (res && res.ok) cache.put(req, res.clone()).catch(() => {});
        return res;
      }).catch(() => cached || Response.error());
      return cached || bgFetch;
    })
  );
});
