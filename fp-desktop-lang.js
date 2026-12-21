/* =======================================================================
   FASAL PANNA v31.0 — DEEP PAN-INDIA 23-LANGUAGE ENGINE & DESKTOP SHELL
   - Fixes #langBtn MutationObserver Overwrite Race (Zero English Revert!)
   - Full-Surface 0ms Native UI Dictionary + Batched Neural Content Stream
   - Google Noto Script Font Auto-Loader + State-Aware Mother-Tongue Nudge
   - Fixed-Viewport 3-Column Desktop Shell (>= 1024px; Mobile Untouched!)
   ======================================================================= */
(function initFasalPannaPanIndiaAndDesktopV31() {
  const DISPLAY_LANG_KEY = "fp_display_lang_v30";
  const TRANS_CACHE_KEY  = "fp_indic_cache_v31";

  /* English + All 22 Eighth-Schedule Indian Languages */
  const INDIAN_LANGUAGES = [
    { code: "en",       gt: "en",       native: "English",        en: "English (Default)",   base: "en", region: "Global & Pan-India", primary: true },
    { code: "hi",       gt: "hi",       native: "हिन्दी",          en: "Hindi (Default)",     base: "hi", region: "North & Central India", primary: true, font: "Noto+Sans+Devanagari" },
    { code: "gu",       gt: "gu",       native: "ગુજરાતી",         en: "Gujarati",            base: "en", region: "Gujarat & DNH", states: ["GJ", "DD"], font: "Noto+Sans+Gujarati" },
    { code: "mr",       gt: "mr",       native: "मराठी",           en: "Marathi",             base: "en", region: "Maharashtra & Goa", states: ["MH"], font: "Noto+Sans+Devanagari" },
    { code: "pa",       gt: "pa",       native: "ਪੰਜਾਬੀ",          en: "Punjabi",             base: "en", region: "Punjab & Chandigarh", states: ["PB", "CH"], font: "Noto+Sans+Gurmukhi" },
    { code: "bn",       gt: "bn",       native: "বাংলা",           en: "Bengali",             base: "en", region: "West Bengal & Tripura", states: ["WB", "TR"], font: "Noto+Sans+Bengali" },
    { code: "te",       gt: "te",       native: "తెలుగు",          en: "Telugu",              base: "en", region: "Telangana & Andhra Pradesh", states: ["TG", "TS", "AP"], font: "Noto+Sans+Telugu" },
    { code: "ta",       gt: "ta",       native: "தமிழ்",           en: "Tamil",               base: "en", region: "Tamil Nadu & Puducherry", states: ["TN", "PY"], font: "Noto+Sans+Tamil" },
    { code: "kn",       gt: "kn",       native: "ಕನ್ನಡ",           en: "Kannada",             base: "en", region: "Karnataka", states: ["KA"], font: "Noto+Sans+Kannada" },
    { code: "ml",       gt: "ml",       native: "മലയാളം",         en: "Malayalam",           base: "en", region: "Kerala & Lakshadweep", states: ["KL", "LD"], font: "Noto+Sans+Malayalam" },
    { code: "or",       gt: "or",       native: "ଓଡ଼ିଆ",           en: "Odia",                base: "en", region: "Odisha", states: ["OD", "OR"], font: "Noto+Sans+Oriya" },
    { code: "as",       gt: "as",       native: "অসমীয়া",         en: "Assamese",            base: "en", region: "Assam & Northeast", states: ["AS"], font: "Noto+Sans+Bengali" },
    { code: "ur",       gt: "ur",       native: "اردو",            en: "Urdu",                base: "en", region: "J&K, Telangana, UP", rtl: true, font: "Noto+Nastaliq+Urdu" },
    { code: "mai",      gt: "mai",      native: "मैथिली",          en: "Maithili",            base: "hi", region: "Bihar & Mithila", states: ["BR"], font: "Noto+Sans+Devanagari" },
    { code: "gom",      gt: "gom",      native: "कोंकणी",          en: "Konkani",             base: "en", region: "Goa & Konkan", states: ["GA"], font: "Noto+Sans+Devanagari" },
    { code: "ne",       gt: "ne",       native: "नेपाली",          en: "Nepali",              base: "hi", region: "Sikkim & Darjeeling", states: ["SK"], font: "Noto+Sans+Devanagari" },
    { code: "sa",       gt: "sa",       native: "संस्कृतम्",        en: "Sanskrit",            base: "hi", region: "Classical Pan-India", font: "Noto+Sans+Devanagari" },
    { code: "doi",      gt: "doi",      native: "डोगरी",           en: "Dogri",               base: "hi", region: "Jammu & Himachal", states: ["JK", "HP"], font: "Noto+Sans+Devanagari" },
    { code: "sd",       gt: "sd",       native: "सिन्धी / سنڌي",   en: "Sindhi",              base: "en", region: "Gujarat, RJ & MH", font: "Noto+Sans+Devanagari" },
    { code: "ks",       gt: "ur",       native: "कॉशुर / کٲشُر",  en: "Kashmiri",            base: "en", region: "Jammu & Kashmir", rtl: true, font: "Noto+Nastaliq+Urdu" },
    { code: "mni-Mtei", gt: "mni-Mtei", native: "মৈতৈলোন্",        en: "Manipuri (Meitei)",   base: "en", region: "Manipur", states: ["MN"], font: "Noto+Sans+Bengali" },
    { code: "brx",      gt: "hi",       native: "बर' (Bodo)",      en: "Bodo",                base: "hi", region: "Assam (Bodoland)", font: "Noto+Sans+Devanagari" },
    { code: "sat",      gt: "sat",      native: "ᱥᱟᱱᱛᱟᱲᱤ",         en: "Santali",             base: "en", region: "Jharkhand, Odisha, WB", states: ["JH"], font: "Noto+Sans+Ol+Chiki" }
  ];

  /* Full-Screen Native UI Chrome Dictionary (0ms Instant Switch) */
  const UI_DICT = {
    en: {
      title: "Fasal Panna", tagline: "Smart Farming • 60w • Community",
      crop: "Crop Guide", news: "60w News", comm: "Community",
      vertHdr: "PLATFORM VERTICALS", commHdr: "COMMUNITY VIEWS", newsHdr: "60W NEWS DESKS", agroHdr: "AGRONOMY WORKSPACE",
      feed: "Feed", reels: "Reels", peers: "Peers", msgs: "Messages", saved: "Saved", cards: "Card Deck",
      createPost: "+ Create Post / Reel", post: "Post",
      compPrompt: "Share a field update, Reel, or question...",
      allPosts: "All Posts", qa: "Q&A", polls: "Polls", music: "Music",
      farmer: "Farmer", agronomist: "Agronomist", supplier: "Agri Supplier", student: "Agri Student", member: "Member",
      follow: "+ Follow", following: "Following", readMore: "Read more", reply: "Reply", tr: "Translate", orig: "Original",
      searchPh: "Search @username, 40 crops, hybrids...",
      mktPulse: "Regional Market & Spray Pulse", live: "LIVE", mandiHdr: "APMC MANDI & MSP", view40: "View 40-crop board →",
      wxHdr: "7-DAY FIELD & SPRAY WINDOW", wxSub: "Open hourly rain & wind radar →",
      actPeers: "Active Community Peers", seeAll: "See all →", view: "View",
      newsWire: "60w Agri-Business Wire", readAll: "Read all →",
      openMob: "Open on Mobile Phone", scanQr: "Scan QR for offline field PWA",
      switchSub: "22 Indian Languages • Switch ▾", claimH: "Claim @username", setupSub: "5-sec instant setup →",
      translating: "Translating to", ready: "Active"
    },
    hi: {
      title: "फ़सल पन्ना", tagline: "स्मार्ट खेती • 60w • समुदाय",
      crop: "फ़सल गाइड", news: "60w ख़बरें", comm: "समुदाय",
      vertHdr: "प्लेटफ़ॉर्म विभाग", commHdr: "समुदाय दृश्य", newsHdr: "60W समाचार डेस्क", agroHdr: "कृषि कार्यक्षेत्र",
      feed: "फ़ीड", reels: "रील्स", peers: "साथी", msgs: "संदेश", saved: "सेव", cards: "कार्ड डेक",
      createPost: "+ पोस्ट / रील बनाएं", post: "पोस्ट",
      compPrompt: "अपडेट, रील या सवाल साझा करें...",
      allPosts: "सभी पोस्ट", qa: "सवाल-जवाब", polls: "पोल", music: "संगीत",
      farmer: "किसान", agronomist: "कृषि विशेषज्ञ", supplier: "कृषि विक्रेता", student: "कृषि छात्र", member: "सदस्य",
      follow: "+ जुड़ें", following: "जुड़े हुए", readMore: "और पढ़ें", reply: "जवाब", tr: "अनुवाद", orig: "मूल",
      searchPh: "@username, 40 फ़सलें व किस्में खोजें...",
      mktPulse: "मंडी भाव और स्प्रे पल्स", live: "लाइव", mandiHdr: "APMC मंडी व MSP", view40: "40 फ़सलों के भाव देखें →",
      wxHdr: "7-दिन मौसम व स्प्रे विंडो", wxSub: "बारिश व हवा का रडार खोलें →",
      actPeers: "सक्रिय समुदाय साथी", seeAll: "सभी देखें →", view: "देखें",
      newsWire: "60w कृषि-व्यापार समाचार", readAll: "सभी पढ़ें →",
      openMob: "मोबाइल फ़ोन पर खोलें", scanQr: "ऑफ़लाइन ऐप हेतु QR स्कैन करें",
      switchSub: "22 भारतीय भाषाएं • बदलें ▾", claimH: "@username बनाएं", setupSub: "5 सेकंड में सेटअप →",
      translating: "अनुवाद हो रहा है:", ready: "सक्रिय"
    },
    gu: {
      title: "ફસલ પન્ના", tagline: "સ્માર્ટ ખેતી • 60w • સમુદાય",
      crop: "પાક માર્ગદર્શિકા", news: "60w સમાચાર", comm: "સમુદાય",
      vertHdr: "પ્લેટફોર્મ વિભાગો", commHdr: "સમુદાય વિભાગો", newsHdr: "60W સમાચાર ડેસ્ક", agroHdr: "કૃષિ કાર્યક્ષેત્ર",
      feed: "ફીડ", reels: "રીલ્સ", peers: "સાથીઓ", msgs: "સંદેશા", saved: "સેવ", cards: "કાર્ડ ડેક",
      createPost: "+ પોસ્ટ / રીલ બનાવો", post: "પોસ્ટ",
      compPrompt: "ખેતીની અપડેટ, રીલ અથવા પ્રશ્ન લખો...",
      allPosts: "બધી પોસ્ટ", qa: "પ્રશ્ન-જવાબ", polls: "પોલ", music: "સંગીત",
      farmer: "ખેડૂત", agronomist: "કૃષિ નિષ્ણાત", supplier: "કૃષિ વિક્રેતા", student: "કૃષિ વિદ્યાર્થી", member: "સભ્ય",
      follow: "+ જોડાઓ", following: "જોડાયેલા", readMore: "વધુ વાંચો", reply: "જવાબ", tr: "અનુવાદ", orig: "મૂળ જુઓ",
      searchPh: "@username, 40 પાક, બિયારણ શોધો...",
      mktPulse: "પ્રાદેશિક મંડી અને સ્પ્રે પલ્સ", live: "લાઇવ", mandiHdr: "APMC મંડી અને MSP", view40: "40 પાકના મંડી ભાવ જુઓ →",
      wxHdr: "7-દિવસ હવામાન અને સ્પ્રે વિન્ડો", wxSub: "વરસાદ અને પવન રડાર જુઓ →",
      actPeers: "સક્રિય સમુદાય સાથીઓ", seeAll: "બધા જુઓ →", view: "જુઓ",
      newsWire: "60w કૃષિ-બિઝનેસ સમાચાર", readAll: "બધા વાંચો →",
      openMob: "મોબાઇલ ફોન પર ખોલો", scanQr: "ઓફલાઇન એપ માટે QR સ્કેન કરો",
      switchSub: "22 ભારતીય ભાષાઓ • બદલો ▾", claimH: "@username મેળવો", setupSub: "5 સેકન્ડમાં સેટઅપ →",
      translating: "ભાષાંતર થઈ રહ્યું છે:", ready: "સક્રિય"
    },
    mr: {
      title: "फसल पन्ना", tagline: "स्मार्ट शेती • 60w • समुदाय",
      crop: "पीक मार्गदर्शक", news: "60w बातम्या", comm: "समुदाय",
      vertHdr: "प्लॅटफॉर्म विभाग", commHdr: "समुदाय विभाग", newsHdr: "60W बातम्या डेस्क", agroHdr: "शेती कार्यक्षेत्र",
      feed: "फीड", reels: "रील्स", peers: "सहकारी", msgs: "संदेश", saved: "जतन", cards: "कार्ड डेक",
      createPost: "+ पोस्ट / रील तयार करा", post: "पोस्ट",
      compPrompt: "शेती अपडेट, रील किंवा प्रश्न शेअर करा...",
      allPosts: "सर्व पोस्ट", qa: "प्रश्नोत्तरे", polls: "पोल", music: "संगीत",
      farmer: "शेतकरी", agronomist: "कृषी तज्ज्ञ", supplier: "कृषी विक्रेता", student: "कृषी विद्यार्थी", member: "सदस्य",
      follow: "+ जोडा", following: "जोडलेले", readMore: "पुढे वाचा", reply: "उत्तर", tr: "भाषांतर", orig: "मूळ पहा",
      searchPh: "@username, 40 पिके, वाण शोधा...",
      mktPulse: "बाजारभाव आणि फवारणी पल्स", live: "थेट", mandiHdr: "APMC मंडी व MSP", view40: "40 पिकांचे बाजारभाव पहा →",
      wxHdr: "7-दिवस हवामान व फवारणी वेळ", wxSub: "पाऊस आणि वारा रडार पहा →",
      actPeers: "सक्रिय समुदाय सहकारी", seeAll: "सर्व पहा →", view: "पहा",
      newsWire: "60w कृषी-व्यवसाय बातम्या", readAll: "सर्व वाचा →",
      openMob: "मोबाईलवर उघडा", scanQr: "ऑफलाइन अॅपसाठी QR स्कॅन करा",
      switchSub: "22 भारतीय भाषा • बदला ▾", claimH: "@username निवडा", setupSub: "5 सेकंदांत सेटअप →",
      translating: "भाषांतर सुरू आहे:", ready: "सक्रिय"
    },
    pa: {
      title: "ਫ਼ਸਲ ਪੰਨਾ", tagline: "ਸਮਾਰਟ ਖੇਤੀ • 60w • ਭਾਈਚਾਰਾ",
      crop: "ਫ਼ਸਲ ਗਾਈਡ", news: "60w ਖ਼ਬਰਾਂ", comm: "ਭਾਈਚਾਰਾ",
      vertHdr: "ਪਲੇਟਫਾਰਮ ਵਿਭਾਗ", commHdr: "ਭਾਈਚਾਰਾ ਦ੍ਰਿਸ਼", newsHdr: "60W ਖ਼ਬਰਾਂ ਡੈਸਕ", agroHdr: "ਖੇਤੀ ਕਾਰਜਖੇਤਰ",
      feed: "ਫੀਡ", reels: "ਰੀਲਾਂ", peers: "ਸਾਥੀ", msgs: "ਸੁਨੇਹੇ", saved: "ਸੇਵ", cards: "ਕਾਰਡ ਡੈੱਕ",
      createPost: "+ ਪੋਸਟ / ਰੀਲ ਬਣਾਓ", post: "ਪੋਸਟ",
      compPrompt: "ਖੇਤੀ ਅੱਪਡੇਟ, ਰੀਲ ਜਾਂ ਸਵਾਲ ਸਾਂਝਾ ਕਰੋ...",
      allPosts: "ਸਾਰੀਆਂ ਪੋਸਟਾਂ", qa: "ਸਵਾਲ-ਜਵਾਬ", polls: "ਪੋਲ", music: "ਸੰਗੀਤ",
      farmer: "ਕਿਸਾਨ", agronomist: "ਖੇਤੀ ਮਾਹਰ", supplier: "ਖੇਤੀ ਵਿਕਰੇਤਾ", student: "ਖੇਤੀ ਵਿਦਿਆਰਥੀ", member: "ਮੈਂਬਰ",
      follow: "+ ਜੁੜੋ", following: "ਜੁੜੇ ਹੋਏ", readMore: "ਹੋਰ ਪੜ੍ਹੋ", reply: "ਜਵਾਬ", tr: "ਅਨੁਵਾਦ", orig: "ਮੂਲ",
      searchPh: "@username, 40 ਫ਼ਸਲਾਂ, ਬੀਜ ਖੋਜੋ...",
      mktPulse: "ਮੰਡੀ ਭਾਅ ਅਤੇ ਸਪਰੇਅ ਪਲਸ", live: "ਲਾਈਵ", mandiHdr: "APMC ਮੰਡੀ ਅਤੇ MSP", view40: "40 ਫ਼ਸਲਾਂ ਦੇ ਭਾਅ ਦੇਖੋ →",
      wxHdr: "7-ਦਿਨ ਮੌਸਮ ਅਤੇ ਸਪਰੇਅ ਸਮਾਂ", wxSub: "ਮੀਂਹ ਅਤੇ ਹਵਾ ਰਡਾਰ ਖੋਲ੍ਹੋ →",
      actPeers: "ਸਰਗਰਮ ਭਾਈਚਾਰਾ ਸਾਥੀ", seeAll: "ਸਭ ਦੇਖੋ →", view: "ਦੇਖੋ",
      newsWire: "60w ਖੇਤੀ-ਕਾਰੋਬਾਰ ਖ਼ਬਰਾਂ", readAll: "ਸਭ ਪੜ੍ਹੋ →",
      openMob: "ਮੋਬਾਈਲ ਫ਼ੋਨ 'ਤੇ ਖੋਲ੍ਹੋ", scanQr: "ਆਫ਼ਲਾਈਨ ਐਪ ਲਈ QR ਸਕੈਨ ਕਰੋ",
      switchSub: "22 ਭਾਰਤੀ ਭਾਸ਼ਾਵਾਂ • ਬਦਲੋ ▾", claimH: "@username ਬਣਾਓ", setupSub: "5 ਸਕਿੰਟਾਂ ਵਿੱਚ ਸੈੱਟਅੱਪ →",
      translating: "ਅਨੁਵਾਦ ਹੋ ਰਿਹਾ ਹੈ:", ready: "ਚਾਲੂ"
    },
    bn: {
      title: "ফসল পান্না", tagline: "স্মার্ট কৃষি • 60w • কমিউনিটি",
      crop: "ফসল গাইড", news: "60w সংবাদ", comm: "কমিউনিটি",
      vertHdr: "প্ল্যাটফর্ম বিভাগ", commHdr: "কমিউনিটি ভিউ", newsHdr: "60W সংবাদ ডেস্ক", agroHdr: "কৃষি ওয়ার্কস্পেস",
      feed: "ফিড", reels: "রিলস", peers: "সঙ্গী", msgs: "বার্তা", saved: "সেভ", cards: "কার্ড ডেক",
      createPost: "+ পোস্ট / রিল তৈরি করুন", post: "পোস্ট",
      compPrompt: "কৃষি আপডেট, রিল বা প্রশ্ন লিখুন...",
      allPosts: "সব পোস্ট", qa: "প্রশ্নোত্তর", polls: "পোল", music: "সঙ্গীত",
      farmer: "কৃষক", agronomist: "কৃষি বিশেষজ্ঞ", supplier: "কৃষি বিক্রেতা", student: "কৃষি শিক্ষার্থী", member: "সদস্য",
      follow: "+ যুক্ত হন", following: "যুক্ত", readMore: "আরও পড়ুন", reply: "উত্তর", tr: "অনুবাদ", orig: "মূল",
      searchPh: "@username, ৪০টি ফসল ও জাত খুঁজুন...",
      mktPulse: "মান্ডি দর ও স্প্রে পালস", live: "লাইভ", mandiHdr: "APMC মান্ডি ও MSP", view40: "৪০টি ফসলের দর দেখুন →",
      wxHdr: "৭-দিনের আবহাওয়া ও স্প্রে সময়", wxSub: "বৃষ্টি ও বাতাসের রাডার খুলুন →",
      actPeers: "সক্রিয় কমিউনিটি সদস্য", seeAll: "সব দেখুন →", view: "দেখুন",
      newsWire: "60w কৃষি-ব্যবসা সংবাদ", readAll: "সব পড়ুন →",
      openMob: "মোবাইলে খুলুন", scanQr: "অফলাইন অ্যাপের জন্য QR স্ক্যান করুন",
      switchSub: "২২টি ভারতীয় ভাষা • পরিবর্তন ▾", claimH: "@username নিন", setupSub: "৫ সেকেন্ডে সেটআপ →",
      translating: "অনুবাদ হচ্ছে:", ready: "সক্রিয়"
    },
    te: {
      title: "ఫసల్ పన్నా", tagline: "స్మార్ట్ వ్యవసాయం • 60w • కమ్యూనిటీ",
      crop: "పంట గైడ్", news: "60w వార్తలు", comm: "కమ్యూనిటీ",
      vertHdr: "ప్లాట్‌ఫారమ్ విభాగాలు", commHdr: "కమ్యూనిటీ వీక్షణలు", newsHdr: "60W వార్తా డెస్క్", agroHdr: "వ్యవసాయ వేదిక",
      feed: "ఫీడ్", reels: "రీల్స్", peers: "సభ్యులు", msgs: "సందేశాలు", saved: "సేవ్", cards: "కార్డ్ డెక్",
      createPost: "+ పోస్ట్ / రీల్ చేయండి", post: "పోస్ట్",
      compPrompt: "పంట అప్‌డేట్, రీల్ లేదా ప్రశ్న రాయండి...",
      allPosts: "అన్ని పోస్టులు", qa: "ప్రశ్న-జవాబు", polls: "పోల్స్", music: "సంగీతం",
      farmer: "రైతు", agronomist: "వ్యవసాయ నిపుణుడు", supplier: "అగ్రి డీలర్", student: "అగ్రి విద్యార్థి", member: "సభ్యుడు",
      follow: "+ ఫాలో", following: "ఫాలో అవుతున్నారు", readMore: "మరింత చదవండి", reply: "రిప్లై", tr: "అనువదించు", orig: "మూలం",
      searchPh: "@username, 40 పంటలు, వంగడాలు వెతకండి...",
      mktPulse: "మార్కెట్ ధర & స్ప్రే పల్స్", live: "లైవ్", mandiHdr: "APMC మండి & MSP", view40: "40 పంటల ధరలు చూడండి →",
      wxHdr: "7-రోజుల వాతావరణం & స్ప్రే సమయం", wxSub: "వర్షం & గాలి రాడార్ చూడండి →",
      actPeers: "క్రియాశీల కమ్యూనిటీ సభ్యులు", seeAll: "అన్నీ చూడండి →", view: "చూడండి",
      newsWire: "60w అగ్రి-బిజినెస్ వార్తలు", readAll: "అన్నీ చదవండి →",
      openMob: "మొబైల్‌లో తెరవండి", scanQr: "ఆఫ్‌లైన్ యాప్ కోసం QR స్కాన్ చేయండి",
      switchSub: "22 భారతీయ భాషలు • మార్చండి ▾", claimH: "@username పొందండి", setupSub: "5 సెకన్లలో సెటప్ →",
      translating: "అనువాదం జరుగుతోంది:", ready: "సక్రియం"
    },
    ta: {
      title: "ஃபசல் பன்னா", tagline: "ஸ்மார்ட் விவசாயம் • 60w • சமூகம்",
      crop: "பயிர் வழிகாட்டி", news: "60w செய்திகள்", comm: "சமூகம்",
      vertHdr: "தளப் பிரிவுகள்", commHdr: "சமூகப் பார்வைகள்", newsHdr: "60W செய்திப் பிரிவு", agroHdr: "வேளாண் தளம்",
      feed: "ஃபீட்", reels: "ரீல்ஸ்", peers: "உறுப்பினர்கள்", msgs: "செய்திகள்", saved: "சேமித்தவை", cards: "கார்டு டெக்",
      createPost: "+ பதிவு / ரீல் உருவாக்கு", post: "பதிவு",
      compPrompt: "விவசாய தகவல், ரீல் அல்லது கேள்வியை பகிரவும்...",
      allPosts: "அனைத்து பதிவுகள்", qa: "கேள்வி-பதில்", polls: "வாக்கெடுப்பு", music: "இசை",
      farmer: "விவசாயி", agronomist: "வேளாண் நிபுணர்", supplier: "வேளாண் விற்பனையாளர்", student: "வேளாண் மாணவர்", member: "உறுப்பினர்",
      follow: "+ பின்தொடர்", following: "பின்தொடர்கிறீர்கள்", readMore: "மேலும் படிக்க", reply: "பதில்", tr: "மொழிபெயர்", orig: "மூலம்",
      searchPh: "@username, 40 பயிர்கள், ரகங்கள் தேடு...",
      mktPulse: "மண்டி விலை & தெளிப்பு தகவல்", live: "நேரலை", mandiHdr: "APMC மண்டி & MSP", view40: "40 பயிர் விலைகள் காண்க →",
      wxHdr: "7-நாள் வானிலை & தெளிப்பு நேரம்", wxSub: "மழை & காற்று ரேடார் காண்க →",
      actPeers: "செயலில் உள்ள உறுப்பினர்கள்", seeAll: "அனைத்தும் →", view: "காண்க",
      newsWire: "60w வேளாண் வணிகச் செய்திகள்", readAll: "அனைத்தும் படி →",
      openMob: "மொபைலில் திறக்கவும்", scanQr: "ஆஃப்லைன் செயலிக்கான QR ஸ்கேன்",
      switchSub: "22 இந்திய மொழிகள் • மாற்று ▾", claimH: "@username பெறுக", setupSub: "5 விநாடி அமைப்பு →",
      translating: "மொழிபெயர்க்கிறது:", ready: "செயலில்"
    },
    kn: {
      title: "ಫಸಲ್ ಪನ್ನಾ", tagline: "ಸ್ಮಾರ್ಟ್ ಕೃಷಿ • 60w • ಸಮುದಾಯ",
      crop: "ಬೆಳೆ ಮಾರ್ಗದರ್ಶಿ", news: "60w ಸುದ್ದಿ", comm: "ಸಮುದಾಯ",
      vertHdr: "ಪ್ಲಾಟ್‌ಫಾರ್ಮ್ ವಿಭಾಗಗಳು", commHdr: "ಸಮುದಾಯ ನೋಟ", newsHdr: "60W ಸುದ್ದಿ ಡೆಸ್ಕ್", agroHdr: "ಕೃಷಿ ಕಾರ್ಯಕ್ಷೇತ್ರ",
      feed: "ಫೀಡ್", reels: "ರೀಲ್ಸ್", peers: "ಸದಸ್ಯರು", msgs: "ಸಂದೇಶ", saved: "ಉಳಿಸಿದ", cards: "ಕಾರ್ಡ್ ಡೆಕ್",
      createPost: "+ ಪೋಸ್ಟ್ / ರೀಲ್ ರಚಿಸಿ", post: "ಪೋಸ್ಟ್",
      compPrompt: "ಕೃಷಿ ಮಾಹಿತಿ, ರೀಲ್ ಅಥವಾ ಪ್ರಶ್ನೆ ಹಂಚಿಕೊಳ್ಳಿ...",
      allPosts: "ಎಲ್ಲಾ ಪೋಸ್ಟ್", qa: "ಪ್ರಶ್ನೋತ್ತರ", polls: "ಪೋಲ್ಸ್", music: "ಸಂಗೀತ",
      farmer: "ರೈತ", agronomist: "ಕೃಷಿ ತಜ್ಞ", supplier: "ಕೃಷಿ ಮಾರಾಟಗಾರ", student: "ಕೃಷಿ ವಿದ್ಯಾರ್ಥಿ", member: "ಸದಸ್ಯ",
      follow: "+ ಫಾಲೋ", following: "ಫಾಲೋ ಮಾಡುತ್ತಿದ್ದೀರಿ", readMore: "ಇನ್ನಷ್ಟು ಓದಿ", reply: "ಉತ್ತರ", tr: "ಅನುವಾದ", orig: "ಮೂಲ",
      searchPh: "@username, 40 ಬೆಳೆಗಳು, ತಳಿ ಹುಡುಕಿ...",
      mktPulse: "ಮಾರುಕಟ್ಟೆ ದರ ಮತ್ತು ಸ್ಪ್ರೇ ಪಲ್ಸ್", live: "ಲೈವ್", mandiHdr: "APMC ಮಂಡಿ & MSP", view40: "40 ಬೆಳೆಗಳ ದರ ನೋಡಿ →",
      wxHdr: "7-ದಿನದ ಹವಾಮಾನ & ಸ್ಪ್ರೇ ಸಮಯ", wxSub: "ಮಳೆ ಮತ್ತು ಗಾಳಿ ರಾಡಾರ್ →",
      actPeers: "ಸಕ್ರಿಯ ಸಮುದಾಯ ಸದಸ್ಯರು", seeAll: "ಎಲ್ಲಾ ನೋಡಿ →", view: "ನೋಡಿ",
      newsWire: "60w ಕೃಷಿ-ವ್ಯವಹಾರ ಸುದ್ದಿ", readAll: "ಎಲ್ಲಾ ಓದಿ →",
      openMob: "ಮೊಬೈಲ್‌ನಲ್ಲಿ ತೆರೆಯಿರಿ", scanQr: "ಆಫ್‌ಲೈನ್ ಆಪ್‌ಗಾಗಿ QR ಸ್ಕ್ಯಾನ್ ಮಾಡಿ",
      switchSub: "22 ಭಾರತೀಯ ಭಾಷೆಗಳು • ಬದಲಿಸಿ ▾", claimH: "@username ಪಡೆಯಿರಿ", setupSub: "5 ಸೆಕೆಂಡ್ ಸೆಟಪ್ →",
      translating: "ಅನುವಾದಿಸಲಾಗುತ್ತಿದೆ:", ready: "ಸಕ್ರಿಯ"
    },
    ml: {
      title: "ഫസൽ പന്ന", tagline: "സ്മാർട്ട് കൃഷി • 60w • കമ്മ്യൂണിറ്റി",
      crop: "വിള ഗൈഡ്", news: "60w വാർത്തകൾ", comm: "കമ്മ്യൂണിറ്റി",
      vertHdr: "പ്ലാറ്റ്‌ഫോം വിഭാഗങ്ങൾ", commHdr: "കമ്മ്യൂണിറ്റി കാഴ്ചകൾ", newsHdr: "60W വാർത്താ ഡെസ്ക്", agroHdr: "കാർഷിക വേദി",
      feed: "ഫീഡ്", reels: "റീൽസ്", peers: "അംഗങ്ങൾ", msgs: "സന്ദേശങ്ങൾ", saved: "സേവ്", cards: "കാർഡ് ഡെക്ക്",
      createPost: "+ പോസ്റ്റ് / റീൽ സൃഷ്ടിക്കുക", post: "പോസ്റ്റ്",
      compPrompt: "കാർഷിക വിവരം, റീൽ അല്ലെങ്കിൽ ചോദ്യം പങ്കിടുക...",
      allPosts: "എല്ലാ പോസ്റ്റുകളും", qa: "ചോദ്യോത്തരം", polls: "വോട്ടെടുപ്പ്", music: "സംഗീതം",
      farmer: "കർഷകൻ", agronomist: "കൃഷി വിദഗ്ധൻ", supplier: "അഗ്രി വ്യാപാരി", student: "കൃഷി വിദ്യാർത്ഥി", member: "അംഗം",
      follow: "+ പിന്തുടരുക", following: "പിന്തുടരുന്നു", readMore: "കൂടുതൽ വായിക്കുക", reply: "മറുപടി", tr: "വിവർത്തനം", orig: "മൂലം",
      searchPh: "@username, 40 വിളകൾ തിരയുക...",
      mktPulse: "വിപണി വില & സ്പ്രേ പൾസ്", live: "ലൈവ്", mandiHdr: "APMC മണ്ഡി & MSP", view40: "40 വിളകളുടെ വില കാണുക →",
      wxHdr: "7-ദിവസ കാലാവസ്ഥ & സ്പ്രേ സമയം", wxSub: "മഴ & കാറ്റ് റഡാർ കാണുക →",
      actPeers: "സജീവ കമ്മ്യൂണിറ്റി അംഗങ്ങൾ", seeAll: "എല്ലാം കാണുക →", view: "കാണുക",
      newsWire: "60w അഗ്രി-ബിസിനസ് വാർത്തകൾ", readAll: "എല്ലാം വായിക്കുക →",
      openMob: "മൊബൈലിൽ തുറക്കുക", scanQr: "ഓഫ്‌ലൈൻ ആപ്പിനായി QR സ്കാൻ ചെയ്യുക",
      switchSub: "22 ഇന്ത്യൻ ഭാഷകൾ • മാറ്റുക ▾", claimH: "@username നേടുക", setupSub: "5 സെക്കൻഡ് സജ്ജീകരണം →",
      translating: "വിവർത്തനം ചെയ്യുന്നു:", ready: "സജീവം"
    },
    or: {
      title: "ଫସଲ ପନ୍ନା", tagline: "ସ୍ମାର୍ଟ ଚାଷ • 60w • ସମ୍ପ୍ରଦାୟ",
      crop: "ଫସଲ ଗାଇଡ୍", news: "60w ଖବର", comm: "ସମ୍ପ୍ରଦାୟ",
      vertHdr: "ପ୍ଲାଟଫର୍ମ ବିଭାଗ", commHdr: "ସମ୍ପ୍ରଦାୟ ଦୃଶ୍ୟ", newsHdr: "60W ଖବର ଡେସ୍କ", agroHdr: "କୃଷି କ୍ଷେତ୍ର",
      feed: "ଫିଡ୍", reels: "ରିଲ୍ସ", peers: "ସାଥୀ", msgs: "ବାର୍ତ୍ତା", saved: "ସେଭ୍", cards: "କାର୍ଡ ଡେକ୍",
      createPost: "+ ପୋଷ୍ଟ / ରିଲ୍ ବନାନ୍ତୁ", post: "ପୋଷ୍ଟ",
      compPrompt: "ଚାଷ ସୂଚନା, ରିଲ୍ କିମ୍ବା ପ୍ରଶ୍ନ ଲେଖନ୍ତୁ...",
      allPosts: "ସବୁ ପୋଷ୍ଟ", qa: "ପ୍ରଶ୍ନ-ଉତ୍ତର", polls: "ପୋଲ୍", music: "ସଙ୍ଗୀତ",
      farmer: "ଚାଷୀ", agronomist: "କୃଷି ବିଶେଷଜ୍ଞ", supplier: "କୃଷି ବିକ୍ରେତା", student: "କୃଷି ଛାତ୍ର", member: "ସଦସ୍ୟ",
      follow: "+ ଯୋଡ଼ି ହୁଅନ୍ତୁ", following: "ଯୋଡ଼ି ହୋଇଛନ୍ତି", readMore: "ଅଧିକ ପଢ଼ନ୍ତୁ", reply: "ଉତ୍ତର", tr: "ଅନୁବାଦ", orig: "ମୂଳ",
      searchPh: "@username, ୪୦ ଫସଲ ଖୋଜନ୍ତୁ...",
      mktPulse: "ମଣ୍ଡି ଦର ଓ ସ୍ପ୍ରେ ପଲ୍ସ", live: "ଲାଇଭ୍", mandiHdr: "APMC ମଣ୍ଡି ଓ MSP", view40: "୪୦ ଫସଲର ଦର ଦେଖନ୍ତୁ →",
      wxHdr: "୭-ଦିନ ପାଣିପାଗ ଓ ସ୍ପ୍ରେ ସମୟ", wxSub: "ବର୍ଷା ଓ ପବନ ରାଡାର୍ ଦେଖନ୍ତୁ →",
      actPeers: "ସକ୍ରିୟ ସମ୍ପ୍ରଦାୟ ସାଥୀ", seeAll: "ସବୁ ଦେଖନ୍ତୁ →", view: "ଦେଖନ୍ତୁ",
      newsWire: "60w କୃଷି-ବ୍ୟବସାୟ ଖବର", readAll: "ସବୁ ପଢ଼ନ୍ତୁ →",
      openMob: "ମୋବାଇଲରେ ଖୋଲନ୍ତୁ", scanQr: "ଅଫଲାଇନ୍ ଆପ୍ ପାଇଁ QR ସ୍କାନ୍ କରନ୍ତୁ",
      switchSub: "୨୨ ଭାରତୀୟ ଭାଷା • ବଦଳାନ୍ତୁ ▾", claimH: "@username ନିଅନ୍ତୁ", setupSub: "୫ ସେକେଣ୍ଡରେ ସେଟଅପ୍ →",
      translating: "ଅନୁବାଦ ହେଉଛି:", ready: "ସକ୍ରିୟ"
    },
    as: {
      title: "ফচল পান্না", tagline: "স্মাৰ্ট কৃষি • 60w • সমুদায়",
      crop: "শস্য গাইড", news: "60w বাতৰি", comm: "সমুদায়",
      vertHdr: "প্লেটফৰ্ম বিভাগ", commHdr: "সমুদায় দৃশ্য", newsHdr: "60W বাতৰি ডেস্ক", agroHdr: "কৃষি ক্ষেত্ৰ",
      feed: "ফিড", reels: "ৰিলছ", peers: "সতীৰ্থ", msgs: "বাৰ্তা", saved: "ছেভ", cards: "কাৰ্ড ডেক",
      createPost: "+ পোষ্ট / ৰিল বনাওক", post: "পোষ্ট",
      compPrompt: "কৃষি আপডেট, ৰিল বা প্ৰশ্ন লিখক...",
      allPosts: "সকলো পোষ্ট", qa: "প্ৰশ্ন-উত্তৰ", polls: "প'ল", music: "সংগীত",
      farmer: "কৃষক", agronomist: "কৃষি বিশেষজ্ঞ", supplier: "কৃষি বিক্ৰেতা", student: "কৃষি ছাত্ৰ", member: "সদস্য",
      follow: "+ যোগ দিয়ক", following: "সংযুক্ত", readMore: "অধিক পঢ়ক", reply: "উত্তৰ", tr: "অনুবাদ", orig: "মূল",
      searchPh: "@username, ৪০ শস্য বিচাৰক...",
      mktPulse: "বজাৰ দৰ আৰু স্প্ৰে পালছ", live: "লাইভ", mandiHdr: "APMC মাণ্ডি ও MSP", view40: "৪୦টা শস্যৰ দৰ চাওক →",
      wxHdr: "৭-দিনৰ বতৰ আৰু স্প্ৰে সময়", wxSub: "বৰষুণ আৰু বতাহ ৰাডাৰ →",
      actPeers: "সক্ৰিয় সমুদায় সদস্য", seeAll: "সকলো চাওক →", view: "চাওক",
      newsWire: "60w কৃষি-ব্যৱসায় বাতৰি", readAll: "সকলো পঢ়ক →",
      openMob: "ম'বাইলত খোলক", scanQr: "অফলাইন এপৰ বাবে QR স্কেন কৰক",
      switchSub: "২২টা ভাৰতীয় ভাষা • সলনি ▾", claimH: "@username লওক", setupSub: "৫ ছেকেণ্ডত ছেটআপ →",
      translating: "অনুবাদ হৈ আছে:", ready: "সক্ৰিয়"
    },
    ur: {
      title: "فصل پنہ", tagline: "اسمارٹ کھیتی • 60w • کمیونٹی",
      crop: "فصل گائیڈ", news: "60w خبریں", comm: "کمیونٹی",
      vertHdr: "پلیٹ فارم شعبے", commHdr: "کمیونٹی مناظر", newsHdr: "60W نیوز ڈیسک", agroHdr: "زرعی ورک اسپیس",
      feed: "فیڈ", reels: "ریلز", peers: "ساتھی", msgs: "پیغامات", saved: "محفوظ", cards: "کارڈ ڈیک",
      createPost: "+ پوسٹ / ریل بنائیں", post: "پوسٹ",
      compPrompt: "کھیتی اپڈیٹ، ریل یا سوال شیئر کریں...",
      allPosts: "تمام پوسٹس", qa: "سوال و جواب", polls: "پولز", music: "موسیقی",
      farmer: "کسان", agronomist: "زرعی ماہر", supplier: "زرعی ڈیلر", student: "زرعی طالب علم", member: "رکن",
      follow: "+ فالو", following: "فالو کر رہے ہیں", readMore: "مزید پڑھیں", reply: "جواب", tr: "ترجمہ", orig: "اصل",
      searchPh: "@username، 40 فصلیں اور اقسام تلاش کریں...",
      mktPulse: "منڈی بھاؤ اور اسپرے پلس", live: "لائیو", mandiHdr: "APMC منڈی اور MSP", view40: "40 فصلوں کے ریٹ دیکھیں ←",
      wxHdr: "7 دن کا موسم اور اسپرے ونڈو", wxSub: "بارش اور ہوا کا ریڈار کھولیں ←",
      actPeers: "فعال کمیونٹی ساتھی", seeAll: "سب دیکھیں ←", view: "دیکھیں",
      newsWire: "60w زرعی کاروباری خبریں", readAll: "سب پڑھیں ←",
      openMob: "موبائل فون پر کھولیں", scanQr: "آف لائن ایپ کے لیے QR اسکین کریں",
      switchSub: "22 ہندوستانی زبانیں • تبدیل کریں ▾", claimH: "@username حاصل کریں", setupSub: "5 سیکنڈ میں سیٹ اپ ←",
      translating: "ترجمہ ہو رہا ہے:", ready: "فعال"
    }
  };

  let displayLang = "en";
  let transCache = {};
  let langSearchQ = "";
  let domTranslateTimer = null;
  let deskSyncTimer = null;
  let isApplyingDomWrites = false;
  let loadedFonts = {};
  let statusHideTimer = null;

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

  function getDict(code) {
    const meta = getLangMeta(code || displayLang);
    return UI_DICT[meta.code] || (meta.base === "hi" ? UI_DICT.hi : UI_DICT.en);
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
      if (keys.length > 750) keys.slice(0, 220).forEach(k => delete transCache[k]);
      localStorage.setItem(TRANS_CACHE_KEY, JSON.stringify(transCache));
    } catch (e) {}
  }

  /* Auto-load crisp Google Noto Sans Script font for regional Indian scripts */
  function ensureScriptFontLoaded(meta) {
    document.documentElement.setAttribute("lang", meta.gt || "en");
    document.body.classList.toggle("fp-indic-comfort", meta.code !== "en");
    if (!meta.font || loadedFonts[meta.font]) return;
    loadedFonts[meta.font] = true;
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href
