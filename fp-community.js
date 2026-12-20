/* =======================================================================
   FASAL PANNA v24.0 — DETACHABLE COMMUNITY ENGINE (3D SWIPE + VECTOR ICONS)
   - 1st: Global English Default • 2nd: 1:1 Semantically Correlated Hindi
   - @username Claiming, Live Handle Suggestions, @mention Picker & Vanity Links
   - Streamlined Onboarding, Zero Duplicate Counters & Adaptive Quiet Sync
   ======================================================================= */
(function initFasalPannaGlobalCommunityV21() {
  const VS_PROFILE_KEY = "fp_vs_profile_v17";
  const VS_POSTS_KEY   = "fp_vs_posts_v23";
  const VS_ENGAGE_KEY  = "fp_vs_engaged_v18";
  const VS_BLOCKED_KEY = "fp_vs_blocked_v17";
  const DEFAULT_GAS_EP = "https://script.google.com/macros/s/AKfycbwow0ofQubZ8WcclrPQUsCYLrHNhI2CVcRotowI1CDPG3E9Sp4KhRUdh24V85DdSOIT/exec";

  /* 1:1 Globally Correlated Role Taxonomy (English 1st, Natural Hindi 2nd) */
  const ROLES = [
    { id: "farmer",  icon: "🌾", en: "Farmer",        hi: "किसान" },
    { id: "expert",  icon: "🔬", en: "Agronomist",    hi: "कृषि विशेषज्ञ" },
    { id: "student", icon: "🎓", en: "Agri Student",  hi: "कृषि छात्र" },
    { id: "dealer",  icon: "🏪", en: "Agri Supplier", hi: "कृषि विक्रेता" },
    { id: "user",    icon: "🌱", en: "Member",        hi: "सदस्य" }
  ];

  /* 1:1 Globally Correlated Filters (No Meta-trademarked terms or stiff transliterations) */
  const FILTERS = [
    { id: "all",     icKey: "flame",    icon: "🔥", en: "Trending",    hi: "चर्चित" },
    { id: "videos",  icKey: "reel",     icon: "🎬", en: "Reels",       hi: "रील्स" },
    { id: "peers",   icKey: "users",    icon: "👥", en: "Peers",       hi: "साथी" },
    { id: "inbox",   icKey: "mail",     icon: "✉️", en: "Messages",    hi: "संदेश" },
    { id: "music",   icKey: "music",    icon: "🎵", en: "With Music",  hi: "संगीत" },
    { id: "latest",  icKey: "bolt",     icon: "⚡", en: "Latest",      hi: "ताज़ा" },
    { id: "polls",   icKey: "poll",     icon: "📊", en: "Polls",       hi: "राय" },
    { id: "pinned",  icKey: "pin",      icon: "📌", en: "Pinned",      hi: "पिन" },
    { id: "advice",  icKey: "help",     icon: "❓", en: "Q&A",         hi: "सवाल" },
    { id: "expert",  icKey: "sparkles", icon: "🔬", en: "Agronomists", hi: "विशेषज्ञ" },
    { id: "farmer",  icKey: "sparkles", icon: "🌾", en: "Farmers",     hi: "किसान" },
    { id: "dealer",  icKey: "sparkles", icon: "🏪", en: "Suppliers",   hi: "विक्रेता" },
    { id: "student", icKey: "sparkles", icon: "🎓", en: "Students",    hi: "छात्र" }
  ];

  const TOPICS = [
    { id: "yield",  icon: "🌾", en: "Yield & Soil", hi: "उपज व मिट्टी" },
    { id: "pest",   icon: "🐛", en: "Pest & IPM",   hi: "कीट व सुरक्षा" },
    { id: "tech",   icon: "🚜", en: "Agri Tech",    hi: "कृषि तकनीक" },
    { id: "market", icon: "📈", en: "Market & FPO", hi: "बाज़ार व FPO" },
    { id: "study",  icon: "🎓", en: "Field Trial",  hi: "फील्ड परीक्षण" }
  ];

  const INTENTS = [
    { id: "hack",   en: "💡 Field Tip",   hi: "💡 सफल प्रयोग" },
    { id: "advice", en: "❓ Question",    hi: "❓ सवाल" },
    { id: "trial",  en: "📊 Trial Data",  hi: "📊 परीक्षण डेटा" },
    { id: "collab", en: "🤝 Collaborate", hi: "🤝 सहयोग" }
  ];

  const QUICK_SIGNALS = [
    { key: "heart", icon: "❤️", en: "Helpful",    hi: "उपयोगी" },
    { key: "field", icon: "🌱", en: "Tested",     hi: "आज़माया" },
    { key: "fire",  icon: "🔥", en: "Insightful", hi: "दमदार" },
    { key: "clap",  icon: "🎯", en: "Agree",      hi: "सहमत" }
  ];

  const QUICK_REPLIES = [
    { en: "🌱 Tested — worked well!", hi: "🌱 आज़माया — सफल रहा!" },
    { en: "❓ Exact dose per acre?",  hi: "❓ प्रति एकड़ सही मात्रा?" },
    { en: "💧 Safe to tank-mix?",     hi: "💧 क्या टैंक-मिक्स सुरक्षित है?" },
    { en: "🎯 Great field data!",     hi: "🎯 उपयोगी जानकारी!" }
  ];

  const DAILY_PROMPTS = [
    {
      topic: "tech", crop: "tomato",
      en: "Water & Pest Efficiency: Share a photo or 10s Clip of a low-cost drip or trap setup working on your farm.",
      hi: "जल व कीट प्रबंधन: अपने खेत की कम लागत वाली ड्रिप या ट्रैप तकनीक का फोटो या 10s क्लिप साझा करें।"
    },
    {
      topic: "yield", crop: "mustard",
      en: "Crop Nutrition at 45–55 Days: Which foliar micronutrient schedule gave you the strongest branching & yield?",
      hi: "45–55 दिन की फ़सल पोषण: किस पर्णीय सूक्ष्म-पोषक स्प्रे से आपको सबसे बेहतर फुटाव और उपज मिली?"
    },
    {
      topic: "market", crop: "wheat",
      en: "Suppliers, FPOs & Students: Which practice or service is saving growers the most input cost per acre right now?",
      hi: "विक्रेता, FPO व छात्र: वर्तमान में कौन-सी पद्धति या सेवा किसानों की प्रति एकड़ लागत सबसे अधिक बचा रही है?"
    }
  ];

  const PRESET_AVATARS = ["data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%22160%22%20height=%22160%22%20viewBox=%220%200%20160%20160%22%3E%20%3Cdefs%3E%3ClinearGradient%20id=%22g%22%20x1=%220%22%20y1=%220%22%20x2=%221%22%20y2=%221%22%3E%3Cstop%20offset=%220%25%22%20stop-color=%22%23064e3b%22/%3E%3Cstop%20offset=%22100%25%22%20stop-color=%22%2310b981%22/%3E%3C/linearGradient%3E%3C/defs%3E%20%3Crect%20width=%22160%22%20height=%22160%22%20rx=%2280%22%20fill=%22url%28%23g%29%22/%3E%20%3Ccircle%20cx=%2280%22%20cy=%2258%22%20r=%2226%22%20fill=%22%23eab676%22/%3E%20%3Cpath%20d=%22M54%2054%20C54%2031%20106%2031%20106%2054%20C101%2044%2092%2041%2080%2041%20C68%2041%2059%2044%2054%2054%20Z%22%20fill=%22%231e293b%22/%3E%20%3Cpath%20d=%22M28%20152%20C33%20108%2055%2095%2080%2095%20C105%2095%20127%20108%20132%20152%20Z%22%20fill=%22%23d97706%22/%3E%20%3Ctext%20x=%2280%22%20y=%22136%22%20text-anchor=%22middle%22%20fill=%22%23ffffff%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2221%22%20font-weight=%22800%22%3ERM%3C/text%3E%20%3C/svg%3E", "data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%22160%22%20height=%22160%22%20viewBox=%220%200%20160%20160%22%3E%20%3Cdefs%3E%3ClinearGradient%20id=%22g%22%20x1=%220%22%20y1=%220%22%20x2=%221%22%20y2=%221%22%3E%3Cstop%20offset=%220%25%22%20stop-color=%22%231e3a8a%22/%3E%3Cstop%20offset=%22100%25%22%20stop-color=%22%232563eb%22/%3E%3C/linearGradient%3E%3C/defs%3E%20%3Crect%20width=%22160%22%20height=%22160%22%20rx=%2280%22%20fill=%22url%28%23g%29%22/%3E%20%3Ccircle%20cx=%2280%22%20cy=%2258%22%20r=%2226%22%20fill=%22%23e2ab79%22/%3E%20%3Cpath%20d=%22M54%2054%20C54%2031%20106%2031%20106%2054%20C101%2044%2092%2041%2080%2041%20C68%2041%2059%2044%2054%2054%20Z%22%20fill=%22%231e293b%22/%3E%20%3Cpath%20d=%22M28%20152%20C33%20108%2055%2095%2080%2095%20C105%2095%20127%20108%20132%20152%20Z%22%20fill=%22%23047857%22/%3E%20%3Ctext%20x=%2280%22%20y=%22136%22%20text-anchor=%22middle%22%20fill=%22%23ffffff%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2221%22%20font-weight=%22800%22%3EAS%3C/text%3E%20%3C/svg%3E", "data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%22160%22%20height=%22160%22%20viewBox=%220%200%20160%20160%22%3E%20%3Cdefs%3E%3ClinearGradient%20id=%22g%22%20x1=%220%22%20y1=%220%22%20x2=%221%22%20y2=%221%22%3E%3Cstop%20offset=%220%25%22%20stop-color=%22%2378350f%22/%3E%3Cstop%20offset=%22100%25%22%20stop-color=%22%23d97706%22/%3E%3C/linearGradient%3E%3C/defs%3E%20%3Crect%20width=%22160%22%20height=%22160%22%20rx=%2280%22%20fill=%22url%28%23g%29%22/%3E%20%3Ccircle%20cx=%2280%22%20cy=%2258%22%20r=%2226%22%20fill=%22%23e0ac69%22/%3E%20%3Cpath%20d=%22M54%2054%20C54%2031%20106%2031%20106%2054%20C101%2044%2092%2041%2080%2041%20C68%2041%2059%2044%2054%2054%20Z%22%20fill=%22%230f172a%22/%3E%20%3Cpath%20d=%22M28%20152%20C33%20108%2055%2095%2080%2095%20C105%2095%20127%20108%20132%20152%20Z%22%20fill=%22%23065f46%22/%3E%20%3Ctext%20x=%2280%22%20y=%22136%22%20text-anchor=%22middle%22%20fill=%22%23ffffff%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2221%22%20font-weight=%22800%22%3EMK%3C/text%3E%20%3C/svg%3E", "data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%22160%22%20height=%22160%22%20viewBox=%220%200%20160%20160%22%3E%20%3Cdefs%3E%3ClinearGradient%20id=%22g%22%20x1=%220%22%20y1=%220%22%20x2=%221%22%20y2=%221%22%3E%3Cstop%20offset=%220%25%22%20stop-color=%22%23312e81%22/%3E%3Cstop%20offset=%22100%25%22%20stop-color=%22%236366f1%22/%3E%3C/linearGradient%3E%3C/defs%3E%20%3Crect%20width=%22160%22%20height=%22160%22%20rx=%2280%22%20fill=%22url%28%23g%29%22/%3E%20%3Ccircle%20cx=%2280%22%20cy=%2258%22%20r=%2226%22%20fill=%22%23f1c27d%22/%3E%20%3Cpath%20d=%22M54%2054%20C54%2031%20106%2031%20106%2054%20C101%2044%2092%2041%2080%2041%20C68%2041%2059%2044%2054%2054%20Z%22%20fill=%22%231e293b%22/%3E%20%3Cpath%20d=%22M28%20152%20C33%20108%2055%2095%2080%2095%20C105%2095%20127%20108%20132%20152%20Z%22%20fill=%22%230284c7%22/%3E%20%3Ctext%20x=%2280%22%20y=%22136%22%20text-anchor=%22middle%22%20fill=%22%23ffffff%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2221%22%20font-weight=%22800%22%3EPC%3C/text%3E%20%3C/svg%3E", "data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%22160%22%20height=%22160%22%20viewBox=%220%200%20160%20160%22%3E%20%3Cdefs%3E%3ClinearGradient%20id=%22g%22%20x1=%220%22%20y1=%220%22%20x2=%221%22%20y2=%221%22%3E%3Cstop%20offset=%220%25%22%20stop-color=%22%23134e4a%22/%3E%3Cstop%20offset=%22100%25%22%20stop-color=%22%2314b8a6%22/%3E%3C/linearGradient%3E%3C/defs%3E%20%3Crect%20width=%22160%22%20height=%22160%22%20rx=%2280%22%20fill=%22url%28%23g%29%22/%3E%20%3Ccircle%20cx=%2280%22%20cy=%2258%22%20r=%2226%22%20fill=%22%23e5b887%22/%3E%20%3Cpath%20d=%22M54%2054%20C54%2031%20106%2031%20106%2054%20C101%2044%2092%2041%2080%2041%20C68%2041%2059%2044%2054%2054%20Z%22%20fill=%22%230f172a%22/%3E%20%3Cpath%20d=%22M28%20152%20C33%20108%2055%2095%2080%2095%20C105%2095%20127%20108%20132%20152%20Z%22%20fill=%22%231e40af%22/%3E%20%3Ctext%20x=%2280%22%20y=%22136%22%20text-anchor=%22middle%22%20fill=%22%23ffffff%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2221%22%20font-weight=%22800%22%3EVS%3C/text%3E%20%3C/svg%3E", "data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%22160%22%20height=%22160%22%20viewBox=%220%200%20160%20160%22%3E%20%3Cdefs%3E%3ClinearGradient%20id=%22g%22%20x1=%220%22%20y1=%220%22%20x2=%221%22%20y2=%221%22%3E%3Cstop%20offset=%220%25%22%20stop-color=%22%230c4a6e%22/%3E%3Cstop%20offset=%22100%25%22%20stop-color=%22%230284c7%22/%3E%3C/linearGradient%3E%3C/defs%3E%20%3Crect%20width=%22160%22%20height=%22160%22%20rx=%2280%22%20fill=%22url%28%23g%29%22/%3E%20%3Ccircle%20cx=%2280%22%20cy=%2258%22%20r=%2226%22%20fill=%22%23f3c69f%22/%3E%20%3Cpath%20d=%22M54%2054%20C54%2031%20106%2031%20106%2054%20C101%2044%2092%2041%2080%2041%20C68%2041%2059%2044%2054%2054%20Z%22%20fill=%22%230f172a%22/%3E%20%3Cpath%20d=%22M28%20152%20C33%20108%2055%2095%2080%2095%20C105%2095%20127%20108%20132%20152%20Z%22%20fill=%22%230f766e%22/%3E%20%3Ctext%20x=%2280%22%20y=%22136%22%20text-anchor=%22middle%22%20fill=%22%23ffffff%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2221%22%20font-weight=%22800%22%3EKR%3C/text%3E%20%3C/svg%3E"];
  const SEED_POSTS     = [{"id": "vs_seed_expert_cri", "createdAt": "2026-12-20 07:40:00", "uid": "vsu_expert_arvind", "authorName": "Dr. Arvind Shekhawat", "role": "expert", "position": "Senior Agronomist • Soil & Wheat Productivity, Jaipur", "authorAvatar": "data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%22160%22%20height=%22160%22%20viewBox=%220%200%20160%20160%22%3E%20%3Cdefs%3E%3ClinearGradient%20id=%22g%22%20x1=%220%22%20y1=%220%22%20x2=%221%22%20y2=%221%22%3E%3Cstop%20offset=%220%25%22%20stop-color=%22%231e3a8a%22/%3E%3Cstop%20offset=%22100%25%22%20stop-color=%22%232563eb%22/%3E%3C/linearGradient%3E%3C/defs%3E%20%3Crect%20width=%22160%22%20height=%22160%22%20rx=%2280%22%20fill=%22url%28%23g%29%22/%3E%20%3Ccircle%20cx=%2280%22%20cy=%2258%22%20r=%2226%22%20fill=%22%23e2ab79%22/%3E%20%3Cpath%20d=%22M54%2054%20C54%2031%20106%2031%20106%2054%20C101%2044%2092%2041%2080%2041%20C68%2041%2059%2044%2054%2054%20Z%22%20fill=%22%231e293b%22/%3E%20%3Cpath%20d=%22M28%20152%20C33%20108%2055%2095%2080%2095%20C105%2095%20127%20108%20132%20152%20Z%22%20fill=%22%23047857%22/%3E%20%3Ctext%20x=%2280%22%20y=%22136%22%20text-anchor=%22middle%22%20fill=%22%23ffffff%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2221%22%20font-weight=%22800%22%3EAS%3C/text%3E%20%3C/svg%3E", "verified": true, "socials": {"linkedin": "https://www.linkedin.com/", "youtube": "https://www.youtube.com/"}, "location": "Jaipur, RJ", "topic": "yield", "cropTag": "wheat", "intent": "hack", "globalPinned": true, "text": {"en": "Wheat 20–25 DAS alert: Avoid mixing Zinc Sulphate directly with DAP—it forms insoluble Zinc Phosphate and locks up both nutrients. Irrigate at 21d CRI, apply 45 kg Urea/acre in moist soil, and spray Chelated Zinc (12% EDTA @ 0.5 g/L) 5 days later for +3 to 4 Q/acre stronger tillering. #WheatCRI #SoilHealth", "hi": "20–25 दिन की गेहूं सलाह: जिंक सल्फेट को सीधे DAP के साथ न मिलाएं—इससे अघुलनशील जिंक फॉस्फेट बनकर दोनों तत्व लॉक हो जाते हैं। 21वें दिन CRI सिंचाई करें, नमी में 45 किग्रा यूरिया/एकड़ दें और 5 दिन बाद चिलेटेड जिंक (12% EDTA @ 0.5g/L) स्प्रे करें—3 से 4 क्विंटल/एकड़ अधिक फुटाव मिलता है। #WheatCRI"}, "mediaType": "image", "mediaUrl": "data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%22800%22%20height=%22380%22%20viewBox=%220%200%20800%20380%22%3E%20%3Cdefs%3E%3ClinearGradient%20id=%22bgw%22%20x1=%220%22%20y1=%220%22%20x2=%221%22%20y2=%221%22%3E%3Cstop%20offset=%220%25%22%20stop-color=%22%230f172a%22/%3E%3Cstop%20offset=%22100%25%22%20stop-color=%22%231e3a8a%22/%3E%3C/linearGradient%3E%3C/defs%3E%20%3Crect%20width=%22800%22%20height=%22380%22%20fill=%22url%28%23bgw%29%22/%3E%20%3Crect%20x=%2230%22%20y=%2222%22%20width=%22740%22%20height=%2250%22%20rx=%2212%22%20fill=%22rgba%28255,255,255,0.1%29%22/%3E%20%3Ctext%20x=%2252%22%20y=%2253%22%20fill=%22%23fde047%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2220%22%20font-weight=%22900%22%3EWHEAT%2021-DAY%20CRI%20%2B%20ZINC-PHOSPHORUS%20SEPARATION%20PROTOCOL%3C/text%3E%20%3Crect%20x=%2230%22%20y=%2290%22%20width=%22356%22%20height=%22264%22%20rx=%2215%22%20fill=%22rgba%28239,68,68,0.16%29%22%20stroke=%22%23f87171%22/%3E%20%3Ctext%20x=%2252%22%20y=%22126%22%20fill=%22%23fca5a5%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2217%22%20font-weight=%22900%22%3E%E2%9C%95%20AVOID:%20DAP%20%2B%20ZINC%20MIX%3C/text%3E%20%3Ctext%20x=%2252%22%20y=%22164%22%20fill=%22%23e2e8f0%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2215.5%22%3E%E2%80%A2%20Forms%20insoluble%20Zinc%20Phosphate%3C/text%3E%20%3Ctext%20x=%2252%22%20y=%22196%22%20fill=%22%23e2e8f0%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2215.5%22%3E%E2%80%A2%20Locks%20P%20%26amp;%20Zn%20away%20from%20roots%3C/text%3E%20%3Ctext%20x=%2252%22%20y=%22228%22%20fill=%22%23e2e8f0%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2215.5%22%3E%E2%80%A2%20Pale%20yellow%20tillers%20at%2025%E2%80%9330d%3C/text%3E%20%3Crect%20x=%22414%22%20y=%2290%22%20width=%22356%22%20height=%22264%22%20rx=%2215%22%20fill=%22rgba%2816,185,129,0.2%29%22%20stroke=%22%2334d399%22%20stroke-width=%222%22/%3E%20%3Ctext%20x=%22436%22%20y=%22126%22%20fill=%22%236ee7b7%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2217%22%20font-weight=%22900%22%3E%E2%9C%93%20PROVEN:%2021d%20CRI%20%2B%205d%20GAP%3C/text%3E%20%3Ctext%20x=%22436%22%20y=%22164%22%20fill=%22%23ffffff%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2215.5%22%3E%E2%80%A2%20Basal:%2050%20kg%20DAP%20%2B%2025%20kg%20MOP/ac%3C/text%3E%20%3Ctext%20x=%22436%22%20y=%22196%22%20fill=%22%23ffffff%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2215.5%22%3E%E2%80%A2%2021d%20CRI%20Water%20%2B%2045%20kg%20Urea%3C/text%3E%20%3Ctext%20x=%22436%22%20y=%22228%22%20fill=%22%23ffffff%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2215.5%22%3E%E2%80%A2%20EDTA%20Zn%2012%25%20%40%200.5g/L%20foliar%3C/text%3E%20%3Crect%20x=%22436%22%20y=%22294%22%20width=%22312%22%20height=%2240%22%20rx=%2210%22%20fill=%22%2310b981%22/%3E%20%3Ctext%20x=%22592%22%20y=%22320%22%20text-anchor=%22middle%22%20fill=%22%23042f1e%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2216.5%22%20font-weight=%22900%22%3E%2B3.2%20to%204.0%20Q/Acre%20Extra%20Yield%3C/text%3E%20%3C/svg%3E", "mediaThumb": "data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%22800%22%20height=%22380%22%20viewBox=%220%200%20800%20380%22%3E%20%3Cdefs%3E%3ClinearGradient%20id=%22bgw%22%20x1=%220%22%20y1=%220%22%20x2=%221%22%20y2=%221%22%3E%3Cstop%20offset=%220%25%22%20stop-color=%22%230f172a%22/%3E%3Cstop%20offset=%22100%25%22%20stop-color=%22%231e3a8a%22/%3E%3C/linearGradient%3E%3C/defs%3E%20%3Crect%20width=%22800%22%20height=%22380%22%20fill=%22url%28%23bgw%29%22/%3E%20%3Crect%20x=%2230%22%20y=%2222%22%20width=%22740%22%20height=%2250%22%20rx=%2212%22%20fill=%22rgba%28255,255,255,0.1%29%22/%3E%20%3Ctext%20x=%2252%22%20y=%2253%22%20fill=%22%23fde047%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2220%22%20font-weight=%22900%22%3EWHEAT%2021-DAY%20CRI%20%2B%20ZINC-PHOSPHORUS%20SEPARATION%20PROTOCOL%3C/text%3E%20%3Crect%20x=%2230%22%20y=%2290%22%20width=%22356%22%20height=%22264%22%20rx=%2215%22%20fill=%22rgba%28239,68,68,0.16%29%22%20stroke=%22%23f87171%22/%3E%20%3Ctext%20x=%2252%22%20y=%22126%22%20fill=%22%23fca5a5%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2217%22%20font-weight=%22900%22%3E%E2%9C%95%20AVOID:%20DAP%20%2B%20ZINC%20MIX%3C/text%3E%20%3Ctext%20x=%2252%22%20y=%22164%22%20fill=%22%23e2e8f0%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2215.5%22%3E%E2%80%A2%20Forms%20insoluble%20Zinc%20Phosphate%3C/text%3E%20%3Ctext%20x=%2252%22%20y=%22196%22%20fill=%22%23e2e8f0%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2215.5%22%3E%E2%80%A2%20Locks%20P%20%26amp;%20Zn%20away%20from%20roots%3C/text%3E%20%3Ctext%20x=%2252%22%20y=%22228%22%20fill=%22%23e2e8f0%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2215.5%22%3E%E2%80%A2%20Pale%20yellow%20tillers%20at%2025%E2%80%9330d%3C/text%3E%20%3Crect%20x=%22414%22%20y=%2290%22%20width=%22356%22%20height=%22264%22%20rx=%2215%22%20fill=%22rgba%2816,185,129,0.2%29%22%20stroke=%22%2334d399%22%20stroke-width=%222%22/%3E%20%3Ctext%20x=%22436%22%20y=%22126%22%20fill=%22%236ee7b7%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2217%22%20font-weight=%22900%22%3E%E2%9C%93%20PROVEN:%2021d%20CRI%20%2B%205d%20GAP%3C/text%3E%20%3Ctext%20x=%22436%22%20y=%22164%22%20fill=%22%23ffffff%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2215.5%22%3E%E2%80%A2%20Basal:%2050%20kg%20DAP%20%2B%2025%20kg%20MOP/ac%3C/text%3E%20%3Ctext%20x=%22436%22%20y=%22196%22%20fill=%22%23ffffff%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2215.5%22%3E%E2%80%A2%2021d%20CRI%20Water%20%2B%2045%20kg%20Urea%3C/text%3E%20%3Ctext%20x=%22436%22%20y=%22228%22%20fill=%22%23ffffff%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2215.5%22%3E%E2%80%A2%20EDTA%20Zn%2012%25%20%40%200.5g/L%20foliar%3C/text%3E%20%3Crect%20x=%22436%22%20y=%22294%22%20width=%22312%22%20height=%2240%22%20rx=%2210%22%20fill=%22%2310b981%22/%3E%20%3Ctext%20x=%22592%22%20y=%22320%22%20text-anchor=%22middle%22%20fill=%22%23042f1e%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2216.5%22%20font-weight=%22900%22%3E%2B3.2%20to%204.0%20Q/Acre%20Extra%20Yield%3C/text%3E%20%3C/svg%3E", "videoSec": 0, "reactions": {"heart": 164, "field": 58, "fire": 42, "clap": 31}, "impressions": 2480, "likes": 164, "reposts": 38, "commentsCount": 2, "pins": 72, "shares": 49, "comments": [{"id": "vsc_s1", "postId": "vs_seed_expert_cri", "createdAt": "2026-12-20 08:05:00", "parentId": "", "uid": "vsu_farmer_rameshwar", "authorName": "Rameshwar Meena", "role": "farmer", "position": "Wheat & Mustard Grower • 14 Bigha, Dausa", "authorAvatar": "data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%22160%22%20height=%22160%22%20viewBox=%220%200%20160%20160%22%3E%20%3Cdefs%3E%3ClinearGradient%20id=%22g%22%20x1=%220%22%20y1=%220%22%20x2=%221%22%20y2=%221%22%3E%3Cstop%20offset=%220%25%22%20stop-color=%22%23064e3b%22/%3E%3Cstop%20offset=%22100%25%22%20stop-color=%22%2310b981%22/%3E%3C/linearGradient%3E%3C/defs%3E%20%3Crect%20width=%22160%22%20height=%22160%22%20rx=%2280%22%20fill=%22url%28%23g%29%22/%3E%20%3Ccircle%20cx=%2280%22%20cy=%2258%22%20r=%2226%22%20fill=%22%23eab676%22/%3E%20%3Cpath%20d=%22M54%2054%20C54%2031%20106%2031%20106%2054%20C101%2044%2092%2041%2080%2041%20C68%2041%2059%2044%2054%2054%20Z%22%20fill=%22%231e293b%22/%3E%20%3Cpath%20d=%22M28%20152%20C33%20108%2055%2095%2080%2095%20C105%2095%20127%20108%20132%20152%20Z%22%20fill=%22%23d97706%22/%3E%20%3Ctext%20x=%2280%22%20y=%22136%22%20text-anchor=%22middle%22%20fill=%22%23ffffff%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2221%22%20font-weight=%22800%22%3ERM%3C/text%3E%20%3C/svg%3E", "verified": false, "text": {"en": "Separated DAP and EDTA Zinc spray in Raj-4079 last Rabi—counted 12 productive tillers/hill instead of 7. Safe to co-spray 19:19:19 with EDTA Zinc?", "hi": "पिछली रबी में राज-4079 गेहूं में DAP और EDTA जिंक अलग रखने से प्रति पौधा 7 के बजाय 12 कल्ले मिले। क्या EDTA जिंक के साथ 19:19:19 मिला सकते हैं?"}, "likes": 19, "isSolution": false, "username": "rameshwar.dausa"}, {"id": "vsc_s2", "postId": "vs_seed_expert_cri", "createdAt": "2026-12-20 08:18:00", "parentId": "vsc_s1", "uid": "vsu_expert_arvind", "authorName": "Dr. Arvind Shekhawat", "role": "expert", "position": "Senior Agronomist • Soil & Wheat Productivity, Jaipur", "authorAvatar": "data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%22160%22%20height=%22160%22%20viewBox=%220%200%20160%20160%22%3E%20%3Cdefs%3E%3ClinearGradient%20id=%22g%22%20x1=%220%22%20y1=%220%22%20x2=%221%22%20y2=%221%22%3E%3Cstop%20offset=%220%25%22%20stop-color=%22%231e3a8a%22/%3E%3Cstop%20offset=%22100%25%22%20stop-color=%22%232563eb%22/%3E%3C/linearGradient%3E%3C/defs%3E%20%3Crect%20width=%22160%22%20height=%22160%22%20rx=%2280%22%20fill=%22url%28%23g%29%22/%3E%20%3Ccircle%20cx=%2280%22%20cy=%2258%22%20r=%2226%22%20fill=%22%23e2ab79%22/%3E%20%3Cpath%20d=%22M54%2054%20C54%2031%20106%2031%20106%2054%20C101%2044%2092%2041%2080%2041%20C68%2041%2059%2044%2054%2054%20Z%22%20fill=%22%231e293b%22/%3E%20%3Cpath%20d=%22M28%20152%20C33%20108%2055%2095%2080%2095%20C105%2095%20127%20108%20132%20152%20Z%22%20fill=%22%23047857%22/%3E%20%3Ctext%20x=%2280%22%20y=%22136%22%20text-anchor=%22middle%22%20fill=%22%23ffffff%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2221%22%20font-weight=%22800%22%3EAS%3C/text%3E%20%3C/svg%3E", "verified": true, "text": {"en": "@rameshwar.dausa Yes—Chelated EDTA Zinc (0.5 g/L) is compatible with water-soluble 19:19:19 (5 g/L) if dissolved separately before adding to the spray tank.", "hi": "@rameshwar.dausa जी हां—चिलेटेड EDTA जिंक (0.5 ग्राम/लीटर) को घुलनशील 19:19:19 (5 ग्राम/लीटर) के साथ अलग-अलग घोलकर सुरक्षित स्प्रे कर सकते हैं।"}, "likes": 34, "isSolution": true, "username": "arvind.agronomy"}], "username": "arvind.agronomy"}, {"id": "vs_seed_video_tomato", "createdAt": "2026-12-20 08:45:00", "uid": "vsu_user_vikram", "authorName": "Vikramaditya Singh", "role": "user", "position": "Founder • Marudhar Drip & Protected Horti Farm, Chomu", "authorAvatar": "data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%22160%22%20height=%22160%22%20viewBox=%220%200%20160%20160%22%3E%20%3Cdefs%3E%3ClinearGradient%20id=%22g%22%20x1=%220%22%20y1=%220%22%20x2=%221%22%20y2=%221%22%3E%3Cstop%20offset=%220%25%22%20stop-color=%22%23134e4a%22/%3E%3Cstop%20offset=%22100%25%22%20stop-color=%22%2314b8a6%22/%3E%3C/linearGradient%3E%3C/defs%3E%20%3Crect%20width=%22160%22%20height=%22160%22%20rx=%2280%22%20fill=%22url%28%23g%29%22/%3E%20%3Ccircle%20cx=%2280%22%20cy=%2258%22%20r=%2226%22%20fill=%22%23e5b887%22/%3E%20%3Cpath%20d=%22M54%2054%20C54%2031%20106%2031%20106%2054%20C101%2044%2092%2041%2080%2041%20C68%2041%2059%2044%2054%2054%20Z%22%20fill=%22%230f172a%22/%3E%20%3Cpath%20d=%22M28%20152%20C33%20108%2055%2095%2080%2095%20C105%2095%20127%20108%20132%20152%20Z%22%20fill=%22%231e40af%22/%3E%20%3Ctext%20x=%2280%22%20y=%22136%22%20text-anchor=%22middle%22%20fill=%22%23ffffff%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2221%22%20font-weight=%22800%22%3EVS%3C/text%3E%20%3C/svg%3E", "verified": true, "socials": {"linkedin": "https://www.linkedin.com/", "youtube": "https://www.youtube.com/", "social": "https://www.instagram.com/"}, "location": "Chomu, Jaipur", "topic": "tech", "cropTag": "tomato", "intent": "trial", "globalPinned": false, "text": {"en": "10-sec field clip from our staked Tomato block (Day 42): 1.2 bar drip lateral pressure + 24 staggered yellow/blue sticky traps per acre (15 cm above canopy) cut whitefly & thrips sprays from 6 rounds down to 2, saving ₹3,400/acre. #10sFieldClip #TomatoIPM", "hi": "हमारे बांस-बंधाई टमाटर प्लॉट (42 दिन) का 10-सेकंड वीडियो: 1.2 बार ड्रिप प्रेशर और फसल से 15 सेमी ऊपर 24 पीले/नीले स्टिकी ट्रैप प्रति एकड़ लगाने से सफेद मक्खी व थ्रिप्स स्प्रे 6 से घटकर 2 रह गए—₹3,400/एकड़ की सीधी बचत! #10sFieldClip"}, "mediaType": "video", "mediaUrl": "canvas_reel://tomato_drip", "mediaThumb": "", "videoSec": 10.0, "reelCaption": {"en": "Live 10s Telemetry: 1.2 bar Drip Venturi + 24 Sticky Traps/Acre", "hi": "10s फील्ड रील: 1.2 बार ड्रिप वेंचुरी + 24 स्टिकी ट्रैप/एकड़"}, "reactions": {"heart": 129, "field": 44, "fire": 51, "clap": 19}, "impressions": 1845, "likes": 129, "reposts": 27, "commentsCount": 2, "pins": 46, "shares": 33, "comments": [{"id": "vsc_s3", "postId": "vs_seed_video_tomato", "createdAt": "2026-12-20 09:02:00", "parentId": "", "uid": "vsu_student_priya", "authorName": "Priya Choudhary", "role": "student", "position": "Final Year B.Sc. (Hons) Agri • SKNAU Jobner", "authorAvatar": "data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%22160%22%20height=%22160%22%20viewBox=%220%200%20160%20160%22%3E%20%3Cdefs%3E%3ClinearGradient%20id=%22g%22%20x1=%220%22%20y1=%220%22%20x2=%221%22%20y2=%221%22%3E%3Cstop%20offset=%220%25%22%20stop-color=%22%23312e81%22/%3E%3Cstop%20offset=%22100%25%22%20stop-color=%22%236366f1%22/%3E%3C/linearGradient%3E%3C/defs%3E%20%3Crect%20width=%22160%22%20height=%22160%22%20rx=%2280%22%20fill=%22url%28%23g%29%22/%3E%20%3Ccircle%20cx=%2280%22%20cy=%2258%22%20r=%2226%22%20fill=%22%23f1c27d%22/%3E%20%3Cpath%20d=%22M54%2054%20C54%2031%20106%2031%20106%2054%20C101%2044%2092%2041%2080%2041%20C68%2041%2059%2044%2054%2054%20Z%22%20fill=%22%231e293b%22/%3E%20%3Cpath%20d=%22M28%20152%20C33%20108%2055%2095%2080%2095%20C105%2095%20127%20108%20132%20152%20Z%22%20fill=%22%230284c7%22/%3E%20%3Ctext%20x=%2280%22%20y=%22136%22%20text-anchor=%22middle%22%20fill=%22%23ffffff%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2221%22%20font-weight=%22800%22%3EPC%3C/text%3E%20%3C/svg%3E", "verified": false, "text": {"en": "Super clean setup! What yellow-to-blue trap ratio worked best against early thrips & whitefly?", "hi": "शानदार मॉडल! सफेद मक्खी और थ्रिप्स दोनों को रोकने के लिए पीले व नीले ट्रैप का क्या अनुपात रखा?"}, "likes": 14, "isSolution": false, "username": "priya.agri"}, {"id": "vsc_s4", "postId": "vs_seed_video_tomato", "createdAt": "2026-12-20 09:14:00", "parentId": "vsc_s3", "uid": "vsu_user_vikram", "authorName": "Vikramaditya Singh", "role": "user", "position": "Founder • Marudhar Drip & Protected Horti Farm, Chomu", "authorAvatar": "data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%22160%22%20height=%22160%22%20viewBox=%220%200%20160%20160%22%3E%20%3Cdefs%3E%3ClinearGradient%20id=%22g%22%20x1=%220%22%20y1=%220%22%20x2=%221%22%20y2=%221%22%3E%3Cstop%20offset=%220%25%22%20stop-color=%22%23134e4a%22/%3E%3Cstop%20offset=%22100%25%22%20stop-color=%22%2314b8a6%22/%3E%3C/linearGradient%3E%3C/defs%3E%20%3Crect%20width=%22160%22%20height=%22160%22%20rx=%2280%22%20fill=%22url%28%23g%29%22/%3E%20%3Ccircle%20cx=%2280%22%20cy=%2258%22%20r=%2226%22%20fill=%22%23e5b887%22/%3E%20%3Cpath%20d=%22M54%2054%20C54%2031%20106%2031%20106%2054%20C101%2044%2092%2041%2080%2041%20C68%2041%2059%2044%2054%2054%20Z%22%20fill=%22%230f172a%22/%3E%20%3Cpath%20d=%22M28%20152%20C33%20108%2055%2095%2080%2095%20C105%2095%20127%20108%20132%20152%20Z%22%20fill=%22%231e40af%22/%3E%20%3Ctext%20x=%2280%22%20y=%22136%22%20text-anchor=%22middle%22%20fill=%22%23ffffff%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2221%22%20font-weight=%22800%22%3EVS%3C/text%3E%20%3C/svg%3E", "verified": true, "text": {"en": "@priya.agri 16 Yellow + 8 Blue traps per acre (2:1 ratio), placing 4 extra yellow traps on the windward border rows!", "hi": "@priya.agri प्रति एकड़ 16 पीले + 8 नीले ट्रैप (2:1 अनुपात), जिसमें हवा वाली बाहरी मेड़ पर 4 अतिरिक्त पीले ट्रैप लगाए हैं!"}, "likes": 22, "isSolution": true, "username": "vikram.horti"}], "username": "vikram.horti"}, {"id": "vs_seed_poll_kavita", "createdAt": "2026-12-20 09:22:00", "uid": "vsu_expert_kavita", "authorName": "Dr. Kavita Rathore", "role": "expert", "position": "Plant Pathologist • Oilseeds & Rabi Frost Protection", "authorAvatar": "data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%22160%22%20height=%22160%22%20viewBox=%220%200%20160%20160%22%3E%20%3Cdefs%3E%3ClinearGradient%20id=%22g%22%20x1=%220%22%20y1=%220%22%20x2=%221%22%20y2=%221%22%3E%3Cstop%20offset=%220%25%22%20stop-color=%22%230c4a6e%22/%3E%3Cstop%20offset=%22100%25%22%20stop-color=%22%230284c7%22/%3E%3C/linearGradient%3E%3C/defs%3E%20%3Crect%20width=%22160%22%20height=%22160%22%20rx=%2280%22%20fill=%22url%28%23g%29%22/%3E%20%3Ccircle%20cx=%2280%22%20cy=%2258%22%20r=%2226%22%20fill=%22%23f3c69f%22/%3E%20%3Cpath%20d=%22M54%2054%20C54%2031%20106%2031%20106%2054%20C101%2044%2092%2041%2080%2041%20C68%2041%2059%2044%2054%2054%20Z%22%20fill=%22%230f172a%22/%3E%20%3Cpath%20d=%22M28%20152%20C33%20108%2055%2095%2080%2095%20C105%2095%20127%20108%20132%20152%20Z%22%20fill=%22%230f766e%22/%3E%20%3Ctext%20x=%2280%22%20y=%22136%22%20text-anchor=%22middle%22%20fill=%22%23ffffff%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2221%22%20font-weight=%22800%22%3EKR%3C/text%3E%20%3C/svg%3E", "verified": true, "socials": {"linkedin": "https://www.linkedin.com/"}, "location": "Bharatpur, RJ", "topic": "yield", "cropTag": "mustard", "intent": "trial", "globalPinned": false, "text": {"en": "Live Rabi Field Poll across Rajasthan, MP & UP belts: With night lows touching 4–6°C at pod-filling stage in Mustard, which foliar shield gave your plot the best frost tolerance + grain weight? Tap to vote & compare live district results 👇 #MustardPoll #FrostShield", "hi": "लाइव रबी फील्ड पोल (राजस्थान, मप्र व यूपी): सरसों में फली बनते समय रात का तापमान 4–6°C जाने पर किस पर्णीय स्प्रे से आपको पाले से सबसे बेहतर सुरक्षा और दाने का वजन मिला? नीचे वोट करें और लाइव परिणाम देखें 👇 #MustardPoll"}, "mediaType": "none", "mediaUrl": "", "videoSec": 0, "poll": {"q": {"en": "Best 45–60 DAS Mustard Frost & Pod-Fill Foliar Protocol?", "hi": "45–60 दिन की सरसों में पाला सुरक्षा व फली भराव हेतु सर्वश्रेष्ठ स्प्रे?"}, "opts": [{"en": "Wettable Sulphur 80% WP (2.5 g/L) + Light Border Water", "hi": "घुलनशील सल्फर 80% WP (2.5 g/L) + हल्की सिंचाई", "votes": 148}, {"en": "NPK 00:52:34 (5 g/L) + Boron 20% (1 g/L)", "hi": "NPK 00:52:34 (5 g/L) + बोरॉन 20% (1 g/L)", "votes": 112}, {"en": "Thiourea (0.5 g/L) Rescue Foliar Spray", "hi": "थायोयूरिया (0.5 g/L) पाला सुरक्षा स्प्रे", "votes": 54}, {"en": "Evening Smoke / Irrigation Only (No Foliar)", "hi": "केवल शाम की सिंचाई (बिना स्प्रे)", "votes": 29}], "note": {"en": "ICAR-DRMR Benchmark: Afternoon Sulphur 80% WP (2.5 g/L) + light irrigation raises canopy temp by ~1.5°C and boosts oil content by 1.5–2%.", "hi": "ICAR-DRMR मानक: दोपहर में सल्फर 80% WP (2.5 g/L) + हल्की सिंचाई फसल का तापमान ~1.5°C बनाए रखती है और तेल प्रतिशत 1.5–2% बढ़ाती है।"}}, "reactions": {"heart": 118, "field": 64, "fire": 29, "clap": 37}, "impressions": 2110, "likes": 118, "reposts": 31, "commentsCount": 1, "pins": 58, "shares": 41, "comments": [{"id": "vsc_p1", "postId": "vs_seed_poll_kavita", "createdAt": "2026-12-20 09:34:00", "parentId": "", "uid": "vsu_farmer_rameshwar", "authorName": "Rameshwar Meena", "role": "farmer", "position": "Progressive Mustard & Wheat Grower • 14 Bigha, Dausa", "authorAvatar": "data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%22160%22%20height=%22160%22%20viewBox=%220%200%20160%20160%22%3E%20%3Cdefs%3E%3ClinearGradient%20id=%22g%22%20x1=%220%22%20y1=%220%22%20x2=%221%22%20y2=%221%22%3E%3Cstop%20offset=%220%25%22%20stop-color=%22%23064e3b%22/%3E%3Cstop%20offset=%22100%25%22%20stop-color=%22%2310b981%22/%3E%3C/linearGradient%3E%3C/defs%3E%20%3Crect%20width=%22160%22%20height=%22160%22%20rx=%2280%22%20fill=%22url%28%23g%29%22/%3E%20%3Ccircle%20cx=%2280%22%20cy=%2258%22%20r=%2226%22%20fill=%22%23eab676%22/%3E%20%3Cpath%20d=%22M54%2054%20C54%2031%20106%2031%20106%2054%20C101%2044%2092%2041%2080%2041%20C68%2041%2059%2044%2054%2054%20Z%22%20fill=%22%231e293b%22/%3E%20%3Cpath%20d=%22M28%20152%20C33%20108%2055%2095%2080%2095%20C105%2095%20127%20108%20132%20152%20Z%22%20fill=%22%23d97706%22/%3E%20%3Ctext%20x=%2280%22%20y=%22136%22%20text-anchor=%22middle%22%20fill=%22%23ffffff%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2221%22%20font-weight=%22800%22%3ERM%3C/text%3E%20%3C/svg%3E", "verified": false, "text": {"en": "Voted Sulphur 80% WP + light border irrigation! Saved our 45S46 plot during January cold wave in Lalsot without any flower drop.", "hi": "सल्फर 80% WP + हल्की सिंचाई को वोट दिया! लालसोट में पिछली शीतलहर के दौरान हमारी 45S46 सरसों में फूल झड़ने से पूरा बचाव हुआ था।"}, "likes": 24, "isSolution": true, "username": "rameshwar.dausa"}], "username": "kavita.crops"}, {"id": "vs_seed_farmer_mustard", "createdAt": "2026-12-20 09:10:00", "uid": "vsu_farmer_rameshwar", "authorName": "Rameshwar Meena", "role": "farmer", "position": "Progressive Mustard & Wheat Grower • 14 Bigha, Dausa", "authorAvatar": "data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%22160%22%20height=%22160%22%20viewBox=%220%200%20160%20160%22%3E%20%3Cdefs%3E%3ClinearGradient%20id=%22g%22%20x1=%220%22%20y1=%220%22%20x2=%221%22%20y2=%221%22%3E%3Cstop%20offset=%220%25%22%20stop-color=%22%23064e3b%22/%3E%3Cstop%20offset=%22100%25%22%20stop-color=%22%2310b981%22/%3E%3C/linearGradient%3E%3C/defs%3E%20%3Crect%20width=%22160%22%20height=%22160%22%20rx=%2280%22%20fill=%22url%28%23g%29%22/%3E%20%3Ccircle%20cx=%2280%22%20cy=%2258%22%20r=%2226%22%20fill=%22%23eab676%22/%3E%20%3Cpath%20d=%22M54%2054%20C54%2031%20106%2031%20106%2054%20C101%2044%2092%2041%2080%2041%20C68%2041%2059%2044%2054%2054%20Z%22%20fill=%22%231e293b%22/%3E%20%3Cpath%20d=%22M28%20152%20C33%20108%2055%2095%2080%2095%20C105%2095%20127%20108%20132%20152%20Z%22%20fill=%22%23d97706%22/%3E%20%3Ctext%20x=%2280%22%20y=%22136%22%20text-anchor=%22middle%22%20fill=%22%23ffffff%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2221%22%20font-weight=%22800%22%3ERM%3C/text%3E%20%3C/svg%3E", "verified": false, "socials": {}, "location": "Lalsot, Dausa", "topic": "yield", "cropTag": "mustard", "intent": "advice", "globalPinned": false, "text": {"en": "Side-by-side trial on my 45S46 Mustard field at 52 days: Foliar NPK 00:52:34 (1 kg/acre) + Boron 20% (150 g/acre) pushed primary branching from 6 to 11 shoots per plant! Should I keep a 7-day gap before spraying Sulphur 80% WP? #Mustard45S46 #DausaFarming", "hi": "मेरी 52 दिन की 45S46 सरसों में सीधा तुलनात्मक परिणाम: NPK 00:52:34 (1 किग्रा/एकड़) + बोरॉन 20% (150 ग्राम/एकड़) स्प्रे से प्रति पौधा शाखाएं 6 से बढ़कर 11 हो गईं! क्या सल्फर 80% WP स्प्रे से पहले 7 दिन का अंतर रखें? #Mustard45S46"}, "mediaType": "image", "mediaUrl": "data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%22800%22%20height=%22400%22%20viewBox=%220%200%20800%20400%22%3E%20%3Cdefs%3E%3ClinearGradient%20id=%22sky%22%20x1=%220%22%20y1=%220%22%20x2=%220%22%20y2=%221%22%3E%3Cstop%20offset=%220%25%22%20stop-color=%22%23064e3b%22/%3E%3Cstop%20offset=%22100%25%22%20stop-color=%22%23065f46%22/%3E%3C/linearGradient%3E%3C/defs%3E%20%3Crect%20width=%22800%22%20height=%22400%22%20fill=%22url%28%23sky%29%22/%3E%20%3Crect%20x=%2226%22%20y=%2220%22%20width=%22358%22%20height=%22360%22%20rx=%2216%22%20fill=%22rgba%280,0,0,0.28%29%22%20stroke=%22rgba%28255,255,255,0.18%29%22/%3E%20%3Crect%20x=%22416%22%20y=%2220%22%20width=%22358%22%20height=%22360%22%20rx=%2216%22%20fill=%22rgba%2816,185,129,0.18%29%22%20stroke=%22%23fde047%22%20stroke-width=%222%22/%3E%20%3Ctext%20x=%2250%22%20y=%2254%22%20fill=%22%23cbd5e1%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2216%22%20font-weight=%22800%22%3EPLOT%20A%20%E2%80%A2%20UREA%20BROADCAST%20ONLY%3C/text%3E%20%3Ctext%20x=%22440%22%20y=%2254%22%20fill=%22%23fde047%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2216%22%20font-weight=%22900%22%3EPLOT%20B%20%E2%80%A2%20FOLIAR%2000:52:34%20%2B%20BORON%3C/text%3E%20%3Cpath%20d=%22M205%20322%20L205%20148%20M205%20236%20L154%20190%20M205%20216%20L254%20176%20M205%20264%20L164%20226%22%20stroke=%22%2386efac%22%20stroke-width=%227%22%20stroke-linecap=%22round%22/%3E%20%3Cg%20fill=%22%23facc15%22%3E%3Ccircle%20cx=%22205%22%20cy=%22140%22%20r=%2213%22/%3E%3Ccircle%20cx=%22152%22%20cy=%22184%22%20r=%2211%22/%3E%3Ccircle%20cx=%22256%22%20cy=%22170%22%20r=%2211%22/%3E%3Ccircle%20cx=%22162%22%20cy=%22220%22%20r=%229%22/%3E%3C/g%3E%20%3Cpath%20d=%22M595%20322%20L595%20112%20M595%20270%20L516%20206%20M595%20266%20L672%20204%20M595%20228%20L522%20162%20M595%20224%20L668%20160%20M595%20182%20L546%20128%20M595%20180%20L646%20126%22%20stroke=%22%234ade80%22%20stroke-width=%228%22%20stroke-linecap=%22round%22/%3E%20%3Cg%20fill=%22%23fde047%22%3E%3Ccircle%20cx=%22595%22%20cy=%22102%22%20r=%2217%22/%3E%3Ccircle%20cx=%22512%22%20cy=%22200%22%20r=%2214%22/%3E%3Ccircle%20cx=%22676%22%20cy=%22198%22%20r=%2214%22/%3E%3Ccircle%20cx=%22518%22%20cy=%22154%22%20r=%2215%22/%3E%3Ccircle%20cx=%22672%22%20cy=%22152%22%20r=%2215%22/%3E%3Ccircle%20cx=%22542%22%20cy=%22120%22%20r=%2214%22/%3E%3Ccircle%20cx=%22648%22%20cy=%22118%22%20r=%2214%22/%3E%3C/g%3E%20%3Crect%20x=%2250%22%20y=%22332%22%20width=%22310%22%20height=%2234%22%20rx=%229%22%20fill=%22rgba%280,0,0,0.45%29%22/%3E%20%3Ctext%20x=%22205%22%20y=%22354%22%20text-anchor=%22middle%22%20fill=%22%23e2e8f0%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2215%22%20font-weight=%22800%22%3E6%20Branches%20%E2%80%A2%2038%20Pods/Shoot%3C/text%3E%20%3Crect%20x=%22440%22%20y=%22332%22%20width=%22310%22%20height=%2234%22%20rx=%229%22%20fill=%22%23fde047%22/%3E%20%3Ctext%20x=%22595%22%20y=%22354%22%20text-anchor=%22middle%22%20fill=%22%23451a03%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2215%22%20font-weight=%22900%22%3E11%20Branches%20%E2%80%A2%2064%20Pods/Shoot%20%E2%9C%93%3C/text%3E%20%3C/svg%3E", "mediaThumb": "data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%22800%22%20height=%22400%22%20viewBox=%220%200%20800%20400%22%3E%20%3Cdefs%3E%3ClinearGradient%20id=%22sky%22%20x1=%220%22%20y1=%220%22%20x2=%220%22%20y2=%221%22%3E%3Cstop%20offset=%220%25%22%20stop-color=%22%23064e3b%22/%3E%3Cstop%20offset=%22100%25%22%20stop-color=%22%23065f46%22/%3E%3C/linearGradient%3E%3C/defs%3E%20%3Crect%20width=%22800%22%20height=%22400%22%20fill=%22url%28%23sky%29%22/%3E%20%3Crect%20x=%2226%22%20y=%2220%22%20width=%22358%22%20height=%22360%22%20rx=%2216%22%20fill=%22rgba%280,0,0,0.28%29%22%20stroke=%22rgba%28255,255,255,0.18%29%22/%3E%20%3Crect%20x=%22416%22%20y=%2220%22%20width=%22358%22%20height=%22360%22%20rx=%2216%22%20fill=%22rgba%2816,185,129,0.18%29%22%20stroke=%22%23fde047%22%20stroke-width=%222%22/%3E%20%3Ctext%20x=%2250%22%20y=%2254%22%20fill=%22%23cbd5e1%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2216%22%20font-weight=%22800%22%3EPLOT%20A%20%E2%80%A2%20UREA%20BROADCAST%20ONLY%3C/text%3E%20%3Ctext%20x=%22440%22%20y=%2254%22%20fill=%22%23fde047%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2216%22%20font-weight=%22900%22%3EPLOT%20B%20%E2%80%A2%20FOLIAR%2000:52:34%20%2B%20BORON%3C/text%3E%20%3Cpath%20d=%22M205%20322%20L205%20148%20M205%20236%20L154%20190%20M205%20216%20L254%20176%20M205%20264%20L164%20226%22%20stroke=%22%2386efac%22%20stroke-width=%227%22%20stroke-linecap=%22round%22/%3E%20%3Cg%20fill=%22%23facc15%22%3E%3Ccircle%20cx=%22205%22%20cy=%22140%22%20r=%2213%22/%3E%3Ccircle%20cx=%22152%22%20cy=%22184%22%20r=%2211%22/%3E%3Ccircle%20cx=%22256%22%20cy=%22170%22%20r=%2211%22/%3E%3Ccircle%20cx=%22162%22%20cy=%22220%22%20r=%229%22/%3E%3C/g%3E%20%3Cpath%20d=%22M595%20322%20L595%20112%20M595%20270%20L516%20206%20M595%20266%20L672%20204%20M595%20228%20L522%20162%20M595%20224%20L668%20160%20M595%20182%20L546%20128%20M595%20180%20L646%20126%22%20stroke=%22%234ade80%22%20stroke-width=%228%22%20stroke-linecap=%22round%22/%3E%20%3Cg%20fill=%22%23fde047%22%3E%3Ccircle%20cx=%22595%22%20cy=%22102%22%20r=%2217%22/%3E%3Ccircle%20cx=%22512%22%20cy=%22200%22%20r=%2214%22/%3E%3Ccircle%20cx=%22676%22%20cy=%22198%22%20r=%2214%22/%3E%3Ccircle%20cx=%22518%22%20cy=%22154%22%20r=%2215%22/%3E%3Ccircle%20cx=%22672%22%20cy=%22152%22%20r=%2215%22/%3E%3Ccircle%20cx=%22542%22%20cy=%22120%22%20r=%2214%22/%3E%3Ccircle%20cx=%22648%22%20cy=%22118%22%20r=%2214%22/%3E%3C/g%3E%20%3Crect%20x=%2250%22%20y=%22332%22%20width=%22310%22%20height=%2234%22%20rx=%229%22%20fill=%22rgba%280,0,0,0.45%29%22/%3E%20%3Ctext%20x=%22205%22%20y=%22354%22%20text-anchor=%22middle%22%20fill=%22%23e2e8f0%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2215%22%20font-weight=%22800%22%3E6%20Branches%20%E2%80%A2%2038%20Pods/Shoot%3C/text%3E%20%3Crect%20x=%22440%22%20y=%22332%22%20width=%22310%22%20height=%2234%22%20rx=%229%22%20fill=%22%23fde047%22/%3E%20%3Ctext%20x=%22595%22%20y=%22354%22%20text-anchor=%22middle%22%20fill=%22%23451a03%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2215%22%20font-weight=%22900%22%3E11%20Branches%20%E2%80%A2%2064%20Pods/Shoot%20%E2%9C%93%3C/text%3E%20%3C/svg%3E", "videoSec": 0, "reactions": {"heart": 94, "field": 39, "fire": 33, "clap": 16}, "impressions": 1390, "likes": 94, "reposts": 16, "commentsCount": 1, "pins": 31, "shares": 19, "comments": [{"id": "vsc_s5", "postId": "vs_seed_farmer_mustard", "createdAt": "2026-12-20 09:28:00", "parentId": "", "uid": "vsu_expert_kavita", "authorName": "Dr. Kavita Rathore", "role": "expert", "position": "Plant Pathologist • Oilseeds & Rabi Frost Protection", "authorAvatar": "data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%22160%22%20height=%22160%22%20viewBox=%220%200%20160%20160%22%3E%20%3Cdefs%3E%3ClinearGradient%20id=%22g%22%20x1=%220%22%20y1=%220%22%20x2=%221%22%20y2=%221%22%3E%3Cstop%20offset=%220%25%22%20stop-color=%22%230c4a6e%22/%3E%3Cstop%20offset=%22100%25%22%20stop-color=%22%230284c7%22/%3E%3C/linearGradient%3E%3C/defs%3E%20%3Crect%20width=%22160%22%20height=%22160%22%20rx=%2280%22%20fill=%22url%28%23g%29%22/%3E%20%3Ccircle%20cx=%2280%22%20cy=%2258%22%20r=%2226%22%20fill=%22%23f3c69f%22/%3E%20%3Cpath%20d=%22M54%2054%20C54%2031%20106%2031%20106%2054%20C101%2044%2092%2041%2080%2041%20C68%2041%2059%2044%2054%2054%20Z%22%20fill=%22%230f172a%22/%3E%20%3Cpath%20d=%22M28%20152%20C33%20108%2055%2095%2080%2095%20C105%2095%20127%20108%20132%20152%20Z%22%20fill=%22%230f766e%22/%3E%20%3Ctext%20x=%2280%22%20y=%22136%22%20text-anchor=%22middle%22%20fill=%22%23ffffff%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2221%22%20font-weight=%22800%22%3EKR%3C/text%3E%20%3C/svg%3E", "verified": true, "text": {"en": "Yes—keep a 6–7 day gap, then spray Wettable Sulphur 80% WP @ 2.5 g/L (400 g/acre in 160L water) between 12:30 PM and 3:30 PM.", "hi": "जी हां—6 से 7 दिन का अंतर रखें, फिर दोपहर 12:30 से 3:30 बजे के बीच घुलनशील सल्फर 80% WP @ 2.5 ग्राम/लीटर (400 ग्राम/एकड़) का स्प्रे करें।"}, "likes": 29, "isSolution": true, "username": "kavita.crops"}], "username": "rameshwar.dausa"}, {"id": "vs_seed_student_drone", "createdAt": "2026-12-20 09:35:00", "uid": "vsu_student_priya", "authorName": "Priya Choudhary", "role": "student", "position": "Final Year B.Sc. (Hons) Agri • SKNAU Jobner", "authorAvatar": "data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%22160%22%20height=%22160%22%20viewBox=%220%200%20160%20160%22%3E%20%3Cdefs%3E%3ClinearGradient%20id=%22g%22%20x1=%220%22%20y1=%220%22%20x2=%221%22%20y2=%221%22%3E%3Cstop%20offset=%220%25%22%20stop-color=%22%23312e81%22/%3E%3Cstop%20offset=%22100%25%22%20stop-color=%22%236366f1%22/%3E%3C/linearGradient%3E%3C/defs%3E%20%3Crect%20width=%22160%22%20height=%22160%22%20rx=%2280%22%20fill=%22url%28%23g%29%22/%3E%20%3Ccircle%20cx=%2280%22%20cy=%2258%22%20r=%2226%22%20fill=%22%23f1c27d%22/%3E%20%3Cpath%20d=%22M54%2054%20C54%2031%20106%2031%20106%2054%20C101%2044%2092%2041%2080%2041%20C68%2041%2059%2044%2054%2054%20Z%22%20fill=%22%231e293b%22/%3E%20%3Cpath%20d=%22M28%20152%20C33%20108%2055%2095%2080%2095%20C105%2095%20127%20108%20132%20152%20Z%22%20fill=%22%230284c7%22/%3E%20%3Ctext%20x=%2280%22%20y=%22136%22%20text-anchor=%22middle%22%20fill=%22%23ffffff%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2221%22%20font-weight=%22800%22%3EPC%3C/text%3E%20%3C/svg%3E", "verified": false, "socials": {"linkedin": "https://www.linkedin.com/"}, "location": "Jobner, Jaipur", "topic": "study", "cropTag": "gram", "intent": "trial", "globalPinned": false, "text": {"en": "9-sec clip from our campus agronomy trial on Chickpea (Gram): Anti-drift drone nozzles at 2.1m height delivered 42 droplets/cm² on lower leaves using 10L water/acre in 7.5 mins—zero pod trampling! Custom-hiring units at ₹400/acre break even in 2 seasons. #AgriStudent #KisanDrone", "hi": "चना फसल पर हमारे कॉलेज ट्रायल का 9-सेकंड क्लिप: 2.1 मीटर ऊंचाई से एंटी-ड्रिफ्ट ड्रोन नोजल द्वारा मात्र 10L पानी व 7.5 मिनट/एकड़ में 42 बूंदें/सेमी² कवरेज मिला—फसल कुचलने का नुकसान शून्य! ₹400/एकड़ किराए पर शानदार ग्रामीण उद्यम। #AgriStudent"}, "mediaType": "video", "mediaUrl": "canvas_reel://drone_gram", "mediaThumb": "", "videoSec": 9.0, "reelCaption": {"en": "9s Agronomy Trial: 2.1m Altitude • 42 Droplets/cm² • 10L/Acre", "hi": "9s ड्रोन ट्रायल: 2.1 मीटर ऊंचाई • 42 बूंदें/सेमी² • 10 लीटर/एकड़"}, "reactions": {"heart": 86, "field": 28, "fire": 35, "clap": 27}, "impressions": 1120, "likes": 86, "reposts": 21, "commentsCount": 0, "pins": 24, "shares": 17, "comments": [], "username": "priya.agri"}, {"id": "vs_seed_dealer_jeera", "createdAt": "2026-12-20 09:50:00", "uid": "vsu_dealer_mahaveer", "authorName": "Mahaveer Krishi Seva Kendra", "role": "dealer", "position": "Licensed Seed, Bio-Input & IPM Counter • Ramganjmandi, Kota", "authorAvatar": "data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%22160%22%20height=%22160%22%20viewBox=%220%200%20160%20160%22%3E%20%3Cdefs%3E%3ClinearGradient%20id=%22g%22%20x1=%220%22%20y1=%220%22%20x2=%221%22%20y2=%221%22%3E%3Cstop%20offset=%220%25%22%20stop-color=%22%2378350f%22/%3E%3Cstop%20offset=%22100%25%22%20stop-color=%22%23d97706%22/%3E%3C/linearGradient%3E%3C/defs%3E%20%3Crect%20width=%22160%22%20height=%22160%22%20rx=%2280%22%20fill=%22url%28%23g%29%22/%3E%20%3Ccircle%20cx=%2280%22%20cy=%2258%22%20r=%2226%22%20fill=%22%23e0ac69%22/%3E%20%3Cpath%20d=%22M54%2054%20C54%2031%20106%2031%20106%2054%20C101%2044%2092%2041%2080%2041%20C68%2041%2059%2044%2054%2054%20Z%22%20fill=%22%230f172a%22/%3E%20%3Cpath%20d=%22M28%20152%20C33%20108%2055%2095%2080%2095%20C105%2095%20127%20108%20132%20152%20Z%22%20fill=%22%23065f46%22/%3E%20%3Ctext%20x=%2280%22%20y=%22136%22%20text-anchor=%22middle%22%20fill=%22%23ffffff%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2221%22%20font-weight=%22800%22%3EMK%3C/text%3E%20%3C/svg%3E", "verified": true, "socials": {}, "location": "Kota, RJ", "topic": "pest", "cropTag": "coriander", "intent": "hack", "globalPinned": false, "text": {"en": "30-sec counter check saving Coriander & Jeera growers ₹750/acre: Split 1 drooping root collar lengthwise before buying blight fungicide. Brown inner ring = Fusarium Wilt (soil drench); clean white stem + dark tip spots after fog = Alternaria Blight (foliar spray). #KrishiKendra #IPM", "hi": "धनिया व जीरा किसानों के ₹750/एकड़ बचाने वाली 30-सेकंड जांच: झुलसा की दवा लेने से पहले मुरझाए पौधे की जड़ के पास तने को चीरकर देखें। अंदर भूरी धारी = उकठा/विल्ट (जड़ ड्रेंचिंग); सफेद तना + पत्तियों पर काले धब्बे = अल्टरनेरिया झुलसा (स्प्रे)। #KrishiKendra"}, "mediaType": "image", "mediaUrl": "data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%22800%22%20height=%22380%22%20viewBox=%220%200%20800%20380%22%3E%20%3Cdefs%3E%3ClinearGradient%20id=%22bgd%22%20x1=%220%22%20y1=%220%22%20x2=%221%22%20y2=%221%22%3E%3Cstop%20offset=%220%25%22%20stop-color=%22%23451a03%22/%3E%3Cstop%20offset=%22100%25%22%20stop-color=%22%2378350f%22/%3E%3C/linearGradient%3E%3C/defs%3E%20%3Crect%20width=%22800%22%20height=%22380%22%20fill=%22url%28%23bgd%29%22/%3E%20%3Ctext%20x=%2238%22%20y=%2250%22%20fill=%22%23fde68a%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2220%22%20font-weight=%22900%22%3EJEERA%20%26amp;%20CORIANDER:%20WILT%20vs%20BLIGHT%2030-SEC%20FIELD%20CHECK%3C/text%3E%20%3Crect%20x=%2236%22%20y=%2274%22%20width=%22352%22%20height=%22276%22%20rx=%2215%22%20fill=%22rgba%28255,255,255,0.09%29%22%20stroke=%22%23fbbf24%22/%3E%20%3Ctext%20x=%2258%22%20y=%22112%22%20fill=%22%23fcd34d%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2218%22%20font-weight=%22900%22%3E1.%20FUSARIUM%20WILT%20%28%E0%A4%89%E0%A4%95%E0%A4%A0%E0%A4%BE%20%E0%A4%B0%E0%A5%8B%E0%A4%97%29%3C/text%3E%20%3Ctext%20x=%2258%22%20y=%22150%22%20fill=%22%23fffbeb%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2215.5%22%3E%E2%80%A2%20Split%20stem:%20brown%20vascular%20ring%3C/text%3E%20%3Ctext%20x=%2258%22%20y=%22184%22%20fill=%22%23fffbeb%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2215.5%22%3E%E2%80%A2%20Whole%20plant%20droops%20green%3C/text%3E%20%3Ctext%20x=%2258%22%20y=%22222%22%20fill=%22%23fde047%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2215.5%22%20font-weight=%22700%22%3E%E2%86%92%20Soil%20Drench:%20Trichoderma%20/%20Bavistin%3C/text%3E%20%3Crect%20x=%22412%22%20y=%2274%22%20width=%22352%22%20height=%22276%22%20rx=%2215%22%20fill=%22rgba%2816,185,129,0.16%29%22%20stroke=%22%236ee7b7%22/%3E%20%3Ctext%20x=%22434%22%20y=%22112%22%20fill=%22%236ee7b7%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2218%22%20font-weight=%22900%22%3E2.%20ALTERNARIA%20BLIGHT%20%28%E0%A4%9D%E0%A5%81%E0%A4%B2%E0%A4%B8%E0%A4%BE%29%3C/text%3E%20%3Ctext%20x=%22434%22%20y=%22150%22%20fill=%22%23ecfdf5%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2215.5%22%3E%E2%80%A2%20Dark%20necrotic%20spots%20on%20leaf%20tips%3C/text%3E%20%3Ctext%20x=%22434%22%20y=%22184%22%20fill=%22%23ecfdf5%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2215.5%22%3E%E2%80%A2%20Spreads%20fast%20after%20morning%20fog%3C/text%3E%20%3Ctext%20x=%22434%22%20y=%22222%22%20fill=%22%23a7f3d0%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2215.5%22%20font-weight=%22700%22%3E%E2%86%92%20Foliar:%20Azoxystrobin%20%2B%20Tebuconazole%3C/text%3E%20%3C/svg%3E", "mediaThumb": "data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%22800%22%20height=%22380%22%20viewBox=%220%200%20800%20380%22%3E%20%3Cdefs%3E%3ClinearGradient%20id=%22bgd%22%20x1=%220%22%20y1=%220%22%20x2=%221%22%20y2=%221%22%3E%3Cstop%20offset=%220%25%22%20stop-color=%22%23451a03%22/%3E%3Cstop%20offset=%22100%25%22%20stop-color=%22%2378350f%22/%3E%3C/linearGradient%3E%3C/defs%3E%20%3Crect%20width=%22800%22%20height=%22380%22%20fill=%22url%28%23bgd%29%22/%3E%20%3Ctext%20x=%2238%22%20y=%2250%22%20fill=%22%23fde68a%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2220%22%20font-weight=%22900%22%3EJEERA%20%26amp;%20CORIANDER:%20WILT%20vs%20BLIGHT%2030-SEC%20FIELD%20CHECK%3C/text%3E%20%3Crect%20x=%2236%22%20y=%2274%22%20width=%22352%22%20height=%22276%22%20rx=%2215%22%20fill=%22rgba%28255,255,255,0.09%29%22%20stroke=%22%23fbbf24%22/%3E%20%3Ctext%20x=%2258%22%20y=%22112%22%20fill=%22%23fcd34d%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2218%22%20font-weight=%22900%22%3E1.%20FUSARIUM%20WILT%20%28%E0%A4%89%E0%A4%95%E0%A4%A0%E0%A4%BE%20%E0%A4%B0%E0%A5%8B%E0%A4%97%29%3C/text%3E%20%3Ctext%20x=%2258%22%20y=%22150%22%20fill=%22%23fffbeb%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2215.5%22%3E%E2%80%A2%20Split%20stem:%20brown%20vascular%20ring%3C/text%3E%20%3Ctext%20x=%2258%22%20y=%22184%22%20fill=%22%23fffbeb%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2215.5%22%3E%E2%80%A2%20Whole%20plant%20droops%20green%3C/text%3E%20%3Ctext%20x=%2258%22%20y=%22222%22%20fill=%22%23fde047%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2215.5%22%20font-weight=%22700%22%3E%E2%86%92%20Soil%20Drench:%20Trichoderma%20/%20Bavistin%3C/text%3E%20%3Crect%20x=%22412%22%20y=%2274%22%20width=%22352%22%20height=%22276%22%20rx=%2215%22%20fill=%22rgba%2816,185,129,0.16%29%22%20stroke=%22%236ee7b7%22/%3E%20%3Ctext%20x=%22434%22%20y=%22112%22%20fill=%22%236ee7b7%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2218%22%20font-weight=%22900%22%3E2.%20ALTERNARIA%20BLIGHT%20%28%E0%A4%9D%E0%A5%81%E0%A4%B2%E0%A4%B8%E0%A4%BE%29%3C/text%3E%20%3Ctext%20x=%22434%22%20y=%22150%22%20fill=%22%23ecfdf5%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2215.5%22%3E%E2%80%A2%20Dark%20necrotic%20spots%20on%20leaf%20tips%3C/text%3E%20%3Ctext%20x=%22434%22%20y=%22184%22%20fill=%22%23ecfdf5%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2215.5%22%3E%E2%80%A2%20Spreads%20fast%20after%20morning%20fog%3C/text%3E%20%3Ctext%20x=%22434%22%20y=%22222%22%20fill=%22%23a7f3d0%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2215.5%22%20font-weight=%22700%22%3E%E2%86%92%20Foliar:%20Azoxystrobin%20%2B%20Tebuconazole%3C/text%3E%20%3C/svg%3E", "videoSec": 0, "reactions": {"heart": 78, "field": 41, "fire": 19, "clap": 24}, "impressions": 965, "likes": 78, "reposts": 19, "commentsCount": 0, "pins": 29, "shares": 23, "comments": [], "username": "mahaveer.inputs"}];

  let isVadActive = false;
  let viewMode = "feed"; // "feed" | "deck"
  let deckIdx = 0;
  let activeFilter = "all";
  let filterMemberUid = "";
  let showPromptDrawer = false;
  let promptIdx = 0;

  let profile = null;
  let posts = [];
  let engaged = { liked: {}, pinned: {}, reposted: {}, followed: {}, pollVotes: {}, reacts: {} };
  let expandedTextIds = {};
  let openThreadIds = {};
  let openMenuId = "";
  let blockedUids = [];
  let pendingImpressions = {};
  let seenSessionImpressions = {};
  let syncing = false;
  let handleManuallyEdited = false;

  let compMedia = { type: "none", url: "", thumb: "", base64: "", mime: "", fileName: "", videoSec: 0 };
  let compPollEnabled = false;
  let compQuotePost = null;
  let compMusicTrack = null; // { id, title, sub, customUrl }
  let editingPostId = "";
  let deletedIds = [];
  try { deletedIds = JSON.parse(localStorage.getItem("fp_vs_deleted_v22") || "[]") || []; } catch (e) {}
  let activeRepostTargetId = "";
  let activeMentionInput = null;
  let camStream = null;
  let mediaRecorder = null;
  let camTimerInt = null;

  function getLang() {
    try { if (typeof lang !== "undefined" && (lang === "hi" || lang === "en")) return lang; } catch (e) {}
    const b = (document.getElementById("langBtn")?.textContent || "").trim();
    return b === "EN" ? "hi" : "en";
  }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function ic(name, sz, cls) {
    return (window.FP_UI && window.FP_UI.icon) ? window.FP_UI.icon(name, sz || 15, cls || "") : "";
  }

  function safeAttr(s) {
    const str = String(s == null ? "" : s);
    if (typeof CSS !== "undefined" && typeof CSS.escape === "function") return CSS.escape(str);
    return str.replace(/["\\]/g, "\\$&");
  }

  function getEndpoint() {
    if (typeof APP_CONFIG !== "undefined" && APP_CONFIG.analyticsEndpoint) return String(APP_CONFIG.analyticsEndpoint).trim();
    return localStorage.getItem("fp_gas_endpoint_v14") || DEFAULT_GAS_EP;
  }

  function getDeviceUid() {
    if (window.fpAnalytics && window.fpAnalytics.uid) return window.fpAnalytics.uid;
    let id = localStorage.getItem("fp_vs_uid_v17");
    if (!id) {
      id = "vsu_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
      try { localStorage.setItem("fp_vs_uid_v17", id); } catch (e) {}
    }
    return id;
  }

  /* ---------------- @username Normalization, Suggestions & Availability ---------------- */
  function normalizeHandle(raw, fallbackName, uidHint) {
    let h = String(raw || "").trim().toLowerCase().replace(/^@+/, "");
    h = h.replace(/[^a-z0-9._]+/g, ".").replace(/\.{2,}/g, ".").replace(/^[._]+|[._]+$/g, "");
    if (h.length < 3) {
      const cleanName = String(fallbackName || "")
        .toLowerCase()
        .replace(/^(dr|mr|mrs|ms|prof|shri)\.?\s+/i, "")
        .replace(/[^a-z0-9]+/g, ".")
        .replace(/^\.+|\.+$/g, "");
      if (cleanName.length >= 3) h = cleanName;
      else h = "agri." + String(uidHint || "user").replace(/[^a-z0-9]/gi, "").slice(-5).toLowerCase();
    }
    return h.slice(0, 20).replace(/[._]+$/g, "");
  }

  function isHandleTakenLocally(candidate, myUid) {
    const clean = normalizeHandle(candidate, "", myUid);
    if (clean.length < 3) return true;
    const peers = collectKnownPeers();
    return peers.some(p => p.uid !== myUid && normalizeHandle(p.username, p.name, p.uid) === clean);
  }

  function buildHandleSuggestions(fullName, locationStr, roleId, myUid) {
    const parts = String(fullName || "")
      .toLowerCase()
      .replace(/^(dr|mr|mrs|ms|prof|shri)\.?\s+/i, "")
      .replace(/[^a-z0-9\s]+/g, " ")
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    const first = parts[0] || "grower";
    const last  = parts[1] || "";
    const city  = String(locationStr || "").split(",")[0].toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 8);
    const roleSuffix = roleId === "expert" ? "agronomy" : (roleId === "dealer" ? "inputs" : "agri");

    const rawCandidates = [
      last ? `${first}.${last}` : first,
      first.length >= 4 ? first : `${first}.${roleSuffix}`,
      city ? `${first}.${city}` : `${first}.${roleSuffix}`,
      `${first}.${roleSuffix}`
    ];

    const out = [];
    rawCandidates.forEach(c => {
      let clean = normalizeHandle(c, fullName, myUid);
      if (isHandleTakenLocally(clean, myUid)) {
        clean = normalizeHandle(clean.slice(0, 17) + Math.floor(11 + Math.random() * 88), fullName, myUid);
      }
      if (clean.length >= 3 && !out.includes(clean)) out.push(clean);
    });
    return out.slice(0, 3);
  }

  function hashPin(pin) {
    const s = "fp_pin_" + String(pin || "").trim();
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return "ph_" + (h >>> 0).toString(36);
  }

  function roleMeta(roleId) {
    return ROLES.find(r => r.id === roleId) || ROLES[0];
  }

  function locText(val) {
    if (val && typeof val === "object") {
      const lg = getLang();
      return val[lg] || val.en || val.hi || "";
    }
    return String(val == null ? "" : val);
  }

  function fmtCount(n) {
    const v = Number(n || 0);
    if (v >= 1000) return (v / 1000).toFixed(1).replace(/\.0$/, "") + "K";
    return String(v);
  }

  function fmtPostRelTime(rawStr, isHi) {
    if (!rawStr) return isHi ? "अभी" : "now";
    const iso = String(rawStr).includes("T") ? String(rawStr) : (String(rawStr).replace(" ", "T") + "+05:30");
    const d = new Date(iso);
    if (isNaN(d.getTime())) return String(rawStr).slice(5, 16);
    const mins = Math.max(1, Math.round((Date.now() - d.getTime()) / 60000));
    if (mins < 2) return isHi ? "अभी" : "now";
    if (mins < 60) return isHi ? `${mins} मि॰` : `${mins}m`;
    const hrs = Math.round(mins / 60);
    if (hrs < 24) return isHi ? `${hrs} घं॰` : `${hrs}h`;
    const days = Math.round(hrs / 24);
    if (days <= 7) return isHi ? `${days} दि॰` : `${days}d`;
    return d.toLocaleDateString(isHi ? "hi-IN" : "en-IN", { day: "numeric", month: "short" });
  }

  /* Format clickable @username mentions & #hashtags cleanly */
  function formatBodyHtml(raw) {
    return esc(raw)
      .replace(/@([a-z0-9._]{3,20})/gi, '<span class="vs-handle-tag" data-mention-handle="$1">@$1</span>')
      .replace(/(#[A-Za-z0-9_\u0900-\u097F]+)/g, '<span class="vs-hash">$1</span>');
  }

  function unpackPostEnvelope(p) {
    if (!p) return p;
    if (p.quote && p.quote.kind === "v18_meta") {
      if (p.quote.poll && !p.poll) p.poll = p.quote.poll;
      if (p.quote.authorHandle && !p.username) p.username = p.quote.authorHandle;
      if (p.quote.musicTrack && !p.musicTrack) p.musicTrack = p.quote.musicTrack;
      if (p.quote.edited) p.edited = true;
      p.quote = p.quote.quote || null;
    }
    if (p.id === "vs_seed_video_tomato" && !p.musicTrack) {
      p.musicTrack = {
        id: "song_chaudhary",
        kind: "catalog",
        title: "Chaudhary",
        artist: "Amit Trivedi & Mame Khan",
        query: "Chaudhary Amit Trivedi Mame Khan",
        previewUrl: "",
        artUrl: "",
        spotifyUrl: "https://open.spotify.com/search/Chaudhary%20Amit%20Trivedi"
      };
    } else if (p.id === "vs_seed_farmer_mustard" && !p.musicTrack) {
      p.musicTrack = {
        id: "song_kesariya",
        kind: "catalog",
        title: "Kesariya",
        artist: "Pritam & Arijit Singh",
        query: "Kesariya Arijit Singh",
        previewUrl: "",
        artUrl: "",
        spotifyUrl: "https://open.spotify.com/search/Kesariya%20Arijit%20Singh"
      };
    }
    p.username = normalizeHandle(p.username || "", p.authorName || "member", p.uid || "");
    (p.comments || []).forEach(c => {
      c.username = normalizeHandle(c.username || "", c.authorName || "peer", c.uid || "");
    });
    if (!p.reactions) {
      const baseL = Number(p.likes || 0);
      p.reactions = { heart: baseL, field: Math.round(baseL * 0.28), fire: Math.round(baseL * 0.2), clap: Math.round(baseL * 0.15) };
    }
    return p;
  }

  function computeMemberKarma(uid) {
    let score = 20;
    posts.forEach(p => {
      if (p.uid === uid) {
        score += 10 + Number(p.likes || 0) * 2 + Number(p.pins || 0) * 4 + Number(p.reposts || 0) * 3;
      }
      (p.comments || []).forEach(c => {
        if (c.uid === uid) score += (c.isSolution ? 25 : 5) + Number(c.likes || 0);
      });
    });
    return score;
  }

  function loadLocalState() {
    try { profile = JSON.parse(localStorage.getItem(VS_PROFILE_KEY) || "null"); } catch (e) {}
    if (profile && profile.name) {
      profile.username = normalizeHandle(profile.username || "", profile.name, profile.uid || getDeviceUid());
    } else if (!profile) {
      try {
        const oldP = JSON.parse(localStorage.getItem("fp_user_profile_v14") || "null");
        if (oldP && oldP.name) {
          const rLow = String(oldP.role || "").toLowerCase();
          const mappedRole = rLow.includes("dealer") ? "dealer" : (rLow.includes("agro") ? "expert" : "farmer");
          const uid = getDeviceUid();
          profile = {
            uid: uid,
            username: normalizeHandle("", oldP.name, uid),
            name: oldP.name,
            role: mappedRole,
            position: (oldP.crops ? (oldP.crops + " • ") : "") + (oldP.village || oldP.district || "India"),
            crops: oldP.crops || "",
            location: [oldP.district, oldP.state].filter(Boolean).join(", "),
            avatar: PRESET_AVATARS[mappedRole === "dealer" ? 2 : (mappedRole === "expert" ? 1 : 0)],
            whatsapp: oldP.mobile || "",
            linkedin: "", youtube: "", social: "",
            pinHash: "", verified: false
          };
        }
      } catch (e) {}
    }
    try {
      const oldEng = JSON.parse(localStorage.getItem(VS_ENGAGE_KEY) || localStorage.getItem("fp_vs_engaged_v17") || "{}");
      engaged = Object.assign({ liked: {}, pinned: {}, reposted: {}, followed: {}, pollVotes: {}, reacts: {} }, oldEng);
    } catch (e) {}
    try { blockedUids = JSON.parse(localStorage.getItem(VS_BLOCKED_KEY) || "[]") || []; } catch (e) {}
    try {
      const cachedPosts = JSON.parse(localStorage.getItem(VS_POSTS_KEY) || localStorage.getItem("fp_vs_posts_v18") || "null");
      if (Array.isArray(cachedPosts) && cachedPosts.length) {
        posts = mergePosts(cachedPosts, JSON.parse(JSON.stringify(SEED_POSTS)));
        ensureExtraSeedReel();
        return;
      }
    } catch (e) {}
    posts = JSON.parse(JSON.stringify(SEED_POSTS)).map(unpackPostEnvelope);
    ensureExtraSeedReel();
  }

  function ensureExtraSeedReel() {
    if (!posts.some(x => x.id === "vs_seed_reel_mustard")) {
      posts.splice(2, 0, unpackPostEnvelope({
        id: "vs_seed_reel_mustard",
        createdAt: "2026-12-20 10:15:00",
        uid: "vsu_farmer_rameshwar",
        username: "rameshwar.dausa",
        authorName: "Rameshwar Meena",
        role: "farmer",
        position: "Progressive Mustard & Wheat Grower • 14 Bigha, Dausa",
        authorAvatar: PRESET_AVATARS[0],
        verified: true,
        location: "Lalsot, Dausa",
        topic: "yield",
        cropTag: "mustard",
        intent: "trial",
        text: {
          en: "Full bloom Reel from our 45S46 Mustard plot (Day 54): Afternoon Sulphur 80% WP + Boron 20% foliar spray kept canopy frost-free and pushed 11 productive branches per plant! Swipe up/down for more field Reels. #MustardReel #SmartFarming",
          hi: "हमारी 54 दिन की 45S46 सरसों की फ़ील्ड रील: दोपहर में सल्फर 80% WP + बोरॉन 20% स्प्रे से पाले से पूरा बचाव और प्रति पौधा 11 शाखाएं मिलीं! अगली रील देखने हेतु ऊपर स्वाइप करें। #MustardReel"
        },
        mediaType: "video",
        mediaUrl: "canvas_reel://mustard_bloom",
        videoSec: 18,
        musicTrack: {
          id: "song_kesariya_reel",
          kind: "catalog",
          title: "Kesariya",
          artist: "Pritam & Arijit Singh",
          query: "Kesariya Arijit Singh",
          spotifyUrl: "https://open.spotify.com/search/Kesariya%20Arijit%20Singh"
        },
        reactions: { heart: 142, field: 54, fire: 63, clap: 38 },
        impressions: 1940, likes: 142, reposts: 31, commentsCount: 1, pins: 49, shares: 28,
        comments: [
          {
            id: "vsc_rm1", postId: "vs_seed_reel_mustard", createdAt: "2026-12-20 10:22:00", parentId: "",
            uid: "vsu_expert_kavita", username: "kavita.crops", authorName: "Dr. Kavita Rathore", role: "expert",
            position: "Plant Pathologist • Oilseeds", authorAvatar: PRESET_AVATARS[5] || PRESET_AVATARS[1], verified: true,
            text: { en: "Uniform golden bloom! Afternoon spray window preserved full honeybee pollination too.", hi: "शानदार फूल अवस्था! दोपहर के स्प्रे से मधुमक्खी परागण भी पूरी तरह सुरक्षित रहा।" },
            likes: 27, isSolution: true
          }
        ]
      }));
    }
  }

  function saveLocalPosts() {
    try { localStorage.setItem(VS_POSTS_KEY, JSON.stringify(posts.slice(0, 80))); } catch (e) {}
  }

  function saveEngaged() {
    try { localStorage.setItem(VS_ENGAGE_KEY, JSON.stringify(engaged)); } catch (e) {}
  }

  function mergePosts(primaryArr, fallbackArr) {
    const map = {};
    const order = [];
    (primaryArr || []).concat(fallbackArr || []).forEach(rawP => {
      if (!rawP || !rawP.id || deletedIds.includes(rawP.id)) return;
      const p = unpackPostEnvelope(rawP);
      if (!map[p.id]) {
        map[p.id] = p;
        order.push(p.id);
      } else {
        const cur = map[p.id];
        cur.impressions = Math.max(Number(cur.impressions || 0), Number(p.impressions || 0));
        cur.likes = Math.max(Number(cur.likes || 0), Number(p.likes || 0));
        cur.reposts = Math.max(Number(cur.reposts || 0), Number(p.reposts || 0));
        cur.pins = Math.max(Number(cur.pins || 0), Number(p.pins || 0));
        if (!cur.poll && p.poll) cur.poll = p.poll;
        if (p.username && (!cur.username || cur.username.startsWith("agri."))) cur.username = p.username;
        const seenC = new Set((cur.comments || []).map(c => c.id));
        (p.comments || []).forEach(c => { if (c && c.id && !seenC.has(c.id)) cur.comments.push(c); });
        cur.commentsCount = Math.max(Number(cur.commentsCount || 0), (cur.comments || []).length);
      }
    });
    return order.map(id => map[id]);
  }

  async function postGas(payload, timeoutMs = 15000) {
    const ep = getEndpoint();
    if (!ep || !ep.startsWith("https://script.google.com/")) return null;
    const ctrl = new AbortController();
    const tm = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(ep, {
        method: "POST",
        credentials: "omit",
        cache: "no-store",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload),
        redirect: "follow",
        signal: ctrl.signal
      });
      clearTimeout(tm);
      return await res.json();
    } catch (e) {
      clearTimeout(tm);
      return null;
    }
  }

  async function syncRemoteFeedQuiet() {
    if (syncing || !navigator.onLine || document.visibilityState !== "visible") return false;
    const activeTag = document.activeElement?.tagName || "";
    const userTyping = (activeTag === "INPUT" || activeTag === "TEXTAREA") || Boolean(document.querySelector(".sheet-backdrop.open"));
    try {
      const ep = getEndpoint();
      if (!ep || !ep.startsWith("https://script.google.com/")) return false;
      const sep = ep.includes("?") ? "&" : "?";
      const ctrl = new AbortController();
      const tm = setTimeout(() => ctrl.abort(), 11000);
      const res = await fetch(`${ep}${sep}action=vs_feed&_q=${Math.floor(Date.now() / 30000)}`, {
        credentials: "omit", cache: "no-store", redirect: "follow", signal: ctrl.signal
      });
      clearTimeout(tm);
      if (!res.ok) return false;
      const data = await res.json();
      if (data && data.ok && Array.isArray(data.posts)) {
        if (Array.isArray(data.directory)) window._vsRemoteDirectory = data.directory;
        if (Array.isArray(data.waves)) window._vsRemoteWaves = data.waves;
        const prevSig = posts.map(p => `${p.id}:${(p.comments || []).length}:${p.likes || 0}`).join("|");
        if (typeof window.onRealtimeFeedSnapshot === "function") {
          window.onRealtimeFeedSnapshot(data.posts, data.waves || []);
        }
        posts = mergePosts(data.posts, posts);
        const nextSig = posts.map(p => `${p.id}:${(p.comments || []).length}:${p.likes || 0}`).join("|");
        saveLocalPosts();
        updateTabCount();
        if (isVadActive && prevSig !== nextSig && !userTyping) {
          renderFilterRail();
          renderFeed();
        }
        return true;
      }
    } catch (e) {}
    return false;
  }

  async function syncRemoteFeed(manual = false) {
    if (syncing || !navigator.onLine) return;
    syncing = true;
    renderFilterRail();
    try {
      const ep = getEndpoint();
      const sep = ep.includes("?") ? "&" : "?";
      const ctrl = new AbortController();
      const tm = setTimeout(() => ctrl.abort(), 12000);
      const res = await fetch(`${ep}${sep}action=vs_feed${manual ? "&refresh=1" : ""}&_t=${Date.now()}`, {
        credentials: "omit", cache: "no-store", redirect: "follow", signal: ctrl.signal
      });
      clearTimeout(tm);
      const data = await res.json();
      if (data && data.ok && Array.isArray(data.posts)) {
        if (Array.isArray(data.directory)) window._vsRemoteDirectory = data.directory;
        if (Array.isArray(data.waves)) window._vsRemoteWaves = data.waves;
        if (typeof window.onRealtimeFeedSnapshot === "function") {
          window.onRealtimeFeedSnapshot(data.posts, data.waves || []);
        }
        posts = mergePosts(data.posts, posts);
        saveLocalPosts();
        if (manual && typeof showToast === "function") {
          showToast(getLang() === "hi" ? "✓ समुदाय फ़ीड अपडेट हो गया" : "✓ Community feed synced");
        }
      }
    } catch (e) {} finally {
      syncing = false;
      updateTabCount();
      if (isVadActive) {
        renderFilterRail();
        renderFeed();
      }
    }
  }

  /* ---------------- Media Helpers: Image Cropper & 10s Clip Validator ---------------- */
  function compressImageFile(file, maxSide, squareCrop, quality) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = ev => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement("canvas");
          let sx = 0, sy = 0, sw = img.width, sh = img.height, dw = img.width, dh = img.height;
          if (squareCrop) {
            const side = Math.min(sw, sh);
            sx = Math.round((sw - side) / 2);
            sy = Math.round((sh - side) / 2);
            sw = sh = side;
            dw = dh = maxSide;
          } else {
            const scale = Math.min(1, maxSide / Math.max(sw, sh));
            dw = Math.max(1, Math.round(sw * scale));
            dh = Math.max(1, Math.round(sh * scale));
          }
          canvas.width = dw;
          canvas.height = dh;
          canvas.getContext("2d").drawImage(img, sx, sy, sw, sh, 0, 0, dw, dh);
          resolve(canvas.toDataURL("image/jpeg", quality || 0.78));
        };
        img.onerror = reject;
        img.src = ev.target.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  function inspectVideoFile(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const vid = document.createElement("video");
      vid.preload = "metadata";
      vid.muted = true;
      vid.playsInline = true;
      vid.onloadedmetadata = () => {
        const dur = Number(vid.duration || 0);
        resolve({ blobUrl: url, duration: isFinite(dur) && dur > 0 ? dur : 10.0 });
      };
      vid.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Invalid video file")); };
      vid.src = url;
    });
  }

  function fileToBase64Raw(fileOrBlob) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => {
        const s = String(r.result || "");
        const comma = s.indexOf(",");
        resolve(comma >= 0 ? s.slice(comma + 1) : s);
      };
      r.onerror = reject;
      r.readAsDataURL(fileOrBlob);
    });
  }

  /* ---------------- Animated 10-Second Field Clip Engine ---------------- */
  const activeCanvasLoops = new Map();

  function stopAllCanvasAndVideos() {
    activeCanvasLoops.forEach(st => { st.paused = true; cancelAnimationFrame(st.raf); });
    activeCanvasLoops.clear();
    document.querySelectorAll("#vadSambadStage video").forEach(v => { try { v.pause(); } catch (e) {} });
  }

  function mountInteractive10sReels(container) {
    container.querySelectorAll("canvas[data-reel]").forEach(cv => {
      const kind = cv.getAttribute("data-reel");
      const maxSec = Number(cv.getAttribute("data-sec") || 10);
      const box = cv.closest(".vs-reel-box");
      const timerEl = box?.querySelector(".vs-reel-timer");
      const progEl = box?.querySelector(".vs-reel-prog-fill");
      const playBtn = box?.querySelector("[data-reel-toggle]");
      const ctx = cv.getContext("2d");
      const state = { t0: performance.now(), elapsed: 0, paused: false, raf: 0 };

      function drawFrame(now) {
        if (!cv.isConnected) return;
        if (!state.paused) {
          const dt = (now - state.t0) / 1000;
          state.t0 = now;
          state.elapsed = (state.elapsed + dt) % maxSec;
        } else {
          state.t0 = now;
        }
        const t = state.elapsed;
        const pct = Math.min(100, (t / maxSec) * 100);
        if (progEl) progEl.style.width = pct.toFixed(1) + "%";
        if (timerEl) timerEl.textContent = `0:${String(Math.floor(t)).padStart(2, "0")} / 0:${String(Math.round(maxSec)).padStart(2, "0")}`;

        const W = cv.width, H = cv.height;
        const grd = ctx.createLinearGradient(0, 0, 0, H);
        if (kind.includes("tomato")) {
          grd.addColorStop(0, "#052e16"); grd.addColorStop(1, "#064e3b");
          ctx.fillStyle = grd; ctx.fillRect(0, 0, W, H);
          ctx.strokeStyle = "#34d399"; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.moveTo(30, H - 36); ctx.lineTo(W - 30, H - 36); ctx.stroke();
          for (let i = 0; i < 6; i++) {
            const x = 75 + i * 95;
            ctx.strokeStyle = "#a3e635"; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.moveTo(x, H - 36); ctx.lineTo(x, 82); ctx.stroke();
            ctx.fillStyle = "#16a34a";
            ctx.beginPath(); ctx.arc(x, 122 + Math.sin(t * 2.4 + i) * 3, 22, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = "#ef4444";
            ctx.beginPath(); ctx.arc(x - 8, 126, 6, 0, Math.PI * 2); ctx.arc(x + 9, 118, 5.5, 0, Math.PI * 2); ctx.fill();
            const dropY = (H - 34) + ((t * 36 + i * 7) % 24);
            ctx.fillStyle = "#38bdf8";
            ctx.beginPath(); ctx.arc(x, dropY, 3.5, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = i % 2 === 0 ? "#facc15" : "#38bdf8";
            ctx.fillRect(x - 11, 52 + Math.sin(t * 2 + i) * 2, 22, 16);
          }
        } else {
          grd.addColorStop(0, "#0f172a"); grd.addColorStop(0.62, "#134e4a"); grd.addColorStop(1, "#052e16");
          ctx.fillStyle = grd; ctx.fillRect(0, 0, W, H);
          for (let r = 0; r < 11; r++) {
            ctx.fillStyle = "#15803d";
            ctx.beginPath(); ctx.arc(40 + r * 56, H - 28, 18, 0, Math.PI * 2); ctx.fill();
          }
          const dx = 90 + ((Math.sin(t * 0.75) + 1) / 2) * (W - 180);
          const dy = 74 + Math.sin(t * 3.2) * 4;
          const cone = ctx.createLinearGradient(dx, dy + 12, dx, H - 24);
          cone.addColorStop(0, "rgba(110,231,183,0.48)"); cone.addColorStop(1, "rgba(56,189,248,0.05)");
          ctx.fillStyle = cone;
          ctx.beginPath(); ctx.moveTo(dx - 18, dy + 12); ctx.lineTo(dx - 78, H - 24); ctx.lineTo(dx + 78, H - 24); ctx.lineTo(dx + 18, dy + 12); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = "#e2e8f0"; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.moveTo(dx - 46, dy); ctx.lineTo(dx + 46, dy); ctx.stroke();
          ctx.fillStyle = "#f8fafc"; ctx.fillRect(dx - 18, dy - 8, 36, 15);
          ctx.fillStyle = "#10b981"; ctx.fillRect(dx - 9, dy - 4, 18, 7);
        }
        state.raf = requestAnimationFrame(drawFrame);
      }

      state.raf = requestAnimationFrame(drawFrame);
      activeCanvasLoops.set(cv, state);

      playBtn?.addEventListener("click", e => {
        e.stopPropagation();
        state.paused = !state.paused;
        playBtn.textContent = state.paused ? "▶" : "⏸";
      });
    });

    container.querySelectorAll("video[data-vs-vid]").forEach(vid => {
      const box = vid.closest(".vs-reel-box");
      const timerEl = box?.querySelector(".vs-reel-timer");
      const progEl = box?.querySelector(".vs-reel-prog-fill");
      const playBtn = box?.querySelector("[data-vid-play]");
      const muteBtn = box?.querySelector("[data-vid-mute]");
      const maxS = Math.min(185, Number(vid.getAttribute("data-max-sec") || 180) || 180);

      vid.addEventListener("timeupdate", () => {
        if (vid.currentTime >= maxS) vid.currentTime = 0;
        const dur = Math.min(maxS, Number(vid.duration || maxS) || maxS);
        const pct = Math.min(100, (vid.currentTime / dur) * 100);
        if (progEl) progEl.style.width = pct.toFixed(1) + "%";
        if (timerEl) timerEl.textContent = `${fmtDurClock(vid.currentTime)} / ${fmtDurClock(dur)}`;
      });

      vid.addEventListener("error", () => {
        const embed = vid.getAttribute("data-embed-fallback");
        if (embed && box) {
          box.innerHTML = `<iframe src="${esc(embed)}" allow="autoplay; encrypted-media" allowfullscreen></iframe>`;
        }
      }, { once: true });

      playBtn?.addEventListener("click", e => {
        e.stopPropagation();
        if (vid.paused) { vid.play().catch(() => {}); playBtn.textContent = "⏸"; }
        else { vid.pause(); playBtn.textContent = "▶"; }
      });
      muteBtn?.addEventListener("click", async e => {
        e.stopPropagation();
        const postCard = vid.closest(".vs-card[data-post-id]");
        const pid = postCard?.getAttribute("data-post-id") || "";
        const postObj = pid ? posts.find(x => x.id === pid) : null;
        /* If Reel has an attached Song track, toggle the attached Song audio in sync! */
        if (postObj && postObj.musicTrack && !postObj.musicTrack.spotifyId && window.fpMusicStudio) {
          await window.fpMusicStudio.toggleTrackFromPost(postObj.musicTrack, pid, up => {
            Object.assign(postObj.musicTrack, up);
            saveLocalPosts();
          });
          const nowOn = window.fpMusicStudio.isPlayingTrack(postObj.musicTrack.id, pid);
          muteBtn.textContent = nowOn ? "🔊" : "🔇";
          if (nowOn && vid.paused) vid.play().catch(() => {});
          renderFeed();
          return;
        }
        vid.muted = !vid.muted;
        vid.volume = 1.0;
        if (!vid.muted) vid.play().catch(() => {});
        muteBtn.textContent = vid.muted ? "🔇" : "🔊";
      });
    });
  }

  /* ---------------- Viewport Impressions Engine ---------------- */
  let impObserver = null;
  function observePostImpressions(container) {
    if (!("IntersectionObserver" in window)) return;
    if (impObserver) impObserver.disconnect();
    impObserver = new IntersectionObserver(entries => {
      entries.forEach(ent => {
        if (!ent.isIntersecting || ent.intersectionRatio < 0.5) return;
        const pid = ent.target.getAttribute("data-post-id");
        if (!pid || seenSessionImpressions[pid]) return;
        setTimeout(() => {
          if (!isVadActive || seenSessionImpressions[pid]) return;
          seenSessionImpressions[pid] = true;
          const p = posts.find(x => x.id === pid);
          if (p) {
            p.impressions = Number(p.impressions || 0) + 1;
            pendingImpressions[pid] = (pendingImpressions[pid] || 0) + 1;
            const el = ent.target.querySelector("[data-imp-cnt]");
            if (el) el.textContent = fmtCount(p.impressions);
            saveLocalPosts();
          }
        }, 550);
      });
    }, { threshold: [0.52] });

    container.querySelectorAll(".vs-card[data-post-id]").forEach(card => impObserver.observe(card));
  }

  function flushImpressionsBatch() {
    const keys = Object.keys(pendingImpressions);
    if (!keys.length || !navigator.onLine) return;
    const batch = Object.assign({}, pendingImpressions);
    pendingImpressions = {};
    postGas({ action: "vs_engage", kind: "impressions_batch", impressions: batch });
  }

  function buildSocialChipsHtml(socials, lightTheme) {
    if (!socials) return "";
    const cls = lightTheme ? "vs-soc-chip light" : "vs-soc-chip";
    const out = [];
    const wa = String(socials.whatsapp || "").replace(/\D+/g, "").slice(-10);
    if (wa.length === 10) out.push(`<a class="${cls}" href="https://wa.me/91${wa}" target="_blank" rel="noopener">💬 WhatsApp</a>`);
    if (socials.linkedin) {
      const u = socials.linkedin.startsWith("http") ? socials.linkedin : ("https://www.linkedin.com/in/" + socials.linkedin.replace(/^@/, ""));
      out.push(`<a class="${cls}" href="${esc(u)}" target="_blank" rel="noopener">in LinkedIn</a>`);
    }
    if (socials.youtube) {
      const u = socials.youtube.startsWith("http") ? socials.youtube : ("https://www.youtube.com/@" + socials.youtube.replace(/^@/, ""));
      out.push(`<a class="${cls}" href="${esc(u)}" target="_blank" rel="noopener">▶ YouTube</a>`);
    }
    if (socials.social) {
      const u = socials.social.startsWith("http") ? socials.social : ("https://www.instagram.com/" + socials.social.replace(/^@/, ""));
      out.push(`<a class="${cls}" href="${esc(u)}" target="_blank" rel="noopener">🌐 Link</a>`);
    }
    return out.length ? `<div class="vs-soc-strip">${out.join("")}</div>` : "";
  }

  /* ---------------- Live @mention Autocomplete Engine ---------------- */
  function hideMentionPicker() {
    document.getElementById("vsMentionPop")?.classList.remove("open");
    activeMentionInput = null;
  }

  function handleMentionKeyup(inpEl) {
    const pop = document.getElementById("vsMentionPop");
    if (!pop || !inpEl) return;
    const caret = inpEl.selectionStart || inpEl.value.length;
    const before = inpEl.value.slice(0, caret);
    const m = before.match(/(?:^|\s)@([a-z0-9._]{0,18})$/i);
    if (!m) {
      hideMentionPicker();
      return;
    }
    const query = m[1].toLowerCase();
    const peers = collectKnownPeers().filter(p => {
      const h = normalizeHandle(p.username, p.name, p.uid);
      return !query || h.includes(query) || String(p.name || "").toLowerCase().includes(query);
    }).slice(0, 5);

    if (!peers.length) {
      hideMentionPicker();
      return;
    }
    activeMentionInput = inpEl;
    const isHi = getLang() === "hi";
    pop.innerHTML = peers.map(p => {
      const h = normalizeHandle(p.username, p.name, p.uid);
      const rm = roleMeta(p.role);
      return `<button type="button" class="vs-mitem" data-pick-handle="${esc(h)}">
        <img src="${esc(p.avatar || PRESET_AVATARS[0])}" alt="">
        <div class="vs-mitem-meta">
          <div class="vs-mitem-name"><span>${esc(p.name)}</span>${p.verified ? '<span class="vs-ver-tick">✓</span>' : ""}</div>
          <div class="vs-mitem-sub">@${esc(h)} • ${rm.icon} ${isHi ? rm.hi : rm.en}</div>
        </div>
      </button>`;
    }).join("");
    pop.classList.add("open");

    pop.querySelectorAll("[data-pick-handle]").forEach(btn => {
      btn.addEventListener("mousedown", e => e.preventDefault());
      btn.addEventListener("click", () => {
        if (!activeMentionInput) return;
        const chosen = btn.getAttribute("data-pick-handle");
        const curPos = activeMentionInput.selectionStart || activeMentionInput.value.length;
        const pre = activeMentionInput.value.slice(0, curPos).replace(/@([a-z0-9._]{0,18})$/i, `@${chosen} `);
        const post = activeMentionInput.value.slice(curPos);
        activeMentionInput.value = pre + post;
        activeMentionInput.focus();
        activeMentionInput.setSelectionRange(pre.length, pre.length);
        hideMentionPicker();
      });
    });
  }

  /* ---------------- Mount DOM & Streamlined Global Sheets ---------------- */
  function mountVadSambadDOM() {
    const chrome = document.querySelector(".chrome-v11");
    const modeBar = document.querySelector(".fp-mode-bar");
    const stageWrap = document.getElementById("stageWrap");
    const appShell = document.querySelector(".app") || document.body;
    if (!chrome || !stageWrap) return;

    let bar = modeBar;
    if (!bar) {
      bar = document.createElement("div");
      bar.className = "fp-mode-bar";
      bar.innerHTML = `<button type="button" class="fp-mode-btn on" id="fpTabCropBtn">🌾 <span id="fpLblCropTab">Crop Guide</span></button>`;
      chrome.insertBefore(bar, chrome.querySelector(".crop-rail-wrap"));
    }
    const vadBtn = document.createElement("button");
    vadBtn.type = "button";
    vadBtn.className = "fp-mode-btn";
    vadBtn.id = "fpTabVadBtn";
    vadBtn.innerHTML = `<span class="fp-vs-dot"></span><span id="fpLblVadTab">Community</span><span class="fp-news-cnt" id="fpVadCntBadge">${posts.length}</span>`;
    bar.appendChild(vadBtn);

    const railWrap = document.createElement("div");
    railWrap.id = "vadTopicRailWrap";
    railWrap.innerHTML = `<div class="vtopic-rail" id="vadTopicRail"></div>`;
    chrome.appendChild(railWrap);

    const vsStage = document.createElement("main");
    vsStage.id = "vadSambadStage";
    stageWrap.insertAdjacentElement("afterend", vsStage);
    const swipePill = document.createElement("div");
    swipePill.id = "vs3DSwipePill";
    swipePill.className = "vs-3d-pill";
    appShell.appendChild(swipePill);

    const fab = document.createElement("button");
    fab.type = "button";
    fab.id = "vadFabCompose";
    fab.className = "fab-hidden";
    fab.innerHTML = `${ic("plus", 16)} <span id="vsFabLbl">Post</span>`;
    fab.addEventListener("click", () => openComposeModal("text"));
    appShell.appendChild(fab);

    const sheetsHost = document.createElement("div");
    sheetsHost.innerHTML = `
      <!-- Floating @mention Autocomplete Picker -->
      <div class="vs-mention-pop" id="vsMentionPop"></div>

      <!-- 1. Streamlined Global @username Identity Studio -->
      <div class="sheet-backdrop" id="vsIdentitySheet" onclick="if(event.target===this)this.classList.remove('open')">
        <div class="sheet">
          <div class="sheet-hdr">
            <h3 id="vsIdSheetTitle">🪪 Global @username &amp; Profile</h3>
            <button class="close-x" onclick="document.getElementById('vsIdentitySheet').classList.remove('open')">✕</button>
          </div>
          <div style="display:flex;align-items:center;gap:12px;margin-bottom:10px">
            <div class="vs-av-ring lg role-farmer" id="vsIdAvRing"><img class="vs-av-img" id="vsIdAvPrev" src="${PRESET_AVATARS[0]}" alt="Avatar"></div>
            <div style="flex:1">
              <div style="display:flex;gap:6px;flex-wrap:wrap">
                <label class="dbtn share" style="height:32px;display:inline-flex;padding:0 11px;cursor:pointer;width:auto">
                  📷 <span id="vsLblUploadAv">Upload Photo</span>
                  <input type="file" id="vsAvFileInp" accept="image/*" style="display:none">
                </label>
                <label class="dbtn" style="height:32px;display:inline-flex;padding:0 10px;cursor:pointer;width:auto">
                  🤳 <span>Selfie</span>
                  <input type="file" id="vsAvCamInp" accept="image/*" capture="user" style="display:none">
                </label>
              </div>
              <div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap" id="vsAvPresetsBox"></div>
            </div>
          </div>

          <label style="font-size:.71rem;font-weight:800;color:var(--mut);display:block;margin-bottom:4px" id="vsLblPickRole">Select Role</label>
          <div class="vs-role-grid" id="vsRoleGrid"></div>

          <div class="form-grid" style="margin-bottom:8px">
            <div class="form-full">
              <label id="vsLblDispName">Display Name *</label>
              <input type="text" id="vsInpName" placeholder="e.g. Shubham Agrawal / Dr. Kavita" maxlength="60">
            </div>
            <div class="form-full">
              <label id="vsLblUsername">Unique @username * (Your Global Link &amp; Tag)</label>
              <div class="vs-handle-inp-wrap">
                <span class="vs-handle-at">@</span>
                <input type="text" id="vsInpHandle" placeholder="shubham.agri" maxlength="20" autocapitalize="off" autocomplete="off" spellcheck="false">
                <span class="vs-handle-status ok" id="vsHandleBadge">✓ Available</span>
              </div>
              <div class="vs-hsug-row" id="vsHandleSugRow"></div>
            </div>
            <div class="form-full">
              <label id="vsLblHeadline">Headline / Expertise *</label>
              <input type="text" id="vsInpPos" placeholder="e.g. B.Sc. Agri • Wheat &amp; Mustard" maxlength="105">
            </div>
            <div>
              <label id="vsLblRegion">Region / City</label>
              <input type="text" id="vsInpLoc" placeholder="e.g. Jaipur, RJ" maxlength="54">
            </div>
            <div>
              <label id="vsLblCrops">Primary Crops</label>
              <input type="text" id="vsInpCrops" placeholder="e.g. Wheat, Mustard" maxlength="90">
            </div>
          </div>

          <details class="vs-opt-acc">
            <summary><span>🔗 <span id="vsLblOptSocials">Social Links &amp; Edit PIN (Optional)</span></span><span>▾</span></summary>
            <div class="form-grid">
              <div>
                <label>💬 WhatsApp</label>
                <input type="tel" id="vsInpWa" placeholder="10-digit mobile" maxlength="14">
              </div>
              <div>
                <label>🔒 4-Digit Edit PIN</label>
                <input type="password" id="vsInpPin" inputmode="numeric" placeholder="e.g. 1234" maxlength="8">
              </div>
              <div>
                <label>in LinkedIn</label>
                <input type="text" id="vsInpLi" placeholder="linkedin.com/in/..." maxlength="160">
              </div>
              <div>
                <label>▶ YouTube</label>
                <input type="text" id="vsInpYt" placeholder="@channel or link" maxlength="160">
              </div>
              <div class="form-full">
                <label>🌐 Instagram / X / Website</label>
                <input type="text" id="vsInpSoc" placeholder="@handle or URL" maxlength="160">
              </div>
            </div>
          </details>

          <label style="display:flex;align-items:flex-start;gap:7px;font-size:.71rem;color:var(--txt-2);margin-bottom:10px;cursor:pointer">
            <input type="checkbox" id="vsTermsChk" checked style="margin-top:2px">
            <span id="vsLblGuidelines">I agree to share respectful, genuine agriculture &amp; business insights (no spam or misleading claims).</span>
          </label>
          <button type="button" class="dbtn share" style="width:100%;height:40px;font-size:.84rem" id="vsSaveIdBtn">✓ Claim @username &amp; Save</button>
        </div>
      </div>

      <!-- 2. Streamlined Fast Post Composer -->
      <div class="sheet-backdrop" id="vsComposeSheet" onclick="if(event.target===this)window.fpVadSambad.closeComposer()">
        <div class="sheet">
          <div class="sheet-hdr">
            <h3 id="vsCompTitle">✍️ New Community Post</h3>
            <button class="close-x" onclick="window.fpVadSambad.closeComposer()">✕</button>
          </div>
          <div class="vs-intent-bar" id="vsIntentChipsBar"></div>
          <select id="vsCompIntent" style="display:none">
            <option value="hack">hack</option><option value="advice">advice</option>
            <option value="trial">trial</option><option value="collab">collab</option>
          </select>
          <div class="form-grid" style="margin-bottom:7px">
            <div>
              <select id="vsCompTopic">
                <option value="yield">🌾 Yield &amp; Soil</option>
                <option value="pest">🐛 Pest &amp; IPM</option>
                <option value="tech">🚜 Agri Tech</option>
                <option value="market">📈 Market &amp; FPO</option>
                <option value="study">🎓 Field Trial</option>
              </select>
            </div>
            <div>
              <select id="vsCompCrop"><option value="">🌱 All Crops</option></select>
            </div>
          </div>

          <textarea id="vsCompText" rows="3" maxlength="1800" placeholder="Share a field tip, ask a question, or post a 10s Clip... Type @ to mention peers or #tags" style="width:100%;border-radius:12px;border:1px solid #cbd5e1;padding:10px;font-size:.82rem;margin-bottom:8px;resize:vertical"></textarea>

          <div id="vsLiveCamBox" style="display:none;background:#06150f;border-radius:13px;overflow:hidden;margin-bottom:8px;position:relative;border:1px solid #10b981">
            <video id="vsCamPreviewVid" autoplay muted playsinline style="width:100%;max-height:190px;object-fit:cover;display:block"></video>
            <div style="padding:7px 10px;display:flex;justify-content:space-between;align-items:center;color:#ecfdf5;font-size:.75rem;font-weight:800">
              <span id="vsCamTimerLbl">🔴 Reel Cam (Up to 3:00 min)</span>
              <div style="display:flex;gap:6px">
                <button type="button" class="dbtn share" style="height:29px;padding:0 11px" id="vsCamStartStopBtn">⏺ Record Reel</button>
                <button type="button" class="dbtn" style="height:29px;padding:0 9px" id="vsCamCancelBtn">✕</button>
              </div>
            </div>
          </div>

          <div id="vsMusicPrevBox" style="display:none;margin-bottom:8px"></div>
          <div id="vsMediaPrevBox" style="display:none;margin-bottom:8px;border-radius:13px;overflow:hidden;border:1px solid #a7f3d0;background:#f0fdf4;padding:8px"></div>
          <div id="vsQuotePrevBox" style="display:none;margin-bottom:8px"></div>

          <div id="vsPollBuilderBox" style="display:none;margin-bottom:8px;padding:9px 10px;border-radius:13px;background:#eff6ff;border:1px solid #bfdbfe">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
              <strong style="font-size:.74rem;color:#1e3a8a">📊 Live Poll (2–4 Options)</strong>
              <button type="button" class="dbtn" style="height:23px;padding:0 7px;font-size:.68rem" id="vsRemovePollBtn">✕</button>
            </div>
            <input type="text" id="vsPollQInp" placeholder="Question (e.g. Best foliar spray at 45 DAS?)" maxlength="120" style="width:100%;height:33px;border-radius:8px;border:1px solid #cbd5e1;padding:0 9px;font-size:.76rem;margin-bottom:5px;background:#fff">
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:5px">
              <input type="text" id="vsPollOpt1" placeholder="Option 1 *" maxlength="70" style="height:31px;border-radius:8px;border:1px solid #cbd5e1;padding:0 8px;font-size:.74rem;background:#fff">
              <input type="text" id="vsPollOpt2" placeholder="Option 2 *" maxlength="70" style="height:31px;border-radius:8px;border:1px solid #cbd5e1;padding:0 8px;font-size:.74rem;background:#fff">
              <input type="text" id="vsPollOpt3" placeholder="Option 3" maxlength="70" style="height:31px;border-radius:8px;border:1px solid #cbd5e1;padding:0 8px;font-size:.74rem;background:#fff">
              <input type="text" id="vsPollOpt4" placeholder="Option 4" maxlength="70" style="height:31px;border-radius:8px;border:1px solid #cbd5e1;padding:0 8px;font-size:.74rem;background:#fff">
            </div>
          </div>

          <div class="vs-comp-icon-grid">
            <label class="vs-cibtn" style="cursor:pointer">
              ${ic("photo", 16)} <span>Photo</span>
              <input type="file" id="vsPicInp" accept="image/*" style="display:none">
            </label>
            <label class="vs-cibtn" style="cursor:pointer">
              ${ic("reel", 16)} <span>Reel</span>
              <input type="file" id="vsVidInp" accept="video/*" style="display:none">
            </label>
            <button type="button" class="vs-cibtn" id="vsOpenCamBtn">${ic("camera", 16)} <span>Cam</span></button>
            <button type="button" class="vs-cibtn music" id="vsPickMusicBtn">${ic("music", 16)} <span>Song</span></button>
            <button type="button" class="vs-cibtn" id="vsTogglePollBtn">${ic("poll", 16)} <span>Poll</span></button>
          </div>
          <input type="url" id="vsVidLinkInp" placeholder="Or paste YouTube / Shorts / Drive / .mp4 Reel link (up to 3 min)" style="width:100%;height:32px;border-radius:9px;border:1px solid #cbd5e1;padding:0 10px;font-size:.72rem;margin-bottom:8px">

          <button type="button" class="dbtn share" style="width:100%;height:41px;font-size:.85rem" id="vsPublishBtn">🚀 Publish Post</button>
        </div>
      </div>

      <div class="sheet-backdrop" id="vsMemberSheet" onclick="if(event.target===this)this.classList.remove('open')">
        <div class="sheet"><div id="vsMemberCardHost"></div></div>
      </div>

      <div class="sheet-backdrop" id="vsRepostSheet" onclick="if(event.target===this)this.classList.remove('open')">
        <div class="sheet">
          <div class="sheet-hdr">
            <h3>🔁 Repost to Community</h3>
            <button class="close-x" onclick="document.getElementById('vsRepostSheet').classList.remove('open')">✕</button>
          </div>
          <div style="display:flex;flex-direction:column;gap:8px">
            <button type="button" class="dbtn share" style="height:42px;justify-content:flex-start;padding:0 14px;font-size:.82rem" id="vsInstantRepostBtn">⚡ Instant Repost — Share directly to the stream</button>
            <button type="button" class="dbtn" style="height:42px;justify-content:flex-start;padding:0 14px;font-size:.82rem" id="vsQuoteRepostBtn">✍️ Quote Post — Add your own field perspective above it</button>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(sheetsHost);

    wireTabAndModalEvents(vsStage);
  }

  function refreshHandleValidationUI() {
    const isHi = getLang() === "hi";
    const myUid = (profile && profile.uid) || getDeviceUid();
    const inp = document.getElementById("vsInpHandle");
    const badge = document.getElementById("vsHandleBadge");
    const sugRow = document.getElementById("vsHandleSugRow");
    if (!inp || !badge || !sugRow) return;

    const nameVal = document.getElementById("vsInpName")?.value.trim() || "";
    const locVal  = document.getElementById("vsInpLoc")?.value.trim() || "";
    const roleVal = document.querySelector("#vsRoleGrid .vs-role-opt.on")?.getAttribute("data-rid") || "farmer";

    if (!handleManuallyEdited && nameVal) {
      const autoList = buildHandleSuggestions(nameVal, locVal, roleVal, myUid);
      if (autoList[0]) inp.value = autoList[0];
    }

    const clean = inp.value.toLowerCase().replace(/^@+/, "").replace(/[^a-z0-9._]+/g, "");
    if (inp.value !== clean) inp.value = clean;

    const taken = clean.length >= 3 && isHandleTakenLocally(clean, myUid);
    if (clean.length < 3) {
      badge.className = "vs-handle-status err";
      badge.textContent = isHi ? "3+ अक्षर" : "Min 3 chars";
    } else if (taken) {
      badge.className = "vs-handle-status err";
      badge.textContent = isHi ? "⚠️ लिया गया" : "⚠️ Taken";
    } else {
      badge.className = "vs-handle-status ok";
      badge.textContent = isHi ? "✓ उपलब्ध" : "✓ Available";
    }

    const sugs = buildHandleSuggestions(nameVal || "grower", locVal, roleVal, myUid);
    sugRow.innerHTML = sugs.map(s =>
      `<button type="button" class="vs-hsug-chip" data-pick-sug="${esc(s)}">@${esc(s)}</button>`
    ).join("");
    sugRow.querySelectorAll("[data-pick-sug]").forEach(b => {
      b.addEventListener("click", () => {
        handleManuallyEdited = true;
        inp.value = b.getAttribute("data-pick-sug");
        refreshHandleValidationUI();
      });
    });
  }

  function wireTabAndModalEvents(vsStage) {
    const cropBtn = document.getElementById("fpTabCropBtn");
    const newsBtn = document.getElementById("fpTabNewsBtn");
    const vadBtn  = document.getElementById("fpTabVadBtn");

    vadBtn?.addEventListener("click", () => activateVadSambad(true));
    cropBtn?.addEventListener("click", () => { if (isVadActive) deactivateVadSambad("crop"); });
    newsBtn?.addEventListener("click", () => { if (isVadActive) deactivateVadSambad("news"); });

    /* 60fps rAF-throttled scroll handler */
    let lastScrollY = 0;
    let scrollTicking = false;
    vsStage.addEventListener("scroll", () => {
      if (!isVadActive || viewMode === "deck" || scrollTicking) return;
      scrollTicking = true;
      requestAnimationFrame(() => {
        scrollTicking = false;
        if (openMenuId) {
          openMenuId = "";
          vsStage.querySelectorAll(".vs-menu-pop.open").forEach(m => m.classList.remove("open"));
        }
        const sy = vsStage.scrollTop;
        const fab = document.getElementById("vadFabCompose");
        const railW = document.getElementById("vadTopicRailWrap");
        if (sy < 90) {
          fab?.classList.add("fab-hidden");
          railW?.classList.remove("rail-collapsed");
        } else if (sy > lastScrollY + 12) {
          fab?.classList.add("fab-hidden");
          if (sy > 150) railW?.classList.add("rail-collapsed");
        } else if (sy < lastScrollY - 10) {
          fab?.classList.remove("fab-hidden");
          railW?.classList.remove("rail-collapsed");
        }
        lastScrollY = sy;
      });
    }, { passive: true });

    document.addEventListener("click", e => {
      if (openMenuId && !e.target.closest(".vs-hdr-right")) {
        openMenuId = "";
        document.querySelectorAll(".vs-menu-pop.open").forEach(m => m.classList.remove("open"));
      }
      if (!e.target.closest("#vsMentionPop") && e.target.tagName !== "TEXTAREA" && e.target.tagName !== "INPUT") {
        hideMentionPicker();
      }
    });

    /* Live @username auto-suggestion & validation listeners */
    document.getElementById("vsInpName")?.addEventListener("input", refreshHandleValidationUI);
    document.getElementById("vsInpLoc")?.addEventListener("input", refreshHandleValidationUI);
    document.getElementById("vsInpHandle")?.addEventListener("input", () => {
      handleManuallyEdited = true;
      refreshHandleValidationUI();
    });

    /* @mention autocomplete on Composer textarea */
    const compTa = document.getElementById("vsCompText");
    compTa?.addEventListener("keyup", () => handleMentionKeyup(compTa));
    compTa?.addEventListener("blur", () => setTimeout(hideMentionPicker, 180));

    window.addEventListener("keydown", e => {
      if (!isVadActive) return;
      const tag = document.activeElement?.tagName || "";
      if (["ArrowDown", "PageDown", "ArrowUp", "PageUp", "ArrowRight", "ArrowLeft"].includes(e.key)) {
        e.stopImmediatePropagation();
        if (viewMode === "deck" && tag !== "INPUT" && tag !== "TEXTAREA" && !document.querySelector(".sheet-backdrop.open")) {
          e.preventDefault();
          const list = getVisiblePosts();
          if ((e.key === "ArrowDown" || e.key === "PageDown" || e.key === "ArrowRight") && list.length > 1) stepDeckCard(1);
          else if ((e.key === "ArrowUp" || e.key === "PageUp" || e.key === "ArrowLeft") && deckIdx > 0) stepDeckCard(-1);
        }
      }
    }, true);

    initFocusDeckSwipe(vsStage);

    ["selectCrop", "jumpToCropSlide", "openSavedDeck", "jumpToBookmarkKey"].forEach(fn => {
      if (typeof window[fn] === "function" && !window[fn]._vsWrapped) {
        const orig = window[fn];
        window[fn] = function() {
          if (isVadActive) deactivateVadSambad("crop");
          return orig.apply(this, arguments);
        };
        window[fn]._vsWrapped = true;
      }
    });

    const langBtn = document.getElementById("langBtn");
    if (langBtn && typeof MutationObserver !== "undefined") {
      new MutationObserver(() => {
        syncVadChromeLabels();
        if (isVadActive) { renderFilterRail(); renderFeed(); }
      }).observe(langBtn, { childList: true, characterData: true, subtree: true });
    }

    const onAvatarPicked = async e => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      try {
        const uri = await compressImageFile(f, 240, true, 0.84);
        document.getElementById("vsIdAvPrev").src = uri;
      } catch (err) {}
    };
    document.getElementById("vsAvCamInp")?.addEventListener("change", onAvatarPicked);
    document.getElementById("vsAvFileInp")?.addEventListener("change", onAvatarPicked);

    document.getElementById("vsSaveIdBtn")?.addEventListener("click", saveIdentityFromModal);

    document.getElementById("vsPicInp")?.addEventListener("change", async e => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      stopLiveCam();
      const hd = await compressImageFile(f, 1024, false, 0.8);
      const th = await compressImageFile(f, 460, false, 0.74);
      compMedia = {
        type: "image", url: th, thumb: th,
        base64: hd.split(",")[1] || "", mime: "image/jpeg",
        fileName: "vs_pic_" + Date.now() + ".jpg", videoSec: 0
      };
      renderCompMediaPreview();
    });

    document.getElementById("vsPickMusicBtn")?.addEventListener("click", () => {
      if (window.fpMusicStudio && typeof window.fpMusicStudio.openPicker === "function") {
        window.fpMusicStudio.openPicker(track => {
          compMusicTrack = track;
          renderCompMusicPreview();
        });
      }
    });

    document.getElementById("vsVidInp")?.addEventListener("change", async e => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      stopLiveCam();
      try {
        const meta = await inspectVideoFile(f);
        const isHi = getLang() === "hi";
        if (meta.duration > 185) {
          if (typeof showToast === "function") {
            showToast(isHi ? "⚠️ रील 3 मिनट (180 सेकंड) या उससे छोटी चुनें" : "⚠️ Reel must be 3 minutes (180s) or shorter (" + Math.round(meta.duration) + "s)");
          }
          URL.revokeObjectURL(meta.blobUrl);
          e.target.value = "";
          return;
        }
        if (f.size > 22 * 1024 * 1024) {
          /* Zero-crash guard: Keep local blob playback & guide user without ever crashing Apps Script! */
          compMedia = {
            type: "video", url: meta.blobUrl, thumb: "",
            base64: "", mime: f.type || "video/mp4",
            fileName: "vs_reel_" + Date.now() + ".mp4",
            videoSec: Math.min(180, Number(meta.duration.toFixed(1))),
            localLargeFile: true
          };
          renderCompMediaPreview();
          if (typeof showToast === "function") {
            showToast(isHi ? "ℹ️ बड़ी HD फ़ाइल (22MB+): लोकल रील तैयार है (क्लाउड हेतु 720p या लिंक चुनें)" : "ℹ️ Large HD Reel (>22MB): Ready locally (use 720p or link for cloud sync)");
          }
          return;
        }
        const b64 = await fileToBase64Raw(f);
        compMedia = {
          type: "video", url: meta.blobUrl, thumb: "",
          base64: b64, mime: f.type || "video/mp4",
          fileName: "vs_reel_" + Date.now() + ".mp4",
          videoSec: Math.min(180, Number(meta.duration.toFixed(1)))
        };
        renderCompMediaPreview();
      } catch (err) {}
    });

    document.getElementById("vsTogglePollBtn")?.addEventListener("click", () => {
      compPollEnabled = !compPollEnabled;
      document.getElementById("vsPollBuilderBox").style.display = compPollEnabled ? "block" : "none";
    });
    document.getElementById("vsRemovePollBtn")?.addEventListener("click", () => {
      compPollEnabled = false;
      document.getElementById("vsPollBuilderBox").style.display = "none";
    });

    document.getElementById("vsOpenCamBtn")?.addEventListener("click", toggleLive10sCam);
    document.getElementById("vsCamStartStopBtn")?.addEventListener("click", startOrStop10sRecording);
    document.getElementById("vsCamCancelBtn")?.addEventListener("click", stopLiveCam);
    document.getElementById("vsPublishBtn")?.addEventListener("click", publishPostFromModal);

    document.getElementById("vsInstantRepostBtn")?.addEventListener("click", () => executeRepost(false));
    document.getElementById("vsQuoteRepostBtn")?.addEventListener("click", () => executeRepost(true));

    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") flushImpressionsBatch();
    });
  }

  function initFocusDeckSwipe(stage) {
    /* TRUE 3D LEFT <-> RIGHT SWIPE ENGINE IN COMMUNITY
       - In 'Flip' (3D Card Mode): Swiping Left/Right flips cards in 3D (rotateY)
       - In 'Feed' / 'Reels' / 'Peers' / 'Messages': Swiping Left/Right rotates stage in 3D
         with floating preview pill to glide across Community sub-tabs! */
    const SWIPE_FILTERS = ["all", "videos", "peers", "inbox", "music", "polls", "pinned"];
    let sx = 0, sy = 0, t0 = 0;
    let pointerActive = false;
    let lockedAxis = null; // "x" | "y"
    let lastDx = 0;
    let animLock = false;

    function getNeighborFilterObj(dir) {
      const curI = Math.max(0, SWIPE_FILTERS.indexOf(activeFilter));
      const nxtId = SWIPE_FILTERS[(curI + dir + SWIPE_FILTERS.length) % SWIPE_FILTERS.length];
      return FILTERS.find(f => f.id === nxtId) || FILTERS[0];
    }

    function get3DTarget() {
      if (viewMode === "deck") return stage.querySelector(".vs-deck-card-slot .vs-card");
      return stage.firstElementChild;
    }

    stage.addEventListener("touchstart", e => {
      if (!isVadActive || animLock || e.touches.length !== 1) return;
      if (e.target.closest("input, textarea, select, .vs-stories-rail, .vs-quick-chips, .vs-react-pills, [data-no-3dswipe]")) return;
      sx = e.touches[0].clientX;
      sy = e.touches[0].clientY;
      t0 = Date.now();
      lastDx = 0;
      lockedAxis = null;
      pointerActive = true;
    }, { passive: true });

    stage.addEventListener("touchmove", e => {
      if (!pointerActive || !isVadActive || animLock || e.touches.length !== 1) return;
      const dx = e.touches[0].clientX - sx;
      const dy = e.touches[0].clientY - sy;

      if (!lockedAxis) {
        if (Math.hypot(dx, dy) < 12) return;
        lockedAxis = (Math.abs(dx) > Math.abs(dy) * 1.22) ? "x" : "y";
      }
      if (lockedAxis !== "x") return;

      if (e.cancelable) e.preventDefault();
      lastDx = dx;
      const target = get3DTarget();
      const pill = document.getElementById("vs3DSwipePill");
      const dir = dx < 0 ? 1 : -1; // swipe left -> next (1), swipe right -> prev (-1)
      const clampedDx = Math.max(-180, Math.min(180, dx));
      const rotY = (clampedDx / 180) * 24; // Smooth 3D Y-axis rotation up to ±24deg
      const depthZ = Math.abs(clampedDx) * 0.36;

      if (target) {
        target.style.transition = "none";
        target.style.transformOrigin = dx < 0 ? "left center" : "right center";
        target.style.transform = `perspective(1350px) translate3d(${(dx * 0.56).toFixed(1)}px, 0, -${depthZ.toFixed(1)}px) rotateY(${rotY.toFixed(2)}deg)`;
      }

      if (pill && Math.abs(dx) > 24) {
        const isHi = getLang() === "hi";
        if (viewMode === "deck") {
          const list = getVisiblePosts();
          const nxtCard = ((deckIdx + dir + list.length) % Math.max(1, list.length)) + 1;
          pill.className = `vs-3d-pill ${dir === 1 ? "right" : "left"} show`;
          pill.innerHTML = dir === 1
            ? `<span>${isHi ? "कार्ड" : "Card"} ${nxtCard}</span> ${ic("arrowRight", 14)}`
            : `${ic("arrowLeft", 14)} <span>${isHi ? "कार्ड" : "Card"} ${nxtCard}</span>`;
        } else {
          const nf = getNeighborFilterObj(dir);
          pill.className = `vs-3d-pill ${dir === 1 ? "right" : "left"} show`;
          pill.innerHTML = dir === 1
            ? `${ic(nf.icKey, 14)} <span>${esc(isHi ? nf.hi : nf.en)}</span> ${ic("arrowRight", 13)}`
            : `${ic("arrowLeft", 13)} ${ic(nf.icKey, 14)} <span>${esc(isHi ? nf.hi : nf.en)}</span>`;
        }
      }
    }, { passive: false });

    function finish3DGesture() {
      if (!pointerActive) return;
      pointerActive = false;
      const pill = document.getElementById("vs3DSwipePill");
      if (pill) pill.classList.remove("show");
      if (lockedAxis !== "x") { lockedAxis = null; return; }
      lockedAxis = null;

      const elapsed = Math.max(1, Date.now() - t0);
      const commit = Math.abs(lastDx) > 56 || (elapsed < 250 && Math.abs(lastDx) > 28);
      const target = get3DTarget();
      const dir = lastDx < 0 ? 1 : -1;

      if (!commit) {
        if (target) {
          target.style.transition = "transform 0.24s cubic-bezier(0.22,1,0.36,1)";
          target.style.transform = "none";
          setTimeout(() => { if (target) { target.style.transition = ""; target.style.transform = ""; } }, 250);
        }
        return;
      }

      animLock = true;
      if (target) {
        target.style.transition = "transform 0.18s ease-in, opacity 0.16s ease";
        target.style.transform = `perspective(1350px) translate3d(${dir === 1 ? "-75%" : "75%"}, 0, -90px) rotateY(${dir === 1 ? "-34deg" : "34deg"})`;
        target.style.opacity = "0.28";
      }

      setTimeout(() => {
        if (viewMode === "deck") {
          stepDeckCard(dir);
        } else {
          const nf = getNeighborFilterObj(dir);
          activeFilter = nf.id;
          filterMemberUid = "";
          renderFilterRail();
          renderFeed();
          const incoming = get3DTarget();
          if (incoming) {
            incoming.style.transition = "none";
            incoming.style.transformOrigin = dir === 1 ? "right center" : "left center";
            incoming.style.transform = `perspective(1350px) translate3d(${dir === 1 ? "58%" : "-58%"}, 0, -70px) rotateY(${dir === 1 ? "28deg" : "-28deg"})`;
            incoming.style.opacity = "0.4";
            void incoming.offsetWidth;
            incoming.style.transition = "transform 0.28s cubic-bezier(0.22,1,0.36,1), opacity 0.24s ease";
            incoming.style.transform = "none";
            incoming.style.opacity = "1";
            setTimeout(() => {
              if (incoming) { incoming.style.transition = ""; incoming.style.transform = ""; incoming.style.opacity = ""; }
            }, 295);
          }
        }
        try { if (navigator.vibrate) navigator.vibrate(7); } catch (err) {}
        animLock = false;
      }, 170);
    }

    stage.addEventListener("touchend", finish3DGesture, { passive: true });
    stage.addEventListener("touchcancel", finish3DGesture, { passive: true });
  }

  function stepDeckCard(dir) {
    const list = getVisiblePosts();
    if (!list.length) return;
    let nxt = deckIdx + dir;
    if (nxt >= list.length) nxt = 0;
    if (nxt < 0) nxt = list.length - 1;
    deckIdx = nxt;
    renderFeed();
    const card = document.querySelector(".vs-deck-card-slot .vs-card");
    if (card) {
      card.style.transition = "none";
      card.style.transformOrigin = dir === 1 ? "right center" : "left center";
      card.style.transform = `perspective(1350px) translate3d(${dir === 1 ? "46%" : "-46%"}, 0, -60px) rotateY(${dir === 1 ? "26deg" : "-26deg"})`;
      card.style.opacity = "0.45";
      void card.offsetWidth;
      card.style.transition = "transform 0.26s cubic-bezier(0.22,1,0.36,1), opacity 0.22s ease";
      card.style.transform = "none";
      card.style.opacity = "1";
    }
  }

  function syncVadChromeLabels() {
    const isHi = getLang() === "hi";
    const cLbl = document.getElementById("fpLblCropTab");
    const nLbl = document.getElementById("fpLblNewsTab");
    const vLbl = document.getElementById("fpLblVadTab");
    const fabL = document.getElementById("vsFabLbl");
    if (cLbl) cLbl.textContent = isHi ? "फ़सल गाइड" : "Crop Guide";
    if (nLbl) nLbl.textContent = isHi ? "60w ख़बरें" : "60w News";
    if (vLbl) vLbl.textContent = isHi ? "समुदाय" : "Community";
    if (fabL) fabL.textContent = isHi ? "पोस्ट +" : "Post +";
    updateTabCount();
  }

  function updateTabCount() {
    const b = document.getElementById("fpVadCntBadge");
    if (b) b.textContent = posts.length;
  }

  function activateVadSambad(pushHash) {
    if (window.fpLiveNews && typeof window.fpLiveNews.closeForVad === "function") {
      window.fpLiveNews.closeForVad();
    }
    if (window.fpMusicStudio && typeof window.fpMusicStudio.hideForOtherTab === "function") {
      window.fpMusicStudio.hideForOtherTab();
    }
    isVadActive = true;
    document.body.setAttribute("data-vertical", "vad");
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute("content", "#091332");
    document.getElementById("vadTopicRailWrap")?.classList.remove("rail-collapsed");

    document.getElementById("fpTabCropBtn")?.classList.remove("on");
    document.getElementById("fpTabNewsBtn")?.classList.remove("on");
    document.getElementById("fpTabVadBtn")?.classList.add("on");

    [".crop-rail-wrap", ".mandi-strip", "#stageWrap", "#rail", "#newsTopicRailWrap", "#liveNewsStage", "#newsRail"].forEach(sel => {
      const el = document.querySelector(sel);
      if (el) el.style.display = "none";
    });

    const stage = document.getElementById("vadSambadStage");
    document.getElementById("vadTopicRailWrap").style.display = "block";
    stage.style.display = viewMode === "deck" ? "flex" : "block";
    stage.classList.toggle("deck-mode", viewMode === "deck");

    const fab = document.getElementById("vadFabCompose");
    if (fab) {
      fab.style.display = viewMode === "deck" ? "none" : "inline-flex";
      if (stage.scrollTop < 120) fab.classList.add("fab-hidden");
    }

    if (pushHash) {
      try { history.replaceState(null, "", location.pathname + location.search + "#tab=community"); } catch (e) {}
    }
    renderFilterRail();
    renderFeed();
    syncRemoteFeedQuiet();
    if (window.fpAnalytics && typeof window.fpAnalytics.track === "function") {
      window.fpAnalytics.track("community_open", { card: activeFilter });
    }
  }

  function deactivateVadSambad(targetMode) {
    isVadActive = false;
    hideMentionPicker();
    stopAllCanvasAndVideos(); if (window.fpCommunityReels && window.fpCommunityReels.stop) window.fpCommunityReels.stop();
    flushImpressionsBatch();
    document.getElementById("fpTabVadBtn")?.classList.remove("on");
    document.getElementById("vadTopicRailWrap").style.display = "none";
    document.getElementById("vadSambadStage").style.display   = "none";
    document.getElementById("vadFabCompose").style.display    = "none";

    if (targetMode === "crop") {
      document.body.setAttribute("data-vertical", "crop");
      const metaTheme = document.querySelector('meta[name="theme-color"]');
      if (metaTheme) metaTheme.setAttribute("content", "#052519");
      document.getElementById("fpTabCropBtn")?.classList.add("on");
      [".crop-rail-wrap", ".mandi-strip", "#stageWrap", "#rail"].forEach(sel => {
        const el = document.querySelector(sel);
        if (el) el.style.display = "";
      });
      if (typeof syncUrlHashQuietly === "function") syncUrlHashQuietly();
    }
  }

  /* ---------------- Global @username Identity Studio ---------------- */
  function openIdentityModal() {
    const isHi = getLang() === "hi";
    let selRole = (profile && profile.role) || "farmer";
    handleManuallyEdited = Boolean(profile && profile.username);

    document.getElementById("vsIdSheetTitle").textContent = isHi ? "🪪 @username और प्रोफ़ाइल पहचान" : "🪪 Global @username & Profile";
    document.getElementById("vsLblDispName").textContent  = isHi ? "प्रदर्शित नाम (Display Name) *" : "Display Name *";
    document.getElementById("vsLblUsername").textContent  = isHi ? "यूनिक @username * (आपका ग्लोबल टैग व लिंक)" : "Unique @username * (Your Global Link & Tag)";
    document.getElementById("vsLblHeadline").textContent  = isHi ? "परिचय / विशेषज्ञता *" : "Headline / Expertise *";
    document.getElementById("vsLblRegion").textContent    = isHi ? "शहर / जिला" : "Region / City";
    document.getElementById("vsLblCrops").textContent     = isHi ? "प्रमुख फ़सलें" : "Primary Crops";
    document.getElementById("vsSaveIdBtn").textContent    = isHi ? "✓ @username सेव करें" : "✓ Claim @username & Save";

    const avPrev = document.getElementById("vsIdAvPrev");
    const avRing = document.getElementById("vsIdAvRing");
    avPrev.src = (profile && profile.avatar) || PRESET_AVATARS[0];
    avRing.className = `vs-av-ring lg role-${selRole}`;

    const presetsBox = document.getElementById("vsAvPresetsBox");
    presetsBox.innerHTML = PRESET_AVATARS.map(u =>
      `<button type="button" class="vs-av-pbtn ${avPrev.src === u ? "on" : ""}" data-av="${esc(u)}"><img src="${esc(u)}" alt=""></button>`
    ).join("");
    presetsBox.querySelectorAll("[data-av]").forEach(btn => {
      btn.addEventListener("click", () => {
        avPrev.src = btn.getAttribute("data-av");
        presetsBox.querySelectorAll(".vs-av-pbtn").forEach(x => x.classList.toggle("on", x === btn));
      });
    });

    const rGrid = document.getElementById("vsRoleGrid");
    function paintRoles() {
      rGrid.innerHTML = ROLES.map(r =>
        `<div class="vs-role-opt ${r.id === selRole ? "on" : ""}" data-rid="${r.id}">${r.icon} ${isHi ? r.hi : r.en}</div>`
      ).join("");
      rGrid.querySelectorAll("[data-rid]").forEach(el => {
        el.addEventListener("click", () => {
          selRole = el.getAttribute("data-rid");
          avRing.className = `vs-av-ring lg role-${selRole}`;
          paintRoles();
          refreshHandleValidationUI();
        });
      });
    }
    paintRoles();

    const curDist = document.getElementById("dist")?.value || "Jaipur";
    const curSt = (typeof stateCode !== "undefined" && stateCode) ? stateCode : "RJ";
    document.getElementById("vsInpName").value   = (profile && profile.name) || "";
    document.getElementById("vsInpHandle").value = (profile && profile.username) || "";
    document.getElementById("vsInpPos").value    = (profile && profile.position) || "";
    document.getElementById("vsInpCrops").value  = (profile && profile.crops) || "";
    document.getElementById("vsInpLoc").value    = (profile && profile.location) || `${curDist}, ${curSt}`;
    document.getElementById("vsInpWa").value     = (profile && profile.whatsapp) || "";
    document.getElementById("vsInpLi").value     = (profile && profile.linkedin) || "";
    document.getElementById("vsInpYt").value     = (profile && profile.youtube) || "";
    document.getElementById("vsInpSoc").value    = (profile && profile.social) || "";

    refreshHandleValidationUI();
    document.getElementById("vsIdentitySheet").classList.add("open");
  }

  async function saveIdentityFromModal() {
    const isHi = getLang() === "hi";
    const myUid = (profile && profile.uid) || getDeviceUid();
    const name = document.getElementById("vsInpName").value.trim();
    const pos  = document.getElementById("vsInpPos").value.trim();
    const rawH = document.getElementById("vsInpHandle").value.trim();
    const handle = normalizeHandle(rawH, name, myUid);

    if (!name || !pos) {
      if (typeof showToast === "function") showToast(isHi ? "कृपया नाम और परिचय लिखें" : "Please enter your Display Name and Headline");
      return;
    }
    if (handle.length < 3 || isHandleTakenLocally(handle, myUid)) {
      if (typeof showToast === "function") showToast(isHi ? "कृपया नीचे दिए गए उपलब्ध @username में से चुनें" : "Please pick an available @username chip");
      return;
    }
    if (!document.getElementById("vsTermsChk").checked) {
      if (typeof showToast === "function") showToast(isHi ? "कृपया समुदाय नियम स्वीकार करें" : "Please accept the community guidelines");
      return;
    }

    const activeRoleEl = document.querySelector("#vsRoleGrid .vs-role-opt.on");
    const role = activeRoleEl ? activeRoleEl.getAttribute("data-rid") : "farmer";
    const loc  = document.getElementById("vsInpLoc").value.trim() || "India";
    const rawPin = document.getElementById("vsInpPin").value.trim();
    const pHash = rawPin ? hashPin(rawPin) : ((profile && profile.pinHash) || "");

    profile = {
      uid: myUid,
      username: handle,
      name: name,
      role: role,
      position: pos,
      crops: (document.getElementById("vsInpCrops")?.value || "").trim(),
      location: loc,
      avatar: document.getElementById("vsIdAvPrev").src || PRESET_AVATARS[0],
      whatsapp: document.getElementById("vsInpWa").value.replace(/\D+/g, "").slice(-10),
      linkedin: document.getElementById("vsInpLi").value.trim(),
      youtube: document.getElementById("vsInpYt").value.trim(),
      social: document.getElementById("vsInpSoc").value.trim(),
      pinHash: pHash,
      verified: Boolean(profile && profile.verified)
    };
    try { localStorage.setItem(VS_PROFILE_KEY, JSON.stringify(profile)); } catch (e) {}

    /* Sync existing authored posts in memory with updated @username & avatar */
    posts.forEach(p => {
      if (p.uid === profile.uid) {
        p.authorName = profile.name;
        p.username = profile.username;
        p.authorAvatar = profile.avatar;
        p.role = profile.role;
        p.position = profile.position;
      }
    });
    saveLocalPosts();

    document.getElementById("vsIdentitySheet").classList.remove("open");
    if (typeof window.syncGlobalTopIdentityChip === "function") window.syncGlobalTopIdentityChip();
    renderFeed();
    if (typeof showToast === "function") {
      showToast(isHi ? `✓ @${handle} आपकी पहचान सेव हो गई!` : `✓ Claimed @${handle}! Profile saved.`);
    }

    const parts = loc.split(",");
    const resp = await postGas({
      action: "vs_profile_upsert",
      uid: profile.uid, username: profile.username, name: profile.name, role: profile.role,
      position: profile.position, district: (parts[0] || "").trim(),
      state: (parts[1] || "RJ").trim(), avatar: profile.avatar,
      whatsapp: profile.whatsapp, linkedin: profile.linkedin,
      youtube: profile.youtube, social: profile.social, pinHash: pHash
    });
    if (resp && !resp.ok && resp.code === "HANDLE_TAKEN" && resp.suggestion) {
      profile.username = resp.suggestion;
      try { localStorage.setItem(VS_PROFILE_KEY, JSON.stringify(profile)); } catch (e) {}
      renderFeed();
      if (typeof showToast === "function") showToast(`Assigned available handle @${profile.username}`);
    } else if (resp && resp.ok && resp.verified) {
      profile.verified = true;
      try { localStorage.setItem(VS_PROFILE_KEY, JSON.stringify(profile)); } catch (e) {}
      renderFeed();
    }
  }

  /* ---------------- Live 10s Cam, Poll Builder & Fast Composer ---------------- */
  async function toggleLive10sCam() {
    const box = document.getElementById("vsLiveCamBox");
    if (box.style.display === "block") { stopLiveCam(); return; }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === "undefined") {
      document.getElementById("vsVidInp")?.click();
      return;
    }
    try {
      camStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment", width: { ideal: 640 }, height: { ideal: 480 } },
        audio: true
      });
      document.getElementById("vsCamPreviewVid").srcObject = camStream;
      box.style.display = "block";
      document.getElementById("vsCamTimerLbl").textContent = "🔴 Ready (Up to 3:00 min Reel)";
      document.getElementById("vsCamStartStopBtn").textContent = "⏺ Start Reel";
    } catch (e) {
      document.getElementById("vsVidInp")?.click();
    }
  }

  function startOrStop10sRecording() {
    if (!camStream) return;
    if (mediaRecorder && mediaRecorder.state === "recording") { mediaRecorder.stop(); return; }
    const chunks = [];
    const mime = MediaRecorder.isTypeSupported("video/webm;codecs=vp8") ? "video/webm;codecs=vp8" : "video/mp4";
    mediaRecorder = new MediaRecorder(camStream, { mimeType: mime, videoBitsPerSecond: 420000 });
    const tStart = Date.now();
    mediaRecorder.ondataavailable = ev => { if (ev.data && ev.data.size > 0) chunks.push(ev.data); };
    mediaRecorder.onstop = async () => {
      clearInterval(camTimerInt);
      const sec = Math.min(180, Math.max(1, Number(((Date.now() - tStart) / 1000).toFixed(1))));
      const blob = new Blob(chunks, { type: mediaRecorder.mimeType || "video/webm" });
      const bUrl = URL.createObjectURL(blob);
      const b64 = await fileToBase64Raw(blob);
      compMedia = {
        type: "video", url: bUrl, thumb: "",
        base64: b64, mime: blob.type || "video/webm",
        fileName: "vs_live10s_" + Date.now() + ".webm", videoSec: sec
      };
      stopLiveCam();
      renderCompMediaPreview();
    };
    mediaRecorder.start(250);
    document.getElementById("vsCamStartStopBtn").textContent = "⏹ Stop & Use";
    camTimerInt = setInterval(() => {
      const el = (Date.now() - tStart) / 1000;
      const mm = Math.floor(el / 60), ss = String(Math.floor(el % 60)).padStart(2, "0");
      document.getElementById("vsCamTimerLbl").textContent = `🔴 ${mm}:${ss} / 3:00`;
      if (el >= 180 && mediaRecorder && mediaRecorder.state === "recording") mediaRecorder.stop();
    }, 100);
  }

  function stopLiveCam() {
    clearInterval(camTimerInt);
    if (mediaRecorder && mediaRecorder.state === "recording") { try { mediaRecorder.stop(); } catch (e) {} }
    if (camStream) { camStream.getTracks().forEach(t => t.stop()); camStream = null; }
    const box = document.getElementById("vsLiveCamBox");
    if (box) box.style.display = "none";
  }

  function populateComposerCrops() {
    const sel = document.getElementById("vsCompCrop");
    if (!sel || sel.options.length > 2) return;
    const list = (typeof CROPS !== "undefined" && Array.isArray(CROPS)) ? CROPS : [];
    list.forEach(c => {
      const opt = document.createElement("option");
      opt.value = c.id;
      opt.textContent = `${c.icon} ${c.name.en} (${c.name.hi})`;
      sel.appendChild(opt);
    });
  }

  function renderIntentChipsBar(selectedIntent) {
    const isHi = getLang() === "hi";
    const bar = document.getElementById("vsIntentChipsBar");
    const sel = document.getElementById("vsCompIntent");
    if (!bar || !sel) return;
    sel.value = selectedIntent || "hack";
    bar.innerHTML = INTENTS.map(it =>
      `<button type="button" class="vs-ichip ${it.id === sel.value ? "on" : ""}" data-ipick="${it.id}">${isHi ? it.hi : it.en}</button>`
    ).join("");
    bar.querySelectorAll("[data-ipick]").forEach(b => {
      b.addEventListener("click", () => renderIntentChipsBar(b.getAttribute("data-ipick")));
    });
  }

  function fmtDurClock(secVal) {
    const tot = Math.max(1, Math.round(Number(secVal || 10)));
    const m = Math.floor(tot / 60);
    const s = String(tot % 60).padStart(2, "0");
    return `${m}:${s}`;
  }

  function parseExternalReelEmbed(rawUrl) {
    const u = String(rawUrl || "").trim();
    if (!u) return "";
    let m = u.match(/(?:youtube\.com\/(?:shorts\/|watch\?v=|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{6,15})/);
    if (m && m[1]) return `https://www.youtube.com/embed/${m[1]}?rel=0&playsinline=1`;
    m = u.match(/drive\.google\.com\/file\/d\/([A-Za-z0-9_-]{10,})/);
    if (m && m[1]) return `https://drive.google.com/file/d/${m[1]}/preview`;
    return "";
  }

  function renderCompMusicPreview() {
    const box = document.getElementById("vsMusicPrevBox");
    if (!box) return;
    if (!compMusicTrack) { box.style.display = "none"; box.innerHTML = ""; return; }
    box.style.display = "block";
    if (compMusicTrack.spotifyId) {
      box.innerHTML = `
        <div style="position:relative">
          <div class="vs-spotify-embed-wrap" style="margin:0">
            <iframe src="https://open.spotify.com/embed/track/${esc(compMusicTrack.spotifyId)}?utm_source=generator&theme=0" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy"></iframe>
          </div>
          <button type="button" class="dbtn" style="position:absolute;top:6px;right:6px;height:24px;padding:0 8px;width:auto;background:#000;color:#fff" id="vsClrMusicBtn">✕</button>
        </div>`;
    } else {
      const art = compMusicTrack.artUrl || "./icon-192.png";
      const isCompPlaying = Boolean(window.fpMusicStudio && window.fpMusicStudio.isPlayingTrack && window.fpMusicStudio.isPlayingTrack(compMusicTrack.id, "composer"));
      box.innerHTML = `
        <div class="vs-song-card ${isCompPlaying ? "playing" : ""}" style="margin:0;cursor:pointer" id="vsCompSongCard">
          <div class="vs-song-art-wrap">
            <img src="${esc(art)}" alt="">
            <span class="vs-song-play-ov">${isCompPlaying ? "⏸" : "▶"}</span>
          </div>
          <div class="vs-song-meta">
            <div class="vs-song-title">
              ${isCompPlaying ? '<span class="vs-eq-bars"><i></i><i></i><i></i></span>' : "<span>🎵</span>"}
              <span>${esc(compMusicTrack.title)}</span>
            </div>
            <div class="vs-song-artist">${esc(compMusicTrack.artist || compMusicTrack.sub || "Tap to preview sound")} • <b>${isCompPlaying ? "Playing 🔊" : "Tap to Play"}</b></div>
          </div>
          <button type="button" class="vs-spotify-open" style="background:#334155;color:#fff" id="vsClrMusicBtn">✕</button>
        </div>`;
    }
    document.getElementById("vsCompSongCard")?.addEventListener("click", async e => {
      if (e.target.closest("#vsClrMusicBtn")) return;
      if (window.fpMusicStudio && compMusicTrack) {
        await window.fpMusicStudio.toggleTrackFromPost(compMusicTrack, "composer");
        renderCompMusicPreview();
      }
    });
    document.getElementById("vsClrMusicBtn")?.addEventListener("click", e => {
      e.stopPropagation();
      if (window.fpMusicStudio && window.fpMusicStudio.stop) window.fpMusicStudio.stop();
      compMusicTrack = null;
      renderCompMusicPreview();
    });
  }

  function openComposeModal(initialMode, presetObj) {
    const isHi = getLang() === "hi";
    if (!profile || !profile.name) {
      openIdentityModal();
      if (typeof showToast === "function") {
        showToast(isHi ? "पोस्ट करने हेतु पहले अपना @username चुनें" : "Claim your @username first to post in Community");
      }
      return;
    }
    populateComposerCrops();
    const editPost = (presetObj && presetObj.editPost) || null;
    editingPostId = editPost ? editPost.id : "";

    if (editPost) {
      compMedia = {
        type: editPost.mediaType || "none",
        url: editPost.mediaUrl || "",
        thumb: editPost.mediaThumb || "",
        embedUrl: editPost.embedUrl || "",
        base64: "", mime: "", fileName: "",
        videoSec: editPost.videoSec || 0
      };
      compMusicTrack = editPost.musicTrack ? Object.assign({}, editPost.musicTrack) : null;
      compQuotePost = editPost.quote || null;
      compPollEnabled = Boolean(editPost.poll);
      document.getElementById("vsCompTitle").textContent = isHi ? "✏️ पोस्ट संपादित करें (Edit)" : "✏️ Edit Your Post";
      document.getElementById("vsPublishBtn").textContent = isHi ? "✓ बदलाव सेव करें" : "✓ Save Changes";
      renderIntentChipsBar(editPost.intent || "hack");
      document.getElementById("vsCompText").value = locText(editPost.text);
      document.getElementById("vsCompTopic").value = editPost.topic || "yield";
      document.getElementById("vsCompCrop").value = editPost.cropTag || "";
      document.getElementById("vsVidLinkInp").value = "";
      if (editPost.poll) {
        document.getElementById("vsPollQInp").value = locText(editPost.poll.q);
        (editPost.poll.opts || []).slice(0, 4).forEach((o, idx) => {
          const el = document.getElementById("vsPollOpt" + (idx + 1));
          if (el) el.value = locText(o);
        });
      }
    } else {
      compMedia = { type: "none", url: "", thumb: "", base64: "", mime: "", fileName: "", videoSec: 0 };
      compQuotePost = (presetObj && presetObj.quote) || null;
      compMusicTrack = (presetObj && presetObj.musicTrack) ? Object.assign({}, presetObj.musicTrack) : null;
      compPollEnabled = initialMode === "poll";

      document.getElementById("vsCompTitle").textContent = isHi ? "✍️ नई रील / समुदाय पोस्ट" : "✍️ New Post / 2–3m Reel";
      document.getElementById("vsPublishBtn").textContent = isHi ? "🚀 प्रकाशित करें" : "🚀 Publish Post";
      renderIntentChipsBar((presetObj && presetObj.intent) || "hack");

      document.getElementById("vsCompText").value = (presetObj && presetObj.text) || "";
      document.getElementById("vsVidLinkInp").value = "";
      document.getElementById("vsPollQInp").value = "";
      ["vsPollOpt1", "vsPollOpt2", "vsPollOpt3", "vsPollOpt4"].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = "";
      });
      if (presetObj && presetObj.topic) document.getElementById("vsCompTopic").value = presetObj.topic;
      if (presetObj && presetObj.crop)  document.getElementById("vsCompCrop").value = presetObj.crop;
    }

    document.getElementById("vsPollBuilderBox").style.display = compPollEnabled ? "block" : "none";
    renderCompMusicPreview();
    renderCompMediaPreview();

    const qBox = document.getElementById("vsQuotePrevBox");
    if (compQuotePost) {
      qBox.style.display = "block";
      qBox.innerHTML = `<div class="vs-quote-card" style="margin:0"><div style="font-size:.73rem;font-weight:800">🔁 @${esc(compQuotePost.username || "peer")} (${esc(compQuotePost.authorName)})</div><div style="font-size:.75rem;color:#475569">${esc(locText(compQuotePost.text).slice(0, 130))}</div></div>`;
    } else {
      qBox.style.display = "none";
      qBox.innerHTML = "";
    }

    document.getElementById("vsComposeSheet").classList.add("open");
    if (!editPost) {
      if (initialMode === "photo") setTimeout(() => document.getElementById("vsPicInp")?.click(), 120);
      if (initialMode === "video") setTimeout(() => document.getElementById("vsVidInp")?.click(), 120);
      if (initialMode === "poll")  setTimeout(() => document.getElementById("vsPollQInp")?.focus(), 120);
      if (initialMode === "music") {
        setTimeout(() => {
          if (window.fpMusicStudio && typeof window.fpMusicStudio.openPicker === "function") {
            window.fpMusicStudio.openPicker(track => {
              compMusicTrack = track;
              renderCompMusicPreview();
            });
          }
        }, 140);
      }
    }
  }

  function closeComposer() {
    editingPostId = "";
    hideMentionPicker();
    stopLiveCam();
    document.getElementById("vsComposeSheet")?.classList.remove("open");
  }

  function renderCompMediaPreview() {
    const box = document.getElementById("vsMediaPrevBox");
    if (!box) return;
    if (compMedia.type === "none" || !compMedia.url) { box.style.display = "none"; box.innerHTML = ""; return; }
    box.style.display = "block";
    if (compMedia.type === "image") {
      box.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;font-size:.74rem;font-weight:800;color:#065f46"><span>🖼️ Photo Attached</span><button type="button" class="dbtn" style="height:24px;padding:0 8px" id="vsClrMediaBtn">✕</button></div><img src="${esc(compMedia.url)}" style="width:100%;max-height:160px;object-fit:cover;border-radius:9px">`;
    } else {
      const durLbl = fmtDurClock(compMedia.videoSec || 60);
      const extEmbed = parseExternalReelEmbed(compMedia.url);
      box.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;font-size:.74rem;font-weight:800;color:#065f46"><span>🎬 Reel Attached (${durLbl} / max 3:00) ✓</span><button type="button" class="dbtn" style="height:24px;padding:0 8px" id="vsClrMediaBtn">✕</button></div>` +
        (extEmbed
          ? `<iframe src="${esc(extEmbed)}" style="width:100%;height:165px;border:none;border-radius:9px" allowfullscreen></iframe>`
          : `<div style="position:relative"><video id="vsCompVidEl" src="${esc(compMedia.url)}" muted loop autoplay playsinline style="width:100%;max-height:165px;object-fit:cover;border-radius:9px;display:block"></video><button type="button" id="vsCompVidMuteBtn" style="position:absolute;right:8px;bottom:8px;background:rgba(0,0,0,.72);color:#fff;border:1px solid rgba(255,255,255,.3);border-radius:999px;padding:4px 10px;font-size:.68rem;font-weight:800;cursor:pointer">🔇 Tap for Reel Sound</button></div>`);
    }
    document.getElementById("vsCompVidMuteBtn")?.addEventListener("click", function() {
      const v = document.getElementById("vsCompVidEl");
      if (!v) return;
      v.muted = !v.muted;
      v.volume = 1.0;
      if (!v.muted) v.play().catch(() => {});
      this.textContent = v.muted ? "🔇 Tap for Reel Sound" : "🔊 Sound ON";
    });
    document.getElementById("vsClrMediaBtn")?.addEventListener("click", () => {
      compMedia = { type: "none", url: "", thumb: "", base64: "", mime: "", fileName: "", videoSec: 0 };
      renderCompMediaPreview();
    });
  }

  function deleteOwnPost(postId) {
    const isHi = getLang() === "hi";
    const p = posts.find(x => x.id === postId);
    if (!p) return;
    const msg = isHi ? "क्या आप वाकई अपनी यह पोस्ट हटाना चाहते हैं?" : "Delete this post permanently from Community?";
    if (!window.confirm(msg)) return;

    if (!deletedIds.includes(postId)) deletedIds.push(postId);
    try { localStorage.setItem("fp_vs_deleted_v22", JSON.stringify(deletedIds.slice(-200))); } catch (e) {}
    posts = posts.filter(x => x.id !== postId);
    saveLocalPosts();
    updateTabCount();
    renderFilterRail();
    renderFeed();
    if (typeof showToast === "function") showToast(isHi ? "🗑️ पोस्ट हटा दी गई" : "🗑️ Post deleted");
    postGas({ action: "vs_engage", kind: "delete_own_post", postId: postId, uid: (profile && profile.uid) || getDeviceUid() });
  }

  function deleteOwnComment(postId, commentId) {
    const isHi = getLang() === "hi";
    const p = posts.find(x => x.id === postId);
    if (!p || !Array.isArray(p.comments)) return;
    p.comments = p.comments.filter(c => c.id !== commentId);
    p.commentsCount = p.comments.length;
    saveLocalPosts();
    renderFeed();
    if (typeof showToast === "function") showToast(isHi ? "🗑️ टिप्पणी हटाई गई" : "🗑️ Reply deleted");
    postGas({ action: "vs_engage", kind: "delete_own_comment", postId: postId, commentId: commentId, uid: (profile && profile.uid) || getDeviceUid() });
  }

  async function publishPostFromModal() {
    const isHi = getLang() === "hi";
    const txt = document.getElementById("vsCompText").value.trim();
    const extVid = document.getElementById("vsVidLinkInp").value.trim();
    if (compMedia.type === "none" && extVid) {
      const emb = parseExternalReelEmbed(extVid);
      compMedia = {
        type: "video", url: extVid, embedUrl: emb, thumb: "",
        base64: "", mime: "video/mp4", fileName: "", videoSec: 120
      };
    }

    let pollObj = null;
    if (compPollEnabled) {
      const pq = document.getElementById("vsPollQInp").value.trim();
      const existingPostForPoll = editingPostId ? posts.find(x => x.id === editingPostId) : null;
      const rawOpts = ["vsPollOpt1", "vsPollOpt2", "vsPollOpt3", "vsPollOpt4"]
        .map(id => document.getElementById(id)?.value.trim() || "")
        .filter(Boolean);
      if (!pq || rawOpts.length < 2) {
        if (typeof showToast === "function") showToast(isHi ? "राय प्रश्न और कम से कम 2 विकल्प लिखें" : "Enter poll question and at least 2 options");
        return;
      }
      pollObj = {
        q: pq,
        opts: rawOpts.map((o, idx) => ({
          en: o, hi: o,
          votes: (existingPostForPoll && existingPostForPoll.poll && existingPostForPoll.poll.opts[idx])
            ? Number(existingPostForPoll.poll.opts[idx].votes || 0) : 0
        }))
      };
    }

    if (!txt && compMedia.type === "none" && !compQuotePost && !pollObj && !compMusicTrack) {
      if (typeof showToast === "function") showToast(isHi ? "कृपया संदेश, फोटो, 2–3m रील या संगीत जोड़ें" : "Write an update or attach a photo, 2–3m Reel, or music track");
      return;
    }

    const btn = document.getElementById("vsPublishBtn");
    btn.disabled = true;
    btn.textContent = compMedia.base64
      ? (isHi ? "रील अपलोड हो रही है..." : "Uploading Reel...")
      : (isHi ? "सेव हो रहा है..." : "Saving...");

    let finalMediaUrl = compMedia.url;
    let finalEmbedUrl = compMedia.embedUrl || parseExternalReelEmbed(compMedia.url);
    let finalThumb = compMedia.thumb || "";

    /* Safe, non-crashing upload with 55s timeout for 2–3 min Reels */
    if (compMedia.base64 && navigator.onLine) {
      const up = await postGas({
        action: "vs_upload_media",
        base64: compMedia.base64,
        mimeType: compMedia.mime,
        fileName: compMedia.fileName
      }, 55000);
      if (up && up.ok && up.mediaUrl) {
        finalMediaUrl = up.mediaUrl;
        finalEmbedUrl = up.embedUrl || finalEmbedUrl;
        finalThumb = up.thumbUrl || finalThumb;
      }
    }

    const myHandle = normalizeHandle(profile.username, profile.name, profile.uid);
    const quoteSnap = compQuotePost ? {
      id: compQuotePost.id,
      authorName: compQuotePost.authorName,
      username: compQuotePost.username,
      role: compQuotePost.role,
      text: locText(compQuotePost.text).slice(0, 220)
    } : null;

    const musicSnap = compMusicTrack ? {
      id: compMusicTrack.id || ("song_" + Date.now().toString(36)),
      kind: compMusicTrack.kind || "catalog",
      title: compMusicTrack.title || "Song",
      artist: compMusicTrack.artist || compMusicTrack.sub || "",
      previewUrl: compMusicTrack.previewUrl || "",
      artUrl: compMusicTrack.artUrl || "",
      spotifyId: compMusicTrack.spotifyId || "",
      spotifyUrl: compMusicTrack.spotifyUrl || `https://open.spotify.com/search/${encodeURIComponent((compMusicTrack.title || "") + " " + (compMusicTrack.artist || ""))}`,
      query: compMusicTrack.query || ""
    } : null;

    /* CASE A: EDIT EXISTING POST */
    if (editingPostId) {
      const target = posts.find(x => x.id === editingPostId);
      if (target) {
        target.topic = document.getElementById("vsCompTopic").value;
        target.cropTag = document.getElementById("vsCompCrop").value;
        target.intent = document.getElementById("vsCompIntent").value;
        target.text = txt || (pollObj ? pollObj.q : (musicSnap ? ("🎵 " + musicSnap.title) : ""));
        target.mediaType = compMedia.type;
        target.mediaUrl = finalMediaUrl;
        target.embedUrl = finalEmbedUrl;
        target.mediaThumb = finalThumb;
        target.videoSec = compMedia.videoSec || 0;
        target.poll = pollObj;
        target.musicTrack = musicSnap;
        target.edited = true;

        saveLocalPosts();
        const editedId = editingPostId;
        closeComposer();
        renderFilterRail();
        renderFeed();
        btn.disabled = false;
        if (typeof showToast === "function") showToast(isHi ? "✓ पोस्ट अपडेट हो गई!" : "✓ Post updated!");

        const remoteUrl = String(finalMediaUrl || "").startsWith("blob:") ? "" : finalMediaUrl;
        const metaEnvelope = JSON.stringify({
          kind: "v18_meta", authorHandle: myHandle, edited: true,
          quote: quoteSnap, poll: pollObj, musicTrack: musicSnap
        });
        postGas({
          action: "vs_post_edit",
          id: editedId, uid: profile.uid,
          topic: target.topic, cropTag: target.cropTag, intent: target.intent,
          text: target.text, mediaType: target.mediaType,
          mediaUrl: remoteUrl || finalThumb, mediaThumb: finalThumb,
          videoSec: target.videoSec, quoteJson: metaEnvelope
        });
        return;
      }
    }

    /* CASE B: CREATE NEW POST / 2-3m REEL / MUSIC POST */
    const nowIso = new Date().toISOString().slice(0, 19).replace("T", " ");
    const newPost = {
      id: "vsp_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      createdAt: nowIso,
      uid: profile.uid,
      username: myHandle,
      authorName: profile.name,
      role: profile.role,
      position: profile.position,
      authorAvatar: profile.avatar,
      verified: Boolean(profile.verified),
      socials: { whatsapp: profile.whatsapp, linkedin: profile.linkedin, youtube: profile.youtube, social: profile.social },
      location: profile.location || "India",
      topic: document.getElementById("vsCompTopic").value,
      cropTag: document.getElementById("vsCompCrop").value,
      intent: document.getElementById("vsCompIntent").value,
      text: txt || (pollObj ? pollObj.q : (musicSnap ? ("🎵 " + musicSnap.title) : "")),
      mediaType: compMedia.type,
      mediaUrl: finalMediaUrl,
      embedUrl: finalEmbedUrl,
      mediaThumb: finalThumb,
      videoSec: compMedia.videoSec || 0,
      quote: quoteSnap,
      poll: pollObj,
      musicTrack: musicSnap,
      reactions: { heart: 0, field: 0, fire: 0, clap: 0 },
      impressions: 1, likes: 0, reposts: 0, commentsCount: 0, pins: 0, shares: 0,
      globalPinned: false,
      comments: []
    };

    posts.unshift(newPost);
    saveLocalPosts();
    updateTabCount();
    closeComposer();
    if (activeFilter === "peers" || activeFilter === "inbox") activeFilter = "latest";
    deckIdx = 0;
    renderFilterRail();
    renderFeed();
    btn.disabled = false;
    btn.textContent = isHi ? "🚀 प्रकाशित करें" : "🚀 Publish Post";
    if (typeof showToast === "function") showToast(isHi ? "🚀 आपकी पोस्ट प्रकाशित हो गई!" : "🚀 Published to Community!");

    const remoteMediaUrl = String(finalMediaUrl || "").startsWith("blob:") ? "" : finalMediaUrl;
    const metaEnvelope = JSON.stringify({
      kind: "v18_meta", authorHandle: myHandle,
      quote: quoteSnap, poll: pollObj, musicTrack: musicSnap
    });

    postGas({
      action: "vs_post_create",
      id: newPost.id, uid: newPost.uid, authorName: newPost.authorName,
      role: newPost.role, position: newPost.position, authorAvatar: newPost.authorAvatar,
      location: newPost.location, topic: newPost.topic, cropTag: newPost.cropTag,
      intent: newPost.intent, text: newPost.text, mediaType: newPost.mediaType,
      mediaUrl: remoteMediaUrl || finalThumb, mediaThumb: finalThumb,
      videoSec: newPost.videoSec,
      quoteJson: metaEnvelope,
      quotedPostId: quoteSnap ? quoteSnap.id : ""
    });
  }

  /* ---------------- Interactions ---------------- */
  function spawnHeartBurst(zoneEl, postId) {
    if (!zoneEl) return;
    const burst = document.createElement("span");
    burst.className = "vs-heart-burst";
    burst.textContent = "❤️";
    zoneEl.appendChild(burst);
    setTimeout(() => burst.remove(), 700);
    if (!engaged.liked[postId]) toggleLike(postId, null, true);
  }

  function toggleLike(postId, btnEl, silentRedraw) {
    const p = posts.find(x => x.id === postId);
    if (!p) return;
    const isOn = Boolean(engaged.liked[postId]);
    engaged.liked[postId] = !isOn;
    p.likes = Math.max(0, Number(p.likes || 0) + (isOn ? -1 : 1));
    if (!p.reactions) p.reactions = { heart: p.likes, field: 0, fire: 0, clap: 0 };
    p.reactions.heart = Math.max(0, Number(p.reactions.heart || 0) + (isOn ? -1 : 1));
    saveEngaged(); saveLocalPosts();
    if (btnEl) { btnEl.classList.add("pop"); setTimeout(() => renderFeed(), 150); }
    else if (!silentRedraw) renderFeed();
    else setTimeout(() => renderFeed(), 260);
    postGas({ action: "vs_engage", kind: isOn ? "unlike" : "like", postId: postId });
  }

  function toggleSignalReaction(postId, rKey) {
    const p = posts.find(x => x.id === postId);
    if (!p) return;
    if (!p.reactions) p.reactions = { heart: p.likes || 0, field: 0, fire: 0, clap: 0 };
    const mapKey = postId + "::" + rKey;
    const wasOn = Boolean(engaged.reacts[mapKey]);
    engaged.reacts[mapKey] = !wasOn;
    p.reactions[rKey] = Math.max(0, Number(p.reactions[rKey] || 0) + (wasOn ? -1 : 1));
    if (rKey === "heart") {
      engaged.liked[postId] = !wasOn;
      p.likes = Math.max(0, Number(p.likes || 0) + (wasOn ? -1 : 1));
      postGas({ action: "vs_engage", kind: wasOn ? "unlike" : "like", postId: postId });
    }
    saveEngaged(); saveLocalPosts(); renderFeed();
  }

  function voteOnPoll(postId, optIdx) {
    const p = posts.find(x => x.id === postId);
    if (!p || !p.poll || !Array.isArray(p.poll.opts)) return;
    const prevVote = engaged.pollVotes[postId];
    if (typeof prevVote === "number" && p.poll.opts[prevVote]) {
      if (prevVote === optIdx) return;
      p.poll.opts[prevVote].votes = Math.max(0, Number(p.poll.opts[prevVote].votes || 1) - 1);
    } else {
      postGas({ action: "vs_engage", kind: "like", postId: postId });
    }
    engaged.pollVotes[postId] = optIdx;
    if (p.poll.opts[optIdx]) p.poll.opts[optIdx].votes = Number(p.poll.opts[optIdx].votes || 0) + 1;
    saveEngaged(); saveLocalPosts(); renderFeed();
    if (typeof showToast === "function") {
      showToast(getLang() === "hi" ? "📊 आपकी राय दर्ज हो गई!" : "📊 Vote recorded!");
    }
  }

  function toggleFollowMember(uid) {
    if (!uid) return;
    const isHi = getLang() === "hi";
    const wasOn = Boolean(engaged.followed[uid]);
    engaged.followed[uid] = !wasOn;
    saveEngaged();
    renderFeed();
    if (typeof showToast === "function") {
      showToast(wasOn ? (isHi ? "अनफॉलो किया गया" : "Unfollowed") : (isHi ? "✓ साथी से जुड़ गए!" : "✓ Following peer!"));
    }
  }

  function togglePin(postId) {
    const isHi = getLang() === "hi";
    const p = posts.find(x => x.id === postId);
    if (!p) return;
    const isOn = Boolean(engaged.pinned[postId]);
    engaged.pinned[postId] = !isOn;
    p.pins = Math.max(0, Number(p.pins || 0) + (isOn ? -1 : 1));
    saveEngaged(); saveLocalPosts(); renderFilterRail(); renderFeed();
    if (typeof showToast === "function") {
      showToast(isOn ? (isHi ? "पिन से हटाया गया" : "Unpinned") : (isHi ? "📌 पिन किया गया!" : "📌 Pinned!"));
    }
    postGas({ action: "vs_engage", kind: isOn ? "unpin" : "pin", postId: postId });
  }

  function openRepostPrompt(postId) {
    activeRepostTargetId = postId;
    document.getElementById("vsRepostSheet")?.classList.add("open");
  }

  function executeRepost(asQuote) {
    document.getElementById("vsRepostSheet")?.classList.remove("open");
    const target = posts.find(x => x.id === activeRepostTargetId);
    if (!target) return;
    if (!profile || !profile.name) { openIdentityModal(); return; }

    if (asQuote) {
      target.reposts = Number(target.reposts || 0) + 1;
      engaged.reposted[target.id] = true;
      saveEngaged(); saveLocalPosts();
      openComposeModal("text", { quote: target, topic: target.topic, crop: target.cropTag });
      return;
    }

    target.reposts = Number(target.reposts || 0) + 1;
    engaged.reposted[target.id] = true;
    const clone = JSON.parse(JSON.stringify(target));
    clone.id = "vsp_rp_" + Date.now().toString(36);
    clone.createdAt = new Date().toISOString().slice(0, 19).replace("T", " ");
    clone.globalPinned = false;
    clone.repostedBy = { name: profile.name, username: profile.username, role: profile.role };
    clone.impressions = 1;
    posts.unshift(clone);
    saveEngaged(); saveLocalPosts(); updateTabCount(); renderFeed();
    if (typeof showToast === "function") showToast(getLang() === "hi" ? "🔁 रीपोस्ट हो गया!" : "🔁 Reposted!");
    postGas({ action: "vs_engage", kind: "repost", postId: target.id });
  }

  function submitInlineComment(postId, rawText, parentId = "") {
    const isHi = getLang() === "hi";
    if (!profile || !profile.name) { openIdentityModal(); return; }
    const txt = String(rawText || "").trim();
    if (!txt) return;
    const p = posts.find(x => x.id === postId);
    if (!p) return;
    if (!Array.isArray(p.comments)) p.comments = [];

    const cObj = {
      id: "vsc_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      postId: postId,
      createdAt: new Date().toISOString().slice(0, 19).replace("T", " "),
      parentId: parentId,
      uid: profile.uid,
      username: normalizeHandle(profile.username, profile.name, profile.uid),
      authorName: profile.name,
      role: profile.role,
      position: profile.position,
      authorAvatar: profile.avatar,
      verified: Boolean(profile.verified),
      text: txt,
      likes: 0,
      isSolution: false
    };
    p.comments.push(cObj);
    p.commentsCount = p.comments.length;
    openThreadIds[postId] = true;
    saveLocalPosts();
    renderFeed();

    postGas({
      action: "vs_comment_create",
      id: cObj.id, postId: postId, parentId: parentId,
      uid: cObj.uid, authorName: cObj.authorName, role: cObj.role,
      position: cObj.position, authorAvatar: cObj.authorAvatar, text: txt
    });
    if (typeof showToast === "function") showToast(isHi ? "💬 टिप्पणी जुड़ गई" : "💬 Reply posted");
  }

  function sharePost(postId) {
    const p = posts.find(x => x.id === postId);
    if (!p) return;
    p.shares = Number(p.shares || 0) + 1;
    saveLocalPosts();
    const link = `https://fasalpanna.in/#tab=community&post=${encodeURIComponent(p.id)}`;
    const rm = roleMeta(p.role);
    const msg = `${rm.icon} *${p.authorName}* (@${p.username})\n\n${locText(p.text)}`;
    if (navigator.share) navigator.share({ title: `${p.authorName} (@${p.username}) — Fasal Panna`, text: msg, url: link }).catch(() => {});
    else window.open(`https://wa.me/?text=${encodeURIComponent(msg + "\n\n🌐 " + link)}`, "_blank", "noopener");
    postGas({ action: "vs_engage", kind: "share", postId: postId });
    renderFeed();
  }

  /* ---------------- Peer Directory & @username Profile Sheet ---------------- */
  function collectKnownPeers() {
    const map = {};
    if (profile && profile.name) {
      map[profile.uid] = Object.assign({
        username: normalizeHandle(profile.username, profile.name, profile.uid),
        crops: profile.crops || ""
      }, profile);
    }
    (window._vsRemoteDirectory || []).forEach(u => {
      if (u && u.uid && !blockedUids.includes(u.uid) && !map[u.uid]) {
        map[u.uid] = {
          uid: u.uid,
          username: normalizeHandle(u.username || "", u.name, u.uid),
          name: u.name, role: u.role || "farmer",
          position: u.position || "", location: [u.district, u.state].filter(Boolean).join(", ") || "India",
          avatar: u.avatar || PRESET_AVATARS[0], verified: Boolean(u.verified),
          whatsapp: u.whatsapp || "", linkedin: u.linkedin || "",
          youtube: u.youtube || "", social: u.social || "", crops: ""
        };
      }
    });
    posts.forEach(p => {
      if (!p || !p.uid || blockedUids.includes(p.uid)) return;
      if (!map[p.uid]) {
        map[p.uid] = {
          uid: p.uid,
          username: normalizeHandle(p.username || "", p.authorName, p.uid),
          name: p.authorName, role: p.role || "farmer",
          position: p.position || "", location: p.location || "India",
          avatar: p.authorAvatar || PRESET_AVATARS[0], verified: Boolean(p.verified),
          whatsapp: p.socials?.whatsapp || "", linkedin: p.socials?.linkedin || "",
          youtube: p.socials?.youtube || "", social: p.socials?.social || "",
          crops: p.cropTag || ""
        };
      } else if (p.cropTag && !String(map[p.uid].crops || "").includes(p.cropTag)) {
        map[p.uid].crops = [map[p.uid].crops, p.cropTag].filter(Boolean).join(", ");
      }
    });
    return Object.values(map);
  }

  function findPeerByHandleOrUid(key) {
    const clean = String(key || "").trim().replace(/^@+/, "").toLowerCase();
    if (!clean) return null;
    const peers = collectKnownPeers();
    return peers.find(p => p.uid === key || normalizeHandle(p.username, p.name, p.uid) === clean) || null;
  }

  function openMemberCard(uidOrHandle) {
    const isHi = getLang() === "hi";
    const sample = findPeerByHandleOrUid(uidOrHandle);
    if (!sample) { openIdentityModal(); return; }
    const isMe = Boolean(profile && profile.uid === sample.uid);
    const handle = normalizeHandle(sample.username, sample.name, sample.uid);

    const authored = posts.filter(x => x.uid === sample.uid);
    const rm = roleMeta(sample.role);
    const totImp = authored.reduce((a, b) => a + Number(b.impressions || 0), 0);
    const totLikes = authored.reduce((a, b) => a + Number(b.likes || 0), 0);
    const karma = computeMemberKarma(sample.uid);
    const isFollowing = Boolean(engaged.followed[sample.uid]);
    const vanityUrl = `fasalpanna.in/#@${handle}`;

    const cropBadges = String(sample.crops || "")
      .split(",").map(s => s.trim()).filter(Boolean).slice(0, 4)
      .map(c => `<span class="vs-pcrop-tag">🌱 ${esc(c)}</span>`).join("");

    const host = document.getElementById("vsMemberCardHost");
    host.innerHTML = `
      <div class="sheet-hdr">
        <h3>🪪 @${esc(handle)}</h3>
        <button class="close-x" onclick="document.getElementById('vsMemberSheet').classList.remove('open')">✕</button>
      </div>

      <div class="vs-prof-hero">
        <div class="vs-prof-cover role-${esc(sample.role)}">
          <span style="background:rgba(0,0,0,.45);color:#fff;font-size:.63rem;font-weight:850;padding:3px 9px;border-radius:999px;backdrop-filter:blur(4px)">🟢 ${isHi ? "ऑनलाइन" : "Online"} • ⚡ ${fmtCount(karma)} ${isHi ? "प्रभाव" : "Impact"}</span>
        </div>
        <div class="vs-prof-body">
          <div style="display:flex;justify-content:space-between;align-items:flex-end;gap:10px;margin-bottom:8px">
            <div class="vs-av-ring xl role-${esc(sample.role)}">
              <img class="vs-av-img" src="${esc(sample.avatar || PRESET_AVATARS[0])}" alt="">
              <span class="vs-presence-dot"></span>
              <span class="vs-av-emblem" style="width:22px;height:22px;font-size:.74rem">${rm.icon}</span>
            </div>
            <button type="button" class="dbtn share" style="height:33px;padding:0 11px;font-size:.72rem;width:auto" id="vsShareIdCardPngBtn">
              📤 ${isHi ? "प्रोफ़ाइल शेयर" : "Share Profile"}
            </button>
          </div>

          <div style="font-size:1.05rem;font-weight:900;display:flex;align-items:center;gap:6px;flex-wrap:wrap;color:var(--txt)">
            <span>${esc(sample.name)}</span>
            ${sample.verified ? '<span class="vs-ver-tick" title="Verified">✓</span>' : ""}
            <span class="vs-role-chip role-${esc(sample.role)}">${rm.icon} ${isHi ? rm.hi : rm.en}</span>
          </div>
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:3px">
            <button type="button" class="vs-handle-tag" id="vsCopyVanityBtn" title="Copy profile link">@${esc(handle)} • 📋 ${esc(vanityUrl)}</button>
          </div>
          <div style="font-size:.78rem;color:var(--txt-2);margin-top:5px;font-weight:700">${esc(sample.position)}</div>
          <div style="font-size:.71rem;color:var(--mut);margin-top:2px">📍 ${esc(sample.location || "India")}</div>
          ${cropBadges ? `<div class="vs-peer-crops" style="margin-top:7px">${cropBadges}</div>` : ""}
          ${buildSocialChipsHtml(sample, true)}
          ${(!isMe && String(sample.whatsapp || "").replace(/\D+/g, "").length >= 10) ? `
          <div class="vs-contact-grid">
            <a class="vs-cway" href="tel:+91${esc(String(sample.whatsapp).replace(/\D+/g, "").slice(-10))}">📞 ${isHi ? "सीधा कॉल करें" : "Call Directly"}</a>
            <a class="vs-cway" href="https://wa.me/91${esc(String(sample.whatsapp).replace(/\D+/g, "").slice(-10))}" target="_blank" rel="noopener">💬 WhatsApp</a>
          </div>` : ""}
        </div>
      </div>

      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-bottom:11px;text-align:center">
        <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:11px;padding:7px 4px"><b style="font-size:.88rem;display:block">${authored.length}</b><small style="font-size:.62rem;color:var(--mut)">${isHi ? "पोस्ट" : "Posts"}</small></div>
        <div style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:11px;padding:7px 4px"><b style="font-size:.88rem;display:block;color:#1e3a8a">${fmtCount(totImp)}</b><small style="font-size:.62rem;color:#1d4ed8">${isHi ? "व्यूज़" : "Views"}</small></div>
        <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:11px;padding:7px 4px"><b style="font-size:.88rem;display:block">${fmtCount(totLikes)}</b><small style="font-size:.62rem;color:var(--mut)">${isHi ? "उपयोगी" : "Helpful"}</small></div>
        <div style="background:#fefce8;border:1px solid #fde68a;border-radius:11px;padding:7px 4px"><b style="font-size:.88rem;display:block;color:#92400e">⚡${fmtCount(karma)}</b><small style="font-size:.62rem;color:#92400e">${isHi ? "प्रभाव" : "Impact"}</small></div>
      </div>

      ${!isMe ? `
      <div style="display:grid;grid-template-columns:1fr 1.15fr .85fr;gap:6px;margin-bottom:7px">
        <button type="button" class="dbtn" style="height:38px;background:#fefce8;border-color:#fde68a;color:#854d0e;font-weight:850" id="vsWavePeerBtn">👋 ${isHi ? "नमस्ते" : "Wave"}</button>
        <button type="button" class="dbtn share" style="height:38px" id="vsDmPeerBtn">✉️ ${isHi ? "निजी संदेश" : "Message"}</button>
        <button type="button" class="dbtn ${isFollowing ? "bm-on" : ""}" style="height:38px" id="vsCardFollowBtn">${isFollowing ? (isHi ? "✓ जुड़े" : "✓ Following") : (isHi ? "+ जुड़ें" : "+ Follow")}</button>
      </div>` : ""}

      <div style="display:flex;gap:7px">
        <button type="button" class="dbtn ${isMe ? "share" : ""}" style="flex:1;height:37px" id="vsFilterByMemBtn">🔍 ${isHi ? "पोस्ट देखें" : "View Posts"} (${authored.length})</button>
        ${isMe
          ? `<button type="button" class="dbtn" style="height:37px;padding:0 14px" id="vsEditMeFromCardBtn">✏️ ${isHi ? "प्रोफ़ाइल बदलें" : "Edit Profile"}</button>`
          : `<button type="button" class="dbtn" style="height:37px;padding:0 11px;color:#dc2626" id="vsBlockMemBtn" title="Hide User">🚫</button>`}
      </div>
    `;

    document.getElementById("vsCopyVanityBtn")?.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(`https://fasalpanna.in/#@${handle}`); } catch (e) {}
      if (typeof showToast === "function") showToast(isHi ? `🔗 लिंक कॉपी: fasalpanna.in/#@${handle}` : `🔗 Copied: fasalpanna.in/#@${handle}`);
    });
    document.getElementById("vsShareIdCardPngBtn")?.addEventListener("click", () => {
      document.getElementById("vsMemberSheet").classList.remove("open");
      if (typeof window.shareMemberIdentityCard === "function") window.shareMemberIdentityCard(Object.assign({}, sample, { username: handle }), karma);
    });
    document.getElementById("vsWavePeerBtn")?.addEventListener("click", () => {
      if (typeof window.sendRealtimePeerWave === "function") window.sendRealtimePeerWave(sample);
    });
    document.getElementById("vsDmPeerBtn")?.addEventListener("click", () => {
      document.getElementById("vsMemberSheet").classList.remove("open");
      if (typeof window.fpOpenDirectChatWith === "function") window.fpOpenDirectChatWith(Object.assign({}, sample, { username: handle }));
    });
    document.getElementById("vsCardFollowBtn")?.addEventListener("click", () => {
      toggleFollowMember(sample.uid);
      openMemberCard(sample.uid);
    });
    document.getElementById("vsFilterByMemBtn")?.addEventListener("click", () => {
      activeFilter = "all";
      filterMemberUid = sample.uid;
      deckIdx = 0;
      document.getElementById("vsMemberSheet").classList.remove("open");
      renderFilterRail();
      renderFeed();
    });
    document.getElementById("vsEditMeFromCardBtn")?.addEventListener("click", () => {
      document.getElementById("vsMemberSheet").classList.remove("open");
      openIdentityModal();
    });
    document.getElementById("vsBlockMemBtn")?.addEventListener("click", () => {
      if (!blockedUids.includes(sample.uid)) blockedUids.push(sample.uid);
      try { localStorage.setItem(VS_BLOCKED_KEY, JSON.stringify(blockedUids)); } catch (e) {}
      document.getElementById("vsMemberSheet").classList.remove("open");
      renderFeed();
      if (typeof showToast === "function") showToast(isHi ? "सदस्य हाइड कर दिया गया" : "Hidden posts from this user");
    });
    document.getElementById("vsMemberSheet").classList.add("open");
  }

  /* ---------------- Filter Rail & Smart Sorting ---------------- */
  function countForFilter(fid) {
    return posts.filter(p => {
      if (!p || blockedUids.includes(p.uid)) return false;
      if (fid === "peers" || fid === "inbox" || fid === "all" || fid === "latest") return true;
      if (fid === "music") return Boolean(p.musicTrack);
      if (fid === "polls")  return Boolean(p.poll);
      if (fid === "videos") return p.mediaType === "video";
      if (fid === "pinned") return Boolean(engaged.pinned[p.id] || p.globalPinned);
      if (fid === "advice") return p.intent === "advice";
      if (["expert", "farmer", "dealer", "student"].includes(fid)) return p.role === fid;
      return true;
    }).length;
  }

  function setViewMode(nextView) {
    viewMode = nextView;
    deckIdx = 0;
    const stage = document.getElementById("vadSambadStage");
    const fab = document.getElementById("vadFabCompose");
    if (stage) {
      stage.classList.toggle("deck-mode", viewMode === "deck");
      stage.style.display = viewMode === "deck" ? "flex" : "block";
    }
    if (fab) fab.style.display = viewMode === "deck" ? "none" : "inline-flex";
    renderFilterRail();
    renderFeed();
  }

  function renderFilterRail() {
    const rail = document.getElementById("vadTopicRail");
    if (!rail) return;
    const isHi = getLang() === "hi";

    const viewToggleHtml = `
      <div class="vs-view-seg" role="group" aria-label="View Mode">
        <button type="button" class="vs-vseg-btn ${viewMode === "feed" ? "on" : ""}" data-vmode="feed" title="Stream View">${ic("feed", 13)} <span>${isHi ? "फ़ीड" : "Feed"}</span></button>
        <button type="button" class="vs-vseg-btn ${viewMode === "deck" ? "on" : ""}" data-vmode="deck" title="3D Left-Right Card Flip">${ic("flip", 13)} <span>${isHi ? "3D कार्ड" : "3D Cards"}</span></button>
      </div>
    `;

    const pillsHtml = FILTERS.map(f => {
      const cnt = countForFilter(f.id);
      const showCnt = ["polls", "videos", "music", "pinned"].includes(f.id) && cnt > 0;
      return `<button type="button" class="vtopic-pill ${f.id === activeFilter ? "on" : ""}" data-vf="${f.id}">
        ${ic(f.icKey || "sparkles", 13)}<span>${isHi ? f.hi : f.en}</span>
        ${showCnt ? `<span class="vtopic-cnt">${cnt}</span>` : ""}
      </button>`;
    }).join("");

    rail.innerHTML = viewToggleHtml + pillsHtml +
      `<button type="button" class="nsync-chip ${syncing ? "busy" : ""}" id="vsSyncChip" title="Sync">${ic("refresh", 13, "nsync-ico")}<span>${syncing ? "..." : (isHi ? "ताज़ा" : "Sync")}</span></button>`;

    rail.querySelectorAll("[data-vmode]").forEach(b => b.addEventListener("click", () => setViewMode(b.getAttribute("data-vmode"))));
    rail.querySelectorAll("[data-vf]").forEach(b => {
      b.addEventListener("click", () => {
        activeFilter = b.getAttribute("data-vf");
        filterMemberUid = "";
        deckIdx = 0;
        renderFilterRail();
        renderFeed();
      });
    });
    document.getElementById("vsSyncChip")?.addEventListener("click", () => syncRemoteFeed(true));
  }

  function getVisiblePosts() {
    const filtered = posts.filter(p => {
      if (!p || blockedUids.includes(p.uid)) return false;
      if (filterMemberUid && p.uid !== filterMemberUid) return false;
      if (activeFilter === "music")  return Boolean(p.musicTrack);
      if (activeFilter === "polls")  return Boolean(p.poll);
      if (activeFilter === "videos") return p.mediaType === "video";
      if (activeFilter === "pinned") return Boolean(engaged.pinned[p.id] || p.globalPinned);
      if (activeFilter === "advice") return p.intent === "advice";
      if (["expert", "farmer", "dealer", "student"].includes(activeFilter)) return p.role === activeFilter;
      return true;
    });

    if (activeFilter === "latest") {
      return filtered.slice().sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
    }
    return filtered.slice().sort((a, b) => {
      if (Boolean(a.globalPinned) !== Boolean(b.globalPinned)) return a.globalPinned ? -1 : 1;
      const scoreA = Number(a.likes || 0) * 3 + Number(a.commentsCount || 0) * 5 + Number(a.pins || 0) * 4 + (a.poll ? 25 : 0);
      const scoreB = Number(b.likes || 0) * 3 + Number(b.commentsCount || 0) * 5 + Number(b.pins || 0) * 4 + (b.poll ? 25 : 0);
      return scoreB - scoreA;
    });
  }

  /* ---------------- Build Single Clean @username Post Card ---------------- */
  function buildPostCardHtml(p, isHi, isDeckMode) {
    const rm = roleMeta(p.role);
    const handle = normalizeHandle(p.username, p.authorName, p.uid);
    const liked = Boolean(engaged.liked[p.id]);
    const pinned = Boolean(engaged.pinned[p.id]);
    const reposted = Boolean(engaged.reposted[p.id]);
    const isMe = profile && profile.uid === p.uid;
    const isFollowing = Boolean(engaged.followed[p.uid]);
    const intentObj = INTENTS.find(i => i.id === p.intent) || INTENTS[0];
    const topicObj = TOPICS.find(t => t.id === p.topic) || TOPICS[0];

    let cropChip = "";
    if (p.cropTag && typeof CROPS !== "undefined") {
      const cr = CROPS.find(c => c.id === p.cropTag);
      if (cr) cropChip = `<span class="vs-ctx-tag crop" data-jump-crop="${esc(cr.id)}">${cr.icon} ${esc(cr.name[isHi ? "hi" : "en"])} ↗</span>`;
    }

    let ribbonHtml = "";
    if (p.globalPinned) {
      ribbonHtml = `<div class="vs-ribbon pin"><span>📌 ${isHi ? "चयनित समुदाय पोस्ट" : "FEATURED COMMUNITY INSIGHT"}</span><span>✓</span></div>`;
    } else if (p.repostedBy) {
      const rpHandle = p.repostedBy.username ? ` (@${p.repostedBy.username})` : "";
      ribbonHtml = `<div class="vs-ribbon repost"><span>🔁 ${isHi ? "रीपोस्ट:" : "Reposted by"} <b>${esc(p.repostedBy.name)}${esc(rpHandle)}</b></span></div>`;
    }

    const bodyStr = locText(p.text);
    const isLong = !isDeckMode && bodyStr.length > 185 && !expandedTextIds[p.id];
    const bodyHtml = `
      <div class="vs-text-wrap vs-dbl-zone" data-dbl-like="${esc(p.id)}">
        <div class="vs-text ${isLong ? "clamped" : ""}">${formatBodyHtml(bodyStr)}</div>
        ${isLong ? `<button type="button" class="vs-read-more" data-expand-txt="${esc(p.id)}">${isHi ? "… और पढ़ें" : "… Read more"}</button>` : ""}
      </div>
    `;

    let mediaHtml = "";
    if (p.mediaType === "image" && p.mediaUrl) {
      mediaHtml = `
        <div class="vs-media-wrap vs-dbl-zone" data-dbl-like="${esc(p.id)}">
          <img class="vs-post-img" src="${esc(p.mediaUrl)}" alt="" loading="lazy">
          <button type="button" class="vs-img-zoom-pill" data-zoom-img="${esc(p.mediaUrl)}">${ic("zoom", 13)} <span>${isHi ? "ज़ूम" : "Zoom"}</span></button>
        </div>`;
    } else if (p.mediaType === "video" && p.mediaUrl) {
      const vSec = Math.min(180, Number(p.videoSec || 60) || 60);
      const durClock = fmtDurClock(vSec);
      const cap = locText(p.reelCaption) || (isHi ? "फील्ड रील" : "Community Reel");
      const extEmb = p.embedUrl && p.embedUrl.includes("youtube.com/embed") ? p.embedUrl : parseExternalReelEmbed(p.mediaUrl);
      if (String(p.mediaUrl).startsWith("canvas_reel://")) {
        const rKind = p.mediaUrl.replace("canvas_reel://", "");
        mediaHtml = `
          <div class="vs-media-wrap vs-dbl-zone" data-dbl-like="${esc(p.id)}">
            <div class="vs-reel-box" style="height:226px">
              <canvas width="640" height="320" data-reel="${esc(rKind)}" data-sec="${vSec}"></canvas>
              <div class="vs-reel-top">
                <span class="vs-reel-pill">🎬 REEL • ${durClock}</span>
                <span class="vs-reel-timer">0:00 / ${durClock}</span>
              </div>
              <div class="vs-reel-cap">${esc(cap)}</div>
              <div class="vs-reel-ctrls"><button type="button" class="vs-reel-cbtn" data-open-in-reels="${esc(p.id)}" title="Full Reels View">${ic("expand", 14)}</button><button type="button" class="vs-reel-cbtn" data-reel-toggle>${ic("pause", 14)}</button></div>
              <div class="vs-reel-prog"><div class="vs-reel-prog-fill"></div></div>
            </div>
          </div>`;
      } else if (extEmb) {
        mediaHtml = `
          <div class="vs-media-wrap">
            <div class="vs-reel-box" style="height:236px">
              <iframe src="${esc(extEmb)}" allow="autoplay; encrypted-media" allowfullscreen></iframe>
            </div>
          </div>`;
      } else {
        mediaHtml = `
          <div class="vs-media-wrap vs-dbl-zone" data-dbl-like="${esc(p.id)}">
            <div class="vs-reel-box" style="height:236px">
              <video src="${esc(p.mediaUrl)}" data-vs-vid="1" data-max-sec="${vSec}" data-embed-fallback="${esc(p.embedUrl || "")}" muted loop autoplay playsinline></video>
              <div class="vs-reel-top">
                <span class="vs-reel-pill">🎬 REEL • ${durClock}</span>
                <span class="vs-reel-timer">0:00 / ${durClock}</span>
              </div>
              <div class="vs-reel-ctrls">
                <button type="button" class="vs-reel-cbtn" data-open-in-reels="${esc(p.id)}" title="Full Reels View">${ic("expand", 14)}</button>
                <button type="button" class="vs-reel-cbtn" data-vid-mute>${ic("volumeOff", 14)}</button>
                <button type="button" class="vs-reel-cbtn" data-vid-play>${ic("pause", 14)}</button>
              </div>
              <div class="vs-reel-prog"><div class="vs-reel-prog-fill"></div></div>
            </div>
          </div>`;
      }
    }

    let musicStripHtml = "";
    if (p.musicTrack && (p.musicTrack.id || p.musicTrack.spotifyId)) {
      if (p.musicTrack.spotifyId) {
        musicStripHtml = `
          <div class="vs-spotify-embed-wrap">
            <iframe src="https://open.spotify.com/embed/track/${esc(p.musicTrack.spotifyId)}?utm_source=generator&theme=0" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy"></iframe>
          </div>`;
      } else {
        const isPlayingThis = Boolean(window.fpMusicStudio && window.fpMusicStudio.isPlayingTrack && window.fpMusicStudio.isPlayingTrack(p.musicTrack.id, p.id));
        const art = p.musicTrack.artUrl || "./icon-192.png";
        const spUrl = p.musicTrack.spotifyUrl || `https://open.spotify.com/search/${encodeURIComponent((p.musicTrack.title || "") + " " + (p.musicTrack.artist || ""))}`;
        musicStripHtml = `
          <div class="vs-song-card ${isPlayingThis ? "playing" : ""}" data-play-post-track="${esc(p.id)}">
            <div class="vs-song-art-wrap">
              <img src="${esc(art)}" alt="" loading="lazy">
              <span class="vs-song-play-ov">${isPlayingThis ? "⏸" : "▶"}</span>
            </div>
            <div class="vs-song-meta">
              <div class="vs-song-title">
                ${isPlayingThis ? '<span class="vs-eq-bars"><i></i><i></i><i></i></span>' : "<span>🎵</span>"}
                <span>${esc(p.musicTrack.title)}</span>
              </div>
              <div class="vs-song-artist">${esc(p.musicTrack.artist || p.musicTrack.sub || "Official Preview")}</div>
              <div class="vs-song-prog"><i data-song-prog="${esc(p.id)}" style="width:${isPlayingThis ? "45%" : "0%"}"></i></div>
            </div>
            <a class="vs-spotify-open" href="${esc(spUrl)}" target="_blank" rel="noopener" onclick="event.stopPropagation()" title="Listen full song on Spotify">🟢 Spotify ↗</a>
          </div>`;
      }
    }

    let pollHtml = "";
    if (p.poll && Array.isArray(p.poll.opts) && p.poll.opts.length >= 2) {
      const myVote = engaged.pollVotes[p.id];
      const hasVoted = typeof myVote === "number";
      const totalVotes = Math.max(1, p.poll.opts.reduce((s, o) => s + Number(o.votes || 0), 0));
      const maxVotes = Math.max(...p.poll.opts.map(o => Number(o.votes || 0)));

      const optsHtml = p.poll.opts.map((o, idx) => {
        const v = Number(o.votes || 0);
        const pct = hasVoted ? Math.round((v / totalVotes) * 100) : 0;
        const isPick = myVote === idx;
        const isWin = hasVoted && v === maxVotes && v > 0;
        return `
          <button type="button" class="vs-poll-opt ${hasVoted ? "voted" : ""} ${isPick ? "my-pick" : ""} ${isWin ? "winner" : ""}" data-poll-vote="${esc(p.id)}::${idx}">
            <div class="vs-poll-fill" style="width:${hasVoted ? pct : 0}%"></div>
            <span class="vs-poll-otxt">${isPick ? "✓ " : ""}${esc(locText(o))}</span>
            <span class="vs-poll-opct">${hasVoted ? (pct + "%") : (isHi ? "चुनें" : "Vote")}</span>
          </button>`;
      }).join("");

      pollHtml = `
        <div class="vs-poll-box">
          <div class="vs-poll-hdr">
            <span>📊 ${isHi ? "समुदाय राय" : "COMMUNITY POLL"}</span>
            <span>${p.poll.opts.reduce((s, o) => s + Number(o.votes || 0), 0)} ${isHi ? "वोट" : "votes"}</span>
          </div>
          <div class="vs-poll-q">${esc(locText(p.poll.q))}</div>
          ${optsHtml}
          ${hasVoted && p.poll.note ? `<div class="vs-poll-note">🔬 ${esc(locText(p.poll.note))}</div>` : ""}
        </div>`;
    }

    let quoteHtml = "";
    if (p.quote && p.quote.authorName) {
      const qh = p.quote.username ? ` (@${p.quote.username})` : "";
      quoteHtml = `<div class="vs-quote-card"><div style="font-size:.71rem;font-weight:850;color:#1e3a8a;margin-bottom:2px">🔁 ${esc(p.quote.authorName)}${esc(qh)}</div><div style="font-size:.75rem;color:#334155">${esc(p.quote.text)}</div></div>`;
    }

    /* 4 Correlated Quick-Signal Chips (Zero Duplicate Heart Counter!) */
    const rx = p.reactions || { heart: p.likes || 0, field: 0, fire: 0, clap: 0 };
    const signalChipsHtml = QUICK_SIGNALS.slice(1).map(sig => {
      const on = Boolean(engaged.reacts[p.id + "::" + sig.key]);
      const cnt = Number(rx[sig.key] || 0);
      return `<button type="button" class="vs-rchip ${on ? "on" : ""}" data-rx="${esc(p.id)}::${sig.key}" title="${esc(isHi ? sig.hi : sig.en)}">${sig.icon} ${isHi ? sig.hi : sig.en}${cnt > 0 ? " " + fmtCount(cnt) : ""}</button>`;
    }).join("");

    const cmts = (p.comments || []).slice().sort((a, b) => (Boolean(b.isSolution) - Boolean(a.isSolution)));
    const cmtTotal = Math.max(Number(p.commentsCount || 0), cmts.length);
    const threadOpen = Boolean(openThreadIds[p.id]);
    const topCmt = cmts[0] || null;

    let solPreviewHtml = "";
    if (!threadOpen && topCmt) {
      const cHandle = normalizeHandle(topCmt.username, topCmt.authorName, topCmt.uid);
      solPreviewHtml = `
        <div class="vs-sol-preview" data-toggle-thread="${esc(p.id)}">
          <div class="vs-sol-preview-txt">
            ${topCmt.isSolution ? `<span class="vs-sol-pill">✓ ${isHi ? "समाधान" : "Solution"}</span> ` : "💬 "}
            <b>@${esc(cHandle)}:</b> ${esc(locText(topCmt.text))}
          </div>
          <span class="vs-sol-preview-cta">${cmtTotal} ${isHi ? "जवाब ▾" : "replies ▾"}</span>
        </div>`;
    }

    const cmtsListHtml = cmts.map(c => {
      const crm = roleMeta(c.role);
      const ch = normalizeHandle(c.username, c.authorName, c.uid);
      return `
        <div class="vs-cmt-item ${c.parentId ? "is-reply" : ""} ${c.isSolution ? "solution" : ""}">
          <div class="vs-av-ring sm role-${esc(c.role)}" data-open-uid="${esc(c.uid)}"><img class="vs-av-img" src="${esc(c.authorAvatar || PRESET_AVATARS[0])}" alt=""></div>
          <div style="min-width:0;flex:1">
            <div style="display:flex;align-items:center;gap:4.5px;flex-wrap:wrap;font-size:.71rem">
              <strong style="cursor:pointer" data-open-uid="${esc(c.uid)}">${esc(c.authorName)}</strong>
              ${c.verified ? '<span class="vs-ver-tick">✓</span>' : ""}
              <span class="vs-handle-tag" data-open-uid="${esc(c.uid)}">@${esc(ch)}</span>
              <span class="vs-role-chip role-${esc(c.role)}">${crm.icon} ${isHi ? crm.hi : crm.en}</span>
              ${c.isSolution ? `<span class="vs-sol-pill">✓ ${isHi ? "समाधान" : "Solution"}</span>` : ""}
            </div>
            <div style="font-size:.76rem;line-height:1.42;color:#1e293b;margin-top:2px">${formatBodyHtml(locText(c.text))}</div>
            <div style="display:flex;gap:11px;margin-top:3px;font-size:.64rem;font-weight:750;color:#64748b">
              <button type="button" style="border:none;background:none;cursor:pointer;font-weight:750;color:#64748b" data-cmt-reply="${esc(p.id)}" data-cmt-handle="${esc(ch)}">↩ ${isHi ? "जवाब" : "Reply"}</button>
              <button type="button" style="border:none;background:none;cursor:pointer;font-weight:750;color:#059669" data-cmt-sol="${esc(p.id)}::${esc(c.id)}">✓ ${isHi ? "उपयोगी" : "Helpful"}</button>
              ${(profile && profile.uid === c.uid) ? `<button type="button" style="border:none;background:none;cursor:pointer;font-weight:750;color:#dc2626" data-cmt-del="${esc(p.id)}::${esc(c.id)}">🗑️ ${isHi ? "हटाएं" : "Delete"}</button>` : ""}
            </div>
          </div>
        </div>`;
    }).join("");

    const quickChipsHtml = QUICK_REPLIES.map(qr => {
      const lbl = isHi ? qr.hi : qr.en;
      return `<button type="button" class="vs-qreply-chip" data-quick-reply="${esc(p.id)}" data-qtxt="${esc(lbl)}">${esc(lbl)}</button>`;
    }).join("");

    /* 2-Line Global @username Card Header */
    const headerAndBodyHtml = `
      ${ribbonHtml}
      <div class="vs-card-hdr">
        <div class="vs-author-box">
          <div class="vs-av-ring role-${esc(p.role)}" data-open-uid="${esc(p.uid)}">
            <img class="vs-av-img" src="${esc(p.authorAvatar || PRESET_AVATARS[0])}" alt="">
            <span class="vs-presence-dot" title="Online"></span>
            <span class="vs-av-emblem">${rm.icon}</span>
          </div>
          <div style="min-width:0;flex:1">
            <div style="display:flex;align-items:center;gap:4.5px;min-width:0">
              <span class="vs-author-name" data-open-uid="${esc(p.uid)}">${esc(p.authorName)}</span>
              ${p.verified ? '<span class="vs-ver-tick" title="Verified">✓</span>' : ""}
              <span class="vs-role-chip role-${esc(p.role)}">${rm.icon} ${isHi ? rm.hi : rm.en}</span>
            </div>
            <div class="vs-author-sub" style="margin-top:2px;flex-wrap:nowrap;overflow:hidden">
              <span class="vs-handle-tag" data-open-uid="${esc(p.uid)}">@${esc(handle)}</span>
              <span>•</span>
              <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(p.location || "India")}</span>
              <span>•</span>
              <span style="flex-shrink:0">${esc(fmtPostRelTime(p.createdAt, isHi))}</span>${p.edited ? `<span class="vs-edited-tag">• ${isHi ? "संपादित" : "edited"}</span>` : ""}
            </div>
          </div>
        </div>
        <div class="vs-hdr-right">
          ${isMe
            ? `<button type="button" class="vs-icon-pill" data-edit-post="${esc(p.id)}" title="${isHi ? "एडिट" : "Edit"}">${ic("edit", 14)}</button>`
            : `<button type="button" class="vs-icon-pill" data-dm-uid="${esc(p.uid)}" title="${isHi ? "निजी संदेश" : "Direct Message"}">${ic("mail", 14)}</button>
               <button type="button" class="vs-follow-pill ${isFollowing ? "on" : ""}" data-follow-uid="${esc(p.uid)}" title="${isHi ? "जुड़ें" : "Follow"}">${ic(isFollowing ? "check" : "plus", 13)} <span>${isFollowing ? (isHi ? "जुड़े" : "Following") : (isHi ? "जुड़ें" : "Follow")}</span></button>`}
          <button type="button" class="vs-dots-btn" data-menu-btn="${esc(p.id)}" aria-label="More">${ic("more", 16)}</button>
          <div class="vs-menu-pop ${openMenuId === p.id ? "open" : ""}" data-menu-box="${esc(p.id)}">
            ${isMe ? `
              <button type="button" class="vs-menu-item" data-edit-post="${esc(p.id)}">${ic("edit", 14)} <span>${isHi ? "पोस्ट संपादित करें" : "Edit Post"}</span></button>
              <button type="button" class="vs-menu-item danger" data-del-post="${esc(p.id)}">${ic("trash", 14)} <span>${isHi ? "पोस्ट हटाएं" : "Delete Post"}</span></button>
            ` : `
              <button type="button" class="vs-menu-item" data-dm-uid="${esc(p.id ? p.uid : "")}">${ic("mail", 14)} <span>${isHi ? "निजी संदेश भेजें" : "Direct Message"}</span></button>
              <button type="button" class="vs-menu-item" data-open-uid="${esc(p.uid)}">${ic("phone", 14)} <span>${isHi ? "व्यक्तिगत संपर्क" : "Contact Info"}</span></button>
            `}
            <button type="button" class="vs-menu-item" data-copy-post="${esc(p.id)}">${ic("copy", 14)} <span>${isHi ? "टेक्स्ट कॉपी" : "Copy Text"}</span></button>
            ${!isMe ? `<button type="button" class="vs-menu-item danger" data-report-post="${esc(p.id)}">${ic("flag", 14)} <span>${isHi ? "रिपोर्ट" : "Report"}</span></button>
                       <button type="button" class="vs-menu-item danger" data-hide-uid="${esc(p.uid)}">${ic("ban", 14)} <span>${isHi ? "हाइड करें" : "Hide User"}</span></button>` : ""}
          </div>
        </div>
      </div>

      <div class="vs-ctx-row">
        ${cropChip}
        <span class="vs-ctx-tag">${topicObj.icon} ${isHi ? topicObj.hi : topicObj.en}</span>
        <span class="vs-ctx-tag intent">${isHi ? intentObj.hi : intentObj.en}</span>
      </div>

      ${bodyHtml}
      ${mediaHtml}
      ${musicStripHtml}
      ${pollHtml}
      ${quoteHtml}
    `;

    const footerHtml = `
      <div>
        <div class="vs-metrics-row">
          <span class="vs-imp-badge" title="Views">${ic("eye", 13)} <span data-imp-cnt>${fmtCount(p.impressions)}</span></span>
          <div class="vs-react-pills">${signalChipsHtml}</div>
        </div>

        <div class="vs-act-bar">
          <button type="button" class="vs-act-btn ${liked ? "liked" : ""}" data-act-like="${esc(p.id)}" title="${isHi ? "पसंद" : "Like"}">${ic(liked ? "heartFill" : "heart", 16)} <span>${fmtCount(p.likes)}</span></button>
          <button type="button" class="vs-act-btn ${threadOpen ? "thread-open" : ""}" data-toggle-thread="${esc(p.id)}" title="${isHi ? "टिप्पणी" : "Comment"}">${ic("comment", 16)} <span>${cmtTotal}</span></button>
          <button type="button" class="vs-act-btn ${reposted ? "reposted" : ""}" data-act-repost="${esc(p.id)}" title="${isHi ? "रीपोस्ट" : "Repost"}">${ic("repost", 16)} <span>${fmtCount(p.reposts)}</span></button>
          <button type="button" class="vs-act-btn ${pinned ? "pinned" : ""}" data-act-pin="${esc(p.id)}" title="${isHi ? "पिन" : "Pin"}">${ic(pinned ? "pinFill" : "pin", 16)} <span>${fmtCount(p.pins)}</span></button>
          <button type="button" class="vs-act-btn" data-act-share="${esc(p.id)}" title="${isHi ? "शेयर" : "Share"}">${ic("share", 16)} <span>${isHi ? "शेयर" : "Share"}</span></button>
        </div>

        ${solPreviewHtml}

        <div class="vs-thread-wrap ${threadOpen ? "open" : ""}">
          <div class="vs-quick-chips">${quickChipsHtml}</div>
          ${cmtsListHtml ? `<div class="vs-cmt-list">${cmtsListHtml}</div>` : ""}
          <div class="vs-inline-reply">
            <input type="text" class="vs-reply-inp" data-cmt-inp="${esc(p.id)}" placeholder="${isHi ? "जवाब लिखें (@ से टैग करें)..." : "Add a reply (type @ to mention)..."}" maxlength="600">
            <button type="button" class="vs-reply-send" data-cmt-send="${esc(p.id)}" aria-label="Send">${ic("send", 14)} <span>${isHi ? "भेजें" : "Send"}</span></button>
          </div>
        </div>
      </div>
    `;

    if (isDeckMode) {
      return `
        <article class="vs-card" data-post-id="${esc(p.id)}">
          <div class="vs-deck-body-scroll">${headerAndBodyHtml}</div>
          ${footerHtml}
        </article>`;
    }
    return `<article class="vs-card" data-post-id="${esc(p.id)}">${headerAndBodyHtml}${footerHtml}</article>`;
  }

  /* ---------------- Top Story Rings + Live Presence + 44px Composer ---------------- */
  function buildTopCompactHubHtml(isHi) {
    const showStories = (activeFilter === "all" || activeFilter === "latest") && !filterMemberUid;
    let storiesHtml = "";
    const peers = collectKnownPeers();

    if (showStories) {
      const meSet = Boolean(profile && profile.name);
      const meRole = (profile && profile.role) || "farmer";
      const meAv = (profile && profile.avatar) || PRESET_AVATARS[0];
      const meLabel = meSet ? ("@" + normalizeHandle(profile.username, profile.name, profile.uid).split(".")[0]) : (isHi ? "जुड़ें +" : "Claim @");

      const seenU = new Set(meSet ? [profile.uid] : []);
      const memberNodes = [];
      posts.forEach(p => {
        if (!p || !p.uid || seenU.has(p.uid) || blockedUids.includes(p.uid)) return;
        seenU.add(p.uid);
        const rm = roleMeta(p.role);
        const pip = p.mediaType === "video"
          ? `<span class="vs-story-pip vid">▶</span>`
          : (p.poll ? `<span class="vs-story-pip">📊</span>` : `<span class="vs-story-pip">${rm.icon}</span>`);
        const shortH = "@" + normalizeHandle(p.username, p.authorName, p.uid).split(".")[0];
        memberNodes.push(`
          <button type="button" class="vs-story-node" data-open-uid="${esc(p.uid)}">
            <div class="vs-story-ring role-${esc(p.role)}">
              <div class="vs-story-in"><img src="${esc(p.authorAvatar || PRESET_AVATARS[0])}" alt=""></div>
              ${pip}
            </div>
            <span class="vs-story-lbl">${esc(shortH)}</span>
          </button>`);
      });

      storiesHtml = `
        <div class="vs-stories-rail">
          <button type="button" class="vs-story-node" id="vsStoryMeNode">
            <div class="vs-story-ring ${meSet ? ("role-" + esc(meRole)) : "me-unset"}">
              <div class="vs-story-in">${meSet ? `<img src="${esc(meAv)}" alt="">` : "🪪"}</div>
              <span class="vs-story-pip ${meSet ? "" : "plus"}">${meSet ? "✓" : "+"}</span>
            </div>
            <span class="vs-story-lbl">${esc(meLabel)}</span>
          </button>

          <button type="button" class="vs-story-node ${showPromptDrawer ? "active-filter" : ""}" id="vsStoryPromptNode">
            <div class="vs-story-ring prompt-ring">
              <div class="vs-story-in" style="background:linear-gradient(135deg,#091332,#2563eb);font-size:1.12rem">⚡</div>
              <span class="vs-story-pip">Q</span>
            </div>
            <span class="vs-story-lbl">${isHi ? "आज का विषय" : "Daily Topic"}</span>
          </button>

          ${memberNodes.slice(0, 8).join("")}
        </div>`;
    }

    const pr = DAILY_PROMPTS[promptIdx % DAILY_PROMPTS.length];
    const promptDrawerHtml = showPromptDrawer ? `
      <section class="vs-prompt-drawer">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <span style="font-size:.63rem;font-weight:850;color:#93c5fd;text-transform:uppercase">⚡ ${isHi ? "आज की चर्चा" : "TODAY'S DISCUSSION"}</span>
          <div style="display:flex;gap:8px;align-items:center">
            <button type="button" style="border:none;background:none;color:#bfdbfe;font-size:.7rem;font-weight:800;cursor:pointer" id="vsNextPromptBtn">${isHi ? "अगला ↻" : "Next ↻"}</button>
            <button type="button" style="border:none;background:none;color:#fff;font-size:.76rem;cursor:pointer" id="vsClosePromptBtn">✕</button>
          </div>
        </div>
        <div style="font-size:.79rem;font-weight:800;color:#ffffff;line-height:1.36">${esc(isHi ? pr.hi : pr.en)}</div>
        <div><button type="button" class="dbtn share" style="height:28px;padding:0 12px;font-size:.71rem;width:auto" id="vsAnswerPromptBtn">💬 ${isHi ? "जवाब साझा करें →" : "Share Response →"}</button></div>
      </section>` : "";

    const storiesCollapsed = Boolean(window.FP_UI && window.FP_UI.getFlag("storiesCollapsed", false));
    const myAv = (profile && profile.avatar) || PRESET_AVATARS[0];
    const myRole = (profile && profile.role) || "farmer";
    const slimComposerHtml = `
      <section class="vs-slim-comp">
        <div class="vs-av-ring sm role-${esc(myRole)}" id="vsSlimAvBtn" title="My @Profile">
          <img class="vs-av-img" src="${esc(myAv)}" alt="">
        </div>
        <button type="button" class="vs-slim-trigger" id="vsQuickTextTrigger">
          ${isHi ? "अपडेट, रील या गाना साझा करें..." : "Share an update, Reel, or song..."}
        </button>
        <div class="vs-slim-tools">
          <button type="button" class="vs-stool" data-qmode="photo" title="${isHi ? "फोटो" : "Photo"}">${ic("photo", 16)}</button>
          <button type="button" class="vs-stool" data-qmode="video" title="${isHi ? "रील (3m)" : "Reel (3m)"}">${ic("reel", 16)}</button>
          <button type="button" class="vs-stool music-tint" data-qmode="music" title="${isHi ? "गाना जोड़ें" : "Add Song"}">${ic("music", 16)}</button>
          <button type="button" class="vs-stool" data-qmode="poll" title="${isHi ? "राय / पोल" : "Poll"}">${ic("poll", 16)}</button>
        </div>
      </section>`;

    const stackImgs = peers.slice(0, 4).map(m => `<img src="${esc(m.avatar || PRESET_AVATARS[0])}" alt="">`).join("");
    const livePulseHtml = showStories ? `
      <div class="vs-live-pulse-bar">
        <div class="vs-pulse-left">
          <div class="vs-av-stack">${stackImgs}</div>
          <span class="vs-pulse-txt">${peers.length} ${isHi ? "ऑनलाइन • साथियों से जुड़ें" : "Online • Swipe 3D ← →"}</span>
        </div>
        <div style="display:flex;align-items:center;gap:5px;flex-shrink:0">
          <button type="button" class="vs-pulse-btn" id="vsOpenPeersDirBtn">${ic("users", 12)} <span>${isHi ? "साथी" : "Peers"}</span></button>
          <button type="button" class="vs-pulse-btn icon-only" id="vsToggleStoriesHubBtn" title="${storiesCollapsed ? "Expand Stories" : "Collapse Stories"}">${ic(storiesCollapsed ? "chevronDn" : "collapse", 13)}</button>
        </div>
      </div>` : "";

    return livePulseHtml + (storiesCollapsed ? "" : storiesHtml) + promptDrawerHtml + slimComposerHtml;
  }

  /* ---------------- Main Renderer (Feed, Flip Deck & Peers Directory) ---------------- */
  function renderFeed() {
    const stage = document.getElementById("vadSambadStage");
    if (!stage) return;
    stopAllCanvasAndVideos(); if (window.fpCommunityReels && window.fpCommunityReels.stop) window.fpCommunityReels.stop();
    const isHi = getLang() === "hi";

    stage.classList.toggle("reels-mode", activeFilter === "videos" && Boolean(window.fpCommunityReels));

    /* MODE REELS: TOP-DOWN VERTICAL SWIPE & LIVE EXPRESSIONS INSIDE COMMUNITY ONLY */
    if (activeFilter === "videos" && window.fpCommunityReels && typeof window.fpCommunityReels.renderStage === "function") {
      window.fpCommunityReels.renderStage(stage, {
        isHi: () => isHi,
        getPosts: () => posts.filter(p => p && !blockedUids.includes(p.uid)),
        normalizeHandle: normalizeHandle,
        parseEmbed: parseExternalReelEmbed,
        isLiked: pid => Boolean(engaged.liked[pid]),
        isFollowed: uid => Boolean(engaged.followed[uid]),
        isMe: uid => Boolean(profile && profile.uid === uid),
        toggleLike: (pid, silent) => toggleLike(pid, null, Boolean(silent)),
        bumpReaction: (pid, rKey) => toggleSignalReaction(pid, rKey),
        toggleFollow: toggleFollowMember,
        openMember: openMemberCard,
        openRepost: openRepostPrompt,
        sharePost: sharePost,
        openCompose: mode => openComposeModal(mode || "video"),
        switchFilter: fId => { activeFilter = fId; renderFilterRail(); renderFeed(); },
        submitComment: (pid, txt) => submitInlineComment(pid, txt, ""),
        recordImpression: pid => {
          if (!pid || seenSessionImpressions[pid]) return;
          seenSessionImpressions[pid] = true;
          const p = posts.find(x => x.id === pid);
          if (p) { p.impressions = Number(p.impressions || 0) + 1; pendingImpressions[pid] = (pendingImpressions[pid] || 0) + 1; saveLocalPosts(); }
        }
      });
      return;
    }

    /* MODE INBOX: 1-ON-1 DIRECT MESSAGES & INDIVIDUAL CONTACTS */
    if (activeFilter === "inbox") {
      if (typeof window.fpRenderInlineInbox === "function") {
        window.fpRenderInlineInbox(stage, isHi);
        return;
      }
    }

    /* MODE PEERS: GLOBAL @USERNAME PEER DIRECTORY */
    if (activeFilter === "peers") {
      const peers = collectKnownPeers();
      const myDist = (document.getElementById("dist")?.value || "Jaipur").toLowerCase();
      const myCrop = (typeof cropId !== "undefined" ? String(cropId) : "mustard").toLowerCase();

      const peerCardsHtml = peers.map(m => {
        const isMe = Boolean(profile && profile.uid === m.uid);
        const rm = roleMeta(m.role);
        const handle = normalizeHandle(m.username, m.name, m.uid);
        const karma = computeMemberKarma(m.uid);
        const isFol = Boolean(engaged.followed[m.uid]);
        const sameDist = String(m.location || "").toLowerCase().includes(myDist);
        const sameCrop = String(m.crops || m.position || "").toLowerCase().includes(myCrop);
        const matchTag = isMe
          ? (isHi ? "✨ आप" : "✨ You")
          : (sameDist ? `📍 ${isHi ? "नज़दीकी क्षेत्र" : "Nearby Belt"}` : (sameCrop ? `🎯 ${isHi ? "समान फ़सल" : "Crop Match"}` : `⚡ ${fmtCount(karma)} ${isHi ? "प्रभाव" : "Impact"}`));
        const cTags = String(m.crops || "")
          .split(",").map(x => x.trim()).filter(Boolean).slice(0, 3)
          .map(c => `<span class="vs-pcrop-tag">🌱 ${esc(c)}</span>`).join("");

        return `
          <article class="vs-peer-card">
            <div class="vs-peer-banner role-${esc(m.role)}">
              <span class="vs-peer-match">${esc(matchTag)}</span>
            </div>
            <div class="vs-peer-main">
              <div class="vs-peer-top">
                <div class="vs-av-ring lg role-${esc(m.role)}" data-open-uid="${esc(m.uid)}">
                  <img class="vs-av-img" src="${esc(m.avatar || PRESET_AVATARS[0])}" alt="">
                  <span class="vs-presence-dot"></span>
                  <span class="vs-av-emblem">${rm.icon}</span>
                </div>
                <span class="vs-role-chip role-${esc(m.role)}">${rm.icon} ${isHi ? rm.hi : rm.en}</span>
              </div>
              <div>
                <div style="font-size:.92rem;font-weight:850;color:var(--txt);cursor:pointer;display:flex;align-items:center;gap:5px;flex-wrap:wrap" data-open-uid="${esc(m.uid)}">
                  <span>${esc(m.name)}</span>
                  ${m.verified ? '<span class="vs-ver-tick">✓</span>' : ""}
                  <span class="vs-handle-tag">@${esc(handle)}</span>
                </div>
                <div style="font-size:.73rem;color:var(--txt-2);font-weight:650;margin-top:2px">${esc(m.position)}</div>
                <div style="font-size:.66rem;color:var(--mut);margin-top:2px">📍 ${esc(m.location || "India")}</div>
              </div>
              ${cTags ? `<div class="vs-peer-crops">${cTags}</div>` : ""}
              ${buildSocialChipsHtml(m, true)}
              ${isMe
                ? `<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:2px">
                     <button type="button" class="dbtn" style="height:33px;font-size:.72rem" id="vsPeerEditSelfBtn">✏️ ${isHi ? "प्रोफ़ाइल बदलें" : "Edit Profile"}</button>
                     <button type="button" class="dbtn share" style="height:33px;font-size:.72rem" data-share-idcard="${esc(m.uid)}">📤 ${isHi ? "प्रोफ़ाइल शेयर" : "Share Profile"}</button>
                   </div>`
                : `<div class="vs-peer-actions">
                     <button type="button" class="dbtn" style="height:33px;font-size:.71rem;background:#fefce8;border-color:#fde68a;color:#854d0e;font-weight:800" data-wave-peer="${esc(m.uid)}">👋 ${isHi ? "नमस्ते" : "Wave"}</button>
                     <button type="button" class="dbtn share" style="height:33px;font-size:.71rem" data-dm-uid="${esc(m.uid)}">✉️ ${isHi ? "संदेश" : "Message"}</button>
                     <button type="button" class="dbtn ${isFol ? "bm-on" : ""}" style="height:33px;font-size:.71rem" data-follow-uid="${esc(m.uid)}">${isFol ? (isHi ? "✓ जुड़े" : "✓ Following") : (isHi ? "+ जुड़ें" : "+ Follow")}</button>
                   </div>`}
            </div>
          </article>`;
      }).join("");

      stage.innerHTML = `
        <div class="vs-feed-col">
          <div class="vs-live-pulse-bar">
            <div class="vs-pulse-left">
              <span class="fp-vs-dot"></span>
              <span class="vs-pulse-txt">🟢 ${isHi ? `${peers.length} ऑनलाइन • साथियों से जुड़ें` : `${peers.length} Online • Connect with peers`}</span>
            </div>
            <button type="button" class="vs-pulse-btn" id="vsPeersSetMyIdBtn">🪪 ${profile && profile.name ? ("@" + normalizeHandle(profile.username, profile.name, profile.uid)) : (isHi ? "जुड़ें +" : "Claim @")}</button>
          </div>
          <div class="vs-peers-grid">${peerCardsHtml}</div>
        </div>
      `;
      document.getElementById("vsPeersSetMyIdBtn")?.addEventListener("click", () => {
        if (profile && profile.name) openMemberCard(profile.uid);
        else openIdentityModal();
      });
      document.getElementById("vsPeerEditSelfBtn")?.addEventListener("click", openIdentityModal);
      stage.querySelectorAll("[data-open-uid]").forEach(el => el.addEventListener("click", () => openMemberCard(el.getAttribute("data-open-uid"))));
      stage.querySelectorAll("[data-follow-uid]").forEach(b => b.addEventListener("click", () => toggleFollowMember(b.getAttribute("data-follow-uid"))));
      stage.querySelectorAll("[data-wave-peer]").forEach(b => b.addEventListener("click", () => {
        const target = peers.find(x => x.uid === b.getAttribute("data-wave-peer"));
        if (target && typeof window.sendRealtimePeerWave === "function") window.sendRealtimePeerWave(target);
      }));
      stage.querySelectorAll("[data-dm-uid]").forEach(b => b.addEventListener("click", () => {
        const target = peers.find(x => x.uid === b.getAttribute("data-dm-uid"));
        if (target && typeof window.fpOpenDirectChatWith === "function") window.fpOpenDirectChatWith(target);
      }));
      stage.querySelectorAll("[data-share-idcard]").forEach(b => b.addEventListener("click", () => {
        const target = peers.find(x => x.uid === b.getAttribute("data-share-idcard"));
        if (target && typeof window.shareMemberIdentityCard === "function") window.shareMemberIdentityCard(target, computeMemberKarma(target.uid));
      }));
      return;
    }

    const list = getVisiblePosts();

    /* MODE FLIP: FULL-VIEWPORT 1-CARD SWIPEABLE FOCUS STAGE */
    if (viewMode === "deck") {
      if (deckIdx >= list.length) deckIdx = 0;
      if (!list.length) {
        stage.innerHTML = `<div class="vs-card" style="padding:26px;text-align:center;color:var(--mut);font-size:.84rem;margin:auto">${isHi ? "इस श्रेणी में अभी कोई पोस्ट नहीं है।" : "No posts in this filter yet."}</div>`;
        return;
      }
      const curPost = list[deckIdx];
      const segsHtml = list.slice(0, 16).map((_, i) =>
        `<span class="vs-deck-seg ${i < deckIdx ? "done" : (i === deckIdx ? "cur" : "")}"></span>`
      ).join("");

      stage.innerHTML = `
        <div class="vs-deck-shell">
          <div class="vs-deck-top">
            <span style="font-size:.69rem;font-weight:850;color:#1e3a8a;white-space:nowrap">${deckIdx + 1} / ${list.length}</span>
            <div class="vs-deck-prog">${segsHtml}</div>
            <button type="button" class="dbtn share" style="height:26px;padding:0 10px;font-size:.69rem;width:auto" id="vsDeckComposeBtn">✍️ ${isHi ? "पोस्ट" : "Post"}</button>
          </div>
          <div class="vs-deck-card-slot">
            ${buildPostCardHtml(curPost, isHi, true)}
          </div>
          <div class="vs-deck-nav-bar">
            <button type="button" class="dbtn" style="height:32px;font-size:.73rem;flex:0.9" id="vsDeckPrevBtn">${ic("arrowLeft", 14)} <span>${isHi ? "पिछला" : "Prev"}</span></button>
            <span style="font-size:.64rem;color:var(--mut);font-weight:800">${isHi ? "3D स्वाइप ← →" : "3D Swipe ← →"}</span>
            <button type="button" class="dbtn next" style="height:32px;font-size:.73rem;flex:1" id="vsDeckNextBtn"><span>${isHi ? "अगला" : "Next"}</span> ${ic("arrowRight", 14)}</button>
          </div>
        </div>
      `;
      document.getElementById("vsDeckComposeBtn")?.addEventListener("click", () => openComposeModal("text"));
      document.getElementById("vsDeckPrevBtn")?.addEventListener("click", () => stepDeckCard(-1));
      document.getElementById("vsDeckNextBtn")?.addEventListener("click", () => stepDeckCard(1));
      bindCardInteractions(stage, isHi);
      mountInteractive10sReels(stage);
      observePostImpressions(stage);
      return;
    }

    /* MODE FEED: HIGH-EFFICIENCY GLOBAL STREAM */
    const topHubHtml = buildTopCompactHubHtml(isHi);
    const filteredPeer = filterMemberUid ? findPeerByHandleOrUid(filterMemberUid) : null;
    const filterBannerHtml = filterMemberUid ? `
      <div style="background:#0f172a;color:#fff;border-radius:12px;padding:7px 11px;display:flex;justify-content:space-between;align-items:center;font-size:.73rem;font-weight:750">
        <span>🔍 ${filteredPeer ? ("@" + normalizeHandle(filteredPeer.username, filteredPeer.name, filteredPeer.uid)) : (isHi ? "चयनित सदस्य" : "Selected Peer")}</span>
        <button type="button" class="dbtn" style="height:24px;padding:0 9px;font-size:.68rem;width:auto" id="vsClearMemFilterBtn">✕ ${isHi ? "सभी देखें" : "Show All"}</button>
      </div>` : "";

    const cardsHtml = list.map(p => buildPostCardHtml(p, isHi, false)).join("");

    stage.innerHTML = `
      <div class="vs-feed-col">
        ${topHubHtml}
        ${filterBannerHtml}
        ${cardsHtml || `<div class="vs-card" style="padding:26px;text-align:center;color:var(--mut);font-size:.83rem">${isHi ? "इस श्रेणी में अभी कोई पोस्ट नहीं है।" : "No posts in this filter yet. Start the discussion!"}</div>`}
      </div>
    `;

    document.getElementById("vsToggleStoriesHubBtn")?.addEventListener("click", () => {
      if (window.FP_UI) window.FP_UI.toggleFlag("storiesCollapsed");
      renderFeed();
    });
    document.getElementById("vsOpenPeersDirBtn")?.addEventListener("click", () => {
      activeFilter = "peers";
      renderFilterRail();
      renderFeed();
    });
    document.getElementById("vsStoryMeNode")?.addEventListener("click", () => {
      if (profile && profile.name) openMemberCard(profile.uid);
      else openIdentityModal();
    });
    document.getElementById("vsSlimAvBtn")?.addEventListener("click", openIdentityModal);
    document.getElementById("vsStoryPromptNode")?.addEventListener("click", () => { showPromptDrawer = !showPromptDrawer; renderFeed(); });
    document.getElementById("vsClosePromptBtn")?.addEventListener("click", () => { showPromptDrawer = false; renderFeed(); });
    document.getElementById("vsNextPromptBtn")?.addEventListener("click", () => { promptIdx++; renderFeed(); });
    document.getElementById("vsAnswerPromptBtn")?.addEventListener("click", () => {
      const pr = DAILY_PROMPTS[promptIdx % DAILY_PROMPTS.length];
      openComposeModal("text", { topic: pr.topic, crop: pr.crop });
    });

    document.getElementById("vsQuickTextTrigger")?.addEventListener("click", () => openComposeModal("text"));
    stage.querySelectorAll("[data-qmode]").forEach(b => b.addEventListener("click", () => openComposeModal(b.getAttribute("data-qmode"))));
    document.getElementById("vsClearMemFilterBtn")?.addEventListener("click", () => { filterMemberUid = ""; renderFeed(); });

    bindCardInteractions(stage, isHi);
    mountInteractive10sReels(stage);
    observePostImpressions(stage);
  }

  function bindCardInteractions(stage, isHi) {
    stage.querySelectorAll("[data-open-in-reels]").forEach(btn => {
      btn.addEventListener("click", e => {
        e.stopPropagation();
        const pid = btn.getAttribute("data-open-in-reels");
        if (window.fpCommunityReels) window.fpCommunityReels.openPostInReels(pid);
      });
    });
    stage.querySelectorAll("[data-dbl-like]").forEach(zone => {
      let lastTap = 0;
      zone.addEventListener("click", e => {
        if (e.target.closest("button, a, [data-mention-handle]")) return;
        const now = Date.now();
        if (now - lastTap < 310) {
          e.preventDefault();
          spawnHeartBurst(zone, zone.getAttribute("data-dbl-like"));
          lastTap = 0;
        } else lastTap = now;
      });
    });

    /* Clickable @username mentions inside post body & comments */
    stage.querySelectorAll("[data-mention-handle]").forEach(tag => {
      tag.addEventListener("click", e => {
        e.stopPropagation();
        const h = tag.getAttribute("data-mention-handle");
        const peer = findPeerByHandleOrUid(h);
        if (peer) openMemberCard(peer.uid);
        else if (typeof showToast === "function") showToast(`@${h}`);
      });
    });

    stage.querySelectorAll("[data-expand-txt]").forEach(b => {
      b.addEventListener("click", e => { e.stopPropagation(); expandedTextIds[b.getAttribute("data-expand-txt")] = true; renderFeed(); });
    });

    stage.querySelectorAll("[data-open-uid]").forEach(el => {
      el.addEventListener("click", e => { e.stopPropagation(); openMenuId = ""; openMemberCard(el.getAttribute("data-open-uid")); });
    });

    stage.querySelectorAll("[data-follow-uid]").forEach(b => {
      b.addEventListener("click", e => { e.stopPropagation(); toggleFollowMember(b.getAttribute("data-follow-uid")); });
    });

    stage.querySelectorAll("[data-menu-btn]").forEach(b => {
      b.addEventListener("click", e => {
        e.stopPropagation();
        const pid = b.getAttribute("data-menu-btn");
        openMenuId = openMenuId === pid ? "" : pid;
        stage.querySelectorAll("[data-menu-box]").forEach(m => m.classList.toggle("open", m.getAttribute("data-menu-box") === openMenuId));
      });
    });

    stage.querySelectorAll("[data-copy-post]").forEach(b => {
      b.addEventListener("click", async e => {
        e.stopPropagation();
        openMenuId = "";
        const p = posts.find(x => x.id === b.getAttribute("data-copy-post"));
        if (p) {
          try { await navigator.clipboard.writeText(`${p.authorName} (@${p.username}): ${locText(p.text)}`); } catch (err) {}
          if (typeof showToast === "function") showToast(isHi ? "📋 टेक्स्ट कॉपी हो गया!" : "📋 Copied!");
        }
        renderFeed();
      });
    });

    stage.querySelectorAll("[data-hide-uid]").forEach(b => {
      b.addEventListener("click", e => {
        e.stopPropagation();
        openMenuId = "";
        const uid = b.getAttribute("data-hide-uid");
        if (uid && !blockedUids.includes(uid)) blockedUids.push(uid);
        try { localStorage.setItem(VS_BLOCKED_KEY, JSON.stringify(blockedUids)); } catch (err) {}
        renderFeed();
        if (typeof showToast === "function") showToast(isHi ? "सदस्य हाइड कर दिया गया" : "Hidden posts from this user");
      });
    });

    stage.querySelectorAll("[data-zoom-img]").forEach(btn => {
      btn.addEventListener("click", e => { e.stopPropagation(); if (typeof openModal === "function") openModal(btn.getAttribute("data-zoom-img"), ""); });
    });

    stage.querySelectorAll("[data-jump-crop]").forEach(tag => {
      tag.addEventListener("click", () => { if (typeof selectCrop === "function") selectCrop(tag.getAttribute("data-jump-crop")); });
    });

    stage.querySelectorAll("[data-poll-vote]").forEach(b => {
      b.addEventListener("click", e => {
        e.stopPropagation();
        const [pid, idxStr] = String(b.getAttribute("data-poll-vote")).split("::");
        voteOnPoll(pid, Number(idxStr));
      });
    });

    stage.querySelectorAll("[data-rx]").forEach(b => {
      b.addEventListener("click", e => {
        e.stopPropagation();
        const [pid, rk] = String(b.getAttribute("data-rx")).split("::");
        toggleSignalReaction(pid, rk);
      });
    });

    stage.querySelectorAll("[data-act-like]").forEach(b => b.addEventListener("click", () => toggleLike(b.getAttribute("data-act-like"), b, false)));
    stage.querySelectorAll("[data-act-pin]").forEach(b => b.addEventListener("click", () => togglePin(b.getAttribute("data-act-pin"))));
    stage.querySelectorAll("[data-act-repost]").forEach(b => b.addEventListener("click", () => openRepostPrompt(b.getAttribute("data-act-repost"))));
    stage.querySelectorAll("[data-act-share]").forEach(b => b.addEventListener("click", () => sharePost(b.getAttribute("data-act-share"))));

    stage.querySelectorAll("[data-toggle-thread]").forEach(el => {
      el.addEventListener("click", () => {
        const pid = el.getAttribute("data-toggle-thread");
        openThreadIds[pid] = !openThreadIds[pid];
        renderFeed();
        if (openThreadIds[pid]) setTimeout(() => stage.querySelector(`input[data-cmt-inp="${safeAttr(pid)}"]`)?.focus(), 60);
      });
    });

    stage.querySelectorAll("[data-quick-reply]").forEach(chip => {
      chip.addEventListener("click", () => submitInlineComment(chip.getAttribute("data-quick-reply"), chip.getAttribute("data-qtxt"), ""));
    });

    stage.querySelectorAll("[data-cmt-send]").forEach(b => {
      b.addEventListener("click", () => {
        const pid = b.getAttribute("data-cmt-send");
        const inp = stage.querySelector(`input[data-cmt-inp="${safeAttr(pid)}"]`);
        submitInlineComment(pid, inp?.value || "", inp?.getAttribute("data-parent-id") || "");
      });
    });
    stage.querySelectorAll("input[data-cmt-inp]").forEach(inp => {
      inp.addEventListener("keyup", () => handleMentionKeyup(inp));
      inp.addEventListener("blur", () => setTimeout(hideMentionPicker, 180));
      inp.addEventListener("keydown", e => {
        if (e.key === "Enter") {
          e.preventDefault();
          hideMentionPicker();
          submitInlineComment(inp.getAttribute("data-cmt-inp"), inp.value, inp.getAttribute("data-parent-id") || "");
        }
      });
    });
    stage.querySelectorAll("[data-cmt-reply]").forEach(b => {
      b.addEventListener("click", () => {
        const pid = b.getAttribute("data-cmt-reply");
        const h = b.getAttribute("data-cmt-handle");
        const inp = stage.querySelector(`input[data-cmt-inp="${safeAttr(pid)}"]`);
        if (inp) { inp.value = `@${h} `; inp.focus(); }
      });
    });
    stage.querySelectorAll("[data-cmt-sol]").forEach(b => {
      b.addEventListener("click", () => {
        const [pid, cid] = String(b.getAttribute("data-cmt-sol")).split("::");
        const p = posts.find(x => x.id === pid);
        const c = (p && p.comments || []).find(x => x.id === cid);
        if (c) {
          c.isSolution = !c.isSolution;
          saveLocalPosts(); renderFeed();
          postGas({ action: "vs_engage", kind: "mark_solution", postId: pid, commentId: cid });
        }
      });
    });
    stage.querySelectorAll("[data-edit-post]").forEach(b => {
      b.addEventListener("click", e => {
        e.stopPropagation();
        openMenuId = "";
        const p = posts.find(x => x.id === b.getAttribute("data-edit-post"));
        if (p) openComposeModal("text", { editPost: p });
      });
    });

    stage.querySelectorAll("[data-del-post]").forEach(b => {
      b.addEventListener("click", e => {
        e.stopPropagation();
        openMenuId = "";
        deleteOwnPost(b.getAttribute("data-del-post"));
      });
    });

    stage.querySelectorAll("[data-cmt-del]").forEach(b => {
      b.addEventListener("click", e => {
        e.stopPropagation();
        const [pid, cid] = String(b.getAttribute("data-cmt-del")).split("::");
        deleteOwnComment(pid, cid);
      });
    });

    stage.querySelectorAll("[data-dm-uid]").forEach(b => {
      b.addEventListener("click", e => {
        e.stopPropagation();
        openMenuId = "";
        const peer = findPeerByHandleOrUid(b.getAttribute("data-dm-uid"));
        if (peer && typeof window.fpOpenDirectChatWith === "function") window.fpOpenDirectChatWith(peer);
      });
    });

    stage.querySelectorAll("[data-play-post-track]").forEach(strip => {
      strip.addEventListener("click", async e => {
        if (e.target.closest("a")) return;
        e.stopPropagation();
        const p = posts.find(x => x.id === strip.getAttribute("data-play-post-track"));
        if (p && p.musicTrack && window.fpMusicStudio) {
          await window.fpMusicStudio.toggleTrackFromPost(p.musicTrack, p.id, updatedTrack => {
            Object.assign(p.musicTrack, updatedTrack);
            saveLocalPosts();
          });
          renderFeed();
        }
      });
    });

    stage.querySelectorAll("[data-report-post]").forEach(b => {
      b.addEventListener("click", e => {
        e.stopPropagation();
        openMenuId = "";
        const pid = b.getAttribute("data-report-post");
        postGas({ action: "vs_report", targetType: "post", targetId: pid, uid: getDeviceUid(), reason: "Flagged for moderation" });
        if (typeof showToast === "function") showToast(isHi ? "🚩 रिपोर्ट भेज दी गई" : "🚩 Reported for review");
        renderFeed();
      });
    });
  }

  function bootVadSambad() {
    loadLocalState();
    mountVadSambadDOM();
    syncVadChromeLabels();
  }

  window.fpVadSambad = {
    open: () => activateVadSambad(true),
    hideForOtherTab: () => {
      isVadActive = false;
      hideMentionPicker();
      stopAllCanvasAndVideos(); if (window.fpCommunityReels && window.fpCommunityReels.stop) window.fpCommunityReels.stop();
      flushImpressionsBatch();
      document.getElementById("fpTabVadBtn")?.classList.remove("on");
      const rw = document.getElementById("vadTopicRailWrap"); if (rw) rw.style.display = "none";
      const st = document.getElementById("vadSambadStage");   if (st) st.style.display = "none";
      const fb = document.getElementById("vadFabCompose");    if (fb) fb.style.display = "none";
    },
    closeComposer: closeComposer,
    refresh: () => syncRemoteFeed(true),
    refreshQuiet: syncRemoteFeedQuiet,
    setViewMode: setViewMode,
    openFilter: fId => { if (!isVadActive) activateVadSambad(true); activeFilter = fId; filterMemberUid = ''; renderFilterRail(); renderFeed(); },
    getProfile: () => profile,
    getPosts: () => posts,
    getPeers: collectKnownPeers,
    findPeer: findPeerByHandleOrUid,
    normalizeHandle: normalizeHandle,
    openIdentity: openIdentityModal,
    openMember: openMemberCard,
    openComposerWithPreset: (mode, preset) => {
      if (!isVadActive) activateVadSambad(true);
      setTimeout(() => openComposeModal(mode || "text", preset || {}), 60);
    },
    focusPost: (pid, expandThread) => {
      if (!isVadActive) activateVadSambad(false);
      activeFilter = "all";
      filterMemberUid = "";
      if (expandThread) openThreadIds[pid] = true;
      renderFilterRail();
      renderFeed();
      setTimeout(() => {
        const card = document.querySelector(`#vadSambadStage .vs-card[data-post-id="${safeAttr(pid)}"]`);
        if (card) {
          card.style.boxShadow = "0 0 0 3px #2563eb, 0 14px 32px rgba(30,58,138,.24)";
          card.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      }, 90);
    },
    postGas: postGas
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bootVadSambad);
  else bootVadSambad();
})();
;
