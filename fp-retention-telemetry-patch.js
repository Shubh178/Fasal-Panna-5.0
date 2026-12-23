/**
 * ============================================================================
 * FASAL PANNA (fasalpanna.in) — RETENTION, HINDI-FIRST & UTILITY-FIRST PATCH v62.3
 * Replace `fp-retention-telemetry-patch.js` in Fasal-Panna-5.0 with this file!
 * ============================================================================
 * What v62.3 does automatically for brand-new visitors:
 * 1. TRUE HINDI DEFAULT (`displayLang` + `fp_prefs_v12` + `selectIndianLanguage('hi')`):
 *    Matches Fasal Panna's exact language engine in `fp-desktop-lang.js` & `fp-core.js`
 *    so Incognito / first-time visitors immediately see Hindi (`हिंदी`) instead of English (`EN`),
 *    while preserving manual language choices whenever a user switches languages later.
 * 2. OPTION B — UTILITY-FIRST LANDING (`Crop Guide + Mandi & Weather` First):
 *    First-time visitors (especially mobile / social link clicks without `#tab=vad` or `#tab=news`)
 *    land directly on `Crop Guide` (`fpSwitchVertical('crop')` / `body[data-vertical="crop"]`),
 *    where live Mandi Bhav, 7-Day Spray Weather, and Crop Blueprints are front-and-center,
 *    with Community (`समुदाय`) 1 tap away.
 * 3. BLOCKS LINK-PREVIEW BOTS & STARTUP DOUBLE-FIRE:
 *    Stops WhatsApp/Instagram/Telegram/Facebook link-preview bots and collapses the
 *    1-second `community_open` + `app_open` boot loop so Admin metrics stay 100% clean.
 * 4. TRUE SINGLE-CARD READ DWELL (`[XXs]` Flush on Tab Hide / Exit):
 *    Captures real reading time even when a farmer reads 1 card for 35s and closes Chrome.
 */
