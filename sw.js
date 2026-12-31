const SHELL_CACHE    = "fasal-panna-shell-v65.34.2";
const DATA_CACHE     = "fasal-panna-data-v65.34";
const HD_MEDIA_CACHE = "fasal-panna-hd-media-v1";

const CORE_SHELL = [
  "./",
  "./index.html",
  "./blog.html",
  "./privacy-policy.html",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-maskable-192.png",
  "./icon-maskable-512.png",
  "./apple-touch-icon.png",
  "./og-banner.png",
  "./fp-bundle.css?v=65.34",
  "./fp-icons.js?v=65.34",
  "./fp-core.js?v=65.34",
  "./fp-reels.js?v=65.34",
  "./fp-community.js?v=65.34",
  "./fp-connect.js?v=65.34.1"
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
      Promise.all(keys.filter(k => k !== SHELL_CACHE && k !== DATA_CACHE && k !== HD_MEDIA_CACHE).map(k => caches.delete(k)))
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

  /* Fast Cache-First for immutable public Supabase HD post & avatar images (instant 0ms repeat app boot!) */
  if (
    url.hostname.includes("supabase.co") &&
    url.pathname.includes("/storage/v1/object/public/") &&
    /\.(webp|png|jpe?g|gif|avif)$/i.test(url.pathname) &&
    !req.headers.has("range")
  ) {
    event.respondWith(
      caches.open(HD_MEDIA_CACHE).then(async cache => {
        const cached = await cache.match(req);
        if (cached) return cached;
        try {
          const net = await fetch(req);
          if (net && (net.ok || net.type === "opaque")) {
            cache.put(req, net.clone()).then(async () => {
              try {
                const allKeys = await cache.keys();
                if (allKeys.length > 140) {
                  await Promise.allSettled(allKeys.slice(0, allKeys.length - 120).map(k => cache.delete(k)));
                }
              } catch (e) {}
            }).catch(() => {});
          }
          return net;
        } catch (err) {
          return Response.error();
        }
      })
    );
    return;
  }

  /* Guard 2: Bypass dynamic APIs, Supabase REST/Storage, streaming media, and Admin Desk (/admin & /admin.html) */
  if (
    url.hostname.includes("supabase.co") ||
    url.hostname.includes("script.google.com") ||
    url.hostname.includes("script.googleusercontent.com") ||
    url.hostname.includes("translate.googleapis.com") ||
    url.hostname.includes("clients5.google.com") ||
    url.hostname.includes("mymemory.translated.net") ||
    url.hostname.includes("apple.com") ||
    url.hostname.includes("mzstatic.com") ||
    url.hostname.includes("deezer.com") ||
    url.hostname.includes("dzcdn.net") ||
    req.destination === "audio" ||
    req.destination === "video" ||
    /\/(admin|field-desk)(?:\.html|\/|$)/i.test(url.pathname) ||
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
          if (fresh && fresh.status === 404 && req.mode !== "navigate") {
            return fresh;
          }
        } catch (err) {}
        return (await cache.match(req))
            || (await cache.match(req, { ignoreSearch: true }))
            || (req.mode === "navigate" && /\/blog(\.html)?\/?$/i.test(url.pathname) ? await cache.match("./blog.html") : null)
            || (req.mode === "navigate" ? await cache.match("./index.html") : null)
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

/* =====================================================================
   FASAL PANNA v65.34 — NATIVE MOBILE TRAY, WEB PUSH, APP ICON BADGE &
   1-TAP DEEP-LINK ROUTER (Android Chrome, Installed PWA, TWA & iOS 16.4+)
   ===================================================================== */
function fpSetSwBadge(cnt) {
  try {
    if (self.navigator && typeof self.navigator.setAppBadge === "function") {
      if (cnt > 0) self.navigator.setAppBadge(cnt).catch(() => {});
      else if (typeof self.navigator.clearAppBadge === "function") self.navigator.clearAppBadge().catch(() => {});
    }
  } catch (e) {}
}

/* 1. True Closed-App Web Push Wake-Up Handler (VAPID / FCM Push Payloads) */
self.addEventListener("push", event => {
  let payload = {};
  if (event.data) {
    try { payload = event.data.json(); }
    catch (e) { payload = { title: "Fasal Panna • फ़सल पन्ना", body: event.data.text() }; }
  }
  const title = payload.title || "Fasal Panna • फ़सल पन्ना";
  const options = {
    body: payload.body || "New farming update or community message waiting for you.",
    icon: payload.icon || "./icon-192.png",
    badge: payload.badge || "./icon-maskable-192.png",
    tag: payload.tag || ("fp_push_" + Date.now()),
    renotify: true,
    vibrate: [120, 60, 120],
    data: {
      url: payload.url || "./?tab=vad",
      kind: payload.kind || "push",
      postId: payload.postId || "",
      actorHandle: payload.actorHandle || "",
      actorUid: payload.actorUid || "",
      ctaTarget: payload.ctaTarget || ""
    }
  };
  fpSetSwBadge(Number(payload.unreadCount || 1));
  event.waitUntil(self.registration.showNotification(title, options));
});

/* 2. Background-Tab & Minimized-PWA Native OS Tray Bridge */
self.addEventListener("message", event => {
  const msg = event.data || {};
  if (msg.type === "FP_SYNC_APP_BADGE") {
    fpSetSwBadge(Number(msg.count || 0));
    return;
  }
  if (msg.type === "FP_SHOW_NATIVE_NOTIF" && msg.title) {
    fpSetSwBadge(Number(msg.unreadCount || 1));
    event.waitUntil(
      self.registration.showNotification(msg.title, {
        body: msg.body || "",
        icon: msg.icon || "./icon-192.png",
        badge: "./icon-maskable-192.png",
        tag: msg.tag || ("fp_live_" + Date.now()),
        renotify: Boolean(msg.renotify !== false),
        vibrate: [100, 50, 100],
        data: msg.data || { url: "./?tab=vad" }
      })
    );
  }
});

/* 3. 1-Tap Lock-Screen Notification Click -> Focus App & Deep-Link to Chat / Post / Mandi */
self.addEventListener("notificationclick", event => {
  event.notification.close();
  const nData = event.notification.data || {};
  const targetUrl = nData.url || "./?tab=vad";

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(windowClients => {
      for (let i = 0; i < windowClients.length; i++) {
        const client = windowClients[i];
        if (client.url.indexOf(self.location.origin) === 0 && "focus" in client) {
          client.postMessage({ type: "FP_NOTIF_CLICK_JUMP", data: nData });
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});
