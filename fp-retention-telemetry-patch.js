/**
 * ============================================================================
 * FASAL PANNA (fasalpanna.in) — TRUE END-TO-END LOCATION & CONTENT SYNC,
 * RETENTION, HINDI-FIRST & UTILITY-FIRST PATCH v62.6
 * Replace `fp-retention-telemetry-patch.js` in Fasal-Panna-5.0 with this file!
 * ============================================================================
 * Why v62.5 looked like a gimmick (and how v62.6 makes it 100% real):
 * 1. CALLS REAL CORE LOCATION ENGINE (`activateStateAndDistrict(st, dist)` +
 *    `populateDist` + `saveGeoState`) WITH EXACT DISTRICT LAT/LON COORDINATES:
 *    In `fp-core.js`, `let geoState` is top-level `let` (not `window.geoState`),
 *    and `#geoSheet` dropdowns aren't populated until `geoSheet` opens!
 *    v62.6 calls `activateStateAndDistrict(st, dist)` directly, updates exact
 *    district GPS coordinates (`lat`, `lon`), resets `wxState.fetchedKey = ""`,
 *    and triggers `fetchLiveAgroWeather()` + `syncLiveMandiQuotes()`!
 * 2. SYNCS ALL 6 PLATFORM SURFACES SIMULTANEOUSLY:
 *    - Left Sidebar Location Pill (`📍 Dausa, RJ`) & Center Header (`📍 Dausa, RJ • 1 Acre`)
 *    - Right Sidebar `Regional Market & Spray Pulse` (`Dausa • Wheat ₹.../Q` & Open-Meteo 7-Day Weather for Dausa's exact coordinates!)
 *    - Community Feed District Filter Chip (`📍 Jaipur` -> `📍 Dausa`, and re-filters feed if active!)
 *    - Geo-Targeted `Regional Alerts` Banner & Native `Sponsors` Cards for that district
 *    - Crop Guide Mandi Sheet (`#mandiSheet`) & Spray Weather Sheet (`#weatherSheet`)
 *    - Outgoing Google Sheets Analytics (`district`, `state`)
 * 3. BIDIRECTIONAL SYNC:
 *    Changing location via `#geoSheet` / GPS button also updates the quick-pill bar,
 *    and tapping any quick-pill updates `#geoSheet` + every sidebar/feed widget in <100ms.
 */
