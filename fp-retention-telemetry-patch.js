/**
 * ============================================================================
 * FASAL PANNA (fasalpanna.in) — RETENTION, HINDI-FIRST, UTILITY-FIRST &
 * LANGUAGE-SYNCED 1-TAP DISTRICT / MANDI QUICK-SELECTOR PILL PATCH v62.5
 * Replace `fp-retention-telemetry-patch.js` in Fasal-Panna-5.0 with this file!
 * ============================================================================
 * What v62.5 fixes & upgrades:
 * 1. REAL-TIME LANGUAGE SYNC (FIXES EN vs HINDI MISMATCH IN SCREENSHOT):
 *    Reads the true active UI language from the live DOM (`🌐 EN` / header pill,
 *    `window.curLang`, `fp_prefs_v12`, and `displayLang`) instead of blindly reading
 *    a stale `fp_lang="hi"` key! Also attaches a lightweight `MutationObserver` +
 *    click listener on language toggles so switching `EN <-> हिंदी` (or any Indian
 *    language) updates the District Quick-Selector Pill Bar in 0ms!
 * 2. RESPECTS RETURNING LOGGED-IN / SAVED ENGLISH USERS:
 *    Checks existing `fp_prefs_v12`, `vs_user*`, and saved profile keys BEFORE
 *    defaulting to Hindi — so brand-new Incognito / first-time visitors get Hindi
 *    + Crop Guide (Option B), while existing logged-in English users stay cleanly
 *    in English with an English District Bar (`📍 Tap your District: Dausa | Jaipur...`).
 * 3. BLOCKS LINK-PREVIEW BOTS & STARTUP DOUBLE-FIRE + RECORDS TRUE `[XXs]` EXIT DWELL.
 */