(function initFasalPannaRetentionAndUtilityFirstV623() {
  "use strict";

  // -------------------------------------------------------------------------
  // 1. Block Social App Link-Preview Crawlers from Polluting Analytics
  // -------------------------------------------------------------------------
  const ua = navigator.userAgent || "";
  const isPreviewBot = /WhatsApp|TelegramBot|facebookexternalhit|Facebot|Twitterbot|Instagram.*Crawler|bot|crawler|spider|prerender/i.test(ua);
  if (isPreviewBot) {
    window.__FP_IS_PREVIEW_BOT__ = true;
    return;
  }

  // -------------------------------------------------------------------------
  // 2. Detect Genuine First-Time Visitor vs Returning User Who Chose Settings
  // -------------------------------------------------------------------------
  const USER_CHOSE_LANG_FLAG = "fp_user_explicit_lang_v623";
  const FIRST_BOOT_DONE_FLAG = "fp_utility_onboarded_v623";

  const params = new URLSearchParams(window.location.search);
  const hashStr = String(window.location.hash || "").toLowerCase();
  const urlLang = params.get("lang");
  const explicitVerticalInUrl =
    hashStr.includes("vad") ||
    hashStr.includes("community") ||
    hashStr.includes("news") ||
    hashStr.includes("crop") ||
    params.has("tab") ||
    params.has("vertical");

  let userExplicitlyChoseLang = false;
  let isFirstVisit = true;
  try {
    userExplicitlyChoseLang = localStorage.getItem(USER_CHOSE_LANG_FLAG) === "1";
    isFirstVisit = localStorage.getItem(FIRST_BOOT_DONE_FLAG) !== "1";

    // Also respect if an existing returning user previously chose a non-English Indian language (e.g. 'mr', 'gu', 'te', 'hi')
    const existingDisplayLang = localStorage.getItem("displayLang");
    if (existingDisplayLang && existingDisplayLang !== "en") {
      userExplicitlyChoseLang = true;
    }
  } catch (e) {}

  const shouldForceHindi = !urlLang && !userExplicitlyChoseLang;
  const shouldLandOnCropUtility = !explicitVerticalInUrl && isFirstVisit;

  // Pre-seed ALL storage keys BEFORE `fp-core.js` and `fp-desktop-lang.js` execute
  if (shouldForceHindi) {
    try {
      localStorage.setItem("displayLang", "hi");
      localStorage.setItem("fp_lang", "hi");
      localStorage.setItem("lang", "hi");

      // Patch JSON preferences object (`fp_prefs_v12` or any `fp_prefs*` key) so fp-core boots in Hindi
      const prefKeys = ["fp_prefs_v12", "fp_prefs_v14", "fp_prefs"];
      prefKeys.forEach(pk => {
        const raw = localStorage.getItem(pk);
        if (raw) {
          try {
            const parsed = JSON.parse(raw);
            if (parsed && typeof parsed === "object") {
              parsed.lang = "hi";
              parsed.displayLang = "hi";
              localStorage.setItem(pk, JSON.stringify(parsed));
            }
          } catch (e2) {}
        } else if (pk === "fp_prefs_v12") {
          localStorage.setItem(pk, JSON.stringify({ lang: "hi", displayLang: "hi", vertical: "crop" }));
        }
      });

      document.documentElement.setAttribute("lang", "hi");
      window.__FP_DEFAULTED_HINDI__ = true;
    } catch (e) {}
  }

  if (shouldLandOnCropUtility) {
    try {
      localStorage.setItem("fp_active_vertical", "crop");
      localStorage.setItem("fp_vertical", "crop");
      localStorage.setItem("activeVertical", "crop");
    } catch (e) {}
  }

  // -------------------------------------------------------------------------
  // 3. Apply Hindi UI + Crop Guide Utility View Once Core Scripts Finish Booting
  // -------------------------------------------------------------------------
  function enforceHindiAndCropLanding() {
    // A. Switch UI to Hindi via Fasal Panna's native language functions
    if (shouldForceHindi && !window.__FP_HINDI_APPLIED__) {
      let applied = false;
      if (typeof window.selectIndianLanguage === "function") {
        try { window.selectIndianLanguage("hi"); applied = true; } catch (e) {}
      } else if (typeof window.setLang === "function") {
        try { window.setLang("hi"); applied = true; } catch (e) {}
      } else if (typeof window.applyLanguage === "function") {
        try { window.applyLanguage("hi"); applied = true; } catch (e) {}
      }
      if (applied) {
        window.__FP_HINDI_APPLIED__ = true;
      }
    }

    // B. Option B: Switch Landing Vertical from Community ('vad') -> Crop Guide ('crop')
    if (shouldLandOnCropUtility && !window.__FP_CROP_APPLIED__) {
      let switched = false;
      if (typeof window.fpSwitchVertical === "function") {
        try {
          window.fpSwitchVertical("crop");
          switched = true;
        } catch (e) {}
      }
      if (!switched && document.body) {
        // Fallback: trigger the Crop Guide nav button directly if present
        const cropBtn = document.querySelector(
          '[onclick*="fpSwitchVertical(\'crop\')"], [onclick*="fpSwitchVertical(\\"crop\\")"], [data-vertical-btn="crop"], [data-tab="crop"]'
        );
        if (cropBtn && typeof cropBtn.click === "function") {
          try { cropBtn.click(); switched = true; } catch (e) {}
        } else {
          document.body.setAttribute("data-vertical", "crop");
          if (typeof window.syncDesktopSidebars === "function") {
            try { window.syncDesktopSidebars(); } catch (e) {}
          }
        }
      }
      if (switched) {
        window.__FP_CROP_APPLIED__ = true;
        try { localStorage.setItem(FIRST_BOOT_DONE_FLAG, "1"); } catch (e) {}
      }
    }

    // C. Hook manual language selector so if a user later clicks English or Marathi, we remember it!
    if (typeof window.selectIndianLanguage === "function" && !window.selectIndianLanguage.__fpWrapped) {
      const origSelLang = window.selectIndianLanguage;
      const wrapped = function(langCode) {
        if (window.__FP_BOOT_SETTLED__) {
          try { localStorage.setItem(USER_CHOSE_LANG_FLAG, "1"); } catch (e) {}
        }
        return origSelLang.apply(this, arguments);
      };
      wrapped.__fpWrapped = true;
      window.selectIndianLanguage = wrapped;
    }
  }

  // Run at DOMContentLoaded + short post-boot checkpoints (beats async script overrides cleanly)
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      enforceHindiAndCropLanding();
      setTimeout(enforceHindiAndCropLanding, 120);
      setTimeout(enforceHindiAndCropLanding, 450);
      setTimeout(() => { window.__FP_BOOT_SETTLED__ = true; }, 1200);
    });
  } else {
    enforceHindiAndCropLanding();
    setTimeout(enforceHindiAndCropLanding, 120);
    setTimeout(enforceHindiAndCropLanding, 450);
    setTimeout(() => { window.__FP_BOOT_SETTLED__ = true; }, 1200);
  }

  // -------------------------------------------------------------------------
  // 4. Clean Analytics Interceptor: Stop Boot Double-Fire + Record True Exit Dwell
  // -------------------------------------------------------------------------
  const origFetch = window.fetch;
  let lastAnalyticsUrl = "";
  let lastBasePayload = null;
  let activeCardStartMs = Date.now();
  let maxScrollPct = 0;
  let humanInteracted = false;
  let bootOpenSent = false;
  let lastEventSig = "";
  let lastEventMs = 0;

  function markHumanInteraction() {
    humanInteracted = true;
    const docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const pct = Math.min(100, Math.round((window.scrollY / docH) * 100));
    if (pct > maxScrollPct) maxScrollPct = pct;
  }

  window.addEventListener("scroll", markHumanInteraction, { passive: true });
  window.addEventListener("pointerdown", markHumanInteraction, { passive: true });
  window.addEventListener("keydown", markHumanInteraction, { passive: true });

  window.fetch = function(input, init) {
    try {
      const urlStr = typeof input === "string" ? input : (input && input.url) || "";
      const isGasCall = urlStr.includes("script.google.com/macros/s/") && init && typeof init.body === "string";

      if (isGasCall) {
        const bodyObj = JSON.parse(init.body);
        const evName = String(bodyObj.event || bodyObj.action || "");
        const isTrackEvent = Boolean(bodyObj.event) && !evName.startsWith("admin_") && !evName.startsWith("ops_");

        if (isTrackEvent) {
          lastAnalyticsUrl = urlStr;
          const now = Date.now();

          // Suppress automatic `community_open` during the first 3.5s when redirecting new visitors to Crop Guide!
          if (!humanInteracted && (now - activeCardStartMs < 3500)) {
            if (evName === "community_open" && shouldLandOnCropUtility) {
              return Promise.resolve(new Response(JSON.stringify({ ok: true, skippedBootCommunity: true }), { status: 200 }));
            }
            if ((evName === "app_open" || evName === "community_open") && bootOpenSent) {
              return Promise.resolve(new Response(JSON.stringify({ ok: true, dedupedBoot: true }), { status: 200 }));
            }
            if (evName === "app_open" || evName === "community_open") {
              bootOpenSent = true;
            }
          }

          // Suppress identical rapid double-fires within 2.5s
          const sig = `${evName}|${bodyObj.crop || ""}|${bodyObj.card || ""}|${bodyObj.query || ""}`;
          if (sig === lastEventSig && (now - lastEventMs < 2500)) {
            return Promise.resolve(new Response(JSON.stringify({ ok: true, deduped: true }), { status: 200 }));
          }
          lastEventSig = sig;
          lastEventMs = now;
          activeCardStartMs = now;

          // Stamp active displayLang ('hi') accurately on outgoing analytics payload
          const curDisplayLang = localStorage.getItem("displayLang") || (shouldForceHindi ? "hi" : bodyObj.lang);
          if (curDisplayLang) {
            bodyObj.lang = curDisplayLang;
            init = Object.assign({}, init, { body: JSON.stringify(bodyObj) });
          }
          lastBasePayload = Object.assign({}, bodyObj);
        }
      }
    } catch (e) {}
    return origFetch.apply(this, arguments);
  };

  // Flush True Reading Time (`session_dwell` with `[XXs]`) on Tab Minimize / Phone Lock
  let lastFlushedSec = 0;
  function flushExitDwell() {
    if (!lastAnalyticsUrl || !lastBasePayload || !humanInteracted) return;
    const dwellSec = Math.min(600, Math.round((Date.now() - activeCardStartMs) / 1000));
    if (dwellSec < 3 || (dwellSec - lastFlushedSec) < 3) return;
    lastFlushedSec = dwellSec;

    const baseCard = String(lastBasePayload.card || lastBasePayload.event || "crop_guide").replace(/\s*\[\d+s\]/i, "").trim();
    const dwellPayload = Object.assign({}, lastBasePayload, {
      event: "session_dwell",
      card: `${baseCard} [${dwellSec}s]`,
      dwell_ms: dwellSec * 1000,
      scroll_pct: maxScrollPct
    });

    try {
      origFetch(lastAnalyticsUrl, {
        method: "POST",
        mode: "no-cors",
        keepalive: true,
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(dwellPayload)
      });
    } catch (e) {}
  }

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") flushExitDwell();
  });
  window.addEventListener("pagehide", flushExitDwell);
})();