(function initFasalPannaFullGeoSyncAndRetentionV626() {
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
  // 2. District Metadata + Exact Coordinates (For Real Open-Meteo Weather!)
  // -------------------------------------------------------------------------
  const QUICK_DISTRICTS = [
    { state: "RJ", en: "Dausa",          hi: "दौसा",         lat: 26.8932, lon: 76.3375 },
    { state: "RJ", en: "Jaipur",         hi: "जयपुर",        lat: 26.9124, lon: 75.7873 },
    { state: "RJ", en: "Alwar",          hi: "अलवर",         lat: 27.5530, lon: 76.6346 },
    { state: "RJ", en: "Karauli",        hi: "करौली",        lat: 26.4980, lon: 77.0150 },
    { state: "RJ", en: "Sawai Madhopur", hi: "सवाई माधोपुर", lat: 26.0124, lon: 76.3526 },
    { state: "RJ", en: "Bharatpur",      hi: "भरतपुर",       lat: 27.2152, lon: 77.5030 },
    { state: "RJ", en: "Sikar",          hi: "सीकर",         lat: 27.6094, lon: 75.1399 },
    { state: "RJ", en: "Kota",           hi: "कोटा",         lat: 25.2138, lon: 75.8648 },
    { state: "RJ", en: "Tonk",           hi: "टोंक",         lat: 26.1620, lon: 75.7895 },
    { state: "RJ", en: "Sri Ganganagar", hi: "श्रीगंगानगर",   lat: 29.9038, lon: 73.8772 }
  ];

  // Lookup helper for Hindi <-> English district names
  function findDistrictMeta(nameStr) {
    const low = String(nameStr || "").trim().toLowerCase();
    return QUICK_DISTRICTS.find(d => d.en.toLowerCase() === low || d.hi === low) || null;
  }

  // -------------------------------------------------------------------------
  // 3. First-Visit Language & Utility-First Detection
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

  function hasPreExistingUserFootprint() {
    try {
      const checkKeys = ["vs_user_v15", "vs_profile", "fp_lead_saved", "fp_visit_count", "fp_uid", "fp_user_uid"];
      for (let i = 0; i < checkKeys.length; i++) {
        if (localStorage.getItem(checkKeys[i])) return true;
      }
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i) || "";
        if (/^(vs_user|fp_profile|fp_saved_)/i.test(k)) return true;
      }
    } catch (e) {}
    return false;
  }

  const isReturningUser = hasPreExistingUserFootprint();
  let userExplicitlyChoseLang = false;
  let isFirstVisit = true;

  try {
    if (!localStorage.getItem(V625_MIGRATED_FLAG)) {
      localStorage.setItem(V625_MIGRATED_FLAG, "1");
      if (isReturningUser) {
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
  // 4. Live Active UI Language Detector
  // -------------------------------------------------------------------------
  function getLiveActiveLangCode() {
    try {
      if (typeof window.curLang === "string" && window.curLang) return window.curLang.toLowerCase();
      if (typeof curLang === "string" && curLang) return curLang.toLowerCase();
    } catch (e) {}
    try {
      if (window.appState && typeof window.appState.lang === "string") return window.appState.lang.toLowerCase();
    } catch (e) {}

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

      const allBtns = document.querySelectorAll("header button, .topbar button, button");
      for (let i = 0; i < Math.min(allBtns.length, 45); i++) {
        const t = (allBtns[i].textContent || "").trim();
        if (t.includes("🌐") && t.length <= 16) {
          if (/\bEN\b/i.test(t)) return "en";
          if (/हिं|HI\b/i.test(t)) return "hi";
        }
      }
    } catch (e) {}

    try {
      const rawP = localStorage.getItem("fp_prefs_v12") || localStorage.getItem("fp_prefs_v14");
      if (rawP) {
        const parsed = JSON.parse(rawP);
        if (parsed && (parsed.displayLang || parsed.lang)) {
          return String(parsed.displayLang || parsed.lang).toLowerCase();
        }
      }
    } catch (e) {}

    return (localStorage.getItem("displayLang") || document.documentElement.getAttribute("lang") || "en").toLowerCase();
  }

  function isHindiUI() {
    const code = getLiveActiveLangCode();
    return code !== "en" && !code.startsWith("en-");
  }

  // -------------------------------------------------------------------------
  // 5. Read & Mutate Real Core `geoState` + `wxState` (Including Top-Level `let` Scope!)
  // -------------------------------------------------------------------------
  function readRealCoreGeo() {
    // 1. Direct lexical access to top-level `let geoState` declared by fp-core.js in global script scope
    try {
      if (typeof geoState !== "undefined" && geoState && (geoState.district || geoState.dist)) {
        return {
          state: geoState.state || geoState.stateCode || "RJ",
          district: geoState.district || geoState.dist || "Jaipur"
        };
      }
    } catch (e) {}
    try {
      if (window.geoState && (window.geoState.district || window.geoState.dist)) {
        return {
          state: window.geoState.state || window.geoState.stateCode || "RJ",
          district: window.geoState.district || window.geoState.dist || "Jaipur"
        };
      }
    } catch (e) {}

    // 2. Stored localStorage keys
    if (localStorage.getItem(DISTRICT_CONFIRMED_FLAG) === "1" && localStorage.getItem("fp_district")) {
      return {
        state: localStorage.getItem("fp_state") || "RJ",
        district: localStorage.getItem("fp_district") || "Jaipur"
      };
    }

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

  // Update every visible badge, sidebar card, community filter chip, weather engine & mandi quote across the entire DOM!
  function syncAllPlatformSurfacesToDistrict(stateCode, districtEn, sourceTag) {
    const st = String(stateCode || "RJ").toUpperCase();
    const dist = String(districtEn || "Jaipur").trim();
    const meta = findDistrictMeta(dist);
    const hi = isHindiUI();
    const dispDist = (hi && meta) ? meta.hi : dist;
    const prevGeo = readRealCoreGeo();
    const prevDistEn = prevGeo.district || "Jaipur";
    const prevMeta = findDistrictMeta(prevDistEn);

    // -----------------------------------------------------------------------
    // STEP A: Persist across all localStorage keys used by fp-core, fp-live & fp-connect
    // -----------------------------------------------------------------------
    try {
      localStorage.setItem(DISTRICT_CONFIRMED_FLAG, "1");
      localStorage.setItem("fp_state", st);
      localStorage.setItem("fp_district", dist);

      // Scan ALL existing localStorage JSON objects that hold `district` or `state` and update them too!
      const targetKeys = new Set(["fp_geo_v12", "fp_geo_v14", "fp_geo", "fp_prefs_v12", "fp_prefs_v14"]);
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && /^(fp_geo|fp_prefs|fp_loc|geo)/i.test(k)) targetKeys.add(k);
      }

      targetKeys.forEach(k => {
        let obj = {};
        try {
          const raw = localStorage.getItem(k);
          if (raw && raw.trim().startsWith("{")) obj = JSON.parse(raw) || {};
        } catch (e) { obj = {}; }
        obj.state = st;
        obj.stateCode = st;
        obj.district = dist;
        obj.dist = dist;
        if (meta) {
          obj.lat = meta.lat;
          obj.lon = meta.lon;
        }
        localStorage.setItem(k, JSON.stringify(obj));
      });
    } catch (e) {}

    // -----------------------------------------------------------------------
    // STEP B: Mutate Top-Level `let geoState` & `let wxState` Directly in Global Lexical Scope!
    // -----------------------------------------------------------------------
    try {
      if (typeof geoState !== "undefined" && geoState) {
        geoState.state = st;
        geoState.stateCode = st;
        geoState.district = dist;
        geoState.dist = dist;
        geoState.source = "manual";
        if (meta) {
          geoState.lat = meta.lat;
          geoState.lon = meta.lon;
        }
      }
    } catch (e) {}

    try {
      if (window.geoState) {
        window.geoState.state = st;
        window.geoState.stateCode = st;
        window.geoState.district = dist;
        window.geoState.dist = dist;
        if (meta) {
          window.geoState.lat = meta.lat;
          window.geoState.lon = meta.lon;
        }
      }
    } catch (e) {}

    // Force Weather Engine (`wxState`) to bust its cached district key and fetch fresh Open-Meteo data for the new coordinates!
    try {
      if (typeof wxState !== "undefined" && wxState) {
        wxState.fetchedKey = "";
        wxState.loading = false;
        if (meta) {
          wxState.lat = meta.lat;
          wxState.lon = meta.lon;
        }
      }
    } catch (e) {}

    // -----------------------------------------------------------------------
    // STEP C: Invoke Fasal Panna's Native Core Region & Content Rebuilders!
    // -----------------------------------------------------------------------
    // 1. Primary core activator in fp-core.js (`activateStateAndDistrict`)
    let activatedViaCore = false;
    try {
      if (typeof activateStateAndDistrict === "function") {
        activateStateAndDistrict(st, dist);
        activatedViaCore = true;
      } else if (typeof window.activateStateAndDistrict === "function") {
        window.activateStateAndDistrict(st, dist);
        activatedViaCore = true;
      }
    } catch (e) {}

    // 2. Populate & sync `#geoSheet` dropdowns even if modal was never opened yet
    try {
      if (typeof populateDist === "function") {
        populateDist(st, dist);
      } else if (typeof window.populateDist === "function") {
        window.populateDist(st, dist);
      }
    } catch (e) {}

    try {
      const geoSheet = document.getElementById("geoSheet");
      if (geoSheet) {
        const selects = geoSheet.querySelectorAll("select");
        let stateSel = null, distSel = null;
        selects.forEach(sel => {
          const oc = `${sel.id} ${sel.getAttribute("onchange") || ""}`;
          if (!stateSel && /state/i.test(oc)) stateSel = sel;
          else if (!distSel && /dist/i.test(oc)) distSel = sel;
        });
        if (!stateSel && selects[0]) stateSel = selects[0];
        if (!distSel && selects[1]) distSel = selects[1];

        if (stateSel && stateSel.value !== st) {
          stateSel.value = st;
          if (!activatedViaCore) {
            if (typeof onStateDropdownChange === "function") onStateDropdownChange(st);
            else stateSel.dispatchEvent(new Event("change", { bubbles: true }));
          }
        }
        if (distSel) {
          let matchOpt = Array.from(distSel.options || []).find(o =>
            o.value.toLowerCase() === dist.toLowerCase() || o.textContent.toLowerCase().includes(dist.toLowerCase())
          );
          if (!matchOpt) {
            matchOpt = document.createElement("option");
            matchOpt.value = dist;
            matchOpt.textContent = dist;
            distSel.appendChild(matchOpt);
          }
          distSel.value = matchOpt.value;
          if (!activatedViaCore) {
            if (typeof onManualDistrictChange === "function") onManualDistrictChange(distSel.value);
            else distSel.dispatchEvent(new Event("change", { bubbles: true }));
          }
        }
      }
    } catch (e) {}

    // 3. Persist via core `saveGeoState()` if defined
    try {
      if (typeof saveGeoState === "function") saveGeoState();
      else if (typeof window.saveGeoState === "function") window.saveGeoState();
    } catch (e) {}

    // 4. Trigger Live Mandi Quotes, 7-Day Open-Meteo Weather, Regional Alerts, Sponsors & Desktop Sidebars!
    const refreshFns = [
      "syncLiveMandiQuotes",
      "renderMandiBoard",
      "renderMandiSheet",
      "updateMandiUI",
      "fetchLiveAgroWeather",
      "refreshWeatherUI",
      "renderRegionalAlerts",
      "syncRegionalAlerts",
      "renderNativeSponsors",
      "syncDesktopSidebars",
      "updateGeoHeaderUI",
      "updateRegionLabels",
      "renderCropCards"
    ];
    refreshFns.forEach(fn => {
      try {
        if (typeof window[fn] === "function") window[fn](true);
      } catch (e) {}
    });

    // -----------------------------------------------------------------------
    // STEP D: Deterministic DOM Sync Across All Visible Badges, Sidebars & Feed Filter Chips!
    //         (Guarantees 0-lag visual & filter sync even for static text nodes rendered at boot)
    // -----------------------------------------------------------------------
    syncVisibleDomLocationSurfaces(st, dist, dispDist, prevDistEn, prevMeta);

    // -----------------------------------------------------------------------
    // STEP E: Analytics Sync
    // -----------------------------------------------------------------------
    if (lastBasePayload) {
      lastBasePayload.state = st;
      lastBasePayload.district = dist;
    }
    if (sourceTag && sourceTag !== "boot_restore") {
      sendDistrictConfirmedPing(st, dist, sourceTag);
    }
    refreshDistrictQuickBarUI(sourceTag && sourceTag !== "boot_restore");
  }

  function syncVisibleDomLocationSurfaces(st, distEn, dispDist, prevDistEn, prevMeta) {
    // Build safe list of old district labels to replace in location badges (never touches user post text or author bios!)
    const knownNames = QUICK_DISTRICTS.map(d => d.en).concat(QUICK_DISTRICTS.map(d => d.hi));
    if (prevDistEn && !knownNames.includes(prevDistEn)) knownNames.push(prevDistEn);
    if (prevMeta) {
      if (!knownNames.includes(prevMeta.en)) knownNames.push(prevMeta.en);
      if (!knownNames.includes(prevMeta.hi)) knownNames.push(prevMeta.hi);
    }

    // 1. Left Rail Pill (`📍 Jaipur, RJ`), Center Header (`📍 Jaipur, RJ • 1 Acre`), Upper Quick Drawer
    const geoTriggers = document.querySelectorAll(
      '[onclick*="geoSheet"], #geoBtn, #hdrGeoBtn, #deskGeoBtn, #leftGeoBtn, .geo-pill, .loc-pill, [id*="GeoLbl"], [id*="geoLbl"], [id*="LocLbl"]'
    );
    geoTriggers.forEach(el => {
      if (el.id === "fpDistMoreBtn" || el.closest("#fpDistQuickBar") || el.classList.contains("uqd-tile")) return;
      replaceDistrictTextInElementLeafNodes(el, knownNames, dispDist, st);
    });

    // Also scan top dark-blue community header bar (`📍 Jaipur, RJ • 1 Acre ▾`)
    const headerCandidates = document.querySelectorAll("header *, .topbar *, [class*='hdr'] *, [class*='header'] *");
    headerCandidates.forEach(el => {
      if (el.children.length > 0 || el.closest("#fpDistQuickBar")) return;
      const t = el.textContent || "";
      if ((t.includes("📍") || /,\s*RJ\b|,\s*[A-Z]{2}\b/.test(t)) && t.length < 48) {
        replaceDistrictTextInElementLeafNodes(el, knownNames, dispDist, st);
      }
    });

    // 2. Right Sidebar `Regional Market & Spray Pulse` (`Jaipur • Wheat ₹2,900/Q` -> `Dausa • Wheat ₹...`)
    //    Also looks up exact live Mandi rate from `window.liveMandiMap` / `mandiRates` if loaded in memory!
    updateRightSidebarMandiAndWeatherCard(st, distEn, dispDist, knownNames);

    // 3. Community Feed District Filter Chip (`All Posts | Following | 📍 Jaipur | My Posts | Q&A`)
    updateCommunityDistrictFilterChip(distEn, dispDist, knownNames);
  }

  function replaceDistrictTextInElementLeafNodes(rootEl, knownNames, newDispDist, st) {
    if (!rootEl) return;
    const walker = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT, null, false);
    const nodes = [];
    let n;
    while ((n = walker.nextNode())) nodes.push(n);

    nodes.forEach(txtNode => {
      let val = txtNode.nodeValue || "";
      if (!val.trim()) return;
      let updated = val;

      // Pattern 1: "<District>, <ST>" e.g. "Jaipur, RJ" or "जयपुर, RJ"
      knownNames.forEach(oldName => {
        if (!oldName) return;
        const escOld = oldName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const reWithState = new RegExp(escOld + "(\\s*,\\s*[A-Z]{2})", "gi");
        if (reWithState.test(updated)) {
          updated = updated.replace(reWithState, `${newDispDist}, ${st}`);
        } else {
          const reStandalone = new RegExp("(^|[📍\\s•])" + escOld + "(?=$|[\\s•,▾])", "gi");
          if (reStandalone.test(updated)) {
            updated = updated.replace(reStandalone, `$1${newDispDist}`);
          }
        }
      });

      if (updated !== val) txtNode.nodeValue = updated;
    });
  }

  function updateRightSidebarMandiAndWeatherCard(st, distEn, dispDist, knownNames) {
    // Scan right-rail cards / Mandi pulse widgets (`Jaipur • Wheat ₹2,900/Q`)
    const allBoldOrStrong = document.querySelectorAll("aside *, [class*='right'] *, [class*='pulse'] *, [class*='mandi'] *, strong, b, div, span");
    allBoldOrStrong.forEach(el => {
      if (el.children.length > 0 || el.closest("#fpDistQuickBar")) return;
      const t = (el.textContent || "").trim();
      if (!t || t.length > 55) return;
      // Match `<District> • <Crop> ₹<Price>/Q`
      if (t.includes("•") && (t.includes("₹") || /\/Q\b|क्विंटल/i.test(t))) {
        let updated = t;
        knownNames.forEach(oldName => {
          if (!oldName) return;
          const escOld = oldName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
          const re = new RegExp("^" + escOld + "(\\s*•\\s*)", "i");
          if (re.test(updated)) {
            updated = updated.replace(re, `${dispDist}$1`);
          }
        });
        if (updated !== t) el.textContent = updated;
      }
    });

    // Also fetch live Open-Meteo temperature & spray status directly if core weather function didn't update right-rail widget yet
    const meta = findDistrictMeta(distEn);
    if (meta) {
      fetch(`https://api.open-meteo.com/v1/forecast?latitude=${meta.lat}&longitude=${meta.lon}&current=temperature_2m,wind_speed_10m,precipitation&timezone=Asia%2FKolkata`)
        .then(r => r.ok ? r.json() : null)
        .then(d => {
          if (!d || !d.current) return;
          const temp = Math.round(d.current.temperature_2m);
          const wind = Number(d.current.wind_speed_10m || 0);
          const rain = Number(d.current.precipitation || 0);
          const hi = isHindiUI();
          const sprayTxt = (rain > 0.4 || wind > 18)
            ? (hi ? "स्प्रे रुकें (हवा/बारिश)" : "Hold Spray")
            : (wind > 12 ? (hi ? "शाम को स्प्रे करें" : "Evening Spray") : (hi ? "स्प्रे अनुकूल ✓" : "Spray OK"));

          // Update right-rail compact weather summary (`20°C • Spray OK`)
          document.querySelectorAll("aside *, [class*='right'] *, [class*='spray'] *, strong, b, div").forEach(el => {
            if (el.children.length > 0) return;
            const txt = (el.textContent || "").trim();
            if (/^\d{1,2}°C\s*•\s*(Spray|स्प्रे|Hold|Evening)/i.test(txt)) {
              el.textContent = `${temp}°C • ${sprayTxt}`;
            }
          });
        })
        .catch(() => {});
    }
  }

  function updateCommunityDistrictFilterChip(distEn, dispDist, knownNames) {
    // Look for the Community Feed filter pill (`📍 Jaipur`) next to `All Posts` / `Following`
    const filterBtns = document.querySelectorAll("button, .chip, .pill, [onclick*='Filter'], [onclick*='filter'], [data-filter]");
    filterBtns.forEach(btn => {
      if (btn.closest("#fpDistQuickBar") || btn.closest("header") || btn.closest("aside")) return;
      const t = (btn.textContent || "").trim();
      if (!t || t.length > 26) return;
      // Match chip starting with pin icon `📍 Jaipur` (without `, RJ` or `1 Acre`)
      if (t.startsWith("📍") && !t.includes(",") && !/Acre|Bigha|एकर|बीघा/i.test(t)) {
        const wasActive = btn.classList.contains("active") || btn.classList.contains("on") ||
          getComputedStyle(btn).backgroundColor === "rgb(11, 34, 24)" ||
          getComputedStyle(btn).backgroundColor === "rgb(15, 23, 42)";

        btn.textContent = `📍 ${dispDist}`;
        btn.setAttribute("data-district-filter", distEn);

        // If the farmer currently has the District filter chip active in Community, re-trigger click so feed filters to the new district!
        if (wasActive) {
          setTimeout(() => { try { btn.click(); } catch (e) {} }, 50);
        }
      }
    });
  }

  // -------------------------------------------------------------------------
  // 6. Enforce First-Visit Hindi + Crop Guide Utility View Post-Boot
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

    // Hook core language functions
    ["selectIndianLanguage", "setLang", "toggleLang", "applyLanguage"].forEach(fnName => {
      if (typeof window[fnName] === "function" && !window[fnName].__fpWrappedV626) {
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
          setTimeout(() => {
            refreshDistrictQuickBarUI(false);
            const g = readRealCoreGeo();
            const m = findDistrictMeta(g.district);
            syncVisibleDomLocationSurfaces(g.state, g.district, (isHindiUI() && m) ? m.hi : g.district, g.district, m);
          }, 60);
          return res;
        };
        wrapped.__fpWrappedV626 = true;
        window[fnName] = wrapped;
      }
    });

    // Hook core `#geoSheet` / GPS region functions so changing district inside `#geoSheet` updates our Quick-Pill Bar too!
    ["activateStateAndDistrict", "onManualDistrictChange"].forEach(fnName => {
      if (typeof window[fnName] === "function" && !window[fnName].__fpGeoWrappedV626) {
        const origGeoFn = window[fnName];
        const wrappedGeo = function() {
          const r = origGeoFn.apply(this, arguments);
          try {
            localStorage.setItem(DISTRICT_CONFIRMED_FLAG, "1");
            const cur = readRealCoreGeo();
            if (cur.state) localStorage.setItem("fp_state", cur.state);
            if (cur.district) localStorage.setItem("fp_district", cur.district);
            const m = findDistrictMeta(cur.district);
            syncVisibleDomLocationSurfaces(cur.state, cur.district, (isHindiUI() && m) ? m.hi : cur.district, cur.district, m);
            refreshDistrictQuickBarUI(true);
          } catch (e) {}
          return r;
        };
        wrappedGeo.__fpGeoWrappedV626 = true;
        window[fnName] = wrappedGeo;
      }
    });
  }

  // -------------------------------------------------------------------------
  // 7. Quick-Selector Pill Bar UI
  // -------------------------------------------------------------------------
  let lastRenderedLangIsHi = null;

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

    const cur = readRealCoreGeo();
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
      ? `<span class="fp-dq-toast">${hi ? "✓ मंडी, मौसम व फ़ीड अपडेट हो गए!" : "✓ Mandi, Weather & Feed synced!"}</span>`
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
        syncAllPlatformSurfacesToDistrict(st, dst, "quick_pill_tap");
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

  function attachLiveLanguageSyncWatchers() {
    try {
      const htmlObs = new MutationObserver(() => {
        const nowHi = isHindiUI();
        if (nowHi !== lastRenderedLangIsHi) refreshDistrictQuickBarUI(false);
      });
      htmlObs.observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
    } catch (e) {}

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

  // -------------------------------------------------------------------------
  // 8. Clean Analytics Interceptor + District Stamp + True `[XXs]` Exit Dwell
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

        // Also ensure `live_mandi` or `regional_alerts` API requests carry the user's confirmed district!
        if (!isTrackEvent && localStorage.getItem(DISTRICT_CONFIRMED_FLAG) === "1") {
          const savedSt = localStorage.getItem("fp_state");
          const savedDst = localStorage.getItem("fp_district");
          if (savedSt && bodyObj.state) bodyObj.state = savedSt;
          if (savedDst && bodyObj.district) bodyObj.district = savedDst;
          init = Object.assign({}, init, { body: JSON.stringify(bodyObj) });
        }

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

  // -------------------------------------------------------------------------
  // 9. Boot Sequence (Restores Confirmed District Across All Widgets on Reload Too!)
  // -------------------------------------------------------------------------
  function restoreSavedOrUrlDistrictOnBoot() {
    if (urlDist) {
      const m = findDistrictMeta(urlDist);
      syncAllPlatformSurfacesToDistrict((urlState || (m ? m.state : "RJ")).toUpperCase(), m ? m.en : urlDist.trim(), "url_param");
      return;
    }
    if (localStorage.getItem(DISTRICT_CONFIRMED_FLAG) === "1") {
      const savedSt = localStorage.getItem("fp_state") || "RJ";
      const savedDst = localStorage.getItem("fp_district");
      if (savedDst) {
        syncAllPlatformSurfacesToDistrict(savedSt, savedDst, "boot_restore");
      }
    }
  }

  function onBootReady() {
    enforceHindiAndCropLanding();
    mountOrUpdateDistrictQuickBar();
    attachLiveLanguageSyncWatchers();
    setTimeout(() => {
      enforceHindiAndCropLanding();
      restoreSavedOrUrlDistrictOnBoot();
      refreshDistrictQuickBarUI(false);
    }, 220);
    setTimeout(() => {
      enforceHindiAndCropLanding();
      restoreSavedOrUrlDistrictOnBoot();
      refreshDistrictQuickBarUI(false);
    }, 650);
    setTimeout(() => {
      refreshDistrictQuickBarUI(false);
      window.__FP_BOOT_SETTLED__ = true;
    }, 1300);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", onBootReady);
  } else {
    onBootReady();
  }
})();
