/* =======================================================================
   FASAL PANNA v65.42.3 — ZERO-UI BACKGROUND & MOBILE DATA SAVER ENGINE
   - Keeps v65.42 fp-connect.js & v65.42.1 fp-compact-mute.js untouched
   - Zero CSS / DOM / layout impact across Crop Guide, 60w News & Community
   - Blocks HTML-parser <video autoplay> pre-buffering & #t=0.05 re-fetches
   - Adds lazy async decoding on off-screen Community avatars & post images
   - Caps muted inline feed Reel auto-loops (2 loops; 1 on OS Data Saver)
   - Suspends Community background polling while user is on Crop Guide / News
   - Rewrites 30s 1,400-row Likes/Views dumps into unseen-post + delta queries
   - Purges accidental large video blobs (.mp4/.mov/.webm) from SW CacheStorage
   - Freezes hidden-tab media streams & sleeps idle cellular WebSockets at 60s
   - Exposes `window.FPDataSaver.getReport()` for Chrome DevTools verification
   ======================================================================= */
(function initFasalPannaV6542DataSaverEngine() {
  if (window._fpDataSaverV6542Booted) return;
  window._fpDataSaverV6542Booted = true;

  const DEBUG_LS_KEY = "fp_data_saver_debug";
  const stats = {
    version: "v65.42.3",
    bootedAt: new Date().toISOString(),
    verbose: false,
    videosLazyGated: 0,
    imagesLazyTagged: 0,
    doubleStreamRacesAvoided: 0,
    silentFeedLoopsPaused: 0,
    hiddenTabMediaPauses: 0,
    crossVerticalPollsPaused: 0,
    pollsCoalesced: 0,
    likesViewsDeltaRewrites: 0,
    unseenPostScopeTrims: 0,
    hiddenPollsBlocked: 0,
    inFlightGetsShared: 0,
    swCachedVideosPurged: 0,
    estimatedKBProtected: 0
  };

  try {
    stats.verbose =
      /[?&]fp_debug=1/i.test(window.location.search || "") ||
      localStorage.getItem(DEBUG_LS_KEY) === "1";
  } catch (e) {}

  function logDebug(tag, meta) {
    if (stats.verbose && typeof console !== "undefined") {
      console.info("[FPDataSaver v65.42.3] " + tag, meta || "");
    }
  }

  function getNetProfile() {
    const c =
      navigator.connection ||
      navigator.mozConnection ||
      navigator.webkitConnection ||
      null;
    const eff = String((c && c.effectiveType) || "").toLowerCase();
    const saveData = Boolean(c && c.saveData);
    const type = String((c && c.type) || "").toLowerCase();
    const slowCell = eff === "slow-2g" || eff === "2g" || eff === "3g";
    const isCellular = type === "cellular" || slowCell;
    return {
      saveData: saveData,
      effectiveType: eff || "unknown",
      type: type || "unknown",
      downlinkMbps: (c && c.downlink) || null,
      constrained: saveData || slowCell,
      cellular: isCellular || saveData
    };
  }

  function isRealtimeWsLive() {
    return Boolean(
      window._fpPrimaryRealtimeWs &&
      window._fpPrimaryRealtimeWs.readyState === 1
    );
  }

  function isCommunityVerticalActive() {
    const v = document.body && document.body.getAttribute("data-vertical");
    if (v && v !== "vad") {
      const peerHubOpen = Boolean(
        document.getElementById("fpPeerHubModal")?.classList.contains("open") ||
        document.getElementById("vsDmSheet")?.classList.contains("open")
      );
      return peerHubOpen;
    }
    return true;
  }

  function makeJsonResponse(bodyText, status) {
    return new Response(bodyText, {
      status: status || 200,
      headers: { "Content-Type": "application/json; charset=utf-8" }
    });
  }

  /* =====================================================================
     1. TIGHT VIEWPORT VIDEO METADATA OBSERVER (REPLACES 650PX LOOKAHEAD)
     ===================================================================== */
  if ("IntersectionObserver" in window && !window._fpReelPrimeIoV6514) {
    const net = getNetProfile();
    const margin = net.constrained ? "0px 0px" : "120px 0px";
    window._fpReelPrimeIoV6514 = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          const v =
            en.target && en.target.querySelector
              ? en.target.querySelector("video")
              : null;
          if (v && typeof v._fpPrimeFn === "function") {
            v._fpPrimeFn();
          }
          window._fpReelPrimeIoV6514.unobserve(en.target);
        });
      },
      { rootMargin: margin }
    );
  }

  /* =====================================================================
     2. HTML PARSER PRE-FETCH BLOCKER ON #vadSambadStage `<video>` & `<img>`
     ===================================================================== */
  (function installStageInnerHtmlMediaGuard() {
    let ownerProto = typeof Element !== "undefined" ? Element.prototype : null;
    let desc = ownerProto
      ? Object.getOwnPropertyDescriptor(ownerProto, "innerHTML")
      : null;
    if (!desc && typeof HTMLElement !== "undefined") {
      ownerProto = HTMLElement.prototype;
      desc = Object.getOwnPropertyDescriptor(ownerProto, "innerHTML");
    }
    if (
      !ownerProto ||
      !desc ||
      typeof desc.set !== "function" ||
      typeof desc.get !== "function"
    ) {
      return;
    }

    const origSet = desc.set;
    const origGet = desc.get;

    Object.defineProperty(ownerProto, "innerHTML", {
      configurable: true,
      enumerable: desc.enumerable,
      get: origGet,
      set: function (html) {
        if (
          typeof html === "string" &&
          (html.indexOf("<video") !== -1 || html.indexOf("<img") !== -1) &&
          (this.id === "vadSambadStage" ||
            (this.closest && this.closest("#vadSambadStage")))
        ) {
          let rewritten = html;

          if (rewritten.indexOf("<video") !== -1) {
            rewritten = rewritten.replace(/<video\b([^>]*)>/gi, function (full, attrs) {
              if (
                /\bid\s*=\s*["'](?:vsCompVidEl|v58Step2Vid|vsCamPreviewVid|fpCamLiveVid|fpCamRevVid)["']/i.test(
                  attrs
                )
              ) {
                return full;
              }
              stats.videosLazyGated++;
              stats.estimatedKBProtected += 2048;
              let clean = attrs
                .replace(/\s+autoplay(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?/gi, "")
                .replace(/\s+preload\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "");

              if (/data-vs-vid/i.test(clean) && !/\bposter\s*=/i.test(clean)) {
                clean = clean.replace(
                  /\bsrc\s*=\s*"(https?:\/\/[^"#]+)"/i,
                  function (_m, rawUrl) {
                    stats.doubleStreamRacesAvoided++;
                    return 'src="' + rawUrl + '#t=0.05"';
                  }
                );
              }
              return '<video preload="none"' + clean + ">";
            });
          }

          if (rewritten.indexOf("<img") !== -1) {
            let imgIdx = 0;
            rewritten = rewritten.replace(/<img\b([^>]*)>/gi, function (full, attrs) {
              imgIdx++;
              // Keep top 4 images eager for instant above-the-fold first paint; lazy-load deeper feed avatars/thumbnails
              if (imgIdx <= 4 || /\bloading\s*=/i.test(attrs)) {
                return /\bdecoding\s*=/i.test(attrs)
                  ? full
                  : '<img decoding="async"' + attrs + ">";
              }
              stats.imagesLazyTagged++;
              const addDecode = /\bdecoding\s*=/i.test(attrs) ? "" : ' decoding="async"';
              return '<img loading="lazy"' + addDecode + attrs + ">";
            });
          }

          return origSet.call(this, rewritten);
        }
        return origSet.call(this, html);
      }
    });
  })();

  /* =====================================================================
     3. SILENT INLINE FEED VIDEO AUTO-LOOP CAP (STOPS ENDLESS 48MB LOOPS)
     ===================================================================== */
  (function installSilentFeedLoopGovernor() {
    document.addEventListener(
      "timeupdate",
      function (ev) {
        const vid = ev.target;
        if (!vid || vid.tagName !== "VIDEO") return;
        const stage = document.getElementById("vadSambadStage");
        if (!stage || stage.classList.contains("reels-mode")) return;
        if (!stage.contains(vid)) return;

        if (!vid.muted || vid._fpDsUserExplicitPlay) {
          vid._fpDsLastTime = vid.currentTime || 0;
          return;
        }

        const dur = Number(vid.duration || 0);
        const cur = Number(vid.currentTime || 0);
        const prev = Number(vid._fpDsLastTime || 0);
        vid._fpDsLastTime = cur;

        if (dur > 2 && prev > dur - 1.35 && cur < 1.1) {
          vid._fpDsSilentLoops = Number(vid._fpDsSilentLoops || 0) + 1;
          const maxLoops = getNetProfile().saveData ? 1 : 2;
          if (vid._fpDsSilentLoops >= maxLoops) {
            vid._fpDsSilentLoops = 0;
            vid._v658UserPaused = true;
            try {
              vid.pause();
            } catch (e) {}
            stats.silentFeedLoopsPaused++;
            stats.estimatedKBProtected += 4096;
            logDebug("paused_idle_feed_reel_after_loops", { loops: maxLoops });
          }
        }
      },
      true
    );

    document.addEventListener(
      "click",
      function (ev) {
        const t = ev.target;
        if (!t || !t.closest) return;
        const box = t.closest("#vadSambadStage .vs-reel-box");
        if (!box) return;
        const vid = box.querySelector("video");
        if (vid) {
          vid._fpDsSilentLoops = 0;
          vid._fpDsUserExplicitPlay = true;
        }
      },
      true
    );
  })();

  /* =====================================================================
     4. LOW-LEVEL FETCH GOVERNOR (DELTA REWRITES & POLLER DEDUPLICATION)
     ===================================================================== */
  (function installLowLevelFetchGovernor() {
    if (!window.fetch || window.fetch._fpDataSaverBaseHooked) return;
    const nativeFetch = window.fetch.bind(window);

    let lastLikesIso = "";
    let lastLikesMs = 0;
    let lastViewsIso = "";
    let lastViewsMs = 0;
    let lastPostsDeltaMs = 0;

    const seenLikedPostIds = new Set();
    const seenViewedPostIds = new Set();

    let cachedDirJson = "";
    let lastDirMs = 0;
    let cachedFeedJson = "";
    let lastFeedMs = 0;
    let cachedDmJson = "";
    let lastDmMs = 0;

    const singleFocusCache = new Map();
    const inFlightGets = new Map();

    function parseScopedPostIds(url) {
      const m = url.match(/[?&]post_id=in\.\(([^)]+)\)/i);
      if (!m || !m[1]) return [];
      return m[1]
        .split(",")
        .map(function (s) { return s.trim(); })
        .filter(Boolean);
    }

    function invalidateWriteCaches(actionName) {
      if (/post|comment|engage|pin|delete/i.test(actionName)) {
        lastFeedMs = 0;
        lastPostsDeltaMs = 0;
      }
      if (/dm_/i.test(actionName)) {
        lastDmMs = 0;
      }
      if (/profile|user|verify/i.test(actionName)) {
        lastDirMs = 0;
      }
    }

    async function fetchAndSnapshotJson(input, init) {
      const res = await nativeFetch(input, init);
      if (!res.ok) return { res: res, text: null };
      const clone = res.clone();
      const txt = await clone.text().catch(function () { return null; });
      return { res: res, text: txt };
    }

    const governedFetch = async function (input, init) {
      const urlStr =
        typeof input === "string"
          ? input
          : input && input.url
          ? String(input.url)
          : "";
      const method = String((init && init.method) || "GET").toUpperCase();
      const now = Date.now();
      const isHidden = document.visibilityState === "hidden";
      const wsLive = isRealtimeWsLive();
      const onComm = isCommunityVerticalActive();

      /* -------- A. Supabase Storage Legacy JSON Mirror Skip -------- */
      if (
        method === "GET" &&
        urlStr.indexOf("_feed_sync/live_posts_v656.json") !== -1 &&
        window._fpSbPostsTableState === "ready"
      ) {
        stats.pollsCoalesced++;
        stats.estimatedKBProtected += 95;
        return makeJsonResponse('{"posts":[],"deletedIds":[]}', 200);
      }

      /* -------- B. Supabase PostgREST Read-Only Poll Optimization -------- */
      if (method === "GET" && urlStr.indexOf("/rest/v1/") !== -1) {
        const isLikes = urlStr.indexOf("/rest/v1/fp_post_likes?") !== -1;
        const isViews = urlStr.indexOf("/rest/v1/fp_post_views?") !== -1;

        if (isLikes || isViews) {
          const isSinglePostTap = urlStr.indexOf("post_id=eq.") !== -1;
          if (isSinglePostTap) {
            const hit = singleFocusCache.get(urlStr);
            if (hit && now - hit.ts < 6000) {
              stats.pollsCoalesced++;
              return makeJsonResponse(hit.body, 200);
            }
            const snap = await fetchAndSnapshotJson(input, init);
            if (snap.text != null) {
              singleFocusCache.set(urlStr, { ts: now, body: snap.text });
            }
            return snap.res;
          }

          if (isHidden) {
            stats.hiddenPollsBlocked++;
            return makeJsonResponse("[]", 200);
          }

          const lastMs = isLikes ? lastLikesMs : lastViewsMs;
          if (!onComm && lastMs > 0) {
            stats.crossVerticalPollsPaused++;
            stats.estimatedKBProtected += 140;
            return makeJsonResponse("[]", 200);
          }

          const seenSet = isLikes ? seenLikedPostIds : seenViewedPostIds;
          const scopedIds = parseScopedPostIds(urlStr);
          const unseenIds = scopedIds.filter(function (id) { return !seenSet.has(id); });

          if (scopedIds.length > 0 && unseenIds.length > 0 && seenSet.size > 0) {
            const trimmedUrl = urlStr
              .replace(/([?&])post_id=in\.\([^)]+\)/i, "$1post_id=in.(" + unseenIds.join(",") + ")")
              .replace(/limit=\d+/i, "limit=150");
            stats.unseenPostScopeTrims++;
            stats.estimatedKBProtected += 90;
            const resUnseen = await nativeFetch(trimmedUrl, init);
            if (resUnseen.ok) {
              unseenIds.forEach(function (id) { seenSet.add(id); });
            }
            return resUnseen;
          }

          const lastIso = isLikes ? lastLikesIso : lastViewsIso;
          const cooldownMs = wsLive ? 180000 : 75000;

          if (lastMs > 0 && now - lastMs < cooldownMs) {
            stats.pollsCoalesced++;
            stats.estimatedKBProtected += 140;
            logDebug("coalesced_bulk_" + (isLikes ? "likes" : "views"));
            return makeJsonResponse("[]", 200);
          }

          let nextUrl = urlStr.replace(/limit=\d+/i, "limit=" + (lastIso ? "60" : "150"));
          if (
            lastIso &&
            nextUrl.indexOf("created_at=gt.") === -1 &&
            nextUrl.indexOf("last_viewed_at=gt.") === -1
          ) {
            const col = isLikes ? "created_at" : "last_viewed_at";
            nextUrl += "&" + col + "=gt." + encodeURIComponent(lastIso);
            stats.likesViewsDeltaRewrites++;
            stats.estimatedKBProtected += 120;
          }

          const res = await nativeFetch(nextUrl, init);
          if (res.ok) {
            scopedIds.forEach(function (id) { seenSet.add(id); });
            const stampIso = new Date(Date.now() - 4000).toISOString();
            if (isLikes) {
              lastLikesMs = now;
              lastLikesIso = stampIso;
            } else {
              lastViewsMs = now;
              lastViewsIso = stampIso;
            }
          }
          return res;
        }

        // Deduplicate V656 (20s) + V6515 (25s) fp_posts delta checks & pause when on Crop Guide / News
        if (
          urlStr.indexOf("/rest/v1/fp_posts?") !== -1 &&
          urlStr.indexOf("updated_at=gt.") !== -1
        ) {
          if (isHidden) {
            stats.hiddenPollsBlocked++;
            return makeJsonResponse("[]", 200);
          }
          if (!onComm) {
            stats.crossVerticalPollsPaused++;
            stats.estimatedKBProtected += 24;
            return makeJsonResponse("[]", 200);
          }
          const deltaCooldown = wsLive ? 75000 : 35000;
          if (lastPostsDeltaMs > 0 && now - lastPostsDeltaMs < deltaCooldown) {
            stats.pollsCoalesced++;
            stats.estimatedKBProtected += 24;
            logDebug("coalesced_fp_posts_delta");
            return makeJsonResponse("[]", 200);
          }
          lastPostsDeltaMs = now;
        }

        if (typeof input === "string") {
          const existing = inFlightGets.get(urlStr);
          if (existing) {
            stats.inFlightGetsShared++;
            const shared = await existing;
            return new Response(shared.text, {
              status: shared.status,
              headers: { "Content-Type": shared.ct }
            });
          }
          const p = nativeFetch(input, init).then(async function (r) {
            const ct = r.headers.get("Content-Type") || "application/json";
            const txt = await r.text();
            return { status: r.status, ct: ct, text: txt };
          });
          inFlightGets.set(urlStr, p);
          try {
            const out = await p;
            return new Response(out.text, {
              status: out.status,
              headers: { "Content-Type": out.ct }
            });
          } finally {
            inFlightGets.delete(urlStr);
          }
        }
      }

      /* -------- C. Google Apps Script Redundant Poll Throttling -------- */
      if (urlStr.indexOf("script.google.com") !== -1) {
        let action = "";
        let isRefresh = false;
        let searchQ = null;

        if (method === "GET") {
          const mAct = urlStr.match(/[?&]action=([a-z0-9_]+)/i);
          action = mAct ? mAct[1].toLowerCase() : "";
          isRefresh = /[?&]refresh=(?:1|true)/i.test(urlStr);
        } else if (init && typeof init.body === "string") {
          try {
            const b = JSON.parse(init.body);
            if (b && typeof b === "object") {
              action = String(b.action || "").toLowerCase();
              isRefresh = Boolean(b.refresh);
              if (action === "vs_user_search") {
                searchQ = String(b.q || "").trim();
              }
            }
          } catch (e) {}
        }

        if (action && action !== "vs_user_search" && action !== "vs_feed" && action !== "vs_dm_list") {
          invalidateWriteCaches(action);
          return nativeFetch(input, init);
        }

        // 1. 18-second empty-query `vs_user_search` full directory poll -> 5-minute cache (paused off-Community)
        if (action === "vs_user_search" && searchQ === "") {
          if (cachedDirJson && (isHidden || !onComm || now - lastDirMs < 300000)) {
            if (!onComm && !isHidden) stats.crossVerticalPollsPaused++;
            else stats.pollsCoalesced++;
            stats.estimatedKBProtected += 45;
            return makeJsonResponse(cachedDirJson, 200);
          }
          const snap = await fetchAndSnapshotJson(input, init);
          if (snap.text) {
            cachedDirJson = snap.text;
            lastDirMs = now;
          }
          return snap.res;
        }

        // 2. 15-second `vs_feed` background poll -> 240s when Postgres `fp_posts` is ready (paused off-Community)
        if (action === "vs_feed") {
          if (!isRefresh) {
            const pgReady = window._fpSbPostsTableState === "ready";
            const feedCooldown = pgReady ? 240000 : 60000;
            if (cachedFeedJson && (isHidden || !onComm || now - lastFeedMs < feedCooldown)) {
              if (!onComm && !isHidden) stats.crossVerticalPollsPaused++;
              else stats.pollsCoalesced++;
              stats.estimatedKBProtected += 160;
              return makeJsonResponse(cachedFeedJson, 200);
            }
          }
          const snap = await fetchAndSnapshotJson(input, init);
          if (snap.text && snap.text.indexOf('"ok":true') !== -1) {
            cachedFeedJson = snap.text;
            lastFeedMs = now;
          }
          return snap.res;
        }

        // 3. 15s/20s `vs_dm_list` background poll -> 240s when Supabase Realtime DM socket is live
        if (action === "vs_dm_list") {
          const hubOpen = Boolean(
            document.getElementById("fpPeerHubModal")?.classList.contains("open") ||
            document.getElementById("vsDmSheet")?.classList.contains("open")
          );
          const dmCooldown = window._fpV47RealtimeConnected
            ? (hubOpen ? 90000 : 240000)
            : 45000;
          if (cachedDmJson && (isHidden || (!onComm && !hubOpen) || now - lastDmMs < dmCooldown)) {
            stats.pollsCoalesced++;
            stats.estimatedKBProtected += 55;
            return makeJsonResponse(cachedDmJson, 200);
          }
          const snap = await fetchAndSnapshotJson(input, init);
          if (snap.text) {
            cachedDmJson = snap.text;
            lastDmMs = now;
          }
          return snap.res;
        }
      }

      return nativeFetch(input, init);
    };

    governedFetch._fpDataSaverBaseHooked = true;
    window.fetch = governedFetch;
  })();

  /* =====================================================================
     5. SERVICE WORKER CACHESTORAGE VIDEO BLOAT CLEANER (KEEPS APP SHELL)
     ===================================================================== */
  function purgeAccidentalCachedVideosOnce() {
    if (!("caches" in window)) return;
    try {
      caches.keys().then(function (names) {
        names.forEach(function (name) {
          caches.open(name).then(function (cache) {
            cache.keys().then(function (requests) {
              requests.forEach(function (req) {
                const u = String((req && req.url) || "");
                if (/\.(?:mp4|mov|webm|m4v)(?:[?#]|$)/i.test(u)) {
                  cache.delete(req).then(function (ok) {
                    if (ok) stats.swCachedVideosPurged++;
                  }).catch(function () {});
                }
              });
            }).catch(function () {});
          }).catch(function () {});
        });
      }).catch(function () {});
    } catch (e) {}
  }
  setTimeout(purgeAccidentalCachedVideosOnce, 4500);

  /* =====================================================================
     6. STRICT HIDDEN-TAB MEDIA FREEZE & FASTER CELLULAR SOCKET SLEEP
     ===================================================================== */
  let cellSocketSleepTmr = null;

  function freezeBackgroundMediaAndStreams() {
    let pausedNow = 0;
    document.querySelectorAll("video, audio").forEach(function (m) {
      try {
        if (!m.paused) {
          m.pause();
          pausedNow++;
        }
        if (m.tagName === "VIDEO" && !m.closest("#vsComposeSheet, #fpFullCamStudio")) {
          m.preload = "none";
        }
      } catch (e) {}
    });
    if (pausedNow > 0) {
      stats.hiddenTabMediaPauses += pausedNow;
      logDebug("froze_hidden_tab_media", { count: pausedNow });
    }
  }

  document.addEventListener("visibilitychange", function () {
    clearTimeout(cellSocketSleepTmr);
    if (document.visibilityState === "hidden") {
      freezeBackgroundMediaAndStreams();
      if (getNetProfile().cellular) {
        cellSocketSleepTmr = setTimeout(function () {
          if (document.visibilityState === "hidden" && window._fpPrimaryRealtimeWs) {
            try {
              window._fpPrimaryRealtimeWs.close();
              logDebug("closed_idle_cellular_websocket_60s");
            } catch (e) {}
          }
        }, 60000);
      }
    }
  });

  window.addEventListener("pagehide", freezeBackgroundMediaAndStreams);

  window.FPDataSaver = {
    version: "v65.42.3",
    getReport: function () {
      return {
        stats: Object.assign({}, stats, {
          estimatedMBProtected: Number((stats.estimatedKBProtected / 1024).toFixed(2))
        }),
        network: getNetProfile(),
        communityVerticalActive: isCommunityVerticalActive(),
        realtimeSocketOpen: isRealtimeWsLive(),
        postgresFeedReady: window._fpSbPostsTableState === "ready"
      };
    },
    setVerbose: function (on) {
      stats.verbose = Boolean(on);
      try {
        if (on) localStorage.setItem(DEBUG_LS_KEY, "1");
        else localStorage.removeItem(DEBUG_LS_KEY);
      } catch (e) {}
      return stats.verbose;
    }
  };
})();
