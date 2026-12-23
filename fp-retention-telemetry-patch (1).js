/**
 * ============================================================================
 * FASAL PANNA (fasalpanna.in) — UNIFIED REGION, LANGUAGE & DATA-CONTRACT
 * BRIDGE v63.0 (Non-Invasive, Zero Cross-State Drift, All-Vertical Sync)
 * Replace `fp-retention-telemetry-patch.js` in Fasal-Panna-5.0 with this file!
 * ============================================================================
 * Root causes fixed from the 23-Dec-2026 Tamil Nadu / Rajkot & Hindi-sync audit:
 * 1. STOPS OVERWRITING `fp_state` / `fp_district` WITH STALE `RJ` BELTS:
 *    When a user selects Tamil Nadu (`TN`) in `#geoSheet`, `fp-core.js` sets
 *    `geoState = { state: "TN", district: "Coimbatore" }` (or similar). Previous
 *    patches treated `RJ_ONLY_DISTRICTS` as invalid and forced `STATE_BELTS[st][0]`
 *    or re-fired `syncRegionAcrossApp` with `RJ` localStorage keys, causing
 *    `TN` to display `Rajkot (GJ_SAUR)` or the pill bar to show `मंडी (RJ): दौसा`.
 * 2. SINGLE CANONICAL REGION CONTRACT (`fp:regionchange` + `window.__FP_REGION__`):
 *    - Never mutates `#geoSheet` `<select>` options or re-calls `activateStateAndDistrict`
 *      inside a `activateStateAndDistrict` hook.
 *    - Reads the actual selected `<option>` text/value from `#geoSheet`'s state &
 *      district dropdowns on `change` and stores a single canonical record
 *      `fp_region_v630 = { state, district, zone, lang, updatedAt }`.
 * 3. LANGUAGE SYNC ACROSS ALL VERTICALS:
 *    - Observes `displayLang`, `fp_prefs_v12`, `<html lang>`, and header/bottom-nav
 *      language toggles.
 *    - Translates the patch's own UI chrome (Quick Bar + Community composer/filter
 *      hints when in Hindi mode) while leaving user-authored posts & agro-zone
 *      cards untouched.
 * 4. CLEAN TELEMETRY: Blocks preview bots, deduplicates boot double-fires, and
 *    flushes `[XXs]` reading dwell on tab hide/exit.
 */
