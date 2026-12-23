/* =======================================================================
   FASAL PANNA v24.0 — DETACHABLE COMMUNITY ENGINE (3D SWIPE + VECTOR ICONS)
   - 1st: Global English Default • 2nd: 1:1 Semantically Correlated Hindi
   - @username Claiming, Live Handle Suggestions, @mention Picker & Vanity Links
   - Streamlined Onboarding, Zero Duplicate Counters & Adaptive Quiet Sync
   ======================================================================= */
(function initFasalPannaGlobalCommunityV21() {
  const VS_PROFILE_KEY = "fp_vs_profile_v17";
  const VS_POSTS_KEY   = "fp_vs_posts_v26";
  const VS_DIR_KEY     = "fp_vs_directory_v26";
  const FIXED_SEED_HANDLES = {
    vsu_expert_arvind:    { username: "arvind.agronomy", crops: "Wheat, Soil Health, Mustard" },
    vsu_user_vikram:      { username: "vikram.horti",    crops: "Tomato, Drip Horti, Chilli" },
    vsu_expert_kavita:    { username: "kavita.crops",    crops: "Mustard, Gram, Oilseeds IPM" },
    vsu_farmer_rameshwar: { username: "rameshwar.dausa", crops: "Mustard 45S46, Wheat Raj-4079" },
    vsu_student_priya:    { username: "priya.agri",      crops: "Chickpea, Agri-Drone Trials" },
    vsu_dealer_mahaveer:  { username: "mahaveer.inputs", crops: "Coriander, Jeera, Bio-Inputs" }
  };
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
    { id: "all",     icKey: "feed",  icon: "🔥", en: "Feed",     hi: "फ़ीड" },
    { id: "videos",  icKey: "reel",  icon: "🎬", en: "Reels",    hi: "रील्स" },
    { id: "peers",   icKey: "users", icon: "👥", en: "Peers",    hi: "साथी" },
    { id: "inbox",   icKey: "mail",  icon: "✉️", en: "Messages", hi: "संदेश" },
    { id: "pinned",  icKey: "pin",   icon: "📌", en: "Saved",    hi: "सेव" }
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
  const SEED_POSTS     = [{"id": "vs_seed_expert_cri", "createdAt": "2026-12-20 07:40:00", "uid": "vsu_expert_arvind", "authorName": "Dr. Arvind Shekhawat", "role": "expert", "position": "Senior Agronomist • Soil & Wheat Productivity, Jaipur", "authorAvatar": "data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%22160%22%20height=%22160%22%20viewBox=%220%200%20160%20160%22%3E%20%3Cdefs%3E%3ClinearGradient%20id=%22g%22%20x1=%220%22%20y1=%220%22%20x2=%221%22%20y2=%221%22%3E%3Cstop%20offset=%220%25%22%20stop-color=%22%231e3a8a%22/%3E%3Cstop%20offset=%22100%25%22%20stop-color=%22%232563eb%22/%3E%3C/linearGradient%3E%3C/defs%3E%20%3Crect%20width=%22160%22%20height=%22160%22%20rx=%2280%22%20fill=%22url%28%23g%29%22/%3E%20%3Ccircle%20cx=%2280%22%20cy=%2258%22%20r=%2226%22%20fill=%22%23e2ab79%22/%3E%20%3Cpath%20d=%22M54%2054%20C54%2031%20106%2031%20106%2054%20C101%2044%2092%2041%2080%2041%20C68%2041%2059%2044%2054%2054%20Z%22%20fill=%22%231e293b%22/%3E%20%3Cpath%20d=%22M28%20152%20C33%20108%2055%2095%2080%2095%20C105%2095%20127%20108%20132%20152%20Z%22%20fill=%22%23047857%22/%3E%20%3Ctext%20x=%2280%22%20y=%22136%22%20text-anchor=%22middle%22%20fill=%22%23ffffff%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2221%22%20font-weight=%22800%22%3EAS%3C/text%3E%20%3C/svg%3E", "verified": true, "socials": {"linkedin": "https://www.linkedin.com/", "youtube": "https://www.youtube.com/"}, "location": "Jaipur, RJ", "topic": "yield", "cropTag": "wheat", "intent": "hack", "globalPinned": false, "text": {"en": "Wheat 20–25 DAS alert: Avoid mixing Zinc Sulphate directly with DAP—it forms insoluble Zinc Phosphate and locks up both nutrients. Irrigate at 21d CRI, apply 45 kg Urea/acre in moist soil, and spray Chelated Zinc (12% EDTA @ 0.5 g/L) 5 days later for +3 to 4 Q/acre stronger tillering. #WheatCRI #SoilHealth", "hi": "20–25 दिन की गेहूं सलाह: जिंक सल्फेट को सीधे DAP के साथ न मिलाएं—इससे अघुलनशील जिंक फॉस्फेट बनकर दोनों तत्व लॉक हो जाते हैं। 21वें दिन CRI सिंचाई करें, नमी में 45 किग्रा यूरिया/एकड़ दें और 5 दिन बाद चिलेटेड जिंक (12% EDTA @ 0.5g/L) स्प्रे करें—3 से 4 क्विंटल/एकड़ अधिक फुटाव मिलता है। #WheatCRI"}, "mediaType": "image", "mediaUrl": "data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%22800%22%20height=%22380%22%20viewBox=%220%200%20800%20380%22%3E%20%3Cdefs%3E%3ClinearGradient%20id=%22bgw%22%20x1=%220%22%20y1=%220%22%20x2=%221%22%20y2=%221%22%3E%3Cstop%20offset=%220%25%22%20stop-color=%22%230f172a%22/%3E%3Cstop%20offset=%22100%25%22%20stop-color=%22%231e3a8a%22/%3E%3C/linearGradient%3E%3C/defs%3E%20%3Crect%20width=%22800%22%20height=%22380%22%20fill=%22url%28%23bgw%29%22/%3E%20%3Crect%20x=%2230%22%20y=%2222%22%20width=%22740%22%20height=%2250%22%20rx=%2212%22%20fill=%22rgba%28255,255,255,0.1%29%22/%3E%20%3Ctext%20x=%2252%22%20y=%2253%22%20fill=%22%23fde047%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2220%22%20font-weight=%22900%22%3EWHEAT%2021-DAY%20CRI%20%2B%20ZINC-PHOSPHORUS%20SEPARATION%20PROTOCOL%3C/text%3E%20%3Crect%20x=%2230%22%20y=%2290%22%20width=%22356%22%20height=%22264%22%20rx=%2215%22%20fill=%22rgba%28239,68,68,0.16%29%22%20stroke=%22%23f87171%22/%3E%20%3Ctext%20x=%2252%22%20y=%22126%22%20fill=%22%23fca5a5%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2217%22%20font-weight=%22900%22%3E%E2%9C%95%20AVOID:%20DAP%20%2B%20ZINC%20MIX%3C/text%3E%20%3Ctext%20x=%2252%22%20y=%22164%22%20fill=%22%23e2e8f0%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2215.5%22%3E%E2%80%A2%20Forms%20insoluble%20Zinc%20Phosphate%3C/text%3E%20%3Ctext%20x=%2252%22%20y=%22196%22%20fill=%22%23e2e8f0%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2215.5%22%3E%E2%80%A2%20Locks%20P%20%26amp;%20Zn%20away%20from%20roots%3C/text%3E%20%3Ctext%20x=%2252%22%20y=%22228%22%20fill=%22%23e2e8f0%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2215.5%22%3E%E2%80%A2%20Pale%20yellow%20tillers%20at%2025%E2%80%9330d%3C/text%3E%20%3Crect%20x=%22414%22%20y=%2290%22%20width=%22356%22%20height=%22264%22%20rx=%2215%22%20fill=%22rgba%2816,185,129,0.2%29%22%20stroke=%22%2334d399%22%20stroke-width=%222%22/%3E%20%3Ctext%20x=%22436%22%20y=%22126%22%20fill=%22%236ee7b7%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2217%22%20font-weight=%22900%22%3E%E2%9C%93%20PROVEN:%2021d%20CRI%20%2B%205d%20GAP%3C/text%3E%20%3Ctext%20x=%22436%22%20y=%22164%22%20fill=%22%23ffffff%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2215.5%22%3E%E2%80%A2%20Basal:%2050%20kg%20DAP%20%2B%2025%20kg%20MOP/ac%3C/text%3E%20%3Ctext%20x=%22436%22%20y=%22196%22%20fill=%22%23ffffff%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2215.5%22%3E%E2%80%A2%2021d%20CRI%20Water%20%2B%2045%20kg%20Urea%3C/text%3E%20%3Ctext%20x=%22436%22%20y=%22228%22%20fill=%22%23ffffff%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2215.5%22%3E%E2%80%A2%20EDTA%20Zn%2012%25%20%40%200.5g/L%20foliar%3C/text%3E%20%3Crect%20x=%22436%22%20y=%22294%22%20width=%22312%22%20height=%2240%22%20rx=%2210%22%20fill=%22%2310b981%22/%3E%20%3Ctext%20x=%22592%22%20y=%22320%22%20text-anchor=%22middle%22%20fill=%22%23042f1e%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2216.5%22%20font-weight=%22900%22%3E%2B3.2%20to%204.0%20Q/Acre%20Extra%20Yield%3C/text%3E%20%3C/svg%3E", "mediaThumb": "data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%22800%22%20height=%22380%22%20viewBox=%220%200%20800%20380%22%3E%20%3Cdefs%3E%3ClinearGradient%20id=%22bgw%22%20x1=%220%22%20y1=%220%22%20x2=%221%22%20y2=%221%22%3E%3Cstop%20offset=%220%25%22%20stop-color=%22%230f172a%22/%3E%3Cstop%20offset=%22100%25%22%20stop-color=%22%231e3a8a%22/%3E%3C/linearGradient%3E%3C/defs%3E%20%3Crect%20width=%22800%22%20height=%22380%22%20fill=%22url%28%23bgw%29%22/%3E%20%3Crect%20x=%2230%22%20y=%2222%22%20width=%22740%22%20height=%2250%22%20rx=%2212%22%20fill=%22rgba%28255,255,255,0.1%29%22/%3E%20%3Ctext%20x=%2252%22%20y=%2253%22%20fill=%22%23fde047%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2220%22%20font-weight=%22900%22%3EWHEAT%2021-DAY%20CRI%20%2B%20ZINC-PHOSPHORUS%20SEPARATION%20PROTOCOL%3C/text%3E%20%3Crect%20x=%2230%22%20y=%2290%22%20width=%22356%22%20height=%22264%22%20rx=%2215%22%20fill=%22rgba%28239,68,68,0.16%29%22%20stroke=%22%23f87171%22/%3E%20%3Ctext%20x=%2252%22%20y=%22126%22%20fill=%22%23fca5a5%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2217%22%20font-weight=%22900%22%3E%E2%9C%95%20AVOID:%20DAP%20%2B%20ZINC%20MIX%3C/text%3E%20%3Ctext%20x=%2252%22%20y=%22164%22%20fill=%22%23e2e8f0%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2215.5%22%3E%E2%80%A2%20Forms%20insoluble%20Zinc%20Phosphate%3C/text%3E%20%3Ctext%20x=%2252%22%20y=%22196%22%20fill=%22%23e2e8f0%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2215.5%22%3E%E2%80%A2%20Locks%20P%20%26amp;%20Zn%20away%20from%20roots%3C/text%3E%20%3Ctext%20x=%2252%22%20y=%22228%22%20fill=%22%23e2e8f0%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2215.5%22%3E%E2%80%A2%20Pale%20yellow%20tillers%20at%2025%E2%80%9330d%3C/text%3E%20%3Crect%20x=%22414%22%20y=%2290%22%20width=%22356%22%20height=%22264%22%20rx=%2215%22%20fill=%22rgba%2816,185,129,0.2%29%22%20stroke=%22%2334d399%22%20stroke-width=%222%22/%3E%20%3Ctext%20x=%22436%22%20y=%22126%22%20fill=%22%236ee7b7%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2217%22%20font-weight=%22900%22%3E%E2%9C%93%20PROVEN:%2021d%20CRI%20%2B%205d%20GAP%3C/text%3E%20%3Ctext%20x=%22436%22%20y=%22164%22%20fill=%22%23ffffff%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2215.5%22%3E%E2%80%A2%20Basal:%2050%20kg%20DAP%20%2B%2025%20kg%20MOP/ac%3C/text%3E%20%3Ctext%20x=%22436%22%20y=%22196%22%20fill=%22%23ffffff%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2215.5%22%3E%E2%80%A2%2021d%20CRI%20Water%20%2B%2045%20kg%20Urea%3C/text%3E%20%3Ctext%20x=%22436%22%20y=%22228%22%20fill=%22%23ffffff%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2215.5%22%3E%E2%80%A2%20EDTA%20Zn%2012%25%20%40%200.5g/L%20foliar%3C/text%3E%20%3Crect%20x=%22436%22%20y=%22294%22%20width=%22312%22%20height=%2240%22%20rx=%2210%22%20fill=%22%2310b981%22/%3E%20%3Ctext%20x=%22592%22%20y=%22320%22%20text-anchor=%22middle%22%20fill=%22%23042f1e%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2216.5%22%20font-weight=%22900%22%3E%2B3.2%20to%204.0%20Q/Acre%20Extra%20Yield%3C/text%3E%20%3C/svg%3E", "videoSec": 0, "reactions": {"heart": 164, "field": 58, "fire": 42, "clap": 31}, "impressions": 2480, "likes": 164, "reposts": 38, "commentsCount": 2, "pins": 72, "shares": 49, "comments": [{"id": "vsc_s1", "postId": "vs_seed_expert_cri", "createdAt": "2026-12-20 08:05:00", "parentId": "", "uid": "vsu_farmer_rameshwar", "authorName": "Rameshwar Meena", "role": "farmer", "position": "Wheat & Mustard Grower • 14 Bigha, Dausa", "authorAvatar": "data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%22160%22%20height=%22160%22%20viewBox=%220%200%20160%20160%22%3E%20%3Cdefs%3E%3ClinearGradient%20id=%22g%22%20x1=%220%22%20y1=%220%22%20x2=%221%22%20y2=%221%22%3E%3Cstop%20offset=%220%25%22%20stop-color=%22%23064e3b%22/%3E%3Cstop%20offset=%22100%25%22%20stop-color=%22%2310b981%22/%3E%3C/linearGradient%3E%3C/defs%3E%20%3Crect%20width=%22160%22%20height=%22160%22%20rx=%2280%22%20fill=%22url%28%23g%29%22/%3E%20%3Ccircle%20cx=%2280%22%20cy=%2258%22%20r=%2226%22%20fill=%22%23eab676%22/%3E%20%3Cpath%20d=%22M54%2054%20C54%2031%20106%2031%20106%2054%20C101%2044%2092%2041%2080%2041%20C68%2041%2059%2044%2054%2054%20Z%22%20fill=%22%231e293b%22/%3E%20%3Cpath%20d=%22M28%20152%20C33%20108%2055%2095%2080%2095%20C105%2095%20127%20108%20132%20152%20Z%22%20fill=%22%23d97706%22/%3E%20%3Ctext%20x=%2280%22%20y=%22136%22%20text-anchor=%22middle%22%20fill=%22%23ffffff%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2221%22%20font-weight=%22800%22%3ERM%3C/text%3E%20%3C/svg%3E", "verified": false, "text": {"en": "Separated DAP and EDTA Zinc spray in Raj-4079 last Rabi—counted 12 productive tillers/hill instead of 7. Safe to co-spray 19:19:19 with EDTA Zinc?", "hi": "पिछली रबी में राज-4079 गेहूं में DAP और EDTA जिंक अलग रखने से प्रति पौधा 7 के बजाय 12 कल्ले मिले। क्या EDTA जिंक के साथ 19:19:19 मिला सकते हैं?"}, "likes": 19, "isSolution": false, "username": "rameshwar.dausa"}, {"id": "vsc_s2", "postId": "vs_seed_expert_cri", "createdAt": "2026-12-20 08:18:00", "parentId": "vsc_s1", "uid": "vsu_expert_arvind", "authorName": "Dr. Arvind Shekhawat", "role": "expert", "position": "Senior Agronomist • Soil & Wheat Productivity, Jaipur", "authorAvatar": "data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%22160%22%20height=%22160%22%20viewBox=%220%200%20160%20160%22%3E%20%3Cdefs%3E%3ClinearGradient%20id=%22g%22%20x1=%220%22%20y1=%220%22%20x2=%221%22%20y2=%221%22%3E%3Cstop%20offset=%220%25%22%20stop-color=%22%231e3a8a%22/%3E%3Cstop%20offset=%22100%25%22%20stop-color=%22%232563eb%22/%3E%3C/linearGradient%3E%3C/defs%3E%20%3Crect%20width=%22160%22%20height=%22160%22%20rx=%2280%22%20fill=%22url%28%23g%29%22/%3E%20%3Ccircle%20cx=%2280%22%20cy=%2258%22%20r=%2226%22%20fill=%22%23e2ab79%22/%3E%20%3Cpath%20d=%22M54%2054%20C54%2031%20106%2031%20106%2054%20C101%2044%2092%2041%2080%2041%20C68%2041%2059%2044%2054%2054%20Z%22%20fill=%22%231e293b%22/%3E%20%3Cpath%20d=%22M28%20152%20C33%20108%2055%2095%2080%2095%20C105%2095%20127%20108%20132%20152%20Z%22%20fill=%22%23047857%22/%3E%20%3Ctext%20x=%2280%22%20y=%22136%22%20text-anchor=%22middle%22%20fill=%22%23ffffff%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2221%22%20font-weight=%22800%22%3EAS%3C/text%3E%20%3C/svg%3E", "verified": true, "text": {"en": "@rameshwar.dausa Yes—Chelated EDTA Zinc (0.5 g/L) is compatible with water-soluble 19:19:19 (5 g/L) if dissolved separately before adding to the spray tank.", "hi": "@rameshwar.dausa जी हां—चिलेटेड EDTA जिंक (0.5 ग्राम/लीटर) को घुलनशील 19:19:19 (5 ग्राम/लीटर) के साथ अलग-अलग घोलकर सुरक्षित स्प्रे कर सकते हैं।"}, "likes": 34, "isSolution": true, "username": "arvind.agronomy"}], "username": "arvind.agronomy"}, {"id": "vs_seed_video_tomato", "createdAt": "2026-12-20 08:45:00", "uid": "vsu_user_vikram", "authorName": "Vikramaditya Singh", "role": "user", "position": "Founder • Marudhar Drip & Protected Horti Farm, Chomu", "authorAvatar": "data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%22160%22%20height=%22160%22%20viewBox=%220%200%20160%20160%22%3E%20%3Cdefs%3E%3ClinearGradient%20id=%22g%22%20x1=%220%22%20y1=%220%22%20x2=%221%22%20y2=%221%22%3E%3Cstop%20offset=%220%25%22%20stop-color=%22%23134e4a%22/%3E%3Cstop%20offset=%22100%25%22%20stop-color=%22%2314b8a6%22/%3E%3C/linearGradient%3E%3C/defs%3E%20%3Crect%20width=%22160%22%20height=%22160%22%20rx=%2280%22%20fill=%22url%28%23g%29%22/%3E%20%3Ccircle%20cx=%2280%22%20cy=%2258%22%20r=%2226%22%20fill=%22%23e5b887%22/%3E%20%3Cpath%20d=%22M54%2054%20C54%2031%20106%2031%20106%2054%20C101%2044%2092%2041%2080%2041%20C68%2041%2059%2044%2054%2054%20Z%22%20fill=%22%230f172a%22/%3E%20%3Cpath%20d=%22M28%20152%20C33%20108%2055%2095%2080%2095%20C105%2095%20127%20108%20132%20152%20Z%22%20fill=%22%231e40af%22/%3E%20%3Ctext%20x=%2280%22%20y=%22136%22%20text-anchor=%22middle%22%20fill=%22%23ffffff%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2221%22%20font-weight=%22800%22%3EVS%3C/text%3E%20%3C/svg%3E", "verified": true, "socials": {"linkedin": "https://www.linkedin.com/", "youtube": "https://www.youtube.com/", "social": "https://www.instagram.com/"}, "location": "Chomu, Jaipur", "topic": "tech", "cropTag": "tomato", "intent": "trial", "globalPinned": false, "text": {"en": "10-sec field clip from our staked Tomato block (Day 42): 1.2 bar drip lateral pressure + 24 staggered yellow/blue sticky traps per acre (15 cm above canopy) cut whitefly & thrips sprays from 6 rounds down to 2, saving ₹3,400/acre. #10sFieldClip #TomatoIPM", "hi": "हमारे बांस-बंधाई टमाटर प्लॉट (42 दिन) का 10-सेकंड वीडियो: 1.2 बार ड्रिप प्रेशर और फसल से 15 सेमी ऊपर 24 पीले/नीले स्टिकी ट्रैप प्रति एकड़ लगाने से सफेद मक्खी व थ्रिप्स स्प्रे 6 से घटकर 2 रह गए—₹3,400/एकड़ की सीधी बचत! #10sFieldClip"}, "mediaType": "video", "mediaUrl": "canvas_reel://tomato_drip", "mediaThumb": "", "videoSec": 10.0, "reelCaption": {"en": "Live 10s Telemetry: 1.2 bar Drip Venturi + 24 Sticky Traps/Acre", "hi": "10s फील्ड रील: 1.2 बार ड्रिप वेंचुरी + 24 स्टिकी ट्रैप/एकड़"}, "reactions": {"heart": 129, "field": 44, "fire": 51, "clap": 19}, "impressions": 1845, "likes": 129, "reposts": 27, "commentsCount": 2, "pins": 46, "shares": 33, "comments": [{"id": "vsc_s3", "postId": "vs_seed_video_tomato", "createdAt": "2026-12-20 09:02:00", "parentId": "", "uid": "vsu_student_priya", "authorName": "Priya Choudhary", "role": "student", "position": "Final Year B.Sc. (Hons) Agri • SKNAU Jobner", "authorAvatar": "data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%22160%22%20height=%22160%22%20viewBox=%220%200%20160%20160%22%3E%20%3Cdefs%3E%3ClinearGradient%20id=%22g%22%20x1=%220%22%20y1=%220%22%20x2=%221%22%20y2=%221%22%3E%3Cstop%20offset=%220%25%22%20stop-color=%22%23312e81%22/%3E%3Cstop%20offset=%22100%25%22%20stop-color=%22%236366f1%22/%3E%3C/linearGradient%3E%3C/defs%3E%20%3Crect%20width=%22160%22%20height=%22160%22%20rx=%2280%22%20fill=%22url%28%23g%29%22/%3E%20%3Ccircle%20cx=%2280%22%20cy=%2258%22%20r=%2226%22%20fill=%22%23f1c27d%22/%3E%20%3Cpath%20d=%22M54%2054%20C54%2031%20106%2031%20106%2054%20C101%2044%2092%2041%2080%2041%20C68%2041%2059%2044%2054%2054%20Z%22%20fill=%22%231e293b%22/%3E%20%3Cpath%20d=%22M28%20152%20C33%20108%2055%2095%2080%2095%20C105%2095%20127%20108%20132%20152%20Z%22%20fill=%22%230284c7%22/%3E%20%3Ctext%20x=%2280%22%20y=%22136%22%20text-anchor=%22middle%22%20fill=%22%23ffffff%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2221%22%20font-weight=%22800%22%3EPC%3C/text%3E%20%3C/svg%3E", "verified": false, "text": {"en": "Super clean setup! What yellow-to-blue trap ratio worked best against early thrips & whitefly?", "hi": "शानदार मॉडल! सफेद मक्खी और थ्रिप्स दोनों को रोकने के लिए पीले व नीले ट्रैप का क्या अनुपात रखा?"}, "likes": 14, "isSolution": false, "username": "priya.agri"}, {"id": "vsc_s4", "postId": "vs_seed_video_tomato", "createdAt": "2026-12-20 09:14:00", "parentId": "vsc_s3", "uid": "vsu_user_vikram", "authorName": "Vikramaditya Singh", "role": "user", "position": "Founder • Marudhar Drip & Protected Horti Farm, Chomu", "authorAvatar": "data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%22160%22%20height=%22160%22%20viewBox=%220%200%20160%20160%22%3E%20%3Cdefs%3E%3ClinearGradient%20id=%22g%22%20x1=%220%22%20y1=%220%22%20x2=%221%22%20y2=%221%22%3E%3Cstop%20offset=%220%25%22%20stop-color=%22%23134e4a%22/%3E%3Cstop%20offset=%22100%25%22%20stop-color=%22%2314b8a6%22/%3E%3C/linearGradient%3E%3C/defs%3E%20%3Crect%20width=%22160%22%20height=%22160%22%20rx=%2280%22%20fill=%22url%28%23g%29%22/%3E%20%3Ccircle%20cx=%2280%22%20cy=%2258%22%20r=%2226%22%20fill=%22%23e5b887%22/%3E%20%3Cpath%20d=%22M54%2054%20C54%2031%20106%2031%20106%2054%20C101%2044%2092%2041%2080%2041%20C68%2041%2059%2044%2054%2054%20Z%22%20fill=%22%230f172a%22/%3E%20%3Cpath%20d=%22M28%20152%20C33%20108%2055%2095%2080%2095%20C105%2095%20127%20108%20132%20152%20Z%22%20fill=%22%231e40af%22/%3E%20%3Ctext%20x=%2280%22%20y=%22136%22%20text-anchor=%22middle%22%20fill=%22%23ffffff%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2221%22%20font-weight=%22800%22%3EVS%3C/text%3E%20%3C/svg%3E", "verified": true, "text": {"en": "@priya.agri 16 Yellow + 8 Blue traps per acre (2:1 ratio), placing 4 extra yellow traps on the windward border rows!", "hi": "@priya.agri प्रति एकड़ 16 पीले + 8 नीले ट्रैप (2:1 अनुपात), जिसमें हवा वाली बाहरी मेड़ पर 4 अतिरिक्त पीले ट्रैप लगाए हैं!"}, "likes": 22, "isSolution": true, "username": "vikram.horti"}], "username": "vikram.horti"}, {"id": "vs_seed_poll_kavita", "createdAt": "2026-12-20 09:22:00", "uid": "vsu_expert_kavita", "authorName": "Dr. Kavita Rathore", "role": "expert", "position": "Plant Pathologist • Oilseeds & Rabi Frost Protection", "authorAvatar": "data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%22160%22%20height=%22160%22%20viewBox=%220%200%20160%20160%22%3E%20%3Cdefs%3E%3ClinearGradient%20id=%22g%22%20x1=%220%22%20y1=%220%22%20x2=%221%22%20y2=%221%22%3E%3Cstop%20offset=%220%25%22%20stop-color=%22%230c4a6e%22/%3E%3Cstop%20offset=%22100%25%22%20stop-color=%22%230284c7%22/%3E%3C/linearGradient%3E%3C/defs%3E%20%3Crect%20width=%22160%22%20height=%22160%22%20rx=%2280%22%20fill=%22url%28%23g%29%22/%3E%20%3Ccircle%20cx=%2280%22%20cy=%2258%22%20r=%2226%22%20fill=%22%23f3c69f%22/%3E%20%3Cpath%20d=%22M54%2054%20C54%2031%20106%2031%20106%2054%20C101%2044%2092%2041%2080%2041%20C68%2041%2059%2044%2054%2054%20Z%22%20fill=%22%230f172a%22/%3E%20%3Cpath%20d=%22M28%20152%20C33%20108%2055%2095%2080%2095%20C105%2095%20127%20108%20132%20152%20Z%22%20fill=%22%230f766e%22/%3E%20%3Ctext%20x=%2280%22%20y=%22136%22%20text-anchor=%22middle%22%20fill=%22%23ffffff%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2221%22%20font-weight=%22800%22%3EKR%3C/text%3E%20%3C/svg%3E", "verified": true, "socials": {"linkedin": "https://www.linkedin.com/"}, "location": "Bharatpur, RJ", "topic": "yield", "cropTag": "mustard", "intent": "trial", "globalPinned": false, "text": {"en": "Live Rabi Field Poll across Rajasthan, MP & UP belts: With night lows touching 4–6°C at pod-filling stage in Mustard, which foliar shield gave your plot the best frost tolerance + grain weight? Tap to vote & compare live district results 👇 #MustardPoll #FrostShield", "hi": "लाइव रबी फील्ड पोल (राजस्थान, मप्र व यूपी): सरसों में फली बनते समय रात का तापमान 4–6°C जाने पर किस पर्णीय स्प्रे से आपको पाले से सबसे बेहतर सुरक्षा और दाने का वजन मिला? नीचे वोट करें और लाइव परिणाम देखें 👇 #MustardPoll"}, "mediaType": "none", "mediaUrl": "", "videoSec": 0, "poll": {"q": {"en": "Best 45–60 DAS Mustard Frost & Pod-Fill Foliar Protocol?", "hi": "45–60 दिन की सरसों में पाला सुरक्षा व फली भराव हेतु सर्वश्रेष्ठ स्प्रे?"}, "opts": [{"en": "Wettable Sulphur 80% WP (2.5 g/L) + Light Border Water", "hi": "घुलनशील सल्फर 80% WP (2.5 g/L) + हल्की सिंचाई", "votes": 148}, {"en": "NPK 00:52:34 (5 g/L) + Boron 20% (1 g/L)", "hi": "NPK 00:52:34 (5 g/L) + बोरॉन 20% (1 g/L)", "votes": 112}, {"en": "Thiourea (0.5 g/L) Rescue Foliar Spray", "hi": "थायोयूरिया (0.5 g/L) पाला सुरक्षा स्प्रे", "votes": 54}, {"en": "Evening Smoke / Irrigation Only (No Foliar)", "hi": "केवल शाम की सिंचाई (बिना स्प्रे)", "votes": 29}], "note": {"en": "ICAR-DRMR Benchmark: Afternoon Sulphur 80% WP (2.5 g/L) + light irrigation raises canopy temp by ~1.5°C and boosts oil content by 1.5–2%.", "hi": "ICAR-DRMR मानक: दोपहर में सल्फर 80% WP (2.5 g/L) + हल्की सिंचाई फसल का तापमान ~1.5°C बनाए रखती है और तेल प्रतिशत 1.5–2% बढ़ाती है।"}}, "reactions": {"heart": 118, "field": 64, "fire": 29, "clap": 37}, "impressions": 2110, "likes": 118, "reposts": 31, "commentsCount": 1, "pins": 58, "shares": 41, "comments": [{"id": "vsc_p1", "postId": "vs_seed_poll_kavita", "createdAt": "2026-12-20 09:34:00", "parentId": "", "uid": "vsu_farmer_rameshwar", "authorName": "Rameshwar Meena", "role": "farmer", "position": "Progressive Mustard & Wheat Grower • 14 Bigha, Dausa", "authorAvatar": "data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%22160%22%20height=%22160%22%20viewBox=%220%200%20160%20160%22%3E%20%3Cdefs%3E%3ClinearGradient%20id=%22g%22%20x1=%220%22%20y1=%220%22%20x2=%221%22%20y2=%221%22%3E%3Cstop%20offset=%220%25%22%20stop-color=%22%23064e3b%22/%3E%3Cstop%20offset=%22100%25%22%20stop-color=%22%2310b981%22/%3E%3C/linearGradient%3E%3C/defs%3E%20%3Crect%20width=%22160%22%20height=%22160%22%20rx=%2280%22%20fill=%22url%28%23g%29%22/%3E%20%3Ccircle%20cx=%2280%22%20cy=%2258%22%20r=%2226%22%20fill=%22%23eab676%22/%3E%20%3Cpath%20d=%22M54%2054%20C54%2031%20106%2031%20106%2054%20C101%2044%2092%2041%2080%2041%20C68%2041%2059%2044%2054%2054%20Z%22%20fill=%22%231e293b%22/%3E%20%3Cpath%20d=%22M28%20152%20C33%20108%2055%2095%2080%2095%20C105%2095%20127%20108%20132%20152%20Z%22%20fill=%22%23d97706%22/%3E%20%3Ctext%20x=%2280%22%20y=%22136%22%20text-anchor=%22middle%22%20fill=%22%23ffffff%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2221%22%20font-weight=%22800%22%3ERM%3C/text%3E%20%3C/svg%3E", "verified": false, "text": {"en": "Voted Sulphur 80% WP + light border irrigation! Saved our 45S46 plot during January cold wave in Lalsot without any flower drop.", "hi": "सल्फर 80% WP + हल्की सिंचाई को वोट दिया! लालसोट में पिछली शीतलहर के दौरान हमारी 45S46 सरसों में फूल झड़ने से पूरा बचाव हुआ था।"}, "likes": 24, "isSolution": true, "username": "rameshwar.dausa"}], "username": "kavita.crops"}, {"id": "vs_seed_farmer_mustard", "createdAt": "2026-12-20 09:10:00", "uid": "vsu_farmer_rameshwar", "authorName": "Rameshwar Meena", "role": "farmer", "position": "Progressive Mustard & Wheat Grower • 14 Bigha, Dausa", "authorAvatar": "data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%22160%22%20height=%22160%22%20viewBox=%220%200%20160%20160%22%3E%20%3Cdefs%3E%3ClinearGradient%20id=%22g%22%20x1=%220%22%20y1=%220%22%20x2=%221%22%20y2=%221%22%3E%3Cstop%20offset=%220%25%22%20stop-color=%22%23064e3b%22/%3E%3Cstop%20offset=%22100%25%22%20stop-color=%22%2310b981%22/%3E%3C/linearGradient%3E%3C/defs%3E%20%3Crect%20width=%22160%22%20height=%22160%22%20rx=%2280%22%20fill=%22url%28%23g%29%22/%3E%20%3Ccircle%20cx=%2280%22%20cy=%2258%22%20r=%2226%22%20fill=%22%23eab676%22/%3E%20%3Cpath%20d=%22M54%2054%20C54%2031%20106%2031%20106%2054%20C101%2044%2092%2041%2080%2041%20C68%2041%2059%2044%2054%2054%20Z%22%20fill=%22%231e293b%22/%3E%20%3Cpath%20d=%22M28%20152%20C33%20108%2055%2095%2080%2095%20C105%2095%20127%20108%20132%20152%20Z%22%20fill=%22%23d97706%22/%3E%20%3Ctext%20x=%2280%22%20y=%22136%22%20text-anchor=%22middle%22%20fill=%22%23ffffff%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2221%22%20font-weight=%22800%22%3ERM%3C/text%3E%20%3C/svg%3E", "verified": false, "socials": {}, "location": "Lalsot, Dausa", "topic": "yield", "cropTag": "mustard", "intent": "advice", "globalPinned": false, "text": {"en": "Side-by-side trial on my 45S46 Mustard field at 52 days: Foliar NPK 00:52:34 (1 kg/acre) + Boron 20% (150 g/acre) pushed primary branching from 6 to 11 shoots per plant! Should I keep a 7-day gap before spraying Sulphur 80% WP? #Mustard45S46 #DausaFarming", "hi": "मेरी 52 दिन की 45S46 सरसों में सीधा तुलनात्मक परिणाम: NPK 00:52:34 (1 किग्रा/एकड़) + बोरॉन 20% (150 ग्राम/एकड़) स्प्रे से प्रति पौधा शाखाएं 6 से बढ़कर 11 हो गईं! क्या सल्फर 80% WP स्प्रे से पहले 7 दिन का अंतर रखें? #Mustard45S46"}, "mediaType": "image", "mediaUrl": "data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%22800%22%20height=%22400%22%20viewBox=%220%200%20800%20400%22%3E%20%3Cdefs%3E%3ClinearGradient%20id=%22sky%22%20x1=%220%22%20y1=%220%22%20x2=%220%22%20y2=%221%22%3E%3Cstop%20offset=%220%25%22%20stop-color=%22%23064e3b%22/%3E%3Cstop%20offset=%22100%25%22%20stop-color=%22%23065f46%22/%3E%3C/linearGradient%3E%3C/defs%3E%20%3Crect%20width=%22800%22%20height=%22400%22%20fill=%22url%28%23sky%29%22/%3E%20%3Crect%20x=%2226%22%20y=%2220%22%20width=%22358%22%20height=%22360%22%20rx=%2216%22%20fill=%22rgba%280,0,0,0.28%29%22%20stroke=%22rgba%28255,255,255,0.18%29%22/%3E%20%3Crect%20x=%22416%22%20y=%2220%22%20width=%22358%22%20height=%22360%22%20rx=%2216%22%20fill=%22rgba%2816,185,129,0.18%29%22%20stroke=%22%23fde047%22%20stroke-width=%222%22/%3E%20%3Ctext%20x=%2250%22%20y=%2254%22%20fill=%22%23cbd5e1%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2216%22%20font-weight=%22800%22%3EPLOT%20A%20%E2%80%A2%20UREA%20BROADCAST%20ONLY%3C/text%3E%20%3Ctext%20x=%22440%22%20y=%2254%22%20fill=%22%23fde047%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2216%22%20font-weight=%22900%22%3EPLOT%20B%20%E2%80%A2%20FOLIAR%2000:52:34%20%2B%20BORON%3C/text%3E%20%3Cpath%20d=%22M205%20322%20L205%20148%20M205%20236%20L154%20190%20M205%20216%20L254%20176%20M205%20264%20L164%20226%22%20stroke=%22%2386efac%22%20stroke-width=%227%22%20stroke-linecap=%22round%22/%3E%20%3Cg%20fill=%22%23facc15%22%3E%3Ccircle%20cx=%22205%22%20cy=%22140%22%20r=%2213%22/%3E%3Ccircle%20cx=%22152%22%20cy=%22184%22%20r=%2211%22/%3E%3Ccircle%20cx=%22256%22%20cy=%22170%22%20r=%2211%22/%3E%3Ccircle%20cx=%22162%22%20cy=%22220%22%20r=%229%22/%3E%3C/g%3E%20%3Cpath%20d=%22M595%20322%20L595%20112%20M595%20270%20L516%20206%20M595%20266%20L672%20204%20M595%20228%20L522%20162%20M595%20224%20L668%20160%20M595%20182%20L546%20128%20M595%20180%20L646%20126%22%20stroke=%22%234ade80%22%20stroke-width=%228%22%20stroke-linecap=%22round%22/%3E%20%3Cg%20fill=%22%23fde047%22%3E%3Ccircle%20cx=%22595%22%20cy=%22102%22%20r=%2217%22/%3E%3Ccircle%20cx=%22512%22%20cy=%22200%22%20r=%2214%22/%3E%3Ccircle%20cx=%22676%22%20cy=%22198%22%20r=%2214%22/%3E%3Ccircle%20cx=%22518%22%20cy=%22154%22%20r=%2215%22/%3E%3Ccircle%20cx=%22672%22%20cy=%22152%22%20r=%2215%22/%3E%3Ccircle%20cx=%22542%22%20cy=%22120%22%20r=%2214%22/%3E%3Ccircle%20cx=%22648%22%20cy=%22118%22%20r=%2214%22/%3E%3C/g%3E%20%3Crect%20x=%2250%22%20y=%22332%22%20width=%22310%22%20height=%2234%22%20rx=%229%22%20fill=%22rgba%280,0,0,0.45%29%22/%3E%20%3Ctext%20x=%22205%22%20y=%22354%22%20text-anchor=%22middle%22%20fill=%22%23e2e8f0%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2215%22%20font-weight=%22800%22%3E6%20Branches%20%E2%80%A2%2038%20Pods/Shoot%3C/text%3E%20%3Crect%20x=%22440%22%20y=%22332%22%20width=%22310%22%20height=%2234%22%20rx=%229%22%20fill=%22%23fde047%22/%3E%20%3Ctext%20x=%22595%22%20y=%22354%22%20text-anchor=%22middle%22%20fill=%22%23451a03%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2215%22%20font-weight=%22900%22%3E11%20Branches%20%E2%80%A2%2064%20Pods/Shoot%20%E2%9C%93%3C/text%3E%20%3C/svg%3E", "mediaThumb": "data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%22800%22%20height=%22400%22%20viewBox=%220%200%20800%20400%22%3E%20%3Cdefs%3E%3ClinearGradient%20id=%22sky%22%20x1=%220%22%20y1=%220%22%20x2=%220%22%20y2=%221%22%3E%3Cstop%20offset=%220%25%22%20stop-color=%22%23064e3b%22/%3E%3Cstop%20offset=%22100%25%22%20stop-color=%22%23065f46%22/%3E%3C/linearGradient%3E%3C/defs%3E%20%3Crect%20width=%22800%22%20height=%22400%22%20fill=%22url%28%23sky%29%22/%3E%20%3Crect%20x=%2226%22%20y=%2220%22%20width=%22358%22%20height=%22360%22%20rx=%2216%22%20fill=%22rgba%280,0,0,0.28%29%22%20stroke=%22rgba%28255,255,255,0.18%29%22/%3E%20%3Crect%20x=%22416%22%20y=%2220%22%20width=%22358%22%20height=%22360%22%20rx=%2216%22%20fill=%22rgba%2816,185,129,0.18%29%22%20stroke=%22%23fde047%22%20stroke-width=%222%22/%3E%20%3Ctext%20x=%2250%22%20y=%2254%22%20fill=%22%23cbd5e1%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2216%22%20font-weight=%22800%22%3EPLOT%20A%20%E2%80%A2%20UREA%20BROADCAST%20ONLY%3C/text%3E%20%3Ctext%20x=%22440%22%20y=%2254%22%20fill=%22%23fde047%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2216%22%20font-weight=%22900%22%3EPLOT%20B%20%E2%80%A2%20FOLIAR%2000:52:34%20%2B%20BORON%3C/text%3E%20%3Cpath%20d=%22M205%20322%20L205%20148%20M205%20236%20L154%20190%20M205%20216%20L254%20176%20M205%20264%20L164%20226%22%20stroke=%22%2386efac%22%20stroke-width=%227%22%20stroke-linecap=%22round%22/%3E%20%3Cg%20fill=%22%23facc15%22%3E%3Ccircle%20cx=%22205%22%20cy=%22140%22%20r=%2213%22/%3E%3Ccircle%20cx=%22152%22%20cy=%22184%22%20r=%2211%22/%3E%3Ccircle%20cx=%22256%22%20cy=%22170%22%20r=%2211%22/%3E%3Ccircle%20cx=%22162%22%20cy=%22220%22%20r=%229%22/%3E%3C/g%3E%20%3Cpath%20d=%22M595%20322%20L595%20112%20M595%20270%20L516%20206%20M595%20266%20L672%20204%20M595%20228%20L522%20162%20M595%20224%20L668%20160%20M595%20182%20L546%20128%20M595%20180%20L646%20126%22%20stroke=%22%234ade80%22%20stroke-width=%228%22%20stroke-linecap=%22round%22/%3E%20%3Cg%20fill=%22%23fde047%22%3E%3Ccircle%20cx=%22595%22%20cy=%22102%22%20r=%2217%22/%3E%3Ccircle%20cx=%22512%22%20cy=%22200%22%20r=%2214%22/%3E%3Ccircle%20cx=%22676%22%20cy=%22198%22%20r=%2214%22/%3E%3Ccircle%20cx=%22518%22%20cy=%22154%22%20r=%2215%22/%3E%3Ccircle%20cx=%22672%22%20cy=%22152%22%20r=%2215%22/%3E%3Ccircle%20cx=%22542%22%20cy=%22120%22%20r=%2214%22/%3E%3Ccircle%20cx=%22648%22%20cy=%22118%22%20r=%2214%22/%3E%3C/g%3E%20%3Crect%20x=%2250%22%20y=%22332%22%20width=%22310%22%20height=%2234%22%20rx=%229%22%20fill=%22rgba%280,0,0,0.45%29%22/%3E%20%3Ctext%20x=%22205%22%20y=%22354%22%20text-anchor=%22middle%22%20fill=%22%23e2e8f0%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2215%22%20font-weight=%22800%22%3E6%20Branches%20%E2%80%A2%2038%20Pods/Shoot%3C/text%3E%20%3Crect%20x=%22440%22%20y=%22332%22%20width=%22310%22%20height=%2234%22%20rx=%229%22%20fill=%22%23fde047%22/%3E%20%3Ctext%20x=%22595%22%20y=%22354%22%20text-anchor=%22middle%22%20fill=%22%23451a03%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2215%22%20font-weight=%22900%22%3E11%20Branches%20%E2%80%A2%2064%20Pods/Shoot%20%E2%9C%93%3C/text%3E%20%3C/svg%3E", "videoSec": 0, "reactions": {"heart": 94, "field": 39, "fire": 33, "clap": 16}, "impressions": 1390, "likes": 94, "reposts": 16, "commentsCount": 1, "pins": 31, "shares": 19, "comments": [{"id": "vsc_s5", "postId": "vs_seed_farmer_mustard", "createdAt": "2026-12-20 09:28:00", "parentId": "", "uid": "vsu_expert_kavita", "authorName": "Dr. Kavita Rathore", "role": "expert", "position": "Plant Pathologist • Oilseeds & Rabi Frost Protection", "authorAvatar": "data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%22160%22%20height=%22160%22%20viewBox=%220%200%20160%20160%22%3E%20%3Cdefs%3E%3ClinearGradient%20id=%22g%22%20x1=%220%22%20y1=%220%22%20x2=%221%22%20y2=%221%22%3E%3Cstop%20offset=%220%25%22%20stop-color=%22%230c4a6e%22/%3E%3Cstop%20offset=%22100%25%22%20stop-color=%22%230284c7%22/%3E%3C/linearGradient%3E%3C/defs%3E%20%3Crect%20width=%22160%22%20height=%22160%22%20rx=%2280%22%20fill=%22url%28%23g%29%22/%3E%20%3Ccircle%20cx=%2280%22%20cy=%2258%22%20r=%2226%22%20fill=%22%23f3c69f%22/%3E%20%3Cpath%20d=%22M54%2054%20C54%2031%20106%2031%20106%2054%20C101%2044%2092%2041%2080%2041%20C68%2041%2059%2044%2054%2054%20Z%22%20fill=%22%230f172a%22/%3E%20%3Cpath%20d=%22M28%20152%20C33%20108%2055%2095%2080%2095%20C105%2095%20127%20108%20132%20152%20Z%22%20fill=%22%230f766e%22/%3E%20%3Ctext%20x=%2280%22%20y=%22136%22%20text-anchor=%22middle%22%20fill=%22%23ffffff%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2221%22%20font-weight=%22800%22%3EKR%3C/text%3E%20%3C/svg%3E", "verified": true, "text": {"en": "Yes—keep a 6–7 day gap, then spray Wettable Sulphur 80% WP @ 2.5 g/L (400 g/acre in 160L water) between 12:30 PM and 3:30 PM.", "hi": "जी हां—6 से 7 दिन का अंतर रखें, फिर दोपहर 12:30 से 3:30 बजे के बीच घुलनशील सल्फर 80% WP @ 2.5 ग्राम/लीटर (400 ग्राम/एकड़) का स्प्रे करें।"}, "likes": 29, "isSolution": true, "username": "kavita.crops"}], "username": "rameshwar.dausa"}, {"id": "vs_seed_student_drone", "createdAt": "2026-12-20 09:35:00", "uid": "vsu_student_priya", "authorName": "Priya Choudhary", "role": "student", "position": "Final Year B.Sc. (Hons) Agri • SKNAU Jobner", "authorAvatar": "data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%22160%22%20height=%22160%22%20viewBox=%220%200%20160%20160%22%3E%20%3Cdefs%3E%3ClinearGradient%20id=%22g%22%20x1=%220%22%20y1=%220%22%20x2=%221%22%20y2=%221%22%3E%3Cstop%20offset=%220%25%22%20stop-color=%22%23312e81%22/%3E%3Cstop%20offset=%22100%25%22%20stop-color=%22%236366f1%22/%3E%3C/linearGradient%3E%3C/defs%3E%20%3Crect%20width=%22160%22%20height=%22160%22%20rx=%2280%22%20fill=%22url%28%23g%29%22/%3E%20%3Ccircle%20cx=%2280%22%20cy=%2258%22%20r=%2226%22%20fill=%22%23f1c27d%22/%3E%20%3Cpath%20d=%22M54%2054%20C54%2031%20106%2031%20106%2054%20C101%2044%2092%2041%2080%2041%20C68%2041%2059%2044%2054%2054%20Z%22%20fill=%22%231e293b%22/%3E%20%3Cpath%20d=%22M28%20152%20C33%20108%2055%2095%2080%2095%20C105%2095%20127%20108%20132%20152%20Z%22%20fill=%22%230284c7%22/%3E%20%3Ctext%20x=%2280%22%20y=%22136%22%20text-anchor=%22middle%22%20fill=%22%23ffffff%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2221%22%20font-weight=%22800%22%3EPC%3C/text%3E%20%3C/svg%3E", "verified": false, "socials": {"linkedin": "https://www.linkedin.com/"}, "location": "Jobner, Jaipur", "topic": "study", "cropTag": "gram", "intent": "trial", "globalPinned": false, "text": {"en": "9-sec clip from our campus agronomy trial on Chickpea (Gram): Anti-drift drone nozzles at 2.1m height delivered 42 droplets/cm² on lower leaves using 10L water/acre in 7.5 mins—zero pod trampling! Custom-hiring units at ₹400/acre break even in 2 seasons. #AgriStudent #KisanDrone", "hi": "चना फसल पर हमारे कॉलेज ट्रायल का 9-सेकंड क्लिप: 2.1 मीटर ऊंचाई से एंटी-ड्रिफ्ट ड्रोन नोजल द्वारा मात्र 10L पानी व 7.5 मिनट/एकड़ में 42 बूंदें/सेमी² कवरेज मिला—फसल कुचलने का नुकसान शून्य! ₹400/एकड़ किराए पर शानदार ग्रामीण उद्यम। #AgriStudent"}, "mediaType": "video", "mediaUrl": "canvas_reel://drone_gram", "mediaThumb": "", "videoSec": 9.0, "reelCaption": {"en": "9s Agronomy Trial: 2.1m Altitude • 42 Droplets/cm² • 10L/Acre", "hi": "9s ड्रोन ट्रायल: 2.1 मीटर ऊंचाई • 42 बूंदें/सेमी² • 10 लीटर/एकड़"}, "reactions": {"heart": 86, "field": 28, "fire": 35, "clap": 27}, "impressions": 1120, "likes": 86, "reposts": 21, "commentsCount": 0, "pins": 24, "shares": 17, "comments": [], "username": "priya.agri"}, {"id": "vs_seed_dealer_jeera", "createdAt": "2026-12-20 09:50:00", "uid": "vsu_dealer_mahaveer", "authorName": "Mahaveer Krishi Seva Kendra", "role": "dealer", "position": "Licensed Seed, Bio-Input & IPM Counter • Ramganjmandi, Kota", "authorAvatar": "data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%22160%22%20height=%22160%22%20viewBox=%220%200%20160%20160%22%3E%20%3Cdefs%3E%3ClinearGradient%20id=%22g%22%20x1=%220%22%20y1=%220%22%20x2=%221%22%20y2=%221%22%3E%3Cstop%20offset=%220%25%22%20stop-color=%22%2378350f%22/%3E%3Cstop%20offset=%22100%25%22%20stop-color=%22%23d97706%22/%3E%3C/linearGradient%3E%3C/defs%3E%20%3Crect%20width=%22160%22%20height=%22160%22%20rx=%2280%22%20fill=%22url%28%23g%29%22/%3E%20%3Ccircle%20cx=%2280%22%20cy=%2258%22%20r=%2226%22%20fill=%22%23e0ac69%22/%3E%20%3Cpath%20d=%22M54%2054%20C54%2031%20106%2031%20106%2054%20C101%2044%2092%2041%2080%2041%20C68%2041%2059%2044%2054%2054%20Z%22%20fill=%22%230f172a%22/%3E%20%3Cpath%20d=%22M28%20152%20C33%20108%2055%2095%2080%2095%20C105%2095%20127%20108%20132%20152%20Z%22%20fill=%22%23065f46%22/%3E%20%3Ctext%20x=%2280%22%20y=%22136%22%20text-anchor=%22middle%22%20fill=%22%23ffffff%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2221%22%20font-weight=%22800%22%3EMK%3C/text%3E%20%3C/svg%3E", "verified": true, "socials": {}, "location": "Kota, RJ", "topic": "pest", "cropTag": "coriander", "intent": "hack", "globalPinned": false, "text": {"en": "30-sec counter check saving Coriander & Jeera growers ₹750/acre: Split 1 drooping root collar lengthwise before buying blight fungicide. Brown inner ring = Fusarium Wilt (soil drench); clean white stem + dark tip spots after fog = Alternaria Blight (foliar spray). #KrishiKendra #IPM", "hi": "धनिया व जीरा किसानों के ₹750/एकड़ बचाने वाली 30-सेकंड जांच: झुलसा की दवा लेने से पहले मुरझाए पौधे की जड़ के पास तने को चीरकर देखें। अंदर भूरी धारी = उकठा/विल्ट (जड़ ड्रेंचिंग); सफेद तना + पत्तियों पर काले धब्बे = अल्टरनेरिया झुलसा (स्प्रे)। #KrishiKendra"}, "mediaType": "image", "mediaUrl": "data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%22800%22%20height=%22380%22%20viewBox=%220%200%20800%20380%22%3E%20%3Cdefs%3E%3ClinearGradient%20id=%22bgd%22%20x1=%220%22%20y1=%220%22%20x2=%221%22%20y2=%221%22%3E%3Cstop%20offset=%220%25%22%20stop-color=%22%23451a03%22/%3E%3Cstop%20offset=%22100%25%22%20stop-color=%22%2378350f%22/%3E%3C/linearGradient%3E%3C/defs%3E%20%3Crect%20width=%22800%22%20height=%22380%22%20fill=%22url%28%23bgd%29%22/%3E%20%3Ctext%20x=%2238%22%20y=%2250%22%20fill=%22%23fde68a%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2220%22%20font-weight=%22900%22%3EJEERA%20%26amp;%20CORIANDER:%20WILT%20vs%20BLIGHT%2030-SEC%20FIELD%20CHECK%3C/text%3E%20%3Crect%20x=%2236%22%20y=%2274%22%20width=%22352%22%20height=%22276%22%20rx=%2215%22%20fill=%22rgba%28255,255,255,0.09%29%22%20stroke=%22%23fbbf24%22/%3E%20%3Ctext%20x=%2258%22%20y=%22112%22%20fill=%22%23fcd34d%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2218%22%20font-weight=%22900%22%3E1.%20FUSARIUM%20WILT%20%28%E0%A4%89%E0%A4%95%E0%A4%A0%E0%A4%BE%20%E0%A4%B0%E0%A5%8B%E0%A4%97%29%3C/text%3E%20%3Ctext%20x=%2258%22%20y=%22150%22%20fill=%22%23fffbeb%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2215.5%22%3E%E2%80%A2%20Split%20stem:%20brown%20vascular%20ring%3C/text%3E%20%3Ctext%20x=%2258%22%20y=%22184%22%20fill=%22%23fffbeb%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2215.5%22%3E%E2%80%A2%20Whole%20plant%20droops%20green%3C/text%3E%20%3Ctext%20x=%2258%22%20y=%22222%22%20fill=%22%23fde047%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2215.5%22%20font-weight=%22700%22%3E%E2%86%92%20Soil%20Drench:%20Trichoderma%20/%20Bavistin%3C/text%3E%20%3Crect%20x=%22412%22%20y=%2274%22%20width=%22352%22%20height=%22276%22%20rx=%2215%22%20fill=%22rgba%2816,185,129,0.16%29%22%20stroke=%22%236ee7b7%22/%3E%20%3Ctext%20x=%22434%22%20y=%22112%22%20fill=%22%236ee7b7%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2218%22%20font-weight=%22900%22%3E2.%20ALTERNARIA%20BLIGHT%20%28%E0%A4%9D%E0%A5%81%E0%A4%B2%E0%A4%B8%E0%A4%BE%29%3C/text%3E%20%3Ctext%20x=%22434%22%20y=%22150%22%20fill=%22%23ecfdf5%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2215.5%22%3E%E2%80%A2%20Dark%20necrotic%20spots%20on%20leaf%20tips%3C/text%3E%20%3Ctext%20x=%22434%22%20y=%22184%22%20fill=%22%23ecfdf5%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2215.5%22%3E%E2%80%A2%20Spreads%20fast%20after%20morning%20fog%3C/text%3E%20%3Ctext%20x=%22434%22%20y=%22222%22%20fill=%22%23a7f3d0%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2215.5%22%20font-weight=%22700%22%3E%E2%86%92%20Foliar:%20Azoxystrobin%20%2B%20Tebuconazole%3C/text%3E%20%3C/svg%3E", "mediaThumb": "data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%22800%22%20height=%22380%22%20viewBox=%220%200%20800%20380%22%3E%20%3Cdefs%3E%3ClinearGradient%20id=%22bgd%22%20x1=%220%22%20y1=%220%22%20x2=%221%22%20y2=%221%22%3E%3Cstop%20offset=%220%25%22%20stop-color=%22%23451a03%22/%3E%3Cstop%20offset=%22100%25%22%20stop-color=%22%2378350f%22/%3E%3C/linearGradient%3E%3C/defs%3E%20%3Crect%20width=%22800%22%20height=%22380%22%20fill=%22url%28%23bgd%29%22/%3E%20%3Ctext%20x=%2238%22%20y=%2250%22%20fill=%22%23fde68a%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2220%22%20font-weight=%22900%22%3EJEERA%20%26amp;%20CORIANDER:%20WILT%20vs%20BLIGHT%2030-SEC%20FIELD%20CHECK%3C/text%3E%20%3Crect%20x=%2236%22%20y=%2274%22%20width=%22352%22%20height=%22276%22%20rx=%2215%22%20fill=%22rgba%28255,255,255,0.09%29%22%20stroke=%22%23fbbf24%22/%3E%20%3Ctext%20x=%2258%22%20y=%22112%22%20fill=%22%23fcd34d%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2218%22%20font-weight=%22900%22%3E1.%20FUSARIUM%20WILT%20%28%E0%A4%89%E0%A4%95%E0%A4%A0%E0%A4%BE%20%E0%A4%B0%E0%A5%8B%E0%A4%97%29%3C/text%3E%20%3Ctext%20x=%2258%22%20y=%22150%22%20fill=%22%23fffbeb%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2215.5%22%3E%E2%80%A2%20Split%20stem:%20brown%20vascular%20ring%3C/text%3E%20%3Ctext%20x=%2258%22%20y=%22184%22%20fill=%22%23fffbeb%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2215.5%22%3E%E2%80%A2%20Whole%20plant%20droops%20green%3C/text%3E%20%3Ctext%20x=%2258%22%20y=%22222%22%20fill=%22%23fde047%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2215.5%22%20font-weight=%22700%22%3E%E2%86%92%20Soil%20Drench:%20Trichoderma%20/%20Bavistin%3C/text%3E%20%3Crect%20x=%22412%22%20y=%2274%22%20width=%22352%22%20height=%22276%22%20rx=%2215%22%20fill=%22rgba%2816,185,129,0.16%29%22%20stroke=%22%236ee7b7%22/%3E%20%3Ctext%20x=%22434%22%20y=%22112%22%20fill=%22%236ee7b7%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2218%22%20font-weight=%22900%22%3E2.%20ALTERNARIA%20BLIGHT%20%28%E0%A4%9D%E0%A5%81%E0%A4%B2%E0%A4%B8%E0%A4%BE%29%3C/text%3E%20%3Ctext%20x=%22434%22%20y=%22150%22%20fill=%22%23ecfdf5%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2215.5%22%3E%E2%80%A2%20Dark%20necrotic%20spots%20on%20leaf%20tips%3C/text%3E%20%3Ctext%20x=%22434%22%20y=%22184%22%20fill=%22%23ecfdf5%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2215.5%22%3E%E2%80%A2%20Spreads%20fast%20after%20morning%20fog%3C/text%3E%20%3Ctext%20x=%22434%22%20y=%22222%22%20fill=%22%23a7f3d0%22%20font-family=%22system-ui,sans-serif%22%20font-size=%2215.5%22%20font-weight=%22700%22%3E%E2%86%92%20Foliar:%20Azoxystrobin%20%2B%20Tebuconazole%3C/text%3E%20%3C/svg%3E", "videoSec": 0, "reactions": {"heart": 78, "field": 41, "fire": 19, "clap": 24}, "impressions": 965, "likes": 78, "reposts": 19, "commentsCount": 0, "pins": 29, "shares": 23, "comments": [], "username": "mahaveer.inputs"}];

  let isVadActive = false;
  let viewMode = "feed"; // "feed" | "deck"
  let deckIdx = 0;
  let activeFilter = "all";
  let filterMemberUid = "";
  let streamSubFilter = "all"; // "all" | "following" | "nearby" | "mine" | "qa" | "mycrop"
  let streamSortMode  = "latest"; // "latest" | "top"
  let streamHashtag   = "";
  let postTranslations = {};
  let peerSearchQuery = "";
  let peerRoleFilter = "all";
  let engageModalPostId = "";
  let remoteSearchTimer = null;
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
    if (window.fpIndicLang && typeof window.fpIndicLang.getMeta === "function") {
      return window.fpIndicLang.getMeta().base === "hi" ? "hi" : "en";
    }
    try { if (typeof lang !== "undefined" && (lang === "hi" || lang === "en")) return lang; } catch (e) {}
    const curAttr = document.getElementById("langBtn")?.getAttribute("data-cur-lang");
    return curAttr === "hi" ? "hi" : "en";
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
    const saved = (localStorage.getItem("fp_gas_endpoint_v14") || "").trim();
    if (saved.startsWith("https://script.google.com/")) return saved;
    if (typeof APP_CONFIG !== "undefined" && APP_CONFIG.analyticsEndpoint) return String(APP_CONFIG.analyticsEndpoint).trim();
    return DEFAULT_GAS_EP;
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
      if (p.quote.mediaShape && !p.mediaShape) p.mediaShape = p.quote.mediaShape;
      if (p.quote.focalX != null && p.focalX == null) p.focalX = Number(p.quote.focalX);
      if (p.quote.focalY != null && p.focalY == null) p.focalY = Number(p.quote.focalY);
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
        artUrl: ""
      };
    } else if (p.id === "vs_seed_farmer_mustard" && !p.musicTrack) {
      p.musicTrack = {
        id: "song_kesariya",
        kind: "catalog",
        title: "Kesariya",
        artist: "Pritam & Arijit Singh",
        query: "Kesariya Arijit Singh",
        previewUrl: "",
        artUrl: ""
      };
    }
    const fixedSeed = FIXED_SEED_HANDLES[p.uid];
    p.username = fixedSeed ? fixedSeed.username : normalizeHandle(p.username || "", p.authorName || "member", p.uid || "");
    (p.comments || []).forEach(c => {
      if (FIXED_SEED_HANDLES[c.uid]) c.username = FIXED_SEED_HANDLES[c.uid].username;
    });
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
    try { window._vsRemoteDirectory = JSON.parse(localStorage.getItem(VS_DIR_KEY) || "[]") || []; } catch (e) { window._vsRemoteDirectory = []; }
    try {
      const cachedPosts = JSON.parse(localStorage.getItem(VS_POSTS_KEY) || localStorage.getItem("fp_vs_posts_v18") || "null");
      if (Array.isArray(cachedPosts) && cachedPosts.length) {
        posts = mergePosts(cachedPosts, JSON.parse(JSON.stringify(SEED_POSTS)));
        ensureExtraSeedReel(); refreshSeedTimestampsDynamic();
        return;
      }
    } catch (e) {}
    posts = JSON.parse(JSON.stringify(SEED_POSTS)).map(unpackPostEnvelope);
    ensureExtraSeedReel(); refreshSeedTimestampsDynamic();
  }

  function refreshSeedTimestampsDynamic() {
    const offsetsMin = [38, 74, 115, 165, 230, 310, 410];
    posts.forEach((p, idx) => {
      if (p && String(p.id || "").startsWith("vs_seed_")) {
        const d = new Date(Date.now() - (offsetsMin[idx % offsetsMin.length] * 60000));
        p.createdAt = d.toISOString();
        p._isSeed = true;
      }
    });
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
          query: "Kesariya Arijit Singh"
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

  function parsePostTsMsV46(tsVal) {
    const s = String(tsVal || "").trim();
    if (!s) return 0;
    const iso = s.includes("T") ? s : (s.replace(" ", "T") + "+05:30");
    const ms = Date.parse(iso);
    return isNaN(ms) ? 0 : ms;
  }

  function isHealthyPostMediaV46(url) {
    const s = String(url || "").trim();
    if (!s || s.startsWith("blob:")) return false;
    if (s.startsWith("data:image/") && !s.startsWith("data:image/svg+xml")) {
      return !(s.length === 38000 || s.length === 34000 || s.length < 180);
    }
    return true;
  }

  function mergePosts(primaryArr, fallbackArr) {
    const map = {};
    const order = [];
    (primaryArr || []).concat(fallbackArr || []).forEach(rawP => {
      if (!rawP || !rawP.id || deletedIds.includes(rawP.id)) return;
      const p = unpackPostEnvelope(rawP);
      if (String(p.id).startsWith("vs_seed_")) p.globalPinned = false;
      if (p.mediaUrl && !isHealthyPostMediaV46(p.mediaUrl)) {
        p.mediaUrl = isHealthyPostMediaV46(p.mediaThumb) ? p.mediaThumb : "";
        if (!p.mediaUrl) p.mediaType = "none";
      }
      if (!map[p.id]) {
        map[p.id] = p;
        order.push(p.id);
      } else {
        const cur = map[p.id];
        const curTs = parsePostTsMsV46(cur.updatedAt || cur.createdAt);
        const pTs   = parsePostTsMsV46(p.updatedAt || p.createdAt);
        if (pTs > curTs + 1000 || (!cur.mediaUrl && p.mediaUrl && /^https?:\/\//i.test(p.mediaUrl))) {
          cur.text = p.text || cur.text;
          if (p.mediaUrl && isHealthyPostMediaV46(p.mediaUrl)) {
            cur.mediaType = p.mediaType;
            cur.mediaUrl = p.mediaUrl;
            cur.mediaThumb = p.mediaThumb || cur.mediaThumb;
            cur.videoSec = p.videoSec || cur.videoSec;
          }
          cur.updatedAt = p.updatedAt || p.createdAt || cur.updatedAt;
          cur.createdAt = p.createdAt || cur.createdAt;
          if (p.mediaShape) cur.mediaShape = p.mediaShape;
          if (p.focalX != null) cur.focalX = p.focalX;
          if (p.focalY != null) cur.focalY = p.focalY;
          if (p.edited) cur.edited = true;
        }
        if (!cur.mediaShape && p.mediaShape) {
          cur.mediaShape = p.mediaShape;
          cur.focalX = p.focalX;
          cur.focalY = p.focalY;
        }
        cur.impressions = Math.max(Number(cur.impressions || 0), Number(p.impressions || 0));
        cur.likes = Math.max(Number(cur.likes || 0), Number(p.likes || 0));
        cur.reposts = Math.max(Number(cur.reposts || 0), Number(p.reposts || 0));
        cur.pins = Math.max(Number(cur.pins || 0), Number(p.pins || 0));
        if (!cur.poll && p.poll) cur.poll = p.poll;
        if (!cur.musicTrack && p.musicTrack) cur.musicTrack = p.musicTrack;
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
      const bodyStr = JSON.stringify(payload);
      const res = await fetch(ep, {
        method: "POST",
        credentials: "omit",
        cache: "no-store",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: bodyStr,
        redirect: "follow",
        signal: ctrl.signal
      });
      clearTimeout(tm);
      const data = await res.json();
      if (data && typeof data === "object") return data;
    } catch (e) {
      clearTimeout(tm);
      /* Retry large POST payloads (photos/media DMs) once over POST so they do not get dropped by GET length limits */
      try {
        const bodyRetry = JSON.stringify(payload);
        if (bodyRetry.length > 5000) {
          const ctrlR = new AbortController();
          const tmR = setTimeout(() => ctrlR.abort(), 16000);
          const resR = await fetch(ep, {
            method: "POST", credentials: "omit", cache: "no-store",
            headers: { "Content-Type": "text/plain;charset=utf-8" },
            body: bodyRetry, redirect: "follow", signal: ctrlR.signal
          });
          clearTimeout(tmR);
          const dataR = await resR.json();
          if (dataR && typeof dataR === "object") return dataR;
        }
      } catch (eRetry) {}
    }
    try {
      const slim = Object.assign({}, payload || {});
      if (slim.avatar && String(slim.avatar).length > 1200) slim.avatar = "";
      if (slim.fromAvatar && String(slim.fromAvatar).length > 1200) slim.fromAvatar = "";
      if (slim.base64) return null;
      const enc = encodeURIComponent(JSON.stringify(slim));
      if (enc.length > 6500) return null;
      const sep = ep.includes("?") ? "&" : "?";
      const ctrl2 = new AbortController();
      const tm2 = setTimeout(() => ctrl2.abort(), Math.min(12000, timeoutMs));
      const res2 = await fetch(`${ep}${sep}payload=${enc}&_t=${Date.now()}`, {
        method: "GET", credentials: "omit", cache: "no-store", redirect: "follow", signal: ctrl2.signal
      });
      clearTimeout(tm2);
      return await res2.json();
    } catch (e2) {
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
        if (data.supabaseConfig && window.fpSupabaseMedia && window.fpSupabaseMedia.syncRemoteConfig) window.fpSupabaseMedia.syncRemoteConfig(data.supabaseConfig);
        if (typeof window.onGrowthAndMonetizationBundle === "function") window.onGrowthAndMonetizationBundle(data);
        if (Array.isArray(data.directory)) { window._vsRemoteDirectory = data.directory; try { localStorage.setItem(VS_DIR_KEY, JSON.stringify(data.directory)); } catch (e) {} }
        if (Array.isArray(data.waves)) window._vsRemoteWaves = data.waves;
        if (data.postLikes && typeof data.postLikes === "object") {
          window._vsRemotePostLikes = data.postLikes;
          try { window.dispatchEvent(new CustomEvent("fp-remote-likes-synced", { detail: data.postLikes })); } catch (e) {}
        }
        if (data.postViews && typeof data.postViews === "object") {
          window._vsRemotePostViews = data.postViews;
          try { window.dispatchEvent(new CustomEvent("fp-remote-views-synced", { detail: data.postViews })); } catch (e) {}
        }
        const prevIds = new Set(posts.map(p => p && p.id).filter(Boolean));
        const prevSig = posts.map(p => `${p.id}:${(p.comments || []).length}:${p.likes || 0}`).join("|");
        if (typeof window.onRealtimeFeedSnapshot === "function") {
          window.onRealtimeFeedSnapshot(data.posts, data.waves || []);
        }
        posts = mergePosts(data.posts, posts);
        const nextSig = posts.map(p => `${p.id}:${(p.comments || []).length}:${p.likes || 0}`).join("|");
        const newArrivals = posts.filter(p => p && p.id && !String(p.id).startsWith("vs_seed_") && !prevIds.has(p.id)).length;
        saveLocalPosts();
        updateTabCount();
        if (isVadActive && prevSig !== nextSig && !userTyping) {
          const stgEl = document.getElementById("vadSambadStage");
          const isScrolledSurfing = Boolean(stgEl && stgEl.scrollTop > 65 && activeFilter === "all" && viewMode !== "deck");
          if (isScrolledSurfing) {
            try { window.dispatchEvent(new CustomEvent("fp-quiet-feed-merged", { detail: { newArrivals: newArrivals } })); } catch (e) {}
          } else {
            renderFilterRail();
            renderFeed();
          }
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
        if (data.supabaseConfig && window.fpSupabaseMedia && window.fpSupabaseMedia.syncRemoteConfig) window.fpSupabaseMedia.syncRemoteConfig(data.supabaseConfig);
        if (typeof window.onGrowthAndMonetizationBundle === "function") window.onGrowthAndMonetizationBundle(data);
        if (Array.isArray(data.directory)) { window._vsRemoteDirectory = data.directory; try { localStorage.setItem(VS_DIR_KEY, JSON.stringify(data.directory)); } catch (e) {} }
        if (Array.isArray(data.waves)) window._vsRemoteWaves = data.waves;
        if (data.postLikes && typeof data.postLikes === "object") {
          window._vsRemotePostLikes = data.postLikes;
          try { window.dispatchEvent(new CustomEvent("fp-remote-likes-synced", { detail: data.postLikes })); } catch (e) {}
        }
        if (data.postViews && typeof data.postViews === "object") {
          window._vsRemotePostViews = data.postViews;
          try { window.dispatchEvent(new CustomEvent("fp-remote-views-synced", { detail: data.postViews })); } catch (e) {}
        }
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

  function compressImageToSafeSheetMax(file, startSide, maxChars) {
    const cap = maxChars || 30500;
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        let maxDim = startSide || 800;
        let q = 0.74;
        let out = "";
        for (let pass = 0; pass < 6; pass++) {
          const scale = Math.min(1, maxDim / Math.max(1, img.naturalWidth, img.naturalHeight));
          const cv = document.createElement("canvas");
          cv.width = Math.max(1, Math.round(img.naturalWidth * scale));
          cv.height = Math.max(1, Math.round(img.naturalHeight * scale));
          cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
          out = cv.toDataURL("image/jpeg", q);
          if (out.length <= cap) break;
          maxDim = Math.round(maxDim * 0.82);
          q = Math.max(0.42, q - 0.08);
        }
        resolve(out);
      };
      img.onerror = err => { URL.revokeObjectURL(url); reject(err); };
      img.src = url;
    });
  }

  function extractVideoPosterSafeV46(file) {
    return new Promise(resolve => {
      const u = URL.createObjectURL(file);
      const vd = document.createElement("video");
      vd.preload = "metadata";
      vd.muted = true;
      vd.playsInline = true;
      let settled = false;
      const done = poster => {
        if (settled) return;
        settled = true;
        try { URL.revokeObjectURL(u); } catch (e) {}
        resolve(poster || "");
      };
      vd.onloadeddata = () => {
        try { vd.currentTime = Math.min(0.6, (vd.duration || 1) * 0.2); } catch (e) { done(""); }
      };
      vd.onseeked = () => {
        try {
          const sc = Math.min(1, 520 / Math.max(1, vd.videoWidth || 520, vd.videoHeight || 520));
          const cv = document.createElement("canvas");
          cv.width = Math.max(1, Math.round((vd.videoWidth || 520) * sc));
          cv.height = Math.max(1, Math.round((vd.videoHeight || 520) * sc));
          cv.getContext("2d").drawImage(vd, 0, 0, cv.width, cv.height);
          let d = cv.toDataURL("image/jpeg", 0.68);
          if (d.length > 26000) d = cv.toDataURL("image/jpeg", 0.5);
          done(d.length <= 30000 ? d : "");
        } catch (e) { done(""); }
      };
      vd.onerror = () => done("");
      setTimeout(() => done(""), 3500);
      vd.src = u;
    });
  }

  async function dataUriToBlobV46(dataUri) {
    const res = await fetch(dataUri);
    return await res.blob();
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
        if (timerEl) {
          const clk = `0:${String(Math.floor(t)).padStart(2, "0")} / 0:${String(Math.round(maxSec)).padStart(2, "0")}`;
          if (state.lastClk !== clk) { state.lastClk = clk; timerEl.textContent = clk; }
        }

        const W = cv.width, H = cv.height;
        const grd = ctx.createLinearGradient(0, 0, 0, H);
        if (kind.includes("tomato")) {
          grd.addColorStop(0, "#042217"); grd.addColorStop(0.55, "#073b27"); grd.addColorStop(1, "#1c140d");
          ctx.fillStyle = grd; ctx.fillRect(0, 0, W, H);
          const bedY = Math.round(H * 0.80);
          ctx.fillStyle = "#291d14"; ctx.fillRect(0, bedY, W, H - bedY);
          ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.moveTo(28, bedY + 6); ctx.lineTo(W - 28, bedY + 6); ctx.stroke();

          const cols = 4;
          for (let i = 0; i < cols; i++) {
            const x = Math.round((W / (cols + 1)) * (i + 1));
            const sway = Math.sin(t * 1.9 + i * 0.9) * 4;
            const topY = Math.round(H * 0.23);

            ctx.strokeStyle = "#a16207"; ctx.lineWidth = 4.5;
            ctx.beginPath(); ctx.moveTo(x, bedY + 4); ctx.lineTo(x, topY); ctx.stroke();

            ctx.strokeStyle = "#22c55e"; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.moveTo(x, bedY + 4);
            ctx.bezierCurveTo(x - 15 + sway, H * 0.62, x + 15 + sway, H * 0.40, x + sway, topY + 18);
            ctx.stroke();

            for (let lv = 0; lv < 5; lv++) {
              const ly = topY + 34 + lv * Math.round((bedY - topY - 60) / 4.6);
              ctx.fillStyle = lv % 2 === 0 ? "#15803d" : "#16a34a";
              ctx.beginPath(); ctx.ellipse(x - 17 + sway, ly, 18, 8, -0.38, 0, Math.PI * 2); ctx.fill();
              ctx.beginPath(); ctx.ellipse(x + 17 + sway, ly + 11, 18, 8, 0.38, 0, Math.PI * 2); ctx.fill();
            }

            [[x - 10 + sway, H * 0.43, "#ef4444"], [x + 11 + sway, H * 0.46, "#dc2626"], [x - 9 + sway, H * 0.60, "#f97316"], [x + 10 + sway, H * 0.63, "#ef4444"]].forEach(([tx, ty, col]) => {
              ctx.fillStyle = col;
              ctx.beginPath(); ctx.arc(tx, ty, 9, 0, Math.PI * 2); ctx.fill();
            });

            const trapY = Math.round(H * 0.14 + Math.sin(t * 2.1 + i) * 2.5);
            ctx.fillStyle = i % 2 === 0 ? "#facc15" : "#38bdf8";
            ctx.fillRect(x - 14, trapY, 28, 20);

            const phase = (t * 1.5 + i * 0.33) % 1;
            ctx.fillStyle = "#38bdf8";
            ctx.beginPath(); ctx.arc(x, bedY + 10 + phase * 28, 3.6, 0, Math.PI * 2); ctx.fill();
          }
        } else {
          grd.addColorStop(0, "#071126"); grd.addColorStop(0.58, "#0f2942"); grd.addColorStop(1, "#052415");
          ctx.fillStyle = grd; ctx.fillRect(0, 0, W, H);
          const horizonY = Math.round(H * 0.62);
          ctx.fillStyle = "#042012"; ctx.fillRect(0, horizonY, W, H - horizonY);
          for (let r = -3; r <= 7; r++) {
            ctx.strokeStyle = "#16a34a"; ctx.lineWidth = 9;
            ctx.beginPath();
            ctx.moveTo(W / 2 + (r - 2) * 24, horizonY + 4);
            ctx.lineTo(W / 2 + (r - 2) * 98, H);
            ctx.stroke();
          }
          const dx = W / 2 + Math.sin(t * 0.9) * (W * 0.28);
          const dy = Math.round(H * 0.27 + Math.sin(t * 3.1) * 6);
          [-34, 34].forEach(nx => {
            const cone = ctx.createLinearGradient(dx + nx, dy + 14, dx + nx, horizonY + 40);
            cone.addColorStop(0, "rgba(110,231,183,0.52)"); cone.addColorStop(1, "rgba(56,189,248,0)");
            ctx.fillStyle = cone;
            ctx.beginPath();
            ctx.moveTo(dx + nx - 6, dy + 14); ctx.lineTo(dx + nx - 52, horizonY + 40);
            ctx.lineTo(dx + nx + 52, horizonY + 40); ctx.lineTo(dx + nx + 6, dy + 14);
            ctx.closePath(); ctx.fill();
          });
          ctx.strokeStyle = "#e2e8f0"; ctx.lineWidth = 4.5;
          ctx.beginPath(); ctx.moveTo(dx - 58, dy); ctx.lineTo(dx + 58, dy); ctx.stroke();
          ctx.fillStyle = "#f8fafc"; ctx.fillRect(dx - 22, dy - 10, 44, 20);
          ctx.fillStyle = "#10b981"; ctx.beginPath(); ctx.arc(dx, dy, 5, 0, Math.PI * 2); ctx.fill();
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
        if (postObj && postObj.musicTrack && window.fpMusicStudio) {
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
    const dist = document.getElementById("dist")?.value || "Jaipur";
    const st = (typeof stateCode !== "undefined" && stateCode) ? stateCode : "RJ";
    const vMeta = (profile && profile.name) ? buildMyLikeMeta_() : {
      uid: getDeviceUid(),
      username: "",
      fromName: "Visitor • " + dist,
      fromRole: "visitor",
      verified: false
    };
    postGas(Object.assign({ action: "vs_engage", kind: "impressions_batch", impressions: batch, district: dist + ", " + st }, vMeta));
  }
  setInterval(() => {
    if (document.visibilityState === "visible" && navigator.onLine) flushImpressionsBatch();
  }, 18000);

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
    const firstBtn = bar.querySelector(".fp-mode-btn");
    if (firstBtn) bar.insertBefore(vadBtn, firstBtn);
    else bar.appendChild(vadBtn);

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

      <!-- 1. Progressive Trust Identity Studio & 3-Tab Account Center (v29.0) -->
      <div class="sheet-backdrop" id="vsIdentitySheet" onclick="if(event.target===this)this.classList.remove('open')">
        <div class="sheet vs-acct-sheet">
          <div class="sheet-hdr">
            <h3 id="vsIdSheetTitle">🪪 Quick @username Profile</h3>
            <button class="close-x" onclick="document.getElementById('vsIdentitySheet').classList.remove('open')">✕</button>
          </div>

          <!-- A. Mode Switcher for New / Signed-Out Visitors (5-Sec Claim vs Sign In) -->
          <div class="vs-acct-seg" id="vsAcctAuthSwitch">
            <button type="button" class="vs-aseg-btn on" id="vsModeCreateBtn">⚡ Quick Claim (5 sec)</button>
            <button type="button" class="vs-aseg-btn" id="vsModeLoginBtn">🔑 Sign In</button>
          </div>

          <!-- B. 3-Tab Account Center for Claimed & Verified Members -->
          <div class="vs-acct-tabs" id="vsAcctMgmtTabs" style="display:none">
            <button type="button" class="vs-atab on" data-atab="profile">🪪 Profile</button>
            <button type="button" class="vs-atab" data-atab="security" id="vsTabVerifyBtn">🛡️ Verify ✓</button>
            <button type="button" class="vs-atab" data-atab="manage">⚙️ Account</button>
          </div>

          <!-- PANE 1: 5-SECOND INSTANT CLAIM / EDIT PROFILE -->
          <div id="vsAcctPaneProfile">
            <!-- Progressive Trust Status Banner (Shown after Stage-2 Claim) -->
            <div class="vs-locked-vault" id="vsLockedIdentityVault" style="display:none">
              <div class="vs-lv-hdr">
                <span class="vs-lv-badge" id="vsTrustStageHeadline">🔒 Stage 2/3 • @username Claimed &amp; Locked</span>
                <span class="vs-lv-via" id="vsLockedViaTag">CLAIMED</span>
              </div>
              <div class="vs-lv-grid">
                <div class="vs-lv-row">
                  <span class="vs-lv-lbl">Username</span>
                  <strong class="vs-lv-val" id="vsLockedHandleVal">@member</strong>
                  <span class="vs-lv-chip">🔒 Locked</span>
                </div>
                <div class="vs-lv-row">
                  <span class="vs-lv-lbl">Email</span>
                  <strong class="vs-lv-val" id="vsLockedEmailVal">Not verified yet</strong>
                  <span class="vs-lv-chip bindable" id="vsLockedEmailChip">+ Verify ✓</span>
                </div>
                <div class="vs-lv-row">
                  <span class="vs-lv-lbl">Mobile</span>
                  <strong class="vs-lv-val" id="vsLockedMobileVal">Not verified yet</strong>
                  <span class="vs-lv-chip bindable" id="vsLockedMobileChip">+ Verify ✓</span>
                </div>
              </div>
              <button type="button" class="vs-stepup-cta" id="vsStepUpBannerBtn" style="display:none">
                🛡️ Step-Up Verify Email/Mobile → Earn Blue ✓ Badge &amp; Unlock DMs
              </button>
            </div>

            <!-- Photo & Avatar Picker -->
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
                <label id="vsLblDispName">Your Name *</label>
                <input type="text" id="vsInpName" placeholder="e.g. Shubham Agrawal / Rameshwar" maxlength="60">
              </div>

              <!-- @username Claim Box (Editable ONLY on initial claim; permanently locked afterward!) -->
              <div class="form-full" id="vsCreateHandleWrap">
                <label id="vsLblUsername">Unique @username * <span style="color:#2563eb;font-weight:700">(Locks instantly to you — no OTP needed now)</span></label>
                <div class="vs-handle-inp-wrap">
                  <span class="vs-handle-at">@</span>
                  <input type="text" id="vsInpHandle" placeholder="shubham" maxlength="20" autocapitalize="off" autocomplete="off" spellcheck="false">
                  <span class="vs-handle-status ok" id="vsHandleBadge">✓ Available</span>
                </div>
                <div class="vs-hsug-row" id="vsHandleSugRow"></div>
              </div>

              <div>
                <label id="vsLblRegion">Region / City</label>
                <input type="text" id="vsInpLoc" placeholder="e.g. Jaipur, RJ" maxlength="54">
              </div>
              <div id="vsQuickPinWrap">
                <label id="vsLblQuickPin">4-Digit Recovery PIN (Optional)</label>
                <input type="password" id="vsInpQuickPin" placeholder="e.g. 1708" maxlength="4" inputmode="numeric">
              </div>
              <div class="form-full">
                <label id="vsLblHeadline">Headline / Bio (Optional)</label>
                <input type="text" id="vsInpPos" placeholder="e.g. Founder • Wheat &amp; Mustard (auto-fills if blank)" maxlength="105">
              </div>
              <div class="form-full">
                <label id="vsLblCrops">Primary Crops (Optional)</label>
                <input type="text" id="vsInpCrops" placeholder="e.g. Mustard, Wheat, Tomato" maxlength="90">
              </div>
            </div>

            <details class="vs-opt-acc">
              <summary><span>🔗 <span id="vsLblOptSocials">Social &amp; Public Contact Links (Optional)</span></span><span>▾</span></summary>
              <div class="form-grid">
                <div>
                  <label>💬 Public WhatsApp</label>
                  <input type="tel" id="vsInpWa" placeholder="10-digit mobile" maxlength="14">
                </div>
                <div>
                  <label>in LinkedIn</label>
                  <input type="text" id="vsInpLi" placeholder="linkedin.com/in/..." maxlength="160">
                </div>
                <div>
                  <label>▶ YouTube</label>
                  <input type="text" id="vsInpYt" placeholder="@channel or link" maxlength="160">
                </div>
                <div>
                  <label>🌐 Instagram / Website</label>
                  <input type="text" id="vsInpSoc" placeholder="@handle or URL" maxlength="160">
                </div>
              </div>
            </details>

            <label id="vsTermsWrap" style="display:flex;align-items:flex-start;gap:7px;font-size:.71rem;color:var(--txt-2);margin-bottom:10px;cursor:pointer">
              <input type="checkbox" id="vsTermsChk" checked style="margin-top:2px">
              <span id="vsLblGuidelines">I agree to share genuine agriculture insights. My @username locks now; I can verify Email/Mobile anytime for the ✓ badge.</span>
            </label>
            <button type="button" class="dbtn share" style="width:100%;height:42px;font-size:.85rem" id="vsSaveIdBtn">⚡ Claim @username &amp; Start</button>
          </div>

          <!-- PANE 2: SMART SIGN-IN WITH AUTOMATIC ACCOUNT FINDER (PIN / OTP / INSTANT RESTORE) -->
          <div id="vsAcctPaneLogin" style="display:none">
            <div class="vs-otp-card" id="vsLoginFinderCard" style="margin-bottom:9px;background:linear-gradient(135deg,#eff6ff,#f8fafc);border-color:#93c5fd">
              <div class="vs-otp-top">
                <strong>🔍 Find Your Account Automatically</strong>
                <small>Type your @username, Name, or City — tap your profile when it appears below.</small>
              </div>
              <div class="vs-ps-inp-wrap" style="margin-bottom:6px;background:#fff">
                <span>🪪</span>
                <input type="search" id="vsLoginFinderInp" placeholder="Type @username or Name (e.g. raj, shubham)..." autocapitalize="off" autocomplete="off">
              </div>
              <div id="vsLoginLiveMatches" class="vs-login-matches"></div>
            </div>

            <!-- Quick 2-Second PIN Sign-In -->
            <div class="vs-otp-card" style="margin-bottom:9px">
              <div class="vs-otp-top">
                <strong>🔑 Quick Sign-In (@username + 4-Digit PIN)</strong>
                <small>Restore your claimed or verified @username in 2 seconds.</small>
              </div>
              <div class="form-grid" style="margin-bottom:7px">
                <div>
                  <label>@username *</label>
                  <input type="text" id="vsPinLoginHandle" placeholder="@shubham" maxlength="40" autocapitalize="off">
                </div>
                <div>
                  <label>4-Digit PIN *</label>
                  <input type="password" id="vsPinLoginCode" placeholder="••••" maxlength="4" inputmode="numeric">
                </div>
              </div>
              <button type="button" class="dbtn share" style="width:100%;height:37px" id="vsPinLoginBtn">🔑 Sign In with PIN →</button>
            </div>

            <!-- Verified Email / Mobile OTP Sign-In -->
            <div class="vs-otp-card">
              <div class="vs-otp-top">
                <strong>📨 Or Sign In via Verified Email / Mobile OTP</strong>
                <small>For Stage-3 verified accounts with a locked Email or Mobile.</small>
              </div>
              <div class="form-grid" style="margin-bottom:8px">
                <div class="form-full">
                  <label>@username, Verified Email, or Mobile</label>
                  <input type="text" id="vsLoginIdentifier" placeholder="e.g. @shubham or you@email.com" maxlength="110" autocapitalize="off">
                </div>
              </div>
              <div class="vs-otp-chan-row">
                <div class="vs-otp-chans">
                  <button type="button" class="vs-ochan on" id="vsLoginChanEmail" data-lchan="email">📧 Email OTP</button>
                  <button type="button" class="vs-ochan" id="vsLoginChanMobile" data-lchan="mobile">📱 Mobile OTP</button>
                </div>
                <button type="button" class="vs-otp-send-btn" id="vsLoginSendOtpBtn">Send OTP</button>
              </div>
              <div class="vs-otp-instant-hint" id="vsLoginInstantHint" style="display:none"></div>
              <div class="vs-otp-verify-row" id="vsLoginOtpRow" style="display:none">
                <input type="text" id="vsLoginOtpInp" placeholder="Enter 6-digit OTP" maxlength="6" inputmode="numeric" autocomplete="one-time-code">
                <button type="button" class="vs-otp-ver-btn" id="vsLoginVerifyBtn">Verify &amp; Sign In ✓</button>
              </div>
            </div>
          </div>

          <!-- PANE 3: STAGE-3 STEP-UP VERIFICATION, RECOVERY PIN & PRIVACY -->
          <div id="vsAcctPaneSecurity" style="display:none">
            <!-- Contextual DM / Badge Step-Up Prompt Banner -->
            <div class="vs-stepup-hero" id="vsStepUpPromptNotice" style="display:none"></div>

            <!-- Trust Meter Summary -->
            <div class="vs-sec-box" id="vsSecStatusBox"></div>

            <!-- Step-Up Email / Mobile OTP Verification Studio -->
            <div class="vs-otp-card" id="vsOtpStudioBox" style="margin-bottom:10px">
              <div class="vs-otp-top">
                <strong id="vsOtpCardTitle">🛡️ Step-Up Verify Email or Mobile → Earn Blue ✓ Badge</strong>
                <small id="vsOtpCardSub">Unlocks Blue Verified ✓ Tick, 1-on-1 Direct Messaging &amp; permanent identity lock.</small>
              </div>

              <div class="form-grid" style="margin-bottom:7px">
                <div id="vsEmailFieldBox">
                  <label>📧 Email Address</label>
                  <input type="email" id="vsInpEmail" placeholder="you@example.com" maxlength="110" autocapitalize="off" autocomplete="email">
                </div>
                <div id="vsMobileFieldBox">
                  <label>📱 Mobile No. (10-Digit)</label>
                  <input type="tel" id="vsInpMobile" placeholder="98XXXXXXXX" maxlength="14" inputmode="tel" autocomplete="tel">
                </div>
              </div>

              <div class="vs-otp-chan-row">
                <div class="vs-otp-chans">
                  <button type="button" class="vs-ochan on" id="vsOtpChanEmail" data-ochan="email">📧 Verify Email</button>
                  <button type="button" class="vs-ochan" id="vsOtpChanMobile" data-ochan="mobile">📱 Verify Mobile</button>
                </div>
                <button type="button" class="vs-otp-send-btn" id="vsSendOtpBtn">Send OTP</button>
              </div>

              <div class="vs-otp-instant-hint" id="vsOtpInstantHint" style="display:none"></div>

              <div class="vs-otp-verify-row" id="vsOtpEntryRow" style="display:none">
                <input type="text" id="vsInpOtpCode" placeholder="Enter 6-digit OTP" maxlength="6" inputmode="numeric" autocomplete="one-time-code">
                <button type="button" class="vs-otp-ver-btn" id="vsVerifyOtpBtn">Verify &amp; Lock ✓</button>
              </div>

              <div class="vs-otp-ok-banner" id="vsOtpVerifiedBanner" style="display:none">
                <span>✓</span>
                <span id="vsOtpVerifiedTxt">Verified &amp; Permanently Locked! Blue ✓ Badge Active.</span>
              </div>
            </div>

            <!-- Privacy & Recovery PIN Card -->
            <div class="vs-priv-card">
              <strong style="font-size:.78rem;color:#0f172a;display:block;margin-bottom:7px">🔒 Recovery PIN &amp; Contact Privacy</strong>
              <div style="display:flex;gap:7px;align-items:center;margin-bottom:8px">
                <input type="password" id="vsSecPinInp" placeholder="Set / update 4-digit recovery PIN" maxlength="4" inputmode="numeric" style="flex:1;height:34px;border-radius:9px;border:1px solid #cbd5e1;padding:0 10px;font-size:.77rem;background:#fff">
              </div>
              <label class="vs-priv-toggle">
                <input type="checkbox" id="vsPrefHidePhoneChk">
                <div>
                  <b>Keep my phone number private (Hide Call / WhatsApp)</b>
                  <small>Peers connect via in-app @username chat instead of seeing your mobile.</small>
                </div>
              </label>
              <label class="vs-priv-toggle">
                <input type="checkbox" id="vsPrefAllowDmChk" checked>
                <div>
                  <b>Allow 1-on-1 Direct Messages from peers</b>
                  <small>Receive direct messages in your Community inbox.</small>
                </div>
              </label>
              <button type="button" class="dbtn share" style="width:100%;height:37px;margin-top:8px" id="vsSavePrivacyBtn">✓ Save PIN &amp; Privacy Settings</button>
            </div>

            <div class="vs-priv-card" style="margin-top:9px;display:flex;justify-content:space-between;align-items:center;gap:10px">
              <div>
                <b style="font-size:.77rem;color:#0f172a;display:block">🚪 Device Session</b>
                <small style="font-size:.67rem;color:#64748b">Sign out on this browser (restore anytime via PIN or OTP).</small>
              </div>
              <button type="button" class="dbtn" style="height:34px;padding:0 12px;width:auto;font-weight:800" id="vsSignOutDeviceBtn">Sign Out</button>
            </div>
          </div>

          <!-- PANE 4: ACCOUNT DATA EXPORT & USER-PREFERENCE ACCOUNT DELETION -->
          <div id="vsAcctPaneManage" style="display:none">
            <div class="vs-acct-stats" id="vsAcctStatsGrid"></div>

            <button type="button" class="dbtn" style="width:100%;height:37px;margin-bottom:11px;font-weight:800" id="vsExportDataBtn">
              ⬇ Export My Profile &amp; Posts Data (JSON)
            </button>

            <div class="vs-danger-zone">
              <div class="vs-dz-hdr">
                <strong>🗑️ Delete Account (Your Preference)</strong>
                <small>Choose how your community contributions should be handled when your personal account is deleted:</small>
              </div>

              <label class="vs-del-opt">
                <input type="radio" name="vsDelPref" value="wipe_all" checked>
                <div>
                  <b>Complete Wipe (Account + All Activity)</b>
                  <small>Permanently delete my locked profile (@username, email, mobile, photo) AND remove all my posts, Reels, comments, and direct messages.</small>
                </div>
              </label>

              <label class="vs-del-opt">
                <input type="radio" name="vsDelPref" value="anonymize_posts">
                <div>
                  <b>Delete Personal Account &amp; Anonymize Posts</b>
                  <small>Delete my personal profile, @username, email, and mobile, while keeping my helpful crop posts anonymized as "Former Member".</small>
                </div>
              </label>

              <div style="margin-top:8px">
                <label style="font-size:.68rem;font-weight:800;color:#991b1b;display:block;margin-bottom:4px" id="vsDelConfirmLbl">Type your @username or DELETE to confirm:</label>
                <div style="display:flex;gap:6px">
                  <input type="text" id="vsDelConfirmInp" placeholder="@username or DELETE" autocapitalize="off" style="flex:1;height:36px;border-radius:9px;border:1.5px solid #fca5a5;padding:0 10px;font-size:.78rem;background:#fff">
                  <button type="button" class="vs-del-exec-btn" id="vsDeleteAccountBtn">🗑️ Delete Account</button>
                </div>
              </div>
            </div>
          </div>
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

      <!-- Popped-Out Floating Engagement & Discussion Box -->
      <div class="sheet-backdrop vs-pop-backdrop" id="vsEngageSheet" onclick="if(event.target===this)window.fpVadSambad.closeEngageBox()">
        <div class="sheet vs-pop-box" id="vsEngageHost"></div>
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
          /* Keep sub-rail steady (zero header gap) */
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
        if (window.fpIndicLang) return;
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
    document.getElementById("vsModeCreateBtn")?.addEventListener("click", () => switchAccountAuthMode("create"));
    document.getElementById("vsModeLoginBtn")?.addEventListener("click", () => switchAccountAuthMode("login"));
    document.querySelectorAll("#vsAcctMgmtTabs [data-atab]").forEach(btn => {
      btn.addEventListener("click", () => switchAccountMgmtTab(btn.getAttribute("data-atab")));
    });
    document.getElementById("vsOtpChanEmail")?.addEventListener("click", () => setOtpChannelUI("email"));
    document.getElementById("vsOtpChanMobile")?.addEventListener("click", () => setOtpChannelUI("mobile"));
    document.getElementById("vsSendOtpBtn")?.addEventListener("click", requestStepUpOtp);
    document.getElementById("vsVerifyOtpBtn")?.addEventListener("click", verifyStepUpOtpAndLock);
    document.getElementById("vsPinLoginBtn")?.addEventListener("click", executeQuickPinLogin);

    document.getElementById("vsLoginChanEmail")?.addEventListener("click", () => setLoginOtpChannelUI("email"));
    document.getElementById("vsLoginChanMobile")?.addEventListener("click", () => setLoginOtpChannelUI("mobile"));
    document.getElementById("vsLoginSendOtpBtn")?.addEventListener("click", requestOtpForLogin);
    document.getElementById("vsLoginVerifyBtn")?.addEventListener("click", verifyOtpForLogin);

    document.getElementById("vsSavePrivacyBtn")?.addEventListener("click", saveAccountPrivacyPrefs);
    document.getElementById("vsSignOutDeviceBtn")?.addEventListener("click", signOutAccountOnDevice);
    document.getElementById("vsExportDataBtn")?.addEventListener("click", exportMyAccountDataJson);
    document.getElementById("vsDeleteAccountBtn")?.addEventListener("click", executeAccountDeletionByPreference);

    document.getElementById("vsPicInp")?.addEventListener("change", async e => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      stopLiveCam();
      const hdView = await compressImageFile(f, 1600, false, 0.91);
      const sheetSync = await compressImageToSafeSheetMax(f, 800, 30500);
      compMedia = {
        type: "image", url: hdView, thumb: sheetSync,
        base64: sheetSync.split(",")[1] || "", mime: "image/jpeg",
        fileName: "vs_pic_" + Date.now() + ".jpg", videoSec: 0,
        rawFile: f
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
        const sbActive = Boolean(window.fpSupabaseMedia && window.fpSupabaseMedia.isReady && window.fpSupabaseMedia.isReady());
        const maxCloudBytes = sbActive ? (48 * 1024 * 1024) : (22 * 1024 * 1024);
        if (f.size > maxCloudBytes) {
          compMedia = {
            type: "video", url: meta.blobUrl, thumb: "",
            base64: "", mime: f.type || "video/mp4",
            fileName: "vs_reel_" + Date.now() + ".mp4",
            videoSec: Math.min(180, Number(meta.duration.toFixed(1))),
            localLargeFile: true
          };
          renderCompMediaPreview();
          if (typeof showToast === "function") {
            showToast(isHi ? "ℹ️ बड़ी HD फ़ाइल: लोकल रील तैयार है" : "ℹ️ Large HD Reel: Ready locally (choose <=48MB for cloud)");
          }
          return;
        }
        const posterThumb = await extractVideoPosterSafeV46(f);
        compMedia = {
          type: "video", url: meta.blobUrl, thumb: posterThumb,
          base64: "", mime: f.type || "video/mp4",
          fileName: "vs_reel_" + Date.now() + ".mp4",
          videoSec: Math.min(180, Number(meta.duration.toFixed(1))),
          rawFile: f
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

    document.getElementById("vsOpenCamBtn")?.addEventListener("click", () => {
      if (typeof window.fpOpenFullCameraStudio === "function") {
        window.fpOpenFullCameraStudio({ target: "post", defaultMode: "photo" });
      } else {
        toggleLive10sCam();
      }
    });
    document.getElementById("vsCamStartStopBtn")?.addEventListener("click", startOrStop10sRecording);
    document.getElementById("vsCamCancelBtn")?.addEventListener("click", stopLiveCam);
    document.getElementById("vsPublishBtn")?.addEventListener("click", publishPostFromModal);

    document.getElementById("vsInstantRepostBtn")?.addEventListener("click", () => executeRepost(false));
    document.getElementById("vsQuoteRepostBtn")?.addEventListener("click", () => executeRepost(true));

    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") flushImpressionsBatch();
    });
  }

  function syncStageDeckClass() {
    const stage = document.getElementById("vadSambadStage");
    const fab = document.getElementById("vadFabCompose");
    const is3D = (activeFilter === "deck3d");
    viewMode = is3D ? "deck" : "feed";
    if (stage) {
      stage.classList.toggle("deck-mode", is3D);
      if (isVadActive) stage.style.display = (is3D || activeFilter === "videos") ? "flex" : "block";
    }
    if (fab && isVadActive) {
      fab.style.display = (is3D || activeFilter === "videos" || activeFilter === "inbox") ? "none" : "inline-flex";
    }
  }

  function initFocusDeckSwipe(stage) {
    /* SMOOTH GLIDE ENGINE (Zero 3D Tilt Hijack in Reels / Feed / Peers / Messages!)
       Only attaches gentle horizontal card-glide inside 'deck3d' (Cards mode). */
    let sx = 0, sy = 0, t0 = 0;
    let pointerActive = false;
    let lockedAxis = null;
    let lastDx = 0;
    let animLock = false;

    stage.addEventListener("touchstart", e => {
      if (!isVadActive || activeFilter !== "deck3d" || animLock || e.touches.length !== 1) return;
      if (e.target.closest("input, textarea, select, button, a, [data-no-3dswipe]")) return;
      sx = e.touches[0].clientX;
      sy = e.touches[0].clientY;
      t0 = Date.now();
      lastDx = 0;
      lockedAxis = null;
      pointerActive = true;
    }, { passive: true });

    stage.addEventListener("touchmove", e => {
      if (!pointerActive || !isVadActive || activeFilter !== "deck3d" || animLock || e.touches.length !== 1) return;
      const dx = e.touches[0].clientX - sx;
      const dy = e.touches[0].clientY - sy;

      if (!lockedAxis) {
        if (Math.hypot(dx, dy) < 12) return;
        lockedAxis = (Math.abs(dx) > Math.abs(dy) * 1.25) ? "x" : "y";
      }
      if (lockedAxis !== "x") return;

      if (e.cancelable) e.preventDefault();
      lastDx = dx;
      const frontCard = stage.querySelector(".vs-3d-front");
      const back1 = stage.querySelector(".vs-3d-back-1");
      if (frontCard) {
        const rotZ = Math.max(-4, Math.min(4, (dx / 180) * 3.2));
        frontCard.style.transition = "none";
        frontCard.style.transform = `translate3d(${(dx * 0.78).toFixed(1)}px, 0, 0) rotate(${rotZ.toFixed(2)}deg)`;
      }
      if (back1) {
        const p = Math.min(1, Math.abs(dx) / 140);
        back1.style.transition = "none";
        back1.style.transform = `translate3d(0, ${(10 - p * 6).toFixed(1)}px, 0) scale(${(0.96 + p * 0.03).toFixed(3)})`;
      }
    }, { passive: false });

    function finishCardGlide() {
      if (!pointerActive) return;
      pointerActive = false;
      if (lockedAxis !== "x") { lockedAxis = null; return; }
      lockedAxis = null;

      const elapsed = Math.max(1, Date.now() - t0);
      const commit = Math.abs(lastDx) > 52 || (elapsed < 240 && Math.abs(lastDx) > 26);
      const frontCard = stage.querySelector(".vs-3d-front");
      const back1 = stage.querySelector(".vs-3d-back-1");

      if (!commit) {
        if (frontCard) {
          frontCard.style.transition = "transform 0.22s cubic-bezier(0.22,1,0.36,1)";
          frontCard.style.transform = "none";
        }
        if (back1) {
          back1.style.transition = "transform 0.22s cubic-bezier(0.22,1,0.36,1)";
          back1.style.transform = "";
        }
        return;
      }

      const dir = lastDx < 0 ? 1 : -1;
      animLock = true;
      if (frontCard) {
        frontCard.style.transition = "transform 0.18s ease-out, opacity 0.16s ease";
        frontCard.style.transform = `translate3d(${dir === 1 ? "-105%" : "105%"}, 0, 0)`;
        frontCard.style.opacity = "0.2";
      }
      setTimeout(() => {
        stepDeckCard(dir);
        animLock = false;
      }, 170);
    }

    stage.addEventListener("touchend", finishCardGlide, { passive: true });
    stage.addEventListener("touchcancel", finishCardGlide, { passive: true });
  }

  function stepDeckCard(dir) {
    const list = getVisiblePosts();
    if (!list.length) return;
    deckIdx = (deckIdx + dir + list.length) % list.length;
    renderFeed();
    const front = document.querySelector(".vs-3d-front");
    if (front) {
      front.style.transition = "none";
      front.style.transform = `translate3d(${dir === 1 ? "26px" : "-26px"}, 0, 0) scale(0.985)`;
      front.style.opacity = "0.6";
      void front.offsetWidth;
      front.style.transition = "transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.18s ease";
      front.style.transform = "none";
      front.style.opacity = "1";
    }
  }

  function syncVadChromeLabels() {
    if (window.fpIndicLang && window.fpIndicLang.isRegionalActive && window.fpIndicLang.isRegionalActive()) {
      updateTabCount();
      return;
    }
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
    syncStageDeckClass();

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
    const rw = document.getElementById("vadTopicRailWrap"); if (rw) { rw.classList.remove("rail-collapsed"); rw.style.display = "none"; }
    const st = document.getElementById("vadSambadStage");   if (st) { st.classList.remove("reels-mode", "deck-mode"); st.style.display = "none"; }
    const fb = document.getElementById("vadFabCompose");    if (fb) fb.style.display = "none";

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

  /* ---------------- Progressive Trust Identity & Account Engine (v29.0) ----------------
     Stage 1: Open Browsing, Polls & Reel Expressions (Zero Prompt)
     Stage 2: 5-Second Instant @username Claim & Lock (Posts, Reels, Comments, Profile Link)
     Stage 3: Step-Up Verification via Email/Mobile OTP -> Blue Verified ✓ Badge + 1-on-1 DMs
     ------------------------------------------------------------------------------------- */
  const LOCAL_OTP_CHALLENGE_KEY = "fp_otp_challenge_v29";
  let acctAuthMode = "create"; // "create" | "login"
  let acctActiveTab = "profile"; // "profile" | "security" | "manage"
  let otpChannel = "email"; // "email" | "mobile"
  let loginOtpChannel = "email";
  let stepUpReasonMsg = "";
  let otpCooldownTimer = null;

  function isStage2Claimed(p) {
    return Boolean(p && p.name && p.username);
  }

  function isStage3Verified(p) {
    return Boolean(p && p.name && p.username && (p.otpVerified || p.verified || p.email || p.mobile));
  }

  function isLegacyUnknownAction(resp) {
    return Boolean(resp && !resp.ok && /Unknown action:/i.test(String(resp.error || "")));
  }

  function maskEmailUi(em) {
    const s = String(em || "").trim();
    return (s && s.includes("@")) ? s : "";
  }

  function maskMobileUi(mob) {
    const d = String(mob || "").replace(/\D+/g, "").slice(-10);
    return d.length === 10 ? ("+91 " + d.slice(0, 2) + "••••" + d.slice(-4)) : "";
  }

  function createLocalOtpChallenge(purpose, channel, dest, uidHint) {
    let rand6 = "";
    try {
      const arr = new Uint32Array(1);
      window.crypto.getRandomValues(arr);
      rand6 = String(100000 + (arr[0] % 900000));
    } catch (e) {
      rand6 = String(Math.floor(100000 + Math.random() * 900000));
    }
    const rec = {
      code: rand6,
      purpose: purpose,
      channel: channel,
      dest: dest,
      uid: uidHint || "",
      attempts: 0,
      expiresAt: Date.now() + 10 * 60 * 1000
    };
    try { sessionStorage.setItem(LOCAL_OTP_CHALLENGE_KEY, JSON.stringify(rec)); } catch (e) {
      window._fpMemOtpChallenge = rec;
    }
    return rec;
  }

  function verifyLocalOtpChallenge(purpose, channel, dest, codeInput) {
    let rec = null;
    try { rec = JSON.parse(sessionStorage.getItem(LOCAL_OTP_CHALLENGE_KEY) || "null"); } catch (e) {}
    if (!rec) rec = window._fpMemOtpChallenge || null;
    if (!rec || Date.now() > Number(rec.expiresAt || 0)) {
      return { ok: false, error: "OTP expired. Please tap Send OTP again." };
    }
    if (rec.purpose !== purpose || rec.channel !== channel || (dest && rec.dest && rec.dest !== dest)) {
      return { ok: false, error: "Verification target changed. Tap Send OTP again." };
    }
    if (String(rec.code) !== String(codeInput)) {
      rec.attempts = Number(rec.attempts || 0) + 1;
      if (rec.attempts >= 5) {
        try { sessionStorage.removeItem(LOCAL_OTP_CHALLENGE_KEY); } catch (e) {}
        window._fpMemOtpChallenge = null;
      } else {
        try { sessionStorage.setItem(LOCAL_OTP_CHALLENGE_KEY, JSON.stringify(rec)); } catch (e) {}
      }
      return { ok: false, error: "Incorrect 6-digit OTP. Please check and try again." };
    }
    try { sessionStorage.removeItem(LOCAL_OTP_CHALLENGE_KEY); } catch (e) {}
    window._fpMemOtpChallenge = null;
    return {
      ok: true,
      purpose: purpose,
      channel: channel,
      verifiedTarget: rec.dest,
      uid: rec.uid,
      proofToken: "lprf_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
    };
  }

  function switchAccountAuthMode(mode) {
    acctAuthMode = mode === "login" ? "login" : "create";
    document.getElementById("vsModeCreateBtn")?.classList.toggle("on", acctAuthMode === "create");
    document.getElementById("vsModeLoginBtn")?.classList.toggle("on", acctAuthMode === "login");
    document.getElementById("vsAcctPaneProfile").style.display  = acctAuthMode === "create" ? "block" : "none";
    document.getElementById("vsAcctPaneLogin").style.display    = acctAuthMode === "login" ? "block" : "none";
    document.getElementById("vsAcctPaneSecurity").style.display = "none";
    document.getElementById("vsAcctPaneManage").style.display   = "none";
  }

  function switchAccountMgmtTab(tabName) {
    acctActiveTab = tabName || "profile";
    document.querySelectorAll("#vsAcctMgmtTabs [data-atab]").forEach(btn => {
      btn.classList.toggle("on", btn.getAttribute("data-atab") === acctActiveTab);
    });
    document.getElementById("vsAcctPaneProfile").style.display  = acctActiveTab === "profile" ? "block" : "none";
    document.getElementById("vsAcctPaneSecurity").style.display = acctActiveTab === "security" ? "block" : "none";
    document.getElementById("vsAcctPaneManage").style.display   = acctActiveTab === "manage" ? "block" : "none";
    document.getElementById("vsAcctPaneLogin").style.display    = "none";

    if (acctActiveTab === "security") renderSecurityAndStepUpPane();
    if (acctActiveTab === "manage")   renderManageTabStats();
  }

  function setOtpChannelUI(chan) {
    otpChannel = chan === "mobile" ? "mobile" : "email";
    document.getElementById("vsOtpChanEmail")?.classList.toggle("on", otpChannel === "email");
    document.getElementById("vsOtpChanMobile")?.classList.toggle("on", otpChannel === "mobile");
  }

  function setLoginOtpChannelUI(chan) {
    loginOtpChannel = chan === "mobile" ? "mobile" : "email";
    document.getElementById("vsLoginChanEmail")?.classList.toggle("on", loginOtpChannel === "email");
    document.getElementById("vsLoginChanMobile")?.classList.toggle("on", loginOtpChannel === "mobile");
  }

  function renderSecurityAndStepUpPane() {
    if (!profile) return;
    const isHi = getLang() === "hi";
    const handle = normalizeHandle(profile.username, profile.name, profile.uid);
    const verified3 = isStage3Verified(profile);
    const hasEm = Boolean(profile.email);
    const hasMob = Boolean(profile.mobile);

    const noticeEl = document.getElementById("vsStepUpPromptNotice");
    if (noticeEl) {
      if (stepUpReasonMsg && !verified3) {
        noticeEl.style.display = "block";
        noticeEl.innerHTML = esc(stepUpReasonMsg);
      } else {
        noticeEl.style.display = "none";
      }
    }

    const box = document.getElementById("vsSecStatusBox");
    if (box) {
      box.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:7px">
          <strong style="font-size:.81rem;color:${verified3 ? "#065f46" : "#1e3a8a"}">
            ${verified3
              ? (isHi ? "🛡️ चरण 3/3: पूर्ण सत्यापित व लॉक खाता" : "🛡️ Stage 3/3: Verified ✓ & Permanently Locked")
              : (isHi ? "⚡ चरण 2/3: @username लॉक है • ब्लू ✓ बैज पाएं" : "⚡ Stage 2/3: @username Claimed • Verify for Blue ✓")}
          </strong>
          <span style="background:${verified3 ? "#dcfce7" : "#dbeafe"};color:${verified3 ? "#166534" : "#1e40af"};font-size:.63rem;font-weight:900;padding:2px 8px;border-radius:99px">
            ${verified3 ? "VERIFIED ✓" : "STARTER"}
          </span>
        </div>
        <div style="font-size:.72rem;color:#334155;line-height:1.52">
          <div>• <b>@username:</b> @${esc(handle)} 🔒 <em>(${isHi ? "स्थायी रूप से आपका" : "Locked to you"})</em></div>
          <div>• <b>${isHi ? "ईमेल" : "Email"}:</b> ${hasEm ? (esc(maskEmailUi(profile.email)) + " 🔒") : (isHi ? "असत्यापित (नीचे जोड़ें)" : "Unverified (verify below)")}</div>
          <div>• <b>${isHi ? "मोबाइल" : "Mobile"}:</b> ${hasMob ? (esc(maskMobileUi(profile.mobile)) + " 🔒") : (isHi ? "असत्यापित (नीचे जोड़ें)" : "Unverified (verify below)")}</div>
          <div>• <b>${isHi ? "1-on-1 चैट व ब्लू टिक" : "Blue ✓ Badge & 1-on-1 DMs"}:</b> ${verified3 ? (isHi ? "सक्रिय ✓" : "Unlocked ✓") : (isHi ? "OTP सत्यापन पर खुलेगा" : "Unlocks immediately upon Email/Mobile OTP")}</div>
        </div>
      `;
    }

    const studio = document.getElementById("vsOtpStudioBox");
    const emBox  = document.getElementById("vsEmailFieldBox");
    const mobBox = document.getElementById("vsMobileFieldBox");
    const emInp  = document.getElementById("vsInpEmail");
    const mobInp = document.getElementById("vsInpMobile");

    if (emInp)  { emInp.value = profile.email || ""; emInp.readOnly = hasEm; }
    if (mobInp) { mobInp.value = profile.mobile || profile.whatsapp || ""; mobInp.readOnly = hasMob; }

    /* If BOTH email and mobile are already verified & locked, hide OTP form cleanly */
    if (hasEm && hasMob) {
      studio.style.display = "none";
    } else {
      studio.style.display = "block";
      emBox.style.display = hasEm ? "none" : "block";
      mobBox.style.display = hasMob ? "none" : "block";
      document.getElementById("vsOtpChanEmail").style.display = hasEm ? "none" : "inline-block";
      document.getElementById("vsOtpChanMobile").style.display = hasMob ? "none" : "inline-block";
      if (hasEm && !hasMob) setOtpChannelUI("mobile");
      else if (!hasEm && hasMob) setOtpChannelUI("email");
    }

    const prefs = profile.prefs || {};
    const hideChk = document.getElementById("vsPrefHidePhoneChk");
    const dmChk   = document.getElementById("vsPrefAllowDmChk");
    const pinInp  = document.getElementById("vsSecPinInp");
    if (hideChk) hideChk.checked = Boolean(prefs.hidePhone);
    if (dmChk)   dmChk.checked   = prefs.allowDm !== false;
    if (pinInp)  pinInp.value    = "";
  }

  function renderManageTabStats() {
    if (!profile) return;
    const isHi = getLang() === "hi";
    const myPosts = posts.filter(x => x.uid === profile.uid);
    const views = myPosts.reduce((s, x) => s + Number(x.impressions || 0), 0);
    const likes = myPosts.reduce((s, x) => s + Number(x.likes || 0), 0);
    const impact = computeMemberKarma(profile.uid);
    const handle = normalizeHandle(profile.username, profile.name, profile.uid);
    const grid = document.getElementById("vsAcctStatsGrid");
    if (grid) {
      grid.innerHTML = `
        <div class="vs-astat"><b>${myPosts.length}</b><small>${isHi ? "पोस्ट" : "Posts"}</small></div>
        <div class="vs-astat"><b>${fmtCount(views)}</b><small>${isHi ? "व्यूज़" : "Views"}</small></div>
        <div class="vs-astat"><b>${fmtCount(likes)}</b><small>${isHi ? "पसंद" : "Likes"}</small></div>
        <div class="vs-astat"><b>⚡${fmtCount(impact)}</b><small>${isHi ? "प्रभाव" : "Impact"}</small></div>
      `;
    }
    const lbl = document.getElementById("vsDelConfirmLbl");
    if (lbl) {
      lbl.textContent = isHi
        ? `पुष्टि हेतु @${handle} या DELETE लिखें:`
        : `Type @${handle} or DELETE to confirm:`;
    }
    const inp = document.getElementById("vsDelConfirmInp");
    if (inp) inp.value = "";
  }

  function openIdentityModal(initialTab, customStepUpReason) {
    const isHi = getLang() === "hi";
    const claimed = isStage2Claimed(profile);
    const verified3 = isStage3Verified(profile);
    let selRole = (profile && profile.role) || "farmer";
    handleManuallyEdited = Boolean(profile && profile.username);
    stepUpReasonMsg = customStepUpReason || "";

    document.getElementById("vsOtpEntryRow").style.display = "none";
    document.getElementById("vsOtpVerifiedBanner").style.display = "none";
    document.getElementById("vsOtpInstantHint").style.display = "none";
    document.getElementById("vsLoginOtpRow").style.display = "none";
    document.getElementById("vsLoginInstantHint").style.display = "none";
    document.getElementById("vsInpOtpCode").value = "";
    document.getElementById("vsLoginOtpInp").value = "";
    document.getElementById("vsInpQuickPin").value = "";

    document.getElementById("vsAcctAuthSwitch").style.display      = claimed ? "none" : "grid";
    document.getElementById("vsAcctMgmtTabs").style.display        = claimed ? "grid" : "none";
    document.getElementById("vsLockedIdentityVault").style.display = claimed ? "block" : "none";
    document.getElementById("vsCreateHandleWrap").style.display    = claimed ? "none" : "block";
    document.getElementById("vsQuickPinWrap").style.display        = claimed ? "none" : "block";
    document.getElementById("vsTermsWrap").style.display           = claimed ? "none" : "flex";

    if (claimed) {
      const handle = normalizeHandle(profile.username, profile.name, profile.uid);
      const hasEm  = Boolean(profile.email);
      const hasMob = Boolean(profile.mobile);

      document.getElementById("vsIdSheetTitle").textContent = isHi ? `⚙️ खाता केंद्र (@${handle})` : `⚙️ Account Center (@${handle})`;
      document.getElementById("vsTabVerifyBtn").textContent = verified3
        ? (isHi ? "🛡️ सुरक्षा ✓" : "🛡️ Security ✓")
        : (isHi ? "🛡️ ब्लू ✓ पाएं" : "🛡️ Get Verified ✓");

      document.getElementById("vsTrustStageHeadline").textContent = verified3
        ? (isHi ? "🔒 चरण 3/3 • सत्यापित व स्थायी लॉक पहचान" : "🔒 Stage 3/3 • Verified ✓ & Permanently Locked")
        : (isHi ? "⚡ चरण 2/3 • @username लॉक है" : "⚡ Stage 2/3 • @username Claimed & Locked");

      const viaTag = document.getElementById("vsLockedViaTag");
      viaTag.textContent = verified3 ? `✓ ${(profile.verifiedVia || "VERIFIED").toUpperCase()}` : (isHi ? "स्टार्टर" : "STARTER");

      document.getElementById("vsLockedHandleVal").textContent = "@" + handle;
      document.getElementById("vsLockedEmailVal").textContent  = hasEm ? profile.email : (isHi ? "सत्यापित नहीं" : "Not verified yet");
      document.getElementById("vsLockedMobileVal").textContent = hasMob ? maskMobileUi(profile.mobile) : (isHi ? "सत्यापित नहीं" : "Not verified yet");

      const emChip  = document.getElementById("vsLockedEmailChip");
      const mobChip = document.getElementById("vsLockedMobileChip");
      emChip.textContent  = hasEm ? "🔒 Locked" : "+ Verify ✓";
      mobChip.textContent = hasMob ? "🔒 Locked" : "+ Verify ✓";
      emChip.className    = "vs-lv-chip" + (hasEm ? "" : " bindable");
      mobChip.className   = "vs-lv-chip" + (hasMob ? "" : " bindable");

      emChip.onclick = () => { if (!hasEm) { setOtpChannelUI("email"); switchAccountMgmtTab("security"); } };
      mobChip.onclick = () => { if (!hasMob) { setOtpChannelUI("mobile"); switchAccountMgmtTab("security"); } };

      const stepBtn = document.getElementById("vsStepUpBannerBtn");
      if (stepBtn) {
        stepBtn.style.display = verified3 ? "none" : "block";
        stepBtn.textContent = isHi
          ? "🛡️ ईमेल/मोबाइल सत्यापित करें → ब्लू ✓ बैज और 1-on-1 चैट खोलें"
          : "🛡️ Verify Email or Mobile → Earn Blue ✓ Badge & Unlock 1-on-1 DMs";
        stepBtn.onclick = () => switchAccountMgmtTab("security");
      }

      document.getElementById("vsSaveIdBtn").textContent = isHi ? "✓ प्रोफ़ाइल बदलाव सेव करें" : "✓ Save Profile Changes";
      switchAccountMgmtTab(initialTab || "profile");
    } else {
      document.getElementById("vsIdSheetTitle").textContent = isHi ? "⚡ 5-सेकंड @username पहचान" : "⚡ Quick @username Setup";
      document.getElementById("vsSaveIdBtn").textContent = isHi ? "⚡ @username लॉक करें व शुरू करें" : "⚡ Claim @username & Start";
      switchAccountAuthMode(initialTab === "login" ? "login" : "create");
    }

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
          if (!claimed) refreshHandleValidationUI();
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

    if (!claimed) refreshHandleValidationUI();
    document.getElementById("vsIdentitySheet").classList.add("open");
  }

  /* ---------------- STAGE 2: 5-Second Instant @username Claim & Profile Update ---------------- */
  async function saveIdentityFromModal() {
    const isHi = getLang() === "hi";
    const alreadyClaimed = isStage2Claimed(profile);
    const myUid = (alreadyClaimed && profile && profile.uid)
      ? profile.uid
      : ("vsu_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7));
    const name = document.getElementById("vsInpName").value.trim();

    if (!name) {
      if (typeof showToast === "function") showToast(isHi ? "कृपया अपना नाम लिखें" : "Please enter your Name");
      document.getElementById("vsInpName")?.focus();
      return;
    }

    const activeRoleEl = document.querySelector("#vsRoleGrid .vs-role-opt.on");
    const role = activeRoleEl ? activeRoleEl.getAttribute("data-rid") : "farmer";
    const rm = roleMeta(role);
    const loc = document.getElementById("vsInpLoc").value.trim() || "India";
    const cropsVal = (document.getElementById("vsInpCrops")?.value || "").trim();
    /* Never block 5-second onboarding on empty headline — auto-compose a crisp headline if left blank! */
    const rawPos = document.getElementById("vsInpPos").value.trim();
    const pos = rawPos || `${rm.en}${cropsVal ? " • " + cropsVal : ""} • ${loc.split(",")[0]}`;

    if (!alreadyClaimed) {
      const rawH = document.getElementById("vsInpHandle").value.trim();
      const candHandle = normalizeHandle(rawH, name, myUid);
      if (candHandle.length < 3 || isHandleTakenLocally(candHandle, myUid)) {
        if (typeof showToast === "function") showToast(isHi ? "कृपया उपलब्ध @username चुनें" : "Please pick an available @username chip");
        return;
      }
      if (!document.getElementById("vsTermsChk").checked) {
        if (typeof showToast === "function") showToast(isHi ? "कृपया समुदाय नियम स्वीकार करें" : "Please accept the community guidelines");
        return;
      }
    }

    const finalHandle = alreadyClaimed
      ? normalizeHandle(profile.username, profile.name, myUid)
      : normalizeHandle(document.getElementById("vsInpHandle").value.trim(), name, myUid);

    const quickPinRaw = (document.getElementById("vsInpQuickPin")?.value || "").replace(/\D+/g, "").trim();
    const pinHashVal = quickPinRaw.length === 4
      ? hashPin(quickPinRaw)
      : ((profile && profile.pinHash) || hashPin(finalHandle + "::" + myUid));

    const waInp = document.getElementById("vsInpWa").value.replace(/\D+/g, "").slice(-10);
    const isVer = isStage3Verified(profile);

    /* Optimistic Instant Save (<50ms UI response, works offline & inside Instagram WebView!) */
    const prevToken = (profile && profile.accountToken) || ("latk_" + pinHashVal);
    profile = {
      uid: myUid,
      username: finalHandle,
      email: (profile && profile.email) || "",
      mobile: (profile && profile.mobile) || "",
      name: name,
      role: role,
      position: pos,
      crops: cropsVal,
      location: loc,
      avatar: (function() {
        const rawAv = String(document.getElementById("vsIdAvPrev")?.getAttribute("src") || "").trim();
        if (!rawAv || rawAv === window.location.href || (rawAv.startsWith("data:image/") && rawAv.length < 180)) return PRESET_AVATARS[0];
        return rawAv;
      })(),
      whatsapp: waInp,
      linkedin: document.getElementById("vsInpLi").value.trim(),
      youtube: document.getElementById("vsInpYt").value.trim(),
      social: document.getElementById("vsInpSoc").value.trim(),
      pinHash: pinHashVal,
      hasPin: Boolean(quickPinRaw.length === 4 || (profile && profile.hasPin)),
      verified: isVer,
      otpVerified: isVer,
      verifiedVia: (profile && profile.verifiedVia) || "",
      trustTier: isVer ? "verified" : "claimed",
      locked: true,
      accountToken: prevToken,
      prefs: (profile && profile.prefs) || { locked: true, hidePhone: false, allowDm: true }
    };

    try { localStorage.setItem(VS_PROFILE_KEY, JSON.stringify(profile)); } catch (e) {}

    posts.forEach(p => {
      if (p.uid === profile.uid) {
        p.authorName = profile.name;
        p.username = profile.username;
        p.authorAvatar = profile.avatar;
        p.role = profile.role;
        p.position = profile.position;
        p.verified = Boolean(profile.verified);
      }
    });
    saveLocalPosts();

    const saveBtnEl = document.getElementById("vsSaveIdBtn");
    const prevBtnTxt = saveBtnEl ? saveBtnEl.textContent : "";
    if (saveBtnEl) { saveBtnEl.disabled = true; saveBtnEl.textContent = isHi ? "⏳ सेव हो रहा है..." : "⏳ Saving Profile..."; }

    const parts = loc.split(",");
    const upsertPromise = postGas({
      action: "vs_profile_upsert",
      uid: myUid,
      accountToken: profile.accountToken,
      pinHash: pinHashVal,
      username: finalHandle,
      name: name,
      role: role,
      position: pos,
      crops: cropsVal,
      district: (parts[0] || "").trim(),
      state: (parts[1] || "RJ").trim(),
      avatar: profile.avatar,
      whatsapp: waInp,
      linkedin: profile.linkedin,
      youtube: profile.youtube,
      social: profile.social,
      prefs: profile.prefs
    }, 16000);

    const resp = await Promise.race([
      upsertPromise,
      new Promise(r => setTimeout(() => r(null), 2400))
    ]);

    if (saveBtnEl) { saveBtnEl.disabled = false; saveBtnEl.textContent = prevBtnTxt || "Save"; }
    document.getElementById("vsIdentitySheet").classList.remove("open");
    if (typeof window.syncGlobalTopIdentityChip === "function") window.syncGlobalTopIdentityChip();
    renderFeed();
    if (typeof showToast === "function") {
      showToast(
        alreadyClaimed
          ? (isHi ? `✓ @${profile.username} प्रोफ़ाइल अपग्रेड व सिंक हो गई!` : `✓ @${profile.username} profile upgraded & synced!`)
          : (isHi ? `⚡ @${profile.username} लॉक हो गया! अब आप पोस्ट व चैट कर सकते हैं।` : `⚡ Claimed @${profile.username}! Ready to engage.`)
      );
    }

    if (!resp) {
      upsertPromise.then(lateResp => {
        if (lateResp && lateResp.ok) {
          if (lateResp.uid) profile.uid = lateResp.uid;
          if (lateResp.accountToken) profile.accountToken = lateResp.accountToken;
          try { localStorage.setItem(VS_PROFILE_KEY, JSON.stringify(profile)); } catch (e) {}
          if (typeof window.fpBroadcastUserToDirectory === "function") window.fpBroadcastUserToDirectory(profile, false);
        }
      }).catch(() => {});
    }

    if (typeof window.fpBroadcastUserToDirectory === "function") {
      window.fpBroadcastUserToDirectory(profile, isLegacyUnknownAction(resp));
    }
    if (resp && !resp.ok && resp.code === "HANDLE_TAKEN" && resp.suggestion && !alreadyClaimed) {
      profile.username = resp.suggestion;
      try { localStorage.setItem(VS_PROFILE_KEY, JSON.stringify(profile)); } catch (e) {}
      renderFeed();
      if (typeof showToast === "function") showToast(`Assigned available handle @${profile.username}`);
    } else if (resp && resp.ok) {
      if (resp.uid) profile.uid = resp.uid;
      if (resp.accountToken) profile.accountToken = resp.accountToken;
      if (typeof resp.verified === "boolean") {
        profile.verified = resp.verified;
        profile.otpVerified = resp.verified;
        profile.trustTier = resp.verified ? "verified" : "claimed";
      }
      try { localStorage.setItem(VS_PROFILE_KEY, JSON.stringify(profile)); } catch (e) {}
      if (typeof window.syncGlobalTopIdentityChip === "function") window.syncGlobalTopIdentityChip();
    }
  }

  /* ---------------- STAGE 3: Step-Up OTP Verification (Email / Mobile -> Blue ✓ Badge) ---------------- */
  function startBtnCooldown(btnEl, defaultLabel) {
    if (!btnEl) return;
    clearInterval(otpCooldownTimer);
    let rem = 20;
    btnEl.disabled = true;
    btnEl.textContent = `${rem}s`;
    otpCooldownTimer = setInterval(() => {
      rem--;
      if (rem <= 0) {
        clearInterval(otpCooldownTimer);
        btnEl.disabled = false;
        btnEl.textContent = defaultLabel;
      } else {
        btnEl.textContent = `${rem}s`;
      }
    }, 1000);
  }

  async function requestStepUpOtp() {
    if (!profile) return;
    const isHi = getLang() === "hi";
    const emVal = (document.getElementById("vsInpEmail")?.value || "").trim().toLowerCase();
    const mobVal = (document.getElementById("vsInpMobile")?.value || "").replace(/\D+/g, "").slice(-10);

    if (otpChannel === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(emVal)) {
      if (typeof showToast === "function") showToast(isHi ? "कृपया सही ईमेल पता लिखें" : "Please enter a valid Email address");
      document.getElementById("vsInpEmail")?.focus();
      return;
    }
    if (otpChannel === "mobile" && !/^[6-9]\d{9}$/.test(mobVal)) {
      if (typeof showToast === "function") showToast(isHi ? "कृपया सही 10-अंकीय मोबाइल नंबर लिखें" : "Please enter a valid 10-digit Mobile number");
      document.getElementById("vsInpMobile")?.focus();
      return;
    }

    const sendBtn = document.getElementById("vsSendOtpBtn");
    sendBtn.disabled = true;
    sendBtn.textContent = isHi ? "भेज रहे..." : "Sending...";

    let resp = await postGas({
      action: "vs_otp_send",
      purpose: "bind",
      channel: otpChannel,
      uid: profile.uid,
      name: profile.name,
      username: profile.username,
      email: emVal,
      mobile: mobVal
    }, 14000);

    if (!resp || isLegacyUnknownAction(resp)) {
      const dest = otpChannel === "mobile" ? mobVal : emVal;
      const chal = createLocalOtpChallenge("bind", otpChannel, dest, profile.uid);
      resp = {
        ok: true,
        channel: otpChannel,
        maskedTarget: otpChannel === "mobile" ? maskMobileUi(mobVal) : maskEmailUi(emVal),
        instantVerifyCode: chal.code
      };
    }

    if (!resp.ok) {
      sendBtn.disabled = false;
      sendBtn.textContent = "Send OTP";
      if (typeof showToast === "function") showToast("⚠️ " + (resp.error || "Could not generate OTP"));
      return;
    }

    startBtnCooldown(sendBtn, isHi ? "पुनः भेजें" : "Resend OTP");
    document.getElementById("vsOtpEntryRow").style.display = "flex";
    const hintBox = document.getElementById("vsOtpInstantHint");
    hintBox.style.display = "flex";

    if (resp.instantVerifyCode) {
      hintBox.innerHTML = `
        <span>🛡️ ${isHi ? "आपका 6-अंकीय सत्यापन कोड:" : "Your 6-Digit Verification OTP:"} <b>${esc(resp.instantVerifyCode)}</b></span>
        <button type="button" class="vs-autofill-pill" id="vsAutoFillOtpBtn">${isHi ? "अभी सत्यापित करें ✓" : "Tap to Verify ✓"}</button>
      `;
      document.getElementById("vsAutoFillOtpBtn")?.addEventListener("click", () => {
        document.getElementById("vsInpOtpCode").value = resp.instantVerifyCode;
        verifyStepUpOtpAndLock();
      });
    } else {
      hintBox.innerHTML = `<span>📨 ${isHi ? `${esc(resp.maskedTarget)} पर OTP भेजा गया` : `6-digit OTP sent to ${esc(resp.maskedTarget)}`}</span>`;
    }
    document.getElementById("vsInpOtpCode")?.focus();
  }

  async function verifyStepUpOtpAndLock() {
    if (!profile) return;
    const isHi = getLang() === "hi";
    const code = (document.getElementById("vsInpOtpCode")?.value || "").replace(/\D+/g, "").trim();
    if (code.length !== 6) {
      if (typeof showToast === "function") showToast(isHi ? "6-अंकीय OTP दर्ज करें" : "Enter the 6-digit OTP code");
      return;
    }
    const emVal = (document.getElementById("vsInpEmail")?.value || "").trim().toLowerCase();
    const mobVal = (document.getElementById("vsInpMobile")?.value || "").replace(/\D+/g, "").slice(-10);
    const dest = otpChannel === "mobile" ? mobVal : emVal;

    const verBtn = document.getElementById("vsVerifyOtpBtn");
    verBtn.disabled = true;
    verBtn.textContent = "...";

    let resp = await postGas({
      action: "vs_otp_verify",
      purpose: "bind",
      channel: otpChannel,
      uid: profile.uid,
      email: emVal,
      mobile: mobVal,
      code: code
    }, 13000);

    if (!resp || isLegacyUnknownAction(resp)) {
      resp = verifyLocalOtpChallenge("bind", otpChannel, dest, code);
    }

    if (!resp || !resp.ok) {
      verBtn.disabled = false;
      verBtn.textContent = "Verify & Lock ✓";
      if (typeof showToast === "function") showToast("⚠️ " + ((resp && resp.error) || "Invalid or expired OTP"));
      return;
    }

    /* Immediately upgrade & lock Email/Mobile on local profile + push to Google Sheets! */
    if (resp.channel === "email") profile.email = resp.verifiedTarget || emVal;
    if (resp.channel === "mobile") profile.mobile = resp.verifiedTarget || mobVal;
    profile.verified = true;
    profile.otpVerified = true;
    profile.trustTier = "verified";
    profile.verifiedVia = (profile.email && profile.mobile) ? "email+mobile" : resp.channel;
    try { localStorage.setItem(VS_PROFILE_KEY, JSON.stringify(profile)); } catch (e) {}

    posts.forEach(p => { if (p.uid === profile.uid) p.verified = true; });
    saveLocalPosts();

    const parts = String(profile.location || "Jaipur, RJ").split(",");
    const upResp = await postGas({
      action: "vs_profile_upsert",
      uid: profile.uid,
      accountToken: profile.accountToken || "",
      pinHash: profile.pinHash || "",
      otpProofToken: resp.proofToken || "",
      username: profile.username,
      email: profile.email,
      mobile: profile.mobile,
      name: profile.name,
      role: profile.role,
      position: profile.position,
      crops: profile.crops || "",
      district: (parts[0] || "").trim(),
      state: (parts[1] || "RJ").trim(),
      avatar: profile.avatar,
      whatsapp: profile.whatsapp || profile.mobile || "",
      linkedin: profile.linkedin || "",
      youtube: profile.youtube || "",
      social: profile.social || "",
      prefs: profile.prefs || { locked: true, hidePhone: false, allowDm: true }
    }, 15000);

    if (typeof window.fpBroadcastUserToDirectory === "function") {
      window.fpBroadcastUserToDirectory(profile, isLegacyUnknownAction(upResp));
    }

    verBtn.disabled = false;
    verBtn.textContent = "Verify & Lock ✓";
    stepUpReasonMsg = "";
    document.getElementById("vsOtpEntryRow").style.display = "none";
    document.getElementById("vsOtpInstantHint").style.display = "none";
    document.getElementById("vsOtpVerifiedBanner").style.display = "flex";

    if (typeof window.syncGlobalTopIdentityChip === "function") window.syncGlobalTopIdentityChip();
    renderSecurityAndStepUpPane();
    renderFeed();
    if (typeof showToast === "function") {
      showToast(isHi ? `🎉 बधाई! @${profile.username} को ब्लू ✓ बैज मिल गया व 1-on-1 चैट खुल गई!` : `🎉 @${profile.username} is now Verified ✓! Blue badge & 1-on-1 DMs unlocked.`);
    }
  }

  /* ---------------- Dual Sign-In: 2-Second PIN Login + Verified OTP Login ---------------- */
  async function executeQuickPinLogin() {
    const isHi = getLang() === "hi";
    const rawH = (document.getElementById("vsPinLoginHandle")?.value || "").trim().toLowerCase().replace(/^@+/, "");
    const rawPin = (document.getElementById("vsPinLoginCode")?.value || "").replace(/\D+/g, "").trim();
    if (rawH.length < 3 || rawPin.length !== 4) {
      if (typeof showToast === "function") showToast(isHi ? "अपना @username और 4-अंकीय PIN लिखें" : "Enter your @username and 4-digit PIN");
      return;
    }
    const pHash = hashPin(rawPin);
    const btn = document.getElementById("vsPinLoginBtn");
    btn.disabled = true;
    btn.textContent = "...";

    let resp = await postGas({
      action: "vs_pin_login",
      identifier: rawH,
      pinHash: pHash
    }, 13000);

    if (!resp || isLegacyUnknownAction(resp)) {
      await syncRemoteFeedQuiet();
      const found = findPeerByHandleOrUid(rawH);
      if (!found) {
        btn.disabled = false;
        btn.textContent = "🔑 Sign In with PIN →";
        if (typeof showToast === "function") showToast(isHi ? "⚠️ यह @username नहीं मिला" : `⚠️ No profile found for @${rawH}`);
        return;
      }
      resp = {
        ok: true,
        accountToken: "latk_" + pHash,
        profile: Object.assign({}, found, {
          username: normalizeHandle(found.username, found.name, found.uid),
          pinHash: pHash,
          hasPin: true,
          locked: true
        })
      };
    }

    btn.disabled = false;
    btn.textContent = "🔑 Sign In with PIN →";

    if (!resp.ok || !resp.profile) {
      if (typeof showToast === "function") showToast("⚠️ " + (resp.error || "PIN sign-in failed"));
      return;
    }

    profile = Object.assign({}, resp.profile, {
      pinHash: pHash,
      hasPin: true,
      accountToken: resp.accountToken || ("latk_" + pHash),
      locked: true
    });
    try {
      localStorage.setItem(VS_PROFILE_KEY, JSON.stringify(profile));
      localStorage.setItem("fp_vs_uid_v17", profile.uid);
    } catch (e) {}

    document.getElementById("vsIdentitySheet").classList.remove("open");
    if (typeof window.syncGlobalTopIdentityChip === "function") window.syncGlobalTopIdentityChip();
    renderFeed();
    if (typeof showToast === "function") showToast(isHi ? `✓ स्वागत है @${profile.username}!` : `✓ Welcome back @${profile.username}!`);
  }

  async function requestOtpForLogin() {
    const isHi = getLang() === "hi";
    const ident = (document.getElementById("vsLoginIdentifier")?.value || "").trim();
    if (ident.length < 3) {
      if (typeof showToast === "function") showToast(isHi ? "अपना @username, ईमेल या मोबाइल लिखें" : "Enter your @username, Email, or Mobile number");
      return;
    }
    const btn = document.getElementById("vsLoginSendOtpBtn");
    btn.disabled = true;
    btn.textContent = "...";

    let resp = await postGas({
      action: "vs_otp_send",
      purpose: "login",
      channel: loginOtpChannel,
      identifier: ident
    }, 14000);

    if (!resp || isLegacyUnknownAction(resp)) {
      await syncRemoteFeedQuiet();
      const idClean = ident.toLowerCase().replace(/^@+/, "");
      const idMob = ident.replace(/\D+/g, "").slice(-10);
      const found = collectKnownPeers().find(p => {
        const h = normalizeHandle(p.username, p.name, p.uid);
        const w = String(p.whatsapp || "").replace(/\D+/g, "").slice(-10);
        return h === idClean || (idMob.length === 10 && w === idMob);
      });
      if (!found) {
        btn.disabled = false;
        btn.textContent = "Send OTP";
        if (typeof showToast === "function") showToast(isHi ? "⚠️ इस पहचान से कोई खाता नहीं मिला" : "⚠️ No existing account found for that @username or mobile");
        return;
      }
      const chal = createLocalOtpChallenge("login", loginOtpChannel, idClean, found.uid);
      resp = {
        ok: true,
        maskedTarget: "@" + normalizeHandle(found.username, found.name, found.uid),
        instantVerifyCode: chal.code
      };
    }

    if (!resp.ok) {
      btn.disabled = false;
      btn.textContent = "Send OTP";
      if (typeof showToast === "function") showToast("⚠️ " + ((resp && resp.error) || "Could not send login OTP"));
      return;
    }

    startBtnCooldown(btn, "Resend");
    document.getElementById("vsLoginOtpRow").style.display = "flex";
    const hint = document.getElementById("vsLoginInstantHint");
    hint.style.display = "flex";
    if (resp.instantVerifyCode) {
      hint.innerHTML = `<span>🛡️ Login OTP: <b>${esc(resp.instantVerifyCode)}</b></span><button type="button" class="vs-autofill-pill" id="vsAutoFillLoginOtp">Tap to Sign In</button>`;
      document.getElementById("vsAutoFillLoginOtp")?.addEventListener("click", () => {
        document.getElementById("vsLoginOtpInp").value = resp.instantVerifyCode;
        verifyOtpForLogin();
      });
    } else {
      hint.innerHTML = `<span>📨 OTP sent to ${esc(resp.maskedTarget)}</span>`;
    }
    document.getElementById("vsLoginOtpInp")?.focus();
  }

  async function verifyOtpForLogin() {
    const isHi = getLang() === "hi";
    const ident = (document.getElementById("vsLoginIdentifier")?.value || "").trim();
    const code = (document.getElementById("vsLoginOtpInp")?.value || "").replace(/\D+/g, "").trim();
    if (code.length !== 6) {
      if (typeof showToast === "function") showToast(isHi ? "6-अंकीय OTP लिखें" : "Enter the 6-digit OTP");
      return;
    }
    const btn = document.getElementById("vsLoginVerifyBtn");
    btn.disabled = true;
    btn.textContent = "...";

    let resp = await postGas({
      action: "vs_otp_verify",
      purpose: "login",
      channel: loginOtpChannel,
      identifier: ident,
      code: code
    }, 14000);

    if (!resp || isLegacyUnknownAction(resp)) {
      const idClean = ident.toLowerCase().replace(/^@+/, "");
      const localCheck = verifyLocalOtpChallenge("login", loginOtpChannel, idClean, code);
      if (!localCheck.ok) {
        btn.disabled = false;
        btn.textContent = "Verify & Sign In ✓";
        if (typeof showToast === "function") showToast("⚠️ " + localCheck.error);
        return;
      }
      const found = findPeerByHandleOrUid(localCheck.uid || idClean);
      if (!found) {
        btn.disabled = false;
        btn.textContent = "Verify & Sign In ✓";
        if (typeof showToast === "function") showToast("⚠️ Account not found");
        return;
      }
      resp = {
        ok: true,
        accountToken: "latk_" + hashPin(found.uid + ":" + idClean),
        profile: Object.assign({}, found, {
          username: normalizeHandle(found.username, found.name, found.uid),
          verified: true,
          otpVerified: true,
          verifiedVia: loginOtpChannel,
          trustTier: "verified",
          locked: true
        })
      };
    }

    btn.disabled = false;
    btn.textContent = "Verify & Sign In ✓";

    if (!resp || !resp.ok || !resp.profile) {
      if (typeof showToast === "function") showToast("⚠️ " + ((resp && resp.error) || "OTP verification failed"));
      return;
    }

    profile = Object.assign({}, resp.profile, {
      accountToken: resp.accountToken || "",
      locked: true,
      otpVerified: true,
      verified: true,
      trustTier: "verified"
    });
    try {
      localStorage.setItem(VS_PROFILE_KEY, JSON.stringify(profile));
      localStorage.setItem("fp_vs_uid_v17", profile.uid);
    } catch (e) {}

    document.getElementById("vsIdentitySheet").classList.remove("open");
    if (typeof window.syncGlobalTopIdentityChip === "function") window.syncGlobalTopIdentityChip();
    renderFeed();
    if (typeof showToast === "function") {
      showToast(isHi ? `✓ स्वागत है @${profile.username}! आपका सत्यापित खाता रिकवर हो गया।` : `✓ Welcome back @${profile.username}! Verified account restored.`);
    }
  }

  async function saveAccountPrivacyPrefs() {
    if (!profile) return;
    const isHi = getLang() === "hi";
    const hidePhone = Boolean(document.getElementById("vsPrefHidePhoneChk")?.checked);
    const allowDm   = Boolean(document.getElementById("vsPrefAllowDmChk")?.checked);
    const newPinRaw = (document.getElementById("vsSecPinInp")?.value || "").replace(/\D+/g, "").trim();
    if (newPinRaw.length === 4) {
      profile.pinHash = hashPin(newPinRaw);
      profile.hasPin = true;
    }
    profile.prefs = Object.assign({}, profile.prefs || {}, { locked: true, hidePhone: hidePhone, allowDm: allowDm });
    try { localStorage.setItem(VS_PROFILE_KEY, JSON.stringify(profile)); } catch (e) {}

    const parts = String(profile.location || "Jaipur, RJ").split(",");
    await postGas({
      action: "vs_profile_upsert",
      uid: profile.uid,
      accountToken: profile.accountToken || "",
      pinHash: profile.pinHash || "",
      name: profile.name,
      role: profile.role,
      position: profile.position,
      crops: profile.crops || "",
      district: (parts[0] || "").trim(),
      state: (parts[1] || "RJ").trim(),
      avatar: profile.avatar,
      whatsapp: hidePhone ? "" : (profile.whatsapp || ""),
      linkedin: profile.linkedin || "",
      youtube: profile.youtube || "",
      social: profile.social || "",
      prefs: profile.prefs
    });
    const pinInp = document.getElementById("vsSecPinInp");
    if (pinInp) pinInp.value = "";
    renderFeed();
    if (typeof showToast === "function") {
      showToast(newPinRaw.length === 4
        ? (isHi ? "🔒 नया 4-अंकीय PIN व गोपनीयता सेव हो गई" : "🔒 4-digit recovery PIN & privacy saved")
        : (isHi ? "🛡️ गोपनीयता सेटिंग्स सेव हो गईं" : "🛡️ Privacy preferences saved"));
    }
  }

  function signOutAccountOnDevice() {
    const isHi = getLang() === "hi";
    const msg = isHi
      ? "इस डिवाइस से साइन-आउट करें? (आप कभी भी PIN या OTP से पुनः लॉगिन कर सकते हैं)"
      : "Sign out on this device? Your locked @username stays safe and can be restored anytime via PIN or OTP.";
    if (!window.confirm(msg)) return;
    profile = null;
    try {
      localStorage.removeItem(VS_PROFILE_KEY);
      localStorage.setItem("fp_vs_uid_v17", "vsu_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7));
    } catch (e) {}
    if (typeof window._fpResetInboxOnAccountSwitch === "function") window._fpResetInboxOnAccountSwitch();
    document.getElementById("vsIdentitySheet").classList.remove("open");
    if (typeof window.syncGlobalTopIdentityChip === "function") window.syncGlobalTopIdentityChip();
    renderFeed();
    if (typeof showToast === "function") showToast(isHi ? "🚪 साइन-आउट हो गया" : "🚪 Signed out on this device");
  }

  function exportMyAccountDataJson() {
    if (!profile) return;
    const myPosts = posts.filter(x => x.uid === profile.uid);
    const bundle = {
      exportedAt: new Date().toISOString(),
      platform: "Fasal Panna (https://fasalpanna.in)",
      account: {
        uid: profile.uid,
        username: profile.username,
        name: profile.name,
        role: profile.role,
        position: profile.position,
        crops: profile.crops,
        location: profile.location,
        email: profile.email || "",
        mobile: profile.mobile || "",
        trustTier: isStage3Verified(profile) ? "verified" : "claimed",
        verifiedVia: profile.verifiedVia || "",
        locked: true,
        prefs: profile.prefs || {}
      },
      posts: myPosts
    };
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `fasal-panna-${profile.username || "account"}-data.json`;
    a.click();
  }

  async function executeAccountDeletionByPreference() {
    if (!profile) return;
    const isHi = getLang() === "hi";
    const handle = normalizeHandle(profile.username, profile.name, profile.uid);
    const typed = (document.getElementById("vsDelConfirmInp")?.value || "").trim().toLowerCase().replace(/^@+/, "");
    if (typed !== handle && typed !== "delete") {
      if (typeof showToast === "function") {
        showToast(isHi ? `कृपया पुष्टि हेतु @${handle} या DELETE लिखें` : `Please type @${handle} or DELETE to confirm`);
      }
      document.getElementById("vsDelConfirmInp")?.focus();
      return;
    }

    const modeEl = document.querySelector('input[name="vsDelPref"]:checked');
    const deleteMode = (modeEl && modeEl.value === "anonymize_posts") ? "anonymize_posts" : "wipe_all";
    const delBtn = document.getElementById("vsDeleteAccountBtn");
    delBtn.disabled = true;
    delBtn.textContent = isHi ? "हटाया जा रहा..." : "Deleting...";

    const targetUid = profile.uid;
    const delResp = await postGas({
      action: "vs_account_delete",
      uid: targetUid,
      accountToken: profile.accountToken || "",
      deleteMode: deleteMode
    }, 15000);

    if (!delResp || isLegacyUnknownAction(delResp)) {
      const myAuthored = posts.filter(p => p.uid === targetUid);
      if (deleteMode === "wipe_all") {
        await Promise.allSettled(myAuthored.map(p =>
          postGas({ action: "vs_engage", kind: "delete_own_post", postId: p.id, uid: targetUid }, 9000)
        ));
      }
      await postGas({
        action: "vs_profile_upsert",
        uid: targetUid,
        pinHash: profile.pinHash || "",
        name: "[Deleted Account]",
        role: "user",
        position: "",
        district: "",
        state: "",
        avatar: "",
        whatsapp: "",
        linkedin: "",
        youtube: "",
        social: ""
      }, 9000);
    }

    delBtn.disabled = false;
    delBtn.textContent = "🗑️ Delete Account";

    if (deleteMode === "wipe_all") {
      const removedIds = posts.filter(p => p.uid === targetUid).map(p => p.id);
      removedIds.forEach(pid => { if (!deletedIds.includes(pid)) deletedIds.push(pid); });
      try { localStorage.setItem("fp_vs_deleted_v22", JSON.stringify(deletedIds.slice(-250))); } catch (e) {}
      posts = posts.filter(p => p.uid !== targetUid);
      posts.forEach(p => {
        if (Array.isArray(p.comments)) {
          p.comments = p.comments.filter(c => c.uid !== targetUid);
          p.commentsCount = p.comments.length;
        }
      });
    } else {
      posts.forEach(p => {
        if (p.uid === targetUid) {
          p.uid = "anon_deleted";
          p.authorName = "Former Member";
          p.username = "deleted.member";
          p.authorAvatar = PRESET_AVATARS[0];
          p.verified = false;
        }
        (p.comments || []).forEach(c => {
          if (c.uid === targetUid) {
            c.uid = "anon_deleted";
            c.authorName = "Former Member";
            c.username = "deleted.member";
            c.authorAvatar = PRESET_AVATARS[0];
            c.verified = false;
          }
        });
      });
    }
    saveLocalPosts();

    if (Array.isArray(window._vsRemoteDirectory)) {
      window._vsRemoteDirectory = window._vsRemoteDirectory.filter(u => u && u.uid !== targetUid);
      try { localStorage.setItem(VS_DIR_KEY, JSON.stringify(window._vsRemoteDirectory)); } catch (e) {}
    }

    profile = null;
    try {
      localStorage.removeItem(VS_PROFILE_KEY);
      localStorage.removeItem("fp_user_profile_v14");
    } catch (e) {}

    document.getElementById("vsIdentitySheet").classList.remove("open");
    if (typeof window.syncGlobalTopIdentityChip === "function") window.syncGlobalTopIdentityChip();
    updateTabCount();
    renderFilterRail();
    renderFeed();
    if (typeof showToast === "function") {
      showToast(
        deleteMode === "wipe_all"
          ? (isHi ? "🗑️ आपका खाता और सभी पोस्ट स्थायी रूप से हटा दिए गए" : "🗑️ Your account and all posts have been permanently deleted")
          : (isHi ? "🗑️ आपका व्यक्तिगत खाता हटा दिया गया (पोस्ट गुमनाम रखी गईं)" : "🗑️ Personal account deleted (posts kept anonymized)")
      );
    }
  }

  /* ---------------- Live 10s Cam, Poll Builder & Fast Composer ---------------- */
  async function toggleLive10sCam() {
    if (typeof window.fpOpenFullCameraStudio === "function") {
      stopLiveCam();
      window.fpOpenFullCameraStudio({ target: "post", defaultMode: "photo" });
      return;
    }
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
    const art = compMusicTrack.artUrl || "./icon-192.png";
    const isCompPlaying = Boolean(window.fpMusicStudio && window.fpMusicStudio.isPlayingTrack && window.fpMusicStudio.isPlayingTrack(compMusicTrack.id, "composer"));
    box.innerHTML = `
      <div class="vs-song-card title-only ${isCompPlaying ? "playing" : ""}" style="margin:0;cursor:pointer" id="vsCompSongCard">
        <span class="vs-song-ic">${isCompPlaying ? '<span class="vs-eq-bars"><i></i><i></i><i></i></span>' : "🎵"}</span>
        <span class="vs-song-only-title">${esc(compMusicTrack.title)}</span>
        <span class="vs-song-mini-state">${isCompPlaying ? "⏸" : "▶"}</span>
        <button type="button" class="vs-song-act-pill" style="background:rgba(255,255,255,.18);color:#fff;padding:1px 7px;height:20px;border-radius:99px;border:none;cursor:pointer" id="vsClrMusicBtn">✕</button>
      </div>`;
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

      document.getElementById("vsCompTitle").textContent = isHi ? "✍️ नई पोस्ट" : "✍️ New Post";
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

    const compTaEl = document.getElementById("vsCompText");
    if (compTaEl) compTaEl.placeholder = isHi ? "खेत का अनुभव, सवाल या रील साझा करें... साथी को टैग करने हेतु @ लिखें" : "Share a field tip, ask a question, or post a Reel... Type @ to mention peers or #tags";
    const vidLnkEl = document.getElementById("vsVidLinkInp");
    if (vidLnkEl) vidLnkEl.placeholder = isHi ? "या YouTube / Shorts / Drive / .mp4 रील लिंक पेस्ट करें (अधिकतम 3 मिनट)" : "Or paste YouTube / Shorts / Drive / .mp4 Reel link (up to 3 min)";
    const cibSpans = document.querySelectorAll("#vsComposeSheet .vs-cibtn span");
    const cibHi = ["फ़ोटो", "रील", "कैमरा", "गाना", "पोल", "लिंक"];
    const cibEn = ["Photo", "Reel", "Cam", "Song", "Poll", "Link"];
    cibSpans.forEach((sp, i) => { if (cibEn[i]) sp.textContent = isHi ? cibHi[i] : cibEn[i]; });
    const topSel = document.getElementById("vsCompTopic");
    if (topSel) {
      Array.from(topSel.options).forEach(opt => {
        const tObj = TOPICS.find(x => x.id === opt.value);
        if (tObj) opt.textContent = `${tObj.icon} ${isHi ? tObj.hi : tObj.en}`;
      });
    }
    document.getElementById("vsComposeSheet").classList.add("open");
    if (window.fpIndicLang && window.fpIndicLang.refreshNow) window.fpIndicLang.refreshNow(15);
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
    if (extVid && (compMedia.type === "none" || (compMedia.type === "video" && (!compMedia.url || String(compMedia.url).startsWith("blob:") || compMedia.fromLinkInput)))) {
      const emb = parseExternalReelEmbed(extVid);
      compMedia = Object.assign({}, compMedia, {
        type: "video",
        url: extVid,
        embedUrl: emb,
        mime: compMedia.mime || "video/mp4",
        videoSec: compMedia.videoSec || 120
      });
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
    btn.textContent = isHi ? "☁️ अपलोड हो रहा है..." : "☁️ Uploading HD...";

    let finalMediaUrl = compMedia.url || "";
    let finalEmbedUrl = compMedia.embedUrl || parseExternalReelEmbed(compMedia.url || "");
    let finalThumb = compMedia.thumb || "";

    const sbReady = Boolean(navigator.onLine && window.fpSupabaseMedia && window.fpSupabaseMedia.isReady && window.fpSupabaseMedia.isReady());
    if (sbReady && compMedia.type === "image" && !/^https?:\/\//i.test(finalMediaUrl)) {
      try {
        const imgBlob = String(finalMediaUrl).startsWith("data:image/")
          ? await dataUriToBlobV46(finalMediaUrl)
          : compMedia.rawFile;
        if (imgBlob) {
          const up = await window.fpSupabaseMedia.uploadBlob(imgBlob, "posts", compMedia.fileName || "post_hd.jpg", pct => {
            btn.textContent = isHi ? `☁️ HD फ़ोटो ${pct}%...` : `☁️ Uploading HD ${pct}%...`;
          });
          if (up && up.url) {
            finalMediaUrl = up.url;
            finalThumb = up.url;
          }
        }
      } catch (sbImgErr) {}
    } else if (sbReady && compMedia.type === "video" && !/^https?:\/\//i.test(finalMediaUrl) && (compMedia.rawFile || String(finalMediaUrl).startsWith("blob:"))) {
      try {
        const vidBlob = compMedia.rawFile || (String(finalMediaUrl).startsWith("blob:") ? await (await fetch(finalMediaUrl)).blob() : null);
        if (vidBlob && vidBlob.size > 0) {
          const upVid = await window.fpSupabaseMedia.uploadBlob(vidBlob, "reels", compMedia.fileName || "reel_hd.mp4", pct => {
            btn.textContent = isHi ? `☁️ HD रील ${pct}%...` : `☁️ Uploading Reel ${pct}%...`;
          });
          if (upVid && upVid.url) {
            finalMediaUrl = upVid.url;
          }
        }
      } catch (sbVidErr) {}
    }

    if (!/^https?:\/\//i.test(finalMediaUrl) && compMedia.base64 && navigator.onLine) {
      const up = await postGas({
        action: "vs_upload_media",
        base64: compMedia.base64,
        mimeType: compMedia.mime,
        fileName: compMedia.fileName
      }, 25000);
      if (up && up.ok && up.mediaUrl) {
        finalMediaUrl = up.mediaUrl;
        finalEmbedUrl = up.embedUrl || finalEmbedUrl;
        finalThumb = up.thumbUrl || finalThumb;
      }
    }

    const buildSafeRemoteUrl = urlCand => {
      const s = String(urlCand || "").trim();
      if (!s || s.startsWith("blob:")) return "";
      if (/^https?:\/\//i.test(s) || s.startsWith("canvas_reel://")) return s;
      if (s.startsWith("data:image/") && s.length <= 44000) return s;
      return "";
    };
    const safeRemoteThumb = buildSafeRemoteUrl(finalThumb);
    const safeRemoteMedia = buildSafeRemoteUrl(finalMediaUrl) || safeRemoteThumb;
    if (compMedia.type === "image" && !/^https?:\/\//i.test(finalMediaUrl) && safeRemoteMedia) {
      finalMediaUrl = safeRemoteMedia;
    }

    const myHandle = normalizeHandle(profile.username, profile.name, profile.uid);
    const nowIstStr = new Date(Date.now() + 19800000).toISOString().slice(0, 19).replace("T", " ");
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
      altPreviewUrl: compMusicTrack.altPreviewUrl || "",
      artUrl: compMusicTrack.artUrl || "",
      query: compMusicTrack.query || ""
    } : null;

    const focusPublishedCardTop = postId => {
      setTimeout(() => {
        const stageEl = document.getElementById("vadSambadStage");
        if (stageEl) stageEl.scrollTo({ top: 0, behavior: "smooth" });
        window.scrollTo({ top: 0, behavior: "smooth" });
        const cardEl = document.querySelector(`#vadSambadStage .vs-card[data-post-id="${postId}"]`);
        if (cardEl) {
          cardEl.classList.add("vs-just-published-v46");
          setTimeout(() => cardEl.classList.remove("vs-just-published-v46"), 3200);
        }
      }, 90);
    };

    /* CASE A: EDIT / UPDATE EXISTING POST */
    if (editingPostId) {
      const target = posts.find(x => x.id === editingPostId);
      if (target) {
        target.updatedAt = nowIstStr;
        target.createdAt = nowIstStr;
        target.topic = document.getElementById("vsCompTopic").value;
        target.cropTag = document.getElementById("vsCompCrop").value;
        target.intent = document.getElementById("vsCompIntent").value;
        target.text = txt || (pollObj ? pollObj.q : (musicSnap ? ("🎵 " + musicSnap.title) : ""));
        target.mediaType = (compMedia.type !== "none" && (finalMediaUrl || safeRemoteMedia)) ? compMedia.type : "none";
        target.mediaUrl = finalMediaUrl || safeRemoteMedia;
        target.embedUrl = finalEmbedUrl;
        target.mediaThumb = safeRemoteThumb || finalThumb;
        target.videoSec = compMedia.videoSec || 0;
        const ratioEditMeta = (typeof window.fpGetChosenPostRatioMeta === "function") ? window.fpGetChosenPostRatioMeta() : null;
        if (ratioEditMeta && target.mediaType !== "none") {
          target.mediaShape = ratioEditMeta.shape;
          target.focalX = ratioEditMeta.focalX;
          target.focalY = ratioEditMeta.focalY;
        }
        target.poll = pollObj;
        target.musicTrack = musicSnap;
        target.edited = true;

        saveLocalPosts();
        if (typeof window.fpPersistPostToOutbox === "function") window.fpPersistPostToOutbox(target);
        if (typeof window.fpRecordChosenPostRatio === "function") window.fpRecordChosenPostRatio(target.id);
        try { window.dispatchEvent(new CustomEvent("fp-post-published-live", { detail: { op: "edit", post: target } })); } catch (e) {}
        const editedId = editingPostId;
        closeComposer();
        activeFilter = "all";
        streamSubFilter = "all";
        renderFilterRail();
        renderFeed();
        focusPublishedCardTop(editedId);
        btn.disabled = false;
        btn.textContent = isHi ? "🚀 प्रकाशित करें" : "🚀 Publish Post";
        if (typeof showToast === "function") showToast(isHi ? "✓ पोस्ट नए आकार व अपडेट के साथ लाइव हो गई!" : "✓ Post & media ratio updated live at top of feed!");

        const metaEnvelope = JSON.stringify({
          kind: "v18_meta", authorHandle: myHandle, edited: true,
          quote: quoteSnap, poll: pollObj, musicTrack: musicSnap,
          mediaShape: target.mediaShape || undefined,
          focalX: target.focalX != null ? target.focalX : undefined,
          focalY: target.focalY != null ? target.focalY : undefined
        });
        postGas({
          action: "vs_post_edit",
          id: editedId, uid: profile.uid,
          topic: target.topic, cropTag: target.cropTag, intent: target.intent,
          text: target.text,
          mediaType: (target.mediaType !== "none" && safeRemoteMedia) ? target.mediaType : "none",
          mediaUrl: safeRemoteMedia,
          mediaThumb: safeRemoteThumb,
          videoSec: target.videoSec, quoteJson: metaEnvelope
        });
        return;
      }
    }

    /* CASE B: CREATE NEW POST */
    const ratioNewMeta = (typeof window.fpGetChosenPostRatioMeta === "function") ? window.fpGetChosenPostRatioMeta() : null;
    const newPost = {
      id: "vsp_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      createdAt: nowIstStr,
      updatedAt: nowIstStr,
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
      mediaType: (compMedia.type !== "none" && (finalMediaUrl || safeRemoteMedia)) ? compMedia.type : "none",
      mediaUrl: finalMediaUrl || safeRemoteMedia,
      embedUrl: finalEmbedUrl,
      mediaThumb: safeRemoteThumb || finalThumb,
      videoSec: compMedia.videoSec || 0,
      mediaShape: (ratioNewMeta && compMedia.type !== "none") ? ratioNewMeta.shape : "",
      focalX: (ratioNewMeta && compMedia.type !== "none") ? ratioNewMeta.focalX : 50,
      focalY: (ratioNewMeta && compMedia.type !== "none") ? ratioNewMeta.focalY : 50,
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
    if (typeof window.fpPersistPostToOutbox === "function") window.fpPersistPostToOutbox(newPost);
    if (typeof window.fpRecordChosenPostRatio === "function") window.fpRecordChosenPostRatio(newPost.id);
    try { window.dispatchEvent(new CustomEvent("fp-post-published-live", { detail: { op: "create", post: newPost } })); } catch (e) {}
    updateTabCount();
    closeComposer();
    activeFilter = "all";
    streamSubFilter = "all";
    deckIdx = 0;
    renderFilterRail();
    renderFeed();
    focusPublishedCardTop(newPost.id);
    btn.disabled = false;
    btn.textContent = isHi ? "🚀 प्रकाशित करें" : "🚀 Publish Post";
    if (typeof window._fpClearComposerDraftV49 === "function") window._fpClearComposerDraftV49();
    if (typeof showToast === "function") showToast(isHi ? "🚀 आपकी पोस्ट लाइव फ़ीड में प्रकाशित हो गई!" : "🚀 Published live to top of Community!");

    const metaEnvelope = JSON.stringify({
      kind: "v18_meta", authorHandle: myHandle,
      quote: quoteSnap, poll: pollObj, musicTrack: musicSnap,
      mediaShape: newPost.mediaShape || undefined,
      focalX: newPost.mediaShape ? newPost.focalX : undefined,
      focalY: newPost.mediaShape ? newPost.focalY : undefined
    });

    postGas({
      action: "vs_post_create",
      id: newPost.id, uid: newPost.uid, authorName: newPost.authorName,
      role: newPost.role, position: newPost.position, authorAvatar: newPost.authorAvatar,
      location: newPost.location, topic: newPost.topic, cropTag: newPost.cropTag,
      intent: newPost.intent, text: newPost.text,
      mediaType: (newPost.mediaType !== "none" && safeRemoteMedia) ? newPost.mediaType : "none",
      mediaUrl: safeRemoteMedia, mediaThumb: safeRemoteThumb,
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

  function buildMyLikeMeta_() {
    if (!profile || !profile.name) return {};
    return {
      uid: profile.uid || getDeviceUid(),
      username: normalizeHandle(profile.username, profile.name, profile.uid),
      fromName: profile.name,
      fromRole: profile.role || "farmer",
      verified: Boolean(profile.verified)
    };
  }

  function updateCardLikeDomInPlace_(postId, nowOn, totalLikes) {
    const card = document.querySelector(`#vadSambadStage .vs-card[data-post-id="${safeAttr(postId)}"]`);
    if (!card) return false;
    const btn = card.querySelector(`[data-act-like="${safeAttr(postId)}"]`);
    if (!btn) return false;
    btn.classList.toggle("liked", Boolean(nowOn));
    btn.innerHTML = `${ic(nowOn ? "heartFill" : "heart", 16)} <span>${totalLikes > 0 ? fmtCount(totalLikes) : ""}</span>`;
    return true;
  }

  function toggleLike(postId, btnEl, silentRedraw) {
    const p = posts.find(x => x.id === postId);
    if (!p) return;
    const isOn = Boolean(engaged.liked[postId]);
    const nowOn = !isOn;
    engaged.liked[postId] = nowOn;
    p.likes = Math.max(0, Number(p.likes || 0) + (isOn ? -1 : 1));
    if (!p.reactions) p.reactions = { heart: p.likes, field: 0, fire: 0, clap: 0 };
    p.reactions.heart = Math.max(0, Number(p.reactions.heart || 0) + (isOn ? -1 : 1));
    saveEngaged(); saveLocalPosts();

    /* In-place DOM update in Feed mode (Zero scroll jump / image reload!) */
    const updatedInPlace = (viewMode !== "deck" && activeFilter !== "videos") && updateCardLikeDomInPlace_(postId, nowOn, p.likes);
    try {
      window.dispatchEvent(new CustomEvent("fp-local-like-toggled", {
        detail: { postId: postId, liked: nowOn, reaction: "heart" }
      }));
    } catch (e) {}
    if (!updatedInPlace && activeFilter !== "videos") {
      if (btnEl) { btnEl.classList.add("pop"); setTimeout(() => renderFeed(), 150); }
      else if (!silentRedraw) renderFeed();
    }
    postGas(Object.assign({ action: "vs_engage", kind: isOn ? "unlike" : "like", postId: postId, reaction: "heart" }, buildMyLikeMeta_()));
  }

  function toggleSignalReaction(postId, rKey) {
    const p = posts.find(x => x.id === postId);
    if (!p) return;
    if (!p.reactions) p.reactions = { heart: p.likes || 0, field: 0, fire: 0, clap: 0 };
    const mapKey = postId + "::" + rKey;
    const wasOn = Boolean(engaged.reacts[mapKey]);
    const nowOn = !wasOn;
    engaged.reacts[mapKey] = nowOn;
    p.reactions[rKey] = Math.max(0, Number(p.reactions[rKey] || 0) + (wasOn ? -1 : 1));
    const mappedRx = (rKey === "field" || rKey === "crop") ? "crop" : (["heart", "fire", "clap", "pray"].includes(rKey) ? rKey : "heart");
    if (rKey === "heart" || nowOn) {
      if (!engaged.liked[postId] && nowOn) {
        engaged.liked[postId] = true;
        p.likes = Math.max(0, Number(p.likes || 0) + 1);
      } else if (rKey === "heart" && !nowOn) {
        engaged.liked[postId] = false;
        p.likes = Math.max(0, Number(p.likes || 0) - 1);
      }
      updateCardLikeDomInPlace_(postId, Boolean(engaged.liked[postId]), p.likes);
      try {
        window.dispatchEvent(new CustomEvent("fp-local-like-toggled", {
          detail: { postId: postId, liked: Boolean(engaged.liked[postId]), reaction: mappedRx }
        }));
      } catch (e) {}
      postGas(Object.assign({
        action: "vs_engage",
        kind: engaged.liked[postId] ? "like" : "unlike",
        postId: postId,
        reaction: mappedRx
      }, buildMyLikeMeta_()));
    }
    saveEngaged(); saveLocalPosts();
    if (viewMode === "deck") renderFeed();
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

  function toggleFollowMember(uid, silentRedraw) {
    if (!uid) return;
    const isHi = getLang() === "hi";
    const peer = findPeerByHandleOrUid(uid);
    const pH = peer ? normalizeHandle(peer.username, peer.name, peer.uid) : "";
    const wasOn = Boolean(engaged.followed[uid] || (window._fpIsFollowedConn && window._fpIsFollowedConn(pH || uid)));
    engaged.followed[uid] = !wasOn;
    saveEngaged();
    if (!silentRedraw) {
      if (activeFilter === "peers") renderPeersDirectoryOnly();
      else renderFeed();
    }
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
    if (typeof window.fpOpenInternalShareStudio === "function") {
      window.fpOpenInternalShareStudio(postId);
      return;
    }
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
        const fx = FIXED_SEED_HANDLES[u.uid];
        map[u.uid] = {
          uid: u.uid,
          username: fx ? fx.username : normalizeHandle(u.username || "", u.name, u.uid),
          name: u.name, role: u.role || "farmer",
          position: u.position || "",
          location: u.location || [u.district, u.state].filter(Boolean).join(", ") || "India",
          avatar: u.avatar || PRESET_AVATARS[0], verified: Boolean(u.verified),
          whatsapp: u.whatsapp || "", linkedin: u.linkedin || "",
          youtube: u.youtube || "", social: u.social || "",
          crops: u.crops || (fx ? fx.crops : "")
        };
      }
    });
    posts.forEach(p => {
      if (!p || !p.uid || blockedUids.includes(p.uid)) return;
      const fx = FIXED_SEED_HANDLES[p.uid];
      if (!map[p.uid]) {
        map[p.uid] = {
          uid: p.uid,
          username: fx ? fx.username : normalizeHandle(p.username || "", p.authorName, p.uid),
          name: p.authorName, role: p.role || "farmer",
          position: p.position || "", location: p.location || "India",
          avatar: p.authorAvatar || PRESET_AVATARS[0], verified: Boolean(p.verified),
          whatsapp: p.socials?.whatsapp || "", linkedin: p.socials?.linkedin || "",
          youtube: p.socials?.youtube || "", social: p.socials?.social || "",
          crops: (fx && fx.crops) || p.cropTag || ""
        };
      } else if (p.cropTag && !String(map[p.uid].crops || "").toLowerCase().includes(String(p.cropTag).toLowerCase())) {
        map[p.uid].crops = [map[p.uid].crops, p.cropTag].filter(Boolean).join(", ");
      }
    });
    return Object.values(map);
  }

  function searchPeersLocal(rawQ, roleFilt) {
    const q = String(rawQ || "").trim().toLowerCase().replace(/^@+/, "");
    const rf = String(roleFilt || "all").toLowerCase();
    return collectKnownPeers().filter(m => {
      if (rf && rf !== "all" && String(m.role || "").toLowerCase() !== rf) return false;
      if (!q) return true;
      const h = normalizeHandle(m.username, m.name, m.uid);
      const hay = `${h} ${m.name || ""} ${m.role || ""} ${m.position || ""} ${m.location || ""} ${m.crops || ""}`.toLowerCase();
      return hay.includes(q);
    });
  }

  async function triggerRemoteUserSearchQuiet(queryStr) {
    if (!navigator.onLine) return;
    try {
      const res = await postGas({ action: "vs_user_search", q: queryStr }, 9000);
      if (res && res.ok && Array.isArray(res.users) && res.users.length) {
        const curDir = Array.isArray(window._vsRemoteDirectory) ? window._vsRemoteDirectory : [];
        const byUid = {};
        curDir.concat(res.users).forEach(u => { if (u && u.uid) byUid[u.uid] = u; });
        window._vsRemoteDirectory = Object.values(byUid);
        try { localStorage.setItem(VS_DIR_KEY, JSON.stringify(window._vsRemoteDirectory)); } catch (e) {}
        if (isVadActive && (activeFilter === "peers" || activeFilter === "inbox")) {
          renderPeersDirectoryOnly();
        }
      }
    } catch (e) {}
  }

  function findPeerByHandleOrUid(key) {
    const clean = String(key || "").trim().replace(/^@+/, "").toLowerCase();
    if (!clean) return null;
    const peers = collectKnownPeers();
    return peers.find(p => p.uid === key || normalizeHandle(p.username, p.name, p.uid) === clean) || null;
  }

  function openMemberCard(uidOrHandle) {
    if (typeof window._fpRenderRealtimeProfileV50 === "function") {
      window._fpRenderRealtimeProfileV50(uidOrHandle);
      return;
    }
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
            ${sample.verified
              ? '<span class="vs-ver-tick" title="OTP Verified">✓</span>'
              : (isMe ? `<button type="button" class="vs-earn-ver-chip" id="vsCardEarnVerifyBtn">🛡️ ${isHi ? "ब्लू ✓ पाएं" : "Get Verified ✓"}</button>` : "")}
            <span class="vs-role-chip role-${esc(sample.role)}">${rm.icon} ${isHi ? rm.hi : rm.en}</span>
          </div>
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:3px">
            <button type="button" class="vs-handle-tag" id="vsCopyVanityBtn" title="Copy profile link">@${esc(handle)} • 📋 ${esc(vanityUrl)}</button>
          </div>
          <div style="font-size:.78rem;color:var(--txt-2);margin-top:5px;font-weight:700">${esc(sample.position)}</div>
          <div style="font-size:.71rem;color:var(--mut);margin-top:2px">📍 ${esc(sample.location || "India")}</div>
          ${cropBadges ? `<div class="vs-peer-crops" style="margin-top:7px">${cropBadges}</div>` : ""}
          ${buildSocialChipsHtml(sample, true)}
          ${(!isMe && !(sample.prefs && sample.prefs.hidePhone) && String(sample.whatsapp || "").replace(/\D+/g, "").length >= 10) ? `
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
          ? `<button type="button" class="dbtn share" style="height:37px;padding:0 12px" id="vsOpenMyInboxFromCardBtn">💬 ${isHi ? "मेरा इनबॉक्स" : "My Inbox"}</button>
             <button type="button" class="dbtn" style="height:37px;padding:0 12px" id="vsEditMeFromCardBtn">⚙️ ${isHi ? "खाता" : "Account"}</button>`
          : `<button type="button" class="dbtn" style="height:37px;padding:0 11px;color:#dc2626" id="vsBlockMemBtn" title="Hide User">🚫</button>`}
      </div>
    `;

    document.getElementById("vsCardEarnVerifyBtn")?.addEventListener("click", () => {
      document.getElementById("vsMemberSheet").classList.remove("open");
      openIdentityModal("security");
    });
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
    document.getElementById("vsOpenMyInboxFromCardBtn")?.addEventListener("click", () => {
      document.getElementById("vsMemberSheet").classList.remove("open");
      if (typeof window.fpOpenDmInbox === "function") window.fpOpenDmInbox();
    });
    document.getElementById("vsEditMeFromCardBtn")?.addEventListener("click", () => {
      document.getElementById("vsMemberSheet").classList.remove("open");
      openIdentityModal("profile");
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
      if (fid === "videos") return (p.mediaType === "video" && Boolean(p.mediaUrl)) || Boolean(p.musicTrack && p.mediaUrl);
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

    const pillsHtml = FILTERS.map(f => {
      const cnt = countForFilter(f.id);
      const showCnt = (f.id === "videos" || f.id === "pinned") && cnt > 0;
      return `<button type="button" class="vtopic-pill ${f.id === activeFilter ? "on" : ""}" data-vf="${f.id}">
        ${ic(f.icKey || "sparkles", 13)}<span>${isHi ? f.hi : f.en}</span>
        ${showCnt ? `<span class="vtopic-cnt">${cnt}</span>` : ""}
      </button>`;
    }).join("");

    const deckToggleHtml = `<button type="button" class="vtopic-pill icon-pill ${activeFilter === "deck3d" ? "on" : ""}" data-vf="${activeFilter === "deck3d" ? "all" : "deck3d"}" title="${isHi ? "कार्ड दृश्य" : "Card Deck View"}">${ic("flip", 13)}</button>`;

    rail.innerHTML = pillsHtml + deckToggleHtml +
      `<button type="button" class="nsync-chip ${syncing ? "busy" : ""}" id="vsSyncChip" title="Live Sync">${ic("refresh", 13, "nsync-ico")}</button>`;

    rail.querySelectorAll("[data-vf]").forEach(b => {
      b.addEventListener("click", () => {
        const nextVf = b.getAttribute("data-vf");
        if (nextVf === "inbox" && typeof window.fpOpenPeerEngageHub === "function") {
          window.fpOpenPeerEngageHub({ tab: "chats" });
          return;
        }
        activeFilter = nextVf;
        filterMemberUid = "";
        deckIdx = 0;
        syncStageDeckClass();
        renderFilterRail();
        renderFeed();
      });
    });
    document.getElementById("vsSyncChip")?.addEventListener("click", () => syncRemoteFeed(true));
  }

  function isPostByMe_(p) {
    if (!p || !profile || !profile.name) return false;
    const myH = normalizeHandle(profile.username, profile.name, profile.uid);
    const pH  = normalizeHandle(p.username, p.authorName, p.uid);
    return Boolean((profile.uid && p.uid === profile.uid) || (myH && pH === myH));
  }

  function isPostByFollowed_(p) {
    if (!p) return false;
    const pH = normalizeHandle(p.username, p.authorName, p.uid);
    if (engaged.followed && p.uid && engaged.followed[p.uid]) return true;
    if (window._fpIsFollowedConn && (window._fpIsFollowedConn(pH) || (p.uid && window._fpIsFollowedConn(p.uid)))) return true;
    return false;
  }

  function resolvePostAuthorAvatar_(p, handle, isMe) {
    const isCustomAv = s => Boolean(s && s !== "./icon-192.png" && !String(s).includes("icon-192"));
    if (isMe && profile && isCustomAv(profile.avatar)) return profile.avatar;
    const peer = findPeerByHandleOrUid(handle || p.uid);
    if (peer && isCustomAv(peer.avatar)) return peer.avatar;
    if (isCustomAv(p.authorAvatar)) return p.authorAvatar;
    if (isMe && profile && profile.avatar) return profile.avatar;
    return (peer && peer.avatar) || p.authorAvatar || PRESET_AVATARS[0];
  }

  function getVisiblePosts() {
    const curActiveCrop = (typeof cropId !== "undefined" && cropId) ? String(cropId).toLowerCase() : "";
    const curDist = String(document.getElementById("dist")?.value || "Jaipur").trim().toLowerCase();
    const filterPeerObj = filterMemberUid ? findPeerByHandleOrUid(filterMemberUid) : null;
    const filterHandle = filterPeerObj
      ? normalizeHandle(filterPeerObj.username, filterPeerObj.name, filterPeerObj.uid)
      : String(filterMemberUid || "").trim().toLowerCase().replace(/^@+/, "");

    const filtered = posts.filter(p => {
      if (!p || blockedUids.includes(p.uid)) return false;
      if (filterMemberUid) {
        const pH = normalizeHandle(p.username, p.authorName, p.uid);
        if (p.uid !== filterMemberUid && (!filterHandle || pH !== filterHandle)) return false;
      }
      if (activeFilter === "videos") return p.mediaType === "video";
      if (activeFilter === "pinned") return Boolean(engaged.pinned[p.id] || p.globalPinned);

      if (activeFilter === "all") {
        const fullTxt = String(typeof p.text === "object" ? `${p.text.en || ""} ${p.text.hi || ""}` : (p.text || ""));
        if (streamHashtag && !fullTxt.toLowerCase().includes(streamHashtag.toLowerCase())) return false;

        if (streamSubFilter === "mine")      return isPostByMe_(p);
        if (streamSubFilter === "following") return isPostByFollowed_(p);
        if (streamSubFilter === "nearby")    return Boolean(curDist && String(p.location || "").toLowerCase().includes(curDist));
        if (streamSubFilter === "mycrop")    return Boolean(curActiveCrop && (String(p.cropTag || "").toLowerCase() === curActiveCrop || fullTxt.toLowerCase().includes(curActiveCrop)));
        if (streamSubFilter === "qa")        return p.intent === "advice" || /\?|सवाल|कैसे|क्या/.test(fullTxt);
        if (streamSubFilter === "polls")     return Boolean(p.poll);
        if (streamSubFilter === "music")     return Boolean(p.musicTrack);
      }
      return true;
    });

    return filtered.slice().sort((a, b) => {
      if (streamSortMode === "top") {
        const scoreA = (Number(a.likes || 0) * 3) + ((a.comments || []).length * 4) + (Number(a.impressions || 0) * 0.2);
        const scoreB = (Number(b.likes || 0) * 3) + ((b.comments || []).length * 4) + (Number(b.impressions || 0) * 0.2);
        if (Math.abs(scoreB - scoreA) > 0.5) return scoreB - scoreA;
      }
      const aLive = !String(a.id || "").startsWith("vs_seed_");
      const bLive = !String(b.id || "").startsWith("vs_seed_");
      if (aLive !== bLive) return aLive ? -1 : 1;
      if (aLive && Boolean(a.globalPinned) !== Boolean(b.globalPinned)) return a.globalPinned ? -1 : 1;
      const tsA = String(a.updatedAt || a.createdAt || "");
      const tsB = String(b.updatedAt || b.createdAt || "");
      const tA = new Date(tsA.includes("T") ? tsA : (tsA.replace(" ", "T") + "+05:30")).getTime() || 0;
      const tB = new Date(tsB.includes("T") ? tsB : (tsB.replace(" ", "T") + "+05:30")).getTime() || 0;
      return tB - tA;
    });
  }

  /* ---------------- Clearly Popped-Out Floating Engagement & Discussion Box ---------------- */
  function openEngageBox(postId) {
    const p = posts.find(x => x.id === postId);
    if (!p) return;
    engageModalPostId = postId;
    renderEngageBoxContent();
    document.getElementById("vsEngageSheet")?.classList.add("open");
    if (window.fpIndicLang && window.fpIndicLang.refreshNow) window.fpIndicLang.refreshNow(25);
    setTimeout(() => document.getElementById("vsPopReplyInp")?.focus(), 90);
  }

  function closeEngageBox() {
    engageModalPostId = "";
    document.getElementById("vsEngageSheet")?.classList.remove("open");
  }

  function renderEngageBoxContent() {
    const host = document.getElementById("vsEngageHost");
    const p = posts.find(x => x.id === engageModalPostId);
    if (!host || !p) return;
    const isHi = getLang() === "hi";
    const handle = normalizeHandle(p.username, p.authorName, p.uid);
    const liked = Boolean(engaged.liked[p.id]);
    const isMe = Boolean(profile && profile.uid === p.uid);
    const cmts = (p.comments || []).slice().sort((a, b) => (Boolean(b.isSolution) - Boolean(a.isSolution)));

    const quickEmojis = [
      { key: "heart", em: "❤️", lbl: isHi ? "पसंद" : "Love" },
      { key: "fire",  em: "🔥", lbl: isHi ? "दमदार" : "Lit" },
      { key: "field", em: "🌱", lbl: isHi ? "आज़माया" : "Tested" },
      { key: "clap",  em: "🎯", lbl: isHi ? "सटीक" : "Spot-On" }
    ];

    const rx = p.reactions || { heart: p.likes || 0, field: 0, fire: 0, clap: 0 };
    const emojiBarHtml = quickEmojis.map(item => {
      const on = item.key === "heart" ? liked : Boolean(engaged.reacts[p.id + "::" + item.key]);
      const val = item.key === "heart" ? Number(p.likes || 0) : Number(rx[item.key] || 0);
      return `<button type="button" class="vs-pop-emo ${on ? "on" : ""}" data-pop-rx="${esc(item.key)}">
        <span>${item.em}</span><b>${fmtCount(val)}</b><small>${esc(item.lbl)}</small>
      </button>`;
    }).join("");

    const quickChipsHtml = QUICK_REPLIES.map(qr => {
      const lbl = isHi ? qr.hi : qr.en;
      return `<button type="button" class="vs-qreply-chip" data-pop-qtxt="${esc(lbl)}">${esc(lbl)}</button>`;
    }).join("");

    const cmtsHtml = cmts.map(c => {
      const ch = normalizeHandle(c.username, c.authorName, c.uid);
      return `
        <div class="vs-pop-cmt ${c.isSolution ? "solution" : ""}">
          <img src="${esc(c.authorAvatar || PRESET_AVATARS[0])}" alt="" data-pop-open-uid="${esc(c.uid)}">
          <div style="min-width:0;flex:1">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px">
              <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;font-size:.74rem">
                <strong style="cursor:pointer;color:#0f172a" data-pop-open-uid="${esc(c.uid)}">${esc(c.authorName)}</strong>
                ${c.verified ? '<span class="vs-ver-tick">✓</span>' : ""}
                <span style="color:#2563eb;font-weight:750;font-size:.68rem">@${esc(ch)}</span>
                ${c.isSolution ? `<span class="vs-sol-pill">✓ ${isHi ? "समाधान" : "Solution"}</span>` : ""}
              </div>
              <div style="display:flex;gap:8px;font-size:.65rem;font-weight:800">
                <button type="button" style="border:none;background:none;color:#059669;cursor:pointer" data-pop-sol="${esc(c.id)}">✓</button>
                <button type="button" style="border:none;background:none;color:#2563eb;cursor:pointer" data-pop-tag="${esc(ch)}">↩</button>
                ${(profile && profile.uid === c.uid) ? `<button type="button" style="border:none;background:none;color:#dc2626;cursor:pointer" data-pop-del="${esc(c.id)}">✕</button>` : ""}
              </div>
            </div>
            <div style="font-size:.79rem;line-height:1.45;color:#1e293b;margin-top:3px">${formatBodyHtml(locText(c.text))}</div>
          </div>
        </div>`;
    }).join("");

    host.innerHTML = `
      <div class="vs-pop-hdr">
        <div style="display:flex;align-items:center;gap:9px;min-width:0">
          <img src="${esc(p.authorAvatar || PRESET_AVATARS[0])}" alt="" style="width:38px;height:38px;border-radius:50%;object-fit:cover;border:2px solid #60a5fa">
          <div style="min-width:0">
            <div style="font-size:.86rem;font-weight:900;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(p.authorName)} <span style="color:#93c5fd;font-size:.72rem">@${esc(handle)}</span></div>
            <div style="font-size:.7rem;color:#cbd5e1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(locText(p.text).slice(0, 70))}</div>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:6px;flex-shrink:0">
          ${!isMe ? `<button type="button" class="vs-pop-dm-pill" id="vsPopDirectDmBtn">${ic("mail", 13)} <span>${isHi ? "चैट" : "DM"}</span></button>` : ""}
          <button type="button" class="vs-pop-close" id="vsPopCloseBtn">${ic("close", 15)}</button>
        </div>
      </div>

      <!-- Popped-Out 4-Tile Reaction Bar -->
      <div class="vs-pop-emo-grid">${emojiBarHtml}</div>

      <!-- Discussion Stream -->
      <div class="vs-pop-stream" id="vsPopStreamBox">
        ${cmtsHtml || `<div class="vs-pop-empty">${ic("comment", 26)}<div>${isHi ? "इस पोस्ट पर अपनी राय या सवाल लिखें" : "Be the first to share a reply or field tip"}</div></div>`}
      </div>

      <!-- 1-Tap Quick Agronomic Replies -->
      <div class="vs-quick-chips" style="padding:0 2px">${quickChipsHtml}</div>

      <!-- Popped-Out High-Contrast Reply Capsule -->
      <div class="vs-pop-composer">
        <input type="text" id="vsPopReplyInp" placeholder="${isHi ? "जवाब लिखें (@ से टैग करें)..." : "Write a reply (type @ to tag)..."}" maxlength="600">
        <button type="button" class="vs-pop-send-btn" id="vsPopSendBtn">${ic("send", 15)} <span>${isHi ? "भेजें" : "Post"}</span></button>
      </div>
    `;

    document.getElementById("vsPopCloseBtn")?.addEventListener("click", closeEngageBox);
    document.getElementById("vsPopDirectDmBtn")?.addEventListener("click", () => {
      closeEngageBox();
      const peer = findPeerByHandleOrUid(p.uid);
      if (peer && typeof window.fpOpenDirectChatWith === "function") window.fpOpenDirectChatWith(peer);
    });

    host.querySelectorAll("[data-pop-rx]").forEach(btn => {
      btn.addEventListener("click", () => {
        const rk = btn.getAttribute("data-pop-rx");
        if (rk === "heart") toggleLike(p.id, null, true);
        else toggleSignalReaction(p.id, rk);
        renderEngageBoxContent();
      });
    });

    host.querySelectorAll("[data-pop-qtxt]").forEach(chip => {
      chip.addEventListener("click", () => {
        submitInlineComment(p.id, chip.getAttribute("data-pop-qtxt"), "");
        renderEngageBoxContent();
      });
    });

    host.querySelectorAll("[data-pop-open-uid]").forEach(el => {
      el.addEventListener("click", () => {
        const uid = el.getAttribute("data-pop-open-uid");
        closeEngageBox();
        openMemberCard(uid);
      });
    });

    host.querySelectorAll("[data-pop-tag]").forEach(btn => {
      btn.addEventListener("click", () => {
        const inp = document.getElementById("vsPopReplyInp");
        if (inp) { inp.value = `@${btn.getAttribute("data-pop-tag")} `; inp.focus(); }
      });
    });

    host.querySelectorAll("[data-pop-sol]").forEach(btn => {
      btn.addEventListener("click", () => {
        const cid = btn.getAttribute("data-pop-sol");
        const c = (p.comments || []).find(x => x.id === cid);
        if (c) {
          c.isSolution = !c.isSolution;
          saveLocalPosts();
          renderEngageBoxContent();
          renderFeed();
          postGas({ action: "vs_engage", kind: "mark_solution", postId: p.id, commentId: cid });
        }
      });
    });

    host.querySelectorAll("[data-pop-del]").forEach(btn => {
      btn.addEventListener("click", () => {
        deleteOwnComment(p.id, btn.getAttribute("data-pop-del"));
        renderEngageBoxContent();
      });
    });

    const popInp = document.getElementById("vsPopReplyInp");
    popInp?.addEventListener("keyup", () => handleMentionKeyup(popInp));
    const sendNow = () => {
      const val = (popInp?.value || "").trim();
      if (!val) return;
      hideMentionPicker();
      submitInlineComment(p.id, val, "");
      renderEngageBoxContent();
      const sb = document.getElementById("vsPopStreamBox");
      if (sb) sb.scrollTop = sb.scrollHeight;
    };
    document.getElementById("vsPopSendBtn")?.addEventListener("click", sendNow);
    popInp?.addEventListener("keydown", e => {
      if (e.key === "Enter") { e.preventDefault(); sendNow(); }
    });
  }

  /* ---------------- Modern Card Builder (Feed & 3D Deck) ---------------- */
  function buildPostCardHtml(p, isHi, isDeckMode) {
    const rm = roleMeta(p.role);
    const handle = normalizeHandle(p.username, p.authorName, p.uid);
    const liked = Boolean(engaged.liked[p.id]);
    const pinned = Boolean(engaged.pinned[p.id]);
    const reposted = Boolean(engaged.reposted[p.id]);
    const isMe = isPostByMe_(p);
    const isFollowing = isPostByFollowed_(p);
    const authorAvatarSrc = resolvePostAuthorAvatar_(p, handle, isMe);

    let inlineCropHtml = "";
    if (p.cropTag && typeof CROPS !== "undefined") {
      const cr = CROPS.find(c => c.id === p.cropTag);
      if (cr) inlineCropHtml = `<span>•</span><span class="vs-inline-crop" data-jump-crop="${esc(cr.id)}">${cr.icon} ${esc(cr.name[isHi ? "hi" : "en"])} ↗</span>`;
    }

    let ribbonHtml = "";
    if (p.repostedBy) {
      const rpHandle = p.repostedBy.username ? ` (@${p.repostedBy.username})` : "";
      ribbonHtml = `<div class="vs-ribbon repost">${ic("repost", 12)} <span>${isHi ? "रीपोस्ट:" : "Reposted by"} <b>${esc(p.repostedBy.name)}${esc(rpHandle)}</b></span></div>`;
    }

    const rawBodyStr = locText(p.text);
    const trEntry = postTranslations[p.id];
    const showingTr = Boolean(trEntry && trEntry.active && trEntry.text);
    const bodyStr = showingTr ? trEntry.text : rawBodyStr;
    const clampLim = isDeckMode ? 240 : 168;
    const isLong = !showingTr && bodyStr.length > clampLim && !expandedTextIds[p.id];
    const bodyHtml = bodyStr ? `
      <div class="vs-text-wrap vs-dbl-zone" data-dbl-like="${esc(p.id)}">
        <div class="vs-text ${isLong ? "clamped" : ""}" data-post-body-el="${esc(p.id)}" ${showingTr && trEntry.rtl ? 'dir="rtl"' : ''}>${formatBodyHtml(bodyStr)}</div>
        ${showingTr ? `<div class="vs-tr-badge">🌐 ${esc(trEntry.langLabel || "Translated")} • <button type="button" class="vs-tr-undo" data-translate-post="${esc(p.id)}">${isHi ? "मूल देखें" : "Original"}</button></div>` : ""}
        ${isLong ? `<button type="button" class="vs-read-more" data-expand-txt="${esc(p.id)}">${isHi ? "और पढ़ें" : "Read more"}</button>` : ""}
      </div>
    ` : "";

    let mediaHtml = "";
    const hasCustomShape = Boolean(p.mediaShape && p.mediaShape !== "original" && p.mediaShape !== "auto");
    const shapeAttrStr = hasCustomShape ? ` data-v58-shape="${esc(p.mediaShape)}" data-media-shape="${esc(p.mediaShape)}"` : "";
    const focalStyleStr = (p.focalX != null || p.focalY != null)
      ? ` style="object-position:${Number(p.focalX != null ? p.focalX : 50)}% ${Number(p.focalY != null ? p.focalY : 50)}%"`
      : "";

    if (p.mediaType === "image" && p.mediaUrl) {
      mediaHtml = `
        <div class="vs-media-wrap vs-dbl-zone"${shapeAttrStr} data-dbl-like="${esc(p.id)}">
          <img class="vs-post-img" src="${esc(p.mediaUrl)}" alt="" loading="lazy"${focalStyleStr} data-zoom-img="${esc(p.mediaUrl)}">
        </div>`;
    } else if (p.mediaType === "video" && p.mediaUrl) {
      const vSec = Math.min(180, Number(p.videoSec || 60) || 60);
      const durClock = fmtDurClock(vSec);
      const cap = locText(p.reelCaption) || (isHi ? "रील" : "Reel");
      const extEmb = p.embedUrl && p.embedUrl.includes("youtube.com/embed") ? p.embedUrl : parseExternalReelEmbed(p.mediaUrl);
      if (String(p.mediaUrl).startsWith("canvas_reel://")) {
        const rKind = p.mediaUrl.replace("canvas_reel://", "");
        mediaHtml = `
          <div class="vs-media-wrap is-reel-frame vs-dbl-zone"${shapeAttrStr} data-dbl-like="${esc(p.id)}">
            <div class="vs-reel-box">
              <canvas width="540" height="675" data-reel="${esc(rKind)}" data-sec="${vSec}"></canvas>
              <div class="vs-reel-top">
                <span class="vs-reel-pill">🎬 REEL • ${durClock}</span>
                <span class="vs-reel-timer">0:00</span>
              </div>
              <div class="vs-reel-cap">${esc(cap)}</div>
              <div class="vs-reel-ctrls"><button type="button" class="vs-reel-cbtn" data-open-in-reels="${esc(p.id)}" title="Open 9:16 Full Reel">${ic("expand", 14)}</button><button type="button" class="vs-reel-cbtn" data-reel-toggle>${ic("pause", 14)}</button></div>
              <div class="vs-reel-prog"><div class="vs-reel-prog-fill"></div></div>
            </div>
          </div>`;
      } else if (extEmb) {
        const isShorts = p.mediaShape === "reel916" || (!p.mediaShape && /shorts/i.test(String(p.mediaUrl || p.embedUrl || "")));
        mediaHtml = `
          <div class="vs-media-wrap ${isShorts ? "is-reel-frame" : "is-wide-embed"}"${shapeAttrStr}>
            <div class="vs-reel-box">
              <iframe src="${esc(extEmb)}" allow="autoplay; encrypted-media" allowfullscreen></iframe>
            </div>
          </div>`;
      } else {
        mediaHtml = `
          <div class="vs-media-wrap is-reel-frame vs-dbl-zone"${shapeAttrStr} data-dbl-like="${esc(p.id)}">
            <div class="vs-reel-box">
              <video src="${esc(p.mediaUrl)}" data-vs-vid="1" data-max-sec="${vSec}" data-embed-fallback="${esc(p.embedUrl || "")}"${focalStyleStr} muted loop autoplay playsinline></video>
              <div class="vs-reel-top">
                <span class="vs-reel-pill">🎬 REEL • ${durClock}</span>
                <span class="vs-reel-timer">0:00</span>
              </div>
              <div class="vs-reel-ctrls">
                <button type="button" class="vs-reel-cbtn" data-open-in-reels="${esc(p.id)}" title="Open 9:16 Full Reel">${ic("expand", 14)}</button>
                <button type="button" class="vs-reel-cbtn" data-vid-mute>${ic("volumeOff", 14)}</button>
                <button type="button" class="vs-reel-cbtn" data-vid-play>${ic("pause", 14)}</button>
              </div>
              <div class="vs-reel-prog"><div class="vs-reel-prog-fill"></div></div>
            </div>
          </div>`;
      }
    }

    let musicStripHtml = "";
    if (p.musicTrack && (p.musicTrack.id || p.musicTrack.title)) {
      const isPlayingThis = Boolean(window.fpMusicStudio && window.fpMusicStudio.isPlayingTrack && window.fpMusicStudio.isPlayingTrack(p.musicTrack.id, p.id));
      const pillMarkup = `
        <div class="vs-song-card title-only ${mediaHtml ? "is-media-embedded" : ""} ${isPlayingThis ? "playing" : ""}" data-play-post-track="${esc(p.id)}" title="${isHi ? "सुनने के लिए टैप करें" : "Tap to play / pause"}">
          <span class="vs-song-ic">${isPlayingThis ? '<span class="vs-eq-bars"><i></i><i></i><i></i></span>' : "🎵"}</span>
          <span class="vs-song-only-title">${esc(p.musicTrack.title)}</span>
          <span class="vs-song-mini-state">${isPlayingThis ? "⏸" : "▶"}</span>
        </div>`;
      if (mediaHtml) {
        const lastDiv = mediaHtml.lastIndexOf("</div>");
        if (lastDiv !== -1) {
          mediaHtml = mediaHtml.slice(0, lastDiv) + pillMarkup + mediaHtml.slice(lastDiv);
        } else {
          musicStripHtml = pillMarkup;
        }
      } else {
        musicStripHtml = pillMarkup;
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
            ${hasVoted ? `<span class="vs-poll-opct">${pct}%</span>` : ""}
          </button>`;
      }).join("");

      pollHtml = `
        <div class="vs-poll-box clean-poll">
          <div class="vs-poll-q">${esc(locText(p.poll.q))}</div>
          ${optsHtml}
          <div class="vs-poll-foot">${p.poll.opts.reduce((s, o) => s + Number(o.votes || 0), 0)} ${isHi ? "वोट • टैप कर चुनें" : "votes • Tap to vote"}</div>
          ${hasVoted && p.poll.note ? `<div class="vs-poll-note">${esc(locText(p.poll.note))}</div>` : ""}
        </div>`;
    }

    let quoteHtml = "";
    if (p.quote && p.quote.authorName) {
      const qh = p.quote.username ? ` (@${p.quote.username})` : "";
      quoteHtml = `<div class="vs-quote-card"><div style="font-size:.71rem;font-weight:850;color:#1e3a8a;margin-bottom:2px">${esc(p.quote.authorName)}${esc(qh)}</div><div style="font-size:.75rem;color:#334155">${esc(p.quote.text)}</div></div>`;
    }

    const cmts = (p.comments || []).slice().sort((a, b) => (Boolean(b.isSolution) - Boolean(a.isSolution)));
    const cmtTotal = Math.max(Number(p.commentsCount || 0), cmts.length);
    const topCmt = cmts[0] || null;

    const engageTriggerStripHtml = topCmt ? `
      <div class="vs-one-reply" data-open-engage="${esc(p.id)}">
        <div class="vs-or-txt">
          ${topCmt.isSolution ? `<span class="vs-sol-pill">✓</span>` : ""}
          <b>@${esc(normalizeHandle(topCmt.username, topCmt.authorName, topCmt.uid))}</b>
          <span>${esc(locText(topCmt.text))}</span>
        </div>
        ${cmtTotal > 1 ? `<span class="vs-or-more">+${cmtTotal - 1}</span>` : ""}
      </div>` : "";

    const isQuestionPost = p.intent === "advice" || /\?$/.test(String(rawBodyStr || "").trim());
    const hasSolvedReply = cmts.some(c => c && c.isSolution);
    const qaTagHtml = hasSolvedReply
      ? `<span class="vs-v57-status solved">✓ ${isHi ? "हल मिला" : "Solved"}</span>`
      : (isQuestionPost ? `<span class="vs-v57-status ask">${isHi ? "सवाल" : "Q&A"}</span>` : "");

    const headerAndBodyHtml = `
      ${ribbonHtml}
      <div class="vs-card-hdr clean-hdr v57-hdr">
        <div class="vs-author-box">
          <div class="vs-av-ring role-${esc(p.role)}" data-open-uid="${esc(p.uid)}">
            <img class="vs-av-img" src="${esc(authorAvatarSrc)}" alt="">
            <span class="vs-presence-dot"></span>
          </div>
          <div class="vs-v57-meta-stack">
            <div class="vs-clean-name-row">
              <span class="vs-author-name full-fit" data-open-uid="${esc(p.uid)}">${esc(p.authorName)}</span>
              ${p.verified ? '<span class="vs-ver-tick" title="Verified">✓</span>' : ""}
              ${p.globalPinned ? `<span class="vs-pin-mini" title="Featured">📌</span>` : ""}
              ${qaTagHtml}
            </div>
            <div class="vs-author-sub clean-sub">
              <span class="vs-handle-plain" data-open-uid="${esc(p.uid)}">@${esc(handle)}</span>
              <span>·</span>
              <span class="vs-role-subtle vs-v57-role-inline">${esc(isHi ? rm.hi : rm.en)}</span>
              <span>·</span>
              <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc((p.location || "India").split(",")[0])}</span>
              <span>·</span>
              <span style="flex-shrink:0">${esc(fmtPostRelTime(p.createdAt, isHi))}</span>
              ${inlineCropHtml}
            </div>
          </div>
        </div>
        <div class="vs-hdr-right">
          ${!isMe
            ? `<button type="button" class="vs-follow-clean ${isFollowing ? "is-following" : ""}" data-follow-uid="${esc(p.uid)}">${isFollowing ? (isHi ? "✓ जुड़े" : "Following") : ("+ " + (isHi ? "जुड़ें" : "Follow"))}</button>`
            : ""}
          <button type="button" class="vs-dots-btn" data-menu-btn="${esc(p.id)}" aria-label="Options">${ic("more", 16)}</button>
          <div class="vs-menu-pop ${openMenuId === p.id ? "open" : ""}" data-menu-box="${esc(p.id)}">
            <button type="button" class="vs-menu-item" data-act-pin="${esc(p.id)}">${ic(pinned ? "pinFill" : "pin", 14)} <span>${pinned ? (isHi ? "सेव से हटाएं" : "Unsave Post") : (isHi ? "पोस्ट सेव करें" : "Save Post")}</span></button>
            ${isMe ? `
              <button type="button" class="vs-menu-item" data-edit-post="${esc(p.id)}">${ic("edit", 14)} <span>${isHi ? "संपादित करें" : "Edit Post"}</span></button>
              <button type="button" class="vs-menu-item danger" data-del-post="${esc(p.id)}">${ic("trash", 14)} <span>${isHi ? "पोस्ट हटाएं" : "Delete Post"}</span></button>
            ` : `
              <button type="button" class="vs-menu-item" data-dm-uid="${esc(p.uid)}">${ic("mail", 14)} <span>${isHi ? "निजी संदेश" : "Direct Message"}</span></button>
              <button type="button" class="vs-menu-item" data-open-uid="${esc(p.uid)}">${ic("users", 14)} <span>@${esc(handle)}</span></button>
            `}
            <button type="button" class="vs-menu-item" data-copy-post="${esc(p.id)}">${ic("copy", 14)} <span>${isHi ? "टेक्स्ट कॉपी" : "Copy Text"}</span></button>
            ${!isMe ? `<button type="button" class="vs-menu-item danger" data-report-post="${esc(p.id)}">${ic("flag", 14)} <span>${isHi ? "रिपोर्ट" : "Report"}</span></button>` : ""}
          </div>
        </div>
      </div>

      ${bodyHtml}
      ${mediaHtml}
      ${musicStripHtml}
      ${pollHtml}
      ${quoteHtml}
    `;

    /* Streamlined Single-Row Action Bar + 1-Tap Regional Translate (Zero Double-Box Bulk!) */
    const footerHtml = `
      <div class="vs-sleek-foot">
        ${engageTriggerStripHtml}
        <div class="vs-sleek-bar">
          <div class="vs-sb-left">
            <button type="button" class="vs-sbtn ${liked ? "liked" : ""}" data-act-like="${esc(p.id)}" title="Helpful">
              ${ic(liked ? "heartFill" : "heart", 16)} <span>${fmtCount(p.likes)}</span>
            </button>
            <button type="button" class="vs-sbtn qreact ${engaged.reacts && engaged.reacts[p.id + '::crop'] ? 'on' : ''}" data-quick-emo="${esc(p.id)}::crop" title="${isHi ? 'शानदार फ़सल अनुभव' : 'Helpful Field Tip'}">
              🌾 <span>${Number((p.reactions && p.reactions.crop) || 0) + (engaged.reacts && engaged.reacts[p.id + '::crop'] ? 1 : 0) || ""}</span>
            </button>
            <button type="button" class="vs-sbtn discuss" data-open-engage="${esc(p.id)}" title="Replies & Reactions">
              ${ic("comment", 16)} <span>${cmtTotal > 0 ? cmtTotal : (isHi ? "जवाब" : "Reply")}</span>
            </button>
            <button type="button" class="vs-sbtn ${reposted ? "reposted" : ""}" data-act-repost="${esc(p.id)}" title="Repost">
              ${ic("repost", 16)} ${p.reposts > 0 ? `<span>${fmtCount(p.reposts)}</span>` : ""}
            </button>
            ${!isMe ? `<button type="button" class="vs-sbtn dm" data-dm-uid="${esc(p.uid)}" title="Direct Message">${ic("mail", 15)}</button>` : ""}
          </div>
          <div class="vs-sb-right">
            ${rawBodyStr ? `<button type="button" class="vs-sbtn trans ${showingTr ? "on" : ""}" data-translate-post="${esc(p.id)}" title="Translate Post">${ic("translate", 14)} <span>${showingTr ? (isHi ? "मूल" : "Orig") : (isHi ? "अनुवाद" : "Translate")}</span></button>` : ""}
            <button type="button" class="vs-sbtn" data-act-share="${esc(p.id)}" title="Share">${ic("share", 15)}</button>
          </div>
        </div>
      </div>
    `;

    if (isDeckMode) {
      return `
        <article class="vs-card clean-card vs-3d-front" data-post-id="${esc(p.id)}">
          <div class="vs-3d-shine"></div>
          <div class="vs-3d-stamp"></div>
          <div class="vs-deck-body-scroll">${headerAndBodyHtml}</div>
          ${footerHtml}
        </article>`;
    }
    return `<article class="vs-card clean-card" data-post-id="${esc(p.id)}">${headerAndBodyHtml}${footerHtml}</article>`;
  }

  function buildTopCompactHubHtml(isHi) {
    if (activeFilter !== "all" || filterMemberUid) return "";
    const myAv = (profile && profile.avatar && profile.avatar !== "./icon-192.png")
      ? profile.avatar
      : ((profile && profile.avatar) || PRESET_AVATARS[0]);
    const myRole = (profile && profile.role) || "farmer";
    const myH = (profile && profile.name) ? ("@" + normalizeHandle(profile.username, profile.name, profile.uid)) : (isHi ? "@प्रोफ़ाइल बनाएं" : "Claim @handle");

    const curDistRaw = (document.getElementById("dist")?.value || "Jaipur").split(",")[0].trim() || "Jaipur";
    let activeCropLabel = isHi ? "🌾 फ़सल" : "🌾 Crop";
    if (typeof CROPS !== "undefined" && typeof cropId !== "undefined") {
      const cr = CROPS.find(c => c.id === cropId);
      if (cr) activeCropLabel = `${cr.icon} ${cr.name[isHi ? "hi" : "en"]}`;
    }

    const validPosts = posts.filter(p => p && !blockedUids.includes(p.uid));
    const myPostsCnt = (profile && profile.name) ? validPosts.filter(isPostByMe_).length : 0;
    const folPostsCnt = validPosts.filter(isPostByFollowed_).length;

    const subChips = [
      { id: "all",       lbl: isHi ? "सभी पोस्ट" : "All Posts" },
      { id: "following", lbl: (isHi ? "जुड़े साथी" : "Following") + (folPostsCnt > 0 ? ` (${folPostsCnt})` : "") },
      { id: "nearby",    lbl: `📍 ${curDistRaw}` },
      { id: "mine",      lbl: (isHi ? "मेरी पोस्ट" : "My Posts") + (myPostsCnt > 0 ? ` (${myPostsCnt})` : "") },
      { id: "qa",        lbl: isHi ? "सवाल-जवाब" : "Q&A" },
      { id: "mycrop",    lbl: activeCropLabel }
    ];

    const sortLbl = streamSortMode === "top"
      ? (isHi ? "🔥 टॉप" : "🔥 Top")
      : (isHi ? "नवीनतम ▾" : "Latest ▾");

    return `
      <div class="vs-top-stream-bar v57-stream-bar">
        <section class="vs-slim-comp clean-comp v57-comp">
          <div class="vs-av-ring sm role-${esc(myRole)}" id="vsSlimAvBtn" title="${esc(myH)}">
            <img class="vs-av-img" src="${esc(myAv)}" alt="">
          </div>
          <button type="button" class="vs-slim-trigger" id="vsQuickTextTrigger">
            ${isHi ? "फ़सल टिप, फ़ोटो या सवाल साझा करें..." : "Share a crop tip, photo, or question..."}
          </button>
          <div class="vs-v57-comp-actions">
            <button type="button" class="vs-v57-cbtn" id="vsQuickPhotoBtn" title="${isHi ? "फ़ोटो या रील जोड़ें" : "Add Photo or Reel"}">
              ${ic("camera", 16)}
            </button>
            <button type="button" class="vs-v57-cbtn ask" id="vsQuickAskBtn" title="${isHi ? "फ़सल सवाल पूछें" : "Ask Field Question"}">
              <span>${isHi ? "सवाल" : "Ask"}</span>
            </button>
            <button type="button" class="vs-comp-pill-cta" id="vsQuickPostCta">
              ${ic("plus", 14)} <span>${isHi ? "पोस्ट" : "Post"}</span>
            </button>
          </div>
        </section>
        <div class="vs-subfilter-strip v57-filter-bar" data-no-3dswipe="1">
          ${streamHashtag ? `<button type="button" class="vs-sf-chip v57-hash-chip on" id="vsClearHashtagBtn">${esc(streamHashtag)} ✕</button>` : ""}
          ${subChips.map(sc => `<button type="button" class="vs-sf-chip ${(!streamHashtag && streamSubFilter === sc.id) ? "on" : ""}" data-vs-sf="${sc.id}">${esc(sc.lbl)}</button>`).join("")}
          <button type="button" class="vs-sf-chip v57-sort-chip ${streamSortMode === "top" ? "is-top" : ""}" id="vsSortModeBtn">${esc(sortLbl)}</button>
        </div>
      </div>`;
  }

  function buildSmartEmptyFilterStateHtml_(isHi) {
    const curDistRaw = (document.getElementById("dist")?.value || "Jaipur").split(",")[0].trim() || "Jaipur";
    if (streamHashtag) {
      return `
        <div class="vs-card clean-card v57-empty-card">
          <div class="v57-empty-ico">#</div>
          <strong>${isHi ? `${esc(streamHashtag)} पर अभी कोई पोस्ट नहीं मिली` : `No posts tagged ${esc(streamHashtag)} yet`}</strong>
          <p>${isHi ? "इस विषय पर पहली पोस्ट साझा करें या सभी पोस्ट देखें।" : "Start the conversation with this tag or return to all posts."}</p>
          <div class="v57-empty-btns">
            <button type="button" class="v57-ebtn" data-v57-reset="all">${isHi ? "सभी पोस्ट देखें" : "Show All Posts"}</button>
          </div>
        </div>`;
    }
    if (streamSubFilter === "following") {
      return `
        <div class="vs-card clean-card v57-empty-card">
          <div class="v57-empty-ico">${ic("users", 22)}</div>
          <strong>${isHi ? "जुड़े हुए साथियों की फ़ीड खाली है" : "Your Following Feed is Empty"}</strong>
          <p>${isHi ? "कृषि विशेषज्ञों व प्रगतिशील किसानों को '+ जुड़ें (Follow)' करें ताकि उनकी पोस्ट यहां दिखें।" : "Follow agronomists and fellow farmers so their latest field updates and trials appear here."}</p>
          <div class="v57-empty-btns">
            <button type="button" class="v57-ebtn pri" data-v57-go-peers="1">${isHi ? "साथी खोजें →" : "Discover Peers →"}</button>
            <button type="button" class="v57-ebtn" data-v57-reset="all">${isHi ? "सभी पोस्ट" : "All Posts"}</button>
          </div>
        </div>`;
    }
    if (streamSubFilter === "mine") {
      return `
        <div class="vs-card clean-card v57-empty-card">
          <div class="v57-empty-ico">${ic("edit", 22)}</div>
          <strong>${isHi ? "आपने अभी कोई पोस्ट साझा नहीं की है" : "You haven't published a post yet"}</strong>
          <p>${isHi ? "अपना पहला खेत अनुभव, फ़ोटो या फ़सल सवाल साझा करें।" : "Share your first crop observation, field photo, Reel, or agronomy question."}</p>
          <div class="v57-empty-btns">
            <button type="button" class="v57-ebtn pri" data-v57-compose="text">+ ${isHi ? "पहली पोस्ट लिखें" : "Create First Post"}</button>
            <button type="button" class="v57-ebtn" data-v57-reset="all">${isHi ? "सभी पोस्ट" : "All Posts"}</button>
          </div>
        </div>`;
    }
    if (streamSubFilter === "nearby") {
      return `
        <div class="vs-card clean-card v57-empty-card">
          <div class="v57-empty-ico">📍</div>
          <strong>${isHi ? `${esc(curDistRaw)} क्षेत्र से अभी कोई पोस्ट नहीं है` : `No posts from ${esc(curDistRaw)} yet`}</strong>
          <p>${isHi ? `${esc(curDistRaw)} के किसानों के लिए पहली फ़सल या मंडी अपडेट साझा करें!` : `Be the first to share a local crop or mandi update for ${esc(curDistRaw)}!`}</p>
          <div class="v57-empty-btns">
            <button type="button" class="v57-ebtn pri" data-v57-compose="text">+ ${isHi ? "क्षेत्रीय अपडेट लिखें" : "Post Local Update"}</button>
            <button type="button" class="v57-ebtn" data-v57-reset="all">${isHi ? "सभी पोस्ट देखें" : "Show All Posts"}</button>
          </div>
        </div>`;
    }
    return `
      <div class="vs-card clean-card v57-empty-card">
        <div class="v57-empty-ico">${ic("sparkles", 22)}</div>
        <strong>${isHi ? "इस फ़िल्टर में अभी कोई पोस्ट नहीं है" : "No matching posts right now"}</strong>
        <p>${isHi ? "नया सवाल पूछें या सभी समुदाय पोस्ट देखें।" : "Ask a question on this topic or switch back to the full Community stream."}</p>
        <div class="v57-empty-btns">
          <button type="button" class="v57-ebtn pri" data-v57-compose="advice">${isHi ? "सवाल पूछें" : "Ask a Question"}</button>
          <button type="button" class="v57-ebtn" data-v57-reset="all">${isHi ? "सभी पोस्ट" : "All Posts"}</button>
        </div>
      </div>`;
  }

  /* ---------------- Searchable Peer Directory Renderer ---------------- */
  function renderPeersDirectoryOnly() {
    const listHost = document.getElementById("vsPeersResultsHost");
    if (!listHost) return;
    const isHi = getLang() === "hi";
    const matched = searchPeersLocal(peerSearchQuery, peerRoleFilter);
    const myDist = (document.getElementById("dist")?.value || "Jaipur").toLowerCase();

    if (!matched.length) {
      listHost.innerHTML = `<div class="vs-card" style="padding:26px;text-align:center;color:var(--mut);font-size:.82rem">
        ${isHi ? "कोई सदस्य नहीं मिला — दूसरा @username, नाम या शहर खोजें।" : "No matching members — try another @username, name, role, or crop."}
      </div>`;
      return;
    }

    listHost.innerHTML = matched.map(m => {
      const isMe = Boolean(profile && profile.uid === m.uid);
      const rm = roleMeta(m.role);
      const handle = normalizeHandle(m.username, m.name, m.uid);
      const karma = computeMemberKarma(m.uid);
      const isFol = Boolean(engaged.followed[m.uid]);
      const sameDist = String(m.location || "").toLowerCase().includes(myDist);
      const cTags = String(m.crops || "")
        .split(",").map(x => x.trim()).filter(Boolean).slice(0, 3)
        .map(c => `<span class="vs-pcrop-tag">🌱 ${esc(c)}</span>`).join("");

      return `
        <article class="vs-modern-pcard">
          <div class="vs-mpc-top" data-open-uid="${esc(m.uid)}">
            <div class="vs-av-ring lg role-${esc(m.role)}">
              <img class="vs-av-img" src="${esc(m.avatar || PRESET_AVATARS[0])}" alt="">
              <span class="vs-presence-dot"></span>
            </div>
            <div style="min-width:0;flex:1">
              <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap">
                <strong style="font-size:.9rem;color:#0f172a">${esc(m.name)}</strong>
                ${m.verified ? '<span class="vs-ver-tick">✓</span>' : ""}
                ${isMe ? `<span style="background:#2563eb;color:#fff;font-size:.6rem;font-weight:900;padding:1.5px 7px;border-radius:99px">${isHi ? "आप (Logged In)" : "YOU"}</span>` : ""}
                <span class="vs-role-chip role-${esc(m.role)}">${rm.icon} ${isHi ? rm.hi : rm.en}</span>
              </div>
              <div style="display:flex;align-items:center;gap:6px;margin-top:2px;flex-wrap:wrap">
                <span class="vs-handle-tag">@${esc(handle)}</span>
                <span style="font-size:.67rem;color:#64748b">📍 ${esc(m.location || "India")}</span>
                ${sameDist && !isMe ? `<span style="font-size:.62rem;background:#dcfce7;color:#166534;padding:1px 6px;border-radius:99px;font-weight:800">${isHi ? "नज़दीक" : "Nearby"}</span>` : ""}
              </div>
              <div style="font-size:.73rem;color:#334155;margin-top:3px;font-weight:600">${esc(m.position || "")}</div>
            </div>
          </div>
          ${cTags ? `<div class="vs-peer-crops" style="margin-top:7px">${cTags}</div>` : ""}
          <div class="vs-mpc-acts">
            ${isMe
              ? `<button type="button" class="vs-mpc-btn" id="vsPeerEditSelfBtn">${ic("edit", 14)} <span>${isHi ? "प्रोफ़ाइल बदलें" : "Edit @Profile"}</span></button>
                 <button type="button" class="vs-mpc-btn pri" data-share-idcard="${esc(m.uid)}">${ic("share", 14)} <span>${isHi ? "प्रोफ़ाइल शेयर" : "Share @Profile"}</span></button>`
              : `<button type="button" class="vs-mpc-btn pri" data-dm-uid="${esc(m.uid)}">${ic("mail", 14)} <span>${isHi ? "संदेश भेजें" : "Message"}</span></button>
                 <button type="button" class="vs-mpc-btn ${isFol ? "on" : ""}" data-follow-uid="${esc(m.uid)}">${ic(isFol ? "check" : "plus", 14)} <span>${isFol ? (isHi ? "जुड़े" : "Following") : (isHi ? "जुड़ें" : "Follow")}</span></button>
                 <button type="button" class="vs-mpc-btn" data-wave-peer="${esc(m.uid)}" title="Wave">👋</button>`}
          </div>
        </article>`;
    }).join("");

    document.getElementById("vsPeerEditSelfBtn")?.addEventListener("click", openIdentityModal);
    listHost.querySelectorAll("[data-open-uid]").forEach(el => el.addEventListener("click", () => openMemberCard(el.getAttribute("data-open-uid"))));
    listHost.querySelectorAll("[data-follow-uid]").forEach(b => b.addEventListener("click", () => toggleFollowMember(b.getAttribute("data-follow-uid"))));
    listHost.querySelectorAll("[data-wave-peer]").forEach(b => b.addEventListener("click", () => {
      const target = matched.find(x => x.uid === b.getAttribute("data-wave-peer"));
      if (target && typeof window.sendRealtimePeerWave === "function") window.sendRealtimePeerWave(target);
    }));
    listHost.querySelectorAll("[data-dm-uid]").forEach(b => b.addEventListener("click", () => {
      const target = matched.find(x => x.uid === b.getAttribute("data-dm-uid"));
      if (target && typeof window.fpOpenDirectChatWith === "function") window.fpOpenDirectChatWith(target);
    }));
    listHost.querySelectorAll("[data-share-idcard]").forEach(b => b.addEventListener("click", () => {
      const target = matched.find(x => x.uid === b.getAttribute("data-share-idcard"));
      if (target && typeof window.shareMemberIdentityCard === "function") window.shareMemberIdentityCard(target, computeMemberKarma(target.uid));
    }));
  }

  /* ---------------- Main Renderer (Feed, 3D Cards, Reels, Searchable Peers & Inbox) ---------------- */
  function renderFeed() {
    const stage = document.getElementById("vadSambadStage");
    if (!stage) return;
    stopAllCanvasAndVideos();
    if (window.fpCommunityReels && window.fpCommunityReels.stop) window.fpCommunityReels.stop();
    const isHi = getLang() === "hi";

    syncStageDeckClass();
    stage.classList.toggle("reels-mode", activeFilter === "videos" && Boolean(window.fpCommunityReels));

    /* 1. MODE REELS */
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
        switchFilter: fId => { activeFilter = fId; syncStageDeckClass(); renderFilterRail(); renderFeed(); },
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

    /* 2. MODE MESSAGES (1-on-1 Direct Inbox with Live Search) */
    if (activeFilter === "inbox") {
      if (typeof window.fpRenderInlineInbox === "function") {
        window.fpRenderInlineInbox(stage, isHi);
        return;
      }
    }

    /* 3. MODE PEERS (Searchable @username & Role Directory) */
    if (activeFilter === "peers") {
      const rolePills = [{ id: "all", en: "All", hi: "सभी" }].concat(ROLES.map(r => ({ id: r.id, en: `${r.icon} ${r.en}`, hi: `${r.icon} ${r.hi}` })));
      const myLabel = (profile && profile.name)
        ? `@${normalizeHandle(profile.username, profile.name, profile.uid)}`
        : (isHi ? "+ मेरी @प्रोफ़ाइल" : "+ Claim @Profile");

      stage.innerHTML = `
        <div class="vs-feed-col">
          <div class="vs-peer-search-box" data-no-3dswipe="1">
            <div class="vs-ps-top">
              <div class="vs-ps-inp-wrap">
                <span>🔍</span>
                <input type="search" id="vsPeerSearchInp" value="${esc(peerSearchQuery)}" placeholder="${isHi ? "@username, नाम, शहर या फ़सल खोजें..." : "Search @username, name, city, or crop..."}">
              </div>
              <button type="button" class="vs-ps-me-btn" id="vsPeersSetMyIdBtn">${esc(myLabel)}</button>
            </div>
            <div class="vs-ps-roles" id="vsPeerRoleChips">
              ${rolePills.map(rp => `<button type="button" class="vs-ps-rchip ${peerRoleFilter === rp.id ? "on" : ""}" data-prf="${rp.id}">${esc(isHi ? rp.hi : rp.en)}</button>`).join("")}
            </div>
          </div>
          <div class="vs-peers-grid" id="vsPeersResultsHost"></div>
        </div>
      `;

      renderPeersDirectoryOnly();
      triggerRemoteUserSearchQuiet(peerSearchQuery.trim());

      document.getElementById("vsPeersSetMyIdBtn")?.addEventListener("click", () => {
        if (profile && profile.name) openMemberCard(profile.uid);
        else openIdentityModal();
      });

      const psInp = document.getElementById("vsPeerSearchInp");
      psInp?.addEventListener("input", e => {
        peerSearchQuery = e.target.value;
        renderPeersDirectoryOnly();
        clearTimeout(remoteSearchTimer);
        const qClean = peerSearchQuery.trim();
        remoteSearchTimer = setTimeout(() => triggerRemoteUserSearchQuiet(qClean), 260);
      });

      stage.querySelectorAll("[data-prf]").forEach(btn => {
        btn.addEventListener("click", () => {
          peerRoleFilter = btn.getAttribute("data-prf");
          stage.querySelectorAll("[data-prf]").forEach(x => x.classList.toggle("on", x === btn));
          renderPeersDirectoryOnly();
        });
      });
      return;
    }

    const list = getVisiblePosts();

    /* 4. MODE 3D CARDS: LAYERED PHYSICAL 3D STACK (Left↔Right & Up↕Down 3D Flip!) */
    if (activeFilter === "deck3d") {
      if (deckIdx >= list.length) deckIdx = 0;
      if (!list.length) {
        stage.innerHTML = `<div class="vs-card" style="padding:26px;text-align:center;color:var(--mut);font-size:.84rem;margin:auto">${isHi ? "अभी कोई कार्ड नहीं है।" : "No cards in deck yet."}</div>`;
        return;
      }
      const curPost = list[deckIdx];
      const next1 = list[(deckIdx + 1) % list.length];
      const next2 = list[(deckIdx + 2) % list.length];
      const segsHtml = list.slice(0, 18).map((_, i) =>
        `<span class="vs-deck-seg ${i < deckIdx ? "done" : (i === deckIdx ? "cur" : "")}" data-dseg="${i}"></span>`
      ).join("");

      const backStackHtml = list.length > 1 ? `
        ${list.length > 2 ? `
        <div class="vs-3d-back vs-3d-back-2" aria-hidden="true">
          <div class="vs-3d-peek-hdr">
            <img src="${esc(next2.authorAvatar || PRESET_AVATARS[0])}" alt="">
            <span>${esc(next2.authorName)}</span>
          </div>
        </div>` : ""}
        <div class="vs-3d-back vs-3d-back-1" aria-hidden="true">
          <div class="vs-3d-peek-hdr">
            <img src="${esc(next1.authorAvatar || PRESET_AVATARS[0])}" alt="">
            <span>${esc(next1.authorName)} • @${esc(normalizeHandle(next1.username, next1.authorName, next1.uid))}</span>
          </div>
        </div>
      ` : "";

      stage.innerHTML = `
        <div class="vs-deck-shell clean-deck">
          <div class="vs-deck-top">
            <button type="button" class="vs-3d-orb" id="vs3DPrevOrb" title="Previous Card">${ic("arrowLeft", 15)}</button>
            <div class="vs-deck-prog">${segsHtml}</div>
            <span class="vs-deck-idx-pill">${deckIdx + 1} / ${list.length}</span>
            <button type="button" class="vs-3d-orb" id="vs3DNextOrb" title="Next Card">${ic("arrowRight", 15)}</button>
          </div>
          <div class="vs-deck-card-slot vs-3d-stack-stage">
            ${backStackHtml}
            ${buildPostCardHtml(curPost, isHi, true)}
          </div>
        </div>
      `;

      document.getElementById("vs3DPrevOrb")?.addEventListener("click", () => stepDeckCard(-1, "x"));
      document.getElementById("vs3DNextOrb")?.addEventListener("click", () => stepDeckCard(1, "x"));
      stage.querySelectorAll("[data-dseg]").forEach(seg => {
        seg.addEventListener("click", () => { deckIdx = Number(seg.getAttribute("data-dseg")); renderFeed(); });
      });
      bindCardInteractions(stage, isHi);
      mountInteractive10sReels(stage);
      observePostImpressions(stage);
      return;
    }

    /* 5. MODE FEED: CLEAN STREAM */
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
        ${cardsHtml || buildSmartEmptyFilterStateHtml_(isHi)}
      </div>
    `;

    document.getElementById("vsSlimAvBtn")?.addEventListener("click", () => {
      if (profile && profile.name) openMemberCard(profile.uid);
      else openIdentityModal();
    });
    stage.querySelectorAll("[data-vs-sf]").forEach(chip => {
      chip.addEventListener("click", () => {
        const picked = chip.getAttribute("data-vs-sf") || "all";
        if (picked === "mine" && (!profile || !profile.name)) {
          openIdentityModal();
          return;
        }
        streamHashtag = "";
        streamSubFilter = (picked !== "all" && streamSubFilter === picked) ? "all" : picked;
        renderFeed();
      });
    });
    document.getElementById("vsSortModeBtn")?.addEventListener("click", () => {
      streamSortMode = (streamSortMode === "latest") ? "top" : "latest";
      renderFeed();
    });
    document.getElementById("vsClearHashtagBtn")?.addEventListener("click", () => {
      streamHashtag = "";
      renderFeed();
    });
    document.getElementById("vsQuickTextTrigger")?.addEventListener("click", () => openComposeModal("text"));
    document.getElementById("vsQuickPostCta")?.addEventListener("click", () => openComposeModal("text"));
    document.getElementById("vsQuickPhotoBtn")?.addEventListener("click", () => {
      openComposeModal("text");
      setTimeout(() => document.getElementById("vsPicInp")?.click(), 140);
    });
    document.getElementById("vsQuickAskBtn")?.addEventListener("click", () => {
      openComposeModal("text", { intent: "advice", topic: "pest" });
    });
    document.getElementById("vsClearMemFilterBtn")?.addEventListener("click", () => { filterMemberUid = ""; renderFeed(); });

    stage.querySelectorAll("[data-v57-reset]").forEach(b => b.addEventListener("click", () => {
      streamSubFilter = "all";
      streamHashtag = "";
      renderFeed();
    }));
    stage.querySelectorAll("[data-v57-go-peers]").forEach(b => b.addEventListener("click", () => {
      activeFilter = "peers";
      renderFilterRail();
      renderFeed();
    }));
    stage.querySelectorAll("[data-v57-compose]").forEach(b => b.addEventListener("click", () => {
      const m = b.getAttribute("data-v57-compose");
      if (m === "advice") openComposeModal("text", { intent: "advice", topic: "pest" });
      else openComposeModal("text");
    }));

    bindCardInteractions(stage, isHi);
    mountInteractive10sReels(stage);
    observePostImpressions(stage);
    if (window.fpIndicLang && window.fpIndicLang.refreshNow) window.fpIndicLang.refreshNow(20);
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
    stage.querySelectorAll("[data-quick-emo]").forEach(b => b.addEventListener("click", e => {
      e.stopPropagation();
      const raw = b.getAttribute("data-quick-emo") || "";
      const [pid, rKey] = raw.split("::");
      if (!pid || !rKey) return;
      if (!engaged.reacts) engaged.reacts = {};
      engaged.reacts[raw] = !engaged.reacts[raw];
      try { localStorage.setItem(VS_ENGAGE_KEY, JSON.stringify(engaged)); } catch (err) {}
      if (engaged.reacts[raw] && !engaged.liked[pid]) toggleLike(pid, null, true);
      renderFeed();
    }));
    stage.querySelectorAll("[data-act-pin]").forEach(b => b.addEventListener("click", () => togglePin(b.getAttribute("data-act-pin"))));
    stage.querySelectorAll("[data-act-repost]").forEach(b => b.addEventListener("click", () => openRepostPrompt(b.getAttribute("data-act-repost"))));
    stage.querySelectorAll("[data-act-share]").forEach(b => b.addEventListener("click", () => sharePost(b.getAttribute("data-act-share"))));

    stage.querySelectorAll("[data-translate-post]").forEach(btn => {
      btn.addEventListener("click", async e => {
        e.stopPropagation();
        const pid = btn.getAttribute("data-translate-post");
        const p = posts.find(x => x.id === pid);
        if (!p) return;
        if (postTranslations[pid] && postTranslations[pid].active) {
          postTranslations[pid].active = false;
          renderFeed();
          return;
        }
        const origTxt = locText(p.text);
        if (!origTxt) return;
        btn.disabled = true;
        const spanEl = btn.querySelector("span");
        if (spanEl) spanEl.textContent = "...";
        if (window.fpIndicLang && typeof window.fpIndicLang.translateSingleText === "function") {
          const res = await window.fpIndicLang.translateSingleText(origTxt);
          if (res && res.text) {
            postTranslations[pid] = { active: true, text: res.text, langLabel: res.langLabel, rtl: Boolean(res.rtl) };
            renderFeed();
            return;
          }
        }
        btn.disabled = false;
        if (spanEl) spanEl.textContent = isHi ? "अनुवाद" : "Translate";
      });
    });
    stage.querySelectorAll("[data-open-engage]").forEach(el => {
      el.addEventListener("click", e => {
        e.stopPropagation();
        openEngageBox(el.getAttribute("data-open-engage"));
      });
    });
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
    if ((window._fpEntryVertical || "vad") === "vad") {
      const pushHash = /tab=(community|vadsambad)/i.test((window._fpEntryHash || "") + "&" + (window._fpEntrySearch || ""));
      activateVadSambad(pushHash);
    }
  }

  window.fpVadSambad = {
    open: () => activateVadSambad(true),
    hideForOtherTab: () => {
      isVadActive = false;
      hideMentionPicker();
      stopAllCanvasAndVideos(); if (window.fpCommunityReels && window.fpCommunityReels.stop) window.fpCommunityReels.stop();
      flushImpressionsBatch();
      document.getElementById("fpTabVadBtn")?.classList.remove("on");
      const rw = document.getElementById("vadTopicRailWrap"); if (rw) { rw.classList.remove("rail-collapsed"); rw.style.display = "none"; }
      const st = document.getElementById("vadSambadStage");   if (st) { st.classList.remove("reels-mode", "deck-mode"); st.style.display = "none"; }
      const fb = document.getElementById("vadFabCompose");    if (fb) fb.style.display = "none";
    },
    closeComposer: closeComposer,
    closeEngageBox: closeEngageBox,
    openEngageBox: openEngageBox,
    searchPeersLocal: searchPeersLocal,
    refresh: () => syncRemoteFeed(true),
    refreshQuiet: syncRemoteFeedQuiet,
    setViewMode: setViewMode,
    getActiveFilter: () => activeFilter,
    getSubFilter: () => streamSubFilter,
    hasActiveSubFilter: () => Boolean(streamSubFilter !== "all" || streamHashtag || filterMemberUid),
    resetSubFilter: () => {
      if (streamSubFilter === "all" && !streamHashtag && !filterMemberUid) return false;
      streamSubFilter = "all";
      streamHashtag = "";
      filterMemberUid = "";
      if (isVadActive) renderFeed();
      return true;
    },
    filterByHashtag: tag => {
      if (!tag) return;
      if (!isVadActive) activateVadSambad(true);
      activeFilter = "all";
      streamHashtag = (streamHashtag.toLowerCase() === String(tag).toLowerCase()) ? "" : String(tag);
      renderFilterRail();
      renderFeed();
    },
    openComposer: mode => { if (!isVadActive) activateVadSambad(true); setTimeout(() => openComposeModal(mode || 'text'), 40); },
    openFilter: fId => {
      if (fId === 'inbox' && typeof window.fpOpenPeerEngageHub === 'function') {
        window.fpOpenPeerEngageHub({ tab: 'chats' });
        return;
      }
      if (!isVadActive) activateVadSambad(true);
      activeFilter = fId; filterMemberUid = ''; renderFilterRail(); renderFeed();
    },
    getProfile: () => profile,
    getPosts: () => posts,
    getPeers: collectKnownPeers,
    findPeer: findPeerByHandleOrUid,
    normalizeHandle: normalizeHandle,
    openIdentity: openIdentityModal,
    openAccountManager: tab => openIdentityModal(tab || 'manage'),
    openStepUpVerify: reason => openIdentityModal('security', reason),
    isVerified: () => isStage3Verified(profile),
    openMember: openMemberCard,
    filterByMember: uidOrHandle => {
      if (!isVadActive) activateVadSambad(true);
      const peer = findPeerByHandleOrUid(uidOrHandle);
      activeFilter = "all";
      streamSubFilter = "all";
      filterMemberUid = peer ? peer.uid : String(uidOrHandle || "");
      deckIdx = 0;
      renderFilterRail();
      renderFeed();
    },
    setFollowState: (uid, isOn, redraw) => {
      if (!uid) return;
      engaged.followed[uid] = Boolean(isOn);
      saveEngaged();
      if (redraw && isVadActive) {
        if (activeFilter === "peers") renderPeersDirectoryOnly();
        else renderFeed();
      }
    },
    blockMember: uid => {
      if (!uid) return;
      if (!blockedUids.includes(uid)) blockedUids.push(uid);
      try { localStorage.setItem(VS_BLOCKED_KEY, JSON.stringify(blockedUids)); } catch (e) {}
      if (isVadActive) renderFeed();
    },
    openComposerWithPreset: (mode, preset) => {
      if (!isVadActive) activateVadSambad(true);
      setTimeout(() => openComposeModal(mode || "text", preset || {}), 60);
    },
    focusPost: (pid, expandThread) => {
      if (!isVadActive) activateVadSambad(false);
      activeFilter = "all";
      filterMemberUid = "";
      if (expandThread) setTimeout(() => openEngageBox(pid), 260);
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
    adoptProfileSession: function(profObj) {
      if (!profObj || !profObj.name) return null;
      const uid = profObj.uid || getDeviceUid();
      const handle = normalizeHandle(profObj.username || "", profObj.name, uid);
      profile = Object.assign({
        uid: uid,
        username: handle,
        role: "farmer",
        position: "Community Member",
        crops: "",
        location: "India",
        avatar: PRESET_AVATARS[0],
        locked: true,
        prefs: { locked: true, hidePhone: false, allowDm: true }
      }, profObj, { uid: uid, username: handle });
      try {
        localStorage.setItem(VS_PROFILE_KEY, JSON.stringify(profile));
        localStorage.setItem("fp_vs_uid_v17", profile.uid);
      } catch (e) {}
      document.getElementById("vsIdentitySheet")?.classList.remove("open");
      if (typeof window.syncGlobalTopIdentityChip === "function") window.syncGlobalTopIdentityChip();
      updateTabCount();
      renderFilterRail();
      renderFeed();
      return profile;
    },
    previewExternalVideoLink: rawUrl => {
      const u = String(rawUrl || "").trim();
      if (!u) {
        if (compMedia && compMedia.fromLinkInput) {
          compMedia = { type: "none", url: "", thumb: "", base64: "", mime: "", fileName: "", videoSec: 0 };
          renderCompMediaPreview();
        }
        return;
      }
      if (compMedia.type === "none" || compMedia.fromLinkInput) {
        const emb = parseExternalReelEmbed(u);
        if (emb || /\.(mp4|webm|mov)(\?|$)/i.test(u)) {
          compMedia = {
            type: "video", url: u, embedUrl: emb, thumb: "",
            base64: "", mime: "video/mp4", fileName: "", videoSec: 60,
            fromLinkInput: true
          };
          renderCompMediaPreview();
        }
      }
    },
    ingestLivePostWs: (op, incomingPost) => {
      if (!incomingPost || !incomingPost.id || deletedIds.includes(incomingPost.id)) return;
      const cleanP = unpackPostEnvelope(Object.assign({}, incomingPost));
      const idx = posts.findIndex(x => x && x.id === cleanP.id);
      if (idx >= 0) {
        posts[idx] = Object.assign({}, posts[idx], cleanP);
      } else {
        posts.unshift(cleanP);
      }
      saveLocalPosts();
      updateTabCount();
      if (isVadActive) {
        const stg = document.getElementById("vadSambadStage");
        const activeTag = document.activeElement?.tagName || "";
        const busyModal = (activeTag === "INPUT" || activeTag === "TEXTAREA") || Boolean(document.querySelector(".sheet-backdrop.open"));
        if (!busyModal && (!stg || stg.scrollTop < 70)) {
          renderFilterRail();
          renderFeed();
        }
      }
    },
    postGas: postGas
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bootVadSambad);
  else bootVadSambad();
})();
;
