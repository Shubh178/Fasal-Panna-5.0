/* =======================================================================
   FASAL PANNA v30.0 — PAN-INDIA 23-LANGUAGE ENGINE & DESKTOP WORKSPACE
   1. All Indian Scheduled Languages + English (Default: English & Hindi)
   2. High-Intent 3-Column Desktop Workspace (@media min-width: 1024px)
      on the Same Published Link (Mobile < 1024px Stays 100% Untouched!)
   ======================================================================= */
(function initFasalPannaPanIndiaAndDesktopV30() {
  const DISPLAY_LANG_KEY = "fp_display_lang_v30";
  const TRANS_CACHE_KEY  = "fp_indic_cache_v30";

  /* Complete Roster: English + All 22 Eighth-Schedule Indian Languages */
  const INDIAN_LANGUAGES = [
    { code: "en",       gt: "en",       native: "English",        en: "English (Default)",   chip: "हिं",    base: "en", region: "Global & Pan-India", primary: true },
    { code: "hi",       gt: "hi",       native: "हिन्दी",          en: "Hindi (Default)",     chip: "EN",     base: "hi", region: "North & Central India", primary: true },
    { code: "mr",       gt: "mr",       native: "मराठी",           en: "Marathi",             chip: "मराठी",   base: "en", region: "Maharashtra & Goa" },
    { code: "gu",       gt: "gu",       native: "ગુજરાતી",         en: "Gujarati",            chip: "ગુજ",    base: "en", region: "Gujarat & DNH" },
    { code: "pa",       gt: "pa",       native: "ਪੰਜਾਬੀ",          en: "Punjabi",             chip: "ਪੰਜਾਬੀ",  base: "en", region: "Punjab & Chandigarh" },
    { code: "bn",       gt: "bn",       native: "বাংলা",           en: "Bengali",             chip: "বাংলা",   base: "en", region: "West Bengal & Tripura" },
    { code: "te",       gt: "te",       native: "తెలుగు",          en: "Telugu",              chip: "తెలుగు",  base: "en", region: "Telangana & Andhra Pradesh" },
    { code: "ta",       gt: "ta",       native: "தமிழ்",           en: "Tamil",               chip: "தமிழ்",   base: "en", region: "Tamil Nadu & Puducherry" },
    { code: "kn",       gt: "kn",       native: "ಕನ್ನಡ",           en: "Kannada",             chip: "ಕನ್ನಡ",   base: "en", region: "Karnataka" },
    { code: "ml",       gt: "ml",       native: "മലയാളം",         en: "Malayalam",           chip: "മലയാ",   base: "en", region: "Kerala & Lakshadweep" },
    { code: "or",       gt: "or",       native: "ଓଡ଼ିଆ",           en: "Odia",                chip: "ଓଡ଼ିଆ",   base: "en", region: "Odisha" },
    { code: "as",       gt: "as",       native: "অসমীয়া",         en: "Assamese",            chip: "অসমী",   base: "en", region: "Assam & Northeast" },
    { code: "ur",       gt: "ur",       native: "اردو",            en: "Urdu",                chip: "اردو",   base: "en", region: "J&K, Telangana, UP", rtl: true },
    { code: "mai",      gt: "mai",      native: "मैथिली",          en: "Maithili",            chip: "मैथिली",  base: "hi", region: "Bihar & Mithila" },
    { code: "gom",      gt: "gom",      native: "कोंकणी",          en: "Konkani",             chip: "कोंकणी",  base: "en", region: "Goa & Konkan" },
    { code: "ne",       gt: "ne",       native: "नेपाली",          en: "Nepali",              chip: "नेपाली",  base: "hi", region: "Sikkim & Darjeeling" },
    { code: "sa",       gt: "sa",       native: "संस्कृतम्",        en: "Sanskrit",            chip: "संस्कृत", base: "hi", region: "Classical Pan-India" },
    { code: "doi",      gt: "doi",      native: "डोगरी",           en: "Dogri",               chip: "डोगरी",   base: "hi", region: "Jammu & Himachal" },
    { code: "sd",       gt: "sd",       native: "सिन्धी / سنڌي",   en: "Sindhi",              chip: "सिन्धी",  base: "en", region: "Gujarat, RJ & MH" },
    { code: "ks",       gt: "ur",       native: "कॉशुर / کٲشُر",  en: "Kashmiri",            chip: "कॉशुर",   base: "en", region: "Jammu & Kashmir", rtl: true },
    { code: "mni-Mtei", gt: "mni-Mtei", native: "মৈতৈলোন্",        en: "Manipuri (Meitei)",   chip: "মৈতৈ",   base: "en", region: "Manipur" },
    { code: "brx",      gt: "hi",       native: "बर' (Bodo)",      en: "Bodo",                chip: "बर'",    base: "hi", region: "Assam (Bodoland)" },
    { code: "sat",      gt: "sat",      native: "ᱥᱟᱱᱛᱟᱲᱤ",         en: "Santali",             chip: "ᱥᱟᱱᱛᱟᱲᱤ", base: "en", region: "Jharkhand, Odisha, WB" }
  ];

  /* Native UI Chrome Dictionary for Major Indian Scripts */
  const UI_DICT = {
    en: { title: "Fasal Panna", crop: "Crop Guide", news: "60w News", comm: "Community", feed: "Feed", reels: "Reels", peers: "Peers", msgs: "Messages", saved: "Saved", post: "Post", tr: "Translate" },
    hi: { title: "फ़सल पन्ना", crop: "फ़सल गाइड", news: "60w ख़बरें", comm: "समुदाय", feed: "फ़ीड", reels: "रील्स", peers: "साथी", msgs: "संदेश", saved: "सेव", post: "पोस्ट", tr: "अनुवाद" },
    mr: { title: "फसल पन्ना", crop: "पीक मार्गदर्शक", news: "60w बातम्या", comm: "समुदाय", feed: "फीड", reels: "रील्स", peers: "सहकारी", msgs: "संदेश", saved: "जतन", post: "पोस्ट", tr: "भाषांतर" },
    gu: { title: "ફસલ પન્ના", crop: "પાક માર્ગદર્શિકા", news: "60w સમાચાર", comm: "સમુદાય", feed: "ફીડ", reels: "રીલ્સ", peers: "સાથીઓ", msgs: "સંદેશા", saved: "સેવ", post: "પોસ્ટ", tr: "અનુવાદ" },
    pa: { title: "ਫ਼ਸਲ ਪੰਨਾ", crop: "ਫ਼ਸਲ ਗਾਈਡ", news: "60w ਖ਼ਬਰਾਂ", comm: "ਭਾਈਚਾਰਾ", feed: "ਫੀਡ", reels: "ਰੀਲਾਂ", peers: "ਸਾਥੀ", msgs: "ਸੁਨੇਹੇ", saved: "ਸੇਵ", post: "ਪੋਸਟ", tr: "ਅਨੁਵਾਦ" },
    bn: { title: "ফসল পান্না", crop: "ফসল গাইড", news: "60w সংবাদ", comm: "কমিউনিটি", feed: "ফিড", reels: "রিলস", peers: "সঙ্গী", msgs: "বার্তা", saved: "সেভ", post: "পোস্ট", tr: "অনুবাদ" },
    te: { title: "ఫసల్ పన్నా", crop: "పంట గైడ్", news: "60w వార్తలు", comm: "కమ్యూనిటీ", feed: "ఫీడ్", reels: "రీల్స్", peers: "సభ్యులు", msgs: "సందేశాలు", saved: "సేవ్", post: "పోస్ట్", tr: "అనువదించు" },
    ta: { title: "ஃபசல் பன்னா", crop: "பயிர் வழிகாட்டி", news: "60w செய்திகள்", comm: "சமூகம்", feed: "ஃபீட்", reels: "ரீல்ஸ்", peers: "நண்பர்கள்", msgs: "செய்திகள்", saved: "சேமித்தவை", post: "பதிவு", tr: "மொழிபெயர்" },
    kn: { title: "ಫಸಲ್ ಪನ್ನಾ", crop: "ಬೆಳೆ ಮಾರ್ಗದರ್ಶಿ", news: "60w ಸುದ್ದಿ", comm: "ಸಮುದಾಯ", feed: "ಫೀಡ್", reels: "ರೀಲ್ಸ್", peers: "ಸದಸ್ಯರು", msgs: "ಸಂದೇಶ", saved: "ಉಳಿಸಿದ", post: "ಪೋಸ್ಟ್", tr: "ಅನುವಾದ" },
    ml: { title: "ഫസൽ പന്ന", crop: "വിള ഗൈഡ്", news: "60w വാർത്തകൾ", comm: "കമ്മ്യൂണിറ്റി", feed: "ഫീഡ്", reels: "റീൽസ്", peers: "അംഗങ്ങൾ", msgs: "സന്ദേശങ്ങൾ", saved: "സേവ്", post: "പോസ്റ്റ്", tr: "വിവർത്തനം" },
    or: { title: "ଫସଲ ପନ୍ନା", crop: "ଫସଲ ଗାଇଡ୍", news: "60w ଖବର", comm: "ସମ୍ପ୍ରଦାୟ", feed: "ଫିଡ୍", reels: "ରିଲ୍ସ", peers: "ସାଥୀ", msgs: "ବାର୍ତ୍ତା", saved: "ସେଭ୍", post: "ପୋଷ୍ଟ", tr: "ଅନୁବାଦ" },
    as: { title: "ফচল পান্না", crop: "শস্য গাইড", news: "60w বাতৰি", comm: "সমুদায়", feed: "ফিড", reels: "ৰিলছ", peers: "সতীৰ্থ", msgs: "বাৰ্তা", saved: "ছেভ", post: "পোষ্ট", tr: "অনুবাদ" },
    ur: { title: "فصل پنہ", crop: "فصل گائیڈ", news: "60w خبریں", comm: "کمیونٹی", feed: "فیڈ", reels: "ریلز", peers: "ساتھی", msgs: "پیغامات", saved: "محفوظ", post: "پوسٹ", tr: "ترجمہ" }
  };

  let displayLang = "en";
  let transCache = {};
  let langSearchQ = "";
  let domTranslateTimer = null;
  let deskSyncTimer = null;

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function ic(name, sz) {
    return (window.FP_UI && window.FP_UI.icon) ? window.FP_UI.icon(name, sz || 15) : "";
  }

  function getLangMeta(code) {
    return INDIAN_LANGUAGES.find(l => l.code === code) || INDIAN_LANGUAGES[0];
  }

  function loadLanguageState() {
    try { transCache = JSON.parse(localStorage.getItem(TRANS_CACHE_KEY) || "{}") || {}; } catch (e) { transCache = {}; }
    try {
      const saved = localStorage.getItem(DISPLAY_LANG_KEY);
      if (saved && INDIAN_LANGUAGES.some(l => l.code === saved)) {
        displayLang = saved;
        return;
      }
      const p12 = JSON.parse(localStorage.getItem("fp_prefs_v12") || "{}");
      if (p12 && (p12.lang === "hi" || p12.lang === "en")) displayLang = p12.lang;
    } catch (e) {}
  }

  function saveTransCache() {
    try {
      const keys = Object.keys(transCache);
      if (keys.length > 420) {
        keys.slice(0, 120).forEach(k => delete transCache[k]);
      }
      localStorage.setItem(TRANS_CACHE_KEY, JSON.stringify(transCache));
    } catch (e) {}
  }

  /* ---------------- Resilient Client Neural Translation (Zero Server Error!) ---------------- */
  async function translateRawText(rawText, targetGtCode) {
    const clean = String(rawText || "").trim();
    if (!clean || clean.length < 2) return clean;
    const cKey = targetGtCode + "::" + clean.slice(0, 140) + "::" + clean.length;
    if (transCache[cKey]) return transCache[cKey];
    if (!navigator.onLine) return clean;

    /* 1. Primary: Google GTX JSON endpoint (fast, supports all 22 Indian languages) */
    try {
      const ctrl = new AbortController();
      const tm = setTimeout(() => ctrl.abort(), 5500);
      const u = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${encodeURIComponent(targetGtCode)}&dt=t&q=${encodeURIComponent(clean)}`;
      const res = await fetch(u, { signal: ctrl.signal });
      clearTimeout(tm);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data) && Array.isArray(data[0])) {
          const out = data[0].map(seg => (seg && seg[0]) ? String(seg[0]) : "").join("").trim();
          if (out) {
            transCache[cKey] = out;
            saveTransCache();
            return out;
          }
        }
      }
    } catch (e) {}

    /* 2. Secondary: MyMemory fallback */
    try {
      const ctrl2 = new AbortController();
      const tm2 = setTimeout(() => ctrl2.abort(), 5500);
      const pair = `en|${targetGtCode}`;
      const res2 = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(clean.slice(0, 480))}&langpair=${encodeURIComponent(pair)}`, { signal: ctrl2.signal });
      clearTimeout(tm2);
      if (res2.ok) {
        const j = await res2.json();
        const out2 = (j && j.responseData && j.responseData.translatedText) ? String(j.responseData.translatedText).trim() : "";
        if (out2 && !out2.includes("MYMEMORY WARNING")) {
          transCache[cKey] = out2;
          saveTransCache();
          return out2;
        }
      }
    } catch (e) {}

    return clean;
  }

  /* Translate visible content nodes smoothly when an additional Indian language (mr, ta, te, bn, gu, pa, kn, ml, or, as, ur...) is active */
  async function translateVisibleViewportNodes() {
    const meta = getLangMeta(displayLang);
    applyNativeChromeDictionary(meta);
    syncDesktopSidebars();

    if (meta.code === "en" || meta.code === "hi" || !navigator.onLine) return;

    const selectors = [
      "#stageWrap .slide.active .ctitle",
      "#stageWrap .slide.active .csub",
      "#stageWrap .slide.active .b-txt",
      "#stageWrap .slide.active .rx-note",
      "#newsSlidesHost .slide.active .nheadline",
      "#newsSlidesHost .slide.active .nsummary",
      "#newsSlidesHost .slide.active .ntake-txt",
      "#vadSambadStage .vs-text",
      "#vadSambadStage .vs-poll-q",
      "#vadSambadStage .vs-poll-otxt"
    ];

    const nodes = [];
    selectors.forEach(sel => {
      document.querySelectorAll(sel).forEach(el => {
        if (el.getAttribute("data-tr-lang") === meta.code) return;
        const txt = (el.getAttribute("data-orig-txt") || el.textContent || "").trim();
        if (txt.length >= 4 && nodes.length < 18) {
          if (!el.getAttribute("data-orig-txt")) el.setAttribute("data-orig-txt", txt);
          nodes.push({ el, txt });
        }
      });
    });

    if (!nodes.length) return;

    /* Batch up to 6 nodes in parallel without straining mobile connections */
    for (let i = 0; i < nodes.length; i += 6) {
      if (getLangMeta(displayLang).code !== meta.code) return;
      const chunk = nodes.slice(i, i + 6);
      await Promise.allSettled(chunk.map(async item => {
        const tr = await translateRawText(item.txt, meta.gt);
        if (tr && item.el.isConnected && getLangMeta(displayLang).code === meta.code) {
          item.el.setAttribute("data-tr-lang", meta.code);
          if (meta.rtl) item.el.setAttribute("dir", "rtl");
          else item.el.removeAttribute("dir");
          /* Preserve clickable @mentions & #hashtags inside Community post text */
          if (item.el.classList.contains("vs-text")) {
            item.el.innerHTML = esc(tr)
              .replace(/@([a-z0-9._]{3,20})/gi, '<span class="vs-handle-tag" data-mention-handle="$1">@$1</span>')
              .replace(/(#[A-Za-z0-9_\u0900-\u097F]+)/g, '<span class="vs-hash">$1</span>');
          } else {
            item.el.textContent = tr;
          }
        }
      }));
    }
  }

  function scheduleViewportTranslation() {
    clearTimeout(domTranslateTimer);
    domTranslateTimer = setTimeout(translateVisibleViewportNodes, 180);
  }

  function applyNativeChromeDictionary(meta) {
    const btn = document.getElementById("langBtn");
    if (btn) {
      btn.innerHTML = `${ic("globe", 12)} <span>${esc(meta.code === "en" ? "EN / हिं" : meta.native.split(" ")[0])}</span>`;
      btn.title = `Language: ${meta.en} (Tap for All Indian Languages)`;
    }
    const dict = UI_DICT[meta.code] || (meta.base === "hi" ? UI_DICT.hi : UI_DICT.en);
    if (!dict) return;

    const map = {
      appTitle: dict.title,
      fpLblCropTab: dict.crop,
      fpLblNewsTab: dict.news,
      fpLblVadTab: dict.comm,
      vsFabLbl: dict.post
    };
    Object.keys(map).forEach(id => {
      const el = document.getElementById(id);
      if (el && map[id]) el.textContent = map[id];
    });

    const filterMap = { all: dict.feed, videos: dict.reels, peers: dict.peers, inbox: dict.msgs, pinned: dict.saved };
    Object.keys(filterMap).forEach(fid => {
      document.querySelectorAll(`#vadTopicRail [data-vf="${fid}"] span:nth-of-type(1)`).forEach(sp => {
        if (filterMap[fid]) sp.textContent = filterMap[fid];
      });
    });
  }

  function selectIndianLanguage(langCode) {
    const meta = getLangMeta(langCode);
    displayLang = meta.code;
    try { localStorage.setItem(DISPLAY_LANG_KEY, displayLang); } catch (e) {}

    /* Sync underlying core base language ('en' or 'hi') safely so all 66 [lang] lookups stay 100% valid! */
    const desiredBase = meta.base === "hi" ? "hi" : "en";
    try {
      if (typeof lang !== "undefined" && lang !== desiredBase) {
        if (typeof window.origToggleLangV30 === "function") {
          window.origToggleLangV30();
        }
      } else {
        /* Clear any previously translated DOM nodes back to clean base before re-translating */
        document.querySelectorAll("[data-orig-txt]").forEach(el => {
          el.removeAttribute("data-tr-lang");
          el.removeAttribute("dir");
          if (!el.classList.contains("vs-text")) {
            el.textContent = el.getAttribute("data-orig-txt");
          }
        });
        if (window.fpVadSambad && document.getElementById("fpTabVadBtn")?.classList.contains("on")) {
          const activeF = window.fpVadSambad.getActiveFilter ? window.fpVadSambad.getActiveFilter() : "all";
          window.fpVadSambad.openFilter(activeF);
        }
      }
    } catch (e) {}

    applyNativeChromeDictionary(meta);
    document.getElementById("fpLangSheet")?.classList.remove("open");
    renderLangPickerGrid();
    scheduleViewportTranslation();

    if (typeof showToast === "function") {
      showToast(`🌐 ${meta.native} (${meta.en})`);
    }
  }

  /* ---------------- Pan-India Language Studio Sheet ---------------- */
  function renderLangPickerGrid() {
    const grid = document.getElementById("fpLangGridHost");
    if (!grid) return;
    const q = langSearchQ.trim().toLowerCase();
    const list = INDIAN_LANGUAGES.filter(l => {
      if (l.primary && !q) return false; // Pinned prominently at top
      if (!q) return true;
      return `${l.native} ${l.en} ${l.region} ${l.code}`.toLowerCase().includes(q);
    });

    document.getElementById("fpLangDefEn")?.classList.toggle("on", displayLang === "en");
    document.getElementById("fpLangDefHi")?.classList.toggle("on", displayLang === "hi");

    grid.innerHTML = list.map(l => `
      <button type="button" class="fp-lcard ${displayLang === l.code ? "on" : ""}" data-pick-iloc="${esc(l.code)}">
        <div class="fp-lc-top">
          <strong>${esc(l.native)}</strong>
          ${displayLang === l.code ? '<span class="fp-lc-chk">✓</span>' : ""}
        </div>
        <div class="fp-lc-sub">${esc(l.en)}</div>
        <div class="fp-lc-reg">${esc(l.region)}</div>
      </button>
    `).join("") || `<div style="grid-column:1/-1;padding:18px;text-align:center;color:#64748b;font-size:.8rem">No matching language found.</div>`;

    grid.querySelectorAll("[data-pick-iloc]").forEach(btn => {
      btn.addEventListener("click", () => selectIndianLanguage(btn.getAttribute("data-pick-iloc")));
    });
  }

  function openLanguageStudioSheet() {
    langSearchQ = "";
    const inp = document.getElementById("fpLangSearchInp");
    if (inp) inp.value = "";
    renderLangPickerGrid();
    document.getElementById("fpLangSheet")?.classList.add("open");
  }

  /* ---------------- Dedicated 3-Column Desktop Workspace (>= 1024px) ---------------- */
  function mountLanguageAndDesktopDOM() {
    /* 1. Language Studio Modal */
    const modalHost = document.createElement("div");
    modalHost.innerHTML = `
      <div class="sheet-backdrop vs-pop-backdrop" id="fpLangSheet" onclick="if(event.target===this)this.classList.remove('open')">
        <div class="sheet vs-pop-box fp-lang-modal">
          <div class="vs-pop-hdr">
            <div>
              <h3 style="font-size:.94rem;font-weight:900;color:#fff">🌐 Choose Language • भाषा चुनें</h3>
              <div style="font-size:.69rem;color:#bfdbfe;margin-top:2px">Default: English &amp; हिन्दी • All 22 Indian Languages Supported</div>
            </div>
            <button type="button" class="vs-pop-close" onclick="document.getElementById('fpLangSheet').classList.remove('open')">✕</button>
          </div>

          <div style="padding:10px 12px 0">
            <div style="font-size:.66rem;font-weight:850;color:#64748b;text-transform:uppercase;letter-spacing:.4px;margin-bottom:6px">Primary Defaults (Instant Switch)</div>
            <div class="fp-lang-defaults">
              <button type="button" class="fp-ldef-btn" id="fpLangDefEn">
                <div><strong>English</strong><small>Global Default</small></div>
                <span>EN</span>
              </button>
              <button type="button" class="fp-ldef-btn" id="fpLangDefHi">
                <div><strong>हिन्दी</strong><small>भारतीय डिफ़ॉल्ट</small></div>
                <span>हिं</span>
              </button>
            </div>

            <div class="vs-ps-inp-wrap" style="margin:10px 0 8px">
              <span>🔍</span>
              <input type="search" id="fpLangSearchInp" placeholder="Search Marathi, Tamil, Telugu, Bengali, Gujarati, Punjabi, Urdu...">
            </div>

            <div style="font-size:.66rem;font-weight:850;color:#64748b;text-transform:uppercase;letter-spacing:.4px;margin-bottom:6px">All Scheduled Indian Languages</div>
            <div class="fp-lang-grid" id="fpLangGridHost"></div>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(modalHost);

    document.getElementById("fpLangDefEn")?.addEventListener("click", () => selectIndianLanguage("en"));
    document.getElementById("fpLangDefHi")?.addEventListener("click", () => selectIndianLanguage("hi"));
    document.getElementById("fpLangSearchInp")?.addEventListener("input", e => {
      langSearchQ = e.target.value || "";
      renderLangPickerGrid();
    });

    /* Override global toggleLang cleanly: opens Pan-India Language Studio (Shift+Click instant swaps EN/HI) */
    if (typeof window.toggleLang === "function" && !window.origToggleLangV30) {
      window.origToggleLangV30 = window.toggleLang;
      window.toggleLang = function(ev) {
        if (ev && ev.shiftKey) {
          selectIndianLanguage(displayLang === "en" ? "hi" : "en");
          return;
        }
        openLanguageStudioSheet();
      };
    }

    /* 2. Mount Desktop Left & Right Rails Beside .app (Hidden via CSS on < 1024px Mobile!) */
    const appEl = document.querySelector(".app");
    if (!appEl || document.getElementById("fpDeskLeftRail")) return;

    const leftRail = document.createElement("aside");
    leftRail.id = "fpDeskLeftRail";
    leftRail.className = "fp-desk-rail left";
    leftRail.setAttribute("aria-label", "Desktop Navigation");

    const rightRail = document.createElement("aside");
    rightRail.id = "fpDeskRightRail";
    rightRail.className = "fp-desk-rail right";
    rightRail.setAttribute("aria-label", "Live Market, Weather & Peers");

    appEl.insertAdjacentElement("beforebegin", leftRail);
    appEl.insertAdjacentElement("afterend", rightRail);

    renderDesktopRailsSkeleton(leftRail, rightRail);
    syncDesktopSidebars();
  }

  function renderDesktopRailsSkeleton(leftRail, rightRail) {
    leftRail.innerHTML = `
      <div class="fpd-brand-card" id="fpdBrandHome">
        <div class="fpd-bmark">
          <svg viewBox="0 0 24 24"><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.4 19 2c1 2 2 4.2 2 8 0 5.5-4.8 10-10 10Z"/><path d="M2 21c0-3 1.9-5.4 5.1-6C9.5 14.5 12 13 13 12"/></svg>
        </div>
        <div style="min-width:0;flex:1">
          <div class="fpd-btitle"><span id="fpdTitleTxt">Fasal Panna</span> <i class="fpd-online-pip"></i></div>
          <div class="fpd-bsub">Smart Farming • 60w • Community</div>
        </div>
      </div>

      <div class="fpd-ctx-pills">
        <button type="button" class="fpd-cpill" onclick="openSheet('geoSheet')">📍 <span id="fpdLocTxt">Jaipur, RJ</span></button>
        <button type="button" class="fpd-cpill" onclick="openSheet('setupSheet')">⚙️ <span id="fpdUnitTxt">1 Acre</span></button>
      </div>

      <nav class="fpd-vnav" aria-label="Main Verticals">
        <div class="fpd-sec-lbl">PLATFORM VERTICALS</div>
        <button type="button" class="fpd-vbtn on" id="fpdNavCrop" onclick="window.fpSwitchVertical('crop')">
          <span class="fpd-vico crop">🌾</span>
          <span class="fpd-vlbl" id="fpdLblCrop">Crop &amp; IPM Guide</span>
          <kbd>1</kbd>
        </button>
        <button type="button" class="fpd-vbtn" id="fpdNavNews" onclick="window.fpSwitchVertical('news')">
          <span class="fpd-vico news">📰</span>
          <span class="fpd-vlbl" id="fpdLblNews">60w Agri News</span>
          <span class="fpd-vcnt" id="fpdCntNews">35</span>
        </button>
        <button type="button" class="fpd-vbtn" id="fpdNavVad" onclick="window.fpSwitchVertical('vad')">
          <span class="fpd-vico vad">🌐</span>
          <span class="fpd-vlbl" id="fpdLblVad">Community Hub</span>
          <span class="fpd-vcnt vad" id="fpdCntVad">7</span>
        </button>
      </nav>

      <div class="fpd-subnav-card" id="fpdContextSubnav"></div>

      <div class="fpd-spacer"></div>

      <div class="fpd-bottom-dock">
        <button type="button" class="fpd-lang-bar" id="fpdOpenLangBtn">
          <span>🌐</span>
          <div style="min-width:0;flex:1;text-align:left">
            <strong id="fpdActiveLangName">English (Default)</strong>
            <small>22 Indian Languages • Switch ▾</small>
          </div>
        </button>

        <div class="fpd-me-card" id="fpdMeCardBtn">
          <img id="fpdMeAv" src="./icon-192.png" alt="">
          <div style="min-width:0;flex:1">
            <strong id="fpdMeName">Claim @username</strong>
            <small id="fpdMeHandle">5-sec instant setup →</small>
          </div>
          <span class="fpd-me-gear">⚙️</span>
        </div>
      </div>
    `;

    rightRail.innerHTML = `
      <div class="fpd-search-card">
        <div class="fpd-omnibox" onclick="openSheet('searchSheet')">
          <span>🔍</span>
          <span>Search @username, 40 crops, hybrids...</span>
          <kbd>/</kbd>
        </div>
      </div>

      <section class="fpd-widget pulse-widget">
        <div class="fpd-whdr">
          <strong>📊 Regional Market &amp; Spray Pulse</strong>
          <span class="fpd-live-tag">LIVE</span>
        </div>
        <div class="fpd-pulse-tile mandi" onclick="openSheet('mandiSheet')">
          <div class="fpd-pt-lbl">APMC Mandi &amp; MSP</div>
          <div class="fpd-pt-val" id="fpdMandiQuote">Jaipur • Mustard ₹9,160/Q</div>
          <div class="fpd-pt-sub" id="fpdMandiDelta">+₹115 • View 40-crop board →</div>
        </div>
        <div class="fpd-pulse-tile wx" onclick="openSheet('weatherSheet')">
          <div class="fpd-pt-lbl">7-Day Field &amp; Spray Window</div>
          <div class="fpd-pt-val" id="fpdWxQuote">22°C • Spray OK</div>
          <div class="fpd-pt-sub">Open hourly rain &amp; wind radar →</div>
        </div>
      </section>

      <section class="fpd-widget">
        <div class="fpd-whdr">
          <strong>👥 Active Community Peers</strong>
          <button type="button" class="fpd-wlink" id="fpdSeeAllPeersBtn">See all →</button>
        </div>
        <div class="fpd-peers-mini" id="fpdPeersList"></div>
      </section>

      <section class="fpd-widget">
        <div class="fpd-whdr">
          <strong>⚡ 60w Agri-Business Wire</strong>
          <button type="button" class="fpd-wlink" onclick="window.fpSwitchVertical('news')">Read all →</button>
        </div>
        <div class="fpd-wire-list" id="fpdNewsWire"></div>
      </section>

      <section class="fpd-qr-footer" onclick="openAppShare()">
        <canvas id="fpdMiniQrCanvas" width="54" height="54"></canvas>
        <div style="min-width:0;flex:1">
          <strong>📲 Open on Mobile Phone</strong>
          <small>Scan QR for offline field PWA • fasalpanna.in</small>
        </div>
      </section>
    `;

    document.getElementById("fpdBrandHome")?.addEventListener("click", () => window.fpSwitchVertical && window.fpSwitchVertical("crop"));
    document.getElementById("fpdOpenLangBtn")?.addEventListener("click", openLanguageStudioSheet);
    document.getElementById("fpdMeCardBtn")?.addEventListener("click", () => window.openGlobalIdentityHub && window.openGlobalIdentityHub());
    document.getElementById("fpdSeeAllPeersBtn")?.addEventListener("click", () => {
      if (window.fpVadSambad) window.fpVadSambad.openFilter("peers");
    });

    /* Desktop Keyboard Shortcuts: '/' opens Search, '1/2/3' switches Verticals when not typing */
    window.addEventListener("keydown", e => {
      if (window.innerWidth < 1024) return;
      const tag = document.activeElement?.tagName || "";
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || document.querySelector(".sheet-backdrop.open")) return;
      if (e.key === "/") { e.preventDefault(); if (typeof openSheet === "function") openSheet("searchSheet"); }
      else if (e.key === "1") window.fpSwitchVertical && window.fpSwitchVertical("crop");
      else if (e.key === "2") window.fpSwitchVertical && window.fpSwitchVertical("news");
      else if (e.key === "3") window.fpSwitchVertical && window.fpSwitchVertical("vad");
    });

    /* Draw crisp mini QR in right rail */
    setTimeout(() => {
      const qrCv = document.getElementById("fpdMiniQrCanvas");
      if (qrCv && typeof drawQrToCanvas === "function") {
        drawQrToCanvas(qrCv, "https://fasalpanna.in/", 54, "#0b2218");
      }
    }, 350);
  }

  function syncDesktopSidebars() {
    if (window.innerWidth < 1024) return;
    const leftRail = document.getElementById("fpDeskLeftRail");
    if (!leftRail) return;

    const curV = document.body.getAttribute("data-vertical") || "crop";
    const meta = getLangMeta(displayLang);
    const dict = UI_DICT[meta.code] || (meta.base === "hi" ? UI_DICT.hi : UI_DICT.en);

    document.getElementById("fpdTitleTxt").textContent = dict.title || "Fasal Panna";
    document.getElementById("fpdLblCrop").textContent  = dict.crop || "Crop Guide";
    document.getElementById("fpdLblNews").textContent  = dict.news || "60w News";
    document.getElementById("fpdLblVad").textContent   = dict.comm || "Community";

    document.getElementById("fpdNavCrop")?.classList.toggle("on", curV === "crop");
    document.getElementById("fpdNavNews")?.classList.toggle("on", curV === "news");
    document.getElementById("fpdNavVad")?.classList.toggle("on", curV === "vad");

    const locTxt = document.getElementById("locDistLabel")?.textContent?.replace("▾", "").trim() || "Jaipur, RJ";
    const unitTxt = document.getElementById("setupSummary")?.textContent?.replace("▾", "").trim() || "1 Acre";
    document.getElementById("fpdLocTxt").textContent = locTxt;
    document.getElementById("fpdUnitTxt").textContent = unitTxt;

    const nCnt = document.getElementById("fpNewsCntBadge")?.textContent || "";
    const vCnt = document.getElementById("fpVadCntBadge")?.textContent || "";
    if (nCnt) document.getElementById("fpdCntNews").textContent = nCnt;
    if (vCnt) document.getElementById("fpdCntVad").textContent = vCnt;

    document.getElementById("fpdActiveLangName").textContent = `${meta.native} (${meta.en.split(" ")[0]})`;

    /* Sync Member Identity Card at bottom-left */
    const prof = (window.fpVadSambad && window.fpVadSambad.getProfile) ? window.fpVadSambad.getProfile() : null;
    const meAv = document.getElementById("fpdMeAv");
    const meNm = document.getElementById("fpdMeName");
    const meHd = document.getElementById("fpdMeHandle");
    if (prof && prof.name) {
      if (meAv) meAv.src = prof.avatar || "./icon-192.png";
      if (meNm) meNm.textContent = prof.name + (prof.verified ? " ✓" : "");
      if (meHd) meHd.textContent = "@" + prof.username + " • Account";
    } else {
      if (meAv) meAv.src = "./icon-192.png";
      if (meNm) meNm.textContent = "Claim @username";
      if (meHd) meHd.textContent = "5-sec instant setup →";
    }

    /* Sync Contextual Sub-Navigation on Left Rail */
    const subHost = document.getElementById("fpdContextSubnav");
    if (subHost) {
      if (curV === "vad" && window.fpVadSambad) {
        const actF = window.fpVadSambad.getActiveFilter ? window.fpVadSambad.getActiveFilter() : "all";
        const items = [
          { id: "all",    ico: "feed",  lbl: dict.feed || "Feed" },
          { id: "videos", ico: "reel",  lbl: dict.reels || "Reels" },
          { id: "peers",  ico: "users", lbl: dict.peers || "Peers" },
          { id: "inbox",  ico: "mail",  lbl: dict.msgs || "Messages" },
          { id: "pinned", ico: "pin",   lbl: dict.saved || "Saved" },
          { id: "deck3d", ico: "flip",  lbl: "Card Deck" }
        ];
        subHost.innerHTML = `
          <div class="fpd-sec-lbl">COMMUNITY VIEWS</div>
          <div class="fpd-sub-list">
            ${items.map(it => `<button type="button" class="fpd-sbtn ${actF === it.id ? "on" : ""}" data-desk-vf="${it.id}">${ic(it.ico, 15)} <span>${esc(it.lbl)}</span></button>`).join("")}
          </div>
          <button type="button" class="fpd-primary-cta" id="fpdNewPostBtn">${ic("plus", 15)} <span>Create Post / Reel</span></button>
        `;
        subHost.querySelectorAll("[data-desk-vf]").forEach(b => {
          b.addEventListener("click", () => window.fpVadSambad.openFilter(b.getAttribute("data-desk-vf")));
        });
        document.getElementById("fpdNewPostBtn")?.addEventListener("click", () => window.fpVadSambad.openComposer("text"));
      } else if (curV === "news") {
        const nTopics = Array.from(document.querySelectorAll("#newsTopicRail .ntopic-pill"));
        subHost.innerHTML = `
          <div class="fpd-sec-lbl">60W NEWS DESKS</div>
          <div class="fpd-sub-list">
            ${nTopics.map((el, idx) => `<button type="button" class="fpd-sbtn ${el.classList.contains("on") ? "on" : ""}" data-desk-nt="${idx}">${esc(el.textContent.trim())}</button>`).join("")}
          </div>
          <button type="button" class="fpd-primary-cta news" onclick="window.fpLiveNews&&window.fpLiveNews.refresh()">↻ Sync Live Agri RSS</button>
        `;
        subHost.querySelectorAll("[data-desk-nt]").forEach(b => {
          b.addEventListener("click", () => {
            const target = document.querySelectorAll("#newsTopicRail .ntopic-pill")[Number(b.getAttribute("data-desk-nt"))];
            target?.click();
            setTimeout(syncDesktopSidebars, 60);
          });
        });
      } else {
        const savedCnt = document.getElementById("lblSavedBtn")?.textContent || "0";
        subHost.innerHTML = `
          <div class="fpd-sec-lbl">AGRONOMY WORKSPACE</div>
          <div class="fpd-sub-list">
            <button type="button" class="fpd-sbtn" onclick="openSheet('mandiSheet')">📊 <span>Mandi Bhav &amp; MSP</span></button>
            <button type="button" class="fpd-sbtn" onclick="openSheet('weatherSheet')">🌦️ <span>7-Day Spray Weather</span></button>
            <button type="button" class="fpd-sbtn" onclick="onSavedToolbarTap()">🔖 <span>Saved Deck (${esc(savedCnt)})</span></button>
            <button type="button" class="fpd-sbtn" onclick="openUnifiedNotificationHub()">🔔 <span>Live Field Alerts</span></button>
            <button type="button" class="fpd-sbtn" onclick="toggleSun()">☀️ <span>High-Contrast Mode</span></button>
          </div>
        `;
      }
    }

    /* Sync Right Rail: Mandi, Weather, Active Peers & Live 60w Headlines */
    const mTxt = document.getElementById("mandiTickerTxt")?.textContent || "";
    const mDel = document.getElementById("mandiTickerDelta")?.textContent || "";
    const wTxt = document.getElementById("wxStripTxt")?.textContent?.replace("›", "").trim() || "";
    if (mTxt) document.getElementById("fpdMandiQuote").textContent = mTxt;
    if (mDel) document.getElementById("fpdMandiDelta").textContent = `${mDel} vs benchmark • View 40 crops →`;
    if (wTxt) document.getElementById("fpdWxQuote").textContent = wTxt;

    const peersBox = document.getElementById("fpdPeersList");
    if (peersBox && window.fpVadSambad && window.fpVadSambad.getPeers) {
      const peers = window.fpVadSambad.getPeers().slice(0, 4);
      peersBox.innerHTML = peers.map(p => {
        const h = window.fpVadSambad.normalizeHandle(p.username, p.name, p.uid);
        return `
          <div class="fpd-peer-row" data-desk-puid="${esc(p.uid)}">
            <img src="${esc(p.avatar || "./icon-192.png")}" alt="">
            <div style="min-width:0;flex:1">
              <strong>${esc(p.name)}${p.verified ? " ✓" : ""}</strong>
              <small>@${esc(h)} • ${esc((p.location || "India").split(",")[0])}</small>
            </div>
            <span class="fpd-pview">View</span>
          </div>`;
      }).join("");
      peersBox.querySelectorAll("[data-desk-puid]").forEach(row => {
        row.addEventListener("click", () => {
          window.fpVadSambad.open();
          setTimeout(() => window.fpVadSambad.openMember(row.getAttribute("data-desk-puid")), 60);
        });
      });
    }

    const wireBox = document.getElementById("fpdNewsWire");
    if (wireBox) {
      let stories = [];
      try {
        const cachedN = JSON.parse(localStorage.getItem("fp_live_news_v16_3") || localStorage.getItem("fp_live_news_v15") || "null");
        if (cachedN && Array.isArray(cachedN.items)) stories = cachedN.items.slice(0, 3);
      } catch (e) {}
      if (!stories.length) {
        document.querySelectorAll("#newsSlidesHost .nheadline").forEach((el, idx) => {
          if (idx < 3) stories.push({ title: el.textContent, source: "60w Desk" });
        });
      }
      if (stories.length) {
        wireBox.innerHTML = stories.map(st => {
          const t = typeof st.title === "object" ? (meta.base === "hi" ? (st.title.hi || st.title.en) : (st.title.en || st.title.hi)) : st.title;
          return `
            <div class="fpd-wire-item" onclick="window.fpSwitchVertical('news')">
              <small>${esc(st.source || "Verified Desk")}</small>
              <div>${esc(String(t || "").slice(0, 88))}${String(t || "").length > 88 ? "…" : ""}</div>
            </div>`;
        }).join("");
      } else {
        wireBox.innerHTML = `<div class="fpd-wire-item" onclick="window.fpSwitchVertical('news')"><small>Live Agri Desk</small><div>Open 60-word verified agriculture, FPO &amp; startup news →</div></div>`;
      }
    }
  }

  function scheduleDesktopSync() {
    clearTimeout(deskSyncTimer);
    deskSyncTimer = setTimeout(syncDesktopSidebars, 110);
  }

  /* Public API for 1-Tap Post Translation & Language Studio */
  window.fpIndicLang = {
    openPicker: openLanguageStudioSheet,
    getCode: () => displayLang,
    getMeta: () => getLangMeta(displayLang),
    setLanguage: selectIndianLanguage,
    translateSingleText: async rawText => {
      const meta = getLangMeta(displayLang);
      /* If user is in English and post has Devanagari/Indic script -> translate to English;
         If user is in English and post is English -> translate to Hindi;
         Otherwise translate into user's active Indian language! */
      let targetMeta = meta;
      if (meta.code === "en") {
        const hasIndic = /[\u0900-\u0D7F\u0600-\u06FF]/.test(String(rawText || ""));
        targetMeta = hasIndic ? getLangMeta("en") : getLangMeta("hi");
      }
      const out = await translateRawText(rawText, targetMeta.gt);
      return {
        text: out,
        langCode: targetMeta.code,
        langLabel: targetMeta.native,
        rtl: Boolean(targetMeta.rtl)
      };
    }
  };

  function bootPanIndiaAndDesktop() {
    loadLanguageState();
    setTimeout(() => {
      mountLanguageAndDesktopDOM();
      applyNativeChromeDictionary(getLangMeta(displayLang));
      scheduleViewportTranslation();

      if (typeof MutationObserver !== "undefined") {
        const appNode = document.querySelector(".app");
        if (appNode) {
          new MutationObserver(() => {
            scheduleDesktopSync();
            if (displayLang !== "en" && displayLang !== "hi") {
              scheduleViewportTranslation();
            }
          }).observe(appNode, { childList: true, subtree: true });
        }
        new MutationObserver(scheduleDesktopSync).observe(document.body, { attributes: true, attributeFilter: ["data-vertical", "class"] });
      }
      window.addEventListener("resize", scheduleDesktopSync);
    }, 150);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bootPanIndiaAndDesktop);
  else bootPanIndiaAndDesktop();
})();