(function initFasalPannaRetentionUtilityAndDistrictV625() {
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
  // 2. Accurate Returning-User vs Brand-New Visitor Detection
  // -------------------------------------------------------------------------
  const USER_CHOSE_LANG_FLAG = "fp_user_explicit_lang_v623";
  const FIRST_BOOT_DONE_FLAG = "fp_utility_onboarded_v623";
  const DISTRICT_CONFIRMED_FLAG = "fp_district_confirmed_v624";
  const V625_MIGRATED_FLAG = "fp_v625_lang_sync_fixed";

  const params = new URLSearchParams(window.location.search);
  const hashStr = String(window.location.hash || "").toLowerCase();
  const urlLang = params.get("lang");
  const urlDist = params.get("district") || params.get("mandi");
  const urlState = params.get("state");

  const explicitVerticalInUrl =
    hashStr.includes("vad") ||
    hashStr.includes("community") ||
    hashStr.includes("news") ||
    hashStr.includes("crop") ||
    params.has("tab") ||
    params.has("vertical");

  // Detect if this browser already belongs to a returning user BEFORE our patch ever ran
  function hasPreExistingUserFootprint() {
    try {
      // If user has a logged-in community profile, visitor UID from an earlier session, or saved prefs
      const checkKeys = ["vs_user_v15", "vs_profile", "fp_lead_saved", "fp_visit_count", "fp_uid", "fp_user_uid"];
      for (let i = 0; i < checkKeys.length; i++) {
        if (localStorage.getItem(checkKeys[i])) return true;
      }
      // Check if any localStorage key starts with `vs_` (Vad Sambad logged-in profile)
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i) || "";
        if (/^(vs_user|fp_profile|fp_saved_)/i.test(k)) return true;
      }
    } catch (e) {}
    return false;
  }

  let isReturningUser = hasPreExistingUserFootprint();
  let userExplicitlyChoseLang = false;
  let isFirstVisit = true;

  try {
    // One-time cleanup: if v62.3/v62.4 wrote `displayLang="hi"` on an already-English returning user's browser, clean stale `fp_lang` mismatch
    if (!localStorage.getItem(V625_MIGRATED_FLAG)) {
      localStorage.setItem(V625_MIGRATED_FLAG, "1");
      if (isReturningUser) {
        // Check what fp_prefs_v12 or actual app prefs say
        const rawPref = localStorage.getItem("fp_prefs_v12") || localStorage.getItem("fp_prefs_v14");
        if (rawPref) {
          try {
            const p = JSON.parse(rawPref);
            if (p && p.lang === "en") {
              localStorage.setItem("displayLang", "en");
              localStorage.setItem("fp_lang", "en");
              localStorage.setItem("lang", "en");
              localStorage.setItem(USER_CHOSE_LANG_FLAG, "1");
            }
          } catch (e2) {}
        }
      }
    }

    userExplicitlyChoseLang = localStorage.getItem(USER_CHOSE_LANG_FLAG) === "1" || isReturningUser;
    isFirstVisit = localStorage.getItem(FIRST_BOOT_DONE_FLAG) !== "1" && !isReturningUser;

    const existingDisplayLang = localStorage.getItem("displayLang");
    if (existingDisplayLang && existingDisplayLang !== "en") {
      userExplicitlyChoseLang = true;
    }
  } catch (e) {}

  const shouldForceHindi = !urlLang && !userExplicitlyChoseLang && !isReturningUser;
  const shouldLandOnCropUtility = !explicitVerticalInUrl && isFirstVisit;

  if (shouldForceHindi) {
    try {
      localStorage.setItem("displayLang", "hi");
      localStorage.setItem("fp_lang", "hi");
      localStorage.setItem("lang", "hi");
      localStorage.setItem("fp_prefs_v12", JSON.stringify({ lang: "hi", displayLang: "hi", vertical: "crop" }));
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
  // 3. True Live UI Language Detector (Always Synced With Header `🌐 EN` / `हिंदी`!)
  // -------------------------------------------------------------------------
  function getLiveActiveLangCode() {
    // Priority 1: Read global JS language state exposed by fp-core.js / fp-desktop-lang.js
    try {
      if (typeof window.curLang === "string" && window.curLang) return window.curLang.toLowerCase();
      if (typeof curLang === "string" && curLang) return curLang.toLowerCase();
    } catch (e) {}
    try {
      if (window.appState && typeof window.appState.lang === "string") return window.appState.lang.toLowerCase();
    } catch (e) {}

    // Priority 2: Inspect the actual visible Header Language Pill in the DOM (e.g. "🌐 EN" vs "🌐 हिंदी" / "HI")!
    try {
      const langBtns = document.querySelectorAll(
        '#langBtn, #hdrLangBtn, #topLangBtn, .lang-btn, .lang-pill, [onclick*="Language"], [onclick*="toggleLang"], [onclick*="setLang"], [onclick*="langSheet"]'
      );
      for (let i = 0; i < langBtns.length; i++) {
        const txt = (langBtns[i].textContent || "").trim();
        if (!txt || txt.length > 28) continue;
        if (/\bEN\b|English/i.test(txt) && !/हिंदी|हिन्दी/.test(txt)) return "en";
        if (/हिंदी|हिन्दी|\bHI\b/i.test(txt)) return "hi";
      }

      // Also check bottom-left desktop language card ("English (English)" vs "हिन्दी (Hindi)")
      const bodySample = document.querySelector('#desktopLangLbl, .uqd-lang-lbl, [id*="LangLbl"], [id*="langLbl"]');
      if (bodySample) {
        const bTxt = (bodySample.textContent || "").trim();
        if (/^English/i.test(bTxt)) return "en";
        if (/हिंदी|हिन्दी|Hindi/i.test(bTxt)) return "hi";
      }

      // Scan compact header buttons containing globe icon 🌐
      const allBtns = document.querySelectorAll("header button, .topbar button, button");
      for (let i = 0; i < Math.min(allBtns.length, 45); i++) {
        const t = (allBtns[i].textContent || "").trim();
        if (t.includes("🌐") && t.length <= 16) {
          if (/\bEN\b/i.test(t)) return "en";
          if (/हिं|HI\b/i.test(t)) return "hi";
        }
      }
    } catch (e) {}

    // Priority 3: Check `fp_prefs_v12` JSON & `displayLang`
    try {
      const rawP = localStorage.getItem("fp_prefs_v12") || localStorage.getItem("fp_prefs_v14");
      if (rawP) {
        const parsed = JSON.parse(rawP);
        if (parsed && (parsed.displayLang || parsed.lang)) {
          return String(parsed.displayLang || parsed.lang).toLowerCase();
        }
      }
    } catch (e) {}

    const dl = (localStorage.getItem("displayLang") || document.documentElement.getAttribute("lang") || "en").toLowerCase();
    return dl;
  }

  function isHindiUI() {
    const code = getLiveActiveLangCode();
    // Show English pill bar whenever active UI is English ('en'); show Devanagari/Hindi for 'hi' (and Indic scripts)
    return code !== "en" && !code.startsWith("en-");
  }

  // -------------------------------------------------------------------------
  // 4. Enforce First-Visit Hindi + Crop Guide Utility View Post-Boot
  // -------------------------------------------------------------------------
  function enforceHindiAndCropLanding() {
    if (shouldForceHindi && !window.__FP_HINDI_APPLIED__) {
      let applied = false;
      if (typeof window.selectIndianLanguage === "function") {
        try { window.selectIndianLanguage("hi"); applied = true; } catch (e) {}
      } else if (typeof window.setLang === "function") {
        try { window.setLang("hi"); applied = true; } catch (e) {}
      } else if (typeof window.applyLanguage === "function") {
        try { window.applyLanguage("hi"); applied = true; } catch (e) {}
      }
      if (applied) window.__FP_HINDI_APPLIED__ = true;
    }

    if (shouldLandOnCropUtility && !window.__FP_CROP_APPLIED__) {
      let switched = false;
      if (typeof window.fpSwitchVertical === "function") {
        try { window.fpSwitchVertical("crop"); switched = true; } catch (e) {}
      }
      if (!switched && document.body) {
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

    // Wrap ALL language-switching functions so manual user switches immediately re-render our District Bar!
    ["selectIndianLanguage", "setLang", "toggleLang", "applyLanguage"].forEach(fnName => {
      if (typeof window[fnName] === "function" && !window[fnName].__fpWrappedV625) {
        const origFn = window[fnName];
        const wrapped = function(arg) {
          if (window.__FP_BOOT_SETTLED__) {
            try {
              localStorage.setItem(USER_CHOSE_LANG_FLAG, "1");
              if (typeof arg === "string" && arg.length <= 5) {
                localStorage.setItem("displayLang", arg.toLowerCase());
                localStorage.setItem("fp_lang", arg.toLowerCase());
                localStorage.setItem("lang", arg.toLowerCase());
              }
            } catch (e) {}
          }
          const res = origFn.apply(this, arguments);
          setTimeout(() => refreshDistrictQuickBarUI(false), 30);
          setTimeout(() => refreshDistrictQuickBarUI(false), 180);
          return res;
        };
        wrapped.__fpWrappedV625 = true;
        window[fnName] = wrapped;
      }
    });
  }

  // -------------------------------------------------------------------------
  // 5. Language-Synced 1-Tap District / Mandi Quick-Selector Pill Bar
  // -------------------------------------------------------------------------
  const QUICK_DISTRICTS = [
    { state: "RJ", en: "Dausa",          hi: "दौसा" },
    { state: "RJ", en: "Jaipur",         hi: "जयपुर" },
    { state: "RJ", en: "Alwar",          hi: "अलवर" },
    { state: "RJ", en: "Karauli",        hi: "करौली" },
    { state: "RJ", en: "Sawai Madhopur", hi: "सवाई माधोपुर" },
    { state: "RJ", en: "Bharatpur",      hi: "भरतपुर" },
    { state: "RJ", en: "Sikar",          hi: "सीकर" },
    { state: "RJ", en: "Kota",           hi: "कोटा" },
    { state: "RJ", en: "Tonk",           hi: "टोंक" },
    { state: "RJ", en: "Sri Ganganagar", hi: "श्रीगंगानगर" }
  ];

  let lastRenderedLangIsHi = null;

  function readActiveGeo() {
    try {
      if (typeof geoState === "object" && geoState && geoState.district) {
        return { state: geoState.state || geoState.stateCode || "RJ", district: geoState.district };
      }
    } catch (e) {}
    try {
      if (window.geoState && window.geoState.district) {
        return { state: window.geoState.state || window.geoState.stateCode || "RJ", district: window.geoState.district };
      }
    } catch (e) {}

    const candidateKeys = ["fp_geo_v12", "fp_geo_v14", "fp_geo", "geoState", "fp_prefs_v12", "fp_prefs_v14", "fp_region"];
    for (let i = 0; i < candidateKeys.length; i++) {
      try {
        const raw = localStorage.getItem(candidateKeys[i]);
        if (!raw) continue;
        const obj = JSON.parse(raw);
        if (obj && (obj.district || obj.dist)) {
          return { state: obj.state || obj.stateCode || "RJ", district: obj.district || obj.dist };
        }
      } catch (e) {}
    }

    return {
      state: localStorage.getItem("fp_state") || "RJ",
      district: localStorage.getItem("fp_district") || "Jaipur"
    };
  }

  function applyDistrictEverywhere(stateCode, districtEn, sourceTag) {
    const st = String(stateCode || "RJ").toUpperCase();
    const dist = String(districtEn || "Jaipur").trim();

    try {
      localStorage.setItem(DISTRICT_CONFIRMED_FLAG, "1");
      localStorage.setItem("fp_state", st);
      localStorage.setItem("fp_district", dist);

      ["fp_geo_v12", "fp_geo_v14", "fp_geo", "fp_prefs_v12", "fp_prefs_v14"].forEach(k => {
        const raw = localStorage.getItem(k);
        let obj = {};
        if (raw) {
          try { obj = JSON.parse(raw) || {}; } catch (e) { obj = {}; }
        }
        obj.state = st;
        obj.stateCode = st;
        obj.district = dist;
        obj.confirmed = true;
        localStorage.setItem(k, JSON.stringify(obj));
      });
    } catch (e) {}

    try {
      if (typeof geoState === "object" && geoState) {
        geoState.state = st;
        geoState.stateCode = st;
        geoState.district = dist;
      }
    } catch (e) {}
    try {
      if (window.geoState) {
        window.geoState.state = st;
        window.geoState.stateCode = st;
        window.geoState.district = dist;
      }
    } catch (e) {}

    try {
      if (typeof window.setRegion === "function") {
        window.setRegion(st, dist);
      }
    } catch (e) {}

    try {
      const geoSheet = document.getElementById("geoSheet") || document;
      const selects = geoSheet.querySelectorAll("select");
      let stateSel = document.getElementById("stateSelect") || document.getElementById("geoStateSel") || null;
      let distSel  = document.getElementById("districtSelect") || document.getElementById("geoDistSel") || null;

      selects.forEach(sel => {
        const oc = String(sel.getAttribute("onchange") || "");
        if (!stateSel && /StateDropdown|state/i.test(oc + sel.id)) stateSel = sel;
        if (!distSel && /DistrictChange|district|dist/i.test(oc + sel.id)) distSel = sel;
      });

      if (stateSel && stateSel.value !== st) {
        stateSel.value = st;
        if (typeof window.onStateDropdownChange === "function") {
          window.onStateDropdownChange(stateSel.value);
        } else {
          stateSel.dispatchEvent(new Event("change", { bubbles: true }));
        }
      }

      if (distSel) {
        const matchOpt = Array.from(distSel.options || []).find(o =>
          o.value.toLowerCase() === dist.toLowerCase() || o.textContent.toLowerCase().includes(dist.toLowerCase())
        );
        if (matchOpt) {
          distSel.value = matchOpt.value;
        } else {
          const opt = document.createElement("option");
          opt.value = dist;
          opt.textContent = dist;
          distSel.appendChild(opt);
          distSel.value = dist;
        }
        if (typeof window.onManualDistrictChange === "function") {
          window.onManualDistrictChange(distSel.value);
        } else {
          distSel.dispatchEvent(new Event("change", { bubbles: true }));
        }
      }
    } catch (e) {}

    try {
      const hi = isHindiUI();
      const matchObj = QUICK_DISTRICTS.find(d => d.en.toLowerCase() === dist.toLowerCase());
      const dispDist = (hi && matchObj) ? matchObj.hi : dist;
      document.querySelectorAll('[onclick*="geoSheet"]').forEach(el => {
        if (el.classList.contains("uqd-tile") || el.id === "fpDistMoreBtn") return;
        const txt = el.textContent || "";
        if (/,\s*[A-Z]{2}\b/.test(txt) || /Jaipur|Dausa|Alwar|Karauli|Kota|जयपुर|दौसा/.test(txt)) {
          if (el.children.length === 0) {
            el.textContent = `📍 ${dispDist}, ${st}`;
          }
        }
      });
    } catch (e) {}

    if (lastBasePayload) {
      lastBasePayload.state = st;
      lastBasePayload.district = dist;
    }
    sendDistrictConfirmedPing(st, dist, sourceTag || "quick_pill");
    refreshDistrictQuickBarUI(true);
  }

  function injectDistrictQuickBarStyles() {
    if (document.getElementById("fpDistQuickCss")) return;
    const st = document.createElement("style");
    st.id = "fpDistQuickCss";
    st.textContent = `
      .fp-dqbar {
        background: linear-gradient(90deg, #ecfdf5 0%, #f0fdf4 60%, #ffffff 100%);
        border-bottom: 1px solid #bbf7d0;
        padding: 7px 12px;
        font-family: system-ui, -apple-system, 'Segoe UI', Roboto, 'Noto Sans Devanagari', sans-serif;
        position: relative;
        z-index: 25;
      }
      .fp-dqbar-inner {
        max-width: 1220px;
        margin: 0 auto;
        display: flex;
        align-items: center;
        gap: 7px;
        overflow-x: auto;
        scrollbar-width: none;
        -webkit-overflow-scrolling: touch;
      }
      .fp-dqbar-inner::-webkit-scrollbar { display: none; }
      .fp-dq-lbl {
        font-size: 12px;
        font-weight: 800;
        color: #064e3b;
        white-space: nowrap;
        display: inline-flex;
        align-items: center;
        gap: 4px;
        flex-shrink: 0;
      }
      .fp-dq-chip {
        border: 1px solid #a7f3d0;
        background: #ffffff;
        color: #065f46;
        padding: 4px 10px;
        border-radius: 999px;
        font-size: 12px;
        font-weight: 750;
        cursor: pointer;
        white-space: nowrap;
        flex-shrink: 0;
        transition: all 0.14s ease;
        line-height: 1.25;
      }
      .fp-dq-chip:hover {
        background: #d1fae5;
        border-color: #10b981;
      }
      .fp-dq-chip.active {
        background: #0b2218;
        border-color: #0b2218;
        color: #ffffff;
      }
      .fp-dq-chip.more {
        background: #f8fafc;
        border-color: #cbd5e1;
        color: #334155;
      }
      .fp-dq-close {
        margin-left: auto;
        border: none;
        background: transparent;
        color: #64748b;
        font-size: 14px;
        font-weight: 800;
        cursor: pointer;
        padding: 2px 6px;
        flex-shrink: 0;
      }
      .fp-dq-toast {
        font-size: 11.5px;
        font-weight: 800;
        color: #047857;
        white-space: nowrap;
        flex-shrink: 0;
      }
    `;
    document.head.appendChild(st);
  }

  function mountOrUpdateDistrictQuickBar() {
    if (!document.body) return;
    if (sessionStorage.getItem("fp_dqbar_dismissed") === "1") {
      const old = document.getElementById("fpDistQuickBar");
      if (old) old.style.display = "none";
      return;
    }

    injectDistrictQuickBarStyles();
    let bar = document.getElementById("fpDistQuickBar");
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "fpDistQuickBar";
      bar.className = "fp-dqbar";
      bar.setAttribute("role", "region");
      bar.setAttribute("aria-label", "Quick Mandi & District Selector");

      const topHeader = document.querySelector("header, .topbar, .app-header, #appHeader");
      if (topHeader && topHeader.parentNode) {
        topHeader.parentNode.insertBefore(bar, topHeader.nextSibling);
      } else {
        document.body.insertBefore(bar, document.body.firstChild);
      }
    }
    refreshDistrictQuickBarUI(false);
  }

  function refreshDistrictQuickBarUI(justConfirmed) {
    const bar = document.getElementById("fpDistQuickBar");
    if (!bar) return;

    const hi = isHindiUI();
    lastRenderedLangIsHi = hi;

    const cur = readActiveGeo();
    const curDistLow = String(cur.district || "Jaipur").trim().toLowerCase();
    const isConfirmed = localStorage.getItem(DISTRICT_CONFIRMED_FLAG) === "1";

    const promptText = isConfirmed
      ? (hi ? `📍 आपकी मंडी:` : `📍 Your Mandi:`)
      : (hi ? `📍 सही मंडी व मौसम हेतु अपना जिला चुनें:` : `📍 Select District for exact Mandi & Weather:`);

    let chipsHtml = QUICK_DISTRICTS.map(d => {
      const isAct = d.en.toLowerCase() === curDistLow;
      const lbl = hi ? d.hi : d.en;
      return `<button type="button" class="fp-dq-chip${isAct ? " active" : ""}" data-fp-st="${d.state}" data-fp-dist="${d.en}">${lbl}${isAct && isConfirmed ? " ✓" : ""}</button>`;
    }).join("");

    const inQuick = QUICK_DISTRICTS.some(d => d.en.toLowerCase() === curDistLow);
    if (!inQuick && cur.district) {
      chipsHtml = `<button type="button" class="fp-dq-chip active" data-fp-st="${cur.state}" data-fp-dist="${cur.district}">${cur.district}, ${cur.state} ✓</button>` + chipsHtml;
    }

    const gpsBtnLbl = hi ? "🎯 GPS / अन्य जिले ▾" : "🎯 GPS / Other Districts ▾";
    const savedToast = justConfirmed
      ? `<span class="fp-dq-toast">${hi ? "✓ जिला सेव हो गया!" : "✓ District saved!"}</span>`
      : "";

    bar.innerHTML = `
      <div class="fp-dqbar-inner">
        <span class="fp-dq-lbl">${promptText}</span>
        ${chipsHtml}
        <button type="button" class="fp-dq-chip more" id="fpDistMoreBtn">${gpsBtnLbl}</button>
        ${savedToast}
        ${isConfirmed ? `<button type="button" class="fp-dq-close" id="fpDistHideBtn" title="Hide bar">✕</button>` : ""}
      </div>
    `;

    bar.querySelectorAll("[data-fp-dist]").forEach(btn => {
      btn.addEventListener("click", () => {
        humanInteracted = true;
        const st = btn.getAttribute("data-fp-st") || "RJ";
        const dst = btn.getAttribute("data-fp-dist") || "Jaipur";
        applyDistrictEverywhere(st, dst, "quick_pill_tap");
      });
    });

    const moreBtn = document.getElementById("fpDistMoreBtn");
    if (moreBtn) {
      moreBtn.addEventListener("click", () => {
        humanInteracted = true;
        if (typeof window.openSheet === "function") {
          window.openSheet("geoSheet");
        } else {
          const trig = document.querySelector('[onclick*="openSheet(\'geoSheet\')"]');
          if (trig) trig.click();
        }
      });
    }

    const hideBtn = document.getElementById("fpDistHideBtn");
    if (hideBtn) {
      hideBtn.addEventListener("click", () => {
        sessionStorage.setItem("fp_dqbar_dismissed", "1");
        bar.style.display = "none";
      });
    }
  }

  // Watch ANY language toggle click or `<html lang="...">` / header text mutation so the District Bar always stays 100% synced!
  function attachLiveLanguageSyncWatchers() {
    // 1. Observe `<html lang>` attribute changes
    try {
      const htmlObs = new MutationObserver(() => {
        const nowHi = isHindiUI();
        if (nowHi !== lastRenderedLangIsHi) refreshDistrictQuickBarUI(false);
      });
      htmlObs.observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
    } catch (e) {}

    // 2. Observe header language badge (`🌐 EN` <-> `🌐 हिंदी`) text changes
    try {
      const hdr = document.querySelector("header, .topbar, .app-header, #appHeader");
      if (hdr) {
        const hdrObs = new MutationObserver(() => {
          const nowHi = isHindiUI();
          if (nowHi !== lastRenderedLangIsHi) refreshDistrictQuickBarUI(false);
        });
        hdrObs.observe(hdr, { subtree: true, childList: true, characterData: true });
      }
    } catch (e) {}

    // 3. Global click listener: after any language button/modal click, re-check active language
    document.addEventListener("click", (e) => {
      const el = e.target && e.target.closest ? e.target.closest("button, a, [onclick], li, div") : null;
      if (!el) return;
      const hint = `${el.id || ""} ${el.className || ""} ${el.getAttribute("onclick") || ""} ${(el.textContent || "").slice(0, 32)}`;
      if (/lang|भाषा|हिंदी|english|\bEN\b|\bHI\b|🌐/i.test(hint)) {
        if (window.__FP_BOOT_SETTLED__) {
          try { localStorage.setItem(USER_CHOSE_LANG_FLAG, "1"); } catch (err) {}
        }
        setTimeout(() => {
          const nowHi = isHindiUI();
          if (nowHi !== lastRenderedLangIsHi) refreshDistrictQuickBarUI(false);
        }, 60);
        setTimeout(() => {
          const nowHi = isHindiUI();
          if (nowHi !== lastRenderedLangIsHi) refreshDistrictQuickBarUI(false);
        }, 260);
      }
    }, true);
  }

  function applyUrlDistrictIfProvided() {
    if (!urlDist) return;
    const match = QUICK_DISTRICTS.find(d => d.en.toLowerCase() === urlDist.trim().toLowerCase());
    const st = (urlState || (match ? match.state : "RJ")).toUpperCase();
    const dst = match ? match.en : urlDist.trim();
    applyDistrictEverywhere(st, dst, "url_param");
  }

  document.addEventListener("change", (e) => {
    const t = e.target;
    if (!t || t.tagName !== "SELECT") return;
    const inGeo = t.closest && t.closest("#geoSheet");
    const oc = String(t.getAttribute("onchange") || "");
    if (inGeo || /DistrictChange|StateDropdown/i.test(oc + t.id)) {
      try { localStorage.setItem(DISTRICT_CONFIRMED_FLAG, "1"); } catch (err) {}
      setTimeout(() => refreshDistrictQuickBarUI(true), 120);
    }
  });

  // -------------------------------------------------------------------------
  // 6. Clean Analytics Interceptor + District Stamp + True `[XXs]` Exit Dwell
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

  function getStoredGasEndpoint() {
    if (lastAnalyticsUrl) return lastAnalyticsUrl;
    try {
      return localStorage.getItem("fp_gas_endpoint_v14") || "";
    } catch (e) { return ""; }
  }

  function sendDistrictConfirmedPing(st, dist, sourceTag) {
    const url = getStoredGasEndpoint();
    if (!url) return;
    const payload = Object.assign({}, lastBasePayload || {}, {
      uid: (lastBasePayload && lastBasePayload.uid) || localStorage.getItem("fp_uid") || localStorage.getItem("fp_device_id") || undefined,
      event: "district_selected",
      crop: (lastBasePayload && lastBasePayload.crop) || "mustard",
      card: `${dist} (${sourceTag})`,
      state: st,
      district: dist,
      lang: getLiveActiveLangCode()
    });
    try {
      origFetch(url, {
        method: "POST",
        mode: "no-cors",
        keepalive: true,
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload)
      });
    } catch (e) {}
  }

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

          const sig = `${evName}|${bodyObj.crop || ""}|${bodyObj.card || ""}|${bodyObj.query || ""}`;
          if (sig === lastEventSig && (now - lastEventMs < 2500)) {
            return Promise.resolve(new Response(JSON.stringify({ ok: true, deduped: true }), { status: 200 }));
          }
          lastEventSig = sig;
          lastEventMs = now;
          activeCardStartMs = now;

          // Stamp exact live UI language ('en' or 'hi') + confirmed District/State onto outgoing events
          bodyObj.lang = getLiveActiveLangCode();

          if (localStorage.getItem(DISTRICT_CONFIRMED_FLAG) === "1") {
            const savedSt = localStorage.getItem("fp_state");
            const savedDst = localStorage.getItem("fp_district");
            if (savedSt) bodyObj.state = savedSt;
            if (savedDst) bodyObj.district = savedDst;
          }

          init = Object.assign({}, init, { body: JSON.stringify(bodyObj) });
          lastBasePayload = Object.assign({}, bodyObj);
        }
      }
    } catch (e) {}
    return origFetch.apply(this, arguments);
  };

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

  // Boot Sequence
  function onBootReady() {
    enforceHindiAndCropLanding();
    applyUrlDistrictIfProvided();
    mountOrUpdateDistrictQuickBar();
    attachLiveLanguageSyncWatchers();
    setTimeout(() => {
      enforceHindiAndCropLanding();
      refreshDistrictQuickBarUI(false);
    }, 180);
    setTimeout(() => {
      enforceHindiAndCropLanding();
      refreshDistrictQuickBarUI(false);
    }, 550);
    setTimeout(() => {
      refreshDistrictQuickBarUI(false);
      window.__FP_BOOT_SETTLED__ = true;
    }, 1200);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", onBootReady);
  } else {
    onBootReady();
  }
})();