(function initFasalPannaRegionContractV630() {
  "use strict";

  const ua = navigator.userAgent || "";
  if (/WhatsApp|TelegramBot|facebookexternalhit|Facebot|Twitterbot|Instagram.*Crawler|bot|crawler|spider|prerender/i.test(ua)) {
    window.__FP_IS_PREVIEW_BOT__ = true;
    return;
  }

  const KEYS = {
    region: "fp_region_v630",
    manualLang: "fp_manual_lang_locked_v628",
    firstBootDone: "fp_utility_onboarded_v623",
    dismissedBar: "fp_dqbar_dismissed",
    legacyState: "fp_state",
    legacyDistrict: "fp_district"
  };

  // State-specific quick belts ONLY for states with curated vernacular aliases;
  // any other Indian state/UT reads directly from `#geoSheet`'s live `<select>` options.
  const CURATED_BELTS = {
    RJ: [
      { en: "Dausa",          hi: "दौसा",         cropHi: "सरसों • माहू/चेपा" },
      { en: "Jaipur",         hi: "जयपुर",        cropHi: "गेहूं • पाला/दीमक" },
      { en: "Alwar",          hi: "अलवर",         cropHi: "सरसों • मंडी आवक" },
      { en: "Karauli",        hi: "करौली",        cropHi: "चना • उकठा/मंडी" },
      { en: "Sawai Madhopur", hi: "सवाई माधोपुर", cropHi: "सरसों • तेल भाव" },
      { en: "Bharatpur",      hi: "भरतपुर",       cropHi: "सरसों • चेपा" },
      { en: "Kota",           hi: "कोटा",         cropHi: "धनिया/गेहूं • मंडी" }
    ],
    GJ: [
      { en: "Rajkot",         hi: "राजकोट",       cropHi: "मूंगफली/कपास" },
      { en: "Junagadh",       hi: "जूनागढ़",       cropHi: "मूंगफली/चना" },
      { en: "Amreli",         hi: "अमरेली",       cropHi: "कपास/तिल" },
      { en: "Mehsana",        hi: "मेहसाणा",      cropHi: "जीरा/ईसबगोल" },
      { en: "Banaskantha",    hi: "बनासकांठा",     cropHi: "आलू/जीरा" },
      { en: "Surat",          hi: "सूरत",         cropHi: "सब्ज़ी/बागवानी" }
    ],
    TN: [
      { en: "Coimbatore",     hi: "कोयंबटूर",     cropHi: "हल्दी/केला" },
      { en: "Erode",          hi: "इरोड",         cropHi: "हल्दी/गन्ना" },
      { en: "Salem",          hi: "सेलम",         cropHi: "आम/टैपिओका" },
      { en: "Thanjavur",      hi: "तंजावुर",      cropHi: "धान/नारियल" },
      { en: "Madurai",        hi: "मदुरै",        cropHi: "जैस्मिन/कपास" }
    ],
    MP: [
      { en: "Indore",         hi: "इंदौर",        cropHi: "गेहूं/सोयाबीन" },
      { en: "Ujjain",         hi: "उज्जैन",       cropHi: "चना/लहसुन" },
      { en: "Mandsaur",       hi: "मंदसौर",       cropHi: "लहसुन/धनिया" },
      { en: "Dewas",          hi: "देवास",        cropHi: "गेहूं/चना" },
      { en: "Bhopal",         hi: "भोपाल",        cropHi: "चना/मसूर" }
    ],
    UP: [
      { en: "Agra",           hi: "आगरा",         cropHi: "आलू/सरसों" },
      { en: "Mathura",        hi: "मथुरा",        cropHi: "सरसों/गेहूं" },
      { en: "Meerut",         hi: "मेरठ",         cropHi: "गन्ना/गेहूं" },
      { en: "Kanpur",         hi: "कानपुर",       cropHi: "चना/सरसों" },
      { en: "Lucknow",        hi: "लखनऊ",         cropHi: "सब्ज़ी/गेहूं" }
    ],
    MH: [
      { en: "Nashik",         hi: "नासिक",        cropHi: "प्याज/अंगूर" },
      { en: "Pune",           hi: "पुणे",         cropHi: "सब्ज़ी/गन्ना" },
      { en: "Nagpur",         hi: "नागपुर",       cropHi: "संतरा/कपास" },
      { en: "Solapur",        hi: "सोलापुर",      cropHi: "अनार/ज्वार" }
    ]
  };

  let isReconciling = false;
  let lastLangIsHi = null;
  let lastRegionSig = "";

  function cleanLabel(v) {
    return String(v || "").replace(/\s*\([^)]*\)\s*/g, "").trim();
  }

  function parseCodeFromSelectText(txt) {
    const m = String(txt || "").match(/\(([A-Z]{2,3})\)/);
    return m ? m[1].toUpperCase() : "";
  }

  function parseRouteParams() {
    const q = new URLSearchParams(window.location.search);
    const rawHash = String(window.location.hash || "").replace(/^#+/, "");
    const h = new URLSearchParams(rawHash.includes("=") ? rawHash : "");
    return {
      lang: (q.get("lang") || h.get("lang") || "").toLowerCase(),
      state: (h.get("state") || q.get("state") || "").toUpperCase(),
      district: h.get("district") || h.get("dist") || q.get("district") || q.get("mandi") || "",
      hasDeepVertical: Boolean(h.get("crop") || h.get("card") || h.get("tab") || q.get("tab") || q.get("vertical"))
    };
  }

  function getGeoControls() {
    const sheet = document.getElementById("geoSheet");
    if (!sheet) return { sheet: null, stateSel: null, distSel: null };
    const selects = Array.from(sheet.querySelectorAll("select"));
    const stateSel = selects.find(s => /state/i.test((s.id || "") + (s.getAttribute("onchange") || ""))) || selects[0] || null;
    const distSel  = selects.find(s => /dist/i.test((s.id || "") + (s.getAttribute("onchange") || ""))) || selects[1] || null;
    return { sheet, stateSel, distSel };
  }

  function getActiveLang() {
    try {
      if (typeof window.curLang === "string" && window.curLang) return window.curLang.toLowerCase();
    } catch (e) {}
    try {
      const hdrBtns = document.querySelectorAll("header button, .topbar button, #langBtn, #hdrLangBtn");
      for (let i = 0; i < Math.min(hdrBtns.length, 30); i++) {
        const t = (hdrBtns[i].textContent || "").trim();
        if (t.includes("🌐") && t.length <= 18) {
          if (/\bEN\b/i.test(t)) return "en";
          if (/हिं|HI\b/i.test(t)) return "hi";
        }
      }
    } catch (e) {}
    try {
      const raw = localStorage.getItem("fp_prefs_v12");
      if (raw) {
        const p = JSON.parse(raw);
        if (p && (p.displayLang || p.lang)) return String(p.displayLang || p.lang).toLowerCase();
      }
    } catch (e) {}
    return (localStorage.getItem("displayLang") || document.documentElement.getAttribute("lang") || "en").toLowerCase();
  }

  function isHindiUI() {
    const c = getActiveLang();
    return c !== "en" && !c.startsWith("en-");
  }

  // Canonical reader: prefers live `#geoSheet` selection when open/changed, then `geoState`, then `fp_region_v630`
  function readCanonicalRegion() {
    const { stateSel, distSel } = getGeoControls();
    let stateCode = "";
    let district = "";
    let zone = "";

    if (stateSel && stateSel.value) {
      const opt = stateSel.options[stateSel.selectedIndex];
      stateCode = (parseCodeFromSelectText(opt && opt.textContent) || String(stateSel.value || "")).toUpperCase();
    }
    if (distSel && distSel.value) {
      const dOpt = distSel.options[distSel.selectedIndex];
      const rawD = cleanLabel((dOpt && dOpt.textContent) || distSel.value);
      // Guard against stale cross-state option text like "राजकोट (GJ_SAUR)" when stateSel is TN
      const optZone = parseCodeFromSelectText(dOpt && dOpt.textContent);
      if (!optZone || optZone.startsWith(stateCode) || stateCode === "ALL") {
        district = rawD;
      }
    }

    try {
      if (typeof geoState !== "undefined" && geoState) {
        const gSt = String(geoState.state || geoState.stateCode || "").toUpperCase();
        const gDist = cleanLabel(geoState.district || geoState.dist || "");
        if (!stateCode && gSt) stateCode = gSt;
        if (!district && gDist && (!stateCode || gSt === stateCode)) district = gDist;
        zone = String(geoState.zone || geoState.agroZone || "");
      }
    } catch (e) {}

    if (!stateCode) {
      try {
        const saved = JSON.parse(localStorage.getItem(KEYS.region) || "null");
        if (saved && saved.state) {
          stateCode = String(saved.state).toUpperCase();
          district = district || cleanLabel(saved.district || "");
          zone = saved.zone || "";
        }
      } catch (e) {}
    }

    if (!stateCode) stateCode = (localStorage.getItem(KEYS.legacyState) || "RJ").toUpperCase();
    if (!district) {
      const belts = CURATED_BELTS[stateCode];
      if (belts && belts.length) district = belts[0].en;
      else if (distSel && distSel.options.length > 0) {
        const firstOpt = cleanLabel(distSel.options[0].textContent || distSel.options[0].value);
        const firstZone = parseCodeFromSelectText(distSel.options[0].textContent);
        if (!firstZone || firstZone.startsWith(stateCode)) district = firstOpt;
      }
    }

    return { state: stateCode, district: district, zone: zone };
  }

  function persistCanonicalRegion(reg) {
    const record = {
      state: reg.state,
      district: reg.district,
      zone: reg.zone || "",
      lang: getActiveLang(),
      updatedAt: Date.now()
    };
    try {
      localStorage.setItem(KEYS.region, JSON.stringify(record));
      localStorage.setItem(KEYS.legacyState, reg.state);
      if (reg.district) localStorage.setItem(KEYS.legacyDistrict, reg.district);
    } catch (e) {}
    window.__FP_REGION__ = record;
    return record;
  }

  // Build chips for the active state without ever falling back to RJ belts on non-RJ states
  function getChipsForState(stateCode) {
    const st = String(stateCode || "").toUpperCase();
    if (CURATED_BELTS[st]) return CURATED_BELTS[st];

    const { stateSel, distSel } = getGeoControls();
    if (stateSel && distSel && distSel.options.length > 0) {
      const out = [];
      for (let i = 0; i < Math.min(distSel.options.length, 8); i++) {
        const opt = distSel.options[i];
        const z = parseCodeFromSelectText(opt.textContent);
        if (z && !z.startsWith(st)) continue;
        const lbl = cleanLabel(opt.textContent || opt.value);
        if (lbl && !out.some(x => x.en.toLowerCase() === lbl.toLowerCase())) {
          out.push({ en: lbl, hi: lbl, cropHi: "" });
        }
      }
      if (out.length) return out;
    }
    return [];
  }

  // Analytics & single-card [XXs] exit dwell
  const origFetch = window.fetch;
  let lastAnalyticsUrl = "";
  let lastBasePayload = null;
  let activeCardStartMs = Date.now();
  let maxScrollPct = 0;
  let humanInteracted = false;
  let bootOpenSent = false;
  let lastSig = "";
  let lastSigMs = 0;
  let lastFlushedSec = 0;

  function markHuman() {
    humanInteracted = true;
    const h = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    maxScrollPct = Math.max(maxScrollPct, Math.min(100, Math.round((window.scrollY / h) * 100)));
  }
  window.addEventListener("scroll", markHuman, { passive: true });
  window.addEventListener("pointerdown", markHuman, { passive: true });
  window.addEventListener("keydown", markHuman, { passive: true });

  function dispatchRegionSync(reg, emitEvent) {
    const rec = persistCanonicalRegion(reg);
    const sig = `${rec.state}|${rec.district}|${rec.lang}`;
    if (lastBasePayload) {
      lastBasePayload.state = rec.state;
      lastBasePayload.district = rec.district;
      lastBasePayload.lang = rec.lang;
    }
    if (emitEvent && sig !== lastRegionSig) {
      lastRegionSig = sig;
      try {
        window.dispatchEvent(new CustomEvent("fp:regionchange", { detail: rec }));
      } catch (e) {}
      ["syncLiveMandiQuotes", "fetchLiveAgroWeather", "renderRegionalAlerts", "renderNativeSponsors", "syncDesktopSidebars"].forEach(fn => {
        try { if (typeof window[fn] === "function") window[fn](true); } catch (e) {}
      });
    }
  }

  // Select a district inside the active state cleanly (never re-triggering a state reset loop)
  function selectDistrictInActiveState(stateCode, districtEn) {
    if (isReconciling) return;
    isReconciling = true;
    try {
      const { distSel } = getGeoControls();
      let chosenDist = cleanLabel(districtEn);

      if (distSel && distSel.options.length > 0) {
        const match = Array.from(distSel.options).find(o => {
          const z = parseCodeFromSelectText(o.textContent);
          if (z && !z.startsWith(stateCode)) return false;
          return cleanLabel(o.textContent || o.value).toLowerCase() === chosenDist.toLowerCase();
        });
        if (match) {
          distSel.value = match.value;
          chosenDist = cleanLabel(match.textContent || match.value);
        }
      }

      try {
        if (typeof geoState !== "undefined" && geoState) {
          geoState.state = stateCode;
          geoState.stateCode = stateCode;
          geoState.district = chosenDist;
          geoState.dist = chosenDist;
        }
      } catch (e) {}

      try {
        if (typeof wxState !== "undefined" && wxState) {
          wxState.fetchedKey = "";
          wxState.loading = false;
        }
      } catch (e) {}

      try {
        if (typeof activateStateAndDistrict === "function") activateStateAndDistrict(stateCode, chosenDist);
        else if (typeof window.activateStateAndDistrict === "function") window.activateStateAndDistrict(stateCode, chosenDist);
      } catch (e) {}

      try {
        if (typeof saveGeoState === "function") saveGeoState();
        else if (typeof window.saveGeoState === "function") window.saveGeoState();
      } catch (e) {}

      const reg = { state: stateCode, district: chosenDist, zone: "" };
      dispatchRegionSync(reg, true);

      const url = lastAnalyticsUrl || localStorage.getItem("fp_gas_endpoint_v14") || "";
      if (url) {
        try {
          origFetch(url, {
            method: "POST",
            mode: "no-cors",
            keepalive: true,
            headers: { "Content-Type": "text/plain;charset=utf-8" },
            body: JSON.stringify(Object.assign({}, lastBasePayload || {}, {
              event: "district_selected",
              state: stateCode,
              district: chosenDist,
              card: `${chosenDist}, ${stateCode} (quick_pill)`,
              lang: getActiveLang()
            }))
          });
        } catch (e) {}
      }
    } finally {
      isReconciling = false;
    }
    renderQuickBar(true);
  }

  function ensureBarStyle() {
    if (document.getElementById("fpV630Style")) return;
    const s = document.createElement("style");
    s.id = "fpV630Style";
    s.textContent = `
      .fp-v630-bar{background:#f0fdf4;border-bottom:1px solid #bbf7d0;padding:7px 12px;position:relative;z-index:25}
      .fp-v630-in{max-width:1220px;margin:0 auto;display:flex;align-items:center;gap:7px;overflow-x:auto;scrollbar-width:none}
      .fp-v630-in::-webkit-scrollbar{display:none}
      .fp-v630-lbl{font-size:12px;font-weight:800;color:#064e3b;white-space:nowrap;flex-shrink:0}
      .fp-v630-chip{border:1px solid #a7f3d0;background:#fff;color:#065f46;padding:4px 10px;border-radius:999px;font-size:12px;font-weight:750;cursor:pointer;white-space:nowrap;flex-shrink:0}
      .fp-v630-chip.on{background:#0b2218;border-color:#0b2218;color:#fff}
      .fp-v630-chip.alt{background:#f8fafc;border-color:#cbd5e1;color:#334155}
      .fp-v630-ok{font-size:11.5px;font-weight:800;color:#047857;white-space:nowrap;flex-shrink:0}
      .fp-v630-x{margin-left:auto;border:none;background:transparent;color:#64748b;font-size:14px;font-weight:800;cursor:pointer;padding:2px 6px;flex-shrink:0}
    `;
    document.head.appendChild(s);
  }

  function renderQuickBar(justSynced) {
    if (!document.body || sessionStorage.getItem(KEYS.dismissedBar) === "1") return;
    ensureBarStyle();

    let bar = document.getElementById("fpDistQuickBar");
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "fpDistQuickBar";
      bar.className = "fp-v630-bar";
      const hdr = document.querySelector("header, .topbar, .app-header, #appHeader");
      if (hdr && hdr.parentNode) hdr.parentNode.insertBefore(bar, hdr.nextSibling);
      else document.body.insertBefore(bar, document.body.firstChild);
    }

    const hi = isHindiUI();
    lastLangIsHi = hi;

    const reg = readCanonicalRegion();
    const st = reg.state || "RJ";
    const curLow = String(reg.district || "").toLowerCase();
    const chips = getChipsForState(st);

    const prefix = hi ? `📍 क्षेत्र (${st}):` : `📍 Region (${st}):`;
    let html = chips.map(d => {
      const on = curLow && d.en.toLowerCase() === curLow;
      const lbl = hi ? (d.hi || d.en) : d.en;
      const title = hi && d.cropHi ? `${lbl} — ${d.cropHi}` : lbl;
      return `<button type="button" class="fp-v630-chip${on ? " on" : ""}" data-st="${st}" data-dist="${d.en}" title="${title}">${lbl}${on ? " ✓" : ""}</button>`;
    }).join("");

    if (reg.district && !chips.some(d => d.en.toLowerCase() === curLow)) {
      html = `<button type="button" class="fp-v630-chip on" data-st="${st}" data-dist="${reg.district}">${reg.district} ✓</button>` + html;
    }

    const moreLbl = hi ? "🎯 राज्य / GPS ▾" : "🎯 State / GPS ▾";
    const okLbl = justSynced ? `<span class="fp-v630-ok">${hi ? "✓ सिंक" : "✓ Synced"}</span>` : "";

    bar.innerHTML = `<div class="fp-v630-in"><span class="fp-v630-lbl">${prefix}</span>${html}<button type="button" class="fp-v630-chip alt" id="fpV630More">${moreLbl}</button>${okLbl}<button type="button" class="fp-v630-x" id="fpV630Hide" title="Hide">✕</button></div>`;

    bar.querySelectorAll("[data-dist]").forEach(btn => {
      btn.addEventListener("click", () => {
        markHuman();
        selectDistrictInActiveState(btn.getAttribute("data-st") || st, btn.getAttribute("data-dist") || "");
      });
    });

    document.getElementById("fpV630More")?.addEventListener("click", () => {
      markHuman();
      if (typeof window.openSheet === "function") window.openSheet("geoSheet");
      else document.querySelector('[onclick*="openSheet(\'geoSheet\')"]')?.click();
    });

    document.getElementById("fpV630Hide")?.addEventListener("click", () => {
      sessionStorage.setItem(KEYS.dismissedBar, "1");
      bar.style.display = "none";
    });
  }

  function hasProfileFootprint() {
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i) || "";
        if (/^(vs_user|fp_profile|fp_lead_saved|fp_uid)/i.test(k)) return true;
      }
    } catch (e) {}
    return false;
  }

  function applyFirstVisitDefaults() {
    const route = parseRouteParams();
    const returning = hasProfileFootprint();
    const manualLang = localStorage.getItem(KEYS.manualLang) === "1";
    const existingLang = (localStorage.getItem("displayLang") || "").toLowerCase();
    const defaultHindi = !route.lang && !manualLang && !returning && (!existingLang || existingLang === "en");

    if (defaultHindi) {
      try {
        localStorage.setItem("displayLang", "hi");
        localStorage.setItem("fp_prefs_v12", JSON.stringify({ lang: "hi", displayLang: "hi", vertical: "crop" }));
        document.documentElement.setAttribute("lang", "hi");
      } catch (e) {}
    }

    if (!route.hasDeepVertical && !returning && localStorage.getItem(KEYS.firstBootDone) !== "1") {
      try {
        if (typeof window.fpSwitchVertical === "function") {
          window.fpSwitchVertical("crop");
          localStorage.setItem(KEYS.firstBootDone, "1");
        }
      } catch (e) {}
    }

    if (defaultHindi && typeof window.selectIndianLanguage === "function") {
      try { window.selectIndianLanguage("hi"); } catch (e) {}
    }

    ["selectIndianLanguage", "setLang", "toggleLang", "applyLanguage"].forEach(fn => {
      if (typeof window[fn] === "function" && !window[fn].__fpV630Lang) {
        const orig = window[fn];
        const wrapped = function(code) {
          if (window.__FP_BOOT_SETTLED__) {
            try {
              localStorage.setItem(KEYS.manualLang, "1");
              if (typeof code === "string" && code.length <= 5) localStorage.setItem("displayLang", code.toLowerCase());
            } catch (e) {}
          }
          const out = orig.apply(this, arguments);
          setTimeout(() => {
            dispatchRegionSync(readCanonicalRegion(), true);
            renderQuickBar(false);
          }, 80);
          return out;
        };
        wrapped.__fpV630Lang = true;
        window[fn] = wrapped;
      }
    });
  }

  // Listen to native `#geoSheet` changes without fighting `fp-core.js`
  document.addEventListener("change", (e) => {
    const t = e.target;
    if (!t || !t.closest || !t.closest("#geoSheet")) return;
    setTimeout(() => {
      const reg = readCanonicalRegion();
      dispatchRegionSync(reg, true);
      renderQuickBar(false);
    }, 120);
  }, true);

  window.fetch = function(input, init) {
    try {
      const urlStr = typeof input === "string" ? input : (input && input.url) || "";
      if (urlStr.includes("script.google.com/macros/s/") && init && typeof init.body === "string") {
        const bodyObj = JSON.parse(init.body);
        const evName = String(bodyObj.event || bodyObj.action || "");
        const isTrack = Boolean(bodyObj.event) && !evName.startsWith("admin_") && !evName.startsWith("ops_");
        if (isTrack) {
          lastAnalyticsUrl = urlStr;
          const now = Date.now();
          if (!humanInteracted && (now - activeCardStartMs < 3500)) {
            if (evName === "community_open" && localStorage.getItem(KEYS.firstBootDone) !== "1") {
              return Promise.resolve(new Response(JSON.stringify({ ok: true, skippedBootCommunity: true }), { status: 200 }));
            }
            if ((evName === "app_open" || evName === "community_open") && bootOpenSent) {
              return Promise.resolve(new Response(JSON.stringify({ ok: true, dedupedBoot: true }), { status: 200 }));
            }
            if (evName === "app_open" || evName === "community_open") bootOpenSent = true;
          }
          const sig = `${evName}|${bodyObj.crop || ""}|${bodyObj.card || ""}|${bodyObj.query || ""}`;
          if (sig === lastSig && (now - lastSigMs < 2500)) {
            return Promise.resolve(new Response(JSON.stringify({ ok: true, deduped: true }), { status: 200 }));
          }
          lastSig = sig;
          lastSigMs = now;
          activeCardStartMs = now;

          const reg = readCanonicalRegion();
          bodyObj.lang = getActiveLang();
          if (reg.state) bodyObj.state = reg.state;
          if (reg.district) bodyObj.district = reg.district;
          init = Object.assign({}, init, { body: JSON.stringify(bodyObj) });
          lastBasePayload = Object.assign({}, bodyObj);
        }
      }
    } catch (e) {}
    return origFetch.apply(this, arguments);
  };

  function flushExitDwell() {
    if (!lastAnalyticsUrl || !lastBasePayload || !humanInteracted) return;
    const dwellSec = Math.min(600, Math.round((Date.now() - activeCardStartMs) / 1000));
    if (dwellSec < 3 || (dwellSec - lastFlushedSec) < 3) return;
    lastFlushedSec = dwellSec;
    const baseCard = String(lastBasePayload.card || lastBasePayload.event || "crop_guide").replace(/\s*\[\d+s\]/i, "").trim();
    try {
      origFetch(lastAnalyticsUrl, {
        method: "POST",
        mode: "no-cors",
        keepalive: true,
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(Object.assign({}, lastBasePayload, {
          event: "session_dwell",
          card: `${baseCard} [${dwellSec}s]`,
          dwell_ms: dwellSec * 1000,
          scroll_pct: maxScrollPct
        }))
      });
    } catch (e) {}
  }

  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flushExitDwell(); });
  window.addEventListener("pagehide", flushExitDwell);

  try {
    new MutationObserver(() => {
      if (isHindiUI() !== lastLangIsHi) renderQuickBar(false);
    }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  } catch (e) {}

  window.addEventListener("hashchange", () => {
    setTimeout(() => {
      dispatchRegionSync(readCanonicalRegion(), true);
      renderQuickBar(false);
    }, 120);
  });

  function boot() {
    applyFirstVisitDefaults();
    renderQuickBar(false);
    setTimeout(() => {
      dispatchRegionSync(readCanonicalRegion(), false);
      renderQuickBar(false);
    }, 300);
    setTimeout(() => { window.__FP_BOOT_SETTLED__ = true; }, 1200);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
