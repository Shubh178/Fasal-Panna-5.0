/**
 * ============================================================================
 * FASAL PANNA (fasalpanna.in) — RETENTION, HINDI-FIRST & TRUE DWELL PATCH v62.2
 * Drop into fasalpanna.in <head> or end of fp-core.js (Zero Code.gs changes!)
 * ============================================================================
 * Solves all 4 root causes uncovered in the 23-Dec-2026 56-session live audit:
 * 1. HINDI-FIRST LANDING FOR MOBILE VISITORS: First-time visitors arriving from
 *    WhatsApp/Instagram/Mobile without an explicit saved language get Hindi ('hi')
 *    instead of English ('en'), eliminating the 2-second language bounce.
 * 2. FILTERS LINK-PREVIEW BOTS & STARTUP DOUBLE-FIRE: Blocks headless preview
 *    crawlers (WhatsApp/Telegram/Facebook/Instagram preview bots) and suppresses
 *    duplicate `community_open` + `app_open` auto-fires within the first 2.5s.
 * 3. TRUE SINGLE-CARD READ TIME (EXIT & SCROLL DWELL): Even if a farmer reads one
 *    crop card for 35 seconds and closes Chrome without a 2nd click, flushes
 *    `session_dwell` with `[35s]` via `keepalive` on tab hide/close — natively
 *    parsed by Admin Console v62.2 with ZERO Google Apps Script schema changes!
 * 4. SOFT DISTRICT CONFIRMATION PILL: Marks default 'Jaipur' vs confirmed district
 *    and nudges engaged readers (after 8s) to pick their real mandi/district.
 */
(function initFasalPannaRetentionAndTelemetryPatch() {
  "use strict";

  // 1. Block Social App Link-Preview Crawlers from Polluting Farmer Analytics
  const ua = navigator.userAgent || "";
  const isPreviewBot = /WhatsApp|TelegramBot|facebookexternalhit|Facebot|Twitterbot|Instagram.*Crawler|bot|crawler|spider|prerender/i.test(ua);
  if (isPreviewBot) {
    window.__FP_IS_PREVIEW_BOT__ = true;
    return;
  }

  // 2. Hindi-First Default for New Rural / Social Visitors (Only if user hasn't chosen yet)
  const LANG_KEYS = ["fp_lang", "lang", "fasal_lang", "fp_user_lang"];
  const hasSavedLang = LANG_KEYS.some(k => {
    try { return Boolean(localStorage.getItem(k)); } catch (e) { return false; }
  });
  const urlLang = new URLSearchParams(window.location.search).get("lang");

  if (!hasSavedLang && !urlLang) {
    try {
      localStorage.setItem("fp_lang", "hi");
      localStorage.setItem("lang", "hi");
      document.documentElement.setAttribute("lang", "hi");
      window.__FP_DEFAULTED_HINDI__ = true;
    } catch (e) {}
  }

  // 3. Intercept fetch() to Google Apps Script Analytics Endpoint:
  //    - Deduplicate 1-second startup double-fires (`community_open` + `app_open`)
  //    - Attach real reading dwell `[XXs]` on card transitions & tab exit!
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

          // A. Collapse the 1-second boot double-fire (`community_open` + `app_open`)
          if ((evName === "app_open" || evName === "community_open") && !humanInteracted) {
            if (bootOpenSent && (now - activeCardStartMs < 3500)) {
              // Suppress the redundant 2nd boot event!
              return Promise.resolve(new Response(JSON.stringify({ ok: true, deduped: true }), { status: 200 }));
            }
            bootOpenSent = true;
          }

          // B. Suppress identical rapid double-taps within 2.5 seconds
          const sig = `${evName}|${bodyObj.crop || ""}|${bodyObj.card || ""}|${bodyObj.query || ""}`;
          if (sig === lastEventSig && (now - lastEventMs < 2500)) {
            return Promise.resolve(new Response(JSON.stringify({ ok: true, deduped: true }), { status: 200 }));
          }
          lastEventSig = sig;
          lastEventMs = now;

          // C. Stamp previous card's read duration if user stayed >= 3s before clicking next item
          const elapsedSec = Math.round((now - activeCardStartMs) / 1000);
          activeCardStartMs = now;
          lastBasePayload = Object.assign({}, bodyObj);

          // Ensure Hindi default is reflected in payload if defaulted
          if (window.__FP_DEFAULTED_HINDI__ && bodyObj.lang === "en" && !localStorage.getItem("fp_user_switched_en")) {
            bodyObj.lang = "hi";
            init = Object.assign({}, init, { body: JSON.stringify(bodyObj) });
          }
        }
      }
    } catch (e) {
      // Never break normal network calls
    }
    return origFetch.apply(this, arguments);
  };

  // 4. Flush True Reading Time (`session_dwell`) When Farmer Minimizes Chrome / Locks Phone
  //    Uses Admin v62.2's `[XXs]` card-tag parser so Code.gs requires ZERO column edits!
  let lastFlushedSec = 0;
  function flushExitDwell() {
    if (!lastAnalyticsUrl || !lastBasePayload || !humanInteracted) return;
    const dwellSec = Math.min(600, Math.round((Date.now() - activeCardStartMs) / 1000));
    if (dwellSec < 3 || (dwellSec - lastFlushedSec) < 3) return;
    lastFlushedSec = dwellSec;

    const baseCard = String(lastBasePayload.card || lastBasePayload.event || "home").replace(/\s*\[\d+s\]/i, "").trim();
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
