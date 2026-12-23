/**
 * ============================================================================
 * FASAL PANNA (fasalpanna.in) — UNIFIED ALL-VERTICAL REGION & LANGUAGE SYNC v62.9
 * Drop-in replacement for `fp-retention-telemetry-patch.js` in Fasal-Panna-5.0
 * ============================================================================
 * Ensures that changing State + District from ANYWHERE (Quick Bar, `#geoSheet`,
 * GPS, or `#state=`/`?district=` URL) keeps all 3 Platform Verticals synced:
 *   1. Crop Guide (`crop`)  -> Agro-Zone, Crops, Mandi Bhav & 7-Day Weather
 *   2. 60w News   (`news`)  -> Regional Agri News priority & State/District context
 *   3. Community  (`vad`)   -> Local district feed chip, Regional Alerts & Sponsors
 *
 * Also broadcasts a standard CustomEvent `fp:regionchange` (`{ state, district, lang }`)
 * so any custom widget or future module can subscribe cleanly.
 */
(function initFasalPannaAllVerticalSyncV629() {
  "use strict";

  const ua = navigator.userAgent || "";
  if (/WhatsApp|TelegramBot|facebookexternalhit|Facebot|Twitterbot|Instagram.*Crawler|bot|crawler|spider|prerender/i.test(ua)) {
    window.__FP_IS_PREVIEW_BOT__ = true;
    return;
  }

  const STORAGE_KEYS = {
    manualLang: "fp_manual_lang_locked_v628",
    manualGeo: "fp_manual_geo_locked_v628",
    firstBootDone: "fp_utility_onboarded_v623",
    state: "fp_state",
    district: "fp_district",
    dismissedBar: "fp_dqbar_dismissed"
  };

  const STATE_BELTS = {
    RJ: [
      { en: "Dausa",          hi: "दौसा",         cropHi: "सरसों • माहू/चेपा",   lat: 26.8932, lon: 76.3375 },
      { en: "Jaipur",         hi: "जयपुर",        cropHi: "गेहूं • पाला/दीमक",   lat: 26.9124, lon: 75.7873 },
      { en: "Alwar",          hi: "अलवर",         cropHi: "सरसों • मंडी आवक",   lat: 27.5530, lon: 76.6346 },
      { en: "Karauli",        hi: "करौली",        cropHi: "चना • उकठा/मंडी",    lat: 26.4980, lon: 77.0150 },
      { en: "Sawai Madhopur", hi: "सवाई माधोपुर", cropHi: "सरसों • तेल भाव",     lat: 26.0124, lon: 76.3526 },
      { en: "Bharatpur",      hi: "भरतपुर",       cropHi: "सरसों • चेपा",        lat: 27.2152, lon: 77.5030 },
      { en: "Sikar",          hi: "सीकर",         cropHi: "चना/सरसों • पाला",    lat: 27.6094, lon: 75.1399 },
      { en: "Kota",           hi: "कोटा",         cropHi: "धनिया/गेहूं • मंडी", lat: 25.2138, lon: 75.8648 },
      { en: "Sri Ganganagar", hi: "श्रीगंगानगर",   cropHi: "गेहूं/सरसों • नहर",  lat: 29.9038, lon: 73.8772 }
    ],
    GJ: [
      { en: "Rajkot",         hi: "राजकोट",       cropHi: "मूंगफली/कपास",       lat: 22.3039, lon: 70.8022 },
      { en: "Junagadh",       hi: "जूनागढ़",       cropHi: "मूंगफली/चना",        lat: 21.5222, lon: 70.4579 },
      { en: "Amreli",         hi: "अमरेली",       cropHi: "कपास/तिल",           lat: 21.6032, lon: 71.2221 },
      { en: "Mehsana",        hi: "मेहसाणा",      cropHi: "जीरा/ईसबगोल",        lat: 23.5880, lon: 72.3693 },
      { en: "Banaskantha",    hi: "बनासकांठा",     cropHi: "आलू/जीरा",           lat: 24.1742, lon: 72.4346 },
      { en: "Bhavnagar",      hi: "भावनगर",       cropHi: "प्याज/कपास",         lat: 21.7645, lon: 72.1519 },
      { en: "Jamnagar",       hi: "जामनगर",       cropHi: "मूंगफली/कपास",       lat: 22.4707, lon: 70.0577 },
      { en: "Surat",          hi: "सूरत",         cropHi: "सब्ज़ी/बागवानी",      lat: 21.1702, lon: 72.8311 }
    ],
    MP: [
      { en: "Indore",         hi: "इंदौर",        cropHi: "गेहूं/सोयाबीन",      lat: 22.7196, lon: 75.8577 },
      { en: "Ujjain",         hi: "उज्जैन",       cropHi: "चना/लहसुन",          lat: 23.1765, lon: 75.7885 },
      { en: "Mandsaur",       hi: "मंदसौर",       cropHi: "लहसुन/धनिया",        lat: 24.0768, lon: 75.0693 },
      { en: "Dewas",          hi: "देवास",        cropHi: "गेहूं/चना",          lat: 22.9676, lon: 76.0534 },
      { en: "Sehore",         hi: "सीहोर",        cropHi: "गेहूं/मंडी",         lat: 23.2032, lon: 77.0844 },
      { en: "Bhopal",         hi: "भोपाल",        cropHi: "चना/मसूर",           lat: 23.2599, lon: 77.4126 }
    ],
    UP: [
      { en: "Agra",           hi: "आगरा",         cropHi: "आलू/सरसों",          lat: 27.1767, lon: 78.0081 },
      { en: "Mathura",        hi: "मथुरा",        cropHi: "सरसों/गेहूं",        lat: 27.4924, lon: 77.6737 },
      { en: "Meerut",         hi: "मेरठ",         cropHi: "गन्ना/गेहूं",        lat: 28.9845, lon: 77.7064 },
      { en: "Kanpur",         hi: "कानपुर",       cropHi: "चना/सरसों",          lat: 26.4499, lon: 80.3319 },
      { en: "Lucknow",        hi: "लखनऊ",         cropHi: "सब्ज़ी/गेहूं",        lat: 26.8467, lon: 80.9462 }
    ],
    MH: [
      { en: "Nashik",         hi: "नासिक",        cropHi: "प्याज/अंगूर",        lat: 19.9975, lon: 73.7898 },
      { en: "Pune",           hi: "पुणे",         cropHi: "सब्ज़ी/गन्ना",        lat: 18.5204, lon: 73.8567 },
      { en: "Nagpur",         hi: "नागपुर",       cropHi: "संतरा/कपास",         lat: 21.1458, lon: 79.0882 },
      { en: "Solapur",        hi: "सोलापुर",      cropHi: "अनार/ज्वार",          lat: 17.6599, lon: 75.9064 },
      { en: "Jalgaon",        hi: "जलगांव",       cropHi: "केला/कपास",          lat: 21.0077, lon: 75.5626 }
    ]
  };

  const RJ_ONLY_DISTRICTS = new Set([
    "jaipur","dausa","alwar","karauli","sawai madhopur","bharatpur","sikar","kota",
    "tonk","sri ganganagar","jodhpur","jaisalmer","barmer","bikaner","nagaur","ajmer",
    "udaipur","bhilwara","chittorgarh","bundi","baran","jhalawar","pali","jalore",
    "sirohi","churu","jhunjhunu","hanumangarh","dholpur","banswara","dungarpur","pratapgarh","rajsamand"
  ]);

  let isSyncingGeo = false;
  let lastRenderedLangIsHi = null;

  function parseRouteState() {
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

  function hasReturningProfile() {
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i) || "";
        if (/^(vs_user|fp_profile|fp_lead_saved|fp_uid)/i.test(k)) return true;
      }
    } catch (e) {}
    return false;
  }

  function isDistrictAllowedForState(stateCode, distName) {
    const st = String(stateCode || "").toUpperCase();
    const low = String(distName || "").trim().toLowerCase();
    if (!st || !low) return false;
    if (st !== "RJ" && RJ_ONLY_DISTRICTS.has(low)) return false;
    return true;
  }

  function getGeoSelects() {
    const sheet = document.getElementById("geoSheet");
    if (!sheet) return { sheet: null, stateSel: null, distSel: null };
    const selects = Array.from(sheet.querySelectorAll("select"));
    const stateSel = selects.find(s => /state/i.test(s.id + (s.getAttribute("onchange") || ""))) || selects[0] || null;
    const distSel = selects.find(s => /dist/i.test(s.id + (s.getAttribute("onchange") || ""))) || selects[1] || null;
    return { sheet, stateSel, distSel };
  }

  function cleanDistrictLabel(v) {
    return String(v || "").replace(/\s*\([^)]*\)\s*/g, "").trim();
  }

  function getBeltMeta(stateCode, distName) {
    const list = STATE_BELTS[String(stateCode || "").toUpperCase()] || [];
    const low = String(distName || "").trim().toLowerCase();
    return list.find(d => d.en.toLowerCase() === low || d.hi === low) || null;
  }

  function getActiveLangCode() {
    try {
      if (typeof window.curLang === "string" && window.curLang) return window.curLang.toLowerCase();
    } catch (e) {}
    try {
      const hdrBtns = document.querySelectorAll("header button, .topbar button, #langBtn, #hdrLangBtn");
      for (let i = 0; i < Math.min(hdrBtns.length, 30); i++) {
        const txt = (hdrBtns[i].textContent || "").trim();
        if (txt.includes("🌐") && txt.length <= 16) {
          if (/\bEN\b/i.test(txt)) return "en";
          if (/हिं|HI\b/i.test(txt)) return "hi";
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

  function isHindiActive() {
    const code = getActiveLangCode();
    return code !== "en" && !code.startsWith("en-");
  }

  function readCurrentGeo() {
    try {
      if (typeof geoState !== "undefined" && geoState && (geoState.state || geoState.stateCode)) {
        const st = String(geoState.state || geoState.stateCode || "RJ").toUpperCase();
        const rawDist = cleanDistrictLabel(geoState.district || geoState.dist || "");
        const dist = isDistrictAllowedForState(st, rawDist) ? rawDist : (STATE_BELTS[st]?.[0]?.en || "");
        return { state: st, district: dist };
      }
    } catch (e) {}
    const { stateSel, distSel } = getGeoSelects();
    if (stateSel && stateSel.value) {
      const st = String(stateSel.value).toUpperCase();
      const rawDist = distSel ? cleanDistrictLabel(distSel.value) : "";
      const dist = isDistrictAllowedForState(st, rawDist) ? rawDist : (STATE_BELTS[st]?.[0]?.en || "");
      return { state: st, district: dist };
    }
    const route = parseRouteState();
    const st = route.state || (localStorage.getItem(STORAGE_KEYS.state) || "RJ").toUpperCase();
    const rawDist = route.district || localStorage.getItem(STORAGE_KEYS.district) || "";
    const dist = isDistrictAllowedForState(st, rawDist) ? rawDist : (STATE_BELTS[st]?.[0]?.en || "Jaipur");
    return { state: st, district: dist };
  }

  function getDistrictChipsForState(stateCode) {
    const st = String(stateCode || "RJ").toUpperCase();
    if (STATE_BELTS[st]) return STATE_BELTS[st];
    const { stateSel, distSel } = getGeoSelects();
    if (stateSel && distSel && String(stateSel.value).toUpperCase() === st && distSel.options.length > 0) {
      const out = [];
      for (let i = 0; i < Math.min(distSel.options.length, 9); i++) {
        const lbl = cleanDistrictLabel(distSel.options[i].value || distSel.options[i].textContent);
        if (lbl && !out.some(x => x.en.toLowerCase() === lbl.toLowerCase())) {
          out.push({ en: lbl, hi: lbl, cropHi: "" });
        }
      }
      return out;
    }
    return [];
  }

  // Safely notify every vertical module (Crop Guide, 60w News, Community) of the active region
  function notifyAllVerticals(stateCode, districtEn) {
    const lang = getActiveLangCode();
    const refreshList = [
      // Crop Guide vertical
      "syncLiveMandiQuotes",
      "renderMandiBoard",
      "fetchLiveAgroWeather",
      "renderCropCards",
      // 60w News vertical
      "renderLiveNews",
      "refreshNewsRegionalContext",
      "applyNewsRegionFilter",
      // Community (Vad Sambad) vertical
      "renderVadSambadFeed",
      "renderRegionalAlerts",
      "renderNativeSponsors",
      "syncDesktopSidebars"
    ];
    refreshList.forEach(fn => {
      try {
        if (typeof window[fn] === "function") window[fn](true);
      } catch (e) {}
    });

    // Broadcast standard event for any future module or listener
    try {
      window.dispatchEvent(new CustomEvent("fp:regionchange", {
        detail: { state: stateCode, district: districtEn, lang: lang }
      }));
    } catch (e) {}

    // Expose active context cleanly for debugging
    window.__FP_ACTIVE_REGION__ = { state: stateCode, district: districtEn, lang: lang };
  }

  function syncRegionAcrossApp(stateCode, districtEn, sourceTag) {
    if (isSyncingGeo) return;
    const st = String(stateCode || "RJ").toUpperCase();
    const rawDist = cleanDistrictLabel(districtEn || "");
    const dist = isDistrictAllowedForState(st, rawDist) ? rawDist : (STATE_BELTS[st]?.[0]?.en || "");
    if (!dist) return;

    isSyncingGeo = true;
    try {
      const meta = getBeltMeta(st, dist);
      try {
        localStorage.setItem(STORAGE_KEYS.manualGeo, "1");
        localStorage.setItem(STORAGE_KEYS.state, st);
        localStorage.setItem(STORAGE_KEYS.district, dist);
      } catch (e) {}

      const { stateSel, distSel } = getGeoSelects();
      if (stateSel && String(stateSel.value).toUpperCase() !== st) stateSel.value = st;
      try {
        if (typeof populateDist === "function") populateDist(st, dist);
        else if (typeof window.populateDist === "function") window.populateDist(st, dist);
      } catch (e) {}

      if (distSel && distSel.options.length > 0) {
        const match = Array.from(distSel.options).find(o => cleanDistrictLabel(o.value || o.textContent).toLowerCase() === dist.toLowerCase());
        if (match) distSel.value = match.value;
      }

      try {
        if (typeof geoState !== "undefined" && geoState) {
          geoState.state = st;
          geoState.stateCode = st;
          geoState.district = dist;
          geoState.dist = dist;
          if (meta) { geoState.lat = meta.lat; geoState.lon = meta.lon; }
        }
      } catch (e) {}

      try {
        if (typeof wxState !== "undefined" && wxState) {
          wxState.fetchedKey = "";
          wxState.loading = false;
          if (meta) { wxState.lat = meta.lat; wxState.lon = meta.lon; }
        }
      } catch (e) {}

      let usedCore = false;
      try {
        if (typeof activateStateAndDistrict === "function") {
          activateStateAndDistrict(st, dist);
          usedCore = true;
        } else if (typeof window.activateStateAndDistrict === "function") {
          window.activateStateAndDistrict(st, dist);
          usedCore = true;
        }
      } catch (e) {}

      if (!usedCore && distSel) {
        try {
          if (typeof onManualDistrictChange === "function") onManualDistrictChange(distSel.value);
          else distSel.dispatchEvent(new Event("change", { bubbles: true }));
        } catch (e) {}
      }

      try {
        if (typeof saveGeoState === "function") saveGeoState();
        else if (typeof window.saveGeoState === "function") window.saveGeoState();
      } catch (e) {}

      // Sync ALL 3 verticals (Crop Guide, 60w News, Community) + sidebars
      notifyAllVerticals(st, dist);

      if (lastBasePayload) {
        lastBasePayload.state = st;
        lastBasePayload.district = dist;
      }
      if (sourceTag === "quick_pill") stampGeoEvent(st, dist, sourceTag);
    } finally {
      isSyncingGeo = false;
    }
    renderQuickBar(sourceTag === "quick_pill");
  }

  // Analytics & dwell tracker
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

  function stampGeoEvent(stateCode, districtEn, tag) {
    const url = lastAnalyticsUrl || localStorage.getItem("fp_gas_endpoint_v14") || "";
    if (!url) return;
    const payload = Object.assign({}, lastBasePayload || {}, {
      uid: (lastBasePayload && lastBasePayload.uid) || localStorage.getItem("fp_uid") || undefined,
      event: "district_selected",
      crop: (lastBasePayload && lastBasePayload.crop) || "mustard",
      card: `${districtEn}, ${stateCode} (${tag})`,
      state: stateCode,
      district: districtEn,
      lang: getActiveLangCode()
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

  function ensureBarStyles() {
    if (document.getElementById("fpV629BarStyle")) return;
    const style = document.createElement("style");
    style.id = "fpV629BarStyle";
    style.textContent = `
      .fp-v629-bar{background:#f0fdf4;border-bottom:1px solid #bbf7d0;padding:7px 12px;position:relative;z-index:25}
      .fp-v629-in{max-width:1220px;margin:0 auto;display:flex;align-items:center;gap:7px;overflow-x:auto;scrollbar-width:none}
      .fp-v629-in::-webkit-scrollbar{display:none}
      .fp-v629-lbl{font-size:12px;font-weight:800;color:#064e3b;white-space:nowrap;flex-shrink:0}
      .fp-v629-chip{border:1px solid #a7f3d0;background:#fff;color:#065f46;padding:4px 10px;border-radius:999px;font-size:12px;font-weight:750;cursor:pointer;white-space:nowrap;flex-shrink:0}
      .fp-v629-chip.on{background:#0b2218;border-color:#0b2218;color:#fff}
      .fp-v629-chip.alt{background:#f8fafc;border-color:#cbd5e1;color:#334155}
      .fp-v629-ok{font-size:11.5px;font-weight:800;color:#047857;white-space:nowrap;flex-shrink:0}
      .fp-v629-x{margin-left:auto;border:none;background:transparent;color:#64748b;font-size:14px;font-weight:800;cursor:pointer;padding:2px 6px;flex-shrink:0}
    `;
    document.head.appendChild(style);
  }

  function renderQuickBar(justSynced) {
    if (!document.body || sessionStorage.getItem(STORAGE_KEYS.dismissedBar) === "1") return;
    ensureBarStyles();

    let bar = document.getElementById("fpDistQuickBar");
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "fpDistQuickBar";
      bar.className = "fp-v629-bar";
      const hdr = document.querySelector("header, .topbar, .app-header, #appHeader");
      if (hdr && hdr.parentNode) hdr.parentNode.insertBefore(bar, hdr.nextSibling);
      else document.body.insertBefore(bar, document.body.firstChild);
    }

    const hi = isHindiActive();
    lastRenderedLangIsHi = hi;

    const geo = readCurrentGeo();
    const st = geo.state || "RJ";
    const curLow = String(geo.district || "").toLowerCase();
    const locked = localStorage.getItem(STORAGE_KEYS.manualGeo) === "1";
    const chips = getDistrictChipsForState(st);

    const leadText = locked
      ? (hi ? `📍 मंडी (${st}):` : `📍 Mandi (${st}):`)
      : (hi ? `📍 मंडी व सलाह चुनें (${st}):` : `📍 District (${st}):`);

    let html = chips.map(d => {
      const active = d.en.toLowerCase() === curLow;
      const lbl = hi ? (d.hi || d.en) : d.en;
      const title = hi && d.cropHi ? `${lbl} — ${d.cropHi}` : lbl;
      return `<button type="button" class="fp-v629-chip${active ? " on" : ""}" data-st="${st}" data-dist="${d.en}" title="${title}">${lbl}${active && locked ? " ✓" : ""}</button>`;
    }).join("");

    if (geo.district && !chips.some(d => d.en.toLowerCase() === curLow)) {
      html = `<button type="button" class="fp-v629-chip on" data-st="${st}" data-dist="${geo.district}">${geo.district} ✓</button>` + html;
    }

    const moreLbl = hi ? "🎯 अन्य राज्य / GPS ▾" : "🎯 All States / GPS ▾";
    const statusLbl = justSynced ? `<span class="fp-v629-ok">${hi ? "✓ सभी सेक्शन सिंक" : "✓ All verticals synced"}</span>` : "";

    bar.innerHTML = `<div class="fp-v629-in"><span class="fp-v629-lbl">${leadText}</span>${html}<button type="button" class="fp-v629-chip alt" id="fpV629More">${moreLbl}</button>${statusLbl}${locked ? `<button type="button" class="fp-v629-x" id="fpV629Hide" title="Hide">✕</button>` : ""}</div>`;

    bar.querySelectorAll("[data-dist]").forEach(btn => {
      btn.addEventListener("click", () => {
        markHuman();
        syncRegionAcrossApp(btn.getAttribute("data-st") || st, btn.getAttribute("data-dist") || "", "quick_pill");
      });
    });

    document.getElementById("fpV629More")?.addEventListener("click", () => {
      markHuman();
      if (typeof window.openSheet === "function") window.openSheet("geoSheet");
      else document.querySelector('[onclick*="openSheet(\'geoSheet\')"]')?.click();
    });

    document.getElementById("fpV629Hide")?.addEventListener("click", () => {
      sessionStorage.setItem(STORAGE_KEYS.dismissedBar, "1");
      bar.style.display = "none";
    });
  }

  function hookVerticalAndRegionSwitchers() {
    // Re-sync region & quick bar whenever the user switches between Crop Guide, 60w News, or Community!
    if (typeof window.fpSwitchVertical === "function" && !window.fpSwitchVertical.__fpV629) {
      const origVert = window.fpSwitchVertical;
      const wrappedVert = function(verticalId) {
        const out = origVert.apply(this, arguments);
        setTimeout(() => {
          const cur = readCurrentGeo();
          if (cur.state && cur.district) notifyAllVerticals(cur.state, cur.district);
          renderQuickBar(false);
        }, 50);
        return out;
      };
      wrappedVert.__fpV629 = true;
      window.fpSwitchVertical = wrappedVert;
    }

    ["selectIndianLanguage", "setLang", "toggleLang", "applyLanguage"].forEach(fnName => {
      if (typeof window[fnName] === "function" && !window[fnName].__fpV629Lang) {
        const orig = window[fnName];
        const wrapped = function(code) {
          if (window.__FP_BOOT_SETTLED__) {
            try {
              localStorage.setItem(STORAGE_KEYS.manualLang, "1");
              if (typeof code === "string" && code.length <= 5) {
                localStorage.setItem("displayLang", code.toLowerCase());
                localStorage.setItem("fp_lang", code.toLowerCase());
              }
            } catch (e) {}
          }
          const out = orig.apply(this, arguments);
          setTimeout(() => renderQuickBar(false), 60);
          return out;
        };
        wrapped.__fpV629Lang = true;
        window[fnName] = wrapped;
      }
    });

    ["activateStateAndDistrict", "onStateDropdownChange", "onManualDistrictChange"].forEach(fnName => {
      if (typeof window[fnName] === "function" && !window[fnName].__fpV629Geo) {
        const orig = window[fnName];
        const wrapped = function() {
          const out = orig.apply(this, arguments);
          if (!isSyncingGeo) {
            setTimeout(() => {
              const cur = readCurrentGeo();
              if (cur.state && cur.district) {
                try {
                  localStorage.setItem(STORAGE_KEYS.manualGeo, "1");
                  localStorage.setItem(STORAGE_KEYS.state, cur.state);
                  localStorage.setItem(STORAGE_KEYS.district, cur.district);
                } catch (e) {}
                notifyAllVerticals(cur.state, cur.district);
              }
              renderQuickBar(false);
            }, 60);
          }
          return out;
        };
        wrapped.__fpV629Geo = true;
        window[fnName] = wrapped;
      }
    });
  }

  function applyFirstVisitDefaults() {
    const route = parseRouteState();
    const returning = hasReturningProfile();
    const manualLangLocked = localStorage.getItem(STORAGE_KEYS.manualLang) === "1";
    const existingLang = (localStorage.getItem("displayLang") || "").toLowerCase();
    const shouldDefaultHindi = !route.lang && !manualLangLocked && !returning && (!existingLang || existingLang === "en");

    if (shouldDefaultHindi) {
      try {
        localStorage.setItem("displayLang", "hi");
        localStorage.setItem("fp_lang", "hi");
        localStorage.setItem("lang", "hi");
        localStorage.setItem("fp_prefs_v12", JSON.stringify({ lang: "hi", displayLang: "hi", vertical: "crop" }));
        document.documentElement.setAttribute("lang", "hi");
      } catch (e) {}
    }

    if (!route.hasDeepVertical && !returning && localStorage.getItem(STORAGE_KEYS.firstBootDone) !== "1") {
      try {
        localStorage.setItem("fp_active_vertical", "crop");
        if (typeof window.fpSwitchVertical === "function") {
          window.fpSwitchVertical("crop");
          localStorage.setItem(STORAGE_KEYS.firstBootDone, "1");
        }
      } catch (e) {}
    }

    if (shouldDefaultHindi && typeof window.selectIndianLanguage === "function") {
      try { window.selectIndianLanguage("hi"); } catch (e) {}
    }

    hookVerticalAndRegionSwitchers();
  }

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
            if (evName === "community_open" && localStorage.getItem(STORAGE_KEYS.firstBootDone) !== "1") {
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

          bodyObj.lang = getActiveLangCode();
          const curGeo = readCurrentGeo();
          if (curGeo.state && isDistrictAllowedForState(curGeo.state, curGeo.district)) {
            bodyObj.state = curGeo.state;
            if (curGeo.district) bodyObj.district = curGeo.district;
          }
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
      if (isHindiActive() !== lastRenderedLangIsHi) renderQuickBar(false);
    }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  } catch (e) {}

  window.addEventListener("hashchange", () => {
    setTimeout(() => {
      const route = parseRouteState();
      if (route.state) syncRegionAcrossApp(route.state, route.district || "", "hash_route");
      else renderQuickBar(false);
    }, 80);
  });

  function boot() {
    applyFirstVisitDefaults();
    renderQuickBar(false);
    const route = parseRouteState();
    if (route.state) {
      setTimeout(() => syncRegionAcrossApp(route.state, route.district || "", "hash_route"), 240);
    } else if (localStorage.getItem(STORAGE_KEYS.manualGeo) === "1") {
      const savedSt = (localStorage.getItem(STORAGE_KEYS.state) || "RJ").toUpperCase();
      const savedDist = localStorage.getItem(STORAGE_KEYS.district) || "";
      if (savedDist && isDistrictAllowedForState(savedSt, savedDist)) {
        setTimeout(() => syncRegionAcrossApp(savedSt, savedDist, "saved_geo"), 240);
      }
    }
    setTimeout(() => { window.__FP_BOOT_SETTLED__ = true; }, 1200);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
