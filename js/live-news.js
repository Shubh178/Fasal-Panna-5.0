/* =======================================================================
   FASAL PANNA v16.1 — 3D SPLIT-HINGE BILINGUAL 60-WORD NEWS DECK
   - True 3D Split-Page Flip Gesture (Up/Down) + 3D Tilt Topic Swipe (Left/Right)
   - Instant English <-> Hindi Switching + Automatic Live RSS Bilingual Translator
   - Magazine-Grade Visual Hero (Publisher Photo + 10 Illustrated Agri Scenes + Voice Brief)
   ======================================================================= */
(function initFasalPannaLiveNewsV16() {
  const NEWS_CACHE_KEY = "fp_live_news_v16";
  const NEWS_BM_KEY    = "fp_news_saved_v16";
  const TRANS_CACHE_KEY = "fp_news_tr_v16";
  const DEFAULT_GAS_EP = "https://script.google.com/macros/s/AKfycbwow0ofQubZ8WcclrPQUsCYLrHNhI2CVcRotowI1CDPG3E9Sp4KhRUdh24V85DdSOIT/exec";
  const AUTO_REFRESH_MS = 20 * 60 * 1000;

  const TRUSTED_DOMAINS = [
    "pib.gov.in", "thehindubusinessline.com", "inc42.com", "yourstory.com",
    "krishijagran.com", "ruralvoice.in", "financialexpress.com",
    "downtoearth.org.in", "icar.org.in", "nabard.org", "apeda.gov.in"
  ];

  const TOPICS = [
    { id: "all",      icon: "⚡", en: "All Live",            hi: "सभी ताज़ा",           tagEn: "VERIFIED BRIEF",       tagHi: "सत्यापित कृषि सार",     accent: "#10b981" },
    { id: "startups", icon: "🚀", en: "Startups & Funding",  hi: "स्टार्टअप व फंडिंग",   tagEn: "AGRITECH & VENTURE",   tagHi: "एग्री-स्टार्टअप व फंडिंग", accent: "#059669" },
    { id: "fpo",      icon: "🏭", en: "FPO & Processing",    hi: "FPO व प्रोसेसिंग",    tagEn: "FPO & VALUE ADDITION", tagHi: "FPO व फूड प्रोसेसिंग",   accent: "#2563eb" },
    { id: "policy",   icon: "🏛️", en: "Policy & MSP",        hi: "नीति व MSP",          tagEn: "POLICY & MSP DESK",    tagHi: "कृषि नीति व MSP",       accent: "#d97706" },
    { id: "markets",  icon: "📈", en: "Markets & Trade",     hi: "बाज़ार व निर्यात",     tagEn: "MARKETS & EXPORTS",    tagHi: "मंडी व वैश्विक व्यापार",   accent: "#0d9488" },
    { id: "tech",     icon: "🔬", en: "Crop Tech & ICAR",    hi: "कृषि तकनीक",          tagEn: "CROP SCIENCE & TECH",  tagHi: "कृषि विज्ञान व तकनीक",    accent: "#16a34a" }
  ];

  const SEED_STORIES = [
  {
    "id": "seed_apeda_bharati2",
    "pinned": false,
    "topic": "fpo",
    "scene": "export",
    "source": "PIB / APEDA",
    "publishedAt": "2026-12-16T18:00:00+05:30",
    "url": "https://www.pib.gov.in/PressReleaseDetail.aspx?PRID=2349607",
    "image": "",
    "title": {
      "en": "APEDA & NABARD Launch BHARATI Phase II for 100–120 Export FPOs",
      "hi": "100–120 FPO को ब्रांडेड निर्यातक बनाने हेतु APEDA व NABARD का BHARATI फेज-2 शुरू"
    },
    "summary": {
      "en": "APEDA, partnering with NABARD, NABKISAN, MoFPI, and SFAC, launched BHARATI Phase II at Vanijya Bhawan to shift 100–120 FPOs and FPCs from raw crop sales into branded agri-exports. Running December 2026 to May 2027, the 120-hour cohort offers packaging, food-safety, and buyer linkages, reserving at least 33% seats for women-led collectives.",
      "hi": "वाणिज्य मंत्रालय के तहत APEDA ने NABARD और NABKISAN के साथ मिलकर 100–120 किसान उत्पादक संगठनों (FPO/FPC) को कच्चे माल के बजाय ब्रांडेड कृषि निर्यात से जोड़ने हेतु BHARATI फेज-2 शुरू किया है। दिसंबर 2026 से मई 2027 तक चलने वाले 120 घंटे के कार्यक्रम में 33% सीटें महिला-नेतृत्व वाले FPO के लिए आरक्षित हैं।"
    },
    "takeaway": {
      "en": "GI-tagged & organic FPOs get 120-hr export mentorship + NABKISAN credit linkage.",
      "hi": "GI-टैग व जैविक FPO को 120 घंटे की एक्सपोर्ट ट्रेनिंग और NABKISAN ऋण जुड़ाव मिलेगा।"
    }
  },
  {
    "id": "seed_msp_dec19",
    "pinned": false,
    "topic": "policy",
    "scene": "msp",
    "source": "PIB Agriculture",
    "publishedAt": "2026-12-19T15:30:00+05:30",
    "url": "https://www.pib.gov.in/",
    "image": "",
    "title": {
      "en": "Centre Clears 3.02 Lakh MT MSP Procurement of Pulses & Oilseeds",
      "hi": "केंद्र ने MSP पर 3.02 लाख टन दलहन और तिलहन खरीद को दी मंजूरी"
    },
    "summary": {
      "en": "Union Agriculture Minister Shivraj Singh Chouhan approved procuring 3,02,385 metric tonnes of Kharif 2026-27 pulses and oilseeds at Minimum Support Price under the Price Support Scheme. The approval covers urad in Uttar Pradesh alongside moong, tur, and groundnut in Chhattisgarh, giving regional growers and FPO procurement centres assured price protection.",
      "hi": "केंद्रीय कृषि मंत्री शिवराज सिंह चौहान ने मूल्य समर्थन योजना (PSS) के अंतर्गत खरीफ 2026-27 की 3,02,385 मीट्रिक टन दलहन व तिलहन फसलों की MSP पर खरीद को मंजूरी दी है। इसमें उत्तर प्रदेश की उड़द और छत्तीसगढ़ की मूंग, तुअर व मूंगफली शामिल हैं, जिससे किसानों व FPO केंद्रों को सुरक्षित दाम मिलेगा।"
    },
    "takeaway": {
      "en": "Assured PSS floor price shields pulse & groundnut growers from post-harvest dips.",
      "hi": "PSS खरीद से उड़द, मूंग, तुअर व मूंगफली उत्पादकों को मंडी गिरावट से सुरक्षा मिलेगी।"
    }
  },
  {
    "id": "seed_she_1lakh",
    "pinned": false,
    "topic": "startups",
    "scene": "soil",
    "source": "Ministry of Agriculture",
    "publishedAt": "2026-12-17T11:30:00+05:30",
    "url": "https://www.pib.gov.in/",
    "image": "",
    "title": {
      "en": "1 Lakh 'Soil Health Entrepreneurs' Initiative Launched for Rural Youth",
      "hi": "ग्रामीण युवाओं के लिए 1 लाख 'सॉइल हेल्थ एंटरप्रेन्योर' (मृदा स्वास्थ्य उद्यमी) पहल शुरू"
    },
    "summary": {
      "en": "Union Agriculture Minister Shivraj Singh Chouhan announced an initiative to train and establish 1 lakh Soil Health Entrepreneurs across rural India. Equipped with rapid soil-testing kits and district-wise fertiliser advisories, village youth and agri-graduates can run local testing micro-enterprises while guiding farmers on balanced NPK and micronutrient use.",
      "hi": "केंद्रीय कृषि मंत्री शिवराज सिंह चौहान ने ग्रामीण भारत में 1 लाख 'मृदा स्वास्थ्य उद्यमी' (Soil Health Entrepreneurs) तैयार करने की पहल शुरू की है। रैपिड मिट्टी जांच किट और जिला-स्तरीय उर्वरक सलाह से लैस ग्रामीण युवा व कृषि स्नातक गांव में ही मिट्टी परीक्षण केंद्र चलाकर स्वरोजगार और संतुलित पोषण को बढ़ावा देंगे।"
    },
    "takeaway": {
      "en": "Village-level soil lab micro-enterprise model opens for agri-graduates & FPOs.",
      "hi": "कृषि स्नातकों और FPO युवाओं के लिए ग्राम-स्तरीय मिट्टी जांच उद्यम का नया मॉडल।"
    }
  },
  {
    "id": "seed_mofpi_pli",
    "pinned": false,
    "topic": "fpo",
    "scene": "processing",
    "source": "PIB / MoFPI",
    "publishedAt": "2026-12-16T21:50:00+05:30",
    "url": "https://www.pib.gov.in/PressReleaseDetail.aspx?PRID=2350667",
    "image": "",
    "title": {
      "en": "Food Processing PLI Mobilises ₹9,207 Cr Investment & 3.35 Lakh Jobs",
      "hi": "फूड प्रोसेसिंग PLI योजना से ₹9,207 करोड़ का निवेश और 3.35 लाख नए रोजगार"
    },
    "summary": {
      "en": "India's Production Linked Incentive Scheme for Food Processing Industries (PLISFPI) has attracted ₹9,207 crore in private investment and created 3.35 lakh jobs, beating its 2.5 lakh employment target by 34%. Around ₹3,265 crore flowed into tribal districts, driving strong contract-sourcing demand for millets, spices, fruits, and vegetables.",
      "hi": "खाद्य प्रसंस्करण उद्योग की PLI योजना (PLISFPI) ने ₹9,207 करोड़ का निजी निवेश आकर्षित कर 3.35 लाख रोजगार सृजित किए हैं, जो 2.5 लाख के लक्ष्य से 34% अधिक है। इसमें से ₹3,265 करोड़ जनजातीय जिलों में निवेश हुए हैं, जिससे श्रीअन्न, मसालों और फल-सब्जियों की कॉन्ट्रैक्ट खरीद बढ़ी है।"
    },
    "takeaway": {
      "en": "Rising anchor food-plant capacity boosts direct FPO sourcing in tier-3 & tribal belts.",
      "hi": "नए प्रोसेसिंग प्लांटों से छोटे जिलों के किसानों व FPO से सीधी फसल खरीद बढ़ेगी।"
    }
  },
  {
    "id": "seed_agrisure_750",
    "pinned": false,
    "topic": "startups",
    "scene": "startup",
    "source": "NABVENTURES / NABARD",
    "publishedAt": "2026-12-15T10:20:00+05:30",
    "url": "https://www.nabard.org/",
    "image": "",
    "title": {
      "en": "₹750 Cr AgriSURE Fund & RKVY-RAFTAAR Back Early Agritech Startups",
      "hi": "एग्रीटेक स्टार्टअप्स के लिए ₹750 करोड़ AgriSURE फंड और ₹25 लाख तक सीड ग्रांट"
    },
    "summary": {
      "en": "NABVENTURES is deploying the ₹750 crore SEBI-registered AgriSURE fund, offering equity capital up to ₹25 crore for DPIIT-recognised agritech startups and supply-chain ventures. Early founders can simultaneously apply to RKVY-RAFTAAR incubators for ₹5 lakh pre-seed and ₹25 lakh seed grants plus 3% Agriculture Infrastructure Fund interest subvention.",
      "hi": "NABARD की निवेश इकाई NABVENTURES ₹750 करोड़ के सेबी-पंजीकृत AgriSURE फंड से DPIIT-मान्यता प्राप्त एग्रीटेक स्टार्टअप्स में ₹25 करोड़ तक पूंजी निवेश कर रही है। शुरुआती कृषि उद्यमी RKVY-RAFTAAR इनक्यूबेटरों से ₹5 लाख प्री-सीड व ₹25 लाख सीड ग्रांट तथा AIF में 3% ब्याज छूट भी प्राप्त कर सकते हैं।"
    },
    "takeaway": {
      "en": "Combine RKVY-RAFTAAR non-dilutive grants (up to ₹25L) with AIF 3% loan subvention.",
      "hi": "शुरुआती उद्यमी ₹25 लाख तक RKVY ग्रांट और AIF की 3% ब्याज छूट का एक साथ लाभ लें।"
    }
  },
  {
    "id": "seed_barc_7varieties",
    "pinned": false,
    "topic": "tech",
    "scene": "seeds",
    "source": "BARC / Agri Science",
    "publishedAt": "2026-12-18T13:15:00+05:30",
    "url": "https://www.pib.gov.in/",
    "image": "",
    "title": {
      "en": "Centre Notifies 7 New BARC High-Yield Varieties in Wheat, Moong & Til",
      "hi": "गेहूं, मूंग, तिल व ज्वार की 7 नई उच्च-उपज BARC किस्में अधिसूचित, कुल संख्या 79 पहुंची"
    },
    "summary": {
      "en": "The Central Government notified seven new radiation-bred crop varieties developed by Bhabha Atomic Research Centre across wheat, mungbean, sesame, sorghum, and rice, taking BARC's notified portfolio to 79 varieties. These climate-resilient lines offer shorter maturity, disease resistance, and higher oil or grain recovery for commercial seed multipliers.",
      "hi": "केंद्र सरकार ने भाभा परमाणु अनुसंधान केंद्र (BARC) द्वारा विकसित गेहूं, मूंग, तिल, ज्वार और धान की 7 नई उन्नत फसल किस्मों को अधिसूचित किया है, जिससे BARC किस्मों की कुल संख्या 79 हो गई है। कम अवधि और रोग-प्रतिरोधी क्षमता वाली ये किस्में बीज उत्पादक FPO व किसानों के लिए लाभकारी हैं।"
    },
    "takeaway": {
      "en": "Seed-producing FPOs can license new climate-hardy BARC lines via state seed agencies.",
      "hi": "बीज उत्पादक किसान और FPO राज्य बीज निगमों के माध्यम से इन नई किस्मों का बीज गुणन कर सकते हैं।"
    }
  },
  {
    "id": "seed_trade_pacts",
    "pinned": false,
    "topic": "markets",
    "scene": "export",
    "source": "PIB / Krishi Jagran",
    "publishedAt": "2026-12-18T17:10:00+05:30",
    "url": "https://www.pib.gov.in/PressReleseDetailm.aspx?PRID=2351385",
    "image": "",
    "title": {
      "en": "India-US & India-EU Trade Talks Shield Dairy/Wheat, Boost Basmati & Spices",
      "hi": "भारत-अमेरिका व EU व्यापार वार्ता: डेयरी व गेहूं सुरक्षित, बासमती और मसालों के निर्यात पर जोर"
    },
    "summary": {
      "en": "Union Agriculture Minister Shivraj Singh Chouhan confirmed that India's trade negotiations with the US and European Union strictly safeguard domestic dairy, wheat, and pulse farmers from duty-free imports while expanding export access for Indian basmati rice, spices, processed foods, fishery enterprises, and GI-tagged regional farm clusters.",
      "hi": "केंद्रीय कृषि मंत्री शिवराज सिंह चौहान ने स्पष्ट किया कि भारत-अमेरिका और भारत-EU व्यापार समझौतों में घरेलू डेयरी, गेहूं और दलहन किसानों के हित पूरी तरह सुरक्षित रखे गए हैं। साथ ही बासमती चावल, मसालों, प्रोसेस्ड फूड और GI-टैग वाले भारतीय कृषि उत्पादों के वैश्विक निर्यात को बड़ा बाज़ार मिलेगा।"
    },
    "takeaway": {
      "en": "Jeera, coriander, basmati & spice processors gain stronger EU/US buyer visibility.",
      "hi": "जीरा, धनिया, बासमती और मसाला प्रोसेसिंग इकाइयों को अमेरिका व यूरोप में बेहतर निर्यात अवसर।"
    }
  },
  {
    "id": "seed_urea_nipu",
    "pinned": false,
    "topic": "policy",
    "scene": "soil",
    "source": "CCEA / Cabinet",
    "publishedAt": "2026-12-17T19:45:00+05:30",
    "url": "https://www.pib.gov.in/",
    "image": "",
    "title": {
      "en": "Cabinet Clears 6 Brownfield Urea Plants Adding 7.62 Million MT Capacity",
      "hi": "कैबिनेट ने 5 राज्यों में 6 नए यूरिया संयंत्रों को दी मंजूरी, 76.2 लाख टन उत्पादन क्षमता बढ़ेगी"
    },
    "summary": {
      "en": "The Cabinet Committee on Economic Affairs cleared six brownfield urea units across five states under NIPU 2026, adding 7.62 million metric tonnes of domestic fertiliser capacity. Higher indigenous production cuts import dependence and eases peak Rabi sowing supply bottlenecks for cooperative societies and licensed agri-input dealers.",
      "hi": "आर्थिक मामलों की कैबिनेट समिति (CCEA) ने NIPU 2026 के तहत 5 राज्यों में 6 ब्राउनफील्ड यूरिया संयंत्रों को मंजूरी दी है, जिससे देश में 76.2 लाख मीट्रिक टन अतिरिक्त यूरिया क्षमता जुड़ेगी। घरेलू उत्पादन बढ़ने से आयात पर निर्भरता घटेगी और रबी बुवाई सीजन में खाद उपलब्धता सुगम होगी।"
    },
    "takeaway": {
      "en": "7.62 MMT indigenous urea expansion strengthens timely Rabi/Kharif dealer supply.",
      "hi": "76.2 लाख टन स्वदेशी उत्पादन बढ़ने से पीक सीजन में सहकारी समितियों व डीलरों को समय पर खाद आपूर्ति।"
    }
  },
  {
    "id": "seed_crisil_agrochem",
    "pinned": false,
    "topic": "markets",
    "scene": "weather_ag",
    "source": "Crisil / BusinessLine",
    "publishedAt": "2026-12-17T14:00:00+05:30",
    "url": "https://www.thehindubusinessline.com/economy/agri-business/",
    "image": "",
    "title": {
      "en": "Crisil Forecasts 1–3% FY27 Agrochem Growth, 6–8% Rebound Next Fiscal",
      "hi": "क्रिसिल अनुमान: FY27 में एग्रोकेमिकल सेक्टर की वृद्धि 1–3%, अगले वित्त वर्ष में 6–8% उछाल"
    },
    "summary": {
      "en": "Crisil projects Indian agrochemical revenue growth to moderate to 1–3% in FY27 amid uneven monsoon distribution and 58% reservoir storage, before rebounding to 6–8% next fiscal. Agri-input dealers are prioritising fast-moving Rabi fungicides, aphid insecticides, and tighter inventory credit discipline this quarter.",
      "hi": "क्रिसिल रिपोर्ट के अनुसार असमान मानसून और जलाशयों में 58% जलस्तर के चलते FY27 में घरेलू एग्रोकेमिकल सेक्टर की वृद्धि 1–3% रहने तथा अगले वित्त वर्ष में 6–8% उछाल का अनुमान है। रबी सीजन में कृषि डीलर तेज़ खपत वाले फफूंदनाशक व माहू कीटनाशक स्टॉक और नकद चक्र पर फोकस कर रहे हैं।"
    },
    "takeaway": {
      "en": "Input counters should keep lean slow-SKU inventory & stock fast-turn Rabi IPM lines.",
      "hi": "कृषि सेवा केंद्र धीमी बिक्री वाले स्टॉक के बजाय रबी फफूंदनाशक व माहू नियंत्रण उत्पादों पर ध्यान दें।"
    }
  },
  {
    "id": "seed_icar_drone_tech",
    "pinned": false,
    "topic": "tech",
    "scene": "drone",
    "source": "ICAR / Krishi Tech",
    "publishedAt": "2026-12-15T12:15:00+05:30",
    "url": "https://icar.org.in/",
    "image": "",
    "title": {
      "en": "Rural Kisan Drone Custom-Hiring Hubs Spray 1 Acre in 8 Minutes",
      "hi": "किसान ड्रोन कस्टम-हायरिंग केंद्रों से 8 मिनट और 10 लीटर पानी में 1 एकड़ स्प्रे संभव"
    },
    "summary": {
      "en": "ICAR-validated Kisan Drone protocols enable rural spray entrepreneurs and FPO custom-hiring centres to cover one acre in 7–10 minutes using 10 litres of water instead of 180 litres. Operators charging ₹350–₹500 per acre across wheat, mustard, and tomato belts are achieving rapid seasonal payback.",
      "hi": "ICAR प्रमाणित किसान ड्रोन तकनीक से ग्रामीण युवा उद्यमी और FPO कस्टम-हायरिंग सेंटर 180 लीटर के बजाय मात्र 10 लीटर पानी में 7–10 मिनट के भीतर एक एकड़ स्प्रे कर रहे हैं। गेहूं, सरसों और टमाटर क्षेत्रों में ₹350–₹500 प्रति एकड़ किराए पर यह ग्रामीण सर्विस मॉडल तेजी से मुनाफा दे रहा है।"
    },
    "takeaway": {
      "en": "₹350–₹500/acre custom spray service saves 90% water & avoids tall-crop trampling.",
      "hi": "₹350–₹500 प्रति एकड़ ड्रोन स्प्रे सर्विस से 90% पानी बचत और खड़ी फसल में टूट-फूट से बचाव।"
    }
  }
];

  /* Dual-Language Genuine RSS Feeds (English + Native Hindi Agri Desks) */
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
      topic: "fpo",
      defaultSource: "Krishi Jagran Hindi",
      rss: "https://news.google.com/rss/search?q=(site:hindi.krishijagran.com+OR+site:pib.gov.in)+(FPO+OR+MSP+OR+%E0%A4%95%E0%A4%BF%E0%A4%B8%E0%A4%BE%E0%A4%A8+OR+%E0%A4%95%E0%A5%83%E0%A4%B7%E0%A4%BF)&hl=hi&gl=IN&ceid=IN:hi"
    }
  ];

  let activeTab = "crop"; // "crop" | "news"
  let activeTopic = "all";
  let curNewsIdx = 0;
  let newsAnimating = false;
  let stories = [];
  let savedIds = [];
  let transCache = {};
  let inflightTrans = {};
  let syncing = false;
  let speakingId = "";

  const nFlipState = { active: false, dir: 0, targetIdx: 0 };

  /* ---------------- 1. Reliable Bilingual Language Detection ---------------- */
  function getLang() {
    try {
      if (typeof lang !== "undefined" && (lang === "hi" || lang === "en")) return lang;
    } catch (e) {}
    const btnTxt = (document.getElementById("langBtn")?.textContent || "").trim();
    if (btnTxt === "EN") return "hi";
    if (btnTxt === "हिं") return "en";
    try {
      const p = JSON.parse(localStorage.getItem("fp_prefs_v12") || "{}");
      if (p.lang === "hi" || p.lang === "en") return p.lang;
    } catch (e) {}
    return "en";
  }

  function hasDevanagari(s) {
    return /[\u0900-\u097F]/.test(String(s || ""));
  }

  function escHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function safeAttrSelectorVal(id) {
    const s = String(id == null ? "" : id);
    if (typeof CSS !== "undefined" && typeof CSS.escape === "function") return CSS.escape(s);
    return s.replace(/["\\]/g, "\\$&");
  }

  function fpHashId(prefix, text) {
    const str = String(text || "");
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return prefix + (h >>> 0).toString(36);
  }

  function capTo60Words(rawText, fallbackTitle) {
    let clean = String(rawText || "")
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;/gi, " ")
      .replace(/&amp;/gi, "&")
      .replace(/&quot;/gi, '"')
      .replace(/&#39;/gi, "'")
      .replace(/\s*(Read more|Click here|Also Read|Continue reading|और पढ़ें).*$/i, "")
      .replace(/\s+/g, " ")
      .trim();

    if (clean.length < 22 && fallbackTitle) clean = String(fallbackTitle).trim();
    const words = clean.split(" ").filter(Boolean);
    if (words.length <= 60) return words.join(" ");

    const sliced = words.slice(0, 60).join(" ");
    const lastStop = Math.max(sliced.lastIndexOf(". "), sliced.lastIndexOf("। "));
    if (lastStop > sliced.length * 0.6) {
      return sliced.slice(0, lastStop + 1).trim();
    }
    return sliced.replace(/[,;:\-–—]+$/, "").trim() + "...";
  }

  function countWords(txt) {
    return String(txt || "").trim().split(/\s+/).filter(Boolean).length;
  }

  function classifyTopic(title, desc, fallback) {
    const hay = `${title} ${desc}`.toLowerCase();
    if (/(startup|agritech|funding|seed|grant|venture|agrisure|incubat|rkvy|entrepreneur|स्टार्टअप|उद्यम|फंड)/.test(hay)) return "startups";
    if (/(fpo|fpc|processing|mofpi|apeda|pli|pmfme|cold chain|warehouse|dairy|packaging|प्रोसेसिंग|निर्यात|डेयरी)/.test(hay)) return "fpo";
    if (/(icar|barc|drone|variety|genome|breed|sensor|ai |iot|irrigation|ड्रोन|किस्म|अनुसंधान)/.test(hay)) return "tech";
    if (/(export|trade|mandi|price|crisil|agrochemical|tariff|market|commodity|मंडी|व्यापार|बाजार)/.test(hay)) return "markets";
    if (/(msp|ministry|cabinet|procurement|subsidy|pib|scheme|urea|kisan|सब्सिडी|खरीद|योजना|कैबिनेट)/.test(hay)) return "policy";
    return fallback || "policy";
  }

  function detectScene(st) {
    if (st.scene) return st.scene;
    const hay = `${st.title?.en || ""} ${st.summary?.en || ""} ${st.title?.hi || ""}`.toLowerCase();
    if (/(drone|spray|iot|sensor|ai |ड्रोन)/.test(hay)) return "drone";
    if (/(apeda|export|trade|eu|us |port|global|निर्यात|व्यापार)/.test(hay)) return "export";
    if (/(startup|agrisure|funding|venture|grant|rkvy|स्टार्टअप|फंड|ग्रांट)/.test(hay)) return "startup";
    if (/(processing|mofpi|pli|cold|packhouse|storage|प्रोसेसिंग|गोदाम)/.test(hay)) return "processing";
    if (/(soil|urea|fertilis|fertiliz|npk|dap|मिट्टी|यूरिया|खाद)/.test(hay)) return "soil";
    if (/(variety|varieties|barc|icar|seed|genome|किस्म|बीज)/.test(hay)) return "seeds";
    if (/(dairy|milk|livestock|cattle|fish|डेयरी|पशु|दूध)/.test(hay)) return "dairy";
    if (/(monsoon|rain|reservoir|weather|crisil|frost|मानसून|बारिश|मौसम)/.test(hay)) return "weather_ag";
    if (/(msp|procurement|mandi|wheat|pulse|oilseed|खरीद|मंडी|दलहन)/.test(hay)) return "msp";
    return st.topic === "startups" ? "startup" : (st.topic === "fpo" ? "processing" : "policy");
  }

  function defaultTakeawayForTopic(topic, isHi) {
    const map = {
      startups: {
        en: "Track DPIIT, RKVY-RAFTAAR & NABARD windows for non-dilutive agri capital.",
        hi: "एग्री-स्टार्टअप ग्रांट और NABARD/RKVY फंडिंग अवसरों पर सीधी नज़र रखें।"
      },
      fpo: {
        en: "Value-added grading, packaging & direct buyer contracts lift FPO margins.",
        hi: "ग्रेडिंग, पैकेजिंग और सीधे कॉन्ट्रैक्ट खरीद से FPO के मुनाफे में बढ़ोतरी।"
      },
      policy: {
        en: "Check district agriculture portal & CSC timelines to claim scheme benefits early.",
        hi: "योजना व MSP खरीद का समय पर लाभ लेने हेतु जिला कृषि पोर्टल व पंजीकरण जांचें।"
      },
      markets: {
        en: "Align staggered mandi selling & input stocking with live export/price signals.",
        hi: "मंडी भाव और निर्यात मांग के रुझान के अनुसार फसल बिक्री व स्टॉक योजना बनाएं।"
      },
      tech: {
        en: "Field-tested ICAR/SAU varieties & precision tools cut per-acre input cost.",
        hi: "प्रमाणित नई किस्मों और आधुनिक कृषि तकनीक से प्रति एकड़ लागत में सीधी बचत।"
      }
    };
    const row = map[topic] || map.policy;
    return isHi ? row.hi : row.en;
  }

  /* ---------------- 2. Automatic Bilingual Live-RSS Translation Engine ---------------- */
  function loadTransCache() {
    try {
      transCache = JSON.parse(localStorage.getItem(TRANS_CACHE_KEY) || "{}") || {};
    } catch (e) { transCache = {}; }
  }

  function saveTransCache() {
    try {
      const keys = Object.keys(transCache);
      if (keys.length > 160) {
        keys.slice(0, keys.length - 140).forEach(k => delete transCache[k]);
      }
      localStorage.setItem(TRANS_CACHE_KEY, JSON.stringify(transCache));
    } catch (e) {}
  }

  async function translateRawString(text, sl, tl) {
    const clean = String(text || "").trim();
    if (!clean) return "";

    /* Engine 1: Fast Google GTX JSON Endpoint (CORS-enabled in browsers) */
    try {
      const ctrl = new AbortController();
      const tm = setTimeout(() => ctrl.abort(), 5000);
      const u1 = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${sl}&tl=${tl}&dt=t&q=${encodeURIComponent(clean)}`;
      const r1 = await fetch(u1, { credentials: "omit", signal: ctrl.signal });
      clearTimeout(tm);
      if (r1.ok) {
        const j1 = await r1.json();
        if (Array.isArray(j1) && Array.isArray(j1[0])) {
          const joined = j1[0].map(seg => (seg && seg[0]) ? seg[0] : "").join("").trim();
          if (joined) return joined;
        }
      }
    } catch (e) {}

    /* Engine 2: MyMemory Verified CORS REST Fallback */
    try {
      const ctrl2 = new AbortController();
      const tm2 = setTimeout(() => ctrl2.abort(), 5500);
      const u2 = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(clean.slice(0, 480))}&langpair=${sl}|${tl}`;
      const r2 = await fetch(u2, { credentials: "omit", signal: ctrl2.signal });
      clearTimeout(tm2);
      if (r2.ok) {
        const j2 = await r2.json();
        const tr = j2 && j2.responseData && j2.responseData.translatedText;
        if (tr && !String(tr).includes("MYMEMORY WARNING")) return String(tr).trim();
      }
    } catch (e) {}

    return "";
  }

  function applyCachedTranslationsToStory(st) {
    if (!st || !st.id) return;
    if (typeof st.title !== "object") st.title = { en: String(st.title || ""), hi: String(st.title || "") };
    if (typeof st.summary !== "object") st.summary = { en: String(st.summary || ""), hi: String(st.summary || "") };

    const hiHit = transCache[st.id + "::hi"];
    if (hiHit) {
      if (hiHit.t) st.title.hi = hiHit.t;
      if (hiHit.s) st.summary.hi = hiHit.s;
      if (hiHit.k) st.takeaway = Object.assign({}, st.takeaway || {}, { hi: hiHit.k });
    }
    const enHit = transCache[st.id + "::en"];
    if (enHit) {
      if (enHit.t) st.title.en = enHit.t;
      if (enHit.s) st.summary.en = enHit.s;
      if (enHit.k) st.takeaway = Object.assign({}, st.takeaway || {}, { en: enHit.k });
    }
  }

  function storyNeedsTranslation(st, targetLang) {
    if (!st) return false;
    applyCachedTranslationsToStory(st);
    if (targetLang === "hi") {
      return !hasDevanagari(st.title?.hi) || !hasDevanagari(st.summary?.hi);
    } else {
      return hasDevanagari(st.title?.en) || hasDevanagari(st.summary?.en);
    }
  }

  async function ensureStoryTranslated(st, targetLang) {
    if (!st || !navigator.onLine || !storyNeedsTranslation(st, targetLang)) return false;
    const lockKey = st.id + "::" + targetLang;
    if (inflightTrans[lockKey]) return inflightTrans[lockKey];

    inflightTrans[lockKey] = (async () => {
      try {
        const sl = targetLang === "hi" ? "en" : "hi";
        const srcTitle = targetLang === "hi" ? (st.title?.en || st.title?.hi) : (st.title?.hi || st.title?.en);
        const srcSum   = targetLang === "hi" ? (st.summary?.en || st.summary?.hi) : (st.summary?.hi || st.summary?.en);

        /* Translate headline & 60-word summary in parallel for ~200ms turnaround */
        const [trTitle, trSumRaw] = await Promise.all([
          translateRawString(srcTitle, sl, targetLang),
          translateRawString(srcSum, sl, targetLang)
        ]);

        if (trTitle || trSumRaw) {
          const finalTitle = trTitle || srcTitle;
          const finalSum = capTo60Words(trSumRaw || srcSum, finalTitle);
          if (targetLang === "hi") {
            st.title.hi = finalTitle;
            st.summary.hi = finalSum;
          } else {
            st.title.en = finalTitle;
            st.summary.en = finalSum;
          }
          transCache[lockKey] = { t: finalTitle, s: finalSum };
          saveTransCache();
          updateSingleRenderedCardText(st.id);
          return true;
        }
      } catch (e) {} finally {
        delete inflightTrans[lockKey];
      }
      return false;
    })();

    return inflightTrans[lockKey];
  }

  function warmTranslationsAroundCursor() {
    const lg = getLang();
    const list = getFilteredStories();
    if (!list.length) return;
    /* Prioritize currently visible card first, then next 4 cards */
    const indices = [curNewsIdx, (curNewsIdx + 1) % list.length, (curNewsIdx + 2) % list.length, (curNewsIdx + 3) % list.length];
    indices.forEach(idx => {
      const st = list[idx];
      if (st && storyNeedsTranslation(st, lg)) {
        ensureStoryTranslated(st, lg);
      }
    });
  }

  function updateSingleRenderedCardText(storyId) {
    if (activeTab !== "news" || nFlipState.active) return;
    const isHi = getLang() === "hi";
    const list = getFilteredStories();
    const idx = list.findIndex(x => x.id === storyId);
    if (idx < 0) return;
    const st = list[idx];
    const slideEl = document.querySelector(`#newsSlidesHost .slide[data-sid="${safeAttrSelectorVal(storyId)}"]`);
    if (!slideEl) return;

    const titleTxt = isHi ? (st.title?.hi || st.title?.en) : (st.title?.en || st.title?.hi);
    const sum60    = capTo60Words(isHi ? (st.summary?.hi || st.summary?.en) : (st.summary?.en || st.summary?.hi), titleTxt);
    const wCount   = countWords(sum60);
    const tkTxt    = (st.takeaway && st.takeaway[isHi ? "hi" : "en"]) || defaultTakeawayForTopic(st.topic, isHi);

    const hEl = slideEl.querySelector(".nheadline");
    const sEl = slideEl.querySelector(".nsummary");
    const wEl = slideEl.querySelector(".nword-txt");
    const kEl = slideEl.querySelector(".ntake-txt");
    const trChip = slideEl.querySelector(".ntr-chip");
    if (hEl) hEl.textContent = titleTxt;
    if (sEl) sEl.textContent = sum60;
    if (wEl) wEl.textContent = `${wCount} ${isHi ? "शब्द • ~20 सेकंड" : "words • ~20s"}`;
    if (kEl) kEl.textContent = tkTxt;
    if (trChip) trChip.remove();
  }

  /* ---------------- 3. 10 Rich Editorial Magazine SVG Illustrations ---------------- */
  function buildEditorialSceneSvg(st) {
    const scene = detectScene(st);
    const themes = {
      drone: {
        c1: "#042f2e", c2: "#059669", c3: "#fbbf24", acc: "#6ee7b7",
        art: `<path d="M0 320 Q240 265 520 310 T800 285 L800 440 L0 440 Z" fill="#064e3b"/>
              <path d="M0 365 Q280 320 560 360 T800 340 L800 440 L0 440 Z" fill="#022c22"/>
              <g stroke="#34d399" stroke-opacity="0.22" stroke-width="2" fill="none">
                <path d="M80 440 L310 295"/><path d="M240 440 L390 295"/><path d="M420 440 L470 295"/><path d="M600 440 L555 295"/>
              </g>
              <polygon points="400,185 275,345 525,345" fill="url(#sprayCone)"/>
              <g transform="translate(400,162)">
                <line x1="-88" y1="-12" x2="88" y2="-12" stroke="#e2e8f0" stroke-width="6" stroke-linecap="round"/>
                <line x1="-54" y1="-12" x2="-34" y2="16" stroke="#94a3b8" stroke-width="4"/>
                <line x1="54" y1="-12" x2="34" y2="16" stroke="#94a3b8" stroke-width="4"/>
                <rect x="-36" y="-24" width="72" height="26" rx="11" fill="#f8fafc"/>
                <rect x="-18" y="-16" width="36" height="10" rx="5" fill="#10b981"/>
                <ellipse cx="-88" cy="-20" rx="34" ry="5" fill="#6ee7b7" opacity="0.8"/>
                <ellipse cx="88" cy="-20" rx="34" ry="5" fill="#6ee7b7" opacity="0.8"/>
                <circle cx="0" cy="14" r="6" fill="#fbbf24"/>
              </g>`
      },
      export: {
        c1: "#0f172a", c2: "#1d4ed8", c3: "#38bdf8", acc: "#fde047",
        art: `<circle cx="630" cy="125" r="88" fill="#38bdf8" opacity="0.14"/>
              <path d="M90 245 Q380 85 685 195" stroke="#fde047" stroke-width="2.5" stroke-dasharray="7 7" fill="none" opacity="0.75"/>
              <circle cx="90" cy="245" r="6" fill="#fde047"/><circle cx="685" cy="195" r="7" fill="#34d399"/>
              <path d="M0 325 Q200 305 400 325 T800 320 L800 440 L0 440 Z" fill="#0b1e3b"/>
              <g transform="translate(230,225)">
                <rect x="20" y="35" width="74" height="42" rx="4" fill="#10b981"/>
                <rect x="100" y="20" width="74" height="57" rx="4" fill="#f59e0b"/>
                <rect x="180" y="35" width="74" height="42" rx="4" fill="#3b82f6"/>
                <rect x="262" y="8" width="54" height="69" rx="5" fill="#f8fafc"/>
                <rect x="274" y="20" width="30" height="14" rx="2" fill="#1e3a8a"/>
                <polygon points="0,77 345,77 318,118 24,118" fill="#e2e8f0"/>
                <polygon points="10,90 332,90 318,118 24,118" fill="#ef4444"/>
              </g>`
      },
      startup: {
        c1: "#052e16", c2: "#047857", c3: "#34d399", acc: "#bef264",
        art: `<g opacity="0.22" stroke="#a7f3d0" stroke-width="1">
                <line x1="120" y1="90" x2="120" y2="350"/><line x1="260" y1="90" x2="260" y2="350"/>
                <line x1="400" y1="90" x2="400" y2="350"/><line x1="540" y1="90" x2="540" y2="350"/>
                <line x1="680" y1="90" x2="680" y2="350"/>
              </g>
              <rect x="185" y="255" width="46" height="95" rx="8" fill="#10b981" opacity="0.55"/>
              <rect x="265" y="215" width="46" height="135" rx="8" fill="#34d399" opacity="0.7"/>
              <rect x="345" y="170" width="46" height="180" rx="8" fill="#6ee7b7" opacity="0.85"/>
              <rect x="425" y="122" width="46" height="228" rx="8" fill="#fde047"/>
              <path d="M170 265 Q300 215 448 112" stroke="#ffffff" stroke-width="5" fill="none" stroke-linecap="round"/>
              <circle cx="448" cy="112" r="9" fill="#fde047" stroke="#fff" stroke-width="3"/>
              <g transform="translate(575,205)">
                <circle cx="0" cy="0" r="64" fill="rgba(255,255,255,0.12)" stroke="#a7f3d0" stroke-width="2"/>
                <path d="M0 32 L0 -12" stroke="#fde047" stroke-width="5" stroke-linecap="round"/>
                <path d="M0 4 C-32 4 -36 -26 -4 -26 C-4 -6 0 4 0 4 Z" fill="#4ade80"/>
                <path d="M0 -6 C32 -6 36 -36 4 -36 C4 -16 0 -6 0 -6 Z" fill="#bef264"/>
              </g>`
      },
      processing: {
        c1: "#1e1b4b", c2: "#1e40af", c3: "#f59e0b", acc: "#fde68a",
        art: `<circle cx="650" cy="115" r="52" fill="#fbbf24" opacity="0.85"/>
              <path d="M0 340 L800 340 L800 440 L0 440 Z" fill="#0f172a"/>
              <g transform="translate(175,155)">
                <rect x="0" y="55" width="76" height="130" rx="36" fill="#cbd5e1"/>
                <rect x="88" y="35" width="76" height="150" rx="36" fill="#e2e8f0"/>
                <polygon points="180,95 255,55 330,95 405,55 465,95 465,185 180,185" fill="#f8fafc"/>
                <rect x="210" y="122" width="44" height="63" rx="5" fill="#1e3a8a"/>
                <rect x="285" y="118" width="38" height="32" rx="4" fill="#38bdf8"/>
                <rect x="345" y="118" width="38" height="32" rx="4" fill="#38bdf8"/>
                <rect x="195" y="96" width="255" height="8" fill="#f59e0b"/>
              </g>`
      },
      msp: {
        c1: "#451a03", c2: "#b45309", c3: "#fbbf24", acc: "#fef08a",
        art: `<circle cx="400" cy="255" r="145" fill="#fbbf24" opacity="0.22"/>
              <circle cx="400" cy="255" r="95" fill="#fde047" opacity="0.32"/>
              <path d="M0 315 Q230 265 450 312 T800 285 L800 440 L0 440 Z" fill="#78350f"/>
              <path d="M0 355 Q280 315 540 355 T800 335 L800 440 L0 440 Z" fill="#451a03"/>
              <g transform="translate(400,195)" stroke="#fef08a" stroke-width="4" fill="#fde047">
                <line x1="0" y1="85" x2="0" y2="-55"/>
                <ellipse cx="-16" cy="-35" rx="8" ry="15" transform="rotate(-28 -16 -35)"/>
                <ellipse cx="16" cy="-35" rx="8" ry="15" transform="rotate(28 16 -35)"/>
                <ellipse cx="-18" cy="-5" rx="9" ry="16" transform="rotate(-28 -18 -5)"/>
                <ellipse cx="18" cy="-5" rx="9" ry="16" transform="rotate(28 18 -5)"/>
                <ellipse cx="-18" cy="25" rx="9" ry="16" transform="rotate(-28 -18 25)"/>
                <ellipse cx="18" cy="25" rx="9" ry="16" transform="rotate(28 18 25)"/>
              </g>`
      },
      soil: {
        c1: "#14532d", c2: "#15803d", c3: "#d97706", acc: "#fde68a",
        art: `<path d="M0 245 Q220 225 420 245 T800 235 L800 315 L0 315 Z" fill="#92400e"/>
              <path d="M0 305 Q260 290 510 308 T800 298 L800 440 L0 440 Z" fill="#451a03"/>
              <g transform="translate(400,242)">
                <path d="M0 0 L0 -92" stroke="#86efac" stroke-width="7" stroke-linecap="round"/>
                <path d="M0 -42 C-54 -42 -62 -94 -8 -90 C-8 -58 0 -42 0 -42 Z" fill="#4ade80"/>
                <path d="M0 -58 C54 -58 62 -110 8 -106 C8 -74 0 -58 0 -58 Z" fill="#bbf7d0"/>
                <path d="M0 4 Q-28 45 -58 68 M0 8 Q25 50 56 72 M0 4 L4 82" stroke="#fcd34d" stroke-width="3" fill="none" opacity="0.7"/>
              </g>
              <circle cx="235" cy="345" r="16" fill="#34d399" opacity="0.8"/><text x="229" y="350" fill="#052e16" font-size="13" font-weight="900">N</text>
              <circle cx="545" cy="338" r="16" fill="#fbbf24" opacity="0.85"/><text x="540" y="343" fill="#451a03" font-size="13" font-weight="900">P</text>
              <circle cx="610" cy="362" r="16" fill="#38bdf8" opacity="0.85"/><text x="605" y="367" fill="#0f172a" font-size="13" font-weight="900">K</text>`
      },
      seeds: {
        c1: "#064e3b", c2: "#0d9488", c3: "#a7f3d0", acc: "#fef08a",
        art: `<circle cx="400" cy="210" r="118" fill="rgba(255,255,255,0.07)" stroke="#5eead4" stroke-width="2" stroke-dasharray="6 6"/>
              <path d="M230 270 C310 130 490 290 570 150" stroke="#fde047" stroke-width="5" fill="none" stroke-linecap="round"/>
              <path d="M230 150 C310 290 490 130 570 270" stroke="#5eead4" stroke-width="5" fill="none" stroke-linecap="round"/>
              <g fill="#ffffff" opacity="0.85">
                <circle cx="275" cy="210" r="6"/><circle cx="345" cy="210" r="6"/><circle cx="455" cy="210" r="6"/><circle cx="525" cy="210" r="6"/>
              </g>`
      },
      dairy: {
        c1: "#0c4a6e", c2: "#0284c7", c3: "#bae6fd", acc: "#fde047",
        art: `<circle cx="640" cy="110" r="46" fill="#fde047" opacity="0.88"/>
              <path d="M0 305 Q210 250 430 298 T800 275 L800 440 L0 440 Z" fill="#15803d"/>
              <path d="M0 350 Q310 315 590 352 T800 340 L800 440 L0 440 Z" fill="#14532d"/>
              <g transform="translate(335,175)">
                <polygon points="65,0 135,44 135,125 0,125 0,44" fill="#f8fafc"/>
                <polygon points="-10,46 65,-6 145,46" fill="#ef4444"/>
                <rect x="46" y="70" width="40" height="55" rx="6" fill="#0c4a6e"/>
              </g>`
      },
      weather_ag: {
        c1: "#0f172a", c2: "#0f766e", c3: "#38bdf8", acc: "#bae6fd",
        art: `<g transform="translate(275,115)" fill="#e2e8f0" opacity="0.92">
                <circle cx="70" cy="65" r="44"/><circle cx="125" cy="48" r="56"/><circle cx="185" cy="68" r="40"/>
                <rect x="68" y="65" width="120" height="44" rx="18"/>
              </g>
              <g stroke="#38bdf8" stroke-width="3.5" stroke-linecap="round" opacity="0.8">
                <line x1="330" y1="242" x2="312" y2="288"/><line x1="380" y1="242" x2="362" y2="288"/>
                <line x1="430" y1="242" x2="412" y2="288"/><line x1="480" y1="242" x2="462" y2="288"/>
              </g>
              <path d="M0 330 Q230 290 470 330 T800 315 L800 440 L0 440 Z" fill="#065f46"/>`
      },
      policy: {
        c1: "#1c1917", c2: "#78350f", c3: "#f59e0b", acc: "#fde68a",
        art: `<circle cx="400" cy="215" r="128" fill="#f59e0b" opacity="0.13"/>
              <g transform="translate(275,125)" fill="#fde68a" opacity="0.9">
                <path d="M55 95 C55 35 195 35 195 95 Z"/>
                <rect x="121" y="18" width="8" height="28" rx="4"/>
                <rect x="35" y="95" width="180" height="14" rx="4"/>
                <rect x="52" y="114" width="18" height="72" rx="3"/><rect x="94" y="114" width="18" height="72" rx="3"/>
                <rect x="138" y="114" width="18" height="72" rx="3"/><rect x="180" y="114" width="18" height="72" rx="3"/>
                <rect x="25" y="188" width="200" height="16" rx="4"/>
              </g>`
      }
    };
    const th = themes[scene] || themes.policy;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="440" viewBox="0 0 800 440">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${th.c1}"/><stop offset="100%" stop-color="${th.c2}"/>
        </linearGradient>
        <linearGradient id="sprayCone" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#6ee7b7" stop-opacity="0.45"/><stop offset="100%" stop-color="#6ee7b7" stop-opacity="0.02"/>
        </linearGradient>
      </defs>
      <rect width="800" height="440" fill="url(#bg)"/>
      <circle cx="710" cy="70" r="185" fill="${th.c3}" opacity="0.1"/>
      <circle cx="85" cy="380" r="165" fill="${th.acc}" opacity="0.07"/>
      ${th.art}
    </svg>`;
    return "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(svg);
  }

  function formatRelTime(isoStr, isHi) {
    const d = new Date(isoStr);
    if (isNaN(d.getTime())) return isHi ? "ताज़ा" : "Live";
    const mins = Math.max(1, Math.round((Date.now() - d.getTime()) / 60000));
    if (mins < 60) return isHi ? `${mins} मिनट पहले` : `${mins}m ago`;
    const hrs = Math.round(mins / 60);
    if (hrs < 24) return isHi ? `${hrs} घंटे पहले` : `${hrs}h ago`;
    const days = Math.round(hrs / 24);
    if (days === 1) return isHi ? "कल" : "Yesterday";
    if (days <= 7) return isHi ? `${days} दिन पहले` : `${days}d ago`;
    return d.toLocaleDateString(isHi ? "hi-IN" : "en-IN", { day: "numeric", month: "short" });
  }

  /* ---------------- 4. Story Storage, Interleaving & Live RSS Sync ---------------- */
  function mergeAndDedupe(liveArr, seedArr) {
    const seen = new Set();
    const pinned = [];
    const live = [];
    const seeds = [];

    (liveArr || []).forEach(item => {
      if (!item) return;
      applyCachedTranslationsToStory(item);
      const tKey = typeof item.title === "object" ? (item.title.en || item.title.hi) : item.title;
      const sig = item.custom
        ? ("custom_" + item.id)
        : String(tKey || "").toLowerCase().replace(/[^a-z0-9\u0900-\u097F]+/g, "").slice(0, 42);
      if (!sig || seen.has(sig)) return;
      seen.add(sig);
      if (item.pinned) pinned.push(item);
      else live.push(item);
    });

    (seedArr || []).forEach(item => {
      const tKey = item.title.en;
      const sig = String(tKey || "").toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 42);
      if (seen.has(sig)) return;
      seen.add(sig);
      seeds.push(item);
    });

    live.sort((a, b) => new Date(b.publishedAt || 0) - new Date(a.publishedAt || 0));

    /* Smart editorial blend: Pinned stories first, then alternate verified bilingual highlights & live RSS */
    const blended = pinned.slice();
    let li = 0, si = 0;
    while (li < live.length || si < seeds.length) {
      if (si < seeds.length && (blended.length === pinned.length || li % 2 === 1 || li >= live.length)) {
        blended.push(seeds[si++]);
      }
      if (li < live.length) {
        blended.push(live[li++]);
      }
    }
    return blended.slice(0, 48);
  }

  function loadCachedStories() {
    loadTransCache();
    try {
      savedIds = JSON.parse(localStorage.getItem(NEWS_BM_KEY) || localStorage.getItem("fp_news_saved_v15") || "[]");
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
      : (localStorage.getItem("fp_gas_endpoint_v14") || DEFAULT_GAS_EP);
    if (!ep || !ep.startsWith("https://script.google.com/")) return null;

    const sep = ep.includes("?") ? "&" : "?";
    const url = `${ep}${sep}action=live_news${forceRefresh ? "&refresh=1" : ""}`;
    const ctrl = new AbortController();
    const tm = setTimeout(() => ctrl.abort(), 15000);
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

      data.items.slice(0, 7).forEach((it, idx) => {
        let rawTitle = String(it.title || "").trim();
        let publisher = feed.defaultSource;
        const dashIdx = rawTitle.lastIndexOf(" - ");
        if (dashIdx > 18) {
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
          id: fpHashId("live_", rawTitle + "|" + link + "|" + idx),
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
    updateSyncBtnState();

    try {
      const gasItems = await fetchFromAppsScript(manual).catch(() => null);
      let combinedLive = Array.isArray(gasItems) ? gasItems : [];
      const hasRssFromGas = combinedLive.some(x => !x.custom);
      if (!hasRssFromGas) {
        const directRss = await fetchDirectRssFallback().catch(() => []);
        combinedLive = combinedLive.concat(directRss);
      }
      if (combinedLive.length) {
        const prevId = getFilteredStories()[curNewsIdx]?.id;
        stories = mergeAndDedupe(combinedLive, SEED_STORIES);
        if (prevId) {
          const foundIdx = getFilteredStories().findIndex(x => x.id === prevId);
          if (foundIdx >= 0) curNewsIdx = foundIdx;
        }
        try {
          localStorage.setItem(NEWS_CACHE_KEY, JSON.stringify({ ts: Date.now(), items: stories }));
        } catch (e) {}
        if (manual && typeof showToast === "function") {
          showToast(getLang() === "hi" ? "✓ ताज़ा 60-शब्द कृषि व बिज़नेस ख़बरें अपडेट हुईं" : "✓ Live 60-word agri & business news synced");
        }
      }
    } finally {
      syncing = false;
      updateSyncBtnState();
      updateModeBadgeCount();
      if (activeTab === "news" && !nFlipState.active) {
        renderNewsDeck();
        warmTranslationsAroundCursor();
      }
    }
  }

  function getFilteredStories() {
    if (activeTopic === "saved") return stories.filter(s => savedIds.includes(s.id));
    if (activeTopic === "all") return stories;
    return stories.filter(s => s.topic === activeTopic);
  }

  /* ---------------- 5. Audio Voice Brief (hi-IN / en-IN) ---------------- */
  function stopSpeech() {
    speakingId = "";
    try {
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    } catch (e) {}
    document.querySelectorAll(".nvoice-btn.on").forEach(b => {
      b.classList.remove("on");
      const lbl = b.querySelector(".nv-lbl");
      if (lbl) lbl.textContent = getLang() === "hi" ? "सुनें" : "Listen";
    });
  }

  function toggleSpeakStory(id) {
    if (!("speechSynthesis" in window)) {
      if (typeof showToast === "function") showToast(getLang() === "hi" ? "इस ब्राउज़र में वॉइस उपलब्ध नहीं है" : "Voice reader not supported on this browser");
      return;
    }
    if (speakingId === id) {
      stopSpeech();
      return;
    }
    stopSpeech();
    const isHi = getLang() === "hi";
    const st = stories.find(x => x.id === id);
    if (!st) return;

    const t = isHi ? (st.title?.hi || st.title?.en) : (st.title?.en || st.title?.hi);
    const s = capTo60Words(isHi ? (st.summary?.hi || st.summary?.en) : (st.summary?.en || st.summary?.hi), t);
    const utter = new SpeechSynthesisUtterance(`${t}. ${s}`);
    utter.lang = isHi ? "hi-IN" : "en-IN";
    utter.rate = isHi ? 0.98 : 1.02;
    speakingId = id;

    document.querySelectorAll(`.nvoice-btn[data-speak="${safeAttrSelectorVal(id)}"]`).forEach(b => {
      b.classList.add("on");
      const lbl = b.querySelector(".nv-lbl");
      if (lbl) lbl.textContent = isHi ? "रोकें" : "Stop";
    });

    utter.onend = () => stopSpeech();
    utter.onerror = () => stopSpeech();
    window.speechSynthesis.speak(utter);
  }

  function toggleSaveStory(id) {
    const isHi = getLang() === "hi";
    const i = savedIds.indexOf(id);
    if (i >= 0) {
      savedIds.splice(i, 1);
      if (typeof showToast === "function") showToast(isHi ? "सेव सूची से हटाया गया" : "Removed from Saved News");
    } else {
      savedIds.unshift(id);
      if (typeof showToast === "function") showToast(isHi ? "🔖 60-शब्द ख़बर सेव हो गई!" : "🔖 60w Brief Saved!");
    }
    try { localStorage.setItem(NEWS_BM_KEY, JSON.stringify(savedIds)); } catch (e) {}
    if (activeTopic === "saved" && curNewsIdx >= getFilteredStories().length) {
      curNewsIdx = Math.max(0, getFilteredStories().length - 1);
    }
    renderNewsTopicRail();
    renderNewsDeck();
  }

  function shareStory60w(id) {
    const isHi = getLang() === "hi";
    const st = stories.find(x => x.id === id);
    if (!st) return;
    const t = isHi ? (st.title?.hi || st.title?.en) : (st.title?.en || st.title?.hi);
    const s = capTo60Words(isHi ? (st.summary?.hi || st.summary?.en) : (st.summary?.en || st.summary?.hi), t);
    const tk = (st.takeaway && st.takeaway[isHi ? "hi" : "en"]) || defaultTakeawayForTopic(st.topic, isHi);
    const appLink = (typeof APP_CONFIG !== "undefined" && APP_CONFIG.publicUrl)
      ? (APP_CONFIG.publicUrl.replace(/\/?$/, "/") + "#tab=news")
      : window.location.href;
    const msg = `*${t}*\n\n${s}\n\n💡 *${isHi ? "मुख्य लाभ" : "Key Takeaway"}:* ${tk}\n📰 ${isHi ? "स्रोत" : "Source"}: ${st.source}\n🔗 ${st.url}\n🌾 Fasal Panna 60w Live: ${appLink}`;
    if (navigator.share) {
      navigator.share({ title: t, text: msg, url: st.url }).catch(() => {});
    } else {
      window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
    }
    if (window.fpAnalytics && typeof window.fpAnalytics.track === "function") {
      window.fpAnalytics.track("news_share", { card: st.source, q: String(t).slice(0, 50) });
    }
  }

  /* ---------------- 6. True 3D Split-Hinge Page-Flip & 2-Axis Gesture Engine ---------------- */
  function cloneNewsCardMarkup(slideIdx) {
    const slides = document.querySelectorAll("#newsSlidesHost .slide");
    const card = slides[slideIdx]?.querySelector(".scard");
    if (!card) return "";
    const cl = card.cloneNode(true);
    cl.querySelectorAll("[id]").forEach(el => el.removeAttribute("id"));
    cl.style.transition = "";
    cl.style.transform = "";
    return cl.outerHTML;
  }

  function setupNews3DRig(dir, nextIdx) {
    const rig = document.getElementById("newsFlipRig");
    const leaf = document.getElementById("nRigLeaf");
    if (!rig || !leaf) return;

    stopSpeech();
    const curHtml = cloneNewsCardMarkup(curNewsIdx);
    const nxtHtml = cloneNewsCardMarkup(nextIdx);

    leaf.style.transition = "none";
    if (dir === 1) {
      document.getElementById("nRigTopInner").innerHTML = curHtml;
      document.getElementById("nRigBotInner").innerHTML = nxtHtml;
      document.getElementById("nLeafFrontInner").innerHTML = curHtml;
      document.getElementById("nLeafBackInner").innerHTML = nxtHtml;
      leaf.className = "flip-leaf from-bot";
      leaf.style.transform = "rotateX(0deg)";
    } else {
      document.getElementById("nRigTopInner").innerHTML = nxtHtml;
      document.getElementById("nRigBotInner").innerHTML = curHtml;
      document.getElementById("nLeafFrontInner").innerHTML = curHtml;
      document.getElementById("nLeafBackInner").innerHTML = nxtHtml;
      leaf.className = "flip-leaf from-top";
      leaf.style.transform = "rotateX(0deg)";
    }

    document.querySelectorAll("#newsSlidesHost .slide").forEach(s => s.classList.remove("active"));
    rig.classList.add("on");
    nFlipState.active = true;
    nFlipState.dir = dir;
    nFlipState.targetIdx = nextIdx;
    applyNewsRigProgress(0);
  }

  function applyNewsRigProgress(p) {
    const clamped = Math.max(0, Math.min(1, p));
    const deg = nFlipState.dir === 1 ? (clamped * 180) : (-clamped * 180);
    const leaf = document.getElementById("nRigLeaf");
    if (leaf) leaf.style.transform = `rotateX(${deg.toFixed(2)}deg)`;

    const sinVal = Math.sin(clamped * Math.PI);
    if (nFlipState.dir === 1) {
      document.getElementById("nShadeBot").style.opacity = ((1 - clamped) * 0.48).toFixed(2);
      document.getElementById("nShadeTop").style.opacity = (clamped * 0.44).toFixed(2);
    } else {
      document.getElementById("nShadeTop").style.opacity = ((1 - clamped) * 0.48).toFixed(2);
      document.getElementById("nShadeBot").style.opacity = (clamped * 0.44).toFixed(2);
    }
    document.getElementById("nShadeFront").style.opacity = (sinVal * 0.20).toFixed(2);
    document.getElementById("nShadeBack").style.opacity  = (sinVal * 0.20).toFixed(2);
  }

  function finishNews3DRig(commit) {
    if (!nFlipState.active) return;
    newsAnimating = true;
    const leaf = document.getElementById("nRigLeaf");
    if (leaf) leaf.style.transition = "transform 0.34s cubic-bezier(0.22, 1, 0.36, 1)";
    applyNewsRigProgress(commit ? 1 : 0);

    setTimeout(() => {
      if (commit) curNewsIdx = nFlipState.targetIdx;
      document.getElementById("newsFlipRig")?.classList.remove("on");
      const slides = document.querySelectorAll("#newsSlidesHost .slide");
      slides.forEach((s, i) => s.classList.toggle("active", i === curNewsIdx));
      updateNewsRailDots();
      nFlipState.active = false;
      newsAnimating = false;
      warmTranslationsAroundCursor();
    }, 355);
  }

  function goToNewsSlide(targetIdx, animate = true, explicitDir = 0) {
    const list = getFilteredStories();
    if (!list.length || targetIdx < 0 || targetIdx >= list.length) return;
    if (newsAnimating || targetIdx === curNewsIdx) return;

    if (!animate) {
      curNewsIdx = targetIdx;
      document.querySelectorAll("#newsSlidesHost .slide").forEach((s, i) => s.classList.toggle("active", i === curNewsIdx));
      updateNewsRailDots();
      warmTranslationsAroundCursor();
      return;
    }

    const dir = explicitDir !== 0 ? explicitDir : (targetIdx > curNewsIdx ? 1 : -1);
    setupNews3DRig(dir, targetIdx);
    void document.getElementById("nRigLeaf")?.offsetWidth;
    finishNews3DRig(true);
  }

  function getActiveTopicOrder() {
    return TOPICS.concat(savedIds.length ? [{ id: "saved", icon: "🔖", en: "Saved", hi: "सेव" }] : []);
  }

  function getNeighborTopic(dir) {
    const order = getActiveTopicOrder();
    const curI = Math.max(0, order.findIndex(t => t.id === activeTopic));
    return order[(curI + dir + order.length) % order.length];
  }

  function switchNewsTopicAnimated(targetTopicId, slideDir = 0) {
    if (newsAnimating) return;
    stopSpeech();
    activeTopic = targetTopicId;
    curNewsIdx = 0;
    renderNewsTopicRail();
    renderNewsDeck();
    warmTranslationsAroundCursor();

    if (slideDir !== 0) {
      const card = document.querySelector("#newsSlidesHost .slide.active .scard");
      if (card) {
        newsAnimating = true;
        const startX = slideDir === 1 ? "92%" : "-92%";
        card.style.transition = "none";
        card.style.transform = `translate3d(${startX}, 0, 0)`;
        void card.offsetWidth;
        card.style.transition = "transform 0.23s cubic-bezier(0.22, 1, 0.36, 1)";
        card.style.transform = "translate3d(0, 0, 0)";
        setTimeout(() => {
          card.style.transition = "";
          card.style.transform = "";
          newsAnimating = false;
        }, 240);
      }
    }
  }

  function initNews2Axis3DGestures(stage) {
    const pill = document.getElementById("newsSwipePill");
    let startX = 0, startY = 0, startTime = 0;
    let pointerDown = false;
    let axis = null; // "x" (topic swipe) | "y" (3D page flip)
    let draggingY = false, draggingX = false, ignoreGesture = false;
    let lastProgressY = 0, lastDx = 0;

    function onStart(clientX, clientY, targetEl) {
      if (newsAnimating || activeTab !== "news") return;
      if (targetEl && targetEl.closest("a, button")) return;
      pointerDown = true;
      ignoreGesture = false;
      axis = null;
      draggingY = false;
      draggingX = false;
      lastProgressY = 0;
      lastDx = 0;
      startX = clientX;
      startY = clientY;
      startTime = Date.now();
    }

    function onMove(clientX, clientY, e) {
      if (!pointerDown || newsAnimating || ignoreGesture || activeTab !== "news") return;
      const dx = clientX - startX;
      const dy = clientY - startY;

      if (!axis) {
        if (Math.hypot(dx, dy) < 10) return;
        if (Math.abs(dx) > Math.abs(dy) * 1.12) {
          axis = "x";
          draggingX = true;
        } else if (Math.abs(dy) > Math.abs(dx) * 1.12) {
          axis = "y";
        } else {
          return;
        }
      }

      /* HORIZONTAL AXIS: 3D Tilt + Slide to Change News Topic */
      if (axis === "x") {
        if (e && e.cancelable) e.preventDefault();
        lastDx = dx;
        const card = document.querySelector("#newsSlidesHost .slide.active .scard");
        if (card) {
          card.style.transition = "none";
          card.style.transform = `translate3d(${(dx * 0.72).toFixed(1)}px, 0, 0) rotateZ(${(dx * 0.014).toFixed(2)}deg)`;
        }
        const dir = dx < 0 ? 1 : -1;
        const nextTopic = getNeighborTopic(dir);
        const isHi = getLang() === "hi";
        if (pill && Math.abs(dx) > 20) {
          pill.className = `crop-swipe-pill ${dir === 1 ? "right" : "left"} show`;
          pill.textContent = dir === 1
            ? `${nextTopic.icon} ${isHi ? nextTopic.hi : nextTopic.en} →`
            : `← ${nextTopic.icon} ${isHi ? nextTopic.hi : nextTopic.en}`;
        } else if (pill) {
          pill.classList.remove("show");
        }
        return;
      }

      /* VERTICAL AXIS: Live Finger-Tracked 3D Split-Hinge Page Flip */
      if (axis === "y") {
        const list = getFilteredStories();
        if (list.length <= 1) { ignoreGesture = true; return; }

        if (!draggingY) {
          const nbody = e?.target?.closest?.(".nbody");
          if (nbody && nbody.scrollHeight > nbody.clientHeight + 8) {
            const canUp = dy > 0 && nbody.scrollTop > 2;
            const canDn = dy < 0 && (nbody.scrollTop + nbody.clientHeight < nbody.scrollHeight - 2);
            if (canUp || canDn) { ignoreGesture = true; return; }
          }
          const dir = dy < 0 ? 1 : -1;
          let nextIdx = curNewsIdx + dir;
          /* Wrap from last story back to 1st story on swipe-up; bounce cleanly at top on swipe-down */
          if (nextIdx >= list.length) nextIdx = 0;
          if (nextIdx < 0) {
            ignoreGesture = true;
            if (typeof showToast === "function") {
              showToast(getLang() === "hi" ? "यह सबसे ताज़ा ख़बर है • नीचे की ओर पलटें" : "Latest story • Swipe up for next brief");
            }
            return;
          }
          draggingY = true;
          setupNews3DRig(dir, nextIdx);
        }

        if (draggingY) {
          if (e && e.cancelable) e.preventDefault();
          const stageH = Math.max(210, stage.clientHeight * 0.52);
          const raw = nFlipState.dir === 1 ? (-dy / stageH) : (dy / stageH);
          lastProgressY = Math.max(0, Math.min(0.98, raw));
          applyNewsRigProgress(lastProgressY);
        }
      }
    }

    function onEnd() {
      if (!pointerDown) return;
      pointerDown = false;
      if (pill) pill.classList.remove("show");

      if (draggingX) {
        draggingX = false;
        const elapsed = Math.max(1, Date.now() - startTime);
        const commitX = Math.abs(lastDx) > 50 || (elapsed < 260 && Math.abs(lastDx) > 24);
        const card = document.querySelector("#newsSlidesHost .slide.active .scard");
        if (commitX) {
          const dir = lastDx < 0 ? 1 : -1;
          const targetTopic = getNeighborTopic(dir);
          const isHi = getLang() === "hi";
          if (card) {
            newsAnimating = true;
            card.style.transition = "transform 0.15s ease-in";
            card.style.transform = `translate3d(${dir === 1 ? "-104%" : "104%"}, 0, 0)`;
            setTimeout(() => {
              newsAnimating = false;
              switchNewsTopicAnimated(targetTopic.id, dir);
              if (typeof showToast === "function") {
                showToast(`${targetTopic.icon} ${isHi ? targetTopic.hi : targetTopic.en}`);
              }
            }, 150);
          } else {
            switchNewsTopicAnimated(targetTopic.id, dir);
          }
        } else if (card) {
          card.style.transition = "transform 0.2s cubic-bezier(0.22, 1, 0.36, 1)";
          card.style.transform = "translate3d(0, 0, 0)";
          setTimeout(() => { card.style.transition = ""; card.style.transform = ""; }, 210);
        }
      }

      if (draggingY) {
        draggingY = false;
        const elapsed = Math.max(1, Date.now() - startTime);
        const velocityCommit = elapsed < 270 && lastProgressY > 0.07;
        const commitY = lastProgressY > 0.18 || velocityCommit;
        finishNews3DRig(commitY);
      }
      axis = null;
    }

    /* Mobile Touchscreen */
    stage.addEventListener("touchstart", e => {
      if (e.touches.length === 1) onStart(e.touches[0].clientX, e.touches[0].clientY, e.target);
    }, { passive: true });
    stage.addEventListener("touchmove", e => {
      if (e.touches.length === 1) onMove(e.touches[0].clientX, e.touches[0].clientY, e);
    }, { passive: false });
    stage.addEventListener("touchend", onEnd, { passive: true });
    stage.addEventListener("touchcancel", onEnd, { passive: true });

    /* Desktop Mouse Drag + Trackpad Wheel + Keyboard Arrows */
    stage.addEventListener("mousedown", e => {
      if (e.button === 0) onStart(e.clientX, e.clientY, e.target);
    });
    window.addEventListener("mousemove", e => {
      if (pointerDown) onMove(e.clientX, e.clientY, e);
    });
    window.addEventListener("mouseup", onEnd);

    let wheelLock = 0;
    stage.addEventListener("wheel", e => {
      if (activeTab !== "news" || newsAnimating) return;
      const now = Date.now();
      if (now - wheelLock < 460 || Math.abs(e.deltaY) < 24) return;
      e.preventDefault();
      wheelLock = now;
      const list = getFilteredStories();
      if (list.length <= 1) return;
      if (e.deltaY > 0) {
        const nxt = (curNewsIdx + 1) % list.length;
        goToNewsSlide(nxt, true, 1);
      } else if (curNewsIdx > 0) {
        goToNewsSlide(curNewsIdx - 1, true, -1);
      }
    }, { passive: false });
  }

  /* ---------------- 7. Mount Editorial Magazine UI & Card Renderer ---------------- */
  function mountNewsPlatformUI() {
    const style = document.createElement("style");
    style.textContent = `
      .fp-mode-bar{display:grid;grid-template-columns:1fr 1fr;gap:5px;padding:2px 12px 6px;background:var(--forest)}
      .fp-mode-btn{height:31px;border-radius:10px;border:1px solid rgba(255,255,255,.13);background:rgba(255,255,255,.06);color:#cbd5e1;font-size:.75rem;font-weight:750;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px;transition:all .16s}
      .fp-mode-btn.on{background:linear-gradient(180deg,#ffffff,#f0fdf4);color:#062c1d;border-color:#ffffff;box-shadow:0 3px 10px rgba(0,0,0,.24);font-weight:850}
      .fp-live-pip{width:7px;height:7px;border-radius:50%;background:#ef4444;box-shadow:0 0 0 3px rgba(239,68,68,.28);animation:fpPulse 1.5s infinite;flex-shrink:0}
      .fp-news-cnt{background:rgba(16,185,129,.22);color:#a7f3d0;font-size:.63rem;font-weight:800;padding:1px 6px;border-radius:999px}
      .fp-mode-btn.on .fp-news-cnt{background:#059669;color:#ffffff}
      @keyframes fpPulse{0%,100%{opacity:1}50%{opacity:.35}}
      @keyframes fpSpin{to{transform:rotate(360deg)}}

      #newsTopicRailWrap{display:none;padding:1px 12px 8px;background:var(--forest);overflow-x:auto;scrollbar-width:none}
      #newsTopicRailWrap::-webkit-scrollbar{display:none}
      .ntopic-rail{display:flex;gap:6px;align-items:center}
      .ntopic-pill{height:29px;padding:0 11.5px;border-radius:999px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.07);color:#e2e8f0;font-size:.725rem;font-weight:700;white-space:nowrap;cursor:pointer;display:inline-flex;align-items:center;gap:5px;flex-shrink:0;transition:all .15s}
      .ntopic-pill.on{background:linear-gradient(135deg,#10b981,#34d399);border-color:#34d399;color:#042f1e;font-weight:850;box-shadow:0 2px 10px rgba(16,185,129,.35)}
      .nsync-chip{height:29px;padding:0 10px;border-radius:999px;border:1px solid rgba(167,243,208,.28);background:rgba(6,78,59,.65);color:#a7f3d0;font-size:.7rem;font-weight:750;white-space:nowrap;cursor:pointer;display:inline-flex;align-items:center;gap:4px;flex-shrink:0}
      .nsync-chip.busy .nsync-ico{display:inline-block;animation:fpSpin .8s linear infinite}

      #liveNewsStage{display:none;user-select:none;-webkit-user-select:none}
      #newsRail{display:none}
      .nrdot{width:4px;height:4px;border-radius:99px;background:rgba(15,23,42,.22);transition:.2s;cursor:pointer;border:none;padding:0}
      .nrdot.on{height:16px;background:var(--emerald)}

      /* Magazine-Grade 3D Studio News Card */
      .nscard{border-radius:20px;border:1px solid rgba(15,23,42,.08);box-shadow:0 10px 30px rgba(11,34,24,.12),0 2px 6px rgba(15,23,42,.05)}
      .npic-wrap{position:relative;height:39.5%;min-height:158px;max-height:232px;background:#071d14;overflow:hidden;flex-shrink:0}
      .npic-wrap img{width:100%;height:100%;object-fit:cover;display:block;transform:scale(1.01)}
      .npic-scrim{position:absolute;inset:0;background:linear-gradient(180deg,rgba(5,18,12,.74) 0%,rgba(5,18,12,.06) 38%,rgba(5,18,12,.22) 64%,rgba(5,18,12,.88) 100%);pointer-events:none}
      .npic-top{position:absolute;top:9px;left:10px;right:10px;display:flex;justify-content:space-between;align-items:center;gap:6px;z-index:2}
      .npic-badges-left{display:flex;align-items:center;gap:5px;min-width:0}
      .nsrc-badge{background:rgba(11,34,24,.88);color:#ecfdf5;border:1px solid rgba(110,231,183,.38);padding:3px 9.5px;border-radius:999px;font-size:.65rem;font-weight:800;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;letter-spacing:.1px}
      .npin-badge{background:linear-gradient(135deg,#fbbf24,#f59e0b);color:#451a03;padding:3px 8.5px;border-radius:999px;font-size:.62rem;font-weight:900;white-space:nowrap;flex-shrink:0;box-shadow:0 2px 6px rgba(0,0,0,.25)}
      .npic-right-grp{display:flex;align-items:center;gap:5px;flex-shrink:0}
      .ntime-badge{background:rgba(15,23,42,.68);color:#f8fafc;border:1px solid rgba(255,255,255,.15);padding:3px 8px;border-radius:999px;font-size:.63rem;font-weight:700;backdrop-filter:blur(6px)}
      .nvoice-btn{background:rgba(255,255,255,.92);color:#0b2218;border:none;padding:3px 8.5px;border-radius:999px;font-size:.64rem;font-weight:850;cursor:pointer;display:inline-flex;align-items:center;gap:3.5px;box-shadow:0 2px 8px rgba(0,0,0,.22)}
      .nvoice-btn.on{background:#10b981;color:#ffffff}

      .npic-bot{position:absolute;bottom:9px;left:11px;right:11px;display:flex;justify-content:space-between;align-items:center;gap:6px;z-index:2}
      .ntopic-tag{color:#ffffff;padding:3px 9px;border-radius:7px;font-size:.62rem;font-weight:850;letter-spacing:.45px;text-transform:uppercase;display:inline-flex;align-items:center;gap:4px;box-shadow:0 2px 8px rgba(0,0,0,.24)}
      .nmeta-right{display:flex;align-items:center;gap:5px}
      .nword-pill{background:rgba(255,255,255,.92);color:#0f172a;padding:2.5px 8px;border-radius:6px;font-size:.62rem;font-weight:800}
      .ncount-pill{background:rgba(0,0,0,.72);color:#ffffff;border:1px solid rgba(255,255,255,.16);padding:2.5px 8px;border-radius:6px;font-size:.63rem;font-weight:800}

      /* Segmented Deck Progress Strip */
      .nprog-track{height:3px;width:100%;background:var(--bdr-soft);flex-shrink:0;overflow:hidden}
      .nprog-fill{height:100%;background:linear-gradient(90deg,#10b981,#059669);transition:width .25s ease}

      .nbody{flex:1;min-height:0;padding:11px 14px 8px;display:flex;flex-direction:column;justify-content:space-between;gap:8px;overflow-y:auto}
      .nheadline{font-size:1.01rem;font-weight:850;line-height:1.31;letter-spacing:-.012em;color:var(--txt);margin-bottom:6px}
      .nsummary{font-size:.825rem;line-height:1.52;color:var(--txt-2);font-weight:450}
      .ntr-chip{display:inline-block;margin-top:5px;font-size:.66rem;font-weight:750;color:#059669;background:#ecfdf5;padding:2px 8px;border-radius:999px}

      /* Actionable Agri-Business Takeaway Callout */
      .ntake-box{background:linear-gradient(135deg,#f0fdf4,#ecfdf5);border:1px solid #bbf7d0;border-left:3.5px solid #059669;border-radius:10px;padding:6.5px 10px;display:flex;align-items:flex-start;gap:7px;flex-shrink:0}
      body.sunlight .ntake-box{background:#f1f5f9;border-color:#0f172a}
      .ntake-ico{font-size:.85rem;line-height:1.2;flex-shrink:0}
      .ntake-content{font-size:.725rem;line-height:1.36;color:#064e3b}
      .ntake-content b{font-weight:850;color:#047857;margin-right:4px}

      .ndock{padding:6px 10px 7px;border-top:1px solid var(--bdr-soft);display:grid;grid-template-columns:1.08fr .82fr .95fr 1fr;gap:6px;background:var(--surface);flex-shrink:0}
    `;
    document.head.appendChild(style);

    const chrome = document.querySelector(".chrome-v11");
    const cropRailWrap = document.querySelector(".crop-rail-wrap");
    const stageWrap = document.getElementById("stageWrap");
    const cropRailDots = document.getElementById("rail");
    if (!chrome || !cropRailWrap || !stageWrap) return;

    /* 1. Top Segmented Mode Bar */
    const modeBar = document.createElement("div");
    modeBar.className = "fp-mode-bar";
    modeBar.innerHTML = `
      <button type="button" class="fp-mode-btn on" id="fpTabCropBtn">🌾 <span id="fpLblCropTab">Crop &amp; IPM Guide</span></button>
      <button type="button" class="fp-mode-btn" id="fpTabNewsBtn">
        <span class="fp-live-pip"></span>
        <span id="fpLblNewsTab">Live 60w News</span>
        <span class="fp-news-cnt" id="fpNewsCntBadge">${stories.length}</span>
      </button>
    `;
    chrome.insertBefore(modeBar, cropRailWrap);

    /* 2. Streamlined Topic Filter Rail + Inline Sync Chip */
    const topicWrap = document.createElement("div");
    topicWrap.id = "newsTopicRailWrap";
    topicWrap.innerHTML = `<div class="ntopic-rail" id="newsTopicRail"></div>`;
    chrome.appendChild(topicWrap);

    /* 3. Dedicated 3D Split-Hinge Stage for 60w News */
    const newsStage = document.createElement("main");
    newsStage.id = "liveNewsStage";
    newsStage.className = "stage-wrap";
    newsStage.innerHTML = `
      <div id="newsSlidesHost"></div>
      <div class="crop-swipe-pill" id="newsSwipePill"></div>
      <div class="flip-rig" id="newsFlipRig">
        <div class="half-static top"><div class="half-inner" id="nRigTopInner"></div><div class="shade-layer" id="nShadeTop"></div></div>
        <div class="half-static bot"><div class="half-inner" id="nRigBotInner"></div><div class="shade-layer" id="nShadeBot"></div></div>
        <div class="flip-leaf from-bot" id="nRigLeaf">
          <div class="leaf-face front"><div class="half-inner" id="nLeafFrontInner"></div><div class="shade-layer" id="nShadeFront"></div></div>
          <div class="leaf-face back"><div class="half-inner" id="nLeafBackInner"></div><div class="shade-layer" id="nShadeBack"></div></div>
        </div>
        <div class="crease-line"></div>
      </div>
    `;
    stageWrap.insertAdjacentElement("afterend", newsStage);

    /* 4. Right-Edge Progress Rail Dots for News */
    const newsRail = document.createElement("div");
    newsRail.id = "newsRail";
    newsRail.className = "rail";
    if (cropRailDots) cropRailDots.insertAdjacentElement("afterend", newsRail);
    else newsStage.insertAdjacentElement("afterend", newsRail);

    document.getElementById("fpTabCropBtn").addEventListener("click", () => switchTab("crop"));
    document.getElementById("fpTabNewsBtn").addEventListener("click", () => switchTab("news"));

    initNews2Axis3DGestures(newsStage);
    hookLanguageAndNavigationBridges();
  }

  function hookLanguageAndNavigationBridges() {
    /* 1. Direct synchronous wrap around app.js toggleLang() */
    if (typeof window.toggleLang === "function" && !window.toggleLang._fpNewsV16) {
      const _origToggle = window.toggleLang;
      window.toggleLang = function() {
        const res = _origToggle.apply(this, arguments);
        onAppLanguageChanged();
        return res;
      };
      window.toggleLang._fpNewsV16 = true;
    }

    /* 2. Backup MutationObserver on #langBtn text */
    const langBtn = document.getElementById("langBtn");
    if (langBtn && typeof MutationObserver !== "undefined") {
      let lastBtnTxt = langBtn.textContent;
      const obs = new MutationObserver(() => {
        if (langBtn.textContent !== lastBtnTxt) {
          lastBtnTxt = langBtn.textContent;
          onAppLanguageChanged();
        }
      });
      obs.observe(langBtn, { childList: true, characterData: true, subtree: true });
    }

    /* 3. Auto-return to Crop tab if user selects a crop via Brand Logo, Search, or Saved Bookmarks */
    ["selectCrop", "jumpToCropSlide", "openSavedDeck", "jumpToBookmarkKey"].forEach(fnName => {
      if (typeof window[fnName] === "function" && !window[fnName]._fpNewsV16) {
        const _orig = window[fnName];
        window[fnName] = function() {
          if (activeTab === "news") switchTab("crop");
          return _orig.apply(this, arguments);
        };
        window[fnName]._fpNewsV16 = true;
      }
    });

    /* 4. Keyboard Up/Down/Left/Right support when News tab is open */
    window.addEventListener("keydown", e => {
      if (activeTab !== "news") return;
      const tag = document.activeElement?.tagName || "";
      if (document.querySelector(".sheet-backdrop.open") || document.querySelector(".modal.open") || tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (["ArrowDown", "PageDown", "ArrowUp", "PageUp", "ArrowRight", "ArrowLeft"].includes(e.key)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (newsAnimating) return;
        const list = getFilteredStories();
        if (e.key === "ArrowDown" || e.key === "PageDown") {
          if (list.length > 1) goToNewsSlide((curNewsIdx + 1) % list.length, true, 1);
        } else if (e.key === "ArrowUp" || e.key === "PageUp") {
          if (curNewsIdx > 0) goToNewsSlide(curNewsIdx - 1, true, -1);
        } else if (e.key === "ArrowRight") {
          switchNewsTopicAnimated(getNeighborTopic(1).id, 1);
        } else if (e.key === "ArrowLeft") {
          switchNewsTopicAnimated(getNeighborTopic(-1).id, -1);
        }
      }
    }, true);
  }

  function onAppLanguageChanged() {
    stopSpeech();
    syncNewsChromeLabels();
    if (activeTab === "news") {
      renderNewsDeck();
      warmTranslationsAroundCursor();
    }
  }

  function updateModeBadgeCount() {
    const b = document.getElementById("fpNewsCntBadge");
    if (b) b.textContent = stories.length;
  }

  function updateSyncBtnState() {
    const btn = document.getElementById("newsInlineSyncBtn");
    if (!btn) return;
    const isHi = getLang() === "hi";
    btn.classList.toggle("busy", syncing);
    const lbl = btn.querySelector(".nsync-lbl");
    if (lbl) lbl.textContent = syncing ? (isHi ? "अपडेट..." : "Syncing") : (isHi ? "ताज़ा करें" : "Refresh");
  }

  function syncNewsChromeLabels() {
    const isHi = getLang() === "hi";
    const cLbl = document.getElementById("fpLblCropTab");
    const nLbl = document.getElementById("fpLblNewsTab");
    if (cLbl) cLbl.textContent = isHi ? "फ़सल व IPM गाइड" : "Crop & IPM Guide";
    if (nLbl) nLbl.textContent = isHi ? "लाइव 60w ख़बरें" : "Live 60w News";
    updateModeBadgeCount();
    renderNewsTopicRail();
  }

  function switchTab(mode) {
    stopSpeech();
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

    const topicWrap = document.getElementById("newsTopicRailWrap");
    const newsStage = document.getElementById("liveNewsStage");
    const newsRail  = document.getElementById("newsRail");
    if (topicWrap) topicWrap.style.display = isNews ? "block" : "none";
    if (newsStage) newsStage.style.display = isNews ? "block" : "none";
    if (newsRail)  newsRail.style.display  = isNews ? "flex"  : "none";

    if (isNews) {
      try { history.replaceState(null, "", window.location.pathname + window.location.search + "#tab=news"); } catch (e) {}
      renderNewsTopicRail();
      renderNewsDeck();
      warmTranslationsAroundCursor();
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
    `).join("") + `
      <button type="button" class="nsync-chip ${syncing ? "busy" : ""}" id="newsInlineSyncBtn" title="Sync Genuine Agri Feeds">
        <span class="nsync-ico">↻</span><span class="nsync-lbl">${syncing ? (isHi ? "अपडेट..." : "Syncing") : (isHi ? "ताज़ा करें" : "Refresh")}</span>
      </button>
    `;

    rail.querySelectorAll(".ntopic-pill").forEach(btn => {
      btn.addEventListener("click", () => {
        const nextId = btn.getAttribute("data-topic");
        if (nextId === activeTopic) return;
        const orderIds = allPills.map(p => p.id);
        const dir = orderIds.indexOf(nextId) > orderIds.indexOf(activeTopic) ? 1 : -1;
        switchNewsTopicAnimated(nextId, dir);
      });
    });

    document.getElementById("newsInlineSyncBtn")?.addEventListener("click", () => syncLiveNews(true));

    requestAnimationFrame(() => {
      const onEl = rail.querySelector(".ntopic-pill.on");
      if (onEl && onEl.scrollIntoView) {
        try { onEl.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" }); } catch (e) {}
      }
    });
  }

  function updateNewsRailDots() {
    const railEl = document.getElementById("newsRail");
    if (!railEl) return;
    const list = getFilteredStories();
    if (list.length <= 1) { railEl.innerHTML = ""; return; }

    /* Windowed rail (max 14 visible dots) so large 35-story decks look crisp on small phones */
    const maxDots = 14;
    let start = 0, end = list.length;
    if (list.length > maxDots) {
      start = Math.max(0, Math.min(list.length - maxDots, curNewsIdx - Math.floor(maxDots / 2)));
      end = start + maxDots;
    }
    const html = [];
    for (let i = start; i < end; i++) {
      html.push(`<button type="button" class="nrdot ${i === curNewsIdx ? "on" : ""}" data-jump="${i}" aria-label="Story ${i + 1}"></button>`);
    }
    railEl.innerHTML = html.join("");
    railEl.querySelectorAll("[data-jump]").forEach(b => {
      b.addEventListener("click", () => goToNewsSlide(Number(b.getAttribute("data-jump")), true));
    });
  }

  function renderNewsDeck() {
    const host = document.getElementById("newsSlidesHost");
    if (!host) return;
    const isHi = getLang() === "hi";
    const list = getFilteredStories();

    if (curNewsIdx >= list.length) curNewsIdx = 0;

    if (!list.length) {
      host.innerHTML = `<section class="slide active"><article class="scard nscard" style="justify-content:center;align-items:center;padding:24px;text-align:center;gap:10px">
        <div style="font-size:2.3rem">📰</div>
        <h3 style="font-size:1rem;font-weight:850;color:var(--txt)">${isHi ? "इस श्रेणी में अभी कोई सेव ख़बर नहीं है" : "No stories in this filter yet"}</h3>
        <p style="font-size:.81rem;color:var(--mut);max-width:260px">${isHi ? "ऊपर 'सभी ताज़ा' दबाएं या किसी कार्ड पर 'सेव' चुनें।" : "Tap 'All Live' above to flip through verified 60-word agri & startup briefs."}</p>
      </article></section>`;
      updateNewsRailDots();
      return;
    }

    host.innerHTML = list.map((st, idx) => {
      applyCachedTranslationsToStory(st);
      const needsTr  = storyNeedsTranslation(st, isHi ? "hi" : "en");
      const titleTxt = isHi ? (st.title?.hi || st.title?.en) : (st.title?.en || st.title?.hi);
      const rawSum   = isHi ? (st.summary?.hi || st.summary?.en) : (st.summary?.en || st.summary?.hi);
      const sum60    = capTo60Words(rawSum, titleTxt);
      const wCount   = countWords(sum60);
      const fallbackImg = buildEditorialSceneSvg(st);
      const imgSrc   = st.image ? escHtml(st.image) : fallbackImg;
      const isSaved  = savedIds.includes(st.id);
      const nextIdx  = (idx + 1) % list.length;
      const topicObj = TOPICS.find(t => t.id === st.topic) || TOPICS[0];
      const progPct  = Math.round(((idx + 1) / list.length) * 100);
      const takeawayTxt = (st.takeaway && st.takeaway[isHi ? "hi" : "en"]) || defaultTakeawayForTopic(st.topic, isHi);
      const pinHtml  = st.pinned
        ? `<span class="npin-badge">📌 ${isHi ? "पिन" : "PINNED"}</span>`
        : "";
      const trStatusChip = (needsTr && navigator.onLine)
        ? `<span class="ntr-chip">🌐 ${isHi ? "हिंदी अनुवाद लोड हो रहा है..." : "Translating to English..."}</span>`
        : "";

      return `<section class="slide ${idx === curNewsIdx ? "active" : ""}" data-nidx="${idx}" data-sid="${escHtml(st.id)}">
        <article class="scard nscard">
          <div class="npic-wrap">
            <img src="${imgSrc}" alt="${escHtml(titleTxt)}" ${Math.abs(idx - curNewsIdx) <= 2 ? 'decoding="async"' : 'loading="lazy"'} data-fallback="${fallbackImg}" onerror="this.onerror=null;if(this.dataset.fallback&&this.src!==this.dataset.fallback)this.src=this.dataset.fallback;">
            <div class="npic-scrim"></div>
            <div class="npic-top">
              <div class="npic-badges-left">
                ${pinHtml}
                <span class="nsrc-badge">✓ ${escHtml(st.source)}</span>
              </div>
              <div class="npic-right-grp">
                <span class="ntime-badge">${escHtml(formatRelTime(st.publishedAt, isHi))}</span>
                <button type="button" class="nvoice-btn ${speakingId === st.id ? "on" : ""}" data-speak="${escHtml(st.id)}" title="Audio Brief">
                  <span>🔊</span><span class="nv-lbl">${speakingId === st.id ? (isHi ? "रोकें" : "Stop") : (isHi ? "सुनें" : "Listen")}</span>
                </button>
              </div>
            </div>
            <div class="npic-bot">
              <span class="ntopic-tag" style="background:${topicObj.accent}">${topicObj.icon} ${escHtml(isHi ? topicObj.tagHi : topicObj.tagEn)}</span>
              <div class="nmeta-right">
                <span class="nword-pill"><span class="nword-txt">${wCount} ${isHi ? "शब्द • ~20 सेकंड" : "words • ~20s"}</span></span>
                <span class="ncount-pill">${idx + 1} / ${list.length}</span>
              </div>
            </div>
          </div>

          <div class="nprog-track"><div class="nprog-fill" style="width:${progPct}%"></div></div>

          <div class="nbody">
            <div>
              <h2 class="nheadline">${escHtml(titleTxt)}</h2>
              <p class="nsummary">${escHtml(sum60)}</p>
              ${trStatusChip}
            </div>

            <div class="ntake-box">
              <span class="ntake-ico">💡</span>
              <div class="ntake-content">
                <b>${isHi ? "मुख्य लाभ:" : "Impact:"}</b>
                <span class="ntake-txt">${escHtml(takeawayTxt)}</span>
              </div>
            </div>
          </div>

          <footer class="ndock">
            <a class="dbtn" href="${escHtml(st.url || "https://www.pib.gov.in/")}" target="_blank" rel="noopener" style="text-decoration:none">🔗 ${isHi ? "मूल स्रोत ↗" : "Source ↗"}</a>
            <button type="button" class="dbtn ${isSaved ? "bm-on" : ""}" data-save="${escHtml(st.id)}">🔖 ${isSaved ? (isHi ? "सेव्ड" : "Saved") : (isHi ? "सेव" : "Save")}</button>
            <button type="button" class="dbtn share" data-share="${escHtml(st.id)}">📤 ${isHi ? "शेयर" : "Share"}</button>
            <button type="button" class="dbtn next" data-flip-next="${nextIdx}">${idx + 1 === list.length ? (isHi ? "शुरू ↑" : "First ↑") : (isHi ? "अगली ↓" : "Next ↓")}</button>
          </footer>
        </article>
      </section>`;
    }).join("");

    updateNewsRailDots();

    /* Graceful fallback to illustrated scene if external publisher photo fails */
    host.querySelectorAll(".npic-wrap img").forEach(img => {
      img.addEventListener("error", function() {
        const fb = this.getAttribute("data-fallback");
        if (fb && this.src !== fb) this.src = fb;
      }, { once: true });
    });

    host.querySelectorAll("[data-speak]").forEach(b =>
      b.addEventListener("click", e => { e.stopPropagation(); toggleSpeakStory(b.getAttribute("data-speak")); })
    );
    host.querySelectorAll("[data-save]").forEach(b =>
      b.addEventListener("click", e => { e.stopPropagation(); toggleSaveStory(b.getAttribute("data-save")); })
    );
    host.querySelectorAll("[data-share]").forEach(b =>
      b.addEventListener("click", e => { e.stopPropagation(); shareStory60w(b.getAttribute("data-share")); })
    );
    host.querySelectorAll("[data-flip-next]").forEach(b =>
      b.addEventListener("click", e => {
        e.stopPropagation();
        const target = Number(b.getAttribute("data-flip-next") || 0);
        goToNewsSlide(target, true, 1);
      })
    );
  }

  function boot() {
    loadCachedStories();
    mountNewsPlatformUI();
    syncNewsChromeLabels();
    if ((window.location.hash || "").includes("tab=news") || (window.location.search || "").includes("tab=news")) {
      setTimeout(() => switchTab("news"), 100);
    }
    setInterval(() => { if (activeTab === "news") syncLiveNews(false); }, AUTO_REFRESH_MS);
  }

  window.fpLiveNews = {
    open: () => switchTab("news"),
    refresh: () => syncLiveNews(true),
    flipNext: () => {
      const list = getFilteredStories();
      if (list.length > 1) goToNewsSlide((curNewsIdx + 1) % list.length, true, 1);
    }
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
