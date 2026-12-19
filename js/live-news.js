/* =======================================================================
   FASAL PANNA v15.0 — SEPARATE LIVE 60-WORD AGRI & ENTREPRENEURSHIP TAB
   - Dedicated Inshorts-style vertical 60-word deck + horizontal topic swipe
   - Genuine Indian publisher allowlist + Apps Script NewsPins & RSS sync
   ======================================================================= */
(function initFasalPannaLiveNews() {
  const NEWS_CACHE_KEY = "fp_live_news_v15";
  const NEWS_BM_KEY    = "fp_news_saved_v15";
  const AUTO_REFRESH_MS = 20 * 60 * 1000;

  const TRUSTED_DOMAINS = [
    "pib.gov.in", "thehindubusinessline.com", "inc42.com", "yourstory.com",
    "krishijagran.com", "ruralvoice.in", "financialexpress.com",
    "downtoearth.org.in", "icar.org.in", "nabard.org", "apeda.gov.in"
  ];

  const TOPICS = [
    { id: "all",      icon: "⚡", en: "All Live",            hi: "सभी ताज़ा" },
    { id: "startups", icon: "🚀", en: "Startups & Funding",  hi: "स्टार्टअप व फंडिंग" },
    { id: "fpo",      icon: "🏭", en: "FPO & Processing",    hi: "FPO व प्रोसेसिंग" },
    { id: "policy",   icon: "🏛️", en: "Policy & MSP",        hi: "नीति व MSP" },
    { id: "markets",  icon: "📈", en: "Markets & Trade",     hi: "बाज़ार व निर्यात" },
    { id: "tech",     icon: "🔬", en: "Crop Tech & ICAR",    hi: "कृषि तकनीक" }
  ];

  const SEED_STORIES = [
  {
    "id": "seed_msp_dec19",
    "pinned": false,
    "topic": "policy",
    "source": "PIB Agriculture",
    "publishedAt": "2026-12-19T15:30:00+05:30",
    "url": "https://www.pib.gov.in/",
    "image": "",
    "title": {
      "en": "Centre Approves 3.02 Lakh MT MSP Procurement in UP & Chhattisgarh",
      "hi": "यूपी और छत्तीसगढ़ में MSP पर 3.02 लाख टन दलहन-तिलहन खरीद को मंजूरी"
    },
    "summary": {
      "en": "Union Agriculture Minister Shivraj Singh Chouhan approved procuring 3,02,385 metric tonnes of Kharif 2026-27 pulses and oilseeds at Minimum Support Price under the Price Support Scheme. The decision covers urad in Uttar Pradesh alongside moong, tur, and groundnut in Chhattisgarh, giving regional farmers and FPO aggregators assured price protection against market swings.",
      "hi": "केंद्रीय कृषि मंत्री शिवराज सिंह चौहान ने मूल्य समर्थन योजना (PSS) के तहत खरीफ 2026-27 हेतु न्यूनतम समर्थन मूल्य पर 3,02,385 मीट्रिक टन दलहन व तिलहन खरीद को मंजूरी दी है। इसमें उत्तर प्रदेश की उड़द तथा छत्तीसगढ़ की मूंग, तुअर और मूंगफली शामिल हैं, जिससे किसानों व FPO को सुरक्षित दाम मिलेगा।"
    }
  },
  {
    "id": "seed_apeda_bharati2",
    "pinned": false,
    "topic": "fpo",
    "source": "PIB / APEDA",
    "publishedAt": "2026-12-14T18:00:00+05:30",
    "url": "https://www.pib.gov.in/PressReleaseDetail.aspx?PRID=2349607",
    "image": "",
    "title": {
      "en": "APEDA & NABARD Launch BHARATI Phase II for 100–120 Export FPOs",
      "hi": "APEDA और NABARD ने 100–120 FPO को निर्यातक बनाने हेतु BHARATI फेज-2 शुरू किया"
    },
    "summary": {
      "en": "APEDA, partnering with NABARD, MoFPI, NAFED, SFAC, and IIFT, launched BHARATI Phase II in New Delhi to move 100–120 FPOs from raw commodities into branded agri-exports. Selected collectives receive 100 hours of mentorship, 20 hours of plant training, and export compliance guidance, targeting at least 33% women-led FPO participation.",
      "hi": "APEDA ने NABARD, MoFPI, NAFED और IIFT के साथ मिलकर 100–120 किसान उत्पादक संगठनों (FPO) को कच्चे माल के बजाय ब्रांडेड कृषि निर्यात से जोड़ने हेतु BHARATI फेज-2 लॉन्च किया है। इसमें 100 घंटे की मेंटरशिप, पैकेजिंग व एक्सपोर्ट ट्रेनिंग मिलेगी और कम से कम 33% महिला-नेतृत्व वाले FPO चुने जाएंगे।"
    }
  },
  {
    "id": "seed_mofpi_pli",
    "pinned": false,
    "topic": "fpo",
    "source": "PIB / MoFPI",
    "publishedAt": "2026-12-16T21:50:00+05:30",
    "url": "https://www.pib.gov.in/PressReleaseDetail.aspx?PRID=2350667",
    "image": "",
    "title": {
      "en": "Food Processing PLI Crosses ₹9,207 Crore Investment & 3.35 Lakh Jobs",
      "hi": "फूड प्रोसेसिंग PLI योजना में ₹9,207 करोड़ निवेश और 3.35 लाख रोजगार सृजित"
    },
    "summary": {
      "en": "India's Production Linked Incentive Scheme for Food Processing Industries (PLISFPI) has mobilised ₹9,207 crore in private investment and generated 3.35 lakh jobs, exceeding its 2.5 lakh employment target by 34%. Nearly ₹3,265 crore reached tribal districts, opening new rural processing, cold-chain, and contract-sourcing opportunities for agri-entrepreneurs.",
      "hi": "खाद्य प्रसंस्करण उद्योग की PLI योजना (PLISFPI) में ₹9,207 करोड़ का निवेश और 3.35 लाख रोजगार सृजित हुए हैं, जो लक्ष्य से 34% अधिक है। कुल निवेश का लगभग ₹3,265 करोड़ जनजातीय जिलों में पहुंचा है, जिससे ग्रामीण प्रोसेसिंग, कोल्ड-चेन और कृषि उद्यमियों के लिए नए अवसर खुले हैं।"
    }
  },
  {
    "id": "seed_agrisure_750",
    "pinned": false,
    "topic": "startups",
    "source": "NABVENTURES / NABARD",
    "publishedAt": "2026-12-09T11:20:00+05:30",
    "url": "https://www.nabard.org/",
    "image": "",
    "title": {
      "en": "AgriSURE ₹750 Cr Fund & RKVY-RAFTAAR Back Early Agritech Founders",
      "hi": "एग्री-स्टार्टअप्स के लिए ₹750 करोड़ AgriSURE फंड और RKVY-RAFTAAR ग्रांट सक्रिय"
    },
    "summary": {
      "en": "NABVENTURES is deploying the ₹750 crore SEBI-registered AgriSURE fund, offering equity investments up to ₹25 crore for DPIIT-recognised agritech startups and Farmer Producer Companies. Early-stage founders can also apply to RKVY-RAFTAAR incubators for ₹5 lakh pre-seed and ₹25 lakh seed grants alongside Agriculture Infrastructure Fund 3% interest subvention.",
      "hi": "NABARD की इकाई NABVENTURES ₹750 करोड़ के AgriSURE फंड से DPIIT-मान्यता प्राप्त एग्रीटेक स्टार्टअप्स और FPCs में ₹25 करोड़ तक इक्विटी निवेश कर रही है। शुरुआती कृषि उद्यमी RKVY-RAFTAAR इनक्यूबेटरों में ₹5 लाख से ₹25 लाख तक सीड ग्रांट और AIF पर 3% ब्याज छूट का लाभ ले सकते हैं।"
    }
  },
  {
    "id": "seed_trade_pacts",
    "pinned": false,
    "topic": "markets",
    "source": "PIB Agriculture",
    "publishedAt": "2026-12-18T17:10:00+05:30",
    "url": "https://www.pib.gov.in/PressReleseDetailm.aspx?PRID=2351385",
    "image": "",
    "title": {
      "en": "India-US & India-EU Trade Pacts Expand Global Agri-Export Access",
      "hi": "भारत-अमेरिका व भारत-EU व्यापार समझौतों से कृषि निर्यातकों को मिलेंगे नए बाज़ार"
    },
    "summary": {
      "en": "Union Agriculture Minister Shivraj Singh Chouhan noted on December 18 that recent progress on the India-US Interim Trade Agreement and India-EU Free Trade Agreement opens wider export lanes for Indian farmers and rural entrepreneurs. Value-added spices, processed foods, fishery enterprises, and GI-tagged farm clusters stand to gain stronger overseas buyer linkages.",
      "hi": "केंद्रीय कृषि मंत्री शिवराज सिंह चौहान ने 18 दिसंबर को बताया कि भारत-अमेरिका अंतरिम व्यापार समझौते और भारत-यूरोपीय संघ मुक्त व्यापार समझौते से किसानों और ग्रामीण उद्यमियों को वैश्विक निर्यात के नए बाज़ार मिलेंगे। इससे मसालों, प्रोसेस्ड फूड और GI-टैग कृषि उत्पादों की अंतरराष्ट्रीय मांग बढ़ेगी।"
    }
  },
  {
    "id": "seed_crisil_agrochem",
    "pinned": false,
    "topic": "markets",
    "source": "Crisil / BusinessLine",
    "publishedAt": "2026-12-17T14:00:00+05:30",
    "url": "https://www.thehindubusinessline.com/economy/agri-business/",
    "image": "",
    "title": {
      "en": "Crisil Projects FY27 Domestic Agrochemical Revenue Growth at 1–3%",
      "hi": "क्रिसिल रिपोर्ट: FY27 में घरेलू एग्रोकेमिकल सेक्टर की वृद्धि 1–3% रहने का अनुमान"
    },
    "summary": {
      "en": "Crisil expects Indian agrochemical revenue growth to moderate to 1–3% in FY27 after uneven monsoon rainfall and reservoir storage near 58%. Input dealers and agri-retailers face tighter working-capital cycles this Rabi season, while analysts anticipate a 6–8% industry rebound next fiscal if monsoon rainfall normalises.",
      "hi": "क्रिसिल रिपोर्ट के अनुसार असमान मानसून और जलाशयों में 58% जलस्तर के कारण FY27 में भारतीय एग्रोकेमिकल उद्योग की वृद्धि 1–3% रह सकती है। रबी सीजन में कृषि इनपुट डीलरों को वर्किंग कैपिटल प्रबंधन पर ध्यान देना होगा, जबकि अगले वित्त वर्ष में 6–8% रिकवरी की उम्मीद है।"
    }
  },
  {
    "id": "seed_icar_drone_tech",
    "pinned": false,
    "topic": "tech",
    "source": "ICAR / Krishi Tech",
    "publishedAt": "2026-12-15T12:15:00+05:30",
    "url": "https://icar.org.in/",
    "image": "",
    "title": {
      "en": "Custom Hiring & Drone Spraying Hubs Cut Rabi Water Use by 90%",
      "hi": "कस्टम हायरिंग और ड्रोन स्प्रे केंद्रों से रबी फसलों में 90% तक पानी की बचत"
    },
    "summary": {
      "en": "ICAR-validated Kisan Drone SOPs allow rural entrepreneurs and FPO custom-hiring centres to spray one acre in 7–10 minutes using 10 litres of water instead of 150–200 litres. Youth-led spray service operators are pairing foliar nano-fertilizer applications with pest monitoring across wheat, mustard, and horticulture belts.",
      "hi": "ICAR द्वारा प्रमाणित किसान ड्रोन SOP की मदद से ग्रामीण युवा उद्यमी और FPO कस्टम हायरिंग सेंटर 150–200 लीटर के बजाय मात्र 10 लीटर पानी में 7–10 मिनट के भीतर एक एकड़ स्प्रे कर रहे हैं। गेहूं, सरसों व बागवानी क्षेत्रों में ड्रोन सर्विस मॉडल तेजी से बढ़ रहा है।"
    }
  }
];

  const CLIENT_RSS_FEEDS = [
    {
      topic: "markets",
      defaultSource: "BusinessLine Agri",
      rss: "https://www.thehindubusinessline.com/economy/agri-business/feeder/default.rss"
    },
    {
      topic: "policy",
      defaultSource: "PIB Official",
      rss: "https://news.google.com/rss/search?q=site:pib.gov.in+(Agriculture+OR+Farmers+OR+APEDA+OR+MoFPI+OR+ICAR+OR+FPO)&hl=en-IN&gl=IN&ceid=IN:en"
    },
    {
      topic: "startups",
      defaultSource: "Agritech Desk",
      rss: "https://news.google.com/rss/search?q=(site:inc42.com+OR+site:yourstory.com+OR+site:thehindubusinessline.com)+(agritech+OR+%22agri+startup%22+OR+FPO+OR+NABARD)&hl=en-IN&gl=IN&ceid=IN:en"
    },
    {
      topic: "tech",
      defaultSource: "Agri Media",
      rss: "https://news.google.com/rss/search?q=(site:krishijagran.com+OR+site:ruralvoice.in+OR+site:downtoearth.org.in+OR+site:financialexpress.com)+(agriculture+OR+agribusiness+OR+FPO+OR+ICAR)&hl=en-IN&gl=IN&ceid=IN:en"
    }
  ];

  let activeTab = "crop"; // "crop" | "news"
  let activeTopic = "all";
  let stories = [];
  let savedIds = [];
  let syncing = false;
  let lastSyncLabel = "Verified Feed";

  function getLang() {
    return (typeof lang !== "undefined" && lang === "hi") ? "hi" : "en";
  }

  function escHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function capTo60Words(rawText, fallbackTitle) {
    let clean = String(rawText || "")
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;/gi, " ")
      .replace(/&amp;/gi, "&")
      .replace(/&quot;/gi, '"')
      .replace(/&#39;/gi, "'")
      .replace(/\s*(Read more|Click here|Also Read|Continue reading).*$/i, "")
      .replace(/\s+/g, " ")
      .trim();

    if (clean.length < 22 && fallbackTitle) clean = fallbackTitle;
    const words = clean.split(" ").filter(Boolean);
    if (words.length <= 60) return words.join(" ");

    const sliced = words.slice(0, 60).join(" ");
    const lastStop = Math.max(sliced.lastIndexOf(". "), sliced.lastIndexOf("। "));
    if (lastStop > sliced.length * 0.62) {
      return sliced.slice(0, lastStop + 1).trim();
    }
    return sliced.replace(/[,;:\-–—]+$/, "").trim() + "...";
  }

  function countWords(txt) {
    return String(txt || "").trim().split(/\s+/).filter(Boolean).length;
  }

  function classifyTopic(title, desc, fallback) {
    const hay = `${title} ${desc}`.toLowerCase();
    if (/(startup|agritech|funding|seed|grant|venture|agrisure|incubat|rkvy|hackathon|equity)/.test(hay)) return "startups";
    if (/(fpo|fpc|processing|mofpi|apeda|pli|pmfme|cold chain|warehouse|dairy|value-add|packaging)/.test(hay)) return "fpo";
    if (/(icar|drone|variety|genome|breed|sensor|ai |iot|irrigation|soil|bio-input)/.test(hay)) return "tech";
    if (/(export|trade|mandi|price|crisil|agrochemical|import|tariff|market|commodity)/.test(hay)) return "markets";
    if (/(msp|ministry|cabinet|procurement|subsidy|pib|scheme|kisan)/.test(hay)) return "policy";
    return fallback || "policy";
  }

  function topicIllustrationDataUri(topic, sourceName) {
    const palettes = {
      startups: ["#064e3b", "#059669", "#34d399", "AGRITECH & VENTURE DESK", "🚀"],
      fpo:      ["#1e3a8a", "#2563eb", "#93c5fd", "FPO & FOOD PROCESSING", "🏭"],
      policy:   ["#3f2e05", "#b45309", "#fcd34d", "AGRI POLICY & MSP BRIEF", "🏛️"],
      markets:  ["#134e4a", "#0d9488", "#5eead4", "MANDI, EXPORTS & TRADE", "📈"],
      tech:     ["#14532d", "#16a34a", "#86efac", "CROP SCIENCE & ICAR TECH", "🔬"]
    };
    const p = palettes[topic] || palettes.policy;
    const srcClean = String(sourceName || "Verified Source").replace(/[<>&"]/g, "").slice(0, 30);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="440" viewBox="0 0 800 440">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${p[0]}"/><stop offset="100%" stop-color="${p[1]}"/>
        </linearGradient>
      </defs>
      <rect width="800" height="440" fill="url(#g)"/>
      <circle cx="690" cy="80" r="170" fill="${p[2]}" opacity="0.12"/>
      <circle cx="110" cy="390" r="190" fill="${p[2]}" opacity="0.1"/>
      <path d="M0 340 Q220 280 430 335 T800 305 L800 440 L0 440 Z" fill="#000000" opacity="0.22"/>
      <rect x="44" y="44" width="265" height="36" rx="18" fill="rgba(255,255,255,0.16)"/>
      <text x="62" y="68" fill="#ffffff" font-family="system-ui,sans-serif" font-size="14.5" font-weight="800" letter-spacing="1">${p[3]}</text>
      <text x="46" y="216" font-size="88">${p[4]}</text>
      <text x="48" y="286" fill="#ffffff" opacity="0.94" font-family="system-ui,sans-serif" font-size="25" font-weight="800">${srcClean}</text>
      <text x="48" y="322" fill="${p[2]}" font-family="system-ui,sans-serif" font-size="16.5" font-weight="600">Fasal Panna • 60-Word Verified Agri &amp; Business Brief</text>
    </svg>`;
    return "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(svg);
  }

  function formatRelTime(isoStr) {
    const d = new Date(isoStr);
    if (isNaN(d.getTime())) return "Live";
    const mins = Math.max(1, Math.round((Date.now() - d.getTime()) / 60000));
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.round(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.round(hrs / 24);
    if (days <= 7) return `${days}d ago`;
    return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  }

  function mergeAndDedupe(liveArr, seedArr) {
    const seen = new Set();
    const out = [];
    (liveArr || []).concat(seedArr || []).forEach(item => {
      if (!item) return;
      const tEn = typeof item.title === "object" ? (item.title.en || item.title.hi) : item.title;
      const sig = item.custom
        ? ("custom_" + item.id)
        : String(tEn || "").toLowerCase().replace(/[^a-z0-9\u0900-\u097F]+/g, "").slice(0, 44);
      if (!sig || seen.has(sig)) return;
      seen.add(sig);
      out.push(item);
    });
    return out.sort((a, b) => {
      const pinA = Boolean(a.pinned);
      const pinB = Boolean(b.pinned);
      if (pinA !== pinB) return pinA ? -1 : 1;
      return new Date(b.publishedAt || 0) - new Date(a.publishedAt || 0);
    }).slice(0, 50);
  }

  function loadCachedStories() {
    try {
      savedIds = JSON.parse(localStorage.getItem(NEWS_BM_KEY) || "[]");
      if (!Array.isArray(savedIds)) savedIds = [];
      const cached = JSON.parse(localStorage.getItem(NEWS_CACHE_KEY) || "null");
      if (cached && Array.isArray(cached.items) && cached.items.length) {
        stories = mergeAndDedupe(cached.items, SEED_STORIES);
        return;
      }
    } catch (e) {}
    stories = SEED_STORIES.slice();
  }

  async function fetchFromAppsScript(forceRefresh) {
    const ep = (typeof APP_CONFIG !== "undefined" && APP_CONFIG.analyticsEndpoint)
      ? String(APP_CONFIG.analyticsEndpoint).trim()
      : (localStorage.getItem("fp_gas_endpoint_v14") || "https://script.google.com/macros/s/AKfycbwow0ofQubZ8WcclrPQUsCYLrHNhI2CVcRotowI1CDPG3E9Sp4KhRUdh24V85DdSOIT/exec");
    if (!ep || !ep.startsWith("https://script.google.com/")) return null;

    const sep = ep.includes("?") ? "&" : "?";
    const url = `${ep}${sep}action=live_news${forceRefresh ? "&refresh=1" : ""}`;
    const ctrl = new AbortController();
    const tm = setTimeout(() => ctrl.abort(), 9000);
    const res = await fetch(url, { credentials: "omit", cache: "no-store", redirect: "follow", signal: ctrl.signal });
    clearTimeout(tm);
    if (!res.ok) return null;
    const data = await res.json();
    return (data && data.ok && Array.isArray(data.items)) ? data.items : null;
  }

  async function fetchDirectRssFallback() {
    const collected = [];
    await Promise.allSettled(CLIENT_RSS_FEEDS.map(async feed => {
      const apiUrl = `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(feed.rss)}`;
      const res = await fetch(apiUrl);
      if (!res.ok) return;
      const data = await res.json();
      if (!data || data.status !== "ok" || !Array.isArray(data.items)) return;

      data.items.slice(0, 8).forEach((it, idx) => {
        let rawTitle = String(it.title || "").trim();
        let publisher = feed.defaultSource;
        const dashIdx = rawTitle.lastIndexOf(" - ");
        if (dashIdx > 20) {
          publisher = rawTitle.slice(dashIdx + 3).trim();
          rawTitle = rawTitle.slice(0, dashIdx).trim();
        }
        if (!rawTitle) return;

        const link = String(it.link || "").trim();
        const isGoogleNewsWrapper = link.includes("news.google.com");
        const matchesAllowlist = TRUSTED_DOMAINS.some(dom => link.includes(dom));
        if (!isGoogleNewsWrapper && !matchesAllowlist) return;

        let img = it.thumbnail || (it.enclosure && it.enclosure.link) || "";
        if (!img && it.description) {
          const m = String(it.description).match(/<img[^>]+src=["'](https:\/\/[^"']+)["']/i);
          if (m && m[1] && !m[1].includes("J6_coFbogxhRI9iM864NL_liGXvsQp2AupsKei7z0cNN")) {
            img = m[1];
          }
        }

        const summary60 = capTo60Words(it.description || it.content || rawTitle, rawTitle);
        const topic = classifyTopic(rawTitle, summary60, feed.topic);

        collected.push({
          id: "live_" + btoa(unescape(encodeURIComponent(rawTitle.slice(0, 32) + idx))).replace(/[^a-zA-Z0-9]/g, "").slice(0, 16),
          pinned: false,
          topic: topic,
          source: publisher,
          publishedAt: it.pubDate ? new Date(it.pubDate).toISOString() : new Date().toISOString(),
          url: link,
          image: img,
          title: { en: rawTitle, hi: rawTitle },
          summary: { en: summary60, hi: summary60 }
        });
      });
    }));
    return collected;
  }

  async function syncLiveNews(manual = false) {
    if (syncing || !navigator.onLine) return;
    syncing = true;
    updatePulseBarUI();

    try {
      const gasItems = await fetchFromAppsScript(manual).catch(() => null);
      let combinedLive = Array.isArray(gasItems) ? gasItems : [];
      /* If Apps Script returned only pinned items or isn't connected yet, supplement with direct RSS */
      const hasRssFromGas = combinedLive.some(x => !x.custom);
      if (!hasRssFromGas) {
        const directRss = await fetchDirectRssFallback().catch(() => []);
        combinedLive = combinedLive.concat(directRss);
      }
      if (combinedLive.length) {
        stories = mergeAndDedupe(combinedLive, SEED_STORIES);
        try {
          localStorage.setItem(NEWS_CACHE_KEY, JSON.stringify({ ts: Date.now(), items: stories }));
        } catch (e) {}
        lastSyncLabel = getLang() === "hi" ? "अभी अपडेट हुआ" : "Live";
        if (manual && typeof showToast === "function") {
          showToast(getLang() === "hi" ? "✓ ताज़ा 60-शब्द कृषि ख़बरें अपडेट हो गईं" : "✓ Live 60-word agri news refreshed");
        }
      }
    } finally {
      syncing = false;
      updatePulseBarUI();
      if (activeTab === "news") renderNewsDeck();
    }
  }

  function getFilteredStories() {
    if (activeTopic === "saved") return stories.filter(s => savedIds.includes(s.id));
    if (activeTopic === "all") return stories;
    return stories.filter(s => s.topic === activeTopic);
  }

  function toggleSaveStory(id) {
    const isHi = getLang() === "hi";
    const i = savedIds.indexOf(id);
    if (i >= 0) {
      savedIds.splice(i, 1);
      if (typeof showToast === "function") showToast(isHi ? "सेव सूची से हटाया गया" : "Removed from Saved News");
    } else {
      savedIds.unshift(id);
      if (typeof showToast === "function") showToast(isHi ? "🔖 ख़बर सेव हो गई!" : "🔖 60w Brief Saved!");
    }
    try { localStorage.setItem(NEWS_BM_KEY, JSON.stringify(savedIds)); } catch (e) {}
    renderNewsTopicRail();
    renderNewsDeck();
  }

  function shareStory60w(id) {
    const lg = getLang();
    const st = stories.find(x => x.id === id);
    if (!st) return;
    const t = typeof st.title === "object" ? (st.title[lg] || st.title.en || st.title.hi) : st.title;
    const s = capTo60Words(typeof st.summary === "object" ? (st.summary[lg] || st.summary.en || st.summary.hi) : st.summary, t);
    const appLink = (typeof APP_CONFIG !== "undefined" && APP_CONFIG.publicUrl)
      ? (APP_CONFIG.publicUrl.replace(/\/?$/, "/") + "#tab=news")
      : window.location.href;
    const msg = `*${t}*\n\n${s}\n\n📰 Source: ${st.source}\n🔗 ${st.url}\n🌾 Fasal Panna 60w Live: ${appLink}`;
    if (navigator.share) {
      navigator.share({ title: t, text: msg, url: st.url }).catch(() => {});
    } else {
      window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
    }
    if (window.fpAnalytics && typeof window.fpAnalytics.track === "function") {
      window.fpAnalytics.track("news_share", { card: st.source, q: String(t).slice(0, 50) });
    }
  }

  function mountNewsPlatformUI() {
    const style = document.createElement("style");
    style.textContent = `
      .fp-mode-bar{display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:0 12px 6px;background:var(--forest)}
      .fp-mode-btn{height:29px;border-radius:8px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.07);color:#cbd5e1;font-size:.74rem;font-weight:750;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px;transition:all .15s}
      .fp-mode-btn.on{background:#ffffff;color:#0b2218;border-color:#ffffff;box-shadow:0 2px 8px rgba(0,0,0,.22)}
      .fp-live-pip{width:7px;height:7px;border-radius:50%;background:#ef4444;box-shadow:0 0 0 3px rgba(239,68,68,.24);animation:fpPulse 1.6s infinite;flex-shrink:0}
      @keyframes fpPulse{0%,100%{opacity:1}50%{opacity:.38}}
      #newsTopicRailWrap{display:none;padding:1px 12px 7px;background:var(--forest);overflow-x:auto;scrollbar-width:none}
      #newsTopicRailWrap::-webkit-scrollbar{display:none}
      .ntopic-rail{display:flex;gap:6px}
      .ntopic-pill{height:28px;padding:0 11px;border-radius:999px;border:1px solid rgba(255,255,255,.15);background:rgba(255,255,255,.07);color:#e2e8f0;font-size:.72rem;font-weight:700;white-space:nowrap;cursor:pointer;display:inline-flex;align-items:center;gap:5px;flex-shrink:0}
      .ntopic-pill.on{background:#10b981;border-color:#10b981;color:#052e16;font-weight:800}
      #newsPulseStrip{display:none;height:31px;padding:0 12px;background:#0f291e;border-bottom:1px solid rgba(255,255,255,.08);color:#d1fae5;font-size:.7rem;align-items:center;justify-content:space-between;gap:8px;flex-shrink:0}
      .npulse-btn{background:rgba(255,255,255,.11);border:1px solid rgba(255,255,255,.2);color:#fff;border-radius:7px;padding:3px 9px;font-size:.68rem;font-weight:750;cursor:pointer;flex-shrink:0}
      #liveNewsStage{display:none;flex:1;min-height:0;overflow-y:auto;scroll-snap-type:y mandatory;scroll-behavior:smooth;-webkit-overflow-scrolling:touch}
      .nslide{height:100%;min-height:100%;scroll-snap-align:start;scroll-snap-stop:always;padding:7px 10px 8px;display:flex}
      .nscard{background:var(--card);border-radius:18px;border:1px solid var(--bdr);box-shadow:0 6px 22px rgba(15,23,42,.08);display:flex;flex-direction:column;width:100%;height:100%;overflow:hidden}
      .npic-wrap{position:relative;height:39%;min-height:152px;max-height:224px;background:#0b2218;overflow:hidden;flex-shrink:0}
      .npic-wrap img{width:100%;height:100%;object-fit:cover;display:block}
      .npic-scrim{position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.6) 0%,transparent 44%,rgba(0,0,0,.66) 100%);pointer-events:none}
      .npic-top{position:absolute;top:8px;left:10px;right:10px;display:flex;justify-content:space-between;align-items:center;gap:6px}
      .npic-badges-left{display:flex;align-items:center;gap:5px;min-width:0}
      .nsrc-badge{background:rgba(11,34,24,.9);color:#ecfdf5;border:1px solid rgba(167,243,208,.35);padding:2.5px 9px;border-radius:999px;font-size:.65rem;font-weight:800;backdrop-filter:blur(6px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .npin-badge{background:#f59e0b;color:#451a03;padding:2.5px 8px;border-radius:999px;font-size:.63rem;font-weight:900;white-space:nowrap;flex-shrink:0}
      .ntime-badge{background:rgba(0,0,0,.68);color:#f8fafc;padding:2.5px 8px;border-radius:999px;font-size:.63rem;font-weight:700;white-space:nowrap;flex-shrink:0}
      .npic-bot{position:absolute;bottom:8px;left:10px;right:10px;display:flex;justify-content:space-between;align-items:center}
      .nword-pill{background:rgba(255,255,255,.93);color:#0f172a;padding:2px 8px;border-radius:6px;font-size:.63rem;font-weight:800}
      .ncount-pill{background:rgba(0,0,0,.68);color:#fff;padding:2px 8px;border-radius:6px;font-size:.64rem;font-weight:750}
      .nbody{flex:1;min-height:0;padding:11px 14px 7px;display:flex;flex-direction:column;justify-content:space-between;gap:7px;overflow-y:auto}
      .nheadline{font-size:.98rem;font-weight:850;line-height:1.28;color:var(--txt);margin-bottom:6px}
      .nsummary{font-size:.825rem;line-height:1.5;color:var(--txt-2);font-weight:450}
      .nverify-line{font-size:.68rem;color:var(--mut);padding-top:6px;border-top:1px dashed var(--bdr);flex-shrink:0}
      .ndock{padding:6px 10px 7px;border-top:1px solid var(--bdr-soft);display:grid;grid-template-columns:1.15fr .82fr 1fr .88fr;gap:6px;background:var(--surface);flex-shrink:0}
    `;
    document.head.appendChild(style);

    const chrome = document.querySelector(".chrome-v11");
    const cropRailWrap = document.querySelector(".crop-rail-wrap");
    const mandiStrip = document.querySelector(".mandi-strip");
    const stageWrap = document.getElementById("stageWrap");
    if (!chrome || !cropRailWrap || !stageWrap) return;

    const modeBar = document.createElement("div");
    modeBar.className = "fp-mode-bar";
    modeBar.innerHTML = `
      <button type="button" class="fp-mode-btn on" id="fpTabCropBtn">🌾 <span id="fpLblCropTab">Crop &amp; IPM Guide</span></button>
      <button type="button" class="fp-mode-btn" id="fpTabNewsBtn"><span class="fp-live-pip"></span> <span id="fpLblNewsTab">Live 60w News</span></button>
    `;
    chrome.insertBefore(modeBar, cropRailWrap);

    const topicWrap = document.createElement("div");
    topicWrap.id = "newsTopicRailWrap";
    topicWrap.innerHTML = `<div class="ntopic-rail" id="newsTopicRail"></div>`;
    chrome.appendChild(topicWrap);

    const pulse = document.createElement("div");
    pulse.id = "newsPulseStrip";
    pulse.innerHTML = `
      <span id="newsPulseTxt" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">🟢 Genuine Feeds: PIB • BusinessLine • Inc42 • APEDA</span>
      <button type="button" class="npulse-btn" id="newsRefreshBtn">🔄 Refresh</button>
    `;
    if (mandiStrip) mandiStrip.insertAdjacentElement("afterend", pulse);

    const newsStage = document.createElement("main");
    newsStage.id = "liveNewsStage";
    stageWrap.insertAdjacentElement("afterend", newsStage);

    document.getElementById("fpTabCropBtn").addEventListener("click", () => switchTab("crop"));
    document.getElementById("fpTabNewsBtn").addEventListener("click", () => switchTab("news"));
    document.getElementById("newsRefreshBtn").addEventListener("click", () => syncLiveNews(true));
    document.getElementById("langBtn")?.addEventListener("click", () => setTimeout(syncNewsLanguage, 30));

    /* Left-to-Right Horizontal Swipe on News Stage to Switch News Topic Categories */
    let sx = 0, sy = 0;
    newsStage.addEventListener("touchstart", e => {
      if (e.touches.length !== 1) return;
      sx = e.touches[0].clientX;
      sy = e.touches[0].clientY;
    }, { passive: true });

    newsStage.addEventListener("touchend", e => {
      if (!e.changedTouches || !e.changedTouches.length) return;
      const dx = e.changedTouches[0].clientX - sx;
      const dy = e.changedTouches[0].clientY - sy;
      if (Math.abs(dx) > 64 && Math.abs(dx) > Math.abs(dy) * 1.45) {
        const order = TOPICS.map(t => t.id).concat(savedIds.length ? ["saved"] : []);
        const curI = Math.max(0, order.indexOf(activeTopic));
        const nextI = (curI + (dx < 0 ? 1 : -1) + order.length) % order.length;
        activeTopic = order[nextI];
        renderNewsTopicRail();
        renderNewsDeck();
        newsStage.scrollTo({ top: 0, behavior: "instant" });
      }
    }, { passive: true });
  }

  function syncNewsLanguage() {
    const isHi = getLang() === "hi";
    const cLbl = document.getElementById("fpLblCropTab");
    const nLbl = document.getElementById("fpLblNewsTab");
    if (cLbl) cLbl.textContent = isHi ? "फ़सल व IPM गाइड" : "Crop & IPM Guide";
    if (nLbl) nLbl.textContent = isHi ? "लाइव 60-शब्द ख़बरें" : "Live 60w News";
    updatePulseBarUI();
    renderNewsTopicRail();
    if (activeTab === "news") renderNewsDeck();
  }

  function updatePulseBarUI() {
    const isHi = getLang() === "hi";
    const txt = document.getElementById("newsPulseTxt");
    const btn = document.getElementById("newsRefreshBtn");
    if (txt) {
      txt.textContent = syncing
        ? (isHi ? "🔄 विश्वसनीय स्रोतों से ताज़ा ख़बरें लोड हो रही हैं..." : "🔄 Syncing genuine agri & startup feeds...")
        : (isHi ? `🟢 स्रोत: PIB • BusinessLine • Inc42 • APEDA (${lastSyncLabel})` : `🟢 Sources: PIB • BusinessLine • Inc42 • APEDA (${lastSyncLabel})`);
    }
    if (btn) btn.textContent = isHi ? "🔄 ताज़ा करें" : "🔄 Refresh";
  }

  function switchTab(mode) {
    activeTab = mode;
    const isNews = mode === "news";
    document.getElementById("fpTabCropBtn")?.classList.toggle("on", !isNews);
    document.getElementById("fpTabNewsBtn")?.classList.toggle("on", isNews);

    const cropRailWrap = document.querySelector(".crop-rail-wrap");
    const mandiStrip   = document.querySelector(".mandi-strip");
    const stageWrap    = document.getElementById("stageWrap");
    const railDots     = document.getElementById("rail");

    if (cropRailWrap) cropRailWrap.style.display = isNews ? "none" : "";
    if (mandiStrip)   mandiStrip.style.display   = isNews ? "none" : "";
    if (stageWrap)    stageWrap.style.display    = isNews ? "none" : "";
    if (railDots)     railDots.style.display     = isNews ? "none" : "";

    document.getElementById("newsTopicRailWrap").style.display = isNews ? "block" : "none";
    document.getElementById("newsPulseStrip").style.display    = isNews ? "flex"  : "none";
    document.getElementById("liveNewsStage").style.display     = isNews ? "block" : "none";

    if (isNews) {
      try { history.replaceState(null, "", window.location.pathname + window.location.search + "#tab=news"); } catch (e) {}
      renderNewsTopicRail();
      renderNewsDeck();
      syncLiveNews(false);
      if (window.fpAnalytics && typeof window.fpAnalytics.track === "function") {
        window.fpAnalytics.track("news_tab_open", { card: activeTopic });
      }
    } else if (typeof syncUrlHashQuietly === "function") {
      syncUrlHashQuietly();
    }
  }

  function renderNewsTopicRail() {
    const isHi = getLang() === "hi";
    const rail = document.getElementById("newsTopicRail");
    if (!rail) return;
    const allPills = TOPICS.concat([
      { id: "saved", icon: "🔖", en: `Saved (${savedIds.length})`, hi: `सेव (${savedIds.length})` }
    ]);
    rail.innerHTML = allPills.map(t => `
      <button type="button" class="ntopic-pill ${t.id === activeTopic ? "on" : ""}" data-topic="${t.id}">
        <span>${t.icon}</span><span>${isHi ? t.hi : t.en}</span>
      </button>
    `).join("");

    rail.querySelectorAll(".ntopic-pill").forEach(btn => {
      btn.addEventListener("click", () => {
        activeTopic = btn.getAttribute("data-topic");
        renderNewsTopicRail();
        renderNewsDeck();
        document.getElementById("liveNewsStage")?.scrollTo({ top: 0, behavior: "instant" });
      });
    });

    requestAnimationFrame(() => {
      const onEl = rail.querySelector(".ntopic-pill.on");
      if (onEl && onEl.scrollIntoView) {
        try { onEl.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" }); } catch (e) {}
      }
    });
  }

  function renderNewsDeck() {
    const host = document.getElementById("liveNewsStage");
    if (!host) return;
    const isHi = getLang() === "hi";
    const list = getFilteredStories();

    if (!list.length) {
      host.innerHTML = `<section class="nslide"><article class="nscard" style="justify-content:center;align-items:center;padding:24px;text-align:center">
        <div style="font-size:2rem;margin-bottom:8px">📰</div>
        <h3 style="font-size:.96rem;margin-bottom:4px">${isHi ? "इस श्रेणी में अभी कोई ख़बर नहीं है" : "No stories in this filter yet"}</h3>
        <p style="font-size:.8rem;color:var(--mut)">${isHi ? "ऊपर 'सभी ताज़ा' चुनें या ताज़ा करें दबाएं।" : "Tap 'All Live' above to browse verified 60-word agri updates."}</p>
      </article></section>`;
      return;
    }

    host.innerHTML = list.map((st, idx) => {
      const titleTxt = typeof st.title === "object" ? (st.title[isHi ? "hi" : "en"] || st.title.en || st.title.hi) : st.title;
      const rawSum   = typeof st.summary === "object" ? (st.summary[isHi ? "hi" : "en"] || st.summary.en || st.summary.hi) : st.summary;
      const sum60    = capTo60Words(rawSum, titleTxt);
      const wCount   = countWords(sum60);
      const fallbackImg = topicIllustrationDataUri(st.topic, st.source);
      const imgSrc   = st.image ? escHtml(st.image) : fallbackImg;
      const isSaved  = savedIds.includes(st.id);
      const nextIdx  = (idx + 1) % list.length;
      const topicObj = TOPICS.find(t => t.id === st.topic) || TOPICS[0];
      const pinHtml  = st.pinned
        ? `<span class="npin-badge">📌 ${isHi ? "पिन" : "PINNED"}</span>`
        : "";

      return `<section class="nslide" data-nidx="${idx}">
        <article class="nscard">
          <div class="npic-wrap">
            <img src="${imgSrc}" alt="${escHtml(titleTxt)}" loading="lazy" data-fallback="${fallbackImg}">
            <div class="npic-scrim"></div>
            <div class="npic-top">
              <div class="npic-badges-left">
                ${pinHtml}
                <span class="nsrc-badge">✓ ${escHtml(st.source)}</span>
              </div>
              <span class="ntime-badge">${escHtml(formatRelTime(st.publishedAt))}</span>
            </div>
            <div class="npic-bot">
              <span class="nword-pill">${topicObj.icon} ${wCount} ${isHi ? "शब्द • 60w शॉर्ट" : "words • 60w Short"}</span>
              <span class="ncount-pill">${idx + 1} / ${list.length}</span>
            </div>
          </div>

          <div class="nbody">
            <div>
              <h2 class="nheadline">${escHtml(titleTxt)}</h2>
              <p class="nsummary">${escHtml(sum60)}</p>
            </div>
            <div class="nverify-line">
              ${isHi ? "सत्यापित स्रोत:" : "Verified Publisher:"} <b>${escHtml(st.source)}</b> • ${isHi ? "ऊपर स्वाइप करें (अगली ख़बर) • बाएं/दाएं (विषय)" : "Swipe up for next brief • Left/Right for topic"}
            </div>
          </div>

          <footer class="ndock">
            <a class="dbtn" href="${escHtml(st.url || "https://www.pib.gov.in/")}" target="_blank" rel="noopener" style="text-decoration:none">🔗 ${isHi ? "मूल स्रोत ↗" : "Source ↗"}</a>
            <button type="button" class="dbtn ${isSaved ? "bm-on" : ""}" data-save="${escHtml(st.id)}">🔖 ${isSaved ? (isHi ? "सेव्ड" : "Saved") : (isHi ? "सेव" : "Save")}</button>
            <button type="button" class="dbtn share" data-share="${escHtml(st.id)}">📤 ${isHi ? "शेयर" : "Share"}</button>
            <button type="button" class="dbtn next" data-next="${nextIdx}">${idx + 1 === list.length ? (isHi ? "शुरू ↑" : "Top ↑") : (isHi ? "अगली ↓" : "Next ↓")}</button>
          </footer>
        </article>
      </section>`;
    }).join("");

    host.querySelectorAll(".npic-wrap img").forEach(img => {
      img.addEventListener("error", function() {
        const fb = this.getAttribute("data-fallback");
        if (fb && this.src !== fb) this.src = fb;
      }, { once: true });
    });

    host.querySelectorAll("[data-save]").forEach(b =>
      b.addEventListener("click", () => toggleSaveStory(b.getAttribute("data-save")))
    );
    host.querySelectorAll("[data-share]").forEach(b =>
      b.addEventListener("click", () => shareStory60w(b.getAttribute("data-share")))
    );
    host.querySelectorAll("[data-next]").forEach(b =>
      b.addEventListener("click", () => {
        const target = Number(b.getAttribute("data-next") || 0);
        const slides = host.querySelectorAll(".nslide");
        if (slides[target]) slides[target].scrollIntoView({ behavior: "smooth" });
      })
    );
  }

  function boot() {
    loadCachedStories();
    mountNewsPlatformUI();
    syncNewsLanguage();
    if ((window.location.hash || "").includes("tab=news") || (window.location.search || "").includes("tab=news")) {
      setTimeout(() => switchTab("news"), 120);
    }
    setInterval(() => { if (activeTab === "news") syncLiveNews(false); }, AUTO_REFRESH_MS);
  }

  window.fpLiveNews = {
    open: () => switchTab("news"),
    refresh: () => syncLiveNews(true)
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
