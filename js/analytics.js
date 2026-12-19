/* =======================================================================
   FASAL PANNA v14.0 — GOOGLE SHEETS TELEMETRY & OPTIONAL FARMER/DEALER CRM
   - Zero-CORS-preflight batching (text/plain POST + offline queue sync)
   - Persistent APK / TWA vs Installed PWA vs Mobile/Desktop Web detection
   - Play-Store-safe, skippable Farmer / Agri-Dealer profile drawer
   ======================================================================= */
(function initFasalPannaAnalytics() {
  const UID_KEY   = "fp_uid_v14";
  const SID_KEY   = "fp_sid_v14";
  const TWA_KEY   = "fp_is_twa_v14";
  const QUEUE_KEY = "fp_ev_queue_v14";
  const PROF_KEY  = "fp_user_profile_v14";
  const SKIP_KEY  = "fp_prof_skip_ts_v14";
  const OVERRIDE_URL_KEY = "fp_gas_endpoint_v14";

  const DEFAULT_GAS_ENDPOINT = "https://script.google.com/macros/s/AKfycbwow0ofQubZ8WcclrPQUsCYLrHNhI2CVcRotowI1CDPG3E9Sp4KhRUdh24V85DdSOIT/exec";
  function getEndpoint() {
    const cfgUrl = (typeof APP_CONFIG !== "undefined" && APP_CONFIG.analyticsEndpoint)
      ? String(APP_CONFIG.analyticsEndpoint).trim()
      : "";
    if (cfgUrl && cfgUrl.startsWith("https://script.google.com/")) return cfgUrl;
    const localUrl = safeGetRaw("local", OVERRIDE_URL_KEY) || "";
    if (localUrl && localUrl.startsWith("https://script.google.com/")) return localUrl;
    return DEFAULT_GAS_ENDPOINT;
  }

  function getOrCreateUid() {
    let u = safeGetRaw("local", UID_KEY);
    if (!u) {
      u = "fp_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
      safeSetRaw("local", UID_KEY, u);
    }
    return u;
  }

  let isNewSession = false;
  function getOrCreateSid() {
    let s = safeGetRaw("session", SID_KEY);
    if (!s) {
      s = "s_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 6);
      safeSetRaw("session", SID_KEY, s);
      isNewSession = true;
    }
    return s;
  }

  function detectPlatform() {
    try {
      if (document.referrer && document.referrer.indexOf("android-app://") === 0) {
        safeSetRaw("local", TWA_KEY, "1");
        return "APK / TWA";
      }
      if (safeGetRaw("local", TWA_KEY) === "1") return "APK / TWA";
      const isStandalone = (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) ||
                           window.navigator.standalone === true;
      if (isStandalone) return "Installed PWA";
    } catch (e) {}
    return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || "")
      ? "Mobile Web"
      : "Desktop Web";
  }

  function nowIstString() {
    try {
      const d = new Date();
      const ist = new Date(d.getTime() + (330 + d.getTimezoneOffset()) * 60000);
      const pad = n => String(n).padStart(2, "0");
      return `${ist.getFullYear()}-${pad(ist.getMonth() + 1)}-${pad(ist.getDate())} ${pad(ist.getHours())}:${pad(ist.getMinutes())}:${pad(ist.getSeconds())}`;
    } catch (e) {
      return new Date().toISOString().slice(0, 19).replace("T", " ");
    }
  }

  function getContextMeta() {
    const st = (typeof stateCode !== "undefined" && stateCode) ? stateCode : "RJ";
    const distEl = document.getElementById("dist");
    const dist = (distEl && distEl.value) ? distEl.value : ((typeof geoState !== "undefined" && geoState.distEn) || "Jaipur");
    const lg = (typeof lang !== "undefined" && lang) ? lang : "en";
    const cr = (typeof cropId !== "undefined" && cropId) ? cropId : "wheat";
    const areaVal = document.getElementById("area")?.value || "1";
    const unitOpt = document.getElementById("unit")?.selectedOptions?.[0];
    const unitName = unitOpt?.getAttribute("data-en") || "Acre";
    const partner = (typeof activePartner !== "undefined" && activePartner && activePartner.shop)
      ? activePartner.shop
      : "";
    return {
      state: st,
      district: dist,
      lang: lg,
      crop: cr,
      farmSize: `${areaVal} ${unitName}`,
      partner: partner
    };
  }

  const uid = getOrCreateUid();
  const sid = getOrCreateSid();
  const platform = detectPlatform();
  let queue = safeParseJSON(safeGetRaw("local", QUEUE_KEY), []);
  if (!Array.isArray(queue)) queue = [];
  let flushTimer = null;
  let flushing = false;
  let sessionSent = false;
  let engagementSteps = 0;

  function persistQueue() {
    if (queue.length > 60) queue = queue.slice(-60);
    safeSetRaw("local", QUEUE_KEY, JSON.stringify(queue));
  }

  function trackFpEvent(eventName, extra) {
    const meta = getContextMeta();
    const item = {
      ts: nowIstString(),
      e: String(eventName || "view"),
      crop: (extra && extra.crop) || meta.crop,
      card: (extra && extra.card) || "",
      q: (extra && extra.q) || "",
      st: (extra && extra.state) || meta.state,
      dist: (extra && extra.district) || meta.district,
      lang: meta.lang
    };
    queue.push(item);
    persistQueue();
    scheduleFlush(eventName === "app_open" ? 1800 : 6500);
  }

  function scheduleFlush(delayMs) {
    if (flushTimer) return;
    flushTimer = setTimeout(() => {
      flushTimer = null;
      flushQueue(false);
    }, delayMs || 6000);
  }

  async function flushQueue(useBeacon) {
    const endpoint = getEndpoint();
    if (!endpoint || !queue.length || flushing || !navigator.onLine) return;

    const batch = queue.slice(0, 25);
    const meta = getContextMeta();
    const payload = JSON.stringify({
      action: "track",
      uid: uid,
      sid: sid,
      newSession: isNewSession && !sessionSent,
      platform: platform,
      state: meta.state,
      district: meta.district,
      lang: meta.lang,
      crop: meta.crop,
      farmSize: meta.farmSize,
      partner: meta.partner,
      events: batch
    });

    if (useBeacon && navigator.sendBeacon) {
      try {
        const blob = new Blob([payload], { type: "text/plain;charset=utf-8" });
        if (navigator.sendBeacon(endpoint, blob)) {
          queue = queue.slice(batch.length);
          sessionSent = true;
          isNewSession = false;
          persistQueue();
          return;
        }
      } catch (e) {}
    }

    flushing = true;
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: payload,
        credentials: "omit",
        cache: "no-store",
        redirect: "follow",
        keepalive: true
      });
      if (res && (res.ok || res.type === "opaque")) {
        queue = queue.slice(batch.length);
        sessionSent = true;
        isNewSession = false;
        persistQueue();
      }
    } catch (e) {
      /* Remains safely in localStorage queue for next online flush */
    } finally {
      flushing = false;
      if (queue.length > 0 && navigator.onLine) scheduleFlush(8000);
    }
  }

  /* ---------------- Optional Farmer / Agri-Dealer Profile ---------------- */
  function getSavedProfile() {
    return safeParseJSON(safeGetRaw("local", PROF_KEY), null);
  }

  function syncProfileLanguageUI() {
    const isHi = (typeof lang !== "undefined" && lang === "hi");
    const prof = getSavedProfile();

    const setTxt = (id, en, hi) => {
      const el = document.getElementById(id);
      if (el) el.textContent = isHi ? hi : en;
    };

    setTxt("shProfTitle", "👤 Farmer & Agri-Counter Profile", "👤 किसान एवं कृषि काउंटर प्रोफाइल");
    setTxt("profHeadline", "Personalise Your Regional Crop & Mandi Advisory", "अपनी क्षेत्रीय फसल व मंडी सलाह से जुड़ें");
    setTxt("profSubline", "Optional — helps tailor district pest alerts & dealer support. No OTP required.", "स्वैच्छिक — जिले की कीट चेतावनी व कृषि सहायता हेतु। बिना लॉगिन भी ऐप पूरा चलेगा।");
    setTxt("lblProfName", "Your Name / Shop Name", "आपका नाम / दुकान का नाम");
    setTxt("lblProfMobile", "WhatsApp / Mobile Number (10 digits)", "व्हाट्सऐप / मोबाइल नंबर (10 अंक)");
    setTxt("lblProfRole", "You Are A", "आपकी भूमिका");
    setTxt("lblProfVillage", "Village / Tehsil / Mandi", "गांव / तहसील / मंडी");
    setTxt("lblProfCrops", "Main Crops (e.g. Wheat, Mustard, Tomato)", "मुख्य फसलें (जैसे गेहूं, सरसों, टमाटर)");
    setTxt("btnProfSaveTxt", "Save My Profile", "प्रोफाइल सेव करें");
    setTxt("btnProfSkipTxt", "Skip for now", "अभी छोड़ें");

    const roleSel = document.getElementById("profRole");
    if (roleSel && roleSel.options.length >= 3) {
      roleSel.options[0].text = isHi ? "👨‍🌾 किसान (Farmer)" : "👨‍🌾 Farmer (किसान)";
      roleSel.options[1].text = isHi ? "🏪 कृषि सेवा केंद्र / डीलर (Agri-Dealer)" : "🏪 Agri-Input Dealer (कृषि सेवा केंद्र)";
      roleSel.options[2].text = isHi ? "🌱 FPO / कृषि विशेषज्ञ (Agronomist)" : "🌱 FPO / Agronomist (कृषि विशेषज्ञ)";
    }

    const bannerTitle = document.getElementById("setupProfBannerTitle");
    const bannerSub = document.getElementById("setupProfBannerSub");
    const bannerBtn = document.getElementById("setupProfBannerBtn");
    if (bannerTitle && bannerSub && bannerBtn) {
      if (prof && (prof.name || prof.mobile)) {
        bannerTitle.textContent = isHi
          ? `✓ प्रोफाइल जुड़ा है: ${prof.name || prof.mobile}`
          : `✓ Profile Active: ${prof.name || prof.mobile}`;
        bannerSub.textContent = `${prof.role || "Farmer"} • ${prof.village ? prof.village + ", " : ""}${prof.district || ""}`;
        bannerBtn.textContent = isHi ? "बदलें" : "Edit";
      } else {
        bannerTitle.textContent = isHi ? "👤 किसान / डीलर प्रोफाइल जोड़ें" : "👤 Add Farmer / Dealer Profile";
        bannerSub.textContent = isHi ? "स्वैच्छिक • जिला कीट व मंडी अपडेट हेतु" : "Optional • Get tailored district crop & mandi updates";
        bannerBtn.textContent = isHi ? "जोड़ें →" : "Join →";
      }
    }
  }

  window.openProfileSheet = function() {
    if (typeof closeSheets === "function") closeSheets();
    syncProfileLanguageUI();
    const prof = getSavedProfile();
    const meta = getContextMeta();

    const nEl = document.getElementById("profName");
    const mEl = document.getElementById("profMobile");
    const rEl = document.getElementById("profRole");
    const vEl = document.getElementById("profVillage");
    const cEl = document.getElementById("profCrops");

    if (prof) {
      if (nEl) nEl.value = prof.name || "";
      if (mEl) mEl.value = prof.mobile || "";
      if (rEl && prof.role) rEl.value = prof.role;
      if (vEl) vEl.value = prof.village || "";
      if (cEl) cEl.value = prof.crops || "";
    } else if (cEl && !cEl.value) {
      cEl.value = meta.crop ? meta.crop.charAt(0).toUpperCase() + meta.crop.slice(1) : "";
    }

    document.getElementById("profileSheet")?.classList.add("open");
  };

  window.skipProfilePrompt = function() {
    safeSetRaw("local", SKIP_KEY, String(Date.now()));
    document.getElementById("profileSheet")?.classList.remove("open");
    trackFpEvent("profile_skipped");
  };

  window.saveFarmerProfile = async function() {
    const isHi = (typeof lang !== "undefined" && lang === "hi");
    const name = (document.getElementById("profName")?.value || "").trim();
    const rawMob = (document.getElementById("profMobile")?.value || "").replace(/\D+/g, "");
    const mobile = rawMob.length >= 10 ? rawMob.slice(-10) : rawMob;
    const role = document.getElementById("profRole")?.value || "Farmer";
    const village = (document.getElementById("profVillage")?.value || "").trim();
    const crops = (document.getElementById("profCrops")?.value || "").trim();

    if (!name && mobile.length < 10) {
      if (typeof showToast === "function") {
        showToast(isHi ? "कृपया अपना नाम या 10 अंकों का मोबाइल नंबर लिखें" : "Please enter your name or 10-digit mobile number");
      }
      return;
    }
    if (mobile && mobile.length !== 10) {
      if (typeof showToast === "function") {
        showToast(isHi ? "कृपया सही 10 अंकों का मोबाइल नंबर दर्ज करें" : "Please enter a valid 10-digit mobile number");
      }
      return;
    }

    const meta = getContextMeta();
    const profObj = {
      uid: uid,
      name: name,
      mobile: mobile,
      role: role,
      state: meta.state,
      district: meta.district,
      village: village,
      farmSize: meta.farmSize,
      crops: crops || meta.crop,
      lang: meta.lang,
      platform: platform,
      partner: meta.partner,
      savedAt: nowIstString()
    };

    safeSetRaw("local", PROF_KEY, JSON.stringify(profObj));
    document.getElementById("profileSheet")?.classList.remove("open");
    syncProfileLanguageUI();

    if (typeof showToast === "function") {
      showToast(isHi ? "✓ प्रोफाइल सेव हो गया!" : "✓ Profile saved to Fasal Panna!");
    }

    trackFpEvent("profile_saved", { card: role });

    const endpoint = getEndpoint();
    if (endpoint && navigator.onLine) {
      try {
        await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({ action: "lead", ...profObj }),
          redirect: "follow",
          keepalive: true
        });
      } catch (e) {
        safeSetRaw("local", "fp_pending_lead_v14", JSON.stringify(profObj));
      }
    } else {
      safeSetRaw("local", "fp_pending_lead_v14", JSON.stringify(profObj));
    }
  };

  async function retryPendingLead() {
    const endpoint = getEndpoint();
    const raw = safeGetRaw("local", "fp_pending_lead_v14");
    if (!endpoint || !raw || !navigator.onLine) return;
    const profObj = safeParseJSON(raw, null);
    if (!profObj) return;
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ action: "lead", ...profObj }),
        credentials: "omit",
        cache: "no-store",
        redirect: "follow",
        keepalive: true
      });
      if (res && (res.ok || res.type === "opaque")) {
        safeSetRaw("local", "fp_pending_lead_v14", "");
      }
    } catch (e) {}
  }

  function maybeNudgeProfileOnce() {
    engagementSteps++;
    if (engagementSteps !== 3) return;
    if (getSavedProfile()) return;
    const lastSkip = Number(safeGetRaw("local", SKIP_KEY) || 0);
    /* Respect skip for 14 days so we never annoy farmers or Play Store reviewers */
    if (lastSkip && (Date.now() - lastSkip) < 14 * 86400000) return;
    if (document.querySelector(".sheet-backdrop.open") || document.querySelector(".modal.open")) return;
    setTimeout(() => {
      if (!document.querySelector(".sheet-backdrop.open") && !getSavedProfile()) {
        window.openProfileSheet();
      }
    }, 900);
  }

  /* ---------------- Non-Invasive Hooks into App Actions ---------------- */
  let cardTimer = null;
  function recordActiveCardDebounced(evtType) {
    clearTimeout(cardTimer);
    cardTimer = setTimeout(() => {
      const dk = (typeof currentDeckKeys !== "undefined" && Array.isArray(currentDeckKeys) && typeof curSlide === "number")
        ? currentDeckKeys[curSlide]
        : null;
      trackFpEvent(evtType || "card_view", {
        crop: dk?.cropId || (typeof cropId !== "undefined" ? cropId : ""),
        card: dk?.cardId || `slide_${typeof curSlide === "number" ? curSlide + 1 : 1}`
      });
    }, 850);
  }

  function attachHooks() {
    syncProfileLanguageUI();

    /* 1. Initial App Open */
    setTimeout(() => {
      const dk = (typeof currentDeckKeys !== "undefined" && currentDeckKeys[0]) || {};
      trackFpEvent("app_open", { crop: dk.cropId || (typeof cropId !== "undefined" ? cropId : "wheat"), card: dk.cardId || "blueprint" });
      retryPendingLead();
    }, 1400);

    /* 2. Crop Switch */
    if (typeof window.selectCrop === "function") {
      const _origSelectCrop = window.selectCrop;
      window.selectCrop = async function(id, dir) {
        const r = await _origSelectCrop.apply(this, arguments);
        trackFpEvent("crop_view", { crop: id, card: "blueprint" });
        return r;
      };
    }

    /* 3. Page Flip / Slide Navigation */
    if (typeof window.goToSlide === "function") {
      const _origGoToSlide = window.goToSlide;
      window.goToSlide = function(targetIdx, animate) {
        const prev = typeof curSlide === "number" ? curSlide : 0;
        const r = _origGoToSlide.apply(this, arguments);
        if (targetIdx !== prev) {
          recordActiveCardDebounced("card_view");
          maybeNudgeProfileOnce();
        }
        return r;
      };
    }
    if (typeof window.finish3DRig === "function") {
      const _origFinishRig = window.finish3DRig;
      window.finish3DRig = function(commit) {
        const r = _origFinishRig.apply(this, arguments);
        if (commit) {
          setTimeout(() => {
            recordActiveCardDebounced("card_view");
            maybeNudgeProfileOnce();
          }, 380);
        }
        return r;
      };
    }

    /* 4. Sheet Opens (Mandi, Weather, Search, Setup) */
    if (typeof window.openSheet === "function") {
      const _origOpenSheet = window.openSheet;
      window.openSheet = function(id) {
        if (id === "setupSheet") syncProfileLanguageUI();
        const r = _origOpenSheet.apply(this, arguments);
        if (id === "mandiSheet") trackFpEvent("mandi_open");
        else if (id === "weatherSheet") trackFpEvent("weather_open");
        else if (id === "dealerSheet") trackFpEvent("dealer_hub_open");
        return r;
      };
    }

    /* 5. Bookmarks, Language & Region Changes */
    if (typeof window.toggleBookmark === "function") {
      const _origBm = window.toggleBookmark;
      window.toggleBookmark = function(bmKey) {
        const wasSaved = typeof isBookmarked === "function" && isBookmarked(bmKey);
        const r = _origBm.apply(this, arguments);
        if (!wasSaved) {
          const parts = String(bmKey || "").split("::");
          trackFpEvent("bookmark_save", { crop: parts[0] || "", card: parts[1] || "" });
          maybeNudgeProfileOnce();
        }
        return r;
      };
    }

    if (typeof window.toggleLang === "function") {
      const _origLang = window.toggleLang;
      window.toggleLang = function() {
        const r = _origLang.apply(this, arguments);
        syncProfileLanguageUI();
        trackFpEvent("lang_switch", { card: typeof lang !== "undefined" ? lang : "" });
        return r;
      };
    }

    if (typeof window.onManualDistrictChange === "function") {
      const _origDist = window.onManualDistrictChange;
      window.onManualDistrictChange = function() {
        const r = _origDist.apply(this, arguments);
        trackFpEvent("district_change");
        return r;
      };
    }

    /* 6. Shares (WhatsApp, System Share, Visual Slip PNG) */
    document.getElementById("waDirectLink")?.addEventListener("click", () => {
      trackFpEvent("share_whatsapp", { card: typeof shareMode !== "undefined" ? shareMode : "page" });
    });
    if (typeof window.shareViaSystem === "function") {
      const _origSys = window.shareViaSystem;
      window.shareViaSystem = function() {
        trackFpEvent("share_system", { card: typeof shareMode !== "undefined" ? shareMode : "page" });
        return _origSys.apply(this, arguments);
      };
    }
    if (typeof window.shareActiveVisualPng === "function") {
      const _origPng = window.shareActiveVisualPng;
      window.shareActiveVisualPng = function() {
        trackFpEvent("share_png", { card: typeof shareMode !== "undefined" ? shareMode : "page" });
        return _origPng.apply(this, arguments);
      };
    }

    /* 7. Search Input Debounced Keyword Logger */
    const qInput = document.getElementById("qInput");
    if (qInput) {
      let qTimer = null;
      let lastLoggedQ = "";
      qInput.addEventListener("input", () => {
        clearTimeout(qTimer);
        qTimer = setTimeout(() => {
          const val = (qInput.value || "").trim().toLowerCase();
          if (val.length >= 2 && val !== lastLoggedQ) {
            lastLoggedQ = val;
            trackFpEvent("search_query", { q: val });
          }
        }, 1150);
      });
    }
  }

  /* Flush queue reliably on backgrounding or reconnect */
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") flushQueue(true);
  });
  window.addEventListener("pagehide", () => flushQueue(true));
  window.addEventListener("online", () => {
    flushQueue(false);
    retryPendingLead();
  });

  window.fpAnalytics = {
    track: trackFpEvent,
    flush: flushQueue,
    uid: uid,
    platform: platform
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", attachHooks);
  } else {
    attachHooks();
  }
})();
