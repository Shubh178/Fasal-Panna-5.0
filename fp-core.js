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
    const cardIdx = (activeCropObj.cards || []).findIndex(c => c.id === tr.alertCardId);
    const jumpSlide = cardIdx >= 0 ? cardIdx + 1 : 1;
    const liveRhHit   = Number(cur.rh) >= Number(tr.rhMin);
    const liveTempHit = Number(cur.tempC) >= Number(tr.tempMin) && Number(cur.tempC) <= Number(tr.tempMax);

    if(liveRhHit && liveTempHit){
      alerts.push({
        severity: "warn",
        chipEn: `🍄 ${activeCropObj.name.en.toUpperCase()} LIVE RISK`,
        chipHi: `🍄 ${activeCropObj.name.hi} सक्रिय रोग अलर्ट`,
        titleEn: `${activeCropObj.name.en}: Live Weather Matches Outbreak Threshold`,
        titleHi: `${activeCropObj.name.hi}: वर्तमान नमी-तापमान रोग सीमा के अनुकूल`,
        descEn: `${tr.msg.en} (Live: ${cur.tempC}°C, RH ${cur.rh}% — threshold: ${tr.tempMin}–${tr.tempMax}°C & ≥${tr.rhMin}% RH).`,
        descHi: `${tr.msg.hi} (वर्तमान: ${cur.tempC}°C, नमी ${cur.rh}% — सीमा: ${tr.tempMin}–${tr.tempMax}°C व ≥${tr.rhMin}% नमी)।`,
        jumpCropId: activeCropObj.id,
        jumpSlideIdx: jumpSlide
      });
    } else {
      const fcDay = (wxState.days7 || []).slice(1).find(d =>
        (d.wmo === 45 || d.wmo === 48 || (d.rainProb >= 65 && d.rainMm >= 2.5)) &&
        d.maxC >= tr.tempMin && d.minC <= tr.tempMax
      );
      if(fcDay){
        alerts.push({
          severity: "normal",
          chipEn: `🔭 7-DAY WATCH (${fcDay.dayEn.toUpperCase()})`,
          chipHi: `🔭 आगामी निगरानी (${fcDay.dayHi})`,
          titleEn: `${activeCropObj.name.en}: No Active Trigger Today — Watch ${fcDay.dayEn}`,
          titleHi: `${activeCropObj.name.hi}: आज जोखिम नहीं — ${fcDay.dayHi} को निगरानी रखें`,
          descEn: `Live air (${cur.tempC}°C, ${cur.rh}% RH) is below the ≥${tr.rhMin}% RH trigger, but ${fcDay.dayEn} forecasts fog/rain (${fcDay.rainProb}%). Scout after moisture clears.`,
          descHi: `अभी नमी (${cur.rh}%) रोग सीमा (${tr.rhMin}%) से कम है, पर ${fcDay.dayHi} को कोहरा/बारिश (${fcDay.rainProb}%) संभावित है।`,
          jumpCropId: activeCropObj.id,
          jumpSlideIdx: jumpSlide
        });
      }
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

/* =======================================================================
   FASAL PANNA v65.34 — 40-CROP NUTRITIONAL DEFICIENCY & FCO FOLIAR LIBRARY
   - Priority crop-specific + category-smart FCO foliar & basal prescriptions
   - Includes Leaf-Age Zone, 10-Second Field Test, Look-Alike & Tank Mix Guard
   ======================================================================= */
const CROP_DEFICIENCY_DECKS = {
  wheat: [
    {
      id: "wheat_zn_def", kind: "deficiency", disorderKey: "zinc_def", leafZone: "mid", stg: "20–45 DAS", organ: "leaf",
      organLbl: { en: "Middle Mature Leaves", hi: "बीच की पत्तियां" }, phi: "0d (FCO)",
      t: { en: "Zinc Deficiency (Mid-Leaf Khaira Blotch & Kinking)", hi: "जिंक की कमी (मध्य पत्ती पीली धारी व कत्थई धब्बे)" },
      sym: { en: "Pale yellow-white muddy stripes along middle leaves (20–35 DAS) turning rusty-brown & kinking mid-blade; stunted tillering.", hi: "20–35 दिन पर बीच की पत्तियों में मुख्य नस के पास पीली-सफेद धारी व कत्थई धब्बे पड़कर पत्ती बीच से मुड़ती है और कल्ले घटते हैं।" },
      ipm: { en: "10s Check: Rub blotch with thumb—zero orange spore dust (rules out Yellow Rust). Apply 10 kg ZnSO4 21%/ac basal at next sowing.", hi: "10s जांच: अंगूठे से रगड़ने पर कोई पीला पाउडर नहीं लगता (पीले रतुआ से अलग)। अगली बुवाई पर 10 किग्रा जिंक सल्फेट/एकड़ मिट्टी में दें।" },
      look: { en: "Not Yellow Rust (rust leaves yellow-orange spore powder on fingers).", hi: "पीला रतुआ नहीं (रतुआ में अंगुली पर पीला-नारंगी पाउडर लगता है)।" },
      tankGuard: { en: "Never mix raw Zinc Sulphate with DAP / Phosphates. Use Chelated Zn-EDTA or neutralise ZnSO4 with half-dose slaked lime.", hi: "साधारण जिंक सल्फेट को DAP/फॉस्फेट खाद में न मिलाएं। चिलेटेड जिंक (Zn-EDTA) या बुझे चूने के निथरे पानी का प्रयोग करें।" },
      meds: [
        { tech: "Chelated Zinc (Zn-EDTA 12%)", grp: "FCO Chelated Foliar", appMode: "foliar", acre: 200, unit: "g", water: 200, brands: ["Chelamin (Aries)", "Librel Zn (BASF)", "IFFCO Zn-EDTA 12%"] },
        { tech: "Zinc Sulphate 21% + 500g Slaked Lime + 2kg Urea", grp: "FCO Neutralised Spray", appMode: "foliar", acre: 1000, unit: "g", water: 200, brands: ["IFFCO ZnSO4 21%", "Chambal Zinc", "Coromandel Zinc"] }
      ]
    }
  ],
  mustard: [
    {
      id: "mustard_sulphur_def", kind: "deficiency", disorderKey: "sulphur_iron_chlorosis", leafZone: "top", stg: "25–55 DAS", organ: "leaf",
      organLbl: { en: "Young Upper Leaves", hi: "ऊपरी नई पत्तियां" }, phi: "0d (FCO)",
      t: { en: "Sulphur Deficiency (Top-Leaf Yellow Cupping)", hi: "सल्फर की कमी (ऊपरी नई पत्तियों का पीलापन)" },
      sym: { en: "Young upper leaves turn pale lemon-yellow with upward spoon-cupping while old lower leaves stay green; reduces seed oil content.", hi: "ऊपरी नई पत्तियां पीली पड़कर कटोरी जैसी ऊपर मुड़ती हैं जबकि निचली पुरानी पत्तियां हरी रहती हैं; तेल प्रतिशत घटता है।" },
      ipm: { en: "10s Check: Sulphur yellows TOP young leaves first; Nitrogen yellows OLD bottom leaves first. Prefer SSP or Bentonite Sulphur basal.", hi: "10s जांच: सल्फर कमी ऊपर की नई पत्तियों पर दिखती है, जबकि नाइट्रोजन कमी नीचे की पुरानी पत्तियों पर।" },
      look: { en: "Not Aphid yellowing (no sticky honeydew or aphid clusters on shoots).", hi: "माहू नुकसान नहीं (टहनी पर चिपचिपापन या माहू कीट नहीं होते)।" },
      tankGuard: { en: "Spray Water-Soluble Sulphur in cool afternoon hours (<34°C) to avoid leaf scorch.", hi: "34°C से कम तापमान में शाम के समय ही घुलनशील सल्फर का स्प्रे करें।" },
      meds: [
        { tech: "Water-Soluble Sulphur 80% WDG", grp: "FCO Foliar Sulphur", appMode: "foliar", acre: 600, unit: "g", water: 200, brands: ["Cosavet (Sulphur Mills)", "Thiovit Jet (Syngenta)", "Kumulus (BASF)"] },
        { tech: "Bentonite Sulphur 90% (Root-Zone Before Irrigation)", grp: "FCO Soil Sulphur", appMode: "basal_soil", acre: 10, unit: "kg", water: 0, brands: ["IFFCO Bentonite S", "Mahadhan Bensulf", "Coromandel Gromor S"] }
      ]
    },
    {
      id: "mustard_boron_def", kind: "deficiency", disorderKey: "boron_def", leafZone: "pod", stg: "40–70 DAS", organ: "pod",
      organLbl: { en: "Stem Core & Siliqua Pods", hi: "तना व फलियां" }, phi: "0d (FCO)",
      t: { en: "Boron Deficiency (Hollow Stem & Semi-Empty Pods)", hi: "बोरॉन की कमी (खोखला तना व फलियों में कम दाने)" },
      sym: { en: "Cracked hollow inner stem pith, brittle crinkled terminal buds, flower abortion, and deformed siliqua pods with missing seeds.", hi: "तने के अंदर खोखलापन, ऊपरी कलियां भुरभुरी होना, फूल झड़ना और फलियों में दाने अधूरे भरना।" },
      ipm: { en: "10s Check: Split stem lengthwise—clean hollow pith without white cottony fungal growth or black sclerotia (rules out Sclerotinia Stem Rot).", hi: "10s जांच: तना चीरने पर साफ खोखली जगह दिखे और सफेद रुई जैसी फफूंद या काले दाने न हों तो यह बोरॉन कमी है (तना गलन नहीं)।" },
      look: { en: "Not Sclerotinia Stem Rot (stem rot has white cottony mycelium & hard black sclerotia inside stem).", hi: "स्क्लेरोटिनिया तना गलन नहीं (उसमें सफेद फफूंद व काले दाने होते हैं)।" },
      tankGuard: { en: "Dissolve Boron 20% completely in clean water before adding to tank; apply once at pre-bloom.", hi: "कली निकलते समय (फूल से पूर्व) बोरॉन 20% को साफ पानी में पूरी तरह घोलकर स्प्रे करें।" },
      meds: [
        { tech: "Boron 20% (Disodium Octaborate Tetrahydrate)", grp: "FCO Foliar Boron", appMode: "foliar", acre: 250, unit: "g", water: 200, brands: ["Solubor (Borax)", "Boromin (Aries)", "IFFCO Boron 20%"] },
        { tech: "Borax 10.5% (Basal Soil Broadcast)", grp: "FCO Soil Boron", appMode: "basal_soil", acre: 4, unit: "kg", water: 0, brands: ["Aries Borax", "Multiplex Boron", "IFFCO Boron"] }
      ]
    }
  ],
  gram: [
    {
      id: "gram_fe_def", kind: "deficiency", disorderKey: "sulphur_iron_chlorosis", leafZone: "top", stg: "25–55 DAS", organ: "leaf",
      organLbl: { en: "Newest Top Leaflets", hi: "सबसे ऊपरी नई पत्तियां" }, phi: "0d (FCO)",
      t: { en: "Iron Chlorosis (Lemon-Yellow Top Leaflets After Irrigation)", hi: "आयरन (लोहा) कमी — सिंचाई बाद ऊपरी पीलापन" },
      sym: { en: "Newest terminal leaflets turn bright lemon-yellow to papery white in calcareous/alkaline plots after irrigation while lower leaves stay green.", hi: "सिंचाई या मावठ के बाद चूना-युक्त मिट्टी में सबसे ऊपर की नई पत्तियां नींबू जैसी पीली-सफेद पड़ती हैं जबकि निचली पत्तियां हरी रहती हैं।" },
      ipm: { en: "10s Check: Uproot & split collar—root is firm white inside (rules out Fusarium Wilt where whole plant droops with brown vascular ring).", hi: "10s जांच: जड़ व तना चीरने पर अंदर से सफेद व स्वस्थ मिलता है (उकठा रोग में भूरी धारी दिखती है और पूरा पौधा सूखता है)।" },
      look: { en: "Not Fusarium Wilt (wilt dries whole plant with dark brown internal root ring).", hi: "उकठा रोग नहीं (उकठा में पूरा पौधा मुरझाता है व जड़ अंदर से काली पड़ती है)।" },
      tankGuard: { en: "Add 1 g/L Citric Acid when spraying Ferrous Sulphate so iron stays soluble and absorbs rapidly.", hi: "फेरस सल्फेट घोल में 1 ग्राम/लीटर नींबू सत्व (सिट्रिक एसिड) अवश्य मिलाएं।" },
      meds: [
        { tech: "Chelated Iron (Fe-EDTA 12%)", grp: "FCO Chelated Iron", appMode: "foliar", acre: 200, unit: "g", water: 200, brands: ["Ferromin (Aries)", "Librel Fe (BASF)", "Multiplex Fe-EDTA"] },
        { tech: "Ferrous Sulphate 19% + 200g Citric Acid", grp: "FCO Foliar Rescue", appMode: "foliar", acre: 1000, unit: "g", water: 200, brands: ["IFFCO FeSO4 19%", "Aries Ferrous", "Tata Ferrous"] }
      ]
    },
    {
      id: "gram_boron_drop", kind: "deficiency", disorderKey: "boron_def", leafZone: "pod", stg: "45–70 DAS", organ: "pod",
      organLbl: { en: "Flowers & Young Pods", hi: "फूल व नई फलियां" }, phi: "0d (FCO)",
      t: { en: "Boron Deficiency (Flower Abortion & Empty Pods)", hi: "बोरॉन की कमी (फूल झड़ना व खाली घेंटी)" },
      sym: { en: "Flowers drop prematurely without forming pods or form empty pods despite healthy green canopy and zero caterpillar holes.", hi: "स्वस्थ हरी फसल होने और सुंडी न होने के बावजूद फूल झड़ना या फलियों में दाना न बनना।" },
      ipm: { en: "10s Check: Inspect dropped flowers—no round Pod Borer chewing marks or webbing.", hi: "10s जांच: झड़े फूलों व फलियों में सुंडी का छेद न हो तो यह बोरॉन परागण कमी है।" },
      look: { en: "Not Gram Pod Borer (borer leaves clean circular holes in green pods).", hi: "चने की फली छेदक सुंडी नहीं (सुंडी फली में गोल छेद करती है)।" },
      tankGuard: { en: "Spray once at pre-flowering / bud initiation in evening hours.", hi: "कली बनते समय (फूल से ठीक पहले) शाम को स्प्रे करें।" },
      meds: [
        { tech: "Boron 20% (Solubor) + NPK 00:52:34 (1kg)", grp: "FCO Bloom & Pod Set", appMode: "foliar", acre: 250, unit: "g", water: 200, brands: ["Solubor 20%", "IFFCO Boron 20%", "IFFCO 00:52:34"] }
      ]
    }
  ],
  masoor: [
    {
      id: "masoor_p_def", kind: "deficiency", disorderKey: "phosphorus_def", leafZone: "old", stg: "20–50 DAS", organ: "leaf",
      organLbl: { en: "Older Lower Leaflets", hi: "निचली पुरानी पत्तियां" }, phi: "0d (FCO)",
      t: { en: "Phosphorus Deficiency (Cold-Spell Lower-Leaf Purpling)", hi: "फॉस्फोरस कमी (पुरानी निचली पत्तियों पर बैंगनीपन)" },
      sym: { en: "Stunted thin branching with dull dark-green to reddish-purple tint on older lower leaflets during cold winter spells.", hi: "ठंड के दौरान पुरानी निचली पत्तियों पर गहरा हरा-बैंगनी रंग आना और जड़ों व शाखाओं का विकास रुकना।" },
      ipm: { en: "10s Check: Underside of purplish leaves is smooth with zero raised rust pustules.", hi: "10s जांच: बैंगनी पत्ती के नीचे रतुआ के कोई उभरे भूरे दाने नहीं होते।" },
      look: { en: "Not Lentil Rust (rust forms raised reddish-brown spore pustules that rub off).", hi: "मसूर रतुआ नहीं (रतुआ में उभरे पाउडर वाले फफोले होते हैं)।" },
      tankGuard: { en: "Keep water-soluble phosphate sprays separate from Calcium Nitrate or raw Zinc Sulphate.", hi: "फॉस्फेट स्प्रे को कैल्शियम नाइट्रेट या साधारण जिंक सल्फेट में न मिलाएं।" },
      meds: [
        { tech: "Water-Soluble NPK 12:61:00 (MAP)", grp: "FCO Foliar Phosphorus", appMode: "foliar", acre: 1000, unit: "g", water: 200, brands: ["IFFCO 12:61:00", "Mahafeed MAP", "Coromandel Gromor"] },
        { tech: "Water-Soluble NPK 00:52:34 (MKP)", grp: "FCO Pre-Bloom P+K", appMode: "foliar", acre: 1000, unit: "g", water: 200, brands: ["IFFCO 00:52:34", "Haifa MKP"] }
      ]
    },
    {
      id: "masoor_zn_def", kind: "deficiency", disorderKey: "zinc_def", leafZone: "mid", stg: "25–55 DAS", organ: "leaf",
      organLbl: { en: "Middle Leaflets", hi: "मध्य पत्तियां" }, phi: "0d (FCO)",
      t: { en: "Zinc Deficiency (Mid-Canopy Yellowing & Small Leaflets)", hi: "जिंक की कमी (मध्य पत्तियों का पीलापन व छोटा आकार)" },
      sym: { en: "Middle leaflets turn pale yellow-bronze with shortened internodes and delayed flowering in light/alkaline soils.", hi: "हल्की व क्षारीय मिट्टी में मध्य पत्तियां पीली-तांबे जैसी छोटी रह जाती हैं।" },
      ipm: { en: "10s Check: Roots remain firm white (unlike Wilt where whole plant dries from top to bottom).", hi: "10s जांच: पौधे की जड़ सफेद व मजबूत रहती है (उकठा में पूरा पौधा सूखता है)।" },
      look: { en: "Not Fusarium Wilt (wilt causes sudden whole-shoot drooping).", hi: "उकठा रोग नहीं।" },
      tankGuard: { en: "Use Chelated Zn-EDTA 12% for clean foliar absorption.", hi: "चिलेटेड जिंक (Zn-EDTA 12%) का प्रयोग करें।" },
      meds: [
        { tech: "Chelated Zinc (Zn-EDTA 12%)", grp: "FCO Chelated Foliar", appMode: "foliar", acre: 160, unit: "g", water: 180, brands: ["Chelamin (Aries)", "IFFCO Zn-EDTA", "Librel Zn"] }
      ]
    }
  ],
  paddy: [
    {
      id: "paddy_khaira_zn", kind: "deficiency", disorderKey: "zinc_def", leafZone: "mid", stg: "15–42 DAT", organ: "leaf",
      organLbl: { en: "Mid-Canopy Leaves", hi: "मध्य पत्तियां (खैरा)" }, phi: "0d (FCO)",
      t: { en: "Zinc Deficiency — Paddy Khaira Disease", hi: "धान का खैरा रोग (जिंक की कमी)" },
      sym: { en: "2–3 weeks after transplanting, midrib base turns pale yellow followed by dusty reddish-brown rusty blotches on middle leaves & stunted tillers.", hi: "रोपाई के 2–3 सप्ताह बाद बीच की पत्तियों का आधार पीला पड़कर कत्थई-लाल (जंग जैसे) धब्बों में बदलता है और कल्ले रुक जाते हैं।" },
      ipm: { en: "10s Check: Diffuse rusty blotches lack grey eye-shaped centres (rules out Leaf Blast). Drain standing water for 2 days before foliar spray.", hi: "10s जांच: खैरा के धब्बों में आंख जैसा राख-रंग का केंद्र नहीं होता (ब्लास्ट रोग से अलग)। स्प्रे से पूर्व 2 दिन खेत का पानी सुखाएं।" },
      look: { en: "Not Leaf Blast (Blast forms spindle eye-shaped lesions with grey-white centre).", hi: "पत्ती ब्लास्ट नहीं (ब्लास्ट में आंख के आकार के बीच से सफेद धब्बे बनते हैं)।" },
      tankGuard: { en: "Never mix ZnSO4 with Phosphates; strain slaked-lime water through cloth before mixing.", hi: "जिंक सल्फेट को फॉस्फेट खाद में न मिलाएं; बुझे चूने का निथरा पानी कपड़े से छानकर मिलाएं।" },
      meds: [
        { tech: "Chelated Zinc (Zn-EDTA 12%)", grp: "FCO Chelated Foliar", appMode: "foliar", acre: 200, unit: "g", water: 200, brands: ["Chelamin (Aries)", "Librel Zn (BASF)", "IFFCO Zn-EDTA"] },
        { tech: "Zinc Sulphate 21% + 500g Slaked Lime + 2kg Urea", grp: "FCO Khaira Rescue", appMode: "foliar", acre: 1000, unit: "g", water: 200, brands: ["IFFCO ZnSO4 21%", "Tata Zinc", "Coromandel Zinc"] }
      ]
    }
  ],
  cotton: [
    {
      id: "cotton_mg_redleaf", kind: "deficiency", disorderKey: "magnesium_def", leafZone: "old", stg: "60–115 DAS", organ: "leaf",
      organLbl: { en: "Older Canopy Leaves", hi: "पुरानी पत्तियां (लाल्या)" }, phi: "0d (FCO)",
      t: { en: "Magnesium Deficiency — Red-Leaf (Lalya) Syndrome", hi: "मैग्नीशियम कमी — लाल पत्ती (लाल्या) विकार" },
      sym: { en: "During heavy boll filling, older lower/middle leaves turn purplish-red between major veins while veins stay distinctly green.", hi: "टिंडे भरते समय पुरानी पत्तियां नसों के बीच से बैंगनी-लाल पड़ती हैं जबकि मुख्य नसें साफ हरी रहती हैं (लाल्या)।" },
      ipm: { en: "10s Check: Veins remain crisp green & leaf underside has zero green jassid nymphs or downward edge curl (rules out Jassid Hopperburn).", hi: "10s जांच: मुख्य नसें हरी रहती हैं और पत्ती के नीचे हरा तेला कीट या किनारा मरोड़ नहीं होता (तेला हॉपर-बर्न से अलग)।" },
      look: { en: "Not Jassid Hopperburn (Jassids curl margins downward with live green nymphs underneath).", hi: "हरा तेला (हॉपर-बर्न) नहीं (तेला में किनारे नीचे मुड़कर जलते हैं व नीचे हरे कीट दिखते हैं)।" },
      tankGuard: { en: "MgSO4 mixes safely with 13:0:45 (KNO3); never mix MgSO4 with Calcium Nitrate.", hi: "मैग्नीशियम सल्फेट व 13:0:45 एक साथ सुरक्षित हैं; इसमें कैल्शियम नाइट्रेट कभी न मिलाएं।" },
      meds: [
        { tech: "Magnesium Sulphate (MgSO4 9.6% Mg) + 1.5kg NPK 13:0:45", grp: "FCO Foliar Lalya Fix", appMode: "foliar", acre: 2000, unit: "g", water: 200, brands: ["IFFCO MgSO4", "Aries Magmix", "Mahafeed 13:0:45"] },
        { tech: "Magnesium Sulphate (Root-Zone Soil Placement)", grp: "FCO Soil Magnesium", appMode: "basal_soil", acre: 10, unit: "kg", water: 0, brands: ["IFFCO MgSO4", "Coromandel MgSO4", "Multiplex Mg"] }
      ]
    },
    {
      id: "cotton_boron_squares", kind: "deficiency", disorderKey: "boron_def", leafZone: "pod", stg: "45–90 DAS", organ: "pod",
      organLbl: { en: "Floral Squares & Young Bolls", hi: "पुड़िया (स्क्वेयर) व टिंडे" }, phi: "0d (FCO)",
      t: { en: "Boron Deficiency (Square Shedding & Deformed Bolls)", hi: "बोरॉन की कमी (पुड़िया झड़ना व विकृत टिंडे)" },
      sym: { en: "Floral squares turn yellow and shed without pin-hole borer entry; young bolls develop dark internal rings at petiole base and open poorly.", hi: "बिना सुंडी के छेद के पुड़िया पीली पड़कर झड़ती हैं और छोटे टिंडे टेढ़े रहकर पूरे नहीं खुलते।" },
      ipm: { en: "10s Check: Open dropped square—zero Pink/American Bollworm larva or frass pellets inside.", hi: "10s जांच: झड़ी पुड़िया खोलकर देखें—अंदर कोई सुंडी या बीट न हो तो यह बोरॉन व नमी तनाव है।" },
      look: { en: "Not Bollworm Shedding (bollworm squares have a clear circular pin-hole & frass).", hi: "सुंडी से पुड़िया झड़ना नहीं (सुंडी में गोल छेद व बीट मिलती है)।" },
      tankGuard: { en: "Dissolve Boron 20% in clean water; spray at square initiation and repeat 20 days later.", hi: "पुड़िया बनते समय बोरॉन 20% को साफ पानी में घोलकर छिड़काव करें।" },
      meds: [
        { tech: "Boron 20% (Disodium Octaborate Tetrahydrate)", grp: "FCO Square Retention", appMode: "foliar", acre: 250, unit: "g", water: 200, brands: ["Solubor 20%", "IFFCO Boron 20%", "Boromin (Aries)"] }
      ]
    }
  ],
  maize: [
    {
      id: "maize_zn_whitebud", kind: "deficiency", disorderKey: "zinc_def", leafZone: "top", stg: "15–40 DAS", organ: "whorl",
      organLbl: { en: "Emerging Whorl Leaves", hi: "नया पोंगा व पत्तियां" }, phi: "0d (FCO)",
      t: { en: "Zinc Deficiency ('White-Bud' Broad Midrib Bands)", hi: "जिंक की कमी ('सफेद पोंगा' चौड़ी पीली पट्टी)" },
      sym: { en: "Broad whitish-yellow bands on both sides of the midrib from leaf base while midrib & outer margins stay green; shortened internodes.", hi: "नई पत्तियों के आधार से मुख्य नस के दोनों ओर चौड़ी सफेद-पीली पट्टी बनना जबकि मुख्य नस व बाहरी किनारे हरे रहना।" },
      ipm: { en: "10s Check: Open whorl—zero moist sawdust frass or chewed shot-holes (rules out Fall Armyworm).", hi: "10s जांच: पोंगे के अंदर बुरादे जैसी बीट या कटे छेद नहीं होते (फॉल आर्मीवर्म से अलग)।" },
      look: { en: "Not Downy Mildew (mildew produces white downy growth under leaves in morning dew).", hi: "डाउनी मिल्ड्यू नहीं (उसमें सुबह पत्ती के नीचे सफेद फफूंद दिखती है)।" },
      tankGuard: { en: "Use Chelated Zn-EDTA when combining with NPK 19:19:19; do not mix raw ZnSO4 with 12:61:00.", hi: "19:19:19 के साथ चिलेटेड जिंक (Zn-EDTA) ही मिलाएं; साधारण जिंक सल्फेट को 12:61:00 में न मिलाएं।" },
      meds: [
        { tech: "Chelated Zinc (Zn-EDTA 12%)", grp: "FCO Chelated Foliar", appMode: "foliar", acre: 200, unit: "g", water: 200, brands: ["Chelamin (Aries)", "Librel Zn (BASF)", "IFFCO Zn-EDTA"] },
        { tech: "Zinc Sulphate 21% + 500g Slaked Lime", grp: "FCO Neutralised Spray", appMode: "foliar", acre: 1000, unit: "g", water: 200, brands: ["IFFCO ZnSO4 21%", "Tata Zinc", "Chambal Zinc"] }
      ]
    },
    {
      id: "maize_p_purple", kind: "deficiency", disorderKey: "phosphorus_def", leafZone: "old", stg: "12–35 DAS", organ: "leaf",
      organLbl: { en: "Older Lower Leaf Margins", hi: "निचली पुरानी पत्तियां" }, phi: "0d (FCO)",
      t: { en: "Phosphorus Deficiency (Reddish-Purple Lower Leaf Edges)", hi: "फॉस्फोरस कमी (निचली पत्तियों के किनारे बैंगनी पड़ना)" },
      sym: { en: "Older lower leaves develop distinct reddish-purple margins progressing from leaf tip toward base in cool or compact soils while top whorl stays green.", hi: "शुरुआती अवस्था में निचली पुरानी पत्तियों के किनारे बैंगनी-लाल पड़ते हैं जबकि नया पोंगा हरा रहता है।" },
      ipm: { en: "10s Check: Purpling is symmetrical on older leaves with healthy white roots (no stem borer pin-holes).", hi: "10s जांच: बैंगनीपन केवल निचली पत्तियों के किनारों पर समान रूप से दिखता है।" },
      look: { en: "Not Magnesium Deficiency (Mg causes beaded yellow-red streaks between veins, not solid purple edges).", hi: "मैग्नीशियम कमी नहीं (उसमें नसों के बीच धारीदार लालिमा दिखती है)।" },
      tankGuard: { en: "Spray 12:61:00 alone or with Chelated EDTA micronutrients.", hi: "12:61:00 को कैल्शियम नाइट्रेट के साथ न मिलाएं।" },
      meds: [
        { tech: "Water-Soluble NPK 12:61:00 (MAP)", grp: "FCO Foliar Phosphorus", appMode: "foliar", acre: 1000, unit: "g", water: 200, brands: ["IFFCO 12:61:00", "Mahafeed MAP", "Coromandel Gromor"] }
      ]
    }
  ],
  soybean: [
    {
      id: "soybean_fe_chlorosis", kind: "deficiency", disorderKey: "sulphur_iron_chlorosis", leafZone: "top", stg: "20–50 DAS", organ: "leaf",
      organLbl: { en: "Young Trifoliate Leaves", hi: "ऊपरी तिपतिया पत्तियां" }, phi: "0d (FCO)",
      t: { en: "Iron Interveinal Chlorosis (Yellow Top Leaves with Green Veins)", hi: "आयरन (लोहा) कमी — हरी नसों के बीच ऊपरी पीलापन" },
      sym: { en: "Young upper trifoliate leaves turn bright yellow with a sharp dark-green vein network in black/calcareous soils after heavy monsoon rain.", hi: "भारी काली या चूना-युक्त मिट्टी में बारिश के बाद ऊपरी नई तिपतिया पत्तियां पीली पड़ती हैं और नसें गहरी हरी दिखती हैं।" },
      ipm: { en: "10s Check: Smooth symmetrical green veins across rows without puckered golden patches or whiteflies (rules out Yellow Mosaic Virus).", hi: "10s जांच: पीलापन कतार में समान व चिकना होता है तथा सफेद मक्खी या चितकबरी सिकुड़न नहीं होती (पीला मोज़ेक वायरस से अलग)।" },
      look: { en: "Not Yellow Mosaic Virus (YMV creates patchy golden blotches on scattered plants).", hi: "पीला मोज़ेक वायरस (YMV) नहीं।" },
      tankGuard: { en: "Open BBF drainage channels first, then spray Chelated Fe-EDTA in late afternoon.", hi: "पहले जल-निकासी खोलें व शाम को चिलेटेड आयरन स्प्रे करें।" },
      meds: [
        { tech: "Chelated Iron (Fe-EDTA 12%)", grp: "FCO Chelated Iron", appMode: "foliar", acre: 200, unit: "g", water: 200, brands: ["Ferromin (Aries)", "Librel Fe (BASF)", "Multiplex Fe-EDTA"] },
        { tech: "Ferrous Sulphate 19% + 200g Citric Acid", grp: "FCO Foliar Rescue", appMode: "foliar", acre: 1000, unit: "g", water: 200, brands: ["IFFCO FeSO4 19%", "Aries Ferrous"] }
      ]
    }
  ],
  groundnut: [
    {
      id: "groundnut_fe_chlorosis", kind: "deficiency", disorderKey: "sulphur_iron_chlorosis", leafZone: "top", stg: "20–50 DAS", organ: "leaf",
      organLbl: { en: "Young Top Leaflets", hi: "ऊपरी नई पत्तियां" }, phi: "0d (FCO)",
      t: { en: "Iron Chlorosis (Paper-White / Yellow Young Top Leaves)", hi: "आयरन (लोहा) कमी — सिंचाई बाद सफेद-पीली ऊपरी पत्तियां" },
      sym: { en: "Young top leaves turn lemon-yellow to paper-white with fine green veins after irrigation in calcareous soils while bottom leaves stay green.", hi: "सिंचाई के बाद ऊपरी नई पत्तियां नींबू जैसी पीली से कागज जैसी सफेद पड़ती हैं जबकि निचली पत्तियां हरी रहती हैं।" },
      ipm: { en: "10s Check: Zero brown circular spots (rules out Tikka Leaf Spot which starts on old lower leaves).", hi: "10s जांच: पत्तियों पर गोल भूरे धब्बे नहीं होते (टिक्का रोग निचली पत्तियों से शुरू होता है)।" },
      look: { en: "Not Tikka Leaf Spot (Tikka forms dark brown circular lesions on lower leaves).", hi: "टिक्का रोग नहीं।" },
      tankGuard: { en: "Add 1 g/L Citric Acid to Ferrous Sulphate spray for rapid greening within 6 days.", hi: "फेरस सल्फेट स्प्रे में 1 ग्राम/लीटर सिट्रिक एसिड मिलाएं।" },
      meds: [
        { tech: "Chelated Iron (Fe-EDTA 12%)", grp: "FCO Chelated Iron", appMode: "foliar", acre: 200, unit: "g", water: 200, brands: ["Ferromin (Aries)", "Librel Fe (BASF)"] },
        { tech: "Ferrous Sulphate 19% + 200g Citric Acid", grp: "FCO Foliar Rescue", appMode: "foliar", acre: 1000, unit: "g", water: 200, brands: ["IFFCO FeSO4 19%", "Tata Ferrous"] }
      ]
    },
    {
      id: "groundnut_ca_pops", kind: "deficiency", disorderKey: "calcium_ber", leafZone: "pod", stg: "38–55 DAS (Pegging)", organ: "pod",
      organLbl: { en: "Pegging Zone & Underground Pods", hi: "सुइयां (पेगिंग) व भूमिगत फली" }, phi: "0d (FCO)",
      t: { en: "Calcium & Sulphur Pegging Hunger ('Empty Pops' Pods)", hi: "कैल्शियम व सल्फर कमी (पोपली / खाली मूंगफली फली)" },
      sym: { en: "Pods remain unfilled ('pops') or kernels show darkened black internal plumule ('black heart') due to low Calcium in top 5 cm pegging soil.", hi: "सुइयां उतरते समय ऊपरी 5 सेमी मिट्टी में कैल्शियम कमी से फलियां खाली (पोपली) रहती हैं या दाने का भ्रूण काला पड़ता है।" },
      ipm: { en: " Agronomic Rule: Developing pegs cannot receive Calcium from leaves—they absorb Ca directly from moist pegging-zone soil via Gypsum at 40–45 DAS.", hi: "प्रमुख नियम: मूंगफली की सुइयां कैल्शियम पत्तियों से नहीं ले पातीं—40–45 दिन पर पौधों की जड़ के पास जिप्सम देकर मिट्टी चढ़ाना अनिवार्य है।" },
      look: { en: "Not White Grub Pod Damage (grubs chew ragged external holes through pod shells).", hi: "सफेद लट नुकसान नहीं (लट फली के छिलके में बाहर से बड़ा छेद करती है)।" },
      tankGuard: { en: "Apply Gypsum in moist root/pegging band (not foliar tank) right before hoeing/earthing-up.", hi: "जिप्सम को स्प्रे टंकी में नहीं बल्कि सीधे पौधों की कतार में भुरक कर गुड़ाई करें।" },
      meds: [
        { tech: "Agricultural Gypsum (CaSO4 — 23% Ca, 18% S)", grp: "FCO Pegging Soil Dose", appMode: "basal_soil", acre: 200, unit: "kg", water: 0, brands: ["IFFCO Gypsum", "RSMML Gypsum", "Paradeep Gypsum"] }
      ]
    }
  ],
  tomato: [
    {
      id: "tomato_ca_ber", kind: "deficiency", disorderKey: "calcium_ber", leafZone: "pod", stg: "40–85 DAT", organ: "pod",
      organLbl: { en: "Blossom Bottom of Fruit", hi: "फल का निचला सिरा" }, phi: "0d (FCO)",
      t: { en: "Calcium Deficiency — Blossom-End Rot (BER)", hi: "कैल्शियम की कमी — फल की तली गलन (BER)" },
      sym: { en: "Water-soaked spot at bottom tip of developing tomato turning into a flat, sunken, leathery black patch without caterpillar holes.", hi: "बढ़ते टमाटर के निचले सिरे पर धंसा हुआ चमड़े जैसा सूखा काला धब्बा पड़ना (बिना किसी सुंडी के छेद के)।" },
      ipm: { en: "10s Check: Cut fruit—black patch is dry, flat & strictly at bottom tip (Fruit Borer has round entry hole + frass; Late Blight hits top/sides).", hi: "10s जांच: काला भाग सूखा व केवल निचली तली पर होता है (फल छेदक में गोल छेद व झुलसा में ऊपर-बगल गीले भूरे धब्बे होते हैं)।" },
      look: { en: "Not Fruit Borer or Late Blight (no entry hole or greasy upper-fruit blotches).", hi: "फल छेदक या पछेती झुलसा नहीं (कोई छेद या ऊपरी तैलीय सड़न नहीं होती)।" },
      tankGuard: { en: "NEVER mix Calcium Nitrate with Sulphates (MgSO4, 00:00:50) or Phosphates (19:19:19, 00:52:34)—precipitates into gypsum sludge!", hi: "कैल्शियम नाइट्रेट को किसी भी सल्फेट या फॉस्फेट खाद (19:19:19, 00:52:34, 00:00:50) के साथ कभी न मिलाएं!" },
      meds: [
        { tech: "Water-Soluble Calcium Nitrate (18.8% Ca)", grp: "FCO Foliar Calcium", appMode: "foliar", acre: 1000, unit: "g", water: 200, brands: ["YaraLiva Calcinit", "IFFCO Calcium Nitrate", "Mahafeed CN"] },
        { tech: "Chelated Calcium (Ca-EDTA 10%)", grp: "FCO Chelated Calcium", appMode: "foliar", acre: 250, unit: "g", water: 200, brands: ["Aries Calmin", "Multiplex Chelated Ca", "Haifa Cal"] }
      ]
    },
    {
      id: "tomato_boron_crack", kind: "deficiency", disorderKey: "boron_def", leafZone: "pod", stg: "35–80 DAT", organ: "pod",
      organLbl: { en: "Fruit Shoulder & Flower Clusters", hi: "फल का डंठल भाग व फूल" }, phi: "0d (FCO)",
      t: { en: "Boron Deficiency (Fruit Shoulder Cracking & Flower Drop)", hi: "बोरॉन की कमी (डंठल के पास फल फटना व फूल झड़ना)" },
      sym: { en: "Concentric corky cracks around stem shoulder of ripening fruits, brittle curled terminal leaflets, and flower cluster drop.", hi: "डंठल के चारों ओर गोल दरारें पड़कर टमाटर फटना, नई कोंपल भुरभुरी होना व फूल झड़ना।" },
      ipm: { en: "10s Check: Dry corky concentric rings around calyx without pin-hole stings or maggots; keep drip irrigation intervals uniform.", hi: "10s जांच: डंठल के पास सूखी गोल दरारें होती हैं (अंदर इल्ली नहीं होती); सिंचाई नियमित अंतराल पर करें।" },
      look: { en: "Not Fruit Borer (borer leaves a deep circular tunnel into fruit pulp).", hi: "फल छेदक सुंडी नहीं।" },
      tankGuard: { en: "Boron 20% mixes safely with Calcium Nitrate; dissolve Boron first.", hi: "बोरॉन 20% को कैल्शियम नाइट्रेट के साथ सुरक्षित रूप से मिलाया जा सकता है।" },
      meds: [
        { tech: "Boron 20% (Disodium Octaborate Tetrahydrate)", grp: "FCO Foliar Boron", appMode: "foliar", acre: 250, unit: "g", water: 200, brands: ["Solubor 20%", "Boromin (Aries)", "IFFCO Boron 20%"] }
      ]
    }
  ],
  potato: [
    {
      id: "potato_potash_scorch", kind: "deficiency", disorderKey: "potash_def", leafZone: "old", stg: "35–75 DAS", organ: "leaf",
      organLbl: { en: "Older Lower Leaf Edges", hi: "निचली पुरानी पत्ती किनारे" }, phi: "0d (FCO)",
      t: { en: "Potassium Deficiency (Marginal Leaf-Edge Bronzing & Scorch)", hi: "पोटाश की कमी (पुरानी पत्तियों के किनारे झुलसना)" },
      sym: { en: "Older lower leaves show uniform yellowing and dry brown scorching strictly along outer edges while inner blade stays green; small tubers.", hi: "कंद बनते समय निचली पुरानी पत्तियों के बाहरी किनारे समान रूप से पीले-भूरे होकर सूखते हैं और कंद छोटे रह जाते हैं।" },
      ipm: { en: "10s Check: Flip leaf at 7 AM—zero white cottony fungal ring around brown border (rules out Late Blight).", hi: "10s जांच: सुबह पत्ती पलटने पर भूरे किनारे के पास सफेद फफूंद का घेरा नहीं दिखता (पछेती झुलसा से अलग)।" },
      look: { en: "Not Late Blight (blight forms irregular water-soaked blotches with white underside mildew in fog).", hi: "पछेती झुलसा नहीं (झुलसा में गीले काले धब्बे व नीचे सफेद फफूंद दिखती है)।" },
      tankGuard: { en: "Use Chloride-free Potassium Sulphate (00:00:50) for tuber starch; keep separate from Calcium Nitrate.", hi: "आलू गुणवत्ता हेतु क्लोराइड-मुक्त 00:00:50 (SOP) ही चुनें; कैल्शियम नाइट्रेट के साथ न मिलाएं।" },
      meds: [
        { tech: "Water-Soluble Potassium Sulphate (NPK 00:00:50)", grp: "FCO Foliar Potash", appMode: "foliar", acre: 1500, unit: "g", water: 200, brands: ["IFFCO 00:00:50", "Mahafeed SOP", "Haifa SOP"] },
        { tech: "Water-Soluble Potassium Nitrate (NPK 13:00:45)", grp: "FCO Tuber Bulking", appMode: "foliar", acre: 1500, unit: "g", water: 200, brands: ["IFFCO 13:0:45", "Coromandel 13:0:45", "Multi-K"] }
      ]
    }
  ],
  onion: [
    {
      id: "onion_potash_tipburn", kind: "deficiency", disorderKey: "potash_def", leafZone: "old", stg: "30–75 DAT", organ: "leaf",
      organLbl: { en: "Older Tubular Leaf Tips", hi: "पुरानी पत्तियों की नोक" }, phi: "0d (FCO)",
      t: { en: "Potassium Deficiency (Uniform Leaf Tip-Burn & Soft Bulbs)", hi: "पोटाश की कमी (पत्तियों की ऊपरी नोक सूखना व कमजोर कंद)" },
      sym: { en: "Uniform straw-yellow dieback starting strictly from top tips of older tubular leaves downward without sunken purple fungal lesions.", hi: "पुरानी पत्तियों की ऊपरी नोक से समान रूप से पीला पड़कर सूखना (बिना बैंगनी धंसे धब्बों के) और कंद छोटा रहना।" },
      ipm: { en: "10s Check: Pull central leaf axil apart—zero silvery rasping streaks (Thrips) and no sunken purple eyes mid-leaf (Purple Blotch).", hi: "10s जांच: गाभे में थ्रिप्स की चांदी जैसी खुरचन या पत्ती के बीच बैंगनी धंसे धब्बे (पर्पल ब्लॉच) नहीं होते।" },
      look: { en: "Not Purple Blotch (fungal blight forms sunken purple-brown oval lesions mid-blade).", hi: "बैंगनी धब्बा (पर्पल ब्लॉच) नहीं।" },
      tankGuard: { en: "Add 0.5 ml/L silicone sticker so spray adheres to waxy tubular onion leaves.", hi: "प्याज की चिकनी पत्तियों पर घोल टिकाने हेतु 0.5 मिली/लीटर स्टीकर मिलाएं।" },
      meds: [
        { tech: "Water-Soluble Potassium Sulphate (NPK 00:00:50)", grp: "FCO Bulb Sizing & Storage", appMode: "foliar", acre: 1200, unit: "g", water: 200, brands: ["IFFCO 00:00:50", "Mahafeed SOP", "Haifa SOP"] },
        { tech: "Water-Soluble Potassium Nitrate (NPK 13:00:45)", grp: "FCO Foliar Potash", appMode: "foliar", acre: 1000, unit: "g", water: 200, brands: ["IFFCO 13:0:45", "Coromandel 13:0:45"] }
      ]
    }
  ],
  garlic: [
    {
      id: "garlic_potash_tipburn", kind: "deficiency", disorderKey: "potash_def", leafZone: "old", stg: "30–75 DAS", organ: "leaf",
      organLbl: { en: "Older Leaf Tips & Cloves", hi: "पुरानी पत्ती नोक व कलियां" }, phi: "0d (FCO)",
      t: { en: "Potash & Sulphur Tip-Yellowing / Loose Clove Hunger", hi: "पोटाश व सल्फर कमी (पत्ती नोक पीलापन व ढीली कलियां)" },
      sym: { en: "Yellowing from leaf tips downward on older leaves after cold/irrigation stress; loose small cloves when Potash & Sulphur run low.", hi: "पुरानी पत्तियों की नोक से नीचे की ओर समान पीलापन तथा पोटाश-सल्फर कमी से लहसुन की कलियां छोटी व छिलका ढीला रहना।" },
      ipm: { en: "10s Check: Central leaf fold is free of silvery Thrips scratches and basal root plate is firm white.", hi: "10s जांच: बीच के गाभे में थ्रिप्स की खुरचन न हो और जड़ सफेद-मजबूत हो तो यह पोषक कमी है।" },
      look: { en: "Not Thrips or Stemphylium Blight (no live nymphs in fold or sunken dark lesions).", hi: "थ्रिप्स या झुलसा नहीं।" },
      tankGuard: { en: "Use SOP (00:00:50) which supplies both 50% Potash and 17.5% Sulphur in one foliar spray; add sticker.", hi: "00:00:50 (SOP) से पोटाश (50%) व सल्फर (17.5%) दोनों एक साथ मिलते हैं; स्टीकर अवश्य मिलाएं।" },
      meds: [
        { tech: "Water-Soluble Potassium Sulphate (NPK 00:00:50 — 50% K, 17.5% S)", grp: "FCO Clove Tightening", appMode: "foliar", acre: 1200, unit: "g", water: 200, brands: ["IFFCO 00:00:50", "Mahafeed SOP", "Haifa SOP"] },
        { tech: "Water-Soluble Sulphur 80% WDG", grp: "FCO Pungency Sulphur", appMode: "foliar", acre: 600, unit: "g", water: 200, brands: ["Cosavet 80% WDG", "Thiovit Jet"] }
      ]
    }
  ],
  chilli: [
    {
      id: "chilli_zn_micro_def", kind: "deficiency", disorderKey: "zinc_def", leafZone: "top", stg: "30–75 DAT", organ: "leaf",
      organLbl: { en: "Terminal Shoot Leaves", hi: "ऊपरी नई पत्तियां" }, phi: "0d (FCO)",
      t: { en: "Zinc & Micronutrient Chlorosis (Small Narrow Top Leaves)", hi: "जिंक व सूक्ष्म-पोषक कमी (छोटी संकरी पीली नई पत्तियां)" },
      sym: { en: "Small narrow mottled-yellow terminal leaves with short rosetted internodes and heavy flower bud drop without boat-curling.", hi: "ऊपरी नई पत्तियां छोटी, संकरी व नसों के बीच पीली रह जाती हैं तथा गांठों की दूरी घटकर फूल झड़ते हैं।" },
      ipm: { en: "10s Check: Tap shoot over white paper—zero Thrips/Mites fall & leaf margins are flat rather than boat-curled.", hi: "10s जांच: सफेद कागज पर झाड़ने पर थ्रिप्स/माइट नहीं गिरते और किनारे नाव जैसे मुड़े नहीं होते (मुरड़िया से अलग)।" },
      look: { en: "Not Thrips/Mite Murda Curl (pests curl margins sharply upward or downward).", hi: "मुरड़िया (थ्रिप्स/माइट) नहीं।" },
      tankGuard: { en: "Keep chelated micronutrient spray separate from Copper fungicides.", hi: "कॉपर फफूंदनाशक के साथ सूक्ष्म-पोषक मिश्रण न मिलाएं।" },
      meds: [
        { tech: "FCO Chelated Multi-Micronutrient Mixture (Zn+Fe+Mn+B)", grp: "FCO Chelated Mix", appMode: "foliar", acre: 400, unit: "g", water: 200, brands: ["Agromin Max (Aries)", "Multiplex Kranti", "IFFCO Micromix"] },
        { tech: "Chelated Zinc (Zn-EDTA 12%)", grp: "FCO Chelated Zinc", appMode: "foliar", acre: 200, unit: "g", water: 200, brands: ["Chelamin (Aries)", "Librel Zn"] }
      ]
    },
    {
      id: "chilli_ca_podrot", kind: "deficiency", disorderKey: "calcium_ber", leafZone: "pod", stg: "45–90 DAT", organ: "pod",
      organLbl: { en: "Developing Chilli Pods", hi: "बढ़ती मिर्च फलियां" }, phi: "0d (FCO)",
      t: { en: "Calcium Pod-Tip Rot (Sunken Tan-Black Patch Near Tip)", hi: "कैल्शियम कमी — मिर्च नोक के पास धंसा सफेद-काला दाग" },
      sym: { en: "Sunken whitish-tan to black leathery dry patch near the lower tip/side of green chilli pods without concentric fungal spore rings.", hi: "हरी मिर्च के निचले सिरे के पास धंसा हुआ सूखा सफेद-भूरा या काला चमड़े जैसा दाग (बिना फफूंद के गोल छल्लों के)।" },
      ipm: { en: "10s Check: Lesion is smooth & dry without salmon-pink/black concentric spore dots (rules out Anthracnose Dieback).", hi: "10s जांच: दाग चिकना व सूखा होता है, उस पर काले दानेदार छल्ले नहीं होते (एन्थ्रेक्नोज़ फल सड़न से अलग)।" },
      look: { en: "Not Anthracnose Fruit Rot (Anthracnose has sunken concentric black dotted rings).", hi: "एन्थ्रेक्नोज़ (कोढ़िया) फल सड़न नहीं।" },
      tankGuard: { en: "NEVER mix Calcium Nitrate with Sulphate or Phosphate fertilisers.", hi: "कैल्शियम नाइट्रेट को किसी भी सल्फेट/फॉस्फेट खाद के साथ न मिलाएं।" },
      meds: [
        { tech: "Water-Soluble Calcium Nitrate (18.8% Ca)", grp: "FCO Foliar Calcium", appMode: "foliar", acre: 1000, unit: "g", water: 200, brands: ["YaraLiva Calcinit", "IFFCO Calcium Nitrate"] },
        { tech: "Chelated Calcium (Ca-EDTA 10%)", grp: "FCO Chelated Calcium", appMode: "foliar", acre: 250, unit: "g", water: 200, brands: ["Aries Calmin", "Multiplex Chelated Ca"] }
      ]
    }
  ],
  cauliflower: [
    {
      id: "cole_boron_hollow", kind: "deficiency", disorderKey: "boron_def", leafZone: "pod", stg: "25–55 DAT", organ: "pod",
      organLbl: { en: "Curd & Inner Stem Core", hi: "फूल (कर्ड) व भीतरी तना" }, phi: "0d (FCO)",
      t: { en: "Boron Deficiency (Brown Curd & Hollow Stem Core)", hi: "बोरॉन की कमी (फूल पर भूरे धब्बे व खोखला तना)" },
      sym: { en: "Water-soaked brownish patches turning rusty on white cauliflower curd with a clean hollow longitudinal cavity inside the stalk.", hi: "गोभी के सफेद फूल पर भूरे धब्बे पड़ना और डंठल/तने के अंदर लंबाई में खोखली जगह बनना।" },
      ipm: { en: "10s Check: Slice stem—hollow cavity is clean & odourless without black veins or slimy rot (rules out Bacterial Black Rot).", hi: "10s जांच: तना चीरने पर खोखला भाग साफ व बिना बदबू या काली नसों के होता है (बैक्टीरियल ब्लैक रॉट से अलग)।" },
      look: { en: "Not Black Rot (Black Rot shows V-shaped edge yellowing with black veins & foul smell).", hi: "काला सड़न (ब्लैक रॉट) नहीं (उसमें पत्ती किनारे V-आकार पीलापन व काली नसें दिखती हैं)।" },
      tankGuard: { en: "Add 0.5 ml/L silicone sticker/spreader so spray adheres to waxy cauliflower leaves.", hi: "गोभी की मोमी पत्तियों पर घोल चिपकाने हेतु 0.5 मिली/लीटर स्टीकर अवश्य मिलाएं।" },
      meds: [
        { tech: "Boron 20% (Disodium Octaborate Tetrahydrate)", grp: "FCO Foliar Boron", appMode: "foliar", acre: 250, unit: "g", water: 200, brands: ["Solubor 20%", "Boromin (Aries)", "IFFCO Boron 20%"] },
        { tech: "Borax 10.5% (Basal Soil Application Before Transplanting)", grp: "FCO Soil Boron", appMode: "basal_soil", acre: 4, unit: "kg", water: 0, brands: ["Aries Borax", "Multiplex Boron", "IFFCO Boron"] }
      ]
    }
  ],
  jeera: [
    {
      id: "jeera_fe_chlorosis", kind: "deficiency", disorderKey: "sulphur_iron_chlorosis", leafZone: "top", stg: "20–55 DAS", organ: "leaf",
      organLbl: { en: "Upper Feathery Shoots", hi: "ऊपरी कोमल टहनियां" }, phi: "0d (FCO)",
      t: { en: "Iron & Zinc Chlorosis (Uniform Yellowing After Irrigation)", hi: "आयरन-जिंक पीलापन (सिंचाई बाद ऊपरी टहनियां पीली पड़ना)" },
      sym: { en: "Uniform pale-yellow feathery top growth after irrigation in sandy-alkaline soils while shoots remain upright without black drooping tips.", hi: "सिंचाई के बाद क्षारीय-रेतीली मिट्टी में ऊपरी पत्तियों का समान पीलापन (बिना काली झुकी नोक के)।" },
      ipm: { en: "10s Check: Shoots stand upright with firm white roots (Blight turns tips dark brown/black after fog; Wilt droops whole green plant).", hi: "10s जांच: पौधे सीधे खड़े रहते हैं व जड़ सफेद होती है (झुलसा में टहनी काली पड़कर झुकती है व उकठा में पौधा मुरझाता है)।" },
      look: { en: "Not Alternaria Blight (blight blackens & bends tips rapidly after cloudy/dewy weather).", hi: "जीरा झुलसा (ब्लाइट) नहीं।" },
      tankGuard: { en: "Spray only on clear sunny days so foliage dries completely before evening dew.", hi: "केवल साफ धूप वाले दिन स्प्रे करें ताकि शाम की ओस से पहले फसल सूख जाए।" },
      meds: [
        { tech: "Chelated Fe + Zn EDTA Mixture", grp: "FCO Chelated Micro", appMode: "foliar", acre: 200, unit: "g", water: 180, brands: ["Agromin Max (Aries)", "Librel Fe+Zn", "Multiplex Kranti"] },
        { tech: "Chelated Iron (Fe-EDTA 12%)", grp: "FCO Chelated Iron", appMode: "foliar", acre: 200, unit: "g", water: 180, brands: ["Ferromin (Aries)", "Librel Fe"] }
      ]
    }
  ]
};

const CATEGORY_SINGLE_DEFICIENCY = {
  "Cereals":    { disorderKey: "zinc_def", leafZone: "mid", stg: "20–45 DAS", organ: "leaf", organLbl: { en: "Middle Leaves", hi: "बीच की पत्तियां" }, t: { en: "Zinc Deficiency (Mid-Leaf Pale Striping & Stunted Tillers)", hi: "जिंक की कमी (मध्य पत्ती पीली धारी व कम कल्ले)" }, sym: { en: "Pale yellow-white stripes parallel to midrib on middle leaves (20–35 DAS) with rusty blotches & reduced tillering.", hi: "20–35 दिन पर बीच की पत्तियों में मुख्य नस के समानांतर पीली-सफेद धारियां व कत्थई धब्बे।" }, ipm: { en: "10s Check: Thumb-rub leaves zero rust spore dust on fingers.", hi: "10s जांच: अंगूठे से रगड़ने पर कोई रतुआ पाउडर नहीं लगता।" }, look: { en: "Not Foliar Rust (rust rubs off as orange/brown powder).", hi: "रतुआ रोग नहीं (रतुआ में अंगुली पर पाउडर लगता है)।" }, tankGuard: { en: "Never mix raw ZnSO4 with Phosphates; use Chelated Zn-EDTA.", hi: "जिंक सल्फेट को फॉस्फेट खाद में न मिलाएं; चिलेटेड जिंक चुनें।" }, meds: [{ tech: "Chelated Zinc (Zn-EDTA 12%)", grp: "FCO Chelated Foliar", appMode: "foliar", acre: 200, unit: "g", water: 200, brands: ["Chelamin (Aries)", "Librel Zn", "IFFCO Zn-EDTA"] }, { tech: "Zinc Sulphate 21% + 500g Slaked Lime", grp: "FCO Neutralised Spray", appMode: "foliar", acre: 1000, unit: "g", water: 200, brands: ["IFFCO ZnSO4 21%", "Tata Zinc", "Coromandel Zinc"] }] },
  "Oilseeds":   { disorderKey: "sulphur_iron_chlorosis", leafZone: "top", stg: "25–55 DAS", organ: "leaf", organLbl: { en: "Young Top Leaves", hi: "ऊपरी नई पत्तियां" }, t: { en: "Sulphur & Iron Top-Leaf Chlorosis (Yellow Young Leaves)", hi: "सल्फर / आयरन कमी (ऊपरी नई पत्तियों का पीलापन)" }, sym: { en: "Young upper leaves turn uniform lemon-yellow while older lower leaves stay green; reduces seed oil content.", hi: "ऊपरी नई पत्तियां पीली पड़ना जबकि निचली पत्तियां हरी रहना; दाने में तेल प्रतिशत घटता है।" }, ipm: { en: "10s Check: Leaf underside has zero aphids, webbing, or white pustules.", hi: "10s जांच: पत्ती के नीचे कोई माहू कीट या सफेद फफोले नहीं होते।" }, look: { en: "Not Sucking Pest or White Rust (no insects or chalky blisters).", hi: "माहू या सफेद रतुआ नहीं।" }, tankGuard: { en: "Spray in cool afternoon hours (<34°C).", hi: "34°C से कम तापमान में शाम को स्प्रे करें।" }, meds: [{ tech: "Water-Soluble Sulphur 80% WDG", grp: "FCO Oilseed Sulphur", appMode: "foliar", acre: 600, unit: "g", water: 200, brands: ["Cosavet 80% WDG", "Thiovit Jet", "Kumulus DF"] }, { tech: "Chelated Fe+Zn EDTA Mix (Calcareous Soil)", grp: "FCO Chelated Micro", appMode: "foliar", acre: 200, unit: "g", water: 200, brands: ["Ferromin (Aries)", "Librel Fe", "Multiplex Kranti"] }] },
  "Pulses":     { disorderKey: "sulphur_iron_chlorosis", leafZone: "top", stg: "20–50 DAS", organ: "leaf", organLbl: { en: "Young Top Trifoliates", hi: "ऊपरी नई तिपतिया पत्तियां" }, t: { en: "Iron Interveinal Chlorosis (Yellow Top Leaves with Green Veins)", hi: "आयरन (लोहा) कमी — हरी नसों के बीच ऊपरी पीलापन" }, sym: { en: "Newest upper trifoliate leaves turn bright yellow with a sharp green vein network after rain/irrigation.", hi: "सिंचाई/बारिश बाद ऊपरी नई तिपतिया पत्तियों में हरी नसों के बीच पीलापन।" }, ipm: { en: "10s Check: Symmetrical across rows without puckered mosaic patches or whiteflies (rules out YMV virus).", hi: "10s जांच: पत्ती चिकनी व कतार में समान पीली होती है (पीला मोज़ेक वायरस में चितकबरी सिकुड़न व सफेद मक्खी दिखती है)।" }, look: { en: "Not Yellow Mosaic Virus (YMV causes patchy golden mottling on scattered plants).", hi: "पीला मोज़ेक वायरस (YMV) नहीं।" }, tankGuard: { en: "Add 1 g/L Citric Acid when using Ferrous Sulphate.", hi: "फेरस सल्फेट के साथ 1 ग्राम/लीटर सिट्रिक एसिड मिलाएं।" }, meds: [{ tech: "Chelated Iron (Fe-EDTA 12%)", grp: "FCO Chelated Iron", appMode: "foliar", acre: 200, unit: "g", water: 200, brands: ["Ferromin (Aries)", "Librel Fe (BASF)", "Multiplex Fe-EDTA"] }, { tech: "Ferrous Sulphate 19% + 200g Citric Acid", grp: "FCO Foliar Rescue", appMode: "foliar", acre: 1000, unit: "g", water: 200, brands: ["IFFCO FeSO4 19%", "Aries Ferrous"] }] },
  "Cash Crops": { disorderKey: "sulphur_iron_chlorosis", leafZone: "top", stg: "30–90 DAS", organ: "leaf", organLbl: { en: "Young Spindle Leaves", hi: "नई गोभ पत्तियां" }, t: { en: "Iron / Micronutrient Ratoon & Spindle Chlorosis", hi: "लोहा (आयरन) व सूक्ष्म-पोषक पीलापन" }, sym: { en: "Pale-yellow to white interveinal stripes running full length of young spindle leaves while veins stay green.", hi: "नई पत्तियों में पूरी लंबाई में हरी नसों के बीच सफेद-पीली धारियां।" }, ipm: { en: "10s Check: Central spindle is firm when pulled gently (rules out Shoot Borer dead-heart).", hi: "10s जांच: बीच की गोभ खींचने पर मजबूती से जुड़ी रहती है (तना छेदक में निकल आती है)।" }, look: { en: "Not Shoot Borer Dead-Heart (borer spindle pulls out easily with foul rot).", hi: "तना छेदक डेड-हार्ट नहीं।" }, tankGuard: { en: "Spray in evening hours with 1 g/L Citric Acid.", hi: "शाम के समय स्प्रे करें।" }, meds: [{ tech: "Chelated Fe + Zn EDTA Mixture", grp: "FCO Chelated Micro", appMode: "foliar", acre: 300, unit: "g", water: 200, brands: ["Agromin Max (Aries)", "Ferromin", "Multiplex Kranti"] }, { tech: "Ferrous Sulphate 19% + 200g Citric Acid + 1kg Urea", grp: "FCO Ratoon Rescue", appMode: "foliar", acre: 1000, unit: "g", water: 200, brands: ["IFFCO FeSO4", "Tata Ferrous"] }] },
  "Vegetables": { disorderKey: "calcium_ber", leafZone: "pod", stg: "30–75 DAT", organ: "pod", organLbl: { en: "Developing Fruits & Tips", hi: "बढ़ते फल व कोंपल" }, t: { en: "Calcium Fruit Blossom-End / Tip-Rot Deficiency", hi: "कैल्शियम फल तली-गलन व विकृति कमी" }, sym: { en: "Sunken dry black patch at fruit blossom end and deformed tender fruit tips during rapid fruiting.", hi: "फल के निचले सिरे पर धंसा सूखा काला धब्बा पड़ना व छोटे फल विकृत होना।" }, ipm: { en: "10s Check: Cut fruit—no pin-prick sting or internal white maggots (rules out Fruit Fly).", hi: "10s जांच: फल काटने पर अंदर डंक या सफेद इल्ली नहीं मिलती (फल मक्खी से अलग)।" }, look: { en: "Not Fruit Fly or Borer (pests leave entry holes & internal larvae/frass).", hi: "फल मक्खी या छेदक सुंडी नहीं।" }, tankGuard: { en: "NEVER mix Calcium Nitrate with Sulphate or Phosphate WSF grades in one tank.", hi: "कैल्शियम नाइट्रेट को किसी भी सल्फेट/फॉस्फेट खाद के साथ एक टंकी में न मिलाएं।" }, meds: [{ tech: "Water-Soluble Calcium Nitrate (18.8% Ca)", grp: "FCO Foliar Calcium", appMode: "foliar", acre: 1000, unit: "g", water: 200, brands: ["YaraLiva Calcinit", "IFFCO Calcium Nitrate"] }, { tech: "Chelated Calcium (Ca-EDTA 10%)", grp: "FCO Chelated Grade", appMode: "foliar", acre: 250, unit: "g", water: 200, brands: ["Aries Calmin", "Multiplex Chelated Ca"] }] },
  "Spices":     { disorderKey: "potash_def", leafZone: "old", stg: "30–70 DAS", organ: "leaf", organLbl: { en: "Leaf Tips & Bulb/Seed", hi: "पत्ती नोक व कंद/दाना" }, t: { en: "Potash & Sulphur Tip-Burn / Bulb & Seed-Fill Hunger", hi: "पोटाश व सल्फर कमी (पत्ती नोक सूखना व कमजोर कंद/दाना)" }, sym: { en: "Uniform straw-yellow drying from tips of older leaves downward without sunken purple lesions; loose bulbs or light seeds.", hi: "पुरानी पत्तियों की ऊपरी नोक से समान पीलापन व सूखना (बिना बैंगनी धंसे धब्बों के); कंद/दाना हल्का रहना।" }, ipm: { en: "10s Check: Central leaf axil has zero silvery rasping streaks (Thrips) and no sunken purple fungal eyes.", hi: "10s जांच: गाभे में थ्रिप्स की सफेद खुरचन या पत्ती के बीच बैंगनी धंसे धब्बे नहीं होते।" }, look: { en: "Not Purple Blotch or Thrips (blight forms sunken purple spots mid-blade).", hi: "पर्पल ब्लॉच या थ्रिप्स नहीं।" }, tankGuard: { en: "Add 0.5 ml/L sticker on waxy foliage; keep SOP separate from Calcium Nitrate.", hi: "चिकनी पत्तियों पर स्टीकर मिलाएं; SOP को कैल्शियम नाइट्रेट में न मिलाएं।" }, meds: [{ tech: "Water-Soluble Potassium Sulphate (NPK 00:00:50)", grp: "FCO Sulphur + Potash", appMode: "foliar", acre: 1200, unit: "g", water: 200, brands: ["IFFCO 00:00:50", "Mahafeed SOP", "Haifa SOP"] }, { tech: "Water-Soluble NPK 13:00:45", grp: "FCO Foliar Potash", appMode: "foliar", acre: 1000, unit: "g", water: 200, brands: ["IFFCO 13:0:45", "Coromandel 13:0:45"] }] },
  "Fruits":     { disorderKey: "zinc_def", leafZone: "top", stg: "New Flush & Fruit Set", organ: "leaf", organLbl: { en: "New Flush Leaves", hi: "नई फूटान पत्तियां" }, t: { en: "Zinc 'Little-Leaf' Interveinal Mottle on New Flush", hi: "जिंक की कमी — नई फूटान पर 'छोटी चितकबरी पत्ती'" }, sym: { en: "Small narrow pointed leaves on new shoots with bright yellow interveinal mottling and rosette bunching.", hi: "नई शाखाओं पर छोटी, संकरी व नुकीली पत्तियां जिनमें नसों के बीच पीलापन दिखता है।" }, ipm: { en: "10s Check: Tap flush—no waxy white Psylla nymphs or honeydew crusts on shoot tips.", hi: "10s जांच: नई फूटान पर सिल्ला कीट या सफेद मोमी चिपचिपापन नहीं होता।" }, look: { en: "Not Citrus Psylla / Greening (Psylla leaves waxy tubules; Greening is asymmetric across midrib).", hi: "सिट्रस सिल्ला कीट नहीं।" }, tankGuard: { en: "Spray Chelated Zn+Fe+Mn on new flush; do not mix with Copper fungicides.", hi: "कॉपर फफूंदनाशक के साथ सूक्ष्म-पोषक मिश्रण न मिलाएं।" }, meds: [{ tech: "FCO Chelated Zn + Fe + Mn Micronutrient Mix", grp: "FCO Orchard Micro", appMode: "foliar", acre: 400, unit: "g", water: 200, brands: ["Agromin Max (Aries)", "Multiplex Citrus Special", "Librel Mix"] }, { tech: "Chelated Zinc (Zn-EDTA 12%)", grp: "FCO Chelated Zinc", appMode: "foliar", acre: 250, unit: "g", water: 200, brands: ["Chelamin (Aries)", "IFFCO Zn-EDTA"] }] }
};

function buildDeficiencyDeckForCrop(cropObj){
  if(!cropObj || !cropObj.id) return [];
  if(CROP_DEFICIENCY_DECKS[cropObj.id]) return CROP_DEFICIENCY_DECKS[cropObj.id];
  const tpl = CATEGORY_SINGLE_DEFICIENCY[cropObj.category] || CATEGORY_SINGLE_DEFICIENCY["Cereals"];
  return [{
    id: `${cropObj.id}_${tpl.disorderKey}`,
    kind: "deficiency",
    disorderKey: tpl.disorderKey,
    leafZone: tpl.leafZone,
    stg: tpl.stg,
    organ: tpl.organ,
    organLbl: tpl.organLbl,
    phi: "0d (FCO)",
    t: tpl.t,
    sym: tpl.sym,
    ipm: tpl.ipm,
    look: tpl.look,
    tankGuard: tpl.tankGuard,
    meds: tpl.meds
  }];
}

function buildDefaultDeficiencyCardForCrop(cropObj){
  const deck = buildDeficiencyDeckForCrop(cropObj);
  return deck[0] || null;
}

function isAcaricideMed(m){
  return /diafenthiuron|spiromesifen|propargite|fenpyroximate|hexythiazox|abamectin|fenazaquin|etoxazole|स्पाइरोमेसिफेन|डायफेन्थियुरोन/i.test(`${m.tech||""} ${m.grp||""}`);
}

/* De-bundles compound "A & B" biotic cards across all 40 crops so 1 card = 1 symptom photo = 100% matching products */
function splitCompoundBioticCards(cropIdStr, cardsArr){
  const out = [];
  (cardsArr || []).forEach(s => {
    if(!s || !Array.isArray(s.meds) || !s.meds.length){ out.push(s); return; }

    /* 1. Mustard White Rust (Oomycete) & Alternaria Blight (True Fungus) -> 2 dedicated pathology cards */
    if(s.id === "mustard_white_rust" && /alternaria/i.test(s.t?.en || "")){
      out.push({
        ...s,
        disorderKey: "white_rust",
        t: { en: "White Rust (Chalky Leaf-Underside Blisters & Staghead)", hi: "सफेद रतुआ (पत्ती के नीचे सफेद फफोले व स्टैगहेड)" },
        sym: { en: "Raised chalky-white pustules on leaf undersides & swollen twisted floral 'stagheads' in foggy weather.", hi: "कोहरे व नमी में पत्ती की निचली सतह पर सफेद उभरे फफोले तथा फूल की टहनी फूलकर विकृत होना (स्टैगहेड)।" },
        meds: [
          { tech: "Metalaxyl 8% + Mancozeb 64% WP", grp: "FRAC 4+M03 (Oomycete Systemic)", appMode: "foliar", acre: 500, unit: "g", water: 200, brands: ["Ridomil Gold (Syngenta)", "Matco (Indofil)", "Unilax (UPL)"] },
          { tech: "Cymoxanil 8% + Mancozeb 64% WP", grp: "FRAC 27+M03 (Translaminar)", appMode: "foliar", acre: 600, unit: "g", water: 200, brands: ["Curzate M8 (Corteva)", "Moximate (Indofil)"] }
        ]
      });
      out.push({
        id: "mustard_alternaria_blight", kind: "disease", disorderKey: "alternaria_blight", stg: "45–90 DAS", organ: "pod",
        organLbl: { en: "Lower Leaves & Siliqua Pods", hi: "निचली पत्तियां व फलियां" }, phi: "21d",
        t: { en: "Alternaria Blight (Dark Concentric Target-Ring Spots)", hi: "अल्टरनेरिया झुलसा (काले गोल छल्लेदार धब्बे)" },
        sym: { en: "Dark brown-black circular spots with concentric target rings on lower leaves spreading onto green siliqua pods, causing pod shattering.", hi: "निचली पत्तियों व हरी फलियों पर गोल काले-भूरे छल्लेदार (निशाने जैसे) धब्बे जिनसे दाने सिकुड़ते व फलियां चटकती हैं।" },
        ipm: { en: "Thin crowded plants for airflow; timely Oct sowing escapes late pod blight.", hi: "हवा-धूप हेतु घने पौधों की छंटाई करें व फलियों पर पहले धब्बे दिखते ही सुरक्षात्मक स्प्रे करें।" },
        look: { en: "Not White Rust (Alternaria forms dark concentric rings on upper leaf/pods, not white chalky blisters underneath).", hi: "सफेद रतुआ नहीं (झुलसा में काले गोल छल्ले बनते हैं, सफेद फफोले नहीं)।" },
        meds: [
          { tech: "Azoxystrobin 11% + Tebuconazole 18.3% SC", grp: "FRAC 11+3 (Systemic)", appMode: "foliar", acre: 300, unit: "ml", water: 200, brands: ["Custodia (Adama)", "Spectrum / Topaz Mix"] },
          { tech: "Mancozeb 75% WP", grp: "FRAC M03 (Contact Protectant)", appMode: "foliar", acre: 600, unit: "g", water: 200, brands: ["Indofil M-45", "Dhanuka M-45", "Dithane M-45"] }
        ]
      });
      return;
    }

    if(s.id === "mustard_aphid" && /painted bug/i.test(s.t?.en || "")){
      out.push({
        ...s,
        disorderKey: "mustard_aphid",
        t: { en: "Mustard Aphid — Chepa (Lipaphis erysimi)", hi: "सरसों का माहू / चेपा (फूल व फली टहनी)" }
      });
      return;
    }

    /* 2. Soil/Root Treatment (water === 0) bundled with Foliar Spray (water > 0) — e.g. wheat_termite ("Termites & Foliar Aphids") */
    const soilMeds   = s.meds.filter(m => !m.water || Number(m.water) === 0);
    const foliarMeds = s.meds.filter(m => Number(m.water) > 0);
    if(soilMeds.length > 0 && foliarMeds.length > 0 && /\s(?:&|and|व|एवं)\s/i.test(s.t?.en || "")){
      const partsEn = String(s.t.en).split(/\s+(?:&|and)\s+/i);
      const partsHi = String(s.t.hi || s.t.en).split(/\s+(?:व|एवं|और|&)\s+/i);
      const isTermite = /termite|deemak|दीमक/i.test(partsEn[0]);
      if(isTermite && soilMeds.length === 1){
        soilMeds.push({ tech: "Fipronil 0.3% GR (Broadcast with 20kg Moist Sand)", grp: "IRAC 2B (Root Zone)", appMode: "irrigation_sand", acre: 8, unit: "kg", water: 0, brands: ["Regent GR (Bayer)", "Mahaveer GR", "Agadi GR"] });
      }
      if(/aphid|माहू|चेपा/i.test(partsEn[1] || "") && foliarMeds.length === 1){
        foliarMeds.push({ tech: "Imidacloprid 17.8% SL", grp: "IRAC 4A (Systemic)", appMode: "foliar", acre: 50, unit: "ml", water: 180, brands: ["Confidor (Bayer)", "Mida (Tata)", "Media (Dhanuka)"] });
      }
      out.push({
        ...s,
        disorderKey: isTermite ? "termite" : "white_grub",
        organ: "root",
        organLbl: { en: "Roots & Soil Crown", hi: "जड़ व तना आधार" },
        t: { en: partsEn[0].trim(), hi: (partsHi[0] || partsEn[0]).trim() },
        sym: isTermite
          ? { en: "Patchy yellowing/drying plants pull out effortlessly showing severed roots and hollow soil mud galleries. ETL: First drying patch.", hi: "खेत में टुकड़ों में सूखते पौधे खींचने पर आसानी से उखड़ आते हैं तथा जड़ें कटी व मिट्टी की सुरंगें दिखती हैं।" }
          : s.sym,
        ipm: isTermite
          ? { en: "Use only well-decomposed FYM (raw dung attracts termites); apply insecticide mixed in moist sand right before irrigation.", hi: "कच्ची गोबर खाद कभी न डालें; दवा को 20–25 किग्रा नम रेत में मिलाकर सिंचाई से ठीक पहले भुरकें।" }
          : s.ipm,
        look: isTermite
          ? { en: "Not Moisture Drought (drought-stressed plants have intact fibrous roots without mud tunnels).", hi: "सूखा तनाव नहीं (सूखे में जड़ें साबुत रहती हैं व मिट्टी की सुरंग नहीं होती)।" }
          : s.look,
        meds: soilMeds.map(m => ({ ...m, appMode: "irrigation_sand" }))
      });
      out.push({
        ...s,
        id: `${s.id}_foliar`,
        disorderKey: /aphid/i.test(partsEn[1] || "") ? "cereal_aphid" : "",
        stg: /wheat/i.test(cropIdStr) ? "55–90 DAS" : s.stg,
        organ: "pod",
        organLbl: { en: "Upper Leaves & Earhead/Shoot", hi: "ऊपरी पत्तियां व बाली/टहनी" },
        t: { en: (partsEn[1] || "Foliar Sucking Pest").trim(), hi: (partsHi[1] || partsEn[1] || "पत्ती व बाली माहू").trim() },
        sym: /aphid/i.test(partsEn[1] || "")
          ? { en: "Clusters of green/dark soft aphids sucking sap on flag leaf & milky grain ears with sticky honeydew. ETL: >12–15 aphids/earhead.", hi: "झंडा पत्ती व दुग्धावस्था की बालियों पर माहू (चेपा) के झुंड रस चूसते हैं व चिपचिपापन छोड़ते हैं। सीमा: 12–15 माहू/बाली।" }
          : s.sym,
        ipm: /aphid/i.test(partsEn[1] || "")
          ? { en: "Scout border rows first where aphids enter; conserve ladybird beetles and spray in late afternoon if >12 aphids/ear.", hi: "खेत की बाहरी मेड़ों पर पहले जांच करें; मित्र कीट (लेडीबर्ड) बचाएं व सीमा पार होने पर शाम को स्प्रे करें।" }
          : s.ipm,
        look: /aphid/i.test(partsEn[1] || "")
          ? { en: "Not Nitrogen Yellowing (aphid plants have live insect colonies & sticky sheen on shoots).", hi: "नाइट्रोजन कमी नहीं (माहू में बाली व पत्ती पर जीवित कीट व चिपचिपापन दिखता है)।" }
          : s.look,
        meds: foliarMeds.map(m => ({ ...m, appMode: "foliar" }))
      });
      return;
    }

    /* 3. Thrips (Insecticides) bundled with Mites (Acaricides) -> Split Upward Curl vs Downward Curl */
    const miteMeds   = s.meds.filter(isAcaricideMed);
    const insectMeds = s.meds.filter(m => !isAcaricideMed(m));
    if(miteMeds.length > 0 && insectMeds.length > 0 && /thrips/i.test(s.t?.en || "") && /mite/i.test(s.t?.en || "")){
      out.push({
        ...s,
        disorderKey: "thrips_curl",
        t: { en: "Thrips (Upward Boat-Shaped Leaf Curl & Silvery Streaks)", hi: "थ्रिप्स (ऊपर की ओर नाव जैसी पत्ती मरोड़ व खुरचन)" },
        sym: { en: "Leaves curl UPWARD like a boat with brittle crinkling and silvery-bronze rasping streaks inside young shoots & flowers.", hi: "पत्तियों के किनारे ऊपर की ओर नाव जैसे मुड़ते हैं तथा नई कोंपलों पर चांदी-तांबे जैसी खुरचन दिखती है।" },
        ipm: { en: "10s Check: Upward curl + slender yellowish thrips when tapped on white paper; install 15 blue sticky traps/acre.", hi: "10s जांच: पत्ती ऊपर मुड़ती है व सफेद कागज पर झाड़ने पर पतले पीले-भूरे थ्रिप्स चलते दिखते हैं; 15 नीले चिपचिपे ट्रैप लगाएं।" },
        look: { en: "Not Yellow Mite (Mites curl leaves DOWNWARD like an inverted boat with shiny bronze underside).", hi: "पीला माइट (मकड़ी) नहीं — माइट में पत्ती नीचे की ओर उल्टी नाव जैसी मुड़ती है।" },
        meds: insectMeds
      });
      out.push({
        ...s,
        id: `${s.id}_mite`,
        disorderKey: "spider_mite",
        t: { en: "Yellow / Red Spider Mites (Downward Curl & Bronze Underside)", hi: "पीला व लाल माइट / मकड़ी (नीचे की ओर उल्टी नाव मरोड़)" },
        sym: { en: "Leaves curl DOWNWARD (inverted boat) with elongated petioles, shiny bronzed/webbed undersides, and stunted terminal shoots.", hi: "पत्तियां नीचे की ओर (उल्टी नाव जैसी) मुड़ती हैं, डंठल लंबे होते हैं व निचली सतह तांबे जैसी चमकदार या जालेदार दिखती है।" },
        ipm: { en: "10s Check: Downward curl + mites/webbing under 10x lens; avoid synthetic pyrethroids (triggers mite flare-up!).", hi: "10s जांच: पत्ती नीचे मुड़ती है; सिंथेटिक पाइरेथ्रॉइड कीटनाशक कभी न छिड़कें (इससे माइट का प्रकोप दोगुना भड़कता है)।" },
        look: { en: "Not Thrips (standard thrips insecticides do NOT control mites; use a dedicated acaricide below).", hi: "थ्रिप्स नहीं — सामान्य कीटनाशक से माइट नहीं मरते, नीचे दिया विशेष माइटनाशक (Acaricide) ही चुनें।" },
        meds: miteMeds
      });
      return;
    }

    /* 4. Insect Pest (IRAC) bundled with Fungal Disease (FRAC) on one card — incl. dedicated Brinjal Vector vs Phomopsis split */
    const iracMeds = s.meds.filter(m => /\bIRAC\b/i.test(m.grp || "") && !/\bFRAC\b/i.test(m.grp || ""));
    const fracMeds = s.meds.filter(m => /\bFRAC\b/i.test(m.grp || "") && !/\bIRAC\b/i.test(m.grp || ""));
    if(s.id === "brinjal_little_leaf" && iracMeds.length > 0 && fracMeds.length > 0){
      out.push({
        ...s,
        id: "brinjal_little_leaf",
        kind: "pest",
        disorderKey: "whitefly",
        organ: "leaf",
        organLbl: { en: "Leaf Underside & Young Shoots", hi: "पत्ती की निचली सतह व नई कोंपलें" },
        t: {
          en: "Whitefly, Jassid & Little-Leaf Vector (सफेद मक्खी व हरा तेला)",
          hi: "सफेद मक्खी, हरा तेला व छोटी पत्ती (लिटिल-लीफ) वाहक"
        },
        sym: {
          en: "Whiteflies & wedge-shaped green jassids suck sap under leaves causing yellowing, hopperburn & bushy stunted 'Little-Leaf' shoots.",
          hi: "पत्ती के नीचे सफेद मक्खी व हरा तेला रस चूसकर पीलापन लाते हैं तथा पौधे में झाड़ीनुमा बांझ 'छोटी पत्ती' रोग फैलाते हैं।"
        },
        ipm: {
          en: "Uproot & bury bushy Little-Leaf plants immediately; install 12–15 yellow sticky traps/acre and direct spray under leaves.",
          hi: "छोटी पत्ती वाले झाड़ीनुमा पौधे तुरंत उखाड़कर मिट्टी में दबाएं; 12–15 पीले चिपचिपे ट्रैप लगाएं व पत्ती के नीचे स्प्रे करें।"
        },
        look: {
          en: "Not Red Spider Mite (mites produce fine silky webbing and bronzing under normal-sized leaves in hot dry weather).",
          hi: "लाल मकड़ी (माइट) नहीं — माइट में पत्ती के नीचे बारीक जाले व तांबे जैसी चमक दिखती है।"
        },
        meds: iracMeds
      });
      out.push({
        ...s,
        id: "brinjal_little_leaf_part2",
        kind: "disease",
        disorderKey: "cercospora_spot",
        organ: "pod",
        organLbl: { en: "Lower Leaves, Stem & Fruits", hi: "निचली पत्तियां, तना व फल" },
        t: {
          en: "Phomopsis Blight & Fruit Rot (फोमोप्सिस झुलसा व फल सड़न)",
          hi: "फोमोप्सिस झुलसा एवं फल सड़न"
        },
        sym: {
          en: "Circular brown leaf spots with dark pycnidia dots and sunken pale-brown concentric soft rot blotches on brinjal fruits.",
          hi: "पत्तियों पर भूरे गोल धब्बे व फलों पर धंसे हुए हल्के भूरे छल्लेदार सड़न के दाग दिखते हैं।"
        },
        ipm: {
          en: "Remove & destroy infected fallen fruits, use certified seed, and avoid dense waterlogged canopy conditions.",
          hi: "संक्रमित सड़े फलों को खेत से बाहर नष्ट करें, प्रमाणित बीज बोएं व जलभराव से बचें।"
        },
        look: {
          en: "Not Bacterial Wilt (Bacterial Wilt collapses the whole green plant suddenly without concentric fruit-rot blotches).",
          hi: "जीवाणु उकठा नहीं — उकठा में पूरा हरा पौधा अचानक मुरझाता है, फल पर छल्लेदार सड़न नहीं बनती।"
        },
        meds: fracMeds
      });
      return;
    }
    if(iracMeds.length > 0 && fracMeds.length > 0 && /\s(?:&|and|व|एवं)\s/i.test(s.t?.en || "")){
      const partsEn = String(s.t.en).split(/\s+(?:&|and)\s+/i);
      const partsHi = String(s.t.hi || s.t.en).split(/\s+(?:व|एवं|और|&)\s+/i);
      const firstIsPest = /thrips|hopper|jassid|aphid|mite|fly|borer|bug|worm|psylla|little[\s\-]*leaf|mycoplasma|phytoplasma|mosaic|ymv|yvmv|leaf[\s\-]*curl|vector|थ्रिप्स|माहू|भुनगा|तेला|मक्खी|सिल्ला|लिटिल|मोज़ेक|मरोड़/i.test(partsEn[0]);
      out.push({
        ...s,
        kind: firstIsPest ? "pest" : "disease",
        t: { en: partsEn[0].trim(), hi: (partsHi[0] || partsEn[0]).trim() },
        meds: firstIsPest ? iracMeds : fracMeds
      });
      out.push({
        ...s,
        id: `${s.id}_part2`,
        kind: firstIsPest ? "disease" : "pest",
        t: { en: partsEn.slice(1).join(" & ").trim(), hi: (partsHi.slice(1).join(" व ") || partsEn.slice(1).join(" & ")).trim() },
        meds: firstIsPest ? fracMeds : iracMeds
      });
      return;
    }

    out.push(s);
  });
  return out;
}

function enrichCropWithDiagnosticCards(rawCrop){
  if(!rawCrop) return null;
  let cards = Array.isArray(rawCrop.cards) ? splitCompoundBioticCards(rawCrop.id, rawCrop.cards) : [];
  if(!rawCrop.isStub && !cards.some(s => s && s.kind === "deficiency")){
    const defDeck = buildDeficiencyDeckForCrop(rawCrop);
    cards = cards.concat(defDeck);
  }
  return { ...rawCrop, cards };
}

function applyCropStateOverride(rawCrop, stCode){
  if(!rawCrop) return null;
  const enriched = enrichCropWithDiagnosticCards(rawCrop);
  const ov = enriched.stateOverrides && enriched.stateOverrides[stCode];
  if(!ov) return enriched;
  return {
    ...enriched,
    info: {
      ...enriched.info,
      var: ov.var || enriched.info.var,
      win: ov.win || enriched.info.win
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
    cards: buildDeficiencyDeckForCrop(catItem)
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

function getActiveInterfaceLangCode(){
  if(window.fpIndicLang && typeof window.fpIndicLang.getCode === "function"){
    const c = window.fpIndicLang.getCode();
    if(c) return c;
  }
  return lang || "hi";
}

function getShareCtaHeading(){
  if(window.fpIndicLang && typeof window.fpIndicLang.getShareCta === "function"){
    return window.fpIndicLang.getShareCta();
  }
  return lang === "hi"
    ? "📲 *असली HD फ़ोटो व पूरी खुराक फ़सल पन्ना पर खोलें:*"
    : "📲 *Open HD Photo & Live Dose on Fasal Panna:*";
}

function dispatchLocalizedWhatsApp(rawMessage){
  if(window.fpOpenLocalizedWhatsApp && typeof window.fpOpenLocalizedWhatsApp === "function"){
    window.fpOpenLocalizedWhatsApp(rawMessage);
    return;
  }
  window.open(`https://wa.me/?text=${encodeURIComponent(rawMessage)}`, "_blank", "noopener");
}

function humanizeShareStage(stg, isHi){
  const s = String(stg || "").trim();
  if(!s) return isHi ? "संपूर्ण फसल अवधि" : "All crop stages";
  if(/DAS/i.test(s)){
    const nums = s.replace(/\s*DAS/i, "").trim();
    return isHi ? `बुवाई के ${nums} दिन` : `${nums} days after sowing`;
  }
  if(/DAT/i.test(s)){
    const nums = s.replace(/\s*DAT/i, "").trim();
    return isHi ? `रोपाई के ${nums} दिन` : `${nums} days after transplanting`;
  }
  if(/DAP/i.test(s)){
    const nums = s.replace(/\s*DAP/i, "").trim();
    return isHi ? `रोपण के ${nums} दिन` : `${nums} days after planting`;
  }
  return s;
}

function cleanShareSymptomText(symTxt, isHi){
  return String(symTxt || "")
    .replace(/\bETL\s*:\s*/gi, isHi ? "कब उपचार करें: " : "When to treat: ")
    .replace(/सीमा\s*:\s*/g, "कब उपचार करें: ")
    .trim();
}

function stripRedundantCheckPrefix(txt){
  return String(txt || "")
    .replace(/^(?:10s\s*(?:Test|Check)|10-सेकंड\s*जांच|10s\s*जांच|Agronomic\s*Rule|प्रमुख\s*नियम|[A-Za-z0-9/-]+\s+Check|[^\s:]+\s+जांच)\s*:\s*/i, "")
    .trim();
}

function humanizeSharePhi(phiStr, isDef, isHi){
  if(isDef || /FCO|0\s*d/i.test(String(phiStr || ""))){
    return isHi
      ? "तुड़ाई प्रतीक्षा: 0 दिन (फसल पोषण सुरक्षित)"
      : "Harvest wait: 0 days (FCO nutrient safe)";
  }
  const clean = String(phiStr || "").replace(/d\b/gi, "").trim();
  if(!clean || /label/i.test(clean)){
    return isHi ? "तुड़ाई प्रतीक्षा: बोतल लेबल अनुसार" : "Harvest wait: As per label";
  }
  return isHi
    ? `कटाई / चारा प्रतीक्षा: ${clean} दिन`
    : `Harvest / fodder wait: ${clean} days`;
}

function formatStructuredDoseLines(s, m, rxProf, tankL, tot, rawArea, unitLabel, a, isHi){
  const techDisp = formatChemDualScript(m.tech);
  const brandsStr = (m.brands || []).slice(0, 3).join(" • ");
  const isNoWater = !m.water || Number(m.water) === 0;
  const tanksNum = m.water ? Math.max(1, Math.ceil((m.water * a) / tankL)) : 0;
  const totalWaterL = m.water ? Math.round(m.water * a) : 0;
  const cleanProto = String(rxProf.protocolLine || "").replace(/^[🌊🌱💧🚿]\s*(?:प्रयोग विधि|स्प्रे दिशा|पर्णीय स्प्रे|Application|Method|Nozzle Target|Foliar Spray)\s*:\s*/i, "").trim();

  const lines = [
    isHi ? "💊 *सटीक दवा एवं प्रयोग विधि*" : "💊 *Recommended Product & Application*",
    isHi ? `• टेक्निकल: *${techDisp}*` : `• Technical: *${techDisp}*`
  ];
  if(brandsStr){
    lines.push(isHi ? `• प्रमुख ब्रांड: ${brandsStr}` : `• Popular Brands: ${brandsStr}`);
  }

  if(m.appMode === "irrigation_sand" || (isNoWater && /sand|Irrig|रेत|सिंचाई/i.test(rxProf.b1Val || ""))){
    lines.push(isHi
      ? `• कुल मात्रा (${rawArea} ${unitLabel}): *${tot} ${m.unit}*`
      : `• Total Dose (${rawArea} ${unitLabel}): *${tot} ${m.unit}*`);
    lines.push(isHi
      ? `• प्रयोग विधि: पंप स्प्रे न करें — *${rxProf.b3Val} नम रेत* में मिलाकर सिंचाई से ठीक पहले भुरकें।`
      : `• How to Apply: Do not spray with pump — mix in *${rxProf.b3Val} moist sand* & broadcast before irrigation.`);
  } else if(m.appMode === "basal_soil" || isNoWater){
    lines.push(isHi
      ? `• कुल मात्रा (${rawArea} ${unitLabel}): *${tot} ${m.unit}*`
      : `• Total Dose (${rawArea} ${unitLabel}): *${tot} ${m.unit}*`);
    lines.push(isHi
      ? `• प्रयोग विधि: ${cleanProto || "पौधों की जड़ कतार के पास नम मिट्टी में देकर हल्की गुड़ाई/सिंचाई करें।"}`
      : `• How to Apply: ${cleanProto || "Place in moist root-zone soil before light hoeing or irrigation."}`);
  } else if(/DRENCH|घोल/i.test(rxProf.b1Lbl || "")){
    lines.push(isHi
      ? `• प्रति ${tankL}L घोल टंकी: *${rxProf.b1Val}* (पंप का नोजल खोलकर)`
      : `• Per ${tankL}L Bucket/Tank: *${rxProf.b1Val}* (remove nozzle cone)`);
    lines.push(isHi
      ? `• कुल मात्रा (${rawArea} ${unitLabel}): *${tot} ${m.unit}* (*${totalWaterL}L पानी* / ${tanksNum} टंकी)`
      : `• Total Needed (${rawArea} ${unitLabel}): *${tot} ${m.unit}* in *${totalWaterL}L water* (${tanksNum} tanks)`);
    lines.push(isHi
      ? `• प्रयोग विधि: ${cleanProto}`
      : `• How to Apply: ${cleanProto}`);
  } else {
    lines.push(isHi
      ? `• प्रति ${tankL}L स्प्रे टंकी: *${rxProf.b1Val}* (${rxProf.b1Sub})`
      : `• Per ${tankL}L Spray Tank: *${rxProf.b1Val}* (${rxProf.b1Sub})`);
    lines.push(isHi
      ? `• कुल मात्रा (${rawArea} ${unitLabel}): *${tot} ${m.unit}* (*${tanksNum} टंकी* / ${totalWaterL}L पानी)`
      : `• Total Needed (${rawArea} ${unitLabel}): *${tot} ${m.unit}* across *${tanksNum} tanks* (${totalWaterL}L water)`);
    if(cleanProto){
      lines.push(isHi ? `• स्प्रे विधि: ${cleanProto}` : `• Spray Tip: ${cleanProto}`);
    }
  }
  return lines.join("\n");
}

function getAppShareBaseUrl(includeLangHash = false){
  const base = getCleanBaseOriginPath();
  const distEn = document.getElementById("dist")?.value || "Jaipur";
  const partner = getActivePartner(distEn);
  let out = base;
  if(partner && partner.fromUrl && partner.shop){
    const qp = new URLSearchParams();
    qp.set("shop", partner.shop);
    if(partner.phone) qp.set("phone", partner.phone);
    if(partner.loc) qp.set("loc", partner.loc);
    out = `${base}?${qp.toString()}`;
  }
  if(includeLangHash){
    return `${out}#state=${encodeURIComponent(stateCode)}&lang=${encodeURIComponent(getActiveInterfaceLangCode())}`;
  }
  return out;
}

function getCropShareUrl(cId){
  return `${getAppShareBaseUrl(false)}#state=${encodeURIComponent(stateCode)}&crop=${encodeURIComponent(cId)}&lang=${encodeURIComponent(getActiveInterfaceLangCode())}`;
}

function buildWholeCropPayload(cId){
  const hi = lang === "hi";
  const c = CROPS.find(x => x.id === cId) || CROPS[0];
  const dist = DISTRICTS.find(d => d.en === document.getElementById("dist").value) || DISTRICTS[0];
  const rawArea = parseFloat(document.getElementById("area").value) || 1;
  const unitSel = document.getElementById("unit").selectedOptions[0];
  const unitMult = parseFloat(unitSel.value) || 1;
  const unitLabel = unitSel.getAttribute(hi ? "data-hi" : "data-en") || "Acre";
  const a = rawArea * unitMult;
  const tankL = parseFloat(document.getElementById("tank").value) || 15;
  const seedKg = (typeof formatSeedDisp === "function") ? formatSeedDisp(c.info.seed, a, c.info.seedUnit) : ((c.info.seed * a).toFixed(c.info.seed < 3 ? 2 : 1) + " kg");
  const url = getCropShareUrl(c.id);

  const fertLines = c.ferts.map(f => {
    const kg = (f.kg * a).toFixed(0);
    const bags = (f.kg * a / f.bag).toFixed(1);
    return `• ${f.n[lang]}: *${kg} kg* (${bags} ${hi ? "बोरी" : "bags"}) — ${f.w[lang]}`;
  }).join("\n");

  const pestLines = c.cards.map((s, idx) => {
    const mIdx = medChoice[s.id] || 0;
    const m = s.meds[mIdx] || s.meds[0];
    const tot = (m.acre * a).toFixed(m.acre < 1 ? 2 : 0);
    const rxP = resolveMedManagementProfile(s, m, tankL, tot, rawArea, unitLabel, a);
    const br = (m.brands || []).slice(0, 2).join(", ");
    const kIco = s.kind === "deficiency" ? "🧪" : (s.kind === "pest" ? "🐛" : "🍄");
    const stgDisp = humanizeShareStage(s.stg, hi);
    return `${idx + 1}. ${kIco} *${s.t[lang]}* (${stgDisp})\n   • ${hi ? "समाधान" : "Solution"}: *${formatChemDualScript(m.tech)}*${br ? ` [${br}]` : ""}\n   • ${hi ? "मात्रा" : "Dose"}: *${rxP.shortDose}* (${hi ? "कुल" : "Total"}: ${tot} ${m.unit})`;
  }).join("\n\n");

  const header = hi
    ? `🌾 *फ़सल पन्ना — संपूर्ण ${c.name.hi} फ़सल गाइड*\n📍 ${dist.hi}, ${getActiveStateName("hi")} • 📐 ${rawArea} ${unitLabel} • 🪣 ${tankL}L टंकी`
    : `🌾 *Fasal Panna — Complete ${c.name.en} Crop Guide*\n📍 ${dist.en}, ${getActiveStateName("en")} • 📐 ${rawArea} ${unitLabel} • 🪣 ${tankL}L Tank`;

  const seedSec = hi
    ? `\n\n🌱 *1. उन्नत किस्में एवं बीज उपचार (${c.info.win})*\n• किस्में: ${c.info.var}\n• कुल बीज: *${seedKg}* (दूरी: ${c.info.spc})\n• बीज उपचार: ${formatChemDualScript(c.info.treat.hi)}`
    : `\n\n🌱 *1. Varieties & Seed Care (${c.info.win})*\n• Varieties: ${c.info.var}\n• Seed Qty: *${seedKg}* (Spacing: ${c.info.spc})\n• Seed Treatment: ${formatChemDualScript(c.info.treat.en)}`;

  const fertSec = hi
    ? `\n\n🧪 *2. खाद एवं उर्वरक तालिका (${rawArea} ${unitLabel})*\n${fertLines}`
    : `\n\n🧪 *2. Fertilizer Schedule (${rawArea} ${unitLabel})*\n${fertLines}`;

  const spraySec = hi
    ? `\n\n🛡️ *3. कीट, रोग व पोषक तत्व प्रबंधन*\n${pestLines}`
    : `\n\n🛡️ *3. Pest, Disease & Nutrient Management*\n${pestLines}`;

  const footer = partnerFooterLine(dist.en);
  const text = header + seedSec + fertSec + spraySec + (footer ? `\n${footer}` : "");
  return {
    mode: "crop",
    title: hi ? `फ़सल पन्ना — संपूर्ण ${c.name.hi} गाइड` : `Fasal Panna — Complete ${c.name.en} Guide`,
    text,
    url,
    cropObj: c,
    ctx: { dist, rawArea, unitLabel, a, tankL, seedKg }
  };
}

function buildAppSharePayload(){
  const hi = lang === "hi";
  const dist = DISTRICTS.find(d => d.en === document.getElementById("dist").value) || DISTRICTS[0];
  const partner = getActivePartner(dist.en);
  const url = getAppShareBaseUrl(true);
  const sampleCrops = CROPS.slice(0, 12).map(x => x.name[lang]).join(", ") + (CROPS.length > 12 ? "..." : "");

  const text = hi
    ? `🌾 *फ़सल पन्ना (Fasal Panna) — स्मार्ट खेती, मंडी व स्प्रे गाइड*\n📍 ${dist.hi}, ${getActiveStateName("hi")}\n\n✅ *40 प्रमुख फ़सलें:* ${sampleCrops}\n✅ *सटीक बीघा / एकड़ हिसाब:* बीज, खाद बोरी व 15L–500L स्प्रे टंकी खुराक\n✅ *असली HD फ़ोटो निदान:* कीट, रोग व पोषक तत्व कमी की तुरंत पहचान\n✅ *लाइव मंडी भाव, मौसम व किसान समुदाय:* 22 भारतीय भाषाओं में निःशुल्क${partner ? `\n\n🏪 *कृषि केंद्र:* ${partner.shop}${partner.loc ? " (" + partner.loc + ")" : ""}` : ""}`
    : `🌾 *Fasal Panna (फ़सल पन्ना) — Smart Crop, Mandi & Spray Guide*\n📍 ${dist.en}, ${getActiveStateName("en")}\n\n✅ *40 Major Crops:* ${sampleCrops}\n✅ *Exact Bigha / Acre Calculator:* Seed rate, fertilizer bags & 15L–500L spray tank doses\n✅ *Real HD Photo Diagnosis:* Instant pest, disease & nutrient deficiency identification\n✅ *Live Mandi Bhav, Spray Weather & Community:* Free in 22 Indian languages${partner ? `\n\n🏪 *Agri Counter:* ${partner.shop}${partner.loc ? " (" + partner.loc + ")" : ""}` : ""}`;

  return {
    mode: "app",
    title: hi ? `फ़सल पन्ना — ${getActiveStateName("hi")} स्मार्ट खेती गाइड` : `Fasal Panna — ${getActiveStateName("en")} Smart Farming App`,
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

  const formattedFull = buildFormattedFullShareText(activeSharePayload);
  document.getElementById("sharePreviewBox").textContent = formattedFull;
  document.getElementById("waDirectLink").href = `https://wa.me/?text=${encodeURIComponent(formattedFull)}`;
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

function getActiveIndicVoiceLocale(){
  const code = (window.fpIndicLang && typeof window.fpIndicLang.getCode === "function")
    ? window.fpIndicLang.getCode()
    : lang;
  const MAP = {
    en:"en-IN", hi:"hi-IN", bn:"bn-IN", mr:"mr-IN", gu:"gu-IN", pa:"pa-IN",
    te:"te-IN", ta:"ta-IN", kn:"kn-IN", ml:"ml-IN", or:"or-IN", as:"as-IN",
    ur:"ur-IN", ne:"ne-NP", mai:"hi-IN", gom:"mr-IN", sa:"hi-IN", doi:"hi-IN",
    sd:"sd-IN", ks:"ur-IN", "mni-Mtei":"bn-IN", brx:"hi-IN", sat:"hi-IN"
  };
  return MAP[code] || (lang === "hi" ? "hi-IN" : "en-IN");
}

let _activeSpeechKey = "";
function stopCropVoice(){
  _activeSpeechKey = "";
  try { if("speechSynthesis" in window) window.speechSynthesis.cancel(); } catch(e){}
  document.querySelectorAll(".fp-voice-pill.on").forEach(b => {
    b.classList.remove("on");
    b.textContent = lang === "hi" ? "🔊 सुनें" : "🔊 Listen";
  });
  if(window.fpIndicLang && typeof window.fpIndicLang.applyGlossaryNow === "function"){
    window.fpIndicLang.applyGlossaryNow();
  }
}
function speakCropVoice(key, txt, btn){
  if(!("speechSynthesis" in window)){ showToast(lang==="hi"?"वॉइस सपोर्ट उपलब्ध नहीं है":"Voice unavailable on this browser"); return; }
  if(_activeSpeechKey === key){ stopCropVoice(); return; }
  stopCropVoice();
  const u = new SpeechSynthesisUtterance(txt);
  u.lang = getActiveIndicVoiceLocale();
  u.rate = u.lang === "en-IN" ? 1.0 : 0.96;
  _activeSpeechKey = key;
  if(btn){
    btn.classList.add("on");
    btn.textContent = lang === "hi" ? "⏹ रोकें" : "⏹ Stop";
    if(window.fpIndicLang && typeof window.fpIndicLang.applyGlossaryNow === "function"){
      window.fpIndicLang.applyGlossaryNow();
    }
  }
  u.onend = stopCropVoice; u.onerror = stopCropVoice;
  window.speechSynthesis.speak(u);
}
function speakSlideByIndex(sIdx, btn){
  const slide = document.querySelectorAll("#slidesHost .slide")[sIdx];
  if(!slide) return;
  const head = slide.querySelector(".headline")?.textContent || "";
  const body = Array.from(slide.querySelectorAll(".insight-txt")).map(x => x.textContent).join(". ");
  const dose = slide.querySelector(".mol-title")?.textContent || "";
  speakCropVoice(`slide_${cropId}_${sIdx}`, `${head}. ${body}. ${dose}`, btn);
}

function openCropShareSheetDirect(){
  if(viewMode === "saved") viewMode = "crop";
  shareMode = "crop";
  refreshShareSheetUI();
  openSheet("shareSheet");
}

function openCropProfileShare(){
  openSheet("fullCropGuideSheet");
}

function renderFullCropGuideSheet(){
  const hi = lang === "hi";
  const activeCId = getActiveShareCropId();
  const c = CROPS.find(x => x.id === activeCId) || CROPS[0];
  const dist = DISTRICTS.find(d => d.en === document.getElementById("dist")?.value) || DISTRICTS[0];
  const rawArea = parseFloat(document.getElementById("area")?.value) || 1;
  const unitSel = document.getElementById("unit")?.selectedOptions?.[0];
  const a = rawArea * (parseFloat(unitSel?.value) || 1);
  const unitLabel = unitSel?.getAttribute(hi ? "data-hi" : "data-en") || (hi ? "एकड़" : "Acre");
  const tankL = parseFloat(document.getElementById("tank")?.value) || 15;
  const seedDisp = formatSeedDisp(c.info.seed, a, c.info.seedUnit);
  const qM = getDistrictMandiQuote(dist.en, c.id);
  const tip = resolveCropSafeZoneTip(c, ZONES[dist.z], dist);

  const titleEl = document.getElementById("fgSheetTitle");
  if(titleEl){
    titleEl.textContent = hi
      ? `${c.icon} संपूर्ण ${c.name.hi} गाइड (${rawArea} ${unitLabel})`
      : `${c.icon} Complete ${c.name.en} Guide (${rawArea} ${unitLabel})`;
  }
  const lBtn = document.getElementById("fgListenBtn");
  if(lBtn){
    lBtn.textContent = hi ? "🔊 सुनें" : "🔊 Listen";
    lBtn.classList.remove("on");
    lBtn.onclick = () => {
      const regTxt = (window.fpIndicLang?.isRegionalActive?.()) ? Array.from(document.querySelectorAll("#fgSheetTitle, #fgSheetBody h4, #fgSheetBody .fp-guide-sec div, #fgSheetBody .fp-pest-item strong")).slice(0, 10).map(x => x.textContent).join(". ") : "";
      speakCropVoice("fg_" + c.id, regTxt || `${c.name[lang]}. ${tip}. ${(c.cards||[]).map(s=>s.t[lang]).join(", ")}`, lBtn);
    };
  }
  const waBtn = document.getElementById("fgWaBtn");
  if(waBtn){
    waBtn.onclick = () => {
      const p = buildWholeCropPayload(c.id);
      dispatchLocalizedWhatsApp(`${p.text}\n\n${getShareCtaHeading()}\n${p.url}`);
    };
  }

  const bodyEl = document.getElementById("fgSheetBody");
  if(!bodyEl) return;
  bodyEl.innerHTML = `
    <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;padding:8px 11px;background:linear-gradient(135deg,#064e3b,#047857);color:#fff;border-radius:12px;margin-bottom:10px;font-size:.77rem">
      <span>📍 <b>${hi?dist.hi:dist.en}, ${stateCode}</b> • ${c.season[lang]} (${c.info.win})</span>
      <span>📊 ${formatInr(qM.modal)}/Q ${qM.msp ? `(MSP ₹${qM.msp})` : ""}</span>
    </div>
    <div class="fp-guide-sec">
      <h4>🌱 ${hi?"1. उन्नत किस्में, बीज दर एवं उपचार":"1. Varieties, Seed Rate & Treatment"}</h4>
      <div style="font-size:.82rem;line-height:1.45">
        <div><b>${hi?"किस्में:":"Varieties:"}</b> ${c.info.var}</div>
        <div style="margin-top:4px"><b>${hi?"कुल बीज:":"Seed:"}</b> ${seedDisp} | <b>${hi?"दूरी:":"Spacing:"}</b> ${c.info.spc} | <b>${hi?"उपज:":"Yield:"}</b> ${c.info.yld[lang]}</div>
        <div style="margin-top:4px"><b>${hi?"बीज उपचार:":"Seed Coat:"}</b> ${formatChemDualScript(c.info.treat[lang])}</div>
        <div style="margin-top:6px;padding:6px 8px;background:#ecfdf5;border-radius:8px;color:#065f46;font-weight:700">💡 ${tip}</div>
      </div>
    </div>
    <div class="fp-guide-sec">
      <h4>🧪 ${hi?`2. खाद एवं उर्वरक (${rawArea} ${unitLabel})`:`2. Fertiliser Schedule (${rawArea} ${unitLabel})`}</h4>
      ${(c.ferts||[]).map(f => `<div style="display:flex;justify-content:space-between;padding:5px 0;border-bottom:1px dashed #cbd5e1;font-size:.81rem"><span><b>${f.n[lang]}</b> <small>• ${f.w[lang]}</small></span><b style="color:#065f46">${(f.kg*a).toFixed(0)} kg (${(f.kg*a/f.bag).toFixed(1)} ${hi?"बोरी":"bag"})</b></div>`).join("")}
    </div>
    <div class="fp-guide-sec" style="margin-bottom:2px">
      <h4>🛡️ ${hi?`3. कीट, रोग व पोषक तत्व निदान (${(c.cards||[]).length})`:`3. Pest, Disease & Nutrient Diagnosis (${(c.cards||[]).length})`}</h4>
      ${(c.cards||[]).map((s, i) => {
        const m = s.meds[medChoice[s.id]||0] || s.meds[0];
        const tot = (m.acre * a).toFixed(m.acre < 1 ? 2 : 0);
        const rxP = resolveMedManagementProfile(s, m, tankL, tot, rawArea, unitLabel, a);
        const pump = rxP.shortDose;
        return `<div class="fp-pest-item ${s.kind}">
          <div style="display:flex;justify-content:space-between;gap:6px;margin-bottom:4px"><strong style="font-size:.86rem">${i+1}. ${s.kind==="deficiency"?"🧪":(s.kind==="pest"?"🐛":"🍄")} ${s.t[lang]}</strong><span style="font-size:.66rem;font-weight:800;background:#f1f5f9;padding:2px 7px;border-radius:99px">${s.stg} • ${s.kind==="deficiency"?"FCO 0d":"PHI "+s.phi}</span></div>
          <div style="font-size:.79rem;margin-bottom:3px"><b>${hi?"पहचान:":"Symptom:"}</b> ${s.sym[lang]}</div>
          <div style="font-size:.79rem;color:#166534;margin-bottom:5px"><b>IPM:</b> ${s.ipm[lang]}</div>
          <div style="background:#f0fdf4;border:1px solid #86efac;border-radius:8px;padding:6px 8px;font-size:.79rem">
            <div style="font-weight:850;color:#064e3b">💊 ${formatChemDualScript(m.tech)} <small>[${m.grp}]</small></div>
            <div style="color:#1e3a8a;font-size:.74rem;margin:2px 0">${hi?"ब्रांड:":"Brands:"} ${(m.brands||[]).join(" • ")}</div>
            <div style="font-weight:850;color:#14532d">🪣 ${pump} &nbsp;|&nbsp; 📐 ${hi?"कुल:":"Total:"} ${tot} ${m.unit}</div>
          </div>
        </div>`;
      }).join("")}
    </div>`;
}

function renderVisualCropGrid(){
  const hi = lang === "hi";
  const dist = DISTRICTS.find(d => d.en === document.getElementById("dist")?.value) || DISTRICTS[0];
  const z = ZONES[dist.z] || Object.values(ZONES)[0];
  const qStr = (document.getElementById("cgSearchInput")?.value || "").trim().toLowerCase();
  const titleEl = document.getElementById("cgSheetTitle");
  if(titleEl) titleEl.textContent = hi ? "🌾 अपनी फ़सल चुनें (सभी 40 फ़सलें)" : "🌾 Choose Your Crop (All 40 Crops)";
  const inp = document.getElementById("cgSearchInput");
  if(inp) inp.placeholder = hi ? "फसल खोजें (मसूर, गेहूं, सरसों, जीरा, टमाटर)..." : "Search any of 40 crops (Masoor, Wheat, Mustard)...";

  const catsEl = document.getElementById("cgCatChips");
  if(catsEl){
    catsEl.innerHTML = getActiveCropCategories().map(cat =>
      `<button type="button" class="cat-chip-opt ${cat.id===cropCategory?'on':''}" onclick="cropCategory='${cat.id}';renderVisualCropGrid();renderAll()">${hi?cat.hi:cat.en}</button>`
    ).join("");
  }
  const pool = qStr ? rankCropsForLocation(z) : getFilteredRankedCrops(z);
  const list = pool.filter(cr => !qStr || `${cr.id} ${cr.name.en} ${cr.name.hi} ${cr.category}`.toLowerCase().includes(qStr));
  const host = document.getElementById("cgGridHost");
  if(host){
    host.innerHTML = list.map(cr => {
      const q = getDistrictMandiQuote(dist.en, cr.id);
      const nm = String(cr.name[lang] || "").replace(/\s*\([^\x29]*\)/g, "").trim();
      return `<button type="button" class="fp-ctile ${cr.id===cropId?'on':''}" data-cid="${cr.id}" onclick="closeSheets();selectCrop('${cr.id}')"><span class="ci">${cr.icon}</span><strong>${nm}</strong><small>${formatInr(q.modal)}/Q</small></button>`;
    }).join("") || `<div style="grid-column:1/-1;padding:18px;text-align:center;color:var(--mut);font-size:.82rem">${hi?"कोई फ़सल नहीं मिली":"No matching crop found"}</div>`;
  }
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

function buildFormattedFullShareText(payload){
  if(!payload) return "";
  const cleanUrl = String(payload.url || "https://fasalpanna.in/").trim();
  const cleanBody = String(payload.text || "")
    .replace(cleanUrl, "")
    .replace(/\n+\s*(?:🔗|🌐|📲)[\s\S]*$/, "")
    .trim();
  return `${cleanBody}\n\n${getShareCtaHeading()}\n${cleanUrl}`;
}

async function shareViaSystem(){
  if(!activeSharePayload) return;
  if(window.fpIndicLang && typeof window.fpIndicLang.localizeActiveSharePayloadAsync === "function"){
    await window.fpIndicLang.localizeActiveSharePayloadAsync();
  }
  const cleanUrl = String(activeSharePayload.url || "https://fasalpanna.in/").trim();
  const cleanBody = String(activeSharePayload.text || "")
    .replace(cleanUrl, "")
    .replace(/\n+\s*(?:🔗|🌐|📲)[\s\S]*$/, "")
    .trim();
  const plainHeading = getShareCtaHeading().replace(/\*/g, "");
  /* Trailing newline ensures Android, iOS & WhatsApp Desktop place the URL on its own clean line! */
  const sysText = `${cleanBody}\n\n${plainHeading}\n`;
  if(navigator.share){
    try {
      await navigator.share({
        title: activeSharePayload.title,
        text: sysText,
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
  if(window.fpIndicLang && typeof window.fpIndicLang.localizeActiveSharePayloadAsync === "function"){
    await window.fpIndicLang.localizeActiveSharePayloadAsync();
  }
  const full = buildFormattedFullShareText(activeSharePayload);
  try {
    await navigator.clipboard.writeText(full);
    showToast(lang==="en" ? "📋 Copied to Clipboard!" : "📋 सलाह कॉपी हो गई!");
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
  if(window.fpIndicLang && typeof window.fpIndicLang.localizeActiveSharePayloadAsync === "function"){
    await window.fpIndicLang.localizeActiveSharePayloadAsync();
  }
  const sl = activeSharePayload.slip;
  const partner = getActivePartner(sl.distEn || sl.dist);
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
  ctx.fillText(`${lang==="hi"?"फ़सल पन्ना":"Fasal Panna"} — ${getActiveStateName(lang)}`, 36, 85);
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
    ctx.fillStyle = s.kind === "deficiency" ? "#d97706" : (s.kind === "pest" ? "#ea580c" : "#7c3aed");
    ctx.fillRect(24, y, 8, 164);

    ctx.fillStyle = s.kind === "deficiency" ? "#92400e" : (s.kind === "pest" ? "#9a3412" : "#5b21b6");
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

const ASSET_VERSION = "2026-12-30-v65.34";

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
    const hi = lang === "hi";
    const dEn = distObj ? distObj.en : (geoState.distEn || "");
    const dDisp = distObj ? (hi ? distObj.hi : distObj.en) : dEn;
    const rawLoc = String(geoState.locality || "").trim();
    const loc = (rawLoc && rawLoc.toLowerCase() !== String(dEn).trim().toLowerCase()) ? `${rawLoc}, ` : "";
    const lbl = hi ? "खेत लोकेशन" : "Field Geo-Tag";
    return `\n📍 ${lbl}: ${loc}${dDisp}, ${getActiveStateName(lang)} (${formatCoordsShort(geoState.lat, geoState.lon)})`;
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
      `<option value="${u.val}" data-en="${u.en}" data-hi="${u.hi}">${lang === "hi" ? u.hi : u.en}</option>`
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
  const optsHtml = finalList.map(d => `<option value="${d.en}">${lang==="en"?d.en:d.hi} (${d.z})</option>`).join("");
  sel.innerHTML = optsHtml;
  if(finalList.some(d => d.en === prev)) sel.value = prev;
  else sel.selectedIndex = 0;

  /* Heal cross-state district drift & mirror options to #v53GeoDistSel inside #geoSheet at 0ms */
  const validDistEn = sel.value || finalList[0]?.en || "";
  if(validDistEn){
    if(geoState && (!geoState.stateCode || geoState.stateCode === stateCode)) geoState.distEn = validDistEn;
    if(prefs) prefs.dist = validDistEn;
  }
  const gDistSel = document.getElementById("v53GeoDistSel");
  if(gDistSel){
    gDistSel.innerHTML = optsHtml;
    gDistSel.value = validDistEn;
  }
}

async function activateStateAndDistrict(targetStateCode, targetDistEn = "", preserveCrop = false){
  const pack = await loadStatePackByCode(targetStateCode);
  activeStatePack = pack;
  stateCode = pack.code;
  ZONES = pack.zones;
  DISTRICTS = pack.districts;
  DISTRICT_APMC_MAP = pack.apmc || {};
  CROPS = rebuildActiveCropsListForState(stateCode);

  /* Discard targetDistEn if it does not belong to targetStateCode's own districts */
  const validTargetDist = (targetDistEn && DISTRICTS.some(d => d.en === targetDistEn)) ? targetDistEn : "";

  populateStateSelectors();
  populateStateBeltsAndUnits(prefs.unit || null);
  populateDist(validTargetDist);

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
  if(document.getElementById("geoSheet")?.classList.contains("open")) refreshGeoSheetUI();

  if(window.FPStore){
    window.FPStore.publish("region", {
      state: stateCode,
      district: dist.en,
      districtHi: dist.hi || dist.en,
      agroZone: dist.z,
      cropId: cropId,
      baseLang: lang
    });
  }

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
  if(document.getElementById("geoSheet")?.classList.contains("open")) refreshGeoSheetUI();

  if(window.FPStore){
    window.FPStore.publish("region", {
      state: stateCode,
      district: dist.en,
      districtHi: dist.hi || dist.en,
      agroZone: dist.z,
      cropId: cropId,
      baseLang: lang
    });
  }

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
  const stLbl = document.querySelector("#geoSheet .form-full label");
  if (stLbl) stLbl.textContent = lang === "en" ? "Select Any Indian State / UT (36)" : "कोई भी भारतीय राज्य / केंद्र शासित प्रदेश चुनें (36)";
  document.getElementById("chkShareGps").checked = !!geoState.stampShares;

  const pill = document.getElementById("geoCoordsPill");
  const dName = `${lang === "en" ? dist.en : dist.hi}, ${getActiveStateName(lang)}`;
  if(isGps){
    const rawLoc = String(geoState.locality || "").trim();
    const isDupLoc = !rawLoc || rawLoc.toLowerCase() === String(dist.en || "").trim().toLowerCase() || rawLoc === String(dist.hi || "").trim();
    const locPrefix = isDupLoc ? "" : `${rawLoc}, `;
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
  const kpiSmalls = document.querySelectorAll("#weatherSheet .wx-kpi small");
  const kpiLbls = lang === "en" ? ["Humidity", "Wind", "6h Rain %", "7d Rain"] : ["नमी", "हवा गति", "6घं वर्षा %", "7-दिन वर्षा"];
  kpiSmalls.forEach((sm, idx) => { if (kpiLbls[idx]) sm.textContent = kpiLbls[idx]; });
  const wxSh = document.getElementById("weatherSheet");
  if (wxSh) {
    const fcHdr = wxSh.querySelector("#wxFc7Rail")?.previousElementSibling;
    if (fcHdr) fcHdr.textContent = lang === "en" ? "📅 7-Day Field Forecast" : "📅 7-दिवसीय खेत मौसम पूर्वानुमान";
    const wxBtns = wxSh.querySelectorAll(".sheet > div:last-child .dbtn");
    if (wxBtns[0]) wxBtns[0].textContent = lang === "en" ? "💬 Share Weather Alert" : "💬 मौसम अलर्ट शेयर करें";
    if (wxBtns[1]) wxBtns[1].textContent = lang === "en" ? "📝 Report Local Hail/Pest" : "📝 ओलावृष्टि / कीट रिपोर्ट";
  }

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
  const hi = lang === "hi";
  const dist = DISTRICTS.find(d => d.en === document.getElementById("dist")?.value) || DISTRICTS[0];
  const cur = wxState.current;
  const wInfo = wmoIconAndText(cur.wmo);
  const p0 = (wxState.phenomena && wxState.phenomena[0]) || null;
  const wxUrl = `${getAppShareBaseUrl(false)}#state=${encodeURIComponent(stateCode)}&sheet=weather&lang=${encodeURIComponent(getActiveInterfaceLangCode())}`;
  const body = hi
    ? `🌦️ *फ़सल पन्ना — खेत मौसम एवं स्प्रे सलाह*\n📍 ${dist.hi}, ${getActiveStateName("hi")}\n\n${wInfo.ic} *ताज़ा मौसम:* ${cur.tempC}°C (${wInfo.hi}) • नमी: ${cur.rh}% • हवा: ${cur.windKmh} km/h\n🛡️ *स्प्रे सलाह:* *${wxState.spray.badgeHi}*\n• ${wxState.spray.reasonHi}\n🌧️ *30-दिन वर्षा रुझान:* ${wxState.rainfallPattern.tagHi}${p0 ? "\n\n⚠️ *विशेष अलर्ट:* " + p0.titleHi + " — " + p0.descHi : ""}`
    : `🌦️ *Fasal Panna — Field Weather & Spray Advisory*\n📍 ${dist.en}, ${getActiveStateName("en")}\n\n${wInfo.ic} *Current Weather:* ${cur.tempC}°C (${wInfo.en}) • Humidity: ${cur.rh}% • Wind: ${cur.windKmh} km/h\n🛡️ *Spray Window:* *${wxState.spray.badgeEn}*\n• ${wxState.spray.reasonEn}\n🌧️ *30-Day Rain Trend:* ${wxState.rainfallPattern.tagEn}${p0 ? "\n\n⚠️ *Field Alert:* " + p0.titleEn + " — " + p0.descEn : ""}`;
  dispatchLocalizedWhatsApp(`${body}\n\n${getShareCtaHeading()}\n${wxUrl}`);
}

/* =======================================================================
   LIVE MANDI BHAV & CCEA MSP ENGINE (All Loaded Crops + District APMC)
   ======================================================================= */
let liveMandiOverrides = safeParseJSON(safeGetRaw("session", "fp_mandi_live_v12"), {});
function formatLiveIstStamp() {
  const now = new Date();
  const dPart = now.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
  const tPart = now.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
  return `${dPart}, ${tPart}`;
}
let mandiSyncStamp = formatLiveIstStamp();

const CALIBRATED_MANDI_REF = {
  wheat:     { modal: 2585, min: 2440, max: 2720, delta: 25,  msp: 2425, mspSeason: "RMS MSP Ref" },
  paddy:     { modal: 2390, min: 2280, max: 2640, delta: 20,  msp: 2369, mspSeason: "KMS Common" },
  maize:     { modal: 2340, min: 2180, max: 2510, delta: 18,  msp: 2225, mspSeason: "KMS MSP Ref" },
  bajra:     { modal: 2640, min: 2420, max: 2810, delta: 15,  msp: 2625, mspSeason: "KMS MSP Ref" },
  mustard:   { modal: 6180, min: 5850, max: 6490, delta: 45,  msp: 5950, mspSeason: "RMS MSP Ref" },
  soybean:   { modal: 4860, min: 4550, max: 5120, delta: 30,  msp: 4892, mspSeason: "KMS MSP Ref" },
  groundnut: { modal: 6680, min: 6250, max: 7140, delta: 55,  msp: 6783, mspSeason: "KMS MSP Ref" },
  gram:      { modal: 5840, min: 5540, max: 6120, delta: 40,  msp: 5650, mspSeason: "RMS MSP Ref" },
  masoor:    { modal: 6520, min: 6200, max: 6850, delta: 35,  msp: 6700, mspSeason: "RMS MSP Ref" },
  guar:      { modal: 5390, min: 5120, max: 5660, delta: -25, msp: 0,    mspSeason: "NCDEX / Spot Ref" }
};

function getCropMandiBase(cId){
  const cObj = CROPS.find(x => x.id === cId) || CROP_CATALOG.find(x => x.id === cId);
  const rawM = (cObj && cObj.mandi) ? cObj.mandi : { modal: 4500, min: 4200, max: 4850, delta: 30, msp: 0, mspSeason: "Spot Ref", yldRange: [8, 14], comm: cId };
  return CALIBRATED_MANDI_REF[cId] ? { ...rawM, ...CALIBRATED_MANDI_REF[cId] } : rawM;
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
  const dShort = lang === "en" ? `${dist.en} APMC` : `${dist.hi} मंडी`;
  const shortCrop = String(c.name[lang] || "").replace(/\s*\([^\x29]*\)/g, "").trim();
  const dtShort = new Date().toLocaleDateString(lang === "hi" ? "hi-IN" : "en-IN", { day: "2-digit", month: "short" });
  const srcShort = q.isLiveApi ? "Agmarknet" : (lang === "en" ? "APMC Ref" : "मंडी संदर्भ");
  const tickerEl = document.getElementById("mandiTickerTxt");
  const deltaEl = document.getElementById("mandiTickerDelta");
  if(tickerEl){
    tickerEl.innerHTML = `<span class="mq-loc-crop">${dShort} • <b>${shortCrop}</b> <small style="opacity:.8">(${dtShort} • ${srcShort})</small> </span><b class="mq-price">${formatInr(q.modal)}/Q</b>`;
  }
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
        <div class="fp-mandi-src">📍 ${lang==="en"?q.apmcEn:q.apmcHi} • 📅 ${(mandiSyncStamp||"").split(",")[0]} • ${q.isLiveApi?(lang==="en"?"🟢 Live Agmarknet":"🟢 लाइव एगमार्कनेट"):(lang==="en"?"📊 APMC / MSP Ref":"📊 मंडी / MSP संदर्भ")}</div>
      </div>
      <div class="mr-right">
        <div class="mr-price">${formatInr(q.modal)}<small style="font-size:.65rem;font-weight:700">/Q</small></div>
        <div class="mr-kg">₹${perKg} / kg</div>
      </div>
    </div>`;
  }).join("");
}

async function syncLiveMandiQuotes(silent = false){
  const btn = document.getElementById("lblMandiSync");
  const dist = DISTRICTS.find(d => d.en === document.getElementById("dist")?.value) || DISTRICTS[0];
  const stNameEn = getActiveStateName("en");
  if(!silent && btn) btn.textContent = lang === "en" ? "Syncing..." : "अपडेट हो रहा...";

  let updatedCount = 0;

  /* 1. Pull live rates from Google Sheets MandiRates / Apps Script Agmarknet proxy */
  if(navigator.onLine && APP_CONFIG.analyticsEndpoint){
    try {
      const ctrl = new AbortController();
      const tm = setTimeout(() => ctrl.abort(), 9000);
      const sep = APP_CONFIG.analyticsEndpoint.includes("?") ? "&" : "?";
      const gasMandiUrl = `${APP_CONFIG.analyticsEndpoint}${sep}action=live_mandi&state=${encodeURIComponent(stateCode)}&district=${encodeURIComponent(dist.en)}${silent ? "" : "&refresh=1"}&_t=${Date.now()}`;
      const res = await fetch(gasMandiUrl, { credentials: "omit", cache: "no-store", redirect: "follow", signal: ctrl.signal });
      clearTimeout(tm);
      if(res && res.ok){
        const j = await res.json();
        if(j && j.ok && j.rates && typeof j.rates === "object"){
          Object.keys(j.rates).forEach(k => {
            const r = j.rates[k];
            const kLow = k.toLowerCase();
            const hit = CROPS.find(c => c.id === kLow || kLow.includes(c.id) || (c.mandi && c.mandi.comm && c.mandi.comm.toLowerCase().includes(kLow)));
            if(hit && r && Number(r.modal) > 150){
              const prev = getCropMandiBase(hit.id);
              liveMandiOverrides[`${stateCode}::${dist.en}::${hit.id}`] = {
                modal: Math.round(Number(r.modal)),
                min: Math.round(Number(r.min) || Number(r.modal) * 0.94),
                max: Math.round(Number(r.max) || Number(r.modal) * 1.05),
                delta: typeof r.delta === "number" ? r.delta : (Math.round(Number(r.modal)) - prev.modal)
              };
              updatedCount++;
            }
          });
        }
      }
    } catch(e){}
  }

  /* 2. Direct data.gov.in Agmarknet API when agmarknetApiKey is configured */
  if(navigator.onLine && APP_CONFIG.agmarknetApiKey){
    try {
      const ctrl2 = new AbortController();
      const tm2 = setTimeout(() => ctrl2.abort(), 8000);
      const url = `https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070?api-key=${encodeURIComponent(APP_CONFIG.agmarknetApiKey)}&format=json&limit=50&filters[state]=${encodeURIComponent(stNameEn)}&filters[district]=${encodeURIComponent(dist.en)}`;
      const res = await fetch(url, { signal: ctrl2.signal });
      clearTimeout(tm2);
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
      }
    } catch(e){}
  }

  if(updatedCount > 0){
    safeSetRaw("session", "fp_mandi_live_v12", JSON.stringify(liveMandiOverrides));
  }

  mandiSyncStamp = formatLiveIstStamp();
  if(btn) btn.textContent = lang === "en" ? "Sync Live" : "ताज़ा भाव";
  if(document.getElementById("mandiSheet")?.classList.contains("open")) renderMandiSheet();
  updateMandiHeaderTicker(dist);

  if(!silent){
    showToast(updatedCount > 0
      ? (lang==="en" ? `✓ Synced ${updatedCount} live mandi rates (${mandiSyncStamp})` : `✓ ${updatedCount} लाइव मंडी भाव अपडेट हुए (${mandiSyncStamp})`)
      : (lang==="en" ? `✓ Checked ${dist.en} APMC & MSP reference (${mandiSyncStamp})` : `✓ ${dist.hi} मंडी व MSP संदर्भ जांचा गया (${mandiSyncStamp})`));
  }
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

  const mandiUrl = `${getAppShareBaseUrl(false)}#state=${encodeURIComponent(stateCode)}&sheet=mandi&lang=${encodeURIComponent(getActiveInterfaceLangCode())}`;
  const hdr = lang === "en"
    ? `📊 *Fasal Panna — ${apmcName} Mandi Bhav*\n📅 ${mandiSyncStamp}\n\n`
    : `📊 *फ़सल पन्ना — ${apmcName} मंडी भाव*\n📅 ${mandiSyncStamp}\n\n`;
  const footer = partnerFooterLine(dist.en);
  dispatchLocalizedWhatsApp(`${hdr}${lines}${footer ? "\n" + footer : ""}\n\n${getShareCtaHeading()}\n${mandiUrl}`);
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
  const activeDispLang = (window.fpIndicLang && window.fpIndicLang.getCode) ? window.fpIndicLang.getCode() : (window.FPStore?.lang || lang);
  prefs = {
    lang, displayLang: activeDispLang, stateCode, belt, cropId, sunlight, flipMode,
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
  const base = getAppShareBaseUrl(false);
  const lCode = getActiveInterfaceLangCode();
  return `${base}#state=${encodeURIComponent(stateCode)}&crop=${encodeURIComponent(cId)}&card=${encodeURIComponent(cardId || "blueprint")}&lang=${encodeURIComponent(lCode)}`;
}

function syncUrlHashQuietly(){
  if(window._fpBootRoutingBusy) return;
  if(document.body.getAttribute("data-vertical") !== "crop" || document.getElementById("fpTabNewsBtn")?.classList.contains("on") || document.getElementById("fpTabVadBtn")?.classList.contains("on")) return;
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

async function applyHashRouteAsync(useBootSnapshot = false){
  const rawH = ((useBootSnapshot && window._fpEntryHash) ? window._fpEntryHash : (window.location.hash || "")).replace(/^#/, "");
  const rawS = (useBootSnapshot && window._fpEntrySearch) ? window._fpEntrySearch : (window.location.search || "");
  if(!rawH && !rawS) return false;
  const hp = new URLSearchParams(rawH);
  const sp = new URLSearchParams(rawS);
  const langParam = (hp.get("lang") || sp.get("lang") || "").trim();
  if(langParam && window.fpIndicLang && typeof window.fpIndicLang.setLanguage === "function" && window.fpIndicLang.getCode() !== langParam){
    setTimeout(() => window.fpIndicLang.setLanguage(langParam), 40);
  }
  const sheetParam = (hp.get("sheet") || sp.get("sheet") || "").toLowerCase();
  if(sheetParam === "mandi") setTimeout(() => openSheet("mandiSheet"), 120);
  else if(sheetParam === "weather") setTimeout(() => openSheet("weatherSheet"), 120);
  else if(sheetParam === "search") setTimeout(() => openSheet("searchSheet"), 120);
  else if(sheetParam === "geo") setTimeout(() => openSheet("geoSheet"), 120);
  else if(sheetParam === "merifasal" || sheetParam === "calendar") setTimeout(() => openMeriFasalFor(), 140);
  else if(sheetParam === "diagnose" || sheetParam === "triage") setTimeout(() => openSymptomTriageStudio(), 140);

  const stParam = (hp.get("state") || sp.get("state") || sp.get("s") || "").toUpperCase();
  const cParam  = (hp.get("crop")  || sp.get("crop")  || sp.get("c") || "").toLowerCase();
  const kParam  = (hp.get("card")  || sp.get("card")  || "");
  const areaParam = parseFloat(hp.get("area") || sp.get("area") || "");

  if(stParam && STATE_REGISTRY.some(s => s.code === stParam) && stParam !== stateCode){
    await activateStateAndDistrict(stParam, "", true);
  }
  if(Number.isFinite(areaParam) && areaParam >= 0.05 && areaParam <= 5000){
    const areaEl = document.getElementById("area");
    const unitEl = document.getElementById("unit");
    if(areaEl) areaEl.value = String(+areaParam.toFixed(2));
    if(unitEl && Array.from(unitEl.options).some(o => o.value === "1")) unitEl.value = "1";
    if(prefs){ prefs.area = String(+areaParam.toFixed(2)); prefs.unit = "1"; }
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
  savePrefs();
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
  const bmTitle = lang === "hi" ? `🔖 *फ़सल पन्ना — सेव किए गए पन्ने (${valid.length})*\n\n` : `🔖 *Fasal Panna — Saved Crop Pages (${valid.length})*\n\n`;
  const combinedWa = bmTitle +
    valid.map((v, i) => `${i+1}. *${v.title}*\n   🏷️ ${v.sub}\n   ${makeCardUrl(v.crop.id, v.cardId)}`).join("\n\n");
  window._fpCombinedSavedWaMsg = combinedWa;
  tb.innerHTML = `
    <button class="dbtn bm-on" style="flex:1;height:36px" onclick="openSavedDeck()">📖 ${lang==="en"?"Flip Saved ("+valid.length+")":"सेव पन्ने पलटें ("+valid.length+")"}</button>
    <button type="button" class="dbtn share" style="flex:1;height:36px" onclick="dispatchLocalizedWhatsApp(window._fpCombinedSavedWaMsg||'')">📲 ${lang==="en"?"Share All":"सभी भेजें"}</button>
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
try { localStorage.removeItem("fp_hd_wiki_v646"); } catch(e){}
const WIKI_FP = "https://commons.wikimedia.org/wiki/Special:FilePath/";

/* 35 Search-Verified Real Field Symptom Photos (Zero Wiki Taxobox Petri Dishes or Pinned Dead Moths!) */
const VERIFIED_SYMPTOM_ATLAS = [
  { key: "wheat_rust", re: /yellow rust|stripe rust|brown rust|\brust\b(?!.*white)/i, file: "Stripe_rust_on_wheat.jpg", lookFile: "Zinc-deficient_maize_plants.jpg", credit: "USDA ARS • Public Domain", markerEn: "Match: Yellow-orange powdery pustule stripes", markerHi: "पहचान: पीले-नारंगी पाउडर वाली समानांतर धारियां" },
  { key: "white_rust", re: /white_rust|white rust|albugo|staghead|सफेद रतुआ/i, file: "Raphanus_sativus,_Albugo_candida-3-JS.jpg", lookFile: "Powdery_Mildew_in_Soyabean_leaves.jpg", credit: "J. Schlaghecken • CC BY-SA 4.0", markerEn: "Match: Raised chalky-white blisters under leaf", markerHi: "पहचान: पत्ती के नीचे उभरे सफेद फफोले" },
  { key: "rice_blast", re: /\bblast\b|magnaporthe|ब्लास्ट/i, file: "Rice_blast_Magnaporthe_grisea.jpg", lookFile: "Zinc-deficient_maize_plants.jpg", credit: "USDA ARS • Public Domain", markerEn: "Match: Spindle eye-shaped lesion with grey centre", markerHi: "पहचान: आंख के आकार का राख-सफेद केंद्र वाला धब्बा" },
  { key: "late_blight", re: /late blight|phytophthora|पछेती झुलसा/i, file: "Phytophthora_infestans_on_potato_leaf.jpg", lookFile: "K-deficient_soyabean_Cedara_2013_02_08_08_24_24_7488.jpg", credit: "M.A. Hansen / Bugwood • CC BY 3.0", markerEn: "Match: Water-soaked dark blotch with pale halo", markerHi: "पहचान: पानी से भीगा गहरा भूरा-काला झुलसा धब्बा" },
  { key: "alternaria_blight", re: /alternaria|early blight|purple blotch|target|अल्टरनेरिया|अगेती झुलसा|बैंगनी धब्बा/i, file: "Alternaria_leaf_blight_(Alternaria_cucumerina)_1436121.jpg", lookFile: "K-deficient_soyabean_Cedara_2013_02_08_08_24_24_7488.jpg", credit: "Clemson / USDA • CC BY 3.0", markerEn: "Match: Dark brown spots with concentric target rings", markerHi: "पहचान: गोल छल्लेदार (निशाने जैसे) भूरे-काले धब्बे" },
  { key: "cercospora_spot", re: /tikka|cercospora|leaf spot|anthracnose|blight|blotch|झुलसा|टिक्का/i, file: "Cercospora_leaf_blight_(CLB).jpg", lookFile: "Sweetgum-leaf-interveinal-chlorosis.jpg", credit: "F. Sautua • CC BY-SA 4.0", markerEn: "Match: Necrotic brown spots with yellow halo", markerHi: "पहचान: पीले घेरे वाले भूरे-काले धब्बे" },
  { key: "powdery_mildew", re: /powdery mildew|chhachhiya|छाछ्या|दहिया/i, file: "Powdery_Mildew_in_Soyabean_leaves.jpg", lookFile: "Downy_and_Powdery_mildew_on_grape_leaf.JPG", credit: "M. Subedi • CC BY-SA 4.0", markerEn: "Match: Dry white floury talcum dust on upper leaf", markerHi: "पहचान: ऊपरी सतह पर सफेद आटे जैसा सूखा पाउडर" },
  { key: "downy_mildew", re: /downy mildew|जोगिया|डाउनी/i, file: "Downy_and_Powdery_mildew_on_grape_leaf.JPG", lookFile: "Powdery_Mildew_in_Soyabean_leaves.jpg", credit: "USDA ARS • Public Domain", markerEn: "Match: Yellow upper patch + downy fuzz underneath", markerHi: "पहचान: ऊपर पीला धब्बा व नीचे रुई जैसी फफूंद" },
  { key: "bacterial_wilt", re: /bacterial wilt|bacterial blight|oily spot|xanthomonas|ralstonia|तेलिया/i, file: "Tomato_Bacterial_wilt_(Pathogen_Ralstonia_solanacearum)_(12091835495).jpg", lookFile: "Tomaquera_amb_Fusarium_HV.JPG", credit: "Scot Nelson • CC0", markerEn: "Match: Rapid green-plant wilting / water-soaked lesion", markerHi: "पहचान: हरे पौधे का अचानक मुरझाना / तैलीय धब्बा" },
  { key: "fusarium_wilt", re: /wilt|root rot|collar rot|rhizome rot|damping|sclerotinia|उकठा|जड़ गलन|सड़न/i, file: "Tomaquera_amb_Fusarium_HV.JPG", lookFile: "Sweetgum-leaf-interveinal-chlorosis.jpg", credit: "V.M.V. Selvas • CC BY-SA 3.0", markerEn: "Match: Drooping foliage with brown inner stem ring", markerHi: "पहचान: पौधा मुरझाना व तने के अंदर भूरी धारी" },

  { key: "termite", re: /\btermite\b|deemak|दीमक/i, file: "Odontotermes_obesus_Termites_Isoptera_(1)_06.jpg", lookFile: "Tomaquera_amb_Fusarium_HV.JPG", credit: "Nikhil More • CC BY-SA 4.0", markerEn: "Match: Cream workers + soil mud galleries on roots", markerHi: "पहचान: जड़ व तने पर मिट्टी की सुरंग व दीमक" },
  { key: "white_grub", re: /white_grub|white grub|holotrichia|सफेद लट/i, file: "Larva_of_Melolontha.jpg", lookFile: "Odontotermes_obesus_Termites_Isoptera_(1)_06.jpg", credit: "Wikimedia • CC BY-SA 4.0", markerEn: "Match: C-shaped white grub chewing underground roots", markerHi: "पहचान: जड़ काटने वाली अंग्रेजी 'C' आकार की सफेद लट" },
  { key: "fall_armyworm", re: /fall armyworm|spodoptera|faw|फॉल आर्मीवर्म/i, file: "Zea_mays_damaged_by_Spodoptera_frugiperda_(200218-0814).jpg", lookFile: "Zinc-deficient_maize_plants.jpg", credit: "Wee Hong • CC BY-SA 4.0", markerEn: "Match: Ragged whorl shot-holes + moist sawdust frass", markerHi: "पहचान: पोंगे में कटे छेद व ताज़ा बुरादे जैसी बीट" },
  { key: "stem_borer", re: /stem borer|shoot.*borer|early shoot|chilo|scirpophaga|तना छेदक/i, file: "Spodoptera_frugiperda_in_stalk_of_Zea_mays.jpg", lookFile: "Tomaquera_amb_Fusarium_HV.JPG", credit: "Wee Hong • CC BY-SA 4.0", markerEn: "Match: Bored stem tunnel + dead-heart central shoot", markerHi: "पहचान: तने के अंदर सुरंग व सूखी बीच की गोभ" },
  { key: "pink_bollworm", re: /pink bollworm|pectinophora|गुलाबी सुंडी/i, file: "Pectinophora_gossypiella_1321029.jpg", lookFile: "Helicoverpa_armigera_larva.jpg", credit: "USDA ARS • Public Domain", markerEn: "Match: Pinkish larva inside rosetted flower / green boll", markerHi: "पहचान: रोज़ेट फूल व टिंडे के अंदर गुलाबी सुंडी" },
  { key: "dbm_cabbage", re: /diamondback|plutella|डायमंडबैक/i, file: "Plutella_xylostella_caterpillar_on_cabbage_(20).jpg", lookFile: "Helicoverpa_armigera_larva.jpg", credit: "Bugwood • CC BY 3.0", markerEn: "Match: Small green tapering larva + windowpane holes", markerHi: "पहचान: पत्ती के नीचे छोटी हरी इल्ली व जालीदार छेद" },
  { key: "tuta_miner", re: /tuta|leaf miner|लीफ माइनर|टूटा/i, file: "Fig5-Leaf-damages-between-upper-and-lower-epidermis-of-a-leaf-by-Tuta-absoluta-in-Ngabobo-village.jpg", lookFile: "Phytophthora_infestans_on_potato_leaf.jpg", credit: "Chidege et al. • CC BY 4.0", markerEn: "Match: Papery translucent blotch mines inside leaf", markerHi: "पहचान: पत्ती की परतों के बीच सफेद झिल्लीदार सुरंग" },
  { key: "fruit_fly", re: /fruit fly|melon fly|bactrocera|फल मक्खी/i, file: "Bactrocera_dorsalis.jpg", lookFile: "Blossom_end_rot.JPG", credit: "USDA ARS • Public Domain", markerEn: "Match: Oviposition sting oozing gum + internal maggots", markerHi: "पहचान: फल पर डंक का गोंद बिंदु व अंदर सफेद इल्ली" },
  { key: "pod_borer", re: /pod borer|fruit borer|helicoverpa|bollworm|semilooper|maruca|caterpillar|सुंडी|फली छेदक|फल छेदक/i, file: "Helicoverpa_armigera_larva.jpg", lookFile: "Blossom_end_rot.JPG", credit: "G. Csoka / Bugwood • CC BY 3.0", markerEn: "Match: Larva thrusting head into circular pod/fruit hole", markerHi: "पहचान: गोल छेद में सिर घुसाकर दाना खाती सुंडी" },
  { key: "mustard_aphid", re: /mustard_aphid|mustard aphid|lipaphis|सरसों.*माहू/i, file: "Lipaphis_erysimi.jpg", lookFile: "Sweetgum-leaf-interveinal-chlorosis.jpg", credit: "Bugwood • CC BY 3.0", markerEn: "Match: Greyish-green soft aphid cluster + honeydew", markerHi: "पहचान: टहनी व फली पर माहू का घना जमाव व चिपचिपापन" },
  { key: "cereal_aphid", re: /cereal_aphid|aphid|chepa|rhopalosiphum|माहू|चेपा/i, file: "Corn_leaf_aphids_(Rhopalosiphum_maidis)_on_maize_(Zea_mays).jpg", lookFile: "Spitskool_stikstofgebrek_(nitrogen_deficiency)_Brassica_oleracea_convar._capitata_var._alba.jpg", credit: "G. Jander / BTI • CC BY-SA 4.0", markerEn: "Match: Sap-sucking aphid colony on leaf & earhead", markerHi: "पहचान: पत्ती व बाली पर रस चूसते माहू का झुंड" },
  { key: "whitefly", re: /whitefly|bemisia|mosaic|ymv|सफेद मक्खी/i, file: "Bemisia_tabaci_under_leaf_of_eggplant.jpg", lookFile: "Sweetgum-leaf-interveinal-chlorosis.jpg", credit: "Wikimedia • CC BY-SA 4.0", markerEn: "Match: Tiny white waxy flies under leaf + yellow mosaic", markerHi: "पहचान: पत्ती के नीचे छोटी सफेद मक्खी व पीला मोज़ेक" },
  { key: "mealybug", re: /mealybug|phenacoccus|मिलीबग/i, file: "Phenacoccus_solenopsis_-_Solenopsis_mealybug_-_Unlu_bit_01.JPG", lookFile: "Powdery_Mildew_in_Soyabean_leaves.jpg", credit: "Z. Cebeci • CC BY-SA 3.0", markerEn: "Match: Cottony white wax-coated clusters on stem nodes", markerHi: "पहचान: तने व गांठों पर रुई जैसे सफेद मिलीबग गुच्छे" },
  { key: "spider_mite", re: /spider_mite|mite|tetranychus|माइट|मकड़ी/i, file: "Tetranychus_urticae_with_silk_threads.jpg", lookFile: "Chili_thrips_damage.jpg", credit: "G. San Martin • CC BY-SA 2.0", markerEn: "Match: Downward curl + fine silk webbing & mites below", markerHi: "पहचान: नीचे मुड़ी पत्ती, तांबे जैसी चमक व महीन जाला" },
  { key: "thrips_curl", re: /thrips_curl|thrips|murda|थ्रिप्स|मुरड़िया/i, file: "Chili_thrips_damage.jpg", lookFile: "Tetranychus_urticae_with_silk_threads.jpg", credit: "M. Borden • CC BY-SA 2.0", markerEn: "Match: Upward boat-curl + silvery rasping streaks", markerHi: "पहचान: ऊपर मुड़ी नाव जैसी पत्ती व चांदी जैसी खुरचन" },
  { key: "bph_hopper", re: /planthopper|bph|nilaparvata|भूरा फुदका/i, file: "Nilaparvata_lugens_-_Brown_planthopper_-_UGA5190055.jpg", lookFile: "Rice_blast_Magnaporthe_grisea.jpg", credit: "Bugwood • CC BY 3.0", markerEn: "Match: Brown hoppers crowded at stem base near water", markerHi: "पहचान: पानी की सतह के पास तने पर भूरे फुदके" },
  { key: "jassid_hopper", re: /jassid|leafhopper|hopper|psylla|तेला|भुनगा|सिल्ला/i, file: "Empoasca_fabae_P1410127a.jpg", lookFile: "Mg_deficiency_Vulindlela_1995-3-30_2018_01_23_2235.jpg", credit: "xpda • CC BY-SA 4.0", markerEn: "Match: Wedge-shaped green nymph walking sideways + edge burn", markerHi: "पहचान: पत्ती के नीचे तिरछा चलने वाला हरा तेला" },

  { key: "calcium_ber", re: /calcium_ber|blossom[-\s]?end|calcium.*rot|ca_pops|तली गलन|पोपली/i, file: "Blossom_end_rot.JPG", lookFile: "Helicoverpa_armigera_larva.jpg", credit: "A13ean • CC BY-SA 3.0", markerEn: "Match: Sunken dry black leathery patch / calcium hunger", markerHi: "पहचान: फल की तली पर सूखा काला दाग / कैल्शियम कमी" },
  { key: "zinc_def", re: /zinc_def|khaira|zinc|white[-\s]?bud|zn_/i, file: "Zinc-deficient_maize_plants.jpg", lookFile: "Stripe_rust_on_wheat.jpg", credit: "A. Manson • CC BY-SA 4.0", markerEn: "Match: Pale yellow-white bands parallel to midrib", markerHi: "पहचान: मुख्य नस के समानांतर पीली-सफेद पट्टी" },
  { key: "potash_def", re: /potash_def|potash|potassium|tip[-\s]?burn|edge scorch/i, file: "K-deficient_soyabean_Cedara_2013_02_08_08_24_24_7488.jpg", lookFile: "Phytophthora_infestans_on_potato_leaf.jpg", credit: "A. Manson • CC BY-SA 4.0", markerEn: "Match: Symmetrical yellowing/scorch along outer leaf edge", markerHi: "पहचान: पुरानी पत्ती के बाहरी किनारों पर समान झुलसन" },
  { key: "magnesium_def", re: /magnesium_def|magnesium|red[-\s]?leaf|lalya/i, file: "Mg_deficiency_Vulindlela_1995-3-30_2018_01_23_2235.jpg", lookFile: "Empoasca_fabae_P1410127a.jpg", credit: "A. Manson • CC BY 4.0", markerEn: "Match: Reddish/yellow interveinal streaks on older leaves", markerHi: "पहचान: पुरानी पत्तियों में हरी नसों के बीच लालिमा/पीलापन" },
  { key: "phosphorus_def", re: /phosphorus_def|phosphorus|purpl/i, file: "Rye_of_phosphorus_deficiency,_symptoms_on_leaves.JPG", lookFile: "Mg_deficiency_Vulindlela_1995-3-30_2018_01_23_2235.jpg", credit: "Agronom • CC BY-SA 3.0", markerEn: "Match: Purplish-red tint on older lower leaves in cold", markerHi: "पहचान: पुरानी निचली पत्तियों पर गहरा बैंगनी-लाल रंग" },
  { key: "boron_def", re: /boron_def|boron|hollow|whiptail/i, file: "Banana_(Musa_sp.)-_Boron_deficiency_and_black_leaf_streak_disease.jpg", lookFile: "Sweetgum-leaf-interveinal-chlorosis.jpg", credit: "Scot Nelson • CC0", markerEn: "Match: Brittle deformed growing tip / hollow stem / poor set", markerHi: "पहचान: विकृत भुरभुरी नई कोंपल / खोखला तना / फूल झड़ना" },
  { key: "nitrogen_def", re: /nitrogen_def|v-yellowing/i, file: "Spitskool_stikstofgebrek_(nitrogen_deficiency)_Brassica_oleracea_convar._capitata_var._alba.jpg", lookFile: "Sweetgum-leaf-interveinal-chlorosis.jpg", credit: "Rasbak • CC BY-SA 3.0", markerEn: "Match: Uniform pale-yellowing starting on oldest bottom leaves", markerHi: "पहचान: सबसे निचली पुरानी पत्तियों का समान पीलापन" },
  { key: "sulphur_iron_chlorosis", re: /sulphur_iron_chlorosis|iron|chloros|sulphur|interveinal/i, file: "Sweetgum-leaf-interveinal-chlorosis.jpg", lookFile: "Bemisia_tabaci_under_leaf_of_eggplant.jpg", credit: "J. Conrad • Public Domain", markerEn: "Match: Sharp dark-green veins on yellow young upper leaf", markerHi: "पहचान: पीली नई ऊपरी पत्ती पर गहरी हरी नसों का जाल" }
];

function candidatePaths(base){
  if(!base || _missingAssets.has(base)) return [];
  return [`./assets/${base}.webp`];
}

function resolveRealHdFieldPhoto(cId, cardObj, activeMed = null){
  if(!cardObj) return { url: "", commonsUrl: "", lookUrl: "", credit: "Field Photo", markerEn: "", markerHi: "" };
  if(Array.isArray(cardObj.photos) && cardObj.photos[0] && !_missingAssets.has(cardObj.photos[0])){
    return { url: cardObj.photos[0], commonsUrl: cardObj.photos[0], lookUrl: cardObj.photos[1] || cardObj.photos[0], credit: "Fasal Panna Field", markerEn: cardObj.t?.en || "", markerHi: cardObj.t?.hi || "" };
  }
  const medCue = (activeMed && isAcaricideMed(activeMed)) ? "spider_mite" : "";
  const primaryKey = cardObj.disorderKey || "";
  let hit = primaryKey ? VERIFIED_SYMPTOM_ATLAS.find(row => row.key === primaryKey) : null;
  if(!hit){
    const hay = `${medCue} ${primaryKey} ${cardObj.id || ""} ${cardObj.t?.en || ""} ${cardObj.t?.hi || ""} ${cardObj.sym?.en || ""}`;
    hit = VERIFIED_SYMPTOM_ATLAS.find(row => row.re.test(hay)) || VERIFIED_SYMPTOM_ATLAS[5];
  }
  return {
    url: `${WIKI_FP}${hit.file}?width=960`,
    commonsUrl: `${WIKI_FP}${hit.file}?width=960`,
    lookUrl: `${WIKI_FP}${hit.lookFile}?width=720`,
    credit: hit.credit,
    markerEn: hit.markerEn,
    markerHi: hit.markerHi
  };
}

/* Maps every selected product (m) to its true field application protocol & 3 metric boxes */
function resolveMedManagementProfile(s, m, tankL, totQty, rawArea, unitLabel, a){
  const hi = lang === "hi";
  const hay = `${m.appMode || ""} ${m.tech || ""} ${m.grp || ""} ${s.organ || ""}`.toLowerCase();
  const isNoWater = !m.water || Number(m.water) === 0;

  if(m.appMode === "irrigation_sand" || (isNoWater && /chlorpyri|fipronil|\bgr\b|granule|cartap|phorate|sand|irrigation/i.test(hay))){
    return {
      isSoil: true,
      shortDose: hi ? `${totQty} ${m.unit} (रेत/सिंचाई में)` : `${totQty} ${m.unit} (Sand/Irrig. mix)`,
      protocolLine: hi ? "🌊 प्रयोग विधि: 20–25 किग्रा नम रेत में मिलाकर सिंचाई से ठीक पहले समान भुरकें" : "🌊 Application: Mix in 20–25 kg moist sand/acre & broadcast right before irrigation",
      b1Lbl: hi ? "प्रयोग विधि" : "METHOD",
      b1Val: hi ? "रेत / सिंचाई" : "Sand / Irrig.",
      b1Sub: hi ? "पंप स्प्रे नहीं" : "No spray pump",
      b2Lbl: hi ? "कुल मात्रा" : "TOTAL DOSE",
      b2Val: `${totQty} ${m.unit}`,
      b2Sub: `${rawArea} ${unitLabel}`,
      b3Lbl: hi ? "वाहक मिश्रण" : "CARRIER MIX",
      b3Val: `${Math.max(10, Math.round(22 * a))} kg`,
      b3Sub: hi ? "नम रेत / खाद" : "Moist sand"
    };
  }
  if(m.appMode === "basal_soil" || isNoWater){
    return {
      isSoil: true,
      shortDose: hi ? `${totQty} ${m.unit} (जड़ मिट्टी में)` : `${totQty} ${m.unit} (Root-zone soil)`,
      protocolLine: hi ? "🌱 प्रयोग विधि: पौधों की जड़ कतार के पास मिट्टी में देकर हल्की गुड़ाई व सिंचाई करें" : "🌱 Application: Place in moist root/pegging band before hoeing or irrigation",
      b1Lbl: hi ? "प्रयोग विधि" : "METHOD",
      b1Val: hi ? "जड़ मिट्टी में" : "Soil Apply",
      b1Sub: hi ? "नमी होने पर" : "Moist furrow",
      b2Lbl: hi ? "कुल मात्रा" : "TOTAL DOSE",
      b2Val: `${totQty} ${m.unit}`,
      b2Sub: `${rawArea} ${unitLabel}`,
      b3Lbl: hi ? "प्रयोग स्थान" : "PLACEMENT",
      b3Val: hi ? "जड़ घेरे में" : "Root Zone",
      b3Sub: s.stg
    };
  }
  if(/drench|collar|rhizome|उकठा|जड़ गलन/i.test(`${m.tech||""} ${s.t?.en||""}`) && (s.organ === "root" || s.organ === "stem")){
    const perBucket = Math.max(1, Math.round((m.acre * tankL) / m.water));
    const buckets = Math.max(1, Math.ceil((m.water * a) / tankL));
    return {
      isSoil: false,
      shortDose: `${perBucket} ${m.unit} / ${tankL}L (${hi ? "जड़ ड्रेंचिंग" : "Drench"})`,
      protocolLine: hi ? "💧 प्रयोग विधि: पंप का नोजल खोलकर तने के आधार (जड़ कॉलर) पर घोल डालें (Drenching)" : "💧 Application: Remove nozzle cone & drench 60–100 ml solution around root collar",
      b1Lbl: `${tankL}L ${hi ? "घोल टंकी" : "DRENCH"}`,
      b1Val: `${perBucket} ${m.unit}`,
      b1Sub: hi ? "नोजल हटाकर" : "Nozzle off",
      b2Lbl: hi ? "कुल मात्रा" : "TOTAL DOSE",
      b2Val: `${totQty} ${m.unit}`,
      b2Sub: `${rawArea} ${unitLabel}`,
      b3Lbl: hi ? "पानी टंकी" : "WATER TANKS",
      b3Val: `${buckets}`,
      b3Sub: `${Math.round(m.water * a)}L ${hi ? "कुल" : "total"}`
    };
  }

  const perPVal = Math.max(1, Math.round((m.acre * tankL) / m.water));
  const tanksNum = Math.max(1, Math.ceil((m.water * a) / tankL));
  const spoonHint = tankL >= 100
    ? (hi ? "मापक कप" : "Measure")
    : (m.unit === "ml" ? `~${(perPVal / 5).toFixed(1)} ${hi ? "चम्मच" : "tsp"}` : `~${(perPVal / 10).toFixed(1)} ${hi ? "स्कूप" : "scoop"}`);
  let placement = hi ? "🚿 पर्णीय स्प्रे: खोखले-शंकु (Hollow-cone) नोजल से पत्तियों को समान भिगोएं" : "🚿 Foliar Spray: Even hollow-cone mist across target foliage";
  if(/planthopper|bph|फुदका/i.test(s.t?.en || "")) placement = hi ? "🚿 स्प्रे दिशा: नोजल को धान के निचले तने (पानी सतह के ऊपर) पर केंद्रित करें" : "🚿 Nozzle Target: Direct spray at lower rice stem base above water line";
  else if(/aphid|thrips|mite|whitefly|mildew|white rust/i.test(s.t?.en || "")) placement = hi ? "🚿 स्प्रे दिशा: शाम 3:30 बाद पत्ती की निचली सतह व नई कोंपलों को भिगोएं" : "🚿 Nozzle Target: Cover leaf undersides & shoot tips after 3:30 PM";

  return {
    isSoil: false,
    shortDose: `${perPVal} ${m.unit} / ${tankL}L`,
    protocolLine: placement,
    b1Lbl: `${tankL}L ${hi ? "टंकी" : "TANK"}`,
    b1Val: `${perPVal} ${m.unit}`,
    b1Sub: spoonHint,
    b2Lbl: hi ? "कुल मात्रा" : "TOTAL DOSE",
    b2Val: `${totQty} ${m.unit}`,
    b2Sub: `${rawArea} ${unitLabel}`,
    b3Lbl: hi ? "पानी टंकी" : "WATER TANKS",
    b3Val: `${tanksNum}`,
    b3Sub: `${Math.round(m.water * a)}L ${hi ? "कुल" : "total"}`
  };
}

/* Text-Free Minimalist Botanical Fallback (Used ONLY when 100% offline with zero browser cache) */
function buildCleanOfflineLeafSvg(s){
  const isDef = s && s.kind === "deficiency";
  const isPest = s && s.kind === "pest";
  const leafFill = isDef ? "#eab308" : "#15803d";
  return `<svg viewBox="0 0 380 166" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="offBg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#052016"/><stop offset="100%" stop-color="#0d3b28"/></linearGradient></defs>
    <rect width="380" height="166" fill="url(#offBg)"/>
    <path d="M95 86 C138 30 242 30 292 82 C242 134 138 134 95 86 Z" fill="${leafFill}" stroke="#86efac" stroke-width="2"/>
    <path d="M98 86 Q194 82 288 82 M138 85 L170 55 M178 84 L212 54 M142 86 L174 114 M182 85 L216 114" stroke="#14532d" stroke-width="3" fill="none" stroke-linecap="round"/>
    ${isPest ? '<circle cx="176" cy="74" r="8" fill="#052016" stroke="#fde047" stroke-width="1.5"/><circle cx="212" cy="92" r="6.5" fill="#052016" stroke="#fde047" stroke-width="1.5"/>' : ''}
    ${(!isDef && !isPest) ? '<circle cx="168" cy="74" r="9" fill="#78350f" stroke="#facc15" stroke-width="2.5"/><circle cx="214" cy="92" r="7.5" fill="#78350f" stroke="#facc15" stroke-width="2.5"/>' : ''}
  </svg>`;
}

function organHeroSvg(s){
  return buildCleanOfflineLeafSvg(s);
}

function inferVisualSwatchesForCard(s){
  const hay = `${s.kind || ""} ${s.organ || ""} ${s.t?.en || ""} ${s.sym?.en || ""} ${s.t?.hi || ""}`.toLowerCase();
  const out = [];
  if(s.kind === "deficiency" || /yellow|chloros|pale|purple|red|lalya|scorch|burn|stripe|khaira|white[-\s]?bud|bleach/.test(hay)) out.push("yellow");
  if(/spot|rust|blight|mildew|powdery|pustule|blister|blotch|blast|tikka|oily|ring|smut/.test(hay)) out.push("spots");
  if(s.kind === "pest" || /curl|hole|borer|worm|aphid|thrips|mite|whitefly|hopper|jassid|frass|web|maggot|bug|whiptail/.test(hay)) out.push("curl");
  if(/termite|deemak|grub|wilt|rot|root|collar|pod|fruit|boll|curd|crack|ber\b|drop|pops/.test(hay) || s.organ === "root" || s.organ === "pod") out.push("podroot");
  if(!out.length) out.push("spots");
  return out;
}

/* Priority-ordered 10-second hands-on field check */
function infer10sFieldTestForCard(s){
  if(s.kind === "deficiency") return s.ipm;
  const hay = `${s.disorderKey || ""} ${s.id || ""} ${s.t?.en || ""} ${s.sym?.en || ""}`.toLowerCase();
  if(/termite|deemak|grub|दीमक|लट/.test(hay)){
    return {
      en: "Pull-Stem Root Check: Pull a drying stem—severed roots & soil mud galleries confirm termites/grubs (drought keeps roots intact).",
      hi: "पौधा-खींच जांच: सूखता पौधा खींचने पर जड़ कटी व मिट्टी की सुरंग दिखे तो दीमक/सफेद लट है (सूखे में जड़ साबुत रहती है)।"
    };
  }
  if(/white_rust|white rust|downy|powdery|mildew|छाछ्या|सफेद रतुआ|जोगिया/.test(hay)){
    return {
      en: "Morning Leaf-Flip Check: Flip leaf in morning dew to spot raised chalky blisters or floury fungal coat underneath.",
      hi: "सुबह पत्ती-पलट जांच: ओस में पत्ती पलटकर निचली सतह पर सफेद उभरे फफोले या चूर्णी फफूंद देखें।"
    };
  }
  if(/rust|रतुआ/.test(hay)){
    return {
      en: "Thumb-Rub Spore Check: Rub stripe with thumb—orange-yellow spore dust stains finger (nutrient yellowing leaves zero powder).",
      hi: "अंगूठा-रगड़ जांच: पत्ती को अंगूठे से रगड़ने पर पीला-नारंगी पाउडर अंगुली पर लगता है (पोषक कमी में पाउडर नहीं लगता)।"
    };
  }
  if(/wilt|rot|collar|उकठा|गलन|सड़न/.test(hay)){
    return {
      en: "Stem-Split Check: Slice lower stem lengthwise—brown inner vascular ring confirms fungal wilt rather than dry soil.",
      hi: "तना-चीर जांच: निचला तना लंबाई में चीरने पर अंदर भूरी-काली धारी उकठा रोग की पुष्टि करती है।"
    };
  }
  if(/spider_mite|mite|माइट|मकड़ी/.test(hay)){
    return {
      en: "Downward-Curl & Webbing Check: Leaf edges curl DOWNWARD (inverted boat) with bronzed underside & fine silk webbing.",
      hi: "उल्टी-नाव जांच: माइट में पत्ती नीचे की ओर मुड़ती है व निचली सतह तांबे जैसी चमकदार/जालेदार होती है।"
    };
  }
  if(/thrips|mite|aphid|whitefly|jassid|hopper|psylla|माहू|चेपा|थ्रिप्स|तेला/.test(hay)){
    return {
      en: "White-Paper Tap Check: Tap shoot 3 times over white paper/palm—tiny live nymphs crawl & honeydew feels sticky.",
      hi: "सफेद कागज झाड़ जांच: टहनी को सफेद कागज/हथेली पर झाड़ने पर सूक्ष्म जीवित कीट चलते दिखेंगे।"
    };
  }
  return {
    en: "Frass & Border Check: Inspect 5 border + 5 inner plants for fresh bore-hole frass pellets or concentric target rings.",
    hi: "5+5 पौधा जांच: मेड़ व बीच के 5-5 पौधों में ताज़ा छेद/बीट या छल्लेदार धब्बे जांचें।"
  };
}

function stripLeadingParenNote(txt){
  return String(txt || "").split(/\x28/)[0].trim();
}

/* =======================================================================
   CLEAN 1-BAR REAL-HD PHOTO TRIAGE & 2-MODE PHOTO LIGHTBOX
   ======================================================================= */
let triageCropId = "";
let triageSwatch = "all";
let activeCompareCtx = { cropId: "", cardId: "", angleIdx: 1, zoomed: false };

async function openSymptomTriageStudio(prefCropId = ""){
  triageCropId = prefCropId || cropId || "wheat";
  await ensureCropLoaded(triageCropId, stateCode);
  CROPS = rebuildActiveCropsListForState(stateCode);
  openSheet("symptomTriageSheet");
  if(window.fpAnalytics && typeof window.fpAnalytics.track === "function"){
    window.fpAnalytics.track("symptom_triage_open", { crop: triageCropId });
  }
}

async function onTriageCropChange(newCid){
  triageCropId = newCid;
  await ensureCropLoaded(newCid, stateCode);
  CROPS = rebuildActiveCropsListForState(stateCode);
  if(newCid !== cropId){
    cropId = newCid;
    curSlide = 0;
    savePrefs();
    renderAll();
  }
  renderSymptomTriageSheet();
}

function resetSymptomTriageFilters(){
  triageSwatch = "all";
  renderSymptomTriageSheet();
}

function renderSymptomTriageSheet(){
  const hi = lang === "hi";
  if(!triageCropId) triageCropId = cropId || "wheat";
  const c = CROPS.find(x => x.id === triageCropId) || CROPS[0];
  triageCropId = c.id;

  const dist = DISTRICTS.find(d => d.en === document.getElementById("dist")?.value) || DISTRICTS[0];
  const z = ZONES[dist.z] || Object.values(ZONES)[0];
  const rawArea = parseFloat(document.getElementById("area")?.value) || 1;
  const unitSel = document.getElementById("unit")?.selectedOptions?.[0];
  const unitLbl = unitSel?.getAttribute(hi ? "data-hi" : "data-en") || (hi ? "एकड़" : "Acre");
  const a = rawArea * (parseFloat(unitSel?.value) || 1);
  const tankL = parseFloat(document.getElementById("tank")?.value) || 15;
  const mfSum = buildMeriFasalSummary(c.id);

  document.getElementById("stSheetTitle").textContent = hi
    ? "🩺 असली फोटो से रोग, कीट व पोषण पहचानें"
    : "🩺 Real-Photo Symptom & Nutrient Finder";
  document.getElementById("stCropPickLbl").textContent = hi ? "फ़सल:" : "Crop:";
  document.getElementById("stAskExpertBtnTxt").textContent = hi ? "विशेषज्ञ से पूछें" : "Ask Agronomist";
  document.getElementById("stFullGuideBtnTxt").textContent = hi ? "संपूर्ण गाइड" : "Full Crop Guide";

  const cSel = document.getElementById("stCropSel");
  if(cSel){
    cSel.innerHTML = rankCropsForLocation(z).map(cr =>
      `<option value="${cr.id}" ${cr.id===c.id?'selected':''}>${cr.icon} ${cr.name[lang]}</option>`
    ).join("");
  }

  const metaPill = document.getElementById("stCtxMetaPill");
  if(metaPill){
    const dasPart = mfSum ? (hi ? `🌱 ${mfSum.das} दिन` : `🌱 Day ${mfSum.das} DAS`) : c.season[lang];
    metaPill.textContent = `${dasPart} • ${Math.round(wxState.current.tempC)}°C`;
  }

  const swatches = [
    { id: "all",     ic: "✨", en: "All Photos",          hi: "सभी फोटो" },
    { id: "yellow",  ic: "🟡", en: "Yellow / Red Leaf",   hi: "पीलापन / लाल पत्ती" },
    { id: "spots",   ic: "🟤", en: "Spots / Rust / Mold", hi: "धब्बे / रतुआ / पाउडर" },
    { id: "curl",    ic: "🌀", en: "Curl / Insects",      hi: "मरोड़िया / कीट-सुंडी" },
    { id: "podroot", ic: "🍅", en: "Root / Wilt / Fruit", hi: "जड़ / उकठा / फल-फली" }
  ];
  const swRail = document.getElementById("stSwatchRail");
  if(swRail){
    swRail.innerHTML = swatches.map(sw => `
      <button type="button" class="st-sw-chip ${triageSwatch===sw.id?'on':''}" onclick="triageSwatch='${sw.id}';renderSymptomTriageSheet()">
        <span>${sw.ic}</span><span>${hi?sw.hi:sw.en}</span>
      </button>`).join("");
  }

  const scored = (c.cards || []).map((s, idx) => {
    const swList = inferVisualSwatchesForCard(s);
    let score = triageSwatch === "all" ? 3 : (swList.includes(triageSwatch) ? 8 : 0);
    let dasMatched = false;
    if(mfSum && mfSum.das >= 0){
      const [ps, pe] = parseStageDayRange(s.stg, 15, 90);
      if(mfSum.das >= (ps - 5) && mfSum.das <= (pe + 7)){ score += 2; dasMatched = true; }
    }
    return { s, slideIdx: idx + 1, score, dasMatched };
  }).filter(it => it.score > 0).sort((a, b) => b.score - a.score);

  const finalResults = scored.length ? scored : (c.cards || []).map((s, idx) => ({ s, slideIdx: idx + 1, score: 1, dasMatched: false }));

  document.getElementById("stResultsHost").innerHTML = finalResults.map((it, rIdx) => {
    const s = it.s;
    const m = s.meds[medChoice[s.id] || 0] || s.meds[0];
    const tot = (m.acre * a).toFixed(m.acre < 1 ? 2 : 0);
    const rxProf = resolveMedManagementProfile(s, m, tankL, tot, rawArea, unitLbl, a);
    const hd = resolveRealHdFieldPhoto(c.id, s, m);
    const kLbl = s.kind === "deficiency"
      ? (hi ? "🧪 पोषण कमी" : "🧪 Nutrient")
      : (s.kind === "pest" ? (hi ? "🐛 कीट" : "🐛 Pest") : (hi ? "🍄 रोग" : "🍄 Disease"));

    return `<div class="st-rcard ${rIdx===0 && triageSwatch!=='all' ? 'top-hit' : ''}">
      <div class="st-rcard-top">
        <div class="st-rthumb" onclick="openDiagCompareFor('${c.id}','${s.id}',1)">
          <img src="${hd.url}" alt="${s.t.en}" loading="lazy" onerror="this.style.display='none';this.nextElementSibling.style.display='block'">
          <div style="display:none;width:100%;height:100%">${buildCleanOfflineLeafSvg(s)}</div>
          <span class="st-rthumb-tag">🔍 HD</span>
        </div>
        <div style="min-width:0">
          <div class="st-rbadges">
            <span class="st-kbadge ${s.kind}">${kLbl}</span>
            <span style="font-size:.62rem;font-weight:800;color:#64748b">${s.stg}</span>
            ${it.dasMatched ? `<span class="st-das-hit">✓ ${hi?"सक्रिय अवस्था":"Current Stage"}</span>` : ""}
          </div>
          <div style="font-size:.86rem;font-weight:900;color:#0f172a;line-height:1.25;margin-bottom:3px">${s.t[lang]}</div>
          <div style="font-size:.73rem;color:#065f46;font-weight:800;margin-bottom:2px">🎯 ${hi ? hd.markerHi : hd.markerEn}</div>
          <div style="font-size:.73rem;color:#334155;line-height:1.34;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">${s.sym[lang]}</div>
        </div>
      </div>
      <div class="st-rrx-bar">
        <div style="min-width:0;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">
          <b style="color:#064e3b">💊 ${formatChemDualScript(m.tech)}</b> <span style="color:#1e3a8a;font-weight:800">• ${rxProf.shortDose}</span>
        </div>
        <div style="display:flex;gap:5px;flex-shrink:0">
          <button type="button" class="dbtn" style="height:29px;padding:0 8px;font-size:.68rem;width:auto" onclick="openDiagCompareFor('${c.id}','${s.id}',2)">⚖️ ${hi?"तुलना":"Compare"}</button>
          <button type="button" class="dbtn share" style="height:29px;padding:0 10px;font-size:.69rem;width:auto" onclick="jumpToCropSlide('${c.id}',${it.slideIdx})">${hi?"खुराक →":"Dose →"}</button>
        </div>
      </div>
    </div>`;
  }).join("");

  if (window.fpIndicLang && window.fpIndicLang.refreshNow) window.fpIndicLang.refreshNow(20);
}

async function openDiagCompareFor(cId, cardId, startAngle = 1){
  await ensureCropLoaded(cId, stateCode);
  CROPS = rebuildActiveCropsListForState(stateCode);
  activeCompareCtx = { cropId: cId, cardId, angleIdx: startAngle === 2 ? 2 : 1, zoomed: false };
  openSheet("diagCompareSheet");
  if(window.fpAnalytics && typeof window.fpAnalytics.track === "function"){
    window.fpAnalytics.track("diag_compare_open", { crop: cId, card: cardId });
  }
}

function toggleDiagCompareZoom(){
  activeCompareCtx.zoomed = !activeCompareCtx.zoomed;
  renderDiagCompareSheet();
}

function renderDiagCompareSheet(){
  const hi = lang === "hi";
  const c = CROPS.find(x => x.id === (activeCompareCtx.cropId || cropId)) || CROPS[0];
  const cardIdx = (c.cards || []).findIndex(x => x.id === activeCompareCtx.cardId);
  const s = cardIdx >= 0 ? c.cards[cardIdx] : (c.cards || [])[0];
  if(!s) return;
  const slideIdx = cardIdx >= 0 ? cardIdx + 1 : 1;

  const rawArea = parseFloat(document.getElementById("area")?.value) || 1;
  const unitSel = document.getElementById("unit")?.selectedOptions?.[0];
  const a = rawArea * (parseFloat(unitSel?.value) || 1);
  const unitLbl = unitSel?.getAttribute(hi ? "data-hi" : "data-en") || (hi ? "एकड़" : "Acre");
  const tankL = parseFloat(document.getElementById("tank")?.value) || 15;
  const m = s.meds[medChoice[s.id] || 0] || s.meds[0];
  const tot = (m.acre * a).toFixed(m.acre < 1 ? 2 : 0);
  const rxProf = resolveMedManagementProfile(s, m, tankL, tot, rawArea, unitLbl, a);
  const fTest = infer10sFieldTestForCard(s);
  const hd = resolveRealHdFieldPhoto(c.id, s, m);
  const mode = activeCompareCtx.angleIdx === 2 ? 2 : 1;

  document.getElementById("dcSheetTitle").textContent = `${s.kind==="deficiency"?"🧪":(s.kind==="pest"?"🐛":"🍄")} ${s.t[lang]}`;
  document.getElementById("dcOpenPannaTxt").textContent = hi ? "खुराक पन्ने पर जाएं" : "Back to Dose Card";
  document.getElementById("dcAskExpertTxt").textContent = hi ? "विशेषज्ञ से पूछें" : "Ask Agronomist";

  document.getElementById("dcAngleTabs").innerHTML = `
    <button type="button" class="dc-seg-btn ${mode===1?'on':''}" onclick="activeCompareCtx.angleIdx=1;activeCompareCtx.zoomed=false;renderDiagCompareSheet()">📷 ${hi?"असली HD लक्षण फोटो":"HD Field Photo"}</button>
    <button type="button" class="dc-seg-btn ${mode===2?'on':''}" onclick="activeCompareCtx.angleIdx=2;activeCompareCtx.zoomed=false;renderDiagCompareSheet()">⚖️ ${hi?"भ्रम तुलना (✓ बनाम ✕)":"vs. Look-Alike"}</button>
  `;

  const host = document.getElementById("dcDetailsHost");
  if(mode === 1){
    host.innerHTML = `
      <div class="dc-hd-stage ${activeCompareCtx.zoomed?'zoom2x':''}" onclick="toggleDiagCompareZoom()">
        <img src="${hd.url}" alt="${s.t.en}" onerror="this.style.display='none';this.nextElementSibling.style.display='block'">
        <div style="display:none;width:100%;height:100%">${buildCleanOfflineLeafSvg(s)}</div>
        <span class="hero-marker-tag">🎯 ${hi ? hd.markerHi : hd.markerEn} • ${activeCompareCtx.zoomed ? "1×" : "2× 🔍"}</span>
      </div>
      <div class="st-ftest-line">
        🔬 <b>${hi ? "10-सेकंड खेत पहचान:" : "10-Second Field Check:"}</b> ${fTest[lang]}
      </div>
      <div class="dc-rx-chip">
        <div>
          <div>💊 <b>${formatChemDualScript(m.tech)}</b></div>
          <div style="font-size:.71rem;color:#065f46;font-weight:800;margin-top:2px">${rxProf.protocolLine}</div>
        </div>
        <span style="color:#1e3a8a;font-weight:900">${rxProf.shortDose} • ${rawArea} ${unitLbl}: ${tot} ${m.unit}</span>
      </div>`;
  } else {
    const shortLookTitle = stripLeadingParenNote(String(s.look[lang] || "").replace(/^(Not |नहीं |छाछ्या से अलग )/i, "")) || (hi ? "भ्रम वाला लक्षण" : "Look-Alike");
    host.innerHTML = `
      <div class="dc-split-photos">
        <div class="dc-pcard yes">
          <div class="dc-pcard-media">
            <img src="${hd.url}" alt="${s.t.en}" onerror="this.style.display='none';this.nextElementSibling.style.display='block'">
            <div style="display:none;width:100%;height:100%">${buildCleanOfflineLeafSvg(s)}</div>
            <span class="dc-pcard-badge">✓ ${hi ? "सही पहचान" : "THIS SYMPTOM"}</span>
          </div>
          <div class="dc-pcard-cap"><b style="color:#065f46;display:block;margin-bottom:3px">${s.t[lang]}</b>${s.sym[lang]}</div>
        </div>
        <div class="dc-pcard no">
          <div class="dc-pcard-media">
            <img src="${hd.lookUrl}" alt="${shortLookTitle}" onerror="this.style.display='none';this.nextElementSibling.style.display='block'">
            <div style="display:none;width:100%;height:100%">${buildCleanOfflineLeafSvg({ kind: s.kind === 'deficiency' ? 'disease' : 'deficiency' })}</div>
            <span class="dc-pcard-badge">✕ ${hi ? "भ्रम न करें" : "LOOK-ALIKE"}</span>
          </div>
          <div class="dc-pcard-cap"><b style="color:#991b1b;display:block;margin-bottom:3px">${shortLookTitle}</b>${s.look[lang]}</div>
        </div>
      </div>
      <div class="st-ftest-line">
        🔬 <b>${hi ? "10 सेकंड में अंतर कैसे पहचानें:" : "How to Confirm in 10 Seconds:"}</b> ${fTest[lang]}
      </div>`;
  }

  const lBtn = document.getElementById("dcListenBtn");
  if(lBtn){
    lBtn.textContent = hi ? "🔊 सुनें" : "🔊 Listen";
    lBtn.classList.remove("on");
    lBtn.onclick = () => speakCropVoice("dc_" + s.id, `${s.t[lang]}. ${s.sym[lang]}. ${fTest[lang]}. ${rxProf.protocolLine}`, lBtn);
  }
  document.getElementById("dcOpenPannaBtn").onclick = () => jumpToCropSlide(c.id, slideIdx);
  document.getElementById("dcAskExpertBtn").onclick = () => escalateDiagnosisToCommunity(c.id, s.id);

  if (window.fpIndicLang && window.fpIndicLang.refreshNow) window.fpIndicLang.refreshNow(20);
}

function escalateDiagnosisToCommunity(cId = "", cardId = ""){
  const hi = lang === "hi";
  const targetCid = cId || triageCropId || cropId || "wheat";
  const c = CROPS.find(x => x.id === targetCid) || CROPS[0];
  const s = cardId ? (c.cards || []).find(x => x.id === cardId) : null;
  const dist = DISTRICTS.find(d => d.en === document.getElementById("dist")?.value) || DISTRICTS[0];
  const mfSum = buildMeriFasalSummary(c.id);
  const ageTxt = mfSum ? (hi ? `${mfSum.das} दिन (बुवाई ${mfSum.plot.sowDate})` : `Day ${mfSum.das} DAS (Sown ${mfSum.plot.sowDate})`) : c.season[lang];
  const wxTxt  = `${Math.round(wxState.current.tempC)}°C, RH ${wxState.current.rh}%`;

  const promptTxt = hi
    ? `🩺 खेत लक्षण पहचान सलाह — ${c.name.hi}\n📍 ${dist.hi}, ${stateCode} | 🌱 फसल आयु: ${ageTxt} | 🌦️ मौसम: ${wxTxt}\n${s ? "• संभावित मिलान: " + s.t.hi + " बनाम " + stripLeadingParenNote(s.look.hi) + "\n" : ""}\n📸 (कृपया 2 स्पष्ट फोटो जोड़ें: 1. पत्ती का क्लोज़-अप, 2. पूरे पौधे की फोटो)\nकृपया सही पहचान व खुराक बताएं। #CropDiagnosis #${c.id}`
    : `🩺 Field Symptom Diagnosis Check — ${c.name.en}\n📍 ${dist.en}, ${stateCode} | 🌱 Crop Stage: ${ageTxt} | 🌦️ Weather: ${wxTxt}\n${s ? "• Comparing: " + s.t.en + " vs. " + stripLeadingParenNote(s.look.en) + "\n" : ""}\n📸 (Attach 2 clear field photos: 1. Close-up of affected leaf, 2. Whole plant & row)\nVerified agronomists & peers, please confirm diagnosis & tank dose. #CropDiagnosis #${c.id}`;

  closeSheets();
  if(window.fpSwitchVertical) window.fpSwitchVertical("vad");
  else if(window.fpVadSambad && window.fpVadSambad.open) window.fpVadSambad.open();

  setTimeout(() => {
    if(window.fpVadSambad && window.fpVadSambad.openComposerWithPreset){
      window.fpVadSambad.openComposerWithPreset("text", { text: promptTxt, intent: "advice", topic: "pest" });
    } else if(window.fpVadSambad && window.fpVadSambad.openComposer){
      window.fpVadSambad.openComposer("text");
    }
  }, 140);
}
window.openSymptomTriageStudio = openSymptomTriageStudio;
window.openDiagCompareFor = openDiagCompareFor;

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
  if(!window.fpIndicLang){
    const lb = document.getElementById("langBtn");
    if(lb) lb.textContent = lang==="en" ? "हिं" : "EN";
  }
  document.getElementById("appTitle").textContent = lang==="en" ? APP_CONFIG.appNameEn : APP_CONFIG.appNameHi;
  const mi = document.getElementById("lblMiniInstall"); if(mi) mi.textContent = lang==="en" ? "Install App" : "ऐप इंस्टॉल";
  
  const gm = document.getElementById("lblGpsDetectMini"); if(gm) gm.textContent = lang==="en" ? "Auto-Detect GPS" : "GPS से पहचानें";
  document.getElementById("shBmTitle").textContent = lang==="en" ? "🔖 Saved Fasal Panna Pages" : "🔖 सेव किए गए फ़सल पन्ने";
  const sHdr = document.querySelector("#searchSheet .sheet-hdr h3");
  if(sHdr) sHdr.textContent = lang==="en" ? "🔍 All Crops, Brands, Pests & Diseases" : "🔍 सभी 40 फ़सलें, किस्में, कीट व दवा खोजें";
  const qInp = document.getElementById("qInput");
  if(qInp) qInp.placeholder = lang==="en" ? "Search @username, 40 crops, hybrids, molecules..." : "@username, फसल, किस्म या दवा ब्रांड खोजें...";
  const fbHdr = document.querySelector("#feedbackSheet .sheet-hdr h3");
  if(fbHdr) fbHdr.textContent = lang==="en" ? "💬 Ask Crop Query / Request a Crop" : "💬 फ़सल सवाल पूछें / नई फ़सल जोड़ें";
  const dlHdr = document.querySelector("#dealerSheet .sheet-hdr h3");
  if(dlHdr) dlHdr.textContent = lang==="en" ? "🏪 Counter Co-Branding Link Builder" : "🏪 कृषि केंद्र सह-ब्रांडेड लिंक बनाएं";
  syncMeriFasalQuickLabels();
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
window.fpSetCoreBaseLang = function(targetBase){
  const cleanBase = targetBase === "hi" ? "hi" : "en";
  if(lang !== cleanBase){
    lang = cleanBase;
  }
  syncChromeLanguage();
  populateDist();
  saveAndRebuild();
};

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
  } else if(id==="fullCropGuideSheet"){
    renderFullCropGuideSheet();
  } else if(id==="cropGridSheet"){
    const cgInp = document.getElementById("cgSearchInput");
    if(cgInp) cgInp.value = "";
    renderVisualCropGrid();
  } else if(id==="meriFasalSheet"){
    renderMeriFasalSheet();
  } else if(id==="symptomTriageSheet"){
    renderSymptomTriageSheet();
  } else if(id==="diagCompareSheet"){
    renderDiagCompareSheet();
  }
  if (typeof window._fpSyncPivotUINow === "function") window._fpSyncPivotUINow();
  if (window.fpIndicLang && window.fpIndicLang.refreshNow) window.fpIndicLang.refreshNow(20);
}
function closeSheets(){
  stopCropVoice();
  document.querySelectorAll(".sheet-backdrop").forEach(s => s.classList.remove("open"));
  if (typeof window._fpSyncPivotUINow === "function") window._fpSyncPivotUINow();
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

function switchMed(cardId, idx){
  const sw = document.getElementById("stageWrap");
  const prevTop = (sw && flipMode !== "snap") ? sw.scrollTop : 0;
  medChoice[cardId] = idx;
  renderAll();
  requestAnimationFrame(() => {
    if(sw && flipMode !== "snap" && prevTop > 0) sw.scrollTop = prevTop;
    const onBtn = document.querySelector("#slidesHost .slide.active .mol-tabs.cols-scroll .mtab.on");
    if(onBtn && typeof onBtn.scrollIntoView === "function"){
      onBtn.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    }
  });
}

function updateDots(){
  document.querySelectorAll("#rail .rdot").forEach((d,i) => d.classList.toggle("on", i===curSlide));
  const activeBody = document.querySelector("#slidesHost .slide.active .cbody");
  if(activeBody) activeBody.scrollTop = 0;
  if(flipMode !== "snap"){
    const sw = document.getElementById("stageWrap");
    if(sw) sw.scrollTop = 0;
  }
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
  if(flipMode !== "snap"){
    const sw = document.getElementById("stageWrap");
    if(sw) sw.scrollTop = 0;
  }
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
    if (window.fpIndicLang && window.fpIndicLang.refreshNow) window.fpIndicLang.refreshNow(15);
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

  /* Desktop Mouse Wheel: Horizontal Pill Scroll + Boundary-Aware 3D Page Turn */
  let wheelLock = 0;
  let edgeRestTs = Date.now();
  stage.addEventListener("wheel", e => {
    const hRail = e.target && e.target.closest ? e.target.closest(".mol-tabs.cols-scroll") : null;
    if(hRail && hRail.scrollWidth > hRail.clientWidth + 4){
      hRail.scrollLeft += (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY);
      e.preventDefault();
      return;
    }
    if(flipMode !== "flip3d" || isAnimating) return;

    const cbody = stage.querySelector("#slidesHost .slide.active .cbody");
    const vScrollEl = (stage.scrollHeight > stage.clientHeight + 6)
      ? stage
      : ((cbody && cbody.scrollHeight > cbody.clientHeight + 6) ? cbody : null);

    if(vScrollEl){
      const atTop = vScrollEl.scrollTop <= 3;
      const atBot = (vScrollEl.scrollTop + vScrollEl.clientHeight) >= (vScrollEl.scrollHeight - 4);
      if((e.deltaY > 0 && !atBot) || (e.deltaY < 0 && !atTop)){
        edgeRestTs = Date.now();
        return;
      }
      if(Date.now() - edgeRestTs < 280) return;
    }

    const now = Date.now();
    if(now - wheelLock < 520 || Math.abs(e.deltaY) < 26) return;
    wheelLock = now;
    if(e.deltaY > 0 && curSlide < totalCount - 1) goToSlide(curSlide + 1, true);
    else if(e.deltaY < 0 && curSlide > 0) goToSlide(curSlide - 1, true);
  }, {passive: false});
})();



function saveAndRebuild(){
  savePrefs();
  renderAll();
}

function partnerFooterLine(distEn){
  const hi = lang === "hi";
  const distObj = DISTRICTS.find(d => d.en === distEn);
  const geoLine = getGeoStampLine(distObj);
  const p = getActivePartner(distEn);
  const pLbl = hi ? "कृषि केंद्र" : "Agri Counter";
  const pLine = p ? `\n🏪 ${pLbl}: ${p.shop}${p.loc ? " ("+p.loc+")" : ""}${p.phone ? " • +"+p.phone : ""}` : "";
  return geoLine + pLine;
}

const CROP_TIPS_40 = {
  wheat:{en:"Give 1st CRI irrigation at 20–25 DAS with split Urea + Zinc; scout shady borders for Yellow Rust in Jan fog.",hi:"गेहूं में 20–25 दिन (CRI अवस्था) पर पहली सिंचाई व यूरिया+जिंक दें; जनवरी कोहरे में पीला रतुआ जांचें।"},
  paddy:{en:"Keep 2–3 cm shallow water till tillering; drain plot 3–4 days if BPH hoppers appear at stem base.",hi:"कल्ले फूटते समय 2–3 सेमी पानी रखें; तने के पास भूरा फुदका दिखने पर 3–4 दिन पानी सुखाएं।"},
  maize:{en:"Keep plots weed-free till 35 DAS with ridge drainage; inspect inner whorls early for Fall Armyworm frass.",hi:"मक्का में 35 दिन तक खरपतवार नियंत्रण व जल-निकासी रखें; पोंगे में फॉल आर्मीवर्म की निगरानी करें।"},
  bajra:{en:"Sow downy-mildew-tolerant hybrids, thin plants to 12–15 cm at 20 DAS, and conserve moisture by hoeing.",hi:"बाजरे में जोगिया-रोधी संकर बीज बोएं व 20 दिन पर पौधों की दूरी 12–15 सेमी रखें।"},
  jowar:{en:"Sow promptly with monsoon onset to escape Shoot Fly and prevent seedling waterlogging.",hi:"तना मक्खी से बचाव हेतु मानसून शुरू होते ही ज्वार बोएं व जलभराव न होने दें।"},
  barley:{en:"Barley suits saline water better than wheat; avoid excess urea to prevent lodging.",hi:"जौ लवणीय पानी सहन कर लेता है; फसल गिरने से बचाने हेतु यूरिया संतुलित रखें।"},
  mustard:{en:"Use SSP/Sulphur for oil %, thin to 15 cm at 25 DAS, and spray for Aphids after 3:30 PM to save bees.",hi:"तेल % हेतु SSP/सल्फर दें, 25 दिन पर छंटाई करें व माहू स्प्रे शाम 3:30 बजे बाद करें।"},
  soybean:{en:"Sow on Broad-Bed Furrows (BBF) for monsoon drainage and inoculate seed with Rhizobium + PSB.",hi:"सोयाबीन BBF विधि से बोएं ताकि जल-निकासी रहे तथा बीज में राइजोबियम+PSB टीका लगाएं।"},
  groundnut:{en:"Apply Gypsum (200 kg/ac) at pegging (40–45 DAS) and treat seed against White Grub & collar rot.",hi:"मूंगफली में सुइयां बनते समय (40–45 दिन) 200 किग्रा/एकड़ जिप्सम दें व सफेद लट बीज उपचार करें।"},
  sesame:{en:"Sesame fails in standing water—keep drains open and rogue out bushy phyllody plants early.",hi:"तिल जलभराव सहन नहीं करता—तुरंत जल-निकासी रखें व फिलोडी ग्रस्त पौधे उखाड़ें।"},
  castor:{en:"Keep root zone well-drained and scout foliage for semilooper and capsule borer.",hi:"अरंडी में जड़ क्षेत्र में पानी न रुकने दें तथा सेमीलूपर व कैप्सूल बोरर की निगरानी रखें।"},
  sunflower:{en:"Spray 0.2% Borax at ray-floret stage for head filling and avoid daytime insecticide sprays during bloom.",hi:"सूरजमुखी में पूरे दाने भरने हेतु कली अवस्था पर 0.2% बोरेक्स स्प्रे करें व दोपहर में कीटनाशक न छिड़कें।"},
  gram:{en:"Nip top shoots at 35–40 DAS, avoid irrigation at peak bloom, and install 5 Pod Borer traps/ac.",hi:"चने में 35–40 दिन पर कोंपल खोंटें, फूल अवस्था में सिंचाई न करें व फली छेदक ट्रैप लगाएं।"},
  tur:{en:"Sow on raised ridges against Phytophthora wilt and protect 50% flowering stage from Pod Borer.",hi:"अरहर को उठी मेड़ों पर बोएं ताकि उकठा न लगे व 50% फूल आने पर फली छेदक से बचाव करें।"},
  moong:{en:"Install yellow sticky traps early against Whitefly (YMV vector) and keep first 30 days weed-free.",hi:"मूंग में पीला मोज़ेक रोकने हेतु सफेद मक्खी के पीले चिपचिपे ट्रैप लगाएं।"},
  urad:{en:"Choose YMV-tolerant varieties, coat seed with fungicide + Rhizobium, and drain excess monsoon rain.",hi:"उड़द में पीला मोज़ेक प्रतिरोधी किस्म चुनें, राइजोबियम बीज उपचार करें व जल-निकासी रखें।"},
  masoor:{en:"Avoid heavy flooding in Masoor (triggers wilt); inoculate seed with Rhizobium+PSB and spray 2% DAP at pod set.",hi:"मसूर में भारी सिंचाई न करें (उकठा का खतरा); राइजोबियम+PSB बीज उपचार व फली बनते समय 2% DAP स्प्रे करें।"},
  guar:{en:"Avoid excess urea in Guar; foliar 1% 13:0:45 at branching & pod set mitigates dry-spell stress.",hi:"ग्वार में अधिक यूरिया न दें; शाखा व फली बनते समय 1% 13:0:45 का स्प्रे सूखा तनाव घटाता है।"},
  cotton:{en:"Install Pink Bollworm traps at 45 DAS and avoid synthetic pyrethroids before October.",hi:"कपास में 45 दिन पर गुलाबी सुंडी फेरोमोन ट्रैप लगाएं व अक्टूबर से पूर्व पाइरेथ्रॉइड न छिड़कें।"},
  sugarcane:{en:"Treat 2-bud setts before planting, earth-up at 90–120 DAP, and use Trichogramma cards against borers.",hi:"गन्ने में दो-आंख के टुकड़े उपचारित कर लगाएं, 90–120 दिन पर मिट्टी चढ़ाएं व ट्राइकोग्रामा कार्ड लगाएं।"},
  tomato:{en:"Transplant on raised mulch beds, stake at 25 DAT, use Tuta traps, and spray Calcium-Boron at fruiting.",hi:"टमाटर उठी मेड़ पर लगाएं, सहारा दें, टूटा ट्रैप लगाएं व फल फटने से बचाव हेतु कैल्शियम-बोरॉन दें।"},
  onion:{en:"Use Sulphur nutrition for bulb pungency, avoid waterlogging, and direct Thrips spray with sticker into leaf axils.",hi:"प्याज में सल्फर युक्त खाद दें, जलभराव न होने दें व थ्रिप्स स्प्रे स्टीकर सहित गाभे में करें।"},
  potato:{en:"Complete earthing-up by 25–30 DAS to prevent green tubers and spray preventively before foggy Late Blight spells.",hi:"आलू में 25–30 दिन पर मिट्टी चढ़ाएं व कोहरे से पहले पछेती झुलसा निवारक स्प्रे करें।"},
  chilli:{en:"Use 15 blue/yellow sticky traps/ac against Thrips-Mite leaf curl (Murda) and avoid excess nitrogen.",hi:"मिर्च में मुरड़िया (थ्रिप्स व माइट) नियंत्रण हेतु नीले/पीले चिपचिपे ट्रैप लगाएं व यूरिया सीमित रखें।"},
  brinjal:{en:"Clip and bury drooping borer shoots twice weekly and maintain 10 Lucilure pheromone traps/ac.",hi:"बैंगन में मुरझाई तना-फल छेदक टहनियां तोड़कर दबाएं व 10 ल्यूसिल्योर ट्रैप/एकड़ लगाएं।"},
  okra:{en:"Pick pods every 2–3 days, use YVMV-tolerant hybrids, and strictly observe short-PHI molecules during harvest.",hi:"भिंडी में हर 2–3 दिन तुड़ाई करें, YVMV-रोधी संकर चुनें व कम PHI वाली सुरक्षित दवा ही लें।"},
  cauliflower:{en:"Apply Boron + Molybdenum against hollow-stem/whiptail and scout leaf undersides for Diamondback Moth.",hi:"गोभी में बोरॉन व मॉलिब्डेनम दें तथा निचली पत्तियों पर डायमंडबैक मोथ इल्ली जांचें।"},
  pea:{en:"Avoid deep sowing and heavy early irrigation (prevents root rot); watch lower leaves for Powdery Mildew.",hi:"मटर में शुरुआती भारी सिंचाई से बचें तथा फली बनते समय छाछ्या रोग की निगरानी रखें।"},
  cucurbits:{en:"Train vines on machan/trellis, hang Cue-Lure Fruit Fly traps at bloom, and spray in evening hours.",hi:"लौकी-करेला मचान पर चढ़ाएं, फल मक्खी क्यू-ल्योर ट्रैप लगाएं व शाम को ही स्प्रे करें।"},
  melon:{en:"Silver-black mulch reduces Thrips/virus; regulate water before harvest to boost fruit sweetness (TSS).",hi:"तरबूज-खरबूज में सिल्वर-ब्लैक मल्च लगाएं व पकते समय मिठास बढ़ाने हेतु पानी नियंत्रित रखें।"},
  jeera:{en:"Give only light irrigations in Jeera—avoid watering in cloudy/foggy spells (blight risk) and stop once seeds fill.",hi:"जीरे में हल्की सिंचाई करें—बादल/कोहरे में पानी न दें (झुलसा खतरा) व दाना भरने पर सिंचाई रोकें।"},
  coriander:{en:"Split seeds gently before seed treatment, irrigate lightly against frost, and monitor Powdery Mildew.",hi:"धनिया बोने से पूर्व दाने को हल्का रगड़कर दो भाग करें तथा पाले व छाछ्या से बचाव रखें।"},
  garlic:{en:"Plant bold outer cloves (>8 mm), supply Sulphur + Potash for tight bulbs, and scout Thrips in Feb.",hi:"लहसुन में बाहरी मोटी कलियां बोएं, ठोस गांठ हेतु सल्फर-पोटाश दें व थ्रिप्स जांचें।"},
  turmeric:{en:"Plant Trichoderma-treated rhizomes on raised beds; zero waterlogging is vital against Rhizome Rot.",hi:"हल्दी को ट्राइकोडर्मा उपचारित कर उठी मेड़ पर लगाएं; कंद सड़न रोकने हेतु जल-निकासी अनिवार्य है।"},
  methi:{en:"Treat seed with Rhizobium, avoid dense sowing, and watch lower leaves for Powdery Mildew & Aphids.",hi:"मेथी बीज राइजोबियम से उपचारित करें, घनी बुवाई से बचें व छाछ्या-माहू की निगरानी रखें।"},
  isabgol:{en:"Sow shallow (<1.5 cm), give 3–4 light irrigations, and harvest strictly in dry sunny weather after dew clears.",hi:"ईसबगोल उथला (1–1.5 सेमी) बोएं, 3–4 हल्की सिंचाई दें व ओस सूखने पर धूप में ही कटाई करें।"},
  pomegranate:{en:"Sanitise pruning shears between trees with Hypochlorite and maintain clean orchard floor against oily spot.",hi:"अनार में कटाई कैंची को हर पौधे के बाद कीटाणुरहित करें व तेलिया दाग से बचाव रखें।"},
  kinnow:{en:"Apply Bordeaux paste on trunks twice yearly against gummosis and control Citrus Psylla on new flush.",hi:"किन्नू-संतरा के तने पर वर्ष में दो बार बोर्डो पेस्ट लगाएं व नई फूटान पर सिल्ला नियंत्रण करें।"},
  mango:{en:"Band tree trunks in Dec against Mealybug and protect panicles from Mango Hopper & Powdery Mildew.",hi:"आम के तने पर दिसंबर में मिलीबग पट्टी बांधें तथा बौर पर भुनगा व दहिया रोग से सुरक्षा करें।"},
  banana:{en:"Plant virus-free G-9 tissue-culture suckers, desucker monthly, prop bunches, and split Potash doses.",hi:"केले में प्रमाणित टिश्यू-कल्चर पौध लगाएं, मासिक अनावश्यक सकर हटाएं व पोटाश नियमित दें।"}
};

const CHEM_HI_DICT = [
  ["Chlorantraniliprole","क्लोरैन्ट्रानिलिप्रोल"],["Cyantraniliprole","सायनट्रानिलिप्रोल"],["Emamectin Benzoate","इमामेक्टिन बेंजोएट"],
  ["Cartap Hydrochloride","कार्टाप हाइड्रोक्लोराइड"],["Thiophanate Methyl","थायोफैनेट मिथाइल"],["Copper Oxychloride","कॉपर ऑक्सीक्लोराइड"],
  ["Copper Hydroxide","कॉपर हाइड्रॉक्साइड"],["Lambda-Cyhalothrin","लैम्ब्डा-साइहैलोथ्रिन"],["Lambda Cyhalothrin","लैम्ब्डा-साइहैलोथ्रिन"],
  ["Thiamethoxam","थायोमेथोक्साम"],["Imidacloprid","इमिडाक्लोप्रिड"],["Acetamiprid","एसिटामिप्रिड"],["Dinotefuran","डाइनोटेफ्यूरान"],
  ["Flonicamid","फ्लोनिकामिड"],["Diafenthiuron","डायफेन्थियुरोन"],["Pymetrozine","पाइमेट्रोज़िन"],["Buprofezin","बुप्रोफेज़िन"],
  ["Spiromesifen","स्पाइरोमेसिफेन"],["Spirotetramat","स्पाइरोटेट्रामैट"],["Azoxystrobin","एज़ोक्सीस्ट्रोबिन"],["Pyraclostrobin","पायराक्लोस्ट्रोबिन"],
  ["Trifloxystrobin","ट्राइफ्लॉक्सीस्ट्रोबिन"],["Picoxystrobin","पिकोक्सीस्ट्रोबिन"],["Tebuconazole","टेबुकोनाज़ोल"],["Propiconazole","प्रोपिकोनाज़ोल"],
  ["Difenoconazole","डाइफेनोकोनाज़ोल"],["Hexaconazole","हेक्साकोनाज़ोल"],["Tricyclazole","ट्राइसाइक्लाज़ोल"],["Myclobutanil","माइक्लोब्यूटानिल"],
  ["Metalaxyl-M","मेटालैक्सिल-एम"],["Metalaxyl","मेटालैक्सिल"],["Mancozeb","मैंकोजेब"],["Carbendazim","कार्बेन्डाज़िम"],["Cymoxanil","साइमोक्सानिल"],
  ["Dimethomorph","डाइमेथोमॉर्फ"],["Propineb","प्रोपिनेब"],["Zineb","ज़िनेब"],["Captan","कैप्टान"],["Thiram","थायरम"],["Carboxin","कार्बोक्सिन"],
  ["Validamycin","वैलिडामाइसिन"],["Kasugamycin","कासुगामाइसिन"],["Streptocycline","स्ट्रेप्टोसाइक्लिन"],["Wettable Sulphur","घुलनशील सल्फर"],
  ["Sulphur","सल्फर"],["Dimethoate","डाइमेथोएट"],["Chlorpyriphos","क्लोरपायरीफॉस"],["Profenofos","प्रोफेनोफॉस"],["Quinalphos","क्विनलफॉस"],
  ["Malathion","मैलाथियान"],["Acephate","एसीफेट"],["Cypermethrin","साइपरमेथ्रिन"],["Deltamethrin","डेल्टामेथ्रिन"],["Bifenthrin","बाइफेन्थ्रिन"],
  ["Indoxacarb","इंडोक्साकार्ब"],["Spinosad","स्पिनोसैड"],["Spinetoram","स्पिनेटोराम"],["Fipronil","फिप्रोनिल"],["Abamectin","एबामेक्टिन"],
  ["Thiodicarb","थायोडिकार्ब"],["Novaluron","नोवाल्यूरॉन"],["Lufenuron","लुफेन्यूरॉन"],["Flubendiamide","फ्लुबेंडियामाइड"],["Broflanilide","ब्रोफ्लानिलाइड"],
  ["Fluxametamide","फ्लुक्सामेटामाइड"],["Tolfenpyrad","टोल्फेनपायराड"],["Pyriproxyfen","पायरीप्रोक्सीफेन"],["Afidopyropen","एफिडोपायरोपेन"],
  ["Azadirachtin","अज़ाडिराक्टिन (नीम)"],["Neem Oil","नीम तेल"],["Trichoderma","ट्राइकोडर्मा"],["Pseudomonas","स्यूडोमोनास"],
  ["Pendimethalin","पेंडीमेथालिन"],["Clodinafop","क्लोडिनोफॉप"],["Sulfosulfuron","सल्फोसल्फ्यूरॉन"],["Metribuzin","मेट्रिबुज़िन"],["Imazethapyr","इमाज़ेथापायर"]
];
const CAT_HI_LABELS = { "Cereals":"अनाज","Oilseeds":"तिलहन","Pulses":"दलहन","Cash Crops":"नकदी फसल","Vegetables":"सब्जियां","Spices":"मसाले","Fruits":"बागवानी" };

function formatChemDualScript(tech){
  const s = String(tech || "").trim();
  if(!s || lang !== "hi" || /[\u0900-\u097F]/.test(s)) return s;
  let hi = s, hit = false;
  for(const [en, dev] of CHEM_HI_DICT){
    const re = new RegExp("\\b" + en.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b", "gi");
    if(re.test(hi)){ hi = hi.replace(re, dev); hit = true; }
  }
  return hit ? `${hi} (${s})` : s;
}

function resolveCropSafeZoneTip(c, zoneObj, distObj){
  if(c && c.id && CROP_TIPS_40[c.id] && CROP_TIPS_40[c.id][lang]) return CROP_TIPS_40[c.id][lang];
  if(zoneObj && zoneObj.cropTips && c && zoneObj.cropTips[c.id] && zoneObj.cropTips[c.id][lang]) return zoneObj.cropTips[c.id][lang];
  return lang === "en"
    ? `Follow ${c.info.spc} row spacing, field drainage & Soil Health Card basal dose for ${c.name.en} in ${distObj.en}.`
    : `${distObj.hi} में ${c.name.hi} हेतु ${c.info.spc} कतार दूरी, जल-निकासी व मृदा स्वास्थ्य कार्ड अनुसार संतुलित खाद दें।`;
}

/* =======================================================================
   FASAL PANNA v65.34 — "MERI FASAL" SOWING-DATE CALENDAR & STAGE ENGINE
   - Tracks multi-crop sowing dates in localStorage (0 MB cloud media cost)
   - Generates exact calendar-dated Irrigation, Fertiliser (kg/bags) & Pest alerts
   ======================================================================= */
const MERI_FASAL_KEY = "fp_meri_fasal_v643";
let meriFasalPlots = safeParseJSON(safeGetRaw("local", MERI_FASAL_KEY), {}) || {};
let activeMfCropId = "";

const CROP_IRRIGATION_PROFILES = {
  wheat: { dur: 125, ops: [
    [20, 25, "irr", "1st Irrigation — CRI Stage (Most Critical)", "पहली सिंचाई — मुकुट जड़ (CRI) अवस्था (सबसे महत्वपूर्ण)", "Give medium irrigation at 20–25 DAS; delay reduces productive tillers by up to 25%.", "20–25 दिन पर पहली सिंचाई अवश्य करें; देरी से कल्लों व उपज में सीधी कमी आती है।"],
    [40, 45, "irr", "2nd Irrigation — Active Tillering", "दूसरी सिंचाई — कल्ले फूटने की अवस्था", "Irrigate lightly and keep shady borders under watch for early Yellow Rust.", "कल्ले बनते समय सिंचाई करें व छायादार मेड़ों के पास पीला रतुआ की जांच करें।"],
    [60, 66, "irr", "3rd Irrigation — Late Jointing", "तीसरी सिंचाई — गांठ बनने की अवस्था", "Maintain soil moisture as stem internodes elongate rapidly.", "तने में गांठ बनते समय नमी बनाए रखें।"],
    [80, 86, "irr", "4th Irrigation — Flowering / Booting", "चौथी सिंचाई — गभोट व बाली निकलने पर", "Critical moisture for pollen viability & full spikelet setting; avoid windy afternoon watering.", "बाली निकलते समय नमी जरूरी है; फसल गिरने से बचाने हेतु शांत हवा में ही पानी दें।"],
    [100, 108, "irr", "5th Irrigation — Milking & Grain Fill", "पांचवीं सिंचाई — दुग्धावस्था व दाना भराव", "Protects against March heat/terminal stress; foliar 2% 13:0:45 boosts grain weight.", "दाना सिकुड़ने व पछुवा हवा से बचाव हेतु हल्की सिंचाई व 2% 13:0:45 स्प्रे लाभकारी।"]
  ]},
  mustard: { dur: 120, ops: [
    [20, 26, "ops", "Plant Thinning (12–15 cm Spacing)", "पौधों की छंटाई / विरलीकरण (12–15 सेमी)", "Remove crowded seedlings so sunlight reaches lower branches and reduces White Rust.", "घने पौधों को छांटकर 12–15 सेमी दूरी करें ताकि धूप-हवा लगे व सफेद रतुआ घटे।"],
    [30, 36, "irr", "1st Irrigation — Pre-Flowering Branching", "पहली सिंचाई — फूल आने से पूर्व शाखा अवस्था", "Give 1st irrigation at 30–35 DAS along with remaining Urea + Sulphur check.", "30–35 दिन पर फूल से पहले पहली सिंचाई व यूरिया की खुराक दें।"],
    [60, 70, "irr", "2nd Irrigation — Siliqua (Pod) Filling & Frost Shield", "दूसरी सिंचाई — फली में दाना भराव व पाला सुरक्षा", "Light evening irrigation fills oil-rich seeds and shields crop from Jan night frost.", "फली में दाना भरते समय शाम को हल्की सिंचाई तेल प्रतिशत बढ़ाती है व पाले से बचाती है।"]
  ]},
  gram: { dur: 115, ops: [
    [32, 40, "ops", "Nipping Top Shoots (Chana Khontna) + Traps", "ऊपरी कोंपल खोंटना + फली छेदक ट्रैप", "Nip terminal buds at 35–40 DAS to boost lateral pod-bearing branches; install 5 pheromone traps/ac.", "अधिक शाखाओं हेतु 35–40 दिन पर ऊपर की कोंपल खोंटें व 5 फेरोमोन ट्रैप/एकड़ लगाएं।"],
    [40, 45, "irr", "Pre-Flowering Light Irrigation (If Soil Dry)", "फूल से पूर्व हल्की सिंचाई (यदि खेत सूखा हो)", "Irrigate ONLY before flowering; strictly avoid watering during active bloom (50–65 DAS) to prevent wilt.", "केवल फूल से पहले हल्की सिंचाई करें; पूरे फूल पर (50–65 दिन) पानी बिल्कुल न दें।"],
    [72, 82, "irr", "Pod-Filling Light Irrigation", "फली में दाना बनते समय हल्की सिंचाई", "One light sprinkler/border irrigation at pod set improves bold seed weight without waterlogging.", "फली बनते समय बिना जलभराव हल्की/फव्वारा सिंचाई दाने का वजन बढ़ाती है।"]
  ]},
  masoor: { dur: 115, ops: [
    [35, 42, "irr", "Pre-Flowering Light Moisture Check", "फूल आने से पूर्व हल्की नमी प्रबंधन", "Give light sprinkler irrigation only if winter rain (Mawath) fails; never flood Masoor plots (triggers wilt).", "मावठ न होने पर ही हल्की सिंचाई करें; मसूर में भारी पानी भरने से उकठा रोग फैलता है।"],
    [65, 75, "ops", "Pod Initiation + 2% DAP Foliar Spray", "फली बनते समय 2% DAP पर्णीय छिड़काव", "Foliar spray of 2% DAP (or 13:0:45) at pod initiation lifts pod retention & lentil grain boldness.", "फली बनते समय 2% DAP या 13:0:45 का छिड़काव दाने की चमक व उपज बढ़ाता है।"]
  ]},
  cotton: { dur: 155, ops: [
    [30, 38, "irr", "Square Initiation & Inter-Row Weeding", "पुड़िया (स्क्वेयर) शुरुआत व निराई-गुड़ाई", "Keep rows weed-free and maintain light moisture as floral squares begin forming.", "पुड़िया बनते समय खेत खरपतवार मुक्त रखें व संतुलित नमी दें।"],
    [44, 50, "ops", "Install 5 Pink Bollworm Pheromone Traps/Acre", "गुलाबी सुंडी हेतु 5 फेरोमोन ट्रैप/एकड़ लगाएं", "Mandatory at 45 DAS; inspect rosette flowers weekly and avoid synthetic pyrethroids before October.", "45 दिन पर फेरोमोन ट्रैप लगाएं, रोज़ेट फूल तोड़कर नष्ट करें व अक्टूबर से पूर्व पाइरेथ्रॉइड न छिड़कें।"],
    [70, 95, "irr", "Peak Flowering & Boll Development Irrigation", "फूल व टिंडे बनते समय सिंचाई + MgSO4 स्प्रे", "Prevent moisture stress during boll set (stops square shedding); spray 1% MgSO4 + 13:0:45 against leaf reddening.", "टिंडे बनते समय नमी की कमी न होने दें तथा लाल पत्ती रोकने हेतु 1% मैग्नीशियम सल्फेट स्प्रे करें।"]
  ]},
  paddy: { dur: 125, ops: [
    [15, 25, "irr", "Active Tillering Shallow Water (2–3 cm)", "कल्ले फूटते समय उथला पानी (2–3 सेमी)", "Maintain thin 2–3 cm water layer so sunlight warms the root crown for maximum tillers.", "अधिक कल्लों हेतु खेत में केवल 2–3 सेमी उथला पानी रखें।"],
    [45, 55, "ops", "Mid-Season Alleyway & 3-Day Drainage", "तना आधार जांच व 3-दिन जल निकासी", "Drain field for 3–4 days to aerate roots and suppress Brown Planthopper (BPH) buildup.", "भूरा फुदका (BPH) व जड़ सड़न रोकने हेतु 3–4 दिन खेत का पानी सुखाकर धूप दिखाएं।"],
    [65, 78, "irr", "Panicle Initiation & Flowering Moisture", "गभोट व बाली निकलते समय पर्याप्त नमी", "Critical moisture stage—keep 4–5 cm standing water; drain completely 12 days before harvest.", "गभोट अवस्था पर नमी की कमी न होने दें; कटाई से 12 दिन पूर्व पानी बंद करें।"]
  ]},
  jeera: { dur: 112, ops: [
    [8, 11, "irr", "Germination Light Irrigation (Pawan Pani)", "अंकुरण हेतु दूसरी हल्की सिंचाई", "Give gentle shallow irrigation at 8–10 DAS so delicate cumin sprouts emerge through crust.", "अंकुरण सुगम करने हेतु 8–10 दिन पर बहुत हल्की सिंचाई करें।"],
    [30, 36, "irr", "Vegetative Branching Light Irrigation", "शाखा बनते समय हल्की सिंचाई व निराई", "Keep beds completely weed-free and irrigate lightly on a clear sunny day.", "साफ धूप वाले दिन ही हल्की सिंचाई करें व खरपतवार निकालें।"],
    [55, 75, "ops", "Umbel Flowering & Seed Fill (Cloudy-Day Hold)", "फूल व दाना भराव (बादल/कोहरे में सिंचाई वर्जित)", "Never irrigate Jeera during cloudy, foggy, or dewy weather (triggers Alternaria blight overnight).", "बादल या कोहरे वाले मौसम में जीरे में पानी बिल्कुल न दें (झुलसा रोग का तीव्र खतरा)।"]
  ]},
  potato: { dur: 100, ops: [
    [24, 30, "ops", "Earthing-Up Ridges + Urea Top-Dress", "मेड़ों पर मिट्टी चढ़ाना व टॉप-ड्रेसिंग", "Complete earthing-up by 25–30 DAS so developing stolons/tubers never turn green in sunlight.", "25–30 दिन पर मिट्टी चढ़ाएं ताकि आलू के कंद धूप से हरे न पड़ें।"],
    [45, 65, "irr", "Tuber Bulking Light Irrigations (7–10d Interval)", "कंद फूलने की अवस्था — नियमित हल्की सिंचाई", "Keep ridges moist (never submerge ridge tops) and maintain preventive Late Blight watch in fog.", "मेड़ की आधी ऊंचाई तक ही पानी दें तथा कोहरे में पछेती झुलसा की निगरानी रखें।"]
  ]},
  onion: { dur: 115, ops: [
    [20, 28, "irr", "Vegetative Establishment & Thrips Trap Setup", "वनस्पतिक वृद्धि व थ्रिप्स चिपचिपे ट्रैप", "Keep shallow root zone evenly moist and install blue/yellow sticky traps early.", "उथली जड़ों में समान नमी रखें व थ्रिप्स नियंत्रण हेतु चिपचिपे ट्रैप लगाएं।"],
    [55, 80, "irr", "Bulb Initiation & Sizing (Sulphur/Potash Boost)", "कंद (गांठ) बनना व आकार वृद्धि", "Avoid dry-wet shocks (causes bulb splitting); withhold irrigation 12–15 days before neck-fall harvest.", "अनियमित सिंचाई से गांठ फटती है—समान नमी रखें व खुदाई से 15 दिन पहले पानी रोकें।"]
  ]},
  tomato: { dur: 115, ops: [
    [20, 28, "ops", "Bamboo/Wire Staking & Pheromone Traps", "पौधों को सहारा (स्टेकिंग) व टूटा/फल छेदक ट्रैप", "Stake indeterminate hybrids at 25 DAT to keep foliage off wet soil and install Tuta traps.", "25 दिन पर पौधों को तार-बांस से बांधें व टूटा/फल छेदक ट्रैप लगाएं।"],
    [45, 75, "irr", "Flowering & Fruit Set + Calcium-Boron Spray", "फूल व फल बनते समय सिंचाई + कैल्शियम-बोरॉन", "Maintain uniform drip/furrow moisture and foliar Ca-B to prevent blossom-end rot & fruit cracking.", "फल फटने व सड़न रोकने हेतु समान नमी और कैल्शियम-बोरॉन का छिड़काव करें।"]
  ]}
};

const CATEGORY_DEFAULT_PROFILES = {
  "Cereals":    { dur: 110, ops: [[20,25,"irr","Crown Root / Early Vegetative Irrigation","प्रारंभिक वनस्पतिक सिंचाई व निराई","Keep first 30 days weed-free and maintain root-zone moisture.","प्रारंभिक 30 दिन खरपतवार मुक्त रखें व समय पर सिंचाई करें।"],[55,65,"irr","Flowering / Tasseling / Panicle Moisture","फूल / सिट्टा निकलते समय क्रांतिक सिंचाई","Avoid moisture stress during flowering and grain pollination.","फूल व दाना बनते समय खेत में नमी की कमी न होने दें।"]] },
  "Oilseeds":   { dur: 112, ops: [[22,28,"ops","Thinning, Weeding & Drainage Check","पौध छंटाई, निराई व जल-निकासी","Maintain optimum plant spacing and open drainage channels in monsoon oilseeds.","उचित पौध दूरी रखें व बारिश वाली तिलहन में जल-निकासी खुला रखें।"],[42,55,"irr","Flowering & Pod/Pegging Critical Stage","फूल व फली/सुइयां बनने की क्रांतिक अवस्था","Ensure Sulphur/Gypsum availability and spray strictly after 3:30 PM to protect pollinators.","सल्फर/जिप्सम पोषण पूरा रखें व परागण हेतु शाम 3:30 बाद ही स्प्रे करें।"]] },
  "Pulses":     { dur: 100, ops: [[22,30,"ops","30-Day Weed-Free Window & Sticky Traps","30-दिन खरपतवार नियंत्रण व ट्रैप","Keep pulse plots weed-free early and avoid standing water around collar roots.","दलहन में शुरुआती 30 दिन खरपतवार हटाएं व जड़ों के पास पानी न भरने दें।"],[45,58,"irr","Pod Initiation Light Moisture / 2% DAP Foliar","फली बनते समय हल्की नमी व 2% DAP स्प्रे","Avoid heavy flood irrigation at peak bloom; foliar 2% DAP at pod set lifts grain yield.","पूरे फूल पर भारी पानी न दें; फली बनते समय 2% DAP स्प्रे से उपज बढ़ती है।"]] },
  "Cash Crops": { dur: 180, ops: [[30,40,"ops","Inter-Cultivation, Weeding & Trap Setup","निराई-गुड़ाई व फेरोमोन ट्रैप स्थापना","Keep rows clean and install pest monitoring traps early.","कतारों में गुड़ाई करें व कीट निगरानी ट्रैप समय पर लगाएं।"],[75,105,"irr","Grand Growth / Earthing-Up & Split Nutrition","तीव्र वृद्धि, मिट्टी चढ़ाना व संतुलित पोषण","Maintain consistent irrigation and balanced Potash/Micronutrient splits.","नियमित सिंचाई व पोटाश/सूक्ष्म पोषक तत्वों का संतुलन रखें।"]] },
  "Vegetables": { dur: 95,  ops: [[18,25,"ops","Weeding, Earthing/Trellis & Sticky Traps","निराई, सहारा/मचान व चिपचिपे ट्रैप","Support vines/stems and install 12–15 yellow/blue sticky traps/acre against sucking vectors.","बेल/पौधों को सहारा दें व रसचूसक कीटों हेतु चिपचिपे ट्रैप लगाएं।"],[42,65,"irr","Flowering & Fruit-Sizing Uniform Moisture","फूल व फल वृद्धि — समान नमी व कम-PHI सुरक्षा","Irrigate evenly without waterlogging and strictly observe PHI waiting days during pickings.","जलभराव के बिना समान नमी रखें व तुड़ाई के दौरान PHI दिनों का पालन करें।"]] },
  "Spices":     { dur: 115, ops: [[20,28,"ops","Hand Weeding & Light Sunny-Day Irrigation","निराई व साफ धूप में हल्की सिंचाई","Spices are highly sensitive to waterlogging—give light irrigations only on clear days.","मसाला फसलों में जलभराव न होने दें—साफ धूप वाले दिन ही हल्की सिंचाई करें।"],[55,75,"irr","Flowering / Bulb-Rhizome Sizing Care","फूल / कंद वृद्धि एवं झुलसा सतर्कता","Monitor morning dew/fog closely and stop irrigation once seed/bulb matures.","ओस व कोहरे में झुलसा रोग की निगरानी रखें।"]] },
  "Fruits":     { dur: 165, ops: [[15,25,"ops","Orchard Sanitation, Pruning Paste & Basin Ring","बाग सफाई, बोर्डो पेस्ट व थाला प्रबंधन","Keep trunk union clear of wet soil and sanitise pruning tools.","तने के पास पानी न लगने दें व कटाई औजार कीटाणुरहित रखें।"],[55,90,"irr","Flowering Flush & Fruit-Set Potash/Micronutrients","बहार फूल व फल सेटिंग — पोटाश व सूक्ष्म पोषण","Maintain regulated drip irrigation and protect new flush/panicles from hoppers & blight.","नियंत्रित ड्रिप सिंचाई रखें व नई फूटान/बौर को कीट-रोग से बचाएं।"]] }
};

function saveMeriFasalLedger(){
  safeSetRaw("local", MERI_FASAL_KEY, JSON.stringify(meriFasalPlots));
  syncMeriFasalQuickLabels();
  if (typeof window._fpSyncPivotUINow === "function") window._fpSyncPivotUINow();
}

function toIsoDateLocal(dt){
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, "0");
  const d = String(dt.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function addDaysToIso(isoStr, offsetDays){
  const parts = String(isoStr || "").split("-").map(Number);
  if(parts.length !== 3 || !parts[0]) return new Date();
  const dt = new Date(parts[0], parts[1] - 1, parts[2]);
  dt.setDate(dt.getDate() + offsetDays);
  return dt;
}

function fmtShortCalDate(dt, isHi){
  return dt.toLocaleDateString(isHi ? "hi-IN" : "en-IN", { day: "2-digit", month: "short" });
}

function computeDasFromIso(isoStr){
  const parts = String(isoStr || "").split("-").map(Number);
  if(parts.length !== 3 || !parts[0]) return 0;
  const sowMid = new Date(parts[0], parts[1] - 1, parts[2]).getTime();
  const now = new Date();
  const todayMid = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  return Math.round((todayMid - sowMid) / 86400000);
}

function parseStageDayRange(rawStr, fallbackStart, fallbackEnd){
  const s = String(rawStr || "");
  if(/(basal|sowing|planting|बुवाई|रोपाई|गड्ढा)/i.test(s) && !/\d+\s*[–\-to]+\s*\d+/i.test(s)){
    return [0, 3];
  }
  const rangeM = s.match(/(\d{1,3})\s*(?:[–\-]|to|&|,)\s*(\d{1,3})/i);
  if(rangeM){
    const d1 = parseInt(rangeM[1], 10), d2 = parseInt(rangeM[2], 10);
    return [Math.min(d1, d2), Math.max(d1, d2)];
  }
  const singleM = s.match(/(\d{1,3})\s*(?:DAS|DAT|DAP|दिन|d)/i);
  if(singleM){
    const d = parseInt(singleM[1], 10);
    return [Math.max(0, d - 2), d + 4];
  }
  if(/seedling|early|vegetative|tillering|अंकुरण|शुरुआती|कल्ले/i.test(s)) return [15, 35];
  if(/square|branch|joint|pegging|शाखा|पुड़िया/i.test(s)) return [32, 52];
  if(/flower|bloom|panicle|tassel|umbel|फूल|बौर|गभोट/i.test(s)) return [48, 72];
  if(/pod|boll|fruit|bulb|tuber|grain|फली|टिंडे|दाना|कंद/i.test(s)) return [65, 95];
  return [fallbackStart, fallbackEnd];
}

function buildMeriFasalSummary(cId){
  const plot = meriFasalPlots[cId];
  const c = CROPS.find(x => x.id === cId) || CROP_CATALOG.find(x => x.id === cId);
  if(!plot || !plot.sowDate || !c) return null;

  const prof = CROP_IRRIGATION_PROFILES[cId] || CATEGORY_DEFAULT_PROFILES[c.category] || CATEGORY_DEFAULT_PROFILES["Cereals"];
  const totalDays = prof.dur || 115;
  const das = computeDasFromIso(plot.sowDate);
  const pct = Math.max(2, Math.min(100, Math.round((Math.max(0, das) / totalDays) * 100)));

  const rawArea = Number(plot.area) || parseFloat(document.getElementById("area")?.value) || 1;
  const unitMult = Number(plot.unitVal) || parseFloat(document.getElementById("unit")?.value) || 1;
  const a = rawArea * unitMult;
  const unitEn = plot.unitEn || "Acre";
  const unitHi = plot.unitHi || "एकड़";

  const milestones = [];

  /* 1. Day 0 Foundation & Seed Treatment */
  const seedDisp = c.info ? formatSeedDisp(c.info.seed, a, c.info.seedUnit) : "";
  milestones.push({
    start: 0, end: 2, kind: "sow", icon: "🌱", slideIdx: 0,
    titleEn: `${c.name.en} Sowing & Seed Treatment`,
    titleHi: `${c.name.hi} बुवाई एवं बीज उपचार`,
    descEn: c.info ? `Seed: ${seedDisp} (${c.info.spc}). Coat: ${c.info.treat.en}` : "Certified seed treatment & line sowing.",
    descHi: c.info ? `बीज: ${seedDisp} (${c.info.spc})। उपचार: ${formatChemDualScript(c.info.treat.hi)}` : "प्रमाणित बीज उपचार व कतार बुवाई।"
  });

  /* 2. Fertiliser Split Milestones from c.ferts */
  (c.ferts || []).forEach((f, fi) => {
    const [fs, fe] = parseStageDayRange(f.w.en + " " + f.w.hi, fi === 0 ? 0 : 28, fi === 0 ? 3 : 35);
    const kg = (f.kg * a).toFixed(0);
    const bags = (f.kg * a / f.bag).toFixed(1);
    milestones.push({
      start: fs, end: fe, kind: "fert", icon: "🧪", slideIdx: 0,
      titleEn: `Fertiliser: ${f.n.en} — ${kg} kg (${bags} bag)`,
      titleHi: `खाद खुराक: ${f.n.hi} — ${kg} kg (${bags} बोरी)`,
      descEn: `For ${rawArea} ${unitEn} • Stage: ${f.w.en} (adjust per Soil Health Card).`,
      descHi: `${rawArea} ${unitHi} हेतु • समय: ${f.w.hi} (मृदा स्वास्थ्य कार्ड अनुसार)।`
    });
  });

  /* 3. Crop-Specific Irrigations & Agronomic Operations */
  (prof.ops || []).forEach(op => {
    milestones.push({
      start: op[0], end: op[1], kind: op[2], icon: op[2] === "irr" ? "💧" : "✂️", slideIdx: 0,
      titleEn: op[3], titleHi: op[4], descEn: op[5], descHi: op[6]
    });
  });

  /* 4. Stage-Wise Pest & Disease Scouting Windows from c.cards */
  (c.cards || []).forEach((s, idx) => {
    const fbS = 25 + idx * 20;
    const [ps, pe] = parseStageDayRange(s.stg, fbS, fbS + 22);
    const m0 = (s.meds && s.meds[0]) ? s.meds[0] : null;
    milestones.push({
      start: ps, end: pe, kind: s.kind || "pest", icon: s.kind === "deficiency" ? "🧪" : (s.kind === "disease" ? "🍄" : "🐛"), slideIdx: idx + 1,
      titleEn: `Scout: ${s.t.en} (${s.stg})`,
      titleHi: `निगरानी: ${s.t.hi} (${s.stg})`,
      descEn: `${s.ipm.en}${m0 ? " • Rx if >ETL: " + m0.tech : ""}`,
      descHi: `${s.ipm.hi}${m0 ? " • सीमा पार पर दवा: " + formatChemDualScript(m0.tech) : ""}`
    });
  });

  /* 5. Harvest & Mandi MSP Check */
  milestones.push({
    start: totalDays - 5, end: totalDays + 10, kind: "harvest", icon: "🌾", slideIdx: -1,
    titleEn: `Maturity, Harvest & Mandi / MSP Check`,
    titleHi: `कटाई तैयारी एवं मंडी भाव / MSP तुलना`,
    descEn: `Withhold final irrigation 10–12 days before harvest, observe spray PHI, and compare local APMC rate vs MSP.`,
    descHi: `कटाई से 10–12 दिन पूर्व सिंचाई बंद करें, दवा PHI अवधि पूरी करें व मंडी भाव तथा सरकारी MSP की तुलना करें।`
  });

  milestones.sort((x, y) => (x.start - y.start) || (x.end - y.end));

  let dueItem = null;
  let nextItem = null;
  milestones.forEach(m => {
    m.startDate = addDaysToIso(plot.sowDate, m.start);
    m.endDate   = addDaysToIso(plot.sowDate, m.end);
    if(das >= (m.start - 2) && das <= m.end){
      m.status = "due";
      if(!dueItem || (m.kind !== "sow" && dueItem.kind === "sow")) dueItem = m;
    } else if(das > m.end){
      m.status = "done";
    } else {
      if(!nextItem){
        m.status = "next";
        nextItem = m;
      } else {
        m.status = "future";
      }
    }
  });

  return {
    cropId: cId,
    crop: c,
    plot,
    das,
    totalDays,
    pct,
    rawArea,
    unitEn,
    unitHi,
    dueMilestone: dueItem,
    nextMilestone: nextItem,
    milestones
  };
}

function getAllMeriFasalSummaries(){
  return Object.keys(meriFasalPlots)
    .map(cid => buildMeriFasalSummary(cid))
    .filter(Boolean)
    .sort((a, b) => {
      const aDue = a.dueMilestone ? 1 : 0;
      const bDue = b.dueMilestone ? 1 : 0;
      if(aDue !== bDue) return bDue - aDue;
      return (b.plot.updatedAt || 0) - (a.plot.updatedAt || 0);
    });
}

function syncMeriFasalQuickLabels(){
  const hi = lang === "hi";
  const all = getAllMeriFasalSummaries();
  const tEl = document.getElementById("uqdMfTitle");
  const sEl = document.getElementById("uqdMfSub");
  const pEl = document.getElementById("uqdMfPill");
  if(tEl) tEl.textContent = hi
    ? `मेरी फ़सल कैलेंडर${all.length ? " ("+all.length+")" : ""}`
    : `Meri Fasal Calendar${all.length ? " ("+all.length+")" : ""}`;
  if(sEl){
    if(all.length){
      const top = all[0];
      const act = top.dueMilestone || top.nextMilestone;
      sEl.textContent = hi
        ? `${top.crop.name.hi} (${top.das} दिन) • ${act ? act.titleHi : "ट्रैकिंग सक्रिय"}`
        : `${top.crop.name.en} (Day ${top.das}) • ${act ? act.titleEn : "Tracking active"}`;
    } else {
      sEl.textContent = hi ? "बुवाई तारीख से सिंचाई, खाद व रोग अलर्ट पाएं" : "Sowing date, irrigation, खाद & pest alerts";
    }
  }
  if(pEl) pEl.textContent = hi ? "खोलें →" : "Open →";
  const dtEl = document.getElementById("uqdDiagTitle");
  const dsEl = document.getElementById("uqdDiagSub");
  const dpEl = document.getElementById("uqdDiagPill");
  if(dtEl) dtEl.textContent = hi ? "लक्षण से रोग व पोषण पहचान" : "Visual Symptom Diagnose";
  if(dsEl) dsEl.textContent = hi ? "3-टैप कीट, रोग व पोषक तत्व कमी निदान" : "3-Tap Pest, Disease & Nutrient Deficiency Finder";
  if(dpEl) dpEl.textContent = hi ? "पहचानें →" : "Diagnose →";
}

async function openMeriFasalFor(targetCropId){
  const cid = targetCropId || cropId || "wheat";
  activeMfCropId = cid;
  await ensureCropLoaded(cid, stateCode);
  CROPS = rebuildActiveCropsListForState(stateCode);
  openSheet("meriFasalSheet");
  if(window.fpAnalytics && typeof window.fpAnalytics.track === "function"){
    window.fpAnalytics.track("meri_fasal_open", { crop: cid });
  }
}

function setMeriFasalQuickOffset(daysAgo){
  const dt = new Date();
  dt.setDate(dt.getDate() - Number(daysAgo || 0));
  const inp = document.getElementById("mfSowDateInp");
  if(inp) inp.value = toIsoDateLocal(dt);
  saveActiveMeriFasalPlot();
}

function saveActiveMeriFasalPlot(){
  const hi = lang === "hi";
  const cid = activeMfCropId || cropId;
  const inp = document.getElementById("mfSowDateInp");
  const sowVal = (inp?.value || "").trim();
  if(!/^\d{4}-\d{2}-\d{2}$/.test(sowVal)){
    showToast(hi ? "कृपया बुवाई / रोपाई की तारीख चुनें" : "Please pick a sowing / transplanting date");
    return;
  }
  const rawArea = parseFloat(document.getElementById("area")?.value) || 1;
  const unitSel = document.getElementById("unit")?.selectedOptions?.[0];
  const unitVal = parseFloat(unitSel?.value) || 1;
  const unitEn  = unitSel?.getAttribute("data-en") || "Acre";
  const unitHi  = unitSel?.getAttribute("data-hi") || "एकड़";

  meriFasalPlots[cid] = {
    cropId: cid,
    sowDate: sowVal,
    area: rawArea,
    unitVal,
    unitEn,
    unitHi,
    updatedAt: Date.now()
  };
  saveMeriFasalLedger();
  renderAll();
  renderMeriFasalSheet();

  const cr = CROPS.find(x => x.id === cid) || CROP_CATALOG.find(x => x.id === cid);
  const das = computeDasFromIso(sowVal);
  showToast(hi
    ? `🌱 ${cr ? cr.name.hi : cid} कैलेंडर सेव (${das >= 0 ? das + " दिन" : "आगामी बुवाई"})`
    : `🌱 ${cr ? cr.name.en : cid} calendar saved (${das >= 0 ? "Day " + das + " DAS" : "Planned sowing"})`);

  if(window.fpAnalytics && typeof window.fpAnalytics.track === "function"){
    window.fpAnalytics.track("meri_fasal_set", { crop: cid, card: `das_${das}`, q: sowVal });
  }
}

function clearActiveMeriFasalPlot(){
  const hi = lang === "hi";
  const cid = activeMfCropId || cropId;
  delete meriFasalPlots[cid];
  saveMeriFasalLedger();
  renderAll();
  renderMeriFasalSheet();
  showToast(hi ? "बुवाई तारीख हटा दी गई" : "Removed crop sowing date");
}

function renderMeriFasalSheet(){
  const hi = lang === "hi";
  if(!activeMfCropId) activeMfCropId = cropId;
  const c = CROPS.find(x => x.id === activeMfCropId) || CROPS[0];
  activeMfCropId = c.id;

  const rawArea = parseFloat(document.getElementById("area")?.value) || 1;
  const unitSel = document.getElementById("unit")?.selectedOptions?.[0];
  const curUnitLbl = unitSel?.getAttribute(hi ? "data-hi" : "data-en") || (hi ? "एकड़" : "Acre");

  document.getElementById("mfSheetTitle").textContent = hi
    ? `🌱 मेरी फ़सल कैलेंडर — ${c.name.hi}`
    : `🌱 Meri Fasal Calendar — ${c.name.en}`;
  document.getElementById("mfDateLbl").textContent = hi
    ? `📅 ${c.name.hi} बुवाई / रोपाई की तारीख`
    : `📅 ${c.name.en} Sowing / Transplanting Date`;
  document.getElementById("mfSaveBtnTxt").textContent = hi ? "सेव करें" : "Save Date";
  document.getElementById("mfWaBtnTxt").textContent   = hi ? "WhatsApp शेड्यूल" : "WhatsApp Plan";
  document.getElementById("mfMandiBtnTxt").textContent= hi ? "मंडी व MSP" : "Mandi & MSP";
  document.getElementById("mfWxBtnTxt").textContent   = hi ? "7-दिन मौसम" : "7d Weather";

  /* 1. Multi-Plot Switcher Strip */
  const trackedList = getAllMeriFasalSummaries();
  const railEl = document.getElementById("mfPlotsRail");
  const chips = [];
  trackedList.forEach(sum => {
    const isAct = sum.cropId === c.id;
    const dTag = sum.das >= 0 ? (hi ? `${sum.das}d` : `D${sum.das}`) : (hi ? "आगामी" : "Plan");
    const dueDot = sum.dueMilestone ? " 🔔" : "";
    chips.push(`<button type="button" class="mf-plot-chip ${isAct?'on':''}" onclick="openMeriFasalFor('${sum.cropId}')">${sum.crop.icon} <span>${sum.crop.name[lang]} • ${dTag}${dueDot}</span></button>`);
  });
  if(!meriFasalPlots[c.id]){
    chips.unshift(`<button type="button" class="mf-plot-chip on">${c.icon} <span>+ ${c.name[lang]}</span></button>`);
  }
  chips.push(`<button type="button" class="mf-plot-chip" onclick="closeSheets();openSheet('cropGridSheet')">⊞ <span>${hi?"अन्य फ़सल चुनें":"Add Another Crop"}</span></button>`);
  if(railEl) railEl.innerHTML = chips.join("");

  /* 2. Date Picker & 1-Tap Quick-Offset Presets */
  const existingPlot = meriFasalPlots[c.id];
  const inp = document.getElementById("mfSowDateInp");
  if(inp) inp.value = existingPlot ? existingPlot.sowDate : toIsoDateLocal(addDaysToIso(toIsoDateLocal(new Date()), -21));
  const clrBtn = document.getElementById("mfClearBtn");
  if(clrBtn) clrBtn.style.display = existingPlot ? "inline-flex" : "none";
  const areaBadge = document.getElementById("mfAreaBadge");
  if(areaBadge){
    areaBadge.textContent = existingPlot
      ? `📐 ${existingPlot.area} ${hi ? existingPlot.unitHi : existingPlot.unitEn}`
      : `📐 ${rawArea} ${curUnitLbl}`;
  }

  const presets = [
    [0,  hi ? "आज (0d)" : "Today"],
    [10, hi ? "10 दिन पहले" : "10d ago"],
    [21, hi ? "21 दिन (CRI)" : "21d ago"],
    [35, hi ? "35 दिन पहले" : "35d ago"],
    [50, hi ? "50 दिन पहले" : "50d ago"],
    [75, hi ? "75 दिन पहले" : "75d ago"]
  ];
  const qBar = document.getElementById("mfQuickDaysBar");
  if(qBar){
    const curDas = existingPlot ? computeDasFromIso(existingPlot.sowDate) : -999;
    qBar.innerHTML = presets.map(([d, lbl]) =>
      `<button type="button" class="mf-qbtn ${curDas===d?'on':''}" onclick="setMeriFasalQuickOffset(${d})">${lbl}</button>`
    ).join("");
  }

  /* 3. Preview or Saved Summary + Full Stage Timeline */
  const sum = existingPlot ? buildMeriFasalSummary(c.id) : (() => {
    const tempDate = inp?.value || toIsoDateLocal(new Date());
    meriFasalPlots[c.id] = { cropId: c.id, sowDate: tempDate, area: rawArea, unitVal: parseFloat(unitSel?.value)||1, unitEn: unitSel?.getAttribute("data-en")||"Acre", unitHi: unitSel?.getAttribute("data-hi")||"एकड़" };
    const preview = buildMeriFasalSummary(c.id);
    delete meriFasalPlots[c.id];
    return preview;
  })();

  const heroHost = document.getElementById("mfHeroHost");
  const tlHost   = document.getElementById("mfTimelineHost");
  const lBtn     = document.getElementById("mfListenBtn");
  if(!sum || !heroHost || !tlHost) return;

  const sowDtStr = fmtShortCalDate(addDaysToIso(sum.plot.sowDate, 0), hi);
  const harvDtStr= fmtShortCalDate(addDaysToIso(sum.plot.sowDate, sum.totalDays), hi);
  const topTask  = sum.dueMilestone || sum.nextMilestone;
  const ageHeadline = sum.das >= 0
    ? (hi ? `${sum.das} दिन की फ़सल (कुल ~${sum.totalDays} दिन)` : `Day ${sum.das} After Sowing (~${sum.totalDays}d cycle)`)
    : (hi ? `${Math.abs(sum.das)} दिन बाद बुवाई प्रस्तावित` : `Planned Sowing in ${Math.abs(sum.das)} Days`);

  heroHost.innerHTML = `
    <div class="mf-hero-box">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
        <div>
          <div style="font-size:.66rem;font-weight:850;color:#a7f3d0;text-transform:uppercase;letter-spacing:.4px">${existingPlot ? (hi ? "🟢 सक्रिय मेरी फ़सल ट्रैकर" : "🟢 ACTIVE MERI FASAL TRACKER") : (hi ? "👁️ प्रीव्यू — ऊपर 'सेव करें' दबाएं" : "👁️ PREVIEW — TAP 'SAVE DATE' ABOVE")}</div>
          <div style="font-size:1.02rem;font-weight:900;margin-top:2px">${c.icon} ${ageHeadline}</div>
        </div>
        <span style="background:rgba(255,255,255,.16);border:1px solid rgba(255,255,255,.28);padding:3px 9px;border-radius:99px;font-size:.71rem;font-weight:850">${hi ? wxState.spray.badgeHi : wxState.spray.badgeEn}</span>
      </div>
      <div class="mf-prog-track"><div class="mf-prog-fill" style="width:${sum.pct}%"></div></div>
      <div style="display:flex;justify-content:space-between;font-size:.71rem;color:#d1fae5;font-weight:750">
        <span>🌱 ${hi?"बुवाई:":"Sown:"} ${sowDtStr}</span>
        <span>${sum.pct}% ${hi?"पूर्ण":"complete"}</span>
        <span>🌾 ${hi?"अनुमानित कटाई:":"Est. Harvest:"} ${harvDtStr}</span>
      </div>
      ${topTask ? `<div style="margin-top:8px;background:rgba(0,0,0,.22);border:1px solid rgba(253,224,71,.38);border-radius:10px;padding:7px 10px;font-size:.77rem;line-height:1.36">
        <b style="color:#fde047">${sum.dueMilestone ? (hi?"🔔 इस सप्ताह जरूरी कार्य:":"🔔 Action Due Now:") : (hi?"⏳ अगला चरण:":"⏳ Next Milestone:")}</b>
        ${hi ? topTask.titleHi : topTask.titleEn} (${fmtShortCalDate(topTask.startDate, hi)})
      </div>` : ""}
    </div>`;

  tlHost.innerHTML = sum.milestones.map(m => {
    const winDates = m.start === m.end
      ? fmtShortCalDate(m.startDate, hi)
      : `${fmtShortCalDate(m.startDate, hi)} – ${fmtShortCalDate(m.endDate, hi)}`;
    const stLbl = m.status === "due"
      ? (hi ? `🔔 अभी करें • ${winDates}` : `🔔 DUE NOW • ${winDates}`)
      : (m.status === "done"
        ? (hi ? `✓ पूर्ण (दिन ${m.start})` : `✓ Done (Day ${m.start})`)
        : `${hi ? "दिन" : "Day"} ${m.start}–${m.end} • ${winDates}`);

    let jumpBtn = "";
    if(m.slideIdx > 0){
      jumpBtn = `<button type="button" class="np-cta" style="margin-top:6px;height:27px;font-size:.69rem" onclick="jumpToCropSlide('${c.id}',${m.slideIdx})">${hi?"सुरक्षा व दवा खुराक पन्ना खोलें →":"Open Spray Dose Panna →"}</button>`;
    } else if(m.kind === "harvest"){
      jumpBtn = `<button type="button" class="np-cta" style="margin-top:6px;height:27px;font-size:.69rem" onclick="closeSheets();selectCrop('${c.id}');openSheet('mandiSheet')">${hi?"मंडी भाव व MSP तुलना देखें →":"Compare Live Mandi & MSP →"}</button>`;
    }

    return `<div class="mf-step ${m.status}">
      <div class="mf-step-hdr">
        <div class="mf-step-title">${m.icon} ${hi ? m.titleHi : m.titleEn}</div>
        <span class="mf-step-date">${stLbl}</span>
      </div>
      <div class="mf-step-desc">${hi ? m.descHi : m.descEn}</div>
      ${jumpBtn}
    </div>`;
  }).join("");

  if(lBtn){
    lBtn.textContent = hi ? "🔊 सुनें" : "🔊 Listen";
    lBtn.classList.remove("on");
    const voiceSummary = hi
      ? `${c.name.hi} मेरी फ़सल कैलेंडर। ${ageHeadline}। बुवाई ${sowDtStr}, अनुमानित कटाई ${harvDtStr}। ${topTask ? "प्रमुख कार्य: " + topTask.titleHi + "। " + topTask.descHi : ""}`
      : `${c.name.en} Meri Fasal Calendar. ${ageHeadline}. Sown ${sowDtStr}, estimated harvest ${harvDtStr}. ${topTask ? "Priority action: " + topTask.titleEn + ". " + topTask.descEn : ""}`;
    lBtn.onclick = () => {
      const regTxt = (window.fpIndicLang?.isRegionalActive?.()) ? [document.getElementById("mfHeroHost")?.textContent || "", ...Array.from(document.querySelectorAll("#mfTimelineHost .mf-step.due, #mfTimelineHost .mf-step.next")).slice(0, 3).map(x => x.textContent)].join(". ") : "";
      speakCropVoice("mf_" + c.id, regTxt || voiceSummary, lBtn);
    };
  }
}

function shareMeriFasalWhatsApp(){
  const hi = lang === "hi";
  const cid = activeMfCropId || cropId;
  const c = CROPS.find(x => x.id === cid) || CROPS[0];
  let sum = buildMeriFasalSummary(c.id);
  if(!sum){
    saveActiveMeriFasalPlot();
    sum = buildMeriFasalSummary(c.id);
  }
  if(!sum) return;
  const dist = DISTRICTS.find(d => d.en === document.getElementById("dist")?.value) || DISTRICTS[0];
  const sowStr = fmtShortCalDate(addDaysToIso(sum.plot.sowDate, 0), hi);
  const lines = sum.milestones.map(m => {
    const dt = `${fmtShortCalDate(m.startDate, hi)}`;
    const flag = m.status === "due" ? "🔔 *" : (m.status === "done" ? "✅ " : "🗓️ ");
    const endFlag = m.status === "due" ? "*" : "";
    return `${flag}[${dt} | Day ${m.start}] ${hi ? m.titleHi : m.titleEn}${endFlag}`;
  }).join("\n");

  const hdr = hi
    ? `🌱 *फ़सल पन्ना — मेरी फ़सल कार्य-कैलेंडर*\n🌾 *फ़सल:* ${c.name.hi} (${sum.rawArea} ${sum.unitHi})\n📍 *क्षेत्र:* ${dist.hi}, ${getActiveStateName("hi")}\n📅 *बुवाई:* ${sowStr} (आज *${sum.das} दिन* पूर्ण)\n\n`
    : `🌱 *Fasal Panna — Meri Fasal Stage Calendar*\n🌾 *Crop:* ${c.name.en} (${sum.rawArea} ${sum.unitEn})\n📍 *Region:* ${dist.en}, ${getActiveStateName("en")}\n📅 *Sown:* ${sowStr} (*Day ${sum.das}* today)\n\n`;
  dispatchLocalizedWhatsApp(`${hdr}${lines}\n\n${getShareCtaHeading()}\n${makeCardUrl(c.id, "blueprint")}`);
}

function buildInCardMeriFasalStripHtml(c){
  const hi = lang === "hi";
  const sum = buildMeriFasalSummary(c.id);
  if(!sum){
    return `<div class="fp-mf-strip unset" onclick="openMeriFasalFor('${c.id}')">
      <div class="fp-mf-strip-l">
        <div class="fp-mf-strip-top">🌱 ${hi ? "मेरी फ़सल कैलेंडर (सिंचाई, खाद व रोग अलर्ट)" : "Meri Fasal Calendar (Irrigation, Fert & Pest Alerts)"}</div>
        <div class="fp-mf-strip-sub">${hi ? `अपनी ${c.name.hi} बुवाई तारीख जोड़कर चरणबद्ध रिमाइंडर पाएं` : `Set your ${c.name.en} sowing date for stage-wise dates`}</div>
      </div>
      <span class="fp-mf-cta">${hi ? "📅 तारीख जोड़ें" : "📅 Set Date"}</span>
    </div>`;
  }
  const act = sum.dueMilestone || sum.nextMilestone;
  const actTxt = act
    ? `${sum.dueMilestone ? (hi ? "🔔 अभी करें: " : "🔔 Due Now: ") : (hi ? "⏳ अगला: " : "⏳ Next: ")}${hi ? act.titleHi : act.titleEn} (${fmtShortCalDate(act.startDate, hi)})`
    : (hi ? "सभी चरण ट्रैक हो रहे हैं" : "All stages tracked");
  return `<div class="fp-mf-strip" onclick="openMeriFasalFor('${c.id}')">
    <div class="fp-mf-strip-l">
      <div class="fp-mf-strip-top">
        <span>🌱 ${sum.das >= 0 ? (hi ? `${sum.das} दिन की फ़सल` : `Day ${sum.das} DAS`) : (hi ? `${Math.abs(sum.das)} दिन बाद बुवाई` : `Sowing in ${Math.abs(sum.das)}d`)}</span>
        <small style="font-weight:750;color:#047857">• ${hi ? "बुवाई" : "Sown"} ${fmtShortCalDate(addDaysToIso(sum.plot.sowDate, 0), hi)} (${sum.pct}%)</small>
      </div>
      <div class="fp-mf-strip-sub">${actTxt}</div>
    </div>
    <span class="fp-mf-cta">${hi ? "कैलेंडर →" : "Calendar →"}</span>
  </div>`;
}

window.fpMeriFasal = {
  getPlots: () => meriFasalPlots,
  getSummary: buildMeriFasalSummary,
  getAllSummaries: getAllMeriFasalSummaries,
  open: openMeriFasalFor
};

function buildBlueprintSlide(c, slideIdx, totalSlides, ctxInfo){
  const { dist, rawArea, unitLabel, a } = ctxInfo;
  const bmKey = `${c.id}::blueprint`;
  const saved = isBookmarked(bmKey);
  const seedDisp = formatSeedDisp(c.info.seed, a, c.info.seedUnit);
  const url = makeCardUrl(c.id, "blueprint");

  const hi = lang === "hi";
  const distDisp = hi ? dist.hi : dist.en;
  const stateDisp = getActiveStateName(lang);
  const zoneTip = resolveCropSafeZoneTip(c, ZONES[dist.z], dist);
  const fertBullets = c.ferts.map(f => {
    const kg = (f.kg * a).toFixed(0);
    const bags = (f.kg * a / f.bag).toFixed(1);
    return `• ${f.n[lang]}: *${kg} kg* (${bags} ${hi ? "बोरी" : "bags"}) — ${f.w[lang]}`;
  }).join("\n");
  const footerMeta = partnerFooterLine(dist.en);

  const shareTxt = hi
    ? `🌾 *फ़सल पन्ना — बुवाई एवं खाद प्लान (${stateDisp})*\n📍 ${distDisp} • ${c.name.hi} (${rawArea} ${unitLabel})\n\n🌱 *उन्नत किस्में एवं बीज उपचार*\n• बुवाई समय: ${c.info.win} (दूरी: ${c.info.spc})\n• प्रमुख किस्में: ${c.info.var}\n• कुल बीज (${rawArea} ${unitLabel}): *${seedDisp}*\n• बीज उपचार: ${formatChemDualScript(c.info.treat.hi)}\n\n🧪 *खाद एवं उर्वरक तालिका (${rawArea} ${unitLabel})*\n${fertBullets}\n\n💡 *क्षेत्रीय सलाह:* ${zoneTip}${footerMeta ? `\n${footerMeta}` : ""}`
    : `🌾 *Fasal Panna — Sowing & Fertilizer Plan (${stateDisp})*\n📍 ${distDisp} • ${c.name.en} (${rawArea} ${unitLabel})\n\n🌱 *Recommended Varieties & Seed Care*\n• Sowing Window: ${c.info.win} (Spacing: ${c.info.spc})\n• Top Varieties: ${c.info.var}\n• Seed Rate (${rawArea} ${unitLabel}): *${seedDisp}*\n• Seed Treatment: ${formatChemDualScript(c.info.treat.en)}\n\n🧪 *Fertilizer Schedule (${rawArea} ${unitLabel})*\n${fertBullets}\n\n💡 *Regional Tip:* ${zoneTip}${footerMeta ? `\n${footerMeta}` : ""}`;

  sharePayloads[bmKey] = {
    title: hi ? `फ़सल पन्ना — ${c.name.hi} बीज व खाद` : `Fasal Panna — ${c.name.en} Seed & Fertilizer`,
    text: shareTxt,
    url,
    slip: {
      slug: `${c.id}-blueprint`,
      distEn: dist.en,
      dist: distDisp, crop: c.name[lang], area: `${rawArea} ${unitLabel}`,
      badge: `${c.name[lang]} • ${hi ? "बीज एवं खाद प्लान" : "SEED & FERTILIZER"}`,
      headline: `${c.name[lang]}: ${hi ? "हाइब्रिड किस्में, बीज उपचार व खाद" : "Hybrids, Seed Care & Fertilizer"}`,
      line1: `${hi ? "किस्में" : "Varieties"}: ${c.info.var} | ${c.info.win} (${c.info.spc})`,
      line2: `${hi ? "बीज उपचार" : "Seed Coat"} (${seedDisp}): ${c.info.treat[lang]}`,
      rxTitle: c.ferts[0] ? `${c.ferts[0].n[lang]}${c.ferts[1] ? " + " + c.ferts[1].n[lang] : ""}` : (hi ? "आधार खाद" : "Basal Nutrition"),
      brands: hi ? "मृदा स्वास्थ्य कार्ड व गोबर खाद अनुसार समायोजित करें" : "Adjust per Soil Health Card & FYM",
      m1Lbl: c.info.seedUnit==="plants" ? (hi ? "कुल पौधे" : "PLANTS") : (hi ? "कुल बीज" : "SEED QTY"), m1Val: `${seedDisp}`,
      m2Lbl: c.ferts[0] ? c.ferts[0].n[lang].slice(0,12) : "FERT 1", m2Val: c.ferts[0] ? `${(c.ferts[0].kg*a).toFixed(0)} kg` : "-",
      m3Lbl: c.ferts[1] ? c.ferts[1].n[lang].slice(0,12) : "FERT 2", m3Val: c.ferts[1] ? `${(c.ferts[1].kg*a).toFixed(0)} kg` : "-",
      phi: hi ? "बुवाई से 45 दिन" : "Day 0–45"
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
            <button type="button" class="fp-mf-pill ${meriFasalPlots[c.id]?'tracked':''}" onclick="openMeriFasalFor('${c.id}')">${meriFasalPlots[c.id] ? `📅 ${lang==="hi"?computeDasFromIso(meriFasalPlots[c.id].sowDate)+" दिन":"Day "+computeDasFromIso(meriFasalPlots[c.id].sowDate)}` : (lang==="hi"?"📅 मेरी फ़सल":"📅 Meri Fasal")}</button>
            <button type="button" class="fp-voice-pill" onclick="speakSlideByIndex(${slideIdx},this)">${lang==="hi"?"🔊 सुनें":"🔊 Listen"}</button>
            <span class="meta-chip">${lang==="hi"?(CAT_HI_LABELS[c.category]||c.category):c.category}</span>
          </div>
        </div>
        <h2 class="headline">${c.name[lang]}: ${lang==="en"?"Hybrids, Seed Care & Nutrition":"हाइब्रिड किस्में, बीज उपचार व खाद"}</h2>
      </div>

      <div class="cbody">
        <div class="cbody-top">

          ${buildInCardMeriFasalStripHtml(c)}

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
              <div class="insight-txt"><b>${seedTitle} (${seedDisp}):</b> ${formatChemDualScript(c.info.treat[lang])}</div>
            </div>
            <div class="insight-row">
              <span class="in-dot wx">i</span>
              <div class="insight-txt"><b>${lang==="en"?(dist.en+" Zone Tip"):(dist.hi+" क्षेत्रीय सलाह")}:</b> ${resolveCropSafeZoneTip(c, ZONES[dist.z], dist)}</div>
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
  const isDef = s.kind === "deficiency";

  const mIdx = medChoice[s.id] || 0;
  const m = s.meds[mIdx] || s.meds[0];
  const tot = (m.acre * a).toFixed(m.acre < 1 ? 2 : 0);
  const rxProf = resolveMedManagementProfile(s, m, tankL, tot, rawArea, unitLabel, a);
  const perPump = rxProf.b1Val;
  const tanksNum = m.water ? Math.max(1, Math.ceil((m.water * a) / tankL)) : 0;

  const hd = resolveRealHdFieldPhoto(c.id, s, m);
  const visualMediaHtml = `<img id="img-${s.id}-${slideIdx}" data-commons="${hd.commonsUrl||''}" data-cid="${s.id}" data-crop="${c.id}" src="${hd.url}" alt="${s.t.en}" decoding="async">
    <div class="hero-grad-clean"></div>`;

  const heroControlsHtml = `
    <span class="hero-marker-tag">🎯 ${lang==="hi" ? hd.markerHi : hd.markerEn}</span>
    <button type="button" class="hero-cmp-pill" onclick="event.stopPropagation();openDiagCompareFor('${c.id}','${s.id}',1)">🔍 <span>${lang==="en"?"HD & Compare":"HD ज़ूम व तुलना"}</span></button>`;

  const hi = lang === "hi";
  const distDisp = hi ? dist.hi : dist.en;
  const stateDisp = getActiveStateName(lang);
  const kEmoji = isDef ? "🧪" : (s.kind === "pest" ? "🐛" : "🍄");
  const kindTitle = isDef
    ? (hi ? "पोषक तत्व कमी" : "Nutrient Deficiency")
    : (s.kind === "pest" ? (hi ? "कीट समस्या" : "Pest Alert") : (hi ? "रोग समस्या" : "Disease Alert"));
  const fTest = infer10sFieldTestForCard(s);
  const humanStg = humanizeShareStage(s.stg, hi);
  const cleanSym = cleanShareSymptomText(s.sym[lang], hi);
  const cleanTest = stripRedundantCheckPrefix(fTest[lang]);
  const cleanIpm = stripRedundantCheckPrefix(s.ipm[lang]);
  const waitLine = humanizeSharePhi(s.phi, isDef, hi);
  const doseBlock = formatStructuredDoseLines(s, m, rxProf, tankL, tot, rawArea, unitLabel, a, hi);
  const cleanGuard = s.tankGuard ? String(s.tankGuard[lang]).replace(/^(?:Tank Rule|घोल नियम)\s*:\s*/i, "").trim() : "";
  const footerMeta = partnerFooterLine(dist.en);

  const block1 = hi
    ? `🌾 *फ़सल पन्ना — खेत सलाह (${stateDisp})*\n📍 ${distDisp} • ${c.name.hi} (${rawArea} ${unitLabel})`
    : `🌾 *Fasal Panna — Field Advisory (${stateDisp})*\n📍 ${distDisp} • ${c.name.en} (${rawArea} ${unitLabel})`;

  const block2 = hi
    ? `${kEmoji} *${kindTitle}: ${s.t.hi}*\n• अवस्था: ${humanStg} (${s.organLbl.hi})\n• पहचान: ${cleanSym}\n• 10-सेकंड जांच: ${cleanTest}`
    : `${kEmoji} *${kindTitle}: ${s.t.en}*\n• Stage: ${humanStg} (${s.organLbl.en})\n• Symptom: ${cleanSym}\n• 10-Sec Check: ${cleanTest}`;

  const block4Lines = [];
  if(!isDef && cleanIpm){
    block4Lines.push(hi ? `🌿 *बचाव (IPM):* ${cleanIpm}` : `🌿 *Prevention (IPM):* ${cleanIpm}`);
  }
  block4Lines.push(`⏳ ${waitLine}`);
  if(cleanGuard){
    block4Lines.push(hi ? `⚠️ *घोल सावधानी:* ${cleanGuard}` : `⚠️ *Mixing Note:* ${cleanGuard}`);
  }
  const shareTxt = `${block1}\n\n${block2}\n\n${doseBlock}\n\n${block4Lines.join("\n")}${footerMeta ? `\n${footerMeta}` : ""}`;

  sharePayloads[bmKey] = {
    title: `${hi ? "फ़सल पन्ना" : "Fasal Panna"} — ${c.name[lang]}: ${s.t[lang]}`,
    text: shareTxt,
    url,
    slip: {
      slug: s.id,
      distEn: dist.en,
      dist: distDisp, crop: c.name[lang], area: `${rawArea} ${unitLabel}`,
      badge: `${c.name[lang]} • ${kindTitle} (${humanStg})`,
      headline: s.t[lang],
      line1: cleanSym,
      line2: s.ipm[lang],
      rxTitle: `${formatChemDualScript(m.tech)} (${m.grp})`,
      brands: `${hi ? "ब्रांड" : "Brands"}: ${(m.brands||[]).join(" • ")}`,
      m1Lbl: rxProf.b1Lbl, m1Val: rxProf.b1Val,
      m2Lbl: rxProf.b2Lbl, m2Val: rxProf.b2Val,
      m3Lbl: rxProf.b3Lbl, m3Val: rxProf.b3Val,
      phi: isDef ? "0d (FCO)" : s.phi
    }
  };

  const nextIdx = (slideIdx + 1) < totalSlides ? (slideIdx + 1) : 0;
  const isLast = (slideIdx + 1) >= totalSlides;
  const molGridCls = s.meds.length === 2 ? "cols-2" : (s.meds.length > 3 ? "cols-scroll" : "cols-3");
  const kindBadgeLbl = isDef
    ? (lang === "en" ? "🧪 Nutrient" : "🧪 पोषक सुधार")
    : (s.kind === "pest" ? (lang === "en" ? "🐛 Pest" : "🐛 कीट सुरक्षा") : (lang === "en" ? "🍄 Disease" : "🍄 रोग सुरक्षा"));
  const ebCls = isDef ? "def-eb" : (s.kind === "pest" ? "pest-eb" : "dis-eb");

  return `<section class="slide ${curSlide===slideIdx?'active':''}" id="slide-${s.id}-${slideIdx}">
    <article class="scard">
      <div class="hero hd-photo-hero" id="hero-${s.id}-${slideIdx}">
        <div class="hero-diag-stage" onclick="openDiagCompareFor('${c.id}','${s.id}',1)">
          ${visualMediaHtml}
        </div>
        <div class="hero-top">
          <span class="hbadge ${s.kind}">${kindBadgeLbl} • ${s.stg}</span>
          <span class="hbadge">${slideIdx + 1} / ${totalSlides}</span>
        </div>
        ${heroControlsHtml}
      </div>

      <div class="card-head">
        <div class="meta-row">
          <span class="meta-eyebrow ${ebCls}">${c.name[lang]} • ${s.organLbl[lang]}</span>
          <div class="meta-pills">
            <button type="button" class="fp-voice-pill" onclick="speakSlideByIndex(${slideIdx},this)">${lang==="hi"?"🔊 सुनें":"🔊 Listen"}</button>
            ${isDef ? `<span class="meta-chip fco-safe">${lang==="en"?"0d Safe (FCO)":"पोषक सुरक्षित"}</span>` : `<span class="meta-chip phi">PHI ${s.phi}</span>`}
          </div>
        </div>
        <h2 class="headline">${s.t[lang]}</h2>
      </div>

      <div class="cbody">
        <div class="cbody-top">

          <div class="insight-card">
            <div class="insight-row">
              <span class="in-dot sym">!</span>
              <div class="insight-txt"><b>${lang==="en"?"Symptom:":"मुख्य पहचान:"}</b> ${s.sym[lang]}</div>
            </div>
            <div class="insight-row">
              <span class="in-dot ipm">✓</span>
              <div class="insight-txt"><b>${isDef ? (lang==="en"?"10s Check & Fix:":"जांच व सुधार:") : (lang==="en"?"First-Line IPM:":"प्रथम बचाव:")}</b> ${s.ipm[lang]}</div>
            </div>
            <div class="insight-row">
              <span class="in-dot look">?</span>
              <div class="insight-txt"><b>${lang==="en"?"Look-Alike:":"भ्रम न करें:"}</b> ${s.look[lang]} <button type="button" class="fp-cmp-inline-btn" onclick="openDiagCompareFor('${c.id}','${s.id}',2)">⚖️ ${lang==="en"?"Compare":"तुलना"} ↗</button></div>
            </div>
          </div>
        </div>

        <div class="dose-card ${isDef ? 'def-dose' : ''}">
          ${s.meds.length > 1 ? `<div class="mol-tabs ${molGridCls}">
            ${s.meds.map((opt, oi) => `<button class="mtab ${oi===mIdx?'on':''}" onclick="switchMed('${s.id}',${oi})">${oi+1}. ${(opt.brands&&opt.brands[0])?opt.brands[0].split(" (")[0].slice(0,14):opt.tech.split(" ")[0]}</button>`).join("")}
          </div>` : ""}
          <div class="mol-title">
            <span>${formatChemDualScript(m.tech)}</span>
            <span class="grp">${m.grp}</span>
          </div>
          <div class="brands-inline"><span>${lang==="en"?"Brands:":"ब्रांड:"}</span> ${(m.brands||[]).join(" • ")}</div>
          <div class="fp-rx-protocol">${rxProf.protocolLine}</div>
          <div class="metrics">
            <div class="mbox">
              <small>${rxProf.b1Lbl}</small>
              <b>${rxProf.b1Val}</b>
              <i>${rxProf.b1Sub}</i>
            </div>
            <div class="mbox">
              <small>${rxProf.b2Lbl}</small>
              <b>${rxProf.b2Val}</b>
              <i>${rxProf.b2Sub}</i>
            </div>
            <div class="mbox">
              <small>${rxProf.b3Lbl}</small>
              <b>${rxProf.b3Val}</b>
              <i>${rxProf.b3Sub}</i>
            </div>
          </div>
          ${s.tankGuard ? `<div class="fp-tank-guard">⚠️ ${s.tankGuard[lang]}</div>` : ""}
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

  const hi = lang === "hi";
  const distDisp = hi ? dist.hi : dist.en;
  const footerMeta = partnerFooterLine(dist.en);
  const shareTxt = hi
    ? `🌾 *फ़सल पन्ना — सुरक्षित स्प्रे एवं टंकी घोल के 5 नियम*\n📍 ${distDisp}, ${getActiveStateName("hi")} • ${c.name.hi} (${rawArea} ${unitLabel})\n\n1️⃣ *लेबल जांच:* बोतल पर टेक्निकल % और फसल लेबल अवश्य मिलाएं।\n2️⃣ *W-A-L-E घोल क्रम:* आधी टंकी पानी → पाउडर (WP/WG) → गाढ़ा तरल (SC/SL) → तेल दवा (EC) → पूरा पानी भरें।\n3️⃣ *मधुमक्खी व धूप सुरक्षा:* फूल अवस्था में शाम 3:30 बजे के बाद ही स्प्रे करें; 34°C से ऊपर सल्फर न छिड़कें।\n4️⃣ *ग्रुप बदलाव:* अगले स्प्रे में दूसरा IRAC/FRAC ग्रुप चुनें व तुड़ाई प्रतीक्षा (PHI) का पालन करें।\n5️⃣ *कुल पानी मात्रा (${rawArea} ${unitLabel}):* *${Math.round(200 * a)} लीटर पानी* (${totalTanks} × ${tankL}L टंकी)।${footerMeta ? `\n${footerMeta}` : ""}`
    : `🌾 *Fasal Panna — 5 Safe Spraying & Tank-Mixing Rules*\n📍 ${distDisp}, ${getActiveStateName("en")} • ${c.name.en} (${rawArea} ${unitLabel})\n\n1️⃣ *Check Label:* Verify active technical % & CIB&RC crop leaflet at counter.\n2️⃣ *W-A-L-E Mixing Order:* 50% Water → WP/WG Powder → SC/SL Liquid → EC Oil → Top up water.\n3️⃣ *Pollinator & Heat Guard:* Spray after 3:30 PM during flowering; avoid Sulphur above 34°C.\n4️⃣ *Rotate Mode:* Switch IRAC/FRAC group on repeat sprays & observe harvest wait days.\n5️⃣ *Water Volume (${rawArea} ${unitLabel}):* *${Math.round(200 * a)} L water* (${totalTanks} × ${tankL}L tanks).${footerMeta ? `\n${footerMeta}` : ""}`;

  sharePayloads[bmKey] = {
    title: hi ? "फ़सल पन्ना — सुरक्षित स्प्रे के 5 नियम" : "Fasal Panna — W-A-L-E Tank Mixing & Spray Rules",
    text: shareTxt,
    url,
    slip: {
      slug: "spray-rules",
      distEn: dist.en,
      dist: distDisp, crop: c.name[lang], area: `${rawArea} ${unitLabel}`,
      badge: hi ? "सुरक्षित स्प्रे एवं टंकी घोल नियम" : "SAFE TANK MIXING & COUNTER CHECKLIST",
      headline: hi ? "स्प्रे टंकी भरने से पहले 5 सुरक्षा नियम" : "5 Spray Rules Before Filling the Tank",
      line1: hi ? "W-A-L-E क्रम: 50% पानी -> पाउडर WP/WG -> गाढ़ा SC/SL -> तेल EC -> पूरा पानी" : "W-A-L-E Order: 50% Water -> WP/WG Powders -> SC/SL Liquids -> EC Oils -> 100% Water",
      line2: hi ? "फूल अवस्था में शाम 3:30 बाद स्प्रे करें; कॉपर व सूक्ष्म-पोषक अंधाधुंध न मिलाएं।" : "Spray after 3:30 PM in bloom for honeybees; avoid Copper + Micronutrient blind mixes.",
      rxTitle: hi ? "बोतल पर टेक्निकल % व CIB&RC फसल लेबल मिलाएं" : "Verify Active Molecule % & CIB&RC Crop Leaflet",
      brands: hi ? "अगले स्प्रे में दूसरा IRAC / FRAC ग्रुप चुनें" : "Rotate IRAC / FRAC group numbers on consecutive sprays",
      m1Lbl: hi ? "पानी / एकड़" : "WATER / ACRE", m1Val: "180–220 L",
      m2Lbl: `${tankL}L ${hi ? "टंकी" : "TANKS"}`, m2Val: `${totalTanks} ${hi ? "टंकी" : "tanks"}`,
      m3Lbl: hi ? "किसान हेल्पलाइन" : "HELPLINE", m3Val: "1551",
      phi: hi ? "लेबल अनुसार" : "Per Label"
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

  const gridPillHtml = `<button type="button" class="fp-grid-pill" onclick="openSheet('cropGridSheet')">⊞ <span>${lang==="en"?"40 Crops":"40 फ़सलें"}</span></button>`;
  const diagPillHtml = `<button type="button" class="fp-diag-pill" onclick="openSymptomTriageStudio()">🩺 <span>${lang==="en"?"Diagnose":"लक्षण पहचान"}</span></button>`;
  const cropBarEl = document.getElementById("cropBar");
  cropBarEl.innerHTML = gridPillHtml + diagPillHtml + catHtml + sorted.map(cr => {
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
  if (window.fpIndicLang && window.fpIndicLang.refreshNow) window.fpIndicLang.refreshNow(20);

  /* Verified Field-Symptom Photo Error Guard -> Clean Offline Leaf Fallback Only When Offline */
  host.querySelectorAll("img[id^='img-']").forEach(img => {
    img.addEventListener("error", function(){
      const failedSrc = this.getAttribute("src") || "";
      if(failedSrc) _missingAssets.add(failedSrc);
      const cid = this.getAttribute("data-cid");
      const crId = this.getAttribute("data-crop");
      const crObj = CROPS.find(x => x.id === crId) || CROPS[0];
      const cardObj = (crObj?.cards || []).find(x => x.id === cid);
      const stageBox = this.closest(".hero-diag-stage");
      if(cardObj && stageBox){
        stageBox.innerHTML = buildCleanOfflineLeafSvg(cardObj);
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

  /* Open Userbase Discovery: Search ALL Unverified & Verified Profiles (0, 1, or 2+ chars) */
  let peopleHtml = "";
  if (window.fpVadSambad && typeof window.fpVadSambad.searchPeersLocal === "function") {
    const cleanQ = q.replace(/^@+/, "");
    const meProf = window.fpVadSambad.getProfile ? window.fpVadSambad.getProfile() : null;
    const limitN = cleanQ.length >= 1 ? 10 : 5;
    const matchedPeers = window.fpVadSambad.searchPeersLocal(cleanQ).slice(0, limitN);
    if (matchedPeers.length) {
      peopleHtml = `<div style="padding:4px 4px 6px;font-size:.68rem;font-weight:850;color:#2563eb;text-transform:uppercase;letter-spacing:.4px">${lang==="en"?"Community Members (@Profiles — All Users)":"समुदाय सदस्य (@प्रोफ़ाइल — सभी सदस्य)"}</div>` +
        matchedPeers.map(m => {
          const isMe = Boolean(meProf && m.uid === meProf.uid);
          const hnd = window.fpVadSambad.normalizeHandle ? window.fpVadSambad.normalizeHandle(m.username, m.name, m.uid) : (m.username || "member");
          const youTag = isMe ? ` <span style="background:#2563eb;color:#fff;font-size:.59rem;padding:1.5px 6px;border-radius:99px;vertical-align:middle">${lang==="en"?"YOU":"आप"}</span>` : "";
          const subLine = [m.position || m.role || "Member", m.location ? ("📍 " + m.location) : ""].filter(Boolean).join(" • ");
          return `
          <div class="s-item" style="border-color:${isMe ? "#60a5fa" : "#bfdbfe"};background:linear-gradient(90deg,${isMe ? "#dbeafe" : "#eff6ff"},#ffffff)" onclick="closeSheets();window.fpVadSambad.open();setTimeout(()=>window.fpVadSambad.openMember('${String(m.uid).replace(/'/g,"")}'),90)">
            <div style="display:flex;align-items:center;gap:10px;min-width:0">
              <img src="${String(m.avatar||'./icon-192.png').replace(/"/g,'&quot;')}" alt="" style="width:36px;height:36px;border-radius:50%;object-fit:cover;border:2px solid #2563eb;flex-shrink:0">
              <div style="min-width:0">
                <strong style="display:block;color:#0f172a">${String(m.name||"Member").replace(/</g,"&lt;")} <span style="color:#2563eb;font-size:.74rem">@${String(hnd).replace(/</g,"&lt;")}</span>${m.verified?" ✓":""}${youTag}</strong>
                <small style="display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${String(subLine).replace(/</g,"&lt;")}</small>
              </div>
            </div>
            <span class="seam-tag blue" style="flex-shrink:0">${isMe ? (lang==="en"?"MY PROFILE →":"मेरी प्रोफ़ाइल →") : (lang==="en"?"PROFILE →":"प्रोफ़ाइल →")}</span>
          </div>`;
        }).join("") +
        (hits.length ? `<div style="padding:8px 4px 4px;font-size:.68rem;font-weight:850;color:var(--mut);text-transform:uppercase;letter-spacing:.4px">${lang==="en"?"Crops, Hybrids & Pest Guides":"फ़सल, किस्में व कीट गाइड"}</div>` : "");
    }
    if (!renderSearchList._fromRemote && window.fpVadSambad.fetchRemoteUsersLive) {
      clearTimeout(renderSearchList._remTmr);
      renderSearchList._remTmr = setTimeout(() => {
        window.fpVadSambad.fetchRemoteUsersLive(cleanQ, () => {
          if (document.getElementById("searchSheet")?.classList.contains("open")) {
            renderSearchList._fromRemote = true;
            renderSearchList();
            renderSearchList._fromRemote = false;
          }
        });
      }, cleanQ.length >= 1 ? 240 : 60);
    }
  }

  document.getElementById("searchList").innerHTML = peopleHtml + (hits.slice(0, 28).map(h => `
    <div class="s-item" onclick="jumpToCropSlide('${h.cropId}', ${h.slideIdx})">
      <div>
        <strong>${h.icon} ${h.cropName} — ${h.title}</strong>
        <small>${h.brands.slice(0, 96)}${h.brands.length>96?"…":""}</small>
      </div>
      <span class="seam-tag ${h.kind==='deficiency'?'amber':(h.kind==='pest'?'':(h.kind==='seed'?'green':'blue'))}" style="flex-shrink:0">${h.kind==='deficiency'?(lang==="hi"?"पोषण →":"NUTRIENT →"):h.kind.toUpperCase()+" →"}</span>
    </div>
  `).join("")) || (peopleHtml ? "" : `<div style="padding:14px;color:var(--mut);font-size:.85rem">No matching @username, member, crop, hybrid, or pest found.</div>`);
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

/* PWA Install + Offline Status (Upgraded v35.0 Main-UI Smart Install Bridge) */
window.addEventListener("beforeinstallprompt", e => {
  e.preventDefault();
  deferredInstallPrompt = e;
  window._fpDeferredPrompt = e;
  document.body.classList.add("fp-install-ready");
  document.getElementById("installMiniBtn")?.classList.add("show");
  if (typeof window._fpOnInstallPromptReady === "function") window._fpOnInstallPromptReady(e);
});
window.addEventListener("appinstalled", () => {
  deferredInstallPrompt = null;
  window._fpDeferredPrompt = null;
  document.body.classList.remove("fp-install-ready");
  document.body.classList.add("fp-is-installed");
  document.getElementById("installMiniBtn")?.classList.remove("show");
  document.getElementById("fpInstallAppSheet")?.classList.remove("open");
  document.getElementById("fpInstallToastBar")?.classList.remove("show");
  showToast(lang==="en" ? "✓ Fasal Panna App installed on your device!" : "✓ फ़सल पन्ना ऐप आपके डिवाइस पर इंस्टॉल हो गया!");
});
async function triggerInstall(){
  if (typeof window.fpSmartInstallApp === "function") {
    return window.fpSmartInstallApp();
  }
  if(deferredInstallPrompt){
    deferredInstallPrompt.prompt();
    const choice = await deferredInstallPrompt.userChoice;
    if (choice && choice.outcome === "accepted") {
      document.body.classList.add("fp-is-installed");
    }
    deferredInstallPrompt = null;
    window._fpDeferredPrompt = null;
    document.getElementById("installMiniBtn")?.classList.remove("show");
  } else {
    showToast(lang==="en" ? "Browser Menu (⋮ or Share) → Tap 'Install app / Add to Home Screen'" : "ब्राउज़र मेनू (⋮) → 'Install app / Add to Home Screen' दबाएं");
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

  /* 1. Lock deep-link state/crop BEFORE first render so shared links never flash or overwrite */
  window._fpBootRoutingBusy = true;
  const dl = window._fpDeepLink || {};
  if(dl.crop) cropId = dl.crop;
  const initSt = dl.state || geoState.stateCode || prefs.stateCode || "RJ";
  const initDist = (dl.state && dl.state !== (geoState.stateCode || prefs.stateCode)) ? "" : (geoState.distEn || prefs.dist || "");

  populateStateSelectors();
  populateStateBeltsAndUnits(prefs.unit || null);
  populateDist(initDist || "Jaipur");
  syncChromeLanguage();
  if(!dl.crop) renderAll();

  /* 2. Fetch ONLY the user's active State pack & active/deep-linked Crop pack */
  await activateStateAndDistrict(initSt, initDist, Boolean(dl.crop || prefs.cropId));

  const routed = await applyHashRouteAsync(true);
  window._fpBootRoutingBusy = false;
  renderAll();
  syncUrlHashQuietly();
  if(routed && flipMode === "snap") setTimeout(() => goToSlide(curSlide, false), 40);

  /* 2b. Live Mandi & Weather Real-Time Heartbeat (Boot + Tab Return + 10m Interval) */
  setTimeout(() => { if(navigator.onLine) syncLiveMandiQuotes(true); }, 1400);
  setInterval(() => {
    if(document.visibilityState === "visible" && navigator.onLine){
      syncLiveMandiQuotes(true);
      const curD = DISTRICTS.find(d => d.en === document.getElementById("dist")?.value) || DISTRICTS[0];
      const curZ = ZONES[curD.z] || Object.values(ZONES)[0];
      const curC = CROPS.find(c => c.id === cropId) || CROPS[0];
      if(typeof refreshWeatherForActiveDistrict === "function") refreshWeatherForActiveDistrict();
      else if(typeof fetchLiveWeather === "function" && curD.lat) fetchLiveWeather(curD.lat, curD.lon, curD.en, curZ, curC);
    }
  }, 10 * 60 * 1000);
  document.addEventListener("visibilitychange", () => {
    if(document.visibilityState === "visible" && navigator.onLine){
      syncLiveMandiQuotes(true);
    }
  });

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
  if (/WhatsApp|TelegramBot|facebookexternalhit|Facebot|Twitterbot|Instagram.*Crawler|bot|crawler|spider|prerender/i.test(navigator.userAgent || "")) return;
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
    const lg = (window.fpIndicLang && typeof window.fpIndicLang.getCode === "function")
      ? window.fpIndicLang.getCode()
      : ((window.FPStore && window.FPStore.lang) || ((typeof lang !== "undefined" && lang) ? lang : "hi"));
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

  let activeCardEnteredMs = Date.now();
  let lastEventSig = "";
  let lastEventMs = 0;
  let humanTouched = false;
  let maxScrollPct = 0;
  let lastFlushedDwellSec = 0;

  function markHumanActivity() {
    humanTouched = true;
    const docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    maxScrollPct = Math.max(maxScrollPct, Math.min(100, Math.round((window.scrollY / docH) * 100)));
  }
  window.addEventListener("scroll", markHumanActivity, { passive: true });
  window.addEventListener("pointerdown", markHumanActivity, { passive: true });
  window.addEventListener("keydown", markHumanActivity, { passive: true });

  function persistQueue() {
    if (queue.length > 60) queue = queue.slice(-60);
    safeSetRaw("local", QUEUE_KEY, JSON.stringify(queue));
  }

  function trackFpEvent(eventName, extra) {
    const meta = getContextMeta();
    const ev = String(eventName || "view");
    const cr = (extra && extra.crop) || meta.crop;
    const cd = (extra && extra.card) || "";
    const qr = (extra && extra.q) || "";
    const now = Date.now();
    const sig = `${ev}|${cr}|${cd}|${qr}`;
    if (ev !== "session_dwell" && sig === lastEventSig && (now - lastEventMs < 2500)) return;
    lastEventSig = sig;
    lastEventMs = now;
    if (ev !== "session_dwell") {
      activeCardEnteredMs = now;
      lastFlushedDwellSec = 0;
    }
    const item = {
      ts: nowIstString(),
      e: ev,
      crop: cr,
      card: cd,
      q: qr,
      st: (extra && extra.state) || meta.state,
      dist: (extra && extra.district) || meta.district,
      lang: meta.lang
    };
    queue.push(item);
    persistQueue();
    scheduleFlush(ev === "app_open" ? 1800 : 6500);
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
    const vsMe = (window.fpVadSambad && typeof window.fpVadSambad.getProfile === "function") ? window.fpVadSambad.getProfile() : null;
    if (bannerTitle && bannerSub && bannerBtn) {
      if (vsMe && vsMe.name) {
        const h = window.fpVadSambad.normalizeHandle ? window.fpVadSambad.normalizeHandle(vsMe.username, vsMe.name, vsMe.uid) : (vsMe.username || "member");
        bannerTitle.textContent = `${vsMe.verified ? "✓" : "🟢"} ${vsMe.name} (@${h})`;
        bannerSub.textContent = `${vsMe.position || vsMe.role || "Member"} • 📍 ${vsMe.location || "India"}`;
        bannerBtn.textContent = isHi ? "प्रोफ़ाइल →" : "Profile →";
      } else if (prof && (prof.name || prof.mobile)) {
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
    if (typeof window.fpAdoptLegacyFarmerProfile === "function") window.fpAdoptLegacyFarmerProfile(profObj);
    document.getElementById("profileSheet")?.classList.remove("open");
    syncProfileLanguageUI();

    if (typeof showToast === "function") {
      showToast(isHi ? "✓ प्रोफाइल सेव हो गया!" : "✓ Profile saved to Fasal Panna!");
    }

    trackFpEvent("profile_saved", { card: role });

    if (typeof window.fpOnboardDirectToCommunity === "function") {
      window.fpOnboardDirectToCommunity(profObj);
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
    if (typeof window.fpOnboardDirectToCommunity === "function") {
      await window.fpOnboardDirectToCommunity(profObj);
      safeSetRaw("local", "fp_pending_lead_v14", "");
    }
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

  /* Record real [XXs] single-card reading dwell & flush queue reliably on backgrounding or exit */
  function recordExitDwellAndFlush() {
    if (humanTouched) {
      const dwellSec = Math.min(600, Math.round((Date.now() - activeCardEnteredMs) / 1000));
      if (dwellSec >= 3 && (dwellSec - lastFlushedDwellSec) >= 3) {
        lastFlushedDwellSec = dwellSec;
        const curV = document.body?.getAttribute("data-vertical") || "crop";
        const dk = (typeof currentDeckKeys !== "undefined" && Array.isArray(currentDeckKeys) && typeof curSlide === "number")
          ? currentDeckKeys[curSlide]
          : null;
        const baseCard = curV === "crop" ? (dk?.cardId || "blueprint") : curV;
        trackFpEvent("session_dwell", {
          crop: curV === "crop" ? (dk?.cropId || (typeof cropId !== "undefined" ? cropId : "mustard")) : curV,
          card: `${baseCard} [${dwellSec}s]`,
          q: `scroll:${maxScrollPct}%`
        });
      }
    }
    flushQueue(true);
  }
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") recordExitDwellAndFlush();
  });
  window.addEventListener("pagehide", recordExitDwellAndFlush);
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
  const AUTO_REFRESH_MS = 4 * 60 * 1000;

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
    if (window.fpIndicLang && typeof window.fpIndicLang.getMeta === "function") {
      return window.fpIndicLang.getMeta().base === "hi" ? "hi" : "en";
    }
    try {
      if (typeof lang !== "undefined" && (lang === "hi" || lang === "en")) return lang;
    } catch (e) {}
    const curAttr = document.getElementById("langBtn")?.getAttribute("data-cur-lang");
    if (curAttr) return curAttr === "hi" ? "hi" : "en";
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
    if (window.fpIndicLang && window.fpIndicLang.isRegionalActive && window.fpIndicLang.isRegionalActive()) {
      window.fpIndicLang.refreshNow(20);
      return;
    }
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

    const titleTxt = String((isHi ? (st.title?.hi || st.title?.en) : (st.title?.en || st.title?.hi)) || "").replace(/&amp;/gi, "&").replace(/&quot;/gi, '"').replace(/&#39;|&#8217;/gi, "'");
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

    /* LIVE-FIRST CHRONOLOGICAL ORDER:
       1) Admin Pinned stories first
       2) ALL fresh Live RSS stories sorted newest-first (so Card #1 is today's latest live news!)
       3) Static seed stories appended at the end as offline fallback */
    return pinned.concat(live).concat(seeds).slice(0, 48);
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
    const savedOv = (localStorage.getItem("fp_gas_endpoint_v14") || "").trim();
    const ep = savedOv.startsWith("https://script.google.com/")
      ? savedOv
      : ((typeof APP_CONFIG !== "undefined" && APP_CONFIG.analyticsEndpoint) ? String(APP_CONFIG.analyticsEndpoint).trim() : DEFAULT_GAS_EP);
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
        let rawTitle = String(it.title || "").replace(/&amp;/gi, "&").replace(/&quot;/gi, '"').replace(/&#39;|&#8217;/gi, "'").replace(/&#8211;|&#8212;/gi, "–").trim();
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
    /* Secondary CORS XML Fallback if rss2json is rate-limited */
    if (collected.length < 3 && typeof DOMParser !== "undefined") {
      await Promise.allSettled(CLIENT_RSS_FEEDS.slice(0, 2).map(async feed => {
        const ctrl = new AbortController();
        const tm = setTimeout(() => ctrl.abort(), 6500);
        const rawUrl = `https://api.allorigins.win/raw?url=${encodeURIComponent(feed.rss)}`;
        const r = await fetch(rawUrl, { signal: ctrl.signal });
        clearTimeout(tm);
        if (!r.ok) return;
        const xmlTxt = await r.text();
        const doc = new DOMParser().parseFromString(xmlTxt, "text/xml");
        Array.from(doc.querySelectorAll("item")).slice(0, 6).forEach((el, idx) => {
          let rawTitle = (el.querySelector("title")?.textContent || "").trim();
          let publisher = feed.defaultSource;
          const dashIdx = rawTitle.lastIndexOf(" - ");
          if (dashIdx > 18) {
            publisher = rawTitle.slice(dashIdx + 3).trim();
            rawTitle = rawTitle.slice(0, dashIdx).trim();
          }
          const desc = (el.querySelector("description")?.textContent || "").trim();
          const link = (el.querySelector("link")?.textContent || "").trim();
          const pubDate = (el.querySelector("pubDate")?.textContent || "").trim();
          if (!rawTitle || !isGenuineAgriStory(rawTitle, desc)) return;
          const sum60 = capTo60Words(desc || rawTitle, rawTitle);
          collected.push({
            id: fpHashId("xml_", rawTitle + "|" + idx),
            pinned: false,
            topic: classifyTopic(rawTitle, sum60, feed.topic),
            source: publisher,
            publishedAt: pubDate && !isNaN(new Date(pubDate).getTime()) ? new Date(pubDate).toISOString() : new Date().toISOString(),
            url: link,
            image: "",
            title: { en: rawTitle, hi: rawTitle },
            summary: { en: sum60, hi: sum60 }
          });
        });
      }));
    }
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

    const slideNode = document.querySelector(`#newsSlidesHost .slide[data-sid="${safeAttrSelectorVal(id)}"]`);
    const isReg = Boolean(window.fpIndicLang && window.fpIndicLang.isRegionalActive && window.fpIndicLang.isRegionalActive());
    const t = (isReg && slideNode?.querySelector(".nheadline")?.textContent) || (isHi ? (st.title?.hi || st.title?.en) : (st.title?.en || st.title?.hi));
    const s = (isReg && slideNode?.querySelector(".nsummary")?.textContent) || capTo60Words(isHi ? (st.summary?.hi || st.summary?.en) : (st.summary?.en || st.summary?.hi), t);
    const utter = new SpeechSynthesisUtterance(`${t}. ${s}`);
    utter.lang = (typeof getActiveIndicVoiceLocale === "function") ? getActiveIndicVoiceLocale() : (isHi ? "hi-IN" : "en-IN");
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
    const regActive = Boolean(window.fpIndicLang && window.fpIndicLang.isRegionalActive && window.fpIndicLang.isRegionalActive());
    const activeSlide = document.querySelector("#newsSlidesHost .slide.active");

    let t = isHi ? (st.title?.hi || st.title?.en) : (st.title?.en || st.title?.hi);
    let s = capTo60Words(isHi ? (st.summary?.hi || st.summary?.en) : (st.summary?.en || st.summary?.hi), t);
    let tk = (st.takeaway && st.takeaway[isHi ? "hi" : "en"]) || defaultTakeawayForTopic(st.topic, isHi);

    if (regActive && activeSlide) {
      const domT = activeSlide.querySelector(".nheadline")?.textContent?.trim();
      const domS = activeSlide.querySelector(".nsummary")?.textContent?.trim();
      const domTkNode = activeSlide.querySelector(".ntake-content");
      if (domT) t = domT;
      if (domS) s = domS;
      if (domTkNode) {
        const bTxt = domTkNode.querySelector("b")?.textContent || "";
        tk = domTkNode.textContent.replace(bTxt, "").trim() || tk;
      }
    }

    const lCode = getActiveInterfaceLangCode();
    const appLink = `https://fasalpanna.in/#tab=news&lang=${encodeURIComponent(lCode)}`;
    const bodyCore = `📰 *${t}*\n\n${s}\n\n💡 *${isHi ? "किसान / कृषि लाभ" : "Key Takeaway"}:* ${tk}\n📌 ${isHi ? "स्रोत" : "Source"}: ${st.source} (${st.url})`;
    const locBody = (regActive && window.fpIndicLang && typeof window.fpIndicLang.localizeMultilineSync === "function")
      ? window.fpIndicLang.localizeMultilineSync(bodyCore)
      : bodyCore;
    const cta = getShareCtaHeading();

    if (navigator.share) {
      navigator.share({
        title: t,
        text: `${locBody}\n\n${cta.replace(/\*/g, "")}\n`,
        url: appLink
      }).catch(() => {});
    } else {
      dispatchLocalizedWhatsApp(`${locBody}\n\n${cta}\n${appLink}`);
    }
    if (window.fpAnalytics && typeof window.fpAnalytics.track === "function") {
      window.fpAnalytics.track("news_share", { card: st.source, q: String(t).slice(0, 50), lang: lCode });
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
      .npic-wrap{position:relative;height:34.5%;min-height:134px;max-height:204px;background:#071d14;overflow:hidden;flex-shrink:0}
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

    /* 2. Backup MutationObserver on #langBtn text (yields to v32 Pan-India Engine) */
    const langBtn = document.getElementById("langBtn");
    if (langBtn && typeof MutationObserver !== "undefined") {
      let lastBtnTxt = langBtn.textContent;
      const obs = new MutationObserver(() => {
        if (window.fpIndicLang) return;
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
    const isReg = Boolean(window.fpIndicLang && window.fpIndicLang.isRegionalActive && window.fpIndicLang.isRegionalActive());
    const isHi = getLang() === "hi";
    if (!isReg) {
      const cLbl = document.getElementById("fpLblCropTab");
      const nLbl = document.getElementById("fpLblNewsTab");
      if (cLbl) cLbl.textContent = isHi ? "फ़सल गाइड" : "Crop Guide";
      if (nLbl) nLbl.textContent = isHi ? "60w ख़बरें" : "60w News";
    }
    updateModeBadgeCount();
    renderNewsTopicRail();
    if (isReg && window.fpIndicLang.refreshNow) window.fpIndicLang.refreshNow(20);
  }

  function switchTab(mode) {
    stopSpeech();
    if (window.fpVadSambad && typeof window.fpVadSambad.hideForOtherTab === "function") {
      window.fpVadSambad.hideForOtherTab();
    }
    if (window.fpMusicStudio && typeof window.fpMusicStudio.hideForOtherTab === "function") {
      window.fpMusicStudio.hideForOtherTab();
    }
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
      const titleTxt = String((isHi ? (st.title?.hi || st.title?.en) : (st.title?.en || st.title?.hi)) || "").replace(/&amp;/gi, "&").replace(/&quot;/gi, '"').replace(/&#39;|&#8217;/gi, "'");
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
      const isRegIndic = Boolean(window.fpIndicLang && window.fpIndicLang.isRegionalActive && window.fpIndicLang.isRegionalActive());
      const trStatusChip = (!isRegIndic && needsTr && navigator.onLine)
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
    setTimeout(() => { if (navigator.onLine) syncLiveNews(false); }, 1800);
    setInterval(() => { if (document.visibilityState === "visible" && navigator.onLine) syncLiveNews(false); }, AUTO_REFRESH_MS);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible" && activeTab === "news" && navigator.onLine) syncLiveNews(false);
    });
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