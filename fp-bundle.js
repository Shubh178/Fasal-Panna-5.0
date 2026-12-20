/* =======================================================================
   FASAL PANNA v16.3 — UNIFIED PRODUCTION BUNDLE (CROP + ANALYTICS + 3D NEWS)
   ======================================================================= */

/* =======================================================================
   FASAL PANNA v12 — LIVE WEATHER PHENOMENA, RAINFALL PATTERN & SPRAY ENGINE
   - Open-Meteo 7-Day Forecast + Past 30-Day ERA5 Rainfall (No API Key Needed)
   - Agro-Zone Monthly Normal Rainfall Baseline & Departure Bar Chart
   - Safe-Spray Window Traffic Light (Good / Evening Caution / Hold)
   - Macro Phenomena Detector (Frost, Mawath/WD, Heatwave, Bio-Triggers)
   ======================================================================= */

let wxState = {
  mode: "live",
  loading: false,
  fetchedKey: "",
  updatedAt: "",
  current: { tempC: 22.4, rh: 62, windKmh: 9.5, precipMm: 0, wmo: 1, next6hRainProb: 10 },
  pastWeeksMm: [1.2, 0.5, 2.4, 1.0],
  past30dMm: 5.1,
  normal30dMm: 6.5,
  next7dMm: 1.5,
  days7: [],
  spray: {
    status: "good",
    badgeEn: "🟢 Safe Spray Window",
    badgeHi: "🟢 स्प्रे हेतु अनुकूल",
    shortEn: "🟢 22°C • Spray OK",
    shortHi: "🟢 22°C • स्प्रे सही",
    reasonEn: "",
    reasonHi: ""
  },
  rainfallPattern: { cls: "normal", tagEn: "Normal Moisture", tagHi: "सामान्य नमी", adviceEn: "", adviceHi: "" },
  phenomena: []
};

function wmoIconAndText(code){
  if(code === 0) return { ic:"☀️", en:"Clear Sky", hi:"साफ आसमान" };
  if(code <= 2)  return { ic:"🌤️", en:"Partly Sunny", hi:"हल्के बादल" };
  if(code === 3) return { ic:"☁️", en:"Overcast", hi:"घने बादल" };
  if(code === 45 || code === 48) return { ic:"🌫️", en:"Dense Fog / Dew", hi:"घना कोहरा / ओस" };
  if(code >= 51 && code <= 57)   return { ic:"🌦️", en:"Light Drizzle", hi:"हल्की बूंदाबांदी" };
  if(code >= 61 && code <= 67)   return { ic:"🌧️", en:"Rain Showers", hi:"बारिश" };
  if(code >= 71 && code <= 77)   return { ic:"❄️", en:"Cold / Snow", hi:"शीतलहर" };
  if(code >= 80 && code <= 82)   return { ic:"🌧️", en:"Heavy Showers", hi:"तेज बौछारें" };
  if(code >= 95)                 return { ic:"⛈️", en:"Thunderstorm / Hail Risk", hi:"आंधी-बारिश / ओलावृष्टि" };
  return { ic:"🌤️", en:"Fair Weather", hi:"सामान्य मौसम" };
}

function getZoneNormal30dMm(zoneObj){
  const arr = (zoneObj && Array.isArray(zoneObj.monthlyRainMm) && zoneObj.monthlyRainMm.length === 12)
    ? zoneObj.monthlyRainMm
    : [8, 8, 7, 6, 14, 75, 220, 205, 95, 18, 5, 5];
  const now = new Date();
  const curM = now.getMonth();
  const prevM = (curM + 11) % 12;
  const frac = Math.min(1, now.getDate() / 30);
  return Math.max(2, +(arr[curM] * frac + arr[prevM] * (1 - frac)).toFixed(1));
}

function buildClimatologyFallbackDays(zoneObj){
  const m = new Date().getMonth();
  const isWinter = (m >= 10 || m <= 1);
  const isSummer = (m >= 3 && m <= 5);
  const baseMax = isWinter ? 23 : (isSummer ? 38 : 32);
  const baseMin = isWinter ? 8  : (isSummer ? 24 : 23);
  const normM = (zoneObj && zoneObj.monthlyRainMm) ? zoneObj.monthlyRainMm[m] : 12;
  const dayNamesEn = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
  const dayNamesHi = ["रवि","सोम","मंगल","बुध","गुरु","शुक्र","शनि"];

  const out = [];
  for(let i = 0; i < 7; i++){
    const d = new Date(Date.now() + i * 86400000);
    const dow = d.getDay();
    const rainMm = normM > 120 ? (i % 2 === 0 ? 8.5 : 2.0) : 0;
    const prob = normM > 120 ? (i % 2 === 0 ? 60 : 25) : 10;
    out.push({
      dayEn: i === 0 ? "Today" : dayNamesEn[dow],
      dayHi: i === 0 ? "आज" : dayNamesHi[dow],
      wmo: rainMm > 4 ? 61 : (isWinter && i === 1 ? 45 : 1),
      maxC: Math.round(baseMax + ((i % 3) - 1)),
      minC: Math.round(baseMin + ((i % 2) === 0 ? 0 : 1)),
      rainMm,
      rainProb: prob
    });
  }
  return out;
}

function evaluateWeatherIntelligence(zoneObj, activeCropObj){
  const cur = wxState.current;
  const m = new Date().getMonth();
  const isRabiSeason = (m >= 9 || m <= 3);

  /* 1. Safe-Spray Window Traffic Light */
  if(cur.precipMm > 0.2 || cur.next6hRainProb >= 45 || cur.windKmh >= 20 || cur.wmo >= 95){
    const whyEn = (cur.precipMm > 0.2 || cur.next6hRainProb >= 45)
      ? `Rain probability ${cur.next6hRainProb}% in next 6h — chemical spray may wash off foliage.`
      : `High wind (${cur.windKmh} km/h) — spray drift hazard; wait for calm air (<14 km/h).`;
    const whyHi = (cur.precipMm > 0.2 || cur.next6hRainProb >= 45)
      ? `अगले 6 घंटों में ${cur.next6hRainProb}% बारिश संभावना — दवा धुलने का खतरा, अभी स्प्रे रोकें।`
      : `तेज हवा (${cur.windKmh} किमी/घंटा) — दवा उड़ने का जोखिम; हवा शांत (<14 km/h) होने पर स्प्रे करें।`;
    wxState.spray = {
      status: "hold",
      badgeEn: "🔴 Hold Spray",
      badgeHi: "🔴 स्प्रे रोकें",
      shortEn: `🔴 ${Math.round(cur.tempC)}°C • Hold`,
      shortHi: `🔴 ${Math.round(cur.tempC)}°C • रोकें`,
      reasonEn: whyEn,
      reasonHi: whyHi
    };
  } else if(cur.tempC >= 34.5 || cur.windKmh >= 14 || cur.next6hRainProb >= 25){
    wxState.spray = {
      status: "warn",
      badgeEn: "🟡 Spray After 3:30 PM",
      badgeHi: "🟡 शाम 3:30 बाद स्प्रे",
      shortEn: `🟡 ${Math.round(cur.tempC)}°C • Eve`,
      shortHi: `🟡 ${Math.round(cur.tempC)}°C • शाम`,
      reasonEn: cur.tempC >= 34.5
        ? `High temp (${cur.tempC}°C) — avoid Sulphur/EC midday leaf scorch; spray after 4:00 PM.`
        : `Moderate breeze (${cur.windKmh} km/h) or ${cur.next6hRainProb}% cloud chance — prefer late afternoon spray with sticker.`,
      reasonHi: cur.tempC >= 34.5
        ? `तेज तापमान (${cur.tempC}°C) — दोपहर में सल्फर/EC से पत्ती जल सकती है; शाम 4 बजे बाद स्प्रे करें।`
        : `हल्की तेज हवा (${cur.windKmh} km/h) — शाम 3:30 बाद स्टीकर (चिपको) मिलाकर स्प्रे करें।`
    };
  } else {
    wxState.spray = {
      status: "good",
      badgeEn: "🟢 Safe Spray Window",
      badgeHi: "🟢 स्प्रे हेतु अनुकूल",
      shortEn: `🟢 ${Math.round(cur.tempC)}°C • Spray`,
      shortHi: `🟢 ${Math.round(cur.tempC)}°C • स्प्रे`,
      reasonEn: `Calm wind (${cur.windKmh} km/h), ${cur.tempC}°C & low rain chance (${cur.next6hRainProb}%). In blooming Mustard/Gram/Sunflower, spray after 3:30 PM for honeybees.`,
      reasonHi: `शांत हवा (${cur.windKmh} km/h), ${cur.tempC}°C व कम बारिश संभावना (${cur.next6hRainProb}%)। फूल वाली फसल में शाम 3:30 बाद स्प्रे करें।`
    };
  }

  /* 2. 30-Day Rainfall Pattern vs Zone Normal */
  const norm = Math.max(2, wxState.normal30dMm);
  const act  = wxState.past30dMm;
  const fc7  = wxState.next7dMm;
  const depPct = Math.round(((act - norm) / norm) * 100);

  if(norm < 25){
    if(fc7 >= 8 || act >= 15){
      wxState.rainfallPattern = {
        cls: "surplus",
        depPct,
        tagEn: `⛈️ Mawath / Winter Rain (${act.toFixed(1)}mm + ${fc7.toFixed(1)}mm 7d)`,
        tagHi: `⛈️ मावठ / पश्चिमी विक्षोभ (${act.toFixed(1)}mm + ${fc7.toFixed(1)}mm अनुमान)`,
        adviceEn: "Western Disturbance moisture benefits Rabi Wheat/Mustard/Gram, but hold foliar spray before rain and scout for Rust/Blight 4 days after skies clear.",
        adviceHi: "मावठ की नमी रबी फसलों के लिए लाभकारी है, पर बारिश से पहले स्प्रे न करें व मौसम खुलने के 4 दिन बाद रतुआ/झुलसा जांचें।"
      };
    } else {
      wxState.rainfallPattern = {
        cls: "normal",
        depPct,
        tagEn: `Seasonal Dry Rabi (${act.toFixed(1)} mm / Normal ${norm} mm)`,
        tagHi: `शुष्क रबी पैटर्न (${act.toFixed(1)} mm / सामान्य ${norm} mm)`,
        adviceEn: "Dry winter rainfall pattern — schedule stage-critical irrigations (Wheat CRI 21d / Boot, Mustard & Gram pre-bloom).",
        adviceHi: "शुष्क शीतकालीन पैटर्न — फसल की क्रांतिक अवस्थाओं (गेहूं 21 दिन, सरसों/चना फूल पूर्व) पर सिंचाई प्रबंधन रखें।"
      };
    }
  } else {
    if(depPct <= -35 && fc7 < 12){
      wxState.rainfallPattern = {
        cls: "deficit",
        depPct,
        tagEn: `Deficit ${depPct}% (${act.toFixed(0)} vs ${norm.toFixed(0)} mm)`,
        tagHi: `कम वर्षा ${depPct}% (${act.toFixed(0)} बनाम ${norm.toFixed(0)} mm)`,
        adviceEn: "Rainfall deficit / dry-spell stress — conserve moisture via weeding/mulching and apply foliar 1% KNO3 (13:0:45) + life-saving irrigation.",
        adviceHi: "मानसून खेंच / कम वर्षा तनाव — निराई-मल्चिंग से नमी बचाएं तथा 1% KNO3 (13:0:45) का छिड़काव व जीवनरक्षक सिंचाई करें।"
      };
    } else if(depPct >= 30 || fc7 >= 45){
      wxState.rainfallPattern = {
        cls: "surplus",
        depPct,
        tagEn: `Surplus (+${fc7.toFixed(0)} mm next 7d)`,
        tagHi: `अधिक वर्षा (+${fc7.toFixed(0)} mm आगामी 7 दिन)`,
        adviceEn: "Wet-spell / waterlogging watch — clear Broad-Bed Furrow (BBF) field drains promptly (vital for Sesame, Soybean, Maize & Pulses).",
        adviceHi: "अधिक नमी / जलभराव सतर्कता — तिल, सोयाबीन, मक्का व दलहन के खेत से जल निकासी नालियां तुरंत खोलें।"
      };
    } else {
      wxState.rainfallPattern = {
        cls: "normal",
        depPct,
        tagEn: `Normal Pattern (${depPct >= 0 ? "+" : ""}${depPct}% vs ${norm.toFixed(0)} mm)`,
        tagHi: `सामान्य वर्षा पैटर्न (${act.toFixed(0)} mm / सामान्य ${norm.toFixed(0)} mm)`,
        adviceEn: "Balanced 30-day soil moisture — favourable window for fertilizer splits and preventive IPM trap monitoring.",
        adviceHi: "संतुलित 30-दिन नमी — खाद टॉप-ड्रेसिंग और फेरोमोन/पीले ट्रैप निगरानी हेतु अनुकूल समय।"
      };
    }
  }

  /* 3. Macro Weather Phenomena & Crop Micro-Climate Bio-Triggers */
  const alerts = [];
  const min7 = wxState.days7.length ? Math.min(...wxState.days7.map(d => d.minC)) : cur.tempC - 6;
  const max7 = wxState.days7.length ? Math.max(...wxState.days7.map(d => d.maxC)) : cur.tempC + 4;
  const hasStorm = wxState.days7.some(d => d.wmo >= 95);

  if(min7 <= 4.5){
    alerts.push({
      severity: "danger",
      chipEn: `❄️ FROST / COLD WAVE (${min7}°C)`,
      chipHi: `❄️ शीतलहर व पाला (${min7}°C)`,
      titleEn: "Night Frost & Cold-Injury Protection Needed",
      titleHi: "रात में पाला पड़ने की आशंका — बचाव उपाय करें",
      descEn: `7-day minimum forecast drops to ${min7}°C. Give light evening irrigation in Mustard & Gram; foliar Wettable Sulphur (2g/L) or Thiourea (0.5g/L) reduces frost injury.`,
      descHi: `आगामी रातों में न्यूनतम तापमान ${min7}°C तक गिरने का अनुमान है। सरसों व चने में शाम को हल्की सिंचाई करें तथा घुलनशील सल्फर (2g/L) का स्प्रे करें।`,
      jumpCropId: null, jumpSlideIdx: 0
    });
  }

  if(isRabiSeason && (fc7 >= 8 || hasStorm)){
    alerts.push({
      severity: "danger",
      chipEn: hasStorm ? "⛈️ HAIL / WESTERN DISTURBANCE" : "🌧️ WESTERN DISTURBANCE (MAWATH)",
      chipHi: hasStorm ? "⛈️ ओलावृष्टि / पश्चिमी विक्षोभ" : "🌧️ पश्चिमी विक्षोभ (मावठ बारिश)",
      titleEn: `Unseasonal Rain (${fc7.toFixed(1)} mm) / Gusty Wind Forecast`,
      titleHi: `आगामी 7 दिन में ${fc7.toFixed(1)} mm मावठ बारिश संभावना`,
      descEn: "Postpone chemical sprays & Urea top-dressing until rain passes; cover harvested produce and drain low-lying Gram/Mustard plots.",
      descHi: "बारिश गुजरने तक कीटनाशक स्प्रे व सिंचाई रोकें; कटी फसल सुरक्षित ढकें तथा चने/सरसों के खेत से अतिरिक्त पानी निकालें।",
      jumpCropId: null, jumpSlideIdx: 0
    });
  }

  if(max7 >= 38.5){
    alerts.push({
      severity: "warn",
      chipEn: `🔥 HEAT STRESS (${max7}°C)`,
      chipHi: `🔥 तेज गर्मी / लू (${max7}°C)`,
      titleEn: "High Daytime Heat & Evapotranspiration Watch",
      titleHi: "अधिक तापमान व लू से फसल सुरक्षा",
      descEn: `Peak daytime temp reaches ${max7}°C. Irrigate in evening hours, spray 2% KNO3 (13:0:45) at grain-fill, and avoid midday sulphur sprays.`,
      descHi: `अधिकतम तापमान ${max7}°C तक संभावित। शाम को सिंचाई करें, दाना भराव पर 13:0:45 स्प्रे करें व दोपहर में सल्फर न छिड़कें।`,
      jumpCropId: null, jumpSlideIdx: 0
    });
  }

  if(activeCropObj && activeCropObj.weatherTriggers){
    const tr = activeCropObj.weatherTriggers;
    const rhHit = cur.rh >= (tr.rhMin - 5) || wxState.days7.some(d => d.wmo === 45 || d.rainProb >= 55);
    const tHit  = cur.tempC >= (tr.tempMin - 3) && cur.tempC <= (tr.tempMax + 4);
    if(rhHit && tHit){
      const cardIdx = (activeCropObj.cards || []).findIndex(c => c.id === tr.alertCardId);
      alerts.push({
        severity: "warn",
        chipEn: `🍄 ${activeCropObj.name.en.toUpperCase()} BIO-TRIGGER`,
        chipHi: `🍄 ${activeCropObj.name.hi} मौसम रोग अलर्ट`,
        titleEn: `${activeCropObj.name.en}: Micro-Climate Favours Outbreak`,
        titleHi: `${activeCropObj.name.hi}: वर्तमान नमी-तापमान में रोग/कीट जोखिम`,
        descEn: `${tr.msg.en} (Current: ${cur.tempC}°C, RH ${cur.rh}%). Scout lower canopy & shady borders.`,
        descHi: `${tr.msg.hi} (वर्तमान: ${cur.tempC}°C, नमी ${cur.rh}%)। खेत के किनारों व निचली पत्तियों की जांच करें।`,
        jumpCropId: activeCropObj.id,
        jumpSlideIdx: cardIdx >= 0 ? cardIdx + 1 : 1
      });
    }
  }

  if(!alerts.length){
    alerts.push({
      severity: "normal",
      chipEn: "✓ STABLE FIELD WEATHER",
      chipHi: "✓ अनुकूल खेत मौसम",
      titleEn: "Favourable Field Weather Over Next 7 Days",
      titleHi: "आगामी 7 दिनों में सामान्य व अनुकूल कृषि मौसम",
      descEn: `Conditions (${cur.tempC}°C, RH ${cur.rh}%, Wind ${cur.windKmh} km/h) suit routine scouting, fertilizer splits & evening IPM sprays.`,
      descHi: `वर्तमान मौसम (${cur.tempC}°C, नमी ${cur.rh}%, हवा ${cur.windKmh} km/h) सामान्य कृषि कार्यों व शाम के स्प्रे हेतु अनुकूल है।`,
      jumpCropId: null, jumpSlideIdx: 0
    });
  }

  wxState.phenomena = alerts;
}

async function fetchLiveAgroWeather(lat, lon, zoneObj, activeCropObj, forceRefresh = false){
  wxState.normal30dMm = getZoneNormal30dMm(zoneObj);
  if(wxState.mode === "sim" && !forceRefresh){
    evaluateWeatherIntelligence(zoneObj, activeCropObj);
    return wxState;
  }

  const key = `${Number(lat).toFixed(2)},${Number(lon).toFixed(2)}`;
  if(!forceRefresh && wxState.fetchedKey === key && wxState.days7.length === 7){
    evaluateWeatherIntelligence(zoneObj, activeCropObj);
    return wxState;
  }

  if(!wxState.days7.length){
    wxState.days7 = buildClimatologyFallbackDays(zoneObj);
    const wNorm = +(wxState.normal30dMm / 4).toFixed(1);
    wxState.pastWeeksMm = [wNorm, wNorm, wNorm, wNorm];
    wxState.past30dMm = wxState.normal30dMm;
    wxState.next7dMm = +(wxState.days7.reduce((s, d) => s + d.rainMm, 0)).toFixed(1);
    evaluateWeatherIntelligence(zoneObj, activeCropObj);
  }

  if(!navigator.onLine) return wxState;

  wxState.loading = true;
  try {
    const ctrl = new AbortController();
    const tm = setTimeout(() => ctrl.abort(), 5500);
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${Number(lat).toFixed(4)}&longitude=${Number(lon).toFixed(4)}&current=temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m&hourly=precipitation_probability&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max&past_days=30&forecast_days=7&timezone=auto`;
    const res = await fetch(url, { signal: ctrl.signal });
    clearTimeout(tm);
    if(res && res.ok){
      const data = await res.json();
      const cur = data.current || {};
      const daily = data.daily || {};
      const pArr = daily.precipitation_sum || [];
      const totalLen = pArr.length;
      const fcStart = Math.max(0, totalLen - 7);
      const pastSlice = pArr.slice(0, fcStart);

      const sumArr = a => +(a.reduce((s, v) => s + (Number(v) || 0), 0)).toFixed(1);
      const w1 = sumArr(pastSlice.slice(0, 7));
      const w2 = sumArr(pastSlice.slice(7, 14));
      const w3 = sumArr(pastSlice.slice(14, 22));
      const w4 = sumArr(pastSlice.slice(22));

      let next6hProb = 10;
      if(data.hourly && Array.isArray(data.hourly.time) && Array.isArray(data.hourly.precipitation_probability)){
        const nowIso = (cur.time || "").slice(0, 13);
        let hIdx = data.hourly.time.findIndex(t => t.startsWith(nowIso));
        if(hIdx < 0) hIdx = fcStart * 24;
        const slice6 = data.hourly.precipitation_probability.slice(hIdx, hIdx + 6);
        if(slice6.length) next6hProb = Math.max(...slice6.map(v => Number(v) || 0));
      }

      const dayNamesEn = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
      const dayNamesHi = ["रवि","सोम","मंगल","बुध","गुरु","शुक्र","शनि"];
      const days7 = [];
      for(let i = fcStart; i < totalLen; i++){
        const dtStr = (daily.time && daily.time[i]) ? daily.time[i] : "";
        const dt = dtStr ? new Date(dtStr + "T00:00:00") : new Date(Date.now() + (i - fcStart) * 86400000);
        const dow = dt.getDay();
        const relIdx = i - fcStart;
        days7.push({
          dayEn: relIdx === 0 ? "Today" : dayNamesEn[dow],
          dayHi: relIdx === 0 ? "आज" : dayNamesHi[dow],
          wmo: Number((daily.weather_code || [])[i]) || 1,
          maxC: Math.round(Number((daily.temperature_2m_max || [])[i]) || 25),
          minC: Math.round(Number((daily.temperature_2m_min || [])[i]) || 11),
          rainMm: +(Number((daily.precipitation_sum || [])[i]) || 0).toFixed(1),
          rainProb: Math.round(Number((daily.precipitation_probability_max || [])[i]) || 0)
        });
      }

      wxState.mode = "live";
      wxState.fetchedKey = key;
      wxState.updatedAt = new Date().toLocaleTimeString("en-IN", { hour:"2-digit", minute:"2-digit" });
      wxState.current = {
        tempC: +(Number(cur.temperature_2m) || 22).toFixed(1),
        rh: Math.round(Number(cur.relative_humidity_2m) || 60),
        windKmh: +(Number(cur.wind_speed_10m) || 8).toFixed(1),
        precipMm: +(Number(cur.precipitation) || 0).toFixed(1),
        wmo: Number(cur.weather_code) || 1,
        next6hRainProb: next6hProb
      };
      wxState.pastWeeksMm = [w1, w2, w3, w4];
      wxState.past30dMm = +(w1 + w2 + w3 + w4).toFixed(1);
      wxState.days7 = days7;
      wxState.next7dMm = sumArr(days7.map(d => d.rainMm));

      if(typeof safeSetRaw === "function"){
        safeSetRaw("local", "fp_wx_cache_v12", JSON.stringify(wxState));
      }
    }
  } catch(e){
    if(typeof safeParseJSON === "function" && typeof safeGetRaw === "function"){
      const cached = safeParseJSON(safeGetRaw("local", "fp_wx_cache_v12"), null);
      if(cached && cached.days7 && cached.days7.length) Object.assign(wxState, cached);
    }
  }
  wxState.loading = false;
  evaluateWeatherIntelligence(zoneObj, activeCropObj);
  return wxState;
}

function simulateWeatherScenario(presetKey, zoneObj, activeCropObj){
  const baseDays = buildClimatologyFallbackDays(zoneObj);
  wxState.normal30dMm = getZoneNormal30dMm(zoneObj);

  if(presetKey === "live"){
    wxState.mode = "live";
    wxState.fetchedKey = "";
    return;
  }

  wxState.mode = "sim";
  wxState.updatedAt = "Field Sim";
  if(presetKey === "frost_fog"){
    wxState.current = { tempC: 11.8, rh: 91, windKmh: 5.5, precipMm: 0, wmo: 45, next6hRainProb: 15 };
    wxState.pastWeeksMm = [0, 1.5, 0, 2.0];
    wxState.past30dMm = 3.5;
    wxState.days7 = baseDays.map((d, i) => ({ ...d, wmo: i < 3 ? 45 : 1, maxC: 19 + i, minC: i < 2 ? 3 : 6, rainMm: 0, rainProb: 15 }));
    wxState.next7dMm = 0;
  } else if(presetKey === "mawath_wd"){
    wxState.current = { tempC: 17.5, rh: 84, windKmh: 21.5, precipMm: 1.4, wmo: 95, next6hRainProb: 82 };
    wxState.pastWeeksMm = [1.0, 0, 3.5, 8.2];
    wxState.past30dMm = 12.7;
    wxState.days7 = baseDays.map((d, i) => ({ ...d, wmo: i === 0 ? 95 : (i < 3 ? 61 : 2), maxC: 21, minC: 11, rainMm: i === 0 ? 11.5 : (i === 1 ? 7.2 : 0), rainProb: i < 2 ? 80 : 20 }));
    wxState.next7dMm = 18.7;
  } else if(presetKey === "dry_heat"){
    wxState.current = { tempC: 36.4, rh: 28, windKmh: 15.2, precipMm: 0, wmo: 0, next6hRainProb: 5 };
    wxState.normal30dMm = Math.max(65, wxState.normal30dMm);
    wxState.pastWeeksMm = [6, 2, 0, 0];
    wxState.past30dMm = 8.0;
    wxState.days7 = baseDays.map(d => ({ ...d, wmo: 0, maxC: 39, minC: 24, rainMm: 0, rainProb: 5 }));
    wxState.next7dMm = 0;
  }
  evaluateWeatherIntelligence(zoneObj, activeCropObj);
}
;

/* =======================================================================
   FASAL PANNA v12 — PAN-INDIA 36-STATE/UT & LAZY CROP DATA LOADER
   - Embedded instant-boot catalog + Jaipur/Mustard seed (0ms initial paint)
   - Lazy-loads State JSONs (/data/states/CODE.json) & Crop JSONs (/data/crops/ID.json)
   - Auto-synthesises regional packs for States/UTs awaiting district expansion
   ======================================================================= */

let STATE_REGISTRY = [{"code": "RJ", "en": "Rajasthan", "hi": "राजस्थान", "hasPack": true, "lat": 26.9124, "lon": 75.7873, "unit": "Pucca Bigha", "uMult": 0.625, "rain": [6, 7, 6, 4, 13, 55, 195, 185, 78, 12, 3, 4], "crops": ["mustard", "wheat", "gram", "bajra", "groundnut", "guar", "barley", "sesame", "castor", "moong", "cotton", "urad", "masoor", "tomato", "onion", "pea", "chilli", "cauliflower", "melon", "okra", "jeera", "coriander", "isabgol", "methi", "garlic", "pomegranate", "kinnow"]}, {"code": "MP", "en": "Madhya Pradesh", "hi": "मध्य प्रदेश", "hasPack": true, "lat": 23.2599, "lon": 77.4126, "unit": "MP Bigha", "uMult": 0.5, "rain": [10, 8, 6, 4, 10, 120, 310, 300, 155, 25, 8, 5], "crops": ["soybean", "wheat", "gram", "mustard", "maize", "paddy", "sesame", "jowar", "barley", "tur", "moong", "urad", "masoor", "cotton", "onion", "potato", "tomato", "chilli", "pea", "cauliflower", "garlic", "coriander", "methi", "isabgol", "banana", "kinnow", "turmeric"]}, {"code": "UP", "en": "Uttar Pradesh", "hi": "उत्तर प्रदेश", "hasPack": true, "lat": 26.8467, "lon": 80.9462, "unit": "Pucca Bigha", "uMult": 0.625, "rain": [16, 14, 10, 7, 18, 95, 280, 270, 145, 25, 5, 6], "crops": ["wheat", "paddy", "mustard", "gram", "maize", "bajra", "barley", "sesame", "sugarcane", "tur", "masoor", "urad", "moong", "potato", "pea", "tomato", "cauliflower", "onion", "brinjal", "okra", "cucurbits", "melon", "mango", "banana", "garlic", "coriander", "turmeric", "methi"]}, {"code": "MH", "en": "Maharashtra", "hi": "महाराष्ट्र", "hasPack": true, "lat": 19.7515, "lon": 75.7139, "unit": "Guntha (40=1Ac)", "uMult": 0.025, "rain": [5, 4, 6, 8, 18, 145, 245, 215, 160, 52, 15, 5], "crops": ["soybean", "jowar", "gram", "maize", "paddy", "groundnut", "wheat", "sunflower", "cotton", "sugarcane", "tur", "moong", "urad", "onion", "tomato", "chilli", "brinjal", "okra", "cauliflower", "melon", "pomegranate", "banana", "turmeric", "kinnow", "mango", "garlic"]}, {"code": "GJ", "en": "Gujarat", "hi": "गुजरात", "hasPack": true, "lat": 22.6708, "lon": 71.5724, "unit": "GJ Vigha", "uMult": 0.4, "rain": [2, 2, 2, 2, 8, 98, 245, 190, 94, 18, 5, 2], "crops": ["groundnut", "castor", "mustard", "sesame", "wheat", "bajra", "gram", "guar", "cotton", "tur", "moong", "sugarcane", "potato", "onion", "tomato", "chilli", "okra", "brinjal", "jeera", "isabgol", "coriander", "garlic", "pomegranate", "mango", "banana", "methi"]}, {"code": "PB", "en": "Punjab", "hi": "पंजाब", "hasPack": true, "lat": 30.901, "lon": 75.8573, "unit": "Kanal (8=1Ac)", "uMult": 0.125, "rain": [22, 20, 16, 10, 16, 58, 185, 172, 78, 10, 3, 10], "crops": ["wheat", "paddy", "mustard", "maize", "sunflower", "barley", "cotton", "sugarcane", "moong", "potato", "pea", "cauliflower", "tomato", "melon", "kinnow", "garlic", "turmeric", "mango"]}, {"code": "HR", "en": "Haryana", "hi": "हरियाणा", "hasPack": true, "lat": 29.1492, "lon": 76.1, "unit": "Kanal (8=1Ac)", "uMult": 0.125, "rain": [15, 14, 12, 8, 15, 48, 155, 145, 65, 9, 3, 7], "crops": ["wheat", "paddy", "mustard", "bajra", "sunflower", "barley", "guar", "gram", "cotton", "sugarcane", "moong", "potato", "cauliflower", "tomato", "onion", "okra", "cucurbits", "kinnow", "methi", "garlic", "mango"]}, {"code": "BR", "en": "Bihar", "hi": "बिहार", "hasPack": true, "lat": 25.5941, "lon": 85.1376, "unit": "Katha (Bihar)", "uMult": 0.03125, "rain": [14, 12, 10, 16, 48, 165, 330, 295, 210, 58, 8, 5], "crops": ["paddy", "wheat", "maize", "mustard", "gram", "barley", "masoor", "tur", "sugarcane", "moong", "potato", "cauliflower", "brinjal", "tomato", "okra", "pea", "cucurbits", "mango", "banana", "turmeric", "garlic", "coriander", "methi"]}, {"code": "WB", "en": "West Bengal", "hi": "पश्चिम बंगाल", "hasPack": true, "lat": 22.9868, "lon": 87.855, "unit": "WB Bigha (3=1Ac)", "uMult": 0.333, "rain": [12, 20, 28, 52, 118, 255, 335, 310, 255, 112, 18, 6], "crops": ["paddy", "mustard", "maize", "sesame", "wheat", "groundnut", "masoor", "moong", "urad", "sugarcane", "potato", "brinjal", "cauliflower", "tomato", "chilli", "okra", "cucurbits", "mango", "banana", "turmeric", "coriander", "garlic"]}, {"code": "KA", "en": "Karnataka", "hi": "कर्नाटक", "hasPack": true, "lat": 15.3173, "lon": 75.7139, "unit": "Guntha (40=1Ac)", "uMult": 0.025, "rain": [3, 4, 10, 34, 78, 145, 210, 175, 155, 118, 36, 10], "crops": ["maize", "paddy", "jowar", "sunflower", "groundnut", "gram", "soybean", "tur", "cotton", "sugarcane", "moong", "urad", "tomato", "onion", "chilli", "potato", "melon", "okra", "cauliflower", "pomegranate", "banana", "mango", "turmeric", "coriander", "garlic"]}, {"code": "TG", "en": "Telangana", "hi": "तेलंगाना", "hasPack": true, "lat": 17.9784, "lon": 79.5941, "unit": "Guntha (40=1Ac)", "uMult": 0.025, "rain": [6, 7, 11, 18, 32, 135, 245, 220, 158, 72, 18, 5], "crops": ["paddy", "maize", "groundnut", "soybean", "castor", "jowar", "gram", "sesame", "cotton", "tur", "moong", "urad", "sugarcane", "chilli", "tomato", "onion", "okra", "brinjal", "melon", "turmeric", "mango", "kinnow", "banana", "coriander"]}, {"code": "AP", "en": "Andhra Pradesh", "hi": "आंध्र प्रदेश", "hasPack": true, "lat": 15.9129, "lon": 79.74, "unit": "Cent (100=1Ac)", "uMult": 0.01, "rain": [8, 7, 10, 20, 52, 105, 165, 160, 155, 165, 98, 28], "crops": ["paddy", "groundnut", "maize", "jowar", "gram", "sesame", "sunflower", "cotton", "urad", "moong", "tur", "sugarcane", "chilli", "tomato", "onion", "okra", "brinjal", "melon", "mango", "banana", "turmeric", "kinnow", "pomegranate", "coriander"]}, {"code": "TN", "en": "Tamil Nadu", "hi": "तमिलनाडु", "hasPack": true, "lat": 11.1271, "lon": 78.6569, "unit": "Cent (100=1Ac)", "uMult": 0.01, "rain": [18, 12, 18, 42, 68, 52, 72, 92, 115, 185, 180, 88], "crops": ["paddy", "groundnut", "maize", "sesame", "jowar", "sunflower", "sugarcane", "urad", "moong", "cotton", "tur", "tomato", "onion", "brinjal", "okra", "chilli", "cucurbits", "banana", "turmeric", "mango", "coriander"]}, {"code": "CG", "en": "Chhattisgarh", "hi": "छत्तीसगढ़", "hasPack": true, "lat": 21.2787, "lon": 81.8661, "unit": "Dismil (100=1Ac)", "uMult": 0.01, "rain": [12, 14, 14, 14, 22, 185, 375, 360, 210, 55, 10, 5], "crops": ["paddy", "gram", "maize", "wheat", "mustard", "soybean", "tur", "urad", "moong", "masoor", "tomato", "brinjal", "okra", "cauliflower", "chilli", "cucurbits", "mango", "banana", "turmeric", "coriander", "garlic"]}, {"code": "OD", "en": "Odisha", "hi": "ओडिशा", "hasPack": true, "lat": 20.9517, "lon": 85.0985, "unit": "Dismil (100=1Ac)", "uMult": 0.01, "rain": [12, 18, 22, 32, 68, 210, 340, 335, 235, 115, 28, 6], "crops": ["paddy", "groundnut", "maize", "sesame", "mustard", "moong", "urad", "tur", "cotton", "sugarcane", "brinjal", "tomato", "potato", "okra", "cauliflower", "chilli", "cucurbits", "turmeric", "mango", "banana", "coriander", "garlic"]}, {"code": "JH", "en": "Jharkhand", "hi": "झारखंड", "hasPack": true, "lat": 23.6102, "lon": 85.2799, "unit": "Dismil (100=1Ac)", "uMult": 0.01, "rain": [16, 18, 16, 18, 45, 185, 335, 315, 220, 68, 10, 6], "crops": ["paddy", "maize", "mustard", "wheat", "gram", "tur", "urad", "masoor", "tomato", "potato", "cauliflower", "pea", "brinjal", "okra", "mango", "turmeric", "garlic", "coriander"]}, {"code": "AS", "en": "Assam", "hi": "असम", "hasPack": true, "lat": 26.2006, "lon": 92.9376, "unit": "Assam Bigha", "uMult": 0.333, "rain": [16, 28, 68, 165, 285, 395, 415, 345, 245, 115, 20, 10], "crops": ["paddy", "mustard", "maize", "sesame", "masoor", "urad", "sugarcane", "potato", "tomato", "brinjal", "cauliflower", "chilli", "cucurbits", "turmeric", "banana", "kinnow", "coriander", "garlic"]}, {"code": "UK", "en": "Uttarakhand", "hi": "उत्तराखंड", "hasPack": true, "lat": 30.0668, "lon": 79.0193, "unit": "Nali (20=1Ac)", "uMult": 0.05, "rain": [42, 48, 45, 32, 55, 165, 385, 370, 185, 32, 8, 18], "crops": ["wheat", "paddy", "maize", "mustard", "soybean", "barley", "sugarcane", "masoor", "urad", "pea", "potato", "tomato", "cauliflower", "chilli", "mango", "garlic", "turmeric", "coriander", "kinnow"]}, {"code": "HP", "en": "Himachal Pradesh", "hi": "हिमाचल प्रदेश", "hasPack": true, "lat": 31.1048, "lon": 77.1734, "unit": "HP Bigha (5=1Ac)", "uMult": 0.2, "rain": [68, 75, 78, 48, 58, 115, 295, 275, 135, 28, 14, 35], "crops": ["maize", "wheat", "barley", "paddy", "mustard", "pea", "tomato", "potato", "cauliflower", "chilli", "mango", "kinnow", "garlic", "turmeric", "pomegranate"]}, {"code": "KL", "en": "Kerala", "hi": "केरल", "hasPack": true, "lat": 10.8505, "lon": 76.2711, "unit": "Cent (100=1Ac)", "uMult": 0.01, "rain": [12, 16, 32, 110, 235, 645, 680, 415, 255, 295, 155, 35], "crops": ["paddy", "sesame", "okra", "brinjal", "chilli", "cucurbits", "tomato", "banana", "turmeric", "mango"]}, {"code": "GA", "en": "Goa", "hi": "गोवा", "hasPack": false, "lat": 15.2993, "lon": 74.124, "unit": "Guntha", "uMult": 0.025, "rain": [1, 1, 2, 12, 85, 820, 995, 620, 285, 125, 28, 6], "crops": ["paddy", "groundnut", "chilli", "okra", "brinjal", "cucurbits", "mango", "banana", "turmeric"]}, {"code": "TR", "en": "Tripura", "hi": "त्रिपुरा", "hasPack": false, "lat": 23.9408, "lon": 91.9882, "unit": "Kani (2.5=1Ac)", "uMult": 0.4, "rain": [12, 26, 65, 175, 315, 420, 395, 335, 245, 145, 28, 8], "crops": ["paddy", "maize", "mustard", "sesame", "potato", "brinjal", "tomato", "cauliflower", "cucurbits", "banana", "turmeric", "mango", "kinnow"]}, {"code": "MN", "en": "Manipur", "hi": "मणिपुर", "hasPack": false, "lat": 24.6637, "lon": 93.9063, "unit": "Sangam", "uMult": 0.62, "rain": [14, 28, 62, 135, 215, 310, 295, 255, 185, 105, 25, 10], "crops": ["paddy", "maize", "mustard", "soybean", "potato", "pea", "tomato", "cauliflower", "chilli", "turmeric", "banana", "kinnow"]}, {"code": "ML", "en": "Meghalaya", "hi": "मेघालय", "hasPack": false, "lat": 25.467, "lon": 91.3662, "unit": "Bigha", "uMult": 0.333, "rain": [15, 25, 75, 210, 410, 680, 720, 540, 380, 175, 28, 10], "crops": ["paddy", "maize", "mustard", "soybean", "potato", "tomato", "cauliflower", "pea", "turmeric", "kinnow", "banana"]}, {"code": "NL", "en": "Nagaland", "hi": "नागालैंड", "hasPack": false, "lat": 26.1584, "lon": 94.5624, "unit": "Acre", "uMult": 1.0, "rain": [14, 26, 58, 130, 220, 330, 365, 320, 225, 105, 22, 9], "crops": ["paddy", "maize", "soybean", "mustard", "potato", "tomato", "chilli", "pea", "turmeric", "kinnow", "banana"]}, {"code": "MZ", "en": "Mizoram", "hi": "मिजोरम", "hasPack": false, "lat": 23.1645, "lon": 92.9376, "unit": "Acre", "uMult": 1.0, "rain": [12, 24, 62, 155, 285, 435, 445, 395, 295, 165, 35, 10], "crops": ["paddy", "maize", "sesame", "mustard", "chilli", "tomato", "cauliflower", "turmeric", "banana", "kinnow"]}, {"code": "AR", "en": "Arunachal Pradesh", "hi": "अरुणाचल प्रदेश", "hasPack": false, "lat": 27.1004, "lon": 93.6167, "unit": "Acre", "uMult": 1.0, "rain": [28, 45, 95, 195, 295, 460, 510, 415, 310, 135, 28, 16], "crops": ["paddy", "maize", "mustard", "soybean", "potato", "tomato", "cauliflower", "pea", "kinnow", "turmeric", "banana"]}, {"code": "SK", "en": "Sikkim", "hi": "सिक्किम", "hasPack": false, "lat": 27.533, "lon": 88.5122, "unit": "Acre", "uMult": 1.0, "rain": [22, 36, 78, 165, 295, 485, 540, 465, 345, 125, 22, 12], "crops": ["maize", "paddy", "mustard", "wheat", "barley", "pea", "tomato", "cauliflower", "potato", "turmeric", "kinnow", "banana"]}, {"code": "DL", "en": "Delhi NCR (UT)", "hi": "दिल्ली एनसीआर", "hasPack": false, "lat": 28.7041, "lon": 77.1025, "unit": "Pucca Bigha", "uMult": 0.625, "rain": [18, 16, 13, 8, 18, 65, 210, 205, 105, 14, 4, 7], "crops": ["wheat", "mustard", "paddy", "bajra", "barley", "cauliflower", "tomato", "okra", "pea", "cucurbits", "methi", "coriander", "garlic"]}, {"code": "JK", "en": "Jammu & Kashmir (UT)", "hi": "जम्मू और कश्मीर", "hasPack": false, "lat": 33.2778, "lon": 75.3412, "unit": "Kanal (8=1Ac)", "uMult": 0.125, "rain": [85, 98, 115, 82, 65, 58, 145, 138, 68, 32, 24, 52], "crops": ["paddy", "maize", "wheat", "mustard", "barley", "potato", "tomato", "pea", "cauliflower", "chilli", "garlic", "mango", "kinnow"]}, {"code": "LA", "en": "Ladakh (UT)", "hi": "लद्दाख", "hasPack": false, "lat": 34.1526, "lon": 77.5771, "unit": "Kanal (8=1Ac)", "uMult": 0.125, "rain": [12, 12, 14, 8, 8, 5, 14, 15, 10, 5, 4, 8], "crops": ["barley", "wheat", "mustard", "pea", "potato", "cauliflower", "garlic"]}, {"code": "CH", "en": "Chandigarh (UT)", "hi": "चंडीगढ़", "hasPack": false, "lat": 30.7333, "lon": 76.7794, "unit": "Kanal (8=1Ac)", "uMult": 0.125, "rain": [28, 26, 20, 12, 20, 85, 265, 250, 115, 16, 5, 12], "crops": ["wheat", "paddy", "mustard", "maize", "sunflower", "tomato", "cauliflower", "potato", "pea", "mango", "kinnow", "garlic"]}, {"code": "PY", "en": "Puducherry (UT)", "hi": "पुदुच्चेरी", "hasPack": false, "lat": 11.9416, "lon": 79.8083, "unit": "Cent (100=1Ac)", "uMult": 0.01, "rain": [22, 14, 16, 25, 48, 45, 68, 95, 125, 245, 310, 145], "crops": ["paddy", "groundnut", "sesame", "bajra", "sugarcane", "urad", "cotton", "brinjal", "okra", "tomato", "chilli", "banana", "mango", "turmeric"]}, {"code": "DN", "en": "Dadra & Nagar Haveli and Daman & Diu (UT)", "hi": "दादरा व नगर हवेली एवं दमन-दीव", "hasPack": false, "lat": 20.2666, "lon": 73.0169, "unit": "Guntha", "uMult": 0.025, "rain": [1, 1, 1, 2, 10, 295, 780, 585, 295, 45, 10, 2], "crops": ["paddy", "groundnut", "jowar", "tomato", "okra", "brinjal", "chilli", "mango", "banana"]}, {"code": "AN", "en": "Andaman & Nicobar (UT)", "hi": "अंडमान व निकोबार", "hasPack": false, "lat": 11.7401, "lon": 92.6586, "unit": "Acre", "uMult": 1.0, "rain": [35, 20, 25, 75, 345, 455, 415, 405, 425, 295, 215, 115], "crops": ["paddy", "maize", "okra", "brinjal", "chilli", "cucurbits", "tomato", "banana", "turmeric", "mango"]}, {"code": "LD", "en": "Lakshadweep (UT)", "hi": "लक्षद्वीप", "hasPack": false, "lat": 10.5667, "lon": 72.6417, "unit": "Cent", "uMult": 0.01, "rain": [18, 12, 14, 38, 165, 335, 285, 210, 165, 155, 105, 45], "crops": ["sesame", "groundnut", "okra", "chilli", "brinjal", "cucurbits", "banana"]}];
let CROP_CATALOG   = [{"id": "wheat", "icon": "🌾", "category": "Cereals", "season": {"en": "Rabi", "hi": "रबी"}, "name": {"en": "Wheat", "hi": "गेहूं"}, "mandi": {"modal": 2884, "min": 2750, "max": 2944, "delta": 42, "msp": 2610, "mspSeason": "RMS 2027-28", "yldRange": [16, 22], "comm": "Wheat"}}, {"id": "paddy", "icon": "🍚", "category": "Cereals", "season": {"en": "Kharif", "hi": "खरीफ"}, "name": {"en": "Paddy (Rice)", "hi": "धान"}, "mandi": {"modal": 2480, "min": 2350, "max": 3450, "delta": 35, "msp": 2369, "mspSeason": "KMS 2026-27 (Common)", "yldRange": [18, 28], "comm": "Paddy(Dhan)(Common)"}}, {"id": "maize", "icon": "🌽", "category": "Cereals", "season": {"en": "Kharif", "hi": "खरीफ"}, "name": {"en": "Maize", "hi": "मक्का"}, "mandi": {"modal": 2835, "min": 2750, "max": 2980, "delta": 28, "msp": 2410, "mspSeason": "KMS 2026-27", "yldRange": [15, 24], "comm": "Maize"}}, {"id": "bajra", "icon": "🌾", "category": "Cereals", "season": {"en": "Kharif", "hi": "खरीफ"}, "name": {"en": "Bajra", "hi": "बाजरा"}, "mandi": {"modal": 2545, "min": 2200, "max": 2750, "delta": -15, "msp": 2900, "mspSeason": "KMS 2026-27", "yldRange": [6, 12], "comm": "Bajra(Pearl Millet/Cumbu)"}}, {"id": "jowar", "icon": "🌾", "category": "Cereals", "season": {"en": "Kharif", "hi": "खरीफ"}, "name": {"en": "Jowar (Sorghum)", "hi": "ज्वार"}, "mandi": {"modal": 3520, "min": 3250, "max": 3950, "delta": 40, "msp": 3699, "mspSeason": "KMS 2026-27 (Hybrid)", "yldRange": [8, 14], "comm": "Jowar(Sorghum)"}}, {"id": "barley", "icon": "🌾", "category": "Cereals", "season": {"en": "Rabi", "hi": "रबी"}, "name": {"en": "Barley (Jau)", "hi": "जौ"}, "mandi": {"modal": 2360, "min": 2180, "max": 2580, "delta": 30, "msp": 2180, "mspSeason": "RMS 2027-28", "yldRange": [15, 21], "comm": "Barley (Jau)"}}, {"id": "mustard", "icon": "🌼", "category": "Oilseeds", "season": {"en": "Rabi", "hi": "रबी"}, "name": {"en": "Mustard", "hi": "सरसों"}, "mandi": {"modal": 9135, "min": 9050, "max": 9550, "delta": 115, "msp": 6613, "mspSeason": "RMS 2027-28", "yldRange": [7, 11], "comm": "Mustard"}}, {"id": "soybean", "icon": "🫘", "category": "Oilseeds", "season": {"en": "Kharif", "hi": "खरीफ"}, "name": {"en": "Soybean", "hi": "सोयाबीन"}, "mandi": {"modal": 7350, "min": 7260, "max": 7460, "delta": 55, "msp": 5708, "mspSeason": "KMS 2026-27", "yldRange": [6, 10], "comm": "Soyabean"}}, {"id": "groundnut", "icon": "🥜", "category": "Oilseeds", "season": {"en": "Kharif", "hi": "खरीफ"}, "name": {"en": "Groundnut", "hi": "मूंगफली"}, "mandi": {"modal": 7590, "min": 6950, "max": 8250, "delta": 80, "msp": 7517, "mspSeason": "KMS 2026-27", "yldRange": [8, 14], "comm": "Groundnut"}}, {"id": "sesame", "icon": "⚪", "category": "Oilseeds", "season": {"en": "Kharif", "hi": "खरीफ"}, "name": {"en": "Sesame (Til)", "hi": "तिल"}, "mandi": {"modal": 12450, "min": 11200, "max": 13800, "delta": 160, "msp": 9846, "mspSeason": "KMS 2026-27", "yldRange": [3, 5], "comm": "Sesamum(Sesame,Gingelly,Til)"}}, {"id": "castor", "icon": "🌿", "category": "Oilseeds", "season": {"en": "Kharif", "hi": "खरीफ"}, "name": {"en": "Castor (Arandi)", "hi": "अरंडी"}, "mandi": {"modal": 6680, "min": 6350, "max": 6980, "delta": 55, "msp": 0, "mspSeason": "NCDEX Spot", "yldRange": [8, 15], "comm": "Castor Seed"}}, {"id": "sunflower", "icon": "🌻", "category": "Oilseeds", "season": {"en": "Rabi/Zaid", "hi": "रबी/जायद"}, "name": {"en": "Sunflower", "hi": "सूरजमुखी"}, "mandi": {"modal": 7180, "min": 6750, "max": 7550, "delta": 75, "msp": 7721, "mspSeason": "KMS 2026-27", "yldRange": [7, 11], "comm": "Sunflower"}}, {"id": "gram", "icon": "🟡", "category": "Pulses", "season": {"en": "Rabi", "hi": "रबी"}, "name": {"en": "Gram", "hi": "चना"}, "mandi": {"modal": 7460, "min": 7180, "max": 7680, "delta": 65, "msp": 5958, "mspSeason": "RMS 2027-28", "yldRange": [6, 10], "comm": "Bengal Gram(Gram)(Whole)"}}, {"id": "tur", "icon": "🟠", "category": "Pulses", "season": {"en": "Kharif", "hi": "खरीफ"}, "name": {"en": "Tur / Arhar", "hi": "अरहर (तूर)"}, "mandi": {"modal": 7920, "min": 7450, "max": 8450, "delta": 85, "msp": 8000, "mspSeason": "KMS 2026-27", "yldRange": [6, 10], "comm": "Arhar (Tur/Red Gram)(Whole)"}}, {"id": "moong", "icon": "🟢", "category": "Pulses", "season": {"en": "Kharif/Zaid", "hi": "खरीफ/जायद"}, "name": {"en": "Moong (Green Gram)", "hi": "मूंग"}, "mandi": {"modal": 8350, "min": 7850, "max": 8950, "delta": 75, "msp": 8768, "mspSeason": "KMS 2026-27", "yldRange": [4, 7], "comm": "Green Gram (Moong)(Whole)"}}, {"id": "urad", "icon": "⚫", "category": "Pulses", "season": {"en": "Kharif/Zaid", "hi": "खरीफ/जायद"}, "name": {"en": "Urad (Black Gram)", "hi": "उड़द"}, "mandi": {"modal": 7680, "min": 7150, "max": 8150, "delta": 50, "msp": 7800, "mspSeason": "KMS 2026-27", "yldRange": [4, 7], "comm": "Black Gram (Urd Beans)(Whole)"}}, {"id": "masoor", "icon": "🟤", "category": "Pulses", "season": {"en": "Rabi", "hi": "रबी"}, "name": {"en": "Masoor (Lentil)", "hi": "मसूर"}, "mandi": {"modal": 6950, "min": 6550, "max": 7380, "delta": 60, "msp": 7000, "mspSeason": "RMS 2027-28", "yldRange": [5, 8], "comm": "Lentil (Masur)(Whole)"}}, {"id": "guar", "icon": "🫛", "category": "Pulses", "season": {"en": "Kharif", "hi": "खरीफ"}, "name": {"en": "Guar", "hi": "ग्वार"}, "mandi": {"modal": 7740, "min": 7385, "max": 8000, "delta": -45, "msp": 0, "mspSeason": "NCDEX Spot", "yldRange": [4, 8], "comm": "Guar Seed(Cluster Beans Seed)"}}, {"id": "cotton", "icon": "☁️", "category": "Cash Crops", "season": {"en": "Kharif", "hi": "खरीफ"}, "name": {"en": "Cotton (Narma)", "hi": "कपास (नरमा)"}, "mandi": {"modal": 7980, "min": 7550, "max": 8350, "delta": 90, "msp": 8110, "mspSeason": "KMS 2026-27 (Long/Med)", "yldRange": [8, 14], "comm": "Cotton"}}, {"id": "sugarcane", "icon": "🎋", "category": "Cash Crops", "season": {"en": "Annual", "hi": "वार्षिक"}, "name": {"en": "Sugarcane", "hi": "गन्ना"}, "mandi": {"modal": 380, "min": 355, "max": 405, "delta": 15, "msp": 355, "mspSeason": "FRP/SAP 2026-27", "yldRange": [320, 440], "comm": "Sugarcane"}}, {"id": "tomato", "icon": "🍅", "category": "Vegetables", "season": {"en": "Rabi/Kharif", "hi": "रबी/खरीफ"}, "name": {"en": "Tomato", "hi": "टमाटर"}, "mandi": {"modal": 2150, "min": 1550, "max": 2780, "delta": 140, "msp": 0, "mspSeason": "Horticulture Spot", "yldRange": [110, 190], "comm": "Tomato"}}, {"id": "onion", "icon": "🧅", "category": "Vegetables", "season": {"en": "Rabi/Kharif", "hi": "रबी/खरीफ"}, "name": {"en": "Onion", "hi": "प्याज"}, "mandi": {"modal": 2420, "min": 1750, "max": 3150, "delta": 110, "msp": 0, "mspSeason": "Horticulture Spot", "yldRange": [85, 140], "comm": "Onion"}}, {"id": "potato", "icon": "🥔", "category": "Vegetables", "season": {"en": "Rabi", "hi": "रबी"}, "name": {"en": "Potato", "hi": "आलू"}, "mandi": {"modal": 1680, "min": 1250, "max": 2150, "delta": 65, "msp": 0, "mspSeason": "Horticulture Spot", "yldRange": [100, 160], "comm": "Potato"}}, {"id": "chilli", "icon": "🌶️", "category": "Vegetables", "season": {"en": "Kharif/Rabi", "hi": "खरीफ/रबी"}, "name": {"en": "Chilli", "hi": "मिर्च"}, "mandi": {"modal": 13800, "min": 10500, "max": 17500, "delta": 220, "msp": 0, "mspSeason": "Dry/Green Spot", "yldRange": [18, 32], "comm": "Dry Chillies / Green Chilli"}}, {"id": "brinjal", "icon": "🍆", "category": "Vegetables", "season": {"en": "Kharif/Rabi", "hi": "खरीफ/रबी"}, "name": {"en": "Brinjal (Eggplant)", "hi": "बैंगन"}, "mandi": {"modal": 1950, "min": 1400, "max": 2550, "delta": 80, "msp": 0, "mspSeason": "Horticulture Spot", "yldRange": [100, 170], "comm": "Brinjal"}}, {"id": "okra", "icon": "🟢", "category": "Vegetables", "season": {"en": "Zaid/Kharif", "hi": "जायद/खरीफ"}, "name": {"en": "Okra (Bhindi)", "hi": "भिंडी"}, "mandi": {"modal": 2750, "min": 2100, "max": 3600, "delta": 95, "msp": 0, "mspSeason": "Horticulture Spot", "yldRange": [45, 75], "comm": "Bhindi(Ladies Finger)"}}, {"id": "cauliflower", "icon": "🥦", "category": "Vegetables", "season": {"en": "Rabi/Early", "hi": "रबी/अगेती"}, "name": {"en": "Cauliflower & Cabbage", "hi": "फूलगोभी व पत्तागोभी"}, "mandi": {"modal": 1850, "min": 1250, "max": 2650, "delta": 70, "msp": 0, "mspSeason": "Horticulture Spot", "yldRange": [80, 130], "comm": "Cauliflower / Cabbage"}}, {"id": "pea", "icon": "🫛", "category": "Vegetables", "season": {"en": "Rabi", "hi": "रबी"}, "name": {"en": "Green Pea (Matar)", "hi": "हरी मटर"}, "mandi": {"modal": 3450, "min": 2400, "max": 4800, "delta": 125, "msp": 0, "mspSeason": "Green Pod Spot", "yldRange": [35, 55], "comm": "Peas Wet / Green Pea"}}, {"id": "cucurbits", "icon": "🥒", "category": "Vegetables", "season": {"en": "Zaid/Kharif", "hi": "जायद/खरीफ"}, "name": {"en": "Gourds & Cucurbits", "hi": "लौकी, करेला व बेलदार सब्जी"}, "mandi": {"modal": 2100, "min": 1450, "max": 2850, "delta": 60, "msp": 0, "mspSeason": "Horticulture Spot", "yldRange": [90, 160], "comm": "Bottle Gourd / Bitter Gourd"}}, {"id": "melon", "icon": "🍉", "category": "Vegetables", "season": {"en": "Zaid", "hi": "जायद"}, "name": {"en": "Watermelon & Muskmelon", "hi": "तरबूज व खरबूजा"}, "mandi": {"modal": 1580, "min": 1100, "max": 2350, "delta": 55, "msp": 0, "mspSeason": "Summer Spot", "yldRange": [120, 210], "comm": "Water Melon / Karbuja(Musk Melon)"}}, {"id": "jeera", "icon": "🌿", "category": "Spices", "season": {"en": "Rabi", "hi": "रबी"}, "name": {"en": "Jeera (Cumin)", "hi": "जीरा"}, "mandi": {"modal": 24600, "min": 21800, "max": 27400, "delta": 310, "msp": 0, "mspSeason": "Unjha/Jodhpur Spot", "yldRange": [3, 5], "comm": "Cummin Seed(Jeera)"}}, {"id": "coriander", "icon": "🌿", "category": "Spices", "season": {"en": "Rabi", "hi": "रबी"}, "name": {"en": "Coriander (Dhaniya)", "hi": "धनिया"}, "mandi": {"modal": 7650, "min": 6850, "max": 8950, "delta": 95, "msp": 0, "mspSeason": "Ramganjmandi/Guna Spot", "yldRange": [5, 8], "comm": "Corriander seed"}}, {"id": "garlic", "icon": "🧄", "category": "Spices", "season": {"en": "Rabi", "hi": "रबी"}, "name": {"en": "Garlic (Lahsun)", "hi": "लहसुन"}, "mandi": {"modal": 11400, "min": 8800, "max": 15200, "delta": 240, "msp": 0, "mspSeason": "Mandsaur/Chhipabarod Spot", "yldRange": [40, 65], "comm": "Garlic"}}, {"id": "turmeric", "icon": "🟡", "category": "Spices", "season": {"en": "Kharif/Annual", "hi": "खरीफ (8–9 माह)"}, "name": {"en": "Turmeric (Haldi)", "hi": "हल्दी"}, "mandi": {"modal": 14200, "min": 12400, "max": 16800, "delta": 190, "msp": 0, "mspSeason": "Sangli/Nizamabad Spot", "yldRange": [20, 32], "comm": "Turmeric"}}, {"id": "methi", "icon": "🌿", "category": "Spices", "season": {"en": "Rabi", "hi": "रबी"}, "name": {"en": "Fenugreek (Methi)", "hi": "मेथी (दाना)"}, "mandi": {"modal": 6150, "min": 5650, "max": 6850, "delta": 55, "msp": 0, "mspSeason": "Sikar/Mandsaur Spot", "yldRange": [6, 9], "comm": "Methi(Seeds)"}}, {"id": "isabgol", "icon": "🌾", "category": "Spices", "season": {"en": "Rabi", "hi": "रबी"}, "name": {"en": "Isabgol (Psyllium)", "hi": "ईसबगोल"}, "mandi": {"modal": 13400, "min": 11900, "max": 14900, "delta": 145, "msp": 0, "mspSeason": "Unjha/Bhinmal/Nagaur Spot", "yldRange": [4, 6], "comm": "Isabgul (Psyllium)"}}, {"id": "pomegranate", "icon": "🍎", "category": "Fruits", "season": {"en": "Orchard (Bahar)", "hi": "बागवानी (बहार)"}, "name": {"en": "Pomegranate (Anar)", "hi": "अनार"}, "mandi": {"modal": 8800, "min": 6400, "max": 12500, "delta": 180, "msp": 0, "mspSeason": "Solapur/Jivana/Bhuj Spot", "yldRange": [45, 80], "comm": "Pomegranate"}}, {"id": "kinnow", "icon": "🍊", "category": "Fruits", "season": {"en": "Perennial Orchard", "hi": "बागवानी (सदाबहार)"}, "name": {"en": "Kinnow, Orange & Lime", "hi": "किन्नू, संतरा व नींबू"}, "mandi": {"modal": 3450, "min": 2400, "max": 4900, "delta": 115, "msp": 0, "mspSeason": "Abohar/Nagpur/Jhalawar Spot", "yldRange": [75, 130], "comm": "Kinnow / Orange / Mousambi / Lime"}}, {"id": "mango", "icon": "🥭", "category": "Fruits", "season": {"en": "Perennial (Jan–Jul)", "hi": "बागवानी (बौर–तुड़ाई)"}, "name": {"en": "Mango (Aam)", "hi": "आम"}, "mandi": {"modal": 4850, "min": 3200, "max": 7800, "delta": 150, "msp": 0, "mspSeason": "Orchard Wholesale Ref", "yldRange": [45, 85], "comm": "Mango"}}, {"id": "banana", "icon": "🍌", "category": "Fruits", "season": {"en": "Annual / Ratoon", "hi": "वार्षिक / पेड़ी"}, "name": {"en": "Banana (Kela)", "hi": "केला"}, "mandi": {"modal": 1750, "min": 1250, "max": 2450, "delta": 75, "msp": 0, "mspSeason": "Jalgaon/Burhanpur Spot", "yldRange": [240, 340], "comm": "Banana"}}];

const _statePackCache = {};
const _rawCropCache   = { "mustard": {"id": "mustard", "icon": "🌼", "category": "Oilseeds", "season": {"en": "Rabi", "hi": "रबी"}, "name": {"en": "Mustard", "hi": "सरसों"}, "mandi": {"modal": 9135, "min": 9050, "max": 9550, "delta": 115, "msp": 6613, "mspSeason": "RMS 2027-28", "yldRange": [7, 11], "comm": "Mustard"}, "weatherTriggers": {"rhMin": 80, "tempMin": 10, "tempMax": 22, "alertCardId": "mustard_white_rust", "msg": {"en": "High humidity + cool air favours White Rust & Aphids on Mustard.", "hi": "अधिक नमी व ठंडी हवा से सरसों में सफेद रतुआ व माहू का खतरा।"}}, "stateOverrides": {"RJ": {"var": "Pioneer 45S46, Advanta 414, Coral 432 (PAC 432), Padmavati Gold, Shriram 1666, RH-725, Giriraj (DRMR)", "win": "10 Oct – 30 Oct"}, "MP": {"var": "Pioneer 45S46, Advanta 414, Bayer 5222, RVSM-2011-35, Giriraj", "win": "15 Oct – 5 Nov"}, "UP": {"var": "Pioneer 45S46, Bayer 5450 / 5222, Coral 432, Giriraj, RH-749", "win": "15 Oct – 5 Nov"}, "PB": {"var": "Pioneer 45S46, GSC-7, PBR-357, RLC-3, Giriraj (PAU)", "win": "10 Oct – 30 Oct"}, "GJ": {"var": "Pioneer 45S46, Advanta 414, GDM-4, GDM-5 (SDAU)", "win": "15 Oct – 5 Nov"}, "HR": {"var": "Pioneer 45S46, RH-725, RH-1975 (HAU), Advanta 414, Coral 432", "win": "10 Oct – 30 Oct"}, "BR": {"var": "Pioneer 45S46, Top-44, Rajendra Sufalam, Pusa Bold, Giriraj", "win": "15 Oct – 10 Nov"}, "WB": {"var": "Pioneer 45S46, Binoy (B-9), Panchali, Bhagirathi", "win": "20 Oct – 15 Nov"}, "AS": {"var": "Pioneer 45S46, TS-36, TS-38 (Toria), PM-28", "win": "15 Oct – 15 Nov"}, "CG": {"var": "Pioneer 45S46, Chhattisgarh Sarson-1, Pusa Mustard-28", "win": "15 Oct – 5 Nov"}, "JH": {"var": "Pioneer 45S46, Shivani, Pusa Bold, Giriraj", "win": "15 Oct – 5 Nov"}}, "info": {"win": "10 Oct – 25 Oct", "seed": 1.5, "spc": "30–45 × 12 cm", "var": "Pioneer 45S46, Advanta 414, Coral 432, Bayer 5222, Padmavati Gold, RH-725, Giriraj", "yld": {"en": "7–11 Q/ac", "hi": "7–11 क्विं./एकड़"}, "treat": {"en": "Metalaxyl 35% WS 6g/kg [Metal-D] + Imidacloprid 70% WS 5g/kg [Gaucho]", "hi": "मेटालैक्सिल 6g/kg [Metal-D] + इमिडाक्लोप्रिड 5g/kg [Gaucho]"}}, "ferts": [{"n": {"en": "SSP (16%P, 11%S)", "hi": "एस.एस.पी."}, "kg": 100, "bag": 50, "w": {"en": "Basal for oil % (or 35kg DAP+10kg S)", "hi": "तेल % हेतु बुवाई पर"}}, {"n": {"en": "Urea", "hi": "यूरिया"}, "kg": 45, "bag": 45, "w": {"en": "At 1st irrigation (30–35 DAS)", "hi": "पहली सिंचाई (30–35 दिन)"}}], "cards": [{"id": "mustard_white_rust", "kind": "disease", "stg": "40–85 DAS", "organ": "leaf", "organLbl": {"en": "Leaf Underside", "hi": "पत्ती निचली सतह"}, "phi": "25d", "assetBase": "mustard-white-rust", "t": {"en": "White Rust & Alternaria Blight", "hi": "सफेद रतुआ व अल्टरनेरिया झुलसा"}, "sym": {"en": "Chalky white blisters under leaves, twisted floral 'stagheads' & dark concentric pod spots. ETL: First lower-leaf pustules in fog.", "hi": "पत्ती के नीचे सफेद फफोले, फूली विकृत टहनी (स्टैगहेड) व काले गोल धब्बे। कोहरे में पहले फफोले पर स्प्रे।"}, "ipm": {"en": "Thin plants to 12–15 cm for airflow; clip and bury swollen floral stagheads before spores drop.", "hi": "हवा-धूप हेतु पौधों की थिनिंग करें व विकृत स्टैगहेड टहनियां काटकर दबाएं।"}, "look": {"en": "Not Powdery Mildew (dry floury dust on upper surface, not raised blisters below).", "hi": "छाछ्या से अलग (उसमें ऊपरी सतह पर आटे जैसा पाउडर होता है)।"}, "meds": [{"tech": "Metalaxyl 8% + Mancozeb 64% WP", "grp": "FRAC 4+M03", "acre": 500, "unit": "g", "water": 200, "brands": ["Ridomil Gold (Syngenta)", "Matco (Indofil)", "Unilax (UPL)"]}, {"tech": "Mancozeb 75% WP", "grp": "FRAC M03", "acre": 600, "unit": "g", "water": 200, "brands": ["Indofil M-45", "Dhanuka M-45", "Dithane M-45"]}]}, {"id": "mustard_aphid", "kind": "pest", "stg": "50–85 DAS", "organ": "pod", "organLbl": {"en": "Flower Twig", "hi": "फूल टहनी"}, "phi": "21–35d", "assetBase": "mustard-aphid", "t": {"en": "Mustard Aphid (Chepa) & Painted Bug", "hi": "माहू (चेपा) व पेंटेड बग"}, "sym": {"en": "Dense greenish-grey soft aphids coating shoots/pods with sticky honeydew. ETL: 20–25 aphids/10cm twig or >20% plants.", "hi": "कलियों व फलियों पर माहू का घना जमाव व चिपचिपापन। सीमा: 20–25 माहू/10 सेमी टहनी।"}, "ipm": {"en": "Mid-Oct sowing escapes peak wave; 12 yellow sticky traps/ac; spray after 3:30 PM to protect honeybees & ladybirds.", "hi": "अक्टूबर मध्य बुवाई; 12 पीले ट्रैप/एकड़; मधुमक्खी सुरक्षा हेतु शाम 3:30 बजे बाद ही स्प्रे करें।"}, "look": {"en": "Not frost burn (blackened pods without live aphid clusters).", "hi": "पाला नुकसान में जीवित माहू कॉलोनी नहीं होती।"}, "meds": [{"tech": "Thiamethoxam 25% WG", "grp": "IRAC 4A", "acre": 40, "unit": "g", "water": 180, "brands": ["Actara (Syngenta)", "Areva (Dhanuka)", "Maxima (PI)"]}, {"tech": "Imidacloprid 17.8% SL", "grp": "IRAC 4A", "acre": 55, "unit": "ml", "water": 200, "brands": ["Confidor (Bayer)", "Mida (Tata)", "Media (Dhanuka)"]}, {"tech": "Dimethoate 30% EC", "grp": "IRAC 1B", "acre": 250, "unit": "ml", "water": 200, "brands": ["Tafgor (Tata Rallis)", "Rogor (FMC)"]}]}]} };
const _BOOT_RJ_PACK   = {"code": "RJ", "name": {"en": "Rajasthan", "hi": "राजस्थान"}, "belts": [{"id": "all", "en": "All (41)", "hi": "सभी (41)"}, {"id": "ms", "en": "🏜️ Marwar/Shekh.", "hi": "🏜️ मारवाड़/शेखावाटी"}, {"id": "hm", "en": "🌿 Hadoti/Mewar", "hi": "🌿 हाड़ौती/मेवाड़"}], "landUnits": [{"val": 1, "en": "Acre", "hi": "एकड़"}, {"val": 0.625, "en": "Pucca Bigha", "hi": "पक्का बीघा"}, {"val": 0.4, "en": "Kaccha Bigha", "hi": "कच्चा बीघा"}, {"val": 2.471, "en": "Hectare", "hi": "हेक्टेयर"}], "zones": {"IIIA": {"n": "III-A Semi-Arid East", "r": "500–700 mm", "soil": "Sierozem Loam", "sau": "SKNAU Jobner / RARI Durgapura Jaipur Belt", "c": ["wheat", "mustard", "gram", "tomato", "bajra", "groundnut", "barley", "jowar", "sesame", "moong", "urad", "pea", "onion", "cauliflower", "melon", "chilli", "brinjal", "okra", "cucurbits", "methi", "coriander", "kinnow"], "rabi": {"en": "Jaipur-Ajmer-Tonk-Dausa Rabi Watch: scout Wheat Yellow Rust in Jan fog, Mustard Aphid on 10cm shoots & Gram Pod Borer at flowering.", "hi": "जयपुर-अजमेर-टोंक-दौसा रबी अलर्ट: जनवरी कोहरे में गेहूं पीला रतुआ, सरसों माहू (चेपा) व चने में फली छेदक की नियमित जांच करें।"}, "kharif": {"en": "Groundnut White Grub & Bajra/Maize belt: use Gaucho seed coat in Groundnut (Chomu/Dausa sandy pockets) & watch Tikka leaf spot.", "hi": "मूंगफली सफेद लट व टिक्का रोग अलर्ट: रेतीली दोमट मिट्टी में मूंगफली बीज उपचार (Gaucho + Raxil) जरूर करें।"}, "tip": {"en": "Balanced DAP + Sulphur in Mustard/Groundnut and 21-day CRI irrigation in Wheat maximise Zone III-A returns.", "hi": "तिलहन में सल्फर/SSP तथा गेहूं में 21 दिन (CRI अवस्था) पर पहली सिंचाई व यूरिया सर्वोत्तम उपज देते हैं।"}, "monthlyRainMm": [7, 8, 6, 5, 15, 54, 196, 188, 76, 11, 3, 4]}}, "districts": [{"en": "Jaipur", "hi": "जयपुर", "z": "IIIA", "b": "other", "lat": 26.9124, "lon": 75.7873}], "apmc": {"Jaipur": {"en": "Jaipur (Kukarkheda/Bassi) APMC", "hi": "जयपुर (कूकरखेड़ा/बस्सी) मंडी", "off": {"bajra": 0, "mustard": 25, "wheat": 16, "tomato": 120, "pea": 180, "cauliflower": 95, "melon": 80, "okra": 110}}}};

async function syncMasterCatalogs(){
  try {
    const [sRes, cRes] = await Promise.all([
      fetch("./data/states/registry.json"),
      fetch("./data/crops/catalog.json")
    ]);
    if(sRes && sRes.ok){
      const sj = await sRes.json();
      if(sj && Array.isArray(sj.states) && sj.states.length) STATE_REGISTRY = sj.states;
    }
    if(cRes && cRes.ok){
      const cj = await cRes.json();
      if(cj && Array.isArray(cj.crops) && cj.crops.length) CROP_CATALOG = cj.crops;
    }
  } catch(e){}
}

function synthesizeStatePackFromRegistry(reg){
  const zKey = reg.code + "_MAIN";
  const annualMm = (reg.rain || []).reduce((a, b) => a + b, 0);
  const uList = [{ val: 1, en: "Acre", hi: "एकड़" }];
  if(reg.unit && reg.unit !== "Acre" && reg.uMult && reg.uMult !== 1){
    uList.push({ val: reg.uMult, en: reg.unit, hi: reg.unit });
  }
  uList.push({ val: 2.471, en: "Hectare", hi: "हेक्टेयर" });

  return {
    code: reg.code,
    name: { en: reg.en, hi: reg.hi },
    belts: [{ id: "all", en: "All " + reg.en, hi: "संपूर्ण " + reg.hi }],
    landUnits: uList,
    zones: {
      [zKey]: {
        n: reg.en + " Agro-Climatic Zone",
        r: annualMm + " mm",
        soil: "Regional Alluvial / Loam",
        sau: reg.en + " SAU / ICAR-KVK Advisory",
        c: reg.crops || ["wheat","paddy","mustard","maize","gram"],
        monthlyRainMm: reg.rain || [10,10,10,15,30,120,250,240,140,35,10,8],
        rabi: {
          en: reg.en + " Rabi Watch: monitor morning fog/dew foliar blights, rusts & aphid colonies; schedule stage-critical irrigations.",
          hi: reg.hi + " रबी सलाह: कोहरे व ओस में झुलसा, रतुआ व माहू की निगरानी रखें तथा क्रांतिक अवस्था पर सिंचाई करें।"
        },
        kharif: {
          en: reg.en + " Kharif Watch: maintain open field drainage during heavy monsoon spells & monitor pheromone traps weekly.",
          hi: reg.hi + " खरीफ सलाह: भारी बारिश में खेत से जल निकासी रखें व साप्ताहिक फेरोमोन ट्रैप जांचें।"
        },
        tip: {
          en: "Apply basal fertilizers per Soil Health Card & verify CIB&RC crop label doses at your licensed counter.",
          hi: "मृदा स्वास्थ्य कार्ड अनुसार संतुलित खाद दें व काउंटर पर CIB&RC लेबल खुराक मिलाएं।"
        }
      }
    },
    districts: [
      { en: reg.en + " Region", hi: reg.hi + " क्षेत्र", z: zKey, b: "all", lat: reg.lat, lon: reg.lon }
    ],
    apmc: {}
  };
}

async function loadStatePackByCode(code){
  const cleanCode = String(code || "RJ").toUpperCase();
  if(_statePackCache[cleanCode]) return _statePackCache[cleanCode];

  const reg = STATE_REGISTRY.find(s => s.code === cleanCode) || STATE_REGISTRY[0];
  if(reg && reg.hasPack){
    try {
      const res = await fetch(`./data/states/${cleanCode}.json`);
      if(res && res.ok){
        const pack = await res.json();
        _statePackCache[cleanCode] = pack;
        return pack;
      }
    } catch(e){}
  }
  if(cleanCode === "RJ") return _BOOT_RJ_PACK;
  const synth = synthesizeStatePackFromRegistry(reg);
  _statePackCache[cleanCode] = synth;
  return synth;
}

function applyCropStateOverride(rawCrop, stCode){
  if(!rawCrop) return null;
  const ov = rawCrop.stateOverrides && rawCrop.stateOverrides[stCode];
  if(!ov) return rawCrop;
  return {
    ...rawCrop,
    info: {
      ...rawCrop.info,
      var: ov.var || rawCrop.info.var,
      win: ov.win || rawCrop.info.win
    }
  };
}

function makeCatalogStubCrop(catItem){
  const cached = _rawCropCache[catItem.id];
  if(cached) return cached;
  return {
    id: catItem.id,
    icon: catItem.icon,
    category: catItem.category || "Cereals",
    season: catItem.season,
    name: catItem.name,
    mandi: catItem.mandi,
    isStub: true,
    info: {
      win: catItem.season.en,
      seed: 10,
      spc: "30 × 15 cm",
      var: "ICAR / SAU Recommended Varieties",
      yld: { en: "8–15 Q/ac", hi: "8–15 क्विं./एकड़" },
      treat: { en: "Loading full seed treatment & CIB&RC crop deck...", hi: "संपूर्ण बीज उपचार व फसल पन्ना लोड हो रहा है..." }
    },
    ferts: [
      { n: { en: "Basal NPK / DAP", hi: "बुवाई खाद" }, kg: 40, bag: 50, w: { en: "Per Soil Health Card", hi: "मृदा कार्ड अनुसार" } }
    ],
    cards: []
  };
}

async function ensureCropLoaded(cId, stCode){
  if(!_rawCropCache[cId]){
    try {
      const res = await fetch(`./data/crops/${encodeURIComponent(cId)}.json`);
      if(res && res.ok){
        _rawCropCache[cId] = await res.json();
      }
    } catch(e){}
  }
  const raw = _rawCropCache[cId] || makeCatalogStubCrop(CROP_CATALOG.find(x => x.id === cId) || CROP_CATALOG[0]);
  return applyCropStateOverride(raw, stCode);
}

async function preloadAllCatalogCropsInBackground(stCode){
  const ids = CROP_CATALOG.map(c => c.id).filter(id => !_rawCropCache[id]);
  await Promise.allSettled(ids.map(id => ensureCropLoaded(id, stCode)));
}

function rebuildActiveCropsListForState(stCode){
  return CROP_CATALOG.map(cat => {
    const raw = _rawCropCache[cat.id];
    return raw ? applyCropStateOverride(raw, stCode) : makeCatalogStubCrop(cat);
  });
}


let SEARCH_INDEX = null;
let _searchIndexPromise = null;

async function ensureSearchIndexLoaded(){
  if(SEARCH_INDEX) return SEARCH_INDEX;
  if(_searchIndexPromise) return _searchIndexPromise;
  _searchIndexPromise = fetch("./data/search-index.json")
    .then(r => (r && r.ok) ? r.json() : null)
    .then(j => {
      if(j && Array.isArray(j.items)) SEARCH_INDEX = j.items;
      return SEARCH_INDEX;
    })
    .catch(() => null);
  return _searchIndexPromise;
}
;

let _detectedApkUrl = null;
let _apkCheckDone = false;
async function checkApkAvailability(){
  if(typeof APP_CONFIG !== "undefined" && APP_CONFIG.apkDownloadUrl){
    _detectedApkUrl = APP_CONFIG.apkDownloadUrl;
    _apkCheckDone = true;
    return _detectedApkUrl;
  }
  if(_apkCheckDone) return _detectedApkUrl;
  _apkCheckDone = true;
  if(!location.protocol.startsWith("http")) return null;
  try {
    const res = await fetch("./Fasal-Panna.apk", { method: "HEAD" });
    const ct = (res.headers.get("content-type") || "").toLowerCase();
    if(res.ok && !ct.includes("text/html")){
      _detectedApkUrl = "./Fasal-Panna.apk";
    }
  } catch(e){}
  return _detectedApkUrl;
}

/* FASAL PANNA v12 — OFFLINE ISO QR & 3-TAB SHARE HUB */
const QR_V_TABLE = [
  null,
  [19,  7, 1, 19, 0,  0, []],
  [34, 10, 1, 34, 0,  0, [6, 18]],
  [55, 15, 1, 55, 0,  0, [6, 22]],
  [80, 20, 1, 80, 0,  0, [6, 26]],
  [108,26, 1,108, 0,  0, [6, 30]],
  [136,18, 2, 68, 0,  0, [6, 34]],
  [156,20, 2, 78, 0,  0, [6, 22, 38]],
  [194,24, 2, 97, 0,  0, [6, 24, 42]],
  [232,30, 2,116, 0,  0, [6, 26, 46]],
  [274,18, 2, 68, 2, 69, [6, 28, 50]]
];

const QR_GF = (() => {
  const exp = new Array(512).fill(0), log = new Array(256).fill(0);
  let x = 1;
  for(let i = 0; i < 255; i++){
    exp[i] = x; log[x] = i;
    x <<= 1; if(x & 0x100) x ^= 0x11d;
  }
  for(let i = 255; i < 512; i++) exp[i] = exp[i - 255];
  const mul = (a, b) => (a === 0 || b === 0) ? 0 : exp[log[a] + log[b]];
  const rsEncode = (data, ecLen) => {
    let g = [1];
    for(let i = 0; i < ecLen; i++){
      const ng = new Array(g.length + 1).fill(0), root = exp[i];
      for(let j = 0; j < g.length; j++){ ng[j] ^= g[j]; ng[j + 1] ^= mul(g[j], root); }
      g = ng;
    }
    const res = new Array(ecLen).fill(0);
    for(const b of data){
      const f = b ^ res[0];
      res.shift(); res.push(0);
      if(f !== 0) for(let j = 0; j < ecLen; j++) res[j] ^= mul(g[j + 1], f);
    }
    return res;
  };
  return { rsEncode };
})();

function buildQrMatrix(text){
  const raw = Array.from(new TextEncoder().encode(String(text || "")));
  let ver = 0;
  for(let v = 1; v <= 10; v++){
    if(raw.length + (v < 10 ? 2 : 3) <= QR_V_TABLE[v][0]){ ver = v; break; }
  }
  if(!ver) return null;
  const [totDcw, ecLen, nb1, dcw1, nb2, dcw2, aligns] = QR_V_TABLE[ver];
  const bits = [];
  const pushBits = (val, len) => { for(let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1); };
  pushBits(4, 4);
  pushBits(raw.length, ver < 10 ? 8 : 16);
  raw.forEach(b => pushBits(b, 8));
  pushBits(0, Math.min(4, totDcw * 8 - bits.length));
  while(bits.length % 8 !== 0) bits.push(0);

  const dataCw = [];
  for(let i = 0; i < bits.length; i += 8){
    let v = 0;
    for(let k = 0; k < 8; k++) v = (v << 1) | bits[i + k];
    dataCw.push(v);
  }
  let pi = 0;
  while(dataCw.length < totDcw) dataCw.push((pi++ % 2 === 0) ? 0xEC : 0x11);

  const blkD = [], blkE = [];
  let idx = 0;
  for(let i = 0; i < nb1; i++){ const b = dataCw.slice(idx, idx + dcw1); idx += dcw1; blkD.push(b); blkE.push(QR_GF.rsEncode(b, ecLen)); }
  for(let i = 0; i < nb2; i++){ const b = dataCw.slice(idx, idx + dcw2); idx += dcw2; blkD.push(b); blkE.push(QR_GF.rsEncode(b, ecLen)); }

  const finalCw = [], maxD = Math.max(dcw1, dcw2);
  for(let i = 0; i < maxD; i++) for(const b of blkD) if(i < b.length) finalCw.push(b[i]);
  for(let i = 0; i < ecLen; i++) for(const e of blkE) finalCw.push(e[i]);

  const size = ver * 4 + 17;
  const mat = Array.from({length: size}, () => new Array(size).fill(0));
  const isF = Array.from({length: size}, () => new Array(size).fill(false));
  const setF = (r, c, dark) => { if(r >= 0 && r < size && c >= 0 && c < size){ mat[r][c] = dark ? 1 : 0; isF[r][c] = true; } };

  const finder = (tr, tc) => {
    for(let dr = -1; dr <= 7; dr++) for(let dc = -1; dc <= 7; dc++){
      const in7 = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
      const on = in7 && (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
      setF(tr + dr, tc + dc, on);
    }
  };
  finder(0, 0); finder(0, size - 7); finder(size - 7, 0);

  for(let i = 8; i < size - 8; i++){ setF(6, i, i % 2 === 0); setF(i, 6, i % 2 === 0); }
  for(const ar of aligns) for(const ac of aligns){
    if((ar === 6 && ac === 6) || (ar === 6 && ac === size - 7) || (ar === size - 7 && ac === 6)) continue;
    for(let dr = -2; dr <= 2; dr++) for(let dc = -2; dc <= 2; dc++) setF(ar + dr, ac + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1);
  }
  for(let i = 0; i < 9; i++) if(i !== 6){ if(!isF[8][i]) setF(8, i, false); if(!isF[i][8]) setF(i, 8, false); }
  for(let i = 0; i < 8; i++){ if(!isF[8][size - 1 - i]) setF(8, size - 1 - i, false); if(!isF[size - 1 - i][8]) setF(size - 1 - i, 8, false); }
  setF(size - 8, 8, true);

  if(ver >= 7){
    let rem = ver << 12;
    for(let i = 5; i >= 0; i--) if(rem & (1 << (i + 12))) rem ^= (0x1f25 << i);
    const vbits = (ver << 12) | rem;
    for(let i = 0; i < 18; i++){
      const bit = ((vbits >> i) & 1) === 1, r = Math.floor(i / 3), c = size - 11 + (i % 3);
      setF(r, c, bit); setF(c, r, bit);
    }
  }

  const allBits = [];
  finalCw.forEach(cw => { for(let i = 7; i >= 0; i--) allBits.push((cw >> i) & 1); });
  let bi = 0, up = true;
  for(let col = size - 1; col > 0; col -= 2){
    if(col === 6) col--;
    for(let step = 0; step < size; step++){
      const r = up ? (size - 1 - step) : step;
      for(let dc = 0; dc >= -1; dc--){
        const c = col + dc;
        if(!isF[r][c]){
          let bit = bi < allBits.length ? allBits[bi++] : 0;
          if((r + c) % 2 === 0) bit ^= 1;
          mat[r][c] = bit;
        }
      }
    }
    up = !up;
  }

  /* Format bits for ECC Level L (01) + Mask 0 (000) -> data = 0b01000 = 8 */
  let frem = 8 << 10;
  for(let i = 4; i >= 0; i--) if(frem & (1 << (i + 10))) frem ^= (0x537 << i);
  const fbits = ((8 << 10) | frem) ^ 0x5412;
  for(let i = 0; i < 6; i++) setF(8, i, ((fbits >> (14 - i)) & 1) === 1);
  setF(8, 7, ((fbits >> 8) & 1) === 1);
  setF(8, 8, ((fbits >> 7) & 1) === 1);
  setF(7, 8, ((fbits >> 6) & 1) === 1);
  for(let i = 0; i < 6; i++) setF(5 - i, 8, ((fbits >> (5 - i)) & 1) === 1);
  for(let i = 0; i < 7; i++) setF(size - 1 - i, 8, ((fbits >> (14 - i)) & 1) === 1);
  for(let i = 0; i < 8; i++) setF(8, size - 8 + i, ((fbits >> (7 - i)) & 1) === 1);
  return mat;
}

function drawQrToCanvas(canvas, urlText, targetPx = 160, darkColor = "#0f172a"){
  if(!canvas) return;
  const mat = buildQrMatrix(urlText) || buildQrMatrix(urlText.split("#")[0]);
  const ctx = canvas.getContext("2d");
  if(!mat){
    canvas.width = targetPx; canvas.height = targetPx;
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, targetPx, targetPx);
    return;
  }
  const pad = 3;
  const totalMods = mat.length + pad * 2;
  const cell = Math.max(2, Math.floor(targetPx / totalMods));
  const actualPx = totalMods * cell;
  canvas.width = actualPx;
  canvas.height = actualPx;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, actualPx, actualPx);
  ctx.fillStyle = darkColor;
  for(let r = 0; r < mat.length; r++){
    for(let c = 0; c < mat.length; c++){
      if(mat[r][c]) ctx.fillRect((c + pad) * cell, (r + pad) * cell, cell, cell);
    }
  }
}

/* =======================================================================
   UNIFIED 3-MODE SHARE HUB:
   1) 'page' -> Current Panna Card
   2) 'crop' -> Whole Crop A-to-Z Profile (Seed + Fert + All Pests/Diseases)
   3) 'app'  -> Share Fasal Panna App + Offline QR Standee
   ======================================================================= */
let shareMode = "page"; // "page" | "crop" | "app"
let lastOpenedBmKey = null;

function getActiveShareCropId(){
  const curItem = currentDeckKeys[curSlide];
  return (curItem && curItem.cropId) ? curItem.cropId : cropId;
}

function getAppShareBaseUrl(){
  const base = getCleanBaseOriginPath();
  const distEn = document.getElementById("dist")?.value || "Jaipur";
  const partner = getActivePartner(distEn);
  if(partner && partner.fromUrl && partner.shop){
    const qp = new URLSearchParams();
    qp.set("shop", partner.shop);
    if(partner.phone) qp.set("phone", partner.phone);
    if(partner.loc) qp.set("loc", partner.loc);
    return `${base}?${qp.toString()}`;
  }
  return base;
}

function getCropShareUrl(cId){
  return `${getAppShareBaseUrl()}#state=${encodeURIComponent(stateCode)}&crop=${encodeURIComponent(cId)}`;
}

function buildWholeCropPayload(cId){
  const c = CROPS.find(x => x.id === cId) || CROPS[0];
  const dist = DISTRICTS.find(d => d.en === document.getElementById("dist").value) || DISTRICTS[0];
  const rawArea = parseFloat(document.getElementById("area").value) || 1;
  const unitSel = document.getElementById("unit").selectedOptions[0];
  const unitMult = parseFloat(unitSel.value) || 1;
  const unitLabel = unitSel.getAttribute(lang === "hi" ? "data-hi" : "data-en") || "Acre";
  const a = rawArea * unitMult;
  const tankL = parseFloat(document.getElementById("tank").value) || 15;
  const seedKg = (typeof formatSeedDisp === "function") ? formatSeedDisp(c.info.seed, a, c.info.seedUnit) : ((c.info.seed * a).toFixed(c.info.seed < 3 ? 2 : 1) + " kg");
  const url = getCropShareUrl(c.id);

  const fertLines = c.ferts.map(f => {
    const kg = (f.kg * a).toFixed(0);
    const bags = (f.kg * a / f.bag).toFixed(1);
    return `  • ${f.n[lang]}: ${kg} kg (${bags} ${lang==="en"?"bag":"बोरी"}) — ${f.w[lang]}`;
  }).join("\n");

  const pestLines = c.cards.map((s, idx) => {
    const mIdx = medChoice[s.id] || 0;
    const m = s.meds[mIdx] || s.meds[0];
    const tot = (m.acre * a).toFixed(m.acre < 1 ? 2 : 0);
    const perP = m.water ? `${Math.max(1, Math.round((m.acre * tankL) / m.water))} ${m.unit}/${tankL}L` : (lang==="en"?"Soil mix":"मिट्टी में");
    const br = (m.brands || []).slice(0, 2).join(", ");
    return `${idx + 1}. ${s.kind==='pest'?'🐛':'🍄'} *${s.t[lang]}* (${s.stg})\n   • ${lang==="en"?"IPM":"बचाव"}: ${s.ipm[lang]}\n   • ${lang==="en"?"Rx":"दवा"}: ${m.tech} [${br}] → *${perP}* (${lang==="en"?"Total":"कुल"}: ${tot} ${m.unit} | PHI: ${s.phi})`;
  }).join("\n\n");

  const header = lang === "en"
    ? `*Fasal Panna — Complete ${c.name.en} Crop Profile*\n📍 ${dist.en} | 📐 ${rawArea} ${unitLabel} | 🪣 ${tankL}L Tank`
    : `*फ़सल पन्ना — संपूर्ण ${c.name.hi} फसल गाइड*\n📍 ${dist.hi} | 📐 ${rawArea} ${unitLabel} | 🪣 ${tankL}L टंकी`;

  const seedSec = lang === "en"
    ? `\n\n🌱 *1. Seed & Sowing (${c.info.win})*\n  • Varieties: ${c.info.var}\n  • Seed Qty: ${seedKg} (${c.info.spc})\n  • Seed Coat: ${c.info.treat.en}`
    : `\n\n🌱 *1. बीज व बुवाई (${c.info.win})*\n  • किस्में: ${c.info.var}\n  • कुल बीज: ${seedKg} (${c.info.spc})\n  • बीज उपचार: ${c.info.treat.hi}`;

  const fertSec = lang === "en"
    ? `\n\n🧪 *2. Fertilizer Schedule*\n${fertLines}`
    : `\n\n🧪 *2. खाद एवं उर्वरक तालिका*\n${fertLines}`;

  const spraySec = lang === "en"
    ? `\n\n🛡️ *3. Pest & Disease Protection*\n${pestLines}`
    : `\n\n🛡️ *3. प्रमुख कीट व रोग सुरक्षा*\n${pestLines}`;

  const text = header + seedSec + fertSec + spraySec + partnerFooterLine(dist.en);
  return {
    mode: "crop",
    title: lang === "en" ? `Fasal Panna — Complete ${c.name.en} Profile` : `फ़सल पन्ना — संपूर्ण ${c.name.hi} गाइड`,
    text,
    url,
    cropObj: c,
    ctx: { dist, rawArea, unitLabel, a, tankL, seedKg }
  };
}

function buildAppSharePayload(){
  const dist = DISTRICTS.find(d => d.en === document.getElementById("dist").value) || DISTRICTS[0];
  const partner = getActivePartner(dist.en);
  const url = getAppShareBaseUrl();
  const cropListEn = CROPS.map(x => x.name.en).join(", ");
  const cropListHi = CROPS.map(x => x.name.hi).join(", ");

  const text = lang === "en"
    ? `*Fasal Panna (फ़सल पन्ना) — Free ${getActiveStateName("en")} Crop, Weather & Spray App* 🌾📲\n\n✅ *${CROPS.length} Major Crops:* ${cropListEn}\n✅ *Exact Bigha / Acre Calculator:* Seed kg, Fertilizer bags & 15L/16L/500L spray tank doses\n✅ *Visual Pest & Disease IPM:* Molecules + Popular Private Company Brands\n✅ *Works Offline in the Field:* No login required${partner ? "\n🏪 Shared via: " + partner.shop + (partner.loc ? " ("+partner.loc+")" : "") : ""}\n\nOpen or install directly:`
    : `*फ़सल पन्ना (Fasal Panna) — ${getActiveStateName("hi")} किसान फसल, मौसम व स्प्रे गाइड* 🌾📲\n\n✅ *${CROPS.length} प्रमुख फसलें:* ${cropListHi}\n✅ *सटीक बीघा / एकड़ हिसाब:* बीज मात्रा, खाद बोरी व 15L/16L/500L टंकी खुराक\n✅ *कीट व रोग पहचान (IPM):* टेक्निकल दवा + प्रमुख प्राइवेट कंपनी ब्रांड\n✅ *खेत में बिना इंटरनेट (Offline) चले:* कोई लॉगिन नहीं${partner ? "\n🏪 सौजन्य: " + partner.shop + (partner.loc ? " ("+partner.loc+")" : "") : ""}\n\nसीधे खोलें व फोन में सेव करें:`;

  return {
    mode: "app",
    title: lang === "en" ? "Fasal Panna — Rajasthan Crop & Spray Guide" : "फ़सल पन्ना — राजस्थान फसल व स्प्रे गाइड",
    text,
    url,
    distEn: dist.en
  };
}

function refreshShareSheetUI(){
  const activeCId = getActiveShareCropId();
  const c = CROPS.find(x => x.id === activeCId) || CROPS[0];

  /* Update 3 tab labels */
  document.getElementById("lblTabPage").textContent = lang === "en" ? "This Page" : "यह पन्ना";
  document.getElementById("lblTabCrop").textContent = lang === "en" ? `Full ${c.name.en}` : `पूरी ${c.name.hi}`;
  document.getElementById("lblTabApp").textContent  = lang === "en" ? "Share App" : "ऐप व QR";

  ["Page","Crop","App"].forEach(k => {
    document.getElementById("shTab" + k).classList.toggle("on", shareMode === k.toLowerCase());
  });

  const qrBox = document.getElementById("qrStandeeBox");
  const shInstall = document.getElementById("shInstallBtn");
  const shApk = document.getElementById("shApkBtn");
  if(shApk) shApk.style.display = "none";

  if(shareMode === "page"){
    const curItem = currentDeckKeys[curSlide];
    const fallbackKey = curItem ? `${curItem.cropId}::${curItem.cardId}` : `${c.id}::blueprint`;
    const key = (lastOpenedBmKey && sharePayloads[lastOpenedBmKey]) ? lastOpenedBmKey : fallbackKey;
    activeSharePayload = sharePayloads[key] || buildWholeCropPayload(c.id);

    document.getElementById("shShareTitle").textContent = lang === "en" ? "📤 Share Current Panna" : "📤 यह फ़सल पन्ना शेयर करें";
    qrBox.classList.remove("show");
    shInstall.style.display = "none";

    document.getElementById("lblWaMain").textContent  = "WhatsApp";
    document.getElementById("subWaMain").textContent  = lang === "en" ? "Send this page" : "यह पन्ना भेजें";
    document.getElementById("lblCopyLink").textContent= lang === "en" ? "Copy Page Link" : "पन्ना लिंक कॉपी";
    document.getElementById("subCopyLink").textContent= lang === "en" ? "Opens exact card" : "सीधा यही पन्ना खुलेगा";
    document.getElementById("lblShareImg").textContent= lang === "en" ? "Visual Panna (PNG)" : "पन्ना पर्ची (PNG)";
    document.getElementById("subShareImg").textContent= lang === "en" ? "Single card image" : "इस पन्ने का चित्र";
    document.getElementById("lblCopyTxt").textContent = lang === "en" ? "Copy Prescription Text" : "सलाह टेक्स्ट कॉपी करें";

  } else if(shareMode === "crop"){
    activeSharePayload = buildWholeCropPayload(c.id);
    document.getElementById("shShareTitle").textContent = lang === "en"
      ? `🌾 Share Full ${c.name.en} Profile`
      : `🌾 संपूर्ण ${c.name.hi} प्रोफ़ाइल शेयर करें`;

    qrBox.classList.add("show");
    shInstall.style.display = "none";
    drawQrToCanvas(document.getElementById("appQrCanvas"), activeSharePayload.url, 160, "#14532d");
    document.getElementById("qrCardTitle").textContent = lang === "en"
      ? `${c.icon} ${c.name.en} — Complete Crop QR`
      : `${c.icon} ${c.name.hi} — संपूर्ण फसल QR`;
    document.getElementById("qrCardDesc").textContent = lang === "en"
      ? `Scan to open all ${c.cards.length + 2} ${c.name.en} pages (Seed, Fertilizer & ${c.cards.length} Pest/Disease guides).`
      : `स्कैन करने पर ${c.name.hi} के सभी ${c.cards.length + 2} पन्ने (बीज, खाद व कीट/रोग) सीधे खुलेंगे।`;
    document.getElementById("qrUrlTag").textContent = activeSharePayload.url;

    document.getElementById("lblWaMain").textContent  = lang === "en" ? "WhatsApp Full Crop" : "WhatsApp पूरी गाइड";
    document.getElementById("subWaMain").textContent  = lang === "en" ? "A-to-Z crop guide" : "बीज+खाद+स्प्रे पैकेज";
    document.getElementById("lblCopyLink").textContent= lang === "en" ? "Copy Crop Link" : "फसल लिंक कॉपी";
    document.getElementById("subCopyLink").textContent= lang === "en" ? `Opens ${c.name.en} deck` : `${c.name.hi} गाइड खुलेगी`;
    document.getElementById("lblShareImg").textContent= lang === "en" ? "Full Crop Chart (PNG)" : "फसल चार्ट (PNG)";
    document.getElementById("subShareImg").textContent= lang === "en" ? "1-page visual poster" : "पूरी फसल का चार्ट";
    document.getElementById("lblCopyTxt").textContent = lang === "en" ? "Copy Complete Crop Profile" : "पूरी फसल गाइड कॉपी करें";

  } else {
    activeSharePayload = buildAppSharePayload();
    document.getElementById("shShareTitle").textContent = lang === "en"
      ? "📲 Share Fasal Panna App & QR"
      : "📲 फ़सल पन्ना ऐप शेयर व QR";

    qrBox.classList.add("show");
    shInstall.style.display = "inline-flex";
    checkApkAvailability().then(u => {
      if(u && shApk && shareMode === "app"){
        shApk.href = u;
        const lEl = document.getElementById("lblApkDl");
        if(lEl) lEl.textContent = lang === "en" ? "Download APK" : "APK डाउनलोड";
        shApk.style.display = "inline-flex";
      }
    });
    drawQrToCanvas(document.getElementById("appQrCanvas"), activeSharePayload.url, 160, "#0f172a");
    document.getElementById("qrCardTitle").textContent = lang === "en"
      ? "Scan to Open Fasal Panna"
      : "स्कैन कर फ़सल पन्ना खोलें";
    document.getElementById("qrCardDesc").textContent = lang === "en"
      ? "Works 100% offline after first open — show this QR to any farmer or counter visitor."
      : "पहली बार खुलने के बाद बिना इंटरनेट चलता है — पास खड़े किसान भाई को स्कैन कराएं।";
    document.getElementById("qrUrlTag").textContent = activeSharePayload.url;

    document.getElementById("lblWaMain").textContent  = lang === "en" ? "WhatsApp Invite" : "WhatsApp आमंत्रण";
    document.getElementById("subWaMain").textContent  = lang === "en" ? "Invite farmers/groups" : "किसान ग्रुप में भेजें";
    document.getElementById("lblCopyLink").textContent= lang === "en" ? "Copy App Link" : "ऐप लिंक कॉपी";
    document.getElementById("subCopyLink").textContent= lang === "en" ? "Share anywhere" : "कहीं भी पेस्ट करें";
    document.getElementById("lblShareImg").textContent= lang === "en" ? "QR Standee (PNG)" : "QR पोस्टर (PNG)";
    document.getElementById("subShareImg").textContent= lang === "en" ? "Counter QR poster" : "दुकान/ग्रुप QR पोस्टर";
    document.getElementById("lblCopyTxt").textContent = lang === "en" ? "Copy Invite Message" : "आमंत्रण संदेश कॉपी";
  }

  document.getElementById("sharePreviewBox").textContent = `${activeSharePayload.text}\n🔗 ${activeSharePayload.url}`;
  document.getElementById("waDirectLink").href = `https://wa.me/?text=${encodeURIComponent(activeSharePayload.text + "\n🔗 " + activeSharePayload.url)}`;
}

function switchShareMode(mode){
  shareMode = mode;
  refreshShareSheetUI();
}

function openShareFor(bmKey){
  lastOpenedBmKey = bmKey;
  shareMode = "page";
  refreshShareSheetUI();
  openSheet("shareSheet");
}

function openCropProfileShare(){
  if(viewMode === "saved") viewMode = "crop";
  shareMode = "crop";
  refreshShareSheetUI();
  openSheet("shareSheet");
}

function openAppShare(){
  shareMode = "app";
  refreshShareSheetUI();
  openSheet("shareSheet");
}

function shareActiveVisualPng(){
  if(shareMode === "crop") return shareWholeCropPosterPng();
  if(shareMode === "app")  return shareAppQrStandeePng();
  return shareVisualCardPng();
}

async function shareViaSystem(){
  if(!activeSharePayload) return;
  const cleanUrl = String(activeSharePayload.url || "https://fasalpanna.in/").trim();
  const cleanText = String(activeSharePayload.text || "")
    .replace(cleanUrl, "")
    .replace(/\n+\s*🔗?\s*$/, "")
    .trim();
  if(navigator.share){
    try {
      await navigator.share({
        title: activeSharePayload.title,
        text: cleanText,
        url: cleanUrl
      });
      closeSheets();
    } catch(err){
      if(err && err.name !== "AbortError") copyCardLink();
    }
  } else {
    copyFullText();
  }
}

async function copyCardLink(){
  if(!activeSharePayload) return;
  try {
    await navigator.clipboard.writeText(activeSharePayload.url);
    showToast(lang==="en" ? "🔗 Link Copied!" : "🔗 लिंक कॉपी हो गया!");
  } catch(e){
    prompt(lang==="en" ? "Copy link:" : "लिंक कॉपी करें:", activeSharePayload.url);
  }
}

async function copyFullText(){
  if(!activeSharePayload) return;
  const full = `${activeSharePayload.text}\n🔗 ${activeSharePayload.url}`;
  try {
    await navigator.clipboard.writeText(full);
    showToast(lang==="en" ? "📋 Copied to Clipboard!" : "📋 कॉपी हो गया!");
  } catch(e){
    prompt("Copy text:", full);
  }
}

function wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight, maxLines){
  const words = String(text || "").split(" ");
  let line = "", count = 0;
  for(let n = 0; n < words.length; n++){
    const testLine = line + words[n] + " ";
    if(ctx.measureText(testLine).width > maxWidth && n > 0){
      ctx.fillText(line.trim(), x, y);
      line = words[n] + " ";
      y += lineHeight;
      count++;
      if(maxLines && count >= maxLines - 1){
        line = words.slice(n).join(" ");
        if(ctx.measureText(line).width > maxWidth) line = line.slice(0, 52) + "...";
        break;
      }
    } else {
      line = testLine;
    }
  }
  ctx.fillText(line.trim(), x, y);
  return y + lineHeight;
}

async function exportOrShareCanvas(canvas, fname, shareTitle, shareUrl, toastMsg){
  canvas.toBlob(async blob => {
    if(!blob) return;
    const file = new File([blob], fname, {type:"image/png"});
    if(navigator.canShare && navigator.canShare({files:[file]})){
      try {
        await navigator.share({files:[file], title:shareTitle, text:shareUrl});
        return;
      } catch(e){}
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = fname;
    a.click();
    showToast(toastMsg);
  }, "image/png");
}

/* 1) Single Page Visual Slip PNG */
async function shareVisualCardPng(){
  if(!activeSharePayload || !activeSharePayload.slip) return;
  const sl = activeSharePayload.slip;
  const partner = getActivePartner(sl.dist);
  const canvas = document.createElement("canvas");
  canvas.width = 720;
  canvas.height = partner ? 870 : 820;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#f1f5f9";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = "#14532d";
  ctx.fillRect(0, 0, 720, 128);
  ctx.fillStyle = "#dc2626";
  ctx.fillRect(36, 24, 112, 26);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 14px sans-serif";
  ctx.fillText("FASAL PANNA", 46, 42);
  ctx.font = "bold 30px sans-serif";
  ctx.fillText(`Fasal Panna — ${getActiveStateName("en")}`, 36, 85);
  ctx.fillStyle = "#bbf7d0";
  ctx.font = "bold 18px sans-serif";
  const gPin = ((geoState.source==="gps"||geoState.source==="sim") && geoState.stampShares && typeof geoState.lat==="number") ? `  •  GPS ${formatCoordsShort(geoState.lat,geoState.lon)}` : "";
  ctx.fillText(`${sl.dist}  •  ${sl.crop}  •  ${sl.area}${gPin}`, 36, 113);

  /* Mini Offline QR in Header Right */
  const qrTmp = document.createElement("canvas");
  drawQrToCanvas(qrTmp, activeSharePayload.url, 96, "#0f172a");
  ctx.drawImage(qrTmp, 602, 16, 94, 94);

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(28, 146, 664, 608);
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 2;
  ctx.strokeRect(28, 146, 664, 608);

  ctx.fillStyle = "#991b1b";
  ctx.font = "bold 17px sans-serif";
  ctx.fillText(sl.badge.toUpperCase(), 52, 184);
  ctx.fillStyle = "#0f172a";
  ctx.font = "bold 27px sans-serif";
  let y = wrapCanvasText(ctx, sl.headline, 52, 222, 616, 34, 2);

  ctx.fillStyle = "#fef2f2";
  ctx.fillRect(52, y + 6, 616, 108);
  ctx.fillStyle = "#dc2626";
  ctx.fillRect(52, y + 6, 6, 108);
  ctx.fillStyle = "#991b1b";
  ctx.font = "bold 16px sans-serif";
  ctx.fillText(lang==="en" ? "SYMPTOM & THRESHOLD:" : "मुख्य पहचान व सीमा:", 70, y + 32);
  ctx.fillStyle = "#1e293b";
  ctx.font = "18px sans-serif";
  wrapCanvasText(ctx, sl.line1, 70, y + 58, 582, 25, 2);
  y += 130;

  ctx.fillStyle = "#f0fdf4";
  ctx.fillRect(52, y, 616, 98);
  ctx.fillStyle = "#16a34a";
  ctx.fillRect(52, y, 6, 98);
  ctx.fillStyle = "#166534";
  ctx.font = "bold 16px sans-serif";
  ctx.fillText(lang==="en" ? "FIRST-LINE IPM / CARE:" : "प्रथम बचाव / प्रबंधन:", 70, y + 26);
  ctx.fillStyle = "#1e293b";
  ctx.font = "18px sans-serif";
  wrapCanvasText(ctx, sl.line2, 70, y + 52, 582, 24, 2);
  y += 116;

  ctx.fillStyle = "#dcfce7";
  ctx.fillRect(52, y, 616, 205);
  ctx.strokeStyle = "#16a34a";
  ctx.strokeRect(52, y, 616, 205);
  ctx.fillStyle = "#14532d";
  ctx.font = "bold 22px sans-serif";
  wrapCanvasText(ctx, sl.rxTitle, 70, y + 34, 580, 28, 1);
  ctx.fillStyle = "#1e3a8a";
  ctx.font = "bold 17px sans-serif";
  wrapCanvasText(ctx, sl.brands, 70, y + 64, 580, 24, 1);

  const cols = [[70, sl.m1Lbl, sl.m1Val], [272, sl.m2Lbl, sl.m2Val], [474, sl.m3Lbl, sl.m3Val]];
  cols.forEach(([bx, bl, bv]) => {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(bx, y + 88, 180, 96);
    ctx.fillStyle = "#475569";
    ctx.font = "bold 14px sans-serif";
    ctx.fillText(bl, bx + 14, y + 116);
    ctx.fillStyle = "#14532d";
    ctx.font = "bold 24px sans-serif";
    ctx.fillText(bv, bx + 14, y + 156);
  });

  if(partner){
    ctx.fillStyle = "#fef3c7";
    ctx.fillRect(28, 766, 664, 50);
    ctx.strokeStyle = "#f59e0b";
    ctx.strokeRect(28, 766, 664, 50);
    ctx.fillStyle = "#78350f";
    ctx.font = "bold 17px sans-serif";
    const pLine = `Counter: ${partner.shop}${partner.loc ? " ("+partner.loc+")" : ""}${partner.phone ? "  •  +"+partner.phone : ""}`;
    wrapCanvasText(ctx, pLine, 46, 797, 630, 22, 1);
  }

  ctx.fillStyle = "#334155";
  ctx.font = "bold 15px sans-serif";
  ctx.fillText(`PHI: ${sl.phi}  |  Verify CIB&RC crop label  |  KCC Helpline: 1800-180-1551`, 36, partner ? 844 : 792);

  exportOrShareCanvas(
    canvas,
    `fasal-panna-${sl.slug}.png`,
    activeSharePayload.title,
    activeSharePayload.url,
    lang==="en" ? "🖼️ Fasal Panna Slip Downloaded!" : "🖼️ फ़सल पन्ना पर्ची डाउनलोड हो गई!"
  );
}

/* 2) NEW: Whole Crop A-to-Z Visual Profile Chart Poster (PNG) */
async function shareWholeCropPosterPng(){
  const payload = buildWholeCropPayload(getActiveShareCropId());
  const c = payload.cropObj;
  const { dist, rawArea, unitLabel, a, tankL, seedKg } = payload.ctx;
  const partner = getActivePartner(dist.en);

  const cardRowH = 178;
  const totalH = 385 + (c.cards.length * cardRowH) + (partner ? 115 : 62);
  const canvas = document.createElement("canvas");
  canvas.width = 760;
  canvas.height = totalH;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#f1f5f9";
  ctx.fillRect(0, 0, 760, totalH);

  /* Top Header Banner + Scannable Crop QR */
  ctx.fillStyle = "#14532d";
  ctx.fillRect(0, 0, 760, 142);
  ctx.fillStyle = "#dc2626";
  ctx.fillRect(32, 22, 170, 26);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 13px sans-serif";
  ctx.fillText("COMPLETE CROP PROFILE", 42, 40);
  ctx.font = "bold 31px sans-serif";
  ctx.fillText(`Fasal Panna — ${c.name[lang]} (${c.season[lang]})`, 32, 84);
  ctx.fillStyle = "#bbf7d0";
  ctx.font = "bold 18px sans-serif";
  ctx.fillText(`📍 ${lang==="en"?dist.en:dist.hi}   •   📐 ${rawArea} ${unitLabel}   •   🪣 ${tankL}L ${lang==="en"?"Pump":"टंकी"}`, 32, 118);

  const qrTmp = document.createElement("canvas");
  drawQrToCanvas(qrTmp, payload.url, 112, "#0f172a");
  ctx.drawImage(qrTmp, 624, 15, 110, 110);

  /* Section 1: Day-0 Seed, Varieties & Fertilizer Box */
  let y = 160;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(24, y, 712, 198);
  ctx.strokeStyle = "#86efac";
  ctx.lineWidth = 2;
  ctx.strokeRect(24, y, 712, 198);

  ctx.fillStyle = "#166534";
  ctx.font = "bold 18px sans-serif";
  ctx.fillText(lang==="en" ? `1. SEED, VARIETIES & FERTILIZER (${c.info.win})` : `1. बीज उपचार, किस्में व खाद तालिका (${c.info.win})`, 44, y + 30);

  ctx.fillStyle = "#0f172a";
  ctx.font = "bold 16px sans-serif";
  ctx.fillText(`${lang==="en"?"Seed":"कुल बीज"}: ${seedKg}  |  ${lang==="en"?"Spacing":"दूरी"}: ${c.info.spc}  |  ${lang==="en"?"Varieties":"किस्में"}: ${c.info.var}`, 44, y + 58);

  ctx.fillStyle = "#1e293b";
  ctx.font = "15.5px sans-serif";
  wrapCanvasText(ctx, `${lang==="en"?"Seed Coat":"बीज उपचार"}: ${c.info.treat[lang]}`, 44, y + 84, 670, 22, 2);

  ctx.fillStyle = "#fffbeb";
  ctx.fillRect(42, y + 114, 676, 68);
  ctx.strokeStyle = "#fcd34d";
  ctx.strokeRect(42, y + 114, 676, 68);
  ctx.fillStyle = "#92400e";
  ctx.font = "bold 15.5px sans-serif";
  c.ferts.slice(0, 2).forEach((f, fi) => {
    const kg = (f.kg * a).toFixed(0);
    const bags = (f.kg * a / f.bag).toFixed(1);
    ctx.fillText(`• ${f.n[lang]}: ${kg} kg (${bags} ${lang==="en"?"bag":"बोरी"}) — ${f.w[lang]}`, 56, y + 140 + fi * 26);
  });

  y += 216;

  /* Section 2: Every Pest & Disease Card for This Crop */
  c.cards.forEach((s, idx) => {
    const mIdx = medChoice[s.id] || 0;
    const m = s.meds[mIdx] || s.meds[0];
    const tot = (m.acre * a).toFixed(m.acre < 1 ? 2 : 0);
    const perP = m.water ? `${Math.max(1, Math.round((m.acre * tankL) / m.water))} ${m.unit}` : (lang==="en"?"Soil mix":"मिट्टी में");
    const tks = m.water ? `${Math.max(1, Math.ceil((m.water * a) / tankL))} ${lang==="en"?"tanks":"टंकी"}` : "Soil";

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(24, y, 712, 164);
    ctx.strokeStyle = "#cbd5e1";
    ctx.strokeRect(24, y, 712, 164);

    /* Left accent bar (orange for pest, purple for disease) */
    ctx.fillStyle = s.kind === "pest" ? "#ea580c" : "#7c3aed";
    ctx.fillRect(24, y, 8, 164);

    ctx.fillStyle = s.kind === "pest" ? "#9a3412" : "#5b21b6";
    ctx.font = "bold 19px sans-serif";
    ctx.fillText(`${idx + 2}. ${s.t[lang]}  [${s.stg} • PHI: ${s.phi}]`, 46, y + 29);

    ctx.fillStyle = "#334155";
    ctx.font = "15px sans-serif";
    wrapCanvasText(ctx, `IPM: ${s.ipm[lang]}`, 46, y + 54, 672, 20, 1);

    /* Green Rx Strip inside row */
    ctx.fillStyle = "#f0fdf4";
    ctx.fillRect(44, y + 72, 674, 78);
    ctx.strokeStyle = "#86efac";
    ctx.strokeRect(44, y + 72, 674, 78);

    ctx.fillStyle = "#14532d";
    ctx.font = "bold 17px sans-serif";
    ctx.fillText(`Rx: ${m.tech} (${m.grp})`, 58, y + 98);
    ctx.fillStyle = "#1e3a8a";
    ctx.font = "bold 14.5px sans-serif";
    wrapCanvasText(ctx, `${lang==="en"?"Brands":"ब्रांड"}: ${(m.brands||[]).join(" • ")}`, 58, y + 120, 420, 19, 1);
    ctx.fillStyle = "#166534";
    ctx.font = "bold 16px sans-serif";
    ctx.fillText(`${tankL}L: ${perP}  |  ${lang==="en"?"Total":"कुल"}: ${tot} ${m.unit} (${tks})`, 58, y + 142);

    y += cardRowH;
  });

  if(partner){
    ctx.fillStyle = "#fef3c7";
    ctx.fillRect(24, y, 712, 50);
    ctx.strokeStyle = "#f59e0b";
    ctx.strokeRect(24, y, 712, 50);
    ctx.fillStyle = "#78350f";
    ctx.font = "bold 17px sans-serif";
    const pLine = `🏪 ${partner.shop}${partner.loc ? " ("+partner.loc+")" : ""}${partner.phone ? "  •  WhatsApp: +"+partner.phone : ""}`;
    wrapCanvasText(ctx, pLine, 42, y + 31, 676, 22, 1);
    y += 62;
  }

  ctx.fillStyle = "#334155";
  ctx.font = "bold 15px sans-serif";
  ctx.fillText("Scan QR at top-right to open interactive 3D pages offline  |  Verify CIB&RC label  |  KCC: 1800-180-1551", 28, y + 26);

  exportOrShareCanvas(
    canvas,
    `fasal-panna-${c.id}-full-profile.png`,
    payload.title,
    payload.url,
    lang==="en" ? `🖼️ Full ${c.name.en} Chart Downloaded!` : `🖼️ संपूर्ण ${c.name.hi} चार्ट डाउनलोड हो गया!`
  );
}

/* 3) NEW: Printable / Shareable App QR Standee Poster (PNG) */
async function shareAppQrStandeePng(){
  const payload = buildAppSharePayload();
  const partner = getActivePartner(payload.distEn);
  const canvas = document.createElement("canvas");
  canvas.width = 720;
  canvas.height = 880;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#0f172a";
  ctx.fillRect(0, 0, 720, 880);

  /* Inner Poster Card */
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(28, 28, 664, 824);

  /* Emerald Header */
  ctx.fillStyle = "#14532d";
  ctx.fillRect(28, 28, 664, 156);
  ctx.fillStyle = "#dc2626";
  ctx.fillRect(284, 48, 152, 28);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 15px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("FREE FARMER APP", 360, 68);
  ctx.font = "bold 38px sans-serif";
  ctx.fillText("Fasal Panna  •  फ़सल पन्ना", 360, 118);
  ctx.fillStyle = "#bbf7d0";
  ctx.font = "bold 19px sans-serif";
  ctx.fillText("All-Crop Visual Pest, Live Weather, Mandi & Spray Guide", 360, 154);

  /* Large Center Scannable QR */
  const qrTmp = document.createElement("canvas");
  drawQrToCanvas(qrTmp, payload.url, 320, "#0f172a");
  ctx.fillStyle = "#f0fdf4";
  ctx.fillRect(185, 206, 350, 350);
  ctx.strokeStyle = "#16a34a";
  ctx.lineWidth = 3;
  ctx.strokeRect(185, 206, 350, 350);
  ctx.drawImage(qrTmp, 200, 221, 320, 320);

  ctx.fillStyle = "#0f172a";
  ctx.font = "bold 24px sans-serif";
  ctx.fillText("📷 फ़ोन कैमरे से QR स्कैन करें (Scan to Open)", 360, 594);

  ctx.fillStyle = "#166534";
  ctx.font = "bold 18px sans-serif";
  ctx.fillText("चना • गेहूं • सरसों • मक्का • मूंगफली • सोयाबीन • बाजरा • ग्वार", 360, 632);

  /* 3 Value Pills */
  ctx.font = "bold 16px sans-serif";
  ctx.fillStyle = "#334155";
  ctx.fillText("✓ बीघा / एकड़ व 15L-500L टंकी खुराक   ✓ प्राइवेट ब्रांड व टेक्निकल   ✓ बिना इंटरनेट (Offline) चले", 360, 668);

  if(partner){
    ctx.fillStyle = "#fef3c7";
    ctx.fillRect(60, 696, 600, 64);
    ctx.strokeStyle = "#f59e0b";
    ctx.lineWidth = 2;
    ctx.strokeRect(60, 696, 600, 64);
    ctx.fillStyle = "#78350f";
    ctx.font = "bold 20px sans-serif";
    ctx.fillText(`🏪 ${partner.shop}${partner.loc ? " ("+partner.loc+")" : ""}`, 360, 726);
    if(partner.phone){
      ctx.font = "bold 16px sans-serif";
      ctx.fillText(`WhatsApp Counter: +${partner.phone}`, 360, 750);
    }
  } else {
    ctx.fillStyle = "#f0fdf4";
    ctx.fillRect(60, 700, 600, 54);
    ctx.fillStyle = "#14532d";
    ctx.font = "bold 18px sans-serif";
    ctx.fillText("Tap 'Add to Home Screen' after scanning for 100% Offline Field Use", 360, 733);
  }

  ctx.fillStyle = "#475569";
  ctx.font = "bold 14.5px sans-serif";
  ctx.fillText(payload.url.slice(0, 72), 360, 804);
  ctx.fillText("ICAR / SAU / CIB&RC Reference  •  Kisan Call Centre: 1800-180-1551", 360, 830);
  ctx.textAlign = "start";

  exportOrShareCanvas(
    canvas,
    "fasal-panna-qr-standee.png",
    payload.title,
    payload.url,
    lang==="en" ? "🖼️ App QR Standee Downloaded!" : "🖼️ ऐप QR पोस्टर डाउनलोड हो गया!"
  );
}
;

/* =======================================================================
   FASAL PANNA v12 — MODULAR ALL-CROP, PAN-INDIA & LIVE WEATHER CONTROLLER
   ======================================================================= */
const APP_CONFIG = {
  appNameEn: "Fasal Panna",
  appNameHi: "फ़सल पन्ना",
  publicUrl: "https://fasalpanna.in/",
  ownerWhatsApp: "",
  githubRepo: "Shubh178/Fasal-Panna-5.0",
  apkDownloadUrl: "", // Optional: set "./Fasal-Panna.apk" or GitHub Releases APK link
  analyticsEndpoint: "https://script.google.com/macros/s/AKfycbwow0ofQubZ8WcclrPQUsCYLrHNhI2CVcRotowI1CDPG3E9Sp4KhRUdh24V85DdSOIT/exec",
  agmarknetApiKey: "",
  districtPartners: {}
};

const ASSET_VERSION = "2026-12-20-v22.0";

/* Crash-proof storage helpers */
const _memStore = {};
function safeGetRaw(kind, key){
  try {
    const st = kind === "session" ? window.sessionStorage : window.localStorage;
    return st ? st.getItem(key) : (_memStore[key] ?? null);
  } catch(e){ return _memStore[key] ?? null; }
}
function safeSetRaw(kind, key, val){
  _memStore[key] = String(val);
  try {
    const st = kind === "session" ? window.sessionStorage : window.localStorage;
    if(st) st.setItem(key, String(val));
  } catch(e){}
}
function safeRemoveRaw(kind, key){
  delete _memStore[key];
  try {
    const st = kind === "session" ? window.sessionStorage : window.localStorage;
    if(st) st.removeItem(key);
  } catch(e){}
}
function safeParseJSON(raw, fallback){
  if(!raw) return fallback;
  try { return JSON.parse(raw); } catch(e){ return fallback; }
}

const ICO = {
  bm:      `<svg viewBox="0 0 24 24"><path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z"/></svg>`,
  share:   `<svg viewBox="0 0 24 24"><path d="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7M16 6l-4-4-4 4M12 2v13"/></svg>`,
  cam:     `<svg viewBox="0 0 24 24"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>`,
  guide:   `<svg viewBox="0 0 24 24"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/></svg>`,
  sliders: `<svg viewBox="0 0 24 24"><path d="M4 6h16M7 12h10M10 18h4"/></svg>`,
  print:   `<svg viewBox="0 0 24 24"><path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>`,
  down:    `<svg viewBox="0 0 24 24"><path d="M12 5v14m0 0l-5-5m5 5l5-5"/></svg>`,
  up:      `<svg viewBox="0 0 24 24"><path d="M12 19V5m0 0l-5 5m5-5l5 5"/></svg>`
};

/* Dynamic State & Crop Globals (Hydrated by data-loader.js) */
let activeStatePack = _BOOT_RJ_PACK;
let stateCode = "RJ";
let ZONES = activeStatePack.zones;
let DISTRICTS = activeStatePack.districts;
let DISTRICT_APMC_MAP = activeStatePack.apmc || {};
let CROPS = rebuildActiveCropsListForState("RJ");

let prefs = safeParseJSON(safeGetRaw("local","fp_prefs_v12") || safeGetRaw("local","fp_prefs_v8"), {});
let lang = (prefs && (prefs.lang === "en" || prefs.lang === "hi")) ? prefs.lang : "en";
stateCode = prefs.stateCode || "RJ";
let belt = prefs.belt || "all";
let cropId = prefs.cropId || "mustard";
let cropCategory = "zone"; // "zone" | "all" | "Cereals" | "Oilseeds" | "Pulses" | "Vegetables" | "Spices" | "Cash Crops"
let viewMode = "crop";
let sunlight = !!prefs.sunlight;
const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let flipMode = prefs.flipMode || (reducedMotion ? "snap" : "flip3d");
let curSlide = 0;
let totalCount = 0;
let isAnimating = false;
let orderedCropIds = CROPS.map(c => c.id);
const medChoice = {};
let bookmarks = safeParseJSON(safeGetRaw("local","fp_bookmarks_v7"), []);
let urlPartner = safeParseJSON(safeGetRaw("session","fp_url_partner"), null);
let activeSharePayload = null;
const sharePayloads = {};
let currentDeckKeys = [];
let deferredInstallPrompt = null;

function getActiveStateName(l = lang){
  return (activeStatePack && activeStatePack.name && activeStatePack.name[l]) ? activeStatePack.name[l] : stateCode;
}

function showToast(msg){
  const t = document.getElementById("toast");
  if(!t) return;
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(showToast._tm);
  showToast._tm = setTimeout(() => t.classList.remove("show"), 1550);
}

/* =======================================================================
   PAN-INDIA 36-STATE/UT GEO-TAGGING & REGIONAL LOADER ENGINE
   ======================================================================= */
let geoState = safeParseJSON(safeGetRaw("local","fp_geo_v12") || safeGetRaw("local","fp_geo_v10"), null) || {
  source: "none",
  lat: null,
  lon: null,
  accuracy: null,
  stateCode: "RJ",
  distEn: "Jaipur",
  locality: "",
  km: null,
  stampShares: true,
  promptDismissed: false,
  updatedAt: ""
};

function saveGeoState(){
  safeSetRaw("local", "fp_geo_v12", JSON.stringify(geoState));
}

function getActiveFarmingSeason(){
  const m = new Date().getMonth();
  if(m >= 9 || m <= 2) return { key: "rabi", cropSeasonEn: "Rabi", labelEn: "Rabi Season", labelHi: "रबी सीजन" };
  if(m >= 5 && m <= 8) return { key: "kharif", cropSeasonEn: "Kharif", labelEn: "Kharif Season", labelHi: "खरीफ सीजन" };
  return { key: "kharif", cropSeasonEn: "Kharif", labelEn: "Zaid / Pre-Kharif", labelHi: "जायद / खरीफ तैयारी" };
}

function haversineKm(lat1, lon1, lat2, lon2){
  const R = 6371;
  const toRad = d => d * Math.PI / 180;
  const dLat = toRad(lat2 - lat1), dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

function formatCoordsShort(lat, lon){
  if(typeof lat !== "number" || typeof lon !== "number") return "";
  return `${Math.abs(lat).toFixed(2)}°${lat>=0?"N":"S"}, ${Math.abs(lon).toFixed(2)}°${lon>=0?"E":"W"}`;
}

function getGeoStampLine(distObj){
  if(!geoState.stampShares) return "";
  if((geoState.source === "gps" || geoState.source === "sim") && typeof geoState.lat === "number"){
    const loc = geoState.locality ? `${geoState.locality}, ` : "";
    const dName = distObj ? `${distObj.en}, ${stateCode}` : `${geoState.distEn || ""}, ${stateCode}`;
    return `\n📍 Geo-Tag: ${loc}${dName} (${formatCoordsShort(geoState.lat, geoState.lon)})`;
  }
  return "";
}

function rankCropsForLocation(z){
  const season = getActiveFarmingSeason();
  const zList = (z && Array.isArray(z.c)) ? z.c : [];
  return [...CROPS].sort((a, b) => {
    const aZone = zList.includes(a.id) ? 1 : 0;
    const bZone = zList.includes(b.id) ? 1 : 0;
    const isMatchSeas = s => String(s).includes(season.cropSeasonEn) || /Orchard|Perennial|Annual/i.test(String(s));
    const aSeas = isMatchSeas(a.season.en) ? 1 : 0;
    const bSeas = isMatchSeas(b.season.en) ? 1 : 0;
    const scoreA = aZone * 4 + aSeas * 2 + (aZone ? (20 - zList.indexOf(a.id)) * 0.04 : 0);
    const scoreB = bZone * 4 + bSeas * 2 + (bZone ? (20 - zList.indexOf(b.id)) * 0.04 : 0);
    return scoreB - scoreA;
  });
}

function populateStateSelectors(){
  const html = STATE_REGISTRY.map(s =>
    `<option value="${s.code}">${lang==="en" ? s.en : s.hi} (${s.code})</option>`
  ).join("");
  ["stateSel", "geoStateSel"].forEach(id => {
    const el = document.getElementById(id);
    if(el){ el.innerHTML = html; el.value = stateCode; }
  });
}

function populateStateBeltsAndUnits(preserveUnitVal = null){
  /* Dynamic Belt Buttons */
  const beltsWrap = document.getElementById("beltsBar");
  const belts = (activeStatePack && Array.isArray(activeStatePack.belts) && activeStatePack.belts.length)
    ? activeStatePack.belts
    : [{ id: "all", en: "All Zones", hi: "सभी क्षेत्र" }];
  if(!belts.some(b => b.id === belt)) belt = "all";
  if(beltsWrap){
    beltsWrap.style.gridTemplateColumns = `repeat(${Math.min(3, belts.length)}, 1fr)`;
    beltsWrap.innerHTML = belts.map(b =>
      `<button class="belt ${b.id===belt?'on':''}" id="b-${b.id}" onclick="setBelt('${b.id}')">${lang==="en"?b.en:b.hi}</button>`
    ).join("");
  }

  /* Dynamic Regional Land Units (Bigha / Guntha / Kanal / Vigha / Katha / Cent / Acre / Hectare) */
  const uSel = document.getElementById("unit");
  if(uSel){
    const prevVal = preserveUnitVal !== null ? String(preserveUnitVal) : uSel.value;
    const units = (activeStatePack && Array.isArray(activeStatePack.landUnits) && activeStatePack.landUnits.length)
      ? activeStatePack.landUnits
      : [{ val: 1, en: "Acre", hi: "एकड़" }, { val: 0.625, en: "Pucca Bigha", hi: "पक्का बीघा" }, { val: 2.471, en: "Hectare", hi: "हेक्टेयर" }];
    uSel.innerHTML = units.map(u =>
      `<option value="${u.val}" data-en="${u.en}" data-hi="${u.hi}">${u.en} / ${u.hi}</option>`
    ).join("");
    if(Array.from(uSel.options).some(o => o.value === prevVal)) uSel.value = prevVal;
    else uSel.selectedIndex = 0;
  }

  const lDist = document.getElementById("lDist");
  if(lDist) lDist.textContent = lang === "en" ? `District (${getActiveStateName("en")})` : `जिला (${getActiveStateName("hi")})`;
}

function populateDist(preferredDistEn = ""){
  const sel = document.getElementById("dist");
  if(!sel) return;
  const prev = preferredDistEn || sel.value || prefs.dist || DISTRICTS[0]?.en || "Jaipur";
  const list = DISTRICTS.filter(d => belt === "all" || d.b === belt);
  const finalList = list.length ? list : DISTRICTS;
  sel.innerHTML = finalList.map(d => `<option value="${d.en}">${lang==="en"?d.en:d.hi} (${d.z})</option>`).join("");
  if(finalList.some(d => d.en === prev)) sel.value = prev;
  else sel.selectedIndex = 0;
}

async function activateStateAndDistrict(targetStateCode, targetDistEn = "", preserveCrop = false){
  const pack = await loadStatePackByCode(targetStateCode);
  activeStatePack = pack;
  stateCode = pack.code;
  ZONES = pack.zones;
  DISTRICTS = pack.districts;
  DISTRICT_APMC_MAP = pack.apmc || {};
  CROPS = rebuildActiveCropsListForState(stateCode);

  populateStateSelectors();
  populateStateBeltsAndUnits(prefs.unit || null);
  populateDist(targetDistEn);

  const dist = DISTRICTS.find(d => d.en === document.getElementById("dist")?.value) || DISTRICTS[0];
  const z = ZONES[dist.z] || Object.values(ZONES)[0];

  if(!preserveCrop){
    const ranked = rankCropsForLocation(z);
    if(ranked.length) cropId = ranked[0].id;
    curSlide = 0;
  }
  await ensureCropLoaded(cropId, stateCode);
  CROPS = rebuildActiveCropsListForState(stateCode);

  renderAll();

  /* Trigger Live Weather + 30-Day Rainfall fetch for active GPS or District coordinates */
  const wLat = (typeof geoState.lat === "number" && geoState.stateCode === stateCode) ? geoState.lat : dist.lat;
  const wLon = (typeof geoState.lon === "number" && geoState.stateCode === stateCode) ? geoState.lon : dist.lon;
  const activeCropObj = CROPS.find(c => c.id === cropId) || CROPS[0];
  fetchLiveAgroWeather(wLat, wLon, z, activeCropObj).then(() => {
    updateWeatherHeaderIndicators();
    updateRulesWeatherLineQuietly();
    if(document.getElementById("weatherSheet")?.classList.contains("open")) renderWeatherSheet();
    if(document.getElementById("seasonalPopup")?.classList.contains("show")) refreshSeasonalPopupUI();
  });
}

async function onStateDropdownChange(newCode){
  belt = "all";
  geoState.source = "manual";
  geoState.stateCode = newCode;
  geoState.lat = null;
  geoState.lon = null;
  geoState.locality = "";
  await activateStateAndDistrict(newCode, "", false);
  geoState.distEn = document.getElementById("dist")?.value || "";
  saveGeoState();
  savePrefs();
  refreshGeoSheetUI();
  showToast(`📍 ${getActiveStateName(lang)}`);
}

async function findNearestPanIndiaLocation(lat, lon){
  /* Check Top 3 closest states in STATE_REGISTRY and load their district packs for exact border accuracy! */
  const scoredStates = STATE_REGISTRY.map(s => ({
    reg: s,
    km: haversineKm(lat, lon, s.lat, s.lon)
  })).sort((a, b) => a.km - b.km).slice(0, 3);

  let bestStateCode = scoredStates[0].reg.code;
  let bestDist = null;
  let minKm = 1e9;

  for(const cand of scoredStates){
    const pack = await loadStatePackByCode(cand.reg.code);
    for(const d of (pack.districts || [])){
      const dKm = haversineKm(lat, lon, d.lat, d.lon);
      if(dKm < minKm){
        minKm = dKm;
        bestDist = d;
        bestStateCode = pack.code;
      }
    }
  }
  return { stateCode: bestStateCode, dist: bestDist, km: Math.round(minKm * 10) / 10 };
}

async function applyDetectedCoordinates(lat, lon, accuracy, sourceType, presetStateCode = "", presetLocality = ""){
  let targetState = presetStateCode;
  let matchedDist = null;
  let km = 0;

  if(targetState){
    const pack = await loadStatePackByCode(targetState);
    let bestD = pack.districts[0], bestK = 1e9;
    for(const d of pack.districts){
      const k = haversineKm(lat, lon, d.lat, d.lon);
      if(k < bestK){ bestK = k; bestD = d; }
    }
    matchedDist = bestD;
    km = Math.round(bestK * 10) / 10;
  } else {
    const match = await findNearestPanIndiaLocation(lat, lon);
    targetState = match.stateCode;
    matchedDist = match.dist;
    km = match.km;
  }

  belt = "all";
  geoState = {
    ...geoState,
    source: sourceType,
    lat: Number(lat.toFixed(5)),
    lon: Number(lon.toFixed(5)),
    accuracy: accuracy ? Math.round(accuracy) : null,
    stateCode: targetState,
    distEn: matchedDist ? matchedDist.en : "",
    locality: presetLocality || "",
    km,
    promptDismissed: true,
    updatedAt: new Date().toLocaleDateString("en-IN", { day:"2-digit", month:"short" })
  };
  saveGeoState();

  wxState.mode = "live";
  wxState.fetchedKey = "";
  await activateStateAndDistrict(targetState, geoState.distEn, false);
  savePrefs();
  refreshGeoSheetUI();

  const dist = DISTRICTS.find(d => d.en === document.getElementById("dist")?.value) || DISTRICTS[0];
  const z = ZONES[dist.z] || Object.values(ZONES)[0];
  const dLabel = lang === "en" ? `${dist.en}, ${stateCode}` : `${dist.hi}, ${getActiveStateName("hi")}`;
  showToast(lang === "en" ? `📍 Geo-Tagged: ${dLabel} • ${z.n}` : `📍 लोकेशन सक्रिय: ${dLabel}`);

  document.getElementById("notifPingDot")?.classList.remove("read");

  /* Optional reverse-geocode enrichment for real GPS */
  if(navigator.onLine && sourceType === "gps"){
    try {
      const ctrl = new AbortController();
      const tm = setTimeout(() => ctrl.abort(), 3500);
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat.toFixed(4)}&lon=${lon.toFixed(4)}&zoom=10&accept-language=en`,
        { signal: ctrl.signal, headers: { "Accept": "application/json" } }
      );
      clearTimeout(tm);
      if(res && res.ok){
        const data = await res.json();
        const addr = (data && data.address) || {};
        const stName = String(addr.state || "").toLowerCase();
        const foundSt = STATE_REGISTRY.find(s => stName.includes(s.en.toLowerCase().split(" ")[0]));
        const rawSub = addr.suburb || addr.neighbourhood || addr.village || addr.town || addr.city || addr.county || "";
        const cleanSub = rawSub
          .replace(/\b(Municipal\s+Corporation|Municipal\s+Council|Municipality|Nagar\s+Nigam|Nagar\s+Palika|Nagar\s+Parishad|Tehsil|Sub-District|District|Urban|Rural)\b/gi, "")
          .replace(/\s{2,}/g, " ")
          .replace(/^[,\s-]+|[,\s-]+$/g, "")
          .slice(0, 18);
        geoState.locality = cleanSub;
        if(foundSt && foundSt.code !== stateCode){
          geoState.stateCode = foundSt.code;
          await activateStateAndDistrict(foundSt.code, "", false);
        }
        saveGeoState();
        renderAll();
        refreshGeoSheetUI();
      }
    } catch(e){}
  }
}

function requestGeoLocation(silentOnLoad = false){
  const topPin = document.getElementById("gpsTopBtn");
  const allowBtn = document.getElementById("lblAllowGpsBtn");
  if(!navigator.geolocation){
    if(!silentOnLoad){
      showToast(lang==="en" ? "GPS unavailable — choose your State & District below" : "GPS उपलब्ध नहीं है — अपना राज्य व जिला चुनें");
      openSheet("geoSheet");
    }
    return;
  }
  topPin?.classList.add("spinning");
  if(allowBtn) allowBtn.textContent = lang === "en" ? "Detecting Pan-India GPS..." : "GPS लोकेशन खोजी जा रही है...";

  navigator.geolocation.getCurrentPosition(
    pos => {
      topPin?.classList.remove("spinning");
      if(allowBtn) allowBtn.textContent = lang === "en" ? "Refresh My Field Location (GPS)" : "लोकेशन अपडेट करें (GPS)";
      applyDetectedCoordinates(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy, "gps");
      if(!silentOnLoad) setTimeout(() => closeSheets(), 450);
    },
    err => {
      topPin?.classList.remove("spinning");
      if(allowBtn) allowBtn.textContent = lang === "en" ? "Detect My Field Location (GPS)" : "मेरी खेत लोकेशन पहचानें (GPS)";
      if(!silentOnLoad){
        showToast(lang==="en" ? "Location blocked — pick any State or Quick-Pin below" : "लोकेशन अनुमति बंद है — नीचे अपना राज्य चुनें");
        openSheet("geoSheet");
      }
    },
    { enableHighAccuracy: true, timeout: 9000, maximumAge: 300000 }
  );
}

function simulateFieldGps(lat, lon, stCode){
  applyDetectedCoordinates(lat, lon, 25, "sim", stCode, "");
  setTimeout(() => closeSheets(), 340);
}

async function onManualDistrictChange(){
  const dVal = document.getElementById("dist").value;
  const dist = DISTRICTS.find(d => d.en === dVal) || DISTRICTS[0];
  geoState.source = "manual";
  geoState.stateCode = stateCode;
  geoState.distEn = dist.en;
  geoState.locality = "";
  geoState.lat = null;
  geoState.lon = null;
  geoState.promptDismissed = true;
  saveGeoState();

  const z = ZONES[dist.z] || Object.values(ZONES)[0];
  const ranked = rankCropsForLocation(z);
  if(ranked.length){
    viewMode = "crop";
    cropId = ranked[0].id;
    curSlide = 0;
    await ensureCropLoaded(cropId, stateCode);
    CROPS = rebuildActiveCropsListForState(stateCode);
  }
  saveAndRebuild();

  const activeCropObj = CROPS.find(c => c.id === cropId) || CROPS[0];
  fetchLiveAgroWeather(dist.lat, dist.lon, z, activeCropObj).then(() => {
    updateWeatherHeaderIndicators();
    updateRulesWeatherLineQuietly();
  });
}

function dismissGeoPrompt(){
  geoState.promptDismissed = true;
  saveGeoState();
  closeSheets();
}

function toggleShareGpsPref(checked){
  geoState.stampShares = !!checked;
  saveGeoState();
  renderAll();
}

function refreshGeoSheetUI(){
  populateStateSelectors();
  const dist = DISTRICTS.find(d => d.en === document.getElementById("dist")?.value) || DISTRICTS[0];
  const z = ZONES[dist.z] || Object.values(ZONES)[0];
  const season = getActiveFarmingSeason();
  const isGps = (geoState.source === "gps" || geoState.source === "sim") && typeof geoState.lat === "number";

  document.getElementById("shGeoTitle").textContent = lang === "en"
    ? "📍 Pan-India Location & Agro-Zone"
    : "📍 अखिल भारतीय खेत लोकेशन व कृषि जोन";
  document.getElementById("lblAllowGpsBtn").textContent = isGps
    ? (lang === "en" ? "Refresh My Field Location (GPS)" : "मेरी GPS लोकेशन अपडेट करें")
    : (lang === "en" ? "Detect My Field Location (GPS)" : "मेरी खेत लोकेशन पहचानें (GPS)");
  document.getElementById("lblQuickBelts").textContent = lang === "en"
    ? "Popular Farming Belts:"
    : "या प्रमुख भारतीय कृषि क्षेत्र चुनें:";
  document.getElementById("lblShareGpsChk").textContent = lang === "en"
    ? "Stamp Geo-Tag on shared cards & slips"
    : "शेयर कार्ड व पर्ची पर Geo-Tag जोड़ें";
  document.getElementById("lblAll41Btn").textContent = lang === "en" ? "Farm Setup" : "खेत सेटअप";
  document.getElementById("chkShareGps").checked = !!geoState.stampShares;

  const pill = document.getElementById("geoCoordsPill");
  const dName = `${lang === "en" ? dist.en : dist.hi}, ${getActiveStateName(lang)}`;
  if(isGps){
    const locPrefix = geoState.locality ? `${geoState.locality}, ` : "";
    document.getElementById("geoSheetHeadline").textContent = lang === "en"
      ? `✓ Geo-Tagged: ${locPrefix}${dName}`
      : `✓ लोकेशन सक्रिय: ${locPrefix}${dName}`;
    document.getElementById("geoSheetSub").textContent = lang === "en"
      ? `Showing ${season.labelEn} crops, live weather & local land units for ${z.n}.`
      : `${z.n} व ${season.labelHi} के अनुसार उपयुक्त फसलें, लाइव मौसम व क्षेत्रीय इकाई सक्रिय है।`;
    pill.style.display = "inline-flex";
    pill.textContent = `🎯 ${formatCoordsShort(geoState.lat, geoState.lon)}${geoState.accuracy ? " (±"+geoState.accuracy+"m)" : ""}`;
  } else {
    document.getElementById("geoSheetHeadline").textContent = lang === "en"
      ? `Active Region: ${dName}`
      : `चयनित क्षेत्र: ${dName}`;
    document.getElementById("geoSheetSub").textContent = lang === "en"
      ? "Tap 'Detect My Field Location' or choose any of India's 28 States & 8 UTs below."
      : "ऊपर GPS दबाएं या नीचे भारत के किसी भी राज्य/केंद्र शासित प्रदेश को चुनें।";
    pill.style.display = "none";
  }

  const ranked = rankCropsForLocation(z).slice(0, 5).map(c => `${c.icon} ${c.name[lang]}`).join(" • ");
  document.getElementById("geoIntelTitle").textContent = lang === "en"
    ? `🌱 ${dName} (${z.n}) — ${season.labelEn}`
    : `🌱 ${dName} (${z.n}) — ${season.labelHi}`;
  document.getElementById("geoIntelWatch").textContent = z[season.key][lang];
  document.getElementById("geoIntelMeta").textContent = `${z.sau} • ${ranked}`;
}

/* =======================================================================
   LIVE WEATHER PHENOMENA & 30-DAY RAINFALL SHEET UI (#weatherSheet)
   ======================================================================= */
function updateWeatherHeaderIndicators(){
  const stripBtn = document.getElementById("wxStripBtn");
  const stripTxt = document.getElementById("wxStripTxt");
  if(stripBtn) stripBtn.className = `wx-pill-btn ${wxState.spray.status}`;
  if(stripTxt){
    const t = Math.round(wxState.current.tempC);
    const st = wxState.spray.status;
    const lbl = st === "hold"
      ? (lang === "en" ? "Hold Spray" : "स्प्रे रोकें")
      : (st === "warn" ? (lang === "en" ? "Eve Spray" : "शाम स्प्रे") : (lang === "en" ? "Spray OK" : "स्प्रे सही"));
    stripTxt.textContent = `${t}°C • ${lbl} ›`;
  }
}

function updateRulesWeatherLineQuietly(){
  document.querySelectorAll(".live-wx-inline").forEach(el => {
    el.innerHTML = `<b>${lang==="en"?wxState.spray.badgeEn:wxState.spray.badgeHi}:</b> ${lang==="en"?wxState.spray.reasonEn:wxState.spray.reasonHi}`;
  });
}

function renderWeatherSheet(){
  const dist = DISTRICTS.find(d => d.en === document.getElementById("dist")?.value) || DISTRICTS[0];
  const z = ZONES[dist.z] || Object.values(ZONES)[0];
  const activeCropObj = CROPS.find(c => c.id === cropId) || CROPS[0];
  evaluateWeatherIntelligence(z, activeCropObj);
  updateWeatherHeaderIndicators();

  const cur = wxState.current;
  const wInfo = wmoIconAndText(cur.wmo);
  const dLabel = `${lang==="en"?dist.en:dist.hi}, ${stateCode}`;

  document.getElementById("shWxTitle").textContent = lang === "en"
    ? `🌦️ Weather, Rainfall & Spray — ${dLabel}`
    : `🌦️ मौसम, वर्षा पैटर्न व स्प्रे — ${dLabel}`;

  const hero = document.getElementById("wxHeroBox");
  hero.className = `wx-hero ${wxState.spray.status === "good" ? "" : wxState.spray.status}`;
  document.getElementById("wxTempBig").textContent = `${wInfo.ic} ${cur.tempC}°C`;
  document.getElementById("wxCondSub").textContent = `${lang==="en"?wInfo.en:wInfo.hi} • ${z.n}${wxState.updatedAt ? " ("+wxState.updatedAt+")" : ""}`;
  document.getElementById("wxSprayBadge").textContent = lang === "en" ? wxState.spray.badgeEn : wxState.spray.badgeHi;
  document.getElementById("wxSprayReason").textContent = lang === "en" ? wxState.spray.reasonEn : wxState.spray.reasonHi;

  document.getElementById("wxKpiRh").textContent   = `${cur.rh}%`;
  document.getElementById("wxKpiWind").textContent = `${cur.windKmh} km/h`;
  document.getElementById("wxKpiProb").textContent = `${cur.next6hRainProb}%`;
  document.getElementById("wxKpiRain7").textContent= `${wxState.next7dMm} mm`;

  /* Phenomena & Crop Micro-Climate Bio-Trigger Cards */
  document.getElementById("wxPhenomList").innerHTML = (wxState.phenomena || []).map(p => {
    const jumpBtn = p.jumpCropId
      ? `<button class="np-cta" style="margin-top:6px;height:28px;font-size:.7rem" onclick="closeSheets();jumpToCropSlide('${p.jumpCropId}',${p.jumpSlideIdx})">${lang==="en"?"Open Protection Panna →":"सुरक्षा पन्ना खोलें →"}</button>`
      : "";
    return `<div class="phenom-box ${p.severity || ""}">
      <div class="phenom-hdr">
        <strong>${lang==="en"?p.titleEn:p.titleHi}</strong>
        <span class="phenom-chip">${lang==="en"?p.chipEn:p.chipHi}</span>
      </div>
      <div style="font-size:.76rem;color:#334155;line-height:1.38">${lang==="en"?p.descEn:p.descHi}</div>
      ${jumpBtn}
    </div>`;
  }).join("");

  /* 30-Day Rainfall Pattern vs Zone Normal Bar Chart */
  const rp = wxState.rainfallPattern;
  document.getElementById("lblRainChartTitle").textContent = lang === "en"
    ? "📊 30-Day Rainfall Pattern + 7d Forecast"
    : "📊 30-दिन वर्षा पैटर्न + आगामी 7-दिन अनुमान";
  const depTag = document.getElementById("wxRainDepTag");
  depTag.className = `rain-dep-tag ${rp.cls}`;
  depTag.textContent = lang === "en" ? rp.tagEn : rp.tagHi;

  const cols = [
    { lbl: lang==="en"?"Wk -4":"सप्ताह-4", val: wxState.pastWeeksMm[0] || 0, fc: false },
    { lbl: lang==="en"?"Wk -3":"सप्ताह-3", val: wxState.pastWeeksMm[1] || 0, fc: false },
    { lbl: lang==="en"?"Wk -2":"सप्ताह-2", val: wxState.pastWeeksMm[2] || 0, fc: false },
    { lbl: lang==="en"?"Last 7d":"पिछले 7d", val: wxState.pastWeeksMm[3] || 0, fc: false },
    { lbl: lang==="en"?"Next 7d":"अगले 7d", val: wxState.next7dMm || 0, fc: true }
  ];
  const maxBar = Math.max(10, ...cols.map(c => c.val), (wxState.normal30dMm || 8) / 3);
  document.getElementById("wxRainBars").innerHTML = cols.map(c => {
    const pct = Math.max(6, Math.min(100, Math.round((c.val / maxBar) * 100)));
    return `<div class="r-col">
      <span class="r-val">${c.val}mm</span>
      <div class="r-bar-wrap"><div class="r-bar ${c.fc?'fc':''}" style="height:${pct}%"></div></div>
      <span class="r-lbl">${c.lbl}</span>
    </div>`;
  }).join("");
  document.getElementById("wxRainAdvice").textContent = lang === "en" ? rp.adviceEn : rp.adviceHi;

  /* 7-Day Daily Forecast Strip */
  document.getElementById("wxFc7Rail").innerHTML = (wxState.days7 || []).map(d => {
    const wi = wmoIconAndText(d.wmo);
    const cls = d.rainMm >= 4 ? "rain-hi" : (d.minC <= 5 ? "frost-hi" : "");
    return `<div class="fc-day ${cls}">
      <small>${lang==="en"?d.dayEn:d.dayHi}</small>
      <span class="fi">${wi.ic}</span>
      <b>${d.maxC}° / ${d.minC}°</b>
      <span class="fr">${d.rainMm > 0 ? d.rainMm+"mm" : d.rainProb+"%"}</span>
    </div>`;
  }).join("");
}

function triggerWeatherScenarioTest(presetKey){
  const dist = DISTRICTS.find(d => d.en === document.getElementById("dist")?.value) || DISTRICTS[0];
  const z = ZONES[dist.z] || Object.values(ZONES)[0];
  const activeCropObj = CROPS.find(c => c.id === cropId) || CROPS[0];

  if(presetKey === "live"){
    wxState.mode = "live";
    wxState.fetchedKey = "";
    const wLat = (typeof geoState.lat === "number") ? geoState.lat : dist.lat;
    const wLon = (typeof geoState.lon === "number") ? geoState.lon : dist.lon;
    fetchLiveAgroWeather(wLat, wLon, z, activeCropObj, true).then(() => {
      renderWeatherSheet();
      renderAll();
      showToast(lang==="en" ? "🌐 Synced Live Open-Meteo Forecast!" : "🌐 लाइव मौसम डेटा अपडेट हो गया!");
    });
    return;
  }

  simulateWeatherScenario(presetKey, z, activeCropObj);
  renderWeatherSheet();
  renderAll();
  showToast(lang==="en" ? `🌦️ Scenario Active: ${wxState.spray.badgeEn}` : `🌦️ मौसम परिदृश्य सक्रिय: ${wxState.spray.badgeHi}`);
}

function shareWeatherWhatsApp(){
  const dist = DISTRICTS.find(d => d.en === document.getElementById("dist")?.value) || DISTRICTS[0];
  const cur = wxState.current;
  const wInfo = wmoIconAndText(cur.wmo);
  const p0 = (wxState.phenomena && wxState.phenomena[0]) || null;
  const msg = lang === "en"
    ? `*Fasal Panna — Field Weather & Spray Advisory*\n📍 ${dist.en}, ${getActiveStateName("en")}\n${wInfo.ic} *Current:* ${cur.tempC}°C (${wInfo.en}) | RH: ${cur.rh}% | Wind: ${cur.windKmh} km/h\n🛡️ *Spray Window:* ${wxState.spray.badgeEn} — ${wxState.spray.reasonEn}\n🌧️ *30d Rain Pattern:* ${wxState.rainfallPattern.tagEn}\n${p0 ? "⚠️ *Alert:* " + p0.titleEn + " — " + p0.descEn : ""}\n🔗 ${getAppShareBaseUrl()}`
    : `*फ़सल पन्ना — खेत मौसम एवं स्प्रे सलाह*\n📍 ${dist.hi}, ${getActiveStateName("hi")}\n${wInfo.ic} *वर्तमान:* ${cur.tempC}°C (${wInfo.hi}) | नमी: ${cur.rh}% | हवा: ${cur.windKmh} km/h\n🛡️ *स्प्रे स्थिति:* ${wxState.spray.badgeHi} — ${wxState.spray.reasonHi}\n🌧️ *30-दिन वर्षा:* ${wxState.rainfallPattern.tagHi}\n${p0 ? "⚠️ *अलर्ट:* " + p0.titleHi + " — " + p0.descHi : ""}\n🔗 ${getAppShareBaseUrl()}`;
  window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
}

/* =======================================================================
   LIVE MANDI BHAV & CCEA MSP ENGINE (All Loaded Crops + District APMC)
   ======================================================================= */
let liveMandiOverrides = safeParseJSON(safeGetRaw("session", "fp_mandi_live_v12"), {});
let mandiSyncStamp = "19 Dec 2026";

function getCropMandiBase(cId){
  const cObj = CROPS.find(x => x.id === cId) || CROP_CATALOG.find(x => x.id === cId);
  if(cObj && cObj.mandi) return cObj.mandi;
  return { modal: 4500, min: 4200, max: 4850, delta: 30, msp: 0, mspSeason: "Spot Ref", yldRange: [8, 14], comm: cId };
}

function getDistrictMandiQuote(distEn, cId){
  const base = getCropMandiBase(cId);
  const apmc = DISTRICT_APMC_MAP[distEn] || {
    en: `${distEn} APMC (${stateCode})`,
    hi: `${(DISTRICTS.find(d=>d.en===distEn)||{hi:distEn}).hi} मंडी (${getActiveStateName("hi")})`,
    off: {}
  };
  const ovKey = `${stateCode}::${distEn}::${cId}`;
  if(liveMandiOverrides[ovKey]){
    return { ...base, ...liveMandiOverrides[ovKey], apmcEn: apmc.en, apmcHi: apmc.hi, isLiveApi: true };
  }
  const offset = (apmc.off && typeof apmc.off[cId] === "number") ? apmc.off[cId] : 0;
  const modal = Math.max(base.min - 150, base.modal + offset);
  const minP = Math.min(modal - 60, base.min + Math.round(offset * 0.6));
  const maxP = Math.max(modal + 65, base.max + Math.round(offset * 0.6));
  return { ...base, modal, min: minP, max: maxP, apmcEn: apmc.en, apmcHi: apmc.hi, isLiveApi: false };
}


function formatSeedDisp(seedPerAc, acreMult, seedUnit = ""){
  const tot = (Number(seedPerAc) || 0) * (Number(acreMult) || 1);
  if(seedUnit === "plants") return `${Math.max(1, Math.round(tot))} ${lang==="en"?"plants":"पौधे"}`;
  if(tot > 0 && tot < 1) return `${Math.max(1, Math.round(tot * 1000))} g`;
  if(tot >= 500) return `${(tot / 100).toFixed(1)} Q`;
  return `${tot.toFixed(seedPerAc < 3 ? 2 : 1)} kg`;
}

function formatInr(n){
  return "₹" + Math.round(n).toLocaleString("en-IN");
}

function updateMandiHeaderTicker(dist){
  const c = CROPS.find(x => x.id === cropId) || CROPS[0];
  const q = getDistrictMandiQuote(dist.en, c.id);
  const dShort = lang === "en" ? dist.en : dist.hi;
  const tickerEl = document.getElementById("mandiTickerTxt");
  const deltaEl = document.getElementById("mandiTickerDelta");
  if(tickerEl) tickerEl.innerHTML = `${dShort} • <b>${c.name[lang]} ${formatInr(q.modal)}/Q</b>`;
  if(deltaEl){
    const up = q.delta >= 0;
    deltaEl.className = `m-trend ${up ? "up" : "dn"}`;
    deltaEl.textContent = `${up ? "+" : "-"}₹${Math.abs(q.delta)}`;
  }
}

function renderMandiSheet(){
  const dist = DISTRICTS.find(d => d.en === document.getElementById("dist")?.value) || DISTRICTS[0];
  const activeCrop = CROPS.find(x => x.id === cropId) || CROPS[0];
  const rawArea = parseFloat(document.getElementById("area")?.value) || 1;
  const unitSel = document.getElementById("unit")?.selectedOptions[0];
  const unitMult = parseFloat(unitSel?.value) || 1;
  const unitLabel = unitSel?.getAttribute(lang === "hi" ? "data-hi" : "data-en") || "Acre";
  const acreEq = rawArea * unitMult;

  const qActive = getDistrictMandiQuote(dist.en, activeCrop.id);
  const apmcTitle = lang === "en" ? qActive.apmcEn : qActive.apmcHi;

  document.getElementById("shMandiTitle").textContent = lang === "en"
    ? `📊 ${getActiveStateName("en")} Mandi Bhav & MSP`
    : `📊 ${getActiveStateName("hi")} मंडी भाव एवं MSP`;
  document.getElementById("mandiYardLbl").textContent = lang === "en"
    ? `${apmcTitle.toUpperCase()} • EST. HARVEST VALUE`
    : `${apmcTitle} • अनुमानित फसल मूल्य`;

  const lowEst = Math.round(qActive.yldRange[0] * acreEq * qActive.modal);
  const highEst = Math.round(qActive.yldRange[1] * acreEq * qActive.modal);
  document.getElementById("mandiEstValue").textContent = `${formatInr(lowEst)} – ${formatInr(highEst)}`;

  const mspPart = qActive.msp
    ? (lang==="en" ? `Official MSP ${formatInr(qActive.msp)}/Q (${qActive.mspSeason})` : `सरकारी MSP ${formatInr(qActive.msp)}/क्विं.`)
    : (lang==="en" ? "Spot Market Benchmark" : "खुला बाजार हाजिर संदर्भ");
  document.getElementById("mandiEstSub").textContent = lang === "en"
    ? `Est. for ${rawArea} ${unitLabel} ${activeCrop.name.en} (${(qActive.yldRange[0]*acreEq).toFixed(1)}–${(qActive.yldRange[1]*acreEq).toFixed(1)} Q) @ ${formatInr(qActive.modal)}/Q modal • ${mspPart}.`
    : `${rawArea} ${unitLabel} ${activeCrop.name.hi} (${(qActive.yldRange[0]*acreEq).toFixed(1)}–${(qActive.yldRange[1]*acreEq).toFixed(1)} क्विं.) @ ${formatInr(qActive.modal)}/क्विं. औसत भाव • ${mspPart}।`;

  document.getElementById("mandiSourceNote").textContent = lang === "en"
    ? `● ${qActive.isLiveApi ? "Live Agmarknet Sync" : "Agmarknet / Spot Ref"} (${mandiSyncStamp}, ₹/Q across ${CROPS.length} crops)`
    : `● ${qActive.isLiveApi ? "लाइव एगमार्कनेट भाव" : "एगमार्कनेट / मंडी संदर्भ"} (${mandiSyncStamp}, ₹/क्विं.)`;
  document.getElementById("lblShareMandiWa").textContent = lang === "en" ? "Share Mandi Bhav" : "मंडी भाव शेयर करें";

  const z = ZONES[dist.z] || Object.values(ZONES)[0];
  const rankedCrops = rankCropsForLocation(z);

  document.getElementById("mandiBoardList").innerHTML = rankedCrops.map(cr => {
    const q = getDistrictMandiQuote(dist.en, cr.id);
    const up = q.delta >= 0;
    const perKg = (q.modal / 100).toFixed(1);
    let mspHtml = "";
    if(q.msp > 0){
      const diff = q.modal - q.msp;
      mspHtml = diff >= 0
        ? `<span class="mr-msp-tag above">✓ +₹${diff} ${lang==="en"?"above MSP":"MSP से ऊपर"} (₹${q.msp})</span>`
        : `<span class="mr-msp-tag below">MSP ₹${q.msp} (${lang==="en"?"Floor active":"समर्थन मूल्य"})</span>`;
    } else {
      mspHtml = `<span class="mr-msp-tag spot">${q.mspSeason || "Spot"}</span>`;
    }
    return `<div class="mandi-row ${cr.id===cropId?'active-crop':''}" onclick="selectCrop('${cr.id}');closeSheets()">
      <div class="mr-left">
        <div class="mr-name">
          <span>${cr.icon} ${cr.name[lang]}</span>
          <span class="m-trend ${up?'up':'dn'}" style="font-size:.62rem">${up?'▲ +':'▼ -'}₹${Math.abs(q.delta)}</span>
        </div>
        <div class="mr-sub">${lang==="en"?"Range":"न्यूनतम–अधिकतम"}: ${formatInr(q.min)} – ${formatInr(q.max)}</div>
        ${mspHtml}
      </div>
      <div class="mr-right">
        <div class="mr-price">${formatInr(q.modal)}<small style="font-size:.65rem;font-weight:700">/Q</small></div>
        <div class="mr-kg">₹${perKg} / kg</div>
      </div>
    </div>`;
  }).join("");
}

async function syncLiveMandiQuotes(){
  const btn = document.getElementById("lblMandiSync");
  const dist = DISTRICTS.find(d => d.en === document.getElementById("dist")?.value) || DISTRICTS[0];
  const stNameEn = getActiveStateName("en");
  if(btn) btn.textContent = lang === "en" ? "Syncing..." : "अपडेट हो रहा...";

  let updatedCount = 0;
  if(navigator.onLine && APP_CONFIG.agmarknetApiKey){
    try {
      const url = `https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070?api-key=${encodeURIComponent(APP_CONFIG.agmarknetApiKey)}&format=json&limit=50&filters[state]=${encodeURIComponent(stNameEn)}&filters[district]=${encodeURIComponent(dist.en)}`;
      const res = await fetch(url);
      if(res && res.ok){
        const data = await res.json();
        ((data && data.records) || []).forEach(r => {
          const cName = String(r.commodity || "").toLowerCase();
          const hit = CROPS.find(c => cName.includes(c.id) || (c.mandi && c.mandi.comm.toLowerCase().includes(cName)));
          const modalP = parseFloat(r.modal_price);
          if(hit && modalP > 200){
            liveMandiOverrides[`${stateCode}::${dist.en}::${hit.id}`] = {
              modal: Math.round(modalP),
              min: Math.round(parseFloat(r.min_price) || modalP),
              max: Math.round(parseFloat(r.max_price) || modalP)
            };
            updatedCount++;
          }
        });
        if(updatedCount > 0) safeSetRaw("session", "fp_mandi_live_v12", JSON.stringify(liveMandiOverrides));
      }
    } catch(e){}
  }

  const nowStr = new Date().toLocaleTimeString("en-IN", { hour:"2-digit", minute:"2-digit" });
  mandiSyncStamp = `19 Dec 2026, ${nowStr}`;
  if(btn) btn.textContent = lang === "en" ? "Sync Live" : "ताज़ा भाव";
  renderMandiSheet();
  updateMandiHeaderTicker(dist);
  showToast(updatedCount > 0
    ? (lang==="en" ? `✓ Synced ${updatedCount} live Agmarknet rates!` : `✓ ${updatedCount} लाइव मंडी भाव अपडेट हुए!`)
    : (lang==="en" ? `✓ Latest ${dist.en} APMC & MSP reference rates active` : `✓ ${dist.hi} मंडी व MSP संदर्भ भाव अपडेटेड`)
  );
}

function shareMandiBhavWhatsApp(){
  const dist = DISTRICTS.find(d => d.en === document.getElementById("dist")?.value) || DISTRICTS[0];
  const z = ZONES[dist.z] || Object.values(ZONES)[0];
  const ranked = rankCropsForLocation(z).slice(0, 10);
  const q0 = getDistrictMandiQuote(dist.en, ranked[0].id);
  const apmcName = lang === "en" ? q0.apmcEn : q0.apmcHi;

  const lines = ranked.map(cr => {
    const q = getDistrictMandiQuote(dist.en, cr.id);
    const up = q.delta >= 0 ? `+₹${q.delta}` : `-₹${Math.abs(q.delta)}`;
    const mspTxt = q.msp ? ` (MSP ₹${q.msp})` : "";
    return `${cr.icon} *${cr.name[lang]}*: *${formatInr(q.modal)}/Q* [${up}]${mspTxt}`;
  }).join("\n");

  const hdr = lang === "en"
    ? `*Fasal Panna — ${apmcName} Mandi Bhav*\n📅 ${mandiSyncStamp}\n\n`
    : `*फ़सल पन्ना — ${apmcName} मंडी भाव*\n📅 ${mandiSyncStamp}\n\n`;
  window.open(`https://wa.me/?text=${encodeURIComponent(hdr + lines + partnerFooterLine(dist.en) + "\n🔗 " + getAppShareBaseUrl())}`, "_blank", "noopener");
}

/* =======================================================================
   SEASONAL + LIVE WEATHER NOTIFICATION POP-UP ENGINE (#seasonalPopup)
   ======================================================================= */
let notifTabIdx = 0;
let activeNotifAction = null;

function refreshSeasonalPopupUI(){
  const dist = DISTRICTS.find(d => d.en === document.getElementById("dist")?.value) || DISTRICTS[0];
  const z = ZONES[dist.z] || Object.values(ZONES)[0];
  const season = getActiveFarmingSeason();
  const dDisp = `${lang==="en"?dist.en:dist.hi}, ${stateCode}`;
  const activeCropObj = CROPS.find(c => c.id === cropId) || CROPS[0];

  document.getElementById("npSeasonBadge").textContent = lang === "en"
    ? `🔔 ${season.cropSeasonEn.toUpperCase()} + WEATHER`
    : `🔔 ${season.labelHi} व मौसम`;
  document.getElementById("npZoneLabel").textContent = `${dDisp} • ${z.n}`;

  document.getElementById("lblNpTab0").textContent = lang === "en" ? "Pest & Zone" : "कीट व जोन";
  document.getElementById("lblNpTab1").textContent = lang === "en" ? "Rain & Spray" : "वर्षा व स्प्रे";
  document.getElementById("lblNpTab2").textContent = lang === "en" ? "Mandi & MSP" : "मंडी व MSP";
  document.getElementById("lblNpGps").textContent  = lang === "en" ? "Region" : "राज्य/जिला";
  document.getElementById("lblNpAsk").textContent  = lang === "en" ? "Weather" : "मौसम चार्ट";

  [0,1,2].forEach(i => document.getElementById("npTab" + i)?.classList.toggle("on", i === notifTabIdx));

  const titleEl = document.getElementById("npAlertTitle");
  const descEl  = document.getElementById("npAlertDesc");
  const ctaEl   = document.getElementById("npPrimaryCta");

  if(notifTabIdx === 0){
    titleEl.textContent = lang === "en"
      ? `${dDisp} — ${season.labelEn} Crop & Pest Watch`
      : `${dDisp} — ${season.labelHi} प्रमुख फसल व रोग अलर्ट`;
    descEl.textContent = z[season.key][lang];
    const targetSlide = (activeCropObj.cards && activeCropObj.cards.length) ? 1 : 0;
    ctaEl.textContent = lang === "en" ? `Open ${activeCropObj.name.en} Panna →` : `${activeCropObj.name.hi} पन्ना खोलें →`;
    activeNotifAction = () => { closeSeasonalPopup(); goToSlide(targetSlide, true); };
  } else if(notifTabIdx === 1){
    const p0 = (wxState.phenomena && wxState.phenomena[0]) || null;
    titleEl.textContent = lang === "en"
      ? `${wxState.spray.badgeEn} • ${wxState.rainfallPattern.tagEn}`
      : `${wxState.spray.badgeHi} • ${wxState.rainfallPattern.tagHi}`;
    descEl.textContent = lang === "en"
      ? `${wxState.spray.reasonEn} ${p0 ? p0.descEn : ""}`
      : `${wxState.spray.reasonHi} ${p0 ? p0.descHi : ""}`;
    ctaEl.textContent = lang === "en" ? "30d Rainfall & 7d Forecast →" : "30-दिन वर्षा व 7-दिन मौसम →";
    activeNotifAction = () => { closeSeasonalPopup(); openSheet("weatherSheet"); };
  } else {
    const ranked = rankCropsForLocation(z).slice(0, 3);
    const summary = ranked.map(cr => {
      const q = getDistrictMandiQuote(dist.en, cr.id);
      return `${cr.name[lang]} ${formatInr(q.modal)}/Q${q.msp ? " (MSP ₹"+q.msp+")" : ""}`;
    }).join(" • ");
    titleEl.textContent = lang === "en"
      ? `${dDisp} Top Mandi Rates & MSP Floor`
      : `${dDisp} प्रमुख मंडी भाव व MSP`;
    descEl.textContent = summary;
    ctaEl.textContent = lang === "en" ? "Open Full Mandi Board →" : "सभी मंडी भाव देखें →";
    activeNotifAction = () => { closeSeasonalPopup(); openSheet("mandiSheet"); };
  }
}

function switchNotifTab(idx){ notifTabIdx = idx; refreshSeasonalPopupUI(); }
function openSeasonalPopup(tabIndex = 0){
  notifTabIdx = tabIndex;
  refreshSeasonalPopupUI();
  document.getElementById("seasonalPopup")?.classList.add("show");
  document.getElementById("notifPingDot")?.classList.add("read");
}
function closeSeasonalPopup(){
  document.getElementById("seasonalPopup")?.classList.remove("show");
  safeSetRaw("session", "fp_notif_seen_v12", "1");
}
function onNotifPrimaryAction(){
  if(typeof activeNotifAction === "function") activeNotifAction();
  else closeSeasonalPopup();
}

/* =======================================================================
   DEALER CO-BRANDING, FEEDBACK & BOOKMARKS
   ======================================================================= */
function normalizePhone(raw){
  const digits = String(raw || "").replace(/\D+/g, "");
  if(!digits) return "";
  if(digits.length === 10) return "91" + digits;
  if(digits.length === 12 && digits.startsWith("91")) return digits;
  return digits.slice(0, 14);
}

function parsePartnerFromUrl(){
  const qParams = new URLSearchParams(window.location.search || "");
  const hParams = new URLSearchParams((window.location.hash || "").replace(/^#/, ""));
  const shop = (qParams.get("shop") || hParams.get("shop") || "").trim().slice(0, 55);
  if(shop){
    const phone = normalizePhone(qParams.get("phone") || hParams.get("phone") || "");
    const loc = (qParams.get("loc") || hParams.get("loc") || "").trim().slice(0, 35);
    urlPartner = { shop, phone, loc, fromUrl: true };
    safeSetRaw("session", "fp_url_partner", JSON.stringify(urlPartner));
  }
}

function getActivePartner(distEn){
  if(urlPartner && urlPartner.shop) return urlPartner;
  const dp = APP_CONFIG.districtPartners && APP_CONFIG.districtPartners[distEn];
  if(dp && dp.shop) return { shop: dp.shop, phone: normalizePhone(dp.phone), loc: dp.loc || distEn, fromUrl: false };
  return null;
}

function clearUrlPartner(){
  urlPartner = null;
  safeRemoveRaw("session", "fp_url_partner");
  try { history.replaceState(null, "", window.location.origin + window.location.pathname + window.location.hash); } catch(e){}
  renderAll();
}

function updatePartnerBanner(distEn, curCardTitle){
  const bar = document.getElementById("partnerBar");
  const partner = getActivePartner(distEn);
  if(!partner){ bar.classList.remove("show"); return; }
  bar.classList.add("show");
  document.getElementById("partnerText").textContent = `🏪 ${partner.shop}${partner.loc ? " ("+partner.loc+")" : ""}`;
  document.getElementById("partnerClearBtn").style.display = partner.fromUrl ? "inline-block" : "none";
  const cta = document.getElementById("partnerCta");
  if(partner.phone){
    const msg = lang==="en"
      ? `Namaste ${partner.shop}, I checked *${curCardTitle || "crop care"}* on *Fasal Panna*. Please share input availability.`
      : `नमस्ते ${partner.shop}, मैंने *फ़सल पन्ना* पर *${curCardTitle || "फसल सलाह"}* देखा। कृपया दवा/बीज उपलब्धता बताएं।`;
    cta.href = `https://wa.me/${partner.phone}?text=${encodeURIComponent(msg)}`;
    cta.style.display = "inline-flex";
    cta.textContent = lang==="en" ? "💬 Ask Counter" : "💬 काउंटर पूछें";
  } else { cta.style.display = "none"; }
}

function buildCustomDealerUrl(){
  const shop = (document.getElementById("dlShop").value || "").trim();
  const phone = normalizePhone(document.getElementById("dlPhone").value || "");
  const loc = (document.getElementById("dlLoc").value || "").trim();
  if(!shop) return "";
  const base = getCleanBaseOriginPath();
  const qp = new URLSearchParams();
  qp.set("shop", shop);
  if(phone) qp.set("phone", phone);
  if(loc) qp.set("loc", loc);
  return `${base}?${qp.toString()}#state=${encodeURIComponent(stateCode)}&crop=${encodeURIComponent(cropId)}`;
}
function updateDealerLinkPreview(){
  document.getElementById("dlUrlPreview").textContent = buildCustomDealerUrl() || "Enter shop name above to generate co-branded URL...";
}
async function copyDealerUrl(){
  const url = buildCustomDealerUrl();
  if(!url){ showToast("Enter Shop / FPO name first"); return; }
  try { await navigator.clipboard.writeText(url); showToast("🔗 Co-Branded Counter Link Copied!"); }
  catch(e){ prompt("Copy Counter URL:", url); }
}
function previewDealerLive(){
  const shop = (document.getElementById("dlShop").value || "").trim();
  if(!shop){ showToast("Enter Shop / FPO name first"); return; }
  urlPartner = { shop, phone: normalizePhone(document.getElementById("dlPhone").value || ""), loc: (document.getElementById("dlLoc").value || "").trim(), fromUrl: true };
  safeSetRaw("session", "fp_url_partner", JSON.stringify(urlPartner));
  closeSheets(); renderAll(); showToast(`🏪 Live Preview Active: ${shop}`);
}
function pitchDealerWhatsApp(){
  const url = buildCustomDealerUrl();
  const shop = (document.getElementById("dlShop").value || "").trim();
  const phone = normalizePhone(document.getElementById("dlPhone").value || "");
  if(!url){ showToast("Enter Shop / FPO name first"); return; }
  const pitch = `Namaste *${shop}*,\n\nHere is your co-branded *Fasal Panna (फ़सल पन्ना)* All-Crop Spray, Weather & Mandi link for farmers:\n🔗 ${url}\n\n✅ Works offline on farmer phones\n✅ Displays *${shop}* + direct WhatsApp button on cards\n✅ Stamps your counter on shared Visual Prescription Slips (PNG)`;
  window.open(phone ? `https://wa.me/${phone}?text=${encodeURIComponent(pitch)}` : `https://wa.me/?text=${encodeURIComponent(pitch)}`, "_blank", "noopener");
}

function composeFeedbackPayload(){
  const dist = document.getElementById("dist").value || stateCode;
  const c = CROPS.find(x => x.id === cropId) || CROPS[0];
  const topic = document.getElementById("fbType").value;
  const village = (document.getElementById("fbVillage").value || "").trim();
  const note = (document.getElementById("fbNote").value || "").trim();
  const curKey = currentDeckKeys[curSlide];
  return { dist: `${dist}, ${stateCode}`, cropName: c.name.en, topic, village, note, cardRef: curKey ? `${curKey.cropId}/${curKey.cardId}` : cropId };
}
function sendFeedbackWhatsApp(){
  const p = composeFeedbackPayload();
  if(!p.note){ showToast(lang==="en" ? "Please write a brief symptom or note first" : "कृपया संक्षिप्त विवरण लिखें"); return; }
  const msg = `*Fasal Panna — Community Desk*\n📌 Topic: ${p.topic}\n📍 Region: ${p.dist}${p.village ? " ("+p.village+")" : ""}\n🌱 Crop Page: ${p.cropName} [${p.cardRef}]\n📝 Note: ${p.note}`;
  const num = normalizePhone(APP_CONFIG.ownerWhatsApp);
  window.open(num ? `https://wa.me/${num}?text=${encodeURIComponent(msg)}` : `https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
  closeSheets();
}
function sendFeedbackGitHub(){
  const p = composeFeedbackPayload();
  if(!p.note){ showToast(lang==="en" ? "Please write a brief symptom or note first" : "कृपया संक्षिप्त विवरण लिखें"); return; }
  const ghUrl = `https://github.com/${APP_CONFIG.githubRepo}/issues/new?title=${encodeURIComponent("["+p.topic+"] "+p.cropName+" — "+p.dist)}&body=${encodeURIComponent(p.note)}`;
  window.open(ghUrl, "_blank", "noopener");
  closeSheets();
}

function savePrefs(){
  const dEl = document.getElementById("dist");
  prefs = {
    lang, stateCode, belt, cropId, sunlight, flipMode,
    dist: dEl ? dEl.value : "Jaipur",
    area: document.getElementById("area").value,
    unit: document.getElementById("unit").value,
    tank: document.getElementById("tank").value
  };
  safeSetRaw("local", "fp_prefs_v12", JSON.stringify(prefs));
}

function saveBookmarks(){
  safeSetRaw("local", "fp_bookmarks_v7", JSON.stringify(bookmarks));
  updateBookmarkBadge();
}
function updateBookmarkBadge(){
  const btn = document.getElementById("bmTopBtn");
  const badge = document.getElementById("lblSavedBtn");
  if(badge){ badge.textContent = String(bookmarks.length); badge.classList.toggle("show", bookmarks.length > 0); }
  if(btn){ btn.classList.toggle("bm-has", bookmarks.length > 0); btn.classList.toggle("bm-active", viewMode === "saved"); }
}
function onSavedToolbarTap(){ openSheet("bmSheet"); }
function isBookmarked(bmKey){ return bookmarks.includes(bmKey); }
function toggleBookmark(bmKey){
  const idx = bookmarks.indexOf(bmKey);
  if(idx >= 0){ bookmarks.splice(idx, 1); showToast(lang==="en" ? "Removed from Saved Pages" : "सेव सूची से हटाया गया"); }
  else { bookmarks.unshift(bmKey); showToast(lang==="en" ? "🔖 Saved to Fasal Panna!" : "🔖 फ़सल पन्ना में सेव हो गया!"); }
  saveBookmarks();
  if(viewMode === "saved" && bookmarks.length === 0){ viewMode = "crop"; curSlide = 0; }
  renderAll();
  if(document.getElementById("bmSheet").classList.contains("open")) renderBookmarkSheet();
}

/* =======================================================================
   DEEP-LINK URL ROUTING (#state=RJ&crop=mustard&card=blueprint)
   ======================================================================= */
function getCleanBaseOriginPath(){
  const host = (window.location.hostname || "").toLowerCase();
  if (host === "localhost" || host === "127.0.0.1") {
    return window.location.origin + window.location.pathname;
  }
  return "https://fasalpanna.in/";
}

function makeCardUrl(cId, cardId){
  const base = getCleanBaseOriginPath();
  const distEn = document.getElementById("dist")?.value || "Jaipur";
  const partner = getActivePartner(distEn);
  let qStr = "";
  if(partner && partner.fromUrl && partner.shop){
    const qp = new URLSearchParams();
    qp.set("shop", partner.shop);
    if(partner.phone) qp.set("phone", partner.phone);
    if(partner.loc) qp.set("loc", partner.loc);
    qStr = "?" + qp.toString();
  }
  return `${base}${qStr}#state=${encodeURIComponent(stateCode)}&crop=${encodeURIComponent(cId)}&card=${encodeURIComponent(cardId)}`;
}

function syncUrlHashQuietly(){
  if(document.getElementById("fpTabNewsBtn")?.classList.contains("on") || document.getElementById("fpTabVadBtn")?.classList.contains("on") || document.getElementById("fpTabMusicBtn")?.classList.contains("on")) return;
  const item = currentDeckKeys[curSlide];
  if(!item) return;
  const hash = `#state=${encodeURIComponent(stateCode)}&crop=${encodeURIComponent(item.cropId)}&card=${encodeURIComponent(item.cardId)}`;
  try { history.replaceState(null, "", window.location.pathname + window.location.search + hash); } catch(e){}
  const distEn = document.getElementById("dist")?.value || "Jaipur";
  const cr = CROPS.find(x => x.id === item.cropId);
  let title = cr ? cr.name[lang] : "";
  if(cr && item.cardId !== "blueprint" && item.cardId !== "rules"){
    const cd = (cr.cards || []).find(s => s.id === item.cardId);
    if(cd) title += " — " + cd.t[lang];
  }
  updatePartnerBanner(distEn, title);
}

async function applyHashRouteAsync(){
  const h = (window.location.hash || "").replace(/^#/, "");
  if(!h) return false;
  const params = new URLSearchParams(h);
  const sheetParam = (params.get("sheet") || "").toLowerCase();
  if(sheetParam === "mandi") setTimeout(() => openSheet("mandiSheet"), 120);
  else if(sheetParam === "weather") setTimeout(() => openSheet("weatherSheet"), 120);
  else if(sheetParam === "search") setTimeout(() => openSheet("searchSheet"), 120);
  else if(sheetParam === "geo") setTimeout(() => openSheet("geoSheet"), 120);
  const stParam = (params.get("state") || "").toUpperCase();
  const cParam = params.get("crop");
  const kParam = params.get("card");

  if(stParam && STATE_REGISTRY.some(s => s.code === stParam) && stParam !== stateCode){
    await activateStateAndDistrict(stParam, "", true);
  }
  if(!cParam || !CROP_CATALOG.some(x => x.id === cParam)) return false;

  await ensureCropLoaded(cParam, stateCode);
  CROPS = rebuildActiveCropsListForState(stateCode);
  const foundCrop = CROPS.find(x => x.id === cParam);
  if(!foundCrop) return false;

  viewMode = "crop";
  cropId = foundCrop.id;
  if(kParam === "blueprint" || !kParam) curSlide = 0;
  else if(kParam === "rules") curSlide = foundCrop.cards.length + 1;
  else {
    const cIdx = foundCrop.cards.findIndex(s => s.id === kParam);
    curSlide = cIdx >= 0 ? cIdx + 1 : 0;
  }
  return true;
}

/* =======================================================================
   BOOKMARK SHEET RENDERER & CATEGORY FILTER
   ======================================================================= */
function describeBookmarkKey(bmKey){
  const [cId, cardId] = String(bmKey).split("::");
  const cr = CROPS.find(x => x.id === cId);
  if(!cr) return null;
  if(cardId === "blueprint") return {bmKey, crop:cr, cardId:"blueprint", title:`${cr.name[lang]} — ${lang==="en"?"Seed & Fertilizer Plan":"बीज व खाद प्लान"}`, sub:cr.info.var};
  if(cardId === "rules") return {bmKey, crop:cr, cardId:"rules", title:`${cr.name[lang]} — ${lang==="en"?"5 Tank Mixing Rules":"5 स्प्रे सुरक्षा नियम"}`, sub:"W-A-L-E • 180–220 L/ac"};
  const s = (cr.cards || []).find(x => x.id === cardId);
  if(!s) return null;
  const bList = s.meds.map(m => (m.brands&&m.brands[0]) ? m.brands[0] : m.tech).join(", ");
  return {bmKey, crop:cr, cardId:s.id, title:`${cr.name[lang]} — ${s.t[lang]}`, sub:bList};
}

function renderBookmarkSheet(){
  const listEl = document.getElementById("bmList");
  const tb = document.getElementById("bmToolbar");
  const valid = bookmarks.map(describeBookmarkKey).filter(Boolean);
  if(!valid.length){
    tb.innerHTML = "";
    listEl.innerHTML = `<div style="padding:16px;text-align:center;color:var(--mut);font-size:.86rem;background:#f8fafc;border-radius:12px;border:1px dashed #cbd5e1">
      ${lang==="en" ? "No saved pages yet. Tap <b>Save</b> on any Fasal Panna card to build your offline deck." : "अभी कोई पन्ना सेव नहीं है। किसी भी कार्ड के नीचे <b>सेव</b> दबाकर अपनी ऑफलाइन सूची बनाएं।"}
    </div>`;
    return;
  }
  const combinedWa = `*Fasal Panna — Saved Crop Pages (${valid.length})*\n` +
    valid.map((v, i) => `${i+1}. *${v.title}*\n   🏷️ ${v.sub}\n   🔗 ${makeCardUrl(v.crop.id, v.cardId)}`).join("\n\n");
  tb.innerHTML = `
    <button class="dbtn bm-on" style="flex:1;height:36px" onclick="openSavedDeck()">📖 ${lang==="en"?"Flip Saved ("+valid.length+")":"सेव पन्ने पलटें ("+valid.length+")"}</button>
    <a class="dbtn share" style="flex:1;height:36px" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(combinedWa)}">📲 ${lang==="en"?"Share All":"सभी भेजें"}</a>
    <button class="dbtn" style="width:42px;height:36px" onclick="clearAllBookmarks()">🗑️</button>`;
  listEl.innerHTML = valid.map(v => `
    <div class="bm-row">
      <div class="bm-info" onclick="jumpToBookmarkKey('${v.bmKey}')"><strong>${v.crop.icon} ${v.title}</strong><small>${v.sub}</small></div>
      <button class="bm-del" onclick="toggleBookmark('${v.bmKey}')">✕</button>
    </div>`).join("");
}

function openSavedDeck(){
  if(!bookmarks.length) return;
  closeSheets(); viewMode = "saved"; curSlide = 0; renderAll();
  if(flipMode === "snap") document.getElementById("stageWrap").scrollTo({top:0, behavior:"instant"});
}
function clearAllBookmarks(){
  bookmarks = []; saveBookmarks();
  if(viewMode === "saved"){ viewMode = "crop"; curSlide = 0; }
  renderBookmarkSheet(); renderAll();
}
async function jumpToBookmarkKey(bmKey){
  const [cId, cardId] = String(bmKey).split("::");
  await ensureCropLoaded(cId, stateCode);
  CROPS = rebuildActiveCropsListForState(stateCode);
  const cr = CROPS.find(x => x.id === cId);
  if(!cr) return;
  closeSheets(); viewMode = "crop"; cropId = cr.id;
  if(cardId === "blueprint") curSlide = 0;
  else if(cardId === "rules") curSlide = cr.cards.length + 1;
  else { const idx = cr.cards.findIndex(s => s.id === cardId); curSlide = idx >= 0 ? idx + 1 : 0; }
  savePrefs(); renderAll();
  if(flipMode === "snap") setTimeout(() => goToSlide(curSlide, true), 50);
}

function setFlipMode(val){
  flipMode = val;
  document.getElementById("stageWrap").classList.toggle("snap-mode", flipMode === "snap");
  savePrefs(); renderAll(); goToSlide(curSlide, false);
}

const ALL_CATEGORY_DEFS = [
  { id: "zone",       en: "Zone Top",   hi: "क्षेत्रीय" },
  { id: "all",        en: "All (40)",   hi: "सभी (40)" },
  { id: "Cereals",    en: "Cereals",    hi: "अनाज" },
  { id: "Oilseeds",   en: "Oilseeds",   hi: "तिलहन" },
  { id: "Pulses",     en: "Pulses",     hi: "दलहन" },
  { id: "Cash Crops", en: "Cash Crops", hi: "नकदी" },
  { id: "Vegetables", en: "Vegetables", hi: "सब्जियां" },
  { id: "Spices",     en: "Spices",     hi: "मसाले" },
  { id: "Fruits",     en: "Fruits",     hi: "बागवानी" }
];

function getActiveCropCategories(){
  const catSet = new Set(CROPS.map(c => c.category));
  return ALL_CATEGORY_DEFS.filter(d => d.id === "zone" || d.id === "all" || catSet.has(d.id));
}

function closeCatDropdown(){
  document.getElementById("catDropdown")?.classList.remove("open");
}

function renderCatDropdown(){
  const dd = document.getElementById("catDropdown");
  if(!dd) return;
  const dist = DISTRICTS.find(d => d.en === document.getElementById("dist")?.value) || DISTRICTS[0];
  const z = ZONES[dist.z] || Object.values(ZONES)[0];
  const zSet = new Set(z.c || []);
  const activeCats = getActiveCropCategories();

  dd.innerHTML = activeCats.map(cat => {
    let cnt = CROPS.length;
    if(cat.id === "zone") cnt = CROPS.filter(c => zSet.has(c.id)).length || CROPS.length;
    else if(cat.id !== "all") cnt = CROPS.filter(c => c.category === cat.id).length;
    const isOn = cat.id === cropCategory;
    const rawLbl = (lang === "en" ? cat.en : cat.hi).replace(/\s*\(\d+\)$/, "");
    return `<button type="button" class="cat-dd-item ${isOn?'on':''}" onclick="setCropCategory('${cat.id}')">
      <span>${rawLbl}</span>
      <span class="cat-dd-cnt">${cnt}</span>
    </button>`;
  }).join("");
}

function toggleCatDropdown(ev){
  if(ev && ev.stopPropagation) ev.stopPropagation();
  const dd = document.getElementById("catDropdown");
  if(!dd) return;
  const willOpen = !dd.classList.contains("open");
  if(willOpen){
    document.getElementById("seasonalPopup")?.classList.remove("show");
    renderCatDropdown();
    dd.classList.add("open");
  } else {
    dd.classList.remove("open");
  }
}

function setCropCategory(catId){
  cropCategory = catId;
  closeCatDropdown();
  const dist = DISTRICTS.find(d => d.en === document.getElementById("dist")?.value) || DISTRICTS[0];
  const z = ZONES[dist.z] || Object.values(ZONES)[0];
  const filtered = getFilteredRankedCrops(z);
  if(filtered.length && !filtered.some(c => c.id === cropId)){
    selectCrop(filtered[0].id);
  } else {
    renderAll();
  }
  if(document.getElementById("searchSheet")?.classList.contains("open")) renderSearchList();
}

function getFilteredRankedCrops(z){
  const ranked = rankCropsForLocation(z);
  if(cropCategory === "all" || cropCategory === "zone") return ranked;
  const sub = ranked.filter(c => c.category === cropCategory);
  return sub.length ? sub : ranked;
}

const _missingAssets = new Set();
function candidatePaths(base){
  if(!base || _missingAssets.has(base)) return [];
  return [`./assets/${base}.webp`];
}

function blueprintSvg(c, seedDisp, rawArea, unitLabel){
  const seedLbl = c.info.seedUnit === "plants"
    ? (lang === "en" ? "Total Plants" : "कुल पौधे")
    : (lang === "en" ? "Seed Rate" : "कुल बीज");
  return `<div class="bp-hero">
    <div class="bp-hero-head">
      <div class="bp-hero-ico">${c.icon}</div>
      <div class="bp-hero-titles">
        <h3>${c.name[lang]} — ${lang==="en"?"Sowing & Nutrition":"बुवाई व खाद"}</h3>
        <p>${c.season[lang]} • ${c.info.win} • ${rawArea} ${unitLabel}</p>
      </div>
    </div>
    <div class="bp-kpis">
      <div class="bp-kpi"><small>${seedLbl}</small><b>${seedDisp}</b></div>
      <div class="bp-kpi"><small>${lang==="en"?"Spacing":"कतार दूरी"}</small><b>${c.info.spc}</b></div>
      <div class="bp-kpi"><small>${lang==="en"?"Yield Ref":"सामान्य उपज"}</small><b>${c.info.yld[lang]}</b></div>
    </div>
  </div>`;
}

function organHeroSvg(s){
  const part = s.organ;
  const hi = "#f87171", base = "#34d399";
  const scoutCue = lang === "en"
    ? "Check highlighted plant zone across 5–10 border & inner plants before spraying."
    : "स्प्रे से पूर्व खेत के किनारों व बीच के 5–10 पौधों में चिह्नित लाल भाग की जांच करें।";
  return `<div class="organ-hero">
    <div class="organ-svg-box">
      <svg viewBox="22 16 124 148" width="100%" height="100%" preserveAspectRatio="xMidYMid meet">
        <line x1="28" y1="130" x2="140" y2="130" stroke="rgba(255,255,255,0.24)" stroke-width="1.5" stroke-dasharray="3,3"/>
        <path d="M84 130 L84 156 M84 138 L65 151 M84 141 L103 152" stroke="${part==='root'?hi:'rgba(253,224,71,0.55)'}" stroke-width="${part==='root'?4.2:2.2}" stroke-linecap="round" fill="none"/>
        ${part==='root'?'<circle cx="84" cy="143" r="15" fill="rgba(248,113,113,.22)" stroke="#f87171" stroke-width="1.6"/>':''}
        <path d="M84 130 L84 44" stroke="${part==='stem'?hi:base}" stroke-width="${part==='stem'?5:3.2}" stroke-linecap="round"/>
        <path d="M84 98 Q54 86 48 101 Q64 110 84 100 Z" fill="${part==='leaf'?hi:base}" opacity=".94"/>
        <path d="M84 80 Q114 68 120 83 Q104 92 84 82 Z" fill="${part==='leaf'?hi:base}" opacity=".94"/>
        <path d="M84 54 Q73 33 84 24 Q95 33 84 54 Z" fill="${part==='whorl'?hi:base}"/>
        ${part==='whorl'?'<circle cx="84" cy="38" r="15" fill="rgba(248,113,113,.22)" stroke="#f87171" stroke-width="1.6"/>':''}
        <ellipse cx="102" cy="54" rx="6.5" ry="12" transform="rotate(20 102 54)" fill="${part==='pod'?hi:base}"/>
        ${part==='pod'?'<circle cx="102" cy="54" r="15" fill="rgba(248,113,113,.22)" stroke="#f87171" stroke-width="1.6"/>':''}
        ${part==='leaf'?'<circle cx="65" cy="97" r="15" fill="rgba(248,113,113,.22)" stroke="#f87171" stroke-width="1.6"/>':''}
        ${part==='stem'?'<circle cx="84" cy="86" r="15" fill="rgba(248,113,113,.22)" stroke="#f87171" stroke-width="1.6"/>':''}
      </svg>
    </div>
    <div class="organ-meta">
      <div class="organ-target-pill">
        <span class="organ-target-dot"></span>
        <span>${lang==="en"?"Scout: ":"जांच भाग: "}${s.organLbl[lang]}</span>
      </div>
      <div class="organ-stage-line">${lang==="en"?"Crop Window: ":"अवस्था: "}${s.stg}  •  PHI ${s.phi}</div>
      <div class="organ-scout-hint">${scoutCue}</div>
    </div>
  </div>`;
}

function rulesHeroSvg(tankL){
  const steps = lang === "en"
    ? [["1","50% Water"],["2","WP / WG"],["3","SC / SL"],["4","EC / Oil"],["5","Top-up"]]
    : [["1","50% पानी"],["2","पाउडर WP"],["3","गाढ़ा SC/SL"],["4","तेल EC"],["5","पूरा पानी"]];
  return `<div class="rules-hero">
    <div>
      <div class="rules-hero-title">${lang==="en"?"W-A-L-E Safe Tank Mixing Order":"टंकी में दवा घोलने का सही क्रम"}</div>
      <div class="rules-hero-sub">${lang==="en"?"Prevents curdling, nozzle clog & leaf scorch":"दवा फटने, नोजल जाम व पत्ती जलने से बचाव"} (${tankL}L)</div>
    </div>
    <div class="wale-steps">
      ${steps.map(([n, lbl]) => `<div class="wale-step"><span class="wale-num">${n}</span><span class="wale-lbl">${lbl}</span></div>`).join("")}
    </div>
  </div>`;
}

function setBelt(b){
  belt = b;
  document.querySelectorAll(".belt").forEach(x => x.classList.remove("on"));
  document.getElementById("b-" + b)?.classList.add("on");
  populateDist();
  onManualDistrictChange();
}

function toggleSun(){
  sunlight = !sunlight;
  document.body.classList.toggle("sunlight", sunlight);
  savePrefs();
}

function syncChromeLanguage(){
  document.getElementById("langBtn").textContent = lang==="en" ? "हिं" : "EN";
  document.getElementById("appTitle").textContent = lang==="en" ? APP_CONFIG.appNameEn : APP_CONFIG.appNameHi;
  const mi = document.getElementById("lblMiniInstall"); if(mi) mi.textContent = lang==="en" ? "Install App" : "ऐप इंस्टॉल";
  
  const gm = document.getElementById("lblGpsDetectMini"); if(gm) gm.textContent = lang==="en" ? "Auto-Detect GPS" : "GPS से पहचानें";
  document.getElementById("shBmTitle").textContent = lang==="en" ? "🔖 Saved Fasal Panna Pages" : "🔖 सेव किए गए फ़सल पन्ने";
  populateStateSelectors();
  populateStateBeltsAndUnits();
  updateBookmarkBadge();
  updateWeatherHeaderIndicators();
  if(document.getElementById("seasonalPopup")?.classList.contains("show")) refreshSeasonalPopupUI();
}

function toggleLang(){
  lang = lang==="en" ? "hi" : "en";
  syncChromeLanguage();
  populateDist();
  saveAndRebuild();
}

function openSheet(id){
  closeCatDropdown();
  document.getElementById("seasonalPopup")?.classList.remove("show");
  document.getElementById(id)?.classList.add("open");
  if(id==="searchSheet"){
    renderSearchList();
    ensureSearchIndexLoaded().then(() => renderSearchList());
    setTimeout(()=>document.getElementById("qInput")?.focus(), 80);
  } else if(id==="bmSheet"){
    renderBookmarkSheet();
  } else if(id==="dealerSheet"){
    updateDealerLinkPreview();
  } else if(id==="geoSheet"){
    refreshGeoSheetUI();
  } else if(id==="mandiSheet"){
    renderMandiSheet();
  } else if(id==="weatherSheet"){
    renderWeatherSheet();
  }
}
function closeSheets(){
  document.querySelectorAll(".sheet-backdrop").forEach(s => s.classList.remove("open"));
}

function openModal(src, cap){
  if(!src) return;
  document.getElementById("modalPic").src = src;
  document.getElementById("modalCap").textContent = cap || "";
  document.getElementById("imgModal").classList.add("open");
}
function closeModal(){ document.getElementById("imgModal").classList.remove("open"); }

async function selectCrop(id, slideDirection = 0){
  if(isAnimating) return;
  viewMode = "crop";
  cropId = id;
  curSlide = 0;

  await ensureCropLoaded(id, stateCode);
  CROPS = rebuildActiveCropsListForState(stateCode);

  const dist = DISTRICTS.find(d => d.en === document.getElementById("dist")?.value) || DISTRICTS[0];
  const z = ZONES[dist.z] || Object.values(ZONES)[0];
  const activeCropObj = CROPS.find(c => c.id === cropId) || CROPS[0];
  evaluateWeatherIntelligence(z, activeCropObj);
  updateWeatherHeaderIndicators();

  savePrefs();
  renderAll();
  syncUrlHashQuietly();
  if(flipMode === "snap") document.getElementById("stageWrap").scrollTo({top:0, behavior:"instant"});

  if(slideDirection !== 0){
    const activeCard = getVisibleActiveCard();
    if(activeCard){
      isAnimating = true;
      const startX = slideDirection === 1 ? "92%" : "-92%";
      activeCard.style.transition = "none";
      activeCard.style.transform = `translate3d(${startX}, 0, 0)`;
      void activeCard.offsetWidth;
      activeCard.style.transition = "transform 0.22s cubic-bezier(0.22, 1, 0.36, 1)";
      activeCard.style.transform = "translate3d(0, 0, 0)";
      setTimeout(() => {
        activeCard.style.transition = "";
        activeCard.style.transform = "";
        isAnimating = false;
      }, 230);
    }
  }
}

function getNeighborCrop(dir){
  const len = orderedCropIds.length || 1;
  const curIdx = Math.max(0, orderedCropIds.indexOf(cropId));
  const nextIdx = (curIdx + dir + len) % len;
  return CROPS.find(c => c.id === orderedCropIds[nextIdx]) || CROPS[0];
}

function getVisibleActiveCard(){
  if(flipMode === "snap"){
    const slides = document.querySelectorAll("#slidesHost .slide");
    return slides[curSlide]?.querySelector(".scard") || null;
  }
  return document.querySelector("#slidesHost .slide.active .scard");
}

function stepCrop(dir){
  if(isAnimating) return;
  const target = getNeighborCrop(dir);
  const activeCard = getVisibleActiveCard();
  if(activeCard){
    isAnimating = true;
    const exitX = dir === 1 ? "-96%" : "96%";
    activeCard.style.transition = "transform 0.16s ease-in";
    activeCard.style.transform = `translate3d(${exitX}, 0, 0)`;
    setTimeout(() => {
      isAnimating = false;
      selectCrop(target.id, dir);
    }, 160);
  } else {
    selectCrop(target.id, dir);
  }
}

function switchMed(cardId, idx){ medChoice[cardId] = idx; renderAll(); }



function updateDots(){
  document.querySelectorAll("#rail .rdot").forEach((d,i) => d.classList.toggle("on", i===curSlide));
  const activeBody = document.querySelector("#slidesHost .slide.active .cbody");
  if(activeBody) activeBody.scrollTop = 0;
  syncUrlHashQuietly();
}

function onSnapScroll(){
  if(flipMode !== "snap") return;
  const wrap = document.getElementById("stageWrap");
  const h = wrap.clientHeight || 1;
  curSlide = Math.round(wrap.scrollTop / h);
  updateDots();
}

/* =======================================================================
   UNIFIED 2-AXIS GESTURE ENGINE:
   - LEFT / RIGHT SWIPE -> CROP CHANGE (Horizontal Slide)
   - UP / DOWN SWIPE    -> PAGE FLIP WITHIN CROP (3D Split-Hinge Flip)
   ======================================================================= */
const flipState = { active:false, dir:0, targetIdx:0 };

function cloneCardMarkup(slideIdx){
  const slides = document.querySelectorAll("#slidesHost .slide");
  const card = slides[slideIdx]?.querySelector(".scard");
  if(!card) return "";
  const cl = card.cloneNode(true);
  cl.querySelectorAll("[id]").forEach(el => el.removeAttribute("id"));
  return cl.outerHTML;
}

function setup3DRig(dir, nextIdx){
  const rig = document.getElementById("flipRig");
  const leaf = document.getElementById("rigLeaf");
  const curHtml = cloneCardMarkup(curSlide);
  const nxtHtml = cloneCardMarkup(nextIdx);

  leaf.style.transition = "none";
  if(dir === 1){
    document.getElementById("rigTopInner").innerHTML = curHtml;
    document.getElementById("rigBotInner").innerHTML = nxtHtml;
    document.getElementById("leafFrontInner").innerHTML = curHtml;
    document.getElementById("leafBackInner").innerHTML = nxtHtml;
    leaf.className = "flip-leaf from-bot";
    leaf.style.transform = "rotateX(0deg)";
  } else {
    document.getElementById("rigTopInner").innerHTML = nxtHtml;
    document.getElementById("rigBotInner").innerHTML = curHtml;
    document.getElementById("leafFrontInner").innerHTML = curHtml;
    document.getElementById("leafBackInner").innerHTML = nxtHtml;
    leaf.className = "flip-leaf from-top";
    leaf.style.transform = "rotateX(0deg)";
  }

  document.querySelectorAll("#slidesHost .slide").forEach(s => s.classList.remove("active"));
  rig.classList.add("on");
  flipState.active = true;
  flipState.dir = dir;
  flipState.targetIdx = nextIdx;
  applyRigProgress(0);
}

function applyRigProgress(p){
  const clamped = Math.max(0, Math.min(1, p));
  const deg = flipState.dir === 1 ? (clamped * 180) : (-clamped * 180);
  const leaf = document.getElementById("rigLeaf");
  leaf.style.transform = `rotateX(${deg.toFixed(2)}deg)`;

  const sinVal = Math.sin(clamped * Math.PI);
  if(flipState.dir === 1){
    document.getElementById("shadeBot").style.opacity = ((1 - clamped) * 0.45).toFixed(2);
    document.getElementById("shadeTop").style.opacity = (clamped * 0.42).toFixed(2);
  } else {
    document.getElementById("shadeTop").style.opacity = ((1 - clamped) * 0.45).toFixed(2);
    document.getElementById("shadeBot").style.opacity = (clamped * 0.42).toFixed(2);
  }
  document.getElementById("shadeFront").style.opacity = (sinVal * 0.18).toFixed(2);
  document.getElementById("shadeBack").style.opacity  = (sinVal * 0.18).toFixed(2);
}

function finish3DRig(commit){
  if(!flipState.active) return;
  isAnimating = true;
  const leaf = document.getElementById("rigLeaf");
  leaf.style.transition = "transform 0.34s cubic-bezier(0.22, 1, 0.36, 1)";
  applyRigProgress(commit ? 1 : 0);

  setTimeout(() => {
    if(commit) curSlide = flipState.targetIdx;
    document.getElementById("flipRig").classList.remove("on");
    const slides = document.querySelectorAll("#slidesHost .slide");
    slides.forEach((s, i) => s.classList.toggle("active", i === curSlide));
    updateDots();
    flipState.active = false;
    isAnimating = false;
  }, 355);
}

function goToSlide(targetIdx, animate = true){
  if(targetIdx < 0 || targetIdx >= totalCount) return;
  if(flipMode === "snap"){
    curSlide = targetIdx;
    const slides = document.querySelectorAll("#slidesHost .slide");
    if(slides[targetIdx]) slides[targetIdx].scrollIntoView({behavior: animate ? "smooth" : "instant"});
    updateDots();
    return;
  }
  if(isAnimating || targetIdx === curSlide){
    const slides = document.querySelectorAll("#slidesHost .slide");
    slides.forEach((s, i) => s.classList.toggle("active", i === curSlide));
    updateDots();
    return;
  }
  if(!animate){
    curSlide = targetIdx;
    const slides = document.querySelectorAll("#slidesHost .slide");
    slides.forEach((s, i) => s.classList.toggle("active", i === curSlide));
    updateDots();
    return;
  }
  const dir = targetIdx > curSlide ? 1 : -1;
  setup3DRig(dir, targetIdx);
  void document.getElementById("rigLeaf").offsetWidth;
  finish3DRig(true);
}

(function init2AxisTouchEngine(){
  const stage = document.getElementById("stageWrap");
  const pill = document.getElementById("cropSwipePill");
  let startX = 0, startY = 0, startTime = 0;
  let axis = null; // "x" (crop switch) or "y" (page flip)
  let draggingY = false, draggingX = false, ignoreTouch = false;
  let lastProgressY = 0, lastDx = 0;

  stage.addEventListener("touchstart", e => {
    if(isAnimating || e.touches.length !== 1) return;
    ignoreTouch = false;
    axis = null;
    draggingY = false;
    draggingX = false;
    lastProgressY = 0;
    lastDx = 0;
    startX = e.touches[0].clientX;
    startY = e.touches[0].clientY;
    startTime = Date.now();
  }, {passive: true});

  stage.addEventListener("touchmove", e => {
    if(isAnimating || ignoreTouch || e.touches.length !== 1) return;
    const dx = e.touches[0].clientX - startX;
    const dy = e.touches[0].clientY - startY;

    if(!axis){
      if(Math.hypot(dx, dy) < 12) return;
      if(Math.abs(dx) > Math.abs(dy) * 1.12){
        axis = "x";
        draggingX = true;
      } else if(Math.abs(dy) > Math.abs(dx) * 1.12){
        axis = "y";
      } else {
        return;
      }
    }

    /* --- HORIZONTAL AXIS: SWIPE LEFT/RIGHT TO CHANGE CROP --- */
    if(axis === "x"){
      if(e.cancelable) e.preventDefault();
      lastDx = dx;
      const card = getVisibleActiveCard();
      if(card){
        card.style.transition = "none";
        card.style.transform = `translate3d(${(dx * 0.72).toFixed(1)}px, 0, 0) rotateZ(${(dx * 0.012).toFixed(2)}deg)`;
      }
      const dir = dx < 0 ? 1 : -1;
      const targetCrop = getNeighborCrop(dir);
      if(Math.abs(dx) > 22){
        pill.className = `crop-swipe-pill ${dir === 1 ? "right" : "left"} show`;
        pill.textContent = dir === 1
          ? `${targetCrop.icon} ${targetCrop.name[lang]} →`
          : `← ${targetCrop.icon} ${targetCrop.name[lang]}`;
      } else {
        pill.classList.remove("show");
      }
      return;
    }

    /* --- VERTICAL AXIS: FLIP PAGES UP/DOWN WITHIN CROP --- */
    if(axis === "y"){
      if(flipMode !== "flip3d") return; // native scroll handles snap mode

      if(!draggingY){
        const cbody = e.target.closest(".cbody");
        if(cbody && cbody.scrollHeight > cbody.clientHeight + 6){
          const canUp = dy > 0 && cbody.scrollTop > 2;
          const canDn = dy < 0 && (cbody.scrollTop + cbody.clientHeight < cbody.scrollHeight - 2);
          if(canUp || canDn) { ignoreTouch = true; return; }
        }
        const dir = dy < 0 ? 1 : -1;
        const nextIdx = curSlide + dir;
        if(nextIdx < 0 || nextIdx >= totalCount){
          ignoreTouch = true;
          return;
        }
        draggingY = true;
        setup3DRig(dir, nextIdx);
      }

      if(draggingY){
        if(e.cancelable) e.preventDefault();
        const stageH = Math.max(230, stage.clientHeight * 0.56);
        const raw = flipState.dir === 1 ? (-dy / stageH) : (dy / stageH);
        lastProgressY = Math.max(0, Math.min(0.98, raw));
        applyRigProgress(lastProgressY);
      }
    }
  }, {passive: false});

  function endGesture(){
    pill.classList.remove("show");

    if(draggingX){
      draggingX = false;
      const elapsed = Math.max(1, Date.now() - startTime);
      const commitX = Math.abs(lastDx) > 52 || (elapsed < 260 && Math.abs(lastDx) > 26);
      const card = getVisibleActiveCard();
      if(commitX){
        const dir = lastDx < 0 ? 1 : -1;
        const target = getNeighborCrop(dir);
        if(card){
          isAnimating = true;
          card.style.transition = "transform 0.15s ease-in";
          card.style.transform = `translate3d(${dir === 1 ? "-102%" : "102%"}, 0, 0)`;
          setTimeout(() => {
            isAnimating = false;
            selectCrop(target.id, dir);
            showToast(`${target.icon} ${target.name[lang]}`);
          }, 150);
        } else {
          selectCrop(target.id, dir);
        }
      } else if(card){
        card.style.transition = "transform 0.18s cubic-bezier(0.22, 1, 0.36, 1)";
        card.style.transform = "translate3d(0, 0, 0)";
        setTimeout(() => { card.style.transition = ""; card.style.transform = ""; }, 190);
      }
      axis = null;
      return;
    }

    if(draggingY && flipState.active){
      draggingY = false;
      const elapsed = Math.max(1, Date.now() - startTime);
      const fastFlick = elapsed < 260 && lastProgressY > 0.11;
      finish3DRig(lastProgressY > 0.24 || fastFlick);
    }
    axis = null;
  }

  stage.addEventListener("touchend", endGesture);
  stage.addEventListener("touchcancel", endGesture);

  /* Desktop Mouse Wheel 3D Page Turn */
  let wheelLock = 0;
  stage.addEventListener("wheel", e => {
    if(flipMode !== "flip3d" || isAnimating) return;
    const now = Date.now();
    if(now - wheelLock < 500 || Math.abs(e.deltaY) < 18) return;
    wheelLock = now;
    if(e.deltaY > 0 && curSlide < totalCount - 1) goToSlide(curSlide + 1, true);
    else if(e.deltaY < 0 && curSlide > 0) goToSlide(curSlide - 1, true);
  }, {passive: true});
})();



function saveAndRebuild(){
  savePrefs();
  renderAll();
}

function partnerFooterLine(distEn){
  const distObj = DISTRICTS.find(d => d.en === distEn);
  const geoLine = getGeoStampLine(distObj);
  const p = getActivePartner(distEn);
  const pLine = p ? `\n🏪 Counter: ${p.shop}${p.loc ? " ("+p.loc+")" : ""}${p.phone ? " • +"+p.phone : ""}` : "";
  return geoLine + pLine;
}

function buildBlueprintSlide(c, slideIdx, totalSlides, ctxInfo){
  const { dist, rawArea, unitLabel, a } = ctxInfo;
  const bmKey = `${c.id}::blueprint`;
  const saved = isBookmarked(bmKey);
  const seedDisp = formatSeedDisp(c.info.seed, a, c.info.seedUnit);
  const url = makeCardUrl(c.id, "blueprint");

  const shareTxt = `*Fasal Panna — ${c.name[lang]} Blueprint*\n📍 ${dist.en} | ${rawArea} ${unitLabel}\n🌱 Seed: ${seedDisp} | Coat: ${c.info.treat[lang]}\n` +
    c.ferts.map(f => `• ${f.n[lang]}: ${(f.kg*a).toFixed(1)} kg (${(f.kg*a/f.bag).toFixed(1)} bags) — ${f.w[lang]}`).join("\n") +
    partnerFooterLine(dist.en);

  sharePayloads[bmKey] = {
    title: `Fasal Panna — ${c.name[lang]} Seed & Fertilizer`,
    text: shareTxt,
    url,
    slip: {
      slug: `${c.id}-blueprint`,
      dist: dist.en, crop: c.name[lang], area: `${rawArea} ${unitLabel}`,
      badge: `${c.name[lang]} • SEED & FERTILIZER`,
      headline: `${c.name[lang]}: ${lang==="en"?"Hybrids, Seed Care & Fertilizer":"हाइब्रिड किस्में, बीज उपचार व खाद"}`,
      line1: `Varieties: ${c.info.var} | Window: ${c.info.win} (${c.info.spc})`,
      line2: `Seed Coat (${seedDisp}): ${c.info.treat[lang]}`,
      rxTitle: c.ferts[0] ? `${c.ferts[0].n[lang]} + ${c.ferts[1]?c.ferts[1].n[lang]:""}` : "Basal Nutrition",
      brands: "Adjust per Soil Health Card & FYM",
      m1Lbl: c.info.seedUnit==="plants" ? "PLANTS" : "SEED QTY", m1Val: `${seedDisp}`,
      m2Lbl: c.ferts[0] ? c.ferts[0].n.en.slice(0,11) : "FERT 1", m2Val: c.ferts[0] ? `${(c.ferts[0].kg*a).toFixed(0)} kg` : "-",
      m3Lbl: c.ferts[1] ? c.ferts[1].n.en.slice(0,11) : "FERT 2", m3Val: c.ferts[1] ? `${(c.ferts[1].kg*a).toFixed(0)} kg` : "-",
      phi: "Day 0–45"
    }
  };

  const nextIdx = (slideIdx + 1) < totalSlides ? (slideIdx + 1) : 0;
  const isLast = (slideIdx + 1) >= totalSlides;
  const varTitle = lang === "en" ? `Top Hybrids & ${stateCode} Varieties` : `लोकप्रिय हाइब्रिड व ${getActiveStateName("hi")} किस्में`;
  const seedTitle = c.info.seedUnit === "plants"
    ? (lang === "en" ? "Pit & Sapling Care" : "पौध व गड्ढा उपचार")
    : (lang === "en" ? "Seed Treatment" : "बीज उपचार");

  return `<section class="slide ${curSlide===slideIdx?'active':''}">
    <article class="scard">
      <div class="hero">
        ${blueprintSvg(c, seedDisp, rawArea, unitLabel)}
        <div class="hero-top">
          <span class="hbadge seed">${lang==="en"?"Panna 1 • Foundation":"पन्ना 1 • बुवाई व खाद"}</span>
          <span class="hbadge">${slideIdx + 1} / ${totalSlides}</span>
        </div>
      </div>

      <div class="card-head">
        <div class="meta-row">
          <span class="meta-eyebrow">${c.name[lang]} • ${lang==="en"?"Day 0–45":"दिन 0–45"}</span>
          <div class="meta-pills">
            <span class="meta-chip">${c.category}</span>
          </div>
        </div>
        <h2 class="headline">${c.name[lang]}: ${lang==="en"?"Hybrids, Seed Care & Nutrition":"हाइब्रिड किस्में, बीज उपचार व खाद"}</h2>
      </div>

      <div class="cbody">
        <div class="cbody-top">

          <div class="bp-var-card">
            <div class="bp-var-hdr">
              <small>${varTitle}</small>
              <span class="win-pill">${c.info.win}</span>
            </div>
            <b>${c.info.var}</b>
          </div>

          <div class="insight-card">
            <div class="insight-row">
              <span class="in-dot ipm">✓</span>
              <div class="insight-txt"><b>${seedTitle} (${seedDisp}):</b> ${c.info.treat[lang]}</div>
            </div>
            <div class="insight-row">
              <span class="in-dot wx">i</span>
              <div class="insight-txt"><b>${lang==="en"?(dist.en+" Zone Tip"):(dist.hi+" क्षेत्रीय सलाह")}:</b> ${ZONES[dist.z].tip[lang]}</div>
            </div>
          </div>
        </div>

        <div class="fert-strip">
          <div class="fert-hdr">
            <span>${lang==="en"?"Fertilizer Schedule ("+rawArea+" "+unitLabel+")":"खाद एवं उर्वरक ("+rawArea+" "+unitLabel+")"}</span>
            <span class="shc-tag">${lang==="en"?"Per Soil Card":"मृदा कार्ड अनुसार"}</span>
          </div>
          ${c.ferts.map(f => {
            const kg = (f.kg * a).toFixed(0);
            const bags = (f.kg * a / f.bag).toFixed(1);
            return `<div class="fert-row">
              <span class="fert-name">${f.n[lang]} <small>• ${f.w[lang]}</small></span>
              <span class="fert-val">${kg} kg (${bags} ${lang==="en"?"bag":"बोरी"})</span>
            </div>`;
          }).join("")}
        </div>
      </div>

      <footer class="cdock">
        <button class="dbtn" onclick="openCropProfileShare()" title="Complete Crop Guide">${ICO.guide}<span id="cropShareBtnTxt">${lang==="en"?"Guide":"पूरी गाइड"}</span></button>
        <button class="dbtn ${saved?'bm-on':''}" onclick="toggleBookmark('${bmKey}')">${ICO.bm}<span>${saved?(lang==="en"?"Saved":"सेव है"):(lang==="en"?"Save":"सेव")}</span></button>
        <button class="dbtn share" onclick="openShareFor('${bmKey}')">${ICO.share}<span>${lang==="en"?"Share":"शेयर"}</span></button>
        <button class="dbtn nxt" onclick="goToSlide(${nextIdx}, true)"><span>${isLast?(lang==="en"?"Top":"शुरू"):(lang==="en"?"Next":"पलटें")}</span>${isLast?ICO.up:ICO.down}</button>
      </footer>
    </article>
  </section>`;
}

function buildPestDiseaseSlide(c, s, slideIdx, totalSlides, ctxInfo){
  const { dist, rawArea, unitLabel, a, tankL } = ctxInfo;
  const bmKey = `${c.id}::${s.id}`;
  const saved = isBookmarked(bmKey);
  const url = makeCardUrl(c.id, s.id);

  const mIdx = medChoice[s.id] || 0;
  const m = s.meds[mIdx] || s.meds[0];
  const tot = (m.acre * a).toFixed(m.acre < 1 ? 2 : 0);
  const perPVal = m.water ? Math.max(1, Math.round((m.acre * tankL) / m.water)) : 0;
  const perPump = m.water ? `${perPVal} ${m.unit}` : (lang==="en"?"Soil mix":"मिट्टी में");
  const tanksNum = m.water ? Math.max(1, Math.ceil((m.water * a) / tankL)) : 0;
  const spoonHint = (!m.water || tankL >= 100) ? (m.water ? (lang==="en"?"Measure":"मापक") : (lang==="en"?"FYM/Sand":"गोबर/रेत")) : (m.unit==="ml" ? `~${(perPVal/5).toFixed(1)} ${lang==="en"?"tsp":"चम्मच"}` : `~${(perPVal/10).toFixed(1)} ${lang==="en"?"scoop":"स्कूप"}`);

  const paths = candidatePaths(s.assetBase);
  const heroInner = paths.length
    ? `<img id="img-${s.id}-${slideIdx}" data-base="${s.assetBase||''}" data-cid="${s.id}" data-crop="${c.id}" src="${paths[0]}" alt="${s.t.en}" onclick="openModal(this.src,'${s.t[lang].replace(/'/g,"")}')">
       <div class="hero-grad"></div>
       <button class="zoom-pill" onclick="openModal(document.getElementById('img-${s.id}-${slideIdx}')?.src,'${s.t[lang].replace(/'/g,"")}')">${lang==="en"?"Zoom":"बड़ा देखें"}</button>`
    : organHeroSvg(s);

  const shareTxt = `*Fasal Panna — ${getActiveStateName("en")}*\n📍 ${dist.en} | ${c.name[lang]} (${rawArea} ${unitLabel})\n${s.kind==='pest'?'🐛':'🍄'} *${s.t[lang]}* (${s.stg})\n🔍 ${s.sym[lang]}\n🌿 IPM: ${s.ipm[lang]}\n💊 *${m.tech}* [${(m.brands||[]).slice(0,3).join(", ")}]\n• Per ${tankL}L Tank: ${perPump}\n• Total Needed: ${tot} ${m.unit} (${tanksNum||'-'} tanks)\n⏳ PHI: ${s.phi}` +
    partnerFooterLine(dist.en);

  sharePayloads[bmKey] = {
    title: `Fasal Panna — ${c.name[lang]}: ${s.t[lang]}`,
    text: shareTxt,
    url,
    slip: {
      slug: s.id,
      dist: dist.en, crop: c.name[lang], area: `${rawArea} ${unitLabel}`,
      badge: `${c.name[lang]} • ${s.kind.toUpperCase()} (${s.stg})`,
      headline: s.t[lang],
      line1: s.sym[lang],
      line2: s.ipm[lang],
      rxTitle: `${m.tech} (${m.grp})`,
      brands: `Brands: ${(m.brands||[]).join(" • ")}`,
      m1Lbl: `${tankL}L TANK`, m1Val: perPump,
      m2Lbl: "TOTAL QTY", m2Val: `${tot} ${m.unit}`,
      m3Lbl: "WATER TANKS", m3Val: tanksNum ? `${tanksNum} tanks` : "Soil",
      phi: s.phi
    }
  };

  const nextIdx = (slideIdx + 1) < totalSlides ? (slideIdx + 1) : 0;
  const isLast = (slideIdx + 1) >= totalSlides;
  const molGridCls = s.meds.length === 2 ? "cols-2" : "cols-3";

  return `<section class="slide ${curSlide===slideIdx?'active':''}" id="slide-${s.id}-${slideIdx}">
    <article class="scard">
      <div class="hero" id="hero-${s.id}-${slideIdx}">
        ${heroInner}
        <div class="hero-top">
          <span class="hbadge ${s.kind}">${s.kind==='pest'?(lang==="en"?"Pest Protection":"कीट सुरक्षा"):(lang==="en"?"Disease Care":"रोग सुरक्षा")} • ${s.stg}</span>
          <span class="hbadge">${slideIdx + 1} / ${totalSlides}</span>
        </div>
      </div>

      <div class="card-head">
        <div class="meta-row">
          <span class="meta-eyebrow ${s.kind==='pest'?'pest-eb':'dis-eb'}">${c.name[lang]} • ${s.organLbl[lang]}</span>
          <div class="meta-pills">
            <span class="meta-chip phi">PHI ${s.phi}</span>
          </div>
        </div>
        <h2 class="headline">${s.t[lang]}</h2>
      </div>

      <div class="cbody">
        <div class="cbody-top">

          <div class="insight-card">
            <div class="insight-row">
              <span class="in-dot sym">!</span>
              <div class="insight-txt"><b>${lang==="en"?"Symptom & ETL:":"पहचान व सीमा:"}</b> ${s.sym[lang]}</div>
            </div>
            <div class="insight-row">
              <span class="in-dot ipm">✓</span>
              <div class="insight-txt"><b>${lang==="en"?"First-Line IPM:":"प्रथम बचाव:"}</b> ${s.ipm[lang]}</div>
            </div>
            <div class="insight-row">
              <span class="in-dot look">?</span>
              <div class="insight-txt"><b>${lang==="en"?"Look-Alike:":"भ्रम न करें:"}</b> ${s.look[lang]}</div>
            </div>
          </div>
        </div>

        <div class="dose-card">
          ${s.meds.length > 1 ? `<div class="mol-tabs ${molGridCls}">
            ${s.meds.map((opt, oi) => `<button class="mtab ${oi===mIdx?'on':''}" onclick="switchMed('${s.id}',${oi})">${oi+1}. ${(opt.brands&&opt.brands[0])?opt.brands[0].split(" (")[0].slice(0,14):opt.tech.split(" ")[0]}</button>`).join("")}
          </div>` : ""}
          <div class="mol-title">
            <span>${m.tech}</span>
            <span class="grp">${m.grp}</span>
          </div>
          <div class="brands-inline"><span>${lang==="en"?"Brands:":"ब्रांड:"}</span> ${(m.brands||[]).join(" • ")}</div>
          <div class="metrics">
            <div class="mbox">
              <small>${tankL}L ${lang==="en"?"Tank":"टंकी"}</small>
              <b>${perPump}</b>
              <i>${spoonHint}</i>
            </div>
            <div class="mbox">
              <small>${lang==="en"?"Total Dose":"कुल मात्रा"}</small>
              <b>${tot} ${m.unit}</b>
              <i>${rawArea} ${unitLabel}</i>
            </div>
            <div class="mbox">
              <small>${lang==="en"?"Water":"पानी टंकी"}</small>
              <b>${tanksNum || "—"}</b>
              <i>${m.water ? Math.round(m.water*a)+"L "+(lang==="en"?"total":"कुल") : (lang==="en"?"Soil":"मिट्टी")}</i>
            </div>
          </div>
        </div>
      </div>

      <footer class="cdock">
        <button class="dbtn" onclick="openCropProfileShare()" title="Complete Crop Guide">${ICO.guide}<span>${lang==="en"?"Guide":"पूरी गाइड"}</span></button>
        <button class="dbtn ${saved?'bm-on':''}" onclick="toggleBookmark('${bmKey}')">${ICO.bm}<span>${saved?(lang==="en"?"Saved":"सेव है"):(lang==="en"?"Save":"सेव")}</span></button>
        <button class="dbtn share" onclick="openShareFor('${bmKey}')">${ICO.share}<span>${lang==="en"?"Share":"शेयर"}</span></button>
        <button class="dbtn nxt" onclick="goToSlide(${nextIdx}, true)"><span>${isLast?(lang==="en"?"Top":"शुरू"):(lang==="en"?"Next":"पलटें")}</span>${isLast?ICO.up:ICO.down}</button>
      </footer>
    </article>
  </section>`;
}

function buildRulesSlide(c, slideIdx, totalSlides, ctxInfo){
  const { dist, rawArea, unitLabel, a, tankL } = ctxInfo;
  const bmKey = `${c.id}::rules`;
  const saved = isBookmarked(bmKey);
  const url = makeCardUrl(c.id, "rules");
  const totalTanks = Math.ceil((200 * a) / tankL);

  const shareTxt = `*Fasal Panna — 5 Safe Spraying Rules*\n1. Match technical molecule % & CIB&RC crop label.\n2. W-A-L-E Mixing: 50% Water → WP/WG → SC/SL → EC → Top up.\n3. Spray after 3:30 PM during flowering to save honeybees.\n4. Rotate IRAC/FRAC groups & observe PHI fodder wait days.\n5. Water: 180–220 L/acre (${totalTanks} × ${tankL}L tanks).` +
    partnerFooterLine(dist.en);

  sharePayloads[bmKey] = {
    title: "Fasal Panna — W-A-L-E Tank Mixing & Spray Rules",
    text: shareTxt,
    url,
    slip: {
      slug: "spray-rules",
      dist: dist.en, crop: c.name[lang], area: `${rawArea} ${unitLabel}`,
      badge: "SAFE TANK MIXING & COUNTER CHECKLIST",
      headline: lang==="en" ? "5 Spray Rules Before Filling the Tank" : "स्प्रे टंकी भरने से पहले 5 सुरक्षा नियम",
      line1: "W-A-L-E Order: 50% Water -> WP/WG Powders -> SC/SL Liquids -> EC Oils -> 100% Water",
      line2: "Spray after 3:30 PM in bloom for honeybees; avoid Copper + Micronutrient blind mixes.",
      rxTitle: "Verify Active Molecule % & CIB&RC Crop Leaflet",
      brands: "Rotate IRAC / FRAC group numbers on consecutive sprays",
      m1Lbl: "WATER / ACRE", m1Val: "180–220 L",
      m2Lbl: `${tankL}L TANKS`, m2Val: `${totalTanks} tanks`,
      m3Lbl: "HELPLINE", m3Val: "1551",
      phi: "Per Label"
    }
  };

  return `<section class="slide ${curSlide===slideIdx?'active':''}">
    <article class="scard">
      <div class="hero">
        ${rulesHeroSvg(tankL)}
        <div class="hero-top">
          <span class="hbadge rule">${lang==="en"?"Final Panna • Spray Safety":"अंतिम पन्ना • सुरक्षित स्प्रे"}</span>
          <span class="hbadge">${slideIdx + 1} / ${totalSlides}</span>
        </div>
      </div>

      <div class="card-head">
        <div class="meta-row">
          <span class="meta-eyebrow">${lang==="en"?"Field & Counter Protocol":"खेत व काउंटर प्रोटोकॉल"}</span>
          <div class="meta-pills">
            <a class="meta-chip" href="tel:18001801551" style="text-decoration:none">KCC 1800-180-1551</a>
          </div>
        </div>
        <h2 class="headline">${lang==="en"?"Safe Spraying & Tank Checklist":"स्प्रे टंकी भरने से पहले जरूरी नियम"}</h2>
      </div>

      <div class="cbody">
        <div class="cbody-top">

          <div class="insight-card">
            <div class="insight-row">
              <span class="in-dot ipm">1</span>
              <div class="insight-txt"><b>${lang==="en"?"Label & Strength Check:":"टेक्निकल व लेबल जांच:"}</b> ${lang==="en"?"Brands are illustrative—match active % strength & CIB&RC crop leaflet at counter.":"ब्रांड केवल पहचान हेतु हैं—बोतल पर टेक्निकल % व CIB&RC फसल लेबल अवश्य मिलाएं।"}</div>
            </div>
            <div class="insight-row">
              <span class="in-dot look">2</span>
              <div class="insight-txt"><b>${lang==="en"?"Pollinator & Heat Window:":"मधुमक्खी व तापमान नियम:"}</b> ${lang==="en"?"During flowering, spray strictly after 3:30 PM; avoid Sulphur above 35°C.":"फूल अवस्था में शाम 3:30 बजे बाद ही स्प्रे करें; 35°C से ऊपर सल्फर न छिड़कें।"}</div>
            </div>
            <div class="insight-row">
              <span class="in-dot sym">3</span>
              <div class="insight-txt"><b>${lang==="en"?"Mode Rotation & PHI Wait:":"ग्रुप बदलाव व तुड़ाई प्रतीक्षा:"}</b> ${lang==="en"?"Rotate IRAC/FRAC group on repeat spray & observe PHI days before harvest/fodder.":"अगले स्प्रे में दूसरा IRAC/FRAC ग्रुप चुनें व PHI दिनों से पहले चारा/फल तुड़ाई न करें।"}</div>
            </div>
            <div class="insight-row" style="cursor:pointer" onclick="openSheet('weatherSheet')">
              <span class="in-dot wx">4</span>
              <div class="insight-txt live-wx-inline"><b>${lang==="en"?wxState.spray.badgeEn:wxState.spray.badgeHi}:</b> ${lang==="en"?wxState.spray.reasonEn:wxState.spray.reasonHi}</div>
            </div>
          </div>
        </div>

        <div class="bp-grid rules-bottom-grid">
          <div class="bp-box">
            <small>${lang==="en"?"Water Volume ("+rawArea+" "+unitLabel+")":"पानी मात्रा ("+rawArea+" "+unitLabel+")"}</small>
            <b>${Math.round(200*a)} L (${totalTanks} × ${tankL}L ${lang==="en"?"tanks":"टंकी"})</b>
          </div>
          <div class="bp-box" style="cursor:pointer" onclick="openSheet('feedbackSheet')">
            <small>${lang==="en"?"Agronomy & Counter Desk":"फसल सवाल / काउंटर जोड़ें"}</small>
            <b style="color:var(--emerald-dark)">${lang==="en"?"Ask or Co-Brand →":"संदेश भेजें →"}</b>
          </div>
        </div>
      </div>

      <footer class="cdock">
        <button class="dbtn" onclick="openCropProfileShare()">${ICO.guide}<span>${lang==="en"?"Guide":"पूरी गाइड"}</span></button>
        <button class="dbtn ${saved?'bm-on':''}" onclick="toggleBookmark('${bmKey}')">${ICO.bm}<span>${saved?(lang==="en"?"Saved":"सेव है"):(lang==="en"?"Save":"सेव")}</span></button>
        <button class="dbtn share" onclick="openShareFor('${bmKey}')">${ICO.share}<span>${lang==="en"?"Share":"शेयर"}</span></button>
        <button class="dbtn nxt" onclick="goToSlide(0, true)"><span>${lang==="en"?"First":"शुरू"}</span>${ICO.up}</button>
      </footer>
    </article>
  </section>`;
}

function renderAll(){
  const dist = DISTRICTS.find(d => d.en === document.getElementById("dist")?.value) || DISTRICTS[0];
  const z = ZONES[dist.z] || Object.values(ZONES)[0];
  const rawArea = parseFloat(document.getElementById("area")?.value) || 1;
  const unitSel = document.getElementById("unit")?.selectedOptions[0];
  const unitMult = parseFloat(unitSel?.value) || 1;
  const unitLabel = unitSel?.getAttribute(lang === "hi" ? "data-hi" : "data-en") || "Acre";
  const a = rawArea * unitMult;
  const tankL = parseFloat(document.getElementById("tank")?.value) || 15;
  const ctxInfo = { dist, rawArea, unitLabel, a, tankL };

  const isGpsActive = (geoState.source === "gps" || geoState.source === "sim") && typeof geoState.lat === "number";
  const dNameDisp = `${lang === "en" ? dist.en : dist.hi}, ${stateCode}`;
  let cleanLoc = String(geoState.locality || "")
    .replace(/\b(Municipal\s*Corpor\w*|Municipal\s*Council|Municipality|Nagar\s*Nigam|Tehsil|District)\b/gi, "")
    .replace(/\s{2,}/g, " ")
    .trim();
  if(cleanLoc && cleanLoc.toLowerCase() === dist.en.toLowerCase()) cleanLoc = "";
  const locDisp = (isGpsActive && cleanLoc && lang === "en") ? `${cleanLoc.slice(0, 16)}, ${dist.en}` : dNameDisp;

  const locLbl = document.getElementById("locDistLabel");
  if(locLbl) locLbl.textContent = `${locDisp} ▾`;
  document.getElementById("gpsTopBtn")?.classList.toggle("gps-live", isGpsActive);
  document.getElementById("setupSummary").textContent = `${rawArea} ${unitLabel} ▾`;
  document.getElementById("zoneNote").textContent = `${z.n} (${z.sau}) • Rain: ${z.r} • Soil: ${z.soil} • (${a.toFixed(2)} Acre eq.)`;

  /* Clean Editorial Crop Pill Rail with Minimalist Filter Chip */
  const sorted = getFilteredRankedCrops(z);
  orderedCropIds = sorted.map(cr => cr.id);
  const activeCats = getActiveCropCategories();
  const catObj = activeCats.find(c => c.id === cropCategory) || activeCats[0];
  const catHtml = `<button type="button" class="cat-pill ${cropCategory!=='zone'?'filtered':''}" onclick="toggleCatDropdown(event)" title="Choose Crop Category">${ICO.sliders}<span>${lang==="en"?catObj.en:catObj.hi} ▾</span></button>`;

  const cropBarEl = document.getElementById("cropBar");
  cropBarEl.innerHTML = catHtml + sorted.map(cr => {
    const isOn = viewMode === "crop" && cr.id === cropId;
    return `<button class="cpill ${isOn?"on":""}" data-cid="${cr.id}" onclick="selectCrop('${cr.id}')">
      <span class="ci">${cr.icon}</span><span>${cr.name[lang]}</span>
    </button>`;
  }).join("");

  requestAnimationFrame(() => {
    const activePill = cropBarEl.querySelector(".cpill.on");
    if(activePill && activePill.scrollIntoView){
      try { activePill.scrollIntoView({ behavior:"smooth", inline:"center", block:"nearest" }); } catch(e){}
    }
  });

  updateMandiHeaderTicker(dist);
  updateWeatherHeaderIndicators();
  updateBookmarkBadge();

  const slidesHtml = [];
  currentDeckKeys = [];

  if(viewMode === "saved" && bookmarks.length > 0){
    const validItems = bookmarks.map(bmKey => {
      const [cId, cardId] = String(bmKey).split("::");
      const cr = CROPS.find(x => x.id === cId);
      if(!cr) return null;
      if(cardId === "blueprint") return {type:"blueprint", cr, cardId:"blueprint"};
      if(cardId === "rules") return {type:"rules", cr, cardId:"rules"};
      const s = (cr.cards || []).find(x => x.id === cardId);
      return s ? {type:"card", cr, s, cardId:s.id} : null;
    }).filter(Boolean);

    totalCount = validItems.length;
    if(curSlide >= totalCount) curSlide = 0;

    validItems.forEach((it, idx) => {
      currentDeckKeys.push({cropId: it.cr.id, cardId: it.cardId});
      if(it.type === "blueprint") slidesHtml.push(buildBlueprintSlide(it.cr, idx, totalCount, ctxInfo));
      else if(it.type === "rules") slidesHtml.push(buildRulesSlide(it.cr, idx, totalCount, ctxInfo));
      else slidesHtml.push(buildPestDiseaseSlide(it.cr, it.s, idx, totalCount, ctxInfo));
    });
  } else {
    viewMode = "crop";
    const c = CROPS.find(x => x.id === cropId) || CROPS[0];
    const cardsArr = c.cards || [];
    const totalSlides = cardsArr.length + 2;
    totalCount = totalSlides;
    if(curSlide >= totalSlides) curSlide = 0;

    currentDeckKeys.push({cropId: c.id, cardId: "blueprint"});
    slidesHtml.push(buildBlueprintSlide(c, 0, totalSlides, ctxInfo));

    cardsArr.forEach((s, idx) => {
      currentDeckKeys.push({cropId: c.id, cardId: s.id});
      slidesHtml.push(buildPestDiseaseSlide(c, s, idx + 1, totalSlides, ctxInfo));
    });

    currentDeckKeys.push({cropId: c.id, cardId: "rules"});
    slidesHtml.push(buildRulesSlide(c, totalSlides - 1, totalSlides, ctxInfo));
  }

  const host = document.getElementById("slidesHost");
  host.innerHTML = slidesHtml.join("");

  document.getElementById("rail").innerHTML = Array.from({length:totalCount}, (_,i) =>
    `<button class="rdot ${i===curSlide?'on':''}" onclick="goToSlide(${i}, true)" aria-label="Panna ${i+1}"></button>`
  ).join("");

  syncUrlHashQuietly();

  /* Instant single-hop fallback to crisp organHeroSvg if ./assets/*.webp isn't present */
  host.querySelectorAll("img[id^='img-']").forEach(img => {
    img.addEventListener("error", function(){
      const base = this.getAttribute("data-base");
      if(base) _missingAssets.add(base);
      const cid = this.getAttribute("data-cid");
      const crId = this.getAttribute("data-crop");
      const crObj = CROPS.find(x => x.id === crId);
      const cardObj = (crObj?.cards || []).find(x => x.id === cid);
      const heroBox = this.closest(".hero");
      if(cardObj && heroBox){
        const topBadges = heroBox.querySelector(".hero-top")?.outerHTML || "";
        heroBox.innerHTML = organHeroSvg(cardObj) + topBadges;
      }
    }, { once: true });
  });
}

function renderSearchList(){
  const catBox = document.getElementById("searchCatChips");
  if(catBox){
    catBox.innerHTML = getActiveCropCategories().map(c =>
      `<button class="cat-chip-opt ${c.id===cropCategory?'on':''}" onclick="setCropCategory('${c.id}')">${lang==="en"?c.en:c.hi}</button>`
    ).join("");
  }

  const q = (document.getElementById("qInput")?.value || "").trim().toLowerCase();
  const hits = [];

  if(Array.isArray(SEARCH_INDEX) && SEARCH_INDEX.length){
    for(const it of SEARCH_INDEX){
      if(cropCategory !== "zone" && cropCategory !== "all" && it.cat !== cropCategory) continue;
      if(!q || it.hay.includes(q) || it.nEn.toLowerCase().includes(q) || it.nHi.includes(q)){
        hits.push({
          cropId: it.cropId,
          icon: it.icon,
          cropName: lang === "en" ? it.nEn : it.nHi,
          slideIdx: it.sIdx,
          title: lang === "en" ? it.tEn : it.tHi,
          kind: it.kind,
          brands: it.sub
        });
        if(hits.length >= 28) break;
      }
    }
  } else {
    CROPS.forEach(cr => {
      if(cropCategory !== "zone" && cropCategory !== "all" && cr.category !== cropCategory) return;
      const allVarsHay = `${cr.info.var} ${Object.values(cr.stateOverrides||{}).map(o=>o.var||"").join(" ")} ${cr.info.treat.en} ${cr.info.treat.hi}`.toLowerCase();
      if(!q || allVarsHay.includes(q) || cr.name.en.toLowerCase().includes(q) || cr.name.hi.includes(q)){
        hits.push({cropId:cr.id, icon:cr.icon, cropName:cr.name[lang], slideIdx:0, title:`${lang==="en"?"Hybrids, Seed & Fertilizer":"हाइब्रिड किस्में, बीज व खाद"} (${cr.category})`, kind:"seed", brands:cr.info.var});
      }
      (cr.cards || []).forEach((s, idx) => {
        const allBrands = s.meds.map(m => `${m.tech} ${(m.brands||[]).join(" ")}`).join(" • ");
        const hay = `${cr.name.en} ${cr.name.hi} ${cr.category} ${s.t.en} ${s.t.hi} ${s.sym.en} ${s.sym.hi} ${allBrands}`.toLowerCase();
        if(!q || hay.includes(q)){
          hits.push({cropId:cr.id, icon:cr.icon, cropName:cr.name[lang], slideIdx:idx+1, title:s.t[lang], kind:s.kind, brands:allBrands});
        }
      });
    });
  }

  document.getElementById("searchList").innerHTML = hits.slice(0, 28).map(h => `
    <div class="s-item" onclick="jumpToCropSlide('${h.cropId}', ${h.slideIdx})">
      <div>
        <strong>${h.icon} ${h.cropName} — ${h.title}</strong>
        <small>${h.brands.slice(0, 96)}${h.brands.length>96?"…":""}</small>
      </div>
      <span class="seam-tag ${h.kind==='pest'?'':(h.kind==='seed'?'green':'blue')}" style="flex-shrink:0">${h.kind.toUpperCase()} →</span>
    </div>
  `).join("") || `<div style="padding:14px;color:var(--mut);font-size:.85rem">No matching crop, hybrid, brand or pest found.</div>`;
}

async function jumpToCropSlide(cid, sIdx){
  closeSheets();
  await ensureCropLoaded(cid, stateCode);
  CROPS = rebuildActiveCropsListForState(stateCode);
  viewMode = "crop";
  cropId = cid;
  curSlide = sIdx;
  savePrefs();
  renderAll();
  syncUrlHashQuietly();
  if(flipMode === "snap") setTimeout(() => goToSlide(sIdx, true), 50);
}

/* Keyboard & Hash Listeners */
document.addEventListener("click", e => {
  const dd = document.getElementById("catDropdown");
  if(dd && dd.classList.contains("open") && !e.target.closest(".crop-rail-wrap")){
    dd.classList.remove("open");
  }
});

window.addEventListener("keydown", e => {
  if(e.key === "Escape"){ closeCatDropdown(); closeSheets(); closeModal(); return; }
  if(document.querySelector(".sheet-backdrop.open") || document.querySelector(".modal.open")) return;
  if(e.key === "ArrowDown" || e.key === "PageDown"){ e.preventDefault(); if(curSlide < totalCount - 1) goToSlide(curSlide + 1, true); }
  if(e.key === "ArrowUp"   || e.key === "PageUp")  { e.preventDefault(); if(curSlide > 0) goToSlide(curSlide - 1, true); }
  if(e.key === "ArrowRight"){ e.preventDefault(); stepCrop(1); }
  if(e.key === "ArrowLeft") { e.preventDefault(); stepCrop(-1); }
});

window.addEventListener("hashchange", async () => {
  parsePartnerFromUrl();
  if(await applyHashRouteAsync()){
    renderAll();
    if(flipMode === "snap") setTimeout(() => goToSlide(curSlide, false), 30);
  }
});

/* PWA Install + Offline Status */
window.addEventListener("beforeinstallprompt", e => {
  e.preventDefault();
  deferredInstallPrompt = e;
  document.getElementById("installMiniBtn")?.classList.add("show");
});
window.addEventListener("appinstalled", () => {
  deferredInstallPrompt = null;
  document.getElementById("installMiniBtn")?.classList.remove("show");
  showToast(lang==="en" ? "✓ Fasal Panna installed for offline use!" : "✓ फ़सल पन्ना ऑफलाइन उपयोग हेतु इंस्टॉल हो गया!");
});
async function triggerInstall(){
  if(deferredInstallPrompt){
    deferredInstallPrompt.prompt();
    await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
    document.getElementById("installMiniBtn")?.classList.remove("show");
  } else {
    showToast(lang==="en" ? "Browser Menu (⋮ or Share) → Tap 'Add to Home Screen'" : "ब्राउज़र मेनू (⋮) → 'Add to Home Screen' दबाएं");
  }
}

function updateNetStatus(){
  const dot = document.getElementById("netDot");
  if(!dot) return;
  dot.classList.toggle("off", !navigator.onLine);
  dot.title = navigator.onLine ? "Online (Offline Cache Ready)" : "Offline Field Mode Active";
}
window.addEventListener("online",  () => { updateNetStatus(); showToast(lang==="en"?"🟢 Back Online":"🟢 ऑनलाइन"); });
window.addEventListener("offline", () => { updateNetStatus(); showToast(lang==="en"?"⚡ Offline Field Mode Active":"⚡ ऑफलाइन मोड सक्रिय"); });

if("serviceWorker" in navigator && location.protocol.startsWith("http")){
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js", { scope: "./", updateViaCache: "none" }).then(r => r.update().catch(() => {})).catch(() => {});
  });
}

/* =======================================================================
   ULTRA-FAST BOOTSTRAP (0ms Seed Paint -> Only 1 State + 1 Crop Fetch!)
   - Eliminates redundant registry/catalog blocking fetch
   - Eliminates 39-crop startup network stampede (uses data/search-index.json lazily)
   - No intrusive startup popup covering the screen (Bell icon holds alert dot)
   ======================================================================= */
(async function bootFasalPannaFast(){
  parsePartnerFromUrl();
  if(prefs.area) document.getElementById("area").value = prefs.area;
  if(prefs.tank) document.getElementById("tank").value = prefs.tank;
  document.getElementById("flipModeSel").value = flipMode;
  document.getElementById("stageWrap").classList.toggle("snap-mode", flipMode === "snap");
  document.body.classList.toggle("sunlight", sunlight);
  updateNetStatus();

  /* 1. Immediate 0ms synchronous paint from embedded seed */
  populateStateSelectors();
  populateStateBeltsAndUnits(prefs.unit || null);
  populateDist(geoState.distEn || prefs.dist || "Jaipur");
  syncChromeLanguage();
  renderAll();

  /* 2. Fetch ONLY the user's active State pack & active Crop pack */
  const initSt = geoState.stateCode || prefs.stateCode || "RJ";
  const initDist = geoState.distEn || prefs.dist || "";
  await activateStateAndDistrict(initSt, initDist, Boolean(prefs.cropId));

  const routed = await applyHashRouteAsync();
  if(routed){
    renderAll();
    if(flipMode === "snap") setTimeout(() => goToSlide(curSlide, false), 40);
  }

  /* 3. Warm the single compact search-index.json quietly after 3.5s idle */
  const warmIndex = () => { if(navigator.onLine) ensureSearchIndexLoaded(); };
  if("requestIdleCallback" in window) setTimeout(() => requestIdleCallback(warmIndex), 3500);
  else setTimeout(warmIndex, 4000);

  /* 4. Silent GPS refresh only if permission was already granted */
  if(navigator.permissions && navigator.permissions.query){
    navigator.permissions.query({ name: "geolocation" }).then(p => {
      if(p.state === "granted") requestGeoLocation(true);
    }).catch(() => {});
  }
})();
;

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
        bannerTitle.textContent = isHi ? "👤 किसान / डीलर प्रोफाइल जोड़ें" : "🪪 Claim Your @username & Global Profile";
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
;

/* =======================================================================
   FASAL PANNA v16.3 — 3D SPLIT-HINGE BILINGUAL 60-WORD NEWS DECK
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

  function isGenuineAgriStory(title, desc) {
    const hay = `${title || ""} ${desc || ""}`.toLowerCase();
    const offTopic = /\b(jewellery|jewelry|jeweller|bullion|gold consumption|gold revenue|gold import|hallmark|carat|diamond|bangles|sensex|nifty|bollywood|cricket|ipl |crypto|bitcoin|real estate|luxury car|suv |sedan)\b|आभूषण|ज्वैलरी|सोने की खपत|सोने की गिरती|सोना-चांदी|सेंसेक्स|निफ्टी|क्रिकेट|बॉलीवुड/i;
    const agriCore = /\b(agri|farm|crop|kisan|fpo|fpc|mandi|msp|icar|apeda|nabard|mofpi|wheat|mustard|paddy|rice|pulse|oilseed|cotton|maize|millet|soybean|spice|jeera|tomato|onion|potato|dairy|milk|fish|livestock|soil|urea|fertilis|fertiliz|dap|seed|pest|drone|irrigat|monsoon|harvest|horticult|food processing|sugar|tea|coffee|rubber)\b|किसान|कृषि|फसल|मंडी|खाद|बीज|सिंचाई|डेयरी|पशुपालन|बागवानी/i;
    if (offTopic.test(hay) && !agriCore.test(hay)) return false;
    return true;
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
      const sKey = typeof item.summary === "object" ? (item.summary.en || item.summary.hi) : item.summary;
      if (!item.custom && !isGenuineAgriStory(tKey, sKey)) return;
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
        if (!rawTitle || !isGenuineAgriStory(rawTitle, it.description || it.content || "")) return;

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
      <span class="fp-mode-glider" aria-hidden="true"></span>
      <button type="button" class="fp-mode-btn on" id="fpTabCropBtn"><span class="fp-v-ico">🌾</span> <span id="fpLblCropTab">Crop Guide</span></button>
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
      if (activeTab !== "news" || !document.getElementById("fpTabNewsBtn")?.classList.contains("on")) return;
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
    if (window.fpVadSambad && typeof window.fpVadSambad.hideForOtherTab === "function") {
      window.fpVadSambad.hideForOtherTab();
    }
    if (window.fpMusicStudio && typeof window.fpMusicStudio.hideForOtherTab === "function") {
      window.fpMusicStudio.hideForOtherTab();
    }
    document.getElementById("fpTabMusicBtn")?.classList.remove("on");
    activeTab = mode;
    const isNews = mode === "news";
    document.body.setAttribute("data-vertical", isNews ? "news" : "crop");
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute("content", isNews ? "#260b14" : "#052519");
    document.getElementById("fpTabCropBtn")?.classList.toggle("on", !isNews);
    document.getElementById("fpTabNewsBtn")?.classList.toggle("on", isNews);
    document.getElementById("fpTabVadBtn")?.classList.remove("on");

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
    closeForVad: () => { stopSpeech(); activeTab = "vad"; },
    refresh: () => syncLiveNews(true),
    flipNext: () => {
      const list = getFilteredStories();
      if (list.length > 1) goToNewsSlide((curNewsIdx + 1) % list.length, true, 1);
    }
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
;
;
;
/* =======================================================================
   FASAL PANNA v21.0 — GLOBAL COMMUNITY & @USERNAME IDENTITY ENGINE
   - 1st: Global English Default • 2nd: 1:1 Semantically Correlated Hindi
   - @username Claiming, Live Handle Suggestions, @mention Picker & Vanity Links
   - Streamlined Onboarding, Zero Duplicate Counters & Adaptive Quiet Sync
   ======================================================================= */
(function initFasalPannaGlobalCommunityV21() {
  const VS_PROFILE_KEY = "fp_vs_profile_v17";
  const VS_POSTS_KEY   = "fp_vs_posts_v21";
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
    { id: "all",     icon: "🔥", en: "Trending",    hi: "चर्चित" },
    { id: "peers",   icon: "👥", en: "Peers",       hi: "साथी" },
    { id: "inbox",   icon: "✉️", en: "Messages",    hi: "संदेश" },
    { id: "videos",  icon: "🎬", en: "Reels",       hi: "रील्स" },
    { id: "music",   icon: "🎵", en: "With Music",  hi: "संगीत पोस्ट" },
    { id: "latest",  icon: "⚡", en: "Latest",      hi: "ताज़ा" },
    { id: "polls",   icon: "📊", en: "Polls",       hi: "राय" },
    { id: "pinned",  icon: "📌", en: "Pinned",      hi: "पिन" },
    { id: "advice",  icon: "❓", en: "Q&A",         hi: "सवाल" },
    { id: "expert",  icon: "🔬", en: "Agronomists", hi: "विशेषज्ञ" },
    { id: "farmer",  icon: "🌾", en: "Farmers",     hi: "किसान" },
    { id: "dealer",  icon: "🏪", en: "Suppliers",   hi: "विक्रेता" },
    { id: "student", icon: "🎓", en: "Students",    hi: "छात्र" }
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
      p.musicTrack = { id: "mitti_lofi", title: "Mitti Lo-Fi Chill", sub: "Original Royalty-Free • 82 BPM" };
    } else if (p.id === "vs_seed_farmer_mustard" && !p.musicTrack) {
      p.musicTrack = { id: "bhor_flute", title: "Bhor Bansuri & Tanpura", sub: "Original Royalty-Free • 68 BPM" };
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
        return;
      }
    } catch (e) {}
    posts = JSON.parse(JSON.stringify(SEED_POSTS)).map(unpackPostEnvelope);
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
      muteBtn?.addEventListener("click", e => {
        e.stopPropagation();
        vid.muted = !vid.muted;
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

    const fab = document.createElement("button");
    fab.type = "button";
    fab.id = "vadFabCompose";
    fab.className = "fab-hidden";
    fab.innerHTML = `✍️ <span id="vsFabLbl">Post +</span>`;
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

          <div style="display:grid;grid-template-columns:repeat(5,1fr);gap:4.5px;margin-bottom:7px">
            <label class="dbtn" style="height:34px;cursor:pointer;font-size:.68rem;padding:0 3px">
              🖼️ Photo
              <input type="file" id="vsPicInp" accept="image/*" style="display:none">
            </label>
            <label class="dbtn" style="height:34px;cursor:pointer;font-size:.68rem;padding:0 3px">
              🎬 Reel 3m
              <input type="file" id="vsVidInp" accept="video/*" style="display:none">
            </label>
            <button type="button" class="dbtn" style="height:34px;font-size:.68rem;padding:0 3px" id="vsOpenCamBtn">🎥 Cam 3m</button>
            <button type="button" class="dbtn" style="height:34px;font-size:.68rem;padding:0 3px;background:#fdf4ff;color:#86198f;border-color:#f5d0fe" id="vsPickMusicBtn">🎵 Music</button>
            <button type="button" class="dbtn" style="height:34px;font-size:.68rem;padding:0 3px" id="vsTogglePollBtn">📊 Poll</button>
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
    let sy0 = 0, sx0 = 0, tracking = false;
    stage.addEventListener("touchstart", e => {
      if (!isVadActive || viewMode !== "deck" || e.touches.length !== 1) return;
      if (e.target.closest("input, textarea, button, a, .vs-cmt-list")) return;
      const sc = e.target.closest(".vs-deck-body-scroll");
      stage._deckScrollEl = (sc && sc.scrollHeight > sc.clientHeight + 8) ? sc : null;
      sy0 = e.touches[0].clientY;
      sx0 = e.touches[0].clientX;
      tracking = true;
    }, { passive: true });

    stage.addEventListener("touchend", e => {
      if (!tracking || !isVadActive || viewMode !== "deck") return;
      tracking = false;
      const ch = e.changedTouches && e.changedTouches[0];
      if (!ch) return;
      const dy = ch.clientY - sy0;
      const dx = ch.clientX - sx0;
      if (Math.abs(dy) < 44 || Math.abs(dy) < Math.abs(dx) * 1.15) return;
      const sc = stage._deckScrollEl;
      if (sc) {
        if (dy < 0 && sc.scrollTop + sc.clientHeight < sc.scrollHeight - 4) return;
        if (dy > 0 && sc.scrollTop > 4) return;
      }
      stepDeckCard(dy < 0 ? 1 : -1);
    }, { passive: true });
  }

  function stepDeckCard(dir) {
    const list = getVisiblePosts();
    if (!list.length) return;
    let nxt = deckIdx + dir;
    if (nxt >= list.length) nxt = 0;
    if (nxt < 0) {
      if (typeof showToast === "function") {
        showToast(getLang() === "hi" ? "यह पहला कार्ड है • ऊपर स्वाइप करें" : "First post • Swipe up for next");
      }
      return;
    }
    deckIdx = nxt;
    renderFeed();
    const card = document.querySelector(".vs-deck-card-slot .vs-card");
    if (card) {
      card.style.transition = "none";
      card.style.transform = `translate3d(0, ${dir === 1 ? "32px" : "-32px"}, 0) scale(0.97)`;
      card.style.opacity = "0.6";
      void card.offsetWidth;
      card.style.transition = "transform 0.23s cubic-bezier(0.22,1,0.36,1), opacity 0.2s ease";
      card.style.transform = "translate3d(0,0,0) scale(1)";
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
    document.getElementById("fpTabMusicBtn")?.classList.remove("on");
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
    stopAllCanvasAndVideos();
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
    box.innerHTML = `
      <div class="vs-music-strip playing" style="margin:0">
        <div class="vs-mstrip-left">
          <span class="vs-eq-bars"><i></i><i></i><i></i></span>
          <div style="min-width:0">
            <div class="vs-mstrip-title">🎵 ${esc(compMusicTrack.title)}</div>
            <div class="vs-mstrip-badge">${esc(compMusicTrack.sub || "Zero-Copyright Original Audio")}</div>
          </div>
        </div>
        <button type="button" class="vs-mstrip-btn" id="vsClrMusicBtn">✕</button>
      </div>`;
    document.getElementById("vsClrMusicBtn")?.addEventListener("click", e => {
      e.stopPropagation();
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
          : `<video src="${esc(compMedia.url)}" muted loop autoplay playsinline style="width:100%;max-height:165px;object-fit:cover;border-radius:9px"></video>`);
    }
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
      id: compMusicTrack.id,
      title: compMusicTrack.title,
      sub: compMusicTrack.sub || "Original Royalty-Free",
      customUrl: compMusicTrack.customUrl || ""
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
        <button type="button" class="vs-vseg-btn ${viewMode === "feed" ? "on" : ""}" data-vmode="feed">☰ ${isHi ? "फ़ीड" : "Feed"}</button>
        <button type="button" class="vs-vseg-btn ${viewMode === "deck" ? "on" : ""}" data-vmode="deck">⚡ ${isHi ? "पलटें" : "Flip"}</button>
      </div>
    `;

    const pillsHtml = FILTERS.map(f => {
      const cnt = countForFilter(f.id);
      const showCnt = ["polls", "videos", "music", "pinned"].includes(f.id) && cnt > 0;
      return `<button type="button" class="vtopic-pill ${f.id === activeFilter ? "on" : ""}" data-vf="${f.id}">
        <span>${f.icon}</span><span>${isHi ? f.hi : f.en}</span>
        ${showCnt ? `<span class="vtopic-cnt">${cnt}</span>` : ""}
      </button>`;
    }).join("");

    rail.innerHTML = viewToggleHtml + pillsHtml +
      `<button type="button" class="nsync-chip ${syncing ? "busy" : ""}" id="vsSyncChip"><span class="nsync-ico">↻</span><span>${syncing ? "..." : (isHi ? "ताज़ा" : "Sync")}</span></button>`;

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
          <button type="button" class="vs-img-zoom-pill" data-zoom-img="${esc(p.mediaUrl)}">🔍 ${isHi ? "ज़ूम" : "Zoom"}</button>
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
              <div class="vs-reel-ctrls"><button type="button" class="vs-reel-cbtn" data-reel-toggle>⏸</button></div>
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
                <button type="button" class="vs-reel-cbtn" data-vid-mute>🔇</button>
                <button type="button" class="vs-reel-cbtn" data-vid-play>⏸</button>
              </div>
              <div class="vs-reel-prog"><div class="vs-reel-prog-fill"></div></div>
            </div>
          </div>`;
      }
    }

    let musicStripHtml = "";
    if (p.musicTrack && p.musicTrack.id) {
      const isPlayingThis = Boolean(window.fpMusicStudio && window.fpMusicStudio.isPlayingTrack && window.fpMusicStudio.isPlayingTrack(p.musicTrack.id, p.id));
      musicStripHtml = `
        <div class="vs-music-strip ${isPlayingThis ? "playing" : ""}" data-play-post-track="${esc(p.id)}">
          <div class="vs-mstrip-left">
            <span class="vs-eq-bars"><i></i><i></i><i></i></span>
            <div style="min-width:0">
              <div class="vs-mstrip-title">🎵 ${esc(p.musicTrack.title)}</div>
              <div class="vs-mstrip-badge">${esc(p.musicTrack.sub || (isHi ? "कॉपीराइट-मुक्त संगीत" : "Zero-Copyright Original"))}</div>
            </div>
          </div>
          <span class="vs-mstrip-btn">${isPlayingThis ? (isHi ? "⏸ रोकें" : "⏸ Pause") : (isHi ? "▶ सुनें" : "▶ Listen")}</span>
        </div>`;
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
            <div style="display:flex;align-items:center;gap:4.5px;flex-wrap:wrap">
              <span class="vs-author-name" data-open-uid="${esc(p.uid)}">${esc(p.authorName)}</span>
              ${p.verified ? '<span class="vs-ver-tick" title="Verified">✓</span>' : ""}
              <span class="vs-role-chip role-${esc(p.role)}">${rm.icon} ${isHi ? rm.hi : rm.en}</span>
            </div>
            <div class="vs-author-sub" style="margin-top:2px">
              <span class="vs-handle-tag" data-open-uid="${esc(p.uid)}">@${esc(handle)}</span>
              <span>•</span>
              <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:155px">${esc(p.location || p.position)}</span>
              <span>•</span>
              <span>${esc(fmtPostRelTime(p.createdAt, isHi))}</span>${p.edited ? `<span class="vs-edited-tag">• ${isHi ? "संपादित" : "edited"}</span>` : ""}
            </div>
          </div>
        </div>
        <div class="vs-hdr-right">
          ${isMe
            ? `<button type="button" class="vs-follow-pill" data-edit-post="${esc(p.id)}" title="Edit">✏️ ${isHi ? "एडिट" : "Edit"}</button>`
            : `<button type="button" class="vs-follow-pill" data-dm-uid="${esc(p.uid)}" title="Direct Message">✉️ ${isHi ? "संदेश" : "Message"}</button>
               <button type="button" class="vs-follow-pill ${isFollowing ? "on" : ""}" data-follow-uid="${esc(p.uid)}">${isFollowing ? "✓" : "+"}</button>`}
          <button type="button" class="vs-dots-btn" data-menu-btn="${esc(p.id)}" aria-label="More">⋯</button>
          <div class="vs-menu-pop ${openMenuId === p.id ? "open" : ""}" data-menu-box="${esc(p.id)}">
            ${isMe ? `
              <button type="button" class="vs-menu-item" data-edit-post="${esc(p.id)}">✏️ ${isHi ? "पोस्ट संपादित करें" : "Edit Post"}</button>
              <button type="button" class="vs-menu-item danger" data-del-post="${esc(p.id)}">🗑️ ${isHi ? "पोस्ट हटाएं (Delete)" : "Delete Post"}</button>
            ` : `
              <button type="button" class="vs-menu-item" data-dm-uid="${esc(p.uid)}">✉️ ${isHi ? "निजी संदेश भेजें" : "Send Direct Message"}</button>
              <button type="button" class="vs-menu-item" data-open-uid="${esc(p.uid)}">📞 ${isHi ? "व्यक्तिगत संपर्क" : "Individual Contact"}</button>
            `}
            <button type="button" class="vs-menu-item" data-copy-post="${esc(p.id)}">📋 ${isHi ? "टेक्स्ट कॉपी" : "Copy Text"}</button>
            ${!isMe ? `<button type="button" class="vs-menu-item danger" data-report-post="${esc(p.id)}">🚩 ${isHi ? "रिपोर्ट" : "Report"}</button>
                       <button type="button" class="vs-menu-item danger" data-hide-uid="${esc(p.uid)}">🚫 ${isHi ? "हाइड करें" : "Hide User"}</button>` : ""}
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
          <span class="vs-imp-badge">👁️ <span data-imp-cnt>${fmtCount(p.impressions)}</span></span>
          <div class="vs-react-pills">${signalChipsHtml}</div>
        </div>

        <div class="vs-act-bar">
          <button type="button" class="vs-act-btn ${liked ? "liked" : ""}" data-act-like="${esc(p.id)}">${liked ? "❤️" : "🤍"} <span>${fmtCount(p.likes)}</span></button>
          <button type="button" class="vs-act-btn ${threadOpen ? "thread-open" : ""}" data-toggle-thread="${esc(p.id)}">💬 <span>${cmtTotal}</span></button>
          <button type="button" class="vs-act-btn ${reposted ? "reposted" : ""}" data-act-repost="${esc(p.id)}">🔁 <span>${fmtCount(p.reposts)}</span></button>
          <button type="button" class="vs-act-btn ${pinned ? "pinned" : ""}" data-act-pin="${esc(p.id)}">📌 <span>${fmtCount(p.pins)}</span></button>
          <button type="button" class="vs-act-btn" data-act-share="${esc(p.id)}">📤 <span>${isHi ? "शेयर" : "Share"}</span></button>
        </div>

        ${solPreviewHtml}

        <div class="vs-thread-wrap ${threadOpen ? "open" : ""}">
          <div class="vs-quick-chips">${quickChipsHtml}</div>
          ${cmtsListHtml ? `<div class="vs-cmt-list">${cmtsListHtml}</div>` : ""}
          <div class="vs-inline-reply">
            <input type="text" class="vs-reply-inp" data-cmt-inp="${esc(p.id)}" placeholder="${isHi ? "जवाब लिखें (@ से टैग करें)..." : "Add a reply (type @ to mention)..."}" maxlength="600">
            <button type="button" class="vs-reply-send" data-cmt-send="${esc(p.id)}">${isHi ? "भेजें ➤" : "Reply ➤"}</button>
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

    const myAv = (profile && profile.avatar) || PRESET_AVATARS[0];
    const myRole = (profile && profile.role) || "farmer";
    const slimComposerHtml = `
      <section class="vs-slim-comp">
        <div class="vs-av-ring sm role-${esc(myRole)}" id="vsSlimAvBtn">
          <img class="vs-av-img" src="${esc(myAv)}" alt="">
        </div>
        <button type="button" class="vs-slim-trigger" id="vsQuickTextTrigger">
          ${isHi ? "अपडेट, 2–3m रील या संगीत पोस्ट साझा करें..." : "Post update, 2–3m Reel, or share with music..."}
        </button>
        <div class="vs-slim-tools">
          <button type="button" class="vs-stool" data-qmode="photo" title="Photo">🖼️</button>
          <button type="button" class="vs-stool" data-qmode="video" title="2-3m Reel">🎬<span class="vs-stool-tag">3m</span></button>
          <button type="button" class="vs-stool" data-qmode="music" title="Post with Music" style="background:#fdf4ff;border-color:#f5d0fe">🎵</button>
          <button type="button" class="vs-stool" data-qmode="poll" title="Poll">📊</button>
        </div>
      </section>`;

    const stackImgs = peers.slice(0, 4).map(m => `<img src="${esc(m.avatar || PRESET_AVATARS[0])}" alt="">`).join("");
    const livePulseHtml = showStories ? `
      <div class="vs-live-pulse-bar">
        <div class="vs-pulse-left">
          <div class="vs-av-stack">${stackImgs}</div>
          <span class="vs-pulse-txt">🟢 ${isHi ? `${peers.length} ऑनलाइन • साथियों से जुड़ें` : `${peers.length} Online • Connect with peers`}</span>
        </div>
        <button type="button" class="vs-pulse-btn" id="vsOpenPeersDirBtn">👥 ${isHi ? "साथी →" : "Peers →"}</button>
      </div>` : "";

    return livePulseHtml + storiesHtml + promptDrawerHtml + slimComposerHtml;
  }

  /* ---------------- Main Renderer (Feed, Flip Deck & Peers Directory) ---------------- */
  function renderFeed() {
    const stage = document.getElementById("vadSambadStage");
    if (!stage) return;
    stopAllCanvasAndVideos();
    const isHi = getLang() === "hi";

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
            <button type="button" class="dbtn" style="height:31px;font-size:.73rem;flex:0.8" id="vsDeckPrevBtn" ${deckIdx === 0 ? "disabled" : ""}>↑ ${isHi ? "पिछला" : "Prev"}</button>
            <span style="font-size:.65rem;color:var(--mut);font-weight:750">${isHi ? "पलटें • डबल-टैप ❤️" : "Swipe Up/Down • Double-Tap ❤️"}</span>
            <button type="button" class="dbtn next" style="height:31px;font-size:.73rem;flex:1" id="vsDeckNextBtn">${deckIdx + 1 === list.length ? (isHi ? "शुरू ↺" : "First ↺") : (isHi ? "अगला ↓" : "Next ↓")}</button>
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
      strip.addEventListener("click", e => {
        e.stopPropagation();
        const p = posts.find(x => x.id === strip.getAttribute("data-play-post-track"));
        if (p && p.musicTrack && window.fpMusicStudio) {
          window.fpMusicStudio.toggleTrackFromPost(p.musicTrack, p.id);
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
      stopAllCanvasAndVideos();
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
/* =======================================================================
   FASAL PANNA v21.0 — REAL-TIME ACTIVITY NOTIFICATIONS, PEER DIALOGUE
   ("TO KNOW EACH OTHER") & PICTURE-STAMPED BRAND SHARE STUDIO
   ======================================================================= */
(function initFasalPannaRealtimeAndShareV19() {
  const CANONICAL_BASE = "https://fasalpanna.in/";
  const NOTIF_STORE_KEY = "fp_rt_notifs_v19";
  const SEEN_SIGNATURES_KEY = "fp_rt_seen_sigs_v19";
  const bc = (typeof BroadcastChannel !== "undefined") ? new BroadcastChannel("fasal_panna_rt_v19") : null;

  let rtNotifs = [];
  let seenSigs = {};
  let rtHubTab = "activity"; // "activity" | "weather"
  let activeDialoguePeer = null;
  let toastTimer = null;

  function isHi() {
    return (typeof lang !== "undefined" && lang === "hi") || (document.getElementById("langBtn")?.textContent?.trim() === "EN");
  }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function loadNotifState() {
    try { rtNotifs = JSON.parse(localStorage.getItem(NOTIF_STORE_KEY) || "null") || []; } catch (e) { rtNotifs = []; }
    try { seenSigs = JSON.parse(localStorage.getItem(SEEN_SIGNATURES_KEY) || "{}") || {}; } catch (e) { seenSigs = {}; }

    if (!rtNotifs.length) {
      /* Seed rich initial peer activity notifications so user immediately experiences live engagement */
      const peers = (window.fpVadSambad && window.fpVadSambad.getPeers) ? window.fpVadSambad.getPeers() : [];
      const exp1 = peers.find(x => x.uid === "vsu_expert_arvind") || peers[0] || {};
      const exp2 = peers.find(x => x.uid === "vsu_expert_kavita") || peers[1] || {};
      const frm1 = peers.find(x => x.uid === "vsu_farmer_rameshwar") || peers[2] || {};

      rtNotifs = [
        {
          id: "rtn_seed_1",
          kind: "wave",
          icon: "👋",
          actorUid: frm1.uid || "vsu_farmer_rameshwar",
          actorName: frm1.name || "Rameshwar Meena",
          actorRole: "Farmer",
          actorAvatar: frm1.avatar || "./icon-192.png",
          en: "waved Namaste to connect with peers in the Rajasthan Mustard & Wheat belt.",
          hi: "ने राजस्थान सरसों व गेहूं क्षेत्र के साथियों से जुड़ने के लिए नमस्ते भेजा।",
          postId: "vs_seed_farmer_mustard",
          ts: Date.now() - 4 * 60000,
          unread: true
        },
        {
          id: "rtn_seed_2",
          kind: "poll",
          icon: "📊",
          actorUid: exp2.uid || "vsu_expert_kavita",
          actorName: exp2.name || "Dr. Kavita Rathore",
          actorRole: "Agri Expert ✓",
          actorAvatar: exp2.avatar || "./icon-192.png",
          en: "started a Live Rabi Frost Poll (343 votes) — tap to cast your field vote.",
          hi: "ने लाइव रबी पाला सुरक्षा पोल शुरू किया (343 वोट) — अपना वोट दें।",
          postId: "vs_seed_poll_kavita",
          ts: Date.now() - 18 * 60000,
          unread: true
        },
        {
          id: "rtn_seed_3",
          kind: "solution",
          icon: "✓",
          actorUid: exp1.uid || "vsu_expert_arvind",
          actorName: exp1.name || "Dr. Arvind Shekhawat",
          actorRole: "Agri Expert ✓",
          actorAvatar: exp1.avatar || "./icon-192.png",
          en: "posted a verified Wheat 21d CRI + EDTA Zinc tank-mix solution.",
          hi: "ने गेहूं 21d CRI व EDTA जिंक टैंक-मिक्स का प्रमाणित समाधान साझा किया।",
          postId: "vs_seed_expert_cri",
          ts: Date.now() - 42 * 60000,
          unread: false
        }
      ];
      saveNotifState();
    }
  }

  function saveNotifState() {
    try {
      rtNotifs = rtNotifs.slice(0, 45);
      localStorage.setItem(NOTIF_STORE_KEY, JSON.stringify(rtNotifs));
      localStorage.setItem(SEEN_SIGNATURES_KEY, JSON.stringify(seenSigs));
    } catch (e) {}
    updateBellBadgeUI();
  }

  function relTime(tsMs) {
    const sec = Math.max(2, Math.round((Date.now() - Number(tsMs || Date.now())) / 1000));
    if (sec < 60) return isHi() ? "अभी" : "Just now";
    const m = Math.round(sec / 60);
    if (m < 60) return isHi() ? `${m} मि॰ पहले` : `${m}m ago`;
    const h = Math.round(m / 60);
    if (h < 24) return isHi() ? `${h} घं॰ पहले` : `${h}h ago`;
    return isHi() ? `${Math.round(h / 24)} दिन पहले` : `${Math.round(h / 24)}d ago`;
  }

  function playSoftChime() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(587.33, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.11);
      gain.gain.setValueAtTime(0.035, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.25);
    } catch (e) {}
  }

  function updateBellBadgeUI() {
    const unread = rtNotifs.filter(n => n.unread).length;
    const badge = document.getElementById("notifUnreadBadge");
    if (badge) {
      badge.textContent = unread > 9 ? "9+" : String(unread);
      badge.classList.toggle("show", unread > 0);
    }
  }

  window.syncGlobalTopIdentityChip = function() {
    const p = (window.fpVadSambad && window.fpVadSambad.getProfile) ? window.fpVadSambad.getProfile() : null;
    const img = document.getElementById("topIdentityImg");
    const pip = document.getElementById("topIdentityPip");
    if (!img || !pip) return;
    if (p && p.name) {
      img.src = p.avatar || "./icon-192.png";
      pip.textContent = "";
      pip.classList.add("online");
    } else {
      const peers = (window.fpVadSambad && window.fpVadSambad.getPeers) ? window.fpVadSambad.getPeers() : [];
      img.src = (peers[0] && peers[0].avatar) || "./icon-192.png";
      pip.textContent = "+";
      pip.classList.remove("online");
    }
  };

  window.openGlobalIdentityHub = function() {
    if (!window.fpVadSambad) return;
    const p = window.fpVadSambad.getProfile();
    if (p && p.name) window.fpVadSambad.openMember(p.uid);
    else window.fpVadSambad.openIdentity();
  };

  /* ---------------- Push & Toast Live Peer Activity ---------------- */
  function pushRealtimeNotification(item, showLiveBanner, broadcast) {
    if (!item || !item.id) return;
    if (rtNotifs.some(x => x.id === item.id)) return;
    rtNotifs.unshift(Object.assign({ ts: Date.now(), unread: true }, item));
    saveNotifState();

    const bell = document.getElementById("notifBellBtn");
    if (bell) {
      bell.classList.remove("bell-ring");
      void bell.offsetWidth;
      bell.classList.add("bell-ring");
    }

    if (showLiveBanner) {
      showRealtimeFloatingToast(rtNotifs[0]);
      playSoftChime();
    }
    if (broadcast && bc) {
      try { bc.postMessage({ type: "RT_NOTIF", item: rtNotifs[0] }); } catch (e) {}
    }
    if (document.getElementById("rtNotifSheet")?.classList.contains("open")) {
      renderRealtimeHubList();
    }
  }

  if (bc) {
    bc.onmessage = ev => {
      if (ev.data && ev.data.type === "RT_NOTIF" && ev.data.item) {
        pushRealtimeNotification(ev.data.item, true, false);
      }
    };
  }

  function showRealtimeFloatingToast(n) {
    const bar = document.getElementById("fpRtToast");
    if (!bar) return;
    clearTimeout(toastTimer);
    document.getElementById("fpRtToastImg").src = n.actorAvatar || "./icon-192.png";
    document.getElementById("fpRtToastMsg").innerHTML = `${n.icon || "⚡"} <b>${esc(n.actorName)}</b> ${esc(isHi() ? n.hi : n.en)}`;
    const btn = document.getElementById("fpRtToastBtn");
    btn.textContent = isHi() ? "देखें →" : "Engage →";
    btn.onclick = () => {
      bar.classList.remove("show");
      handleNotificationEngage(n.id);
    };
    bar.classList.add("show");
    toastTimer = setTimeout(() => bar.classList.remove("show"), 5600);
  }

  /* Diff Incoming Remote Posts, Replies & Waves from Google Sheets Polling */
  window.onRealtimeFeedSnapshot = function(remotePosts, remoteWaves) {
    const me = (window.fpVadSambad && window.fpVadSambad.getProfile) ? window.fpVadSambad.getProfile() : null;
    const myUid = (me && me.uid) || "";
    const isFirstSync = Object.keys(seenSigs).length === 0;

    (remotePosts || []).forEach(p => {
      if (!p || !p.id) return;
      const pSig = "post::" + p.id;
      if (!seenSigs[pSig]) {
        seenSigs[pSig] = 1;
        if (!isFirstSync && p.uid !== myUid) {
          pushRealtimeNotification({
            id: "rtn_p_" + p.id,
            kind: "post",
            icon: p.mediaType === "video" ? "🎬" : "✍️",
            actorUid: p.uid,
            actorName: p.authorName || "Member",
            actorRole: p.role || "Community",
            actorAvatar: p.authorAvatar || "./icon-192.png",
            en: `shared a new ${p.mediaType === "video" ? "10s field video" : "Sambad"}: "${String(p.text || "").slice(0, 58)}…"`,
            hi: `ने नया ${p.mediaType === "video" ? "10s फील्ड वीडियो" : "संवाद"} साझा किया: "${String(p.text || "").slice(0, 58)}…"`,
            postId: p.id
          }, true, true);
        }
      }
      (p.comments || []).forEach(c => {
        if (!c || !c.id) return;
        const cSig = "cmt::" + c.id;
        if (!seenSigs[cSig]) {
          seenSigs[cSig] = 1;
          if (!isFirstSync && c.uid !== myUid) {
            const forMe = (p.uid && p.uid === myUid) || (me && me.name && String(c.text || "").includes(me.name.split(" ")[0]));
            pushRealtimeNotification({
              id: "rtn_c_" + c.id,
              kind: "reply",
              icon: "💬",
              actorUid: c.uid,
              actorName: c.authorName || "Peer",
              actorRole: c.role || "Member",
              actorAvatar: c.authorAvatar || "./icon-192.png",
              en: `${forMe ? "replied to you" : "added a field insight"}: "${String(c.text || "").slice(0, 60)}"`,
              hi: `${forMe ? "ने आपके संवाद पर जवाब दिया" : "ने चर्चा में सुझाव जोड़ा"}: "${String(c.text || "").slice(0, 60)}"`,
              postId: p.id
            }, true, true);
          }
        }
      });
    });

    (remoteWaves || []).forEach(w => {
      if (!w || !w.id) return;
      const wSig = "wave::" + w.id;
      if (!seenSigs[wSig]) {
        seenSigs[wSig] = 1;
        if (!isFirstSync && w.fromUid !== myUid && (!w.toUid || !myUid || w.toUid === myUid)) {
          pushRealtimeNotification({
            id: "rtn_w_" + w.id,
            kind: "wave",
            icon: "👋",
            actorUid: w.fromUid,
            actorName: w.fromName || "Peer",
            actorRole: w.fromRole || "Member",
            actorAvatar: w.fromAvatar || "./icon-192.png",
            en: `waved Namaste to connect: "${w.note || "Let's connect!"}"`,
            hi: `ने जुड़ने के लिए नमस्ते भेजा: "${w.note || "आइए संवाद करें!"}"`,
            postId: ""
          }, true, true);
        }
      }
    });

    saveNotifState();
  };

  /* ---------------- 1-Tap Wave & Structured Direct Peer Dialogue ---------------- */
  window.sendRealtimePeerWave = function(targetPeer) {
    if (!targetPeer || !window.fpVadSambad) return;
    const me = window.fpVadSambad.getProfile();
    if (!me || !me.name) {
      document.getElementById("vsMemberSheet")?.classList.remove("open");
      window.fpVadSambad.openIdentity();
      if (typeof showToast === "function") showToast(isHi() ? "नमस्ते भेजने हेतु अपनी पहचान सेव करें" : "Save your quick identity first to wave at peers");
      return;
    }
    const dist = document.getElementById("dist")?.value || "Jaipur";
    const st = (typeof stateCode !== "undefined" && stateCode) ? stateCode : "RJ";
    const note = isHi()
      ? `👋 नमस्ते ${targetPeer.name}! आइए फ़सल पन्ना पर कृषि अनुभव साझा करें।`
      : `👋 Namaste ${targetPeer.name}! Let's connect & share crop insights on Fasal Panna.`;

    window.fpVadSambad.postGas({
      action: "vs_engage",
      kind: "peer_wave",
      fromUid: me.uid,
      fromName: me.name,
      fromRole: me.role,
      fromAvatar: String(me.avatar || "").startsWith("data:image/svg") ? "" : String(me.avatar || "").slice(0, 380),
      toUid: targetPeer.uid,
      toName: targetPeer.name,
      district: dist,
      state: st,
      note: note
    });

    pushRealtimeNotification({
      id: "rtn_mywave_" + Date.now().toString(36),
      kind: "wave_sent",
      icon: "🤝",
      actorUid: targetPeer.uid,
      actorName: targetPeer.name,
      actorRole: targetPeer.role || "Peer",
      actorAvatar: targetPeer.avatar || "./icon-192.png",
      en: `received your 👋 Namaste wave! Tap to start a direct Sambad thread.`,
      hi: `को आपका 👋 नमस्ते भेज दिया गया! सीधा संवाद शुरू करने हेतु टैप करें।`,
      postId: ""
    }, false, true);

    if (typeof showToast === "function") {
      showToast(isHi() ? `👋 ${targetPeer.name} को नमस्ते भेज दिया गया!` : `👋 Waved Namaste to ${targetPeer.name}!`);
    }
  };

  window.openDirectPeerDialogue = function(targetPeer) {
    if (!targetPeer || !window.fpVadSambad) return;
    const me = window.fpVadSambad.getProfile();
    if (!me || !me.name) {
      window.fpVadSambad.openIdentity();
      if (typeof showToast === "function") showToast(isHi() ? "संवाद शुरू करने हेतु पहले अपनी पहचान बनाएं" : "Set your profile identity first to start a dialogue");
      return;
    }
    activeDialoguePeer = targetPeer;
    const hi = isHi();
    document.getElementById("vsDlgPeerImg").src = targetPeer.avatar || "./icon-192.png";
    document.getElementById("vsDlgPeerName").textContent = targetPeer.name;
    document.getElementById("vsDlgPeerPos").textContent = `${targetPeer.position || ""} • 📍 ${targetPeer.location || "India"}`;

    const myCrop = (me.crops || "").split(",")[0]?.trim() || (typeof cropId !== "undefined" ? cropId : "Mustard");
    const templates = [
      {
        lbl: hi ? "🤝 परिचय व जुड़ाव" : "🤝 Intro & Connect",
        topic: "yield",
        txt: hi
          ? `@${targetPeer.username || targetPeer.name} नमस्ते! मैं ${me.location || "राजस्थान"} से ${me.position} हूं। आपके ${targetPeer.crops || myCrop} अनुभव से जुड़ना चाहता हूं। #PeerConnect`
          : `@${targetPeer.username || targetPeer.name} Namaste! Connecting from ${me.location || "India"} (${me.position}). Would love to exchange notes on ${targetPeer.crops || myCrop} productivity! #PeerConnect`
      },
      {
        lbl: hi ? "❓ खुराक / सलाह पूछें" : "❓ Ask Field Advice",
        topic: "pest",
        txt: hi
          ? `@${targetPeer.username || targetPeer.name} आपके अनुभव अनुसार वर्तमान मौसम में ${myCrop} में प्रति एकड़ सबसे प्रभावी खुराक व सावधानी क्या रखनी चाहिए? #AskPeer`
          : `@${targetPeer.username || targetPeer.name} Based on your field results, what per-acre schedule & precautions worked best for ${myCrop} in current weather? #AskPeer`
      },
      {
        lbl: hi ? "🧪 ट्रायल अनुभव साझा" : "🧪 Compare Trial",
        topic: "tech",
        txt: hi
          ? `@${targetPeer.username || targetPeer.name} हमने भी अपने क्षेत्र में यह पद्धति आज़माई—आइए परिणाम और लागत बचत की तुलना करें: `
          : `@${targetPeer.username || targetPeer.name} We tested a similar protocol in our belt—sharing our observations to compare cost & yield impact: `
      },
      {
        lbl: hi ? "📦 FPO / काउंटर सहयोग" : "📦 FPO / Sourcing",
        topic: "market",
        txt: hi
          ? `@${targetPeer.username || targetPeer.name} कृषि इनपुट / FPO खरीद एवं क्षेत्रीय सहयोग हेतु संवाद शुरू करना चाहेंगे। #AgriNetwork`
          : `@${targetPeer.username || targetPeer.name} Reaching out to explore regional FPO / agri-input collaboration & productivity linkage. #AgriNetwork`
      }
    ];

    const tmplBox = document.getElementById("vsDlgTemplates");
    const txtArea = document.getElementById("vsDlgText");
    txtArea.value = templates[0].txt;
    txtArea.setAttribute("data-topic", templates[0].topic);

    tmplBox.innerHTML = templates.map((t, idx) =>
      `<button type="button" class="vs-tmpl-btn ${idx === 0 ? "on" : ""}" data-tidx="${idx}">${esc(t.lbl)}</button>`
    ).join("");

    tmplBox.querySelectorAll("[data-tidx]").forEach(btn => {
      btn.addEventListener("click", () => {
        const chosen = templates[Number(btn.getAttribute("data-tidx"))];
        txtArea.value = chosen.txt;
        txtArea.setAttribute("data-topic", chosen.topic);
        tmplBox.querySelectorAll(".vs-tmpl-btn").forEach(x => x.classList.toggle("on", x === btn));
        txtArea.focus();
      });
    });

    const waBtn = document.getElementById("vsDlgWaDirect");
    const cleanWa = String(targetPeer.whatsapp || "").replace(/\D+/g, "").slice(-10);
    if (waBtn) {
      if (cleanWa.length === 10) {
        waBtn.style.display = "inline-flex";
        waBtn.onclick = () => {
          const msg = `${txtArea.value}\n\n🌐 Connected via Fasal Panna (fasalpanna.in)`;
          window.open(`https://wa.me/91${cleanWa}?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
        };
      } else {
        waBtn.style.display = "none";
      }
    }

    document.getElementById("vsDialogueSheet").classList.add("open");
  };

  /* ---------------- Unified Real-Time Notification & Weather Hub ---------------- */
  window.openUnifiedNotificationHub = function(forceTab) {
    document.getElementById("seasonalPopup")?.classList.remove("show");
    if (forceTab) rtHubTab = forceTab;
    renderRealtimeHubList();
    document.getElementById("rtNotifSheet")?.classList.add("open");
  };

  function handleNotificationEngage(nid) {
    const n = rtNotifs.find(x => x.id === nid);
    if (!n) return;
    n.unread = false;
    saveNotifState();
    document.getElementById("rtNotifSheet")?.classList.remove("open");

    if (n.postId && window.fpVadSambad) {
      window.fpVadSambad.focusPost(n.postId, n.kind === "reply" || n.kind === "solution");
    } else if (n.actorUid && window.fpVadSambad) {
      if (!document.getElementById("fpTabVadBtn")?.classList.contains("on")) {
        window.fpVadSambad.open();
      }
      setTimeout(() => window.fpVadSambad.openMember(n.actorUid), 80);
    }
  }

  function renderRealtimeHubList() {
    const hi = isHi();
    document.getElementById("rtTabActBtn")?.classList.toggle("on", rtHubTab === "activity");
    document.getElementById("rtTabWxBtn")?.classList.toggle("on", rtHubTab === "weather");
    document.getElementById("rtPaneActivity").style.display = rtHubTab === "activity" ? "block" : "none";
    document.getElementById("rtPaneWeather").style.display  = rtHubTab === "weather" ? "block" : "none";

    if (rtHubTab === "weather") {
      if (typeof refreshSeasonalPopupUI === "function") refreshSeasonalPopupUI();
      const t = document.getElementById("npAlertTitle")?.textContent || "Regional Crop & Weather Watch";
      const d = document.getElementById("npAlertDesc")?.innerHTML || "";
      const z = document.getElementById("npZoneLabel")?.textContent || "";
      document.getElementById("rtWeatherHost").innerHTML = `
        <div style="background:linear-gradient(135deg,#072217,#064e3b);color:#fff;border-radius:15px;padding:13px;margin-bottom:9px">
          <div style="font-size:.66rem;font-weight:850;color:#6ee7b7;margin-bottom:4px">📍 ${esc(z)}</div>
          <div style="font-size:.92rem;font-weight:850;margin-bottom:6px">${esc(t)}</div>
          <div style="font-size:.78rem;line-height:1.48;color:#e2e8f0">${d}</div>
        </div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px">
          <button type="button" class="dbtn" onclick="switchNotifTab(0);openUnifiedNotificationHub('weather')">🌫️ ${hi ? "कीट अलर्ट" : "Pest Watch"}</button>
          <button type="button" class="dbtn" onclick="switchNotifTab(1);openUnifiedNotificationHub('weather')">🌧️ ${hi ? "स्प्रे मौसम" : "Spray Window"}</button>
          <button type="button" class="dbtn" onclick="switchNotifTab(2);openUnifiedNotificationHub('weather')">📈 ${hi ? "मंडी व MSP" : "Mandi & MSP"}</button>
        </div>
      `;
      return;
    }

    const listEl = document.getElementById("rtNotifList");
    if (!listEl) return;
    listEl.innerHTML = rtNotifs.map(n => `
      <div class="rt-item ${n.unread ? "unread" : ""}">
        <div class="rt-item-av" data-rt-mem="${esc(n.actorUid || "")}">
          <img src="${esc(n.actorAvatar || "./icon-192.png")}" alt="">
          <span class="rt-item-kind">${n.icon || "⚡"}</span>
        </div>
        <div class="rt-item-body">
          <div class="rt-item-msg">
            <strong>${esc(n.actorName)}</strong>
            ${n.actorRole ? `<span style="font-size:.62rem;background:#e2e8f0;color:#334155;padding:1px 6px;border-radius:99px;font-weight:800;margin:0 4px">${esc(n.actorRole)}</span>` : ""}
            ${esc(hi ? n.hi : n.en)}
          </div>
          <div class="rt-item-meta">
            <span>🕒 ${relTime(n.ts)}</span>
            ${n.unread ? `<span style="color:#059669;font-weight:850">• ${hi ? "नया" : "New"}</span>` : ""}
          </div>
          <div class="rt-item-acts">
            <button type="button" class="rt-act-pill pri" data-rt-go="${esc(n.id)}">${n.postId ? (hi ? "पोस्ट खोलें →" : "Open & Engage →") : (hi ? "प्रोफ़ाइल देखें →" : "View Peer →")}</button>
            ${n.kind === "wave" ? `<button type="button" class="rt-act-pill" data-rt-waveback="${esc(n.actorUid)}">👋 ${hi ? "नमस्ते लौटाएं" : "Wave Back"}</button>` : ""}
            ${n.actorUid ? `<button type="button" class="rt-act-pill" data-rt-dialogue="${esc(n.actorUid)}">💬 ${hi ? "संवाद" : "Message"}</button>` : ""}
          </div>
        </div>
      </div>
    `).join("");

    listEl.querySelectorAll("[data-rt-go]").forEach(b => b.addEventListener("click", () => handleNotificationEngage(b.getAttribute("data-rt-go"))));
    listEl.querySelectorAll("[data-rt-mem]").forEach(b => b.addEventListener("click", () => {
      const uid = b.getAttribute("data-rt-mem");
      if (uid && window.fpVadSambad) {
        document.getElementById("rtNotifSheet")?.classList.remove("open");
        window.fpVadSambad.openMember(uid);
      }
    }));
    listEl.querySelectorAll("[data-rt-waveback]").forEach(b => b.addEventListener("click", () => {
      const uid = b.getAttribute("data-rt-waveback");
      const peers = (window.fpVadSambad && window.fpVadSambad.getPeers) ? window.fpVadSambad.getPeers() : [];
      const target = peers.find(x => x.uid === uid);
      if (target) window.sendRealtimePeerWave(target);
    }));
    listEl.querySelectorAll("[data-rt-dialogue]").forEach(b => b.addEventListener("click", () => {
      const uid = b.getAttribute("data-rt-dialogue");
      const peers = (window.fpVadSambad && window.fpVadSambad.getPeers) ? window.fpVadSambad.getPeers() : [];
      const target = peers.find(x => x.uid === uid);
      if (target) {
        document.getElementById("rtNotifSheet")?.classList.remove("open");
        window.openDirectPeerDialogue(target);
      }
    }));
  }

  /* ---------------- Picture-Stamped Brand Share Studio (fasalpanna.in) ---------------- */
  function loadImageForCanvas(src) {
    return new Promise(resolve => {
      if (!src) { resolve(null); return; }
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  function syncCrossPlatformShareButtons() {
    if (!window.activeSharePayload) return;
    const u = String(activeSharePayload.url || CANONICAL_BASE).trim();
    const cleanTxt = String(activeSharePayload.text || "").replace(u, "").trim();
    const fullMsg = `${cleanTxt}\n\n🌐 Fasal Panna: ${u}`;

    const prev = document.getElementById("sharePreviewBox");
    if (prev) prev.textContent = fullMsg;

    const wa = document.getElementById("waDirectLink");
    if (wa) wa.href = `https://wa.me/?text=${encodeURIComponent(fullMsg)}`;

    const tg = document.getElementById("tgDirectLink");
    if (tg) tg.href = `https://t.me/share/url?url=${encodeURIComponent(u)}&text=${encodeURIComponent(cleanTxt)}`;

    const li = document.getElementById("liDirectLink");
    if (li) li.href = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(u)}`;

    const x = document.getElementById("xDirectLink");
    if (x) x.href = `https://twitter.com/intent/tweet?text=${encodeURIComponent(cleanTxt.slice(0, 200))}&url=${encodeURIComponent(u)}`;
  }

  if (typeof window.refreshShareSheetUI === "function" && !window.refreshShareSheetUI._v19) {
    const _origRefresh = window.refreshShareSheetUI;
    window.refreshShareSheetUI = function() {
      if (shareMode === "custom" && window._customBrandPayload) {
        renderCustomShareUI(window._customBrandPayload);
        syncCrossPlatformShareButtons();
        return;
      }
      const res = _origRefresh.apply(this, arguments);
      syncCrossPlatformShareButtons();
      return res;
    };
    window.refreshShareSheetUI._v19 = true;
  }

  if (typeof window.shareActiveVisualPng === "function" && !window.shareActiveVisualPng._v19) {
    const _origPng = window.shareActiveVisualPng;
    window.shareActiveVisualPng = function() {
      if (shareMode === "custom" && window._customBrandPayload) {
        return exportPictureStampedBrandPng(window._customBrandPayload);
      }
      return _origPng.apply(this, arguments);
    };
    window.shareActiveVisualPng._v19 = true;
  }

  function renderCustomShareUI(p) {
    const hi = isHi();
    activeSharePayload = p;
    document.getElementById("lblTabPage").textContent = p.tabLabel || (hi ? "यह कार्ड" : "This Card");
    ["Page", "Crop", "App"].forEach(k => document.getElementById("shTab" + k)?.classList.toggle("on", k === "Page"));
    document.getElementById("shShareTitle").textContent = p.sheetHeading || "📤 Share on Fasal Panna";
    const qrBox = document.getElementById("qrStandeeBox");
    if (qrBox) {
      qrBox.classList.add("show");
      if (typeof drawQrToCanvas === "function") drawQrToCanvas(document.getElementById("appQrCanvas"), p.url, 160, "#0b2218");
      document.getElementById("qrCardTitle").textContent = p.qrTitle || "Scan to Open on Fasal Panna";
      document.getElementById("qrCardDesc").textContent  = p.qrDesc || "Opens directly on fasalpanna.in";
      document.getElementById("qrUrlTag").textContent    = p.url;
    }
    const shInstall = document.getElementById("shInstallBtn");
    if (shInstall) shInstall.style.display = "none";
    document.getElementById("lblWaMain").textContent   = "WhatsApp";
    document.getElementById("subWaMain").textContent   = hi ? "सीधे भेजें" : "Send with preview";
    document.getElementById("lblCopyLink").textContent = hi ? "लिंक कॉपी" : "Copy Direct Link";
    document.getElementById("subCopyLink").textContent = "fasalpanna.in";
    document.getElementById("lblShareImg").textContent = hi ? "फोटो पहचान कार्ड (PNG)" : "Photo Brand Card (PNG)";
    document.getElementById("subShareImg").textContent = hi ? "प्रोफ़ाइल फोटो व QR सहित" : "With User Photo & QR";
  }

  async function exportPictureStampedBrandPng(p) {
    const canvas = document.createElement("canvas");
    canvas.width = 720;
    canvas.height = 880;
    const ctx = canvas.getContext("2d");

    ctx.fillStyle = "#eef3f1";
    ctx.fillRect(0, 0, 720, 880);

    const hdr = ctx.createLinearGradient(0, 0, 720, 148);
    hdr.addColorStop(0, "#051f14");
    hdr.addColorStop(1, "#064e3b");
    ctx.fillStyle = hdr;
    ctx.fillRect(0, 0, 720, 148);

    ctx.fillStyle = "#10b981";
    ctx.fillRect(34, 22, 210, 28);
    ctx.fillStyle = "#032215";
    ctx.font = "bold 13.5px sans-serif";
    ctx.fillText(p.eyebrow || "FASAL PANNA • VERIFIED", 45, 41);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 31px sans-serif";
    ctx.fillText("Fasal Panna  |  फ़सल पन्ना", 34, 86);
    ctx.fillStyle = "#a7f3d0";
    ctx.font = "bold 16.5px sans-serif";
    ctx.fillText(p.subHeader || "Smart Farming • 60w Agri News • Community", 34, 116);

    const qrTmp = document.createElement("canvas");
    if (typeof drawQrToCanvas === "function") {
      drawQrToCanvas(qrTmp, p.url, 104, "#0b2218");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(588, 18, 104, 104);
      ctx.drawImage(qrTmp, 592, 22, 96, 96);
    }

    /* White Main Card with Circular Author Identity Portrait */
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(28, 168, 664, 610);
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 2;
    ctx.strokeRect(28, 168, 664, 610);

    let textStartX = 52;
    const avImg = await loadImageForCanvas(p.avatarSrc);
    if (avImg) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(92, 232, 40, 0, Math.PI * 2);
      ctx.fillStyle = "#10b981";
      ctx.fill();
      ctx.beginPath();
      ctx.arc(92, 232, 36, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(avImg, 56, 196, 72, 72);
      ctx.restore();
      textStartX = 146;
    }

    ctx.fillStyle = "#0b2218";
    ctx.font = "bold 23px sans-serif";
    ctx.fillText(String(p.authorName || "Fasal Panna Desk").slice(0, 34), textStartX, 222);

    ctx.fillStyle = "#047857";
    ctx.font = "bold 16px sans-serif";
    ctx.fillText(String(p.authorLine || "fasalpanna.in").slice(0, 48), textStartX, 248);
    if (p.locationLine) {
      ctx.fillStyle = "#64748b";
      ctx.font = "bold 14.5px sans-serif";
      ctx.fillText(String(p.locationLine).slice(0, 52), textStartX, 271);
    }

    ctx.fillStyle = "#0f172a";
    ctx.font = "bold 25px sans-serif";
    let y = (typeof wrapCanvasText === "function")
      ? wrapCanvasText(ctx, p.headline || p.title, 52, 324, 616, 34, 3)
      : 360;

    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(52, y + 10, 616, 255);
    ctx.fillStyle = "#10b981";
    ctx.fillRect(52, y + 10, 6, 255);
    ctx.fillStyle = "#1e293b";
    ctx.font = "19.5px sans-serif";
    if (typeof wrapCanvasText === "function") {
      wrapCanvasText(ctx, p.bodyText || "", 72, y + 46, 576, 29, 7);
    }

    ctx.fillStyle = "#ecfdf5";
    ctx.fillRect(52, 700, 616, 54);
    ctx.fillStyle = "#065f46";
    ctx.font = "bold 17.5px sans-serif";
    ctx.fillText(p.ctaLine || "Scan QR or open fasalpanna.in to connect directly →", 68, 733);

    ctx.fillStyle = "#0b2218";
    ctx.fillRect(0, 800, 720, 80);
    ctx.fillStyle = "#6ee7b7";
    ctx.font = "bold 23px sans-serif";
    ctx.fillText("🌐 fasalpanna.in", 34, 848);
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "bold 15px sans-serif";
    ctx.fillText("40-Crop IPM  •  60w Agri News  •  Community", 352, 847);

    if (typeof exportOrShareCanvas === "function") {
      exportOrShareCanvas(canvas, p.fileName || "fasal-panna-card.png", p.title, p.url, "🖼️ Branded Photo Card Ready!");
    }
  }

  window.openCustomBrandShare = function(payload) {
    window._customBrandPayload = payload;
    shareMode = "custom";
    if (typeof refreshShareSheetUI === "function") refreshShareSheetUI();
    if (typeof openSheet === "function") openSheet("shareSheet");
  };

  window.shareMemberIdentityCard = function(member, karmaScore) {
    if (!member) return;
    const handle = (window.fpVadSambad && window.fpVadSambad.normalizeHandle)
      ? window.fpVadSambad.normalizeHandle(member.username, member.name, member.uid)
      : String(member.username || "member");
    const url = `${CANONICAL_BASE}#@${encodeURIComponent(handle)}`;
    const roleStr = String(member.role || "Member").toUpperCase();
    const cropsLine = member.crops ? `Primary Focus: ${member.crops}` : "Active on Fasal Panna Community";
    window.openCustomBrandShare({
      tabLabel: "Agri-ID",
      sheetHeading: "🪪 Share Digital Agri-Identity",
      eyebrow: "FASAL PANNA • DIGITAL AGRI-ID",
      subHeader: "Verified Agri-Productivity Network • fasalpanna.in",
      avatarSrc: member.avatar || "./icon-192.png",
      authorName: `${member.name} (@${handle})`,
      authorLine: `${roleStr} • ⚡ ${karmaScore || 25} Agri-Impact`,
      locationLine: `📍 ${member.location || "India"}`,
      headline: member.position || "Fasal Panna Community Member",
      bodyText: `${cropsLine}\n\nConnect with ${member.name} on Fasal Panna's Community hub to exchange field trials, spray doses, and regional mandi insights.`,
      ctaLine: "Scan QR or visit fasalpanna.in to wave & start a Sambad →",
      qrTitle: `${member.name} (@${handle}) — Fasal Panna`,
      qrDesc: "Scan to view profile & connect on fasalpanna.in",
      fileName: `fasal-panna-id-${member.uid}.png`,
      title: `${member.name} — Fasal Panna Global @Profile`,
      text: `🪪 *${member.name}* (@${handle} • ${roleStr})\n_${member.position || ""}_\n📍 ${member.location || "India"}${member.crops ? "\n🌱 " + member.crops : ""}\n\n🤝 Connect with me on *Fasal Panna (Community)*:`,
      url: url
    });
  };

  window.openContextualQuickShare = function() {
    const isNews = document.getElementById("fpTabNewsBtn")?.classList.contains("on");
    const isVad  = document.getElementById("fpTabVadBtn")?.classList.contains("on");
    if (isNews) {
      const activeNewsBtn = document.querySelector("#newsSlidesHost .slide.active [data-share]");
      if (activeNewsBtn) { activeNewsBtn.click(); return; }
    }
    if (isVad) {
      const firstVadShare = document.querySelector("#vadSambadStage .vs-card [data-act-share]");
      if (firstVadShare) { firstVadShare.click(); return; }
    }
    shareMode = "page";
    lastOpenedBmKey = null;
    if (typeof refreshShareSheetUI === "function") refreshShareSheetUI();
    if (typeof openSheet === "function") openSheet("shareSheet");
  };

  /* Intercept Community & 60w News Share Buttons -> Open Picture-Stamped Share Studio */
  document.addEventListener("click", function(e) {
    const vsBtn = e.target.closest("#vadSambadStage [data-act-share]");
    if (vsBtn) {
      e.preventDefault();
      e.stopImmediatePropagation();
      const pid = vsBtn.getAttribute("data-act-share");
      const card = vsBtn.closest(".vs-card");
      const avSrc  = card?.querySelector(".vs-av-img")?.getAttribute("src") || "./icon-192.png";
      const author = card?.querySelector(".vs-author-name")?.textContent?.trim() || "Fasal Panna Member";
      const handleTxt = card?.querySelector(".vs-handle-tag")?.textContent?.trim() || "";
      const role   = card?.querySelector(".vs-role-chip")?.textContent?.trim() || "Community";
      const pos    = card?.querySelector(".vs-author-pos")?.textContent?.trim() || "";
      const loc    = card?.querySelector(".vs-author-sub")?.textContent?.trim() || "";
      const txt    = card?.querySelector(".vs-text")?.textContent?.trim() || "";
      const pollQ  = card?.querySelector(".vs-poll-q")?.textContent?.trim() || "";
      const url    = `${CANONICAL_BASE}#tab=community&post=${encodeURIComponent(pid)}`;
      const mainBody = pollQ ? `${txt}\n📊 Poll: ${pollQ}` : txt;

      window.openCustomBrandShare({
        tabLabel: "Community",
        sheetHeading: "📤 Share Community Post",
        eyebrow: "FASAL PANNA • VAD SAMBAD",
        subHeader: "Farmers • Dealers • Students • Agri Experts",
        avatarSrc: avSrc,
        authorName: handleTxt ? `${author} (${handleTxt})` : author,
        authorLine: `${role}${pos ? " • " + pos : ""}`,
        locationLine: loc,
        headline: mainBody.slice(0, 110) + (mainBody.length > 110 ? "…" : ""),
        bodyText: mainBody.slice(0, 380),
        ctaLine: "Scan QR or open fasalpanna.in to reply on Community →",
        qrTitle: `${author} — Community`,
        qrDesc: "Scan to view & reply directly on fasalpanna.in",
        fileName: `fasal-panna-sambad-${pid}.png`,
        title: `${author} on Fasal Panna Community`,
        text: `💬 *${author}* (${role})\n${pos ? "_" + pos + "_\n" : ""}\n${mainBody}\n\n🌾 Reply on *Fasal Panna (Community)*:`,
        url: url
      });
      return;
    }

    const nwBtn = e.target.closest("#newsSlidesHost [data-share]");
    if (nwBtn) {
      e.preventDefault();
      e.stopImmediatePropagation();
      const sid   = nwBtn.getAttribute("data-share");
      const slide = nwBtn.closest(".slide");
      const head  = slide?.querySelector(".nheadline")?.textContent?.trim() || "Fasal Panna 60w News";
      const sum   = slide?.querySelector(".nsummary")?.textContent?.trim() || "";
      const take  = slide?.querySelector(".ntake-txt")?.textContent?.trim() || "";
      const src   = slide?.querySelector(".nsrc-badge")?.textContent?.trim() || "Verified Desk";
      const url   = `${CANONICAL_BASE}#tab=news&story=${encodeURIComponent(sid)}`;

      window.openCustomBrandShare({
        tabLabel: "60w Brief",
        sheetHeading: "📤 Share 60-Word Agri Brief",
        eyebrow: "FASAL PANNA • 60W LIVE NEWS",
        subHeader: `${src} • Verified 60-Word Agri & Business Brief`,
        avatarSrc: "./icon-192.png",
        authorName: "Fasal Panna 60w Desk",
        authorLine: src,
        locationLine: "Bilingual Agri & Startup Intelligence",
        headline: head,
        bodyText: `${sum}${take ? "\n\n💡 Impact: " + take : ""}`,
        ctaLine: "Scan QR or visit fasalpanna.in for live 60-word agri news →",
        qrTitle: "Fasal Panna — 60w Live Agri News",
        qrDesc: "Scan to flip 60-word bilingual agri & startup briefs",
        fileName: `fasal-panna-60w-${sid}.png`,
        title: `${head} | Fasal Panna 60w News`,
        text: `📰 *${head}*\n\n${sum}${take ? "\n\n💡 *Impact:* " + take : ""}\n_(${src})_`,
        url: url
      });
    }
  }, true);

  /* ---------------- Mount Real-Time Toast, Notification Sheet & Direct Dialogue Sheet ---------------- */
  function mountRealtimeDOM() {
    const host = document.createElement("div");
    host.innerHTML = `
      <!-- Floating Real-Time Peer Activity Toast -->
      <div class="fp-rt-toast" id="fpRtToast" role="status" aria-live="polite">
        <img id="fpRtToastImg" src="./icon-192.png" alt="">
        <div class="fp-rt-toast-txt" id="fpRtToastMsg"></div>
        <button type="button" class="fp-rt-toast-cta" id="fpRtToastBtn">Engage →</button>
      </div>

      <!-- Unified Real-Time Activity & Regional Field Watch Hub -->
      <div class="sheet-backdrop" id="rtNotifSheet" onclick="if(event.target===this)this.classList.remove('open')">
        <div class="sheet">
          <div class="sheet-hdr">
            <h3>🔔 Live Activity &amp; Field Alerts</h3>
            <button class="close-x" onclick="document.getElementById('rtNotifSheet').classList.remove('open')">✕</button>
          </div>
          <div class="rt-hub-tabs">
            <button type="button" class="rt-htab on" id="rtTabActBtn">⚡ Live Peer Activity</button>
            <button type="button" class="rt-htab" id="rtTabWxBtn">🌦️ Field &amp; Mandi Watch</button>
          </div>
          <div id="rtPaneActivity">
            <div class="rt-toolbar">
              <span>🟢 Auto-syncing live community activity</span>
              <button type="button" style="border:none;background:none;color:#059669;font-weight:800;font-size:.7rem;cursor:pointer" id="rtMarkAllReadBtn">✓ Mark all read</button>
            </div>
            <div class="rt-list" id="rtNotifList"></div>
          </div>
          <div id="rtPaneWeather" style="display:none">
            <div id="rtWeatherHost"></div>
          </div>
        </div>
      </div>

      <!-- Direct Peer Dialogue / Mentorship Launcher ("Know Each Other") -->
      <div class="sheet-backdrop" id="vsDialogueSheet" onclick="if(event.target===this)this.classList.remove('open')">
        <div class="sheet">
          <div class="sheet-hdr">
            <h3>💬 Start Peer Discussion</h3>
            <button class="close-x" onclick="document.getElementById('vsDialogueSheet').classList.remove('open')">✕</button>
          </div>
          <div style="display:flex;align-items:center;gap:10px;padding:8px 10px;background:#f0fdf4;border:1px solid #bbf7d0;border-radius:13px;margin-bottom:9px">
            <img id="vsDlgPeerImg" src="./icon-192.png" alt="" style="width:44px;height:44px;border-radius:50%;object-fit:cover;border:2px solid #10b981">
            <div style="min-width:0;flex:1">
              <div style="font-size:.86rem;font-weight:850;color:#064e3b" id="vsDlgPeerName">Peer</div>
              <div style="font-size:.69rem;color:#047857;white-space:nowrap;overflow:hidden;text-overflow:ellipsis" id="vsDlgPeerPos"></div>
            </div>
          </div>
          <div style="font-size:.69rem;font-weight:800;color:var(--mut);margin-bottom:5px">Pick a Structured Conversation Opener:</div>
          <div class="vs-intent-templates" id="vsDlgTemplates"></div>
          <textarea id="vsDlgText" rows="3" maxlength="1000" style="width:100%;border-radius:12px;border:1px solid #cbd5e1;padding:10px;font-size:.81rem;margin-bottom:9px;resize:vertical"></textarea>
          <div style="display:flex;gap:7px">
            <button type="button" class="dbtn share" style="flex:1.3;height:40px;font-size:.81rem" id="vsDlgSendBtn">🚀 Post Discussion</button>
            <button type="button" class="dbtn" style="flex:0.9;height:40px;font-size:.77rem;display:none;background:#ecfdf5;color:#065f46;border-color:#86efac" id="vsDlgWaDirect">💬 WhatsApp</button>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(host);

    document.getElementById("rtTabActBtn")?.addEventListener("click", () => { rtHubTab = "activity"; renderRealtimeHubList(); });
    document.getElementById("rtTabWxBtn")?.addEventListener("click", () => { rtHubTab = "weather"; renderRealtimeHubList(); });
    document.getElementById("rtMarkAllReadBtn")?.addEventListener("click", () => {
      rtNotifs.forEach(n => { n.unread = false; });
      saveNotifState();
      renderRealtimeHubList();
    });

    const dlgTa = document.getElementById("vsDlgText");
    dlgTa?.addEventListener(" focus", () => {});
    document.getElementById("vsDlgSendBtn")?.addEventListener("click", () => {
      const txt = (document.getElementById("vsDlgText")?.value || "").trim();
      const topic = document.getElementById("vsDlgText")?.getAttribute("data-topic") || "yield";
      if (!txt || !window.fpVadSambad) return;
      document.getElementById("vsDialogueSheet")?.classList.remove("open");
      window.fpVadSambad.openComposerWithPreset("text", { text: txt, topic: topic });
    });
  }

  /* Deep-Link Spotlight Integrity (Post, Member Agri-ID, 60w News, or Crop Card) */
  function focusDeepLinkRoute() {
    const h = window.location.hash || "";
    /* Vanity @username URL support: https://fasalpanna.in/#@username */
    const vanityMatch = h.match(/^#@([a-z0-9._]{3,20})$/i);
    if (vanityMatch && vanityMatch[1]) {
      if (window.fpVadSambad) {
        window.fpVadSambad.open();
        setTimeout(() => window.fpVadSambad.openMember(vanityMatch[1]), 220);
      }
      return;
    }
    if (h.includes("tab=community") || h.includes("tab=vadsambad")) {
      if (window.fpVadSambad && !document.getElementById("fpTabVadBtn")?.classList.contains("on")) {
        window.fpVadSambad.open();
      }
      const pm = h.match(/post=([^&]+)/);
      if (pm && pm[1]) {
        const pid = decodeURIComponent(pm[1]);
        let tries = 0;
        const iv = setInterval(() => {
          tries++;
          const card = document.querySelector(`#vadSambadStage .vs-card[data-post-id="${CSS.escape ? CSS.escape(pid) : pid}"]`);
          if (card) {
            clearInterval(iv);
            window.fpVadSambad.focusPost(pid, true);
          } else if (tries >= 14) clearInterval(iv);
        }, 350);
      }
      const mm = h.match(/member=([^&]+)/);
      if (mm && mm[1]) {
        const muid = decodeURIComponent(mm[1]);
        setTimeout(() => { if (window.fpVadSambad) window.fpVadSambad.openMember(muid); }, 320);
      }
    } else if (h.includes("tab=news")) {
      if (window.fpLiveNews && !document.getElementById("fpTabNewsBtn")?.classList.contains("on")) {
        window.fpLiveNews.open();
      }
    } else if (h.includes("crop=")) {
      if (document.getElementById("fpTabVadBtn")?.classList.contains("on") || document.getElementById("fpTabNewsBtn")?.classList.contains("on")) {
        document.getElementById("fpTabCropBtn")?.click();
      }
    }
  }

  function startBackgroundRealtimePulse() {
    let consecutiveMiss = 0;
    async function tick() {
      if (document.visibilityState === "visible" && navigator.onLine && window.fpVadSambad && typeof window.fpVadSambad.refreshQuiet === "function") {
        const ok = await window.fpVadSambad.refreshQuiet();
        consecutiveMiss = ok ? 0 : Math.min(3, consecutiveMiss + 1);
      }
      const nextDelay = 45000 * Math.pow(1.7, consecutiveMiss);
      setTimeout(tick, Math.round(nextDelay));
    }
    setTimeout(tick, 45000);
  }

  function bootV19() {
    mountRealtimeDOM();
    loadNotifState();
    updateBellBadgeUI();
    setTimeout(() => {
      window.syncGlobalTopIdentityChip();
      focusDeepLinkRoute();
      startBackgroundRealtimePulse();
    }, 140);
    window.addEventListener("hashchange", focusDeepLinkRoute);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bootV19);
  else bootV19();
})();
;
/* =======================================================================
   FASAL PANNA v21.0 — INTERACTIVE UPPER MODULE & VERTICAL GESTURE ENGINE
   ======================================================================= */
(function initUpperModuleUXV20() {
  const VERTICAL_ORDER = ["crop", "news", "vad", "music"];

  function isHi() {
    return (typeof lang !== "undefined" && lang === "hi") || (document.getElementById("langBtn")?.textContent?.trim() === "EN");
  }

  function getCurrentVertical() {
    return document.body.getAttribute("data-vertical") || "crop";
  }

  window.fpSwitchVertical = function(target) {
    window.closeUpperQuickDrawer();
    if (target === "crop") {
      document.getElementById("fpTabCropBtn")?.click();
    } else if (target === "news") {
      document.getElementById("fpTabNewsBtn")?.click();
    } else if (target === "vad") {
      document.getElementById("fpTabVadBtn")?.click();
    } else if (target === "music") {
      document.getElementById("fpTabMusicBtn")?.click();
    }
    try { if (navigator.vibrate) navigator.vibrate(8); } catch (e) {}
    syncUpperQuickDrawerLabels();
  };

  function syncUpperQuickDrawerLabels() {
    const hi = isHi();
    const v = getCurrentVertical();
    const badge = document.getElementById("uqdVerticalBadge");
    if (badge) {
      if (v === "news") badge.textContent = hi ? "📰 60w लाइव ख़बरें वर्टिकल" : "📰 60w Live News Vertical";
      else if (v === "vad") badge.textContent = hi ? "💬 समुदाय कम्युनिटी वर्टिकल" : "💬 Community Social Vertical";
      else badge.textContent = hi ? "🌾 फ़सल व IPM गाइड वर्टिकल" : "🌾 Crop & IPM Guide Vertical";
    }
    const map = {
      uqdIdTitle: hi ? "मेरी @प्रोफ़ाइल" : "My @Profile",
      uqdIdSub: hi ? "फोटो व @username" : "Photo & @username",
      uqdSavedTitle: hi ? "सेव पन्ने" : "Saved Deck",
      uqdSavedSub: hi ? "ऑफलाइन कार्ड्स" : "Offline Cards",
      uqdGeoTitle: hi ? "राज्य व जिला" : "Change Region",
      uqdGeoSub: hi ? "36 राज्य व GPS" : "36 States & GPS",
      uqdFarmTitle: hi ? "खेत व स्प्रे टंकी" : "Farm & Tank",
      uqdFarmSub: hi ? "बीघा / एकड़ / पंप" : "Bigha / Acre / Pump",
      uqdQrLbl: hi ? "निजी संदेश (DM)" : "Direct Messages",
      uqdSunLbl: hi ? "धूप कंट्रास्ट" : "Field Contrast"
    };
    Object.keys(map).forEach(id => {
      const el = document.getElementById(id);
      if (el) el.textContent = map[id];
    });
  }

  window.toggleUpperQuickDrawer = function(ev) {
    if (ev) ev.stopPropagation();
    const dr = document.getElementById("upperQuickDrawer");
    if (!dr) return;
    syncUpperQuickDrawerLabels();
    dr.classList.toggle("open");
  };

  window.closeUpperQuickDrawer = function() {
    document.getElementById("upperQuickDrawer")?.classList.remove("open");
  };

  document.addEventListener("click", e => {
    const dr = document.getElementById("upperQuickDrawer");
    if (dr && dr.classList.contains("open")) {
      if (!e.target.closest("#upperQuickDrawer") && !e.target.closest("#topIdentityBtn")) {
        dr.classList.remove("open");
      }
    }
    /* Auto-center any tapped sub-rail pill smoothly */
    const pill = e.target.closest(".cpill, .ntopic-pill, .vtopic-pill, .mmood-pill");
    if (pill && pill.scrollIntoView) {
      try { pill.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" }); } catch (err) {}
    }
  });

  /* Horizontal Swipe on the 3-Tab Mode Switcher Bar to Glide Across Verticals */
  function attachUpperSwitcherSwipe() {
    const bar = document.querySelector(".fp-mode-bar");
    if (!bar || bar._v20Swipe) return;
    bar._v20Swipe = true;
    let sx = 0, sy = 0, active = false;
    bar.addEventListener("touchstart", e => {
      if (e.touches.length !== 1) return;
      sx = e.touches[0].clientX;
      sy = e.touches[0].clientY;
      active = true;
    }, { passive: true });
    bar.addEventListener("touchend", e => {
      if (!active) return;
      active = false;
      const ch = e.changedTouches && e.changedTouches[0];
      if (!ch) return;
      const dx = ch.clientX - sx;
      const dy = ch.clientY - sy;
      if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy) * 1.3) {
        const cur = getCurrentVertical();
        const idx = VERTICAL_ORDER.indexOf(cur);
        const nxtIdx = dx < 0 ? Math.min(VERTICAL_ORDER.length - 1, idx + 1) : Math.max(0, idx - 1);
        if (nxtIdx !== idx) window.fpSwitchVertical(VERTICAL_ORDER[nxtIdx]);
      }
    }, { passive: true });
  }

  function bootUpperV20() {
    setTimeout(() => {
      attachUpperSwitcherSwipe();
      syncUpperQuickDrawerLabels();
      const langBtn = document.getElementById("langBtn");
      if (langBtn && typeof MutationObserver !== "undefined") {
        new MutationObserver(syncUpperQuickDrawerLabels).observe(langBtn, { childList: true, characterData: true, subtree: true });
      }
    }, 120);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bootUpperV20);
  else bootUpperV20();
})();
;
/* =======================================================================
   FASAL PANNA v22.0 — ZERO-COPYRIGHT MUSIC APP VERTICAL, MUSIC LIBRARY
   PICKER & 1-ON-1 INDIVIDUAL DIRECT MESSAGING (DM) ENGINE
   ======================================================================= */
(function initFasalPannaMusicAndDmV22() {
  const FAV_TRACKS_KEY = "fp_music_favs_v22";
  const DM_STORE_KEY   = "fp_vs_dms_v22";

  /* 100% Original Procedural Royalty-Free Instrumental Catalog (Zero Copyright / Play Store Safe) */
  const MUSIC_CATALOG = [
    {
      id: "bhor_flute", mood: "morning", icon: "🪈", color: "#059669",
      title: "Bhor Bansuri & Tanpura", hiTitle: "भोर बांसुरी व तानपुरा",
      sub: "Original Morning Raga • 68 BPM • Zero-Copyright",
      bpm: 68, rootHz: 261.63, scale: [0, 1, 4, 5, 7, 8, 11, 12], wave: "sine", style: "flute", drone: true, beat: false
    },
    {
      id: "mitti_lofi", mood: "focus", icon: "🎧", color: "#7c3aed",
      title: "Mitti Lo-Fi Chill", hiTitle: "मिट्टी लो-फ़ाई चिल",
      sub: "Warm Keys & Soft Groove • 82 BPM • Zero-Copyright",
      bpm: 82, rootHz: 220.00, scale: [0, 3, 5, 7, 10, 12], wave: "triangle", style: "lofi", drone: false, beat: true
    },
    {
      id: "harvest_dhol", mood: "beats", icon: "🥁", color: "#ea580c",
      title: "Harvest Folk Groove", hiTitle: "फ़सल उत्सव ढोल बीट",
      sub: "Upbeat Folk Percussion • 108 BPM • Zero-Copyright",
      bpm: 108, rootHz: 293.66, scale: [0, 2, 4, 7, 9, 12], wave: "triangle", style: "pluck", drone: true, beat: true
    },
    {
      id: "sawan_santoor", mood: "calm", icon: "🌧️", color: "#0284c7",
      title: "Monsoon Santoor & Rain", hiTitle: "सावन संतूर व फुहार",
      sub: "Gentle Rain & Plucked Strings • 74 BPM • Zero-Copyright",
      bpm: 74, rootHz: 246.94, scale: [0, 2, 5, 7, 9, 12], wave: "sine", style: "pluck", drone: false, beat: false, rain: true
    },
    {
      id: "agritech_pulse", mood: "beats", icon: "🚀", color: "#2563eb",
      title: "Agri-Builder Synth Pulse", hiTitle: "एग्री-बिल्डर सिंथ पल्स",
      sub: "Modern Creator Drive • 114 BPM • Zero-Copyright",
      bpm: 114, rootHz: 196.00, scale: [0, 2, 4, 7, 9, 11, 12], wave: "sawtooth", style: "synth", drone: false, beat: true
    },
    {
      id: "evening_strings", mood: "morning", icon: "🎸", color: "#d97706",
      title: "Sunset Acoustic Fields", hiTitle: "शाम की एकॉस्टिक धुन",
      sub: "Warm Arpeggio Strings • 86 BPM • Zero-Copyright",
      bpm: 86, rootHz: 261.63, scale: [0, 2, 4, 5, 7, 9, 12], wave: "triangle", style: "pluck", drone: false, beat: true
    },
    {
      id: "scholar_alpha", mood: "focus", icon: "🎓", color: "#4f46e5",
      title: "Scholar Deep Focus", hiTitle: "स्कॉलर डीप फ़ोकस",
      sub: "Ambient Study Pad & Bell • 70 BPM • Zero-Copyright",
      bpm: 70, rootHz: 174.61, scale: [0, 4, 7, 11, 12], wave: "sine", style: "bell", drone: true, beat: false
    },
    {
      id: "marudhar_folk", mood: "morning", icon: "🐪", color: "#b45309",
      title: "Desert Sunrise Melody", hiTitle: "मरुधर सूर्योदय धुन",
      sub: "Folk Pentatonic & Drone • 78 BPM • Zero-Copyright",
      bpm: 78, rootHz: 293.66, scale: [0, 2, 4, 7, 9, 12], wave: "sine", style: "flute", drone: true, beat: true
    },
    {
      id: "greenhouse_zen", mood: "calm", icon: "🌿", color: "#0d9488",
      title: "Orchard Breeze Zen", hiTitle: "बागवानी शांत मरिम्बा",
      sub: "Marimba & Soft Wind • 76 BPM • Zero-Copyright",
      bpm: 76, rootHz: 329.63, scale: [0, 2, 4, 7, 9, 12], wave: "sine", style: "bell", drone: false, beat: false
    },
    {
      id: "mandi_sunrise", mood: "beats", icon: "⚡", color: "#db2777",
      title: "Mandi Express Rhythm", hiTitle: "मंडी एक्सप्रेस रिदम",
      sub: "Energetic Reel Soundtrack • 118 BPM • Zero-Copyright",
      bpm: 118, rootHz: 220.00, scale: [0, 3, 5, 7, 10, 12], wave: "triangle", style: "synth", drone: false, beat: true
    }
  ];

  const MOODS = [
    { id: "all",     icon: "🎵", en: "All Tracks",    hi: "सभी धुनें" },
    { id: "morning", icon: "🌅", en: "Morning Field", hi: "सुबह की धुन" },
    { id: "beats",   icon: "🥁", en: "Reel Beats",    hi: "रील बीट्स" },
    { id: "focus",   icon: "🎧", en: "Focus & Study", hi: "एकाग्रता" },
    { id: "calm",    icon: "🌧️", en: "Monsoon Calm",  hi: "शांत सावन" },
    { id: "favs",    icon: "❤️", en: "Favorites",     hi: "पसंदीदा" }
  ];

  let isMusicTabActive = false;
  let activeMood = "all";
  let curTrack = MUSIC_CATALOG[0];
  let isPlaying = false;
  let activePostContextId = "";
  let volumeVal = 0.72;
  let sleepMins = 0; // 0 = continuous, 15, 30
  let sleepTimerId = null;
  let favIds = [];
  let pickerCallback = null;

  /* Web Audio Synthesizer State */
  let audioCtx = null;
  let masterGain = null;
  let analyser = null;
  let seqTimer = null;
  let droneNodes = [];
  let rainNode = null;
  let extAudioEl = null;
  let stepCounter = 0;
  let vizRaf = 0;

  /* Direct Messaging State */
  let dms = [];
  let activeChatPeer = null;
  let dmMusicAttach = null;

  function isHi() {
    return (typeof lang !== "undefined" && lang === "hi") || (document.getElementById("langBtn")?.textContent?.trim() === "EN");
  }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function loadMusicAndDmStorage() {
    try { favIds = JSON.parse(localStorage.getItem(FAV_TRACKS_KEY) || "[]") || []; } catch (e) { favIds = []; }
    try { dms = JSON.parse(localStorage.getItem(DM_STORE_KEY) || "null") || []; } catch (e) { dms = []; }
    if (!dms.length) {
      dms = [
        {
          id: "dm_welcome_1",
          createdAt: "2026-12-20 09:00:00",
          fromUid: "vsu_expert_arvind",
          fromHandle: "arvind.agronomy",
          fromName: "Dr. Arvind Shekhawat",
          fromAvatar: "",
          toUid: "me",
          toHandle: "you",
          toName: "You",
          text: "👋 Welcome to Fasal Panna Community! Feel free to message any Agronomist, Farmer, Supplier, or Student 1-on-1 here.",
          trackId: ""
        }
      ];
    }
  }

  function saveDmsLocal() {
    try { localStorage.setItem(DM_STORE_KEY, JSON.stringify(dms.slice(-160))); } catch (e) {}
  }

  /* ---------------- Real-Time Web Audio Royalty-Free Synthesizer ---------------- */
  function ensureAudioContext() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!audioCtx) {
      audioCtx = new AC();
      masterGain = audioCtx.createGain();
      masterGain.gain.value = volumeVal * 0.42;
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 64;
      masterGain.connect(analyser);
      analyser.connect(audioCtx.destination);
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function stopSynthNodes() {
    clearInterval(seqTimer);
    seqTimer = null;
    droneNodes.forEach(n => { try { n.stop(); n.disconnect(); } catch (e) {} });
    droneNodes = [];
    if (rainNode) { try { rainNode.stop(); rainNode.disconnect(); } catch (e) {} rainNode = null; }
    if (extAudioEl) { try { extAudioEl.pause(); } catch (e) {} }
  }

  function triggerSynthNote(freq, durSec, trk) {
    if (!audioCtx || !masterGain) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();

    if (trk.style === "synth") {
      const flt = audioCtx.createBiquadFilter();
      flt.type = "lowpass";
      flt.frequency.setValueAtTime(980, now);
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.18, now + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, now + durSec);
      osc.connect(flt); flt.connect(g); g.connect(masterGain);
    } else if (trk.style === "flute") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now);
      /* Gentle bansuri breath vibrato */
      const vib = audioCtx.createOscillator();
      const vibG = audioCtx.createGain();
      vib.frequency.value = 5.2;
      vibG.gain.value = 3.2;
      vib.connect(vibG); vibG.connect(osc.frequency);
      vib.start(now); vib.stop(now + durSec + 0.05);

      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.26, now + 0.12);
      g.gain.exponentialRampToValueAtTime(0.001, now + durSec);
      osc.connect(g); g.connect(masterGain);
    } else {
      osc.type = trk.wave || "triangle";
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.24, now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + durSec);
      osc.connect(g); g.connect(masterGain);
    }
    osc.start(now);
    osc.stop(now + durSec + 0.04);
  }

  function triggerSoftPercussion(isKick) {
    if (!audioCtx || !masterGain) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = "sine";
    if (isKick) {
      osc.frequency.setValueAtTime(128, now);
      osc.frequency.exponentialRampToValueAtTime(46, now + 0.14);
      g.gain.setValueAtTime(0.32, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    } else {
      /* Dholak / Tabla high resonant tap */
      osc.frequency.setValueAtTime(295, now);
      osc.frequency.exponentialRampToValueAtTime(185, now + 0.09);
      g.gain.setValueAtTime(0.16, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    }
    osc.connect(g);
    g.connect(masterGain);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  function startTrackPlayback(trackObj, postIdContext) {
    stopSynthNodes();
    const found = MUSIC_CATALOG.find(t => t.id === (trackObj && trackObj.id)) || trackObj || MUSIC_CATALOG[0];
    curTrack = found;
    activePostContextId = postIdContext || "";
    isPlaying = true;

    /* Custom CC0 / User Audio URL support */
    if (found.customUrl) {
      if (!extAudioEl) {
        extAudioEl = new Audio();
        extAudioEl.crossOrigin = "anonymous";
        extAudioEl.loop = true;
      }
      extAudioEl.src = found.customUrl;
      extAudioEl.volume = volumeVal;
      extAudioEl.play().catch(() => {});
      syncMiniPlayerBar();
      if (isMusicTabActive) renderMusicStage();
      return;
    }

    const ctx = ensureAudioContext();
    if (!ctx) return;

    /* Optional warm Tanpura / Pad fifth drone */
    if (found.drone) {
      [found.rootHz * 0.5, found.rootHz * 0.75].forEach(dHz => {
        const dOsc = ctx.createOscillator();
        const dGain = ctx.createGain();
        dOsc.type = "sine";
        dOsc.frequency.value = dHz;
        dGain.gain.value = 0.055;
        dOsc.connect(dGain);
        dGain.connect(masterGain);
        dOsc.start();
        droneNodes.push(dOsc);
      });
    }

    /* Optional gentle Monsoon Rain pink-noise ambience */
    if (found.rain) {
      const bufSize = ctx.sampleRate * 2;
      const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = buf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < bufSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.950 * b2 + white * 0.048;
        data[i] = (b0 + b1 + b2) * 0.18;
      }
      const src = ctx.createBufferSource();
      const rg = ctx.createGain();
      src.buffer = buf;
      src.loop = true;
      rg.gain.value = 0.09;
      src.connect(rg);
      rg.connect(masterGain);
      src.start();
      rainNode = src;
    }

    stepCounter = 0;
    const stepMs = Math.round((60 / (found.bpm || 80)) * 500); // Eighth-note pulse
    const patternIdx = [0, 2, 4, 3, 5, 4, 2, 1, 0, 4, 5, 3, 2, 4, 1, 0];

    const fireStep = () => {
      if (!isPlaying) return;
      const sc = found.scale || [0, 2, 4, 7, 9, 12];
      const deg = sc[patternIdx[stepCounter % patternIdx.length] % sc.length];
      const octaveShift = (stepCounter % 8 === 4) ? 12 : 0;
      const freq = (found.rootHz || 240) * Math.pow(2, (deg + octaveShift) / 12);

      if (stepCounter % 2 === 0 || (stepCounter % 3 === 0 && found.style !== "flute")) {
        const dur = found.style === "flute" ? (stepMs / 1000) * 2.1 : (stepMs / 1000) * 1.45;
        triggerSynthNote(freq, dur, found);
      }
      if (found.beat) {
        if (stepCounter % 4 === 0) triggerSoftPercussion(true);
        else if (stepCounter % 4 === 2 || stepCounter % 8 === 7) triggerSoftPercussion(false);
      }
      stepCounter++;
    };

    fireStep();
    seqTimer = setInterval(fireStep, stepMs);
    syncMiniPlayerBar();
    if (isMusicTabActive) renderMusicStage();
  }

  function pausePlayback() {
    isPlaying = false;
    activePostContextId = "";
    stopSynthNodes();
    syncMiniPlayerBar();
    if (isMusicTabActive) renderMusicStage();
  }

  function togglePlayCurrent() {
    if (isPlaying) pausePlayback();
    else startTrackPlayback(curTrack, "");
  }

  function stepTrack(dir) {
    const list = getVisibleTracks();
    const curI = Math.max(0, list.findIndex(t => t.id === curTrack.id));
    const nxt = list[(curI + dir + list.length) % list.length] || MUSIC_CATALOG[0];
    startTrackPlayback(nxt, "");
  }

  function getVisibleTracks() {
    if (activeMood === "favs") return MUSIC_CATALOG.filter(t => favIds.includes(t.id));
    if (activeMood === "all") return MUSIC_CATALOG;
    return MUSIC_CATALOG.filter(t => t.mood === activeMood);
  }

  function syncMiniPlayerBar() {
    const bar = document.getElementById("fpMiniMusicBar");
    if (!bar) return;
    if (isPlaying && !isMusicTabActive) {
      bar.classList.add("show");
      const hi = isHi();
      document.getElementById("fpMiniMusicTxt").textContent = `🎵 ${(hi && curTrack.hiTitle) ? curTrack.hiTitle : curTrack.title}`;
    } else {
      bar.classList.remove("show");
    }
  }

  function startVisualizerLoop() {
    cancelAnimationFrame(vizRaf);
    const cv = document.getElementById("msVizCanvas");
    if (!cv) return;
    const ctx = cv.getContext("2d");
    const bins = new Uint8Array(32);

    function paint() {
      if (!cv.isConnected) return;
      const W = cv.width, H = cv.height;
      ctx.clearRect(0, 0, W, H);
      if (analyser && isPlaying) {
        analyser.getByteFrequencyData(bins);
      }
      const nBars = 26;
      const gap = 4;
      const bw = (W - gap * (nBars + 1)) / nBars;
      for (let i = 0; i < nBars; i++) {
        const val = isPlaying
          ? Math.max(6, ((bins[i % 16] || 40) / 255) * (H - 8) + Math.sin(Date.now() / 160 + i) * 4)
          : 5;
        const h = Math.min(H - 6, Math.max(4, val));
        const grd = ctx.createLinearGradient(0, H, 0, H - h);
        grd.addColorStop(0, "#ec4899");
        grd.addColorStop(1, "#e879f9");
        ctx.fillStyle = grd;
        ctx.fillRect(gap + i * (bw + gap), H - h - 3, bw, h);
      }
      vizRaf = requestAnimationFrame(paint);
    }
    vizRaf = requestAnimationFrame(paint);
  }

  /* ---------------- Mount 4th Vertical (`🎵 Music`) + Picker + DM Sheet ---------------- */
  function mountMusicAndDmDOM() {
    const chrome = document.querySelector(".chrome-v11");
    const modeBar = document.querySelector(".fp-mode-bar");
    const vadStage = document.getElementById("vadSambadStage") || document.getElementById("stageWrap");
    if (!chrome || !modeBar || !vadStage) return;

    /* 1. 4th Top Vertical Button: Music */
    const musBtn = document.createElement("button");
    musBtn.type = "button";
    musBtn.className = "fp-mode-btn";
    musBtn.id = "fpTabMusicBtn";
    musBtn.innerHTML = `<span class="fp-mus-dot"></span><span id="fpLblMusicTab">Music</span><span class="fp-news-cnt" id="fpMusicCntBadge">${MUSIC_CATALOG.length}</span>`;
    modeBar.appendChild(musBtn);

    /* 2. Music Mood Sub-Rail */
    const mRail = document.createElement("div");
    mRail.id = "musicMoodRailWrap";
    mRail.innerHTML = `<div class="mmood-rail" id="musicMoodRail"></div>`;
    chrome.appendChild(mRail);

    /* 3. Music App Stage */
    const mStage = document.createElement("main");
    mStage.id = "musicAppStage";
    vadStage.insertAdjacentElement("afterend", mStage);

    /* 4. Floating Mini Player + Music Library Picker Sheet + 1-on-1 DM Sheet */
    const overlays = document.createElement("div");
    overlays.innerHTML = `
      <div class="fp-mini-music" id="fpMiniMusicBar">
        <span class="vs-eq-bars" style="height:11px"><i style="height:10px"></i><i style="height:6px"></i><i style="height:11px"></i></span>
        <span class="fp-mini-music-lbl" id="fpMiniMusicTxt">🎵 Playing</span>
        <button type="button" style="border:none;background:rgba(255,255,255,.18);color:#fff;border-radius:50%;width:23px;height:23px;cursor:pointer;font-size:.66rem" id="fpMiniMusicStop">⏸</button>
      </div>

      <!-- Zero-Copyright Music Picker for Posts & 2-3m Reels -->
      <div class="sheet-backdrop" id="vsMusicPickerSheet" onclick="if(event.target===this)this.classList.remove('open')">
        <div class="sheet">
          <div class="sheet-hdr">
            <h3 id="vsMpTitle">🎵 Royalty-Free Music Library</h3>
            <button class="close-x" onclick="document.getElementById('vsMusicPickerSheet').classList.remove('open')">✕</button>
          </div>
          <div style="font-size:.72rem;color:#065f46;background:#ecfdf5;border:1px solid #a7f3d0;padding:7px 10px;border-radius:10px;margin-bottom:9px;font-weight:700">
            ✓ 100% Original Synthesized Tracks — Zero Copyright Claims, Safe for Reels &amp; Global Sharing.
          </div>
          <div id="vsMpList" style="display:flex;flex-direction:column;gap:6px;max-height:44vh;overflow-y:auto;margin-bottom:9px"></div>
          <div style="display:flex;gap:6px">
            <input type="url" id="vsCustomAudioUrl" placeholder="Or paste your own CC0 / original .mp3 link" style="flex:1;height:35px;border-radius:9px;border:1px solid #cbd5e1;padding:0 10px;font-size:.74rem">
            <button type="button" class="dbtn share" style="height:35px;padding:0 12px;width:auto" id="vsUseCustomAudioBtn">Use Link</button>
          </div>
        </div>
      </div>

      <!-- 1-on-1 Individual Direct Message (DM) Chat Drawer -->
      <div class="sheet-backdrop" id="vsDmSheet" onclick="if(event.target===this)this.classList.remove('open')">
        <div class="sheet">
          <div class="sheet-hdr">
            <div style="display:flex;align-items:center;gap:9px;min-width:0">
              <img id="dmPeerAv" src="./icon-192.png" alt="" style="width:36px;height:36px;border-radius:50%;object-fit:cover;border:2px solid #2563eb">
              <div style="min-width:0">
                <h3 id="dmPeerName" style="font-size:.9rem;line-height:1.15">Direct Message</h3>
                <div id="dmPeerSub" style="font-size:.67rem;color:#2563eb;font-weight:750"></div>
              </div>
            </div>
            <div style="display:flex;gap:6px;align-items:center">
              <a id="dmPeerCallBtn" href="#" style="display:none;text-decoration:none;height:30px;padding:0 9px" class="dbtn">📞 Call</a>
              <a id="dmPeerWaBtn" href="#" target="_blank" rel="noopener" style="display:none;text-decoration:none;height:30px;padding:0 9px;background:#ecfdf5;color:#065f46;border-color:#86efac" class="dbtn">💬 WA</a>
              <button class="close-x" onclick="document.getElementById('vsDmSheet').classList.remove('open')">✕</button>
            </div>
          </div>

          <div class="dm-thread-box" id="dmThreadBox"></div>

          <div class="vs-quick-chips" style="margin-bottom:7px" id="dmIcebreakers"></div>

          <div style="display:flex;gap:6px;align-items:center">
            <input type="text" id="dmMsgInput" placeholder="Write a direct message..." maxlength="800" style="flex:1;height:38px;border-radius:999px;border:1px solid #cbd5e1;padding:0 14px;font-size:.8rem">
            <button type="button" class="dbtn share" style="height:38px;padding:0 15px;border-radius:999px;width:auto" id="dmSendBtn">Send ➤</button>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(overlays);

    musBtn.addEventListener("click", () => activateMusicVertical(true));
    document.getElementById("fpMiniMusicTxt")?.addEventListener("click", () => activateMusicVertical(true));
    document.getElementById("fpMiniMusicStop")?.addEventListener("click", pausePlayback);

    document.getElementById("vsUseCustomAudioBtn")?.addEventListener("click", () => {
      const u = document.getElementById("vsCustomAudioUrl")?.value.trim() || "";
      if (!u) return;
      const customTrk = { id: "custom_" + Date.now().toString(36), title: "Original Custom Audio", sub: "Creator Audio Link", customUrl: u };
      document.getElementById("vsMusicPickerSheet")?.classList.remove("open");
      if (pickerCallback) pickerCallback(customTrk);
    });

    document.getElementById("dmSendBtn")?.addEventListener("click", sendDirectMessageNow);
    document.getElementById("dmMsgInput")?.addEventListener("keydown", e => {
      if (e.key === "Enter") { e.preventDefault(); sendDirectMessageNow(); }
    });

    const langBtn = document.getElementById("langBtn");
    if (langBtn && typeof MutationObserver !== "undefined") {
      new MutationObserver(() => {
        syncMusicTabLabels();
        if (isMusicTabActive) { renderMusicMoodRail(); renderMusicStage(); }
      }).observe(langBtn, { childList: true, characterData: true, subtree: true });
    }
  }

  function syncMusicTabLabels() {
    const hi = isHi();
    const cLbl = document.getElementById("fpLblCropTab");
    const nLbl = document.getElementById("fpLblNewsTab");
    const vLbl = document.getElementById("fpLblVadTab");
    const mLbl = document.getElementById("fpLblMusicTab");
    if (cLbl) cLbl.textContent = hi ? "फ़सलें" : "Crops";
    if (nLbl) nLbl.textContent = hi ? "60w" : "60w";
    if (vLbl) vLbl.textContent = hi ? "समुदाय" : "Community";
    if (mLbl) mLbl.textContent = hi ? "संगीत" : "Music";
  }

  function activateMusicVertical(pushHash) {
    if (window.fpLiveNews && typeof window.fpLiveNews.closeForVad === "function") window.fpLiveNews.closeForVad();
    if (window.fpVadSambad && typeof window.fpVadSambad.hideForOtherTab === "function") window.fpVadSambad.hideForOtherTab();

    isMusicTabActive = true;
    document.body.setAttribute("data-vertical", "music");
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute("content", "#18072b");

    ["fpTabCropBtn", "fpTabNewsBtn", "fpTabVadBtn"].forEach(id => document.getElementById(id)?.classList.remove("on"));
    document.getElementById("fpTabMusicBtn")?.classList.add("on");

    [".crop-rail-wrap", ".mandi-strip", "#stageWrap", "#rail", "#newsTopicRailWrap", "#liveNewsStage", "#newsRail", "#vadTopicRailWrap", "#vadSambadStage", "#vadFabCompose"].forEach(sel => {
      const el = document.querySelector(sel);
      if (el) el.style.display = "none";
    });

    document.getElementById("musicMoodRailWrap").style.display = "block";
    document.getElementById("musicAppStage").style.display = "block";
    syncMiniPlayerBar();

    if (pushHash) {
      try { history.replaceState(null, "", location.pathname + location.search + "#tab=music"); } catch (e) {}
    }
    renderMusicMoodRail();
    renderMusicStage();
  }

  function hideMusicVertical() {
    isMusicTabActive = false;
    cancelAnimationFrame(vizRaf);
    document.getElementById("fpTabMusicBtn")?.classList.remove("on");
    const mr = document.getElementById("musicMoodRailWrap"); if (mr) mr.style.display = "none";
    const ms = document.getElementById("musicAppStage");     if (ms) ms.style.display = "none";
    syncMiniPlayerBar();
  }

  function renderMusicMoodRail() {
    const rail = document.getElementById("musicMoodRail");
    if (!rail) return;
    const hi = isHi();
    rail.innerHTML = MOODS.map(m =>
      `<button type="button" class="mmood-pill ${m.id === activeMood ? "on" : ""}" data-mood="${m.id}"><span>${m.icon}</span><span>${hi ? m.hi : m.en}</span></button>`
    ).join("");
    rail.querySelectorAll("[data-mood]").forEach(b => {
      b.addEventListener("click", () => {
        activeMood = b.getAttribute("data-mood");
        renderMusicMoodRail();
        renderMusicStage();
      });
    });
  }

  function useTrackInPostOrReel(trk) {
    if (!window.fpVadSambad) return;
    window.fpVadSambad.openComposerWithPreset("text", {
      musicTrack: { id: trk.id, title: isHi() && trk.hiTitle ? trk.hiTitle : trk.title, sub: trk.sub }
    });
  }

  function renderMusicStage() {
    const stage = document.getElementById("musicAppStage");
    if (!stage) return;
    const hi = isHi();
    const list = getVisibleTracks();
    const curTitle = (hi && curTrack.hiTitle) ? curTrack.hiTitle : curTrack.title;

    const tracksHtml = list.map(t => {
      const active = t.id === curTrack.id;
      const playingThis = active && isPlaying;
      const fav = favIds.includes(t.id);
      const tTitle = (hi && t.hiTitle) ? t.hiTitle : t.title;
      return `
        <article class="ms-tcard ${active ? "active" : ""}">
          <button type="button" class="ms-tplay" style="background:${t.color}" data-mplay="${esc(t.id)}">${playingThis ? "⏸" : "▶"}</button>
          <div class="ms-tmeta" data-mplay="${esc(t.id)}">
            <div class="ms-ttitle"><span>${t.icon} ${esc(tTitle)}</span></div>
            <div class="ms-tsub">${esc(t.sub)}</div>
          </div>
          <div class="ms-tacts">
            <button type="button" style="border:none;background:none;font-size:.92rem;cursor:pointer" data-mfav="${esc(t.id)}">${fav ? "❤️" : "🤍"}</button>
            <button type="button" class="ms-tact-btn" data-muse="${esc(t.id)}">✍️ ${hi ? "रील/पोस्ट" : "Use"}</button>
          </div>
        </article>`;
    }).join("");

    stage.innerHTML = `
      <section class="ms-hero-card">
        <div class="ms-hero-top">
          <span class="ms-safe-badge">✓ ${hi ? "100% कॉपीराइट-मुक्त मूल संगीत" : "100% ROYALTY-FREE • ZERO COPYRIGHT"}</span>
          <button type="button" class="ms-cbtn" style="width:auto;height:26px;border-radius:999px;padding:0 10px;font-size:.66rem" id="msSleepBtn">⏱️ ${sleepMins ? (sleepMins + "m") : "∞"}</button>
        </div>
        <div class="ms-disc-row">
          <div class="ms-vinyl ${isPlaying ? "playing" : ""}"><span class="ms-vinyl-ico">${curTrack.icon || "🎵"}</span></div>
          <div class="ms-now-meta">
            <div class="ms-now-title">${esc(curTitle)}</div>
            <div class="ms-now-sub">${esc(curTrack.sub || "")}</div>
            <div class="ms-now-tags">
              <span class="ms-ntag">🔊 Web Audio Synth</span>
              <span class="ms-ntag">🎬 Safe for 2–3m Reels</span>
            </div>
          </div>
        </div>
        <canvas class="ms-viz-canvas" id="msVizCanvas" width="520" height="72"></canvas>
        <div class="ms-transport">
          <div class="ms-tbtns">
            <button type="button" class="ms-cbtn" id="msPrevBtn">⏮</button>
            <button type="button" class="ms-cbtn play" id="msPlayPauseBtn">${isPlaying ? "⏸" : "▶"}</button>
            <button type="button" class="ms-cbtn" id="msNextBtn">⏭</button>
            <input type="range" id="msVolRange" min="0.1" max="1" step="0.05" value="${volumeVal}" style="width:68px;accent-color:#e879f9" title="Volume">
          </div>
          <button type="button" class="ms-use-btn" id="msHeroUseBtn">✍️ ${hi ? "पोस्ट / रील में जोड़ें" : "Post with Track"}</button>
        </div>
      </section>

      <div class="ms-track-list">
        ${tracksHtml || `<div style="padding:22px;text-align:center;color:#6b21a8;font-size:.82rem;background:#fff;border-radius:16px">${hi ? "अभी कोई पसंदीदा धुन सेव नहीं है।" : "No favorite tracks yet. Tap 🤍 on any track!"}</div>`}
      </div>
    `;

    document.getElementById("msPlayPauseBtn")?.addEventListener("click", togglePlayCurrent);
    document.getElementById("msPrevBtn")?.addEventListener("click", () => stepTrack(-1));
    document.getElementById("msNextBtn")?.addEventListener("click", () => stepTrack(1));
    document.getElementById("msHeroUseBtn")?.addEventListener("click", () => useTrackInPostOrReel(curTrack));
    document.getElementById("msVolRange")?.addEventListener("input", e => {
      volumeVal = Number(e.target.value || 0.72);
      if (masterGain) masterGain.gain.value = volumeVal * 0.42;
      if (extAudioEl) extAudioEl.volume = volumeVal;
    });
    document.getElementById("msSleepBtn")?.addEventListener("click", () => {
      clearTimeout(sleepTimerId);
      sleepMins = sleepMins === 0 ? 15 : (sleepMins === 15 ? 30 : 0);
      if (sleepMins > 0) {
        sleepTimerId = setTimeout(() => { pausePlayback(); }, sleepMins * 60000);
        if (typeof showToast === "function") showToast(hi ? `⏱️ ${sleepMins} मिनट का स्लीप टाइमर सेट` : `⏱️ Music sleep timer set for ${sleepMins} mins`);
      }
      renderMusicStage();
    });

    stage.querySelectorAll("[data-mplay]").forEach(el => {
      el.addEventListener("click", () => {
        const tid = el.getAttribute("data-mplay");
        if (curTrack.id === tid && isPlaying) pausePlayback();
        else {
          const found = MUSIC_CATALOG.find(x => x.id === tid);
          if (found) startTrackPlayback(found, "");
        }
      });
    });

    stage.querySelectorAll("[data-mfav]").forEach(b => {
      b.addEventListener("click", e => {
        e.stopPropagation();
        const tid = b.getAttribute("data-mfav");
        const idx = favIds.indexOf(tid);
        if (idx >= 0) favIds.splice(idx, 1); else favIds.push(tid);
        try { localStorage.setItem(FAV_TRACKS_KEY, JSON.stringify(favIds)); } catch (err) {}
        renderMusicStage();
      });
    });

    stage.querySelectorAll("[data-muse]").forEach(b => {
      b.addEventListener("click", e => {
        e.stopPropagation();
        const found = MUSIC_CATALOG.find(x => x.id === b.getAttribute("data-muse"));
        if (found) useTrackInPostOrReel(found);
      });
    });

    startVisualizerLoop();
  }

  /* ---------------- Music Picker Modal for Community Composer ---------------- */
  function openMusicLibraryPicker(onSelect) {
    pickerCallback = onSelect;
    const hi = isHi();
    const listBox = document.getElementById("vsMpList");
    if (listBox) {
      listBox.innerHTML = MUSIC_CATALOG.map(t => {
        const tTitle = (hi && t.hiTitle) ? t.hiTitle : t.title;
        const playingThis = isPlaying && curTrack.id === t.id;
        return `
          <div class="ms-tcard ${playingThis ? "active" : ""}" style="padding:7px 9px">
            <button type="button" class="ms-tplay" style="width:33px;height:33px;background:${t.color}" data-mp-audition="${esc(t.id)}">${playingThis ? "⏸" : "▶"}</button>
            <div class="ms-tmeta" data-mp-select="${esc(t.id)}">
              <div class="ms-ttitle" style="font-size:.78rem">${t.icon} ${esc(tTitle)}</div>
              <div class="ms-tsub" style="font-size:.64rem">${esc(t.sub)}</div>
            </div>
            <button type="button" class="dbtn share" style="height:28px;padding:0 10px;font-size:.68rem;width:auto" data-mp-select="${esc(t.id)}">+ ${hi ? "जोड़ें" : "Attach"}</button>
          </div>`;
      }).join("");

      listBox.querySelectorAll("[data-mp-audition]").forEach(b => {
        b.addEventListener("click", e => {
          e.stopPropagation();
          const tid = b.getAttribute("data-mp-audition");
          if (isPlaying && curTrack.id === tid) pausePlayback();
          else {
            const trk = MUSIC_CATALOG.find(x => x.id === tid);
            if (trk) startTrackPlayback(trk, "");
          }
          openMusicLibraryPicker(onSelect);
        });
      });

      listBox.querySelectorAll("[data-mp-select]").forEach(b => {
        b.addEventListener("click", () => {
          const trk = MUSIC_CATALOG.find(x => x.id === b.getAttribute("data-mp-select"));
          pausePlayback();
          document.getElementById("vsMusicPickerSheet")?.classList.remove("open");
          if (trk && pickerCallback) {
            pickerCallback({ id: trk.id, title: hi && trk.hiTitle ? trk.hiTitle : trk.title, sub: trk.sub });
          }
        });
      });
    }
    document.getElementById("vsMusicPickerSheet")?.classList.add("open");
  }

  /* ---------------- 1-on-1 Individual Direct Message (DM) Engine ---------------- */
  function getMyIdentityOrPrompt() {
    if (!window.fpVadSambad) return null;
    const me = window.fpVadSambad.getProfile();
    if (!me || !me.name) {
      window.fpVadSambad.openIdentity();
      if (typeof showToast === "function") {
        showToast(isHi() ? "संदेश भेजने हेतु पहले अपना @username सेव करें" : "Claim your @username first to send 1-on-1 messages");
      }
      return null;
    }
    return me;
  }

  async function syncRemoteDmsQuiet() {
    if (!navigator.onLine || !window.fpVadSambad) return;
    const me = window.fpVadSambad.getProfile();
    if (!me || !me.uid) return;
    try {
      const res = await window.fpVadSambad.postGas({
        action: "vs_dm_list",
        uid: me.uid,
        handle: me.username || ""
      }, 12000);
      if (res && res.ok && Array.isArray(res.messages)) {
        const seen = new Set(dms.map(m => m.id));
        let added = false;
        res.messages.forEach(m => {
          if (m && m.id && !seen.has(m.id)) {
            dms.push(m);
            seen.add(m.id);
            added = true;
          }
        });
        if (added) {
          saveDmsLocal();
          if (document.getElementById("vsDmSheet")?.classList.contains("open") && activeChatPeer) {
            renderDmConversation();
          }
        }
      }
    } catch (e) {}
  }

  window.fpOpenDirectChatWith = function(peer) {
    if (!peer) return;
    const me = getMyIdentityOrPrompt();
    if (!me) return;
    activeChatPeer = peer;
    const hi = isHi();
    const pHandle = (window.fpVadSambad && window.fpVadSambad.normalizeHandle)
      ? window.fpVadSambad.normalizeHandle(peer.username, peer.name, peer.uid)
      : (peer.username || "peer");

    document.getElementById("dmPeerAv").src = peer.avatar || "./icon-192.png";
    document.getElementById("dmPeerName").textContent = peer.name || "Member";
    document.getElementById("dmPeerSub").textContent = `@${pHandle} • ${peer.location || "Online"}`;

    const phone = String(peer.whatsapp || "").replace(/\D+/g, "").slice(-10);
    const callBtn = document.getElementById("dmPeerCallBtn");
    const waBtn   = document.getElementById("dmPeerWaBtn");
    if (callBtn) {
      callBtn.style.display = phone.length === 10 ? "inline-flex" : "none";
      if (phone.length === 10) callBtn.href = `tel:+91${phone}`;
    }
    if (waBtn) {
      waBtn.style.display = phone.length === 10 ? "inline-flex" : "none";
      if (phone.length === 10) waBtn.href = `https://wa.me/91${phone}`;
    }

    const ice = hi
      ? ["👋 नमस्ते! आपकी पोस्ट बहुत उपयोगी लगी।", "🌾 क्या हम फ़सल अनुभव साझा कर सकते हैं?", "📞 कृपया संपर्क विवरण साझा करें।"]
      : ["👋 Hi! Loved your recent field insight.", "🌾 Can we exchange notes on this crop?", "🤝 Let's connect for regional collaboration."];
    const iceBox = document.getElementById("dmIcebreakers");
    if (iceBox) {
      iceBox.innerHTML = ice.map(txt => `<button type="button" class="vs-qreply-chip" data-dm-ice="${esc(txt)}">${esc(txt)}</button>`).join("");
      iceBox.querySelectorAll("[data-dm-ice]").forEach(b => {
        b.addEventListener("click", () => {
          document.getElementById("dmMsgInput").value = b.getAttribute("data-dm-ice");
          sendDirectMessageNow();
        });
      });
    }

    renderDmConversation();
    document.getElementById("vsDmSheet")?.classList.add("open");
    syncRemoteDmsQuiet();
    setTimeout(() => document.getElementById("dmMsgInput")?.focus(), 100);
  };

  function renderDmConversation() {
    const box = document.getElementById("dmThreadBox");
    if (!box || !activeChatPeer) return;
    const me = (window.fpVadSambad && window.fpVadSambad.getProfile()) || { uid: "me", username: "you" };
    const pUid = activeChatPeer.uid;
    const pHnd = String(activeChatPeer.username || "").toLowerCase();

    const thread = dms.filter(m => {
      if (m.id === "dm_welcome_1" && pUid === "vsu_expert_arvind") return true;
      const betweenUids = (m.fromUid === me.uid && m.toUid === pUid) || (m.fromUid === pUid && m.toUid === me.uid);
      const betweenHnds = pHnd && ((String(m.fromHandle).toLowerCase() === pHnd && m.toUid === me.uid) || (m.fromUid === me.uid && String(m.toHandle).toLowerCase() === pHnd));
      return betweenUids || betweenHnds;
    });

    if (!thread.length) {
      box.innerHTML = `<div style="margin:auto;text-align:center;color:#64748b;font-size:.77rem;padding:18px">
        ✉️ ${isHi() ? `${esc(activeChatPeer.name)} के साथ सीधा 1-on-1 संवाद शुरू करें` : `Start a 1-on-1 direct conversation with ${esc(activeChatPeer.name)}`}
      </div>`;
      return;
    }

    box.innerHTML = thread.map(m => {
      const mine = m.fromUid === me.uid;
      return `
        <div class="dm-bubble ${mine ? "mine" : "theirs"}">
          <div>${esc(m.text)}</div>
          <div class="dm-bmeta"><span>${esc(String(m.createdAt || "").slice(11, 16) || "Now")}</span>${mine ? "<span>✓</span>" : ""}</div>
        </div>`;
    }).join("");
    box.scrollTop = box.scrollHeight;
  }

  function sendDirectMessageNow() {
    if (!activeChatPeer || !window.fpVadSambad) return;
    const me = getMyIdentityOrPrompt();
    if (!me) return;
    const inp = document.getElementById("dmMsgInput");
    const txt = (inp?.value || "").trim();
    if (!txt) return;

    const myH = window.fpVadSambad.normalizeHandle(me.username, me.name, me.uid);
    const toH = window.fpVadSambad.normalizeHandle(activeChatPeer.username, activeChatPeer.name, activeChatPeer.uid);
    const msgObj = {
      id: "dm_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      createdAt: new Date().toISOString().slice(0, 19).replace("T", " "),
      fromUid: me.uid,
      fromHandle: myH,
      fromName: me.name,
      fromAvatar: String(me.avatar || "").startsWith("data:image/svg") ? "" : String(me.avatar || "").slice(0, 14000),
      toUid: activeChatPeer.uid,
      toHandle: toH,
      toName: activeChatPeer.name,
      text: txt,
      trackId: ""
    };

    dms.push(msgObj);
    saveDmsLocal();
    inp.value = "";
    renderDmConversation();

    /* Persist quietly to Google Sheets VS_Messages without blocking UI */
    window.fpVadSambad.postGas({
      action: "vs_dm_send",
      id: msgObj.id,
      fromUid: msgObj.fromUid, fromHandle: msgObj.fromHandle, fromName: msgObj.fromName, fromAvatar: msgObj.fromAvatar,
      toUid: msgObj.toUid, toHandle: msgObj.toHandle, toName: msgObj.toName,
      text: msgObj.text
    }, 15000);
  }

  window.fpRenderInlineInbox = function(stage, hi) {
    const peers = (window.fpVadSambad && window.fpVadSambad.getPeers) ? window.fpVadSambad.getPeers() : [];
    const me = (window.fpVadSambad && window.fpVadSambad.getProfile()) || null;
    const myUid = (me && me.uid) || "me";

    /* Group latest message per peer + list active peers ready for 1-tap contact */
    const otherPeers = peers.filter(p => !me || p.uid !== me.uid);
    const rowsHtml = otherPeers.map(p => {
      const h = window.fpVadSambad.normalizeHandle(p.username, p.name, p.uid);
      const lastMsg = dms.slice().reverse().find(m =>
        (m.fromUid === p.uid && (m.toUid === myUid || m.toUid === "me")) ||
        (m.fromUid === myUid && m.toUid === p.uid)
      );
      const preview = lastMsg ? lastMsg.text : (hi ? "सीधा संदेश भेजने या संपर्क करने हेतु टैप करें" : "Tap to message 1-on-1 or view direct contact");
      return `
        <div class="dm-inbox-row" data-open-dm="${esc(p.uid)}">
          <img src="${esc(p.avatar || "./icon-192.png")}" alt="" style="width:44px;height:44px;border-radius:50%;object-fit:cover;border:2px solid #3b82f6;flex-shrink:0">
          <div style="min-width:0;flex:1">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
              <strong style="font-size:.84rem;color:#0f172a">${esc(p.name)} <span style="color:#2563eb;font-size:.7rem">@${esc(h)}</span></strong>
              <span style="font-size:.63rem;color:#64748b">${lastMsg ? esc(String(lastMsg.createdAt).slice(11, 16)) : "🟢"}</span>
            </div>
            <div style="font-size:.73rem;color:#475569;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px">${esc(preview)}</div>
          </div>
          <button type="button" class="dbtn share" style="height:30px;padding:0 10px;font-size:.69rem;width:auto">✉️ ${hi ? "चैट" : "Chat"}</button>
        </div>`;
    }).join("");

    stage.innerHTML = `
      <div class="vs-feed-col">
        <div class="vs-live-pulse-bar">
          <div class="vs-pulse-left">
            <span>✉️</span>
            <span class="vs-pulse-txt">${hi ? "1-on-1 निजी संदेश व व्यक्तिगत संपर्क (Direct Inbox)" : "1-on-1 Direct Messages & Individual Contacts"}</span>
          </div>
          <button type="button" class="vs-pulse-btn" id="dmRefreshInboxBtn">↻ ${hi ? "सिंक" : "Sync"}</button>
        </div>
        <div style="display:flex;flex-direction:column;gap:7px">${rowsHtml}</div>
      </div>
    `;

    document.getElementById("dmRefreshInboxBtn")?.addEventListener("click", async () => {
      await syncRemoteDmsQuiet();
      window.fpRenderInlineInbox(stage, hi);
      if (typeof showToast === "function") showToast(hi ? "✓ इनबॉक्स अपडेट हो गया" : "✓ Inbox synced");
    });
    stage.querySelectorAll("[data-open-dm]").forEach(row => {
      row.addEventListener("click", () => {
        const peer = peers.find(x => x.uid === row.getAttribute("data-open-dm"));
        if (peer) window.fpOpenDirectChatWith(peer);
      });
    });
  };

  window.fpOpenDmInbox = function() {
    if (window.fpVadSambad && typeof window.fpVadSambad.openFilter === "function") {
      window.fpVadSambad.openFilter("inbox");
      syncRemoteDmsQuiet();
    }
  };

  window.fpMusicStudio = {
    open: () => activateMusicVertical(true),
    hideForOtherTab: hideMusicVertical,
    openPicker: openMusicLibraryPicker,
    catalog: MUSIC_CATALOG,
    isPlayingTrack: (tid, pid) => Boolean(isPlaying && curTrack && curTrack.id === tid && (!pid || !activePostContextId || activePostContextId === pid)),
    toggleTrackFromPost: (trackObj, postId) => {
      if (isPlaying && curTrack && curTrack.id === trackObj.id && activePostContextId === postId) {
        pausePlayback();
      } else {
        startTrackPlayback(trackObj, postId);
      }
    }
  };

  function bootMusicAndDm() {
    loadMusicAndDmStorage();
    setTimeout(() => {
      mountMusicAndDmDOM();
      syncMusicTabLabels();
      if ((location.hash || "").includes("tab=music")) {
        activateMusicVertical(false);
      }
      syncRemoteDmsQuiet();
    }, 90);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bootMusicAndDm);
  else bootMusicAndDm();
})();
