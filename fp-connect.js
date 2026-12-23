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
    if (window.fpIndicLang && typeof window.fpIndicLang.getMeta === "function") return window.fpIndicLang.getMeta().base === "hi";
    return (typeof lang !== "undefined" && lang === "hi");
  }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function loadNotifState() {
    try {
      const raw = JSON.parse(localStorage.getItem(NOTIF_STORE_KEY) || "null") || [];
      rtNotifs = raw.filter(n => n && n.id && !String(n.id).startsWith("rtn_seed_") && !String(n.postId || "").startsWith("vs_seed_"));
    } catch (e) { rtNotifs = []; }
    try { seenSigs = JSON.parse(localStorage.getItem(SEEN_SIGNATURES_KEY) || "{}") || {}; } catch (e) { seenSigs = {}; }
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

  let _sharedChimeCtx = null;
  function playSoftChime() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!_sharedChimeCtx || _sharedChimeCtx.state === "closed") {
        _sharedChimeCtx = new AudioCtx();
      }
      const ctx = _sharedChimeCtx;
      if (ctx.state === "suspended") ctx.resume().catch(() => {});
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(587.33, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.11);
      gain.gain.setValueAtTime(0.035, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.onended = () => { try { osc.disconnect(); gain.disconnect(); } catch (e) {} };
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
  window.fpPushLiveNotification = pushRealtimeNotification;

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
    const vsBtn = null; // Handled by Internal Connection Share Studio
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
    let pulseBusy = false;

    async function runQuietSync() {
      if (pulseBusy || document.visibilityState !== "visible" || !navigator.onLine) return;
      pulseBusy = true;
      try {
        if (window.fpVadSambad && typeof window.fpVadSambad.refreshQuiet === "function") {
          const ok = await window.fpVadSambad.refreshQuiet();
          consecutiveMiss = ok ? 0 : Math.min(3, consecutiveMiss + 1);
        }
        if (typeof window._fpSyncDmsHeartbeat === "function") {
          window._fpSyncDmsHeartbeat();
        }
      } catch (e) {
        consecutiveMiss = Math.min(3, consecutiveMiss + 1);
      } finally {
        pulseBusy = false;
      }
    }

    async function tick() {
      await runQuietSync();
      const nextDelay = 15000 * Math.pow(1.8, consecutiveMiss);
      setTimeout(tick, Math.round(nextDelay));
    }

    setTimeout(tick, 15000);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible" && navigator.onLine) runQuietSync();
    });
    window.addEventListener("online", () => {
      consecutiveMiss = 0;
      runQuietSync();
    });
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
  const VERTICAL_ORDER = ["vad", "news", "crop"];

  function isHi() {
    if (window.fpIndicLang && typeof window.fpIndicLang.getMeta === "function") return window.fpIndicLang.getMeta().base === "hi";
    return (typeof lang !== "undefined" && lang === "hi");
  }

  function getCurrentVertical() {
    return document.body.getAttribute("data-vertical") || "crop";
  }

  window.fpSwitchVertical = function(target) {
    try {
      if (target) localStorage.setItem("fp_last_vertical_v64", target);
      if (window.FPStore) window.FPStore.publish("vertical", { vertical: target });
    } catch (e) {}
    window.closeUpperQuickDrawer();
    if (target === "crop") {
      document.getElementById("fpTabCropBtn")?.click();
    } else if (target === "news") {
      document.getElementById("fpTabNewsBtn")?.click();
    } else if (target === "vad") {
      document.getElementById("fpTabVadBtn")?.click();
    }
    try { if (navigator.vibrate) navigator.vibrate(8); } catch (e) {}
    syncUpperQuickDrawerLabels();
  };

  function syncUpperQuickDrawerLabels() {
    if (window.fpIndicLang && window.fpIndicLang.isRegionalActive && window.fpIndicLang.isRegionalActive()) return;
    const hi = isHi();
    const v = getCurrentVertical();
    const badge = document.getElementById("uqdVerticalBadge");
    if (badge) {
      if (v === "news") badge.textContent = hi ? "📰 60w लाइव ख़बरें वर्टिकल" : "📰 60w Live News Vertical";
      else if (v === "vad") badge.textContent = hi ? "💬 समुदाय कम्युनिटी वर्टिकल" : "💬 Community Social Vertical";
      else badge.textContent = hi ? "🌾 फ़सल व IPM गाइड वर्टिकल" : "🌾 Crop & IPM Guide Vertical";
    }
    const map = {
      uqdIdTitle: hi ? "खाता व @प्रोफ़ाइल" : "Account & @Profile",
      uqdIdSub: hi ? "OTP लॉक व सेटिंग्स" : "OTP Lock & Settings",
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
;
;
/* =======================================================================
   FASAL PANNA v24.0 — DETACHABLE SONG PLAYER, 1-ON-1 DMs & REALTIME HUB
   (.MP3 Deezer + .M4A Apple Storefront + Direct Audio Sync + DMs)
   ======================================================================= */
(function initFasalPannaRealSongsAndDmV231() {
  const DM_STORE_KEY   = "fp_vs_dms_v22";
  const SONG_CACHE_KEY = "fp_song_search_cache_v231";

  const VIBE_PRESETS = [
    { id: "trending", en: "🔥 Trending India",   hi: "🔥 ट्रेंडिंग गाने",   q: "Arijit Singh Pritam Hindi" },
    { id: "desi",     en: "🌾 Desi & Folk",      hi: "🌾 देसी व लोकगीत",   q: "Amit Trivedi Mame Khan Folk" },
    { id: "punjabi",  en: "⚡ Punjabi Vibes",    hi: "⚡ पंजाबी हिट्स",    q: "Diljit Dosanjh Punjabi" },
    { id: "inspire",  en: "🚀 Motivational",     hi: "🚀 प्रेरणादायक",      q: "Kar Har Maidan Fateh Lakshya" },
    { id: "chill",    en: "🎧 Indie & Acoustic", hi: "🎧 सुकून व इंडी",     q: "Prateek Kuhad Anuv Jain" },
    { id: "global",   en: "🌍 Global Hits",      hi: "🌍 ग्लोबल हिट्स",     q: "Coldplay Ed Sheeran" }
  ];

  let songCache = {};
  let activeVibe = "trending";
  let lastResults = [];
  let pickerCallback = null;
  let searchDebounce = null;

  /* Persistent DOM <audio> Singleton + State */
  let domAudio = null;
  let audioUnlocked = false;
  let playingSong = null;
  let loadingSongId = "";
  let playingPostId = "";
  let stallWatchTimer = null;
  let playAttemptToken = 0;

  /* 1-on-1 Direct Messaging State */
  let dms = [];
  let activeChatPeer = null;

  function isHi() {
    if (window.fpIndicLang && typeof window.fpIndicLang.getMeta === "function") return window.fpIndicLang.getMeta().base === "hi";
    return (typeof lang !== "undefined" && lang === "hi");
  }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function ensureHttpsUrl(u) {
    return String(u || "").trim().replace(/^http:\/\//i, "https://");
  }

  function fmtSec(sec) {
    const s = Math.max(0, Math.floor(Number(sec || 0)));
    return `0:${String(s).padStart(2, "0")}`;
  }

  function loadStorage() {
    try { songCache = JSON.parse(localStorage.getItem(SONG_CACHE_KEY) || "{}") || {}; } catch (e) { songCache = {}; }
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

  function saveSongCache() {
    try {
      const keys = Object.keys(songCache);
      if (keys.length > 35) delete songCache[keys[0]];
      localStorage.setItem(SONG_CACHE_KEY, JSON.stringify(songCache));
    } catch (e) {}
  }

  function saveDmsLocal() {
    try { localStorage.setItem(DM_STORE_KEY, JSON.stringify(dms.slice(-160))); } catch (e) {}
  }

  /* ---------------- Dual-Catalog Song Search: Deezer (.mp3) + Apple (.m4a) ---------------- */
  function mapDeezerRow(r) {
    if (!r || !r.preview) return null;
    const title = String(r.title_short || r.title || "Song").trim();
    const artist = String((r.artist && r.artist.name) || "Artist").trim();
    const art = ensureHttpsUrl((r.album && (r.album.cover_medium || r.album.cover)) || "");
    return {
      id: "dz_" + (r.id || Math.random().toString(36).slice(2, 9)),
      kind: "catalog",
      title: title,
      artist: artist,
      album: String((r.album && r.album.title) || "").trim(),
      previewUrl: ensureHttpsUrl(r.preview), // Standard 128kbps .mp3 stream!
      altPreviewUrl: "",
      artUrl: art
    };
  }

  function mapItunesRow(r) {
    if (!r || !r.previewUrl) return null;
    const title = String(r.trackName || "Song").trim();
    const artist = String(r.artistName || "Artist").trim();
    const art = ensureHttpsUrl(String(r.artworkUrl100 || r.artworkUrl60 || "").replace("100x100bb", "200x200bb"));
    return {
      id: "it_" + (r.trackId || Math.random().toString(36).slice(2, 9)),
      kind: "catalog",
      title: title,
      artist: artist,
      album: String(r.collectionName || "").trim(),
      previewUrl: ensureHttpsUrl(r.previewUrl), // .m4a stream
      altPreviewUrl: "",
      artUrl: art
    };
  }

  function jsonpRequest(urlTemplate, timeoutMs = 6000) {
    return new Promise(resolve => {
      const cbName = "_fpMusicJsonp_" + Date.now() + "_" + Math.floor(Math.random() * 99999);
      const script = document.createElement("script");
      let settled = false;
      const cleanup = () => {
        try { delete window[cbName]; } catch (e) { window[cbName] = undefined; }
        if (script.parentNode) script.parentNode.removeChild(script);
      };
      const tm = setTimeout(() => {
        if (!settled) { settled = true; cleanup(); resolve(null); }
      }, timeoutMs);

      window[cbName] = data => {
        if (settled) return;
        settled = true;
        clearTimeout(tm);
        cleanup();
        resolve(data);
      };
      script.onerror = () => {
        if (!settled) { settled = true; clearTimeout(tm); cleanup(); resolve(null); }
      };
      script.src = urlTemplate.replace("__CB__", cbName);
      document.head.appendChild(script);
    });
  }

  async function fetchDeezerMp3Previews(query, limit = 14) {
    if (!navigator.onLine) return [];
    const data = await jsonpRequest(
      `https://api.deezer.com/search?q=${encodeURIComponent(query)}&limit=${limit}&output=jsonp&callback=__CB__`,
      5200
    );
    return (data && Array.isArray(data.data)) ? data.data.map(mapDeezerRow).filter(Boolean) : [];
  }

  async function fetchItunesM4aPreviews(query, limit = 16) {
    if (!navigator.onLine) return [];
    try {
      const ctrl = new AbortController();
      const tm = setTimeout(() => ctrl.abort(), 5000);
      const res = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(query)}&country=IN&media=music&entity=song&limit=${limit}`, {
        signal: ctrl.signal
      });
      clearTimeout(tm);
      if (res.ok) {
        const j = await res.json();
        const items = (j && Array.isArray(j.results)) ? j.results.map(mapItunesRow).filter(Boolean) : [];
        if (items.length) return items;
      }
    } catch (e) {}

    const jData = await jsonpRequest(
      `https://itunes.apple.com/search?term=${encodeURIComponent(query)}&country=IN&media=music&entity=song&limit=${limit}&callback=__CB__`,
      6000
    );
    return (jData && Array.isArray(jData.results)) ? jData.results.map(mapItunesRow).filter(Boolean) : [];
  }

  /* Run Apple IN + Deezer MP3 in parallel and pair .mp3 + .m4a streams for maximum Android compatibility! */
  async function searchRealSongsCatalog(query, limit = 16) {
    const q = String(query || "").trim();
    if (!q) return [];
    const cKey = q.toLowerCase();
    if (Array.isArray(songCache[cKey]) && songCache[cKey].length) {
      return songCache[cKey];
    }
    if (!navigator.onLine) return [];

    const [itList, dzList] = await Promise.all([
      fetchItunesM4aPreviews(q, limit).catch(() => []),
      fetchDeezerMp3Previews(q, limit).catch(() => [])
    ]);

    /* Pair matching titles so each track has BOTH an .mp3 and .m4a stream where available! */
    const merged = [];
    const seenSig = new Set();

    /* Prefer .mp3 primary on Android if Deezer matched, while keeping full Bollywood depth from Apple IN */
    itList.forEach(it => {
      const sig = (it.title + "|" + it.artist.split(",")[0]).toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 26);
      if (seenSig.has(sig)) return;
      seenSig.add(sig);
      const dzMatch = dzList.find(d => d.title.toLowerCase().slice(0, 10) === it.title.toLowerCase().slice(0, 10));
      if (dzMatch && dzMatch.previewUrl) {
        /* Put universal .mp3 as primary & .m4a as instant backup! */
        merged.push(Object.assign({}, it, {
          previewUrl: dzMatch.previewUrl,
          altPreviewUrl: it.previewUrl
        }));
      } else {
        merged.push(it);
      }
    });

    dzList.forEach(dz => {
      const sig = (dz.title + "|" + dz.artist.split(",")[0]).toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 26);
      if (seenSig.has(sig)) return;
      seenSig.add(sig);
      merged.push(dz);
    });

    const finalItems = merged.slice(0, limit);
    if (finalItems.length) {
      songCache[cKey] = finalItems;
      saveSongCache();
    }
    return finalItems;
  }

  /* ---------------- Persistent DOM <audio> & Gesture-Unlock Engine ---------------- */
  function getOrMountDomAudio() {
    if (domAudio && domAudio.isConnected) return domAudio;
    domAudio = document.getElementById("fpGlobalSongAudio");
    if (!domAudio) {
      domAudio = document.createElement("audio");
      domAudio.id = "fpGlobalSongAudio";
      domAudio.setAttribute("playsinline", "");
      domAudio.setAttribute("webkit-playsinline", "");
      domAudio.setAttribute("preload", "auto");
      domAudio.setAttribute("referrerpolicy", "no-referrer");
      domAudio.style.cssText = "position:fixed;left:-9999px;top:-9999px;width:1px;height:1px;opacity:0;pointer-events:none";
      document.body.appendChild(domAudio);
    }

    if (!domAudio._fpWired) {
      domAudio._fpWired = true;

      domAudio.addEventListener("playing", () => {
        clearTimeout(stallWatchTimer);
        loadingSongId = "";
        syncAllPlayerSurfaces();
      });

      domAudio.addEventListener("timeupdate", () => {
        if (!playingSong) return;
        const dur = Number(domAudio.duration || 30) || 30;
        const cur = Number(domAudio.currentTime || 0);
        const pct = Math.min(100, (cur / dur) * 100);

        const modalBar = document.getElementById("spNowProgFill");
        if (modalBar) modalBar.style.width = pct.toFixed(1) + "%";
        const modalClock = document.getElementById("spNowClock");
        if (modalClock) modalClock.textContent = `${fmtSec(cur)} / ${fmtSec(dur)}`;

        if (playingPostId) {
          document.querySelectorAll(`[data-song-prog="${CSS.escape ? CSS.escape(playingPostId) : playingPostId}"]`).forEach(bar => {
            bar.style.width = pct.toFixed(1) + "%";
          });
        }
      });

      domAudio.addEventListener("ended", () => {
        stopSongPreview();
      });
    }
    return domAudio;
  }

  /* Pre-unlock mobile audio pipeline on first user tap anywhere in app */
  function unlockAudioOnFirstGesture() {
    if (audioUnlocked) return;
    const aud = getOrMountDomAudio();
    aud.muted = false;
    aud.volume = 1.0;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        const ctx = new AC();
        if (ctx.state === "suspended") ctx.resume().catch(() => {});
        setTimeout(() => { try { ctx.close(); } catch (e) {} }, 600);
      }
    } catch (e) {}
    audioUnlocked = true;
  }

  function stopSongPreview() {
    clearTimeout(stallWatchTimer);
    playAttemptToken++;
    loadingSongId = "";
    if (domAudio) {
      try { domAudio.pause(); domAudio.currentTime = 0; } catch (e) {}
    }
    playingSong = null;
    playingPostId = "";
    syncAllPlayerSurfaces();
  }

  async function tryStreamUrlOnDomAudio(aud, streamUrl, token) {
    if (!streamUrl || token !== playAttemptToken) return false;
    return new Promise(resolve => {
      let done = false;
      const finish = ok => {
        if (done) return;
        done = true;
        clearTimeout(tm);
        aud.removeEventListener("playing", onPlaying);
        aud.removeEventListener("canplay", onCanPlay);
        aud.removeEventListener("error", onErr);
        resolve(ok);
      };
      const onPlaying = () => finish(true);
      const onCanPlay = () => {
        aud.play().then(() => finish(true)).catch(() => finish(false));
      };
      const onErr = () => finish(false);

      const tm = setTimeout(() => {
        finish(!aud.paused && aud.currentTime > 0);
      }, 4800);

      aud.addEventListener("playing", onPlaying, { once: true });
      aud.addEventListener("canplay", onCanPlay, { once: true });
      aud.addEventListener("error", onErr, { once: true });

      try {
        aud.pause();
        aud.muted = false;
        aud.volume = 1.0;
        aud.src = ensureHttpsUrl(streamUrl);
        aud.load();
        const p = aud.play();
        if (p && typeof p.then === "function") {
          p.then(() => {
            if (!aud.paused) finish(true);
          }).catch(() => {
            /* Wait briefly for canplay event before declaring failure */
          });
        }
      } catch (err) {
        finish(false);
      }
    });
  }

  async function playOrToggleRealSong(trackObj, postContextId, onHydrated) {
    if (!trackObj) return;
    unlockAudioOnFirstGesture();
    const aud = getOrMountDomAudio();

    /* Pause if tapping the exact already-playing track */
    if (playingSong && playingSong.id === trackObj.id && (!postContextId || playingPostId === postContextId) && !aud.paused) {
      stopSongPreview();
      return;
    }

    /* Pause any playing Reel/Community videos so audio doesn't clash */
    document.querySelectorAll("#vadSambadStage video").forEach(v => {
      if (!postContextId || !v.closest(`[data-post-id="${CSS.escape ? CSS.escape(postContextId) : postContextId}"]`)) {
        try { v.muted = true; } catch (e) {}
      }
    });

    const myToken = ++playAttemptToken;
    loadingSongId = trackObj.id || "loading";
    playingSong = trackObj;
    playingPostId = postContextId || "";
    syncAllPlayerSurfaces();

    /* Synchronous prime on Android Chrome before any async await */
    if (trackObj.previewUrl) {
      const okPrimary = await tryStreamUrlOnDomAudio(aud, trackObj.previewUrl, myToken);
      if (myToken !== playAttemptToken) return;
      if (okPrimary) {
        loadingSongId = "";
        syncAllPlayerSurfaces();
        return;
      }
    }

    /* Try altPreviewUrl (.m4a <-> .mp3) or freshly lookup alternate stream! */
    if (trackObj.altPreviewUrl) {
      const okAlt = await tryStreamUrlOnDomAudio(aud, trackObj.altPreviewUrl, myToken);
      if (myToken !== playAttemptToken) return;
      if (okAlt) {
        trackObj.previewUrl = trackObj.altPreviewUrl;
        loadingSongId = "";
        syncAllPlayerSurfaces();
        return;
      }
    }

    /* Live lookup across Deezer (.mp3) + Apple (.m4a) when URL was empty or expired */
    const lookupQ = trackObj.query || `${trackObj.title || ""} ${trackObj.artist || ""}`.trim();
    if (lookupQ && navigator.onLine) {
      const [dzHits, itHits] = await Promise.all([
        fetchDeezerMp3Previews(lookupQ, 3).catch(() => []),
        fetchItunesM4aPreviews(lookupQ, 3).catch(() => [])
      ]);
      if (myToken !== playAttemptToken) return;

      const candidateUrls = [];
      if (dzHits[0] && dzHits[0].previewUrl) candidateUrls.push(dzHits[0].previewUrl);
      if (itHits[0] && itHits[0].previewUrl) candidateUrls.push(itHits[0].previewUrl);

      const bestArt = (itHits[0] && itHits[0].artUrl) || (dzHits[0] && dzHits[0].artUrl);
      if (bestArt && !trackObj.artUrl) trackObj.artUrl = bestArt;

      for (const u of candidateUrls) {
        if (u === trackObj.previewUrl) continue;
        const ok = await tryStreamUrlOnDomAudio(aud, u, myToken);
        if (myToken !== playAttemptToken) return;
        if (ok) {
          trackObj.previewUrl = u;
          if (typeof onHydrated === "function") onHydrated(trackObj);
          loadingSongId = "";
          syncAllPlayerSurfaces();
          return;
        }
      }
    }

    /* Honest feedback if device is offline or stream blocked */
    stopSongPreview();
    if (typeof showToast === "function") {
      showToast(
        !navigator.onLine
          ? (isHi() ? "🔇 ऑफ़लाइन मोड: गाना सुनने के लिए इंटरनेट चालू करें" : "🔇 Offline: Turn on mobile data/Wi-Fi to stream song preview")
          : (isHi() ? "🔇 ऑडियो स्ट्रीम धीमी है — कृपया फ़ोन वॉल्यूम व नेटवर्क जांचें" : "🔇 Stream timed out on slow network — tap again or check media volume")
      );
    }
  }

  function syncAllPlayerSurfaces() {
    /* 1. Floating Mini Pill */
    const mini = document.getElementById("fpMiniMusicBar");
    const pickerOpen = document.getElementById("vsMusicPickerSheet")?.classList.contains("open");
    const inReelsStage = Boolean(document.getElementById("vadSambadStage")?.classList.contains("reels-mode") && document.getElementById("vadSambadStage")?.style.display !== "none");
    if (mini) {
      if (playingSong && !pickerOpen && !inReelsStage) {
        mini.classList.add("show");
        const img = document.getElementById("fpMiniMusicImg");
        if (img) img.src = playingSong.artUrl || "./icon-192.png";
        document.getElementById("fpMiniMusicTxt").textContent = `${loadingSongId ? "⏳ " : "🎵 "}${playingSong.title || "Music"}`;
      } else {
        mini.classList.remove("show");
      }
    }

    /* 2. In-Modal Now-Playing Bar inside #vsMusicPickerSheet */
    const nowBar = document.getElementById("spNowPlayingBar");
    if (nowBar) {
      if (playingSong) {
        nowBar.classList.add("show");
        document.getElementById("spNowImg").src = playingSong.artUrl || "./icon-192.png";
        document.getElementById("spNowTitle").textContent = playingSong.title || "Song";
        document.getElementById("spNowArtist").textContent = loadingSongId
          ? (isHi() ? "⏳ ऑडियो लोड हो रहा है..." : "⏳ Buffering audio...")
          : `🔊 ${playingSong.artist || "Playing"}`;
        document.getElementById("spNowToggleBtn").textContent = loadingSongId ? "⏳" : "⏸";
      } else {
        nowBar.classList.remove("show");
      }
    }

    /* 3. Picker Track Rows */
    const listBox = document.getElementById("spResultsList");
    if (listBox) {
      const hi = isHi();
      listBox.querySelectorAll(".sp-track-row").forEach(row => {
        const tid = row.getAttribute("data-tid");
        const isCur = Boolean(playingSong && playingSong.id === tid);
        const isLoad = Boolean(isCur && loadingSongId === tid);
        row.classList.toggle("playing", isCur && !isLoad);
        row.classList.toggle("loading", isLoad);
        const ic = row.querySelector(".sp-play-ic");
        if (ic) ic.textContent = isLoad ? "⏳" : (isCur ? "⏸" : "▶");
        const pill = row.querySelector(".sp-preview-pill");
        if (pill) {
          pill.textContent = isLoad
            ? (hi ? "⏳ लोड..." : "⏳...")
            : (isCur ? (hi ? "🔊 बज रहा" : "🔊 Playing") : (hi ? "▶ सुनें" : "▶ Play"));
        }
      });
    }
  }

  /* ---------------- Mount Song Search Picker + Mini Pill + DM Chat Drawer ---------------- */
  function mountSongsAndDmDOM() {
    getOrMountDomAudio();
    document.addEventListener("touchstart", unlockAudioOnFirstGesture, { once: true, passive: true });
    document.addEventListener("click", unlockAudioOnFirstGesture, { once: true });

    const sync3TabNames = () => {
      if (window.fpIndicLang && window.fpIndicLang.isRegionalActive && window.fpIndicLang.isRegionalActive()) return;
      const hi = isHi();
      const c = document.getElementById("fpLblCropTab");
      const n = document.getElementById("fpLblNewsTab");
      const v = document.getElementById("fpLblVadTab");
      if (c) c.textContent = hi ? "फ़सल गाइड" : "Crop Guide";
      if (n) n.textContent = hi ? "60w ख़बरें" : "60w News";
      if (v) v.textContent = hi ? "समुदाय" : "Community";
    };
    sync3TabNames();
    const langBtn = document.getElementById("langBtn");
    if (langBtn && typeof MutationObserver !== "undefined") {
      new MutationObserver(sync3TabNames).observe(langBtn, { childList: true, characterData: true, subtree: true });
    }

    const host = document.createElement("div");
    host.innerHTML = `
      <div class="fp-mini-music" id="fpMiniMusicBar">
        <img id="fpMiniMusicImg" src="./icon-192.png" alt="">
        <span class="vs-eq-bars" style="height:11px"><i style="height:10px"></i><i style="height:6px"></i><i style="height:11px"></i></span>
        <span class="fp-mini-music-lbl" id="fpMiniMusicTxt">Playing</span>
        <button type="button" class="fp-mini-icbtn" id="fpMiniMusicDockBtn" title="Move Top / Bottom">⇅</button>
        <button type="button" class="fp-mini-icbtn" id="fpMiniMusicStop" title="Stop">✕</button>
      </div>

      <!-- Native Community & Reel Song Picker (Zero External Platform Branding) -->
      <div class="sheet-backdrop" id="vsMusicPickerSheet" onclick="if(event.target===this){window.fpMusicStudio.stop();this.classList.remove('open');}">
        <div class="sheet">
          <div class="sheet-hdr">
            <h3 id="spModalTitle">🎵 Add Music to Reel or Post</h3>
            <button class="close-x" onclick="window.fpMusicStudio.stop();document.getElementById('vsMusicPickerSheet').classList.remove('open')">✕</button>
          </div>

          <div class="sp-now-bar" id="spNowPlayingBar">
            <img id="spNowImg" src="./icon-192.png" alt="">
            <div class="sp-now-meta">
              <div class="sp-now-title" id="spNowTitle">Song</div>
              <div class="sp-now-sub"><span id="spNowArtist">Playing</span> • <span id="spNowClock">0:00 / 0:30</span></div>
              <div class="sp-now-prog"><i id="spNowProgFill"></i></div>
            </div>
            <button type="button" class="sp-now-toggle" id="spNowToggleBtn" title="Pause">⏸</button>
          </div>

          <div class="sp-search-bar">
            <input type="search" class="sp-search-inp" id="spSearchInp" placeholder="Search songs, artists, films (e.g. Kesariya, Chaudhary, Diljit)...">
            <button type="button" class="dbtn share" style="height:38px;padding:0 14px;width:auto;background:linear-gradient(135deg,#2563eb,#1d4ed8);color:#fff;border-color:#2563eb;font-weight:900" id="spSearchBtn">Search</button>
          </div>

          <div class="sp-vibe-chips" id="spVibeChips"></div>

          <div class="sp-results-list" id="spResultsList"></div>

          <div style="background:#f8fafc;color:#0f172a;padding:9px 10px;border-radius:12px;border:1px solid #cbd5e1">
            <div style="font-size:.68rem;font-weight:850;color:#1e3a8a;margin-bottom:5px">🎵 Or Paste Direct Audio Link (.mp3 / .m4a):</div>
            <div style="display:flex;gap:6px">
              <input type="url" id="spDirectUrlInp" placeholder="https://example.com/audio.mp3" style="flex:1;height:33px;border-radius:8px;border:1px solid #cbd5e1;background:#fff;color:#0f172a;padding:0 10px;font-size:.73rem">
              <button type="button" class="vs-song-act-pill" style="height:33px;padding:0 12px" id="spAttachDirectAudioBtn">+ Attach</button>
            </div>
          </div>
        </div>
      </div>

      <!-- Clearly Popped-Out Floating 1-on-1 Direct Messenger Box -->
      <div class="sheet-backdrop vs-pop-backdrop" id="vsDmSheet" onclick="if(event.target===this)this.classList.remove('open')">
        <div class="sheet vs-pop-box dm-pop-window">
          <div class="vs-pop-hdr dm-pop-hdr">
            <div style="display:flex;align-items:center;gap:10px;min-width:0">
              <div style="position:relative;flex-shrink:0">
                <img id="dmPeerAv" src="./icon-192.png" alt="" style="width:40px;height:40px;border-radius:50%;object-fit:cover;border:2px solid #93c5fd">
                <span style="position:absolute;right:0;bottom:0;width:10px;height:10px;border-radius:50%;background:#22c55e;border:2px solid #0f172a"></span>
              </div>
              <div style="min-width:0">
                <h3 id="dmPeerName" style="font-size:.9rem;font-weight:900;color:#fff;line-height:1.15;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">Direct Message</h3>
                <div id="dmPeerSub" style="font-size:.68rem;color:#93c5fd;font-weight:750;white-space:nowrap;overflow:hidden;text-overflow:ellipsis"></div>
              </div>
            </div>
            <div style="display:flex;gap:6px;align-items:center;flex-shrink:0">
              <a id="dmPeerCallBtn" href="#" style="display:none;text-decoration:none" class="vs-pop-dm-pill">📞 Call</a>
              <a id="dmPeerWaBtn" href="#" target="_blank" rel="noopener" style="display:none;text-decoration:none;background:#16a34a;border-color:#4ade80" class="vs-pop-dm-pill">WA ↗</a>
              <button type="button" class="vs-pop-close" onclick="document.getElementById('vsDmSheet').classList.remove('open')">✕</button>
            </div>
          </div>

          <div class="dm-thread-box popped-thread" id="dmThreadBox"></div>
          <div class="vs-quick-chips" style="padding:0 2px" id="dmIcebreakers"></div>

          <div class="vs-pop-composer dm-pop-composer">
            <input type="text" id="dmMsgInput" placeholder="Write a message..." maxlength="800">
            <button type="button" class="vs-pop-send-btn" id="dmSendBtn">Send ➤</button>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(host);

    document.getElementById("fpMiniMusicDockBtn")?.addEventListener("click", () => {
      document.getElementById("fpMiniMusicBar")?.classList.toggle("dock-top");
    });
    document.getElementById("fpMiniMusicStop")?.addEventListener("click", stopSongPreview);
    document.getElementById("spNowToggleBtn")?.addEventListener("click", stopSongPreview);

    const runQuery = async qText => {
      const listBox = document.getElementById("spResultsList");
      if (!listBox) return;
      listBox.innerHTML = `<div style="padding:26px;text-align:center;color:#64748b;font-size:.78rem;font-weight:700">🎵 Searching global song catalog...</div>`;
      const items = await searchRealSongsCatalog(qText, 16);
      lastResults = items;
      renderSongResults(items);
    };

    document.getElementById("spSearchBtn")?.addEventListener("click", () => {
      const q = document.getElementById("spSearchInp")?.value.trim();
      if (q) runQuery(q);
    });

    document.getElementById("spSearchInp")?.addEventListener("input", e => {
      clearTimeout(searchDebounce);
      const q = e.target.value.trim();
      if (q.length < 2) return;
      searchDebounce = setTimeout(() => runQuery(q), 380);
    });

    document.getElementById("spSearchInp")?.addEventListener("keydown", e => {
      if (e.key === "Enter") {
        e.preventDefault();
        clearTimeout(searchDebounce);
        const q = e.target.value.trim();
        if (q) runQuery(q);
      }
    });

    document.getElementById("spAttachDirectAudioBtn")?.addEventListener("click", () => {
      const raw = ensureHttpsUrl(document.getElementById("spDirectUrlInp")?.value.trim() || "");
      if (!raw || !/^https:\/\//i.test(raw)) {
        if (typeof showToast === "function") {
          showToast(isHi() ? "कृपया सही https ऑडियो (.mp3 / .m4a) लिंक पेस्ट करें" : "Paste a valid https .mp3 or .m4a audio URL");
        }
        return;
      }
      const cleanName = decodeURIComponent(raw.split("/").pop().split("?")[0] || "Custom Audio").replace(/\.(mp3|m4a|wav|ogg)$/i, "").replace(/[-_]+/g, " ").slice(0, 42);
      const customTrack = {
        id: "aud_" + Date.now().toString(36),
        kind: "custom_audio",
        title: cleanName || "Custom Audio",
        artist: "Original Audio",
        previewUrl: raw,
        artUrl: "./icon-192.png"
      };
      document.getElementById("vsMusicPickerSheet")?.classList.remove("open");
      playOrToggleRealSong(customTrack, "composer");
      if (pickerCallback) pickerCallback(customTrack);
    });

    document.getElementById("dmSendBtn")?.addEventListener("click", sendDirectMessageNow);
    document.getElementById("dmMsgInput")?.addEventListener("keydown", e => {
      if (e.key === "Enter") { e.preventDefault(); sendDirectMessageNow(); }
    });
  }

  function renderSongResults(items) {
    const listBox = document.getElementById("spResultsList");
    if (!listBox) return;
    const hi = isHi();
    if (!items || !items.length) {
      listBox.innerHTML = `<div style="padding:24px;text-align:center;color:#64748b;font-size:.77rem">
        ${navigator.onLine
          ? (hi ? "कोई गाना नहीं मिला — दूसरा गाना या कलाकार नाम लिखें।" : "No matching songs found — try another song or artist name.")
          : (hi ? "ऑफ़लाइन मोड — गाने खोजने हेतु इंटरनेट चालू करें।" : "You're offline — connect to search the live song catalog.")}
      </div>`;
      return;
    }

    listBox.innerHTML = items.map((t, idx) => {
      const isCur = Boolean(playingSong && playingSong.id === t.id);
      const isLoad = Boolean(isCur && loadingSongId === t.id);
      return `
        <div class="sp-track-row ${isCur && !isLoad ? "playing" : ""} ${isLoad ? "loading" : ""}" data-tid="${esc(t.id)}" data-row-play="${idx}">
          <button type="button" class="sp-art-btn" data-sp-audition="${idx}" title="Tap to Play/Pause">
            <img src="${esc(t.artUrl || "./icon-192.png")}" alt="" loading="lazy">
            <span class="sp-play-ic">${isLoad ? "⏳" : (isCur ? "⏸" : "▶")}</span>
          </button>
          <div class="sp-rmeta">
            <div class="sp-rtitle">${esc(t.title)}</div>
            <div class="sp-rsub">${esc(t.artist)}${t.album ? " • " + esc(t.album) : ""}</div>
          </div>
          <button type="button" class="sp-preview-pill" data-sp-audition="${idx}">
            ${isLoad ? (hi ? "⏳ लोड..." : "⏳...") : (isCur ? (hi ? "🔊 बज रहा" : "🔊 Playing") : (hi ? "▶ सुनें" : "▶ Play"))}
          </button>
          <button type="button" class="sp-attach-btn" data-sp-pick="${idx}">+ ${hi ? "जोड़ें" : "Use"}</button>
        </div>`;
    }).join("");

    /* Tapping ANYWHERE on the song row (art, title, artist, or ▶ Play pill) plays/pauses the real song! */
    listBox.querySelectorAll("[data-row-play]").forEach(row => {
      row.addEventListener("click", e => {
        if (e.target.closest("[data-sp-pick]")) return;
        e.stopPropagation();
        const trk = items[Number(row.getAttribute("data-row-play"))];
        if (trk) playOrToggleRealSong(trk, "");
      });
    });

    /* Tapping `+ Use` attaches the song AND keeps playing smoothly into the Composer (so you hear your chosen track!) */
    listBox.querySelectorAll("[data-sp-pick]").forEach(b => {
      b.addEventListener("click", e => {
        e.stopPropagation();
        const trk = items[Number(b.getAttribute("data-sp-pick"))];
        document.getElementById("vsMusicPickerSheet")?.classList.remove("open");
        if (trk) {
          if (!playingSong || playingSong.id !== trk.id) {
            playOrToggleRealSong(trk, "composer");
          } else {
            playingPostId = "composer";
            syncAllPlayerSurfaces();
          }
          if (pickerCallback) pickerCallback(trk);
        }
      });
    });
  }

  function openSongPickerModal(onSelect) {
    unlockAudioOnFirstGesture();
    pickerCallback = onSelect;
    const hi = isHi();
    document.getElementById("spModalTitle").textContent = hi ? "🎵 गाना सुनें व जोड़ें (Tap Song to Preview)" : "🎵 Tap Song to Listen • + Use to Attach";
    const inp = document.getElementById("spSearchInp");
    if (inp) inp.value = "";
    const dInp = document.getElementById("spDirectUrlInp");
    if (dInp) dInp.value = "";

    const chipsBox = document.getElementById("spVibeChips");
    const paintVibes = () => {
      if (!chipsBox) return;
      chipsBox.innerHTML = VIBE_PRESETS.map(v =>
        `<button type="button" class="sp-vchip ${v.id === activeVibe ? "on" : ""}" data-vid="${v.id}">${hi ? v.hi : v.en}</button>`
      ).join("");
      chipsBox.querySelectorAll("[data-vid]").forEach(btn => {
        btn.addEventListener("click", async () => {
          activeVibe = btn.getAttribute("data-vid");
          paintVibes();
          const preset = VIBE_PRESETS.find(x => x.id === activeVibe) || VIBE_PRESETS[0];
          const listBox = document.getElementById("spResultsList");
          if (listBox) listBox.innerHTML = `<div style="padding:26px;text-align:center;color:#64748b;font-size:.78rem;font-weight:700">🎵 Loading ${esc(hi ? preset.hi : preset.en)}...</div>`;
          const hits = await searchRealSongsCatalog(preset.q, 16);
          lastResults = hits;
          renderSongResults(hits);
        });
      });
    };
    paintVibes();
    document.getElementById("vsMusicPickerSheet")?.classList.add("open");
    syncAllPlayerSurfaces();

    const curPreset = VIBE_PRESETS.find(x => x.id === activeVibe) || VIBE_PRESETS[0];
    searchRealSongsCatalog(curPreset.q, 16).then(hits => {
      lastResults = hits;
      renderSongResults(hits);
    });
  }

  /* ---------------- 1-on-1 Direct Message (DM) Engine ---------------- */
  function getMyIdentityOrPrompt(requireStepUpForDm) {
    if (!window.fpVadSambad) return null;
    const hi = isHi();
    const me = window.fpVadSambad.getProfile();
    if (!me || !me.name) {
      window.fpVadSambad.openIdentity();
      if (typeof showToast === "function") {
        showToast(hi ? "चैट शुरू करने हेतु 5 सेकंड में अपना @username चुनें" : "Claim your @username in 5 seconds first");
      }
      return null;
    }
    if (requireStepUpForDm && typeof window.fpVadSambad.isVerified === "function" && !window.fpVadSambad.isVerified()) {
      const reason = hi
        ? "🛡️ 1-on-1 निजी संदेश (DM) स्पैम-मुक्त रखने हेतु केवल सत्यापित सदस्यों के लिए खुले हैं। अभी ईमेल या मोबाइल OTP से ब्लू ✓ बैज और चैट अनलॉक करें!"
        : "🛡️ To keep 1-on-1 Direct Messages spam-free, verify your Email or Mobile once below to unlock DMs & earn your Blue ✓ Badge!";
      window.fpVadSambad.openStepUpVerify(reason);
      return null;
    }
    return me;
  }

  async function syncRemoteDmsQuiet() {
    if (window._fpPeerHubApi) return; /* Delegated to Peer Engagement Hub v45.0 */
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
    const me = getMyIdentityOrPrompt(false);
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
        ✉️ ${isHi() ? `${esc(activeChatPeer.name)} के साथ सीधा संवाद शुरू करें` : `Start a 1-on-1 direct conversation with ${esc(activeChatPeer.name)}`}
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
      fromAvatar: (String(me.avatar || "").startsWith("http") || (String(me.avatar || "").startsWith("data:image/") && !String(me.avatar || "").startsWith("data:image/svg") && String(me.avatar || "").length <= 16000)) ? String(me.avatar) : "",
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

    window.fpVadSambad.postGas({
      action: "vs_dm_send",
      id: msgObj.id,
      fromUid: msgObj.fromUid, fromHandle: msgObj.fromHandle, fromName: msgObj.fromName, fromAvatar: msgObj.fromAvatar,
      toUid: msgObj.toUid, toHandle: msgObj.toHandle, toName: msgObj.toName,
      text: msgObj.text
    }, 15000);
  }

  let inboxSearchQ = "";
  window.fpRenderInlineInbox = function(stage, hi) {
    const allPeers = (window.fpVadSambad && window.fpVadSambad.getPeers) ? window.fpVadSambad.getPeers() : [];
    const me = (window.fpVadSambad && window.fpVadSambad.getProfile()) || null;
    const myUid = (me && me.uid) || "me";
    const q = inboxSearchQ.trim().toLowerCase().replace(/^@+/, "");

    const baseMatched = (window.fpVadSambad && window.fpVadSambad.searchPeersLocal)
      ? window.fpVadSambad.searchPeersLocal(q, "all")
      : allPeers;
    const otherPeers = baseMatched.filter(p => !me || p.uid !== me.uid);

    const activeHeadsHtml = allPeers.filter(p => !me || p.uid !== me.uid).slice(0, 8).map(p => {
      const h = window.fpVadSambad.normalizeHandle(p.username, p.name, p.uid);
      return `
        <button type="button" class="dm-head-node" data-open-dm="${esc(p.uid)}">
          <div class="dm-head-av">
            <img src="${esc(p.avatar || "./icon-192.png")}" alt="">
            <i></i>
          </div>
          <span>@${esc(h.split(".")[0])}</span>
        </button>`;
    }).join("");

    const rowsHtml = otherPeers.map(p => {
      const h = window.fpVadSambad.normalizeHandle(p.username, p.name, p.uid);
      const lastMsg = dms.slice().reverse().find(m =>
        (m.fromUid === p.uid && (m.toUid === myUid || m.toUid === "me")) ||
        (m.fromUid === myUid && m.toUid === p.uid) ||
        (m.id === "dm_welcome_1" && p.uid === "vsu_expert_arvind")
      );
      let subText = `${p.position || p.role || "Member"}${p.crops ? " • 🌱 " + p.crops : ""}`;
      if (lastMsg && lastMsg.text) {
        const shM = String(lastMsg.text).match(/\[\[FP_SHARE:(\{[\s\S]*?\})\]\]\s*([\s\S]*)/);
        if (shM) {
          let sm = null; try { sm = JSON.parse(shM[1]); } catch (e) {}
          const extraNote = (shM[2] || "").trim();
          subText = (sm && sm.kind === "reel" ? "🎬 Shared Reel " : "📝 Shared Post ") + ((sm && sm.author) || "") + (extraNote ? (" • " + extraNote) : "");
        } else {
          subText = lastMsg.text;
        }
      }
      return `
        <div class="dm-inbox-row modern-dm-row ${lastMsg ? "has-msg" : ""}" data-open-dm="${esc(p.uid)}">
          <div style="position:relative;flex-shrink:0">
            <img src="${esc(p.avatar || "./icon-192.png")}" alt="" style="width:46px;height:46px;border-radius:50%;object-fit:cover;border:2px solid #3b82f6;display:block">
            <span style="position:absolute;right:1px;bottom:1px;width:11px;height:11px;border-radius:50%;background:#22c55e;border:2px solid #fff"></span>
          </div>
          <div style="min-width:0;flex:1">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
              <strong style="font-size:.86rem;color:#0f172a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(p.name)} ${p.verified ? '<span class="vs-ver-tick">✓</span>' : ""}</strong>
              <span style="font-size:.63rem;color:#64748b;flex-shrink:0">${lastMsg ? esc(String(lastMsg.createdAt).slice(11, 16)) : (hi ? "ऑनलाइन" : "Online")}</span>
            </div>
            <div style="font-size:.69rem;color:#2563eb;font-weight:750">@${esc(h)} • 📍 ${esc((p.location || "India").split(",")[0])}</div>
            <div style="font-size:.74rem;color:${lastMsg ? "#0f172a;font-weight:650" : "#64748b"};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px">${esc(subText)}</div>
          </div>
          <button type="button" class="dm-pop-cta">${hi ? "चैट" : "Message"}</button>
        </div>`;
    }).join("");

    stage.innerHTML = `
      <div class="vs-feed-col">
        <div class="vs-peer-search-box" data-no-3dswipe="1">
          <div class="vs-ps-top">
            <div class="vs-ps-inp-wrap">
              <span>🔍</span>
              <input type="search" id="dmInboxSearchInp" value="${esc(inboxSearchQ)}" placeholder="${hi ? "@username या नाम से संदेश खोजें..." : "Search people by @username, name, or crop..."}">
            </div>
            <button type="button" class="vs-ps-me-btn" id="dmRefreshInboxBtn">↻ ${hi ? "सिंक" : "Sync"}</button>
          </div>
          <div class="dm-heads-rail">${activeHeadsHtml}</div>
        </div>
        <div style="display:flex;flex-direction:column;gap:8px" id="dmInboxRowsHost">
          ${rowsHtml || `<div class="vs-card" style="padding:24px;text-align:center;color:var(--mut);font-size:.82rem">${hi ? "कोई सदस्य नहीं मिला।" : "No matching member found."}</div>`}
        </div>
      </div>
    `;

    const sInp = document.getElementById("dmInboxSearchInp");
    sInp?.addEventListener("input", e => {
      inboxSearchQ = e.target.value;
      window.fpRenderInlineInbox(stage, hi);
      const nf = document.getElementById("dmInboxSearchInp");
      if (nf) { nf.focus(); nf.setSelectionRange(nf.value.length, nf.value.length); }
      clearTimeout(window._fpDmRemSearchTmr);
      if (window.fpVadSambad && window.fpVadSambad.fetchRemoteUsersLive) {
        window._fpDmRemSearchTmr = setTimeout(() => {
          window.fpVadSambad.fetchRemoteUsersLive(inboxSearchQ.trim(), () => {
            if (window.fpVadSambad.getActiveFilter && window.fpVadSambad.getActiveFilter() === "inbox") {
              window.fpRenderInlineInbox(stage, hi);
              const nf2 = document.getElementById("dmInboxSearchInp");
              if (nf2) { nf2.focus(); nf2.setSelectionRange(nf2.value.length, nf2.value.length); }
            }
          });
        }, 280);
      }
    });

    document.getElementById("dmRefreshInboxBtn")?.addEventListener("click", async () => {
      await syncRemoteDmsQuiet();
      window.fpRenderInlineInbox(stage, hi);
      if (typeof showToast === "function") showToast(hi ? "✓ संदेश सिंक हो गए" : "✓ Messages synced");
    });

    stage.querySelectorAll("[data-open-dm]").forEach(el => {
      el.addEventListener("click", () => {
        const peer = allPeers.find(x => x.uid === el.getAttribute("data-open-dm"));
        if (peer) window.fpOpenDirectChatWith(peer);
      });
    });
  };

  window._fpSyncDmsHeartbeat = syncRemoteDmsQuiet;
  window.fpOpenDmInbox = function() {
    if (window.fpVadSambad && typeof window.fpVadSambad.openFilter === "function") {
      window.fpVadSambad.openFilter("inbox");
      syncRemoteDmsQuiet();
    }
  };

  window.fpMusicStudio = {
    hideForOtherTab: stopSongPreview,
    stop: stopSongPreview,
    stopIfReelContext: () => {
      if (String(playingPostId || "").startsWith("reel::")) stopSongPreview();
    },
    setPaused: shouldPause => {
      if (!domAudio || !playingSong) return;
      try {
        if (shouldPause) domAudio.pause();
        else domAudio.play().catch(() => {});
      } catch (e) {}
    },
    playTrackDirect: async (trackObj, contextId, onHydrated) => {
      if (!trackObj) return;
      if (playingSong && playingSong.id === trackObj.id && playingPostId === contextId && domAudio && !domAudio.paused) {
        return;
      }
      if (domAudio && !domAudio.paused) {
        try { domAudio.pause(); } catch (e) {}
      }
      playingSong = null;
      await playOrToggleRealSong(trackObj, contextId, onHydrated);
    },
    openPicker: openSongPickerModal,
    isPlayingTrack: (tid, pid) => Boolean(playingSong && playingSong.id === tid && !loadingSongId && (!pid || !playingPostId || playingPostId === pid)),
    toggleTrackFromPost: playOrToggleRealSong
  };

  function bootRealSongsAndDm() {
    loadStorage();
    setTimeout(() => {
      mountSongsAndDmDOM();
      syncRemoteDmsQuiet();
      if (navigator.onLine && window.fpVadSambad) {
        const allPosts = window.fpVadSambad.getPosts() || [];
        allPosts.forEach(p => {
          if (p.musicTrack && !p.musicTrack.previewUrl && p.musicTrack.query) {
            searchRealSongsCatalog(p.musicTrack.query, 1).then(hits => {
              if (hits[0]) {
                p.musicTrack.previewUrl = hits[0].previewUrl;
                p.musicTrack.altPreviewUrl = hits[0].altPreviewUrl || "";
                p.musicTrack.artUrl = p.musicTrack.artUrl || hits[0].artUrl;
              }
            }).catch(() => {});
          }
        });
      }
    }, 90);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bootRealSongsAndDm);
  else bootRealSongsAndDm();
})();

/* =======================================================================
   FASAL PANNA v33.0 — COMPLETE 3-VERTICAL INDIC ENGINE & SW AUTO-REFRESH
   - Microtask-Safe Mutation Guard + Noise Filter (Zero Self-Abort Loops!)
   - Non-Cancelling Single-Flight Queue Across Crop Guide, 60w News & Community
   - Curated 0ms Botanical, News Topic, Role & UI Glossaries + Brand Vault
   - Auto-Reloads Once on Service Worker Upgrade (Prevents Stuck Old Cache)
   ======================================================================= */
(function initFasalPannaPanIndiaAndDesktopV33() {
  const DISPLAY_LANG_KEY = "fp_display_lang_v30";
  const TRANS_CACHE_KEY  = "fp_indic_cache_v33";

  /* Auto-refresh page once when a newer Service Worker takes control */
  if ("serviceWorker" in navigator) {
    let hadController = Boolean(navigator.serviceWorker.controller);
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (!hadController) { hadController = true; return; }
      try {
        if (!sessionStorage.getItem("fp_sw_reloaded_v64_2")) {
          sessionStorage.setItem("fp_sw_reloaded_v64_2", "1");
          window.location.reload();
        }
      } catch (e) {}
    });
  }

  const INDIAN_LANGUAGES = [
    { code: "en",       gt: "en",       native: "English",        en: "English (Default)",   base: "en", region: "Global & Pan-India", primary: true },
    { code: "hi",       gt: "hi",       native: "हिन्दी",          en: "Hindi (Default)",     base: "hi", region: "North & Central India", primary: true },
    { code: "mr",       gt: "mr",       native: "मराठी",           en: "Marathi",             base: "en", region: "Maharashtra & Goa" },
    { code: "gu",       gt: "gu",       native: "ગુજરાતી",         en: "Gujarati",            base: "en", region: "Gujarat & DNH" },
    { code: "pa",       gt: "pa",       native: "ਪੰਜਾਬੀ",          en: "Punjabi",             base: "en", region: "Punjab & Chandigarh" },
    { code: "bn",       gt: "bn",       native: "বাংলা",           en: "Bengali",             base: "en", region: "West Bengal & Tripura" },
    { code: "te",       gt: "te",       native: "తెలుగు",          en: "Telugu",              base: "en", region: "Telangana & Andhra Pradesh" },
    { code: "ta",       gt: "ta",       native: "தமிழ்",           en: "Tamil",               base: "en", region: "Tamil Nadu & Puducherry" },
    { code: "kn",       gt: "kn",       native: "ಕನ್ನಡ",           en: "Kannada",             base: "en", region: "Karnataka" },
    { code: "ml",       gt: "ml",       native: "മലയാളം",         en: "Malayalam",           base: "en", region: "Kerala & Lakshadweep" },
    { code: "or",       gt: "or",       native: "ଓଡ଼ିଆ",           en: "Odia",                base: "en", region: "Odisha" },
    { code: "as",       gt: "as",       native: "অসমীয়া",         en: "Assamese",            base: "en", region: "Assam & Northeast" },
    { code: "ur",       gt: "ur",       native: "اردو",            en: "Urdu",                base: "en", region: "J&K, Telangana, UP", rtl: true },
    { code: "mai",      gt: "mai",      native: "मैथिली",          en: "Maithili",            base: "hi", region: "Bihar & Mithila" },
    { code: "gom",      gt: "gom",      native: "कोंकणी",          en: "Konkani",             base: "en", region: "Goa & Konkan" },
    { code: "ne",       gt: "ne",       native: "नेपाली",          en: "Nepali",              base: "hi", region: "Sikkim & Darjeeling" },
    { code: "sa",       gt: "sa",       native: "संस्कृतम्",        en: "Sanskrit",            base: "hi", region: "Classical Pan-India" },
    { code: "doi",      gt: "doi",      native: "डोगरी",           en: "Dogri",               base: "hi", region: "Jammu & Himachal" },
    { code: "sd",       gt: "sd",       native: "सिन्धी / سنڌي",   en: "Sindhi",              base: "en", region: "Gujarat, RJ & MH" },
    { code: "ks",       gt: "ur",       native: "कॉशुर / کٲشُر",  en: "Kashmiri",            base: "en", region: "Jammu & Kashmir", rtl: true },
    { code: "mni-Mtei", gt: "mni-Mtei", native: "মৈতৈলোন্",        en: "Manipuri (Meitei)",   base: "en", region: "Manipur" },
    { code: "brx",      gt: "hi",       native: "बर' (Bodo)",      en: "Bodo",                base: "hi", region: "Assam (Bodoland)" },
    { code: "sat",      gt: "sat",      native: "ᱥᱟᱱᱛᱟᱲᱤ",         en: "Santali",             base: "en", region: "Jharkhand, Odisha, WB" }
  ];

  const UI_DICT = {
    en: {
      title: "Fasal Panna", sub: "Smart Farming • 60w • Community", crop: "Crop Guide", news: "60w News", comm: "Community",
      feed: "Feed", reels: "Reels", peers: "Peers", msgs: "Messages", saved: "Saved", post: "Post", tr: "Translate", orig: "View Original",
      guide: "Guide", save: "Save", savedOn: "Saved", share: "Share", next: "Next", first: "First", source: "Source ↗", impact: "Impact:",
      listen: "Listen", stop: "Stop", refresh: "Refresh", allPosts: "All Posts", qa: "❓ Q&A", polls: "📊 Polls", music: "🎵 Music",
      compPrompt: "Share a field update, Reel, or question...",
      follow: "+ Follow", following: "Following", reply: "Reply", readMore: "Read more", acre: "Acre", bigha: "Bigha", hectare: "Hectare",
      tankLbl: "TANK", doseLbl: "TOTAL DOSE", waterLbl: "WATER",
      vHdr: "PLATFORM VERTICALS", wHdr: "AGRONOMY WORKSPACE", nHdr: "60W NEWS DESKS", cHdr: "COMMUNITY VIEWS",
      mandi: "Mandi Bhav & MSP", wx7: "7-Day Spray Weather", sDeck: "Saved Deck", alerts: "Live Field Alerts", contrast: "High-Contrast Mode",
      searchPh: "Search @username, 40 crops, hybrids...", pulseHdr: "Regional Market & Spray Pulse", apmcLbl: "APMC MANDI & MSP",
      wxWinLbl: "7-DAY FIELD & SPRAY WINDOW", peersHdr: "Active Community Peers", wireHdr: "60w Agri-Business Wire",
      qrTitle: "Open on Mobile Phone", qrSub: "Scan QR for offline field PWA", seeAll: "See all →", readAll: "Read all →", view: "View",
      claimTitle: "Claim @username", claimSub: "5-sec instant setup →", createPost: "Create Post / Reel", syncRss: "↻ Sync Live Agri RSS",
      symLbl: "Symptom & ETL:", ipmLbl: "First-Line IPM:", lookLbl: "Look-Alike:", brandsLbl: "Brands:"
    },
    hi: {
      title: "फ़सल पन्ना", sub: "स्मार्ट खेती • 60w • समुदाय", crop: "फ़सल गाइड", news: "60w ख़बरें", comm: "समुदाय",
      feed: "फ़ीड", reels: "रील्स", peers: "साथी", msgs: "संदेश", saved: "सेव", post: "पोस्ट", tr: "अनुवाद", orig: "मूल देखें",
      guide: "पूरी गाइड", save: "सेव", savedOn: "सेव है", share: "शेयर", next: "पलटें", first: "शुरू", source: "मूल स्रोत ↗", impact: "मुख्य लाभ:",
      listen: "सुनें", stop: "रोकें", refresh: "ताज़ा करें", allPosts: "सभी पोस्ट", qa: "❓ सवाल-जवाब", polls: "📊 पोल", music: "🎵 संगीत",
      compPrompt: "अपडेट, रील या सवाल साझा करें...",
      follow: "+ जुड़ें", following: "जुड़े", reply: "जवाब", readMore: "और पढ़ें", acre: "एकड़", bigha: "बीघा", hectare: "हेक्टेयर",
      tankLbl: "टंकी", doseLbl: "कुल मात्रा", waterLbl: "पानी टंकी",
      vHdr: "मुख्य विभाग", wHdr: "कृषि कार्यक्षेत्र", nHdr: "60W समाचार डेस्क", cHdr: "समुदाय दृश्य",
      mandi: "मंडी भाव व MSP", wx7: "7-दिवसीय स्प्रे मौसम", sDeck: "सेव पन्ने", alerts: "लाइव खेत अलर्ट", contrast: "तेज़ धूप मोड",
      searchPh: "@username, 40 फ़सलें, किस्में खोजें...", pulseHdr: "मंडी भाव व स्प्रे स्थिति", apmcLbl: "मंडी भाव एवं MSP",
      wxWinLbl: "7-दिवसीय मौसम व स्प्रे समय", peersHdr: "सक्रिय समुदाय साथी", wireHdr: "60w कृषि-व्यापार ख़बरें",
      qrTitle: "मोबाइल पर खोलें", qrSub: "ऑफ़लाइन ऐप हेतु QR स्कैन करें", seeAll: "सभी देखें →", readAll: "पढ़ें →", view: "देखें",
      claimTitle: "@username चुनें", claimSub: "5-सेकंड त्वरित सेटअप →", createPost: "नई पोस्ट / रील", syncRss: "↻ ताज़ा ख़बरें सिंक करें",
      symLbl: "पहचान व आर्थिक सीमा (ETL):", ipmLbl: "प्राथमिक बचाव (IPM):", lookLbl: "भ्रम न करें:", brandsLbl: "ब्रांड:"
    },
    mr: {
      title: "फसल पन्ना", sub: "स्मार्ट शेती • 60w • समुदाय", crop: "पीक मार्गदर्शक", news: "60w बातम्या", comm: "समुदाय",
      feed: "फीड", reels: "रील्स", peers: "सहकारी", msgs: "संदेश", saved: "जतन", post: "पोस्ट", tr: "भाषांतर", orig: "मूळ मजकूर",
      guide: "संपूर्ण गाइड", save: "जतन करा", savedOn: "जतन केले", share: "शेअर", next: "पुढील", first: "पहिले पान", source: "मूळ स्रोत ↗", impact: "मुख्य फायदा:",
      listen: "ऐका", stop: "थांबा", refresh: "ताजे करा", allPosts: "सर्व पोस्ट", qa: "❓ प्रश्नोत्तरे", polls: "📊 कौल", music: "🎵 संगीत",
      compPrompt: "शेती अपडेट, रील किंवा प्रश्न शेअर करा...",
      follow: "+ जोडा", following: "जोडलेले", reply: "उत्तर", readMore: "अधिक वाचा", acre: "एकर", bigha: "बिघा", hectare: "हेक्टर",
      tankLbl: "पंप टाकी", doseLbl: "एकूण मात्रा", waterLbl: "पाणी टाक्या",
      vHdr: "मुख्य विभाग", wHdr: "कृषी कार्यक्षेत्र", nHdr: "60W बातम्या विभाग", cHdr: "समुदाय विभाग",
      mandi: "बाजारभाव व MSP", wx7: "७-दिवसीय फवारणी हवामान", sDeck: "जतन केलेली पाने", alerts: "थेट शेत अलर्ट", contrast: "खरखरीत सूर्यप्रकाश मोड",
      searchPh: "@username, ४० पिके, वाण शोधा...", pulseHdr: "बाजारभाव व फवारणी स्थिती", apmcLbl: "बाजार समिती व MSP",
      wxWinLbl: "७-दिवसीय फवारणी हवामान", peersHdr: "सक्रिय कृषी सहकारी", wireHdr: "60w कृषी-व्यवसाय बातम्या",
      qrTitle: "मोबाईलवर उघडा", qrSub: "ऑफलाइन शेती अ‍ॅपसाठी QR स्कॅन करा", seeAll: "सर्व पहा →", readAll: "वाचा →", view: "पहा",
      claimTitle: "@username निवडा", claimSub: "५ सेकंदांत प्रोफाइल →", createPost: "नवीन पोस्ट / रील", syncRss: "↻ ताज्या बातम्या",
      symLbl: "लक्षणे व नुकसान पातळी (ETL):", ipmLbl: "प्राथमिक नियंत्रण (IPM):", lookLbl: "समान दिसणारी लक्षणे:", brandsLbl: "ब्रँड:"
    },
    gu: {
      title: "ફસલ પન્ના", sub: "સ્માર્ટ ખેતી • 60w • સમુદાય", crop: "પાક માર્ગદર્શિકા", news: "60w સમાચાર", comm: "સમુદાય",
      feed: "ફીડ", reels: "રીલ્સ", peers: "સાથીઓ", msgs: "સંદેશા", saved: "સેવ", post: "પોસ્ટ", tr: "અનુવાદ", orig: "મૂળ લખાણ",
      guide: "માર્ગદર્શિકા", save: "સેવ કરો", savedOn: "સેવ થયું", share: "શેર", next: "આગળ", first: "પ્રથમ પાનું", source: "મૂળ સ્ત્રોત ↗", impact: "મુખ્ય લાભ:",
      listen: "સાંભળો", stop: "રોકો", refresh: "તાજું કરો", allPosts: "બધી પોસ્ટ", qa: "❓ પ્રશ્નો", polls: "📊 પોલ", music: "🎵 સંગીત",
      compPrompt: "ખેતી અપડેટ, રીલ અથવા પ્રશ્ન લખો...",
      follow: "+ જોડાઓ", following: "જોડાયેલા", reply: "જવાબ", readMore: "વધુ વાંચો", acre: "એકર", bigha: "વીઘા", hectare: "હેક્ટર",
      tankLbl: "પંપ ટાંકી", doseLbl: "કુલ માત્રા", waterLbl: "પાણી ટાંકી",
      vHdr: "મુખ્ય વિભાગો", wHdr: "કૃષિ કાર્યક્ષેત્ર", nHdr: "60W સમાચાર ડેસ્ક", cHdr: "સમુદાય વિભાગ",
      mandi: "મંડી ભાવ અને MSP", wx7: "૭-દિવસીય સ્પ્રે હવામાન", sDeck: "સેવ કરેલા પાના", alerts: "લાઇવ ખેત એલર્ટ", contrast: "તડકા માટે હાઇ-કોન્ટ્રાસ્ટ",
      searchPh: "@username, ૪૦ પાક, બિયારણ શોધો...", pulseHdr: "બજાર ભાવ અને સ્પ્રે સ્થિતિ", apmcLbl: "APMC મંડી ભાવ અને MSP",
      wxWinLbl: "૭-દિવસીય સ્પ્રે હવામાન વિન્ડો", peersHdr: "સક્રિય ખેડૂત સાથીઓ", wireHdr: "60w કૃષિ-વ્યાપાર સમાચાર",
      qrTitle: "મોબાઇલ પર ખોલો", qrSub: "ઓફલાઇન એપ માટે QR સ્કેન કરો", seeAll: "બધા જુઓ →", readAll: "વાંચો →", view: "જુઓ",
      claimTitle: "@username મેળવો", claimSub: "૫ સેકન્ડમાં સેટઅપ →", createPost: "નવી પોસ્ટ / રીલ", syncRss: "↻ તાજા સમાચાર",
      symLbl: "લક્ષણો અને ક્ષતિ સ્તર (ETL):", ipmLbl: "પ્રથમ સંકલિત નિયંત્રણ (IPM):", lookLbl: "સરખા દેખાતા લક્ષણો:", brandsLbl: "બ્રાન્ડ:"
    },
    pa: {
      title: "ਫ਼ਸਲ ਪੰਨਾ", sub: "ਸਮਾਰਟ ਖੇਤੀ • 60w • ਭਾਈਚਾਰਾ", crop: "ਫ਼ਸਲ ਗਾਈਡ", news: "60w ਖ਼ਬਰਾਂ", comm: "ਭਾਈਚਾਰਾ",
      feed: "ਫੀਡ", reels: "ਰੀਲਾਂ", peers: "ਸਾਥੀ", msgs: "ਸੁਨੇਹੇ", saved: "ਸੇਵ", post: "ਪੋਸਟ", tr: "ਅਨੁਵਾਦ", orig: "ਅਸਲ ਲਿਖਤ",
      guide: "ਪੂਰੀ ਗਾਈਡ", save: "ਸੇਵ ਕਰੋ", savedOn: "ਸੇਵ ਹੈ", share: "ਸ਼ੇਅਰ", next: "ਅਗਲਾ", first: "ਪਹਿਲਾ ਪੰਨਾ", source: "ਸਰੋਤ ↗", impact: "ਮੁੱਖ ਲਾਭ:",
      listen: "ਸੁਣੋ", stop: "ਰੋਕੋ", refresh: "ਤਾਜ਼ਾ ਕਰੋ", allPosts: "ਸਾਰੀਆਂ ਪੋਸਟਾਂ", qa: "❓ ਸਵਾਲ-ਜਵਾਬ", polls: "📊 ਪੋਲ", music: "🎵 ਸੰਗੀਤ",
      compPrompt: "ਖੇਤੀ ਅੱਪਡੇਟ, ਰੀਲ ਜਾਂ ਸਵਾਲ ਸਾਂਝਾ ਕਰੋ...",
      follow: "+ ਜੁੜੋ", following: "ਜੁੜੇ", reply: "ਜਵਾਬ", readMore: "ਹੋਰ ਪੜ੍ਹੋ", acre: "ਏਕੜ", bigha: "ਬਿੱਘਾ", hectare: "ਹੈਕਟੇਅਰ",
      tankLbl: "ਪੰਪ ਟੈਂਕੀ", doseLbl: "ਕੁੱਲ ਮਾਤਰਾ", waterLbl: "ਪਾਣੀ ਟੈਂਕੀਆਂ",
      vHdr: "ਮੁੱਖ ਭਾਗ", wHdr: "ਖੇਤੀ ਕਾਰਜਖੇਤਰ", nHdr: "60W ਖ਼ਬਰਾਂ ਡੈਸਕ", cHdr: "ਭਾਈਚਾਰਾ ਦ੍ਰਿਸ਼",
      mandi: "ਮੰਡੀ ਭਾਅ ਤੇ MSP", wx7: "7-ਦਿਨਾਂ ਸਪਰੇਅ ਮੌਸਮ", sDeck: "ਸੇਵ ਕੀਤੇ ਪੰਨੇ", alerts: "ਲਾਈਵ ਖੇਤ ਅਲਰਟ", contrast: "ਧੁੱਪ ਮੋਡ",
      searchPh: "@username, 40 ਫ਼ਸਲਾਂ, ਕਿਸਮਾਂ ਖੋਜੋ...", pulseHdr: "ਮੰਡੀ ਭਾਅ ਤੇ ਸਪਰੇਅ ਸਥਿਤੀ", apmcLbl: "ਮੰਡੀ ਭਾਅ ਅਤੇ MSP",
      wxWinLbl: "7-ਦਿਨਾਂ ਸਪਰੇਅ ਮੌਸਮ ਸਮਾਂ", peersHdr: "ਸਰਗਰਮ ਕਿਸਾਨ ਸਾਥੀ", wireHdr: "60w ਖੇਤੀ-ਕਾਰੋਬਾਰ ਖ਼ਬਰਾਂ",
      qrTitle: "ਮੋਬਾਈਲ 'ਤੇ ਖੋਲ੍ਹੋ", qrSub: "ਆਫਲਾਈਨ ਐਪ ਲਈ QR ਸਕੈਨ ਕਰੋ", seeAll: "ਸਭ ਦੇਖੋ →", readAll: "ਪੜ੍ਹੋ →", view: "ਦੇਖੋ",
      claimTitle: "@username ਬਣਾਓ", claimSub: "5-ਸਕਿੰਟ ਸੈੱਟਅੱਪ →", createPost: "ਨਵੀਂ ਪੋਸਟ / ਰੀਲ", syncRss: "↻ ਤਾਜ਼ਾ ਖ਼ਬਰਾਂ",
      symLbl: "ਲੱਛਣ ਅਤੇ ਨੁਕਸਾਨ ਹੱਦ (ETL):", ipmLbl: "ਮੁੱਢਲਾ ਬਚਾਅ (IPM):", lookLbl: "ਮਿਲਦੇ-ਜੁਲਦੇ ਲੱਛਣ:", brandsLbl: "ਬ੍ਰਾਂਡ:"
    },
    bn: {
      title: "ফসল পান্না", sub: "স্মার্ট কৃষি • 60w • কমিউনিটি", crop: "ফসল গাইড", news: "60w সংবাদ", comm: "কমিউনিটি",
      feed: "ফিড", reels: "রিলস", peers: "সঙ্গী", msgs: "বার্তা", saved: "সেভ", post: "পোস্ট", tr: "অনুবাদ", orig: "মূল লেখা",
      guide: "গাইড", save: "সেভ করুন", savedOn: "সেভ করা", share: "শেয়ার", next: "পরবর্তী", first: "প্রথম পাতা", source: "সূত্র ↗", impact: "মূল সুবিধা:",
      listen: "শুনুন", stop: "থামুন", refresh: "রিফ্রেশ", allPosts: "সব পোস্ট", qa: "❓ প্রশ্নোত্তর", polls: "📊 পোল", music: "🎵 সঙ্গীত",
      compPrompt: "কৃষি আপডেট, রিল বা প্রশ্ন শেয়ার করুন...",
      follow: "+ যুক্ত হন", following: "যুক্ত", reply: "উত্তর", readMore: "আরও পড়ুন", acre: "একর", bigha: "বিঘা", hectare: "হেক্টর",
      tankLbl: "ট্যাঙ্ক", doseLbl: "মোট মাত্রা", waterLbl: "জলের ট্যাঙ্ক",
      vHdr: "মূল বিভাগ", wHdr: "কৃষি ওয়ার্কস্পেস", nHdr: "60W সংবাদ ডেস্ক", cHdr: "কমিউনিটি ভিউ",
      mandi: "মান্ডি দর ও MSP", wx7: "৭-দিনের স্প্রে আবহাওয়া", sDeck: "সেভ করা পাতা", alerts: "লাইভ কৃষি সতর্কতা", contrast: "হাই-কনট্রাস্ট মোড",
      searchPh: "@username, ৪০টি ফসল, জাত খুঁজুন...", pulseHdr: "বাজার দর ও স্প্রে পরিস্থিতি", apmcLbl: "কৃষি বাজার দর ও MSP",
      wxWinLbl: "৭-দিনের স্প্রে আবহাওয়া", peersHdr: "সক্রিয় কৃষি সদস্য", wireHdr: "60w কৃষি-ব্যবসা সংবাদ",
      qrTitle: "মোবাইলে খুলুন", qrSub: "অফলাইন অ্যাপের জন্য QR স্ক্যান করুন", seeAll: "সব দেখুন →", readAll: "পড়ুন →", view: "দেখুন",
      claimTitle: "@username নিন", claimSub: "৫ সেকেন্ডে সেটআপ →", createPost: "নতুন পোস্ট / রিল", syncRss: "↻ তাজা সংবাদ",
      symLbl: "লক্ষণ ও ক্ষতির সীমা (ETL):", ipmLbl: "প্রাথমিক সমন্বিত দমন (IPM):", lookLbl: "একই রকম লক্ষণ:", brandsLbl: "ব্র্যান্ড:"
    },
    te: {
      title: "ఫసల్ పన్నా", sub: "స్మార్ట్ వ్యవసాయం • 60w • కమ్యూనిటీ", crop: "పంట గైడ్", news: "60w వార్తలు", comm: "కమ్యూనిటీ",
      feed: "ఫీడ్", reels: "రీల్స్", peers: "సభ్యులు", msgs: "సందేశాలు", saved: "సేవ్", post: "పోస్ట్", tr: "అనువాదం", orig: "మూల పాఠం",
      guide: "పూర్తి గైడ్", save: "సేవ్", savedOn: "సేవ్ అయింది", share: "షేర్", next: "తదుపరి", first: "మొదటి పేజీ", source: "మూలం ↗", impact: "ముఖ్య ప్రయోజనం:",
      listen: "వినండి", stop: "ఆపు", refresh: "రిఫ్రెష్", allPosts: "అన్ని పోస్టులు", qa: "❓ ప్రశ్నలు", polls: "📊 పోల్స్", music: "🎵 సంగీతం",
      compPrompt: "పంట అప్‌డేట్, రీల్ లేదా ప్రశ్న రాయండి...",
      follow: "+ ఫాలో", following: "ఫాలోయింగ్", reply: "రిప్లై", readMore: "మరింత చదవండి", acre: "ఎకరం", bigha: "బిఘా", hectare: "హెక్టారు",
      tankLbl: "ట్యాంక్", doseLbl: "మొత్తం మోతాదు", waterLbl: "నీటి ట్యాంకులు",
      vHdr: "ప్రధాన విభాగాలు", wHdr: "వ్యవసాయ వేదిక", nHdr: "60W వార్తా విభాగాలు", cHdr: "కమ్యూనిటీ వీక్షణలు",
      mandi: "మండి ధరలు & MSP", wx7: "7-రోజుల స్ప్రే వాతావరణం", sDeck: "సేవ్ చేసిన పేజీలు", alerts: "లైవ్ పంట హెచ్చరికలు", contrast: "ఎండ కాంట్రాస్ట్ మోడ్",
      searchPh: "@username, 40 పంటలు, వంగడాలు వెతకండి...", pulseHdr: "మార్కెట్ ధర & స్ప్రే స్థితి", apmcLbl: "మార్కెట్ యార్డ్ ధర & MSP",
      wxWinLbl: "7-రోజుల స్ప్రే వాతావరణ సమయం", peersHdr: "క్రియాశీల రైతు సభ్యులు", wireHdr: "60w అగ్రి-బిజినెస్ వార్తలు",
      qrTitle: "మొబైల్‌లో తెరవండి", qrSub: "ఆఫ్‌లైన్ యాప్ కోసం QR స్కాన్ చేయండి", seeAll: "అన్నీ చూడండి →", readAll: "చదవండి →", view: "చూడండి",
      claimTitle: "@username పొందండి", claimSub: "5 సెకన్లలో సెటప్ →", createPost: "కొత్త పోస్ట్ / రీల్", syncRss: "↻ తాజా వార్తలు",
      symLbl: "లక్షణాలు & ఆర్థిక నష్ట స్థాయి (ETL):", ipmLbl: "ప్రాథమిక సమగ్ర సస్యరక్షణ (IPM):", lookLbl: "పోలి ఉండే లక్షణాలు:", brandsLbl: "బ్రాండ్లు:"
    },
    ta: {
      title: "ஃபசல் பன்னா", sub: "ஸ்மார்ட் விவசாயம் • 60w • சமூகம்", crop: "பயிர் வழிகாட்டி", news: "60w செய்திகள்", comm: "சமூகம்",
      feed: "ஃபீட்", reels: "ரீல்ஸ்", peers: "உறுப்பினர்கள்", msgs: "செய்திகள்", saved: "சேமித்தவை", post: "பதிவு", tr: "மொழிபெயர்", orig: "மூல உரை",
      guide: "வழிகாட்டி", save: "சேமி", savedOn: "சேமிக்கப்பட்டது", share: "பகிர்", next: "அடுத்தது", first: "முதல் பக்கம்", source: "ஆதாரம் ↗", impact: "முக்கிய பயன்:",
      listen: "கேள்", stop: "நிறுத்து", refresh: "புதுப்பி", allPosts: "அனைத்து பதிவுகள்", qa: "❓ கேள்வி-பதில்", polls: "📊 வாக்கெடுப்பு", music: "🎵 இசை",
      compPrompt: "பயிர் தகவல், ரீல் அல்லது கேள்வியை பகிரவும்...",
      follow: "+ பின்தொடர்", following: "பின்தொடர்கிறீர்கள்", reply: "பதில்", readMore: "மேலும் படிக்க", acre: "ஏக்கர்", bigha: "பிகா", hectare: "ஹெக்டேர்",
      tankLbl: "டேங்க்", doseLbl: "மொத்த அளவு", waterLbl: "தண்ணீர் டேங்க்",
      vHdr: "முக்கிய பிரிவுகள்", wHdr: "வேளாண் பணித்தளம்", nHdr: "60W செய்திப் பிரிவு", cHdr: "சமூகப் பார்வை",
      mandi: "மண்டி விலை & MSP", wx7: "7-நாள் தெளிப்பு வானிலை", sDeck: "சேமித்த பக்கங்கள்", alerts: "நேரடி பயிர் எச்சரிக்கை", contrast: "வெயில் கான்ட்ராஸ்ட்",
      searchPh: "@username, 40 பயிர்கள், இரகங்கள் தேடுக...", pulseHdr: "சந்தை விலை & தெளிப்பு நிலை", apmcLbl: "மண்டி விலை மற்றும் MSP",
      wxWinLbl: "7-நாள் பயிர் தெளிப்பு வானிலை", peersHdr: "செயலில் உள்ள விவசாயிகள்", wireHdr: "60w வேளாண் வணிகச் செய்திகள்",
      qrTitle: "மொபைலில் திறக்கவும்", qrSub: "ஆஃப்லைன் செயலிக்கான QR குறியீடு", seeAll: "அனைத்தும் →", readAll: "படிக்க →", view: "பார்",
      claimTitle: "@username பெறுக", claimSub: "5 விநாடி அமைப்பு →", createPost: "புதிய பதிவு / ரீல்", syncRss: "↻ புதிய செய்திகள்",
      symLbl: "அறிகுறிகள் & சேத வரம்பு (ETL):", ipmLbl: "முதற்கட்ட ஒருங்கிணைந்த மேலாண்மை (IPM):", lookLbl: "இதே போன்ற அறிகுறிகள்:", brandsLbl: "பிராண்டுகள்:"
    },
    kn: {
      title: "ಫಸಲ್ ಪನ್ನಾ", sub: "ಸ್ಮಾರ್ಟ್ ಕೃಷಿ • 60w • ಸಮುದಾಯ", crop: "ಬೆಳೆ ಮಾರ್ಗದರ್ಶಿ", news: "60w ಸುದ್ದಿ", comm: "ಸಮುದಾಯ",
      feed: "ಫೀಡ್", reels: "ರೀಲ್ಸ್", peers: "ಸದಸ್ಯರು", msgs: "ಸಂದೇಶ", saved: "ಉಳಿಸಿದ", post: "ಪೋಸ್ಟ್", tr: "ಅನುವಾದ", orig: "ಮೂಲ ಪಠ್ಯ",
      guide: "ಮಾರ್ಗದರ್ಶಿ", save: "ಉಳಿಸಿ", savedOn: "ಉಳಿಸಲಾಗಿದೆ", share: "ಹಂಚಿಕೊಳ್ಳಿ", next: "ಮುಂದೆ", first: "ಮೊದಲ ಪುಟ", source: "ಮೂಲ ↗", impact: "ಪ್ರಮುಖ ಲಾಭ:",
      listen: "ಕೇಳಿ", stop: "ನಿಲ್ಲಿಸಿ", refresh: "ರಿಫ್ರೆಶ್", allPosts: "ಎಲ್ಲಾ ಪೋಸ್ಟ್", qa: "❓ ಪ್ರಶ್ನೋತ್ತರ", polls: "📊 ಪೋಲ್", music: "🎵 ಸಂಗೀತ",
      compPrompt: "ಬೆಳೆ ಮಾಹಿತಿ, ರೀಲ್ ಅಥವಾ ಪ್ರಶ್ನೆ ಹಂಚಿಕೊಳ್ಳಿ...",
      follow: "+ ಅನುಸರಿಸಿ", following: "ಅನುಸರಿಸುತ್ತಿದ್ದೀರಿ", reply: "ಉತ್ತರ", readMore: "ಮತ್ತಷ್ಟು ಓದಿ", acre: "ಎಕರೆ", bigha: "ಬಿಘಾ", hectare: "ಹೆಕ್ಟೇರ್",
      tankLbl: "ಟ್ಯಾಂಕ್", doseLbl: "ಒಟ್ಟು ಪ್ರಮಾಣ", waterLbl: "ನೀರಿನ ಟ್ಯಾಂಕ್",
      vHdr: "ಪ್ರಮುಖ ವಿಭಾಗಗಳು", wHdr: "ಕೃಷಿ ಕಾರ್ಯಕ್ಷೇತ್ರ", nHdr: "60W ಸುದ್ದಿ ವಿಭಾಗ", cHdr: "ಸಮುದಾಯ ನೋಟ",
      mandi: "ಮಂಡಿ ದರ & MSP", wx7: "7-ದಿನದ ಸ್ಪ್ರೇ ಹವಾಮಾನ", sDeck: "ಉಳಿಸಿದ ಪುಟಗಳು", alerts: "ಲೈವ್ ಬೆಳೆ ಎಚ್ಚರಿಕೆ", contrast: "ಬಿಸಿಲು ಮೋಡ್",
      searchPh: "@username, 40 ಬೆಳೆಗಳು, ತಳಿಗಳನ್ನು ಹುಡುಕಿ...", pulseHdr: "ಮಾರುಕಟ್ಟೆ ದರ & ಸ್ಪ್ರೇ ಸ್ಥಿತಿ", apmcLbl: "APMC ಮಂಡಿ ದರ & MSP",
      wxWinLbl: "7-ದಿನದ ಸಿಂಪಡಣೆ ಹವಾಮಾನ", peersHdr: "ಸಕ್ರಿಯ ಕೃಷಿ ಸದಸ್ಯರು", wireHdr: "60w ಕೃಷಿ-ವ್ಯವಹಾರ ಸುದ್ದಿ",
      qrTitle: "ಮೊಬೈಲ್‌ನಲ್ಲಿ ತೆರೆಯಿರಿ", qrSub: "ಆಫ್‌ಲೈನ್ ಆಪ್‌ಗಾಗಿ QR ಸ್ಕ್ಯಾನ್ ಮಾಡಿ", seeAll: "ಎಲ್ಲಾ ನೋಡಿ →", readAll: "ಓದಿ →", view: "ನೋಡಿ",
      claimTitle: "@username ಪಡೆಯಿರಿ", claimSub: "5 ಸೆಕೆಂಡ್ ಸೆಟಪ್ →", createPost: "ಹೊಸ ಪೋಸ್ಟ್ / ರೀಲ್", syncRss: "↻ ತಾಜಾ ಸುದ್ದಿ",
      symLbl: "ಲಕ್ಷಣಗಳು & ಆರ್ಥಿಕ ಹಾನಿ ಮಟ್ಟ (ETL):", ipmLbl: "ಪ್ರಾಥಮಿಕ ಸಮಗ್ರ ಹತೋಟಿ (IPM):", lookLbl: "ಹೋಲುವ ಲಕ್ಷಣಗಳು:", brandsLbl: "ಬ್ರ್ಯಾಂಡ್‌ಗಳು:"
    },
    ml: {
      title: "ഫസൽ പന്ന", crop: "വിള ഗൈഡ്", news: "60w വാർത്തകൾ", comm: "കമ്മ്യൂണിറ്റി",
      feed: "ഫീഡ്", reels: "റീൽസ്", peers: "അംഗങ്ങൾ", msgs: "സന്ദേശങ്ങൾ", saved: "സേവ്", post: "പോസ്റ്റ്", tr: "വിവർത്തനം", orig: "യഥാർത്ഥ രൂപം",
      guide: "ഗൈഡ്", save: "സേവ്", savedOn: "സേവ് ചെയ്തു", share: "ഷെയർ", next: "അടുത്തത്", first: "ആദ്യ പേജ്", source: "ഉറവിടം ↗", impact: "പ്രധാന നേട്ടം:",
      listen: "കേൾക്കുക", stop: "നിർത്തുക", allPosts: "എല്ലാ പോസ്റ്റുകളും", acre: "ഏക്കർ",
      symLbl: "ലക്ഷണങ്ങളും പരിധിയും (ETL):", ipmLbl: "പ്രാഥമിക സംയോജിത നിയന്ത്രണം (IPM):", lookLbl: "സമാന ലക്ഷണങ്ങൾ:", brandsLbl: "ബ്രാൻഡുകൾ:"
    },
    or: {
      title: "ଫସଲ ପନ୍ନା", crop: "ଫସଲ ଗାଇଡ୍", news: "60w ଖବର", comm: "ସମ୍ପ୍ରଦାୟ",
      feed: "ଫିଡ୍", reels: "ରିଲ୍ସ", peers: "ସାଥୀ", msgs: "ବାର୍ତ୍ତା", saved: "ସେଭ୍", post: "ପୋଷ୍ଟ", tr: "ଅନୁବାଦ", orig: "ମୂଳ ଲେଖା",
      guide: "ଗାଇଡ୍", save: "ସେଭ୍ କରନ୍ତୁ", savedOn: "ସେଭ୍ ହୋଇଛି", share: "ସେୟାର", next: "ପରବର୍ତ୍ତୀ", first: "ପ୍ରଥମ ପୃଷ୍ଠା", source: "ଉତ୍ସ ↗", impact: "ମୁଖ୍ୟ ଲାଭ:",
      listen: "ଶୁଣନ୍ତୁ", stop: "ବନ୍ଦ", allPosts: "ସବୁ ପୋଷ୍ଟ", acre: "ଏକର",
      symLbl: "ଲକ୍ଷଣ ଓ କ୍ଷତି ସୀମା (ETL):", ipmLbl: "ପ୍ରାଥମିକ ସମନ୍ୱିତ ପରିଚାଳନା (IPM):", lookLbl: "ସମାନ ଦିଶୁଥିବା ଲକ୍ଷଣ:", brandsLbl: "ବ୍ରାଣ୍ଡ:"
    },
    as: {
      title: "ফচল পান্না", crop: "শস্য গাইড", news: "60w বাতৰি", comm: "সমুদায়",
      feed: "ফিড", reels: "ৰিলছ", peers: "সতীৰ্থ", msgs: "বাৰ্তা", saved: "ছেভ", post: "পোষ্ট", tr: "অনুবাদ", orig: "মূল পাঠ",
      guide: "গাইড", save: "ছেভ কৰক", savedOn: "ছেভ কৰা হৈছে", share: "শ্বেয়াৰ", next: "পৰৱৰ୍ତ୍ତী", first: "প্ৰথম পৃষ্ঠা", source: "উৎস ↗", impact: "মূল লাভালাভ:",
      listen: "শুনক", stop: "বন্ধ", allPosts: "সকলো পোষ্ট", acre: "একৰ",
      symLbl: "লক্ষণ আৰু ক্ষতিৰ সীমা (ETL):", ipmLbl: "প্ৰাথমিক সমন্বিত ব্যৱস্থাপনা (IPM):", lookLbl: "একে ধৰণৰ লক্ষণ:", brandsLbl: "ব্ৰেণ্ড:"
    },
    ur: {
      title: "فصل پنہ", crop: "فصل گائیڈ", news: "60w خبریں", comm: "کمیونٹی",
      feed: "فیڈ", reels: "ریلز", peers: "ساتھی", msgs: "پیغامات", saved: "محفوظ", post: "پوسٹ", tr: "ترجمہ", orig: "اصل تحریر",
      guide: "مکمل گائیڈ", save: "محفوظ کریں", savedOn: "محفوظ شدہ", share: "شیئر", next: "اگلا", first: "پہلا صفحہ", source: "ماخذ ↗", impact: "اہم فائدہ:",
      listen: "سنیں", stop: "روکیں", allPosts: "تمام پوسٹس", acre: "ایکڑ",
      symLbl: "علامات اور نقصان کی حد (ETL):", ipmLbl: "ابتدائی مربوط تدارک (IPM):", lookLbl: "ملتی جلتی علامات:", brandsLbl: "برانڈز:"
    }
  };

  /* Instant 0ms 60w News Topic Rail Dictionary */
  const NEWS_TOPICS_INDIC = {
    all:      { mr: "सर्व ताज्या", gu: "બધા લાઇવ", pa: "ਸਭ ਤਾਜ਼ਾ", bn: "সব তাজা", te: "అన్నీ లైవ్", ta: "அனைத்தும்", kn: "ಎಲ್ಲಾ ಲೈವ್", ml: "എല്ലാം ലൈവ്", or: "ସବୁ ତାଜା", as: "সকলো তাজা", ur: "تمام تازہ" },
    startups: { mr: "स्टार्टअप्स व फंडिंग", gu: "સ્ટાર્ટઅપ અને ફંડિંગ", pa: "ਸਟਾਰਟਅੱਪ ਤੇ ਫੰਡਿੰਗ", bn: "স্টার্টআপ ও ফান্ডিং", te: "స్టార్టప్స్ & ఫండింగ్", ta: "ஸ்டார்ட்அப் & நிதி", kn: "ಸ್ಟಾರ್ಟ್ಅಪ್ & ಫಂಡಿಂಗ್", ml: "സ്റ്റാർട്ടപ്പുകൾ", or: "ଷ୍ଟାର୍ଟଅପ୍", as: "ষ্টাৰ্টআপ", ur: "اسٹارٹ اپس اور فنڈنگ" },
    fpo:      { mr: "FPO व प्रक्रिया", gu: "FPO અને પ્રોસેસિંગ", pa: "FPO ਤੇ ਪ੍ਰੋਸੈਸਿੰਗ", bn: "FPO ও প্রক্রিয়াকরণ", te: "FPO & ప్రాసెసింగ్", ta: "FPO & பதப்படுத்துதல்", kn: "FPO & ಸಂಸ್ಕರಣೆ", ml: "FPO & പ്രോസസ്സിംഗ്", or: "FPO ଓ ପ୍ରକ୍ରିୟାକରଣ", as: "FPO আৰু প্ৰক্ৰিয়াকৰণ", ur: "FPO اور پروسیسنگ" },
    policy:   { mr: "धोरण व MSP", gu: "નીતિ અને MSP", pa: "ਨੀਤੀ ਤੇ MSP", bn: "নীতি ও MSP", te: "విధానం & MSP", ta: "கொள்கை & MSP", kn: "ನೀತಿ & MSP", ml: "നയവും MSP-യും", or: "ନୀତି ଓ MSP", as: "নীতি আৰু MSP", ur: "پالیسی اور MSP" },
    markets:  { mr: "बाजार व निर्यात", gu: "બજાર અને વેપાર", pa: "ਮੰਡੀ ਤੇ ਵਪਾਰ", bn: "বাজার ও বাণিজ্য", te: "మార్కెట్ & వాణిజ్యం", ta: "சந்தை & வர்த்தகம்", kn: "ಮಾರುಕಟ್ಟೆ & ವ್ಯಾಪಾರ", ml: "വിപണിയും വ്യാപാരവും", or: "ବଜାର ଓ ବାଣିଜ୍ୟ", as: "বজাৰ আৰু বাণিজ্য", ur: "منڈی اور تجارت" },
    tech:     { mr: "कृषी तंत्रज्ञान व ICAR", gu: "કૃષિ ટેક અને ICAR", pa: "ਖੇਤੀ ਤਕਨੀਕ ਤੇ ICAR", bn: "কৃষি প্রযুক্তি ও ICAR", te: "పంట టెక్ & ICAR", ta: "வேளாண் தொழில்நுட்பம்", kn: "ಕೃಷಿ ಟೆಕ್ & ICAR", ml: "കൃഷി ടെക് & ICAR", or: "କୃଷି ଟେକ୍ ଓ ICAR", as: "কৃষি প্ৰযুক্তি", ur: "زرعی ٹیکنالوجی" }
  };

  /* Instant 0ms Community Member Role Dictionary */
  const ROLES_INDIC = {
    Agronomist:      { mr: "कृषी तज्ज्ञ", gu: "કૃષિ નિષ્ણાત", pa: "ਖੇਤੀ ਮਾਹਰ", bn: "কৃষি বিশেষজ্ঞ", te: "వ్యవసాయ నిపుణులు", ta: "வேளாண் நிபுணர்", kn: "ಕೃಷಿ ತಜ್ಞರು", ml: "കൃഷി വിദഗ്ധൻ", or: "କୃଷି ବିଶେଷଜ୍ଞ", as: "কৃষি বিশেষজ্ঞ", ur: "زرعی ماہر" },
    Farmer:          { mr: "शेतकरी", gu: "ખેડૂત", pa: "ਕਿਸਾਨ", bn: "কৃষক", te: "రైతు", ta: "விவசாயி", kn: "ರೈತ", ml: "കർഷകൻ", or: "ଚାଷୀ", as: "কৃষক", ur: "کسان" },
    "Agri Supplier": { mr: "कृषी विक्रेता", gu: "કૃષિ વિક્રેતા", pa: "ਖੇਤੀ ਵਿਕਰੇਤਾ", bn: "কৃষি বিক্রেতা", te: "అగ్రి డీలర్", ta: "வேளாண் விற்பனையாளர்", kn: "ಕೃಷಿ ಮಾರಾಟಗಾರ", ml: "അഗ്രി ഡീലർ", or: "କୃଷି ବିକ୍ରେତା", as: "কৃষি বিক্ৰেতা", ur: "زرعی ڈیلر" },
    "Agri Student":  { mr: "कृषी विद्यार्थी", gu: "કૃષિ વિદ્યાર્થી", pa: "ਖੇਤੀ ਵਿਦਿਆਰਥੀ", bn: "কৃষি ছাত্র", te: "వ్యవసాయ విద్యార్థి", ta: "வேளாண் மாணவர்", kn: "ಕೃಷಿ ವಿದ್ಯಾರ್ಥಿ", ml: "കൃഷി വിദ്യാർത്ഥി", or: "କୃଷି ଛାତ୍ର", as: "কৃষি ছাত্ৰ", ur: "زرعی طالب علم" },
    Member:          { mr: "सदस्य", gu: "સભ્ય", pa: "ਮੈਂਬਰ", bn: "সদস্য", te: "సభ్యుడు", ta: "உறுப்பினர்", kn: "ಸದಸ್ಯ", ml: "അംഗം", or: "ସଦସ୍ୟ", as: "সদস্য", ur: "رکن" }
  };

  const CROP_NAMES_INDIC = {
    wheat:       { mr: "गहू", gu: "ઘઉં", pa: "ਕਣਕ", bn: "গম", te: "గోధుమ", ta: "கோதுமை", kn: "ಗೋಧಿ", ml: "ഗോതമ്പ്", or: "ଗହମ", as: "ঘেঁহু", ur: "گندم" },
    paddy:       { mr: "भात (धान)", gu: "ડાંગર", pa: "ਝੋਨਾ", bn: "ধান", te: "వరి", ta: "நெல்", kn: "ಭತ್ತ", ml: "നെല്ല്", or: "ଧାନ", as: "ধান", ur: "دھان" },
    maize:       { mr: "मका", gu: "મકાઈ", pa: "ਮੱਕੀ", bn: "ভুট্টা", te: "మొక్కజొన్న", ta: "மக்காச்சோளம்", kn: "ಮೆಕ್ಕೆಜೋಳ", ml: "ചോളം", or: "ମକା", as: "মাকৈ", ur: "مکئی" },
    bajra:       { mr: "बाजरी", gu: "બાજરી", pa: "ਬਾਜਰਾ", bn: "বাজরা", te: "సజ్జలు", ta: "கம்பு", kn: "ಸಜ್ಜೆ", ml: "കമ്പം", or: "ବାଜରା", as: "বাজৰা", ur: "باجرہ" },
    jowar:       { mr: "ज्वारी", gu: "જુવાર", pa: "ਜਵਾਰ", bn: "জোয়ার", te: "జొన్నలు", ta: "சோளம்", kn: "ಜೋಳ", ml: "മണിച്ചോളം", or: "ଜୁଆର", as: "জোৱাৰ", ur: "جوار" },
    barley:      { mr: "जव (बार्ली)", gu: "જવ", pa: "ਜੌਂ", bn: "যব", te: "బార్లీ", ta: "பார்லி", kn: "ಜವೆಗೋಧಿ", ml: "ബാർലി", or: "ଯବ", as: "যৱ", ur: "جو" },
    mustard:     { mr: "मोहरी", gu: "રાયડો", pa: "ਸਰ੍ਹੋਂ", bn: "সরিষা", te: "ఆవాలు", ta: "கடுகு", kn: "ಸಾಸಿವೆ", ml: "കടുക്", or: "ସୋରିଷ", as: "সৰিয়হ", ur: "سرسوں" },
    soybean:     { mr: "सोयाबीन", gu: "સોયાબીન", pa: "ਸੋਇਆਬੀਨ", bn: "সয়াবিন", te: "సోయాబీన్", ta: "சோயாபீன்", kn: "ಸೋಯಾಬೀನ್", ml: "സോയാബീൻ", or: "ସୋୟାବିନ୍", as: "চয়াবিন", ur: "سویابین" },
    groundnut:   { mr: "भुईमूग", gu: "મગફળી", pa: "ਮੂੰਗਫਲੀ", bn: "চিনাবাদাম", te: "వేరుశనగ", ta: "நிலக்கடலை", kn: "ಶೇಂಗಾ", ml: "നിലക്കടല", or: "ଚିନାବାଦାମ", as: "বাদাম", ur: "مونگ پھلی" },
    sesame:      { mr: "तीळ", gu: "તલ", pa: "ਤਿਲ", bn: "তিল", te: "నువ్వులు", ta: "எள்", kn: "ಎಳ್ಳು", ml: "എള്ള്", or: "ରାଶି", as: "তিল", ur: "تل" },
    castor:      { mr: "एरंडी", gu: "એરંડા", pa: "ਅਰਿੰਡ", bn: "রেড়ি", te: "ఆముదం", ta: "ஆமணக்கு", kn: "ಹರಳು", ml: "ആവണക്ക്", or: "ଜଡ଼ା", as: "এৰা", ur: "ارنڈی" },
    sunflower:   { mr: "सूर्यफूल", gu: "સૂર્યમુખી", pa: "ਸੂਰਜਮੁਖੀ", bn: "সূর্যমুখী", te: "పొద్దుతిరుగుడు", ta: "சூரியகாந்தி", kn: "ಸೂರ್ಯಕಾಂತಿ", ml: "സൂര്യകാന്തി", or: "ସୂର୍ଯ୍ୟମୁଖୀ", as: "সূৰ্যমুখী", ur: "سورج مکھی" },
    gram:        { mr: "हरभरा", gu: "ચણા", pa: "ਛੋਲੇ", bn: "ছোলা", te: "శనగలు", ta: "கொண்டைக்கடலை", kn: "ಕಡಲೆ", ml: "കടല", or: "ବୁଟ", as: "বুটমাহ", ur: "چنا" },
    tur:         { mr: "तूर", gu: "તુવેર", pa: "ਅਰਹਰ", bn: "অড়হর", te: "కందులు", ta: "துவரை", kn: "ತೊಗರಿ", ml: "തുവര", or: "ହରଡ଼", as: "অৰহৰ", ur: "ارہر" },
    moong:       { mr: "मूग", gu: "મગ", pa: "ਮੂੰਗੀ", bn: "মুগ", te: "పెసలు", ta: "பாசிப்பயறு", kn: "ಹೆಸರುಕಾಳು", ml: "ചെറുപയർ", or: "ମୁଗ", as: "মগু", ur: "مونگ" },
    urad:        { mr: "उडीद", gu: "અડદ", pa: "ਮਾਂਹ", bn: "মাষকলাই", te: "మినుములు", ta: "உளுந்து", kn: "ಉದ್ದು", ml: "ഉഴുന്ന്", or: "ବିରି", as: "মাটিমাহ", ur: "اڑد" },
    masoor:      { mr: "मसूर", gu: "મસૂર", pa: "ਮਸਰ", bn: "মসুর", te: "మసూర్ పప్పు", ta: "மைசூர் பருப்பு", kn: "ಮಸೂರ್ ಬೇಳೆ", ml: "മസൂർ പരിപ്പ്", or: "ମସୁର", as: "মচুৰ", ur: "مسور" },
    guar:        { mr: "गवार", gu: "ગુવાર", pa: "ਗੁਆਰ", bn: "গোয়ার", te: "గోరుచిక్కుడు", ta: "கொத்தவரங்காய்", kn: "ಗೋರಿಕಾಯಿ", ml: "കൊത്തമര", or: "ଗୁଆର", as: "গুৱাৰ", ur: "گوار" },
    cotton:      { mr: "कापूस", gu: "કપાસ", pa: "ਨਰਮਾ", bn: "তুলা", te: "పత్తి", ta: "பருத்தி", kn: "ಹತ್ತಿ", ml: "പരുത്തി", or: "କପା", as: "কপাহ", ur: "کپاس" },
    sugarcane:   { mr: "ऊस", gu: "શેરડી", pa: "ਗੰਨਾ", bn: "আখ", te: "చెరకు", ta: "கரும்பு", kn: "ಕಬ್ಬು", ml: "കരിമ്പ്", or: "ଆଖୁ", as: "কুঁহিয়াৰ", ur: "گنا" },
    tomato:      { mr: "टोमॅटो", gu: "ટામેટા", pa: "ਟਮਾਟਰ", bn: "টমেটো", te: "టమాటా", ta: "தக்காளி", kn: "ಟೊಮೆಟೊ", ml: "തക്കാളി", or: "ଟମାଟୋ", as: "বিলাহী", ur: "ٹماٹر" },
    onion:       { mr: "कांदा", gu: "ડુંગળી", pa: "ਪਿਆਜ਼", bn: "পেঁয়াজ", te: "ఉల్లిపాయ", ta: "வெங்காயம்", kn: "ಈರುಳ್ಳಿ", ml: "ഉള്ളി", or: "ପିଆଜ", as: "পিঁয়াজ", ur: "پیاز" },
    potato:      { mr: "बटाटा", gu: "બટાટા", pa: "ਆਲੂ", bn: "আলু", te: "బంగాళాదుంప", ta: "உருளைக்கிழங்கு", kn: "ಆಲೂಗಡ್ಡೆ", ml: "ഉരുളക്കിഴങ്ങ്", or: "ଆଳୁ", as: "আলু", ur: "آلو" },
    chilli:      { mr: "मिरची", gu: "મરચાં", pa: "ਮਿਰਚ", bn: "মরিচ", te: "మిరప", ta: "மிளகாய்", kn: "ಮೆಣಸಿನಕಾಯಿ", ml: "മുളക്", or: "ଲଙ୍କା", as: "জলকীয়া", ur: "مرچ" },
    brinjal:     { mr: "वांगी", gu: "રીંગણ", pa: "ਬੈਂਗਣ", bn: "বেগুন", te: "వంకాయ", ta: "கத்திரிக்காய்", kn: "ಬದನೆಕಾಯಿ", ml: "വഴുതന", or: "ବାଇଗଣ", as: "বেঙেনা", ur: "بینگن" },
    okra:        { mr: "भेंडी", gu: "ભીંડા", pa: "ਭਿੰਡੀ", bn: "ঢেঁড়স", te: "బెండకాయ", ta: "வெண்டைக்காய்", kn: "ಬೆಂಡೆಕಾಯಿ", ml: "വെണ്ട", or: "ଭେଣ୍ଡି", as: "ভেণ্ডি", ur: "بھنڈی" },
    cauliflower: { mr: "फुलकोबी व कोबी", gu: "ફ્લાવર", pa: "ਫੁੱਲਗੋਭੀ", bn: "ফুলকপি", te: "కాలీఫ్లవర్", ta: "காலிஃபிளவர்", kn: "ಹೂಕೋಸು", ml: "കോളിഫ്ലവർ", or: "ଫୁଲକୋବି", as: "ফুলকবি", ur: "پھول گوبھی" },
    pea:         { mr: "हिरवा वाटाणा", gu: "લીલા વટાણા", pa: "ਹਰੇ ਮਟਰ", bn: "মটরশুঁটি", te: "పచ్చి బఠానీ", ta: "பச்சை பட்டாணி", kn: "ಹಸಿರು ಬಟಾಣಿ", ml: "ഗ്രീൻ പീസ്", or: "ମଟର", as: "মটৰ", ur: "مٹر" },
    cucurbits:   { mr: "दुधी व कारले", gu: "દૂધી અને કારેલા", pa: "ਘੀਆ ਤੇ ਕਰੇਲਾ", bn: "লাউ ও করলা", te: "సొర & కాకర", ta: "சுரை & பாகல்", kn: "ಸೋರೆ & ಹಾಗಲ", ml: "ചുരയ്ക്ക", or: "ଲାଉ ଓ କଲରା", as: "লাউ", ur: "لوکی اور کریلا" },
    melon:       { mr: "कलिंगड व खरबूज", gu: "તરબૂચ", pa: "ਤਰਬੂਜ", bn: "তরমুজ", te: "పుచ్చకాయ", ta: "தர்பூசணி", kn: "ಕಲ್ಲಂಗಡಿ", ml: "തണ്ണീർമത്തൻ", or: "ତରଭୁଜ", as: "তৰমুজ", ur: "تربوز" },
    jeera:       { mr: "जिरे", gu: "જીરું", pa: "ਜ਼ੀਰਾ", bn: "জিরা", te: "జీలకర్ర", ta: "சீரகம்", kn: "ಜೀರಿಗೆ", ml: "ജീരകം", or: "ଜିରା", as: "জিৰা", ur: "زیرہ" },
    coriander:   { mr: "धणे", gu: "ધાણા", pa: "ਧਨੀਆ", bn: "ধনে", te: "ధనియాలు", ta: "மல்லி", kn: "ಕೊತ್ತಂಬರಿ", ml: "മല്ലി", or: "ଧନିଆ", as: "ধনিয়া", ur: "دھنیا" },
    garlic:      { mr: "लसूण", gu: "લસણ", pa: "ਲਸਣ", bn: "রসুন", te: "వెల్లుల్లి", ta: "பூண்டு", kn: "ಬೆಳ್ಳುಳ್ಳಿ", ml: "വെളുത്തുള്ളി", or: "ରସୁଣ", as: "নহৰু", ur: "لہسن" },
    turmeric:    { mr: "हळद", gu: "હળદર", pa: "ਹਲਦੀ", bn: "হলুদ", te: "పసుపు", ta: "மஞ்சள்", kn: "ಅರಿಶಿನ", ml: "മഞ്ഞൾ", or: "ହଳଦୀ", as: "হালধি", ur: "ہلدی" },
    methi:       { mr: "मेथी", gu: "મેથી", pa: "ਮੇਥੀ", bn: "মেথি", te: "మెంతులు", ta: "வெந்தயம்", kn: "ಮೆಂತ್ಯ", ml: "ഉലുവ", or: "ମେଥି", as: "মেথি", ur: "میتھی" },
    isabgol:     { mr: "इसबगोल", gu: "ઈસબગુલ", pa: "ਇਸਬਗੋਲ", bn: "ইসবগুল", te: "ఇసబ్గోల్", ta: "இசப்கோல்", kn: "ಇಸಬ್ಗೋಲ್", ml: "ഇസബ്ഗോൾ", or: "ଇସବଗୋଲ", as: "ইচবগুল", ur: "اسپغول" },
    pomegranate: { mr: "डाळिंब", gu: "દાડમ", pa: "ਅਨਾਰ", bn: "ডালিম", te: "దానిమ్మ", ta: "மாதுளை", kn: "ದಾಳಿಂಬೆ", ml: "മാതളം", or: "ଡାଳିମ୍ବ", as: "ডালিম", ur: "انار" },
    kinnow:      { mr: "संत्रा व लिंबू", gu: "સંતરા", pa: "ਕਿੰਨੂ", bn: "কমলা", te: "బత్తాయి", ta: "ஆரஞ்சு", kn: "ಕಿತ್ತಳೆ", ml: "ഓറഞ്ച്", or: "କମଳା", as: "কমলা", ur: "کنو" },
    mango:       { mr: "आंबा", gu: "કેરી", pa: "ਅੰਬ", bn: "আম", te: "మామిడి", ta: "மாம்பழம்", kn: "ಮಾವು", ml: "മാമ്പഴം", or: "ଆମ୍ବ", as: "আম", ur: "آم" },
    banana:      { mr: "केळी", gu: "કેળા", pa: "ਕੇਲਾ", bn: "কলা", te: "అరటి", ta: "வாழை", kn: "ಬಾಳೆಹಣ್ಣು", ml: "വാഴപ്പഴം", or: "କଦଳୀ", as: "কল", ur: "کیلا" }
  };

  const CAT_NAMES_INDIC = {
    zone:         { mr: "विभागीय प्रमुख", gu: "વિસ્તાર મુજબ", pa: "ਖੇਤਰੀ ਪ੍ਰਮੁੱਖ", bn: "আঞ্চলিক প্রধান", te: "ప్రాంతీయ ప్రధాన", ta: "மண்டல முக்கிய", kn: "ಪ್ರಾದೇಶಿಕ ಪ್ರಮುಖ", ml: "മേഖലാ വിളകൾ", or: "ଆଞ୍ଚଳିକ ପ୍ରମୁଖ", as: "আঞ্চলিক প্ৰধান", ur: "علاقائی فصلیں" },
    all:          { mr: "सर्व (40)", gu: "બધા (40)", pa: "ਸਭ (40)", bn: "সব (40)", te: "అన్నీ (40)", ta: "அனைத்தும் (40)", kn: "ಎಲ್ಲಾ (40)", ml: "എല്ലാം (40)", or: "ସବୁ (40)", as: "সকলো (40)", ur: "تمام (40)" },
    Cereals:      { mr: "तृणधान्ये", gu: "અનાજ", pa: "ਅਨਾਜ", bn: "দানাশস্য", te: "ధాన్యాలు", ta: "தானியங்கள்", kn: "ಏಕದಳ ಧಾನ್ಯ", ml: "ധാന്യങ്ങൾ", or: "ଶସ୍ୟ", as: "খাদ্যশস্য", ur: "اناج" },
    Oilseeds:     { mr: "गळीतधान्ये", gu: "તેલીબિયાં", pa: "ਤੇਲ ਬੀਜ", bn: "তৈলবীজ", te: "నూనెగింజలు", ta: "எண்ணெய் வித்துக்கள்", kn: "ಎಣ್ಣೆಕಾಳು", ml: "എണ്ണക്കുരുക്കൾ", or: "ତୈଳବୀଜ", as: "তৈলবীজ", ur: "تلہن" },
    Pulses:       { mr: "कडधान्ये", gu: "કઠોળ", pa: "ਦਾਲਾਂ", bn: "ডালশস্য", te: "పప్పుధాన్యాలు", ta: "பயறு வகைகள்", kn: "ದ್ವಿದಳ ಧಾನ್ಯ", ml: "പയറുവർഗ്ഗങ്ങൾ", or: "ଡାଲିଜାତୀୟ", as: "মাহজাতীয়", ur: "دالیں" },
    "Cash Crops": { mr: "नगदी पिके", gu: "રોકડિયા પાક", pa: "ਨਕਦੀ ਫ਼ਸਲਾਂ", bn: "অর্থকরী ফসল", te: "వాణిಜ్య పంటలు", ta: "பணப்பயிர்கள்", kn: "ವಾಣಿಜ್ಯ ಬೆಳೆ", ml: "നാണ്യവിളകൾ", or: "ଅର୍ଥକରୀ ଫସଲ", as: "অৰ্থকৰী শস্য", ur: "نقد آور فصلیں" },
    Vegetables:   { mr: "भाजीपाला", gu: "શાકભાજી", pa: "ਸਬਜ਼ੀਆਂ", bn: "শাকসবজি", te: "కూరగాయలు", ta: "காய்கறிகள்", kn: "ತರಕಾರಿಗಳು", ml: "പച്ചക്കറികൾ", or: "ପନିପରିବା", as: "শাক-পাচলি", ur: "سبزیاں" },
    Spices:       { mr: "मसाला पिके", gu: "મસાલા પાક", pa: "ਮਸਾਲੇ", bn: "মশলা", te: "సుగంధ ద్రవ్యాలు", ta: "மசாலாப் பயிர்கள்", kn: "ಸಾಂಬಾರು ಬೆಳೆ", ml: "സുഗന്ധവ്യഞ്ജനങ്ങൾ", or: "ମସଲା", as: "মচলা", ur: "مصالحہ جات" },
    Fruits:       { mr: "फळबाग", gu: "ફળ પાકો", pa: "ਫ਼ਲ", bn: "ফল", te: "పండ్ల తోటలు", ta: "பழப்பயிர்கள்", kn: "ಹಣ್ಣಿನ ಬೆಳೆ", ml: "പഴവർഗ്ഗങ്ങൾ", or: "ଫଳ ଚାଷ", as: "ফল-মূল", ur: "پھل" }
  };

  const NEVER_TRANSLATE_CLOSEST = ".mol-title, .mol-tabs, .mtab, .meta-chip.phi, .mbox b, .bp-var-card > b, .mr-price, .mr-kg, .m-trend, .vs-author-name, .vs-handle-plain, .vs-handle-tag, .fpd-peer-row strong, .fpd-peer-row small, #fpLangSheet, code, kbd";
  const NOISE_MUTATION_CLOSEST  = ".vs-reel-timer, .vs-reel-prog-fill, .vr-prog-fill, #toast, .fp-mini-music, #spNowPlayingBar, #fpLangSheet, #flipRig, #newsFlipRig";
  const INDIC_ZERO_BASES = [0x0966, 0x09E6, 0x0A66, 0x0AE6, 0x0B66, 0x0BE6, 0x0C66, 0x0CE6, 0x0D66];

  let displayLang = "en";
  let transCache = {};
  const inflightMap = {};
  let langSearchQ = "";
  let domTranslateTimer = null;
  let deskSyncTimer = null;
  let guardDepth = 0;
  let translatingBusy = false;
  let translateQueued = false;

  /* Microtask-safe mutation guard: holds true UNTIL queued MutationObserver microtasks drain! */
  function beginMutationGuard() {
    guardDepth++;
  }
  function endMutationGuard() {
    Promise.resolve().then(() => {
      guardDepth = Math.max(0, guardDepth - 1);
    });
  }
  function isGuarded() {
    return guardDepth > 0;
  }

  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function decodeEntities(s) {
    return String(s || "").replace(/&amp;/gi, "&").replace(/&quot;/gi, '"').replace(/&#39;|&#8217;/gi, "'").replace(/&lt;/gi, "<").replace(/&gt;/gi, ">");
  }

  function ic(name, sz) {
    return (window.FP_UI && window.FP_UI.icon) ? window.FP_UI.icon(name, sz || 15) : "";
  }

  function getLangMeta(code) {
    return INDIAN_LANGUAGES.find(l => l.code === code) || INDIAN_LANGUAGES[0];
  }

  function getDict(meta) {
    return Object.assign({}, UI_DICT.en, meta.base === "hi" ? UI_DICT.hi : {}, UI_DICT[meta.code] || {});
  }

  function toAsciiDigits(str) {
    return String(str || "").replace(/[\u0966-\u0D6F]/g, ch => {
      const cp = ch.charCodeAt(0);
      for (let i = 0; i < INDIC_ZERO_BASES.length; i++) {
        const d = cp - INDIC_ZERO_BASES[i];
        if (d >= 0 && d <= 9) return String(d);
      }
      return ch;
    });
  }

  function loadLanguageState() {
    try { transCache = JSON.parse(localStorage.getItem(TRANS_CACHE_KEY) || "{}") || {}; } catch (e) { transCache = {}; }
    try {
      const saved = localStorage.getItem(DISPLAY_LANG_KEY);
      const p12 = JSON.parse(localStorage.getItem("fp_prefs_v12") || "{}");
      if (saved && INDIAN_LANGUAGES.some(l => l.code === saved)) {
        displayLang = saved;
      } else if (p12 && (p12.displayLang || p12.lang) && INDIAN_LANGUAGES.some(l => l.code === (p12.displayLang || p12.lang))) {
        displayLang = p12.displayLang || p12.lang;
        localStorage.setItem(DISPLAY_LANG_KEY, displayLang);
      } else {
        displayLang = "hi";
        localStorage.setItem(DISPLAY_LANG_KEY, "hi");
      }
      const meta = getLangMeta(displayLang);
      const base = meta.base === "hi" ? "hi" : "en";
      if (typeof window.fpSetCoreBaseLang === "function") {
        window.fpSetCoreBaseLang(base);
      } else if (typeof lang !== "undefined" && lang !== base) {
        lang = base;
        if (typeof savePrefs === "function") savePrefs();
      }
      if (window.FPStore) {
        window.FPStore.lang = displayLang;
        window.FPStore.baseLang = base;
      }
    } catch (e) {}
  }

  function saveTransCache() {
    try {
      const keys = Object.keys(transCache);
      if (keys.length > 950) keys.slice(0, 260).forEach(k => delete transCache[k]);
      localStorage.setItem(TRANS_CACHE_KEY, JSON.stringify(transCache));
    } catch (e) {}
  }

  function disambiguateAgronomySource(srcText) {
    return decodeEntities(srcText)
      .replace(/\bMustard\/Gram\/Sunflower\b/g, "Mustard, Chickpea and Sunflower")
      .replace(/\bGRAM\s*•/g, "CHICKPEA •")
      .replace(/(^|[^\d\s]\s+)\bGram\b/g, "$1Chickpea")
      .replace(/\bScout:\s*/gi, "Inspect plant part: ")
      .replace(/\bCrop Window:\s*/gi, "Crop stage: ")
      .replace(/\b(\d+\s*L)\s+Tank(s)?\b/gi, "$1 Spray Pump$2")
      .replace(/\b(\d+\s*×\s*\d+\s*L)\s+tanks\b/gi, "$1 spray pumps")
      .replace(/\bSafe Spray Window\b/gi, "Safe weather for spraying")
      .replace(/\bSpray OK\b/gi, "Safe to spray")
      .replace(/\bFinal Panna\b/gi, "Final Page")
      .replace(/\bPanna\s+(\d+)\b/gi, "Page $1");
  }

  function shieldProperNouns(rawText) {
    const vault = [];
    const put = match => {
      const idx = vault.length + 1;
      vault.push(match);
      return `(99${idx < 10 ? "0" + idx : idx})`;
    };
    let s = disambiguateAgronomySource(rawText);
    s = s.replace(/https?:\/\/\S+|@[a-zA-Z0-9._]{2,24}|#[A-Za-z0-9_\u0900-\u0D7F]+/g, put);
    s = s.replace(/\b\d{2}:\d{2}:\d{2}(?::\d{2})?\b|\b1800[-\s]?\d{3}[-\s]?\d{4}\b/g, put);
    s = s.replace(/\b(?:CIB&RC|IRAC\/FRAC|IRAC|FRAC|W-A-L-E|IPM|ETL|PHI|MSP|APMC|FPO|ICAR|APEDA|NABARD|DPIIT|RKVY-RAFTAAR|KCC|DAP|MOP|SSP|FYM|NPK|EDTA|45S46|RH\s*725|HD\s*\d{4}|Raj\s*\d{4}|Arize\s*\d{4}|Coragen|Amistar\s*Top|Simodis|Exponus|Gracia|Nativo|Confidor|Actara|Ridomil\s*Gold|Bavistin|Saaf|Sixer|Companion|Bioderma|Saaho)\b/g, put);
    return { shielded: s, vault: vault };
  }

  function restoreProperNouns(translatedStr, vault, fallbackOrig) {
    if (!translatedStr) return fallbackOrig;
    let out = String(translatedStr);
    if (!vault.length) return out.trim();
    out = out.replace(/[\(\[（]?\s*[\d\u0966-\u0D6F]{4}\s*[\)\]）]?/g, seg => {
      const asc = toAsciiDigits(seg);
      const m = asc.match(/99(\d{2})/);
      if (!m) return seg;
      const idx = Number(m[1]) - 1;
      return (idx >= 0 && idx < vault.length) ? vault[idx] : seg;
    });
    return out.trim() || fallbackOrig;
  }

  async function translateOneSafe(rawStr, targetGtCode) {
    const clean = decodeEntities(rawStr).trim();
    if (!clean || clean.length < 2 || /^[\d\s/•%+–\-.,:₹°()×↑↓→›]+$/.test(clean)) return clean;

    const cKey = targetGtCode + "::" + clean.slice(0, 180) + "::" + clean.length;
    if (transCache[cKey]) return transCache[cKey];
    if (!navigator.onLine) return clean;
    if (inflightMap[cKey]) return inflightMap[cKey];

    inflightMap[cKey] = (async () => {
      const pack = shieldProperNouns(clean);
      let translated = "";
      try {
        const ctrl = new AbortController();
        const tm = setTimeout(() => ctrl.abort(), 6500);
        const u = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${encodeURIComponent(targetGtCode)}&dt=t&q=${encodeURIComponent(pack.shielded)}`;
        const res = await fetch(u, { signal: ctrl.signal });
        clearTimeout(tm);
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data) && Array.isArray(data[0])) {
            translated = data[0].map(seg => (seg && seg[0]) ? String(seg[0]) : "").join("").trim();
          }
        }
      } catch (e) {}

      if (!translated) {
        try {
          const ctrl2 = new AbortController();
          const tm2 = setTimeout(() => ctrl2.abort(), 5500);
          const r2 = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(pack.shielded.slice(0, 460))}&langpair=${encodeURIComponent("en|" + targetGtCode)}`, { signal: ctrl2.signal });
          clearTimeout(tm2);
          if (r2.ok) {
            const j2 = await r2.json();
            const t2 = (j2 && j2.responseData && j2.responseData.translatedText) ? String(j2.responseData.translatedText).trim() : "";
            if (t2 && !t2.includes("MYMEMORY WARNING")) translated = t2;
          }
        } catch (e) {}
      }

      const finalStr = translated ? restoreProperNouns(translated, pack.vault, clean) : clean;
      if (finalStr && finalStr !== clean) transCache[cKey] = finalStr;
      delete inflightMap[cKey];
      return finalStr;
    })();

    return inflightMap[cKey];
  }

  async function translatePoolSafe(stringsArr, targetGtCode) {
    const out = new Array(stringsArr.length);
    let cursor = 0;
    async function worker() {
      while (cursor < stringsArr.length) {
        const i = cursor++;
        out[i] = await translateOneSafe(stringsArr[i], targetGtCode);
      }
    }
    const workers = [];
    for (let w = 0; w < Math.min(6, stringsArr.length); w++) workers.push(worker());
    await Promise.all(workers);
    saveTransCache();
    return out;
  }

  function setTextIfChanged(el, val) {
    if (el && val && el.textContent !== val) el.textContent = val;
  }

  function isolateLangBtnFromLegacyObservers() {
    const curBtn = document.getElementById("langBtn");
    if (!curBtn) return;
    const freshBtn = curBtn.cloneNode(true);
    freshBtn.removeAttribute("onclick");
    freshBtn.addEventListener("click", ev => {
      if (ev && ev.shiftKey) selectIndianLanguage(displayLang === "en" ? "hi" : "en");
      else openLanguageStudioSheet();
    });
    curBtn.replaceWith(freshBtn);
  }

  /* ---------------- Instant 0ms Dictionary Pass Across All 3 Verticals ---------------- */
  function applyInstantGlossaryPass(meta) {
    const dict = getDict(meta);
    beginMutationGuard();
    try {
      const btn = document.getElementById("langBtn");
      const expectedBtnLbl = meta.code === "en" ? "EN" : meta.native.split(" ")[0].slice(0, 6);
      if (btn && (btn.getAttribute("data-cur-lang") !== meta.code || btn.querySelector("span")?.textContent !== expectedBtnLbl)) {
        btn.setAttribute("data-cur-lang", meta.code);
        btn.innerHTML = `${ic("globe", 12)} <span>${esc(expectedBtnLbl)}</span>`;
        btn.title = `Language: ${meta.en}`;
      }

      setTextIfChanged(document.getElementById("appTitle"), dict.title);
      setTextIfChanged(document.getElementById("fpLblCropTab"), dict.crop);
      setTextIfChanged(document.getElementById("fpLblNewsTab"), dict.news);
      setTextIfChanged(document.getElementById("fpLblVadTab"), dict.comm);
      setTextIfChanged(document.getElementById("vsFabLbl"), dict.post);
      setTextIfChanged(document.getElementById("uqdSavedTitle"), dict.sDeck);
      setTextIfChanged(document.getElementById("uqdQrLbl"), dict.msgs);
      setTextIfChanged(document.getElementById("uqdSunLbl"), dict.contrast);

      const filterMap = { all: dict.feed, videos: dict.reels, peers: dict.peers, inbox: dict.msgs, pinned: dict.saved };
      Object.keys(filterMap).forEach(fid => {
        document.querySelectorAll(`#vadTopicRail [data-vf="${fid}"] span:nth-of-type(1)`).forEach(sp => setTextIfChanged(sp, filterMap[fid]));
      });
      setTextIfChanged(document.querySelector("#vsQuickPostCta span"), dict.post);

      /* Sync Community Composer, Filter Chips & Card Action Chrome for ALL 23 Languages (including EN & HI!) */
      const compTrig = document.getElementById("vsQuickTextTrigger");
      if (compTrig && dict.compPrompt) setTextIfChanged(compTrig, dict.compPrompt);
      const askQuickBtn = document.getElementById("vsQuickAskBtn");
      if (askQuickBtn && !askQuickBtn.querySelector("svg")) {
        setTextIfChanged(askQuickBtn, meta.base === "hi" ? "सवाल" : "Ask");
      }
      document.querySelectorAll("#vadSambadStage .vs-sf-chip[data-vs-sf]").forEach(chip => {
        const sf = chip.getAttribute("data-vs-sf");
        if (sf === "all") setTextIfChanged(chip, dict.allPosts);
        else if (sf === "qa") setTextIfChanged(chip, meta.code === "en" ? "Q&A" : dict.qa.replace(/^❓\s*/, ""));
        else if (sf === "polls") setTextIfChanged(chip, dict.polls);
        else if (sf === "music") setTextIfChanged(chip, dict.music);
        else if (sf === "following") setTextIfChanged(chip, dict.following);
        else if (sf === "mine") {
          const cntM = chip.textContent.match(/\(\d+\)/);
          const myLbl = meta.base === "hi" ? "मेरी पोस्ट" : "My Posts";
          setTextIfChanged(chip, `${myLbl}${cntM ? " " + cntM[0] : ""}`);
        } else if (sf === "mycrop" && typeof CROPS !== "undefined" && typeof cropId !== "undefined") {
          const crObj = CROPS.find(x => x.id === cropId);
          if (crObj) {
            const cName = (meta.code !== "en" && meta.code !== "hi" && CROP_NAMES_INDIC[cropId]?.[meta.code])
              ? CROP_NAMES_INDIC[cropId][meta.code]
              : (meta.base === "hi" ? crObj.name.hi : crObj.name.en);
            setTextIfChanged(chip, `${crObj.icon} ${cName}`);
          }
        }
      });
      const folChip = document.querySelector('#vadSambadStage [data-v565-chip="following"]');
      if (folChip) setTextIfChanged(folChip, meta.code === "en" ? "🤝 Following" : `🤝 ${dict.following}`);
      const nearChip = document.querySelector('#vadSambadStage [data-v565-chip="nearby"], #vadSambadStage [data-vs-sf="nearby"]');
      if (nearChip && typeof DISTRICTS !== "undefined") {
        const dVal = document.getElementById("dist")?.value || "";
        const dObj = DISTRICTS.find(d => d.en === dVal) || DISTRICTS[0];
        if (dObj) setTextIfChanged(nearChip, `📍 ${meta.base === "hi" ? (dObj.hi || dObj.en) : dObj.en}`);
      }
      document.querySelectorAll("#vadSambadStage .vs-follow-clean:not(.following)").forEach(fb => setTextIfChanged(fb, dict.follow));
      document.querySelectorAll("#vadSambadStage .vs-read-more").forEach(rb => setTextIfChanged(rb, dict.readMore));
      document.querySelectorAll("#vadSambadStage .vs-sbtn.discuss span").forEach(sp => {
        if (!/^\d/.test(sp.textContent.trim())) setTextIfChanged(sp, dict.reply);
      });
      document.querySelectorAll("#vadSambadStage .vs-sbtn.trans span").forEach(sp => {
        const tBtn = sp.closest(".vs-sbtn.trans");
        setTextIfChanged(sp, tBtn?.classList.contains("on") ? dict.orig : dict.tr);
      });

      /* Clean any raw &amp; entities in 60w News titles */
      document.querySelectorAll("#newsSlidesHost .nheadline, #newsSlidesHost .nsummary").forEach(el => {
        if (/&amp;|&quot;|&#39;/i.test(el.textContent)) setTextIfChanged(el, decodeEntities(el.textContent));
      });

      if (typeof window._fpSyncPivotUINow === "function") window._fpSyncPivotUINow();

      if (meta.code !== "en" && meta.code !== "hi") {
        const sumEl = document.getElementById("setupSummary");
        if (sumEl) {
          setTextIfChanged(sumEl, sumEl.textContent.replace(/\bAcre\b/g, dict.acre).replace(/\bBigha\b/g, dict.bigha).replace(/\bHectare\b/g, dict.hectare));
        }

        /* 40 Crop Pills, Category Pill, Mandi Ticker & Community Crop Chips */
        document.querySelectorAll("#cropBar .cpill[data-cid]").forEach(pill => {
          const cid = pill.getAttribute("data-cid");
          const sp = pill.querySelector("span:last-child");
          const cname = CROP_NAMES_INDIC[cid]?.[meta.code];
          if (sp && cname) { setTextIfChanged(sp, cname); sp.setAttribute("data-fp-tlang", meta.code); sp.setAttribute("data-fp-tval", cname); }
        });

        document.querySelectorAll("#vadSambadStage .vs-inline-crop[data-jump-crop]").forEach(tag => {
          const cid = tag.getAttribute("data-jump-crop");
          const cname = CROP_NAMES_INDIC[cid]?.[meta.code];
          const crObj = (typeof CROPS !== "undefined" && CROPS.find(x => x.id === cid)) || null;
          if (cname && crObj) {
            const val = `${crObj.icon} ${cname} ↗`;
            setTextIfChanged(tag, val); tag.setAttribute("data-fp-tlang", meta.code); tag.setAttribute("data-fp-tval", val);
          }
        });

        /* 60w News Topic Rail Instant 0ms Dictionary */
        document.querySelectorAll("#newsTopicRail .ntopic-pill[data-topic]").forEach(pill => {
          const tid = pill.getAttribute("data-topic");
          const sp = pill.querySelector("span:last-child");
          if (!sp) return;
          if (tid === "saved") {
            const cntM = sp.textContent.match(/\(\d+\)/);
            const val = `${dict.saved}${cntM ? " " + cntM[0] : ""}`;
            setTextIfChanged(sp, val); sp.setAttribute("data-fp-tlang", meta.code); sp.setAttribute("data-fp-tval", val);
          } else if (NEWS_TOPICS_INDIC[tid]?.[meta.code]) {
            const val = NEWS_TOPICS_INDIC[tid][meta.code];
            setTextIfChanged(sp, val); sp.setAttribute("data-fp-tlang", meta.code); sp.setAttribute("data-fp-tval", val);
          }
        });
        const nSyncLbl = document.querySelector("#newsInlineSyncBtn .nsync-lbl");
        if (nSyncLbl && dict.refresh) {
          setTextIfChanged(nSyncLbl, dict.refresh);
          nSyncLbl.setAttribute("data-fp-tlang", meta.code);
          nSyncLbl.setAttribute("data-fp-tval", dict.refresh);
        }

        /* Community Sub-Filter Strip, Composer Prompt & Role Badges */
        const compTrig = document.getElementById("vsQuickTextTrigger");
        if (compTrig && dict.compPrompt) {
          setTextIfChanged(compTrig, dict.compPrompt);
          compTrig.setAttribute("data-fp-tlang", meta.code);
          compTrig.setAttribute("data-fp-tval", dict.compPrompt);
        }

        document.querySelectorAll("#vadSambadStage .vs-sf-chip[data-vs-sf]").forEach(chip => {
          const sf = chip.getAttribute("data-vs-sf");
          let rep = "";
          if (sf === "all") rep = dict.allPosts;
          else if (sf === "qa") rep = dict.qa;
          else if (sf === "polls") rep = dict.polls;
          else if (sf === "music") rep = dict.music;
          else if (sf === "mycrop" && typeof cropId !== "undefined" && CROP_NAMES_INDIC[cropId]?.[meta.code]) {
            const crObj = (typeof CROPS !== "undefined" && CROPS.find(x => x.id === cropId)) || null;
            if (crObj) rep = `${crObj.icon} ${CROP_NAMES_INDIC[cropId][meta.code]}`;
          }
          if (rep) { setTextIfChanged(chip, rep); chip.setAttribute("data-fp-tlang", meta.code); chip.setAttribute("data-fp-tval", rep); }
        });

        document.querySelectorAll("#vadSambadStage .vs-role-subtle").forEach(rl => {
          const orig = rl.getAttribute("data-fp-orig") || rl.textContent.trim();
          if (!rl.getAttribute("data-fp-orig")) rl.setAttribute("data-fp-orig", orig);
          const rep = ROLES_INDIC[orig]?.[meta.code];
          if (rep) { setTextIfChanged(rl, rep); rl.setAttribute("data-fp-tlang", meta.code); rl.setAttribute("data-fp-tval", rep); }
        });

        if (typeof cropCategory !== "undefined") {
          const catSp = document.querySelector("#cropBar .cat-pill span");
          const cLbl = CAT_NAMES_INDIC[cropCategory]?.[meta.code];
          if (catSp && cLbl) { setTextIfChanged(catSp, cLbl + " ▾"); catSp.setAttribute("data-fp-tlang", meta.code); catSp.setAttribute("data-fp-tval", cLbl + " ▾"); }
        }

        const tickerB = document.querySelector("#mandiTickerTxt b");
        if (tickerB && typeof cropId !== "undefined" && CROP_NAMES_INDIC[cropId]?.[meta.code]) {
          const crObj = (typeof CROPS !== "undefined" && CROPS.find(x => x.id === cropId)) || null;
          if (crObj) setTextIfChanged(tickerB, tickerB.textContent.replace(crObj.name.en, CROP_NAMES_INDIC[cropId][meta.code]).replace(crObj.name.hi, CROP_NAMES_INDIC[cropId][meta.code]));
        }

        /* Crop Guide Section Headings, Dose-Box Headers & Dock Buttons */
        document.querySelectorAll("#stageWrap .insight-txt > b").forEach(b => {
          const orig = b.getAttribute("data-fp-orig") || b.textContent.trim();
          if (!b.getAttribute("data-fp-orig")) b.setAttribute("data-fp-orig", orig);
          let rep = "";
          if (/Symptom|पहचान/i.test(orig)) rep = dict.symLbl;
          else if (/First-Line IPM|प्रथम बचाव/i.test(orig)) rep = dict.ipmLbl;
          else if (/Look-Alike|भ्रम/i.test(orig)) rep = dict.lookLbl;
          if (rep) { setTextIfChanged(b, rep); b.setAttribute("data-fp-tlang", meta.code); b.setAttribute("data-fp-tval", rep); }
        });

        document.querySelectorAll("#stageWrap .mbox small").forEach(sm => {
          const orig = sm.getAttribute("data-fp-orig") || sm.textContent.trim();
          if (!sm.getAttribute("data-fp-orig")) sm.setAttribute("data-fp-orig", orig);
          let rep = "";
          const mL = orig.match(/^(\d+L)\s+(Tank|टंकी)$/i);
          if (mL) rep = `${mL[1]} ${dict.tankLbl}`;
          else if (/^(Total Dose|कुल मात्रा)$/i.test(orig)) rep = dict.doseLbl;
          else if (/^(Water|पानी टंकी)$/i.test(orig)) rep = dict.waterLbl;
          if (rep) { setTextIfChanged(sm, rep); sm.setAttribute("data-fp-tlang", meta.code); sm.setAttribute("data-fp-tval", rep); }
        });

        document.querySelectorAll("#stageWrap .brands-inline > span").forEach(sp => {
          setTextIfChanged(sp, dict.brandsLbl); sp.setAttribute("data-fp-tlang", meta.code); sp.setAttribute("data-fp-tval", dict.brandsLbl);
        });

        document.querySelectorAll("#stageWrap footer.cdock .dbtn").forEach(b => {
          const sp = b.querySelector("span");
          if (!sp) return;
          const orig = sp.getAttribute("data-fp-orig") || sp.textContent.trim();
          if (!sp.getAttribute("data-fp-orig")) sp.setAttribute("data-fp-orig", orig);
          let rep = "";
          if (/^(Guide|पूरी गाइड)$/i.test(orig)) rep = dict.guide;
          else if (/^(Save|सेव)$/i.test(orig)) rep = dict.save;
          else if (/^(Saved|सेव है)$/i.test(orig)) rep = dict.savedOn;
          else if (/^(Share|शेयर)$/i.test(orig)) rep = dict.share;
          else if (/^(Next|पलटें)$/i.test(orig)) rep = dict.next;
          else if (/^(First|Top|शुरू)$/i.test(orig)) rep = dict.first;
          if (rep) { setTextIfChanged(sp, rep); sp.setAttribute("data-fp-tlang", meta.code); sp.setAttribute("data-fp-tval", rep); }
        });

        /* 60w News Listen/Stop, Impact & Dock Buttons */
        document.querySelectorAll("#newsSlidesHost .nv-lbl").forEach(sp => {
          const on = sp.closest(".nvoice-btn")?.classList.contains("on");
          setTextIfChanged(sp, on ? dict.stop : dict.listen);
        });
        document.querySelectorAll("#newsSlidesHost .ntake-content > b").forEach(b => setTextIfChanged(b, dict.impact));
        document.querySelectorAll("#newsSlidesHost footer.ndock .dbtn").forEach(nb => {
          if (nb.hasAttribute("data-save")) setTextIfChanged(nb, "🔖 " + (nb.classList.contains("bm-on") ? dict.savedOn : dict.save));
          else if (nb.hasAttribute("data-share")) setTextIfChanged(nb, "📤 " + dict.share);
          else if (nb.hasAttribute("data-flip-next")) setTextIfChanged(nb, /↑/.test(nb.textContent) ? (dict.first + " ↑") : (dict.next + " ↓"));
          else if (nb.tagName === "A") setTextIfChanged(nb, "🔗 " + dict.source);
        });

        /* Community Follow, Read More, Reply & Translate Buttons */
        document.querySelectorAll("#vadSambadStage .vs-follow-clean").forEach(fb => setTextIfChanged(fb, dict.follow));
        document.querySelectorAll("#vadSambadStage .vs-read-more").forEach(rb => setTextIfChanged(rb, dict.readMore));
        document.querySelectorAll("#vadSambadStage .vs-sbtn.discuss span").forEach(sp => {
          if (!/^\d/.test(sp.textContent.trim())) setTextIfChanged(sp, dict.reply);
        });
        document.querySelectorAll("#vadSambadStage .vs-sbtn.trans span").forEach(sp => {
          const btn = sp.closest(".vs-sbtn.trans");
          setTextIfChanged(sp, btn?.classList.contains("on") ? dict.orig : dict.tr);
        });
      }
    } finally {
      endMutationGuard();
    }
  }

  /* ---------------- Non-Cancelling Single-Flight Full-Content Sweep ---------------- */
  function queueLeafElements(selectorList, meta, jobs) {
    selectorList.forEach(sel => {
      document.querySelectorAll(sel).forEach(el => {
        if (el.closest(NEVER_TRANSLATE_CLOSEST)) return;
        if (el.children.length > 0) return;
        const curTxt = decodeEntities(el.textContent || "").trim();
        if (!curTxt || curTxt.length < 2) return;
        if (el.getAttribute("data-fp-tlang") === meta.code && el.getAttribute("data-fp-tval") === curTxt) return;
        beginMutationGuard();
        const baseSrc = (el.getAttribute("data-fp-tval") === curTxt && el.getAttribute("data-fp-orig")) ? el.getAttribute("data-fp-orig") : curTxt;
        el.setAttribute("data-fp-orig", baseSrc);
        endMutationGuard();
        jobs.push({ kind: "el", el, src: baseSrc });
      });
    });
  }

  function queueCropScope(scopeSel, meta, jobs) {
    queueLeafElements([
      `${scopeSel} .hbadge`, `${scopeSel} .organ-target-pill span:last-child`, `${scopeSel} .organ-stage-line`, `${scopeSel} .organ-scout-hint`,
      `${scopeSel} .bp-hero-titles h3`, `${scopeSel} .bp-hero-titles p`, `${scopeSel} .bp-kpi small`, `${scopeSel} .bp-kpi b`,
      `${scopeSel} .rules-hero-title`, `${scopeSel} .rules-hero-sub`, `${scopeSel} .wale-lbl`,
      `${scopeSel} .meta-eyebrow`, `${scopeSel} .meta-chip:not(.phi)`, `${scopeSel} h2.headline`,
      `${scopeSel} .bp-var-hdr small`, `${scopeSel} .fert-hdr span`, `${scopeSel} .fert-name small`, `${scopeSel} .fert-val`,
      `${scopeSel} .mbox small`, `${scopeSel} .mbox i`, `${scopeSel} .bp-box small`, `${scopeSel} .bp-box b`
    ], meta, jobs);

    document.querySelectorAll(`${scopeSel} .insight-txt, ${scopeSel} .fert-name`).forEach(box => {
      if (box.classList.contains("insight-txt")) {
        const bTag = box.querySelector("b");
        if (bTag && !/Symptom|First-Line|Look-Alike|पहचान|प्रथम|भ्रम/i.test(bTag.getAttribute("data-fp-orig") || bTag.textContent)) {
          const bCur = bTag.textContent.trim();
          if (!(bTag.getAttribute("data-fp-tlang") === meta.code && bTag.getAttribute("data-fp-tval") === bCur)) {
            beginMutationGuard();
            const bSrc = (bTag.getAttribute("data-fp-tval") === bCur && bTag.getAttribute("data-fp-orig")) ? bTag.getAttribute("data-fp-orig") : bCur;
            bTag.setAttribute("data-fp-orig", bSrc);
            endMutationGuard();
            jobs.push({ kind: "el", el: bTag, src: bSrc });
          }
        }
      }
      Array.from(box.childNodes).forEach(nd => {
        if (nd.nodeType === 3 && nd.nodeValue && nd.nodeValue.trim().length >= 3) {
          const curVal = nd.nodeValue.trim();
          if (nd._fpTlang === meta.code && nd._fpTval === curVal) return;
          const origVal = (nd._fpTval === curVal && nd._fpOrig) ? nd._fpOrig : curVal;
          nd._fpOrig = origVal;
          jobs.push({ kind: "textNode", textNode: nd, parentEl: box, src: origVal });
        }
      });
    });
  }

  async function translateFullAvailableContent() {
    if (translatingBusy) {
      translateQueued = true;
      return;
    }
    const reqLang = displayLang;
    const meta = getLangMeta(reqLang);
    applyInstantGlossaryPass(meta);
    syncDesktopSidebars();

    if (meta.code === "en" || meta.code === "hi" || !navigator.onLine) return;

    translatingBusy = true;
    translateQueued = false;
    let hasMoreBatches = false;

    try {
      const dict = getDict(meta);
      const jobs = [];
      const curVert = document.body.getAttribute("data-vertical") || "crop";

      /* 1. Prioritize the Active Vertical on Screen FIRST */
      if (curVert === "crop") {
        queueCropScope("#stageWrap .slide.active", meta, jobs);
      }

      const activeNewsSlide = document.querySelector("#newsSlidesHost .slide.active");
      const newsScopeSels = ["#newsSlidesHost .slide.active"];
      if (activeNewsSlide) {
        const nIdx = Number(activeNewsSlide.getAttribute("data-nidx") || 0);
        const allNews = document.querySelectorAll("#newsSlidesHost .slide").length || 1;
        newsScopeSels.push(`#newsSlidesHost .slide[data-nidx="${(nIdx + 1) % allNews}"]`);
        newsScopeSels.push(`#newsSlidesHost .slide[data-nidx="${(nIdx + 2) % allNews}"]`);
      }
      if (curVert === "news") {
        queueLeafElements(["#newsTopicRail .ntopic-pill span:last-child", "#newsInlineSyncBtn .nsync-lbl"], meta, jobs);
        newsScopeSels.forEach(ns => {
          queueLeafElements([`${ns} .nheadline`, `${ns} .nsummary`, `${ns} .ntopic-tag`, `${ns} .ntime-badge`, `${ns} .nword-txt`, `${ns} .ntake-txt`], meta, jobs);
        });
      }

      if (curVert === "vad") {
        queueLeafElements([
          "#vsPulseNewsBtn .vs-pw-txt", "#vsPulseWxBtn .vs-pt-main", "#vadSambadStage .vs-slim-trigger", "#vadSambadStage .vs-role-subtle", "#vadSambadStage .vs-role-chip",
          "#vadSambadStage .vs-poll-q", "#vadSambadStage .vs-poll-otxt", "#vadSambadStage .vs-poll-foot",
          "#vadSambadStage .vs-or-txt > span:last-child", "#vadSambadStage .vs-ps-rchip", "#vadSambadStage .vs-mpc-btn span",
          "#vadSambadStage .dm-pop-cta", "#vadSambadStage .vr-caption", "#vadSambadStage #vrGlobalSoundPill span", "#vadSambadStage #vrCreateReelBtn span"
        ], meta, jobs);

        document.querySelectorAll("#vadSambadStage .vs-text").forEach(pEl => {
          if (pEl.getAttribute("data-user-show-orig") === "1") return;
          const curTxt = (pEl.textContent || "").trim();
          if (!curTxt || curTxt.length < 4) return;
          if (pEl.getAttribute("data-fp-tlang") === meta.code && pEl.getAttribute("data-fp-tval") === curTxt) return;
          beginMutationGuard();
          const origTxt = (pEl.getAttribute("data-fp-tval") === curTxt && pEl.getAttribute("data-fp-orig")) ? pEl.getAttribute("data-fp-orig") : curTxt;
          pEl.setAttribute("data-fp-orig", origTxt);
          endMutationGuard();
          jobs.push({ kind: "post", el: pEl, src: origTxt });
        });
      }

      /* 2. Global Weather Strip, Open Modals & Background Pre-Warm */
      queueLeafElements([
        "#wxStripTxt", "#fpdWxQuote", "#fpdNewsWire .fpd-wire-item div",
        "#catDropdown.open .cat-dd-item span:first-child",
        "#vsEngageSheet.open .vs-pop-emo small", "#vsEngageSheet.open .vs-qreply-chip", "#vsEngageSheet.open .vs-pop-send-btn span",
        "#vsDmSheet.open .vs-qreply-chip", "#vsDmSheet.open #dmSendBtn",
        ".sheet-backdrop.open .sheet-hdr h3",
        "#mandiSheet.open #mandiYardLbl", "#mandiSheet.open #mandiEstSub", "#mandiSheet.open .mr-name span:first-child", "#mandiSheet.open .mr-sub", "#mandiSheet.open .mr-msp-tag",
        "#weatherSheet.open #wxCondSub", "#weatherSheet.open #wxSprayBadge", "#weatherSheet.open #wxSprayReason", "#weatherSheet.open .wx-kpi small", "#weatherSheet.open #lblRainChartTitle", "#weatherSheet.open #wxRainAdvice",
        "#geoSheet.open #geoSheetHeadline", "#geoSheet.open #geoSheetSub", "#geoSheet.open #geoIntelTitle", "#geoSheet.open #geoIntelWatch"
      ], meta, jobs);

      if (curVert === "crop" && jobs.length < 22) queueCropScope("#stageWrap .slide:not(.active)", meta, jobs);
      if (curVert !== "news" && jobs.length < 20) {
        newsScopeSels.slice(0, 1).forEach(ns => queueLeafElements([`${ns} .nheadline`, `${ns} .nsummary`, `${ns} .ntake-txt`], meta, jobs));
      }

      if (!jobs.length) return;

      const batchSize = 28;
      hasMoreBatches = jobs.length > batchSize;
      const cappedJobs = jobs.slice(0, batchSize);
      const translatedArr = await translatePoolSafe(cappedJobs.map(j => j.src), meta.gt);

      /* Abort ONLY if user explicitly switched to a different language during fetch */
      if (displayLang !== reqLang) return;

      beginMutationGuard();
      try {
        cappedJobs.forEach((job, i) => {
          const tr = translatedArr[i];
          if (!tr || tr === job.src) return;
          if (job.kind === "textNode" && job.textNode.parentNode) {
            job.textNode.nodeValue = " " + tr + " ";
            job.textNode._fpTlang = meta.code;
            job.textNode._fpTval = tr.trim();
            if (meta.rtl) job.parentEl.setAttribute("dir", "rtl");
            else job.parentEl.removeAttribute("dir");
          } else if (job.kind === "post" && job.el.isConnected) {
            job.el.innerHTML = esc(tr)
              .replace(/@([a-z0-9._]{3,20})/gi, '<span class="vs-handle-tag" data-mention-handle="$1">@$1</span>')
              .replace(/(#[A-Za-z0-9_\u0900-\u0D7F]+)/g, '<span class="vs-hash">$1</span>');
            const afterTxt = (job.el.textContent || "").trim();
            job.el.setAttribute("data-fp-tlang", meta.code);
            job.el.setAttribute("data-fp-tval", afterTxt);
            if (meta.rtl) job.el.setAttribute("dir", "rtl");
            else job.el.removeAttribute("dir");

            const wrap = job.el.parentElement;
            if (wrap && !wrap.querySelector(".vs-auto-tr-note")) {
              const note = document.createElement("div");
              note.className = "vs-tr-badge vs-auto-tr-note";
              note.innerHTML = `🌐 <span>${esc(meta.native)}</span> • <button type="button" class="vs-tr-undo">${esc(dict.orig)}</button>`;
              note.querySelector("button")?.addEventListener("click", e => {
                e.stopPropagation();
                const showingOrig = job.el.getAttribute("data-user-show-orig") === "1";
                beginMutationGuard();
                if (!showingOrig) {
                  job.el.setAttribute("data-user-show-orig", "1");
                  job.el.textContent = job.el.getAttribute("data-fp-orig") || "";
                  job.el.removeAttribute("dir");
                  note.querySelector("button").textContent = dict.tr;
                } else {
                  job.el.removeAttribute("data-user-show-orig");
                  note.remove();
                  scheduleViewportTranslation(20);
                }
                endMutationGuard();
              });
              wrap.appendChild(note);
            }
          } else if (job.el && job.el.isConnected) {
            job.el.textContent = tr;
            job.el.setAttribute("data-fp-tlang", meta.code);
            job.el.setAttribute("data-fp-tval", tr);
            if (meta.rtl) job.el.setAttribute("dir", "rtl");
            else job.el.removeAttribute("dir");
          }
        });
      } finally {
        endMutationGuard();
      }
    } finally {
      translatingBusy = false;
      if (displayLang === reqLang && (hasMoreBatches || translateQueued)) {
        translateQueued = false;
        scheduleViewportTranslation(65);
      }
    }
  }

  function scheduleViewportTranslation(delayMs) {
    if (translatingBusy) {
      translateQueued = true;
      return;
    }
    clearTimeout(domTranslateTimer);
    domTranslateTimer = setTimeout(translateFullAvailableContent, typeof delayMs === "number" ? delayMs : 55);
  }

  function restoreOriginalDomNodes() {
    beginMutationGuard();
    try {
      document.querySelectorAll(".vs-auto-tr-note").forEach(n => n.remove());
      document.querySelectorAll("[data-fp-orig]").forEach(el => {
        const orig = el.getAttribute("data-fp-orig");
        if (orig != null && !el.matches("#mandiTickerTxt")) el.textContent = orig;
        el.removeAttribute("data-fp-tlang");
        el.removeAttribute("data-fp-tval");
        el.removeAttribute("data-user-show-orig");
        el.removeAttribute("dir");
      });
      document.querySelectorAll("#stageWrap .insight-txt, #stageWrap .fert-name").forEach(box => {
        box.removeAttribute("dir");
        Array.from(box.childNodes).forEach(nd => {
          if (nd.nodeType === 3 && nd._fpOrig) {
            nd.nodeValue = " " + nd._fpOrig + " ";
            nd._fpTlang = "";
            nd._fpTval = "";
          }
        });
      });
    } finally {
      endMutationGuard();
    }
  }

  function selectIndianLanguage(langCode) {
    const meta = getLangMeta(langCode);
    displayLang = meta.code;
    translatingBusy = false;
    translateQueued = false;
    const desiredBase = meta.base === "hi" ? "hi" : "en";

    try {
      localStorage.setItem(DISPLAY_LANG_KEY, displayLang);
      const p12 = JSON.parse(localStorage.getItem("fp_prefs_v12") || "{}");
      p12.lang = desiredBase;
      p12.displayLang = displayLang;
      localStorage.setItem("fp_prefs_v12", JSON.stringify(p12));
    } catch (e) {}

    restoreOriginalDomNodes();

    try {
      if (typeof window.fpSetCoreBaseLang === "function") {
        window.fpSetCoreBaseLang(desiredBase);
      } else if (typeof lang !== "undefined" && lang !== desiredBase && typeof window.origToggleLangV30 === "function") {
        window.origToggleLangV30();
      } else if (typeof renderAll === "function") {
        renderAll();
      }
      /* Always refresh 60w News & Community when active so all 3 verticals switch together! */
      if (window.fpLiveNews && (document.getElementById("fpTabNewsBtn")?.classList.contains("on") || document.body.getAttribute("data-vertical") === "news")) {
        window.fpLiveNews.open();
      }
      if (window.fpVadSambad && (document.getElementById("fpTabVadBtn")?.classList.contains("on") || document.body.getAttribute("data-vertical") === "vad")) {
        window.fpVadSambad.openFilter(window.fpVadSambad.getActiveFilter ? window.fpVadSambad.getActiveFilter() : "all");
      }
    } catch (e) {}

    document.getElementById("fpLangSheet")?.classList.remove("open");
    renderLangPickerGrid();
    applyInstantGlossaryPass(meta);
    if (typeof window._fpSyncPivotUINow === "function") window._fpSyncPivotUINow();
    syncDesktopSidebars();
    if (window.FPStore) window.FPStore.publish("lang", { lang: displayLang, baseLang: desiredBase });
    scheduleViewportTranslation(20);

    if (typeof showToast === "function") showToast(`🌐 ${meta.native} (${meta.en})`);
  }

  function renderLangPickerGrid() {
    const grid = document.getElementById("fpLangGridHost");
    if (!grid) return;
    const q = langSearchQ.trim().toLowerCase();
    const list = INDIAN_LANGUAGES.filter(l => (!l.primary || q) && (!q || `${l.native} ${l.en} ${l.region} ${l.code}`.toLowerCase().includes(q)));

    document.getElementById("fpLangDefEn")?.classList.toggle("on", displayLang === "en");
    document.getElementById("fpLangDefHi")?.classList.toggle("on", displayLang === "hi");

    grid.innerHTML = list.map(l => `
      <button type="button" class="fp-lcard ${displayLang === l.code ? "on" : ""}" data-pick-iloc="${esc(l.code)}">
        <div class="fp-lc-top"><strong>${esc(l.native)}</strong>${displayLang === l.code ? '<span class="fp-lc-chk">✓</span>' : ""}</div>
        <div class="fp-lc-sub">${esc(l.en)}</div>
        <div class="fp-lc-reg">${esc(l.region)}</div>
      </button>
    `).join("") || `<div style="grid-column:1/-1;padding:18px;text-align:center;color:#64748b;font-size:.8rem">No matching language found.</div>`;

    grid.querySelectorAll("[data-pick-iloc]").forEach(btn => btn.addEventListener("click", () => selectIndianLanguage(btn.getAttribute("data-pick-iloc"))));
  }

  function openLanguageStudioSheet() {
    langSearchQ = "";
    const inp = document.getElementById("fpLangSearchInp");
    if (inp) inp.value = "";
    renderLangPickerGrid();
    document.getElementById("fpLangSheet")?.classList.add("open");
  }

  function mountLanguageAndDesktopDOM() {
    isolateLangBtnFromLegacyObservers();
    /* Re-isolate after 240ms so late 90ms/120ms startup observers on #langBtn are also detached */
    setTimeout(() => {
      isolateLangBtnFromLegacyObservers();
      applyInstantGlossaryPass(getLangMeta(displayLang));
      scheduleViewportTranslation(20);
    }, 240);

    if (typeof window.toggleLang === "function" && !window.origToggleLangV30) {
      window.origToggleLangV30 = window.toggleLang;
      window.toggleLang = function(ev) {
        if (ev && ev.shiftKey) selectIndianLanguage(displayLang === "en" ? "hi" : "en");
        else openLanguageStudioSheet();
      };
    }

    /* Re-sync language immediately whenever user taps any of the 3 main vertical tabs */
    ["fpTabCropBtn", "fpTabNewsBtn", "fpTabVadBtn"].forEach(tid => {
      document.getElementById(tid)?.addEventListener("click", () => {
        setTimeout(() => {
          applyInstantGlossaryPass(getLangMeta(displayLang));
          scheduleViewportTranslation(20);
        }, 30);
      });
    });

    if (!document.getElementById("fpLangSheet")) {
      const modalHost = document.createElement("div");
      modalHost.style.display = "contents";
      modalHost.innerHTML = `
        <div class="sheet-backdrop vs-pop-backdrop" id="fpLangSheet" onclick="if(event.target===this)this.classList.remove('open')">
          <div class="sheet vs-pop-box fp-lang-modal">
            <div class="vs-pop-hdr">
              <div>
                <h3 style="font-size:.94rem;font-weight:900;color:#fff">🌐 Choose Language • भाषा चुनें</h3>
                <div style="font-size:.69rem;color:#bfdbfe;margin-top:2px">Default: English &amp; हिन्दी • Full 3-Vertical Sync Across 22 Indian Languages</div>
              </div>
              <button type="button" class="vs-pop-close" onclick="document.getElementById('fpLangSheet').classList.remove('open')">✕</button>
            </div>
            <div style="padding:10px 12px 0">
              <div style="font-size:.66rem;font-weight:850;color:#64748b;text-transform:uppercase;letter-spacing:.4px;margin-bottom:6px">Primary Defaults (Instant Switch)</div>
              <div class="fp-lang-defaults">
                <button type="button" class="fp-ldef-btn" id="fpLangDefEn"><div><strong>English</strong><small>Global Default</small></div><span>EN</span></button>
                <button type="button" class="fp-ldef-btn" id="fpLangDefHi"><div><strong>हिन्दी</strong><small>भारतीय डिफ़ॉल्ट</small></div><span>हिं</span></button>
              </div>
              <div class="vs-ps-inp-wrap" style="margin:10px 0 8px">
                <span>🔍</span>
                <input type="search" id="fpLangSearchInp" placeholder="Search Marathi, Punjabi, Tamil, Telugu, Bengali, Gujarati, Urdu...">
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
      document.getElementById("fpLangSearchInp")?.addEventListener("input", e => { langSearchQ = e.target.value || ""; renderLangPickerGrid(); });
    }

    const appEl = document.querySelector(".app");
    if (!appEl) return;
    let ws = document.getElementById("fpWorkspace");
    if (!ws) {
      ws = document.createElement("div"); ws.id = "fpWorkspace"; ws.className = "fp-workspace";
      appEl.parentNode.insertBefore(ws, appEl); ws.appendChild(appEl);
    }
    let leftRail = document.getElementById("fpDeskLeftRail");
    if (!leftRail) {
      leftRail = document.createElement("aside"); leftRail.id = "fpDeskLeftRail"; leftRail.className = "fp-desk-rail left";
      ws.insertBefore(leftRail, appEl);
    }
    let rightRail = document.getElementById("fpDeskRightRail");
    if (!rightRail) {
      rightRail = document.createElement("aside"); rightRail.id = "fpDeskRightRail"; rightRail.className = "fp-desk-rail right";
      ws.appendChild(rightRail);
    }

    renderDesktopRailsSkeleton(leftRail, rightRail);
    document.body.classList.add("fp-desk-ready");
    syncDesktopSidebars();

    ["cropBar", "vadTopicRail", "newsTopicRail"].forEach(rid => {
      const railEl = document.getElementById(rid);
      if (railEl && !railEl._fpWheelWired) {
        railEl._fpWheelWired = true;
        railEl.addEventListener("wheel", ev => {
          if (Math.abs(ev.deltaY) > Math.abs(ev.deltaX)) { ev.preventDefault(); railEl.scrollLeft += ev.deltaY; }
        }, { passive: false });
      }
    });
  }

  function renderDesktopRailsSkeleton(leftRail, rightRail) {
    leftRail.innerHTML = `
      <div class="fpd-brand-card" id="fpdBrandHome">
        <div class="fpd-bmark"><svg viewBox="0 0 24 24"><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.4 19 2c1 2 2 4.2 2 8 0 5.5-4.8 10-10 10Z"/><path d="M2 21c0-3 1.9-5.4 5.1-6C9.5 14.5 12 13 13 12"/></svg></div>
        <div style="min-width:0;flex:1"><div class="fpd-btitle"><span id="fpdTitleTxt">Fasal Panna</span> <i class="fpd-online-pip"></i></div><div class="fpd-bsub" id="fpdBrandSub">Smart Farming • 60w • Community</div></div>
      </div>
      <div class="fpd-ctx-pills">
        <button type="button" class="fpd-cpill" onclick="openSheet('geoSheet')">📍 <span id="fpdLocTxt">Jaipur, RJ</span></button>
        <button type="button" class="fpd-cpill" onclick="openSheet('setupSheet')">⚙️ <span id="fpdUnitTxt">1 Acre</span></button>
      </div>
      <nav class="fpd-vnav" aria-label="Main Verticals">
        <div class="fpd-sec-lbl" id="fpdSecVerts">PLATFORM VERTICALS</div>
        <button type="button" class="fpd-vbtn on" id="fpdNavVad" onclick="window.fpSwitchVertical('vad')"><span class="fpd-vico vad">🌐</span><span class="fpd-vlbl" id="fpdLblVad">Community</span><span class="fpd-vcnt vad" id="fpdCntVad">7</span><kbd>1</kbd></button>
        <button type="button" class="fpd-vbtn" id="fpdNavNews" onclick="window.fpSwitchVertical('news')"><span class="fpd-vico news">⚡</span><span class="fpd-vlbl" id="fpdLblNews">60w News</span><span class="fpd-vcnt" id="fpdCntNews">35</span><kbd>2</kbd></button>
        <button type="button" class="fpd-vbtn" id="fpdNavCrop" onclick="window.fpSwitchVertical('crop')"><span class="fpd-vico crop">🌾</span><span class="fpd-vlbl" id="fpdLblCrop">Crop Guide</span><kbd>3</kbd></button>
      </nav>
      <div class="fpd-subnav-card" id="fpdContextSubnav"></div>
      <div class="fpd-spacer"></div>
      <div class="fpd-bottom-dock">
        <button type="button" class="fpd-inbox-bar" id="fpdOpenInboxBtn">
          <span class="fpd-inb-ico">💬</span>
          <div style="min-width:0;flex:1;text-align:left">
            <strong id="fpdInboxTitle">Direct Inbox &amp; Chats</strong>
            <small id="fpdInboxSub">Sent, Received &amp; Waves →</small>
          </div>
          <span class="fpd-inb-badge" id="fpdInboxBadge" style="display:none">0</span>
        </button>
        <button type="button" class="fpd-install-bar" id="fpdInstallAppBtn">
          <span class="fpd-inst-ico">📲</span>
          <div style="min-width:0;flex:1;text-align:left">
            <strong id="fpdInstallTitle">Install Fasal Panna App</strong>
            <small id="fpdInstallSub">1-Click Desktop &amp; Mobile PWA →</small>
          </div>
          <span class="fpd-inst-badge">↓</span>
        </button>
        <button type="button" class="fpd-lang-bar" id="fpdOpenLangBtn"><span>🌐</span><div style="min-width:0;flex:1;text-align:left"><strong id="fpdActiveLangName">English (Default)</strong><small>22 Indian Languages • Switch ▾</small></div></button>
        <div class="fpd-me-card" id="fpdMeCardBtn"><img id="fpdMeAv" src="./icon-192.png" alt=""><div style="min-width:0;flex:1"><strong id="fpdMeName">Claim @username</strong><small id="fpdMeHandle">5-sec instant setup →</small></div><span class="fpd-me-gear">⚙️</span></div>
      </div>
    `;

    rightRail.innerHTML = `
      <div class="fpd-search-card"><div class="fpd-omnibox" onclick="openSheet('searchSheet')"><span>🔍</span><span id="fpdOmniboxLbl">Search @username, 40 crops, hybrids...</span><kbd>/</kbd></div></div>
      <section class="fpd-widget pulse-widget">
        <div class="fpd-whdr"><strong id="fpdPulseHdr">📊 Regional Market &amp; Spray Pulse</strong><span class="fpd-live-tag">LIVE</span></div>
        <div class="fpd-pulse-tile mandi" onclick="openSheet('mandiSheet')"><div class="fpd-pt-lbl" id="fpdApmcLbl">APMC MANDI &amp; MSP</div><div class="fpd-pt-val" id="fpdMandiQuote">Jaipur • Mustard ₹9,160/Q</div><div class="fpd-pt-sub" id="fpdMandiDelta">+₹115</div></div>
        <div class="fpd-pulse-tile wx" onclick="openSheet('weatherSheet')"><div class="fpd-pt-lbl" id="fpdWxWinLbl">7-DAY FIELD &amp; SPRAY WINDOW</div><div class="fpd-pt-val" id="fpdWxQuote">22°C • Spray OK</div><div class="fpd-pt-sub" id="fpdWxSubLbl">7-Day Spray Weather →</div></div>
      </section>
      <section class="fpd-widget"><div class="fpd-whdr"><strong id="fpdPeersHdr">👥 Active Community Peers</strong><button type="button" class="fpd-wlink" id="fpdSeeAllPeersBtn">See all →</button></div><div class="fpd-peers-mini" id="fpdPeersList"></div></section>
      <section class="fpd-widget"><div class="fpd-whdr"><strong id="fpdWireHdr">⚡ 60w Agri-Business Wire</strong><button type="button" class="fpd-wlink" id="fpdReadAllWireBtn" onclick="window.fpSwitchVertical('news')">Read all →</button></div><div class="fpd-wire-list" id="fpdNewsWire"></div></section>
      <section class="fpd-qr-footer" onclick="openAppShare()"><canvas id="fpdMiniQrCanvas" width="54" height="54"></canvas><div style="min-width:0;flex:1"><strong id="fpdQrTitle">📲 Open on Mobile Phone</strong><small id="fpdQrSub">Scan QR for offline field PWA • fasalpanna.in</small></div></section>
    `;

    document.getElementById("fpdBrandHome")?.addEventListener("click", () => window.fpSwitchVertical && window.fpSwitchVertical("vad"));
    document.getElementById("fpdOpenInboxBtn")?.addEventListener("click", () => window.fpOpenDmInbox && window.fpOpenDmInbox());
    document.getElementById("fpdInstallAppBtn")?.addEventListener("click", () => window.fpSmartInstallApp ? window.fpSmartInstallApp() : (typeof triggerInstall === "function" && triggerInstall()));
    document.getElementById("fpdOpenLangBtn")?.addEventListener("click", openLanguageStudioSheet);
    document.getElementById("fpdMeCardBtn")?.addEventListener("click", () => window.openGlobalIdentityHub && window.openGlobalIdentityHub());
    document.getElementById("fpdSeeAllPeersBtn")?.addEventListener("click", () => window.fpVadSambad && window.fpVadSambad.openFilter("peers"));
    window.addEventListener("keydown", e => {
      if (window.innerWidth < 1024) return;
      const tag = document.activeElement?.tagName || "";
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || document.querySelector(".sheet-backdrop.open")) return;
      if (e.key === "/") { e.preventDefault(); if (typeof openSheet === "function") openSheet("searchSheet"); }
      else if (e.key === "1") window.fpSwitchVertical && window.fpSwitchVertical("vad");
      else if (e.key === "2") window.fpSwitchVertical && window.fpSwitchVertical("news");
      else if (e.key === "3") window.fpSwitchVertical && window.fpSwitchVertical("crop");
    });
    setTimeout(() => {
      const qrCv = document.getElementById("fpdMiniQrCanvas");
      if (qrCv && typeof drawQrToCanvas === "function") drawQrToCanvas(qrCv, "https://fasalpanna.in/", 54, "#0b2218");
    }, 350);
  }

  function syncDesktopSidebars() {
    if (window.innerWidth < 1024 || !document.getElementById("fpDeskLeftRail")) return;
    const curV = document.body.getAttribute("data-vertical") || "vad";
    const meta = getLangMeta(displayLang);
    const dict = getDict(meta);

    beginMutationGuard();
    try {
      const setTxt = (id, val) => setTextIfChanged(document.getElementById(id), val);
      setTxt("fpdTitleTxt", dict.title); setTxt("fpdBrandSub", dict.sub); setTxt("fpdSecVerts", dict.vHdr);
      setTxt("fpdLblCrop", dict.crop); setTxt("fpdLblNews", dict.news); setTxt("fpdLblVad", dict.comm);
      setTxt("fpdOmniboxLbl", dict.searchPh); setTxt("fpdPulseHdr", "📊 " + dict.pulseHdr);
      setTxt("fpdApmcLbl", dict.apmcLbl); setTxt("fpdWxWinLbl", dict.wxWinLbl); setTxt("fpdWxSubLbl", dict.wx7 + " →");
      setTxt("fpdPeersHdr", "👥 " + dict.peersHdr); setTxt("fpdSeeAllPeersBtn", dict.seeAll);
      setTxt("fpdWireHdr", "⚡ " + dict.wireHdr); setTxt("fpdReadAllWireBtn", dict.readAll);
      setTxt("fpdQrTitle", "📲 " + dict.qrTitle); setTxt("fpdQrSub", dict.qrSub);

      document.getElementById("fpdNavCrop")?.classList.toggle("on", curV === "crop");
      document.getElementById("fpdNavNews")?.classList.toggle("on", curV === "news");
      document.getElementById("fpdNavVad")?.classList.toggle("on", curV === "vad");

      setTxt("fpdLocTxt", document.getElementById("locDistLabel")?.textContent?.replace("▾", "").trim() || "Jaipur, RJ");
      setTxt("fpdUnitTxt", document.getElementById("setupSummary")?.textContent?.replace("▾", "").trim() || "1 Acre");
      const nCnt = document.getElementById("fpNewsCntBadge")?.textContent || "";
      const vCnt = document.getElementById("fpVadCntBadge")?.textContent || "";
      if (nCnt) setTxt("fpdCntNews", nCnt);
      if (vCnt) setTxt("fpdCntVad", vCnt);
      setTxt("fpdActiveLangName", `${meta.native} (${meta.en.split(" ")[0]})`);

      const prof = (window.fpVadSambad && window.fpVadSambad.getProfile) ? window.fpVadSambad.getProfile() : null;
      const meAv = document.getElementById("fpdMeAv");
      if (prof && prof.name) {
        if (meAv) meAv.src = prof.avatar || "./icon-192.png";
        setTxt("fpdMeName", prof.name + (prof.verified ? " ✓" : ""));
        setTxt("fpdMeHandle", "@" + prof.username);
      } else {
        if (meAv) meAv.src = "./icon-192.png";
        setTxt("fpdMeName", dict.claimTitle);
        setTxt("fpdMeHandle", dict.claimSub);
      }

      const subHost = document.getElementById("fpdContextSubnav");
      if (subHost) {
        if (curV === "vad" && window.fpVadSambad) {
          const actF = window.fpVadSambad.getActiveFilter ? window.fpVadSambad.getActiveFilter() : "all";
          const items = [
            { id: "all", ico: "feed", lbl: dict.feed }, { id: "videos", ico: "reel", lbl: dict.reels },
            { id: "peers", ico: "users", lbl: dict.peers }, { id: "inbox", ico: "mail", lbl: dict.msgs }, { id: "pinned", ico: "pin", lbl: dict.saved }
          ];
          subHost.innerHTML = `<div class="fpd-sec-lbl">${esc(dict.cHdr)}</div><div class="fpd-sub-list">${items.map(it => `<button type="button" class="fpd-sbtn ${actF === it.id ? "on" : ""}" data-desk-vf="${it.id}">${ic(it.ico, 15)} <span>${esc(it.lbl)}</span></button>`).join("")}</div><button type="button" class="fpd-primary-cta" id="fpdNewPostBtn">${ic("plus", 15)} <span>${esc(dict.createPost)}</span></button>`;
          subHost.querySelectorAll("[data-desk-vf]").forEach(b => b.addEventListener("click", () => window.fpVadSambad.openFilter(b.getAttribute("data-desk-vf"))));
          document.getElementById("fpdNewPostBtn")?.addEventListener("click", () => window.fpVadSambad.openComposer("text"));
        } else if (curV === "news") {
          const nTopics = Array.from(document.querySelectorAll("#newsTopicRail .ntopic-pill"));
          subHost.innerHTML = `<div class="fpd-sec-lbl">${esc(dict.nHdr)}</div><div class="fpd-sub-list">${nTopics.map((el, idx) => `<button type="button" class="fpd-sbtn ${el.classList.contains("on") ? "on" : ""}" data-desk-nt="${idx}">${esc(el.textContent.trim())}</button>`).join("")}</div><button type="button" class="fpd-primary-cta news" onclick="window.fpLiveNews&&window.fpLiveNews.refresh()">${esc(dict.syncRss)}</button>`;
          subHost.querySelectorAll("[data-desk-nt]").forEach(b => b.addEventListener("click", () => {
            document.querySelectorAll("#newsTopicRail .ntopic-pill")[Number(b.getAttribute("data-desk-nt"))]?.click();
            setTimeout(syncDesktopSidebars, 60);
          }));
        } else {
          const savedCnt = document.getElementById("lblSavedBtn")?.textContent || "0";
          subHost.innerHTML = `<div class="fpd-sec-lbl">${esc(dict.wHdr)}</div><div class="fpd-sub-list"><button type="button" class="fpd-sbtn" onclick="openSheet('mandiSheet')">📊 <span>${esc(dict.mandi)}</span></button><button type="button" class="fpd-sbtn" onclick="openSheet('weatherSheet')">🌦️ <span>${esc(dict.wx7)}</span></button><button type="button" class="fpd-sbtn" onclick="onSavedToolbarTap()">🔖 <span>${esc(dict.sDeck)} (${esc(savedCnt)})</span></button><button type="button" class="fpd-sbtn" onclick="openUnifiedNotificationHub()">🔔 <span>${esc(dict.alerts)}</span></button><button type="button" class="fpd-sbtn" onclick="toggleSun()">☀️ <span>${esc(dict.contrast)}</span></button></div>`;
        }
      }

      let mTxt = document.getElementById("mandiTickerTxt")?.textContent || "";
      if (meta.code !== "en" && meta.code !== "hi" && typeof cropId !== "undefined" && CROP_NAMES_INDIC[cropId]?.[meta.code]) {
        const crObj = (typeof CROPS !== "undefined" && CROPS.find(x => x.id === cropId)) || null;
        if (crObj) mTxt = mTxt.replace(crObj.name.en, CROP_NAMES_INDIC[cropId][meta.code]).replace(crObj.name.hi, CROP_NAMES_INDIC[cropId][meta.code]);
      }
      const mDel = document.getElementById("mandiTickerDelta")?.textContent || "";
      const wTxt = document.getElementById("wxStripTxt")?.textContent?.replace("›", "").trim() || "";
      if (mTxt) setTxt("fpdMandiQuote", mTxt);
      if (mDel) setTxt("fpdMandiDelta", `${mDel} • ${dict.mandi} →`);
      if (wTxt) setTxt("fpdWxQuote", wTxt);

      const peersBox = document.getElementById("fpdPeersList");
      if (peersBox && window.fpVadSambad && window.fpVadSambad.getPeers) {
        peersBox.innerHTML = window.fpVadSambad.getPeers().slice(0, 4).map(p => {
          const h = window.fpVadSambad.normalizeHandle(p.username, p.name, p.uid);
          return `<div class="fpd-peer-row" data-desk-puid="${esc(p.uid)}"><img src="${esc(p.avatar || "./icon-192.png")}" alt=""><div style="min-width:0;flex:1"><strong>${esc(p.name)}${p.verified ? " ✓" : ""}</strong><small>@${esc(h)} • ${esc((p.location || "India").split(",")[0])}</small></div><span class="fpd-pview">${esc(dict.view)}</span></div>`;
        }).join("");
        peersBox.querySelectorAll("[data-desk-puid]").forEach(row => row.addEventListener("click", () => {
          window.fpVadSambad.open();
          setTimeout(() => window.fpVadSambad.openMember(row.getAttribute("data-desk-puid")), 60);
        }));
      }

      /* Populate Right-Rail 60w Agri-Business Wire (Top 3 Live Stories -> Click Jumps to Specific Story!) */
      const wireBox = document.getElementById("fpdNewsWire");
      if (wireBox) {
        let stories = [];
        try {
          const cachedN = JSON.parse(localStorage.getItem("fp_live_news_v16") || localStorage.getItem("fp_live_news_v16_3") || localStorage.getItem("fp_live_news_v15") || "null");
          if (cachedN && Array.isArray(cachedN.items)) stories = cachedN.items.slice(0, 3);
        } catch (e) {}
        if (!stories.length) {
          document.querySelectorAll("#newsSlidesHost .slide").forEach((sl, idx) => {
            if (idx < 3) {
              const h = sl.querySelector(".nheadline")?.textContent?.trim() || "";
              const s = sl.querySelector(".nsrc-badge")?.textContent?.replace("✓", "").trim() || "60w Desk";
              if (h) stories.push({ title: h, source: s });
            }
          });
        }
        if (stories.length) {
          wireBox.innerHTML = stories.map((st, sIdx) => {
            const rawT = typeof st.title === "object" ? (meta.base === "hi" ? (st.title.hi || st.title.en) : (st.title.en || st.title.hi)) : st.title;
            const cleanT = decodeEntities(String(rawT || "")).trim();
            return `<div class="fpd-wire-item" data-desk-nwire="${sIdx}"><small>${esc(st.source || "60w Live")}</small><div>${esc(cleanT.slice(0, 96))}${cleanT.length > 96 ? "…" : ""}</div></div>`;
          }).join("");
          wireBox.querySelectorAll("[data-desk-nwire]").forEach(item => {
            item.addEventListener("click", () => {
              const targetIdx = Number(item.getAttribute("data-desk-nwire") || 0);
              if (window.fpSwitchVertical) window.fpSwitchVertical("news");
              setTimeout(() => {
                document.querySelector(`#newsRail [data-jump="${targetIdx}"]`)?.click();
              }, 70);
            });
          });
        }
      }
    } finally {
      endMutationGuard();
    }
  }

  function scheduleDesktopSync() {
    if (isGuarded()) return;
    clearTimeout(deskSyncTimer);
    deskSyncTimer = setTimeout(syncDesktopSidebars, 90);
  }

  function isMeaningfulMutationBatch(mutations) {
    for (let i = 0; i < mutations.length; i++) {
      const m = mutations[i];
      const t = m.target && m.target.nodeType === 1 ? m.target : (m.target ? m.target.parentElement : null);
      if (!t) continue;
      if (t.closest && t.closest(NOISE_MUTATION_CLOSEST)) continue;
      if (m.type === "attributes") {
        if (m.attributeName === "data-vertical") return true;
        if (m.attributeName === "class") {
          if (t === document.body || t.classList?.contains("slide") || t.classList?.contains("sheet-backdrop")) return true;
        }
        continue;
      }
      if (m.type === "childList" && (m.addedNodes.length > 0 || m.removedNodes.length > 0)) {
        return true;
      }
    }
    return false;
  }

  window.fpIndicLang = {
    openPicker: openLanguageStudioSheet,
    getCode: () => displayLang,
    getMeta: () => getLangMeta(displayLang),
    isRegionalActive: () => displayLang !== "en" && displayLang !== "hi",
    refreshNow: delayMs => scheduleViewportTranslation(typeof delayMs === "number" ? delayMs : 25),
    setLanguage: selectIndianLanguage,
    translateSingleText: async rawText => {
      const meta = getLangMeta(displayLang);
      let targetMeta = meta;
      if (meta.code === "en") {
        const hasIndic = /[\u0900-\u0D7F\u0600-\u06FF]/.test(String(rawText || ""));
        targetMeta = hasIndic ? getLangMeta("en") : getLangMeta("hi");
      }
      const res = await translateOneSafe(rawText, targetMeta.gt);
      saveTransCache();
      return { text: res || rawText, langCode: targetMeta.code, langLabel: targetMeta.native, rtl: Boolean(targetMeta.rtl) };
    }
  };

  function bootPanIndiaAndDesktopV33() {
    if (window._fpPanIndiaDeskV33Booted) return;
    window._fpPanIndiaDeskV33Booted = true;
    loadLanguageState();
    mountLanguageAndDesktopDOM();
    applyInstantGlossaryPass(getLangMeta(displayLang));
    scheduleViewportTranslation(30);

    if (typeof MutationObserver !== "undefined") {
      new MutationObserver(mutations => {
        if (isGuarded() || !isMeaningfulMutationBatch(mutations)) return;
        applyInstantGlossaryPass(getLangMeta(displayLang));
        scheduleDesktopSync();
        if (displayLang !== "en" && displayLang !== "hi") {
          scheduleViewportTranslation(60);
        }
      }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class", "data-vertical"] });
    }
    window.addEventListener("resize", scheduleDesktopSync);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bootPanIndiaAndDesktopV33);
  else bootPanIndiaAndDesktopV33();
})();

/* =======================================================================
   FASAL PANNA v35.0 — HIGH-FOOTFALL PIVOT, SLIM PULSE BAR & SMART INSTALL UI
   - Main-UI Smart Install Pill (#topInstallAppBtn + Desktop #fpdInstallAppBtn)
   - Context-Aware 1-Tap PWA Prompt + Instagram/WhatsApp WebView Breakout + iOS Guide
   - High-Density 2-Row Live Agri-Pulse Bar (+78px Above-the-Fold Feed Height!)
   ======================================================================= */
(function initFasalPannaPivotAndSmartInstallV35() {
  const PIVOT_DICT = {
    en: {
      comm: "Community", news: "60w News", crop: "Crop Guide", post: "Post", mandi: "Mandi",
      appShort: "App", installApp: "Install Fasal Panna App", installSub: "1-Tap Home Screen • Fast & Offline Ready",
      installNow: "⬇ Install App Now", openChrome: "🌐 Open in Chrome to Install",
      askPeers: "💬 Ask Peers ↗", discuss: "💬 Discuss", read: "Read →", share: "Share"
    },
    hi: {
      comm: "समुदाय", news: "60w ख़बरें", crop: "फ़सल गाइड", post: "पोस्ट", mandi: "मंडी",
      appShort: "ऐप ↓", installApp: "फ़सल पन्ना ऐप इंस्टॉल करें", installSub: "1-टैप होम स्क्रीन • तेज़ व ऑफ़लाइन तैयार",
      installNow: "⬇ अभी ऐप इंस्टॉल करें", openChrome: "🌐 इंस्टॉल हेतु Chrome में खोलें",
      askPeers: "💬 किसान चर्चा ↗", discuss: "💬 चर्चा करें", read: "पढ़ें →", share: "शेयर"
    },
    mr: {
      comm: "समुदाय", news: "60w बातम्या", crop: "पीक गाइड", post: "पोस्ट", mandi: "बाजारभाव",
      appShort: "अ‍ॅप ↓", installApp: "फसल पन्ना अ‍ॅप इन्स्टॉल करा", installSub: "१-टॅप होम स्क्रीन • ऑफलाइन शेती अ‍ॅप",
      installNow: "⬇ अ‍ॅप इन्स्टॉल करा", openChrome: "🌐 इन्स्टॉलसाठी Chrome मध्ये उघडा",
      askPeers: "💬 शेतकरी चर्चा ↗", discuss: "💬 चर्चा", read: "वाचा →", share: "शेअर"
    },
    gu: {
      comm: "સમુદાય", news: "60w સમાચાર", crop: "પાક ગાઇડ", post: "પોસ્ટ", mandi: "મંડી",
      appShort: "એપ ↓", installApp: "ફસલ પન્ના એપ ઇન્સ્ટોલ કરો", installSub: "૧-ટેપ હોમ સ્ક્રીન • ઓફલાઇન તૈયાર",
      installNow: "⬇ એપ ઇન્સ્ટોલ કરો", openChrome: "🌐 Chrome માં ખોલો",
      askPeers: "💬 ખેડૂત ચર્ચા ↗", discuss: "💬 ચર્ચા", read: "વાંચો →", share: "શેર"
    },
    pa: {
      comm: "ਭਾਈਚਾਰਾ", news: "60w ਖ਼ਬਰਾਂ", crop: "ਫ਼ਸਲ ਗਾਈਡ", post: "ਪੋਸਟ", mandi: "ਮੰਡੀ",
      appShort: "ਐਪ ↓", installApp: "ਫ਼ਸਲ ਪੰਨਾ ਐਪ ਇੰਸਟਾਲ ਕਰੋ", installSub: "1-ਟੈਪ ਹੋਮ ਸਕ੍ਰੀਨ • ਤੇਜ਼ ਤੇ ਆਫਲਾਈਨ",
      installNow: "⬇ ਐਪ ਇੰਸਟਾਲ ਕਰੋ", openChrome: "🌐 Chrome ਵਿੱਚ ਖੋਲ੍ਹੋ",
      askPeers: "💬 ਕਿਸਾਨ ਚਰਚਾ ↗", discuss: "💬 ਚਰਚਾ", read: "ਪੜ੍ਹੋ →", share: "ਸ਼ੇਅਰ"
    },
    bn: {
      comm: "কমিউনিটি", news: "60w সংবাদ", crop: "ফসল গাইড", post: "পোস্ট", mandi: "মান্ডি",
      appShort: "অ্যাপ ↓", installApp: "ফসল পান্না অ্যাপ ইনস্টল করুন", installSub: "১-ট্যাপ হোম স্ক্রিন • অফলাইন রেডি",
      installNow: "⬇ অ্যাপ ইনস্টল করুন", openChrome: "🌐 Chrome-এ খুলুন",
      askPeers: "💬 কৃষি আলোচনা ↗", discuss: "💬 আলোচনা", read: "পড়ুন →", share: "শেয়ার"
    },
    te: {
      comm: "కమ్యూనిటీ", news: "60w వార్తలు", crop: "పంట గైడ్", post: "పోస్ట్", mandi: "మండి",
      appShort: "యాప్ ↓", installApp: "ఫసల్ పన్నా యాప్ ఇన్‌స్టాల్ చేయండి", installSub: "1-ట్యాప్ హోమ్ స్క్రీన్ • ఆఫ్‌లైన్ సిద్ధం",
      installNow: "⬇ యాప్ ఇన్‌స్టాల్ చేయండి", openChrome: "🌐 Chrome లో తెరవండి",
      askPeers: "💬 రైతు చర్చ ↗", discuss: "💬 చర్చ", read: "చదవండి →", share: "షేర్"
    },
    ta: {
      comm: "சமூகம்", news: "60w செய்தி", crop: "பயிர்", post: "பதிவு", mandi: "மண்டி",
      appShort: "செயலி ↓", installApp: "ஃபசல் பன்னா செயலி நிறுவவும்", installSub: "1-டேப் ஹோம் ஸ்கிரீன் • ஆஃப்லைன் தயார்",
      installNow: "⬇ செயலியை நிறுவவும்", openChrome: "🌐 Chrome-இல் திறக்கவும்",
      askPeers: "💬 விவசாயி விவாதம் ↗", discuss: "💬 விவாதி", read: "படிக்க →", share: "பகிர்"
    },
    kn: {
      comm: "ಸಮುದಾಯ", news: "60w ಸುದ್ದಿ", crop: "ಬೆಳೆ ಗೈಡ್", post: "ಪೋಸ್ಟ್", mandi: "ಮಂಡಿ",
      appShort: "ಆಪ್ ↓", installApp: "ಫಸಲ್ ಪನ್ನಾ ಆಪ್ ಇನ್‌ಸ್ಟಾಲ್ ಮಾಡಿ", installSub: "1-ಟ್ಯಾಪ್ ಹೋಮ್ ಸ್ಕ್ರೀನ್ • ಆಫ್‌ಲೈನ್ ಸಿದ್ಧ",
      installNow: "⬇ ಆಪ್ ಇನ್‌ಸ್ಟಾಲ್ ಮಾಡಿ", openChrome: "🌐 Chrome ನಲ್ಲಿ ತೆರೆಯಿರಿ",
      askPeers: "💬 ರೈತ ಚರ್ಚೆ ↗", discuss: "💬 ಚರ್ಚಿಸಿ", read: "ಓದಿ →", share: "ಹಂಚಿ"
    },
    ml: {
      comm: "കമ്മ്യൂണിറ്റി", news: "60w വാർത്ത", crop: "വിള ഗൈഡ്", post: "പോസ്റ്റ്", mandi: "മണ്ഡി",
      appShort: "ആപ്പ് ↓", installApp: "ഫസൽ പന്ന ആപ്പ് ഇൻസ്റ്റാൾ ചെയ്യുക", installSub: "1-ടാപ്പ് ഹോം സ്ക്രീൻ • ഓഫ്‌ലൈൻ റെഡി",
      askPeers: "💬 കർഷക ചർച്ച ↗", discuss: "💬 ചർച്ച", read: "വായിക്കുക →", share: "ഷെയർ"
    },
    or: {
      comm: "ସମ୍ପ୍ରଦାୟ", news: "60w ଖବର", crop: "ଫସଲ ଗାଇଡ୍", post: "ପୋଷ୍ଟ", mandi: "ମଣ୍ଡି",
      appShort: "ଆପ୍ ↓", installApp: "ଫସଲ ପନ୍ନା ଆପ୍ ଇନଷ୍ଟଲ୍ କରନ୍ତୁ", installSub: "1-ଟ୍ୟାପ୍ ହୋମ୍ ସ୍କ୍ରିନ୍ • ଅଫଲାଇନ୍ ପ୍ରସ୍ତୁତ",
      askPeers: "💬 ଚାଷୀ ଆଲୋଚନା ↗", discuss: "💬 ଆଲୋଚନା", read: "ପଢନ୍ତୁ →", share: "ସେୟାର"
    },
    as: {
      comm: "সমুদায়", news: "60w বাতৰি", crop: "শস্য গাইড", post: "পোষ্ট", mandi: "মাণ্ডি",
      appShort: "এপ ↓", installApp: "ফচল পান্না এপ ইনষ্টল কৰক", installSub: "১-টেপ হোম স্ক্ৰীণ • অফলাইন সাজু",
      askPeers: "💬 কৃষক আলোচনা ↗", discuss: "💬 আলোচনা", read: "পঢ়ক →", share: "শ্বেয়াৰ"
    },
    ur: {
      comm: "کمیونٹی", news: "60w خبریں", crop: "فصل گائیڈ", post: "پوسٹ", mandi: "منڈی",
      appShort: "ایپ ↓", installApp: "فصل پنہ ایپ انسٹال کریں", installSub: "1-ٹیپ ہوم اسکرین • آف لائن تیار",
      askPeers: "💬 کسان گفتگو ↗", discuss: "💬 گفتگو", read: "پڑھیں →", share: "شیئر"
    }
  };

  let syncBusy = false;
  let lastBentoSignature = "";

  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function getActiveLangCode() {
    if (window.fpIndicLang && typeof window.fpIndicLang.getCode === "function") return window.fpIndicLang.getCode();
    return (typeof lang !== "undefined" && lang === "hi") ? "hi" : "en";
  }

  function getPivotLabels() {
    const code = getActiveLangCode();
    const meta = (window.fpIndicLang && window.fpIndicLang.getMeta) ? window.fpIndicLang.getMeta() : { base: code === "hi" ? "hi" : "en" };
    return Object.assign({}, PIVOT_DICT.en, meta.base === "hi" ? PIVOT_DICT.hi : {}, PIVOT_DICT[code] || {});
  }

  function isAppAlreadyInstalled() {
    try {
      if (document.body.classList.contains("fp-is-installed")) return true;
      if (window.matchMedia && (
        window.matchMedia("(display-mode: standalone)").matches ||
        window.matchMedia("(display-mode: fullscreen)").matches ||
        window.matchMedia("(display-mode: window-controls-overlay)").matches
      )) return true;
      if (window.navigator.standalone === true) return true;
      if (String(document.referrer || "").indexOf("android-app://") === 0) return true;
    } catch (e) {}
    return false;
  }

  function detectClientEnvironment() {
    const ua = String(navigator.userAgent || "");
    const isInAppWebView = /Instagram|FBAN|FBAV|WhatsApp|Line\/|LinkedInApp|Snapchat|Twitter/i.test(ua);
    const isIOS = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const isAndroid = /Android/i.test(ua);
    const isDesktop = window.innerWidth >= 1024 && !isAndroid && !isIOS;
    return { isInAppWebView, isIOS, isAndroid, isDesktop };
  }

  /* ---------------- 1. Smart Context-Aware 1-Tap Install & Guided Modal ---------------- */
  function ensureSmartInstallModalDOM() {
    if (document.getElementById("fpInstallAppSheet")) return;
    const host = document.createElement("div");
    host.style.display = "contents";
    host.innerHTML = `
      <div class="sheet-backdrop vs-pop-backdrop" id="fpInstallAppSheet" onclick="if(event.target===this)this.classList.remove('open')">
        <div class="sheet vs-pop-box fp-inst-modal">
          <div class="vs-pop-hdr" style="background:linear-gradient(135deg,#064e3b,#059669)">
            <div style="display:flex;align-items:center;gap:10px">
              <img src="./icon-192.png" alt="Fasal Panna" style="width:38px;height:38px;border-radius:11px;border:1.5px solid rgba(255,255,255,.45);background:#fff">
              <div>
                <h3 style="font-size:.94rem;font-weight:900;color:#fff" id="fpInstModalTitle">📲 Install Fasal Panna App</h3>
                <div style="font-size:.69rem;color:#a7f3d0;margin-top:1px" id="fpInstModalSub">Instant Home-Screen App • No Play Store Wait • Works Offline</div>
              </div>
            </div>
            <button type="button" class="vs-pop-close" onclick="document.getElementById('fpInstallAppSheet').classList.remove('open')">✕</button>
          </div>
          <div style="padding:13px 14px 15px" id="fpInstModalBody"></div>
        </div>
      </div>

      <div class="fp-install-toast" id="fpInstallToastBar">
        <img src="./icon-192.png" alt="" style="width:32px;height:32px;border-radius:9px;flex-shrink:0">
        <div style="min-width:0;flex:1">
          <strong id="fpInstToastTitle">Fasal Panna App Ready</strong>
          <small id="fpInstToastSub">Add to Home Screen in 1 tap</small>
        </div>
        <button type="button" class="fp-inst-tbtn" id="fpInstToastCta">⬇ Install</button>
        <button type="button" class="fp-inst-tclose" id="fpInstToastClose" aria-label="Dismiss">✕</button>
      </div>
    `;
    document.body.appendChild(host);

    document.getElementById("fpInstToastCta")?.addEventListener("click", () => {
      document.getElementById("fpInstallToastBar")?.classList.remove("show");
      window.fpSmartInstallApp();
    });
    document.getElementById("fpInstToastClose")?.addEventListener("click", () => {
      document.getElementById("fpInstallToastBar")?.classList.remove("show");
    });
  }

  function renderSmartInstallModalBody() {
    ensureSmartInstallModalDOM();
    const bodyEl = document.getElementById("fpInstModalBody");
    if (!bodyEl) return;

    const L = getPivotLabels();
    const isHi = (typeof lang !== "undefined" && lang === "hi");
    const env = detectClientEnvironment();
    const promptEvt = window._fpDeferredPrompt || (typeof deferredInstallPrompt !== "undefined" ? deferredInstallPrompt : null);

    document.getElementById("fpInstModalTitle").textContent = "📲 " + L.installApp;
    document.getElementById("fpInstModalSub").textContent = L.installSub;

    const perksHtml = `
      <div class="fp-inst-perks">
        <span>⚡ ${isHi ? "तुरंत खुलता है" : "0.2s Instant Launch"}</span>
        <span>📴 ${isHi ? "खेत में ऑफ़लाइन गाइड" : "Offline Crop Rx"}</span>
        <span>🔔 ${isHi ? "मंडी व मौसम अलर्ट" : "Live Mandi & Spray"}</span>
      </div>
    `;

    let actionHtml = "";
    if (promptEvt) {
      actionHtml = `
        <button type="button" class="fp-inst-primary-btn" id="fpInstDirectExecBtn">${esc(L.installNow)}</button>
      `;
    } else if (env.isInAppWebView) {
      const chromeIntent = "intent://fasalpanna.in/#install=1#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=https%3A%2F%2Ffasalpanna.in%2F%23install%3D1;end";
      actionHtml = `
        <div class="fp-inst-steps-box warn">
          <div class="fp-inst-warn-hdr">⚠️ ${isHi ? "आप अभी इन-ऐप ब्राउज़र (Instagram / WhatsApp) में हैं" : "You are inside an In-App Browser (Instagram / WhatsApp)"}</div>
          <div class="fp-inst-step"><b>1</b><span>${isHi ? "नीचे नीले बटन पर टैप कर Chrome में खोलें (या ऊपर ⋮ दबाकर 'Open in Chrome' चुनें)।" : "Tap the button below to open in Chrome (or tap ⋮ top-right → 'Open in external browser / Chrome')."}</span></div>
          <div class="fp-inst-step"><b>2</b><span>${isHi ? "Chrome खुलते ही ऊपर '⬇ ऐप' दबाकर 1-टैप में इंस्टॉल करें।" : "Once in Chrome, tap '⬇ App' for 1-tap Home Screen installation."}</span></div>
        </div>
        ${env.isAndroid
          ? `<a class="fp-inst-primary-btn" href="${chromeIntent}" style="text-decoration:none">${esc(L.openChrome)}</a>`
          : `<button type="button" class="fp-inst-primary-btn" id="fpInstCopyUrlBtn">🔗 ${isHi ? "लिंक कॉपी करें व Safari/Chrome में खोलें" : "Copy fasalpanna.in Link for Safari/Chrome"}</button>`}
      `;
    } else if (env.isIOS) {
      actionHtml = `
        <div class="fp-inst-steps-box">
          <div class="fp-inst-step"><b>1</b><span>${isHi ? "Safari के निचले बार में <b>Share (↑)</b> आइकन दबाएं।" : "Tap the <b>Share (↑)</b> icon in Safari's bottom toolbar."}</span></div>
          <div class="fp-inst-step"><b>2</b><span>${isHi ? "नीचे स्क्रॉल कर <b>'Add to Home Screen ➕'</b> चुनें और <b>Add</b> दबाएं।" : "Scroll down, tap <b>'Add to Home Screen ➕'</b>, then tap <b>Add</b>."}</span></div>
        </div>
      `;
    } else {
      actionHtml = `
        <div class="fp-inst-steps-box">
          <div class="fp-inst-step"><b>1</b><span>${env.isDesktop
            ? (isHi ? "अपने ब्राउज़र के एड्रेस बार (URL के दाईं ओर) में <b>⬇ Install</b> आइकन या <b>⋮ मेनू</b> पर क्लिक करें।" : "Click the <b>⬇ Install</b> icon on the right side of your browser's address bar (or open the <b>⋮</b> menu).")
            : (isHi ? "ब्राउज़र के ऊपरी दाएं कोने में <b>⋮ मेनू</b> दबाएं।" : "Tap the <b>⋮ browser menu</b> in the top-right corner.")}</span></div>
          <div class="fp-inst-step"><b>2</b><span>${isHi ? "<b>'Install app'</b> या <b>'Add to Home screen'</b> चुनें — ऐप तुरंत होम स्क्रीन पर आ जाएगा!" : "Select <b>'Install app'</b> or <b>'Add to Home screen'</b> — Fasal Panna launches full-screen like a native app!"}</span></div>
        </div>
      `;
    }

    const desktopQrHtml = env.isDesktop ? `
      <div class="fp-inst-qr-row">
        <canvas id="fpInstQrCanvas" width="68" height="68"></canvas>
        <div style="min-width:0;flex:1">
          <strong>📱 ${isHi ? "अपने मोबाइल फ़ोन पर इंस्टॉल करें" : "Also Install on Your Mobile Phone"}</strong>
          <small>${isHi ? "फ़ोन कैमरे से QR स्कैन करें → https://fasalpanna.in" : "Scan with your phone camera to open & install fasalpanna.in on Android or iPhone."}</small>
        </div>
      </div>
    ` : "";

    bodyEl.innerHTML = perksHtml + actionHtml + desktopQrHtml;

    document.getElementById("fpInstDirectExecBtn")?.addEventListener("click", async () => {
      const p = window._fpDeferredPrompt || (typeof deferredInstallPrompt !== "undefined" ? deferredInstallPrompt : null);
      if (!p) return;
      document.getElementById("fpInstallAppSheet")?.classList.remove("open");
      p.prompt();
      try {
        const choice = await p.userChoice;
        if (choice && choice.outcome === "accepted") {
          document.body.classList.add("fp-is-installed");
        }
      } catch (e) {}
      window._fpDeferredPrompt = null;
      if (typeof deferredInstallPrompt !== "undefined") deferredInstallPrompt = null;
    });

    document.getElementById("fpInstCopyUrlBtn")?.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText("https://fasalpanna.in/#install=1");
        if (typeof showToast === "function") showToast("✓ Copied https://fasalpanna.in — Paste in Safari or Chrome!");
      } catch (e) {}
    });

    if (env.isDesktop) {
      setTimeout(() => {
        const cv = document.getElementById("fpInstQrCanvas");
        if (cv && typeof drawQrToCanvas === "function") {
          drawQrToCanvas(cv, "https://fasalpanna.in/#install=1", 68, "#064e3b");
        }
      }, 40);
    }
  }

  window.fpSmartInstallApp = async function() {
    if (isAppAlreadyInstalled()) {
      if (typeof showToast === "function") {
        showToast((typeof lang !== "undefined" && lang === "hi") ? "✓ फ़सल पन्ना ऐप पहले से इंस्टॉल है!" : "✓ Fasal Panna App is already installed!");
      }
      return;
    }

    const promptEvt = window._fpDeferredPrompt || (typeof deferredInstallPrompt !== "undefined" ? deferredInstallPrompt : null);
    if (promptEvt) {
      /* 1-Tap Native OS Install Dialog! */
      try {
        promptEvt.prompt();
        const choice = await promptEvt.userChoice;
        if (choice && choice.outcome === "accepted") {
          document.body.classList.add("fp-is-installed");
        }
      } catch (e) {}
      window._fpDeferredPrompt = null;
      if (typeof deferredInstallPrompt !== "undefined") deferredInstallPrompt = null;
      document.body.classList.remove("fp-install-ready");
      return;
    }

    /* Otherwise open the Context-Aware Guided Install & Breakout Modal */
    renderSmartInstallModalBody();
    document.getElementById("fpInstallAppSheet")?.classList.add("open");
  };

  window._fpOnInstallPromptReady = function() {
    if (isAppAlreadyInstalled()) return;
    ensureSmartInstallModalDOM();
    const h = (window.location.hash || "") + "&" + (window._fpEntryHash || "");
    if (/install=1/i.test(h)) {
      document.getElementById("fpInstallToastBar")?.classList.add("show");
    }
  };

  /* ---------------- 2. Canonical Order & Mobile Thumb-Zone Bottom Dock ---------------- */
  function enforceCanonicalVerticalOrder() {
    const modeBar = document.querySelector(".fp-mode-bar");
    const glider  = modeBar?.querySelector(".fp-mode-glider");
    const vadBtn  = document.getElementById("fpTabVadBtn");
    const newsBtn = document.getElementById("fpTabNewsBtn");
    const cropBtn = document.getElementById("fpTabCropBtn");
    if (modeBar && vadBtn && newsBtn && cropBtn) {
      const kids = Array.from(modeBar.children);
      if (kids.indexOf(vadBtn) > kids.indexOf(newsBtn) || kids.indexOf(newsBtn) > kids.indexOf(cropBtn)) {
        if (glider) modeBar.appendChild(glider);
        modeBar.appendChild(vadBtn);
        modeBar.appendChild(newsBtn);
        modeBar.appendChild(cropBtn);
      }
    }
  }

  function mountMobileBottomDock() {
    const appEl = document.querySelector(".app");
    if (!appEl || document.getElementById("fpBottomDock")) return;

    const nav = document.createElement("nav");
    nav.id = "fpBottomDock";
    nav.className = "fp-bottom-dock";
    nav.setAttribute("aria-label", "Primary Platform Navigation");
    const bIc = (k, s) => (window.FP_UI && window.FP_UI.icon) ? window.FP_UI.icon(k, s || 19) : "";
    const leafSvg = '<svg class="fp-svg-ic" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.05" stroke-linecap="round" stroke-linejoin="round"><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.4 19 2c1 2 2 4.2 2 8 0 5.5-4.8 10-10 10Z"/><path d="M2 21c0-3 1.9-5.4 5.1-6C9.5 14.5 12 13 13 12"/></svg>';
    nav.innerHTML = `
      <button type="button" class="fp-bnav-btn" data-bnav="vad">
        <span class="fp-bnav-ico">${bIc("users", 19)}</span>
        <span class="fp-bnav-lbl" id="fpBnavLblVad">Community</span>
      </button>
      <button type="button" class="fp-bnav-btn" data-bnav="news">
        <span class="fp-bnav-ico">${bIc("bolt", 19)}</span>
        <span class="fp-bnav-lbl" id="fpBnavLblNews">60w News</span>
      </button>
      <button type="button" class="fp-bnav-compose" id="fpBnavPostBtn">
        ${bIc("plus", 16)}
        <span id="fpBnavLblPost">Post</span>
      </button>
      <button type="button" class="fp-bnav-btn" data-bnav="crop">
        <span class="fp-bnav-ico">${leafSvg}</span>
        <span class="fp-bnav-lbl" id="fpBnavLblCrop">Crop Guide</span>
      </button>
      <button type="button" class="fp-bnav-btn" id="fpBnavMandiBtn">
        <span class="fp-bnav-ico">${bIc("poll", 19)}</span>
        <span class="fp-bnav-lbl" id="fpBnavLblMandi">Mandi</span>
      </button>
    `;
    appEl.appendChild(nav);
    document.body.classList.add("fp-bnav-ready");

    nav.querySelectorAll("[data-bnav]").forEach(btn => {
      btn.addEventListener("click", () => {
        const target = btn.getAttribute("data-bnav");
        if (window.fpSwitchVertical) window.fpSwitchVertical(target);
      });
    });
    document.getElementById("fpBnavPostBtn")?.addEventListener("click", () => {
      if (window.fpVadSambad && window.fpVadSambad.openComposer) window.fpVadSambad.openComposer("text");
    });
    document.getElementById("fpBnavMandiBtn")?.addEventListener("click", () => {
      if (typeof openSheet === "function") openSheet("mandiSheet");
    });
  }

  /* ---------------- 3. Slim High-Density 2-Row Live Agri-Pulse Bar (Saves ~78px Above Fold!) ---------------- */
  function getTopBreakingHeadline() {
    const isHiBase = (typeof lang !== "undefined" && lang === "hi");
    try {
      const cached = JSON.parse(localStorage.getItem("fp_live_news_v16_3") || "null");
      if (cached && Array.isArray(cached.items) && cached.items.length) {
        const t = cached.items[0].title;
        const raw = typeof t === "object" ? (isHiBase ? (t.hi || t.en) : (t.en || t.hi)) : String(t || "");
        return raw.replace(/&amp;/gi, "&").replace(/&quot;/gi, '"').replace(/&#39;/gi, "'");
      }
    } catch (e) {}
    return document.querySelector("#newsSlidesHost .slide.active .nheadline")?.textContent?.trim()
      || (isHiBase ? "ताज़ा MSP, FPO और कृषि-व्यापार 60w ख़बरें पढ़ें" : "Read today's verified 60-word MSP, FPO & agri-business briefs");
  }

  function ensureCommunityPulseBento() {
    /* v56.5 Spacious Mode: Mandi, Weather & 60w News sit in Bottom Dock / Right Rail — zero top-feed pop-in */
    return;
    const streamTop = document.querySelector("#vadSambadStage .vs-top-stream-bar");
    if (!streamTop) {
      lastBentoSignature = "";
      return;
    }

    const code       = getActiveLangCode();
    const L          = getPivotLabels();
    const mandiQuote = document.getElementById("mandiTickerTxt")?.textContent?.trim() || "Jaipur • Mustard ₹9,135/Q";
    const mandiDelta = document.getElementById("mandiTickerDelta")?.textContent?.trim() || "+₹115";
    const wxQuote    = document.getElementById("wxStripTxt")?.textContent?.replace("›", "").trim() || "22°C • Spray OK";
    const headline   = getTopBreakingHeadline();
    const sig        = `${code}|${mandiQuote}|${mandiDelta}|${wxQuote}|${headline}`;

    let hub = document.getElementById("vsDailyPulseHub");
    if (hub && lastBentoSignature === sig) return;
    lastBentoSignature = sig;

    if (!hub) {
      hub = document.createElement("section");
      hub.id = "vsDailyPulseHub";
      hub.className = "vs-pulse-ribbon-v40";
      hub.setAttribute("data-no-3dswipe", "1");
      streamTop.insertAdjacentElement("beforebegin", hub);
    }

    hub.innerHTML = `
      <button type="button" class="vs-pr-chip mandi" id="vsPulseMandiBtn">
        <i class="vs-pt-dot"></i>
        <span>${esc(mandiQuote)}</span>
        <b>${esc(mandiDelta)}</b>
      </button>
      <button type="button" class="vs-pr-chip wx" id="vsPulseWxBtn">
        <span>🌦️</span>
        <span class="vs-pt-main">${esc(wxQuote)}</span>
      </button>
      <button type="button" class="vs-pr-chip news" id="vsPulseNewsBtn">
        <b class="vs-pw-tag">⚡ 60W</b>
        <span class="vs-pw-txt">${esc(headline.slice(0, 56))}${headline.length > 56 ? "…" : ""}</span>
      </button>
    `;

    document.getElementById("vsPulseMandiBtn")?.addEventListener("click", () => typeof openSheet === "function" && openSheet("mandiSheet"));
    document.getElementById("vsPulseWxBtn")?.addEventListener("click", () => typeof openSheet === "function" && openSheet("weatherSheet"));
    document.getElementById("vsPulseNewsBtn")?.addEventListener("click", () => window.fpSwitchVertical && window.fpSwitchVertical("news"));

    if (window.fpIndicLang && window.fpIndicLang.isRegionalActive && window.fpIndicLang.isRegionalActive()) {
      window.fpIndicLang.refreshNow(20);
    }
  }

  /* ---------------- 4. Cross-Vertical Bridges & Multilingual UI Sync ---------------- */
  window.fpOpenCropInCommunity = function(targetCropId) {
    if (targetCropId && typeof cropId !== "undefined") cropId = targetCropId;
    if (window.fpVadSambad) {
      window.fpVadSambad.openFilter("all");
      setTimeout(() => {
        document.querySelector('#vadSambadStage [data-vs-sf="mycrop"]')?.click();
      }, 45);
    }
  };

  function injectCrossVerticalBridges() {
    const L = getPivotLabels();

    document.querySelectorAll("#stageWrap .meta-pills").forEach(box => {
      let btn = box.querySelector(".fp-crop-comm-bridge");
      if (!btn) {
        btn = document.createElement("button");
        btn.type = "button";
        btn.className = "fp-xbridge-pill fp-crop-comm-bridge";
        btn.addEventListener("click", e => {
          e.stopPropagation();
          window.fpOpenCropInCommunity(typeof cropId !== "undefined" ? cropId : "");
        });
        box.appendChild(btn);
      }
      if (btn.textContent !== L.askPeers) btn.textContent = L.askPeers;
    });

    document.querySelectorAll("#newsSlidesHost .slide").forEach(slide => {
      const takeBox = slide.querySelector(".ntake-box");
      if (!takeBox) return;
      let dBtn = takeBox.querySelector(".fp-news-comm-bridge");
      if (!dBtn) {
        dBtn = document.createElement("button");
        dBtn.type = "button";
        dBtn.className = "fp-xbridge-pill fp-news-comm-bridge";
        dBtn.addEventListener("click", e => {
          e.stopPropagation();
          const hTxt = slide.querySelector(".nheadline")?.textContent?.trim() || "";
          const sTxt = slide.querySelector(".nsrc-badge")?.textContent?.replace("✓", "").trim() || "60w News";
          if (window.fpVadSambad && window.fpVadSambad.openComposerWithPreset) {
            window.fpVadSambad.openComposerWithPreset("text", {
              text: `📰 ${hTxt} (${sTxt})\n\nWhat is your field view on this? #AgriNews`
            });
          }
        });
        takeBox.appendChild(dBtn);
      }
      if (dBtn.textContent !== L.discuss) dBtn.textContent = L.discuss;
    });
  }

  function syncPivotUI() {
    if (syncBusy) return;
    syncBusy = true;
    try {
      if (isAppAlreadyInstalled()) document.body.classList.add("fp-is-installed");
      enforceCanonicalVerticalOrder();
      mountMobileBottomDock();

      const curV = document.body.getAttribute("data-vertical") || "vad";
      const L = getPivotLabels();

      const setTxt = (id, val) => { const el = document.getElementById(id); if (el && val && el.textContent !== val) el.textContent = val; };
      setTxt("fpBnavLblVad", L.comm);
      setTxt("fpBnavLblNews", L.news);
      setTxt("fpBnavLblPost", L.post);
      setTxt("fpBnavLblCrop", L.crop);
      setTxt("fpBnavLblMandi", L.mandi);

      /* Sync Main-UI Top Install Pill, Quick Drawer Install Card & Desktop Left-Rail Install Card */
      setTxt("topInstallLbl", L.appShort);
      setTxt("uqdInstallTitle", L.installApp);
      setTxt("uqdInstallSub", L.installSub);
      setTxt("uqdShareLbl", L.share);
      setTxt("fpdInstallTitle", L.installApp);
      setTxt("fpdInstallSub", L.installSub);

      const vCnt = document.getElementById("fpVadCntBadge")?.textContent?.trim() || "";
      const nCnt = document.getElementById("fpNewsCntBadge")?.textContent?.trim() || "";
      if (vCnt) setTxt("fpBnavCntVad", vCnt);
      if (nCnt) setTxt("fpBnavCntNews", nCnt);

      const mandiOpen = Boolean(document.getElementById("mandiSheet")?.classList.contains("open"));
      document.querySelectorAll("#fpBottomDock [data-bnav]").forEach(b => {
        b.classList.toggle("on", !mandiOpen && b.getAttribute("data-bnav") === curV);
      });
      document.getElementById("fpBnavMandiBtn")?.classList.toggle("on", mandiOpen);

      const dockEl = document.getElementById("fpBottomDock");
      if (dockEl) {
        const isReels = curV === "vad" && document.getElementById("vadSambadStage")?.classList.contains("reels-mode");
        dockEl.classList.toggle("dark-reels", Boolean(isReels));
      }

      ensureCommunityPulseBento();
      injectCrossVerticalBridges();
    } finally {
      Promise.resolve().then(() => { syncBusy = false; });
    }
  }
  window._fpSyncPivotUINow = syncPivotUI;
  window.addEventListener("fp:storechange", () => syncPivotUI());

  function bootPivotAndSmartInstallV35() {
    ensureSmartInstallModalDOM();
    enforceCanonicalVerticalOrder();
    mountMobileBottomDock();
    syncPivotUI();

    /* If user arrived via #install=1 breakout link in Chrome, show 1-tap install bar or modal */
    const initH = (window.location.hash || "") + "&" + (window._fpEntryHash || "");
    if (/install=1/i.test(initH) && !isAppAlreadyInstalled()) {
      setTimeout(() => {
        if (window._fpDeferredPrompt || (typeof deferredInstallPrompt !== "undefined" && deferredInstallPrompt)) {
          document.getElementById("fpInstallToastBar")?.classList.add("show");
        } else {
          renderSmartInstallModalBody();
          document.getElementById("fpInstallAppSheet")?.classList.add("open");
        }
      }, 450);
    }

    if (typeof MutationObserver !== "undefined") {
      let tmr = null;
      new MutationObserver(mutations => {
        if (syncBusy) return;
        let relevant = false;
        for (let i = 0; i < mutations.length; i++) {
          const m = mutations[i];
          const t = m.target && m.target.nodeType === 1 ? m.target : (m.target ? m.target.parentElement : null);
          if (!t) continue;
          if (t.closest && t.closest(".vs-reel-timer, .vs-reel-prog-fill, .vr-prog-fill, #toast, #vsDailyPulseHub, #fpBottomDock, #fpInstallAppSheet, #fpInstallToastBar")) continue;
          relevant = true;
          break;
        }
        if (!relevant) return;
        clearTimeout(tmr);
        tmr = setTimeout(syncPivotUI, 55);
      }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-vertical", "class"] });
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bootPivotAndSmartInstallV35);
  else bootPivotAndSmartInstallV35();
})();

/* =======================================================================
   FASAL PANNA v36.0 — INTERNAL REEL SHARING, LOGGED-IN IDENTITY DETAILS
   & VERIFICATION-FREE GLOBAL USERBASE DISCOVERY
   ======================================================================= */
(function initFasalPannaInternalShareAndOpenDiscoveryV36() {
  const STATE_EXPAND = {
    RJ: "rajasthan राजस्थान", PB: "punjab पंजाब", HR: "haryana हरियाणा", UP: "uttar pradesh उत्तर प्रदेश",
    MP: "madhya pradesh मध्य प्रदेश", MH: "maharashtra महाराष्ट्र", GJ: "gujarat गुजरात", BR: "bihar बिहार",
    WB: "west bengal पश्चिम बंगाल", TN: "tamil nadu तमिलनाडु", TG: "telangana तेलंगाना", TE: "telangana तेलंगाना",
    AP: "andhra pradesh आंध्र प्रदेश", KA: "karnataka कर्नाटक", KL: "kerala केरल", OR: "odisha ओडिशा",
    OD: "odisha ओडिशा", AS: "assam असम", JH: "jharkhand झारखंड", CG: "chhattisgarh छत्तीसगढ़",
    CT: "chhattisgarh छत्तीसगढ़", UK: "uttarakhand उत्तराखंड", UT: "uttarakhand उत्तराखंड",
    HP: "himachal pradesh हिमाचल", JK: "jammu kashmir जम्मू कश्मीर", DL: "delhi नई दिल्ली",
    GA: "goa गोवा", CH: "chandigarh चंडीगढ़", PY: "puducherry पुडुचेरी", TR: "tripura त्रिपुरा",
    MN: "manipur मणिपुर", ML: "meghalaya मेघालय", MZ: "mizoram मिजोरम", NL: "nagaland नागालैंड",
    AR: "arunachal अरुणाचल", SK: "sikkim सिक्किम", LA: "ladakh लद्दाख"
  };

  const SHARE_TAG_RE = /\[\[FP_SHARE:(\{[\s\S]*?\})\]\]\s*/;
  let activeSharePostId = "";
  let ishSearchQuery = "";
  let ishRemoteTimer = null;
  let sentPeersInSession = {};
  let cloudProfileSynced = false;

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function isHi() {
    return (typeof lang !== "undefined" && lang === "hi");
  }

  /* ---------------- 1. Verification-Free User Search & Legacy Profile Bridge ---------------- */
  window.fpAdoptLegacyFarmerProfile = function(profObj) {
    if (!profObj || !profObj.name || !window.fpVadSambad) return;
    const cur = window.fpVadSambad.getProfile ? window.fpVadSambad.getProfile() : null;
    if (cur && cur.name) return;
    cloudProfileSynced = false;
    setTimeout(ensureMyProfileSyncedToGlobalDirectory, 120);
  };

  function unlockVerificationFreeDiscoveryAndDm() {
    if (!window.fpVadSambad) return;

    if (typeof window.fpVadSambad.isVerified === "function" && !window.fpVadSambad._v36Unlocked) {
      window.fpVadSambad.isOtpVerified = window.fpVadSambad.isVerified;
      window.fpVadSambad.isVerified = function() {
        const me = window.fpVadSambad.getProfile ? window.fpVadSambad.getProfile() : null;
        return Boolean(me && me.name);
      };
      window.fpVadSambad._v36Unlocked = true;
    }

    /* Search ALL unverified & verified profiles with 36-State code expansion (RJ -> Rajasthan) */
    window.fpVadSambad.searchPeersLocal = function(rawQ, roleFilt) {
      const q = String(rawQ || "").trim().toLowerCase().replace(/^@+/, "");
      const rf = String(roleFilt || "all").toLowerCase();
      const me = window.fpVadSambad.getProfile ? window.fpVadSambad.getProfile() : null;
      const peers = (window.fpVadSambad.getPeers ? window.fpVadSambad.getPeers() : []).slice();

      try {
        const p14 = JSON.parse(localStorage.getItem("fp_user_profile_v14") || "null");
        if (p14 && p14.name && !peers.some(x => x.uid === p14.uid || x.name === p14.name)) {
          peers.unshift({
            uid: p14.uid || "local_me",
            username: window.fpVadSambad.normalizeHandle("", p14.name, p14.uid || "me"),
            name: p14.name,
            role: String(p14.role || "farmer").toLowerCase(),
            position: [p14.crops, p14.village || p14.district].filter(Boolean).join(" • "),
            location: [p14.district, p14.state].filter(Boolean).join(", "),
            crops: p14.crops || "",
            avatar: "./icon-192.png",
            verified: false
          });
        }
      } catch (e) {}

      const filtered = peers.filter(m => {
        if (!m || !m.name) return false;
        if (rf && rf !== "all" && String(m.role || "").toLowerCase() !== rf) return false;
        if (!q) return true;
        const h = window.fpVadSambad.normalizeHandle(m.username, m.name, m.uid);
        const loc = String(m.location || "");
        const stCode = (loc.split(",")[1] || "").trim().toUpperCase();
        const stFull = STATE_EXPAND[stCode] || "";
        const hay = `${h} ${m.name || ""} ${m.role || ""} ${m.position || ""} ${loc} ${stFull} ${m.crops || ""}`.toLowerCase();
        return hay.includes(q);
      });

      filtered.sort((a, b) => {
        const aMe = Boolean(me && a.uid === me.uid);
        const bMe = Boolean(me && b.uid === me.uid);
        if (aMe !== bMe) return aMe ? -1 : 1;
        if (q) {
          const ah = window.fpVadSambad.normalizeHandle(a.username, a.name, a.uid);
          const bh = window.fpVadSambad.normalizeHandle(b.username, b.name, b.uid);
          const aPre = ah.startsWith(q) || String(a.name || "").toLowerCase().startsWith(q);
          const bPre = bh.startsWith(q) || String(b.name || "").toLowerCase().startsWith(q);
          if (aPre !== bPre) return aPre ? -1 : 1;
        }
        return 0;
      });
      return filtered;
    };

    window.fpVadSambad.fetchRemoteUsersLive = async function(queryStr, onDone) {
      if (!navigator.onLine || !window.fpVadSambad.postGas) return;
      try {
        const res = await window.fpVadSambad.postGas({ action: "vs_user_search", q: String(queryStr || "").trim() }, 9000);
        if (res && res.ok && Array.isArray(res.users)) {
          const curDir = Array.isArray(window._vsRemoteDirectory) ? window._vsRemoteDirectory : [];
          const byUid = {};
          curDir.concat(res.users).forEach(u => { if (u && u.uid && u.name) byUid[u.uid] = u; });
          window._vsRemoteDirectory = Object.values(byUid);
          try { localStorage.setItem("fp_vs_directory_v26", JSON.stringify(window._vsRemoteDirectory)); } catch (e) {}
          if (typeof onDone === "function") onDone(res.users);
        }
      } catch (e) {}
    };
  }

  async function ensureMyProfileSyncedToGlobalDirectory() {
    if (cloudProfileSynced || !window.fpVadSambad || !navigator.onLine) return;
    const me = window.fpVadSambad.getProfile ? window.fpVadSambad.getProfile() : null;
    if (me && me.name) {
      cloudProfileSynced = true;
      const handle = window.fpVadSambad.normalizeHandle(me.username, me.name, me.uid);
      const curDir = Array.isArray(window._vsRemoteDirectory) ? window._vsRemoteDirectory : [];
      if (!curDir.some(u => u && u.uid === me.uid)) {
        curDir.unshift(Object.assign({}, me, { username: handle }));
        window._vsRemoteDirectory = curDir;
      }
      const parts = String(me.location || "Jaipur, RJ").split(",");
      await window.fpVadSambad.postGas({
        action: "vs_profile_upsert",
        uid: me.uid,
        accountToken: me.accountToken || "",
        pinHash: me.pinHash || "",
        username: handle,
        name: me.name,
        role: me.role || "farmer",
        position: me.position || "Community Member",
        crops: me.crops || "",
        district: (parts[0] || "").trim(),
        state: (parts[1] || "RJ").trim(),
        avatar: me.avatar || "",
        whatsapp: me.whatsapp || "",
        linkedin: me.linkedin || "",
        youtube: me.youtube || "",
        social: me.social || "",
        prefs: me.prefs || { locked: true, hidePhone: false, allowDm: true }
      }, 14000);
    }
    if (window.fpVadSambad.fetchRemoteUsersLive) {
      window.fpVadSambad.fetchRemoteUsersLive("", () => {
        if (document.getElementById("searchSheet")?.classList.contains("open") && typeof window.renderSearchList === "function") {
          window.renderSearchList._fromRemote = true;
          window.renderSearchList();
          window.renderSearchList._fromRemote = false;
        }
      });
    }
  }

  /* ---------------- 2. Surface Logged-In Person Details Across Main UI ---------------- */
  function syncLoggedInPersonDetailsUI() {
    if (!window.fpVadSambad) return;
    const hi = isHi();
    const me = window.fpVadSambad.getProfile ? window.fpVadSambad.getProfile() : null;

    /* A. Top-Right Avatar Drawer (#upperQuickDrawer) Live Logged-In Person Card */
    const drawer = document.getElementById("upperQuickDrawer");
    const grid   = drawer?.querySelector(".uqd-grid");
    if (drawer && grid) {
      let card = document.getElementById("uqdLoggedPersonCard");
      if (!card) {
        card = document.createElement("div");
        card.id = "uqdLoggedPersonCard";
        card.className = "uqd-me-card";
        grid.insertAdjacentElement("beforebegin", card);
      }
      if (me && me.name) {
        const h = window.fpVadSambad.normalizeHandle(me.username, me.name, me.uid);
        const sig = `${me.uid}|${me.name}|${h}|${me.location}|${me.verified}|${hi}`;
        if (card.getAttribute("data-sig") !== sig) {
          card.setAttribute("data-sig", sig);
          card.innerHTML = `
            <div class="uqd-me-top">
              <img class="uqd-me-av" src="${esc(me.avatar || "./icon-192.png")}" alt="">
              <div style="min-width:0;flex:1">
                <div class="uqd-me-name">
                  <span>${esc(me.name)}</span>
                  <span class="uqd-me-status">${me.verified ? "✓ Verified" : (hi ? "🟢 लॉग-इन" : "🟢 Logged In")}</span>
                </div>
                <div class="uqd-me-handle">@${esc(h)}</div>
                <div class="uqd-me-meta">${esc(me.position || me.role || "Member")} • 📍 ${esc(me.location || "India")}</div>
              </div>
            </div>
            <div class="uqd-me-acts" style="grid-template-columns:1.1fr 1fr .85fr">
              <button type="button" class="uqd-me-btn pri" id="uqdOpenMyInboxBtn">💬 ${hi ? "मेरा इनबॉक्स" : "My Inbox"}</button>
              <button type="button" class="uqd-me-btn" id="uqdViewMyCardBtn">🪪 ${hi ? "प्रोफ़ाइल" : "Profile"}</button>
              <button type="button" class="uqd-me-btn" id="uqdEditMyProfBtn">✏️ ${hi ? "बदलें" : "Edit"}</button>
            </div>
          `;
          document.getElementById("uqdOpenMyInboxBtn")?.addEventListener("click", () => {
            window.closeUpperQuickDrawer && window.closeUpperQuickDrawer();
            window.fpOpenDmInbox && window.fpOpenDmInbox();
          });
          document.getElementById("uqdViewMyCardBtn")?.addEventListener("click", () => {
            window.closeUpperQuickDrawer && window.closeUpperQuickDrawer();
            window.fpVadSambad.openMember(me.uid);
          });
          document.getElementById("uqdEditMyProfBtn")?.addEventListener("click", () => {
            window.closeUpperQuickDrawer && window.closeUpperQuickDrawer();
            window.fpVadSambad.openIdentity("profile");
          });
        }
        const tEl = document.getElementById("uqdIdTitle");
        const sEl = document.getElementById("uqdIdSub");
        if (tEl) tEl.textContent = `@${h}`;
        if (sEl) sEl.textContent = me.name;
      } else if (card.getAttribute("data-sig") !== "guest") {
        card.setAttribute("data-sig", "guest");
        card.innerHTML = `
          <div style="font-size:.77rem;font-weight:850;color:#0f172a">${hi ? "👤 अभी कोई प्रोफ़ाइल लॉग-इन नहीं है" : "👤 Not Signed In Yet"}</div>
          <div class="uqd-me-acts">
            <button type="button" class="uqd-me-btn pri" id="uqdClaimNowBtn">⚡ ${hi ? "@username बनाएं" : "Claim @username"}</button>
            <button type="button" class="uqd-me-btn" id="uqdSignInNowBtn">🔑 ${hi ? "साइन-इन" : "Sign In"}</button>
          </div>
        `;
        document.getElementById("uqdClaimNowBtn")?.addEventListener("click", () => {
          window.closeUpperQuickDrawer && window.closeUpperQuickDrawer();
          window.fpVadSambad.openIdentity("profile");
        });
        document.getElementById("uqdSignInNowBtn")?.addEventListener("click", () => {
          window.closeUpperQuickDrawer && window.closeUpperQuickDrawer();
          window.fpVadSambad.openIdentity("login");
        });
      }
    }

    /* B. Guest-Only Compact Join/Sign-In Strip (Hidden When Already Signed In to Keep Mobile Feed Clean!) */
    const compTop = document.querySelector("#vadSambadStage .vs-top-stream-bar");
    if (compTop) {
      let bar = document.getElementById("vsWhoAmIBar");
      if (me && me.name) {
        if (bar) { bar.style.display = "none"; bar.setAttribute("data-sig", "hidden_authed"); }
      } else {
        if (!bar) {
          bar = document.createElement("div");
          bar.id = "vsWhoAmIBar";
          bar.className = "vs-whoami-bar";
          bar.setAttribute("data-no-3dswipe", "1");
          compTop.insertAdjacentElement("afterbegin", bar);
        }
        bar.style.display = "flex";
        if (bar.getAttribute("data-sig") !== ("guest_" + hi)) {
          bar.setAttribute("data-sig", "guest_" + hi);
          bar.innerHTML = `
            <div class="vs-whoami-left"><span>🪪</span><span>${hi ? "जुड़ें या अपने @username में साइन-इन करें" : "Join Community or Sign In"}</span></div>
            <div class="vs-whoami-btns">
              <button type="button" class="vs-whoami-pill" style="background:#2563eb;color:#fff;border-color:#2563eb" id="vsWhoClaimBtn">⚡ ${hi ? "साइन-अप" : "Sign Up"}</button>
              <button type="button" class="vs-whoami-pill" id="vsWhoSignInBtn">🔑 ${hi ? "साइन-इन" : "Sign In"}</button>
            </div>
          `;
          document.getElementById("vsWhoClaimBtn")?.addEventListener("click", () => window.fpVadSambad.openIdentity("profile"));
          document.getElementById("vsWhoSignInBtn")?.addEventListener("click", () => window.fpVadSambad.openIdentity("login"));
        }
      }
    }

    /* C. Enrich Own Member Profile Sheet (#vsMemberCardHost) with Full Saved Details Table */
    const memHost = document.getElementById("vsMemberCardHost");
    const editMeBtn = document.getElementById("vsEditMeFromCardBtn");
    if (memHost && editMeBtn && me && me.name && !memHost.querySelector(".vs-my-details-box")) {
      const h = window.fpVadSambad.normalizeHandle(me.username, me.name, me.uid);
      const dBox = document.createElement("div");
      dBox.className = "vs-my-details-box";
      dBox.innerHTML = `
        <div style="font-size:.67rem;font-weight:900;color:#2563eb;text-transform:uppercase;margin-bottom:4px">🪪 ${hi ? "आपका लॉग-इन खाता विवरण" : "Your Logged-In Profile Details"}</div>
        <div class="vs-mdb-row"><span>${hi ? "नाम" : "Display Name"}</span><strong>${esc(me.name)}</strong></div>
        <div class="vs-mdb-row"><span>@username</span><strong>@${esc(h)}</strong></div>
        <div class="vs-mdb-row"><span>${hi ? "भूमिका व परिचय" : "Role & Bio"}</span><strong>${esc(me.position || me.role || "Member")}</strong></div>
        <div class="vs-mdb-row"><span>${hi ? "क्षेत्र / शहर" : "Region / City"}</span><strong>${esc(me.location || "India")}</strong></div>
        <div class="vs-mdb-row"><span>${hi ? "प्रमुख फ़सलें" : "Primary Crops"}</span><strong>${esc(me.crops || (hi ? "जोड़ें →" : "Add crops →"))}</strong></div>
        <div class="vs-mdb-row"><span>${hi ? "खोज दृश्यता" : "Search Visibility"}</span><strong>${esc(me.email || me.mobile || me.whatsapp || (hi ? "सभी सदस्यों को दृश्यमान (Open)" : "Visible in User Search (No OTP Needed)"))}</strong></div>
      `;
      editMeBtn.parentElement?.insertAdjacentElement("beforebegin", dBox);
    }
  }

  /* ---------------- 3. Internal Reel & Post Sharing Drawer + Playable DM Cards ---------------- */
  function ensureInternalShareModalDOM() {
    if (document.getElementById("vsInternalShareSheet")) return;
    const host = document.createElement("div");
    host.style.display = "contents";
    host.innerHTML = `
      <div class="sheet-backdrop vs-pop-backdrop" id="vsInternalShareSheet" onclick="if(event.target===this)this.classList.remove('open')">
        <div class="sheet vs-pop-box vs-ish-modal">
          <div class="vs-pop-hdr">
            <div>
              <h3 style="font-size:.93rem;font-weight:900;color:#fff" id="vsIshTitle">✈️ Send Internally on Fasal Panna</h3>
              <div style="font-size:.68rem;color:#bfdbfe;margin-top:1px" id="vsIshSub">Send directly to any community peer or share to Feed</div>
            </div>
            <button type="button" class="vs-pop-close" onclick="document.getElementById('vsInternalShareSheet').classList.remove('open')">✕</button>
          </div>
          <div style="padding:11px 12px 13px">
            <div class="vs-ish-preview" id="vsIshPreviewBox"></div>
            <input type="text" class="vs-ish-note" id="vsIshNoteInp" placeholder="Add a personal message (optional)..." maxlength="220">
            <div class="vs-ps-inp-wrap" style="margin-bottom:8px">
              <span>🔍</span>
              <input type="search" id="vsIshSearchInp" placeholder="Search @username, name, district, state, or crop...">
            </div>
            <div class="vs-ish-peers" id="vsIshPeersList"></div>
            <div class="vs-ish-extbar">
              <button type="button" class="vs-ish-ebtn" id="vsIshRepostFeedBtn">🔁 <span>To Feed</span></button>
              <button type="button" class="vs-ish-ebtn" id="vsIshCopyLinkBtn">🔗 <span>Copy Link</span></button>
              <button type="button" class="vs-ish-ebtn" id="vsIshWhatsAppBtn">💬 <span>WhatsApp</span></button>
              <button type="button" class="vs-ish-ebtn" id="vsIshNativeBtn">📲 <span>More</span></button>
            </div>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(host);

    document.getElementById("vsIshSearchInp")?.addEventListener("input", e => {
      ishSearchQuery = e.target.value || "";
      renderInternalSharePeerList();
      clearTimeout(ishRemoteTimer);
      const qClean = ishSearchQuery.trim();
      if (qClean.length >= 1 && window.fpVadSambad?.fetchRemoteUsersLive) {
        ishRemoteTimer = setTimeout(() => {
          window.fpVadSambad.fetchRemoteUsersLive(qClean, () => renderInternalSharePeerList());
        }, 240);
      }
    });
  }

  function findPostById(postId) {
    const all = (window.fpVadSambad && window.fpVadSambad.getPosts) ? window.fpVadSambad.getPosts() : [];
    return all.find(x => x && x.id === postId) || null;
  }

  function getPostTextPlain(p) {
    if (!p) return "";
    if (p.text && typeof p.text === "object") return (isHi() ? p.text.hi : p.text.en) || p.text.en || p.text.hi || "";
    return String(p.text || "");
  }

  function sendPostInternallyToPeer(postObj, targetPeer) {
    if (!postObj || !targetPeer || !window.fpVadSambad) return false;
    const me = window.fpVadSambad.getProfile ? window.fpVadSambad.getProfile() : null;
    if (!me || !me.name) {
      document.getElementById("vsInternalShareSheet")?.classList.remove("open");
      window.fpVadSambad.openIdentity("profile");
      if (typeof showToast === "function") {
        showToast(isHi() ? "रील भेजने हेतु 5 सेकंड में अपना @username चुनें" : "Set your @username in 5 seconds to send Reels internally");
      }
      return false;
    }

    const isReel = Boolean(window.fpCommunityReels && window.fpCommunityReels.isReelPost && window.fpCommunityReels.isReelPost(postObj));
    const authorH = window.fpVadSambad.normalizeHandle(postObj.username, postObj.authorName, postObj.uid);
    const note = (document.getElementById("vsIshNoteInp")?.value || "").trim();
    const songOnlyTitle = (postObj.musicTrack && postObj.musicTrack.title) ? String(postObj.musicTrack.title).trim() : "";
    const shareMeta = {
      id: postObj.id,
      kind: isReel ? "reel" : "post",
      author: "@" + authorH,
      song: songOnlyTitle,
      cap: getPostTextPlain(postObj).slice(0, 110)
    };
    const payloadText = `[[FP_SHARE:${JSON.stringify(shareMeta)}]]` + (note ? `\n${note}` : "");

    if (typeof window.fpSendDirectPayloadToPeer === "function") {
      window.fpSendDirectPayloadToPeer(targetPeer, payloadText);
    }

    postObj.shares = Number(postObj.shares || 0) + 1;
    if (window.fpVadSambad.postGas) {
      window.fpVadSambad.postGas({ action: "vs_engage", kind: "share", postId: postObj.id });
    }
    if (typeof showToast === "function") {
      const toH = window.fpVadSambad.normalizeHandle(targetPeer.username, targetPeer.name, targetPeer.uid);
      showToast(isHi() ? `✈️ @${toH} को इन-ऐप संदेश में भेजा गया!` : `✈️ Sent internally to @${toH}!`);
    }
    return true;
  }

  function renderInternalSharePeerList() {
    const listEl = document.getElementById("vsIshPeersList");
    if (!listEl || !window.fpVadSambad) return;
    const hi = isHi();
    const me = window.fpVadSambad.getProfile ? window.fpVadSambad.getProfile() : null;
    const postObj = findPostById(activeSharePostId);
    const peers = window.fpVadSambad.searchPeersLocal(ishSearchQuery, "all")
      .filter(p => !me || p.uid !== me.uid)
      .slice(0, 25);

    if (!peers.length) {
      listEl.innerHTML = `<div style="padding:18px;text-align:center;color:#64748b;font-size:.77rem">${hi ? "कोई सदस्य नहीं मिला — दूसरा नाम या @username लिखें।" : "No members matched — try another @username, name, or district."}</div>`;
      return;
    }

    listEl.innerHTML = peers.map(p => {
      const h = window.fpVadSambad.normalizeHandle(p.username, p.name, p.uid);
      const sentKey = `${activeSharePostId}::${p.uid}`;
      const isSent = Boolean(sentPeersInSession[sentKey]);
      return `
        <div class="vs-ish-peer">
          <div class="vs-ish-pleft" data-ish-open-prof="${esc(p.uid)}">
            <img src="${esc(p.avatar || "./icon-192.png")}" alt="">
            <div style="min-width:0">
              <div class="vs-ish-pname">${esc(p.name)} ${p.verified ? "✓" : ""}${window._fpIsFollowedConn && window._fpIsFollowedConn(p.uid) ? `<span class="vs-ish-conn-tag">${hi ? "🤝 जुड़ाव" : "🤝 Connection"}</span>` : ""}</div>
              <div class="vs-ish-psub">@${esc(h)} • 📍 ${esc(p.location || "India")}</div>
            </div>
          </div>
          <button type="button" class="vs-ish-send ${isSent ? "sent" : ""}" data-ish-send-uid="${esc(p.uid)}">
            ${isSent ? (hi ? "✓ भेजा • चैट →" : "✓ Sent • Chat →") : (hi ? "✈️ भेजें" : "✈️ Send")}
          </button>
        </div>`;
    }).join("");

    listEl.querySelectorAll("[data-ish-send-uid]").forEach(btn => {
      btn.addEventListener("click", () => {
        const uid = btn.getAttribute("data-ish-send-uid");
        const peer = peers.find(x => x.uid === uid);
        if (!peer || !postObj) return;
        const sentKey = `${activeSharePostId}::${uid}`;
        if (sentPeersInSession[sentKey]) {
          document.getElementById("vsInternalShareSheet")?.classList.remove("open");
          window.fpOpenDirectChatWith && window.fpOpenDirectChatWith(peer);
          return;
        }
        if (sendPostInternallyToPeer(postObj, peer)) {
          sentPeersInSession[sentKey] = true;
          renderInternalSharePeerList();
        }
      });
    });

    listEl.querySelectorAll("[data-ish-open-prof]").forEach(el => {
      el.addEventListener("click", () => {
        document.getElementById("vsInternalShareSheet")?.classList.remove("open");
        window.fpVadSambad.openMember(el.getAttribute("data-ish-open-prof"));
      });
    });
  }

  window.fpOpenInternalShareStudio = function(postId) {
    const p = findPostById(postId);
    if (!p || !window.fpVadSambad) return;
    ensureInternalShareModalDOM();
    activeSharePostId = postId;
    ishSearchQuery = "";

    const hi = isHi();
    const isReel = Boolean(window.fpCommunityReels && window.fpCommunityReels.isReelPost && window.fpCommunityReels.isReelPost(p));
    const authorH = window.fpVadSambad.normalizeHandle(p.username, p.authorName, p.uid);
    const plainTxt = getPostTextPlain(p);
    const directUrl = `https://fasalpanna.in/#tab=community&post=${encodeURIComponent(p.id)}`;

    document.getElementById("vsIshTitle").textContent = isReel
      ? (hi ? "🎬 रील को इन-ऐप साथियों को भेजें" : "🎬 Send Reel to Fasal Panna Peers")
      : (hi ? "✈️ पोस्ट को इन-ऐप साथियों को भेजें" : "✈️ Send Post to Fasal Panna Peers");

    document.getElementById("vsIshPreviewBox").innerHTML = `
      <span class="vs-ish-badge">${isReel ? "🎬 REEL" : "📝 POST"}</span>
      <div style="min-width:0;flex:1">
        <div style="font-size:.73rem;font-weight:850;color:#0f172a">@${esc(authorH)} • ${esc(p.authorName || "Member")}</div>
        <div style="font-size:.69rem;color:#475569;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(plainTxt || "Field Reel on Fasal Panna")}</div>
      </div>
    `;

    const sInp = document.getElementById("vsIshSearchInp");
    const nInp = document.getElementById("vsIshNoteInp");
    if (sInp) sInp.value = "";
    if (nInp) nInp.value = "";

    renderInternalSharePeerList();
    if (window.fpVadSambad.fetchRemoteUsersLive) {
      window.fpVadSambad.fetchRemoteUsersLive("", () => renderInternalSharePeerList());
    }

    document.getElementById("vsIshRepostFeedBtn").onclick = () => {
      document.getElementById("vsInternalShareSheet")?.classList.remove("open");
      window.fpVadSambad.openComposerWithPreset("text", {
        text: `${isReel ? "🎬" : "🔁"} Via @${authorH}: "${plainTxt.slice(0, 140)}"\n\n`
      });
    };
    document.getElementById("vsIshCopyLinkBtn").onclick = async () => {
      try {
        await navigator.clipboard.writeText(directUrl);
        if (typeof showToast === "function") showToast(hi ? "✓ लिंक कॉपी हो गया!" : "✓ Direct Reel/Post link copied!");
      } catch (e) {}
    };
    document.getElementById("vsIshWhatsAppBtn").onclick = () => {
      const msg = `*${p.authorName}* (@${authorH})\n${plainTxt}\n\n🌐 ${directUrl}`;
      window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
    };
    document.getElementById("vsIshNativeBtn").onclick = () => {
      if (navigator.share) {
        navigator.share({ title: `${p.authorName} (@${authorH}) — Fasal Panna`, text: plainTxt, url: directUrl }).catch(() => {});
      } else {
        document.getElementById("vsIshCopyLinkBtn").click();
      }
    };

    document.getElementById("vsInternalShareSheet")?.classList.add("open");
  };

  function hydrateSharedReelCardsInDmThread() {
    const box = document.getElementById("dmThreadBox");
    if (!box) return;
    box.querySelectorAll(".dm-bubble").forEach(bub => {
      if (bub.getAttribute("data-v36-hydrated") === "1") return;
      const bodyDiv = bub.firstElementChild;
      if (!bodyDiv) return;
      const raw = bodyDiv.textContent || "";
      const m = raw.match(SHARE_TAG_RE);
      if (!m) return;
      bub.setAttribute("data-v36-hydrated", "1");
      let meta = null;
      try { meta = JSON.parse(m[1]); } catch (e) {}
      if (!meta || !meta.id) return;
      const noteTxt = raw.replace(SHARE_TAG_RE, "").trim();
      const isReel = meta.kind === "reel";
      bodyDiv.innerHTML = `
        <div class="dm-reel-card" data-dm-open-shared="${esc(meta.id)}" data-dm-shared-kind="${esc(meta.kind)}">
          <div class="dm-rc-top">
            <span class="dm-rc-tag">${isReel ? "🎬 REEL" : "📝 POST"}</span>
            <span class="dm-rc-auth">${esc(meta.author || "@member")}</span>
          </div>
          <div class="dm-rc-cap">${esc(meta.cap || "Shared on Fasal Panna")}</div>
          <span class="dm-rc-play">${isReel ? (isHi() ? "▶ रील चलाएं" : "▶ Watch Reel") : (isHi() ? "↗ पोस्ट खोलें" : "↗ Open Post")}</span>
        </div>
        ${noteTxt ? `<div style="margin-top:4px">${esc(noteTxt)}</div>` : ""}
      `;
      bodyDiv.querySelector("[data-dm-open-shared]")?.addEventListener("click", () => {
        document.getElementById("vsDmSheet")?.classList.remove("open");
        if (isReel && window.fpCommunityReels && window.fpCommunityReels.openPostInReels) {
          window.fpCommunityReels.openPostInReels(meta.id);
        } else if (window.fpVadSambad && window.fpVadSambad.focusPost) {
          window.fpVadSambad.focusPost(meta.id, false);
        }
      });
    });
  }

  function bootV36() {
    unlockVerificationFreeDiscoveryAndDm();
    syncLoggedInPersonDetailsUI();
    setTimeout(ensureMyProfileSyncedToGlobalDirectory, 400);

    document.addEventListener("click", e => {
      const shareBtn = e.target.closest("[data-rshare], [data-act-share]");
      if (!shareBtn) return;
      const pid = shareBtn.getAttribute("data-rshare") || shareBtn.getAttribute("data-act-share");
      if (!pid) return;
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      window.fpOpenInternalShareStudio(pid);
    }, true);

    if (typeof MutationObserver !== "undefined") {
      let uiTmr = null;
      new MutationObserver(mutations => {
        hydrateSharedReelCardsInDmThread();
        let relevant = false;
        for (let i = 0; i < mutations.length; i++) {
          const t = mutations[i].target;
          const el = t && t.nodeType === 1 ? t : (t ? t.parentElement : null);
          if (!el) continue;
          if (el.closest && el.closest(".vs-reel-timer, .vs-reel-prog-fill, .vr-prog-fill, #toast, #uqdLoggedPersonCard, #vsWhoAmIBar")) continue;
          relevant = true;
          break;
        }
        if (!relevant) return;
        clearTimeout(uiTmr);
        uiTmr = setTimeout(syncLoggedInPersonDetailsUI, 65);
      }).observe(document.body, { childList: true, subtree: true });
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => setTimeout(bootV36, 70));
  else setTimeout(bootV36, 70);
})();

/* =======================================================================
   FASAL PANNA v37.0 — STANDARD SOCIAL MEDIA RATIOS (4:5 / 1:1 / 16:9 / 9:16)
   & HIGH-EFFICIENCY USER VISIBILITY ACROSS FEED, POSTS & REELS
   ======================================================================= */
(function initFasalPannaMediaStandardsAndUserVisibilityV37() {
  const ROLE_META = {
    farmer:  { icon: "🌾", en: "Farmer",        hi: "किसान" },
    expert:  { icon: "🔬", en: "Agronomist",    hi: "कृषि विशेषज्ञ" },
    student: { icon: "🎓", en: "Agri Student",  hi: "कृषि छात्र" },
    dealer:  { icon: "🏪", en: "Agri Supplier", hi: "कृषि विक्रेता" },
    user:    { icon: "🌱", en: "Member",        hi: "सदस्य" }
  };

  let v37Busy = false;
  let selectedComposerRatio = "auto"; // "auto" | "portrait" | "square" | "landscape" | "diagram"
  let postRatioOverrides = {};
  let lastPeopleRailSig = "";

  try {
    postRatioOverrides = JSON.parse(localStorage.getItem("fp_vs_media_ratios_v37") || "{}") || {};
  } catch (e) { postRatioOverrides = {}; }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function isHi() {
    return (typeof lang !== "undefined" && lang === "hi");
  }

  function roleInfo(roleId) {
    return ROLE_META[String(roleId || "user").toLowerCase()] || ROLE_META.user;
  }

  /* ---------------- 1. Classify & Standardize Feed Pictures & Reels ---------------- */
  function classifyImageAspect(imgEl, wrapEl, postId) {
    if (!imgEl || !wrapEl || wrapEl.hasAttribute("data-v58-shape")) return;
    const override = postId && postRatioOverrides[postId];
    if (override && override !== "auto") {
      wrapEl.setAttribute("data-media-shape", override);
      return;
    }
    const src = String(imgEl.getAttribute("src") || "");
    if (src.startsWith("data:image/svg+xml")) {
      wrapEl.setAttribute("data-media-shape", "diagram");
      return;
    }
    const w = imgEl.naturalWidth || 0;
    const h = imgEl.naturalHeight || 0;
    if (!w || !h) return;
    const r = w / h;
    let shape = "landscape";
    if (r > 1.92) shape = "diagram";
    else if (r < 0.88) shape = "portrait";
    else if (r <= 1.18) shape = "square";
    else shape = "landscape";
    wrapEl.setAttribute("data-media-shape", shape);
  }

  function standardizeFeedMediaBlocks() {
    document.querySelectorAll("#vadSambadStage .vs-card[data-post-id]").forEach(card => {
      const pid = card.getAttribute("data-post-id") || "";
      const wrap = card.querySelector(".vs-media-wrap");
      if (!wrap) return;

      const img = wrap.querySelector(".vs-post-img");
      if (img) {
        if (!wrap.getAttribute("data-media-shape")) {
          if (img.complete && img.naturalWidth > 0) {
            classifyImageAspect(img, wrap, pid);
          } else if (!img._v37LoadWired) {
            img._v37LoadWired = true;
            img.addEventListener("load", () => classifyImageAspect(img, wrap, pid), { once: true });
          }
        }
        if (!wrap.querySelector(".vs-img-expand-v37")) {
          const zPill = document.createElement("span");
          zPill.className = "vs-img-expand-v37";
          zPill.textContent = "⤢";
          wrap.appendChild(zPill);
        }
      }

      const reelBox = wrap.querySelector(".vs-reel-box");
      if (reelBox) {
        const hasIframe = Boolean(reelBox.querySelector("iframe"));
        const iframeSrc = reelBox.querySelector("iframe")?.getAttribute("src") || "";
        const isWideEmbed = hasIframe && !/shorts/i.test(iframeSrc);
        wrap.classList.toggle("is-reel-frame", !isWideEmbed);
        wrap.classList.toggle("is-wide-embed", isWideEmbed);

        if (!reelBox.querySelector(".vs-media-badge-v37")) {
          const fullBtn = document.createElement("button");
          fullBtn.type = "button";
          fullBtn.className = "vs-media-badge-v37";
          fullBtn.innerHTML = `🎬 <span>${isHi() ? "फुल रील 9:16 ⤢" : "Full Reel 9:16 ⤢"}</span>`;
          fullBtn.addEventListener("click", e => {
            e.stopPropagation();
            if (window.fpCommunityReels && window.fpCommunityReels.openPostInReels) {
              window.fpCommunityReels.openPostInReels(pid);
            }
          });
          reelBox.appendChild(fullBtn);
        }
      }
    });

    /* Composer Photo Aspect-Ratio Selector (superseded by v58.0 2-Step Ratio Studio) */
    const prevBox = null;
    const prevImg = null;
    if (prevBox && prevImg) {
      const hi = isHi();
      const opts = [
        { id: "auto",      lbl: hi ? "ऑटो फिट" : "Auto Standard" },
        { id: "portrait",  lbl: "4:5 Portrait" },
        { id: "square",    lbl: "1:1 Square" },
        { id: "landscape", lbl: "16:9 Wide" },
        { id: "diagram",   lbl: hi ? "पूरा चार्ट" : "Full Chart" }
      ];
      const bar = document.createElement("div");
      bar.className = "vs-ratio-bar";
      bar.innerHTML = opts.map(o =>
        `<button type="button" class="vs-ratio-chip ${selectedComposerRatio === o.id ? "on" : ""}" data-comp-ratio="${o.id}">${esc(o.lbl)}</button>`
      ).join("");
      prevBox.appendChild(bar);

      const applyPrevRatio = r => {
        selectedComposerRatio = r;
        bar.querySelectorAll("[data-comp-ratio]").forEach(b => b.classList.toggle("on", b.getAttribute("data-comp-ratio") === r));
        prevImg.style.maxHeight = r === "portrait" ? "220px" : "180px";
        prevImg.style.aspectRatio = r === "portrait" ? "4 / 5" : (r === "square" ? "1 / 1" : (r === "landscape" ? "16 / 9" : "auto"));
        prevImg.style.objectFit = r === "diagram" ? "contain" : "cover";
      };
      bar.querySelectorAll("[data-comp-ratio]").forEach(b => {
        b.addEventListener("click", () => applyPrevRatio(b.getAttribute("data-comp-ratio")));
      });
    }
  }

  function hookPublishRatioMemory() {
    window._fpApplyV37Ratio = function(postId) {
      if (!postId || String(postId).startsWith("vs_seed_")) return;
      if (selectedComposerRatio && selectedComposerRatio !== "auto") {
        postRatioOverrides[postId] = selectedComposerRatio;
        try { localStorage.setItem("fp_vs_media_ratios_v37", JSON.stringify(postRatioOverrides)); } catch (e) {}
        standardizeFeedMediaBlocks();
      }
    };
  }

  function renderQuickPeopleDiscoveryStrip() {
    /* v56.5 Spacious Mode: Members live in dedicated Peers tab & Right Rail — zero 76px async shift */
    return;
    const streamTop = document.querySelector("#vadSambadStage .vs-top-stream-bar");
    if (!streamTop || !window.fpVadSambad) {
      lastPeopleRailSig = "";
      return;
    }

    const hi = isHi();
    const me = window.fpVadSambad.getProfile ? window.fpVadSambad.getProfile() : null;
    const peers = (window.fpVadSambad.searchPeersLocal
      ? window.fpVadSambad.searchPeersLocal("", "all")
      : (window.fpVadSambad.getPeers ? window.fpVadSambad.getPeers() : [])
    ).slice(0, 14);

    const sig = `v40|${hi}|${me ? me.uid + ":" + me.name : "guest"}|${peers.map(p => p.uid + ":" + (p.name || "")).join(",")}`;
    let strip = document.getElementById("vsQuickPeopleRail");
    if (strip && lastPeopleRailSig === sig) return;
    lastPeopleRailSig = sig;

    if (!strip) {
      strip = document.createElement("section");
      strip.id = "vsQuickPeopleRail";
      strip.className = "vs-story-peers-v40";
      strip.setAttribute("data-no-3dswipe", "1");
      streamTop.insertAdjacentElement("afterend", strip);
    }

    const shortFirstName = full => {
      const clean = String(full || "Member").replace(/^(Dr\.|Mr\.|Mrs\.|Ms\.|Shri)\s+/i, "").trim();
      const first = clean.split(/\s+/)[0] || clean;
      return first.length > 9 ? (first.slice(0, 8) + "…") : first;
    };

    const ringsHtml = peers.map(p => {
      const isMe = Boolean(me && p.uid === me.uid);
      const lbl = isMe ? (hi ? "आप" : "You") : shortFirstName(p.name);
      return `
        <button type="button" class="vs-sp-ring ${isMe ? "is-me" : ""}" data-pchip-uid="${esc(p.uid)}" title="${esc(p.name)} (@${esc(window.fpVadSambad.normalizeHandle(p.username, p.name, p.uid))})">
          <span class="vs-spr-av">
            <img src="${esc(p.avatar || "./icon-192.png")}" alt="">
            ${p.verified ? '<i class="vs-spr-ver">✓</i>' : '<i class="vs-spr-dot"></i>'}
          </span>
          <span class="vs-spr-lbl">${esc(lbl)}</span>
        </button>`;
    }).join("");

    const guestRing = (!me || !me.name) ? `
      <button type="button" class="vs-sp-ring is-me" id="vsPchipClaimMe">
        <span class="vs-spr-av"><img src="./icon-192.png" alt=""><i class="vs-spr-ver">+</i></span>
        <span class="vs-spr-lbl">${hi ? "जुड़ें" : "Join"}</span>
      </button>` : "";

    strip.innerHTML = `
      <div class="vs-spr-track">
        ${guestRing}
        ${ringsHtml}
        <button type="button" class="vs-sp-ring all-btn" id="vsSeeAllPeersInlineBtn">
          <span class="vs-spr-av all">👥</span>
          <span class="vs-spr-lbl">${hi ? "सभी" : "All"} (${peers.length})</span>
        </button>
      </div>
    `;

    document.getElementById("vsSeeAllPeersInlineBtn")?.addEventListener("click", () => {
      window.fpVadSambad.openFilter("peers");
    });
    document.getElementById("vsPchipClaimMe")?.addEventListener("click", () => {
      window.fpVadSambad.openIdentity("profile");
    });
    strip.querySelectorAll("[data-pchip-uid]").forEach(el => {
      el.addEventListener("click", () => {
        window.fpVadSambad.openMember(el.getAttribute("data-pchip-uid"));
      });
    });

    const trackEl = strip.querySelector(".vs-spr-track");
    if (trackEl && !trackEl._v40Wheel) {
      trackEl._v40Wheel = true;
      trackEl.addEventListener("wheel", ev => {
        if (Math.abs(ev.deltaY) > Math.abs(ev.deltaX)) {
          ev.preventDefault();
          trackEl.scrollLeft += ev.deltaY;
        }
      }, { passive: false });
    }
  }

  function enhancePostAndReelAuthorVisibility() {
    if (!window.fpVadSambad) return;
    const hi = isHi();
    const me = window.fpVadSambad.getProfile ? window.fpVadSambad.getProfile() : null;
    const allPosts = window.fpVadSambad.getPosts ? window.fpVadSambad.getPosts() : [];
    const allPeers = window.fpVadSambad.getPeers ? window.fpVadSambad.getPeers() : [];
    const liveRealCnt = allPosts.filter(x => x && x.id && !String(x.id).startsWith("vs_seed_")).length;

    /* A. Clean 2-Line Feed Author Headers + Seed Post Governance + Gated Expert Role */
    document.querySelectorAll("#vadSambadStage .vs-card[data-post-id]").forEach(card => {
      const pid = card.getAttribute("data-post-id") || "";
      const post = allPosts.find(x => x && x.id === pid);

      if (pid.startsWith("vs_seed_")) {
        if (liveRealCnt >= 3) {
          card.style.display = "none";
          return;
        }
        const authTop = card.querySelector(".vs-author-line, .vs-author-top, .vs-author-name")?.parentElement;
        if (authTop && !card.querySelector(".fp-sample-tag")) {
          const sTag = document.createElement("span");
          sTag.className = "fp-sample-tag";
          sTag.textContent = hi ? "📌 उदाहरण पोस्ट" : "📌 Sample Post";
          authTop.appendChild(sTag);
        }
      }

      if (post && String(post.role || "").toLowerCase() === "expert" && !post.verified) {
        card.querySelectorAll(".vs-role-subtle, .vs-role-chip").forEach(rc => {
          const lbl = hi ? "🌱 कृषि सहयोगी" : "🌱 Agri Contributor";
          if (rc.textContent !== lbl) rc.textContent = lbl;
          rc.classList.add("fp-contrib-tag");
        });
      }

      if (card.getAttribute("data-v37-hdr") === "1") return;
      card.setAttribute("data-v37-hdr", "1");
      if (!post) return;

      const subRow = card.querySelector(".vs-author-sub");
      if (subRow) {
        Array.from(subRow.children).forEach((sp, idx, arr) => {
          if (sp.textContent.trim() === "" && arr[idx + 1]?.textContent.trim() === "•") {
            arr[idx + 1].remove();
            sp.remove();
          }
        });
      }
    });

    /* B. Glass Reel Author Bar with Full Name, Avatar, Role, District & 1-Tap Chat */
    document.querySelectorAll("#vadSambadStage.reels-mode .vr-slide[data-rpost-id]").forEach(slide => {
      const aRow = slide.querySelector(".vr-author-row");
      if (!aRow || aRow.getAttribute("data-v37-author") === "1") return;
      const pid = slide.getAttribute("data-rpost-id");
      const post = allPosts.find(x => x && x.id === pid);
      if (!post) return;

      aRow.setAttribute("data-v37-author", "1");
      const isMe = Boolean(me && post.uid === me.uid);
      const handle = window.fpVadSambad.normalizeHandle(post.username, post.authorName, post.uid);
      const rm = roleInfo(post.role);
      const city = String(post.location || "India").split(",")[0].trim() || "India";

      aRow.className = "vr-author-card-v37";
      aRow.innerHTML = `
        <div class="vr-ac-left" data-v37-ropen="${esc(post.uid)}">
          <img class="vr-ac-av" src="${esc(post.authorAvatar || "./icon-192.png")}" alt="">
          <div style="min-width:0;flex:1">
            <div class="vr-ac-name">
              <span>${esc(post.authorName || handle)}</span>
              ${post.verified ? '<span class="vs-ver-tick">✓</span>' : ""}
              <span style="font-size:.62rem;font-weight:800;background:rgba(255,255,255,.16);padding:1px 6px;border-radius:99px">${(String(post.role||"").toLowerCase()==="expert"&&!post.verified)?(hi?"🌱 कृषि सहयोगी":"🌱 Agri Contributor"):`${rm.icon} ${esc(hi ? rm.hi : rm.en)}`}</span>
            </div>
            <div class="vr-ac-sub">@${esc(handle)} • 📍 ${esc(city)}</div>
          </div>
        </div>
        ${!isMe ? `<div class="vr-ac-acts"><button type="button" class="vr-ac-btn" data-v37-rdm="${esc(post.uid)}">✉️ ${hi ? "चैट" : "Chat"}</button></div>` : ""}
      `;

      aRow.querySelector("[data-v37-rdm]")?.addEventListener("click", e => {
        e.stopPropagation();
        const peer = allPeers.find(x => x.uid === post.uid) || {
          uid: post.uid, username: handle, name: post.authorName,
          role: post.role, location: post.location, avatar: post.authorAvatar
        };
        if (window.fpOpenDirectChatWith) window.fpOpenDirectChatWith(peer);
      });
    });
  }

  function runV37Pass() {
    if (v37Busy) return;
    v37Busy = true;
    try {
      standardizeFeedMediaBlocks();
      hookPublishRatioMemory();
      renderQuickPeopleDiscoveryStrip();
      enhancePostAndReelAuthorVisibility();
    } finally {
      Promise.resolve().then(() => { v37Busy = false; });
    }
  }

  function bootV37() {
    runV37Pass();

    if (typeof MutationObserver !== "undefined") {
      let tmr = null;
      new MutationObserver(mutations => {
        if (v37Busy) return;
        let relevant = false;
        for (let i = 0; i < mutations.length; i++) {
          const t = mutations[i].target;
          const el = t && t.nodeType === 1 ? t : (t ? t.parentElement : null);
          if (!el) continue;
          if (el.closest && el.closest(".vs-reel-timer, .vs-reel-prog-fill, .vr-prog-fill, #toast, #vsQuickPeopleRail, .vs-ratio-bar")) continue;
          relevant = true;
          break;
        }
        if (!relevant) return;
        clearTimeout(tmr);
        tmr = setTimeout(runV37Pass, 60);
      }).observe(document.body, { childList: true, subtree: true });
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => setTimeout(bootV37, 90));
  else setTimeout(bootV37, 90);
})();

/* =======================================================================
   FASAL PANNA v38.0 — AUTOMATIC USER ONBOARDING & SIGN-IN DIRECTORY
   (NO LEADS-SHEET DEPENDENCY), HD FORMAT UPLOAD STUDIO & REELS SHARE FIX
   ======================================================================= */
(function initFasalPannaV38AutoOnboardingQualityAndReelShare() {
  const FORMAT_SPECS = {
    portrait:  { id: "portrait",  ratio: "4 / 5",  tag: "4:5 Portrait",  rec: "1080×1350 px • Standard Feed Photo", minPx: 720 },
    square:    { id: "square",    ratio: "1 / 1",  tag: "1:1 Square",    rec: "1080×1080 px • Clean Crop Card",     minPx: 720 },
    landscape: { id: "landscape", ratio: "16 / 9", tag: "16:9 Wide",     rec: "1600×900 px • Field Panorama",       minPx: 800 },
    reel916:   { id: "reel916",   ratio: "9 / 16", tag: "9:16 Reel",     rec: "1080×1920 px • Full Vertical Reel",  minPx: 720 },
    diagram:   { id: "diagram",   ratio: "auto",   tag: "Full Chart",    rec: "Unclipped Infographic / Advisory",   minPx: 600 }
  };

  let activeUploadFormat = "portrait";
  let lastPickedFileMeta = { w: 0, h: 0, sizeKB: 0, duration: 0, kind: "" };
  let studioSyncBusy = false;
  let lastBeaconPullTs = 0;
  let userBc = null;
  try { if (typeof BroadcastChannel !== "undefined") userBc = new BroadcastChannel("fp_user_registry_v38"); } catch (e) {}

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function isHi() {
    return (typeof lang !== "undefined" && lang === "hi");
  }

  window._fpIsFollowedConn = function(uid) {
    try {
      const eng = JSON.parse(localStorage.getItem("fp_vs_engaged_v18") || "{}");
      return Boolean(eng && eng.followed && eng.followed[uid]);
    } catch (e) { return false; }
  };

  /* ---------------- 1. Automatic User Directory & Instant Sign-Up/Sign-In Sync ---------------- */
  function upsertIntoLocalDirectory(userObj) {
    if (!userObj || !userObj.uid || !userObj.name || !window.fpVadSambad) return;
    const cleanName = String(userObj.name).replace(/\s*\(@[^)]+\).*$/, "").replace(/✓/g, "").trim();
    if (!cleanName || cleanName === "[Deleted Account]") return;
    const handle = window.fpVadSambad.normalizeHandle(userObj.username || "", cleanName, userObj.uid);
    const cleanRec = {
      uid: userObj.uid,
      username: handle,
      name: cleanName,
      role: userObj.role || "farmer",
      position: userObj.position || "Community Member",
      location: userObj.location || [userObj.district, userObj.state].filter(Boolean).join(", ") || "India",
      crops: userObj.crops || "",
      avatar: userObj.avatar || "./icon-192.png",
      whatsapp: (userObj.prefs && userObj.prefs.hidePhone) ? "" : (userObj.whatsapp || ""),
      linkedin: userObj.linkedin || "",
      youtube: userObj.youtube || "",
      social: userObj.social || "",
      verified: Boolean(userObj.verified),
      hasPin: Boolean(userObj.hasPin),
      allowDm: !userObj.prefs || userObj.prefs.allowDm !== false
    };
    const curDir = Array.isArray(window._vsRemoteDirectory) ? window._vsRemoteDirectory.slice() : [];
    const idx = curDir.findIndex(u => u && (u.uid === cleanRec.uid || u.username === cleanRec.username));
    if (idx >= 0) curDir[idx] = Object.assign({}, curDir[idx], cleanRec);
    else curDir.unshift(cleanRec);
    window._vsRemoteDirectory = curDir;
    try { localStorage.setItem("fp_vs_directory_v26", JSON.stringify(curDir.slice(0, 220))); } catch (e) {}
  }

  function refreshAllVisibleUserSurfaces() {
    if (document.getElementById("searchSheet")?.classList.contains("open") && typeof window.renderSearchList === "function") {
      window.renderSearchList._fromRemote = true;
      window.renderSearchList();
      window.renderSearchList._fromRemote = false;
    }
    if (document.getElementById("vsIdentitySheet")?.classList.contains("open") && document.getElementById("vsAcctPaneLogin")?.style.display !== "none") {
      renderLiveSignInMatches();
    }
    if (typeof window.syncGlobalTopIdentityChip === "function") window.syncGlobalTopIdentityChip();
  }

  window.fpBroadcastUserToDirectory = async function(profObj, endpointWasLegacy) {
    if (!profObj || !profObj.name || !window.fpVadSambad) return;
    upsertIntoLocalDirectory(profObj);
    if (userBc) {
      try { userBc.postMessage({ type: "USER_ONBOARDED", user: profObj }); } catch (e) {}
    }
    refreshAllVisibleUserSurfaces();

    /* Self-healing cloud event beacon if older /exec deployment hasn't been updated yet (never writes to Leads!) */
    if (endpointWasLegacy && navigator.onLine) {
      const compact = {
        uid: profObj.uid,
        username: window.fpVadSambad.normalizeHandle(profObj.username, profObj.name, profObj.uid),
        name: profObj.name,
        role: profObj.role || "farmer",
        location: profObj.location || "India",
        crops: String(profObj.crops || "").slice(0, 48),
        verified: Boolean(profObj.verified)
      };
      const parts = String(profObj.location || "Jaipur, RJ").split(",");
      window.fpVadSambad.postGas({
        action: "track",
        uid: profObj.uid,
        sid: "onb_" + Date.now().toString(36),
        platform: "CommunityAuthV38",
        state: (parts[1] || "RJ").trim(),
        district: (parts[0] || "").trim(),
        events: [{
          e: "vs_user_onboard",
          crop: compact.role,
          card: "@" + compact.username,
          q: JSON.stringify(compact).slice(0, 240)
        }]
      }, 10000);
    }
  };

  window.fpOnboardDirectToCommunity = async function(profObj) {
    if (!profObj || !profObj.name || !window.fpVadSambad) return;
    const roleRaw = String(profObj.role || "farmer").toLowerCase();
    const mappedRole = roleRaw.includes("dealer") ? "dealer" : (roleRaw.includes("agro") || roleRaw.includes("expert") ? "expert" : (roleRaw.includes("student") ? "student" : "farmer"));
    const uid = profObj.uid || ("vsu_" + Date.now().toString(36));
    const handle = window.fpVadSambad.normalizeHandle("", profObj.name, uid);
    const loc = [profObj.district, profObj.state].filter(Boolean).join(", ") || "India";
    const pos = [profObj.crops, profObj.village || profObj.district].filter(Boolean).join(" • ") || "Community Member";

    const cur = window.fpVadSambad.getProfile ? window.fpVadSambad.getProfile() : null;
    const adopted = (!cur || !cur.name) && window.fpVadSambad.adoptProfileSession
      ? window.fpVadSambad.adoptProfileSession({
          uid: uid, username: handle, name: profObj.name, role: mappedRole,
          position: pos, crops: profObj.crops || "", location: loc, whatsapp: profObj.mobile || ""
        })
      : (cur || { uid, username: handle, name: profObj.name, role: mappedRole, position: pos, crops: profObj.crops || "", location: loc, whatsapp: profObj.mobile || "" });

    upsertIntoLocalDirectory(adopted);
    const parts = loc.split(",");
    const resp = await window.fpVadSambad.postGas({
      action: "vs_profile_upsert",
      uid: adopted.uid,
      accountToken: adopted.accountToken || "",
      pinHash: adopted.pinHash || "",
      username: adopted.username,
      name: adopted.name,
      role: adopted.role,
      position: adopted.position,
      crops: adopted.crops || "",
      district: (parts[0] || "").trim(),
      state: (parts[1] || "RJ").trim(),
      avatar: adopted.avatar || "",
      whatsapp: adopted.whatsapp || ""
    }, 14000);
    window.fpBroadcastUserToDirectory(adopted, Boolean(resp && !resp.ok && /Unknown action/i.test(String(resp.error || ""))));
  };

  if (userBc) {
    userBc.onmessage = ev => {
      if (ev.data && ev.data.type === "USER_ONBOARDED" && ev.data.user) {
        upsertIntoLocalDirectory(ev.data.user);
        refreshAllVisibleUserSurfaces();
      }
    };
  }

  async function syncAutomaticUserDirectory(queryStr, onDone) {
    if (!navigator.onLine || !window.fpVadSambad) return;
    let gotVsUsers = false;

    try {
      const res = await window.fpVadSambad.postGas({ action: "vs_user_search", q: String(queryStr || "").trim() }, 8500);
      if (res && res.ok && Array.isArray(res.users)) {
        gotVsUsers = true;
        res.users.forEach(u => upsertIntoLocalDirectory(u));
      }
    } catch (e) {}

    /* Safe Public Fallback: pull directory from cached public vs_feed endpoint (Zero admin credentials in client!) */
    if (!gotVsUsers && (Date.now() - lastBeaconPullTs > 15000)) {
      lastBeaconPullTs = Date.now();
      try {
        const resFeed = await window.fpVadSambad.postGas({ action: "vs_feed", refresh: false }, 8500);
        if (resFeed && resFeed.ok && Array.isArray(resFeed.directory)) {
          resFeed.directory.forEach(u => {
            if (u && u.uid && u.name) upsertIntoLocalDirectory(u);
          });
        }
      } catch (e2) {}
    }

    if (typeof onDone === "function") {
      onDone(Array.isArray(window._vsRemoteDirectory) ? window._vsRemoteDirectory : []);
    }
  }

  /* ---------------- 2. Smart Sign-In Account Finder & 1-Tap Instant Restore ---------------- */
  function renderLiveSignInMatches() {
    const box = document.getElementById("vsLoginLiveMatches");
    if (!box || !window.fpVadSambad) return;
    const hi = isHi();
    const q = (document.getElementById("vsLoginFinderInp")?.value || "").trim();
    const matches = window.fpVadSambad.searchPeersLocal
      ? window.fpVadSambad.searchPeersLocal(q, "all").slice(0, q ? 8 : 5)
      : [];

    if (!matches.length) {
      box.innerHTML = `<div style="font-size:.7rem;color:#64748b;padding:4px 2px">${hi ? "कोई खाता नहीं मिला — ऊपर 'Quick Claim' से नया @username बनाएं।" : "No matching account yet — tap 'Quick Claim' above to sign up in 5 seconds."}</div>`;
      return;
    }

    box.innerHTML = matches.map(m => {
      const h = window.fpVadSambad.normalizeHandle(m.username, m.name, m.uid);
      const city = String(m.location || "India").split(",")[0].trim() || "India";
      return `
        <div class="vs-lmatch-row" data-lmatch-handle="${esc(h)}" data-lmatch-uid="${esc(m.uid)}">
          <img src="${esc(m.avatar || "./icon-192.png")}" alt="">
          <div style="min-width:0;flex:1">
            <div class="vs-lmatch-name">${esc(m.name)} ${m.verified ? '<span class="vs-ver-tick">✓</span>' : ""}</div>
            <div class="vs-lmatch-sub">@${esc(h)} • 📍 ${esc(city)}</div>
          </div>
          <button type="button" class="vs-lmatch-btn">${m.verified || m.hasPin ? (hi ? "चुनें →" : "Select →") : (hi ? "साइन-इन →" : "Sign In →")}</button>
        </div>`;
    }).join("");

    box.querySelectorAll("[data-lmatch-handle]").forEach(row => {
      row.addEventListener("click", async () => {
        const h = row.getAttribute("data-lmatch-handle") || "";
        const uid = row.getAttribute("data-lmatch-uid") || "";
        const peer = matches.find(x => x.uid === uid) || matches[0];
        const pinH = document.getElementById("vsPinLoginHandle");
        const otpH = document.getElementById("vsLoginIdentifier");
        if (pinH) pinH.value = "@" + h;
        if (otpH) otpH.value = "@" + h;

        if (peer && !peer.verified && !peer.hasPin) {
          const resp = await window.fpVadSambad.postGas({ action: "vs_quick_restore", identifier: h }, 9000);
          if (resp && resp.ok && resp.profile && window.fpVadSambad.adoptProfileSession) {
            window.fpVadSambad.adoptProfileSession(Object.assign({}, resp.profile, { accountToken: resp.accountToken || "" }));
            if (typeof showToast === "function") showToast(hi ? `✓ स्वागत है @${h}!` : `✓ Signed in as @${h}!`);
            return;
          } else if (!resp || /Unknown action/i.test(String(resp.error || ""))) {
            if (window.fpVadSambad.adoptProfileSession) {
              window.fpVadSambad.adoptProfileSession(peer);
              if (typeof showToast === "function") showToast(hi ? `✓ स्वागत है @${h}!` : `✓ Signed in as @${h}!`);
              return;
            }
          }
        }
        document.getElementById("vsPinLoginCode")?.focus();
        if (typeof showToast === "function") {
          showToast(hi ? `@${h} चुना गया — अपना 4-अंकीय PIN लिखें या नीचे Send OTP दबाएं` : `Selected @${h} — enter your 4-digit PIN or tap Send OTP below`);
        }
      });
    });
  }

  function wireSmartSignInFinder() {
    const posInp = document.getElementById("vsInpPos");
    if (posInp && !document.getElementById("v642ExpertCredBox")) {
      const hi = isHi();
      const cBox = document.createElement("div");
      cBox.id = "v642ExpertCredBox";
      cBox.style.cssText = "display:none;margin-top:7px;padding:9px 11px;border-radius:11px;background:#fffbeb;border:1px solid #fcd34d;font-size:.73rem;color:#92400e";
      cBox.innerHTML = `
        <div style="font-weight:850;margin-bottom:5px">🔬 ${hi ? "कृषि विशेषज्ञ सत्यापन: डिग्री (BSc/MSc Ag) या KVK/लाइसेंस ID लिखें (एडमिन जांच के बाद विशेषज्ञ बैज मिलेगा)" : "Expert Badge Verification: Enter Degree (BSc/MSc Ag) or KVK/License ID (badge activates after Admin review)"}</div>
        <input type="text" id="v642ExpertCredInp" placeholder="${hi ? "उदा. BSc Agri (SKNAU) / KVK Scientist" : "e.g. MSc Agronomy / KVK Reg ID"}" style="width:100%;height:34px;border-radius:8px;border:1px solid #f59e0b;padding:0 9px;font-size:.76rem;background:#fff;color:#0f172a">
      `;
      posInp.parentElement?.insertAdjacentElement("afterend", cBox);
      const syncCred = () => {
        const actBtn = document.querySelector("#vsIdentitySheet [data-rpick].on, #vsIdentitySheet [data-role].on");
        const rVal = actBtn ? (actBtn.getAttribute("data-rpick") || actBtn.getAttribute("data-role")) : (document.getElementById("vsInpRole")?.value || "");
        cBox.style.display = String(rVal).toLowerCase() === "expert" ? "block" : "none";
      };
      document.getElementById("vsIdentitySheet")?.addEventListener("click", () => setTimeout(syncCred, 20));
      document.getElementById("vsIdentitySheet")?.addEventListener("change", syncCred);
      document.getElementById("vsSaveIdBtn")?.addEventListener("click", () => {
        const cred = (document.getElementById("v642ExpertCredInp")?.value || "").trim();
        if (cred && posInp && !posInp.value.includes("Cred:")) {
          posInp.value = `${posInp.value ? posInp.value + " " : ""}[Cred: ${cred}]`.slice(0, 120);
        }
      }, true);
      syncCred();
    }

    const inp = document.getElementById("vsLoginFinderInp");
    if (!inp || inp._v38Wired) return;
    inp._v38Wired = true;

    let remTmr = null;
    inp.addEventListener("input", () => {
      const val = inp.value.trim();
      const cleanH = val.replace(/^@+/, "");
      if (cleanH) {
        const pinH = document.getElementById("vsPinLoginHandle");
        const otpH = document.getElementById("vsLoginIdentifier");
        if (pinH) pinH.value = "@" + cleanH;
        if (otpH) otpH.value = "@" + cleanH;
      }
      renderLiveSignInMatches();
      clearTimeout(remTmr);
      remTmr = setTimeout(() => {
        syncAutomaticUserDirectory(cleanH, () => renderLiveSignInMatches());
      }, 220);
    });

    document.getElementById("vsModeLoginBtn")?.addEventListener("click", () => {
      renderLiveSignInMatches();
      syncAutomaticUserDirectory("", () => renderLiveSignInMatches());
      setTimeout(() => document.getElementById("vsLoginFinderInp")?.focus(), 60);
    });
  }

  /* ---------------- 3. Upfront Standard Format & 1440px HD Quality Studio (#vsComposeSheet) ---------------- */
  function mountComposerFormatStudio() {
    /* Superseded cleanly by v58.0 Real-Time Ratio & 2-Step Live Preview Studio */
    return;
    const compSheet = document.getElementById("vsComposeSheet");
    const ta = document.getElementById("vsCompText");
    if (!compSheet || !ta || document.getElementById("vsFormatStudioV38")) return;

    const hi = isHi();
    const studio = document.createElement("div");
    studio.id = "vsFormatStudioV38";
    studio.className = "vs-fmt-studio";
    studio.innerHTML = `
      <div class="vs-fmt-hdr">
        <span>📐 ${hi ? "मानक पोस्ट / रील आकार व HD गुणवत्ता" : "Standard Format & HD Quality"}</span>
        <small id="vsFmtRecSpec">${esc(FORMAT_SPECS[activeUploadFormat].rec)}</small>
      </div>
      <div class="vs-fmt-pills">
        ${Object.values(FORMAT_SPECS).map(sp =>
          `<button type="button" class="vs-fmt-pill ${sp.id === activeUploadFormat ? "on" : ""}" data-v38-fmt="${sp.id}">${esc(sp.tag)}</button>`
        ).join("")}
      </div>
    `;
    (document.getElementById("vsMediaPrevBox") || ta).insertAdjacentElement("afterend", studio);

    studio.querySelectorAll("[data-v38-fmt]").forEach(btn => {
      btn.addEventListener("click", () => {
        activeUploadFormat = btn.getAttribute("data-v38-fmt") || "portrait";
        studio.querySelectorAll("[data-v38-fmt]").forEach(x => x.classList.toggle("on", x === btn));
        const spec = FORMAT_SPECS[activeUploadFormat] || FORMAT_SPECS.portrait;
        const recEl = document.getElementById("vsFmtRecSpec");
        if (recEl) recEl.textContent = spec.rec;
        upgradeComposerMediaPreviewFrame();
      });
    });

    document.getElementById("vsPicInp")?.addEventListener("change", e => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      const url = URL.createObjectURL(f);
      const im = new Image();
      im.onload = () => {
        lastPickedFileMeta = { w: im.naturalWidth, h: im.naturalHeight, sizeKB: Math.round(f.size / 1024), duration: 0, kind: "image" };
        const r = im.naturalWidth / Math.max(1, im.naturalHeight);
        activeUploadFormat = r > 1.85 ? "diagram" : (r > 1.18 ? "landscape" : (r >= 0.9 ? "square" : "portrait"));
        studio.querySelectorAll("[data-v38-fmt]").forEach(x => x.classList.toggle("on", x.getAttribute("data-v38-fmt") === activeUploadFormat));
        const recEl = document.getElementById("vsFmtRecSpec");
        if (recEl) recEl.textContent = FORMAT_SPECS[activeUploadFormat].rec;
        URL.revokeObjectURL(url);
        setTimeout(upgradeComposerMediaPreviewFrame, 90);
      };
      im.src = url;
    }, true);

    document.getElementById("vsVidInp")?.addEventListener("change", e => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      activeUploadFormat = "reel916";
      studio.querySelectorAll("[data-v38-fmt]").forEach(x => x.classList.toggle("on", x.getAttribute("data-v38-fmt") === "reel916"));
      const url = URL.createObjectURL(f);
      const vd = document.createElement("video");
      vd.preload = "metadata";
      vd.onloadedmetadata = () => {
        lastPickedFileMeta = { w: vd.videoWidth || 1080, h: vd.videoHeight || 1920, sizeKB: Math.round(f.size / 1024), duration: Math.round(vd.duration || 0), kind: "video" };
        URL.revokeObjectURL(url);
        setTimeout(upgradeComposerMediaPreviewFrame, 120);
      };
      vd.src = url;
    }, true);

    window.fpRecordChosenPostRatio = function(postId) {
      if (!postId || String(postId).startsWith("vs_seed_")) return;
      const chosen = activeUploadFormat === "reel916" ? "portrait" : activeUploadFormat;
      try {
        const map = JSON.parse(localStorage.getItem("fp_vs_media_ratios_v37") || "{}") || {};
        map[postId] = chosen;
        localStorage.setItem("fp_vs_media_ratios_v37", JSON.stringify(map));
      } catch (e) {}
      if (typeof window._fpApplyV37Ratio === "function") window._fpApplyV37Ratio(postId);
    };
  }

  function upgradeComposerMediaPreviewFrame() {
    /* Superseded cleanly by v58.0 Real-Time Ratio & 2-Step Live Preview Studio */
    return;
    const prevBox = document.getElementById("vsMediaPrevBox");
    if (!prevBox || prevBox.style.display === "none") return;
    const spec = FORMAT_SPECS[activeUploadFormat] || FORMAT_SPECS.portrait;
    const hi = isHi();

    prevBox.querySelectorAll(".vs-ratio-bar").forEach(el => el.remove());
    const mediaEl = prevBox.querySelector("img, video");
    if (!mediaEl) return;

    let stage = prevBox.querySelector(".vs-hd-stage");
    if (!stage) {
      stage = document.createElement("div");
      stage.className = "vs-hd-stage";
      mediaEl.parentNode.insertBefore(stage, mediaEl);
      stage.appendChild(mediaEl);
    }

    stage.style.aspectRatio = spec.ratio === "auto" ? "auto" : spec.ratio;
    stage.style.maxHeight = activeUploadFormat === "reel916" ? "330px" : "290px";
    mediaEl.style.objectFit = activeUploadFormat === "diagram" ? "contain" : "cover";

    const w = lastPickedFileMeta.w || mediaEl.naturalWidth || mediaEl.videoWidth || 1080;
    const h = lastPickedFileMeta.h || mediaEl.naturalHeight || mediaEl.videoHeight || 1350;
    const isHighQual = Math.max(w, h) >= spec.minPx;

    let meter = prevBox.querySelector(".vs-qmeter-bar");
    if (!meter) {
      meter = document.createElement("div");
      meter.className = "vs-qmeter-bar";
      prevBox.appendChild(meter);
    }
    meter.className = "vs-qmeter-bar " + (isHighQual ? "hd" : "sd");
    meter.innerHTML = `
      <span>${isHighQual
        ? `🟢 ${hi ? "HD स्पष्ट गुणवत्ता" : "HD Crisp Quality"} • ${w}×${h}px (${esc(spec.tag)})`
        : `⚠️ ${hi ? "कम रेज़ोल्यूशन स्रोत" : "Low-Res Source"} (${w}×${h}px) • ${hi ? "मूल फोटो चुनें" : "Use original camera file"}`}</span>
      ${mediaEl.tagName === "IMG" ? `<button type="button" class="vs-qloupe-btn" id="vsInspectHdBtn">🔍 ${hi ? "पूरा देखें" : "Inspect HD"}</button>` : ""}
    `;
    document.getElementById("vsInspectHdBtn")?.addEventListener("click", () => {
      if (typeof openModal === "function") openModal(mediaEl.src, `${spec.tag} • ${w}×${h}px Preview`);
    });
  }

  /* ---------------- 4. Reels-First Internal Connection Sharing & Connection Sorting ---------------- */
  function upgradeInternalConnectionSharing() {
    if (!window.fpVadSambad) return;
    window.fpVadSambad.fetchRemoteUsersLive = syncAutomaticUserDirectory;

    if (typeof window.fpVadSambad.searchPeersLocal === "function" && !window.fpVadSambad.searchPeersLocal._v38Sorted) {
      const baseSearch = window.fpVadSambad.searchPeersLocal;
      window.fpVadSambad.searchPeersLocal = function(rawQ, roleFilt) {
        const list = baseSearch(rawQ, roleFilt);
        const me = window.fpVadSambad.getProfile ? window.fpVadSambad.getProfile() : null;
        return list.slice().sort((a, b) => {
          const aMe = Boolean(me && a.uid === me.uid);
          const bMe = Boolean(me && b.uid === me.uid);
          if (aMe !== bMe) return aMe ? -1 : 1;
          const aFol = window._fpIsFollowedConn(a.uid);
          const bFol = window._fpIsFollowedConn(b.uid);
          if (!rawQ && aFol !== bFol) return aFol ? -1 : 1;
          return 0;
        });
      };
      window.fpVadSambad.searchPeersLocal._v38Sorted = true;
    }

    if (typeof window.fpOpenInternalShareStudio === "function" && !window.fpOpenInternalShareStudio._v38Wrapped) {
      const origOpen = window.fpOpenInternalShareStudio;
      window.fpOpenInternalShareStudio = function(postId) {
        origOpen(postId);
        syncAutomaticUserDirectory("", () => {
          const inp = document.getElementById("vsIshSearchInp");
          if (inp) inp.dispatchEvent(new Event("input"));
        });
      };
      window.fpOpenInternalShareStudio._v38Wrapped = true;
    }
  }

  function bootV38() {
    mountComposerFormatStudio();
    wireSmartSignInFinder();
    upgradeInternalConnectionSharing();

    syncAutomaticUserDirectory("", () => refreshAllVisibleUserSurfaces());
    setInterval(() => {
      if (document.visibilityState === "visible" && navigator.onLine) {
        syncAutomaticUserDirectory("", () => refreshAllVisibleUserSurfaces());
      }
    }, 18000);

    if (typeof MutationObserver !== "undefined") {
      new MutationObserver(() => {
        if (studioSyncBusy) return;
        studioSyncBusy = true;
        try {
          mountComposerFormatStudio();
          wireSmartSignInFinder();
          if (document.getElementById("vsComposeSheet")?.classList.contains("open")) {
            upgradeComposerMediaPreviewFrame();
          }
          if (document.getElementById("vsIdentitySheet")?.classList.contains("open") && document.getElementById("vsAcctPaneLogin")?.style.display !== "none") {
            const box = document.getElementById("vsLoginLiveMatches");
            if (box && !box.hasChildNodes()) renderLiveSignInMatches();
          }
        } finally {
          Promise.resolve().then(() => { studioSyncBusy = false; });
        }
      }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["style", "class"] });
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => setTimeout(bootV38, 100));
  else setTimeout(bootV38, 100);
})();

/* =======================================================================
   FASAL PANNA v39.0 — DEDICATED 2-PANE PEER ENGAGEMENT & DIRECT INBOX HUB
   - Separate Pop-Up Messenger & Collaboration Studio (#fpPeerHubModal)
   - Direct Sender & Receiver Inbox (Chats | Waves & Pings | Find Peers)
   - Synthesizes Threads by BOTH UID & @username (Zero Invisible Senders!)
   - 10s Real-Time Receiver Sync, Unread Badges & Live Incoming Toast
   - 4 Interactive Agri Cards in Chat: Reel/Post, Crop Rx, Mandi Bhav & Wave
   ======================================================================= */
(function initFasalPannaPeerEngagementInboxHubV39() {
  const DM_STORE_KEY     = "fp_vs_dms_v22";
  const READ_TS_KEY      = "fp_dm_read_ts_v39";
  const SEEN_TOAST_KEY   = "fp_dm_toast_seen_v39";
  const SHARE_TAG_RE     = /\[\[FP_SHARE:(\{[\s\S]*?\})\]\]\s*/;
  const CROP_TAG_RE      = /\[\[FP_CROP:(\{[\s\S]*?\})\]\]\s*/;
  const MANDI_TAG_RE     = /\[\[FP_MANDI:(\{[\s\S]*?\})\]\]\s*/;
  const WAVE_TAG_RE      = /\[\[FP_WAVE:(\{[\s\S]*?\})\]\]\s*/;

  const ROLE_LABELS = {
    farmer:  { icon: "🌾", en: "Farmer",        hi: "किसान" },
    expert:  { icon: "🔬", en: "Agronomist",    hi: "कृषि विशेषज्ञ" },
    student: { icon: "🎓", en: "Agri Student",  hi: "कृषि छात्र" },
    dealer:  { icon: "🏪", en: "Agri Supplier", hi: "कृषि विक्रेता" },
    user:    { icon: "🌱", en: "Member",        hi: "सदस्य" }
  };

  let hubDms = [];
  let readTsByPeer = {};
  let seenIncomingIds = {};
  let activeHubTab = "chats"; // "chats" | "waves" | "people"
  let activePeer = null;
  let mobilePane = "list"; // "list" | "chat"
  let hubSearchQ = "";
  let syncingNow = false;
  let dmBc = null;
  try { if (typeof BroadcastChannel !== "undefined") dmBc = new BroadcastChannel("fp_peer_hub_v39"); } catch (e) {}

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function isHi() {
    return (typeof lang !== "undefined" && lang === "hi");
  }

  const SEED_UID_HANDLES_V42 = {
    vsu_expert_arvind: "arvind.agronomy",
    vsu_expert_kavita: "kavita.crops",
    vsu_user_vikram: "vikram.horti",
    vsu_farmer_rameshwar: "rameshwar.dausa",
    vsu_student_priya: "priya.agri",
    vsu_dealer_mahaveer: "mahaveer.inputs"
  };
  const LEGACY_HANDLE_ALIASES_V42 = {
    "arvind.shekhawat": "arvind.agronomy",
    "dr.arvind.shekhawat": "arvind.agronomy",
    "kavita.rathore": "kavita.crops",
    "vikramaditya.singh": "vikram.horti",
    "priya.choudhary": "priya.agri"
  };

  function normH(raw, fallbackName, uidHint) {
    const uKey = String(uidHint || "").trim();
    if (SEED_UID_HANDLES_V42[uKey]) return SEED_UID_HANDLES_V42[uKey];
    let h = "";
    if (window.fpVadSambad && typeof window.fpVadSambad.normalizeHandle === "function") {
      h = window.fpVadSambad.normalizeHandle(raw || "", fallbackName || "", uidHint || "");
    } else {
      h = String(raw || "").trim().toLowerCase().replace(/^@+/, "");
    }
    return LEGACY_HANDLE_ALIASES_V42[h] || h;
  }

  function normalizeAnyTsToIstStr(rawTs) {
    const s = String(rawTs || "").trim();
    if (!s) return "";
    if (/^\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}/.test(s)) return s;
    const d = new Date(s);
    if (!isNaN(d.getTime())) {
      return new Date(d.getTime() + 19800000).toISOString().slice(0, 19).replace("T", " ");
    }
    return s;
  }

  function parseMsgTimeMs(createdAtStr, fallbackIdx) {
    const norm = normalizeAnyTsToIstStr(createdAtStr);
    if (norm && /^\d{4}-\d{2}-\d{2}/.test(norm)) {
      const ms = Date.parse(norm.replace(" ", "T") + "+05:30");
      if (!isNaN(ms)) return ms;
    }
    const ms2 = Date.parse(String(createdAtStr || ""));
    if (!isNaN(ms2)) return ms2;
    return 1700000000000 + (fallbackIdx || 0) * 1000;
  }

  function fmtShortClock(createdAtStr) {
    const s = normalizeAnyTsToIstStr(createdAtStr);
    if (!s) return isHi() ? "अभी" : "Now";
    const todayIst = new Date(Date.now() + 19800000).toISOString().slice(0, 10);
    if (s.slice(0, 10) === todayIst && s.length >= 16) return s.slice(11, 16);
    if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(5, 10);
    return s.slice(0, 10);
  }

  function loadHubState() {
    try { hubDms = JSON.parse(localStorage.getItem(DM_STORE_KEY) || "null") || []; } catch (e) { hubDms = []; }
    try { readTsByPeer = JSON.parse(localStorage.getItem(READ_TS_KEY) || "{}") || {}; } catch (e) { readTsByPeer = {}; }
    try { seenIncomingIds = JSON.parse(localStorage.getItem(SEEN_TOAST_KEY) || "{}") || {}; } catch (e) { seenIncomingIds = {}; }
    if (!hubDms.length) {
      hubDms = [{
        id: "dm_welcome_1",
        createdAt: "2026-12-20 09:00:00",
        fromUid: "vsu_expert_arvind",
        fromHandle: "arvind.agronomy",
        fromName: "Dr. Arvind Shekhawat",
        fromAvatar: "",
        toUid: "me",
        toHandle: "you",
        toName: "You",
        text: "👋 Welcome to Fasal Panna Peer Engagement Hub! Send direct messages, Crop Rx cards, Mandi rates, or Reels to any member here.",
        trackId: ""
      }];
    }
    hubDms.forEach(m => { if (m && m.id) seenIncomingIds[m.id] = 1; });
  }

  function saveHubState() {
    try {
      if (hubDms.length > 260) hubDms = hubDms.slice(-260);
      localStorage.setItem(DM_STORE_KEY, JSON.stringify(hubDms));
      localStorage.setItem(READ_TS_KEY, JSON.stringify(readTsByPeer));
      localStorage.setItem(SEEN_TOAST_KEY, JSON.stringify(seenIncomingIds));
    } catch (e) {}
  }

  function getMe() {
    const p = (window.fpVadSambad && window.fpVadSambad.getProfile) ? window.fpVadSambad.getProfile() : null;
    if (p && p.name) {
      return Object.assign({}, p, { username: normH(p.username, p.name, p.uid) });
    }
    return null;
  }

  function isMsgFromMe(m, me) {
    if (!m) return false;
    if (!me) return m.fromUid === "me";
    const myH = normH(me.username, me.name, me.uid);
    const fH  = normH(m.fromHandle, m.fromName, m.fromUid);
    const tH  = normH(m.toHandle, m.toName, m.toUid);
    /* @handle is strictly authoritative so two accounts that ever shared a device UID never flip incoming/outgoing! */
    if (myH && fH) {
      if (fH === myH && tH && tH !== myH) return true;
      if (fH !== myH && tH === myH) return false;
      return fH === myH;
    }
    return Boolean(me.uid && m.fromUid === me.uid);
  }

  function isMsgToMe(m, me) {
    if (!m) return false;
    if (m.id === "dm_welcome_1") return true;
    if (!me) return m.toUid === "me";
    const myH = normH(me.username, me.name, me.uid);
    const tH  = normH(m.toHandle, m.toName, m.toUid);
    const fH  = normH(m.fromHandle, m.fromName, m.fromUid);
    if (m.toUid === "me") return true;
    if (myH && tH) {
      if (tH === myH && fH !== myH) return true;
      return tH === myH;
    }
    return Boolean(me.uid && m.toUid === me.uid);
  }

  function peerKey(peerObj) {
    if (!peerObj) return "";
    return normH(peerObj.username, peerObj.name, peerObj.uid) || String(peerObj.uid || "").toLowerCase();
  }

  function isMsgWithPeer(m, peer, me) {
    if (!m || !peer) return false;
    if (m.id === "dm_welcome_1" && (peer.uid === "vsu_expert_arvind" || normH(peer.username) === "arvind.agronomy")) return true;
    const pH  = normH(peer.username, peer.name, peer.uid);
    const pU  = peer.uid || "";
    const myH = me ? normH(me.username, me.name, me.uid) : "";
    const fH  = normH(m.fromHandle, m.fromName, m.fromUid);
    const tH  = normH(m.toHandle, m.toName, m.toUid);

    if (myH && pH && fH && tH) {
      return (fH === myH && tH === pH) || (fH === pH && (tH === myH || m.toUid === "me"));
    }
    const fromMe   = isMsgFromMe(m, me);
    const toMe     = isMsgToMe(m, me);
    const toPeer   = (pH && tH) ? (tH === pH) : Boolean(pU && m.toUid === pU);
    const fromPeer = (pH && fH) ? (fH === pH) : Boolean(pU && m.fromUid === pU);
    return (fromMe && toPeer) || (fromPeer && toMe);
  }

  function summarizePlainPreview(rawText) {
    let s = String(rawText || "").trim();
    const repM = s.match(/^\[\[FP_REPLY:(\{[\s\S]*?\})\]\]\s*([\s\S]*)$/);
    if (repM) s = (repM[2] || "").trim();

    if (/^\[\[FP_MCHK:\{/.test(s)) return "⏳ Syncing attachment...";

    let m = s.match(SHARE_TAG_RE);
    if (m) {
      let o = {}; try { o = JSON.parse(m[1]); } catch (e) {}
      const rest = s.replace(SHARE_TAG_RE, "").trim();
      return `${o.kind === "reel" ? "🎬 Shared Reel" : "📝 Shared Post"} ${o.author || ""}${rest ? " • " + rest : ""}`.trim();
    }
    m = s.match(CROP_TAG_RE);
    if (m) {
      let o = {}; try { o = JSON.parse(m[1]); } catch (e) {}
      return `🌾 Crop Rx: ${o.crop || "Crop"} — ${o.title || "Advisory"}`;
    }
    m = s.match(MANDI_TAG_RE);
    if (m) {
      let o = {}; try { o = JSON.parse(m[1]); } catch (e) {}
      return `📊 Mandi: ${o.quote || "APMC Rate"}`;
    }
    m = s.match(WAVE_TAG_RE);
    if (m) {
      const rest = s.replace(WAVE_TAG_RE, "").trim();
      return rest || "👋 Waved Namaste to connect!";
    }
    m = s.match(/\[\[FP_MEDIA:(\{[\s\S]*?\})\]\]\s*([\s\S]*)/);
    if (m) {
      let o = {}; try { o = JSON.parse(m[1]); } catch (e) {}
      const rest = (m[2] || "").trim();
      const lbl = o.kind === "image"
        ? "🖼️ Photo"
        : (o.kind === "video"
          ? "🎬 Video"
          : (o.kind === "audio" ? "🎙️ Voice Note" : `📎 ${o.name || "File"}`));
      return lbl + (rest ? " • " + rest : "");
    }
    if (s.includes("[[FP_MEDIA:{")) {
      const nm = (s.match(/"name"\s*:\s*"([^"]+)"/) || [])[1] || "Photo";
      const kd = (s.match(/"kind"\s*:\s*"([^"]+)"/) || [])[1] || "image";
      return `${kd === "video" ? "🎬" : (kd === "audio" ? "🎙️" : "🖼️")} ${nm}`;
    }
    if (s.length > 240 && !/\s/.test(s.slice(0, 200)) && /^[A-Za-z0-9+/=\r\n]+$/.test(s.slice(0, 240))) {
      return "🖼️ Shared Photo";
    }
    return repM ? ("↩ " + s) : s;
  }

  /* Synthesize COMPLETE Peer Map from Known Directory + All Sent/Received DMs + Remote Waves! */
  function buildCompletePeersIndex() {
    const me = getMe();
    const myH = me ? normH(me.username, me.name, me.uid) : "";
    const byHandle = {};

    const putPeer = p => {
      if (!p || (!p.name && !p.username)) return;
      const h = normH(p.username, p.name, p.uid);
      if (!h) return;
      if (me && (h ? h === myH : Boolean(p.uid && p.uid === me.uid))) return;
      const existing = byHandle[h];
      if (!existing) {
        byHandle[h] = {
          uid: p.uid || ("peer_" + h),
          username: h,
          name: p.name || ("@" + h),
          role: p.role || "user",
          position: p.position || "",
          location: p.location || "India",
          crops: p.crops || "",
          avatar: p.avatar || "./icon-192.png",
          whatsapp: p.whatsapp || "",
          verified: Boolean(p.verified)
        };
      } else {
        if (p.uid && String(existing.uid).startsWith("peer_")) existing.uid = p.uid;
        if (p.name && !String(p.name).startsWith("@")) existing.name = p.name;
        if (p.avatar && p.avatar !== "./icon-192.png" && existing.avatar === "./icon-192.png") existing.avatar = p.avatar;
        if (p.location && existing.location === "India") existing.location = p.location;
        if (p.position && !existing.position) existing.position = p.position;
        if (p.crops && !existing.crops) existing.crops = p.crops;
        if (p.whatsapp && !existing.whatsapp) existing.whatsapp = p.whatsapp;
        if (p.verified) existing.verified = true;
      }
    };

    const known = (window.fpVadSambad && window.fpVadSambad.searchPeersLocal)
      ? window.fpVadSambad.searchPeersLocal("", "all")
      : ((window.fpVadSambad && window.fpVadSambad.getPeers) ? window.fpVadSambad.getPeers() : []);
    (known || []).forEach(putPeer);

    /* Ensure EVERY sender or recipient in hubDms appears in Inbox even if they have 0 posts! */
    hubDms.forEach(m => {
      if (!m) return;
      if (isMsgFromMe(m, me)) {
        putPeer({ uid: m.toUid, username: m.toHandle, name: m.toName || m.toHandle });
      } else if (isMsgToMe(m, me)) {
        putPeer({ uid: m.fromUid, username: m.fromHandle, name: m.fromName || m.fromHandle, avatar: m.fromAvatar || "" });
      }
    });

    /* Also synthesize any peer who waved */
    (window._vsRemoteWaves || []).forEach(w => {
      if (!w) return;
      if (me && w.toUid === me.uid) {
        putPeer({ uid: w.fromUid, username: "", name: w.fromName, role: w.fromRole, avatar: w.fromAvatar });
      } else if (me && w.fromUid === me.uid) {
        putPeer({ uid: w.toUid, username: "", name: w.toName });
      }
    });

    return Object.values(byHandle);
  }

  function buildConversationSummaries() {
    const me = getMe();
    const peers = buildCompletePeersIndex();
    const summaries = [];

    peers.forEach(peer => {
      const thread = [];
      hubDms.forEach((m, idx) => {
        if (isMsgWithPeer(m, peer, me)) {
          thread.push({ msg: m, tsMs: parseMsgTimeMs(m.createdAt, idx) });
        }
      });
      if (!thread.length) return;
      thread.sort((a, b) => a.tsMs - b.tsMs);
      const last = thread[thread.length - 1];
      const pk = peerKey(peer);
      const lastRead = Number(readTsByPeer[pk] || 0);
      const unreadCnt = thread.filter(x => x.msg.id !== "dm_welcome_1" && !isMsgFromMe(x.msg, me) && x.tsMs > lastRead).length;
      summaries.push({
        peer: peer,
        lastMsg: last.msg,
        lastTsMs: last.tsMs,
        lastFromMe: isMsgFromMe(last.msg, me),
        unreadCount: unreadCnt,
        totalCount: thread.length
      });
    });

    summaries.sort((a, b) => b.lastTsMs - a.lastTsMs);
    return summaries;
  }

  function getTotalUnreadCount() {
    return buildConversationSummaries().reduce((sum, s) => sum + s.unreadCount, 0);
  }

  function markPeerThreadRead(peer) {
    if (!peer) return;
    const pk = peerKey(peer);
    if (!pk) return;
    readTsByPeer[pk] = Date.now() + 2000;
    saveHubState();
    updateAllInboxUnreadBadges();
  }

  function updateAllInboxUnreadBadges() {
    const unread = getTotalUnreadCount();
    const txt = unread > 9 ? "9+" : String(unread);

    const topBadge = document.getElementById("inboxUnreadBadge");
    if (topBadge) {
      topBadge.textContent = txt;
      topBadge.classList.toggle("show", unread > 0);
    }

    const deskBadge = document.getElementById("fpdInboxBadge");
    if (deskBadge) {
      deskBadge.textContent = txt;
      deskBadge.style.display = unread > 0 ? "inline-flex" : "none";
    }

    /* Update Community sub-rail `Messages` pill counter if mounted */
    document.querySelectorAll('#vadTopicRail [data-vf="inbox"]').forEach(pill => {
      let b = pill.querySelector(".vtopic-cnt");
      if (unread > 0) {
        if (!b) {
          b = document.createElement("span");
          b.className = "vtopic-cnt";
          b.style.background = "#2563eb";
          b.style.color = "#fff";
          pill.appendChild(b);
        }
        b.textContent = txt;
      } else if (b) {
        b.remove();
      }
    });

    const mobBackBadge = document.getElementById("phMobBackUnread");
    if (mobBackBadge) {
      mobBackBadge.textContent = txt;
      mobBackBadge.style.display = unread > 0 ? "inline-flex" : "none";
    }
  }

  /* ---------------- Real-Time Remote Sync & Live Receiver Toast ---------------- */
  async function syncPeerInboxRemote(showToastOnManual) {
    if (syncingNow || !navigator.onLine || !window.fpVadSambad) return false;
    const me = getMe();
    if (!me) return false;
    syncingNow = true;
    const syncBtn = document.getElementById("phSyncNowBtn");
    if (syncBtn) syncBtn.classList.add("spinning");

    try {
      const myH = normH(me.username, me.name, me.uid);
      let res = null;
      try {
        const ep = (typeof APP_CONFIG !== "undefined" && APP_CONFIG.analyticsEndpoint) || "";
        if (ep && ep.startsWith("https://script.google.com/")) {
          const sep = ep.includes("?") ? "&" : "?";
          const gRes = await fetch(`${ep}${sep}action=vs_dm_list&uid=${encodeURIComponent(me.uid || "")}&handle=${encodeURIComponent(myH || "")}&_t=${Date.now()}`, {
            method: "GET", credentials: "omit", cache: "no-store", redirect: "follow"
          });
          if (gRes && gRes.ok) res = await gRes.json();
        }
      } catch (eGet) {}
      if (!res || typeof res !== "object") {
        res = await window.fpVadSambad.postGas({
          action: "vs_dm_list",
          uid: me.uid,
          handle: myH
        }, 12000);
      }

      let newlyReceived = [];
      if (res && res.ok && Array.isArray(res.messages)) {
        const delSet = new Set(Array.isArray(res.deletedIds) ? res.deletedIds : []);
        const byIdMap = new Map();
        hubDms.forEach(m => { if (m && m.id) byIdMap.set(m.id, m); });

        res.messages.forEach(m => {
          if (!m || !m.id) return;
          const existing = byIdMap.get(m.id);
          if (!existing) {
            hubDms.push(m);
            byIdMap.set(m.id, m);
            const isCtl = /^\[\[FP_CTL:\{[\s\S]*?\}\]\]$/.test(String(m.text || "").trim());
            if (!isCtl && !seenIncomingIds[m.id]) {
              seenIncomingIds[m.id] = 1;
              if (!isMsgFromMe(m, me) && isMsgToMe(m, me)) {
                newlyReceived.push(m);
              }
            }
          } else {
            /* Update text, seenAt, editedAt in-place while protecting intact local media from older truncated sheet rows */
            const localFullMedia = String(existing.text || "").length > 1200 && /\}\]\][\s\S]*$/.test(existing.text || "");
            const remTruncMedia  = String(m.text || "").startsWith("[[FP_MEDIA:{") && !/\}\]\]/.test(m.text || "");
            if (!localFullMedia || !remTruncMedia) existing.text = m.text;
            if (m.trackId) existing.trackId = m.trackId;
            if (m.seenAt) existing.seenAt = m.seenAt;
            if (m.editedAt) existing.editedAt = m.editedAt;
          }
        });

        /* Apply fallback [[FP_CTL:...]] packets (edit / del / seen) directly onto hubDms */
        const ctlIds = new Set();
        hubDms.forEach(m => {
          const cm = String((m && m.text) || "").trim().match(/^\[\[FP_CTL:(\{[\s\S]*?\})\]\]$/);
          if (!cm) return;
          ctlIds.add(m.id);
          let ctl = null; try { ctl = JSON.parse(cm[1]); } catch (e) {}
          if (!ctl) return;
          if (ctl.op === "del" && ctl.id) delSet.add(ctl.id);
          else if (ctl.op === "edit" && ctl.id && ctl.txt) {
            const t = byIdMap.get(ctl.id);
            if (t) { t.text = ctl.txt; t.editedAt = ctl.ts || m.createdAt || "Edited"; }
          } else if (ctl.op === "seen") {
            const fH = normH(m.fromHandle, m.fromName, m.fromUid);
            const tH = normH(m.toHandle, m.toName, m.toUid);
            hubDms.forEach(orig => {
              if (!orig || ctlIds.has(orig.id)) return;
              if (normH(orig.fromHandle, orig.fromName, orig.fromUid) === tH && normH(orig.toHandle, orig.toName, orig.toUid) === fH) {
                if (!orig.seenAt) orig.seenAt = ctl.ts || m.createdAt || "Seen";
              }
            });
          }
        });

        if (delSet.size > 0 || ctlIds.size > 0) {
          hubDms = hubDms.filter(m => m && m.id && !delSet.has(m.id) && !ctlIds.has(m.id));
        }

        if (newlyReceived.length > 0) {
          /* If user is actively looking at this exact sender's thread right now, mark it read */
          const modalOpen = document.getElementById("fpPeerHubModal")?.classList.contains("open");
          newlyReceived.forEach(nm => {
            const senderPeer = {
              uid: nm.fromUid,
              username: normH(nm.fromHandle, nm.fromName, nm.fromUid),
              name: nm.fromName || nm.fromHandle || "Peer",
              avatar: nm.fromAvatar || "./icon-192.png"
            };
            if (modalOpen && activePeer && isMsgWithPeer(nm, activePeer, me) && (window.innerWidth >= 860 || mobilePane === "chat")) {
              markPeerThreadRead(activePeer);
            } else {
              showIncomingDmLiveBanner(senderPeer, nm);
            }
          });
        }

        saveHubState();
        updateAllInboxUnreadBadges();
        if (document.getElementById("fpPeerHubModal")?.classList.contains("open")) {
          renderPeerHubLeftPane();
          const curInp = document.getElementById("phMsgInput");
          const hadFocus = Boolean(curInp && document.activeElement === curInp);
          const draftVal = curInp ? curInp.value : "";
          if (!(hadFocus && draftVal.length > 0 && newlyReceived.length === 0)) {
            renderPeerHubRightThread();
            const nextInp = document.getElementById("phMsgInput");
            if (nextInp && draftVal) {
              nextInp.value = draftVal;
              if (hadFocus) nextInp.focus();
            }
          }
        }
      }
      if (showToastOnManual && typeof showToast === "function") {
        showToast(isHi() ? "✓ इनबॉक्स सिंक हो गया!" : "✓ Inbox synced with cloud!");
      }
      return true;
    } catch (e) {
      return false;
    } finally {
      syncingNow = false;
      if (syncBtn) syncBtn.classList.remove("spinning");
    }
  }

  function showIncomingDmLiveBanner(senderPeer, msgObj) {
    const bar = document.getElementById("fpRtToast");
    const preview = summarizePlainPreview(msgObj.text).slice(0, 68);
    if (bar) {
      document.getElementById("fpRtToastImg").src = senderPeer.avatar || "./icon-192.png";
      document.getElementById("fpRtToastMsg").innerHTML = `💬 <b>${esc(senderPeer.name)} (@${esc(senderPeer.username)})</b>: ${esc(preview)}`;
      const btn = document.getElementById("fpRtToastBtn");
      btn.textContent = isHi() ? "चैट खोलें →" : "Reply →";
      btn.onclick = () => {
        bar.classList.remove("show");
        window.fpOpenPeerEngageHub({ peer: senderPeer });
      };
      bar.classList.add("show");
      setTimeout(() => bar.classList.remove("show"), 6500);
    } else if (typeof showToast === "function") {
      showToast(`💬 ${senderPeer.name}: ${preview}`);
    }
    const topBtn = document.getElementById("topInboxBtn");
    if (topBtn) {
      topBtn.classList.remove("bell-ring");
      void topBtn.offsetWidth;
      topBtn.classList.add("bell-ring");
    }
  }

  /* ---------------- Core Message Dispatcher (Used by Chat, Reel Share, Crop Rx, Mandi & Waves) ---------------- */
  function dispatchDirectMessageToPeer(targetPeer, rawText) {
    const me = getMe();
    if (!me) {
      document.getElementById("fpPeerHubModal")?.classList.remove("open");
      if (window.fpVadSambad) window.fpVadSambad.openIdentity("profile");
      if (typeof showToast === "function") {
        showToast(isHi() ? "संदेश भेजने हेतु 5 सेकंड में अपना @username चुनें" : "Set your @username in 5 seconds to engage with peers");
      }
      return null;
    }
    const cleanTxt = String(rawText || "").trim();
    if (!targetPeer || !cleanTxt) return null;

    const myH = normH(me.username, me.name, me.uid);
    const toH = normH(targetPeer.username, targetPeer.name, targetPeer.uid);
    const nowIst = new Date(Date.now() + 19800000).toISOString().slice(0, 19).replace("T", " ");
    const msgObj = {
      id: "dm_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      createdAt: nowIst,
      fromUid: me.uid,
      fromHandle: myH,
      fromName: me.name,
      fromAvatar: (String(me.avatar || "").startsWith("http") || (String(me.avatar || "").startsWith("data:image/") && !String(me.avatar || "").startsWith("data:image/svg") && String(me.avatar || "").length <= 16000)) ? String(me.avatar) : "",
      toUid: targetPeer.uid || ("peer_" + toH),
      toHandle: toH,
      toName: targetPeer.name || ("@" + toH),
      text: cleanTxt,
      trackId: ""
    };

    hubDms.push(msgObj);
    seenIncomingIds[msgObj.id] = 1;
    markPeerThreadRead(targetPeer);
    saveHubState();
    if (dmBc) { try { dmBc.postMessage({ type: "DM_NEW", msg: msgObj }); } catch (e) {} }

    if (window.fpVadSambad && window.fpVadSambad.postGas) {
      window.fpVadSambad.postGas({
        action: "vs_dm_send",
        id: msgObj.id,
        fromUid: msgObj.fromUid,
        fromHandle: msgObj.fromHandle,
        fromName: msgObj.fromName,
        fromAvatar: msgObj.fromAvatar,
        toUid: msgObj.toUid,
        toHandle: msgObj.toHandle,
        toName: msgObj.toName,
        text: msgObj.text
      }, 15000);
    }

    updateAllInboxUnreadBadges();
    if (document.getElementById("fpPeerHubModal")?.classList.contains("open")) {
      renderPeerHubLeftPane();
      renderPeerHubRightThread();
    }
    return msgObj;
  }

  window.fpSendDirectPayloadToPeer = function(targetPeer, payloadText) {
    return dispatchDirectMessageToPeer(targetPeer, payloadText);
  };

  window._fpResetInboxOnAccountSwitch = () => {
    activePeer = null;
    loadHubState();
    updateAllInboxUnreadBadges();
    if (document.getElementById("fpPeerHubModal")?.classList.contains("open")) {
      renderPeerHubLeftPane();
      renderPeerHubRightThread();
    }
  };

  window._fpPeerHubApi = {
    getDms: () => hubDms,
    getActivePeer: () => activePeer,
    refreshUI: () => {
      saveHubState();
      updateAllInboxUnreadBadges();
      if (document.getElementById("fpPeerHubModal")?.classList.contains("open")) {
        renderPeerHubLeftPane();
        renderPeerHubRightThread();
      }
    },
    updateLocalDm: (msgId, mode, newText, tsStr) => {
      const idx = hubDms.findIndex(x => x && x.id === msgId);
      if (idx < 0) return null;
      const target = hubDms[idx];
      if (mode === "delete") {
        hubDms.splice(idx, 1);
      } else {
        target.text = newText;
        target.editedAt = tsStr || "Edited";
      }
      saveHubState();
      updateAllInboxUnreadBadges();
      if (dmBc) { try { dmBc.postMessage({ type: "DM_MUTATE", id: msgId, mode: mode, newText: newText, ts: tsStr }); } catch (e) {} }
      if (document.getElementById("fpPeerHubModal")?.classList.contains("open")) {
        renderPeerHubLeftPane();
        renderPeerHubRightThread();
      }
      return target;
    },
    markIncomingSeenLocal: (peerH, tsStr) => {
      let touched = false;
      const me = getMe();
      hubDms.forEach(m => {
        if (!m || m.id === "dm_welcome_1") return;
        if (normH(m.fromHandle, m.fromName, m.fromUid) === peerH && isMsgToMe(m, me) && !m.seenAt) {
          m.seenAt = tsStr;
          touched = true;
        }
      });
      if (touched) saveHubState();
      return touched;
    }
  };

  /* ---------------- Mount Separate 2-Pane Peer Engagement & Inbox Hub Modal ---------------- */
  function ensurePeerHubModalDOM() {
    if (document.getElementById("fpPeerHubModal")) return;
    const host = document.createElement("div");
    host.style.display = "contents";
    host.innerHTML = `
      <div class="sheet-backdrop vs-pop-backdrop fp-ph-backdrop" id="fpPeerHubModal" onclick="if(event.target===this)this.classList.remove('open')">
        <div class="fp-ph-window" id="fpPeerHubWindow" data-mview="list">
          <!-- LEFT PANE: INBOX, WAVES & PEER DISCOVERY -->
          <aside class="fp-ph-left">
            <div class="fp-ph-lhdr">
              <div style="min-width:0;flex:1">
                <div class="fp-ph-ltitle">💬 <span id="phMainHeading">Direct Inbox &amp; Engagement</span></div>
                <div class="fp-ph-lme" id="phLoggedIdentitySub">🟢 Loading...</div>
              </div>
              <div style="display:flex;align-items:center;gap:6px">
                <button type="button" class="fp-ph-iconbtn" id="phSyncNowBtn" title="Sync Cloud Messages">↻</button>
                <button type="button" class="fp-ph-iconbtn ph-mob-only" onclick="document.getElementById('fpPeerHubModal').classList.remove('open')" aria-label="Close">✕</button>
              </div>
            </div>

            <div class="fp-ph-tabs">
              <button type="button" class="fp-ph-tab on" data-phtab="chats" id="phTabBtnChats">
                💬 <span id="phLblTabChats">Chats</span>
                <i class="fp-ph-tcnt" id="phCntChats">0</i>
              </button>
              <button type="button" class="fp-ph-tab" data-phtab="waves" id="phTabBtnWaves">
                👋 <span id="phLblTabWaves">Waves</span>
                <i class="fp-ph-tcnt" id="phCntWaves" style="display:none">0</i>
              </button>
              <button type="button" class="fp-ph-tab" data-phtab="people" id="phTabBtnPeople">
                🌐 <span id="phLblTabPeople">Peers</span>
              </button>
            </div>

            <div class="fp-ph-search">
              <span>🔍</span>
              <input type="search" id="phSearchInp" placeholder="Search @username, chats, city, or crop..." autocomplete="off">
            </div>

            <div class="fp-ph-list" id="phLeftListHost"></div>
          </aside>

          <!-- RIGHT PANE: RICH 1-ON-1 AGRI ENGAGEMENT SPACE -->
          <section class="fp-ph-right" id="phRightPaneHost"></section>
        </div>
      </div>
    `;
    document.body.appendChild(host);

    document.getElementById("phSyncNowBtn")?.addEventListener("click", () => syncPeerInboxRemote(true));

    document.querySelectorAll("#fpPeerHubModal [data-phtab]").forEach(tabBtn => {
      tabBtn.addEventListener("click", () => {
        activeHubTab = tabBtn.getAttribute("data-phtab") || "chats";
        renderPeerHubLeftPane();
      });
    });

    let remSearchTmr = null;
    const sInp = document.getElementById("phSearchInp");
    sInp?.addEventListener("input", () => {
      hubSearchQ = sInp.value || "";
      renderPeerHubLeftPane();
      clearTimeout(remSearchTmr);
      const qClean = hubSearchQ.trim();
      if (qClean.length >= 1 && window.fpVadSambad && window.fpVadSambad.fetchRemoteUsersLive) {
        remSearchTmr = setTimeout(() => {
          window.fpVadSambad.fetchRemoteUsersLive(qClean, () => renderPeerHubLeftPane());
        }, 240);
      }
    });
  }

  function renderPeerHubLeftPane() {
    const listEl = document.getElementById("phLeftListHost");
    if (!listEl) return;
    const hi = isHi();
    const me = getMe();
    const q = hubSearchQ.trim().toLowerCase().replace(/^@+/, "");

    document.getElementById("phMainHeading").textContent = hi ? "मेरा इनबॉक्स व संवाद स्पेस" : "Direct Inbox & Engagement";
    document.getElementById("phLblTabChats").textContent = hi ? "चैट्स" : "Chats";
    document.getElementById("phLblTabWaves").textContent = hi ? "नमस्ते" : "Waves";
    document.getElementById("phLblTabPeople").textContent = hi ? "साथी" : "Peers";

    const meSub = document.getElementById("phLoggedIdentitySub");
    if (meSub) {
      if (me) {
        meSub.innerHTML = `🟢 <b>${esc(me.name)}</b> (@${esc(me.username)})`;
      } else {
        meSub.innerHTML = `<button type="button" class="fp-ph-claim-inline" id="phClaimInlineBtn">⚡ ${hi ? "चैट हेतु @username चुनें / साइन-इन" : "Claim @username or Sign In →"}</button>`;
        document.getElementById("phClaimInlineBtn")?.addEventListener("click", () => {
          document.getElementById("fpPeerHubModal")?.classList.remove("open");
          window.fpVadSambad && window.fpVadSambad.openIdentity("profile");
        });
      }
    }

    document.querySelectorAll("#fpPeerHubModal [data-phtab]").forEach(b => {
      b.classList.toggle("on", b.getAttribute("data-phtab") === activeHubTab);
    });

    const summaries = buildConversationSummaries();
    const unreadTotal = summaries.reduce((s, x) => s + x.unreadCount, 0);
    const cntChatsEl = document.getElementById("phCntChats");
    if (cntChatsEl) {
      cntChatsEl.textContent = unreadTotal > 0 ? `${unreadTotal} new` : String(summaries.length);
      cntChatsEl.classList.toggle("has-unread", unreadTotal > 0);
    }

    /* Count wave threads / remote waves */
    const waveItems = collectWaveItems(me);
    const cntWavesEl = document.getElementById("phCntWaves");
    if (cntWavesEl) {
      cntWavesEl.textContent = String(waveItems.length);
      cntWavesEl.style.display = waveItems.length > 0 ? "inline-flex" : "none";
    }

    const allPeers = buildCompletePeersIndex();

    if (activeHubTab === "chats") {
      const filteredChats = summaries.filter(s => {
        if (!q) return true;
        const p = s.peer;
        const hay = `${p.username} ${p.name} ${p.location} ${p.crops} ${summarizePlainPreview(s.lastMsg.text)}`.toLowerCase();
        return hay.includes(q);
      });

      if (!filteredChats.length) {
        listEl.innerHTML = `
          <div class="fp-ph-empty">
            <div style="font-size:1.8rem">💬</div>
            <strong>${hi ? "अभी कोई सक्रिय चैट नहीं है" : "No matching conversations yet"}</strong>
            <p>${hi ? "किसी भी साथी से 1-on-1 संवाद, रील या फ़सल सलाह साझा करने हेतु 'साथी (Peers)' टैब खोलें।" : "Tap 'Peers' above to start a 1-on-1 chat, share a Crop Rx, or send a Reel to any member."}</p>
            <button type="button" class="fp-ph-pribtn" id="phJumpPeersBtn">🌐 ${hi ? "सक्रिय साथी देखें →" : "Browse Active Peers →"}</button>
          </div>`;
        document.getElementById("phJumpPeersBtn")?.addEventListener("click", () => {
          activeHubTab = "people";
          renderPeerHubLeftPane();
        });
        return;
      }

      listEl.innerHTML = filteredChats.map(s => {
        const p = s.peer;
        const isSel = Boolean(activePeer && peerKey(activePeer) === peerKey(p));
        const preview = summarizePlainPreview(s.lastMsg.text);
        const dirTag = s.lastFromMe
          ? `<span class="fp-ph-you-pill">${hi ? "आप:" : "You:"}</span> `
          : "";
        return `
          <div class="fp-ph-row ${isSel ? "active" : ""} ${s.unreadCount > 0 ? "unread" : ""}" data-ph-open-h="${esc(p.username)}">
            <div class="fp-ph-av">
              <img src="${esc(p.avatar || "./icon-192.png")}" alt="">
              <i></i>
            </div>
            <div class="fp-ph-rmeta">
              <div class="fp-ph-rtop">
                <strong>${esc(p.name)} ${p.verified ? '<span class="vs-ver-tick">✓</span>' : ""}</strong>
                <time>${esc(fmtShortClock(s.lastMsg.createdAt))}</time>
              </div>
              <div class="fp-ph-rhandle">@${esc(p.username)} • 📍 ${esc((p.location || "India").split(",")[0])}</div>
              <div class="fp-ph-rprev">${dirTag}${esc(preview)}</div>
            </div>
            ${s.unreadCount > 0 ? `<span class="fp-ph-ubadge">${s.unreadCount}</span>` : ""}
          </div>`;
      }).join("");
    } else if (activeHubTab === "waves") {
      if (!waveItems.length) {
        listEl.innerHTML = `
          <div class="fp-ph-empty">
            <div style="font-size:1.8rem">👋</div>
            <strong>${hi ? "अभी कोई नमस्ते पिंग नहीं है" : "No Wave handshakes yet"}</strong>
            <p>${hi ? "किसी भी प्रोफ़ाइल पर '👋 Wave' दबाते ही वह यहां और चैट में दिखेगा।" : "Tap '👋 Wave' on any member profile to send a quick handshake."}</p>
          </div>`;
        return;
      }
      listEl.innerHTML = waveItems.map(w => `
        <div class="fp-ph-row" data-ph-open-h="${esc(w.peer.username)}">
          <div class="fp-ph-av">
            <img src="${esc(w.peer.avatar || "./icon-192.png")}" alt="">
            <i></i>
          </div>
          <div class="fp-ph-rmeta">
            <div class="fp-ph-rtop">
              <strong>${esc(w.peer.name)}</strong>
              <time>${esc(w.clock)}</time>
            </div>
            <div class="fp-ph-rhandle">@${esc(w.peer.username)} • ${w.outgoing ? (hi ? "आपने नमस्ते भेजा" : "You waved 👋") : (hi ? "ने नमस्ते भेजा 👋" : "Waved at you 👋")}</div>
            <div class="fp-ph-rprev">${esc(w.note)}</div>
          </div>
          <span class="fp-ph-chat-chip">${hi ? "चैट →" : "Chat →"}</span>
        </div>`).join("");
    } else {
      const matchedPeers = allPeers.filter(p => {
        if (!q) return true;
        return `${p.username} ${p.name} ${p.role} ${p.position} ${p.location} ${p.crops}`.toLowerCase().includes(q);
      });
      listEl.innerHTML = matchedPeers.map(p => {
        const isFol = window._fpIsFollowedConn && window._fpIsFollowedConn(p.uid);
        const rm = ROLE_LABELS[String(p.role || "user").toLowerCase()] || ROLE_LABELS.user;
        return `
          <div class="fp-ph-row ${activePeer && peerKey(activePeer) === peerKey(p) ? "active" : ""}" data-ph-open-h="${esc(p.username)}">
            <div class="fp-ph-av">
              <img src="${esc(p.avatar || "./icon-192.png")}" alt="">
              <i></i>
            </div>
            <div class="fp-ph-rmeta">
              <div class="fp-ph-rtop">
                <strong>${esc(p.name)} ${p.verified ? '<span class="vs-ver-tick">✓</span>' : ""}</strong>
                ${isFol ? `<span class="vs-ish-conn-tag">${hi ? "🤝 जुड़ाव" : "🤝 Connected"}</span>` : ""}
              </div>
              <div class="fp-ph-rhandle">@${esc(p.username)} • ${rm.icon} ${esc(hi ? rm.hi : rm.en)}</div>
              <div class="fp-ph-rprev">📍 ${esc(p.location || "India")}${p.crops ? " • 🌱 " + esc(p.crops) : ""}</div>
            </div>
            <span class="fp-ph-chat-chip">${hi ? "संदेश" : "Engage"}</span>
          </div>`;
      }).join("") || `<div class="fp-ph-empty"><strong>${hi ? "कोई सदस्य नहीं मिला" : "No members matched"}</strong></div>`;
    }

    listEl.querySelectorAll("[data-ph-open-h]").forEach(row => {
      row.addEventListener("click", () => {
        const h = row.getAttribute("data-ph-open-h");
        const found = buildCompletePeersIndex().find(x => x.username === h);
        if (found) openConversationInHub(found);
      });
    });
  }

  function collectWaveItems(me) {
    const peers = buildCompletePeersIndex();
    const out = [];
    const seen = new Set();

    hubDms.slice().reverse().forEach(m => {
      if (!m || !WAVE_TAG_RE.test(String(m.text || ""))) return;
      const fromMe = isMsgFromMe(m, me);
      const toMe = isMsgToMe(m, me);
      if (!fromMe && !toMe) return;
      const targetH = fromMe ? normH(m.toHandle, m.toName, m.toUid) : normH(m.fromHandle, m.fromName, m.fromUid);
      if (!targetH || seen.has(targetH)) return;
      seen.add(targetH);
      const p = peers.find(x => x.username === targetH) || {
        uid: fromMe ? m.toUid : m.fromUid,
        username: targetH,
        name: (fromMe ? m.toName : m.fromName) || ("@" + targetH),
        avatar: (!fromMe && m.fromAvatar) ? m.fromAvatar : "./icon-192.png"
      };
      out.push({
        peer: p,
        outgoing: fromMe,
        note: summarizePlainPreview(m.text),
        clock: fmtShortClock(m.createdAt)
      });
    });

    (window._vsRemoteWaves || []).forEach(w => {
      if (!w || !me) return;
      const outgoing = w.fromUid === me.uid;
      const incoming = w.toUid === me.uid;
      if (!outgoing && !incoming) return;
      const pUid = outgoing ? w.toUid : w.fromUid;
      const p = peers.find(x => x.uid === pUid) || {
        uid: pUid,
        username: normH("", outgoing ? w.toName : w.fromName, pUid),
        name: (outgoing ? w.toName : w.fromName) || "Peer",
        avatar: (!outgoing && w.fromAvatar) ? w.fromAvatar : "./icon-192.png"
      };
      if (seen.has(p.username)) return;
      seen.add(p.username);
      out.push({ peer: p, outgoing: outgoing, note: w.note || "👋 Namaste!", clock: fmtShortClock(w.ts) });
    });

    return out;
  }

  function salvageTruncatedDataImageV47(rawText) {
    const srcMatch = String(rawText || "").match(/"src"\s*:\s*"(data:image\/[a-zA-Z0-9.+-]+;base64,[A-Za-z0-9+/=]+)/);
    if (!srcMatch) return "";
    const full = srcMatch[1];
    const commaIdx = full.indexOf(",");
    if (commaIdx < 0) return "";
    const header = full.slice(0, commaIdx + 1);
    const b64 = full.slice(commaIdx + 1);
    const validLen = b64.length - (b64.length % 4);
    return validLen > 200 ? (header + b64.slice(0, validLen)) : "";
  }

  function renderRichBubbleBodyHtml(rawText) {
    let s = String(rawText || "").trim();
    const hi = isHi();
    let quoteHtml = "";

    /* 1. Optional Leading [[FP_REPLY:{...}]] Quoted Reply Block */
    const repM = s.match(/^\[\[FP_REPLY:(\{[\s\S]*?\})\]\]\s*([\s\S]*)$/);
    if (repM) {
      let rMeta = {}; try { rMeta = JSON.parse(repM[1]); } catch (e) {}
      s = (repM[2] || "").trim();
      quoteHtml = `
        <div class="fp-v47-reply-quote" data-ph-jump-reply="${esc(rMeta.id || "")}">
          <strong>↩ ${esc(rMeta.author || "Peer")}</strong>
          <div>${esc(rMeta.preview || "")}</div>
        </div>`;
    }

    /* 2. Multi-Chunk In-Flight Guard */
    if (/^\[\[FP_MCHK:\{/.test(s)) {
      return `${quoteHtml}<div class="fp-v47-salvage-card"><span class="fp-v47-salvage-badge">⏳ ${hi ? "मीडिया सिंक हो रहा है..." : "Syncing media attachment..."}</span></div>`;
    }

    /* 3. Shared Reel / Post Card */
    let m = s.match(SHARE_TAG_RE);
    if (m) {
      let meta = {}; try { meta = JSON.parse(m[1]); } catch (e) {}
      const note = s.replace(SHARE_TAG_RE, "").trim();
      const isReel = meta.kind === "reel";
      return `${quoteHtml}<div>
        <div class="dm-reel-card" data-ph-jump-post="${esc(meta.id || "")}" data-ph-jump-kind="${esc(meta.kind || "post")}">
          <div class="dm-rc-top">
            <span class="dm-rc-tag">${isReel ? "🎬 SHARED REEL" : "📝 SHARED POST"}</span>
            <span class="dm-rc-auth">${esc(meta.author || "@member")}</span>
          </div>
          <div class="dm-rc-cap">${esc(meta.cap || "View on Fasal Panna Community")}</div>${meta.song ? `<div class="dm-rc-song-pill">🎵 ${esc(meta.song)}</div>` : ""}
          <span class="dm-rc-play">${isReel ? (hi ? "▶ रील चलाएं" : "▶ Watch Reel") : (hi ? "↗ पोस्ट खोलें" : "↗ Open Post")}</span>
        </div>
        ${note ? `<div style="margin-top:5px">${esc(note)}</div>` : ""}</div>`;
    }

    /* 4. Crop Advisory Card */
    m = s.match(CROP_TAG_RE);
    if (m) {
      let meta = {}; try { meta = JSON.parse(m[1]); } catch (e) {}
      const note = s.replace(CROP_TAG_RE, "").trim();
      return `${quoteHtml}<div>
        <div class="fp-ph-agcard crop" data-ph-jump-crop="${esc(meta.cropId || "")}">
          <div class="fp-ph-agtop">🌾 <span>${hi ? "फ़सल सलाह कार्ड" : "CROP ADVISORY CARD"}</span></div>
          <strong>${esc(meta.icon || "🌱")} ${esc(meta.crop || "Crop")} — ${esc(meta.title || "Field Guide")}</strong>
          <small>📍 ${esc(meta.dist || "India")}</small>
          <span class="fp-ph-agcta">${hi ? "🌾 फ़सल गाइड खोलें →" : "🌾 Open Crop Rx →"}</span>
        </div>
        ${note ? `<div style="margin-top:5px">${esc(note)}</div>` : ""}</div>`;
    }

    /* 5. Live Mandi Card */
    m = s.match(MANDI_TAG_RE);
    if (m) {
      let meta = {}; try { meta = JSON.parse(m[1]); } catch (e) {}
      const note = s.replace(MANDI_TAG_RE, "").trim();
      return `${quoteHtml}<div>
        <div class="fp-ph-agcard mandi" data-ph-open-mandi="1">
          <div class="fp-ph-agtop">📊 <span>${hi ? "लाइव मंडी भाव" : "LIVE APMC MANDI"}</span></div>
          <strong>${esc(meta.quote || "Regional Mandi Rate")}</strong>
          <small>${esc(meta.delta || "")} • Agmarknet / MSP Ref</small>
          <span class="fp-ph-agcta">${hi ? "📊 मंडी बोर्ड देखें →" : "📊 Open Mandi Board →"}</span>
        </div>
        ${note ? `<div style="margin-top:5px">${esc(note)}</div>` : ""}</div>`;
    }

    /* 6. Peer Wave Card */
    m = s.match(WAVE_TAG_RE);
    if (m) {
      const note = s.replace(WAVE_TAG_RE, "").trim();
      return `${quoteHtml}<div>
        <div class="fp-ph-agcard wave">
          <div class="fp-ph-agtop">👋 <span>${hi ? "नमस्ते संवाद" : "PEER HANDSHAKE"}</span></div>
          <strong>${esc(note || (hi ? "नमस्ते! आइए फ़सल पन्ना पर जुड़ें।" : "Namaste! Let's connect & collaborate on Fasal Panna."))}</strong>
        </div></div>`;
    }

    /* 7. First-Paint Complete [[FP_MEDIA:{...}]] Renderer (With Instant View & Download Controls!) */
    m = s.match(/^\[\[FP_MEDIA:(\{[\s\S]*?\})\]\]\s*([\s\S]*)$/);
    if (m) {
      let meta = {}; try { meta = JSON.parse(m[1]); } catch (e) {}
      const caption = (m[2] || "").trim();
      const src = String(meta.src || "");
      const nm = meta.name || "Attachment";
      const ext = ((nm.split(".").pop() || "FILE").toUpperCase()).slice(0, 4);
      const isPdf = ext === "PDF" || String(meta.mime || "").includes("pdf");
      if (meta.kind === "audio" && src) {
        return `${quoteHtml}<div class="fp-v47-voice-card">
          <div class="fp-v47-voice-hdr">
            <span>🎙️ ${hi ? "फील्ड वॉइस नोट" : "Field Voice Note"}${meta.dur ? ` (0:${String(meta.dur).padStart(2, "0")})` : ""}</span>
            <button type="button" class="fp-v48-mini-dl" data-fp-dl="1" title="${hi ? "डाउनलोड" : "Download"}">⬇</button>
          </div>
          <audio class="fp-v47-audio-player" controls preload="metadata" src="${esc(src)}"></audio>
          ${caption ? `<div style="margin-top:5px;white-space:pre-wrap">${esc(caption)}</div>` : ""}
        </div>`;
      }
      if (meta.kind === "image" && src) {
        return `${quoteHtml}<div>
          <div class="fp-v45-imgwrap">
            <img src="${esc(src)}" alt="${esc(nm)}" data-fp-view="1" loading="lazy">
            <div class="fp-v45-imgbar">
              <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${esc(nm)}">${esc(nm)}</span>
              <div style="display:flex;gap:5px;flex-shrink:0">
                <button type="button" data-fp-view="1">🔍 ${hi ? "देखें" : "View"}</button>
                <button type="button" data-fp-dl="1">⬇ ${hi ? "सेव" : "Save"}</button>
              </div>
            </div>
          </div>
          ${caption ? `<div style="margin-top:6px;white-space:pre-wrap">${esc(caption)}</div>` : ""}
        </div>`;
      }
      if (meta.kind === "video" && src) {
        return `${quoteHtml}<div>
          <div class="fp-v45-imgwrap">
            <video src="${esc(src)}" controls playsinline preload="metadata" style="width:100%;max-height:260px;display:block;background:#000"></video>
            <div class="fp-v45-imgbar">
              <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">🎬 ${esc(nm)}</span>
              <div style="display:flex;gap:5px;flex-shrink:0">
                <button type="button" data-fp-view="1">🔍 ${hi ? "बड़ा करें" : "Expand"}</button>
                <button type="button" data-fp-dl="1">⬇ ${hi ? "सेव" : "Save"}</button>
              </div>
            </div>
          </div>
          ${caption ? `<div style="margin-top:6px;white-space:pre-wrap">${esc(caption)}</div>` : ""}
        </div>`;
      }
      return `${quoteHtml}<div>
        <div class="fp-v45-filecard">
          <div class="fp-v45-ftop">
            <span class="fp-v45-fbadge ${isPdf ? "pdf" : ""}">${esc(ext)}</span>
            <div class="fp-v45-finfo">
              <div class="fp-v45-fname" title="${esc(nm)}">${esc(nm)}</div>
              <div class="fp-v45-fsub">${src ? (hi ? "☁️ उपलब्ध" : "☁️ Ready") : (hi ? "💾 लोकल / क्लाउड चेक" : "💾 Tap to open")}</div>
            </div>
          </div>
          <div class="fp-v45-facts">
            <button type="button" class="fp-v45-fbtn" data-fp-view="1">📖 ${hi ? (isPdf ? "PDF पढ़ें" : "खोलें") : (isPdf ? "Read PDF" : "Visualise")}</button>
            <button type="button" class="fp-v45-fbtn pri" data-fp-dl="1">⬇ ${hi ? "डाउनलोड" : "Download"}</button>
          </div>
        </div>
        ${caption ? `<div style="margin-top:6px;white-space:pre-wrap">${esc(caption)}</div>` : ""}
      </div>`;
    }

    /* 8. First-Paint Truncated [[FP_MEDIA:{... OR Unwrapped Raw Base64 Wall Firewall & Salvager (With View & Download!) */
    const isTruncMedia = s.includes("[[FP_MEDIA:{");
    const isRawB64 = !isTruncMedia && s.length > 240 && !/\s/.test(s.slice(0, 200)) && /^[A-Za-z0-9+/=\r\n]+$/.test(s.slice(0, 240));
    if (isTruncMedia || isRawB64) {
      const fileName = (s.match(/"name"\s*:\s*"([^"]+)"/) || [])[1] || "Shared_Photo.jpg";
      const kind = (s.match(/"kind"\s*:\s*"([^"]+)"/) || [])[1] || "image";
      const salvagedSrc = isTruncMedia
        ? salvageTruncatedDataImageV47(s)
        : (`data:image/jpeg;base64,${s.replace(/\s+/g, "").slice(0, s.replace(/\s+/g, "").length - (s.replace(/\s+/g, "").length % 4))}`);
      return `${quoteHtml}<div class="fp-v47-salvage-card">
        ${salvagedSrc
          ? `<div class="fp-v48-salvage-stage">
               <img class="fp-v47-salvage-img" src="${esc(salvagedSrc)}" alt="${esc(fileName)}" data-fp-view="1" data-v48-needs-heal="1">
             </div>`
          : `<div class="fp-v47-salvage-fallback">${kind === "video" ? "🎬" : "🖼️"} <strong>${esc(fileName)}</strong></div>`}
        <div class="fp-v47-salvage-badge">
          <span title="${esc(fileName)}">🖼️ ${esc(fileName)}</span>
          ${salvagedSrc
            ? `<div class="fp-v48-salvage-acts">
                 <button type="button" class="fp-v48-sbtn" data-fp-view="1">🔍 ${hi ? "देखें" : "View"}</button>
                 <button type="button" class="fp-v48-sbtn dl" data-fp-dl="1">⬇ ${hi ? "डाउनलोड" : "Download"}</button>
               </div>`
            : `<small>${hi ? "पुरानी क्लिप फ़ाइल" : "Clipped in legacy sync"}</small>`}
        </div>
      </div>`;
    }

    return `${quoteHtml}<div style="white-space:pre-wrap;word-break:break-word">${esc(s)}</div>`;
  }

  function getMsgDayKeyIst(createdAtStr) {
    const norm = normalizeAnyTsToIstStr(createdAtStr);
    if (norm && /^\d{4}-\d{2}-\d{2}/.test(norm)) return norm.slice(0, 10);
    return new Date(Date.now() + 19800000).toISOString().slice(0, 10);
  }

  function formatDaySepLabel(dayKey, hi) {
    const todayIst = new Date(Date.now() + 19800000).toISOString().slice(0, 10);
    const yestIst  = new Date(Date.now() + 19800000 - 86400000).toISOString().slice(0, 10);
    if (dayKey === todayIst) return hi ? "आज" : "Today";
    if (dayKey === yestIst)  return hi ? "कल" : "Yesterday";
    const monthsEn = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
    const parts = String(dayKey || "").split("-");
    if (parts.length === 3) {
      const mIdx = Math.max(0, Math.min(11, parseInt(parts[1], 10) - 1));
      return `${parseInt(parts[2], 10)} ${monthsEn[mIdx]} ${parts[0]}`;
    }
    return dayKey;
  }

  function buildSingleMsgRowHtml(msg, p, me, hi) {
    const mine = isMsgFromMe(msg, me);
    const textSig = `${String(msg.text || "").length}:${String(msg.text || "").slice(0, 48)}:${msg.editedAt || ""}`;
    return `
      <div class="fp-ph-msgrow ${mine ? "mine" : "theirs"} fp-msg-enter" data-row-id="${esc(msg.id)}" data-text-sig="${esc(textSig)}">
        ${!mine ? `<img class="fp-ph-msgav" src="${esc(p.avatar || "./icon-192.png")}" alt="">` : ""}
        <div class="fp-ph-bubble ${mine ? "mine" : "theirs"}" data-dm-id="${esc(msg.id)}">
          ${renderRichBubbleBodyHtml(msg.text)}
          <div class="fp-ph-bmeta">
            <span>${esc(fmtShortClock(msg.createdAt))}</span>
            ${mine ? `<span>• ${hi ? "भेजा गया ✓" : "Sent ✓"}</span>` : ""}
          </div>
        </div>
      </div>`;
  }

  function patchMessagesStreamKeyed(streamEl, thread, p, me, hi) {
    if (!streamEl) return;
    if (!thread.length) {
      if (!streamEl.querySelector(".fp-ph-thread-start")) {
        const rm = ROLE_LABELS[String(p.role || "user").toLowerCase()] || ROLE_LABELS.user;
        streamEl.innerHTML = `
          <div class="fp-ph-thread-start">
            <img src="${esc(p.avatar || "./icon-192.png")}" alt="">
            <strong>${esc(p.name)} (@${esc(p.username)})</strong>
            <small>${rm.icon} ${esc(hi ? rm.hi : rm.en)} • 📍 ${esc(p.location || "India")}${p.crops ? " • 🌱 " + esc(p.crops) : ""}</small>
            <p>${hi ? "नीचे 1-टैप कार्ड या संदेश भेजकर सीधा संवाद शुरू करें!" : "Start engaging directly — send a quick greeting, Crop Rx card, or Mandi rate below!"}</p>
          </div>`;
      }
      return;
    }

    streamEl.querySelector(".fp-ph-thread-start")?.remove();

    const wasNearBottom = (streamEl.scrollHeight - streamEl.scrollTop - streamEl.clientHeight) < 130;
    const validMsgIds = new Set(thread.map(t => t.msg.id));
    const validDays = new Set();
    thread.forEach(t => validDays.add(getMsgDayKeyIst(t.msg.createdAt)));

    /* Remove deleted message rows & obsolete day dividers cleanly */
    streamEl.querySelectorAll(".fp-ph-msgrow[data-row-id]").forEach(row => {
      if (!validMsgIds.has(row.getAttribute("data-row-id"))) row.remove();
    });
    streamEl.querySelectorAll(".fp-ph-daysep[data-day-key]").forEach(sep => {
      if (!validDays.has(sep.getAttribute("data-day-key"))) sep.remove();
    });

    const existingRows = new Map();
    streamEl.querySelectorAll(".fp-ph-msgrow[data-row-id]").forEach(r => existingRows.set(r.getAttribute("data-row-id"), r));
    const existingDays = new Map();
    streamEl.querySelectorAll(".fp-ph-daysep[data-day-key]").forEach(d => existingDays.set(d.getAttribute("data-day-key"), d));

    let lastDay = "";
    let appendedNew = false;
    let latestAddedMine = false;
    let cursorNode = streamEl.firstElementChild;

    const placeInOrder = node => {
      if (node === cursorNode) {
        cursorNode = cursorNode.nextElementSibling;
      } else {
        streamEl.insertBefore(node, cursorNode || null);
      }
    };

    thread.forEach(({ msg }) => {
      const dKey = getMsgDayKeyIst(msg.createdAt);
      if (dKey !== lastDay) {
        lastDay = dKey;
        let sepEl = existingDays.get(dKey);
        if (!sepEl) {
          sepEl = document.createElement("div");
          sepEl.className = "fp-ph-daysep";
          sepEl.setAttribute("data-day-key", dKey);
          sepEl.innerHTML = `<span>${esc(formatDaySepLabel(dKey, hi))}</span>`;
          existingDays.set(dKey, sepEl);
        }
        placeInOrder(sepEl);
      }

      const mine = isMsgFromMe(msg, me);
      const textSig = `${String(msg.text || "").length}:${String(msg.text || "").slice(0, 48)}:${msg.editedAt || ""}`;
      let rowEl = existingRows.get(msg.id);

      if (!rowEl) {
        const tmp = document.createElement("div");
        tmp.innerHTML = buildSingleMsgRowHtml(msg, p, me, hi).trim();
        rowEl = tmp.firstElementChild;
        existingRows.set(msg.id, rowEl);
        appendedNew = true;
        latestAddedMine = mine;
      } else if (rowEl.getAttribute("data-text-sig") !== textSig) {
        rowEl.setAttribute("data-text-sig", textSig);
        const bub = rowEl.querySelector(".fp-ph-bubble");
        if (bub) {
          bub.removeAttribute("data-v40-media");
          bub.removeAttribute("data-v45-media");
          bub.removeAttribute("data-v41-st");
          bub.removeAttribute("data-v47-healed");
          const metaEl = bub.querySelector(".fp-ph-bmeta");
          const senderEl = bub.querySelector(".fp-v45-sender-lbl");
          bub.innerHTML = `${senderEl ? senderEl.outerHTML : ""}${renderRichBubbleBodyHtml(msg.text)}${metaEl ? metaEl.outerHTML : ""}`;
        }
      }
      placeInOrder(rowEl);
    });

    if (appendedNew) {
      if (wasNearBottom || latestAddedMine) {
        requestAnimationFrame(() => {
          streamEl.scrollTop = streamEl.scrollHeight;
          document.getElementById("phJumpLatestBtn")?.classList.remove("show");
        });
      } else {
        document.getElementById("phJumpLatestBtn")?.classList.add("show");
      }
    }
  }

  function renderPeerHubRightThread() {
    const host = document.getElementById("phRightPaneHost");
    if (!host) return;
    const hi = isHi();
    const me = getMe();

    if (!activePeer) {
      const summaries = buildConversationSummaries();
      if (summaries[0] && window.innerWidth >= 860) {
        activePeer = summaries[0].peer;
      } else {
        host.removeAttribute("data-mounted-peer");
        host.innerHTML = `
          <div class="fp-ph-placeholder">
            <button type="button" class="fp-ph-close-desk" onclick="document.getElementById('fpPeerHubModal').classList.remove('open')">✕</button>
            <div style="font-size:2.4rem">🤝</div>
            <h3>${hi ? "साथियों के साथ सीधा कृषि संवाद" : "Peer-to-Peer Agri Engagement Space"}</h3>
            <p>${hi ? "बाईं सूची से कोई भी चैट चुनें — संदेश भेजें, रील साझा करें, फ़सल सलाह या मंडी भाव 1-टैप में भेजें।" : "Select any conversation or peer on the left to exchange direct messages, Crop Rx cards, Mandi rates, and Reels."}</p>
          </div>`;
        return;
      }
    }

    const p = activePeer;
    const pk = peerKey(p);
    const langKey = hi ? "hi" : "en";
    const rm = ROLE_LABELS[String(p.role || "user").toLowerCase()] || ROLE_LABELS.user;
    const phone = String(p.whatsapp || "").replace(/\D+/g, "").slice(-10);
    const isFol = window._fpIsFollowedConn && window._fpIsFollowedConn(p.uid);
    const unreadRem = getTotalUnreadCount();

    const thread = [];
    hubDms.forEach((m, idx) => {
      if (isMsgWithPeer(m, p, me)) thread.push({ msg: m, tsMs: parseMsgTimeMs(m.createdAt, idx) });
    });
    thread.sort((a, b) => a.tsMs - b.tsMs);

    /* FAST PATH: Persistent Shell + Keyed Bubble Diffing (Zero Composer Re-Render or Scroll Reset!) */
    const existingStream = document.getElementById("phMessagesStream");
    const existingForm = document.getElementById("phComposerForm");
    if (
      existingStream &&
      existingForm &&
      host.getAttribute("data-mounted-peer") === pk &&
      host.getAttribute("data-mounted-lang") === langKey
    ) {
      const mobUnreadEl = document.getElementById("phMobBackUnread");
      if (mobUnreadEl) {
        mobUnreadEl.textContent = String(unreadRem);
        mobUnreadEl.style.display = unreadRem > 0 ? "inline-flex" : "none";
      }
      patchMessagesStreamKeyed(existingStream, thread, p, me, hi);
      return;
    }

    host.setAttribute("data-mounted-peer", pk);
    host.setAttribute("data-mounted-lang", langKey);

    const quickReplies = hi
      ? ["👋 नमस्ते! आइए जुड़ें।", "🌱 आप अभी कौन-सी फ़सल/किस्म लगा रहे हैं?", "🌦️ आपके क्षेत्र में मौसम व स्प्रे स्थिति कैसी है?"]
      : ["👋 Namaste! Great to connect here.", "🌱 Which crop variety are you growing this season?", "🌦️ How is the crop & spray weather in your belt?"];

    host.innerHTML = `
      <header class="fp-ph-rhdr">
        <div class="fp-ph-rpeer">
          <button type="button" class="fp-ph-backbtn ph-mob-only" id="phBackToInboxBtn">
            ← <span>${hi ? "इनबॉक्स" : "Inbox"}</span>
            <i id="phMobBackUnread" style="display:${unreadRem > 0 ? "inline-flex" : "none"}">${unreadRem}</i>
          </button>
          <div class="fp-ph-av sm" id="phOpenPeerProfAv" style="cursor:pointer">
            <img src="${esc(p.avatar || "./icon-192.png")}" alt="">
            <i></i>
          </div>
          <div style="min-width:0;flex:1;cursor:pointer" id="phOpenPeerProfTxt">
            <div class="fp-ph-rpname">
              <span>${esc(p.name)}</span>
              ${p.verified ? '<span class="vs-ver-tick">✓</span>' : ""}
              <span class="fp-ph-rolepill">${rm.icon} ${esc(hi ? rm.hi : rm.en)}</span>
            </div>
            <div class="fp-ph-rpsub" id="phPeerSubLine">@${esc(p.username)} • 📍 ${esc(p.location || "India")}</div>
          </div>
        </div>
        <div class="fp-ph-racts">
          ${phone.length === 10 ? `<a class="fp-ph-actpill" href="tel:+91${esc(phone)}">📞</a><a class="fp-ph-actpill wa" href="https://wa.me/91${esc(phone)}" target="_blank" rel="noopener">WA ↗</a>` : ""}
          <button type="button" class="fp-ph-actpill" id="phViewProfBtn">🪪 ${hi ? "प्रोफ़ाइल" : "Profile"}</button>
          <button type="button" class="fp-ph-iconbtn" onclick="document.getElementById('fpPeerHubModal').classList.remove('open')" aria-label="Close">✕</button>
        </div>
      </header>

      <div class="fp-ph-ctxstrip">
        <span>${rm.icon} ${esc(p.position || (hi ? rm.hi : rm.en))}${p.crops ? " • 🌱 " + esc(p.crops) : ""}</span>
        <span id="phLiveConnBadge" style="font-size:.63rem;color:#059669;font-weight:850">${isFol ? (hi ? "✓ जुड़े हुए" : "✓ Connected") : (hi ? "🟢 सीधा संवाद खुला" : "🟢 Direct Chat Open")}</span>
      </div>

      <div class="fp-ph-stream" id="phMessagesStream"></div>
      <button type="button" class="fp-ph-jumplatest" id="phJumpLatestBtn">${hi ? "↓ नया संदेश देखें" : "↓ New message"}</button>

      <div class="fp-ph-attachbar">
        <button type="button" class="fp-ph-attchip" id="phAttachCropBtn">🌾 ${hi ? "फ़सल सलाह भेजें" : "Send Crop Rx"}</button>
        <button type="button" class="fp-ph-attchip" id="phAttachMandiBtn">📊 ${hi ? "मंडी भाव भेजें" : "Send Mandi"}</button>
        <button type="button" class="fp-ph-attchip" id="phAttachWaveBtn">👋 ${hi ? "नमस्ते भेजें" : "Send Wave"}</button>
        ${quickReplies.map(qr => `<button type="button" class="fp-ph-qchip" data-ph-qr="${esc(qr)}">${esc(qr)}</button>`).join("")}
      </div>

      <form class="fp-ph-composer" id="phComposerForm">
        <input type="text" id="phMsgInput" placeholder="${hi ? `@${p.username} को संदेश लिखें...` : `Message @${p.username}...`}" maxlength="900" autocomplete="off">
        <button type="submit" class="fp-ph-sendbtn">${hi ? "भेजें ➤" : "Send ➤"}</button>
      </form>
    `;

    const streamEl = document.getElementById("phMessagesStream");
    patchMessagesStreamKeyed(streamEl, thread, p, me, hi);
    if (streamEl) {
      streamEl.scrollTop = streamEl.scrollHeight;
      streamEl.addEventListener("scroll", () => {
        if ((streamEl.scrollHeight - streamEl.scrollTop - streamEl.clientHeight) < 80) {
          document.getElementById("phJumpLatestBtn")?.classList.remove("show");
        }
      }, { passive: true });
    }

    document.getElementById("phJumpLatestBtn")?.addEventListener("click", () => {
      if (streamEl) streamEl.scrollTo({ top: streamEl.scrollHeight, behavior: "smooth" });
      document.getElementById("phJumpLatestBtn")?.classList.remove("show");
    });

    document.getElementById("phBackToInboxBtn")?.addEventListener("click", () => {
      mobilePane = "list";
      document.getElementById("fpPeerHubWindow")?.setAttribute("data-mview", "list");
      renderPeerHubLeftPane();
    });

    const openProfFn = () => {
      document.getElementById("fpPeerHubModal")?.classList.remove("open");
      if (window.fpVadSambad) window.fpVadSambad.openMember(p.uid || p.username);
    };
    document.getElementById("phOpenPeerProfAv")?.addEventListener("click", openProfFn);
    document.getElementById("phOpenPeerProfTxt")?.addEventListener("click", openProfFn);
    document.getElementById("phViewProfBtn")?.addEventListener("click", openProfFn);

    /* Delegated Interactive In-Chat Cards (Reels, Posts, Crop Rx, Mandi, Quoted Replies) */
    if (!host._v47DelegatedClicks) {
      host._v47DelegatedClicks = true;
      host.addEventListener("click", e => {
        const postCard = e.target.closest("[data-ph-jump-post]");
        if (postCard) {
          const pid = postCard.getAttribute("data-ph-jump-post");
          const kind = postCard.getAttribute("data-ph-jump-kind");
          document.getElementById("fpPeerHubModal")?.classList.remove("open");
          if (kind === "reel" && window.fpCommunityReels && window.fpCommunityReels.openPostInReels) {
            window.fpCommunityReels.openPostInReels(pid);
          } else if (window.fpVadSambad && window.fpVadSambad.focusPost) {
            window.fpVadSambad.focusPost(pid, false);
          }
          return;
        }
        const cropCard = e.target.closest("[data-ph-jump-crop]");
        if (cropCard) {
          const cid = cropCard.getAttribute("data-ph-jump-crop");
          document.getElementById("fpPeerHubModal")?.classList.remove("open");
          if (cid && typeof selectCrop === "function") selectCrop(cid);
          return;
        }
        const mandiCard = e.target.closest("[data-ph-open-mandi]");
        if (mandiCard) {
          document.getElementById("fpPeerHubModal")?.classList.remove("open");
          if (typeof openSheet === "function") openSheet("mandiSheet");
          return;
        }
        const replyQuote = e.target.closest("[data-ph-jump-reply]");
        if (replyQuote) {
          const targetId = replyQuote.getAttribute("data-ph-jump-reply");
          if (targetId) {
            const safeTid = (typeof CSS !== "undefined" && typeof CSS.escape === "function") ? CSS.escape(targetId) : String(targetId).replace(/["\\]/g, "\\$&");
            const targetBub = document.querySelector(`#phMessagesStream .fp-ph-bubble[data-dm-id="${safeTid}"]`);
            if (targetBub) {
              targetBub.scrollIntoView({ behavior: "smooth", block: "center" });
              targetBub.classList.remove("fp-v47-flash");
              void targetBub.offsetWidth;
              targetBub.classList.add("fp-v47-flash");
            }
          }
        }
      });
    }

    /* Wire 1-Tap Agri Engagement Toolbar Buttons (Always uses current activePeer) */
    document.getElementById("phAttachCropBtn")?.addEventListener("click", () => {
      const curP = activePeer || p;
      const cId = (typeof cropId !== "undefined" && cropId) ? cropId : "wheat";
      const crObj = (typeof CROPS !== "undefined" && Array.isArray(CROPS)) ? (CROPS.find(x => x.id === cId) || CROPS[0]) : null;
      const cName = crObj ? (isHi() ? crObj.name.hi : crObj.name.en) : cId;
      const cIcon = (crObj && crObj.icon) || "🌾";
      const activeHead = document.querySelector("#stageWrap .slide.active h2.headline")?.textContent?.trim() || "Seed & Spray Guide";
      const distLbl = document.getElementById("locDistLabel")?.textContent?.replace("▾", "").trim() || "India";
      const payload = `[[FP_CROP:${JSON.stringify({ cropId: cId, icon: cIcon, crop: cName, title: activeHead.slice(0, 72), dist: distLbl })}]]`;
      dispatchDirectMessageToPeer(curP, payload);
    });

    document.getElementById("phAttachMandiBtn")?.addEventListener("click", () => {
      const curP = activePeer || p;
      const quote = document.getElementById("mandiTickerTxt")?.textContent?.trim() || "Regional APMC Mandi Rate";
      const delta = document.getElementById("mandiTickerDelta")?.textContent?.trim() || "+₹0";
      const payload = `[[FP_MANDI:${JSON.stringify({ quote: quote, delta: delta })}]]`;
      dispatchDirectMessageToPeer(curP, payload);
    });

    document.getElementById("phAttachWaveBtn")?.addEventListener("click", () => {
      const curP = activePeer || p;
      const msg = isHi() ? `👋 नमस्ते ${curP.name}! आइए फ़सल पन्ना पर कृषि अनुभव साझा करें।` : `👋 Namaste ${curP.name}! Let's connect & collaborate on Fasal Panna.`;
      dispatchDirectMessageToPeer(curP, `[[FP_WAVE:{"v":1}]] ${msg}`);
    });

    host.querySelectorAll("[data-ph-qr]").forEach(b => {
      b.addEventListener("click", () => {
        dispatchDirectMessageToPeer(activePeer || p, b.getAttribute("data-ph-qr"));
      });
    });

    document.getElementById("phComposerForm")?.addEventListener("submit", e => {
      e.preventDefault();
      const inp = document.getElementById("phMsgInput");
      const val = (inp?.value || "").trim();
      if (!val) return;
      if (dispatchDirectMessageToPeer(activePeer || p, val)) {
        inp.value = "";
        inp.focus();
      }
    });
  }

  function openConversationInHub(peerObj) {
    if (!peerObj) return;
    ensurePeerHubModalDOM();
    const h = normH(peerObj.username, peerObj.name, peerObj.uid);
    const enriched = buildCompletePeersIndex().find(x => x.username === h || (peerObj.uid && x.uid === peerObj.uid))
      || Object.assign({}, peerObj, { username: h });
    activePeer = enriched;
    mobilePane = "chat";
    document.getElementById("fpPeerHubWindow")?.setAttribute("data-mview", "chat");
    markPeerThreadRead(enriched);
    renderPeerHubLeftPane();
    renderPeerHubRightThread();
    document.getElementById("fpPeerHubModal")?.classList.add("open");
    syncPeerInboxRemote(false);
    setTimeout(() => document.getElementById("phMsgInput")?.focus(), 90);
  }

  window.fpOpenPeerEngageHub = function(opts) {
    ensurePeerHubModalDOM();
    const options = opts || {};
    if (options.tab) activeHubTab = options.tab;
    if (options.peer) {
      openConversationInHub(options.peer);
      return;
    }
    mobilePane = "list";
    document.getElementById("fpPeerHubWindow")?.setAttribute("data-mview", "list");
    const summaries = buildConversationSummaries();
    if (!activePeer && summaries[0] && window.innerWidth >= 860) {
      activePeer = summaries[0].peer;
      markPeerThreadRead(activePeer);
    }
    renderPeerHubLeftPane();
    renderPeerHubRightThread();
    document.getElementById("fpPeerHubModal")?.classList.add("open");
    syncPeerInboxRemote(false);
  };

  function bridgeGlobalInboxAndWaveEntryPoints() {
    /* Route all global Inbox & 1-on-1 Message triggers to the new Dedicated Pop-Up Hub */
    window.fpOpenDmInbox = function() {
      window.fpOpenPeerEngageHub({ tab: "chats" });
    };

    window.fpOpenDirectChatWith = function(peer) {
      if (!peer) {
        window.fpOpenPeerEngageHub({ tab: "chats" });
        return;
      }
      if (!getMe()) {
        if (window.fpVadSambad) window.fpVadSambad.openIdentity("profile");
        if (typeof showToast === "function") {
          showToast(isHi() ? "चैट शुरू करने हेतु 5 सेकंड में अपना @username चुनें" : "Set your @username in 5 seconds first");
        }
        return;
      }
      document.getElementById("vsDmSheet")?.classList.remove("open");
      openConversationInHub(peer);
    };

    window._fpSyncDmsHeartbeat = () => syncPeerInboxRemote(false);

    /* Enhance `👋 Wave` so waving ALSO creates a visible handshake card in both Sender's & Receiver's Inbox! */
    if (typeof window.sendRealtimePeerWave === "function" && !window.sendRealtimePeerWave._v39Upgraded) {
      const origWave = window.sendRealtimePeerWave;
      window.sendRealtimePeerWave = function(targetPeer) {
        origWave(targetPeer);
        if (targetPeer && getMe()) {
          const hi = isHi();
          const note = hi
            ? `👋 नमस्ते ${targetPeer.name}! आइए फ़सल पन्ना पर कृषि अनुभव साझा करें।`
            : `👋 Namaste ${targetPeer.name}! Let's connect & share crop insights on Fasal Panna.`;
          dispatchDirectMessageToPeer(targetPeer, `[[FP_WAVE:{"v":1}]] ${note}`);
        }
      };
      window.sendRealtimePeerWave._v39Upgraded = true;
    }

    /* Add a 1-Tap "💬 View Sent Items in My Inbox →" shortcut inside #vsInternalShareSheet */
    if (typeof window.fpOpenInternalShareStudio === "function" && !window.fpOpenInternalShareStudio._v39InboxLink) {
      const prevOpenIsh = window.fpOpenInternalShareStudio;
      window.fpOpenInternalShareStudio = function(postId) {
        prevOpenIsh(postId);
        const ishModal = document.getElementById("vsInternalShareSheet");
        const extBar = ishModal?.querySelector(".vs-ish-extbar");
        if (extBar && !ishModal.querySelector("#vsIshOpenMyInboxBar")) {
          const bar = document.createElement("button");
          bar.type = "button";
          bar.id = "vsIshOpenMyInboxBar";
          bar.className = "fp-ph-ish-inboxbtn";
          bar.innerHTML = `💬 <span>${isHi() ? "भेजे गए व प्राप्त संदेश मेरे इनबॉक्स में देखें →" : "Open My Sent & Received Inbox →"}</span>`;
          bar.addEventListener("click", () => {
            ishModal.classList.remove("open");
            window.fpOpenPeerEngageHub({ tab: "chats" });
          });
          extBar.insertAdjacentElement("beforebegin", bar);
        }
      };
      window.fpOpenInternalShareStudio._v39InboxLink = true;
    }
  }

  function bootPeerHubV39() {
    loadHubState();
    ensurePeerHubModalDOM();
    bridgeGlobalInboxAndWaveEntryPoints();
    updateAllInboxUnreadBadges();

    if (dmBc) {
      dmBc.onmessage = ev => {
        if (ev.data && ev.data.type === "DM_MUTATE") {
          loadHubState();
          updateAllInboxUnreadBadges();
          if (document.getElementById("fpPeerHubModal")?.classList.contains("open")) {
            renderPeerHubLeftPane();
            renderPeerHubRightThread();
          }
          return;
        }
        if (ev.data && ev.data.type === "DM_NEW" && ev.data.msg) {
          if (!hubDms.some(x => x.id === ev.data.msg.id)) {
            hubDms.push(ev.data.msg);
            updateAllInboxUnreadBadges();
            if (document.getElementById("fpPeerHubModal")?.classList.contains("open")) {
              renderPeerHubLeftPane();
              renderPeerHubRightThread();
            }
          }
        }
      };
    }

    /* Smart Background Sync Heartbeat (defers to v47 Realtime WebSocket & v45 Open-Modal Poller) */
    setTimeout(() => syncPeerInboxRemote(false), 900);
    setInterval(() => {
      if (document.visibilityState !== "visible" || !navigator.onLine) return;
      if (window._fpV47RealtimeConnected) return;
      if (document.getElementById("fpPeerHubModal")?.classList.contains("open")) return;
      syncPeerInboxRemote(false);
    }, 20000);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible" && navigator.onLine) syncPeerInboxRemote(false);
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => setTimeout(bootPeerHubV39, 120));
  else setTimeout(bootPeerHubV39, 120);
})();

/* =======================================================================
   FASAL PANNA v40.0 — ZERO-DOUBLE-SECTION CONTROLLER, SONG-TITLE-ONLY
   SHARE FORMAT & MODERN INBOX PHOTO / VIDEO / FILE / EMOJI SUITE
   ======================================================================= */
(function initFasalPannaV40SuperUiAndRichInbox() {
  const IDB_NAME      = "fp_inbox_media_v40";
  const IDB_STORE     = "blobs";
  const MEDIA_TAG_RE  = /\[\[FP_MEDIA:(\{[\s\S]*?\})\]\]\s*/;

  const EMOJI_CATS = {
    agri: {
      lbl: "🌾 Agri",
      list: ["🌾","🌱","🚜","🌦️","☀️","🌧️","💧","🌼","🍅","🥔","🌶️","🧅","🌽","🥜","🐄","🐝","🌿","🍂","🧪","🛡️","📈","📍","🇮🇳","🏡"]
    },
    faces: {
      lbl: "😊 Smileys",
      list: ["😊","😄","🙌","👏","🤝","👍","🙏","❤️","🔥","⭐","🎉","💯","🚀","💡","✅","👋","🤩","😎","💪","🫡","🤗","🥳","👀","💬"]
    },
    work: {
      lbl: "📊 Docs",
      list: ["📊","📋","📎","📄","🖼️","🎬","📦","💰","🏷️","⚖️","🔔","📌","📝","🔍","⚡","🏆","🎯","🛠️","📞","✉️","🗓️","⏰","🔗","✔️"]
    }
  };

  let activeEmojiCat = "agri";
  let emojiOpen = false;
  let stagedAttachment = null;
  let localBlobUrlCache = {};
  let v40Busy = false;

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function isHi() {
    return (typeof lang !== "undefined" && lang === "hi");
  }

  function fmtBytes(bytes) {
    const b = Number(bytes || 0);
    if (b < 1024) return b + " B";
    if (b < 1048576) return Math.max(1, Math.round(b / 1024)) + " KB";
    return (b / 1048576).toFixed(1) + " MB";
  }

  /* ---------------- 1. IndexedDB Blob Store for Local Full-Res Media ---------------- */
  function openMediaIdb() {
    return new Promise((resolve, reject) => {
      if (typeof indexedDB === "undefined") { resolve(null); return; }
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE);
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function putMediaBlobIdb(key, blob) {
    try {
      const db = await openMediaIdb();
      if (!db) return;
      await new Promise((res, rej) => {
        const tx = db.transaction(IDB_STORE, "readwrite");
        tx.objectStore(IDB_STORE).put(blob, key);
        tx.oncomplete = () => res();
        tx.onerror = () => rej(tx.error);
      });
    } catch (e) {}
  }

  async function getMediaBlobUrlIdb(key) {
    if (!key) return "";
    if (localBlobUrlCache[key]) return localBlobUrlCache[key];
    try {
      const db = await openMediaIdb();
      if (!db) return "";
      const blob = await new Promise((res, rej) => {
        const tx = db.transaction(IDB_STORE, "readonly");
        const r = tx.objectStore(IDB_STORE).get(key);
        r.onsuccess = () => res(r.result || null);
        r.onerror = () => rej(r.error);
      });
      if (blob instanceof Blob) {
        const u = URL.createObjectURL(blob);
        localBlobUrlCache[key] = u;
        return u;
      }
    } catch (e) {}
    return "";
  }

  /* ---------------- 2. Atomic Single-Section Guard (Eliminates Double-Section Bug!) ---------------- */
  function enforceSingleActiveSection() {
    const curV = document.body.getAttribute("data-vertical") || "vad";
    const vadStage = document.getElementById("vadSambadStage");
    const vadRail  = document.getElementById("vadTopicRailWrap");
    const newsStage = document.getElementById("liveNewsStage");
    const newsRail  = document.getElementById("newsTopicRailWrap");
    const cropStage = document.getElementById("stageWrap");

    if (curV !== "vad") {
      if (vadStage) {
        vadStage.classList.remove("reels-mode", "deck-mode");
        vadStage.style.display = "none";
      }
      if (vadRail) {
        vadRail.classList.remove("rail-collapsed");
        vadRail.style.display = "none";
      }
      if (window.fpCommunityReels && window.fpCommunityReels.stop) {
        window.fpCommunityReels.stop();
      }
    }
    if (curV !== "news") {
      if (newsStage) newsStage.style.display = "none";
      if (newsRail) newsRail.style.display = "none";
    }
    if (curV !== "crop") {
      if (cropStage) cropStage.style.display = "none";
    }
  }

  function wireZeroGapVerticalSwitching() {
    const afterSwitchCleanup = () => {
      enforceSingleActiveSection();
      ["vadSambadStage", "stageWrap", "liveNewsStage"].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.scrollTop = 0;
      });
    };

    if (typeof window.fpSwitchVertical === "function" && !window.fpSwitchVertical._v40Atomic) {
      const origSwitch = window.fpSwitchVertical;
      window.fpSwitchVertical = function(target) {
        if (target && target !== "vad") {
          const vs = document.getElementById("vadSambadStage");
          vs?.classList.remove("reels-mode", "deck-mode");
          if (window.fpVadSambad && window.fpVadSambad.hideForOtherTab) {
            window.fpVadSambad.hideForOtherTab();
          }
        }
        origSwitch(target);
        afterSwitchCleanup();
      };
      window.fpSwitchVertical._v40Atomic = true;
    }

    document.addEventListener("click", e => {
      const hit = e.target.closest("#fpTabVadBtn, #fpTabNewsBtn, #fpTabCropBtn, #fpBottomDock [data-bnav], #fpdNavVad, #fpdNavNews, #fpdNavCrop");
      if (hit) setTimeout(afterSwitchCleanup, 0);
    }, true);
  }

  /* ---------------- 3. Song-Title-Only Share Studio Enhancement ---------------- */
  function upgradeShareStudioMusicTitleOnly() {
    if (!window.fpVadSambad) return;
    if (typeof window.fpOpenInternalShareStudio === "function" && !window.fpOpenInternalShareStudio._v40TitleOnly) {
      const prevOpen = window.fpOpenInternalShareStudio;
      window.fpOpenInternalShareStudio = function(postId) {
        prevOpen(postId);
        const posts = window.fpVadSambad.getPosts ? window.fpVadSambad.getPosts() : [];
        const p = posts.find(x => x && x.id === postId);
        if (!p || !p.musicTrack || !p.musicTrack.title) return;

        const songTitle = String(p.musicTrack.title).trim();
        const authorH = window.fpVadSambad.normalizeHandle(p.username, p.authorName, p.uid);
        const plainTxt = (p.text && typeof p.text === "object") ? (isHi() ? (p.text.hi || p.text.en) : (p.text.en || p.text.hi)) : String(p.text || "");
        const directUrl = `https://fasalpanna.in/#tab=community&post=${encodeURIComponent(p.id)}`;

        const prevBox = document.getElementById("vsIshPreviewBox");
        if (prevBox && !prevBox.querySelector(".dm-rc-song-pill")) {
          prevBox.querySelector("div")?.insertAdjacentHTML(
            "beforeend",
            `<div class="dm-rc-song-pill" style="margin-top:4px;margin-bottom:0;background:#dbeafe;color:#1e3a8a;border-color:#93c5fd">🎵 ${esc(songTitle)}</div>`
          );
        }

        const repBtn = document.getElementById("vsIshRepostFeedBtn");
        if (repBtn) {
          repBtn.onclick = () => {
            document.getElementById("vsInternalShareSheet")?.classList.remove("open");
            window.fpVadSambad.openComposerWithPreset("text", {
              text: `🎵 ${songTitle} • @${authorH}\n"${plainTxt.slice(0, 120)}"`
            });
          };
        }
        const waBtn = document.getElementById("vsIshWhatsAppBtn");
        if (waBtn) {
          waBtn.onclick = () => {
            const msg = `🎵 *${songTitle}*\n@${authorH}: ${plainTxt.slice(0, 140)}\n\n🌐 ${directUrl}`;
            window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
          };
        }
      };
      window.fpOpenInternalShareStudio._v40TitleOnly = true;
    }
  }

  /* ---------------- 4. Modern Inbox Photo, Video, File & Emoji Suite ---------------- */
  function compressPhotoForInbox(file) {
    return new Promise((resolve, reject) => {
      const u = URL.createObjectURL(file);
      const im = new Image();
      im.onload = () => {
        const cv = document.createElement("canvas");
        const sc = Math.min(1, 760 / Math.max(im.naturalWidth, im.naturalHeight));
        cv.width = Math.max(1, Math.round(im.naturalWidth * sc));
        cv.height = Math.max(1, Math.round(im.naturalHeight * sc));
        cv.getContext("2d").drawImage(im, 0, 0, cv.width, cv.height);
        let q = 0.76;
        let dataUrl = cv.toDataURL("image/jpeg", q);
        while (dataUrl.length > 32000 && q > 0.45) {
          q -= 0.1;
          dataUrl = cv.toDataURL("image/jpeg", q);
        }
        URL.revokeObjectURL(u);
        resolve({ dataUrl, w: im.naturalWidth, h: im.naturalHeight });
      };
      im.onerror = err => { URL.revokeObjectURL(u); reject(err); };
      im.src = u;
    });
  }

  function extractVideoPosterAndMeta(file) {
    return new Promise(resolve => {
      const u = URL.createObjectURL(file);
      const vd = document.createElement("video");
      vd.preload = "metadata";
      vd.muted = true;
      vd.playsInline = true;
      const finish = (poster, dur, w, h) => {
        resolve({ localUrl: u, poster: poster || "", dur: Math.max(1, Math.round(dur || 0)), w: w || 720, h: h || 1280 });
      };
      vd.onloadeddata = () => {
        try { vd.currentTime = Math.min(0.5, (vd.duration || 1) * 0.2); } catch (e) { finish("", vd.duration, vd.videoWidth, vd.videoHeight); }
      };
      vd.onseeked = () => {
        try {
          const cv = document.createElement("canvas");
          const sc = Math.min(1, 460 / Math.max(1, vd.videoWidth, vd.videoHeight));
          cv.width = Math.max(1, Math.round(vd.videoWidth * sc));
          cv.height = Math.max(1, Math.round(vd.videoHeight * sc));
          cv.getContext("2d").drawImage(vd, 0, 0, cv.width, cv.height);
          finish(cv.toDataURL("image/jpeg", 0.72), vd.duration, vd.videoWidth, vd.videoHeight);
        } catch (e) { finish("", vd.duration, vd.videoWidth, vd.videoHeight); }
      };
      vd.onerror = () => finish("", 0, 0, 0);
      vd.src = u;
    });
  }

  function fileToDataUrlIfCompact(file, maxBytes) {
    return new Promise(resolve => {
      if (!file || file.size > maxBytes) { resolve(""); return; }
      const r = new FileReader();
      r.onload = () => resolve(String(r.result || ""));
      r.onerror = () => resolve("");
      r.readAsDataURL(file);
    });
  }

  function renderStagedAttachmentTray() {
    const tray = document.getElementById("phStagedTrayV40");
    if (!tray) return;
    if (!stagedAttachment) {
      tray.classList.remove("show");
      tray.innerHTML = "";
      return;
    }
    const a = stagedAttachment;
    const ext = (a.name.split(".").pop() || "FILE").toUpperCase().slice(0, 4);
    const thumbHtml = a.kind === "image"
      ? `<img class="fp-ph-st-thumb" src="${esc(a.localUrl || a.cloudData)}" alt="">`
      : (a.kind === "video" && a.cloudData && !a.isFullCloudVid
        ? `<img class="fp-ph-st-thumb" src="${esc(a.cloudData)}" alt="">`
        : `<span class="fp-ph-st-ficon">${a.kind === "video" ? "🎬" : esc(ext)}</span>`);

    const subInfo = a.kind === "image"
      ? `🖼️ Photo • ${a.w}×${a.h}px (${fmtBytes(a.size)})`
      : (a.kind === "video"
        ? `🎬 Video • 0:${String(a.dur).padStart(2, "0")} (${fmtBytes(a.size)})`
        : `📎 Document • ${fmtBytes(a.size)}`);

    tray.innerHTML = `
      <div class="fp-ph-st-left">
        ${thumbHtml}
        <div class="fp-ph-st-meta" style="min-width:0;flex:1">
          <strong>${esc(a.name)}</strong>
          <small>${esc(subInfo)} — Ready to send</small>
        </div>
      </div>
      <button type="button" class="fp-ph-st-rm" id="phClearStagedBtn" title="Remove">✕</button>
    `;
    tray.classList.add("show");
    document.getElementById("phClearStagedBtn")?.addEventListener("click", () => {
      stagedAttachment = null;
      renderStagedAttachmentTray();
    });
  }

  function renderEmojiPopoverGrid() {
    const pop = document.getElementById("phEmojiPopV40");
    if (!pop) return;
    const cat = EMOJI_CATS[activeEmojiCat] || EMOJI_CATS.agri;
    pop.innerHTML = `
      <div class="fp-ph-ecats">
        ${Object.keys(EMOJI_CATS).map(k =>
          `<button type="button" class="fp-ph-ecat ${k === activeEmojiCat ? "on" : ""}" data-ph-ecat="${k}">${esc(EMOJI_CATS[k].lbl)}</button>`
        ).join("")}
      </div>
      <div class="fp-ph-egrid">
        ${cat.list.map(em => `<button type="button" class="fp-ph-ebtn" data-ph-emo="${em}">${em}</button>`).join("")}
      </div>
    `;
    pop.querySelectorAll("[data-ph-ecat]").forEach(b => {
      b.addEventListener("click", e => {
        e.stopPropagation();
        activeEmojiCat = b.getAttribute("data-ph-ecat");
        renderEmojiPopoverGrid();
      });
    });
    pop.querySelectorAll("[data-ph-emo]").forEach(b => {
      b.addEventListener("click", e => {
        e.stopPropagation();
        const em = b.getAttribute("data-ph-emo") || "";
        const inp = document.getElementById("phMsgInput");
        if (inp) {
          const st = inp.selectionStart != null ? inp.selectionStart : inp.value.length;
          const en = inp.selectionEnd != null ? inp.selectionEnd : inp.value.length;
          inp.value = inp.value.slice(0, st) + em + inp.value.slice(en);
          inp.focus();
          inp.setSelectionRange(st + em.length, st + em.length);
        }
      });
    });
  }

  function enhanceInboxComposerAndStream() {
    const form = document.getElementById("phComposerForm");
    if (form && !form._v40Enhanced) {
      form._v40Enhanced = true;
      const hi = isHi();

      const tray = document.createElement("div");
      tray.id = "phStagedTrayV40";
      tray.className = "fp-ph-staged";
      form.insertAdjacentElement("beforebegin", tray);

      const epop = document.createElement("div");
      epop.id = "phEmojiPopV40";
      epop.className = "fp-ph-emojipop";
      form.appendChild(epop);
      renderEmojiPopoverGrid();

      const tools = document.createElement("div");
      tools.className = "fp-ph-tools";
      tools.innerHTML = `
        <button type="button" class="fp-ph-tbtn" id="phBtnEmoji" title="${hi ? "इमोजी जोड़ें" : "Add Emoji"}">😊</button>
        <label class="fp-ph-tbtn" title="${hi ? "फ़ोटो भेजें" : "Add Photo"}">🖼️<input type="file" id="phInpPhoto" accept="image/*" style="display:none"></label>
        <label class="fp-ph-tbtn" title="${hi ? "वीडियो भेजें" : "Add Video"}">🎬<input type="file" id="phInpVideo" accept="video/*" style="display:none"></label>
        <label class="fp-ph-tbtn" title="${hi ? "फ़ाइल / PDF भेजें" : "Attach File / PDF"}">📎<input type="file" id="phInpFile" accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.zip,image/*" style="display:none"></label>
      `;
      form.insertAdjacentElement("afterbegin", tools);

      document.getElementById("phBtnEmoji")?.addEventListener("click", e => {
        e.stopPropagation();
        emojiOpen = !emojiOpen;
        epop.classList.toggle("open", emojiOpen);
        document.getElementById("phBtnEmoji")?.classList.toggle("on", emojiOpen);
      });

      const handlePhotoFile = async f => {
        if (!f) return;
        const key = "phm_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
        await putMediaBlobIdb(key, f);
        const localUrl = URL.createObjectURL(f);
        localBlobUrlCache[key] = localUrl;
        const comp = await compressPhotoForInbox(f);
        stagedAttachment = {
          id: key, kind: "image", name: f.name || "photo.jpg", mime: f.type || "image/jpeg",
          size: f.size, w: comp.w, h: comp.h, dur: 0, cloudData: comp.dataUrl, localUrl: localUrl
        };
        renderStagedAttachmentTray();
        document.getElementById("phMsgInput")?.focus();
      };

      document.getElementById("phInpPhoto")?.addEventListener("change", e => {
        const f = e.target.files && e.target.files[0];
        if (f) handlePhotoFile(f);
        e.target.value = "";
      });

      document.getElementById("phMsgInput")?.addEventListener("paste", e => {
        const items = e.clipboardData && e.clipboardData.items;
        if (!items) return;
        for (let i = 0; i < items.length; i++) {
          if (items[i].type.indexOf("image/") === 0) {
            const f = items[i].getAsFile();
            if (f) { e.preventDefault(); handlePhotoFile(f); break; }
          }
        }
      });

      document.getElementById("phInpVideo")?.addEventListener("change", async e => {
        const f = e.target.files && e.target.files[0];
        e.target.value = "";
        if (!f) return;
        const key = "phv_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
        await putMediaBlobIdb(key, f);
        const vMeta = await extractVideoPosterAndMeta(f);
        localBlobUrlCache[key] = vMeta.localUrl;
        const compactVid = await fileToDataUrlIfCompact(f, 24000);
        stagedAttachment = {
          id: key, kind: "video", name: f.name || "clip.mp4", mime: f.type || "video/mp4",
          size: f.size, w: vMeta.w, h: vMeta.h, dur: vMeta.dur,
          cloudData: compactVid || vMeta.poster, isFullCloudVid: Boolean(compactVid), localUrl: vMeta.localUrl
        };
        renderStagedAttachmentTray();
        document.getElementById("phMsgInput")?.focus();
      });

      document.getElementById("phInpFile")?.addEventListener("change", async e => {
        const f = e.target.files && e.target.files[0];
        e.target.value = "";
        if (!f) return;
        if (f.type && f.type.indexOf("image/") === 0) { handlePhotoFile(f); return; }
        const key = "phf_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
        await putMediaBlobIdb(key, f);
        const localUrl = URL.createObjectURL(f);
        localBlobUrlCache[key] = localUrl;
        const compactFile = await fileToDataUrlIfCompact(f, 23000);
        stagedAttachment = {
          id: key, kind: "file", name: f.name || "document.pdf", mime: f.type || "application/octet-stream",
          size: f.size, w: 0, h: 0, dur: 0, cloudData: compactFile, localUrl: localUrl
        };
        renderStagedAttachmentTray();
        document.getElementById("phMsgInput")?.focus();
      });

      form.addEventListener("submit", e => {
        emojiOpen = false;
        epop.classList.remove("open");
        if (!stagedAttachment) return;
        e.preventDefault();
        e.stopImmediatePropagation();

        const a = stagedAttachment;
        const inp = document.getElementById("phMsgInput");
        const caption = (inp?.value || "").trim();
        const cdnOv = window._fpStagedInboxCdnOverride;
        window._fpStagedInboxCdnOverride = null;
        const metaPayload = {
          id: a.id, kind: a.kind, name: a.name.slice(0, 96), mime: (cdnOv && cdnOv.mime) || a.mime,
          size: a.size, dur: a.dur || 0, fullVid: Boolean((cdnOv && cdnOv.kind === "video") || a.isFullCloudVid),
          src: (cdnOv && cdnOv.url) ? cdnOv.url : (a.cloudData || "")
        };
        const activeRow = document.querySelector("#phLeftListHost .fp-ph-row.active");
        const peerHandle = activeRow?.getAttribute("data-ph-open-h")
          || (document.querySelector(".fp-ph-rpsub")?.textContent || "").split("•")[0].replace("@", "").trim();
        const peerName = document.querySelector(".fp-ph-rpname span")?.textContent?.trim() || peerHandle;

        if (peerHandle && typeof window.fpSendDirectPayloadToPeer === "function") {
          stagedAttachment = null;
          if (inp) inp.value = "";
          renderStagedAttachmentTray();
          window.fpSendDirectPayloadToPeer(
            { uid: "", username: peerHandle, name: peerName },
            `[[FP_MEDIA:${JSON.stringify(metaPayload)}]]` + (caption ? `\n${caption}` : "")
          );
        }
      }, true);

      renderStagedAttachmentTray();
    }

    /* Clean Media Preview Summaries on Left Inbox List */
    document.querySelectorAll("#phLeftListHost .fp-ph-rprev").forEach(prev => {
      const t = prev.textContent || "";
      if (t.includes("[[FP_MEDIA:")) {
        const m = t.match(MEDIA_TAG_RE);
        if (m) {
          let o = {}; try { o = JSON.parse(m[1]); } catch (e) {}
          const cap = t.replace(MEDIA_TAG_RE, "").trim();
          const label = o.kind === "image" ? "🖼️ Photo" : (o.kind === "video" ? `🎬 Video (0:${String(o.dur || 0).padStart(2, "0")})` : `📎 ${o.name || "File"}`);
          prev.textContent = label + (cap ? " • " + cap : "");
        }
      }
    });

    /* Hydrate Song Title Pill on Older Shared Post/Reel Cards Inside Inbox */
    document.querySelectorAll("#phMessagesStream .dm-reel-card[data-ph-jump-post]").forEach(rc => {
      if (rc.getAttribute("data-v40-song") === "1") return;
      rc.setAttribute("data-v40-song", "1");
      if (rc.querySelector(".dm-rc-song-pill")) return;
      const pid = rc.getAttribute("data-ph-jump-post");
      const posts = (window.fpVadSambad && window.fpVadSambad.getPosts) ? window.fpVadSambad.getPosts() : [];
      const p = posts.find(x => x && x.id === pid);
      const sTitle = (p && p.musicTrack && p.musicTrack.title) ? String(p.musicTrack.title).trim() : "";
      if (sTitle) {
        rc.querySelector(".dm-rc-cap")?.insertAdjacentHTML("afterend", `<div class="dm-rc-song-pill">🎵 ${esc(sTitle)}</div>`);
      }
    });

    /* Hydrate [[FP_MEDIA:...]] Bubbles Inside Chat Stream */
    document.querySelectorAll("#phMessagesStream .fp-ph-bubble").forEach(bub => {
      if (bub.getAttribute("data-v40-media") === "1") return;
      const rawNode = bub.firstElementChild;
      if (!rawNode) return;
      const rawTxt = rawNode.textContent || "";
      const m = rawTxt.match(MEDIA_TAG_RE);
      if (!m) return;
      bub.setAttribute("data-v40-media", "1");

      let meta = {};
      try { meta = JSON.parse(m[1]); } catch (e) {}
      const caption = rawTxt.replace(MEDIA_TAG_RE, "").trim();

      (async () => {
        const idbUrl = await getMediaBlobUrlIdb(meta.id);
        const bestSrc = idbUrl || meta.src || "";
        let mediaHtml = "";

        if (meta.kind === "image" && bestSrc) {
          mediaHtml = `<div class="fp-dm-media-card"><img class="fp-dm-img" src="${esc(bestSrc)}" alt="${esc(meta.name || "Photo")}"></div>`;
        } else if (meta.kind === "video") {
          const canPlayStream = Boolean(idbUrl || meta.fullVid);
          mediaHtml = canPlayStream
            ? `<div class="fp-dm-media-card fp-dm-vid-wrap"><video class="fp-dm-vid" src="${esc(bestSrc)}" controls playsinline preload="metadata"></video><span class="fp-dm-vdur">🎬 0:${String(meta.dur || 0).padStart(2, "0")}</span></div>`
            : `<div class="fp-dm-media-card fp-dm-vid-wrap">${bestSrc ? `<img class="fp-dm-img" src="${esc(bestSrc)}" alt="Video">` : ""}<span class="fp-dm-vdur">🎬 ${esc(meta.name || "Video")} • 0:${String(meta.dur || 0).padStart(2, "0")} (${fmtBytes(meta.size)})</span></div>`;
        } else {
          const ext = ((meta.name || "FILE").split(".").pop() || "FILE").toUpperCase().slice(0, 4);
          mediaHtml = `
            <div class="fp-dm-file-card">
              <span class="fp-dm-fext">${esc(ext)}</span>
              <div class="fp-dm-fmeta">
                <strong>${esc(meta.name || "Document")}</strong>
                <small>${esc(fmtBytes(meta.size))}</small>
              </div>
              ${bestSrc ? `<a class="fp-dm-fdl" href="${esc(bestSrc)}" download="${esc(meta.name || "file")}">⬇ Save</a>` : `<span style="font-size:.63rem;color:#64748b;font-weight:800">Sent ✓</span>`}
            </div>`;
        }

        rawNode.innerHTML = mediaHtml + (caption ? `<div style="margin-top:5px;white-space:pre-wrap">${esc(caption)}</div>` : "");
        rawNode.querySelector(".fp-dm-img")?.addEventListener("click", () => {
          if (typeof openModal === "function" && bestSrc) openModal(bestSrc, meta.name || "Shared Photo");
        });
      })();
    });
  }

  function runV40Pass() {
    if (v40Busy) return;
    v40Busy = true;
    try {
      enforceSingleActiveSection();
      enhanceInboxComposerAndStream();
    } finally {
      Promise.resolve().then(() => { v40Busy = false; });
    }
  }

  function bootV40() {
    wireZeroGapVerticalSwitching();
    upgradeShareStudioMusicTitleOnly();
    runV40Pass();

    document.addEventListener("click", e => {
      if (emojiOpen && !e.target.closest("#phEmojiPopV40") && !e.target.closest("#phBtnEmoji")) {
        emojiOpen = false;
        document.getElementById("phEmojiPopV40")?.classList.remove("open");
        document.getElementById("phBtnEmoji")?.classList.remove("on");
      }
    });

    if (typeof MutationObserver !== "undefined") {
      let v40Raf = 0;
      new MutationObserver(() => {
        if (v40Raf) return;
        v40Raf = requestAnimationFrame(() => { v40Raf = 0; runV40Pass(); });
      }).observe(document.body, {
        childList: true, subtree: true, attributes: true, attributeFilter: ["data-vertical", "class"]
      });
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => setTimeout(bootV40, 110));
  else setTimeout(bootV40, 110);
})();

/* =======================================================================
   FASAL PANNA v41.0 — CROSS-DEVICE PHOTO SYNC, SEEN RECEIPTS (✓✓), 2-WAY
   MESSAGE EDIT/UNSEND, FULL-SCREEN HD LIVE CAMERA & ALL-MODAL TRANSLATION
   ======================================================================= */
(function initFasalPannaV41ReceiptsEditFullCamAndModalLang() {
  const ANY_TAG_HEAD = /^(\[\[FP_(?:MEDIA|SHARE|CROP|MANDI|WAVE):\{[\s\S]*?\}\]\])\s*([\s\S]*)$/;

  let editingDmObj = null;
  let lastAckSignature = "";
  let camStream = null;
  let camRecorder = null;
  let camChunks = [];
  let camFacing = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || "") ? "environment" : "user";
  let camMode = "photo"; // "photo" | "video"
  let camMicOn = true;
  let camTorchOn = false;
  let camGridOn = true;
  let camTarget = "post"; // "post" | "inbox"
  let camTimerInt = null;
  let camRecStartMs = 0;
  let capturedReview = null;
  let modalTransTimer = null;
  let v41Busy = false;

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function isHi() {
    if (window.fpIndicLang && window.fpIndicLang.getMeta) {
      return window.fpIndicLang.getMeta().base === "hi";
    }
    return (typeof lang !== "undefined" && lang === "hi");
  }

  function getMe() {
    const p = (window.fpVadSambad && window.fpVadSambad.getProfile) ? window.fpVadSambad.getProfile() : null;
    if (!p || !p.name) return null;
    const h = window.fpVadSambad.normalizeHandle ? window.fpVadSambad.normalizeHandle(p.username, p.name, p.uid) : p.username;
    return Object.assign({}, p, { username: h });
  }

  function parseTrackMeta(rawTrack) {
    const s = String(rawTrack || "").trim();
    if (!s || s.charAt(0) !== "{") return {};
    try { return JSON.parse(s) || {}; } catch (e) { return {}; }
  }

  /* ---------------- 1. Seen Receipts (✓✓), 2-Way Message Edit/Unsend & Truncated-Photo Self-Healer ---------------- */
  async function acknowledgeSeenIfNeeded() {
    const modal = document.getElementById("fpPeerHubModal");
    if (!modal || !modal.classList.contains("open") || !window.fpVadSambad || !window._fpPeerHubApi) return;
    const win = document.getElementById("fpPeerHubWindow");
    if (window.innerWidth < 860 && win?.getAttribute("data-mview") !== "chat") return;

    const me = getMe();
    const activePeer = window._fpPeerHubApi.getActivePeer();
    const peerH = activePeer ? String(activePeer.username || "").toLowerCase() : "";
    if (!me || !peerH) return;

    const dms = window._fpPeerHubApi.getDms() || [];
    const unseenIncoming = dms.filter(m => {
      if (!m || m.id === "dm_welcome_1") return false;
      const fH = String(m.fromHandle || "").toLowerCase();
      const tH = String(m.toHandle || "").toLowerCase();
      const meta = parseTrackMeta(m.trackId);
      return fH === peerH && (tH === me.username || m.toUid === me.uid) && !m.seenAt && !meta.seenAt;
    });

    if (!unseenIncoming.length) return;
    const sig = peerH + "::" + unseenIncoming.map(x => x.id).join(",");
    if (sig === lastAckSignature) return;
    lastAckSignature = sig;

    const nowClock = new Date(Date.now() + 19800000).toISOString().slice(0, 19).replace("T", " ");
    window._fpPeerHubApi.markIncomingSeenLocal(peerH, nowClock);

    const resp = await window.fpVadSambad.postGas({
      action: "vs_dm_ack_seen",
      viewerUid: me.uid,
      viewerHandle: me.username,
      peerUid: unseenIncoming[0].fromUid || activePeer.uid || "",
      peerHandle: peerH
    }, 10000);

    if (resp && !resp.ok && /Unknown action/i.test(String(resp.error || ""))) {
      window.fpVadSambad.postGas({
        action: "vs_dm_send",
        id: "dm_ctl_" + Date.now().toString(36),
        fromUid: me.uid, fromHandle: me.username, fromName: me.name,
        toUid: unseenIncoming[0].fromUid || activePeer.uid || "", toHandle: peerH, toName: activePeer.name || peerH,
        text: `[[FP_CTL:${JSON.stringify({ op: "seen", ts: nowClock })}]]`
      }, 10000);
    }
  }

  async function executeDmEditOrDelete(msgId, mode, newFullText) {
    const me = getMe();
    if (!me || !msgId || !window.fpVadSambad || !window._fpPeerHubApi) return;

    const nowClock = new Date(Date.now() + 19800000).toISOString().slice(0, 19).replace("T", " ");
    const target = window._fpPeerHubApi.updateLocalDm(msgId, mode, newFullText, nowClock);
    if (!target) return;

    const resp = await window.fpVadSambad.postGas({
      action: "vs_dm_edit",
      id: msgId,
      fromUid: me.uid,
      fromHandle: me.username,
      mode: mode,
      newText: mode === "delete" ? "" : newFullText
    }, 14000);

    if (resp && !resp.ok && /Unknown action/i.test(String(resp.error || ""))) {
      const ctlObj = mode === "delete"
        ? { op: "del", id: msgId }
        : { op: "edit", id: msgId, txt: newFullText.slice(0, 900), ts: nowClock };
      window.fpVadSambad.postGas({
        action: "vs_dm_send",
        id: "dm_ctl_" + Date.now().toString(36),
        fromUid: me.uid, fromHandle: me.username, fromName: me.name,
        toUid: target.toUid || "", toHandle: target.toHandle || "", toName: target.toName || "",
        text: `[[FP_CTL:${JSON.stringify(ctlObj)}]]`
      }, 10000);
    }
  }

  function startInlineDmEdit(msg) {
    const raw = String(msg.text || "");
    const m = raw.match(ANY_TAG_HEAD);
    const prefixTag = m ? m[1] : "";
    const editableText = m ? (m[2] || "").trim() : (raw.startsWith("[[FP_MEDIA:{") ? "" : raw);

    editingDmObj = { id: msg.id, prefixTag: prefixTag };
    const eBar = document.getElementById("phEditBannerV41");
    const eTxt = document.getElementById("phEditBannerTxt");
    const inp  = document.getElementById("phMsgInput");
    const sBtn = document.querySelector("#phComposerForm .fp-ph-sendbtn");
    if (eTxt) eTxt.textContent = isHi() ? "✏️ संदेश संपादित कर रहे हैं (दोनों तरफ़ अपडेट होगा)" : "✏️ Editing message (updates for both you & peer)";
    eBar?.classList.add("show");
    if (sBtn) sBtn.textContent = isHi() ? "सेव ✓" : "Save ✓";
    if (inp) {
      inp.value = editableText;
      inp.focus();
    }
  }

  function cancelInlineDmEdit() {
    editingDmObj = null;
    document.getElementById("phEditBannerV41")?.classList.remove("show");
    const inp = document.getElementById("phMsgInput");
    const sBtn = document.querySelector("#phComposerForm .fp-ph-sendbtn");
    if (inp) inp.value = "";
    if (sBtn) sBtn.textContent = isHi() ? "भेजें ➤" : "Send ➤";
  }

  function decorateInboxReceiptsEditsAndCamera() {
    const modal = document.getElementById("fpPeerHubModal");
    if (!modal || !modal.classList.contains("open") || !window._fpPeerHubApi) return;
    const hi = isHi();
    const dms = window._fpPeerHubApi.getDms() || [];
    const byId = {};
    dms.forEach(m => { if (m && m.id) byId[m.id] = m; });

    modal.querySelectorAll("#phMessagesStream .fp-ph-bubble[data-dm-id]").forEach(bub => {
      const mid = bub.getAttribute("data-dm-id");
      const msg = byId[mid];
      if (!msg) return;

      /* A. Clean Any Pre-v41 1000-Char Truncated [[FP_MEDIA:{... Bubble on Desktop */
      const firstDiv = Array.from(bub.children).find(el => !el.classList.contains("fp-v45-sender-lbl") && !el.classList.contains("fp-v47-reply-quote") && !el.classList.contains("fp-ph-bmeta"));
      if (firstDiv && (firstDiv.textContent || "").startsWith("[[FP_MEDIA:{") && !(firstDiv.textContent || "").includes("]]")) {
        const rawT = firstDiv.textContent || "";
        const nm = (rawT.match(/"name":"([^"]+)"/) || [])[1] || "Photo.jpg";
        const kind = (rawT.match(/"kind":"([^"]+)"/) || [])[1] || "image";
        firstDiv.innerHTML = `
          <div class="fp-dm-trunc-card">
            <strong>${kind === "video" ? "🎬" : "🖼️"} ${esc(nm)}</strong>
            <span style="font-size:.65rem;color:#93c5fd">${hi ? "पुराने 1KB सिंक में कट गया था — नया फ़ोटो अब मोबाइल व डेस्कटॉप दोनों पर पूरा दिखेगा।" : "Clipped by pre-v41 1KB sheet limit — new photos now sync in full HD across Mobile & Desktop."}</span>
          </div>`;
      }

      /* B. Render Seen Receipt (✓ Sent -> ✓✓ Seen HH:MM), Edited Tag & Edit/Unsend Buttons */
      const meta = parseTrackMeta(msg.trackId);
      const seenAt = msg.seenAt || meta.seenAt || "";
      const editedAt = msg.editedAt || meta.editedAt || "";
      const stateKey = `${msg.id}|${seenAt}|${editedAt}|${msg.text.length}|${hi}`;
      if (bub.getAttribute("data-v41-st") === stateKey) return;
      bub.setAttribute("data-v41-st", stateKey);

      const isMine = bub.classList.contains("mine");
      const metaRow = bub.querySelector(".fp-ph-bmeta");
      if (metaRow) {
        const timeStr = (function(raw) {
          const s = String(raw || "").trim();
          if (/^\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}/.test(s)) return s.slice(11, 16);
          const d = new Date(s);
          if (!isNaN(d.getTime())) return new Date(d.getTime() + 19800000).toISOString().slice(11, 16);
          return s.slice(11, 16) || "Now";
        })(msg.createdAt);
        const editHtml = editedAt ? `<span class="fp-dm-edited-tag">${hi ? "(संपादित)" : "(Edited)"}</span> ` : "";
        let rcptHtml = "";
        let actsHtml = "";
        if (isMine && msg.id !== "dm_welcome_1") {
          const seenClock = String(seenAt).length >= 16 ? String(seenAt).slice(11, 16) : "";
          rcptHtml = seenAt
            ? `<span class="fp-dm-rcpt-seen">• ✓✓ ${hi ? "देखा गया" : "Seen"}${seenClock ? " " + esc(seenClock) : ""}</span>`
            : `<span>• ✓ ${hi ? "भेजा गया" : "Sent"}</span>`;
          actsHtml = `
            <span class="fp-dm-actbar">
              <button type="button" class="fp-dm-abtn" data-dm-edit="${esc(msg.id)}" title="${hi ? "संदेश बदलें" : "Edit Message"}">✎</button>
              <button type="button" class="fp-dm-abtn" data-dm-del="${esc(msg.id)}" title="${hi ? "दोनों तरफ से हटाएं" : "Unsend for Both"}">🗑️</button>
            </span>`;
        }
        metaRow.innerHTML = `${editHtml}<span>${esc(timeStr)}</span>${rcptHtml}${actsHtml}`;

        metaRow.querySelector("[data-dm-edit]")?.addEventListener("click", e => {
          e.stopPropagation();
          startInlineDmEdit(msg);
        });
        metaRow.querySelector("[data-dm-del]")?.addEventListener("click", e => {
          e.stopPropagation();
          const ok = window.confirm(hi ? "यह संदेश दोनों तरफ़ (आपके और प्राप्तकर्ता के इनबॉक्स) से हटाएं?" : "Unsend this message for both you and the recipient?");
          if (ok) executeDmEditOrDelete(msg.id, "delete", "");
        });
      }
    });

    /* C. Add Live Camera (`📷`) Button & Edit Banner Inside Inbox Composer */
    const form = document.getElementById("phComposerForm");
    const tools = form?.querySelector(".fp-ph-tools");
    if (tools && !tools.querySelector("#phBtnLiveCam")) {
      const camBtn = document.createElement("button");
      camBtn.type = "button";
      camBtn.className = "fp-ph-tbtn";
      camBtn.id = "phBtnLiveCam";
      camBtn.title = hi ? "लाइव HD कैमरा (फ़ोटो / वीडियो)" : "Live HD Camera";
      camBtn.textContent = "📷";
      camBtn.addEventListener("click", () => window.fpOpenFullCameraStudio({ target: "inbox", defaultMode: "photo" }));
      tools.insertBefore(camBtn, tools.children[1] || null);
    }

    if (form && !document.getElementById("phEditBannerV41")) {
      const eBar = document.createElement("div");
      eBar.id = "phEditBannerV41";
      eBar.className = "fp-dm-edit-banner";
      eBar.innerHTML = `<span id="phEditBannerTxt">✏️ Editing message</span><button type="button" class="fp-dm-edit-cancel" id="phEditCancelBtn">✕ Cancel</button>`;
      form.insertAdjacentElement("beforebegin", eBar);
      document.getElementById("phEditCancelBtn")?.addEventListener("click", cancelInlineDmEdit);

      form.addEventListener("submit", e => {
        if (!editingDmObj) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        const inp = document.getElementById("phMsgInput");
        const val = (inp?.value || "").trim();
        if (!val && !editingDmObj.prefixTag) return;
        const combined = editingDmObj.prefixTag
          ? (editingDmObj.prefixTag + (val ? "\n" + val : ""))
          : val;
        const targetId = editingDmObj.id;
        cancelInlineDmEdit();
        executeDmEditOrDelete(targetId, "edit", combined);
      }, true);
    }

    acknowledgeSeenIfNeeded();
  }

  /* ---------------- 2. Full-Viewport 100dvh Live HD Camera Studio (#fpFullCamStudio) ---------------- */
  function ensureFullCamStudioDOM() {
    if (document.getElementById("fpFullCamStudio")) return;
    const host = document.createElement("div");
    host.style.display = "contents";
    host.innerHTML = `
      <div id="fpFullCamStudio" role="dialog" aria-label="Full Screen HD Camera">
        <div class="fpcam-stage">
          <video class="fpcam-vid" id="fpCamLiveVid" autoplay muted playsinline></video>
          <img class="fpcam-rev-media" id="fpCamRevImg" style="display:none" alt="">
          <video class="fpcam-rev-media" id="fpCamRevVid" style="display:none" controls playsinline></video>
          <div class="fpcam-grid" id="fpCamGridOverlay"></div>
        </div>

        <header class="fpcam-top">
          <span class="fpcam-badge" id="fpCamStatusPill">🟢 HD Camera</span>
          <div style="display:flex;align-items:center;gap:8px">
            <button type="button" class="fpcam-orb" id="fpCamTorchBtn" style="display:none" title="Flash / Torch">🔦</button>
            <button type="button" class="fpcam-orb on" id="fpCamGridBtn" title="Framing Grid">#</button>
            <button type="button" class="fpcam-orb on" id="fpCamMicBtn" title="Microphone">🎤</button>
            <button type="button" class="fpcam-orb" id="fpCamCloseBtn" title="Close Camera">✕</button>
          </div>
        </header>

        <footer class="fpcam-bot">
          <div class="fpcam-modes" id="fpCamModeBar">
            <button type="button" class="fpcam-mbtn on" data-cammode="photo" id="fpCamModePhoto">📸 HD Photo</button>
            <button type="button" class="fpcam-mbtn" data-cammode="video" id="fpCamModeVideo">🎬 HD Reel</button>
          </div>

          <div class="fpcam-shutter-row" id="fpCamLiveControls">
            <label class="fpcam-subpill" title="Open Native Hardware Camera">
              📱 <span id="fpCamOsLbl">OS Cam</span>
              <input type="file" id="fpCamNativeInput" accept="image/*" capture="environment" style="display:none">
            </label>
            <button type="button" class="fpcam-shutter" id="fpCamShutterBtn" aria-label="Capture">
              <span class="fpcam-shutter-core"></span>
            </button>
            <button type="button" class="fpcam-subpill" id="fpCamFlipBtn">🔄 <span id="fpCamFlipLbl">Flip</span></button>
          </div>

          <div class="fpcam-rev-bar" id="fpCamReviewBar">
            <button type="button" class="fpcam-rbtn" id="fpCamRetakeBtn">↺ Retake</button>
            <button type="button" class="fpcam-rbtn use" id="fpCamUseBtn">✓ Use Media</button>
          </div>
        </footer>
      </div>
    `;
    document.body.appendChild(host);

    document.getElementById("fpCamCloseBtn")?.addEventListener("click", closeFullCameraStudio);
    document.getElementById("fpCamGridBtn")?.addEventListener("click", () => {
      camGridOn = !camGridOn;
      document.getElementById("fpCamGridOverlay")?.classList.toggle("off", !camGridOn);
      document.getElementById("fpCamGridBtn")?.classList.toggle("on", camGridOn);
    });
    document.getElementById("fpCamMicBtn")?.addEventListener("click", () => {
      camMicOn = !camMicOn;
      document.getElementById("fpCamMicBtn")?.classList.toggle("on", camMicOn);
      document.getElementById("fpCamMicBtn").textContent = camMicOn ? "🎤" : "🔇";
      if (camStream) camStream.getAudioTracks().forEach(t => { t.enabled = camMicOn; });
    });
    document.getElementById("fpCamTorchBtn")?.addEventListener("click", async () => {
      if (!camStream) return;
      const vt = camStream.getVideoTracks()[0];
      if (!vt || !vt.applyConstraints) return;
      camTorchOn = !camTorchOn;
      try {
        await vt.applyConstraints({ advanced: [{ torch: camTorchOn }] });
        document.getElementById("fpCamTorchBtn")?.classList.toggle("on", camTorchOn);
      } catch (e) { camTorchOn = false; }
    });
    document.getElementById("fpCamFlipBtn")?.addEventListener("click", () => {
      camFacing = camFacing === "environment" ? "user" : "environment";
      startFullCameraStream();
    });
    document.querySelectorAll("#fpCamModeBar [data-cammode]").forEach(b => {
      b.addEventListener("click", () => setFullCamMode(b.getAttribute("data-cammode")));
    });
    document.getElementById("fpCamShutterBtn")?.addEventListener("click", onShutterTap);
    document.getElementById("fpCamRetakeBtn")?.addEventListener("click", () => {
      clearCapturedReview();
      startFullCameraStream();
    });
    document.getElementById("fpCamUseBtn")?.addEventListener("click", commitCapturedMediaToTarget);

    document.getElementById("fpCamNativeInput")?.addEventListener("change", e => {
      const f = e.target.files && e.target.files[0];
      e.target.value = "";
      if (!f) return;
      forwardNativeFileToTarget(f);
      closeFullCameraStudio();
    });
  }

  function setFullCamMode(mode) {
    camMode = mode === "video" ? "video" : "photo";
    document.getElementById("fpCamModePhoto")?.classList.toggle("on", camMode === "photo");
    document.getElementById("fpCamModeVideo")?.classList.toggle("on", camMode === "video");
    document.getElementById("fpCamShutterBtn")?.classList.toggle("video-mode", camMode === "video");
    const natInp = document.getElementById("fpCamNativeInput");
    if (natInp) {
      natInp.setAttribute("accept", camMode === "video" ? "video/*" : "image/*");
      natInp.setAttribute("capture", camFacing);
    }
  }

  function stopFullCameraTracks() {
    clearInterval(camTimerInt);
    if (camRecorder && camRecorder.state === "recording") {
      try { camRecorder.stop(); } catch (e) {}
    }
    camRecorder = null;
    if (camStream) {
      camStream.getTracks().forEach(t => { try { t.stop(); } catch (e) {} });
      camStream = null;
    }
    camTorchOn = false;
  }

  function clearCapturedReview() {
    capturedReview = null;
    document.getElementById("fpCamLiveVid").style.display = "block";
    document.getElementById("fpCamRevImg").style.display = "none";
    const rv = document.getElementById("fpCamRevVid");
    if (rv) { try { rv.pause(); } catch (e) {} rv.removeAttribute("src"); rv.style.display = "none"; }
    document.getElementById("fpCamReviewBar")?.classList.remove("show");
    document.getElementById("fpCamLiveControls").style.display = "flex";
    document.getElementById("fpCamModeBar").style.display = "inline-flex";
  }

  async function startFullCameraStream() {
    stopFullCameraTracks();
    clearCapturedReview();

    const vid = document.getElementById("fpCamLiveVid");
    const statusPill = document.getElementById("fpCamStatusPill");
    const hi = isHi();
    statusPill?.classList.remove("rec");

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      document.getElementById("fpCamNativeInput")?.click();
      return;
    }

    const tiers = [
      { video: { facingMode: { ideal: camFacing }, width: { ideal: 1920, min: 1080 }, height: { ideal: 1080, min: 720 } }, audio: true },
      { video: { facingMode: { ideal: camFacing }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: true },
      { video: { facingMode: camFacing }, audio: true },
      { video: true, audio: false }
    ];

    let stream = null;
    for (let i = 0; i < tiers.length; i++) {
      try {
        stream = await navigator.mediaDevices.getUserMedia(tiers[i]);
        if (stream) break;
      } catch (e) {}
    }

    if (!stream) {
      if (statusPill) statusPill.textContent = hi ? "⚠️ कैमरा अनुमति आवश्यक — नीचे OS Cam दबाएं" : "⚠️ Camera blocked — tap OS Cam below";
      return;
    }

    camStream = stream;
    camStream.getAudioTracks().forEach(t => { t.enabled = camMicOn; });
    vid.srcObject = stream;
    vid.classList.toggle("mirrored", camFacing === "user");

    const vt = stream.getVideoTracks()[0];
    const caps = (vt && vt.getCapabilities) ? vt.getCapabilities() : {};
    const torchBtn = document.getElementById("fpCamTorchBtn");
    if (torchBtn) torchBtn.style.display = caps && caps.torch ? "inline-flex" : "none";

    vid.onloadedmetadata = () => {
      const rw = vid.videoWidth || 1280, rh = vid.videoHeight || 720;
      const camLbl = camFacing === "environment" ? (hi ? "बैक कैमरा" : "Rear Cam") : (hi ? "फ्रंट कैमरा" : "Front Cam");
      if (statusPill) statusPill.textContent = `🟢 HD ${rw}×${rh} • ${camLbl}`;
    };
  }

  function onShutterTap() {
    if (!camStream) {
      document.getElementById("fpCamNativeInput")?.click();
      return;
    }
    const vid = document.getElementById("fpCamLiveVid");
    const hi = isHi();

    if (camMode === "photo") {
      const vw = vid.videoWidth || 1280, vh = vid.videoHeight || 960;
      const cv = document.createElement("canvas");
      const scale = Math.min(1, 1600 / Math.max(vw, vh));
      cv.width = Math.max(1, Math.round(vw * scale));
      cv.height = Math.max(1, Math.round(vh * scale));
      const ctx = cv.getContext("2d");
      if (camFacing === "user") {
        ctx.translate(cv.width, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(vid, 0, 0, cv.width, cv.height);
      const hdDataUrl = cv.toDataURL("image/jpeg", 0.92);
      cv.toBlob(blob => {
        stopFullCameraTracks();
        capturedReview = { kind: "image", blob: blob, url: hdDataUrl, dataUrl: hdDataUrl, w: cv.width, h: cv.height, sec: 0 };
        vid.style.display = "none";
        const revImg = document.getElementById("fpCamRevImg");
        revImg.src = hdDataUrl;
        revImg.style.display = "block";
        document.getElementById("fpCamLiveControls").style.display = "none";
        document.getElementById("fpCamModeBar").style.display = "none";
        document.getElementById("fpCamUseBtn").textContent = hi ? `✓ फ़ोटो चुनें (${cv.width}×${cv.height})` : `✓ Use HD Photo (${cv.width}×${cv.height})`;
        document.getElementById("fpCamReviewBar")?.classList.add("show");
      }, "image/jpeg", 0.92);
      return;
    }

    /* Video Reel Recording Mode */
    const shutter = document.getElementById("fpCamShutterBtn");
    const statusPill = document.getElementById("fpCamStatusPill");
    if (camRecorder && camRecorder.state === "recording") {
      camRecorder.stop();
      shutter?.classList.remove("recording");
      return;
    }

    camChunks = [];
    const mime = (typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported("video/webm;codecs=vp8"))
      ? "video/webm;codecs=vp8"
      : "video/mp4";
    camRecorder = new MediaRecorder(camStream, { mimeType: mime, videoBitsPerSecond: 1800000 });
    camRecStartMs = Date.now();
    const recW = vid.videoWidth || 1080, recH = vid.videoHeight || 1920;

    camRecorder.ondataavailable = ev => { if (ev.data && ev.data.size > 0) camChunks.push(ev.data); };
    camRecorder.onstop = () => {
      clearInterval(camTimerInt);
      shutter?.classList.remove("recording");
      statusPill?.classList.remove("rec");
      const sec = Math.min(180, Math.max(1, Math.round((Date.now() - camRecStartMs) / 1000)));
      const blob = new Blob(camChunks, { type: camRecorder?.mimeType || "video/webm" });
      const bUrl = URL.createObjectURL(blob);
      stopFullCameraTracks();
      capturedReview = { kind: "video", blob: blob, url: bUrl, dataUrl: "", w: recW, h: recH, sec: sec };
      vid.style.display = "none";
      const revVid = document.getElementById("fpCamRevVid");
      revVid.src = bUrl;
      revVid.style.display = "block";
      revVid.play().catch(() => {});
      document.getElementById("fpCamLiveControls").style.display = "none";
      document.getElementById("fpCamModeBar").style.display = "none";
      document.getElementById("fpCamUseBtn").textContent = hi ? `✓ रील चुनें (0:${String(sec).padStart(2, "0")})` : `✓ Use HD Reel (0:${String(sec).padStart(2, "0")})`;
      document.getElementById("fpCamReviewBar")?.classList.add("show");
    };

    camRecorder.start(250);
    shutter?.classList.add("recording");
    statusPill?.classList.add("rec");
    camTimerInt = setInterval(() => {
      const el = Math.floor((Date.now() - camRecStartMs) / 1000);
      const mm = Math.floor(el / 60), ss = String(el % 60).padStart(2, "0");
      if (statusPill) statusPill.textContent = `🔴 REC ${mm}:${ss} / 3:00`;
      if (el >= 180 && camRecorder && camRecorder.state === "recording") camRecorder.stop();
    }, 250);
  }

  function forwardNativeFileToTarget(fileObj) {
    if (!fileObj) return;
    const isVid = String(fileObj.type || "").indexOf("video/") === 0;
    const targetInputId = camTarget === "inbox"
      ? (isVid ? "phInpVideo" : "phInpPhoto")
      : (isVid ? "vsVidInp" : "vsPicInp");
    const inp = document.getElementById(targetInputId);
    if (inp && typeof DataTransfer !== "undefined") {
      const dt = new DataTransfer();
      dt.items.add(fileObj);
      inp.files = dt.files;
      inp.dispatchEvent(new Event("change", { bubbles: true }));
    }
  }

  function commitCapturedMediaToTarget() {
    if (!capturedReview) return;
    const rev = capturedReview;
    const ext = rev.kind === "video" ? ".webm" : ".jpg";
    const fname = "fp_live_" + Date.now() + ext;
    const fileObj = new File([rev.blob || new Blob()], fname, {
      type: rev.kind === "video" ? (rev.blob?.type || "video/webm") : "image/jpeg"
    });
    forwardNativeFileToTarget(fileObj);
    closeFullCameraStudio();
  }

  function closeFullCameraStudio() {
    stopFullCameraTracks();
    clearCapturedReview();
    document.getElementById("fpFullCamStudio")?.classList.remove("open");
  }

  window.fpOpenFullCameraStudio = function(opts) {
    ensureFullCamStudioDOM();
    const o = opts || {};
    camTarget = o.target === "inbox" ? "inbox" : "post";
    setFullCamMode(o.defaultMode || "photo");
    document.getElementById("fpFullCamStudio")?.classList.add("open");
    const legacyBox = document.getElementById("vsLiveCamBox");
    if (legacyBox) legacyBox.style.display = "none";
    startFullCameraStream();
    scheduleOpenModalTranslation(30);
  };

  /* ---------------- 3. Universal Open-Modal Language Sweeper (Hindi + All 21 Regional Languages) ---------------- */
  async function translateActiveOpenModalsRegional() {
    if (!window.fpIndicLang || !window.fpIndicLang.isRegionalActive || !window.fpIndicLang.isRegionalActive()) return;
    if (!navigator.onLine || typeof window.fpIndicLang.translateSingleText !== "function") return;

    const meta = window.fpIndicLang.getMeta();
    const openRoots = document.querySelectorAll(".sheet-backdrop.open, #fpPeerHubModal.open, #fpFullCamStudio.open");
    if (!openRoots.length) return;

    const nodesToTr = [];
    const attrsToTr = [];

    openRoots.forEach(root => {
      if (root.id === "fpLangSheet") return;
      root.querySelectorAll("h3, strong, small, label, button, span, p, option, .phenom-box > div, .rain-dep-tag, .r-lbl, #wxCondSub, #wxSprayBadge, #wxSprayReason, #wxRainAdvice, #geoSheetHeadline, #geoSheetSub, #geoIntelTitle, #geoIntelWatch").forEach(el => {
        if (el.closest(".mol-title, .mr-price, .vs-handle-tag, .fp-ph-rhandle, .fp-ph-rpsub, code")) return;
        if (el.children.length > 0) return;
        const txt = (el.textContent || "").trim();
        if (!txt || txt.length < 2 || /^[\d\s/•%+–\-.,:₹°()×↑↓→›@✓✕]+$/.test(txt)) return;
        if (el.getAttribute("data-v41-lang") === meta.code && el.getAttribute("data-v41-val") === txt) return;
        const orig = (el.getAttribute("data-v41-val") === txt && el.getAttribute("data-v41-orig")) ? el.getAttribute("data-v41-orig") : txt;
        el.setAttribute("data-v41-orig", orig);
        nodesToTr.push({ el, orig });
      });

      root.querySelectorAll("input[placeholder], textarea[placeholder]").forEach(inp => {
        const ph = (inp.getAttribute("placeholder") || "").trim();
        if (!ph || ph.length < 3) return;
        if (inp.getAttribute("data-v41-phlang") === meta.code && inp.getAttribute("data-v41-phval") === ph) return;
        const orig = (inp.getAttribute("data-v41-phval") === ph && inp.getAttribute("data-v41-phorig")) ? inp.getAttribute("data-v41-phorig") : ph;
        inp.setAttribute("data-v41-phorig", orig);
        attrsToTr.push({ inp, orig });
      });
    });

    const sliceNodes = nodesToTr.slice(0, 34);
    await Promise.allSettled(sliceNodes.map(async item => {
      const r = await window.fpIndicLang.translateSingleText(item.orig);
      if (r && r.text && item.el.isConnected && window.fpIndicLang.getCode() === meta.code) {
        item.el.textContent = r.text;
        item.el.setAttribute("data-v41-lang", meta.code);
        item.el.setAttribute("data-v41-val", r.text);
      }
    }));

    await Promise.allSettled(attrsToTr.slice(0, 10).map(async item => {
      const r = await window.fpIndicLang.translateSingleText(item.orig);
      if (r && r.text && item.inp.isConnected && window.fpIndicLang.getCode() === meta.code) {
        item.inp.setAttribute("placeholder", r.text);
        item.inp.setAttribute("data-v41-phlang", meta.code);
        item.inp.setAttribute("data-v41-phval", r.text);
      }
    }));
  }

  function scheduleOpenModalTranslation(delayMs) {
    clearTimeout(modalTransTimer);
    modalTransTimer = setTimeout(translateActiveOpenModalsRegional, typeof delayMs === "number" ? delayMs : 45);
  }

  function hookLanguageChangeForAllModals() {
    if (!window.fpIndicLang || typeof window.fpIndicLang.setLanguage !== "function" || window.fpIndicLang.setLanguage._v41Hooked) return;
    const origSetLang = window.fpIndicLang.setLanguage;
    window.fpIndicLang.setLanguage = function(code) {
      document.querySelectorAll("[data-v41-orig]").forEach(el => {
        el.textContent = el.getAttribute("data-v41-orig");
        el.removeAttribute("data-v41-lang");
        el.removeAttribute("data-v41-val");
      });
      document.querySelectorAll("[data-v41-phorig]").forEach(inp => {
        inp.setAttribute("placeholder", inp.getAttribute("data-v41-phorig"));
        inp.removeAttribute("data-v41-phlang");
        inp.removeAttribute("data-v41-phval");
      });
      const res = origSetLang(code);
      if (document.getElementById("weatherSheet")?.classList.contains("open") && typeof renderWeatherSheet === "function") renderWeatherSheet();
      if (document.getElementById("geoSheet")?.classList.contains("open") && typeof refreshGeoSheetUI === "function") refreshGeoSheetUI();
      if (document.getElementById("mandiSheet")?.classList.contains("open") && typeof renderMandiSheet === "function") renderMandiSheet();
      scheduleOpenModalTranslation(45);
      return res;
    };
    window.fpIndicLang.setLanguage._v41Hooked = true;
  }

  function runV41Sync() {
    if (v41Busy) return;
    v41Busy = true;
    try {
      decorateInboxReceiptsEditsAndCamera();
      hookLanguageChangeForAllModals();
      if (document.querySelector(".sheet-backdrop.open, #fpPeerHubModal.open, #fpFullCamStudio.open")) {
        scheduleOpenModalTranslation(60);
      }
    } finally {
      Promise.resolve().then(() => { v41Busy = false; });
    }
  }

  function bootV41() {
    ensureFullCamStudioDOM();
    runV41Sync();

    if (typeof MutationObserver !== "undefined") {
      let v41Raf = 0;
      new MutationObserver(() => {
        if (v41Raf) return;
        v41Raf = requestAnimationFrame(() => { v41Raf = 0; runV41Sync(); });
      }).observe(document.body, {
        childList: true, subtree: true, attributes: true, attributeFilter: ["class"]
      });
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => setTimeout(bootV41, 130));
  else setTimeout(bootV41, 130);
})();

/* =======================================================================
   FASAL PANNA v42.0 — SUPABASE STORAGE HD MEDIA ENGINE (DP / PHOTOS /
   VIDEOS / FILES), OPTION-CHOSEN SPACIOUS FEED (OTHERS + OWN POSTS),
   AND ANDROID BACK (<) + SAFE DOUBLE-TAP CLOSE/RETURN NAVIGATION
   ======================================================================= */
(function initFasalPannaV42SupabaseFeedAndNavEngine() {
  const DEFAULT_SUPABASE_URL      = "";
  const DEFAULT_SUPABASE_ANON_KEY = "";
  const DEFAULT_SUPABASE_BUCKET   = "fasal-media";

  const SB_CFG_KEY       = "fp_supabase_cfg_v42";
  const CHOSEN_PREFS_KEY = "fp_chosen_content_v42";
  const MY_OUTBOX_KEY    = "fp_vs_my_outbox_v42";
  const VS_PROFILE_KEY   = "fp_vs_profile_v17";
  const VS_POSTS_KEY     = "fp_vs_posts_v26";
  const VS_DIR_KEY       = "fp_vs_directory_v26";
  const DM_STORE_KEY     = "fp_vs_dms_v22";
  const CHUNK_RE         = /^\[\[FP_MCHK:(\{[\s\S]*?\})\]\]$/;

  const SUPABASE_BUCKET_SQL = `-- Run once in Supabase -> SQL Editor -> New Query (HD Media Bucket + Realtime Messenger):
insert into storage.buckets (id, name, public, file_size_limit)
values ('fasal-media', 'fasal-media', true, 52428800)
on conflict (id) do update set public = true, file_size_limit = 52428800;

drop policy if exists "fasal_media_public_read" on storage.objects;
create policy "fasal_media_public_read" on storage.objects for select to public using (bucket_id = 'fasal-media');

drop policy if exists "fasal_media_public_insert" on storage.objects;
create policy "fasal_media_public_insert" on storage.objects for insert to public with check (bucket_id = 'fasal-media');

create table if not exists public.fp_direct_messages (
  id text primary key,
  created_at timestamptz default now(),
  from_uid text,
  from_handle text not null,
  from_name text,
  from_avatar text,
  to_uid text,
  to_handle text not null,
  to_name text,
  body text not null,
  reply_to jsonb,
  seen_at timestamptz,
  edited_at timestamptz,
  deleted boolean default false
);

create index if not exists idx_fp_dm_participants
  on public.fp_direct_messages (from_handle, to_handle, created_at desc);

alter table public.fp_direct_messages enable row level security;

drop policy if exists "fp_dm_public_rw" on public.fp_direct_messages;
drop policy if exists "fp_dm_public_select" on public.fp_direct_messages;
drop policy if exists "fp_dm_public_insert" on public.fp_direct_messages;
drop policy if exists "fp_dm_public_update" on public.fp_direct_messages;
create policy "fp_dm_public_select" on public.fp_direct_messages for select to public using (true);
create policy "fp_dm_public_insert" on public.fp_direct_messages for insert to public with check (length(from_handle) >= 2 and length(to_handle) >= 2);
create policy "fp_dm_public_update" on public.fp_direct_messages for update to public using (true) with check (length(from_handle) >= 2);

do $$
begin
  alter publication supabase_realtime add table public.fp_direct_messages;
exception when duplicate_object then null;
end $$;

create table if not exists public.fp_social_follows (
  follower_handle text not null,
  follower_uid text,
  follower_name text,
  follower_avatar text,
  follower_role text,
  target_handle text not null,
  target_uid text,
  created_at timestamptz default now(),
  primary key (follower_handle, target_handle)
);

create index if not exists idx_fp_follows_target
  on public.fp_social_follows (target_handle, created_at desc);

create index if not exists idx_fp_follows_follower
  on public.fp_social_follows (follower_handle, created_at desc);

alter table public.fp_social_follows enable row level security;

drop policy if exists "fp_follows_public_rw" on public.fp_social_follows;
create policy "fp_follows_public_rw" on public.fp_social_follows for all to public using (true) with check (true);

do $$
begin
  alter publication supabase_realtime add table public.fp_social_follows;
exception when duplicate_object then null;
end $$;

create table if not exists public.fp_ops_telemetry (
  id text primary key,
  created_at timestamptz default now(),
  severity text default 'error',
  kind text not null,
  message text not null,
  platform text,
  vertical text,
  district text,
  app_version text,
  meta jsonb
);

create index if not exists idx_fp_ops_telemetry_created
  on public.fp_ops_telemetry (created_at desc);

alter table public.fp_ops_telemetry enable row level security;

drop policy if exists "fp_ops_public_select" on public.fp_ops_telemetry;
drop policy if exists "fp_ops_public_insert" on public.fp_ops_telemetry;
drop policy if exists "fp_ops_public_delete" on public.fp_ops_telemetry;
create policy "fp_ops_public_select" on public.fp_ops_telemetry for select to public using (true);
create policy "fp_ops_public_insert" on public.fp_ops_telemetry for insert to public with check (length(kind) >= 2);
create policy "fp_ops_public_delete" on public.fp_ops_telemetry for delete to public using (true);

do $$
begin
  alter publication supabase_realtime add table public.fp_ops_telemetry;
exception when duplicate_object then null;
end $$;

create table if not exists public.fp_post_likes (
  post_id text not null,
  user_handle text not null,
  user_uid text,
  user_name text,
  user_avatar text,
  user_role text default 'farmer',
  verified boolean default false,
  reaction text default 'heart',
  created_at timestamptz default now(),
  primary key (post_id, user_handle)
);

create index if not exists idx_fp_post_likes_post
  on public.fp_post_likes (post_id, created_at desc);

alter table public.fp_post_likes enable row level security;

drop policy if exists "fp_likes_public_select" on public.fp_post_likes;
drop policy if exists "fp_likes_public_insert" on public.fp_post_likes;
drop policy if exists "fp_likes_public_update" on public.fp_post_likes;
drop policy if exists "fp_likes_public_delete" on public.fp_post_likes;
create policy "fp_likes_public_select" on public.fp_post_likes for select to public using (true);
create policy "fp_likes_public_insert" on public.fp_post_likes for insert to public with check (length(post_id) >= 2 and length(user_handle) >= 2);
create policy "fp_likes_public_update" on public.fp_post_likes for update to public using (true) with check (length(user_handle) >= 2);
create policy "fp_likes_public_delete" on public.fp_post_likes for delete to public using (true);

create table if not exists public.fp_post_views (
  post_id text not null,
  viewer_key text not null,
  user_handle text,
  user_uid text,
  user_name text,
  user_avatar text,
  user_role text default 'visitor',
  verified boolean default false,
  district text,
  platform text,
  view_count int default 1,
  last_viewed_at timestamptz default now(),
  primary key (post_id, viewer_key)
);
create index if not exists idx_fp_post_views_post on public.fp_post_views (post_id, last_viewed_at desc);
alter table public.fp_post_views enable row level security;
drop policy if exists "fp_views_public_rw" on public.fp_post_views;
create policy "fp_views_public_rw" on public.fp_post_views for all to public using (true) with check (true);

do $$
begin
  begin alter publication supabase_realtime add table public.fp_post_likes; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.fp_post_views; exception when duplicate_object then null; end;
end $$;`;

  const HANDLE_ALIASES = {
    "arvind.shekhawat": "arvind.agronomy",
    "dr.arvind.shekhawat": "arvind.agronomy",
    "kavita.rathore": "kavita.crops",
    "vikramaditya.singh": "vikram.horti",
    "priya.choudhary": "priya.agri"
  };

  const CONTENT_CROP_OPTS = [
    { id: "wheat",    lblEn: "🌾 Wheat",     lblHi: "🌾 गेहूं" },
    { id: "mustard",  lblEn: "🌼 Mustard",   lblHi: "🌼 सरसों" },
    { id: "gram",     lblEn: "🟡 Gram",      lblHi: "🟡 चना" },
    { id: "tomato",   lblEn: "🍅 Tomato",    lblHi: "🍅 टमाटर" },
    { id: "onion",    lblEn: "🧅 Onion",     lblHi: "🧅 प्याज़" },
    { id: "potato",   lblEn: "🥔 Potato",    lblHi: "🥔 आलू" },
    { id: "paddy",    lblEn: "🍚 Paddy",     lblHi: "🍚 धान" },
    { id: "cotton",   lblEn: "☁️ Cotton",    lblHi: "☁️ कपास" },
    { id: "soybean",  lblEn: "🫘 Soybean",   lblHi: "🫘 सोयाबीन" },
    { id: "chilli",   lblEn: "🌶️ Chilli",    lblHi: "🌶️ मिर्च" },
    { id: "maize",    lblEn: "🌽 Maize",     lblHi: "🌽 मक्का" },
    { id: "cumin",    lblEn: "🌿 Jeera",     lblHi: "🌿 जीरा" }
  ];

  const CONTENT_TOPIC_OPTS = [
    { id: "yield",  lblEn: "🌱 Yield & Soil",   lblHi: "🌱 उपज व मिट्टी" },
    { id: "pest",   lblEn: "🐛 Pest & IPM",     lblHi: "🐛 कीट व सुरक्षा" },
    { id: "market", lblEn: "📈 Market & Mandi", lblHi: "📈 मंडी व बाज़ार" },
    { id: "tech",   lblEn: "🚜 Agri Tech",      lblHi: "🚜 कृषि तकनीक" },
    { id: "study",  lblEn: "🎓 Field Trials",   lblHi: "🎓 फील्ड ट्रायल" },
    { id: "reels",  lblEn: "🎬 Video Reels",    lblHi: "🎬 वीडियो रील्स" },
    { id: "qa",     lblEn: "❓ Q&A Advice",     lblHi: "❓ सवाल-जवाब" },
    { id: "polls",  lblEn: "📊 Live Polls",     lblHi: "📊 लाइव पोल" }
  ];

  let sbConfig = { url: DEFAULT_SUPABASE_URL, anonKey: DEFAULT_SUPABASE_ANON_KEY, bucket: DEFAULT_SUPABASE_BUCKET };
  let chosenPrefs = { crops: [], topics: [] };
  let customFeedMode = "all"; // "all" | "chosen" | "mine"
  let myOutbox = [];
  let pendingPostRawBlob = null;
  let pendingPostKind = "";
  let pendingPostName = "";
  let serverMajorVer = 0;
  let attachMenuOpen = false;
  let lastRootBackMs = 0;
  let navGuardArmed = false;
  let suppressPopHandler = false;
  let v42Busy = false;

  try {
    const savedSb = JSON.parse(localStorage.getItem(SB_CFG_KEY) || "null");
    if (savedSb && savedSb.url && savedSb.anonKey) sbConfig = Object.assign(sbConfig, savedSb);
  } catch (e) {}
  try { chosenPrefs = Object.assign({ crops: [], topics: [] }, JSON.parse(localStorage.getItem(CHOSEN_PREFS_KEY) || "{}") || {}); } catch (e) {}
  try { myOutbox = JSON.parse(localStorage.getItem(MY_OUTBOX_KEY) || "[]") || []; } catch (e) { myOutbox = []; }

  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function isHi() { return (typeof lang !== "undefined" && lang === "hi"); }

  function getMe() {
    const p = (window.fpVadSambad && window.fpVadSambad.getProfile) ? window.fpVadSambad.getProfile() : null;
    if (!p || !p.name) return null;
    const h = window.fpVadSambad.normalizeHandle ? window.fpVadSambad.normalizeHandle(p.username, p.name, p.uid) : p.username;
    return Object.assign({}, p, { username: h });
  }

  /* ---------------- 1. Supabase Storage HD REST & Live Progress Engine ---------------- */
  function isSupabaseReady() {
    return Boolean(sbConfig && /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(sbConfig.url || "") && (sbConfig.anonKey || "").length > 15);
  }

  function saveSbConfigLocal(cfg) {
    if (!cfg || !cfg.url || !cfg.anonKey) return;
    sbConfig = {
      url: String(cfg.url).replace(/\/+$/, ""),
      anonKey: String(cfg.anonKey).trim(),
      bucket: String(cfg.bucket || "fasal-media").trim() || "fasal-media"
    };
    try { localStorage.setItem(SB_CFG_KEY, JSON.stringify(sbConfig)); } catch (e) {}
    const uqdLbl = document.querySelector("#uqdCloudMediaBtn span");
    if (uqdLbl) uqdLbl.textContent = "Supabase HD Media Active ✓";
  }

  function uploadBlobToSupabase(blobOrFile, folder, origName, onProgress) {
    return new Promise((resolve, reject) => {
      if (!isSupabaseReady()) { reject(new Error("Supabase not configured")); return; }
      const me = getMe();
      const uidSafe = String((me && me.uid) || "anon").replace(/[^a-z0-9_-]/gi, "").slice(0, 24) || "user";
      const cleanName = String(origName || "media.bin").replace(/[^a-z0-9._-]/gi, "_").slice(-42);
      const ext = (cleanName.includes(".") ? cleanName.split(".").pop() : "bin").toLowerCase().slice(0, 6);
      const objPath = `${folder}/${uidSafe}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}.${ext}`;
      const bucket = encodeURIComponent(sbConfig.bucket || "fasal-media");
      const encodedPath = objPath.split("/").map(encodeURIComponent).join("/");
      const endpoint = `${sbConfig.url}/storage/v1/object/${bucket}/${encodedPath}`;
      const publicUrl = `${sbConfig.url}/storage/v1/object/public/${bucket}/${encodedPath}`;

      const xhr = new XMLHttpRequest();
      xhr.open("POST", endpoint, true);
      xhr.setRequestHeader("apikey", sbConfig.anonKey);
      if (String(sbConfig.anonKey).startsWith("eyJ")) {
        xhr.setRequestHeader("Authorization", "Bearer " + sbConfig.anonKey);
      }
      xhr.setRequestHeader("x-upsert", "false");
      xhr.setRequestHeader("Cache-Control", "max-age=31536000");
      xhr.setRequestHeader("Content-Type", blobOrFile.type || "application/octet-stream");

      if (xhr.upload && typeof onProgress === "function") {
        xhr.upload.onprogress = ev => {
          if (ev.lengthComputable && ev.total > 0) {
            onProgress(Math.min(99, Math.round((ev.loaded / ev.total) * 100)));
          }
        };
      }
      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          if (typeof onProgress === "function") onProgress(100);
          resolve({ ok: true, url: publicUrl, path: objPath });
        } else {
          reject(new Error(`Supabase HTTP ${xhr.status}: ${String(xhr.responseText || "").slice(0, 140)}`));
        }
      };
      xhr.onerror = () => reject(new Error("Network error reaching Supabase Storage"));
      xhr.send(blobOrFile);
    });
  }

  function resizeImageToBlob(file, maxSide, squareCrop, quality) {
    return new Promise((resolve, reject) => {
      const u = URL.createObjectURL(file);
      const im = new Image();
      im.onload = () => {
        const cv = document.createElement("canvas");
        let sx = 0, sy = 0, sw = im.naturalWidth, sh = im.naturalHeight, dw = sw, dh = sh;
        if (squareCrop) {
          const side = Math.min(sw, sh);
          sx = Math.round((sw - side) / 2);
          sy = Math.round((sh - side) / 2);
          sw = sh = side;
          dw = dh = maxSide;
        } else {
          const sc = Math.min(1, maxSide / Math.max(1, sw, sh));
          dw = Math.max(1, Math.round(sw * sc));
          dh = Math.max(1, Math.round(sh * sc));
        }
        cv.width = dw; cv.height = dh;
        cv.getContext("2d").drawImage(im, sx, sy, sw, sh, 0, 0, dw, dh);
        const dataUrl = cv.toDataURL("image/jpeg", quality || 0.9);
        cv.toBlob(blob => {
          URL.revokeObjectURL(u);
          resolve({ blob: blob, dataUrl: dataUrl, w: dw, h: dh });
        }, "image/jpeg", quality || 0.9);
      };
      im.onerror = err => { URL.revokeObjectURL(u); reject(err); };
      im.src = u;
    });
  }

  window.fpSupabaseMedia = {
    isReady: isSupabaseReady,
    getConfig: () => Object.assign({}, sbConfig),
    syncRemoteConfig: saveSbConfigLocal,
    uploadBlob: uploadBlobToSupabase,
    openSetupModal: openSupabaseSetupModal
  };

  /* ---------------- 2. Self-Healing Initials Avatars & High-Quality 512px Profile DP ---------------- */
  function makeInitialsAvatarSvg(nameStr) {
    const clean = String(nameStr || "Member").replace(/^@+/, "").replace(/^(Dr\.|Mr\.|Mrs\.|Ms\.|Shri)\s+/i, "").trim();
    const parts = clean.split(/\s+/).filter(Boolean);
    const initials = ((parts[0]?.[0] || "F") + (parts[1]?.[0] || parts[0]?.[1] || "P")).toUpperCase();
    const pals = [["#1e3a8a","#2563eb"],["#065f46","#059669"],["#7c2d12","#ea580c"],["#4c1d95","#7c3aed"],["#155e75","#0891b2"]];
    let h = 0;
    for (let i = 0; i < clean.length; i++) h = (h * 31 + clean.charCodeAt(i)) >>> 0;
    const [c1, c2] = pals[h % pals.length];
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${c1}"/><stop offset="100%" stop-color="${c2}"/></linearGradient></defs><rect width="128" height="128" rx="64" fill="url(#g)"/><text x="64" y="74" text-anchor="middle" fill="#fff" font-family="system-ui,sans-serif" font-size="42" font-weight="800">${initials.replace(/[<>&"]/g, "")}</text></svg>`;
    return "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(svg);
  }

  function isHealthyAvatarUrl(url) {
    const s = String(url || "").trim();
    if (!s || s === window.location.href || s === window.location.origin + "/") return false;
    if (s.startsWith("data:image/svg+xml")) return s.length > 60;
    if (s.startsWith("data:image/")) {
      return !(s.length === 12000 || s.length === 14000 || s.length === 18000 || s.length === 32000 || s.length < 180);
    }
    return /^https?:\/\//i.test(s) || s.startsWith("./");
  }

  window.addEventListener("error", e => {
    const img = e.target;
    if (!img || img.tagName !== "IMG" || img.getAttribute("data-v42-healed") === "1") return;
    if (!img.closest(".fp-ph-av, .vs-av-ring, .uqd-me-card, .vs-ish-pleft, .vs-lmatch-row, .vs-spr-av, #topIdentityBtn, .fpd-peer-row, .s-item")) return;
    img.setAttribute("data-v42-healed", "1");
    const box = img.closest(".fp-ph-row, .fp-ph-rpeer, .fp-ph-rhdr, .fp-ph-thread-start, .vs-card, .vs-modern-pcard, .s-item, .fpd-peer-row, .uqd-me-card");
    const nm = box?.querySelector(".fp-ph-rpname span, strong, .vs-author-name, .uqd-me-name span")?.textContent?.trim() || "FP";
    img.src = makeInitialsAvatarSvg(nm);
  }, true);

  function wireHighQualityDpAndPostUploads() {
    ["vsAvCamInp", "vsAvFileInp"].forEach(id => {
      const inp = document.getElementById(id);
      if (!inp || inp._v42DpWired) return;
      inp._v42DpWired = true;
      inp.addEventListener("change", async e => {
        const f = e.target.files && e.target.files[0];
        if (!f) return;
        e.stopImmediatePropagation();
        const prev = document.getElementById("vsIdAvPrev");
        const saveBtn = document.getElementById("vsSaveIdBtn");
        try {
          if (isSupabaseReady()) {
            const hdDp = await resizeImageToBlob(f, 512, true, 0.90);
            if (prev) prev.src = hdDp.dataUrl;
            if (saveBtn) { saveBtn.disabled = true; saveBtn.textContent = "☁️ Uploading HD DP..."; }
            const up = await uploadBlobToSupabase(hdDp.blob, "avatars", f.name || "dp.jpg");
            if (prev && up.url) prev.src = up.url;
            if (typeof showToast === "function") showToast(isHi() ? "✓ HD प्रोफ़ाइल फ़ोटो तैयार!" : "✓ HD Profile Photo ready!");
          } else {
            let q = 0.78;
            let crisp = await resizeImageToBlob(f, 180, true, q);
            while (crisp.dataUrl.length > 13500 && q > 0.48) {
              q -= 0.1;
              crisp = await resizeImageToBlob(f, 180, true, q);
            }
            if (prev) prev.src = crisp.dataUrl;
          }
        } catch (err) {
          const safeFb = await resizeImageToBlob(f, 160, true, 0.72).catch(() => null);
          if (prev && safeFb) prev.src = safeFb.dataUrl;
        } finally {
          if (saveBtn) { saveBtn.disabled = false; saveBtn.textContent = isHi() ? "✓ प्रोफ़ाइल सेव करें" : "✓ Save Profile"; }
        }
      }, true);
    });

    const picInp = document.getElementById("vsPicInp");
    if (picInp && !picInp._v42SbWired) {
      picInp._v42SbWired = true;
      picInp.addEventListener("change", async e => {
        const f = e.target.files && e.target.files[0];
        if (!f) return;
        const hd = await resizeImageToBlob(f, 1600, false, 0.92).catch(() => null);
        if (hd && hd.blob) {
          pendingPostRawBlob = hd.blob;
          pendingPostKind = "image";
          pendingPostName = f.name || "post_hd.jpg";
        }
      }, true);
    }

    const vidInp = document.getElementById("vsVidInp");
    if (vidInp && !vidInp._v42SbWired) {
      vidInp._v42SbWired = true;
      vidInp.addEventListener("change", e => {
        const f = e.target.files && e.target.files[0];
        if (!f) return;
        if (f.size > 48 * 1024 * 1024) {
          if (typeof showToast === "function") showToast(isHi() ? "⚠️ वीडियो 48 MB से छोटा चुनें" : "⚠️ Please choose a video under 48 MB");
          e.target.value = "";
          e.stopImmediatePropagation();
          return;
        }
        pendingPostRawBlob = f;
        pendingPostKind = "video";
        pendingPostName = f.name || "reel_hd.mp4";
      }, true);
    }

    window.fpPersistPostToOutbox = function(postObj) {
      pendingPostRawBlob = null;
      if (!postObj || !postObj.id) return;
      myOutbox = [postObj].concat(myOutbox.filter(x => x && x.id !== postObj.id)).slice(0, 40);
      try { localStorage.setItem(MY_OUTBOX_KEY, JSON.stringify(myOutbox)); } catch (e) {}
    };

    /* 1-Tap Field Prompt Starters Inside Post Composer */
    const compTa = document.getElementById("vsCompText");
    if (compTa && !document.getElementById("vsPromptStartersV42")) {
      const hi = isHi();
      const starters = hi
        ? [
            { lbl: "🌱 सर्वोत्तम किस्म व खाद?", txt: "इस सीज़न में आपके क्षेत्र में कौन-सी किस्म और खाद की मात्रा सबसे अच्छा परिणाम दे रही है? " },
            { lbl: "🐛 फ़सल लक्षण सलाह", txt: "मेरी फ़सल में यह लक्षण दिख रहा है — इसके लिए सबसे प्रभावी स्प्रे और सही खुराक क्या रहेगी? " },
            { lbl: "📊 आज का मंडी भाव", txt: "आज हमारी स्थानीय मंडी में ताज़ा भाव और आवक की स्थिति: " }
          ]
        : [
            { lbl: "🌱 Best hybrid & dose?", txt: "Which variety and basal fertilizer dose is giving the strongest stand in your belt this season? " },
            { lbl: "🐛 Identify crop symptom", txt: "Spotted this symptom in my field plot today — what spray molecule & dose worked best for you? " },
            { lbl: "📊 Local Mandi update", txt: "Today's spot Mandi rate and arrival update from our market yard: " }
          ];
      const bar = document.createElement("div");
      bar.id = "vsPromptStartersV42";
      bar.className = "vs-prompt-starters";
      bar.innerHTML = starters.map((s, idx) =>
        `<button type="button" class="vs-pstart-chip" data-pstart="${idx}">${esc(s.lbl)}</button>`
      ).join("");
      (document.getElementById("vsV49EditorCard") || compTa).insertAdjacentElement("beforebegin", bar);
      bar.querySelectorAll("[data-pstart]").forEach(b => {
        b.addEventListener("click", () => {
          const item = starters[Number(b.getAttribute("data-pstart"))];
          if (item) {
            compTa.value = (compTa.value ? compTa.value + "\n" : "") + item.txt;
            compTa.focus();
          }
        });
      });
    }
  }

  function wireInboxSupabaseUploads() {
    const form = document.getElementById("phComposerForm");
    if (!form || form._v42SbInboxWired) return;
    form._v42SbInboxWired = true;

    const interceptInboxInput = (inpId, kind, maxMB) => {
      const inp = document.getElementById(inpId);
      if (!inp || inp._v42Inb) return;
      inp._v42Inb = true;
      inp.addEventListener("change", async e => {
        const f = e.target.files && e.target.files[0];
        if (!f || !isSupabaseReady()) return;
        if (f.size > maxMB * 1024 * 1024) {
          if (typeof showToast === "function") showToast(`⚠️ Max ${maxMB} MB supported`);
          e.target.value = "";
          e.stopImmediatePropagation();
          return;
        }
        setTimeout(async () => {
          const trayMeta = document.querySelector("#phStagedTrayV40 .fp-ph-st-meta small");
          try {
            let blobToSend = f;
            if (kind === "image") {
              const hd = await resizeImageToBlob(f, 1600, false, 0.92);
              blobToSend = hd.blob || f;
            }
            const up = await uploadBlobToSupabase(blobToSend, "chat", f.name || (kind + ".bin"), pct => {
              if (trayMeta) trayMeta.textContent = `☁️ Uploading HD ${pct}%...`;
            });
            if (up && up.url) {
              window._fpStagedInboxCdnOverride = { url: up.url, kind: kind, name: f.name, mime: f.type, size: f.size };
              if (trayMeta) trayMeta.textContent = `☁️ HD Cloud Ready ✓ — Send across Mobile & Desktop`;
            }
          } catch (err) {}
        }, 60);
      }, true);
    };

    interceptInboxInput("phInpPhoto", "image", 18);
    interceptInboxInput("phInpVideo", "video", 48);
    interceptInboxInput("phInpFile",  "file",  25);
  }

  /* Intercept `vs_post_create` & `vs_dm_send` in fetch: inject Supabase CDN photo URL + fallback multi-chunking if server < v41 */
  function installMediaAndChunkTransportHook() {
    if (!window.fetch || window.fetch._v42MediaHook) return;
    const prevFetch = window.fetch.bind(window);

    window.fetch = async function(input, init) {
      const urlStr = typeof input === "string" ? input : (input && input.url ? input.url : "");
      if (urlStr.includes("script.google.com") && init && init.method === "POST" && typeof init.body === "string") {
        let bodyObj = null;
        try { bodyObj = JSON.parse(init.body); } catch (e) {}

        if (bodyObj && bodyObj.action === "vs_post_create" && window._fpPendingSheetCdnPhoto) {
          bodyObj.mediaUrl = window._fpPendingSheetCdnPhoto;
          bodyObj.mediaThumb = window._fpPendingSheetCdnPhoto;
          window._fpPendingSheetCdnPhoto = "";
          init = Object.assign({}, init, { body: JSON.stringify(bodyObj) });
        }

        if (bodyObj && bodyObj.action === "vs_dm_send") {
          if (bodyObj.fromAvatar && !isHealthyAvatarUrl(bodyObj.fromAvatar)) bodyObj.fromAvatar = "";
          const fh = HANDLE_ALIASES[String(bodyObj.fromHandle || "").toLowerCase()];
          const th = HANDLE_ALIASES[String(bodyObj.toHandle || "").toLowerCase()];
          if (fh) bodyObj.fromHandle = fh;
          if (th) bodyObj.toHandle = th;

          const txt = String(bodyObj.text || "");
          if (txt.length > 950 && serverMajorVer > 0 && serverMajorVer < 41) {
            const chunkSize = 820;
            const total = Math.ceil(txt.length / chunkSize);
            const gid = bodyObj.id || ("dm_" + Date.now().toString(36));
            let lastRes = null;
            for (let i = 0; i < total; i++) {
              const part = txt.slice(i * chunkSize, (i + 1) * chunkSize);
              const chunkBody = Object.assign({}, bodyObj, {
                id: `${gid}_c${i}`,
                fromAvatar: "",
                text: `[[FP_MCHK:${JSON.stringify({ g: gid, i: i, n: total, d: part })}]]`
              });
              lastRes = await prevFetch(input, Object.assign({}, init, { body: JSON.stringify(chunkBody) }));
            }
            return lastRes;
          }
          init = Object.assign({}, init, { body: JSON.stringify(bodyObj) });
        }
      }
      const res = await prevFetch(input, init);
      if (urlStr.includes("script.google.com") && urlStr.includes("vs_dm_list")) {
        setTimeout(sanitizeLocalDmsAndDirectory, 30);
      }
      return res;
    };
    window.fetch._v42MediaHook = true;
  }

  /* ---------------- 3. Option-Chosen Content & Persistent "My Outbox" (See Others' + Own Posts!) ---------------- */
  function isPostMine(p, me) {
    if (!p || !me) return false;
    const pH = window.fpVadSambad?.normalizeHandle ? window.fpVadSambad.normalizeHandle(p.username, p.authorName, p.uid) : "";
    return (me.uid && p.uid === me.uid) || (me.username && pH === me.username);
  }

  function captureLatestOwnPostIntoOutbox() {
    if (!window.fpVadSambad || !window.fpVadSambad.getPosts) return;
    const me = getMe();
    if (!me) return;
    const all = window.fpVadSambad.getPosts() || [];
    if (all[0] && isPostMine(all[0], me)) {
      if (window._fpNextPostCdnPhotoUrl && all[0].mediaType === "image") {
        all[0].mediaUrl = window._fpNextPostCdnPhotoUrl;
        all[0].mediaThumb = window._fpNextPostCdnPhotoUrl;
        window._fpPendingSheetCdnPhoto = window._fpNextPostCdnPhotoUrl;
        window._fpNextPostCdnPhotoUrl = "";
      }
      myOutbox = [all[0]].concat(myOutbox.filter(x => x && x.id !== all[0].id)).slice(0, 40);
      try {
        localStorage.setItem(MY_OUTBOX_KEY, JSON.stringify(myOutbox));
        localStorage.setItem(VS_POSTS_KEY, JSON.stringify(all.slice(0, 90)));
      } catch (e) {}
    }
  }

  function ensureOwnOutboxMergedInFeed() {
    if (!window.fpVadSambad || !window.fpVadSambad.getPosts || !myOutbox.length) return;
    const liveArr = window.fpVadSambad.getPosts();
    if (!Array.isArray(liveArr)) return;
    let deletedIds = [];
    try { deletedIds = JSON.parse(localStorage.getItem("fp_vs_deleted_v22") || "[]") || []; } catch (e) {}
    let added = false;
    myOutbox.forEach(mp => {
      if (!mp || !mp.id || deletedIds.includes(mp.id)) return;
      const existing = liveArr.find(x => x && x.id === mp.id);
      if (!existing) {
        liveArr.unshift(mp);
        added = true;
      } else if (mp.edited && mp.mediaUrl && (!existing.mediaUrl || existing.mediaUrl.length === 38000)) {
        Object.assign(existing, mp);
        added = true;
      }
    });
    if (added) {
      try { localStorage.setItem(VS_POSTS_KEY, JSON.stringify(liveArr.slice(0, 90))); } catch (e) {}
    }
  }

  function postMatchesChosenContent(postObj, me) {
    if (customFeedMode === "all") return true;
    const mine = isPostMine(postObj, me);
    if (customFeedMode === "mine") return mine;
    if (customFeedMode === "chosen") {
      if (mine) return true; // Always show your own posts alongside chosen community content!
      const hasCropPrefs = Array.isArray(chosenPrefs.crops) && chosenPrefs.crops.length > 0;
      const hasTopicPrefs = Array.isArray(chosenPrefs.topics) && chosenPrefs.topics.length > 0;
      if (!hasCropPrefs && !hasTopicPrefs) return true;

      const cTag = String(postObj.cropTag || "").toLowerCase();
      const txt  = String(typeof postObj.text === "object" ? (postObj.text.en + " " + postObj.text.hi) : (postObj.text || "")).toLowerCase();
      const cropHit = hasCropPrefs && chosenPrefs.crops.some(cid => cTag === cid || txt.includes(cid));
      const topicHit = hasTopicPrefs && chosenPrefs.topics.some(tid => {
        if (tid === "reels") return postObj.mediaType === "video";
        if (tid === "polls") return Boolean(postObj.poll);
        if (tid === "qa")    return postObj.intent === "advice" || /\?|सवाल|कैसे/.test(txt);
        return String(postObj.topic || "").toLowerCase() === tid;
      });
      return cropHit || topicHit;
    }
    return true;
  }

  function enhanceOptionChosenFeedStrip() {
    ensureOwnOutboxMergedInFeed();
    /* v57.0: All feed sub-filters (All Posts, Following, Nearby, My Posts, Q&A, Crop, Sort) are unified in fp-community.js */
    return;
    const strip = document.querySelector("#vadSambadStage .vs-subfilter-strip");
    if (!strip || !window.fpVadSambad) return;

    const hi = isHi();
    const me = getMe();
    const allPosts = window.fpVadSambad.getPosts ? window.fpVadSambad.getPosts() : [];
    const myCount = me ? allPosts.filter(p => isPostMine(p, me)).length : 0;
    const prefCount = (chosenPrefs.crops?.length || 0) + (chosenPrefs.topics?.length || 0);

    if (!strip.querySelector("[data-v42-fmode]")) {
      const allChip = strip.querySelector('[data-vs-sf="all"]');
      if (allChip) {
        allChip.addEventListener("click", () => { customFeedMode = "all"; applyChosenFeedVisibility(); });
      }
      const chosenBtn = document.createElement("button");
      chosenBtn.type = "button";
      chosenBtn.className = "vs-sf-chip" + (customFeedMode === "chosen" ? " on" : "");
      chosenBtn.setAttribute("data-v42-fmode", "chosen");
      chosenBtn.textContent = hi ? `✨ मेरी पसंद${prefCount ? " (" + prefCount + ")" : ""}` : `✨ My Topics${prefCount ? " (" + prefCount + ")" : ""}`;
      chosenBtn.addEventListener("click", () => {
        if (!prefCount) { openContentPrefsModal(); return; }
        customFeedMode = (customFeedMode === "chosen") ? "all" : "chosen";
        syncCustomModeChipHighlights(strip);
        applyChosenFeedVisibility();
      });

      const mineBtn = document.createElement("button");
      mineBtn.type = "button";
      mineBtn.className = "vs-sf-chip" + (customFeedMode === "mine" ? " on" : "");
      mineBtn.setAttribute("data-v42-fmode", "mine");
      mineBtn.textContent = hi ? `👤 मेरी पोस्ट (${myCount})` : `👤 My Posts (${myCount})`;
      mineBtn.addEventListener("click", () => {
        if (!me) { window.fpVadSambad.openIdentity("profile"); return; }
        customFeedMode = (customFeedMode === "mine") ? "all" : "mine";
        syncCustomModeChipHighlights(strip);
        applyChosenFeedVisibility();
      });

      const tuneBtn = document.createElement("button");
      tuneBtn.type = "button";
      tuneBtn.className = "vs-sf-chip v42-tune-chip";
      tuneBtn.setAttribute("data-v42-tune", "1");
      tuneBtn.textContent = hi ? "⚙️ विषय चुनें" : "⚙️ Choose";
      tuneBtn.addEventListener("click", openContentPrefsModal);

      if (allChip && allChip.nextSibling) {
        strip.insertBefore(chosenBtn, allChip.nextSibling);
        strip.insertBefore(mineBtn, chosenBtn.nextSibling);
      } else {
        strip.appendChild(chosenBtn);
        strip.appendChild(mineBtn);
      }
      strip.appendChild(tuneBtn);

      strip.querySelectorAll("[data-vs-sf]").forEach(origChip => {
        origChip.addEventListener("click", () => { customFeedMode = "all"; });
      });
    } else {
      const mBtn = strip.querySelector('[data-v42-fmode="mine"]');
      const cBtn = strip.querySelector('[data-v42-fmode="chosen"]');
      if (mBtn) mBtn.textContent = hi ? `👤 मेरी पोस्ट (${myCount})` : `👤 My Posts (${myCount})`;
      if (cBtn) cBtn.textContent = hi ? `✨ मेरी पसंद${prefCount ? " (" + prefCount + ")" : ""}` : `✨ My Topics${prefCount ? " (" + prefCount + ")" : ""}`;
      syncCustomModeChipHighlights(strip);
    }

    applyChosenFeedVisibility();
  }

  function syncCustomModeChipHighlights(strip) {
    if (!strip) return;
    if (customFeedMode === "chosen" || customFeedMode === "mine") {
      strip.querySelectorAll("[data-vs-sf]").forEach(c => c.classList.remove("on"));
    }
    strip.querySelectorAll("[data-v42-fmode]").forEach(c => {
      c.classList.toggle("on", c.getAttribute("data-v42-fmode") === customFeedMode);
    });
  }

  function applyChosenFeedVisibility() {
    const stage = document.getElementById("vadSambadStage");
    if (!stage || !window.fpVadSambad) return;
    const me = getMe();
    const posts = window.fpVadSambad.getPosts ? window.fpVadSambad.getPosts() : [];
    const byId = {};
    posts.forEach(p => { if (p && p.id) byId[p.id] = p; });

    let visibleCount = 0;
    stage.querySelectorAll(".vs-card[data-post-id]").forEach(card => {
      const pid = card.getAttribute("data-post-id");
      const pObj = byId[pid];
      if (!pObj) return;
      const show = postMatchesChosenContent(pObj, me);
      card.style.display = show ? "" : "none";
      if (show) visibleCount++;
    });

    let emptyBanner = document.getElementById("vsChosenEmptyV42");
    if (visibleCount === 0 && (customFeedMode === "mine" || customFeedMode === "chosen")) {
      if (!emptyBanner) {
        emptyBanner = document.createElement("div");
        emptyBanner.id = "vsChosenEmptyV42";
        emptyBanner.className = "vs-card clean-card";
        emptyBanner.style.cssText = "padding:22px 16px;text-align:center";
        stage.querySelector(".vs-feed-col")?.appendChild(emptyBanner);
      }
      const hi = isHi();
      emptyBanner.innerHTML = customFeedMode === "mine"
        ? `<div style="font-size:1.5rem;margin-bottom:6px">✍️</div><strong style="display:block;font-size:.86rem;margin-bottom:4px">${hi ? "आपने अभी कोई पोस्ट नहीं लिखी है" : "You haven't published a post yet"}</strong><small style="display:block;color:#64748b;margin-bottom:10px">${hi ? "अपनी पहली फ़सल अपडेट, HD फ़ोटो या रील साझा करें — वह यहां और मुख्य फ़ीड दोनों में दिखेगी!" : "Share your first crop update, HD photo, or Reel — it appears both here and in the main Community feed!"}</small><button type="button" class="dbtn share" style="margin:0 auto;width:auto;padding:0 16px;height:35px" id="vsEmptyWriteNowBtn">＋ ${hi ? "पहली पोस्ट लिखें" : "Create First Post"}</button>`
        : `<div style="font-size:1.5rem;margin-bottom:6px">✨</div><strong style="display:block;font-size:.86rem;margin-bottom:8px">${hi ? "चुने गए विषयों में अभी कोई पोस्ट नहीं है" : "No posts match your selected topics yet"}</strong><button type="button" class="dbtn" style="margin:0 auto;width:auto;padding:0 14px;height:34px" id="vsEmptyEditPrefsBtn">⚙️ ${hi ? "विषय बदलें" : "Edit Chosen Topics"}</button>`;
      document.getElementById("vsEmptyWriteNowBtn")?.addEventListener("click", () => window.fpVadSambad.openComposer("text"));
      document.getElementById("vsEmptyEditPrefsBtn")?.addEventListener("click", openContentPrefsModal);
    } else if (emptyBanner) {
      emptyBanner.remove();
    }
  }

  /* ---------------- 4. Modals: Option-Chosen Content Picker & 1-Click Supabase HD Studio ---------------- */
  function openContentPrefsModal() {
    let modal = document.getElementById("fpContentPrefsSheet");
    const hi = isHi();
    if (!modal) {
      const wrap = document.createElement("div");
      wrap.style.display = "contents";
      wrap.innerHTML = `
        <div class="sheet-backdrop vs-pop-backdrop" id="fpContentPrefsSheet" onclick="if(event.target===this)this.classList.remove('open')">
          <div class="sheet vs-pop-box" style="max-width:450px!important">
            <div class="vs-pop-hdr" style="background:linear-gradient(135deg,#0f172a,#1d4ed8)">
              <div>
                <h3 style="font-size:.92rem;font-weight:900;color:#fff" id="fpCpTitle">✨ Choose Your Feed Content</h3>
                <div style="font-size:.68rem;color:#bfdbfe;margin-top:2px" id="fpCpSub">Pick crops &amp; formats — your own posts stay visible too</div>
              </div>
              <button type="button" class="vs-pop-close" onclick="document.getElementById('fpContentPrefsSheet').classList.remove('open')">✕</button>
            </div>
            <div style="padding:13px 14px 15px" id="fpCpBody"></div>
          </div>
        </div>`;
      document.body.appendChild(wrap);
      modal = document.getElementById("fpContentPrefsSheet");
    }

    const renderBody = () => {
      document.getElementById("fpCpTitle").textContent = hi ? "✨ अपनी पसंद की फ़ीड चुनें" : "✨ Choose Your Feed Content";
      document.getElementById("fpCpBody").innerHTML = `
        <div style="font-size:.7rem;font-weight:900;color:#475569;text-transform:uppercase;margin-bottom:6px">${hi ? "1. मेरी पसंदीदा फ़सलें" : "1. Preferred Crops"}</div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px">
          ${CONTENT_CROP_OPTS.map(c => `<button type="button" class="v42-pchip ${chosenPrefs.crops.includes(c.id) ? "on" : ""}" data-cp-crop="${c.id}">${esc(hi ? c.lblHi : c.lblEn)}</button>`).join("")}
        </div>
        <div style="font-size:.7rem;font-weight:900;color:#475569;text-transform:uppercase;margin-bottom:6px">${hi ? "2. कंटेंट प्रकार व विषय" : "2. Content Formats & Topics"}</div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:14px">
          ${CONTENT_TOPIC_OPTS.map(t => `<button type="button" class="v42-pchip ${chosenPrefs.topics.includes(t.id) ? "on" : ""}" data-cp-topic="${t.id}">${esc(hi ? t.lblHi : t.lblEn)}</button>`).join("")}
        </div>
        <div style="display:grid;grid-template-columns:1fr 1.4fr;gap:8px">
          <button type="button" class="dbtn" style="height:39px" id="fpCpResetBtn">${hi ? "सभी दिखाएं (Reset)" : "Reset (Show All)"}</button>
          <button type="button" class="dbtn share" style="height:39px" id="fpCpApplyBtn">✓ ${hi ? "मेरी फ़ीड लागू करें" : "Apply My Feed"}</button>
        </div>
      `;
      modal.querySelectorAll("[data-cp-crop]").forEach(b => b.addEventListener("click", () => {
        const id = b.getAttribute("data-cp-crop");
        chosenPrefs.crops = chosenPrefs.crops.includes(id) ? chosenPrefs.crops.filter(x => x !== id) : chosenPrefs.crops.concat(id);
        renderBody();
      }));
      modal.querySelectorAll("[data-cp-topic]").forEach(b => b.addEventListener("click", () => {
        const id = b.getAttribute("data-cp-topic");
        chosenPrefs.topics = chosenPrefs.topics.includes(id) ? chosenPrefs.topics.filter(x => x !== id) : chosenPrefs.topics.concat(id);
        renderBody();
      }));
      document.getElementById("fpCpResetBtn")?.addEventListener("click", () => {
        chosenPrefs = { crops: [], topics: [] };
        customFeedMode = "all";
        try { localStorage.setItem(CHOSEN_PREFS_KEY, JSON.stringify(chosenPrefs)); } catch (e) {}
        modal.classList.remove("open");
        enhanceOptionChosenFeedStrip();
      });
      document.getElementById("fpCpApplyBtn")?.addEventListener("click", () => {
        try { localStorage.setItem(CHOSEN_PREFS_KEY, JSON.stringify(chosenPrefs)); } catch (e) {}
        const total = chosenPrefs.crops.length + chosenPrefs.topics.length;
        customFeedMode = total > 0 ? "chosen" : "all";
        modal.classList.remove("open");
        enhanceOptionChosenFeedStrip();
        if (typeof showToast === "function") showToast(hi ? "✓ आपकी पसंद की फ़ीड सक्रिय!" : "✓ Custom feed preferences applied!");
      });
    };
    renderBody();
    modal.classList.add("open");
    armNavigationHistoryGuard();
  }

  function openSupabaseSetupModal() {
    let modal = document.getElementById("fpSupabaseMediaSheet");
    if (!modal) {
      const wrap = document.createElement("div");
      wrap.style.display = "contents";
      wrap.innerHTML = `
        <div class="sheet-backdrop vs-pop-backdrop" id="fpSupabaseMediaSheet" onclick="if(event.target===this)this.classList.remove('open')">
          <div class="sheet vs-pop-box" style="max-width:475px!important">
            <div class="vs-pop-hdr" style="background:linear-gradient(135deg,#064e3b,#059669)">
              <div>
                <h3 style="font-size:.93rem;font-weight:900;color:#fff">☁️ Supabase HD Media Cloud</h3>
                <div style="font-size:.68rem;color:#a7f3d0;margin-top:2px">512px HD DP • 1600px Photos • Full Video Reels • 25MB Files</div>
              </div>
              <button type="button" class="vs-pop-close" onclick="document.getElementById('fpSupabaseMediaSheet').classList.remove('open')">✕</button>
            </div>
            <div style="padding:13px 14px 15px;display:flex;flex-direction:column;gap:9px">
              <div id="fpSbStatusBanner" style="padding:8px 10px;border-radius:11px;font-size:.73rem;font-weight:800"></div>
              <button type="button" class="dbtn" style="height:33px;font-size:.72rem;background:#f8fafc;border-color:#cbd5e1" id="fpSbCopySqlBtn">📋 Copy 1-Time Supabase Bucket SQL</button>
              <div>
                <label style="font-size:.69rem;font-weight:850;color:#334155;display:block;margin-bottom:3px">Supabase Project URL</label>
                <input type="url" id="fpSbUrlInp" placeholder="https://your-project-ref.supabase.co" style="width:100%;height:37px;border-radius:10px;border:1px solid #cbd5e1;padding:0 11px;font-size:.78rem">
              </div>
              <div>
                <label style="font-size:.69rem;font-weight:850;color:#334155;display:block;margin-bottom:3px">Public Anon / Publishable Key (Never service_role)</label>
                <input type="text" id="fpSbKeyInp" placeholder="sb_publishable_... or eyJhbGci..." style="width:100%;height:37px;border-radius:10px;border:1px solid #cbd5e1;padding:0 11px;font-size:.78rem">
              </div>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
                <div>
                  <label style="font-size:.69rem;font-weight:850;color:#334155;display:block;margin-bottom:3px">Bucket ID</label>
                  <input type="text" id="fpSbBucketInp" value="fasal-media" style="width:100%;height:37px;border-radius:10px;border:1px solid #cbd5e1;padding:0 11px;font-size:.78rem">
                </div>
                <div>
                  <label style="font-size:.69rem;font-weight:850;color:#334155;display:block;margin-bottom:3px">Admin Passkey (Global Sync)</label>
                  <input type="password" id="fpSbAdminKeyInp" placeholder="Admin Passkey" style="width:100%;height:37px;border-radius:10px;border:1px solid #cbd5e1;padding:0 11px;font-size:.78rem">
                </div>
              </div>
              <button type="button" class="dbtn share" style="width:100%;height:41px;font-size:.81rem" id="fpSbSaveTestBtn">☁️ Test Upload &amp; Activate Globally</button>
            </div>
          </div>
        </div>`;
      document.body.appendChild(wrap);
      modal = document.getElementById("fpSupabaseMediaSheet");

      document.getElementById("fpSbCopySqlBtn")?.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(SUPABASE_BUCKET_SQL);
          if (typeof showToast === "function") showToast("✓ Copied SQL — Paste & Run in Supabase SQL Editor!");
        } catch (e) {}
      });

      document.getElementById("fpSbSaveTestBtn")?.addEventListener("click", async () => {
        const url = (document.getElementById("fpSbUrlInp")?.value || "").trim().replace(/\/+$/, "");
        const key = (document.getElementById("fpSbKeyInp")?.value || "").trim();
        const bkt = (document.getElementById("fpSbBucketInp")?.value || "fasal-media").trim() || "fasal-media";
        const adm = (document.getElementById("fpSbAdminKeyInp")?.value || "").trim();
        const banner = document.getElementById("fpSbStatusBanner");
        const btn = document.getElementById("fpSbSaveTestBtn");

        if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url) || key.length < 15) {
          banner.style.cssText = "padding:8px 10px;border-radius:11px;font-size:.73rem;font-weight:800;background:#fef2f2;color:#991b1b;border:1px solid #fecaca";
          banner.textContent = "⚠️ Enter a valid https://<ref>.supabase.co URL and Public Anon/Publishable Key.";
          return;
        }
        if (key.startsWith("sb_secret_") || /"role"\s*:\s*"service_role"/i.test(key)) {
          banner.style.cssText = "padding:8px 10px;border-radius:11px;font-size:.73rem;font-weight:800;background:#fef2f2;color:#991b1b;border:1px solid #fecaca";
          banner.textContent = "🛑 Blocked: That looks like a secret/service_role key. Use your Public Anon or Publishable key.";
          return;
        }

        btn.disabled = true;
        btn.textContent = "⏳ Testing Supabase Bucket Upload...";
        saveSbConfigLocal({ url: url, anonKey: key, bucket: bkt });
        try {
          const pingBlob = new Blob(["Fasal Panna HD Media OK " + new Date().toISOString()], { type: "text/plain" });
          const testUp = await uploadBlobToSupabase(pingBlob, "_health", "ping.txt");
          if (adm && window.fpVadSambad?.postGas) {
            await window.fpVadSambad.postGas({ action: "media_config_save", key: adm, url: url, anonKey: key, bucket: bkt }, 12000);
          }
          banner.style.cssText = "padding:8px 10px;border-radius:11px;font-size:.73rem;font-weight:800;background:#ecfdf5;color:#065f46;border:1px solid #a7f3d0";
          banner.textContent = `🟢 Active! Supabase CDN verified (${testUp.url.slice(0, 48)}…)`;
          if (typeof showToast === "function") showToast("☁️ Supabase HD Media Cloud activated!");
        } catch (err) {
          banner.style.cssText = "padding:8px 10px;border-radius:11px;font-size:.73rem;font-weight:800;background:#fffbeb;color:#92400e;border:1px solid #fde68a";
          banner.textContent = "⚠️ " + (err && err.message ? err.message : "Tap Copy SQL above and run it in Supabase SQL Editor first.");
        } finally {
          btn.disabled = false;
          btn.textContent = "☁️ Test Upload & Activate Globally";
        }
      });
    }

    document.getElementById("fpSbUrlInp").value = sbConfig.url || "";
    document.getElementById("fpSbKeyInp").value = sbConfig.anonKey || "";
    document.getElementById("fpSbBucketInp").value = sbConfig.bucket || "fasal-media";
    const banner = document.getElementById("fpSbStatusBanner");
    banner.style.cssText = isSupabaseReady()
      ? "padding:8px 10px;border-radius:11px;font-size:.73rem;font-weight:800;background:#ecfdf5;color:#065f46;border:1px solid #a7f3d0"
      : "padding:8px 10px;border-radius:11px;font-size:.73rem;font-weight:800;background:#eff6ff;color:#1e3a8a;border:1px solid #bfdbfe";
    banner.textContent = isSupabaseReady()
      ? `🟢 Connected to ${sbConfig.url} (${sbConfig.bucket})`
      : "ℹ️ Tap Copy SQL below -> Run in Supabase SQL Editor -> Paste Project URL & Public Key.";
    modal.classList.add("open");
    armNavigationHistoryGuard();
  }

  /* ---------------- 5. Navigation Option #2: Android Back (<) Stack + Safe Double-Tap Close/Return ---------------- */
  function closeTopmostLayerOrStepBack(triggerSource) {
    const imgModal = document.getElementById("imgModal");
    if (imgModal && imgModal.classList.contains("open")) {
      imgModal.classList.remove("open");
      return true;
    }
    const camStudio = document.getElementById("fpFullCamStudio");
    if (camStudio && camStudio.classList.contains("open")) {
      document.getElementById("fpCamCloseBtn")?.click();
      camStudio.classList.remove("open");
      return true;
    }
    const peerHub = document.getElementById("fpPeerHubModal");
    if (peerHub && peerHub.classList.contains("open")) {
      const win = document.getElementById("fpPeerHubWindow");
      if (window.innerWidth < 860 && win && win.getAttribute("data-mview") === "chat") {
        document.getElementById("phBackToInboxBtn")?.click();
        return true;
      }
      peerHub.classList.remove("open");
      return true;
    }
    const openSheets = Array.from(document.querySelectorAll(".sheet-backdrop.open"));
    if (openSheets.length > 0) {
      openSheets[openSheets.length - 1].classList.remove("open");
      return true;
    }
    const uqd = document.getElementById("upperQuickDrawer");
    if (uqd && uqd.classList.contains("open")) {
      uqd.classList.remove("open");
      return true;
    }
    const catDd = document.getElementById("catDropdown");
    if (catDd && catDd.classList.contains("open")) {
      catDd.classList.remove("open");
      return true;
    }
    const curVert = document.body.getAttribute("data-vertical") || "vad";
    if (curVert === "vad" && window.fpVadSambad) {
      const curF = window.fpVadSambad.getActiveFilter ? window.fpVadSambad.getActiveFilter() : "all";
      if (curF !== "all") {
        window.fpVadSambad.openFilter("all");
        if (triggerSource === "doubletap" && typeof showToast === "function") {
          showToast(isHi() ? "↩ मुख्य फ़ीड पर वापस" : "↩ Back to Community Feed");
        }
        return true;
      }
      if (window.fpVadSambad.hasActiveSubFilter && window.fpVadSambad.hasActiveSubFilter()) {
        window.fpVadSambad.resetSubFilter();
        return true;
      }
    }
    if (curVert !== "vad") {
      if (window.fpSwitchVertical) window.fpSwitchVertical("vad");
      else if (window.fpVadSambad) window.fpVadSambad.open();
      if (triggerSource === "doubletap" && typeof showToast === "function") {
        showToast(isHi() ? "↩ समुदाय होम पर वापस" : "↩ Returned to Community Home");
      }
      return true;
    }
    return false;
  }

  function armNavigationHistoryGuard() {
    if (navGuardArmed) return;
    try {
      history.pushState({ fpNavSentinel: 1 }, "", window.location.href);
      navGuardArmed = true;
    } catch (e) {}
  }

  function wireBackAndDoubleTapNavigation() {
    document.addEventListener("pointerdown", () => armNavigationHistoryGuard(), { passive: true });

    window.addEventListener("popstate", () => {
      if (suppressPopHandler) return;
      navGuardArmed = false;

      if (closeTopmostLayerOrStepBack("popstate")) {
        armNavigationHistoryGuard();
        return;
      }

      const now = Date.now();
      if (now - lastRootBackMs > 2200) {
        lastRootBackMs = now;
        armNavigationHistoryGuard();
        if (typeof showToast === "function") {
          showToast(isHi() ? "बाहर निकलने के लिए फिर से Back दबाएं" : "Tap Back again to exit Fasal Panna");
        }
      } else {
        suppressPopHandler = true;
        history.back();
      }
    });

    /* Safe Double-Tap to Close Active Popup / Page & Return to Original View */
    let lastTapTime = 0, lastTapX = 0, lastTapY = 0;
    document.addEventListener("touchend", e => {
      if (e.changedTouches && e.changedTouches.length !== 1) return;
      const t = e.target;
      if (!t || !t.closest) return;

      if (t.closest("button, a, input, textarea, select, label, video, audio, canvas, [data-zoom-img], .vs-post-img, .fp-dm-img, [data-dbl-like], [data-rdbl], .fp-ph-emojipop, .fp-ph-attachpop, .cpill, .ntopic-pill, .vtopic-pill, .vs-sf-chip")) {
        lastTapTime = 0;
        return;
      }

      const touch = e.changedTouches[0];
      const now = Date.now();
      const dt = now - lastTapTime;
      const dist = Math.hypot(touch.clientX - lastTapX, touch.clientY - lastTapY);

      if (dt > 45 && dt < 305 && dist < 24) {
        lastTapTime = 0;
        if (closeTopmostLayerOrStepBack("doubletap")) {
          if (e.cancelable) e.preventDefault();
          try { if (navigator.vibrate) navigator.vibrate(10); } catch (err) {}
        }
      } else {
        lastTapTime = now;
        lastTapX = touch.clientX;
        lastTapY = touch.clientY;
      }
    }, { passive: false });

    document.addEventListener("dblclick", e => {
      const t = e.target;
      if (!t || !t.closest) return;
      if (t.closest("button, a, input, textarea, select, label, video, img, [data-dbl-like], [data-rdbl]")) return;
      if (t.classList.contains("sheet-backdrop") || t.closest(".sheet-hdr, .vs-pop-hdr, .fp-ph-lhdr, .fp-ph-rhdr")) {
        closeTopmostLayerOrStepBack("doubletap");
      }
    });
  }

  /* ---------------- 6. Mobile Inbox Bar Upgrade, Chunk Reassembly & Cloud Profile Load ---------------- */
  function upgradeMobileInboxAndQuickDrawer() {
    const uqdFoot = document.querySelector("#upperQuickDrawer .uqd-foot");
    if (uqdFoot && !document.getElementById("uqdCloudMediaBtn")) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.id = "uqdCloudMediaBtn";
      btn.className = "uqd-fbtn";
      btn.style.cssText = "grid-column: 1 / -1; margin-top: 4px; background: #ecfdf5; border-color: #a7f3d0; color: #065f46; font-weight: 850";
      btn.innerHTML = `☁️ <span>${isSupabaseReady() ? "Supabase HD Media Active ✓" : "Setup Supabase HD Media"}</span>`;
      btn.addEventListener("click", () => {
        window.closeUpperQuickDrawer && window.closeUpperQuickDrawer();
        openSupabaseSetupModal();
      });
      uqdFoot.appendChild(btn);
    }

    const form = document.getElementById("phComposerForm");
    const inp  = document.getElementById("phMsgInput");
    if (form && inp) {
      inp.setAttribute("enterkeyhint", "send");
      const sendBtn = form.querySelector(".fp-ph-sendbtn");
      if (sendBtn && window.innerWidth <= 480 && sendBtn.textContent.trim().length > 2) {
        sendBtn.textContent = "➤";
      }
      if (!form.querySelector(".fp-ph-v42-left")) {
        const hi = isHi();
        const left = document.createElement("div");
        left.className = "fp-ph-v42-left";
        left.innerHTML = `
          <button type="button" class="fp-ph-plusbtn" id="phV42PlusBtn" title="Attach Media & Cards">＋</button>
          <button type="button" class="fp-ph-emobtn" id="phV42EmoBtn" title="Emoji">😊</button>
        `;
        form.insertBefore(left, inp);

        const pop = document.createElement("div");
        pop.id = "phV42AttachPop";
        pop.className = "fp-ph-attachpop";
        pop.innerHTML = `
          <button type="button" class="fp-ph-apitem" data-ap-act="cam"><span>📷</span><span>${hi ? "HD कैमरा" : "Camera"}</span></button>
          <button type="button" class="fp-ph-apitem" data-ap-act="photo"><span>🖼️</span><span>${hi ? "फ़ोटो" : "Photo"}</span></button>
          <button type="button" class="fp-ph-apitem" data-ap-act="video"><span>🎬</span><span>${hi ? "वीडियो" : "Video"}</span></button>
          <button type="button" class="fp-ph-apitem" data-ap-act="file"><span>📎</span><span>${hi ? "फ़ाइल/PDF" : "File"}</span></button>
          <button type="button" class="fp-ph-apitem" data-ap-act="crop"><span>🌾</span><span>${hi ? "फ़सल सलाह" : "Crop Rx"}</span></button>
          <button type="button" class="fp-ph-apitem" data-ap-act="mandi"><span>📊</span><span>${hi ? "मंडी भाव" : "Mandi"}</span></button>
          <button type="button" class="fp-ph-apitem" data-ap-act="wave"><span>👋</span><span>${hi ? "नमस्ते" : "Wave"}</span></button>
          <button type="button" class="fp-ph-apitem" data-ap-act="hi"><span>🤝</span><span>${hi ? "परिचय" : "Greet"}</span></button>
        `;
        form.appendChild(pop);

        const closePop = () => {
          attachMenuOpen = false;
          pop.classList.remove("open");
          document.getElementById("phV42PlusBtn")?.classList.remove("on");
        };
        document.getElementById("phV42PlusBtn")?.addEventListener("click", e => {
          e.stopPropagation();
          attachMenuOpen = !attachMenuOpen;
          pop.classList.toggle("open", attachMenuOpen);
          document.getElementById("phV42PlusBtn")?.classList.toggle("on", attachMenuOpen);
        });
        document.getElementById("phV42EmoBtn")?.addEventListener("click", e => {
          e.stopPropagation();
          closePop();
          document.getElementById("phBtnEmoji")?.click();
        });
        pop.querySelectorAll("[data-ap-act]").forEach(b => b.addEventListener("click", e => {
          e.stopPropagation();
          const act = b.getAttribute("data-ap-act");
          closePop();
          if (act === "cam") window.fpOpenFullCameraStudio ? window.fpOpenFullCameraStudio({ target: "inbox", defaultMode: "photo" }) : document.getElementById("phInpPhoto")?.click();
          else if (act === "photo") document.getElementById("phInpPhoto")?.click();
          else if (act === "video") document.getElementById("phInpVideo")?.click();
          else if (act === "file")  document.getElementById("phInpFile")?.click();
          else if (act === "crop")  document.getElementById("phAttachCropBtn")?.click();
          else if (act === "mandi") document.getElementById("phAttachMandiBtn")?.click();
          else if (act === "wave")  document.getElementById("phAttachWaveBtn")?.click();
          else if (act === "hi")    document.querySelector("#phRightPaneHost [data-ph-qr]")?.click();
        }));

        inp.addEventListener("focus", () => {
          closePop();
          setTimeout(() => {
            const stream = document.getElementById("phMessagesStream");
            if (stream) stream.scrollTop = stream.scrollHeight;
          }, 220);
        });

        form.addEventListener("submit", e => {
          if (!window._fpStagedInboxCdnOverride) return;
          const ov = window._fpStagedInboxCdnOverride;
          window._fpStagedInboxCdnOverride = null;
          e.preventDefault();
          e.stopImmediatePropagation();
          const caption = (inp.value || "").trim();
          const activeRow = document.querySelector("#phLeftListHost .fp-ph-row.active");
          const peerH = activeRow?.getAttribute("data-ph-open-h") || (document.querySelector(".fp-ph-rpsub")?.textContent || "").split("•")[0].replace("@", "").trim();
          const peerN = document.querySelector(".fp-ph-rpname span")?.textContent?.trim() || peerH;
          document.getElementById("phClearStagedBtn")?.click();
          inp.value = "";
          if (peerH && typeof window.fpSendDirectPayloadToPeer === "function") {
            const payload = { id: "sbm_" + Date.now().toString(36), kind: ov.kind, name: ov.name.slice(0, 64), mime: ov.mime, size: ov.size, dur: 0, fullVid: ov.kind === "video", src: ov.url };
            window.fpSendDirectPayloadToPeer({ uid: "", username: peerH, name: peerN }, `[[FP_MEDIA:${JSON.stringify(payload)}]]` + (caption ? `\n${caption}` : ""));
          }
        }, true);
      }
      wireInboxSupabaseUploads();
    }

    document.querySelectorAll("#fpPeerHubModal .fp-ph-bmeta span, #fpPeerHubModal .fp-ph-rtop time").forEach(el => {
      const tx = (el.textContent || "").trim();
      if (tx === "2026" || /^ec\s+\d+$/i.test(tx)) el.textContent = isHi() ? "आज" : "Today";
    });
  }

  function sanitizeLocalDmsAndDirectory() {
    try {
      const dir = JSON.parse(localStorage.getItem(VS_DIR_KEY) || "[]") || [];
      if (dir.length) {
        const map = new Map();
        dir.forEach(u => {
          if (!u || !u.name) return;
          const al = HANDLE_ALIASES[String(u.username || "").toLowerCase()];
          if (al) u.username = al;
          if (!isHealthyAvatarUrl(u.avatar)) u.avatar = makeInitialsAvatarSvg(u.name);
          const k = u.uid || u.username;
          if (!map.has(k) && !Array.from(map.values()).some(x => x.username === u.username)) map.set(k, u);
        });
        const cleanDir = Array.from(map.values());
        window._vsRemoteDirectory = cleanDir;
        localStorage.setItem(VS_DIR_KEY, JSON.stringify(cleanDir));
      }
    } catch (e) {}

    try {
      const dms = JSON.parse(localStorage.getItem(DM_STORE_KEY) || "null") || [];
      if (!dms.length) return;
      const chunkGroups = {};
      const nonChunks = [];
      let changed = false;

      dms.forEach(m => {
        if (!m) return;
        const fh = HANDLE_ALIASES[String(m.fromHandle || "").toLowerCase()];
        const th = HANDLE_ALIASES[String(m.toHandle || "").toLowerCase()];
        if (fh) { m.fromHandle = fh; changed = true; }
        if (th) { m.toHandle = th; changed = true; }
        if (m.fromAvatar && !isHealthyAvatarUrl(m.fromAvatar)) { m.fromAvatar = ""; changed = true; }
        const s = String(m.createdAt || "");
        if (s && !/^\d{4}-\d{2}-\d{2}/.test(s)) {
          const d = new Date(s);
          if (!isNaN(d.getTime())) { m.createdAt = new Date(d.getTime() + 19800000).toISOString().slice(0, 19).replace("T", " "); changed = true; }
        }
        const cm = String(m.text || "").trim().match(CHUNK_RE);
        if (cm) {
          let meta = null; try { meta = JSON.parse(cm[1]); } catch (e) {}
          if (meta && meta.g && typeof meta.i === "number" && meta.n > 0) {
            if (!chunkGroups[meta.g]) chunkGroups[meta.g] = { sample: m, total: meta.n, parts: {} };
            chunkGroups[meta.g].parts[meta.i] = meta.d || "";
            changed = true;
            return;
          }
        }
        nonChunks.push(m);
      });

      Object.keys(chunkGroups).forEach(gid => {
        const grp = chunkGroups[gid];
        if (Object.keys(grp.parts).length === grp.total) {
          let full = "";
          for (let i = 0; i < grp.total; i++) full += (grp.parts[i] || "");
          if (!nonChunks.some(x => x.id === gid)) nonChunks.push(Object.assign({}, grp.sample, { id: gid, text: full }));
        }
      });

      if (changed) localStorage.setItem(DM_STORE_KEY, JSON.stringify(nonChunks.slice(-260)));
    } catch (e) {}
  }

  async function pullCloudSupabaseConfigAndProfile() {
    if (!navigator.onLine || !window.fpVadSambad?.postGas) return;
    try {
      const ep = "https://script.google.com/macros/s/AKfycbwow0ofQubZ8WcclrPQUsCYLrHNhI2CVcRotowI1CDPG3E9Sp4KhRUdh24V85DdSOIT/exec";
      const ping = await fetch(ep + "?_v=" + Date.now(), { method: "GET", credentials: "omit", cache: "no-store" }).then(r => r.json()).catch(() => null);
      if (ping && ping.version) {
        const m = String(ping.version).match(/v(\d+)/i);
        if (m) serverMajorVer = Number(m[1]) || 0;
      }
    } catch (e) {}

    try {
      const cfgRes = await window.fpVadSambad.postGas({ action: "media_config_get" }, 8000);
      if (cfgRes && cfgRes.ok && cfgRes.supabaseConfig) saveSbConfigLocal(cfgRes.supabaseConfig);
    } catch (e) {}

    const me = getMe();
    if (!me) return;
    if (!isHealthyAvatarUrl(me.avatar)) {
      me.avatar = makeInitialsAvatarSvg(me.name);
      try { localStorage.setItem(VS_PROFILE_KEY, JSON.stringify(me)); } catch (e) {}
    }
    try {
      const pr = await window.fpVadSambad.postGas({ action: "vs_profile_get", uid: me.uid, handle: me.username }, 9000);
      if (pr && pr.ok && pr.profile && window.fpVadSambad.adoptProfileSession) {
        const rp = pr.profile;
        window.fpVadSambad.adoptProfileSession(Object.assign({}, me, rp, {
          avatar: isHealthyAvatarUrl(rp.avatar) ? rp.avatar : me.avatar
        }));
      }
    } catch (e) {}
  }

  function runV42Sync() {
    if (v42Busy) return;
    v42Busy = true;
    try {
      wireHighQualityDpAndPostUploads();
      enhanceOptionChosenFeedStrip();
      upgradeMobileInboxAndQuickDrawer();
    } finally {
      Promise.resolve().then(() => { v42Busy = false; });
    }
  }

  function bootV42() {
    installMediaAndChunkTransportHook();
    sanitizeLocalDmsAndDirectory();
    wireBackAndDoubleTapNavigation();
    runV42Sync();
    setTimeout(pullCloudSupabaseConfigAndProfile, 480);

    document.addEventListener("click", e => {
      if (attachMenuOpen && !e.target.closest("#phV42AttachPop") && !e.target.closest("#phV42PlusBtn")) {
        attachMenuOpen = false;
        document.getElementById("phV42AttachPop")?.classList.remove("open");
        document.getElementById("phV42PlusBtn")?.classList.remove("on");
      }
    });

    if (typeof MutationObserver !== "undefined") {
      let v42Raf = 0;
      new MutationObserver(muts => {
        if (v42Raf) return;
        if (muts.every(m => m.target && m.target.closest && m.target.closest("#phMessagesStream"))) return;
        v42Raf = requestAnimationFrame(() => { v42Raf = 0; runV42Sync(); });
      }).observe(document.body, { childList: true, subtree: true });
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => setTimeout(bootV42, 145));
  else setTimeout(bootV42, 145);
})();

/* =======================================================================
   FASAL PANNA v44.0 — PHASE 2 GEO-TARGETED REGIONAL ALERT BROADCASTER &
   PHASE 3 NATIVE SPONSORED CAMPAIGN RENDERER (FEED + MANDI + ROI TRACKING)
   ======================================================================= */
(function initFasalPannaV44AlertsAndSponsorsEngine() {
  const DISMISSED_ALERTS_KEY = "fp_dismissed_alerts_v44";
  const SEEN_NOTIF_ALERTS_KEY = "fp_bell_alerts_v44";
  const IMP_SESSION_KEY = "fp_spn_imps_v44";
  const VIEW_ALERT_SESSION_KEY = "fp_alrt_views_v44";
  const GROWTH_CACHE_LOCAL_KEY = "fp_growth_bundle_v44";

  let liveAlerts = [];
  let liveSponsors = [];
  let dismissedAlerts = {};
  let bellPushedAlerts = {};
  let trackedSponsorImps = {};
  let trackedAlertViews = {};
  let renderLock = false;

  try { dismissedAlerts = JSON.parse(localStorage.getItem(DISMISSED_ALERTS_KEY) || "{}") || {}; } catch (e) {}
  try { bellPushedAlerts = JSON.parse(localStorage.getItem(SEEN_NOTIF_ALERTS_KEY) || "{}") || {}; } catch (e) {}
  try { trackedSponsorImps = JSON.parse(sessionStorage.getItem(IMP_SESSION_KEY) || "{}") || {}; } catch (e) {}
  try { trackedAlertViews = JSON.parse(sessionStorage.getItem(VIEW_ALERT_SESSION_KEY) || "{}") || {}; } catch (e) {}
  try {
    const cached = JSON.parse(localStorage.getItem(GROWTH_CACHE_LOCAL_KEY) || "null");
    if (cached) {
      if (Array.isArray(cached.regionalAlerts)) liveAlerts = cached.regionalAlerts;
      if (Array.isArray(cached.sponsors)) liveSponsors = cached.sponsors;
    }
  } catch (e) {}

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function isHi() {
    return (typeof lang !== "undefined" && lang === "hi");
  }

  function getActiveUserGeoAndCrop() {
    const st = (typeof stateCode !== "undefined" && stateCode) ? String(stateCode).toUpperCase() : "RJ";
    const dist = String(document.getElementById("dist")?.value || "Jaipur").trim();
    const cId = (typeof cropId !== "undefined" && cropId) ? String(cropId).toLowerCase() : "";
    const me = (window.fpVadSambad && window.fpVadSambad.getProfile) ? window.fpVadSambad.getProfile() : null;
    const myCrops = String((me && me.crops) || "").toLowerCase();
    return { state: st, district: dist, distLow: dist.toLowerCase(), cropId: cId, myCrops: myCrops };
  }

  function matchesTargetList(rawTarget, candidateLow) {
    const t = String(rawTarget || "ALL").trim().toLowerCase();
    if (!t || t === "all") return true;
    if (!candidateLow) return false;
    const parts = t.split(/[,;|]+/).map(x => x.trim()).filter(Boolean);
    return parts.some(p => p === "all" || p === candidateLow || candidateLow.includes(p) || p.includes(candidateLow));
  }

  function postGrowthMetricQuiet(payload) {
    if (!navigator.onLine) return;
    if (window.fpVadSambad && typeof window.fpVadSambad.postGas === "function") {
      window.fpVadSambad.postGas(payload, 9000);
      return;
    }
    const ep = (typeof APP_CONFIG !== "undefined" && APP_CONFIG.analyticsEndpoint) || "";
    if (!ep) return;
    fetch(ep, {
      method: "POST",
      credentials: "omit",
      cache: "no-store",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload),
      redirect: "follow"
    }).catch(() => {});
  }

  /* ---------------- 1. Receive Bundle From vs_feed OR Direct growth_bundle Fetch ---------------- */
  window.onGrowthAndMonetizationBundle = function(data) {
    if (!data || typeof data !== "object") return;
    let touched = false;
    if (data.supabaseConfig && window.fpSupabaseMedia && window.fpSupabaseMedia.syncRemoteConfig) {
      window.fpSupabaseMedia.syncRemoteConfig(data.supabaseConfig);
    }
    if (Array.isArray(data.regionalAlerts)) {
      liveAlerts = data.regionalAlerts;
      touched = true;
    }
    if (Array.isArray(data.sponsors)) {
      liveSponsors = data.sponsors;
      touched = true;
    }
    if (touched) {
      try {
        localStorage.setItem(GROWTH_CACHE_LOCAL_KEY, JSON.stringify({
          regionalAlerts: liveAlerts,
          sponsors: liveSponsors,
          ts: Date.now()
        }));
      } catch (e) {}
      scheduleGrowthSurfacesRender();
    }
  };

  async function pullGrowthBundleOnBoot() {
    if (!navigator.onLine) return;
    const ep = (typeof APP_CONFIG !== "undefined" && APP_CONFIG.analyticsEndpoint) || "";
    if (!ep || !ep.startsWith("https://script.google.com/")) return;
    try {
      const sep = ep.includes("?") ? "&" : "?";
      const res = await fetch(`${ep}${sep}action=growth_bundle&_q=${Math.floor(Date.now() / 45000)}`, {
        method: "GET", credentials: "omit", cache: "no-store", redirect: "follow"
      });
      if (res && res.ok) {
        const j = await res.json();
        if (j && j.ok) window.onGrowthAndMonetizationBundle(j);
      }
    } catch (e) {}
  }

  /* ---------------- 2. Phase 2B: Geo-Targeted Regional Alert Banner ---------------- */
  function executeAlertCtaTarget(ctaTarget) {
    const t = String(ctaTarget || "").trim();
    if (!t) return;
    if (t.startsWith("crop:")) {
      const cid = t.slice(5).trim();
      if (typeof selectCrop === "function") selectCrop(cid);
    } else if (t.startsWith("sheet:")) {
      const sid = t.slice(6).trim();
      if (typeof openSheet === "function") openSheet(sid);
    } else if (t === "tab:news") {
      if (typeof window.fpSwitchVertical === "function") window.fpSwitchVertical("news");
      else if (typeof switchTab === "function") switchTab("news");
    } else if (t === "tab:vad") {
      if (typeof window.fpSwitchVertical === "function") window.fpSwitchVertical("vad");
      else if (window.fpVadSambad) window.fpVadSambad.open();
    } else if (/^https?:\/\//i.test(t)) {
      window.open(t, "_blank", "noopener");
    }
  }

  function renderGeoTargetedAlertBanner() {
    const chrome = document.querySelector(".app .chrome-v11");
    if (!chrome) return;

    const ctx = getActiveUserGeoAndCrop();
    const matched = liveAlerts.find(a => {
      if (!a || !a.id || a.expired || a.active === false) return false;
      if (dismissedAlerts[a.id]) return false;
      if (a.targetState && a.targetState !== "ALL" && a.targetState.toUpperCase() !== ctx.state) return false;
      if (!matchesTargetList(a.targetDistricts, ctx.distLow)) return false;
      if (a.targetCrop && a.targetCrop !== "all" && a.targetCrop !== "ALL") {
        const tc = a.targetCrop.toLowerCase();
        if (ctx.cropId !== tc && !ctx.myCrops.includes(tc)) {
          /* Still show critical district weather/frost alerts to everyone in that district! */
          if (a.severity !== "critical") return false;
        }
      }
      return true;
    });

    let bar = document.getElementById("fpRegionalAlertBar");
    if (!matched) {
      if (bar) bar.style.display = "none";
      return;
    }

    if (!bar) {
      bar = document.createElement("div");
      bar.id = "fpRegionalAlertBar";
      chrome.insertAdjacentElement("afterend", bar);
    }

    const hi = isHi();
    const title = hi ? (matched.titleHi || matched.titleEn) : (matched.titleEn || matched.titleHi);
    const msg   = hi ? (matched.msgHi || matched.msgEn) : (matched.msgEn || matched.msgHi);
    const sev   = matched.severity || "warning";
    const sig   = `${matched.id}|${hi}|${title}|${msg}`;

    bar.style.display = "flex";
    if (bar.getAttribute("data-sig") !== sig) {
      bar.setAttribute("data-sig", sig);
      bar.className = `fp-reg-alert-bar ${sev}`;
      bar.innerHTML = `
        <div class="fp-rab-main" id="fpRabActionZone">
          <div class="fp-rab-title">${esc(title)}</div>
          ${msg ? `<div class="fp-rab-sub">${esc(msg)}</div>` : ""}
        </div>
        <div class="fp-rab-right">
          ${matched.ctaLabel ? `<button type="button" class="fp-rab-cta" id="fpRabCtaBtn">${esc(matched.ctaLabel)}</button>` : ""}
          <button type="button" class="fp-rab-close" id="fpRabCloseBtn" aria-label="Dismiss">✕</button>
        </div>
      `;

      const onEngageClick = () => {
        postGrowthMetricQuiet({ action: "alert_engage", id: matched.id, kind: "click" });
        executeAlertCtaTarget(matched.ctaTarget);
      };
      document.getElementById("fpRabCtaBtn")?.addEventListener("click", e => { e.stopPropagation(); onEngageClick(); });
      document.getElementById("fpRabActionZone")?.addEventListener("click", onEngageClick);
      document.getElementById("fpRabCloseBtn")?.addEventListener("click", e => {
        e.stopPropagation();
        dismissedAlerts[matched.id] = 1;
        try { localStorage.setItem(DISMISSED_ALERTS_KEY, JSON.stringify(dismissedAlerts)); } catch (err) {}
        bar.style.display = "none";
      });
    }

    if (!trackedAlertViews[matched.id]) {
      trackedAlertViews[matched.id] = 1;
      try { sessionStorage.setItem(VIEW_ALERT_SESSION_KEY, JSON.stringify(trackedAlertViews)); } catch (e) {}
      postGrowthMetricQuiet({ action: "alert_engage", id: matched.id, kind: "view" });
    }
  }

  /* ---------------- 3. Phase 3: Native Sponsored Campaign Cards (Feed + Mandi Sheet) ---------------- */
  function buildSponsorHref(sp, ctx, hi) {
    const raw = String(sp.ctaValue || "").trim();
    if (sp.ctaType === "call") {
      const ph = raw.replace(/\D+/g, "").slice(-10);
      return `tel:+91${ph}`;
    }
    if (sp.ctaType === "url" || /^https?:\/\//i.test(raw)) {
      return raw.startsWith("http") ? raw : ("https://" + raw);
    }
    const ph = raw.replace(/\D+/g, "").slice(-10);
    const greet = hi
      ? `नमस्ते ${sp.sponsorName}, मैंने फ़सल पन्ना (Fasal Panna) पर आपका ऑफ़र ("${sp.headlineHi || sp.headlineEn}") देखा (${ctx.district})। कृपया जानकारी साझा करें।`
      : `Namaste ${sp.sponsorName}, saw your featured card on Fasal Panna ("${sp.headlineEn || sp.headlineHi}") from ${ctx.district}. Please share details.`;
    return `https://wa.me/91${ph}?text=${encodeURIComponent(greet)}`;
  }

  function recordSponsorImpressionOnce(sp) {
    if (!sp || !sp.id || trackedSponsorImps[sp.id]) return;
    trackedSponsorImps[sp.id] = 1;
    try { sessionStorage.setItem(IMP_SESSION_KEY, JSON.stringify(trackedSponsorImps)); } catch (e) {}
    postGrowthMetricQuiet({ action: "sponsor_engage", id: sp.id, kind: "impression" });
  }

  function recordSponsorClick(sp, ctx) {
    if (!sp || !sp.id) return;
    postGrowthMetricQuiet({ action: "sponsor_engage", id: sp.id, kind: "click" });
    if (window.fpAnalytics && typeof window.fpAnalytics.track === "function") {
      window.fpAnalytics.track("sponsor_click", { crop: ctx.cropId, card: sp.sponsorName + " (" + sp.id + ")" });
    }
  }

  function pickMatchingSponsors(placementKind, ctx) {
    return liveSponsors.filter(s => {
      if (!s || !s.id || s.status !== "ACTIVE" || s.ended || s.capReached) return false;
      const pl = String(s.placement || "all").toLowerCase();
      if (pl !== "all" && pl !== placementKind) return false;
      if (s.targetState && s.targetState !== "ALL" && s.targetState.toUpperCase() !== ctx.state) return false;
      if (!matchesTargetList(s.targetDistricts, ctx.distLow)) return false;
      if (s.targetCrops && s.targetCrops !== "all" && s.targetCrops !== "ALL") {
        if (!matchesTargetList(s.targetCrops, ctx.cropId) && !matchesTargetList(s.targetCrops, ctx.myCrops)) {
          /* In Community Feed ("all" crops view), still show district-matched sponsors! */
          if (placementKind === "crop") return false;
        }
      }
      return true;
    });
  }

  function renderNativeSponsorSurfaces() {
    const hi = isHi();
    const ctx = getActiveUserGeoAndCrop();

    /* A. Community Feed Native Sponsor Card (Slotted cleanly after Post #2) */
    const feedCol = document.querySelector("#vadSambadStage .vs-feed-col");
    if (feedCol) {
      const feedHits = pickMatchingSponsors("feed", ctx);
      const sp = feedHits[0] || null;
      let existingCard = document.getElementById("fpFeedSponsorCardV44");

      if (!sp) {
        if (existingCard) existingCard.remove();
      } else {
        const head = hi ? (sp.headlineHi || sp.headlineEn) : (sp.headlineEn || sp.headlineHi);
        const body = hi ? (sp.bodyHi || sp.bodyEn) : (sp.bodyEn || sp.bodyHi);
        const ctaLbl = hi ? (sp.ctaLabelHi || sp.ctaLabelEn) : (sp.ctaLabelEn || sp.ctaLabelHi);
        const href = buildSponsorHref(sp, ctx, hi);
        const sig = `${sp.id}|${hi}|${ctx.district}|${head}`;

        if (!existingCard) {
          existingCard = document.createElement("article");
          existingCard.id = "fpFeedSponsorCardV44";
          existingCard.className = "vs-card clean-card vs-sponsor-card-v44";
          const postCards = feedCol.querySelectorAll(".vs-card[data-post-id]");
          const anchor = postCards[1] || postCards[0] || null;
          if (anchor && anchor.nextSibling) feedCol.insertBefore(existingCard, anchor.nextSibling);
          else feedCol.appendChild(existingCard);
        }

        if (existingCard.getAttribute("data-sig") !== sig) {
          existingCard.setAttribute("data-sig", sig);
          existingCard.innerHTML = `
            <div class="vspn-hdr">
              <span>✨ ${hi ? "प्रायोजित कृषि साझेदार" : "Featured Agri Partner"} • <b>${esc(sp.sponsorName)}</b></span>
              <span class="vspn-loc">📍 ${esc(sp.targetDistricts === "ALL" ? ctx.district : sp.targetDistricts.split(",")[0])}</span>
            </div>
            ${sp.bannerUrl ? `<img class="vspn-banner" src="${esc(sp.bannerUrl)}" alt="${esc(sp.sponsorName)}" loading="lazy">` : ""}
            <div class="vspn-body">
              <div class="vspn-title">${esc(head)}</div>
              ${body ? `<div class="vspn-desc">${esc(body)}</div>` : ""}
              <div class="vspn-foot">
                <span class="vspn-crops">🌱 ${esc(sp.targetCrops === "all" || sp.targetCrops === "ALL" ? (hi ? "सभी फ़सलें" : "All Crops") : sp.targetCrops)}</span>
                <a class="vspn-cta" href="${esc(href)}" ${sp.ctaType === "call" ? "" : 'target="_blank" rel="noopener"'} id="fpFeedSpnCta">${esc(ctaLbl)}</a>
              </div>
            </div>
          `;
          existingCard.querySelector("#fpFeedSpnCta")?.addEventListener("click", () => recordSponsorClick(sp, ctx));
        }
        recordSponsorImpressionOnce(sp);
      }
    }

    /* B. Mandi Bhav Sheet Featured Partner Strip */
    const mandiSheet = document.getElementById("mandiSheet");
    const mandiList  = document.getElementById("mandiBoardList");
    if (mandiSheet && mandiList && mandiSheet.classList.contains("open")) {
      const mandiHits = pickMatchingSponsors("mandi", ctx);
      const mSp = mandiHits[0] || null;
      let mBox = document.getElementById("fpMandiSponsorStripV44");

      if (!mSp) {
        if (mBox) mBox.remove();
      } else {
        const head = hi ? (mSp.headlineHi || mSp.headlineEn) : (mSp.headlineEn || mSp.headlineHi);
        const ctaLbl = hi ? (mSp.ctaLabelHi || mSp.ctaLabelEn) : (mSp.ctaLabelEn || mSp.ctaLabelHi);
        const href = buildSponsorHref(mSp, ctx, hi);
        if (!mBox) {
          mBox = document.createElement("div");
          mBox.id = "fpMandiSponsorStripV44";
          mBox.className = "fp-mandi-spn-strip";
          mandiList.insertAdjacentElement("beforebegin", mBox);
        }
        mBox.innerHTML = `
          <div style="min-width:0;flex:1">
            <div style="font-size:.63rem;font-weight:900;color:#92400e;text-transform:uppercase">✨ ${esc(mSp.sponsorName)} • ${hi ? "प्रायोजित" : "Featured Partner"}</div>
            <strong style="font-size:.78rem;color:#0f172a;display:block;line-height:1.3">${esc(head)}</strong>
          </div>
          <a class="vspn-cta" style="font-size:.71rem;padding:5px 11px" href="${esc(href)}" ${mSp.ctaType === "call" ? "" : 'target="_blank" rel="noopener"'} id="fpMandiSpnCta">${esc(ctaLbl)}</a>
        `;
        mBox.querySelector("#fpMandiSpnCta")?.addEventListener("click", () => recordSponsorClick(mSp, ctx));
        recordSponsorImpressionOnce(mSp);
      }
    }
  }

  function scheduleGrowthSurfacesRender() {
    if (renderLock) return;
    renderLock = true;
    requestAnimationFrame(() => {
      try {
        renderGeoTargetedAlertBanner();
        renderNativeSponsorSurfaces();
      } finally {
        renderLock = false;
      }
    });
  }

  function bootV44() {
    scheduleGrowthSurfacesRender();
    setTimeout(pullGrowthBundleOnBoot, 650);

    document.getElementById("dist")?.addEventListener("change", scheduleGrowthSurfacesRender);
    document.getElementById("stateSel")?.addEventListener("change", () => setTimeout(scheduleGrowthSurfacesRender, 200));

    if (typeof MutationObserver !== "undefined") {
      new MutationObserver(() => scheduleGrowthSurfacesRender()).observe(document.body, {
        childList: true, subtree: true, attributes: true, attributeFilter: ["class", "data-vertical"]
      });
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => setTimeout(bootV44, 180));
  else setTimeout(bootV44, 180);
})();

/* =======================================================================
   FASAL PANNA v45.0 — RELIABLE INCOMING MESSAGE RECEIVER, SUPABASE FILE
   UPLOAD LOCK, IN-APP PDF/DOCUMENT READER & TRUE BLOB DOWNLOADER
   ======================================================================= */
(function initFasalPannaV45InboxReceiverReaderAndDownloader() {
  const DM_STORE_KEY = "fp_vs_dms_v22";
  const IDB_NAME     = "fp_inbox_media_v40";
  const IDB_STORE    = "blobs";
  const MEDIA_RE     = /\[\[FP_MEDIA:(\{[\s\S]*?\})\]\]\s*([\s\S]*)$/;
  const CTL_RE       = /^\[\[FP_CTL:(\{[\s\S]*?\})\]\]$/;

  let activeUploadJob = null; // { promise, meta }
  let v45Busy         = false;

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function isHi() {
    return (typeof lang !== "undefined" && lang === "hi");
  }

  function cleanHandle(raw) {
    return String(raw || "")
      .replace(/^['@]+/, "")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9._]+/g, ".")
      .replace(/\.{2,}/g, ".")
      .replace(/^[._]+|[._]+$/g, "");
  }

  function fmtSize(bytes) {
    const b = Number(bytes || 0);
    if (!b) return "";
    if (b < 1024) return b + " B";
    if (b < 1048576) return Math.max(1, Math.round(b / 1024)) + " KB";
    return (b / 1048576).toFixed(2) + " MB";
  }

  function parseTsMs(str) {
    const s = String(str || "").trim();
    if (!s) return 0;
    const iso = /^\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}/.test(s) ? (s.replace(" ", "T") + "+05:30") : s;
    const t = Date.parse(iso);
    return isNaN(t) ? 0 : t;
  }

  function getMeClean() {
    const p = (window.fpVadSambad && window.fpVadSambad.getProfile) ? window.fpVadSambad.getProfile() : null;
    if (!p || !p.name) return null;
    const h = cleanHandle(p.username) || (window.fpVadSambad.normalizeHandle ? window.fpVadSambad.normalizeHandle("", p.name, p.uid) : "");
    return Object.assign({}, p, { username: h });
  }

  function isTrulyMine(msg, me) {
    if (!msg || !me) return false;
    const myH = cleanHandle(me.username);
    const fH  = cleanHandle(msg.fromHandle);
    const tH  = cleanHandle(msg.toHandle);
    if (myH && fH) {
      if (fH === myH && tH && tH !== myH) return true;
      if (fH !== myH && tH === myH) return false;
      return fH === myH;
    }
    return Boolean(me.uid && msg.fromUid === me.uid);
  }

  async function readIdbBlob(key) {
    if (!key || typeof indexedDB === "undefined") return null;
    try {
      const db = await new Promise((res, rej) => {
        const r = indexedDB.open(IDB_NAME, 1);
        r.onupgradeneeded = () => {
          if (!r.result.objectStoreNames.contains(IDB_STORE)) r.result.createObjectStore(IDB_STORE);
        };
        r.onsuccess = () => res(r.result);
        r.onerror = () => rej(r.error);
      });
      return await new Promise(res => {
        const tx = db.transaction(IDB_STORE, "readonly");
        const g = tx.objectStore(IDB_STORE).get(key);
        g.onsuccess = () => res(g.result || null);
        g.onerror = () => res(null);
      });
    } catch (e) {
      return null;
    }
  }

  async function writeIdbBlob(key, blob) {
    if (!key || !blob || typeof indexedDB === "undefined") return;
    try {
      const db = await new Promise((res, rej) => {
        const r = indexedDB.open(IDB_NAME, 1);
        r.onupgradeneeded = () => {
          if (!r.result.objectStoreNames.contains(IDB_STORE)) r.result.createObjectStore(IDB_STORE);
        };
        r.onsuccess = () => res(r.result);
        r.onerror = () => rej(r.error);
      });
      await new Promise(res => {
        const tx = db.transaction(IDB_STORE, "readwrite");
        tx.objectStore(IDB_STORE).put(blob, key);
        tx.oncomplete = () => res();
        tx.onerror = () => res();
      });
    } catch (e) {}
  }

  /* ---------------- 1. True Cross-Origin Blob Downloader & In-App Document Reader ---------------- */
  async function triggerTrueFileDownload(srcUrl, idbKey, fileName) {
    const cleanName = String(fileName || "FasalPanna_File").trim() || "download";
    try {
      let blob = idbKey ? await readIdbBlob(idbKey) : null;
      if (!blob && srcUrl) {
        if (typeof showToast === "function") showToast(isHi() ? "⬇ फ़ाइल डाउनलोड हो रही है..." : "⬇ Downloading file...");
        const res = await fetch(srcUrl, { credentials: "omit", mode: "cors" });
        if (!res.ok) throw new Error("HTTP " + res.status);
        blob = await res.blob();
      }
      if (blob) {
        const objUrl = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = objUrl;
        a.download = cleanName;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(objUrl), 15000);
        if (typeof showToast === "function") showToast(isHi() ? `✓ डाउनलोड पूरा: ${cleanName}` : `✓ Saved: ${cleanName}`);
        return;
      }
    } catch (e) {}
    if (srcUrl) {
      window.open(srcUrl, "_blank", "noopener");
    } else if (typeof showToast === "function") {
      showToast(isHi() ? "⚠️ इस पुराने संदेश में क्लाउड लिंक नहीं था — कृपया फ़ाइल एक बार दोबारा भेजें" : "⚠️ Pre-v45 file had no cloud URL — re-send once to sync permanently");
    }
  }

  function ensureDocReaderModal() {
    if (document.getElementById("fpDocReaderModal")) return;
    const wrap = document.createElement("div");
    wrap.style.display = "contents";
    wrap.innerHTML = `
      <div id="fpDocReaderModal" role="dialog" aria-label="Document & Media Reader">
        <header class="fpdr-hdr">
          <div class="fpdr-title" id="fpdrTitle">📄 Document Reader</div>
          <div class="fpdr-acts">
            <button type="button" class="fpdr-btn" id="fpdrExtBtn" style="display:none">↗ New Tab</button>
            <button type="button" class="fpdr-btn dl" id="fpdrDlBtn">⬇ Download</button>
            <button type="button" class="fpdr-btn" id="fpdrCloseBtn">✕</button>
          </div>
        </header>
        <div class="fpdr-stage" id="fpdrStage"></div>
      </div>
    `;
    document.body.appendChild(wrap);
    document.getElementById("fpdrCloseBtn")?.addEventListener("click", () => {
      document.getElementById("fpDocReaderModal")?.classList.remove("open");
      document.getElementById("fpdrStage").innerHTML = "";
    });
  }

  async function openInAppReader(meta, srcUrl) {
    ensureDocReaderModal();
    const modal = document.getElementById("fpDocReaderModal");
    const stage = document.getElementById("fpdrStage");
    const titleEl = document.getElementById("fpdrTitle");
    const dlBtn = document.getElementById("fpdrDlBtn");
    const extBtn = document.getElementById("fpdrExtBtn");

    const name = meta.name || "Attachment";
    const ext = (name.split(".").pop() || "").toLowerCase();
    const isPdf = ext === "pdf" || String(meta.mime || "").includes("pdf");
    const isTxt = ["txt", "csv", "json", "md"].includes(ext) || String(meta.mime || "").startsWith("text/");
    const isImg = meta.kind === "image" || String(meta.mime || "").startsWith("image/");

    titleEl.textContent = `${isPdf ? "📕" : (isImg ? "🖼️" : "📄")} ${name}${meta.size ? " (" + fmtSize(meta.size) + ")" : ""}`;
    stage.innerHTML = `<div style="margin:auto;color:#cbd5e1;font-size:.82rem;font-weight:750">⏳ Loading preview...</div>`;
    modal.classList.add("open");

    let localBlob = meta.id ? await readIdbBlob(meta.id) : null;
    let blobUrl = localBlob ? URL.createObjectURL(localBlob) : "";
    const effectiveUrl = blobUrl || srcUrl || "";

    dlBtn.onclick = () => triggerTrueFileDownload(srcUrl || effectiveUrl, meta.id, name);
    if (srcUrl && /^https?:\/\//i.test(srcUrl)) {
      extBtn.style.display = "inline-flex";
      extBtn.onclick = () => window.open(srcUrl, "_blank", "noopener");
    } else {
      extBtn.style.display = "none";
    }

    if (!effectiveUrl) {
      stage.innerHTML = `<div style="margin:auto;padding:24px;text-align:center;color:#e2e8f0;max-width:360px">
        <div style="font-size:2rem;margin-bottom:8px">📎</div>
        <strong>${esc(name)}</strong>
        <p style="font-size:.77rem;color:#94a3b8;margin-top:6px;line-height:1.45">${isHi()
          ? "यह पुरानी फ़ाइल v45 से पहले भेजी गई थी इसलिए इसका क्लाउड लिंक खाली था। अब नई भेजी गई हर PDF/फ़ाइल सीधे यहीं खुलेगी और डाउनलोड होगी।"
          : "This earlier attachment was sent before v45 without a cloud URL. Any newly sent PDF, photo, video, or file now opens and downloads across all devices."}</p>
      </div>`;
      return;
    }

    if (isImg) {
      stage.innerHTML = `<div class="fpdr-imgstage"><img src="${esc(effectiveUrl)}" alt="${esc(name)}"></div>`;
      return;
    }

    if (isTxt) {
      try {
        const txt = localBlob ? await localBlob.text() : await fetch(effectiveUrl).then(r => r.text());
        stage.innerHTML = `<div class="fpdr-text">${esc(txt.slice(0, 120000))}</div>`;
        return;
      } catch (e) {}
    }

    if (isPdf) {
      const isAndroidMob = /Android/i.test(navigator.userAgent || "");
      if (!blobUrl && /^https?:\/\//i.test(srcUrl) && !isAndroidMob) {
        try {
          const b = await fetch(srcUrl, { credentials: "omit", mode: "cors" }).then(r => r.blob());
          blobUrl = URL.createObjectURL(new Blob([b], { type: "application/pdf" }));
        } catch (e) {}
      }
      const pdfViewUrl = (!isAndroidMob && (blobUrl || srcUrl))
        ? (blobUrl || srcUrl)
        : (/^https?:\/\//i.test(srcUrl)
            ? `https://docs.google.com/gview?embedded=1&url=${encodeURIComponent(srcUrl)}`
            : effectiveUrl);
      stage.innerHTML = `<iframe class="fpdr-frame" src="${esc(pdfViewUrl)}" allow="fullscreen"></iframe>`;
      return;
    }

    if (/^https?:\/\//i.test(srcUrl) && ["doc", "docx", "xls", "xlsx", "ppt", "pptx"].includes(ext)) {
      const officeViewer = `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(srcUrl)}`;
      stage.innerHTML = `<iframe class="fpdr-frame" src="${esc(officeViewer)}"></iframe>`;
      return;
    }

    stage.innerHTML = `<iframe class="fpdr-frame" src="${esc(effectiveUrl)}"></iframe>`;
  }

  /* ---------------- 2. Capture-First Attachment Uploader (Guarantees Supabase URL Before Send!) ---------------- */
  function interceptFileInputsBeforeV40() {
    if (document._v45CaptureInstalled) return;
    document._v45CaptureInstalled = true;

    document.addEventListener("change", async e => {
      const inp = e.target;
      if (!inp || !["phInpPhoto", "phInpVideo", "phInpFile"].includes(inp.id)) return;
      const f = inp.files && inp.files[0];
      if (!f) return;

      e.stopImmediatePropagation();
      inp.value = "";

      const isImg = inp.id === "phInpPhoto" || String(f.type || "").startsWith("image/");
      const isVid = inp.id === "phInpVideo" || String(f.type || "").startsWith("video/");
      const kind  = isImg ? "image" : (isVid ? "video" : "file");
      const maxMB = isVid ? 48 : 25;

      if (f.size > maxMB * 1048576) {
        if (typeof showToast === "function") showToast(`⚠️ Max ${maxMB} MB supported`);
        return;
      }

      const idKey = "v45m_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      await writeIdbBlob(idKey, f);
      const localPreviewUrl = URL.createObjectURL(f);

      const tray = document.getElementById("phStagedTrayV40");
      const ext  = ((f.name || "FILE").split(".").pop() || "FILE").toUpperCase().slice(0, 4);
      if (tray) {
        tray.classList.add("show");
        tray.innerHTML = `
          <div class="fp-ph-st-left">
            ${isImg
              ? `<img class="fp-ph-st-thumb" src="${esc(localPreviewUrl)}" alt="">`
              : `<span class="fp-ph-st-ficon">${isVid ? "🎬" : esc(ext)}</span>`}
            <div class="fp-ph-st-meta" style="min-width:0;flex:1">
              <strong>${esc(f.name)}</strong>
              <small id="v45StagedStatus">☁️ Uploading ${fmtSize(f.size)}...</small>
            </div>
          </div>
          <button type="button" class="fp-ph-st-rm" id="v45ClearStagedBtn" title="Remove">✕</button>
        `;
        document.getElementById("v45ClearStagedBtn")?.addEventListener("click", () => {
          activeUploadJob = null;
          tray.classList.remove("show");
          tray.innerHTML = "";
        });
      }

      const meta = {
        id: idKey,
        kind: kind,
        name: String(f.name || (kind + "." + ext.toLowerCase())).slice(0, 96),
        mime: f.type || (ext === "PDF" ? "application/pdf" : "application/octet-stream"),
        size: f.size,
        dur: 0,
        fullVid: isVid,
        src: ""
      };

      const uploadPromise = (async () => {
        const stEl = () => document.getElementById("v45StagedStatus");
        if (window.fpSupabaseMedia && window.fpSupabaseMedia.isReady && window.fpSupabaseMedia.isReady()) {
          try {
            const up = await window.fpSupabaseMedia.uploadBlob(f, "chat", meta.name, pct => {
              const el = stEl();
              if (el) el.textContent = `☁️ Uploading to Cloud ${pct}%...`;
            });
            if (up && up.url) {
              meta.src = up.url;
              const el = stEl();
              if (el) el.textContent = `🟢 Ready (${fmtSize(f.size)}) — Readable & downloadable on all devices`;
              return meta;
            }
          } catch (err) {}
        }
        if (f.size <= 30000) {
          meta.src = await new Promise(res => {
            const r = new FileReader();
            r.onload = () => res(String(r.result || ""));
            r.onerror = () => res("");
            r.readAsDataURL(f);
          });
        } else if (isImg) {
          /* Automatic compact JPEG fallback if Supabase Storage bucket isn't created yet */
          meta.src = await new Promise(res => {
            const u = URL.createObjectURL(f);
            const im = new Image();
            im.onload = () => {
              URL.revokeObjectURL(u);
              let maxSide = 720, q = 0.74, out = "";
              const cv = document.createElement("canvas");
              for (let k = 0; k < 6; k++) {
                const sc = Math.min(1, maxSide / Math.max(1, im.naturalWidth, im.naturalHeight));
                cv.width = Math.max(1, Math.round(im.naturalWidth * sc));
                cv.height = Math.max(1, Math.round(im.naturalHeight * sc));
                cv.getContext("2d").drawImage(im, 0, 0, cv.width, cv.height);
                out = cv.toDataURL("image/jpeg", q);
                if (out.length <= 31000) break;
                maxSide = Math.round(maxSide * 0.78);
                q = Math.max(0.4, q - 0.08);
              }
              res(out);
            };
            im.onerror = () => { URL.revokeObjectURL(u); res(""); };
            im.src = u;
          });
        }
        const el = stEl();
        if (el) el.textContent = meta.src ? `🟢 Ready (${fmtSize(f.size)})` : `⚠️ Run 1-Time Supabase Bucket SQL for >30KB cross-device files (saved locally)`;
        return meta;
      })();

      activeUploadJob = { promise: uploadPromise, meta: meta };
      document.getElementById("phMsgInput")?.focus();
    }, true);

    document.addEventListener("submit", async e => {
      const form = e.target;
      if (!form || form.id !== "phComposerForm" || !activeUploadJob) return;
      e.preventDefault();
      e.stopImmediatePropagation();

      const job = activeUploadJob;
      const sendBtn = form.querySelector(".fp-ph-sendbtn");
      const inp = document.getElementById("phMsgInput");
      const origBtnTxt = sendBtn ? sendBtn.textContent : "Send ➤";

      if (sendBtn) {
        sendBtn.disabled = true;
        sendBtn.textContent = "⏳...";
      }

      const finalMeta = await job.promise;
      activeUploadJob = null;

      if (sendBtn) {
        sendBtn.disabled = false;
        sendBtn.textContent = origBtnTxt;
      }

      const tray = document.getElementById("phStagedTrayV40");
      if (tray) { tray.classList.remove("show"); tray.innerHTML = ""; }

      const caption = (inp?.value || "").trim();
      if (inp) inp.value = "";

      const activePeer = (window._fpPeerHubApi && window._fpPeerHubApi.getActivePeer)
        ? window._fpPeerHubApi.getActivePeer()
        : null;
      const peerH = cleanHandle(activePeer?.username)
        || cleanHandle(document.querySelector("#phLeftListHost .fp-ph-row.active")?.getAttribute("data-ph-open-h"))
        || cleanHandle((document.querySelector(".fp-ph-rpsub")?.textContent || "").split("•")[0]);
      const peerN = activePeer?.name || document.querySelector(".fp-ph-rpname span")?.textContent?.trim() || peerH;

      if (peerH && typeof window.fpSendDirectPayloadToPeer === "function") {
        window.fpSendDirectPayloadToPeer(
          { uid: activePeer?.uid || "", username: peerH, name: peerN },
          `[[FP_MEDIA:${JSON.stringify(finalMeta)}]]` + (caption ? `\n${caption}` : "")
        );
      }
    }, true);
  }

  /* ---------------- 3. Fast 4-Second Receiver Poller & Readable Bubble Hydrator ---------------- */
  async function pollIncomingMessagesFast() {
    if (!navigator.onLine || !window._fpPeerHubApi) return;
    const me = getMeClean();
    if (!me) return;

    const ep = (typeof APP_CONFIG !== "undefined" && APP_CONFIG.analyticsEndpoint) || "";
    if (!ep || !ep.startsWith("https://script.google.com/")) return;

    try {
      const sep = ep.includes("?") ? "&" : "?";
      const url = `${ep}${sep}action=vs_dm_list&uid=${encodeURIComponent(me.uid || "")}&handle=${encodeURIComponent(me.username || "")}&_t=${Date.now()}`;
      const res = await fetch(url, { method: "GET", credentials: "omit", cache: "no-store", redirect: "follow" });
      if (!res.ok) return;
      const data = await res.json();
      if (!data || !data.ok || !Array.isArray(data.messages)) return;

      const hubDms = window._fpPeerHubApi.getDms();
      const delSet = new Set(Array.isArray(data.deletedIds) ? data.deletedIds : []);
      const byId = new Map();
      hubDms.forEach(m => { if (m && m.id) byId.set(m.id, m); });

      let hasNewOrChanged = false;
      data.messages.forEach(rm => {
        if (!rm || !rm.id || delSet.has(rm.id)) return;
        rm.fromHandle = cleanHandle(rm.fromHandle);
        rm.toHandle   = cleanHandle(rm.toHandle);
        if (CTL_RE.test(String(rm.text || "").trim())) {
          try {
            const ctl = JSON.parse(String(rm.text).trim().match(CTL_RE)[1]);
            if (ctl && ctl.op === "seen") {
              const seenMs = parseTsMs(ctl.ts || rm.createdAt);
              hubDms.forEach(orig => {
                if (!orig || orig.seenAt) return;
                if (cleanHandle(orig.fromHandle) === rm.toHandle && cleanHandle(orig.toHandle) === rm.fromHandle) {
                  const origMs = parseTsMs(orig.createdAt);
                  if (!seenMs || !origMs || origMs <= seenMs + 5000) {
                    orig.seenAt = ctl.ts || rm.createdAt;
                    hasNewOrChanged = true;
                  }
                }
              });
            }
          } catch (e) {}
          return;
        }

        const cur = byId.get(rm.id);
        if (!cur) {
          hubDms.push(rm);
          byId.set(rm.id, rm);
          hasNewOrChanged = true;
        } else {
          if (rm.seenAt && cur.seenAt !== rm.seenAt) {
            const sMs = parseTsMs(rm.seenAt), cMs = parseTsMs(cur.createdAt);
            if (!sMs || !cMs || cMs <= sMs + 5000) {
              cur.seenAt = rm.seenAt;
              hasNewOrChanged = true;
            }
          }
          if (rm.editedAt && cur.editedAt !== rm.editedAt) {
            cur.text = rm.text;
            cur.editedAt = rm.editedAt;
            hasNewOrChanged = true;
          }
        }
      });

      if (hasNewOrChanged) {
        const inp = document.getElementById("phMsgInput");
        const isTyping = Boolean(inp && document.activeElement === inp && inp.value.trim().length > 0);
        if (!isTyping && window._fpPeerHubApi.refreshUI) {
          const savedVal = inp ? inp.value : "";
          window._fpPeerHubApi.refreshUI();
          setTimeout(() => {
            const inp2 = document.getElementById("phMsgInput");
            if (inp2 && savedVal && !inp2.value) inp2.value = savedVal;
            upgradeRenderedBubblesV45();
          }, 50);
        } else {
          try { localStorage.setItem(DM_STORE_KEY, JSON.stringify(hubDms.slice(-260))); } catch (e) {}
        }
      }
    } catch (e) {}
  }

  function upgradeRenderedBubblesV45() {
    const modal = document.getElementById("fpPeerHubModal");
    if (!modal || !modal.classList.contains("open") || !window._fpPeerHubApi) return;

    const me = getMeClean();
    const activePeer = window._fpPeerHubApi.getActivePeer();
    const dms = window._fpPeerHubApi.getDms() || [];
    const byId = {};
    dms.forEach(m => { if (m && m.id) byId[m.id] = m; });
    const hi = isHi();

    modal.querySelectorAll("#phMessagesStream .fp-ph-bubble[data-dm-id]").forEach(bub => {
      const mid = bub.getAttribute("data-dm-id");
      const msg = byId[mid];
      if (!msg) return;

      const row = bub.closest(".fp-ph-msgrow");
      const mine = isTrulyMine(msg, me);

      if (row) {
        row.classList.toggle("mine", mine);
        row.classList.toggle("theirs", !mine);
      }
      bub.classList.toggle("mine", mine);
      bub.classList.toggle("theirs", !mine);

      if (!mine) {
        /* Hide sender-only edit/delete buttons if an incoming bubble was previously misclassified */
        bub.querySelector(".fp-dm-actbar")?.remove();
        if (!bub.querySelector(".fp-v45-sender-lbl")) {
          const sName = msg.fromName || activePeer?.name || ("@" + (msg.fromHandle || "peer"));
          bub.insertAdjacentHTML("afterbegin", `<span class="fp-v45-sender-lbl">${esc(sName)}</span>`);
        }
      }

      if (mine && msg.seenAt) {
        const mMs = parseTsMs(msg.createdAt), sMs = parseTsMs(msg.seenAt);
        if (mMs && sMs && mMs > sMs + 5000) {
          msg.seenAt = "";
          const rcptEl = bub.querySelector(".fp-dm-rcpt-seen");
          if (rcptEl) rcptEl.outerHTML = `<span>• ✓ ${hi ? "भेजा गया" : "Sent"}</span>`;
        }
      }

      const rawMatch = String(msg.text || "").match(MEDIA_RE);
      if (!rawMatch || bub.getAttribute("data-v45-media") === "1") return;
      bub.setAttribute("data-v45-media", "1");

      let meta = {};
      try { meta = JSON.parse(rawMatch[1]); } catch (e) {}
      const caption = String(rawMatch[2] || "").trim();

      const contentDiv = Array.from(bub.children).find(el => !el.classList.contains("fp-v45-sender-lbl") && !el.classList.contains("fp-v47-reply-quote") && !el.classList.contains("fp-v47-react-strip") && !el.classList.contains("fp-v47-react-picker") && !el.classList.contains("fp-ph-bmeta"));
      if (!contentDiv) return;

      (async () => {
        const idbBlob = meta.id ? await readIdbBlob(meta.id) : null;
        const idbUrl  = idbBlob ? URL.createObjectURL(idbBlob) : "";
        const bestUrl = idbUrl || meta.src || "";
        const ext = ((meta.name || "FILE").split(".").pop() || "FILE").toUpperCase().slice(0, 4);
        const isPdf = ext === "PDF" || String(meta.mime || "").includes("pdf");

        if (meta.kind === "image" && bestUrl) {
          contentDiv.innerHTML = `
            <div class="fp-v45-imgwrap">
              <img src="${esc(bestUrl)}" alt="${esc(meta.name || "Photo")}">
              <div class="fp-v45-imgbar">
                <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(meta.name || "Photo")}</span>
                <div style="display:flex;gap:5px;flex-shrink:0">
                  <button type="button" data-v45-read="1">🔍 ${hi ? "देखें" : "View"}</button>
                  <button type="button" data-v45-dl="1">⬇ ${hi ? "सेव" : "Save"}</button>
                </div>
              </div>
            </div>
            ${caption ? `<div style="margin-top:6px;white-space:pre-wrap">${esc(caption)}</div>` : ""}
          `;
        } else if (meta.kind === "video" && bestUrl) {
          contentDiv.innerHTML = `
            <div class="fp-v45-imgwrap">
              <video src="${esc(bestUrl)}" controls playsinline preload="metadata" style="width:100%;max-height:240px;display:block;background:#000"></video>
              <div class="fp-v45-imgbar">
                <span>🎬 ${esc(meta.name || "Video")}</span>
                <button type="button" data-v45-dl="1">⬇ ${hi ? "डाउनलोड" : "Download"}</button>
              </div>
            </div>
            ${caption ? `<div style="margin-top:6px;white-space:pre-wrap">${esc(caption)}</div>` : ""}
          `;
        } else {
          contentDiv.innerHTML = `
            <div class="fp-v45-filecard">
              <div class="fp-v45-ftop">
                <span class="fp-v45-fbadge ${isPdf ? "pdf" : ""}">${esc(ext)}</span>
                <div class="fp-v45-finfo">
                  <div class="fp-v45-fname" title="${esc(meta.name || "Document")}">${esc(meta.name || "Document")}</div>
                  <div class="fp-v45-fsub">${esc(fmtSize(meta.size))}${bestUrl ? ` • ☁️ ${hi ? "उपलब्ध" : "Ready"}` : ` • ⚠️ ${hi ? "पुराना लोकल रिकॉर्ड" : "Re-send once for cloud link"}`}</div>
                </div>
              </div>
              <div class="fp-v45-facts">
                <button type="button" class="fp-v45-fbtn" data-v45-read="1">📖 ${hi ? (isPdf ? "PDF पढ़ें" : "खोलें") : (isPdf ? "Read PDF" : "Open / Read")}</button>
                <button type="button" class="fp-v45-fbtn pri" data-v45-dl="1">⬇ ${hi ? "डाउनलोड" : "Download"}</button>
              </div>
            </div>
            ${caption ? `<div style="margin-top:6px;white-space:pre-wrap">${esc(caption)}</div>` : ""}
          `;
        }

        contentDiv.querySelector("img")?.addEventListener("click", () => openInAppReader(meta, meta.src || bestUrl));
        contentDiv.querySelector("[data-v45-read]")?.addEventListener("click", e => {
          e.stopPropagation();
          openInAppReader(meta, meta.src || bestUrl);
        });
        contentDiv.querySelector("[data-v45-dl]")?.addEventListener("click", e => {
          e.stopPropagation();
          triggerTrueFileDownload(meta.src || bestUrl, meta.id, meta.name || "download");
        });
      })();
    });
  }

  function runV45Sync() {
    if (v45Busy) return;
    v45Busy = true;
    try {
      upgradeRenderedBubblesV45();
    } finally {
      Promise.resolve().then(() => { v45Busy = false; });
    }
  }

  function bootV45() {
    interceptFileInputsBeforeV40();
    ensureDocReaderModal();
    runV45Sync();

    setInterval(() => {
      if (!navigator.onLine || document.visibilityState !== "visible") return;
      if (document.getElementById("fpPeerHubModal")?.classList.contains("open")) {
        /* When v47 Supabase Realtime WebSocket is live, slow Sheets fallback mirror to 16s */
        if (window._fpV47RealtimeConnected) {
          window._fpV45Tick = ((window._fpV45Tick || 0) + 1) % 4;
          if (window._fpV45Tick !== 0) return;
        }
        pollIncomingMessagesFast();
      }
    }, 4500);

    document.getElementById("phSyncNowBtn")?.addEventListener("click", () => pollIncomingMessagesFast());

    if (typeof MutationObserver !== "undefined") {
      let v45Raf = 0;
      const scheduleV45 = () => {
        if (v45Raf) return;
        v45Raf = requestAnimationFrame(() => { v45Raf = 0; runV45Sync(); });
      };
      const attachV45Scoped = () => {
        const phModal = document.getElementById("fpPeerHubModal");
        if (phModal && !phModal._v45ScopedObs) {
          phModal._v45ScopedObs = true;
          new MutationObserver(scheduleV45).observe(phModal, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
        }
      };
      attachV45Scoped();
      setTimeout(attachV45Scoped, 350);
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => setTimeout(bootV45, 35));
  else setTimeout(bootV45, 35);
})();

/* =======================================================================
   FASAL PANNA v46.0 — FULL UNCROPPED POST VISIBILITY, LIVE-POST-FIRST
   FEED PRIORITY & BROKEN MEDIA ZERO-COLLAPSE SELF-HEALER
   ======================================================================= */
(function initFasalPannaV46FeedVisibilityEngine() {
  const RATIO_KEY = "fp_vs_media_ratios_v37";
  let v46Busy = false;

  try {
    const map = JSON.parse(localStorage.getItem(RATIO_KEY) || "{}") || {};
    let dirty = false;
    Object.keys(map).forEach(k => {
      if (k.startsWith("vs_seed_")) { delete map[k]; dirty = true; }
    });
    if (dirty) localStorage.setItem(RATIO_KEY, JSON.stringify(map));
  } catch (e) {}

  function isHi() {
    return (typeof lang !== "undefined" && lang === "hi");
  }

  function healFeedCardsV46() {
    if (v46Busy) return;
    v46Busy = true;
    try {
      const allPosts = (window.fpVadSambad && window.fpVadSambad.getPosts) ? window.fpVadSambad.getPosts() : [];
      const me = (window.fpVadSambad && window.fpVadSambad.getProfile) ? window.fpVadSambad.getProfile() : null;
      const myH = (me && window.fpVadSambad && window.fpVadSambad.normalizeHandle)
        ? window.fpVadSambad.normalizeHandle(me.username, me.name, me.uid)
        : (me ? String(me.username || "").toLowerCase() : "");

      allPosts.forEach(p => {
        if (p && String(p.id || "").startsWith("vs_seed_") && p.globalPinned) {
          p.globalPinned = false;
        }
      });

      document.querySelectorAll("#vadSambadStage .vs-card[data-post-id]").forEach(card => {
        const pid = card.getAttribute("data-post-id") || "";
        const wrap = card.querySelector(".vs-media-wrap");
        if (!wrap) return;

        const postObj = allPosts.find(x => x && x.id === pid);
        const img = wrap.querySelector(".vs-post-img");

        if (img && !img._v46Guarded) {
          img._v46Guarded = true;
          const src = String(img.getAttribute("src") || "");
          if (src.startsWith("data:image/svg+xml")) {
            wrap.setAttribute("data-media-shape", "diagram");
          }

          const handleBrokenMedia = () => {
            const thumb = (postObj && postObj.mediaThumb && postObj.mediaThumb !== src) ? postObj.mediaThumb : "";
            if (thumb && thumb.length < 34000 && !img._v46TriedThumb) {
              img._v46TriedThumb = true;
              img.src = thumb;
              return;
            }
            wrap.classList.add("is-broken-v46");
            const pH = (postObj && window.fpVadSambad && window.fpVadSambad.normalizeHandle)
              ? window.fpVadSambad.normalizeHandle(postObj.username, postObj.authorName, postObj.uid)
              : String(postObj?.username || "").toLowerCase();
            const isMine = Boolean(me && postObj && ((me.uid && postObj.uid === me.uid) || (myH && pH === myH)));
            if (isMine && !card.querySelector(".vs-reattach-pill-v46")) {
              const btn = document.createElement("button");
              btn.type = "button";
              btn.className = "vs-reattach-pill-v46";
              btn.textContent = isHi()
                ? "✏️ HD फ़ोटो / वीडियो जोड़ने हेतु टैप करें"
                : "✏️ Tap to re-attach HD photo/video to this post";
              btn.addEventListener("click", e => {
                e.stopPropagation();
                if (window.fpVadSambad && window.fpVadSambad.openComposerWithPreset && postObj) {
                  window.fpVadSambad.openComposerWithPreset("text", { editPost: postObj });
                }
              });
              wrap.insertAdjacentElement("afterend", btn);
            }
          };

          if (!src || src.startsWith("blob:") || src.length === 38000 || src.length === 34000 || (img.complete && img.naturalWidth === 0)) {
            handleBrokenMedia();
          } else {
            img.addEventListener("error", handleBrokenMedia, { once: true });
          }
        }

        const vid = wrap.querySelector("video[data-vs-vid]");
        if (vid && !vid._v46VidGuarded) {
          vid._v46VidGuarded = true;
          const vSrc = String(vid.getAttribute("src") || "");
          if (!vSrc) {
            wrap.classList.add("is-broken-v46");
          } else {
            vid.addEventListener("error", () => {
              if (!vid.getAttribute("data-embed-fallback")) wrap.classList.add("is-broken-v46");
            }, { once: true });
          }
        }
      });
    } finally {
      Promise.resolve().then(() => { v46Busy = false; });
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => setTimeout(healFeedCardsV46, 45));
  else setTimeout(healFeedCardsV46, 45);

  if (typeof MutationObserver !== "undefined") {
    let v46Raf = 0;
    new MutationObserver(muts => {
      if (v46Raf) return;
      if (muts.every(m => m.target && m.target.closest && m.target.closest("#fpPeerHubModal"))) return;
      v46Raf = requestAnimationFrame(() => { v46Raf = 0; healFeedCardsV46(); });
    }).observe(document.body, { childList: true, subtree: true });
  }
})();

/* =======================================================================
   FASAL PANNA v47.0 — WORLD-CLASS COMMUNITY MESSENGER ENGINE:
   SUPABASE REALTIME WEBSOCKET + REST SYNC, BASE64 FIREWALL & SALVAGER,
   KEYED DOM DIFFING, LIVE TYPING, REACTIONS, QUOTED REPLIES & VOICE NOTES
   ======================================================================= */
(function initFasalPannaV47WorldClassMessenger() {
  const DM_STORE_KEY     = "fp_vs_dms_v22";
  const REACT_STORE_KEY  = "fp_dm_reactions_v47";
  const SB_CFG_KEY       = "fp_supabase_cfg_v42";
  const CHUNK_RE         = /^\[\[FP_MCHK:(\{[\s\S]*?\})\]\]$/;
  const COMPLETE_MEDIA_RE = /\[\[FP_MEDIA:(\{[\s\S]*?\})\]\]\s*([\s\S]*)$/;
  const CTL_RE           = /^\[\[FP_CTL:(\{[\s\S]*?\})\]\]$/;
  const RAW_B64_RE       = /^[A-Za-z0-9+/=\r\n]{240,}$/;
  const QUICK_REACTIONS  = ["🌾", "👍", "❤️", "🙏", "🔥", "✅"];

  let reactionsMap       = {}; // msgId -> { emoji: [handle1, ...] }
  let replyDraft         = null; // { id, author, preview }
  let openReactPickerFor = "";
  let voiceRecorder      = null;
  let voiceStream        = null;
  let voiceChunks        = [];
  let voiceStartMs       = 0;
  let voiceTimerInt      = null;
  let voiceCancelled     = false;

  /* Supabase Realtime Phoenix WebSocket & REST Table State */
  let rtSocket           = null;
  let rtHeartbeatInt     = null;
  let rtReconnectTmr     = null;
  let rtRefCounter       = 1;
  let rtJoined           = false;
  let rtActiveUrl        = "";
  let sbTableState       = "unknown"; // "unknown" | "ready" | "missing"
  let typingClearTmr     = null;
  let lastTypingSentMs   = 0;
  let modalObserver      = null;

  try {
    reactionsMap = JSON.parse(localStorage.getItem(REACT_STORE_KEY) || "{}") || {};
  } catch (e) { reactionsMap = {}; }

  function saveReactionsLocal() {
    try { localStorage.setItem(REACT_STORE_KEY, JSON.stringify(reactionsMap)); } catch (e) {}
  }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function isHi() {
    if (window.fpIndicLang && window.fpIndicLang.getMeta) {
      return window.fpIndicLang.getMeta().base === "hi";
    }
    return (typeof lang !== "undefined" && lang === "hi");
  }

  function cleanH(raw) {
    return String(raw || "")
      .replace(/^['@]+/, "")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9._]+/g, ".")
      .replace(/\.{2,}/g, ".")
      .replace(/^[._]+|[._]+$/g, "");
  }

  function getMeClean() {
    const p = (window.fpVadSambad && window.fpVadSambad.getProfile) ? window.fpVadSambad.getProfile() : null;
    if (!p || !p.name) return null;
    const h = cleanH(p.username) || (window.fpVadSambad.normalizeHandle ? window.fpVadSambad.normalizeHandle("", p.name, p.uid) : "");
    return Object.assign({}, p, { username: h });
  }

  function getSupabaseConfig() {
    if (window.fpSupabaseMedia && typeof window.fpSupabaseMedia.getConfig === "function") {
      const c = window.fpSupabaseMedia.getConfig();
      if (c && /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(c.url || "") && String(c.anonKey || "").length > 15) {
        return c;
      }
    }
    try {
      const s = JSON.parse(localStorage.getItem(SB_CFG_KEY) || "null");
      if (s && /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(s.url || "") && String(s.anonKey || "").length > 15) {
        return s;
      }
    } catch (e) {}
    return null;
  }

  /* ---------------- 1. In-Memory Multi-Chunk Reassembler & Reaction Control Parser ---------------- */
  function mergeChunksAndControlsInMemory() {
    if (!window._fpPeerHubApi || !window._fpPeerHubApi.getDms) return false;
    const hubDms = window._fpPeerHubApi.getDms();
    if (!Array.isArray(hubDms) || !hubDms.length) return false;

    const chunkGroups = {};
    const keep = [];
    let mutated = false;

    for (let i = 0; i < hubDms.length; i++) {
      const m = hubDms[i];
      if (!m) continue;
      const txt = String(m.text || "").trim();

      /* Absorb [[FP_CTL:{"op":"react",...}]] packets cleanly */
      const ctlM = txt.match(CTL_RE);
      if (ctlM) {
        let ctl = null;
        try { ctl = JSON.parse(ctlM[1]); } catch (e) {}
        if (ctl && ctl.op === "react" && ctl.id && ctl.em) {
          applyReactionState(ctl.id, ctl.em, cleanH(ctl.by || m.fromHandle), ctl.on !== false);
          mutated = true;
          continue;
        }
      }

      /* Collect [[FP_MCHK:{"g":...}]] multi-part attachments */
      const chkM = txt.match(CHUNK_RE);
      if (chkM) {
        let meta = null;
        try { meta = JSON.parse(chkM[1]); } catch (e) {}
        if (meta && meta.g && typeof meta.i === "number" && meta.n > 0) {
          if (!chunkGroups[meta.g]) chunkGroups[meta.g] = { sample: m, total: meta.n, parts: {} };
          chunkGroups[meta.g].parts[meta.i] = meta.d || "";
          mutated = true;
          continue;
        }
      }
      keep.push(m);
    }

    if (!mutated) return false;

    Object.keys(chunkGroups).forEach(gid => {
      const grp = chunkGroups[gid];
      const got = Object.keys(grp.parts).length;
      if (got === grp.total) {
        let full = "";
        for (let k = 0; k < grp.total; k++) full += (grp.parts[k] || "");
        if (!keep.some(x => x.id === gid)) {
          keep.push(Object.assign({}, grp.sample, { id: gid, text: full }));
        }
      } else {
        /* Keep received partial chunks in memory until siblings arrive so nothing is lost */
        Object.keys(grp.parts).forEach(idxStr => {
          const idx = Number(idxStr);
          keep.push(Object.assign({}, grp.sample, {
            id: `${gid}_c${idx}`,
            text: `[[FP_MCHK:${JSON.stringify({ g: gid, i: idx, n: grp.total, d: grp.parts[idx] })}]]`
          }));
        });
      }
    });

    hubDms.length = 0;
    keep.forEach(x => hubDms.push(x));
    try { localStorage.setItem(DM_STORE_KEY, JSON.stringify(hubDms.slice(-260))); } catch (e) {}
    return true;
  }

  function applyReactionState(msgId, emoji, actorHandle, addFlag) {
    if (!msgId || !emoji || !actorHandle) return;
    if (!reactionsMap[msgId]) reactionsMap[msgId] = {};
    const arr = Array.isArray(reactionsMap[msgId][emoji]) ? reactionsMap[msgId][emoji] : [];
    const exists = arr.includes(actorHandle);
    if (addFlag && !exists) arr.push(actorHandle);
    else if (!addFlag && exists) arr.splice(arr.indexOf(actorHandle), 1);

    if (arr.length > 0) reactionsMap[msgId][emoji] = arr;
    else delete reactionsMap[msgId][emoji];
    saveReactionsLocal();
  }

  /* ---------------- 2. Direct Supabase Realtime WebSocket + REST Persistence ---------------- */
  function sbHeaders(cfg, extra) {
    const h = Object.assign({
      "apikey": cfg.anonKey,
      "Content-Type": "application/json"
    }, extra || {});
    if (String(cfg.anonKey).startsWith("eyJ")) {
      h["Authorization"] = "Bearer " + cfg.anonKey;
    }
    return h;
  }

  async function ensureSbTableProbe(cfg) {
    if (!cfg || sbTableState !== "unknown") return sbTableState === "ready";
    try {
      const res = await fetch(`${cfg.url}/rest/v1/fp_direct_messages?select=id&limit=1`, {
        method: "GET",
        headers: sbHeaders(cfg)
      });
      sbTableState = res.ok ? "ready" : "missing";
    } catch (e) {
      sbTableState = "missing";
    }
    return sbTableState === "ready";
  }

  async function upsertDmToSupabaseRest(msgObj) {
    const cfg = getSupabaseConfig();
    if (!cfg || !msgObj || !msgObj.id) return;
    if (!(await ensureSbTableProbe(cfg))) return;
    try {
      await fetch(`${cfg.url}/rest/v1/fp_direct_messages`, {
        method: "POST",
        headers: sbHeaders(cfg, { "Prefer": "resolution=merge-duplicates,return=minimal" }),
        body: JSON.stringify({
          id: msgObj.id,
          from_uid: msgObj.fromUid || "",
          from_handle: cleanH(msgObj.fromHandle),
          from_name: msgObj.fromName || "",
          from_avatar: (msgObj.fromAvatar && msgObj.fromAvatar.length < 24000) ? msgObj.fromAvatar : "",
          to_uid: msgObj.toUid || "",
          to_handle: cleanH(msgObj.toHandle),
          to_name: msgObj.toName || "",
          body: String(msgObj.text || ""),
          seen_at: msgObj.seenAt ? new Date().toISOString() : null,
          edited_at: msgObj.editedAt ? new Date().toISOString() : null,
          deleted: false
        })
      });
    } catch (e) {}
  }

  async function patchDmInSupabaseRest(msgId, patchFields) {
    const cfg = getSupabaseConfig();
    if (!cfg || !msgId || !(await ensureSbTableProbe(cfg))) return;
    try {
      await fetch(`${cfg.url}/rest/v1/fp_direct_messages?id=eq.${encodeURIComponent(msgId)}`, {
        method: "PATCH",
        headers: sbHeaders(cfg, { "Prefer": "return=minimal" }),
        body: JSON.stringify(patchFields)
      });
    } catch (e) {}
  }

  async function pullSupabaseRestHistory() {
    const cfg = getSupabaseConfig();
    const me = getMeClean();
    if (!cfg || !me || !me.username || !window._fpPeerHubApi) return;
    if (!(await ensureSbTableProbe(cfg))) return;

    try {
      const myH = encodeURIComponent(me.username);
      const url = `${cfg.url}/rest/v1/fp_direct_messages?or=(from_handle.eq.${myH},to_handle.eq.${myH})&order=created_at.desc&limit=180`;
      const res = await fetch(url, { method: "GET", headers: sbHeaders(cfg) });
      if (!res.ok) return;
      const rows = await res.json();
      if (!Array.isArray(rows) || !rows.length) return;

      const hubDms = window._fpPeerHubApi.getDms();
      const byId = new Map();
      hubDms.forEach(m => { if (m && m.id) byId.set(m.id, m); });
      let changed = false;

      rows.slice().reverse().forEach(r => {
        if (!r || !r.id) return;
        if (r.deleted) {
          const idx = hubDms.findIndex(x => x && x.id === r.id);
          if (idx >= 0) { hubDms.splice(idx, 1); byId.delete(r.id); changed = true; }
          return;
        }
        const istStr = r.created_at
          ? new Date(new Date(r.created_at).getTime() + 19800000).toISOString().slice(0, 19).replace("T", " ")
          : "";
        const seenStr = r.seen_at
          ? new Date(new Date(r.seen_at).getTime() + 19800000).toISOString().slice(0, 19).replace("T", " ")
          : "";
        const editStr = r.edited_at
          ? new Date(new Date(r.edited_at).getTime() + 19800000).toISOString().slice(0, 19).replace("T", " ")
          : "";

        const cur = byId.get(r.id);
        if (!cur) {
          const msg = {
            id: r.id,
            createdAt: istStr,
            fromUid: r.from_uid || "",
            fromHandle: cleanH(r.from_handle),
            fromName: r.from_name || r.from_handle || "Peer",
            fromAvatar: r.from_avatar || "",
            toUid: r.to_uid || "",
            toHandle: cleanH(r.to_handle),
            toName: r.to_name || r.to_handle || "Peer",
            text: String(r.body || ""),
            trackId: "",
            seenAt: seenStr,
            editedAt: editStr
          };
          hubDms.push(msg);
          byId.set(msg.id, msg);
          changed = true;
        } else {
          if (seenStr && !cur.seenAt) { cur.seenAt = seenStr; changed = true; }
          if (editStr && cur.editedAt !== editStr) { cur.text = String(r.body || cur.text); cur.editedAt = editStr; changed = true; }
        }
      });

      if (changed && window._fpPeerHubApi.refreshUI) {
        window._fpPeerHubApi.refreshUI();
      }
    } catch (e) {}
  }

  function updateRealtimeBadgeUI() {
    const badge = document.getElementById("phLiveConnBadge");
    if (!badge) return;
    if (window._fpV47RealtimeConnected) {
      badge.innerHTML = isHi() ? "⚡ रियल-टाइम लाइव" : "⚡ Realtime Live";
      badge.style.color = "#059669";
    }
  }

  function sendRealtimeBroadcast(eventName, payload) {
    if (!rtSocket || rtSocket.readyState !== 1 || !rtJoined) return false;
    try {
      rtSocket.send(JSON.stringify({
        topic: "realtime:fp_community_dm_v47",
        event: "broadcast",
        payload: { type: "broadcast", event: eventName, payload: payload },
        ref: String(++rtRefCounter)
      }));
      return true;
    } catch (e) {
      return false;
    }
  }

  function ingestRealtimeIncomingDm(msg) {
    if (!msg || !msg.id || !window._fpPeerHubApi) return;
    const me = getMeClean();
    if (!me) return;
    const fH = cleanH(msg.fromHandle);
    const tH = cleanH(msg.toHandle);
    if (fH !== me.username && tH !== me.username && msg.toUid !== me.uid && msg.fromUid !== me.uid) return;

    const hubDms = window._fpPeerHubApi.getDms();
    const existing = hubDms.find(x => x && x.id === msg.id);
    if (!existing) {
      hubDms.push(Object.assign({}, msg, { fromHandle: fH, toHandle: tH }));
      window._fpPeerHubApi.refreshUI();
      /* Clear typing indicator immediately upon message arrival */
      clearPeerTypingUI();
    }
  }

  function showPeerTypingUI(peerName, peerHandle) {
    const activePeer = window._fpPeerHubApi && window._fpPeerHubApi.getActivePeer ? window._fpPeerHubApi.getActivePeer() : null;
    if (!activePeer || cleanH(activePeer.username) !== cleanH(peerHandle)) return;
    const subEl = document.getElementById("phPeerSubLine");
    if (!subEl) return;
    if (!subEl.getAttribute("data-orig-sub")) {
      subEl.setAttribute("data-orig-sub", subEl.textContent || "");
    }
    subEl.innerHTML = `<span class="fp-v47-typing-line">✍️ ${esc(peerName || "@" + peerHandle)} ${isHi() ? "लिख रहे हैं" : "is typing"}<i class="fp-v47-dots"><span>.</span><span>.</span><span>.</span></i></span>`;
    clearTimeout(typingClearTmr);
    typingClearTmr = setTimeout(clearPeerTypingUI, 2900);
  }

  function clearPeerTypingUI() {
    const subEl = document.getElementById("phPeerSubLine");
    if (!subEl) return;
    const orig = subEl.getAttribute("data-orig-sub");
    if (orig) {
      subEl.textContent = orig;
      subEl.removeAttribute("data-orig-sub");
    }
  }

  function handleRealtimeBroadcastEvent(evName, data) {
    if (!data || !window._fpPeerHubApi) return;
    const me = getMeClean();
    if (!me) return;

    if (evName === "dm_new" && data.msg) {
      ingestRealtimeIncomingDm(data.msg);
    } else if (evName === "dm_typing") {
      if (cleanH(data.toHandle) === me.username && cleanH(data.fromHandle) !== me.username) {
        showPeerTypingUI(data.fromName, data.fromHandle);
      }
    } else if (evName === "dm_seen") {
      if (cleanH(data.peerHandle) === me.username && data.viewerHandle) {
        const hubDms = window._fpPeerHubApi.getDms();
        let touched = false;
        hubDms.forEach(m => {
          if (m && cleanH(m.fromHandle) === me.username && cleanH(m.toHandle) === cleanH(data.viewerHandle) && !m.seenAt) {
            m.seenAt = data.seenAt || "Seen";
            touched = true;
          }
        });
        if (touched) window._fpPeerHubApi.refreshUI();
      }
    } else if (evName === "dm_mutate" && data.id) {
      window._fpPeerHubApi.updateLocalDm(data.id, data.mode, data.newText || "", data.ts || "Edited");
    } else if (evName === "dm_react" && data.id && data.em && data.by) {
      applyReactionState(data.id, data.em, cleanH(data.by), Boolean(data.on));
      renderAllBubbleReactions();
    }
  }

  function connectSupabaseRealtimeWs() {
    const cfg = getSupabaseConfig();
    if (!cfg || typeof WebSocket === "undefined" || !navigator.onLine) return;

    const wsBase = cfg.url.replace(/^http/i, "ws");
    const wsUrl = `${wsBase}/realtime/v1/websocket?apikey=${encodeURIComponent(cfg.anonKey)}&vsn=1.0.0`;
    if (rtSocket && (rtSocket.readyState === 0 || rtSocket.readyState === 1) && rtActiveUrl === wsUrl) return;

    try { if (rtSocket) rtSocket.close(); } catch (e) {}
    clearInterval(rtHeartbeatInt);
    rtJoined = false;
    window._fpV47RealtimeConnected = false;
    rtActiveUrl = wsUrl;

    try {
      rtSocket = new WebSocket(wsUrl);
      window._fpPrimaryRealtimeWs = rtSocket;
      window._fpPrimaryRealtimeUrl = wsUrl;
    } catch (e) {
      return;
    }

    rtSocket.onopen = () => {
      try { window.dispatchEvent(new CustomEvent("fp-primary-ws-open")); } catch (e) {}
      const joinPayload = {
        config: {
          broadcast: { ack: false, self: false },
          presence: { key: "" },
          postgres_changes: [{ event: "*", schema: "public", table: "fp_direct_messages" }]
        }
      };
      if (String(cfg.anonKey).startsWith("eyJ")) {
        joinPayload.access_token = cfg.anonKey;
      }
      rtSocket.send(JSON.stringify({
        topic: "realtime:fp_community_dm_v47",
        event: "phx_join",
        payload: joinPayload,
        ref: String(++rtRefCounter)
      }));

      rtHeartbeatInt = setInterval(() => {
        if (rtSocket && rtSocket.readyState === 1) {
          rtSocket.send(JSON.stringify({
            topic: "phoenix",
            event: "heartbeat",
            payload: {},
            ref: String(++rtRefCounter)
          }));
        }
      }, 25000);

      pullSupabaseRestHistory();
    };

    rtSocket.onmessage = ev => {
      let pkt = null;
      try { pkt = JSON.parse(ev.data); } catch (e) {}
      if (!pkt) return;

      if (pkt.event === "phx_reply" && pkt.topic === "realtime:fp_community_dm_v47" && pkt.payload?.status === "ok") {
        rtJoined = true;
        window._fpV47RealtimeConnected = true;
        updateRealtimeBadgeUI();
        return;
      }

      if (pkt.event === "broadcast" && pkt.payload) {
        handleRealtimeBroadcastEvent(pkt.payload.event, pkt.payload.payload);
        return;
      }

      if (pkt.event === "postgres_changes" && pkt.topic === "realtime:fp_community_dm_v47" && pkt.payload?.data) {
        const chg = pkt.payload.data;
        const r = chg.record || chg.old_record;
        if (!r || !r.id) return;
        if (chg.type === "DELETE" || r.deleted) {
          window._fpPeerHubApi?.updateLocalDm(r.id, "delete", "", "");
        } else if (chg.type === "INSERT") {
          const istStr = r.created_at
            ? new Date(new Date(r.created_at).getTime() + 19800000).toISOString().slice(0, 19).replace("T", " ")
            : "";
          ingestRealtimeIncomingDm({
            id: r.id,
            createdAt: istStr,
            fromUid: r.from_uid || "",
            fromHandle: cleanH(r.from_handle),
            fromName: r.from_name || r.from_handle || "Peer",
            fromAvatar: r.from_avatar || "",
            toUid: r.to_uid || "",
            toHandle: cleanH(r.to_handle),
            toName: r.to_name || r.to_handle || "Peer",
            text: String(r.body || ""),
            trackId: ""
          });
        } else if (chg.type === "UPDATE") {
          if (r.edited_at && window._fpPeerHubApi) {
            const editStr = new Date(new Date(r.edited_at).getTime() + 19800000).toISOString().slice(0, 19).replace("T", " ");
            window._fpPeerHubApi.updateLocalDm(r.id, "edit", String(r.body || ""), editStr);
          }
          if (r.seen_at && window._fpPeerHubApi) {
            const hubDms = window._fpPeerHubApi.getDms();
            const hit = hubDms.find(x => x && x.id === r.id);
            if (hit && !hit.seenAt) {
              hit.seenAt = new Date(new Date(r.seen_at).getTime() + 19800000).toISOString().slice(0, 19).replace("T", " ");
              window._fpPeerHubApi.refreshUI();
            }
          }
        }
      }
    };

    const scheduleReconnect = () => {
      rtJoined = false;
      window._fpV47RealtimeConnected = false;
      clearInterval(rtHeartbeatInt);
      clearTimeout(rtReconnectTmr);
      rtReconnectTmr = setTimeout(() => {
        if (document.visibilityState === "visible" && navigator.onLine) connectSupabaseRealtimeWs();
      }, 4500);
    };
    rtSocket.onclose = scheduleReconnect;
    rtSocket.onerror = () => { try { rtSocket.close(); } catch (e) {} };
  }

  /* Hook outgoing sends, edits, deletes & seen acknowledgements into Realtime WebSocket + Supabase REST */
  function hookOutgoingDmLifecycle() {
    if (typeof window.fpSendDirectPayloadToPeer === "function" && !window.fpSendDirectPayloadToPeer._v47Hooked) {
      const origSend = window.fpSendDirectPayloadToPeer;
      window.fpSendDirectPayloadToPeer = function(targetPeer, payloadText) {
        let finalTxt = String(payloadText || "");
        if (replyDraft && finalTxt && !finalTxt.startsWith("[[FP_REPLY:") && !finalTxt.startsWith("[[FP_CTL:")) {
          finalTxt = `[[FP_REPLY:${JSON.stringify(replyDraft)}]] ${finalTxt}`;
          replyDraft = null;
          syncReplyBannerUI();
        }
        const msgObj = origSend(targetPeer, finalTxt);
        if (msgObj) {
          sendRealtimeBroadcast("dm_new", { msg: msgObj });
          upsertDmToSupabaseRest(msgObj);
        }
        return msgObj;
      };
      window.fpSendDirectPayloadToPeer._v47Hooked = true;
    }

    if (window._fpPeerHubApi && !window._fpPeerHubApi._v47Hooked) {
      window._fpPeerHubApi._v47Hooked = true;
      const origUpdate = window._fpPeerHubApi.updateLocalDm;
      window._fpPeerHubApi.updateLocalDm = function(msgId, mode, newText, tsStr) {
        const res = origUpdate(msgId, mode, newText, tsStr);
        if (res && !window._v47ApplyingRemoteMutate) {
          sendRealtimeBroadcast("dm_mutate", { id: msgId, mode: mode, newText: newText, ts: tsStr });
          if (mode === "delete") patchDmInSupabaseRest(msgId, { deleted: true });
          else patchDmInSupabaseRest(msgId, { body: newText, edited_at: new Date().toISOString() });
        }
        return res;
      };

      const origSeen = window._fpPeerHubApi.markIncomingSeenLocal;
      window._fpPeerHubApi.markIncomingSeenLocal = function(peerH, tsStr) {
        const touched = origSeen(peerH, tsStr);
        if (touched) {
          const me = getMeClean();
          if (me) {
            sendRealtimeBroadcast("dm_seen", {
              viewerHandle: me.username,
              peerHandle: cleanH(peerH),
              seenAt: tsStr
            });
          }
        }
        return touched;
      };
    }

    /* Hook Supabase config save so WebSocket connects immediately when user activates Supabase */
    if (window.fpSupabaseMedia && typeof window.fpSupabaseMedia.syncRemoteConfig === "function" && !window.fpSupabaseMedia._v47Hooked) {
      window.fpSupabaseMedia._v47Hooked = true;
      const origSyncCfg = window.fpSupabaseMedia.syncRemoteConfig;
      window.fpSupabaseMedia.syncRemoteConfig = function(cfg) {
        const r = origSyncCfg(cfg);
        sbTableState = "unknown";
        setTimeout(connectSupabaseRealtimeWs, 120);
        return r;
      };
    }
  }

  /* ---------------- 3. Salvager, Quoted Reply, Emoji Reactions & Swipe-to-Reply ---------------- */
  function extractTruncatedDataImage(rawText) {
    const srcMatch = String(rawText || "").match(/"src"\s*:\s*"(data:image\/[a-zA-Z0-9.+-]+;base64,[A-Za-z0-9+/=]+)/);
    if (!srcMatch) return "";
    const full = srcMatch[1];
    const commaIdx = full.indexOf(",");
    if (commaIdx < 0) return "";
    const header = full.slice(0, commaIdx + 1);
    const b64 = full.slice(commaIdx + 1);
    const validLen = b64.length - (b64.length % 4);
    return validLen > 200 ? (header + b64.slice(0, validLen)) : "";
  }

  function getBubbleContentNode(bub) {
    return Array.from(bub.children).find(el =>
      !el.classList.contains("fp-v45-sender-lbl") &&
      !el.classList.contains("fp-v47-reply-quote") &&
      !el.classList.contains("fp-v47-react-strip") &&
      !el.classList.contains("fp-v47-react-picker") &&
      !el.classList.contains("fp-ph-bmeta")
    ) || null;
  }

  function syncReplyBannerUI() {
    const bar = document.getElementById("fpV47ReplyBar");
    if (!bar) return;
    if (!replyDraft) {
      bar.classList.remove("show");
      bar.innerHTML = "";
      return;
    }
    bar.classList.add("show");
    bar.innerHTML = `
      <div class="fp-v47-rbar-txt">
        <strong>↩ ${esc(replyDraft.author)}</strong>
        <span>${esc(replyDraft.preview)}</span>
      </div>
      <button type="button" class="fp-v47-rbar-close" id="fpV47CancelReplyBtn" aria-label="Cancel reply">✕</button>
    `;
    document.getElementById("fpV47CancelReplyBtn")?.addEventListener("click", () => {
      replyDraft = null;
      syncReplyBannerUI();
    });
  }

  function startReplyToMessage(msg) {
    if (!msg) return;
    const raw = String(msg.text || "").replace(/^\[\[FP_REPLY:\{[\s\S]*?\}\]\]\s*/, "").trim();
    let preview = "";
    if (raw.includes("[[FP_MEDIA:{")) {
      const nm = (raw.match(/"name"\s*:\s*"([^"]+)"/) || [])[1] || "Attachment";
      const kd = (raw.match(/"kind"\s*:\s*"([^"]+)"/) || [])[1] || "image";
      preview = `${kd === "audio" ? "🎙️" : (kd === "video" ? "🎬" : "🖼️")} ${nm}`;
    } else if (/^\[\[FP_CROP:/.test(raw)) {
      preview = "🌾 Crop Advisory Card";
    } else if (/^\[\[FP_MANDI:/.test(raw)) {
      preview = "📊 Live Mandi Card";
    } else if (/^\[\[FP_SHARE:/.test(raw)) {
      preview = "🎬 Shared Community Post";
    } else {
      preview = raw.slice(0, 78) || "Message";
    }
    replyDraft = {
      id: msg.id,
      author: msg.fromName || ("@" + (cleanH(msg.fromHandle) || "peer")),
      preview: preview
    };
    syncReplyBannerUI();
    document.getElementById("phMsgInput")?.focus();
  }

  function toggleReactionOnMessage(msg, emoji) {
    const me = getMeClean();
    if (!me || !msg || !msg.id) return;
    const myH = me.username;
    const curArr = (reactionsMap[msg.id] && reactionsMap[msg.id][emoji]) || [];
    const willAdd = !curArr.includes(myH);

    applyReactionState(msg.id, emoji, myH, willAdd);
    openReactPickerFor = "";
    renderAllBubbleReactions();

    const sentWs = sendRealtimeBroadcast("dm_react", {
      id: msg.id,
      em: emoji,
      by: myH,
      on: willAdd
    });

    /* Lightweight Google Sheets control packet fallback if WebSocket is not active */
    if (!sentWs && window.fpVadSambad && window.fpVadSambad.postGas) {
      const activePeer = window._fpPeerHubApi?.getActivePeer();
      if (activePeer) {
        window.fpVadSambad.postGas({
          action: "vs_dm_send",
          id: "dm_ctl_" + Date.now().toString(36),
          fromUid: me.uid,
          fromHandle: myH,
          fromName: me.name,
          toUid: activePeer.uid || "",
          toHandle: cleanH(activePeer.username),
          toName: activePeer.name || activePeer.username,
          text: `[[FP_CTL:${JSON.stringify({ op: "react", id: msg.id, em: emoji, by: myH, on: willAdd })}]]`
        }, 9000);
      }
    }
  }

  function renderBubbleReactionStrip(bub, msg) {
    const mid = msg.id;
    const me = getMeClean();
    const myH = me ? me.username : "";
    const mapForMsg = reactionsMap[mid] || {};
    const keys = Object.keys(mapForMsg).filter(k => Array.isArray(mapForMsg[k]) && mapForMsg[k].length > 0);

    let strip = bub.querySelector(".fp-v47-react-strip");
    if (!keys.length) {
      if (strip) strip.remove();
    } else {
      if (!strip) {
        strip = document.createElement("div");
        strip.className = "fp-v47-react-strip";
        const metaRow = bub.querySelector(".fp-ph-bmeta");
        bub.insertBefore(strip, metaRow || null);
      }
      strip.innerHTML = keys.map(em => {
        const list = mapForMsg[em];
        const mineOn = myH && list.includes(myH);
        return `<button type="button" class="fp-v47-rchip ${mineOn ? "on" : ""}" data-v47-rchip="${esc(em)}" title="${esc(list.map(h => "@" + h).join(", "))}">${em} <span>${list.length}</span></button>`;
      }).join("");
      strip.querySelectorAll("[data-v47-rchip]").forEach(btn => {
        btn.addEventListener("click", e => {
          e.stopPropagation();
          toggleReactionOnMessage(msg, btn.getAttribute("data-v47-rchip"));
        });
      });
    }

    let picker = bub.querySelector(".fp-v47-react-picker");
    if (openReactPickerFor === mid) {
      if (!picker) {
        picker = document.createElement("div");
        picker.className = "fp-v47-react-picker";
        picker.innerHTML = QUICK_REACTIONS.map(em =>
          `<button type="button" data-v47-pick="${em}">${em}</button>`
        ).join("");
        bub.appendChild(picker);
        picker.querySelectorAll("[data-v47-pick]").forEach(b => {
          b.addEventListener("click", e => {
            e.stopPropagation();
            toggleReactionOnMessage(msg, b.getAttribute("data-v47-pick"));
          });
        });
      }
    } else if (picker) {
      picker.remove();
    }
  }

  function renderAllBubbleReactions() {
    const stream = document.getElementById("phMessagesStream");
    if (!stream || !window._fpPeerHubApi) return;
    const dms = window._fpPeerHubApi.getDms() || [];
    const byId = {};
    dms.forEach(m => { if (m && m.id) byId[m.id] = m; });
    stream.querySelectorAll(".fp-ph-bubble[data-dm-id]").forEach(bub => {
      const msg = byId[bub.getAttribute("data-dm-id")];
      if (msg) renderBubbleReactionStrip(bub, msg);
    });
  }

  function wireMobileSwipeToReply(bub, msg) {
    if (bub._v47SwipeWired) return;
    bub._v47SwipeWired = true;
    let sx = 0, sy = 0, activeDrag = false;

    bub.addEventListener("touchstart", e => {
      if (!e.touches || e.touches.length !== 1) return;
      sx = e.touches[0].clientX;
      sy = e.touches[0].clientY;
      activeDrag = true;
    }, { passive: true });

    bub.addEventListener("touchmove", e => {
      if (!activeDrag || !e.touches || !e.touches[0]) return;
      const dx = e.touches[0].clientX - sx;
      const dy = Math.abs(e.touches[0].clientY - sy);
      if (dy > 26) {
        activeDrag = false;
        bub.style.transform = "";
        return;
      }
      if (dx > 8 && dx < 72) {
        bub.style.transform = `translateX(${Math.round(dx * 0.65)}px)`;
      }
    }, { passive: true });

    const endTouch = e => {
      if (!activeDrag) { bub.style.transform = ""; return; }
      activeDrag = false;
      const ex = (e.changedTouches && e.changedTouches[0]) ? e.changedTouches[0].clientX : sx;
      const dx = ex - sx;
      bub.style.transform = "";
      if (dx >= 52) {
        startReplyToMessage(msg);
      }
    };
    bub.addEventListener("touchend", endTouch, { passive: true });
    bub.addEventListener("touchcancel", () => { activeDrag = false; bub.style.transform = ""; }, { passive: true });
  }

  function healAndDecorateStreamBubbles() {
    const stream = document.getElementById("phMessagesStream");
    if (!stream || !window._fpPeerHubApi) return;

    if (mergeChunksAndControlsInMemory() && window._fpPeerHubApi.refreshUI) {
      window._fpPeerHubApi.refreshUI();
      return;
    }

    const dms = window._fpPeerHubApi.getDms() || [];
    const byId = {};
    dms.forEach(m => { if (m && m.id) byId[m.id] = m; });
    const hi = isHi();

    stream.querySelectorAll(".fp-ph-bubble[data-dm-id]").forEach(bub => {
      const mid = bub.getAttribute("data-dm-id");
      const msg = byId[mid];
      if (!msg) return;

      const bodyNode = getBubbleContentNode(bub);
      const raw = String(msg.text || "").trim();

      /* A. Ensure Voice Notes & Salvaged Truncated/Base64 Cards Stay Intact Even After v45 Pass */
      if (bodyNode) {
        const mediaM = raw.match(COMPLETE_MEDIA_RE);
        if (mediaM) {
          let mMeta = {};
          try { mMeta = JSON.parse(mediaM[1]); } catch (e) {}
          if (mMeta.kind === "audio" && mMeta.src && !bodyNode.querySelector("audio")) {
            const cap = (mediaM[2] || "").trim();
            bodyNode.innerHTML = `
              <div class="fp-v47-voice-card">
                <div class="fp-v47-voice-hdr">🎙️ <span>${hi ? "फील्ड वॉइस नोट" : "Field Voice Note"}</span>${mMeta.dur ? `<small>0:${String(mMeta.dur).padStart(2, "0")}</small>` : ""}</div>
                <audio class="fp-v47-audio-player" controls preload="metadata" src="${esc(mMeta.src)}"></audio>
                ${cap ? `<div style="margin-top:5px;white-space:pre-wrap">${esc(cap)}</div>` : ""}
              </div>`;
          }
        }

        const isTruncMedia = raw.includes("[[FP_MEDIA:{") && !COMPLETE_MEDIA_RE.test(raw);
        const visTxt = (bodyNode.textContent || "").trim();
        const hasRichChild = Boolean(bodyNode.querySelector("img,video,audio,.fp-v45-filecard,.fp-v47-salvage-card,.dm-reel-card,.fp-ph-agcard"));
        const isRawWall = !hasRichChild && (isTruncMedia || (visTxt.length > 240 && !/\s/.test(visTxt.slice(0, 200)) && RAW_B64_RE.test(visTxt.slice(0, 260))));

        if (isRawWall) {
          const fileName = (raw.match(/"name"\s*:\s*"([^"]+)"/) || [])[1] || "Shared_Photo.jpg";
          const kind = (raw.match(/"kind"\s*:\s*"([^"]+)"/) || [])[1] || "image";
          const salvagedSrc = isTruncMedia ? extractTruncatedDataImage(raw) : "";
          bodyNode.innerHTML = `
            <div class="fp-v47-salvage-card">
              ${salvagedSrc
                ? `<div class="fp-v48-salvage-stage"><img class="fp-v47-salvage-img" src="${esc(salvagedSrc)}" alt="${esc(fileName)}" data-fp-view="1" data-v48-needs-heal="1"></div>`
                : `<div class="fp-v47-salvage-fallback">${kind === "video" ? "🎬" : "🖼️"} <strong>${esc(fileName)}</strong></div>`}
              <div class="fp-v47-salvage-badge">
                <span title="${esc(fileName)}">🖼️ ${esc(fileName)}</span>
                ${salvagedSrc
                  ? `<div class="fp-v48-salvage-acts">
                       <button type="button" class="fp-v48-sbtn" data-fp-view="1">🔍 ${hi ? "देखें" : "View"}</button>
                       <button type="button" class="fp-v48-sbtn dl" data-fp-dl="1">⬇ ${hi ? "डाउनलोड" : "Download"}</button>
                     </div>`
                  : `<small>${hi ? "पुरानी क्लिप फ़ाइल" : "Clipped in legacy sync"}</small>`}
              </div>
            </div>`;
        }
      }

      /* B. Add Reply (↩) & Reaction (😊+) Triggers Into .fp-ph-bmeta */
      const metaRow = bub.querySelector(".fp-ph-bmeta");
      if (metaRow && !metaRow.querySelector(".fp-v47-qacts")) {
        const qActs = document.createElement("span");
        qActs.className = "fp-v47-qacts";
        qActs.innerHTML = `
          <button type="button" class="fp-v47-qbtn" data-v47-react-open="1" title="${hi ? "प्रतिक्रिया दें" : "React"}">😊+</button>
          <button type="button" class="fp-v47-qbtn" data-v47-reply-btn="1" title="${hi ? "जवाब दें" : "Reply"}">↩</button>
        `;
        qActs.querySelector("[data-v47-react-open]")?.addEventListener("click", e => {
          e.stopPropagation();
          openReactPickerFor = (openReactPickerFor === mid) ? "" : mid;
          renderAllBubbleReactions();
        });
        qActs.querySelector("[data-v47-reply-btn]")?.addEventListener("click", e => {
          e.stopPropagation();
          startReplyToMessage(msg);
        });
        metaRow.appendChild(qActs);
      }

      renderBubbleReactionStrip(bub, msg);
      wireMobileSwipeToReply(bub, msg);
    });
  }

  /* ---------------- 4. 1-Tap Field Voice Notes, Typing Broadcast & Desktop Drag-Drop ---------------- */
  async function toggleFieldVoiceRecording() {
    const hi = isHi();
    const vBtn = document.getElementById("fpV47VoiceBtn");
    const cBtn = document.getElementById("fpV47VoiceCancelBtn");
    if (!vBtn) return;

    if (voiceRecorder && voiceRecorder.state === "recording") {
      voiceCancelled = false;
      voiceRecorder.stop();
      return;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === "undefined") {
      if (typeof showToast === "function") showToast(hi ? "इस ब्राउज़र में वॉइस रिकॉर्डिंग उपलब्ध नहीं है" : "Voice recording not supported in this browser");
      return;
    }

    try {
      voiceStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      voiceChunks = [];
      voiceCancelled = false;
      const mimePref = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"].find(t => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)) || "";
      voiceRecorder = mimePref ? new MediaRecorder(voiceStream, { mimeType: mimePref }) : new MediaRecorder(voiceStream);
      voiceStartMs = Date.now();

      vBtn.classList.add("rec");
      vBtn.textContent = "0:00";
      if (cBtn) cBtn.style.display = "inline-flex";

      voiceRecorder.ondataavailable = e => { if (e.data && e.data.size > 0) voiceChunks.push(e.data); };
      voiceRecorder.onstop = async () => {
        clearInterval(voiceTimerInt);
        vBtn.classList.remove("rec");
        vBtn.textContent = "🎙️";
        if (cBtn) cBtn.style.display = "none";
        if (voiceStream) {
          voiceStream.getTracks().forEach(t => t.stop());
          voiceStream = null;
        }
        if (voiceCancelled) return;

        const durSec = Math.max(1, Math.round((Date.now() - voiceStartMs) / 1000));
        const actualMime = (voiceRecorder && voiceRecorder.mimeType) || "audio/webm";
        const ext = actualMime.includes("mp4") ? "m4a" : "webm";
        const blob = new Blob(voiceChunks, { type: actualMime });
        if (blob.size < 350) return;

        let audioUrl = "";
        if (window.fpSupabaseMedia && window.fpSupabaseMedia.isReady && window.fpSupabaseMedia.isReady()) {
          try {
            if (typeof showToast === "function") showToast(hi ? "🎙️ वॉइस नोट अपलोड हो रहा है..." : "🎙️ Sending voice note...");
            const up = await window.fpSupabaseMedia.uploadBlob(blob, "chat", `voice_${Date.now()}.${ext}`);
            if (up && up.url) audioUrl = up.url;
          } catch (e) {}
        }
        if (!audioUrl && blob.size <= 32000) {
          audioUrl = await new Promise(res => {
            const r = new FileReader();
            r.onload = () => res(String(r.result || ""));
            r.onerror = () => res("");
            r.readAsDataURL(blob);
          });
        }

        const peer = window._fpPeerHubApi && window._fpPeerHubApi.getActivePeer ? window._fpPeerHubApi.getActivePeer() : null;
        if (peer && audioUrl && typeof window.fpSendDirectPayloadToPeer === "function") {
          const meta = {
            id: "v47a_" + Date.now().toString(36),
            kind: "audio",
            name: `VoiceNote_${durSec}s.${ext}`,
            mime: actualMime,
            size: blob.size,
            dur: durSec,
            src: audioUrl
          };
          window.fpSendDirectPayloadToPeer(peer, `[[FP_MEDIA:${JSON.stringify(meta)}]]`);
        } else if (typeof showToast === "function") {
          showToast(hi ? "लंबे वॉइस नोट के लिए Supabase HD क्लाउड सक्रिय करें (या 15s से छोटा क्लिप भेजें)" : "Keep voice note under 15s or enable Supabase HD Cloud");
        }
      };

      voiceRecorder.start();
      voiceTimerInt = setInterval(() => {
        const sec = Math.max(0, Math.round((Date.now() - voiceStartMs) / 1000));
        vBtn.textContent = `0:${String(sec).padStart(2, "0")}`;
        if (sec >= 60 && voiceRecorder && voiceRecorder.state === "recording") {
          voiceRecorder.stop();
        }
      }, 400);
    } catch (err) {
      if (typeof showToast === "function") showToast(hi ? "माइक्रोफ़ोन अनुमति दें" : "Please allow microphone access");
    }
  }

  function enhanceComposerAndDropzoneV47() {
    const form = document.getElementById("phComposerForm");
    if (form && !form._v47ComposerWired) {
      form._v47ComposerWired = true;
      const hi = isHi();

      /* Quoted Reply Bar */
      if (!document.getElementById("fpV47ReplyBar")) {
        const rBar = document.createElement("div");
        rBar.id = "fpV47ReplyBar";
        rBar.className = "fp-v47-reply-bar";
        form.insertAdjacentElement("beforebegin", rBar);
      }
      syncReplyBannerUI();

      /* Voice Note Recorder + Cancel Pill */
      const sendBtn = form.querySelector(".fp-ph-sendbtn");
      if (sendBtn && !form.querySelector("#fpV47VoiceBtn")) {
        const cancelBtn = document.createElement("button");
        cancelBtn.type = "button";
        cancelBtn.id = "fpV47VoiceCancelBtn";
        cancelBtn.className = "fp-v47-vcancel";
        cancelBtn.style.display = "none";
        cancelBtn.title = hi ? "रिकॉर्डिंग रद्द करें" : "Cancel recording";
        cancelBtn.textContent = "✕";
        cancelBtn.addEventListener("click", () => {
          if (voiceRecorder && voiceRecorder.state === "recording") {
            voiceCancelled = true;
            voiceRecorder.stop();
          }
        });

        const vBtn = document.createElement("button");
        vBtn.type = "button";
        vBtn.id = "fpV47VoiceBtn";
        vBtn.className = "fp-v47-voice-btn";
        vBtn.title = hi ? "वॉइस नोट रिकॉर्ड करें" : "Record Field Voice Note";
        vBtn.textContent = "🎙️";
        vBtn.addEventListener("click", toggleFieldVoiceRecording);

        form.insertBefore(cancelBtn, sendBtn);
        form.insertBefore(vBtn, sendBtn);
      }

      /* Live Typing Indicator Emitter (throttled every 2s) */
      const inp = document.getElementById("phMsgInput");
      inp?.addEventListener("input", () => {
        const now = Date.now();
        if (now - lastTypingSentMs < 1900) return;
        const me = getMeClean();
        const peer = window._fpPeerHubApi?.getActivePeer();
        if (!me || !peer || !inp.value.trim()) return;
        lastTypingSentMs = now;
        sendRealtimeBroadcast("dm_typing", {
          fromHandle: me.username,
          fromName: me.name,
          toHandle: cleanH(peer.username)
        });
      });
    }

    /* Desktop Drag-and-Drop File & Photo Support on #phRightPaneHost */
    const rHost = document.getElementById("phRightPaneHost");
    if (rHost && !rHost._v47DropWired) {
      rHost._v47DropWired = true;
      rHost.addEventListener("dragover", e => {
        e.preventDefault();
        rHost.classList.add("fp-v47-dragover");
      });
      rHost.addEventListener("dragleave", e => {
        if (!rHost.contains(e.relatedTarget)) rHost.classList.remove("fp-v47-dragover");
      });
      rHost.addEventListener("drop", e => {
        e.preventDefault();
        rHost.classList.remove("fp-v47-dragover");
        const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
        if (!f) return;
        const isImg = String(f.type || "").startsWith("image/");
        const isVid = String(f.type || "").startsWith("video/");
        const targetId = isImg ? "phInpPhoto" : (isVid ? "phInpVideo" : "phInpFile");
        const fileInp = document.getElementById(targetId);
        if (fileInp && typeof DataTransfer !== "undefined") {
          try {
            const dt = new DataTransfer();
            dt.items.add(f);
            fileInp.files = dt.files;
            fileInp.dispatchEvent(new Event("change", { bubbles: true }));
          } catch (err) {}
        }
      });
    }

    updateRealtimeBadgeUI();
  }

  /* ---------------- 5. Adaptive Safe Fallback Photo Compressor (Never Slices at 45KB!) ---------------- */
  function installSafeOfflinePhotoCompressor() {
    document.addEventListener("change", e => {
      const inp = e.target;
      if (!inp || inp.id !== "phInpPhoto") return;
      const sbReady = window.fpSupabaseMedia && window.fpSupabaseMedia.isReady && window.fpSupabaseMedia.isReady();
      if (sbReady) return; // Full-HD Supabase CDN path active

      const f = inp.files && inp.files[0];
      if (!f || f.size <= 26000) return;

      e.stopImmediatePropagation();
      inp.value = "";

      const u = URL.createObjectURL(f);
      const im = new Image();
      im.onload = () => {
        URL.revokeObjectURL(u);
        let maxSide = 680, q = 0.72, dataUrl = "";
        const cv = document.createElement("canvas");
        for (let step = 0; step < 6; step++) {
          const sc = Math.min(1, maxSide / Math.max(1, im.naturalWidth, im.naturalHeight));
          cv.width = Math.max(1, Math.round(im.naturalWidth * sc));
          cv.height = Math.max(1, Math.round(im.naturalHeight * sc));
          cv.getContext("2d").drawImage(im, 0, 0, cv.width, cv.height);
          dataUrl = cv.toDataURL("image/jpeg", q);
          if (dataUrl.length <= 30000) break; // Guaranteed < 45,000 char Apps Script limit!
          maxSide = Math.round(maxSide * 0.78);
          q = Math.max(0.38, q - 0.08);
        }
        const peer = window._fpPeerHubApi?.getActivePeer();
        if (peer && dataUrl && typeof window.fpSendDirectPayloadToPeer === "function") {
          const meta = {
            id: "v47p_" + Date.now().toString(36),
            kind: "image",
            name: String(f.name || "photo.jpg").slice(0, 64),
            mime: "image/jpeg",
            size: f.size,
            src: dataUrl
          };
          window.fpSendDirectPayloadToPeer(peer, `[[FP_MEDIA:${JSON.stringify(meta)}]]`);
        }
      };
      im.src = u;
    }, true);
  }

  /* ---------------- 6. Scoped rAF Modal Observer (Zero Feed/Crop Scroll Lag) ---------------- */
  function attachScopedMessengerObserver() {
    const modal = document.getElementById("fpPeerHubModal");
    if (!modal || modalObserver) return;

    let rafId = 0;
    const schedulePass = () => {
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        hookOutgoingDmLifecycle();
        if (!modal.classList.contains("open")) return;
        enhanceComposerAndDropzoneV47();
        healAndDecorateStreamBubbles();
      });
    };

    modalObserver = new MutationObserver(schedulePass);
    modalObserver.observe(modal, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
    schedulePass();
  }

  function bootV47() {
    installSafeOfflinePhotoCompressor();
    mergeChunksAndControlsInMemory();
    hookOutgoingDmLifecycle();
    attachScopedMessengerObserver();
    setTimeout(connectSupabaseRealtimeWs, 650);

    document.addEventListener("click", e => {
      if (openReactPickerFor && !e.target.closest(".fp-v47-react-picker") && !e.target.closest("[data-v47-react-open]")) {
        openReactPickerFor = "";
        renderAllBubbleReactions();
      }
      if (e.target.closest("#topInboxBtn, #fpdInboxCard, [data-vf='inbox'], [data-open-dm]")) {
        setTimeout(() => {
          attachScopedMessengerObserver();
          connectSupabaseRealtimeWs();
          pullSupabaseRestHistory();
        }, 40);
      }
    }, true);

    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible" && navigator.onLine) {
        connectSupabaseRealtimeWs();
      }
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => setTimeout(bootV47, 175));
  else setTimeout(bootV47, 175);
})();

/* =======================================================================
   FASAL PANNA v48.0 — UNIVERSAL SCREEN VISUALISER, CANVAS JPEG RESTORER
   & GUARANTEED BLOB DOWNLOADER (FIXES SALVAGED PHOTOS, PDFS & ALL MEDIA)
   ======================================================================= */
(function initFasalPannaV48UniversalVisualiserAndDownloader() {
  const IDB_NAME        = "fp_inbox_media_v40";
  const IDB_STORE       = "blobs";
  const COMPLETE_MED_RE = /\[\[FP_MEDIA:(\{[\s\S]*?\})\]\]\s*([\s\S]*)$/;

  const healedBlobCache = new Map(); // msgId -> { cleanBlob, cleanUrl, rawBlob, rawUrl, w, h, trimmedPx }
  let visState = {
    zoom: 1,
    rot: 0,
    panX: 0,
    panY: 0,
    dragging: false,
    startX: 0,
    startY: 0,
    useRawFrame: false,
    pdfUseGview: false,
    currentEntry: null
  };

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function isHi() {
    if (window.fpIndicLang && window.fpIndicLang.getMeta) {
      return window.fpIndicLang.getMeta().base === "hi";
    }
    return (typeof lang !== "undefined" && lang === "hi");
  }

  function fmtBytes(b) {
    const n = Number(b || 0);
    if (!n) return "";
    if (n < 1024) return n + " B";
    if (n < 1048576) return Math.max(1, Math.round(n / 1024)) + " KB";
    return (n / 1048576).toFixed(2) + " MB";
  }

  function inferMimeFromName(name, fallbackKind) {
    const ext = (String(name || "").split(".").pop() || "").toLowerCase();
    const map = {
      pdf: "application/pdf",
      jpg: "image/jpeg",
      jpeg: "image/jpeg",
      png: "image/png",
      webp: "image/webp",
      gif: "image/gif",
      svg: "image/svg+xml",
      mp4: "video/mp4",
      webm: fallbackKind === "audio" ? "audio/webm" : "video/webm",
      mov: "video/quicktime",
      mp3: "audio/mpeg",
      m4a: "audio/mp4",
      wav: "audio/wav",
      ogg: "audio/ogg",
      csv: "text/csv;charset=utf-8",
      txt: "text/plain;charset=utf-8",
      json: "application/json;charset=utf-8",
      md: "text/markdown;charset=utf-8",
      doc: "application/msword",
      docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      xls: "application/vnd.ms-excel",
      xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      zip: "application/zip"
    };
    if (map[ext]) return map[ext];
    if (fallbackKind === "image") return "image/jpeg";
    if (fallbackKind === "video") return "video/mp4";
    if (fallbackKind === "audio") return "audio/webm";
    return "application/octet-stream";
  }

  /* ---------------- 1. IndexedDB & Base64 Binary Decoders ---------------- */
  async function readIdbBlobV48(key) {
    if (!key || typeof indexedDB === "undefined") return null;
    try {
      const db = await new Promise((res, rej) => {
        const r = indexedDB.open(IDB_NAME, 1);
        r.onupgradeneeded = () => {
          if (!r.result.objectStoreNames.contains(IDB_STORE)) r.result.createObjectStore(IDB_STORE);
        };
        r.onsuccess = () => res(r.result);
        r.onerror = () => rej(r.error);
      });
      return await new Promise(res => {
        const tx = db.transaction(IDB_STORE, "readonly");
        const g = tx.objectStore(IDB_STORE).get(key);
        g.onsuccess = () => res(g.result instanceof Blob ? g.result : null);
        g.onerror = () => res(null);
      });
    } catch (e) {
      return null;
    }
  }

  function dataUrlToBlobSafe(dataUrl, forcedMime) {
    const s = String(dataUrl || "").trim();
    const comma = s.indexOf(",");
    if (!s.startsWith("data:") || comma < 0) return null;
    try {
      const header = s.slice(5, comma);
      const isB64 = /;base64/i.test(header);
      const mime = forcedMime || header.split(";")[0] || "application/octet-stream";
      if (!isB64) {
        return new Blob([decodeURIComponent(s.slice(comma + 1))], { type: mime });
      }
      let b64 = s.slice(comma + 1).replace(/[^A-Za-z0-9+/=]/g, "");
      const validLen = b64.length - (b64.length % 4);
      b64 = b64.slice(0, validLen);
      const bin = atob(b64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return new Blob([bytes], { type: mime });
    } catch (e) {
      return null;
    }
  }

  /* ---------------- 2. Canvas JPEG Reconstructor & Truncated Grey-Band Auto-Trimmer ---------------- */
  function detectTruncatedGreyCutY(ctx, w, h) {
    if (w < 32 || h < 32) return h;
    try {
      const data = ctx.getImageData(0, 0, w, h).data;
      const minKeepY = Math.floor(h * 0.52);
      const rightStartX = Math.floor(w * 0.55);
      const rightCount = Math.max(1, w - rightStartX);
      let cutY = h;

      for (let y = h - 1; y >= minKeepY; y--) {
        let greyHits = 0;
        let flatHits = 0;
        let prevR = 128;
        for (let x = rightStartX; x < w; x++) {
          const idx = (y * w + x) * 4;
          const r = data[idx], g = data[idx + 1], b = data[idx + 2];
          if (Math.abs(r - 128) <= 5 && Math.abs(g - 128) <= 5 && Math.abs(b - 128) <= 5 && Math.abs(r - g) <= 2 && Math.abs(g - b) <= 2) {
            greyHits++;
          }
          if (x > rightStartX && Math.abs(r - prevR) <= 2) flatHits++;
          prevR = r;
        }
        /* Truncated JPEG incomplete-MCU scanlines decode as dead-flat neutral #808080 grey */
        if ((greyHits / rightCount) >= 0.94 && (flatHits / Math.max(1, rightCount - 1)) >= 0.95) {
          cutY = y;
        } else {
          break;
        }
      }
      return (h - cutY >= 6) ? cutY : h;
    } catch (e) {
      return h;
    }
  }

  function reconstructValidJpegFromImage(imgOrSrc, cacheKey, trimCorruptBand) {
    if (cacheKey && healedBlobCache.has(cacheKey)) {
      return Promise.resolve(healedBlobCache.get(cacheKey));
    }
    return new Promise(resolve => {
      const processLoadedImg = im => {
        const w = im.naturalWidth || im.width || 0;
        const h = im.naturalHeight || im.height || 0;
        if (!w || !h) { resolve(null); return; }

        try {
          const rawCv = document.createElement("canvas");
          rawCv.width = w;
          rawCv.height = h;
          const rawCtx = rawCv.getContext("2d");
          rawCtx.drawImage(im, 0, 0, w, h);

          const cleanH = trimCorruptBand ? detectTruncatedGreyCutY(rawCtx, w, h) : h;
          let cleanCv = rawCv;
          if (cleanH < h && cleanH >= 24) {
            cleanCv = document.createElement("canvas");
            cleanCv.width = w;
            cleanCv.height = cleanH;
            cleanCv.getContext("2d").drawImage(rawCv, 0, 0, w, cleanH, 0, 0, w, cleanH);
          }

          rawCv.toBlob(rawBlob => {
            if (!rawBlob) { resolve(null); return; }
            if (cleanCv === rawCv) {
              const u = URL.createObjectURL(rawBlob);
              const entry = { cleanBlob: rawBlob, cleanUrl: u, rawBlob: rawBlob, rawUrl: u, w: w, h: h, rawH: h, trimmedPx: 0 };
              if (cacheKey) healedBlobCache.set(cacheKey, entry);
              resolve(entry);
            } else {
              cleanCv.toBlob(cleanBlob => {
                const cb = cleanBlob || rawBlob;
                const entry = {
                  cleanBlob: cb,
                  cleanUrl: URL.createObjectURL(cb),
                  rawBlob: rawBlob,
                  rawUrl: URL.createObjectURL(rawBlob),
                  w: w,
                  h: cleanH,
                  rawH: h,
                  trimmedPx: h - cleanH
                };
                if (cacheKey) healedBlobCache.set(cacheKey, entry);
                resolve(entry);
              }, "image/jpeg", 0.95);
            }
          }, "image/jpeg", 0.95);
        } catch (err) {
          resolve(null);
        }
      };

      if (imgOrSrc && typeof imgOrSrc === "object" && imgOrSrc.tagName === "IMG" && imgOrSrc.complete && imgOrSrc.naturalWidth > 0) {
        processLoadedImg(imgOrSrc);
        return;
      }
      const srcStr = (typeof imgOrSrc === "string") ? imgOrSrc : (imgOrSrc && imgOrSrc.src ? imgOrSrc.src : "");
      if (!srcStr) { resolve(null); return; }
      const tempIm = new Image();
      if (/^https?:\/\//i.test(srcStr)) tempIm.crossOrigin = "anonymous";
      tempIm.onload = () => processLoadedImg(tempIm);
      tempIm.onerror = () => resolve(null);
      tempIm.src = srcStr;
    });
  }

  /* Auto-heal truncated images right inside the chat stream so the grey block disappears on screen! */
  function healSalvagedImagesInStream() {
    const stream = document.getElementById("phMessagesStream");
    if (!stream) return;
    stream.querySelectorAll("img.fp-v47-salvage-img[data-v48-needs-heal='1']").forEach(img => {
      img.removeAttribute("data-v48-needs-heal");
      const bub = img.closest(".fp-ph-bubble[data-dm-id]");
      const mid = bub ? bub.getAttribute("data-dm-id") : "";
      const runHeal = async () => {
        const res = await reconstructValidJpegFromImage(img, mid ? ("salv_" + mid) : "", true);
        if (res && res.cleanUrl && img.isConnected) {
          img.src = res.cleanUrl;
          img.setAttribute("data-v48-healed-blob", "1");
        }
      };
      if (img.complete && img.naturalWidth > 0) runHeal();
      else img.addEventListener("load", runHeal, { once: true });
    });
  }

  /* ---------------- 3. Resolve Media Descriptor From Any Chat Bubble ---------------- */
  function extractTruncatedDataSrc(rawText) {
    const m = String(rawText || "").match(/"src"\s*:\s*"(data:[^"]+)/);
    if (!m) return "";
    const full = m[1];
    const c = full.indexOf(",");
    if (c < 0) return "";
    const head = full.slice(0, c + 1);
    const b64 = full.slice(c + 1).replace(/[^A-Za-z0-9+/=]/g, "");
    const vLen = b64.length - (b64.length % 4);
    return vLen > 120 ? (head + b64.slice(0, vLen)) : "";
  }

  function resolveMediaDescriptorFromBubble(bub, clickedMediaEl) {
    const mid = bub ? (bub.getAttribute("data-dm-id") || "") : "";
    const dms = (window._fpPeerHubApi && window._fpPeerHubApi.getDms) ? window._fpPeerHubApi.getDms() : [];
    const msg = dms.find(x => x && x.id === mid) || null;
    const raw = String((msg && msg.text) || "").replace(/^\[\[FP_REPLY:\{[\s\S]*?\}\]\]\s*/, "").trim();

    /* A. Standard complete [[FP_MEDIA:{...}]] */
    const cm = raw.match(COMPLETE_MED_RE);
    if (cm) {
      let meta = {};
      try { meta = JSON.parse(cm[1]); } catch (e) {}
      const name = meta.name || "Attachment";
      const kind = meta.kind || "file";
      return {
        msgId: mid,
        idbKey: meta.id || "",
        kind: kind,
        name: name,
        mime: meta.mime || inferMimeFromName(name, kind),
        size: Number(meta.size || 0),
        src: meta.src || (clickedMediaEl && clickedMediaEl.src) || "",
        isSalvaged: false,
        domImg: (clickedMediaEl && clickedMediaEl.tagName === "IMG") ? clickedMediaEl : (bub ? bub.querySelector("img") : null)
      };
    }

    /* B. Truncated [[FP_MEDIA:{... or Raw Base64 Photo */
    if (raw.includes("[[FP_MEDIA:{") || (raw.length > 240 && !/\s/.test(raw.slice(0, 200)))) {
      const name = (raw.match(/"name"\s*:\s*"([^"]+)"/) || [])[1] || "Recovered_Photo.jpg";
      const kind = (raw.match(/"kind"\s*:\s*"([^"]+)"/) || [])[1] || "image";
      const idbKey = (raw.match(/"id"\s*:\s*"([^"]+)"/) || [])[1] || "";
      const dataSrc = raw.includes("[[FP_MEDIA:{")
        ? extractTruncatedDataSrc(raw)
        : (`data:image/jpeg;base64,${raw.replace(/\s+/g, "").slice(0, raw.replace(/\s+/g, "").length - (raw.replace(/\s+/g, "").length % 4))}`);
      return {
        msgId: mid,
        idbKey: idbKey,
        kind: kind,
        name: name.includes(".") ? name : (name + ".jpg"),
        mime: inferMimeFromName(name, kind),
        size: 0,
        src: dataSrc || (clickedMediaEl && clickedMediaEl.src) || "",
        isSalvaged: true,
        domImg: (clickedMediaEl && clickedMediaEl.tagName === "IMG") ? clickedMediaEl : (bub ? bub.querySelector("img") : null)
      };
    }

    /* C. Fallback directly from clicked DOM <img> / <video> / <audio> */
    const mediaNode = clickedMediaEl || (bub && bub.querySelector("img,video,audio"));
    if (mediaNode && mediaNode.src) {
      const tag = mediaNode.tagName;
      const kind = tag === "VIDEO" ? "video" : (tag === "AUDIO" ? "audio" : "image");
      const name = mediaNode.getAttribute("alt") || (kind === "image" ? "Shared_Photo.jpg" : "Media_File");
      return {
        msgId: mid,
        idbKey: "",
        kind: kind,
        name: name,
        mime: inferMimeFromName(name, kind),
        size: 0,
        src: mediaNode.src,
        isSalvaged: mediaNode.classList.contains("fp-v47-salvage-img"),
        domImg: tag === "IMG" ? mediaNode : null
      };
    }
    return null;
  }

  /* Obtain a guaranteed, clean, valid typed Blob + Object URL for viewing & downloading */
  async function hydrateCleanBlobAndUrl(desc) {
    if (!desc) return null;
    const expectedMime = inferMimeFromName(desc.name, desc.kind);

    /* 1. Check local IndexedDB for original full-resolution Blob first */
    let rawIdbBlob = desc.idbKey ? await readIdbBlobV48(desc.idbKey) : null;
    if (rawIdbBlob) {
      const typedBlob = (!rawIdbBlob.type || rawIdbBlob.type === "application/octet-stream")
        ? new Blob([rawIdbBlob], { type: expectedMime })
        : rawIdbBlob;
      const objUrl = URL.createObjectURL(typedBlob);
      return {
        blob: typedBlob,
        viewUrl: objUrl,
        rawUrl: objUrl,
        httpUrl: /^https?:\/\//i.test(desc.src) ? desc.src : "",
        size: typedBlob.size,
        trimmedPx: 0
      };
    }

    /* 2. For Salvaged / Truncated Images: Re-encode through Canvas into a 100% valid JPEG Blob */
    if (desc.kind === "image" && (desc.isSalvaged || String(desc.src || "").startsWith("data:image/"))) {
      const cacheKey = desc.msgId ? ((desc.isSalvaged ? "salv_" : "img_") + desc.msgId) : "";
      const rec = await reconstructValidJpegFromImage(desc.domImg || desc.src, cacheKey, Boolean(desc.isSalvaged));
      if (rec && rec.cleanBlob) {
        return {
          blob: rec.cleanBlob,
          rawBlob: rec.rawBlob,
          viewUrl: rec.cleanUrl,
          rawUrl: rec.rawUrl,
          httpUrl: "",
          size: rec.cleanBlob.size,
          w: rec.w,
          h: rec.h,
          rawH: rec.rawH,
          trimmedPx: rec.trimmedPx || 0
        };
      }
    }

    /* 3. For non-image data: URLs (e.g. compact PDFs, voice notes, text files) */
    if (String(desc.src || "").startsWith("data:")) {
      const b = dataUrlToBlobSafe(desc.src, expectedMime);
      if (b) {
        const u = URL.createObjectURL(b);
        return { blob: b, viewUrl: u, rawUrl: u, httpUrl: "", size: b.size, trimmedPx: 0 };
      }
    }

    /* 4. For blob: URLs already in memory */
    if (String(desc.src || "").startsWith("blob:")) {
      try {
        const r = await fetch(desc.src);
        const b0 = await r.blob();
        const b = (!b0.type || b0.type === "application/octet-stream") ? new Blob([b0], { type: expectedMime }) : b0;
        const u = URL.createObjectURL(b);
        return { blob: b, viewUrl: u, rawUrl: u, httpUrl: "", size: b.size, trimmedPx: 0 };
      } catch (e) {
        return { blob: null, viewUrl: desc.src, rawUrl: desc.src, httpUrl: "", size: desc.size || 0, trimmedPx: 0 };
      }
    }

    /* 5. For https:// Cloud URLs (Supabase Storage CDN, etc.) */
    if (/^https?:\/\//i.test(desc.src || "")) {
      try {
        const r = await fetch(desc.src, { credentials: "omit", mode: "cors" });
        if (r.ok) {
          const b0 = await r.blob();
          const b = (!b0.type || b0.type === "application/octet-stream") ? new Blob([b0], { type: expectedMime }) : b0;
          const u = URL.createObjectURL(b);
          return { blob: b, viewUrl: u, rawUrl: u, httpUrl: desc.src, size: b.size, trimmedPx: 0 };
        }
      } catch (e) {}
      return { blob: null, viewUrl: desc.src, rawUrl: desc.src, httpUrl: desc.src, size: desc.size || 0, trimmedPx: 0 };
    }

    return null;
  }

  /* ---------------- 4. Guaranteed Cross-Platform File Downloader ---------------- */
  async function executeGuaranteedDownload(desc) {
    if (!desc) return;
    const hi = isHi();
    let cleanName = String(desc.name || "FasalPanna_Media").trim() || "download";
    if (desc.kind === "image" && !/\.(jpe?g|png|webp|gif|svg)$/i.test(cleanName)) {
      cleanName += ".jpg";
    }

    if (typeof showToast === "function") {
      showToast(hi ? `⬇ तैयार हो रहा है: ${cleanName}...` : `⬇ Preparing download: ${cleanName}...`);
    }

    const hydrated = await hydrateCleanBlobAndUrl(desc);
    if (hydrated && hydrated.blob) {
      const dlBlob = (visState.useRawFrame && hydrated.rawBlob) ? hydrated.rawBlob : hydrated.blob;
      const objUrl = URL.createObjectURL(dlBlob);
      const a = document.createElement("a");
      a.style.display = "none";
      a.href = objUrl;
      a.download = cleanName;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        a.remove();
        URL.revokeObjectURL(objUrl);
      }, 18000);
      if (typeof showToast === "function") {
        showToast(hi ? `✓ डाउनलोड हो गया: ${cleanName}` : `✓ Downloaded: ${cleanName}`);
      }
      return;
    }

    if (hydrated && hydrated.httpUrl) {
      window.open(hydrated.httpUrl, "_blank", "noopener");
      return;
    }

    if (typeof showToast === "function") {
      showToast(hi
        ? "⚠️ इस पुरानी फ़ाइल का क्लाउड डेटा उपलब्ध नहीं है — कृपया 1-Time Supabase Bucket SQL चलाकर दोबारा भेजें"
        : "⚠️ Legacy attachment had no cloud payload — run 1-Time Supabase Bucket SQL and re-send once");
    }
  }

  /* ---------------- 5. Full-Screen Interactive Screen Visualiser (#fpVisualiserV48) ---------------- */
  function ensureVisualiserDOM() {
    if (document.getElementById("fpVisualiserV48")) return;
    const host = document.createElement("div");
    host.style.display = "contents";
    host.innerHTML = `
      <div id="fpVisualiserV48" role="dialog" aria-modal="true" aria-label="Media & Document Visualiser">
        <header class="fpvis-hdr">
          <div class="fpvis-meta">
            <div class="fpvis-title" id="fpvisTitle">🖼️ Visualiser</div>
            <div class="fpvis-sub" id="fpvisSub"></div>
          </div>
          <div class="fpvis-toolbar" id="fpvisToolbar"></div>
          <div class="fpvis-acts">
            <button type="button" class="fpvis-btn" id="fpvisNewTabBtn" title="Open in New Browser Tab">↗ <span class="fpvis-hide-xs">New Tab</span></button>
            <button type="button" class="fpvis-btn pri" id="fpvisDlBtn">⬇ <span>Download</span></button>
            <button type="button" class="fpvis-btn close" id="fpvisCloseBtn" aria-label="Close">✕</button>
          </div>
        </header>
        <div class="fpvis-stage" id="fpvisStage"></div>
      </div>
    `;
    document.body.appendChild(host);

    const closeVis = () => {
      const m = document.getElementById("fpVisualiserV48");
      if (!m || !m.classList.contains("open")) return;
      m.classList.remove("open");
      const st = document.getElementById("fpvisStage");
      if (st) st.innerHTML = "";
    };

    document.getElementById("fpvisCloseBtn")?.addEventListener("click", closeVis);
    document.getElementById("fpVisualiserV48")?.addEventListener("click", e => {
      if (e.target.id === "fpvisStage" || e.target.classList.contains("fpvis-img-canvas")) {
        closeVis();
      }
    });
    document.addEventListener("keydown", e => {
      if (e.key === "Escape" && document.getElementById("fpVisualiserV48")?.classList.contains("open")) {
        e.stopPropagation();
        closeVis();
      }
    }, true);
  }

  function applyImageTransformUI() {
    const img = document.getElementById("fpvisActiveImg");
    const lbl = document.getElementById("fpvisZoomLbl");
    if (lbl) lbl.textContent = `${Math.round(visState.zoom * 100)}%`;
    if (!img) return;
    img.style.transform = `translate3d(${visState.panX}px, ${visState.panY}px, 0) scale(${visState.zoom}) rotate(${visState.rot}deg)`;
    img.style.cursor = visState.zoom > 1.02 ? (visState.dragging ? "grabbing" : "grab") : "zoom-in";
  }

  function buildCsvTablePreviewHtml(csvText) {
    const lines = String(csvText || "").split(/\r?\n/).filter(l => l.trim().length > 0).slice(0, 120);
    if (!lines.length) return `<div class="fpdr-text">${esc(csvText)}</div>`;
    const parseRow = row => {
      const out = [];
      let cur = "", inQ = false;
      for (let i = 0; i < row.length; i++) {
        const ch = row[i];
        if (ch === '"') { inQ = !inQ; continue; }
        if (ch === "," && !inQ) { out.push(cur); cur = ""; continue; }
        cur += ch;
      }
      out.push(cur);
      return out;
    };
    const hdr = parseRow(lines[0]);
    const body = lines.slice(1).map(parseRow);
    return `
      <div class="fpvis-table-wrap">
        <table class="fpvis-table">
          <thead><tr>${hdr.map(h => `<th>${esc(h)}</th>`).join("")}</tr></thead>
          <tbody>${body.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody>
        </table>
      </div>`;
  }

  async function openUniversalVisualiser(desc) {
    if (!desc) return;
    ensureVisualiserDOM();
    const hi = isHi();
    const modal   = document.getElementById("fpVisualiserV48");
    const titleEl = document.getElementById("fpvisTitle");
    const subEl   = document.getElementById("fpvisSub");
    const toolEl  = document.getElementById("fpvisToolbar");
    const stageEl = document.getElementById("fpvisStage");
    const dlBtn   = document.getElementById("fpvisDlBtn");
    const tabBtn  = document.getElementById("fpvisNewTabBtn");

    visState.zoom = 1;
    visState.rot  = 0;
    visState.panX = 0;
    visState.panY = 0;
    visState.useRawFrame = false;
    visState.pdfUseGview = false;

    const ext = (String(desc.name || "").split(".").pop() || "").toLowerCase();
    const isPdf = ext === "pdf" || String(desc.mime || "").includes("pdf");
    const isImg = desc.kind === "image" || String(desc.mime || "").startsWith("image/");
    const isVid = desc.kind === "video" || String(desc.mime || "").startsWith("video/");
    const isAud = desc.kind === "audio" || String(desc.mime || "").startsWith("audio/");
    const isCsv = ext === "csv" || String(desc.mime || "").includes("csv");
    const isTxt = isCsv || ["txt", "json", "md", "log"].includes(ext) || String(desc.mime || "").startsWith("text/");

    titleEl.textContent = `${isPdf ? "📕" : (isImg ? "🖼️" : (isVid ? "🎬" : (isAud ? "🎙️" : "📄")))} ${desc.name}`;
    subEl.textContent   = hi ? "⏳ लोड हो रहा है..." : "⏳ Preparing high-clarity view...";
    toolEl.innerHTML    = "";
    stageEl.innerHTML   = `<div class="fpvis-loader">⏳ ${hi ? "स्क्रीन पर खोल रहे हैं..." : "Opening on screen..."}</div>`;
    modal.classList.add("open");

    const hydrated = await hydrateCleanBlobAndUrl(desc);
    visState.currentEntry = hydrated;

    dlBtn.onclick = () => executeGuaranteedDownload(desc);

    const openableUrl = (hydrated && (hydrated.viewUrl || hydrated.httpUrl)) || "";
    if (openableUrl && !openableUrl.startsWith("data:")) {
      tabBtn.style.display = "inline-flex";
      tabBtn.onclick = () => window.open(openableUrl, "_blank", "noopener");
    } else {
      tabBtn.style.display = "none";
    }

    if (!hydrated || (!hydrated.viewUrl && !hydrated.httpUrl)) {
      subEl.textContent = hi ? "क्लाउड लिंक अनुपलब्ध" : "No cloud payload attached";
      stageEl.innerHTML = `
        <div class="fpvis-empty-card">
          <div style="font-size:2.3rem">📎</div>
          <h3>${esc(desc.name)}</h3>
          <p>${hi
            ? "यह पुरानी फ़ाइल बिना Supabase Storage बकेट के भेजी गई थी इसलिए दूसरे डिवाइस के लिए क्लाउड लिंक खाली रह गया। Supabase Setup में 'Copy 1-Time SQL' चलाकर फ़ाइल दोबारा भेजें — तुरंत यहीं खुलेगी और डाउनलोड होगी!"
            : "This older attachment was sent before the Supabase Storage bucket was active, so its cloud URL was empty. Run the 1-Time Bucket SQL in Supabase Setup and re-send once to visualise & download across all devices."}</p>
        </div>`;
      return;
    }

    const sizeLbl = hydrated.size ? fmtBytes(hydrated.size) : "";

    /* A. Interactive Full-Screen Photo Visualiser (Zoom, Pan, Rotate, Restored/Raw Toggle) */
    if (isImg) {
      const hasTrimToggle = Boolean(hydrated.trimmedPx && hydrated.trimmedPx > 0 && hydrated.rawUrl);
      toolEl.innerHTML = `
        <button type="button" class="fpvis-tbtn" id="fpvisZoomOut" title="Zoom Out">－</button>
        <button type="button" class="fpvis-tbtn" id="fpvisZoomReset" title="Reset Zoom"><span id="fpvisZoomLbl">100%</span></button>
        <button type="button" class="fpvis-tbtn" id="fpvisZoomIn" title="Zoom In">＋</button>
        <button type="button" class="fpvis-tbtn" id="fpvisRotBtn" title="Rotate 90°">↻</button>
        ${hasTrimToggle ? `<button type="button" class="fpvis-tbtn on" id="fpvisTrimToggle" title="Toggle Auto-Trimmed vs Raw Frame">✨ ${hi ? "क्लीन फ़ोटो" : "Clean Crop"}</button>` : ""}
      `;

      stageEl.innerHTML = `
        <div class="fpvis-img-canvas" id="fpvisImgCanvas">
          <img id="fpvisActiveImg" src="${esc(hydrated.viewUrl)}" alt="${esc(desc.name)}" draggable="false">
        </div>
      `;

      const activeImg = document.getElementById("fpvisActiveImg");
      const updateImgMetaLine = () => {
        const w = activeImg.naturalWidth || hydrated.w || 0;
        const h = activeImg.naturalHeight || hydrated.h || 0;
        const parts = [];
        if (w && h) parts.push(`${w} × ${h} px`);
        if (sizeLbl) parts.push(sizeLbl);
        if (desc.isSalvaged) parts.push(hi ? "✓ रिकवर व वैध JPEG" : "✓ Restored Valid JPEG");
        subEl.textContent = parts.join(" • ");
      };
      if (activeImg.complete) updateImgMetaLine();
      else activeImg.addEventListener("load", updateImgMetaLine);

      const clampZoom = z => Math.max(0.5, Math.min(5, Math.round(z * 100) / 100));
      document.getElementById("fpvisZoomOut")?.addEventListener("click", () => {
        visState.zoom = clampZoom(visState.zoom - 0.25);
        if (visState.zoom <= 1) { visState.panX = 0; visState.panY = 0; }
        applyImageTransformUI();
      });
      document.getElementById("fpvisZoomIn")?.addEventListener("click", () => {
        visState.zoom = clampZoom(visState.zoom + 0.35);
        applyImageTransformUI();
      });
      document.getElementById("fpvisZoomReset")?.addEventListener("click", () => {
        visState.zoom = 1; visState.rot = 0; visState.panX = 0; visState.panY = 0;
        applyImageTransformUI();
      });
      document.getElementById("fpvisRotBtn")?.addEventListener("click", () => {
        visState.rot = (visState.rot + 90) % 360;
        applyImageTransformUI();
      });
      document.getElementById("fpvisTrimToggle")?.addEventListener("click", e => {
        visState.useRawFrame = !visState.useRawFrame;
        const btn = e.currentTarget;
        btn.classList.toggle("on", !visState.useRawFrame);
        btn.textContent = visState.useRawFrame ? (hi ? "🖼️ मूल फ्रेम" : "🖼️ Raw Frame") : (hi ? "✨ क्लीन फ़ोटो" : "✨ Clean Crop");
        activeImg.src = visState.useRawFrame ? hydrated.rawUrl : hydrated.viewUrl;
      });

      /* Wheel zoom, double-click zoom & drag-to-pan */
      const canvasWrap = document.getElementById("fpvisImgCanvas");
      canvasWrap?.addEventListener("wheel", e => {
        e.preventDefault();
        const delta = e.deltaY < 0 ? 0.22 : -0.22;
        visState.zoom = clampZoom(visState.zoom + delta);
        if (visState.zoom <= 1) { visState.panX = 0; visState.panY = 0; }
        applyImageTransformUI();
      }, { passive: false });

      activeImg?.addEventListener("dblclick", e => {
        e.stopPropagation();
        if (visState.zoom > 1.05) {
          visState.zoom = 1; visState.panX = 0; visState.panY = 0;
        } else {
          visState.zoom = 2.4;
        }
        applyImageTransformUI();
      });

      activeImg?.addEventListener("pointerdown", e => {
        if (visState.zoom <= 1.02) return;
        e.preventDefault();
        visState.dragging = true;
        visState.startX = e.clientX - visState.panX;
        visState.startY = e.clientY - visState.panY;
        activeImg.setPointerCapture?.(e.pointerId);
        applyImageTransformUI();
      });
      activeImg?.addEventListener("pointermove", e => {
        if (!visState.dragging) return;
        visState.panX = e.clientX - visState.startX;
        visState.panY = e.clientY - visState.startY;
        applyImageTransformUI();
      });
      const endPan = () => {
        if (!visState.dragging) return;
        visState.dragging = false;
        applyImageTransformUI();
      };
      activeImg?.addEventListener("pointerup", endPan);
      activeImg?.addEventListener("pointercancel", endPan);
      return;
    }

    /* B. Full-Screen Video / Audio Player */
    if (isVid || isAud) {
      subEl.textContent = [isVid ? "HD Video Player" : "Audio Voice Note", sizeLbl].filter(Boolean).join(" • ");
      stageEl.innerHTML = isVid
        ? `<div class="fpvis-img-canvas"><video src="${esc(hydrated.viewUrl)}" controls autoplay playsinline style="max-width:94vw;max-height:calc(100dvh - 110px);border-radius:12px;background:#000"></video></div>`
        : `<div class="fpvis-empty-card"><div style="font-size:2.4rem">🎙️</div><h3>${esc(desc.name)}</h3><audio src="${esc(hydrated.viewUrl)}" controls autoplay style="width:min(360px,82vw);margin-top:10px"></audio></div>`;
      return;
    }

    /* C. CSV / TXT / JSON Document Visualiser */
    if (isTxt && hydrated.blob) {
      try {
        const textContent = (await hydrated.blob.text()).slice(0, 180000);
        subEl.textContent = [isCsv ? "Tabular CSV Preview" : "Text Document", sizeLbl].filter(Boolean).join(" • ");
        stageEl.innerHTML = isCsv ? buildCsvTablePreviewHtml(textContent) : `<div class="fpdr-text">${esc(textContent)}</div>`;
        return;
      } catch (e) {}
    }

    /* D. Guaranteed Inline PDF Visualiser (Enforced application/pdf Blob + Mobile Engine Switcher) */
    if (isPdf) {
      const isAndroid = /Android/i.test(navigator.userAgent || "");
      const hasHttp = Boolean(hydrated.httpUrl);
      visState.pdfUseGview = Boolean(isAndroid && hasHttp && !hydrated.blob);
      subEl.textContent = ["PDF Document", sizeLbl].filter(Boolean).join(" • ");

      const renderPdfStage = () => {
        if (visState.pdfUseGview && hasHttp) {
          const gUrl = `https://docs.google.com/gview?embedded=1&url=${encodeURIComponent(hydrated.httpUrl)}`;
          stageEl.innerHTML = `<iframe class="fpdr-frame" src="${esc(gUrl)}" allow="fullscreen"></iframe>`;
        } else {
          stageEl.innerHTML = `<embed class="fpdr-frame" src="${esc(hydrated.viewUrl)}#toolbar=1&navpanes=0" type="application/pdf">`;
        }
      };

      if (hasHttp) {
        toolEl.innerHTML = `<button type="button" class="fpvis-tbtn" id="fpvisPdfEngineBtn">🔄 ${hi ? "व्यूअर बदलें" : "Switch PDF Viewer"}</button>`;
        document.getElementById("fpvisPdfEngineBtn")?.addEventListener("click", () => {
          visState.pdfUseGview = !visState.pdfUseGview;
          renderPdfStage();
        });
      }
      renderPdfStage();
      return;
    }

    /* E. Office Documents (.docx, .xlsx, .pptx) & Generic Attachments */
    if (hydrated.httpUrl && ["doc", "docx", "xls", "xlsx", "ppt", "pptx"].includes(ext)) {
      subEl.textContent = ["Office Document Preview", sizeLbl].filter(Boolean).join(" • ");
      const offUrl = `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(hydrated.httpUrl)}`;
      stageEl.innerHTML = `<iframe class="fpdr-frame" src="${esc(offUrl)}"></iframe>`;
      return;
    }

    subEl.textContent = [ext.toUpperCase() || "Document", sizeLbl].filter(Boolean).join(" • ");
    stageEl.innerHTML = `<iframe class="fpdr-frame" src="${esc(hydrated.viewUrl)}"></iframe>`;
  }

  /* ---------------- 6. Capture-Phase Delegated Click Router on #fpPeerHubModal ---------------- */
  function installCaptureMediaClickRouter() {
    if (document._v48MediaRouterInstalled) return;
    document._v48MediaRouterInstalled = true;

    document.addEventListener("click", e => {
      const t = e.target && e.target.nodeType === 1 ? e.target : (e.target ? e.target.parentElement : null);
      if (!t || !t.closest("#fpPeerHubModal")) return;

      /* 1. Download Button Hit */
      const dlHit = t.closest("[data-fp-dl], [data-v45-dl], .fp-dm-fdl");
      if (dlHit) {
        const bub = dlHit.closest(".fp-ph-bubble[data-dm-id]");
        if (!bub) return;
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        const desc = resolveMediaDescriptorFromBubble(bub, null);
        executeGuaranteedDownload(desc);
        return;
      }

      /* 2. View / Read / Image Click Hit */
      const viewBtnHit = t.closest("[data-fp-view], [data-v45-read]");
      const imgHit = t.closest(".fp-v47-salvage-img, .fp-v45-imgwrap img, .fp-dm-img");
      const hitEl = viewBtnHit || imgHit;
      if (hitEl) {
        const bub = hitEl.closest(".fp-ph-bubble[data-dm-id]");
        if (!bub) return;
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        const desc = resolveMediaDescriptorFromBubble(bub, imgHit || null);
        openUniversalVisualiser(desc);
      }
    }, true);
  }

  function attachSalvageHealObserver() {
    const modal = document.getElementById("fpPeerHubModal");
    if (!modal || modal._v48HealObs) return;
    modal._v48HealObs = true;
    let raf = 0;
    const schedule = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        if (modal.classList.contains("open")) healSalvagedImagesInStream();
      });
    };
    new MutationObserver(schedule).observe(modal, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
    schedule();
  }

  function bootV48() {
    ensureVisualiserDOM();
    installCaptureMediaClickRouter();
    attachSalvageHealObserver();
    setTimeout(attachSalvageHealObserver, 400);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => setTimeout(bootV48, 60));
  else setTimeout(bootV48, 60);
})();

/* =======================================================================
   FASAL PANNA v49.0 — PROGRESSIVE-DISCLOSURE SMOOTH POST & REEL COMPOSER:
   1-PILL CROP/TOPIC CONTEXT, SEGMENTED INTENTS, AUTO-HIDING IDEAS,
   MEDIA-ONLY FORMAT BAR, COLLAPSIBLE LINK DRAWER & AUTO-SAVED DRAFTS
   ======================================================================= */
(function initFasalPannaV49SmoothComposerStudio() {
  const DRAFT_KEY    = "fp_vs_composer_draft_v49";
  const QUICK_TAGS   = ["#RabiCrop", "#Wheat", "#Mustard", "#Tomato", "#IPM", "#MandiBhav", "#SoilHealth", "#AgriTech"];
  const QUICK_EMOJIS = ["🌾", "🌱", "🚜", "🌦️", "💧", "🍅", "🌼", "🐛", "🧪", "📈", "✅", "🙏", "🔥", "💡", "🤝", "📍"];

  let ctxDrawerOpen  = false;
  let linkDrawerOpen = false;
  let fmtPillsOpen   = false;
  let ideasForcedOn  = false;
  let quickPopMode   = ""; // "" | "tags" | "emoji"
  let draftTimer     = null;

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function isHi() {
    if (window.fpIndicLang && window.fpIndicLang.getMeta) {
      return window.fpIndicLang.getMeta().base === "hi";
    }
    return (typeof lang !== "undefined" && lang === "hi");
  }

  function autoGrowTextarea(ta) {
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = Math.min(240, Math.max(110, ta.scrollHeight)) + "px";
  }

  function hasMediaAttached() {
    const mBox = document.getElementById("vsMediaPrevBox");
    return Boolean(mBox && mBox.style.display !== "none" && mBox.innerHTML.trim().length > 0);
  }

  function hasSongAttached() {
    const sBox = document.getElementById("vsMusicPrevBox");
    return Boolean(sBox && sBox.style.display !== "none" && sBox.innerHTML.trim().length > 0);
  }

  function hasPollOpen() {
    const pBox = document.getElementById("vsPollBuilderBox");
    return Boolean(pBox && pBox.style.display !== "none");
  }

  function syncComposerDynamicState() {
    const sheet = document.getElementById("vsComposeSheet");
    if (!sheet) return;
    const hi = isHi();

    /* 1. Sync Author Identity & Crop/Topic Context Summary Pill */
    const prof = (window.fpVadSambad && window.fpVadSambad.getProfile) ? window.fpVadSambad.getProfile() : null;
    if (prof && prof.name) {
      const avEl = document.getElementById("vsV49UserAv");
      const nmEl = document.getElementById("vsV49UserName");
      const hdEl = document.getElementById("vsV49UserHandle");
      if (avEl && prof.avatar) avEl.src = prof.avatar;
      if (nmEl) nmEl.textContent = prof.name;
      const h = (window.fpVadSambad.normalizeHandle)
        ? window.fpVadSambad.normalizeHandle(prof.username, prof.name, prof.uid)
        : (prof.username || "member");
      if (hdEl) hdEl.textContent = "@" + h;
    }

    const cropSel  = document.getElementById("vsCompCrop");
    const topicSel = document.getElementById("vsCompTopic");
    const ctxLbl   = document.getElementById("vsV49CtxText");
    const cropLbl  = document.getElementById("vsV49LblCrop");
    const topicLbl = document.getElementById("vsV49LblTopic");
    if (cropLbl)  cropLbl.textContent  = hi ? "🌱 फ़सल चुनें" : "🌱 Crop Focus";
    if (topicLbl) topicLbl.textContent = hi ? "📂 विषय चुनें" : "📂 Topic";

    if (cropSel && topicSel && ctxLbl) {
      const cTxt = (cropSel.options[cropSel.selectedIndex]?.textContent || (hi ? "🌱 सभी फ़सलें" : "🌱 All Crops"))
        .replace(/\s*\([^)]*\)/g, "").trim();
      const tTxt = (topicSel.options[topicSel.selectedIndex]?.textContent || "🌾 Yield & Soil").trim();
      ctxLbl.textContent = `${cTxt} · ${tTxt}`;
    }

    /* 2. Sync Intent-Aware Placeholder & Dynamic Primary Publish CTA */
    const ta = document.getElementById("vsCompText");
    const intentVal = document.getElementById("vsCompIntent")?.value || "hack";
    const pubBtn = document.getElementById("vsPublishBtn");
    const isEditing = /Edit|संपादित|Save|सेव/i.test(document.getElementById("vsCompTitle")?.textContent || "");

    if (ta) {
      const phMapEn = {
        hack:   "Share a practical field tip, spray schedule, or crop result... Type @ to mention peers or #tags",
        advice: "Ask fellow farmers & agronomists a field question... (attach a crop photo for faster diagnosis)",
        trial:  "Share variety performance, input comparison, or yield data from your plot...",
        collab: "Looking for FPO buyers, seed partners, or local agri collaboration? Share details..."
      };
      const phMapHi = {
        hack:   "खेत का सफल अनुभव, स्प्रे शेड्यूल या फ़सल टिप साझा करें... (@ से साथी टैग करें)",
        advice: "साथी किसानों व विशेषज्ञों से फ़सल से जुड़ा सवाल पूछें... (त्वरित पहचान हेतु फोटो जोड़ें)",
        trial:  "अपने खेत की किस्म, खाद-स्प्रे तुलना या उत्पादन डेटा साझा करें...",
        collab: "FPO, मंडी खरीदार या कृषि सहयोग हेतु विवरण लिखें..."
      };
      ta.placeholder = (hi ? phMapHi[intentVal] : phMapEn[intentVal]) || phMapEn.hack;
    }

    const mediaOn = hasMediaAttached();
    const songOn  = hasSongAttached();
    const pollOn  = hasPollOpen();
    const linkInp = document.getElementById("vsVidLinkInp");
    const linkOn  = Boolean(linkInp && linkInp.value.trim().length > 0);

    if (pubBtn && !pubBtn.disabled && !isEditing) {
      const isVidAttached = Boolean(document.querySelector("#vsMediaPrevBox video, #vsMediaPrevBox iframe")) || linkOn;
      if (isVidAttached) pubBtn.textContent = hi ? "🎬 रील प्रकाशित करें" : "🎬 Publish Reel";
      else if (pollOn)   pubBtn.textContent = hi ? "📊 पोल प्रकाशित करें" : "📊 Publish Poll";
      else if (intentVal === "advice") pubBtn.textContent = hi ? "❓ सवाल पूछें" : "❓ Post Question";
      else pubBtn.textContent = hi ? "🚀 पोस्ट प्रकाशित करें" : "🚀 Publish Post";
    }

    /* 3. Helper Labels, Character Counter & Auto-Collapsing Idea Starters */
    const mBtn = document.getElementById("vsV49MentionBtn");
    const tBtn = document.getElementById("vsV49TagBtn");
    const eBtn = document.getElementById("vsV49EmojiBtn");
    if (mBtn) mBtn.textContent = hi ? "@ टैग" : "@ Mention";
    if (tBtn) tBtn.textContent = hi ? "# विषय" : "# Tag";
    if (eBtn) eBtn.textContent = hi ? "😊 इमोजी" : "😊 Emoji";

    const len = (ta?.value || "").length;
    const cntEl = document.getElementById("vsV49CharCnt");
    if (cntEl) {
      cntEl.textContent = `${len} / 1800`;
      cntEl.classList.toggle("warn", len > 1550);
    }

    const startersBar = document.getElementById("vsPromptStartersV42");
    const ideasBtn = document.getElementById("vsV49IdeasBtn");
    const hasContentStarted = len > 0 || mediaOn || pollOn || songOn || linkOn;
    const shouldCollapseIdeas = hasContentStarted && !ideasForcedOn;

    if (startersBar) {
      const edCard = document.getElementById("vsV49EditorCard");
      if (edCard && startersBar.parentElement === edCard) {
        edCard.insertAdjacentElement("beforebegin", startersBar);
      }
      if (!startersBar.querySelector(".vs-v49-sug-prefix")) {
        const pref = document.createElement("span");
        pref.className = "vs-v49-sug-prefix";
        pref.textContent = hi ? "💡 सुझाव:" : "💡 Suggestions:";
        startersBar.insertBefore(pref, startersBar.firstChild);
      } else {
        startersBar.querySelector(".vs-v49-sug-prefix").textContent = hi ? "💡 सुझाव:" : "💡 Suggestions:";
      }
      startersBar.classList.toggle("v49-collapsed", shouldCollapseIdeas);
    }
    if (ideasBtn) {
      ideasBtn.style.display = hasContentStarted ? "inline-flex" : "none";
      ideasBtn.classList.toggle("on", ideasForcedOn);
      ideasBtn.textContent = hi ? "✨ सुझाव" : "✨ Ideas";
    }

    /* 4. Progressive-Disclosure Format Studio (#vsFormatStudioV38) — Only Visible When Media Attached! */
    const fmtStudio = document.getElementById("vsFormatStudioV38");
    const mediaBox  = document.getElementById("vsMediaPrevBox");
    if (fmtStudio && mediaBox) {
      if (fmtStudio.previousElementSibling !== mediaBox) {
        mediaBox.insertAdjacentElement("afterend", fmtStudio);
      }
      fmtStudio.classList.toggle("v49-has-media", mediaOn);
      fmtStudio.classList.toggle("v49-fmt-open", fmtPillsOpen);
      const activePill = fmtStudio.querySelector(".vs-fmt-pill.on")?.textContent?.trim() || "4:5 Portrait";
      const specTxt = (document.getElementById("vsFmtRecSpec")?.textContent || "1080×1350 px").split("•")[0].trim();
      const hdrSpan = fmtStudio.querySelector(".vs-fmt-hdr span");
      if (hdrSpan) {
        hdrSpan.textContent = `📐 ${hi ? "आकार" : "Format"}: ${activePill} (${specTxt} • HD) ${fmtPillsOpen ? "▴" : "▾"}`;
      }
      if (!fmtStudio._v49HdrWired) {
        fmtStudio._v49HdrWired = true;
        fmtStudio.querySelector(".vs-fmt-hdr")?.addEventListener("click", () => {
          fmtPillsOpen = !fmtPillsOpen;
          fmtStudio.classList.toggle("v49-fmt-open", fmtPillsOpen);
          syncComposerDynamicState();
        });
        fmtStudio.querySelectorAll(".vs-fmt-pill").forEach(p => {
          p.addEventListener("click", () => setTimeout(syncComposerDynamicState, 20));
        });
      }
    }

    /* 5. Highlight Active Attachment Dock Buttons */
    const linkToggleBtn = document.getElementById("vsV49LinkBtn");
    if (linkToggleBtn) {
      const sp = linkToggleBtn.querySelector("span");
      if (sp) sp.textContent = hi ? "लिंक" : "Link";
      linkToggleBtn.classList.toggle("v49-active", linkDrawerOpen || linkOn);
    }
    if (linkOn && !linkDrawerOpen) {
      linkDrawerOpen = true;
      document.getElementById("vsV49LinkDrawer")?.classList.add("open");
    }
    document.getElementById("vsPickMusicBtn")?.classList.toggle("v49-active", songOn);
    document.getElementById("vsTogglePollBtn")?.classList.toggle("v49-active", pollOn);
    const cibBtns = sheet.querySelectorAll(".vs-comp-icon-grid .vs-cibtn");
    const isVid = Boolean(document.querySelector("#vsMediaPrevBox video, #vsMediaPrevBox iframe"));
    const isImg = Boolean(document.querySelector("#vsMediaPrevBox img"));
    if (cibBtns[0]) cibBtns[0].classList.toggle("v49-active", isImg);
    if (cibBtns[1]) cibBtns[1].classList.toggle("v49-active", isVid);
  }

  /* ---------------- Auto-Save & Restore Local Text Drafts ---------------- */
  function saveDraftDebounced() {
    clearTimeout(draftTimer);
    draftTimer = setTimeout(() => {
      const titleTxt = document.getElementById("vsCompTitle")?.textContent || "";
      if (/Edit|संपादित/i.test(titleTxt)) return;
      const txt = (document.getElementById("vsCompText")?.value || "");
      const link = (document.getElementById("vsVidLinkInp")?.value || "").trim();
      const badge = document.getElementById("vsV49DraftBadge");
      if (!txt.trim() && !link) {
        try { localStorage.removeItem(DRAFT_KEY); } catch (e) {}
        badge?.classList.remove("show");
        return;
      }
      const payload = {
        text: txt,
        link: link,
        topic: document.getElementById("vsCompTopic")?.value || "yield",
        crop: document.getElementById("vsCompCrop")?.value || "",
        intent: document.getElementById("vsCompIntent")?.value || "hack",
        ts: Date.now()
      };
      try { localStorage.setItem(DRAFT_KEY, JSON.stringify(payload)); } catch (e) {}
      if (badge) {
        badge.classList.add("show");
        const lbl = document.getElementById("vsV49DraftTxt");
        if (lbl) lbl.textContent = isHi() ? "✓ ड्राफ़्ट सेव" : "✓ Draft saved";
      }
    }, 320);
  }

  function restoreDraftIfEmpty() {
    const titleTxt = document.getElementById("vsCompTitle")?.textContent || "";
    if (/Edit|संपादित/i.test(titleTxt)) return;
    const ta = document.getElementById("vsCompText");
    if (!ta || ta.value.trim().length > 0 || hasMediaAttached() || hasPollOpen()) return;
    try {
      const d = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null");
      if (!d || (!d.text && !d.link)) return;
      ta.value = d.text || "";
      if (d.topic && document.getElementById("vsCompTopic")) document.getElementById("vsCompTopic").value = d.topic;
      if (d.crop != null && document.getElementById("vsCompCrop")) document.getElementById("vsCompCrop").value = d.crop;
      if (d.intent) {
        document.querySelector(`#vsIntentChipsBar [data-ipick="${d.intent}"]`)?.click();
      }
      if (d.link && document.getElementById("vsVidLinkInp")) {
        document.getElementById("vsVidLinkInp").value = d.link;
        linkDrawerOpen = true;
        document.getElementById("vsV49LinkDrawer")?.classList.add("open");
      }
      autoGrowTextarea(ta);
      const badge = document.getElementById("vsV49DraftBadge");
      const lbl = document.getElementById("vsV49DraftTxt");
      if (badge && lbl) {
        lbl.textContent = isHi() ? "📝 ड्राफ़्ट वापस आया" : "📝 Draft restored";
        badge.classList.add("show");
      }
    } catch (e) {}
  }

  function clearSavedDraft(clearInputs) {
    try { localStorage.removeItem(DRAFT_KEY); } catch (e) {}
    document.getElementById("vsV49DraftBadge")?.classList.remove("show");
    if (clearInputs) {
      const ta = document.getElementById("vsCompText");
      const lnk = document.getElementById("vsVidLinkInp");
      if (ta) { ta.value = ""; autoGrowTextarea(ta); ta.focus(); }
      if (lnk) lnk.value = "";
      syncComposerDynamicState();
    }
  }
  window._fpClearComposerDraftV49 = () => clearSavedDraft(false);

  function insertAtCursor(ta, snippet) {
    if (!ta) return;
    const st = ta.selectionStart != null ? ta.selectionStart : ta.value.length;
    const en = ta.selectionEnd != null ? ta.selectionEnd : ta.value.length;
    const before = ta.value.slice(0, st);
    const pad = (before.length > 0 && !/\s$/.test(before) && (snippet.startsWith("@") || snippet.startsWith("#"))) ? " " : "";
    const ins = pad + snippet;
    ta.value = before + ins + ta.value.slice(en);
    const nextPos = st + ins.length;
    ta.focus();
    ta.setSelectionRange(nextPos, nextPos);
    ta.dispatchEvent(new Event("input", { bubbles: true }));
    requestAnimationFrame(() => {
      ta.dispatchEvent(new KeyboardEvent("keyup", { bubbles: true }));
    });
  }

  function renderQuickPopover() {
    const pop = document.getElementById("vsV49QuickPop");
    const ta  = document.getElementById("vsCompText");
    if (!pop) return;
    document.getElementById("vsV49TagBtn")?.classList.toggle("on", quickPopMode === "tags");
    document.getElementById("vsV49EmojiBtn")?.classList.toggle("on", quickPopMode === "emoji");

    if (!quickPopMode) {
      pop.classList.remove("open");
      pop.innerHTML = "";
      return;
    }
    const list = quickPopMode === "tags" ? QUICK_TAGS : QUICK_EMOJIS;
    pop.classList.add("open");
    pop.innerHTML = list.map(item =>
      `<button type="button" class="vs-v49-qitem" data-v49-ins="${esc(item)}">${esc(item)}</button>`
    ).join("");
    pop.querySelectorAll("[data-v49-ins]").forEach(b => {
      b.addEventListener("click", e => {
        e.stopPropagation();
        const val = b.getAttribute("data-v49-ins") || "";
        insertAtCursor(ta, quickPopMode === "tags" ? (val + " ") : val);
      });
    });
  }

  /* ---------------- Restructure Existing #vsComposeSheet Once (Zero Listener Loss!) ---------------- */
  function upgradeComposeSheetDOM() {
    const sheetModal = document.getElementById("vsComposeSheet");
    const box = sheetModal?.querySelector(".sheet");
    const ta = document.getElementById("vsCompText");
    if (!sheetModal || !box || !ta || sheetModal.classList.contains("vs-v49-ready")) return;

    sheetModal.classList.add("vs-v49-ready");

    /* 1. Enhance Header with Auto-Saved Draft Pill */
    const hdr = box.querySelector(".sheet-hdr");
    const titleEl = document.getElementById("vsCompTitle");
    if (hdr && titleEl) {
      const wrap = document.createElement("div");
      wrap.className = "vs-v49-hdr-wrap";
      hdr.insertBefore(wrap, titleEl);
      wrap.appendChild(titleEl);
      wrap.insertAdjacentHTML("beforeend", `
        <span class="vs-v49-draft-badge" id="vsV49DraftBadge">
          <span id="vsV49DraftTxt">✓ Draft saved</span>
          <button type="button" class="vs-v49-draft-clr" id="vsV49DraftClrBtn">Clear</button>
        </span>
      `);
      document.getElementById("vsV49DraftClrBtn")?.addEventListener("click", () => clearSavedDraft(true));
    }

    /* 2. Author Identity Row + 1-Tap Crop/Topic Summary Pill & Collapsible Drawer */
    const intentBar = document.getElementById("vsIntentChipsBar");
    const formGrid = document.getElementById("vsCompTopic")?.closest(".form-grid");
    const cropSelEl = document.getElementById("vsCompCrop");
    const topicSelEl = document.getElementById("vsCompTopic");

    if (cropSelEl && cropSelEl.parentElement && !document.getElementById("vsV49LblCrop")) {
      const l1 = document.createElement("label");
      l1.id = "vsV49LblCrop";
      l1.className = "vs-v49-flbl";
      l1.textContent = "🌱 Crop Focus";
      cropSelEl.parentElement.insertBefore(l1, cropSelEl);
    }
    if (topicSelEl && topicSelEl.parentElement && !document.getElementById("vsV49LblTopic")) {
      const l2 = document.createElement("label");
      l2.id = "vsV49LblTopic";
      l2.className = "vs-v49-flbl";
      l2.textContent = "📂 Topic";
      topicSelEl.parentElement.insertBefore(l2, topicSelEl);
    }
    /* Put Crop first and Topic second inside drawer to match 'All Crops · Yield & Soil' pill */
    if (formGrid && cropSelEl && topicSelEl && cropSelEl.parentElement !== topicSelEl.parentElement) {
      formGrid.insertBefore(cropSelEl.parentElement, topicSelEl.parentElement);
    }

    const authorBar = document.createElement("div");
    authorBar.className = "vs-v49-author-bar";
    authorBar.innerHTML = `
      <div class="vs-v49-user">
        <img id="vsV49UserAv" src="./icon-192.png" alt="">
        <div class="vs-v49-utxt">
          <strong id="vsV49UserName">Community Member</strong>
          <small id="vsV49UserHandle">@member</small>
        </div>
      </div>
      <button type="button" class="vs-v49-ctx-btn" id="vsV49CtxBtn">
        <span id="vsV49CtxText">🌱 All Crops · 🌾 Yield &amp; Soil</span>
        <span id="vsV49CtxCaret">▾</span>
      </button>
    `;

    const ctxDrawer = document.createElement("div");
    ctxDrawer.className = "vs-v49-ctx-drawer";
    ctxDrawer.id = "vsV49CtxDrawer";

    if (intentBar) {
      box.insertBefore(authorBar, intentBar);
      box.insertBefore(ctxDrawer, intentBar);
    }
    if (formGrid) {
      ctxDrawer.appendChild(formGrid);
    }

    document.getElementById("vsV49CtxBtn")?.addEventListener("click", () => {
      ctxDrawerOpen = !ctxDrawerOpen;
      ctxDrawer.classList.toggle("open", ctxDrawerOpen);
      document.getElementById("vsV49CtxBtn")?.classList.toggle("open", ctxDrawerOpen);
      const caret = document.getElementById("vsV49CtxCaret");
      if (caret) caret.textContent = ctxDrawerOpen ? "▴" : "▾";
    });
    cropSelEl?.addEventListener("change", () => { syncComposerDynamicState(); saveDraftDebounced(); });
    topicSelEl?.addEventListener("change", () => { syncComposerDynamicState(); saveDraftDebounced(); });
    intentBar?.addEventListener("click", () => setTimeout(() => { syncComposerDynamicState(); saveDraftDebounced(); }, 15));

    /* 3. Wrap #vsCompText Inside Spacious Writing Canvas (Preserves Node & @mention Listeners!) */
    const editorCard = document.createElement("div");
    editorCard.className = "vs-v49-editor-card";
    editorCard.id = "vsV49EditorCard";
    ta.parentNode.insertBefore(editorCard, ta);
    editorCard.appendChild(ta);

    editorCard.insertAdjacentHTML("beforeend", `
      <div class="vs-v49-ed-foot">
        <div class="vs-v49-ed-tools">
          <button type="button" class="vs-v49-hbtn" id="vsV49MentionBtn">@ Mention</button>
          <button type="button" class="vs-v49-hbtn" id="vsV49TagBtn"># Tag</button>
          <button type="button" class="vs-v49-hbtn" id="vsV49EmojiBtn">😊 Emoji</button>
          <button type="button" class="vs-v49-hbtn" id="vsV49IdeasBtn" style="display:none">✨ Ideas</button>
        </div>
        <span class="vs-v49-char" id="vsV49CharCnt">0 / 1800</span>
      </div>
      <div class="vs-v49-qpop" id="vsV49QuickPop"></div>
    `);

    /* stopPropagation prevents document click handler from dismissing #vsMentionPop! */
    document.getElementById("vsV49MentionBtn")?.addEventListener("click", e => {
      e.stopPropagation();
      quickPopMode = "";
      renderQuickPopover();
      insertAtCursor(ta, "@");
    });
    document.getElementById("vsV49TagBtn")?.addEventListener("click", e => {
      e.stopPropagation();
      quickPopMode = (quickPopMode === "tags") ? "" : "tags";
      renderQuickPopover();
    });
    document.getElementById("vsV49EmojiBtn")?.addEventListener("click", e => {
      e.stopPropagation();
      quickPopMode = (quickPopMode === "emoji") ? "" : "emoji";
      renderQuickPopover();
    });
    document.getElementById("vsV49IdeasBtn")?.addEventListener("click", e => {
      e.stopPropagation();
      ideasForcedOn = !ideasForcedOn;
      syncComposerDynamicState();
    });

    ta.addEventListener("input", () => {
      autoGrowTextarea(ta);
      syncComposerDynamicState();
      saveDraftDebounced();
    });

    /* Ctrl/Cmd + Enter Quick Publish + Clipboard Screenshot Paste */
    ta.addEventListener("keydown", e => {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        document.getElementById("vsPublishBtn")?.click();
      }
    });
    ta.addEventListener("paste", e => {
      const items = e.clipboardData && e.clipboardData.items;
      if (!items) return;
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.indexOf("image/") === 0) {
          const f = items[i].getAsFile();
          const picInp = document.getElementById("vsPicInp");
          if (f && picInp && typeof DataTransfer !== "undefined") {
            e.preventDefault();
            const dt = new DataTransfer();
            dt.items.add(f);
            picInp.files = dt.files;
            picInp.dispatchEvent(new Event("change", { bubbles: true }));
            return;
          }
        }
      }
    });

    /* Desktop Drag-and-Drop Photo / Video onto Editor Card */
    editorCard.addEventListener("dragover", e => { e.preventDefault(); editorCard.classList.add("dragover"); });
    editorCard.addEventListener("dragleave", e => {
      if (!editorCard.contains(e.relatedTarget)) editorCard.classList.remove("dragover");
    });
    editorCard.addEventListener("drop", e => {
      e.preventDefault();
      editorCard.classList.remove("dragover");
      const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (!f || typeof DataTransfer === "undefined") return;
      const isVid = String(f.type || "").startsWith("video/");
      const targetInp = document.getElementById(isVid ? "vsVidInp" : "vsPicInp");
      if (targetInp) {
        const dt = new DataTransfer();
        dt.items.add(f);
        targetInp.files = dt.files;
        targetInp.dispatchEvent(new Event("change", { bubbles: true }));
      }
    });

    /* 4. Tuck #vsVidLinkInp Into Collapsible Drawer + Add 6th '🔗 Link' Dock Button */
    const iconGrid = box.querySelector(".vs-comp-icon-grid");
    const vidLinkInp = document.getElementById("vsVidLinkInp");
    if (iconGrid && vidLinkInp) {
      const linkDrawer = document.createElement("div");
      linkDrawer.className = "vs-v49-link-drawer";
      linkDrawer.id = "vsV49LinkDrawer";
      linkDrawer.innerHTML = `<span>🔗</span>`;
      iconGrid.insertAdjacentElement("beforebegin", linkDrawer);
      linkDrawer.appendChild(vidLinkInp);
      linkDrawer.insertAdjacentHTML("beforeend", `<button type="button" class="vs-v49-link-x" id="vsV49ClrLinkBtn" title="Clear link">✕</button>`);

      const linkBtn = document.createElement("button");
      linkBtn.type = "button";
      linkBtn.className = "vs-cibtn";
      linkBtn.id = "vsV49LinkBtn";
      linkBtn.innerHTML = `🔗 <span>${isHi() ? "लिंक" : "Link"}</span>`;
      iconGrid.appendChild(linkBtn);

      linkBtn.addEventListener("click", () => {
        linkDrawerOpen = !linkDrawerOpen;
        linkDrawer.classList.toggle("open", linkDrawerOpen);
        syncComposerDynamicState();
        if (linkDrawerOpen) vidLinkInp.focus();
      });
      document.getElementById("vsV49ClrLinkBtn")?.addEventListener("click", () => {
        vidLinkInp.value = "";
        linkDrawerOpen = false;
        linkDrawer.classList.remove("open");
        syncComposerDynamicState();
        saveDraftDebounced();
      });
      vidLinkInp.addEventListener("input", () => { syncComposerDynamicState(); saveDraftDebounced(); });
    }

    /* 5. Scoped rAF Observer on #vsComposeSheet for Progressive Disclosure Transitions */
    let raf = 0;
    let wasOpen = false;
    new MutationObserver(() => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const isOpen = sheetModal.classList.contains("open");
        if (isOpen && !wasOpen) {
          ctxDrawerOpen = false;
          fmtPillsOpen = false;
          ideasForcedOn = false;
          quickPopMode = "";
          document.getElementById("vsV49CtxDrawer")?.classList.remove("open");
          document.getElementById("vsV49CtxBtn")?.classList.remove("open");
          const caret = document.getElementById("vsV49CtxCaret");
          if (caret) caret.textContent = "▾";
          const lnkVal = (document.getElementById("vsVidLinkInp")?.value || "").trim();
          linkDrawerOpen = lnkVal.length > 0;
          document.getElementById("vsV49LinkDrawer")?.classList.toggle("open", linkDrawerOpen);
          renderQuickPopover();
          restoreDraftIfEmpty();
          autoGrowTextarea(ta);
        }
        wasOpen = isOpen;
        if (isOpen) syncComposerDynamicState();
      });
    }).observe(sheetModal, {
      attributes: true, attributeFilter: ["class", "style"],
      childList: true, subtree: true
    });

    syncComposerDynamicState();
  }

  function bootV49() {
    upgradeComposeSheetDOM();
    setTimeout(upgradeComposeSheetDOM, 350);
    document.addEventListener("click", () => {
      const el = document.getElementById("vsComposeSheet");
      if (el && !el.classList.contains("vs-v49-ready")) {
        upgradeComposeSheetDOM();
      }
    }, { capture: true, passive: true });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => setTimeout(bootV49, 190));
  else setTimeout(bootV49, 190);
})();

/* =======================================================================
   FASAL PANNA v50.0 — REAL-TIME MEMBER PROFILE, TRUE WEBSOCKET PRESENCE,
   2-WAY CLOUD FOLLOWERS GRAPH & INLINE LIVE ACTIVITY STREAM
   ======================================================================= */
(function initFasalPannaV50RealtimeProfileAndSocialGraph() {
  const GRAPH_CACHE_KEY = "fp_social_graph_v50";
  const PRESENCE_KEY    = "fp_presence_map_v50";
  const ENGAGE_KEY      = "fp_vs_engaged_v18";
  const SB_CFG_KEY      = "fp_supabase_cfg_v42";

  const ROLE_META = {
    farmer:  { icon: "🌾", en: "Farmer",        hi: "किसान" },
    expert:  { icon: "🔬", en: "Agronomist",    hi: "कृषि विशेषज्ञ" },
    student: { icon: "🎓", en: "Agri Student",  hi: "कृषि छात्र" },
    dealer:  { icon: "🏪", en: "Agri Supplier", hi: "कृषि विक्रेता" },
    user:    { icon: "🌱", en: "Member",        hi: "सदस्य" }
  };

  /* edgesMap key: "followerHandle->targetHandle" */
  let edgesMap         = {};
  let presenceByHandle = {}; // handle -> { ts, vertical, uid, name }
  let activeProfHandle = "";
  let activeProfTab    = "posts"; // "posts" | "answers" | "pulse" | "network"
  let activeNetSub     = "followers"; // "followers" | "following"
  let showBreakdown    = false;

  let socSocket        = null;
  let socJoined        = false;
  let socRef           = 1;
  let socHbTimer       = null;
  let socPresenceTimer = null;
  let sbFollowsReady   = "unknown"; // "unknown" | "ready" | "missing"
  let renderingV50Card = false;

  const socBc = (typeof BroadcastChannel !== "undefined") ? new BroadcastChannel("fp_social_v50") : null;

  try { edgesMap = JSON.parse(localStorage.getItem(GRAPH_CACHE_KEY) || "{}") || {}; } catch (e) { edgesMap = {}; }
  try { presenceByHandle = JSON.parse(localStorage.getItem(PRESENCE_KEY) || "{}") || {}; } catch (e) { presenceByHandle = {}; }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function isHi() {
    if (window.fpIndicLang && window.fpIndicLang.getMeta) {
      return window.fpIndicLang.getMeta().base === "hi";
    }
    return (typeof lang !== "undefined" && lang === "hi");
  }

  function cleanH(raw, fallbackName, uidHint) {
    let h = String(raw || "").replace(/^['@]+/, "").trim().toLowerCase();
    if (!h && window.fpVadSambad && window.fpVadSambad.normalizeHandle) {
      h = window.fpVadSambad.normalizeHandle("", fallbackName || "", uidHint || "");
    }
    return String(h || "")
      .toLowerCase()
      .replace(/[^a-z0-9._]+/g, ".")
      .replace(/\.{2,}/g, ".")
      .replace(/^[._]+|[._]+$/g, "");
  }

  function getMe() {
    const p = (window.fpVadSambad && window.fpVadSambad.getProfile) ? window.fpVadSambad.getProfile() : null;
    if (!p || !p.name) return null;
    return Object.assign({}, p, { username: cleanH(p.username, p.name, p.uid) });
  }

  function parseAnyTsMs(raw) {
    if (typeof raw === "number" && raw > 1000000000000) return raw;
    const s = String(raw || "").trim();
    if (!s) return 0;
    const iso = /^\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}/.test(s) ? (s.replace(" ", "T") + "+05:30") : s;
    const t = Date.parse(iso);
    return isNaN(t) ? 0 : t;
  }

  function fmtRelAgo(tsMs, hi) {
    if (!tsMs || tsMs <= 0) return "";
    const sec = Math.max(1, Math.round((Date.now() - tsMs) / 1000));
    if (sec < 60) return hi ? "अभी" : "Just now";
    const m = Math.floor(sec / 60);
    if (m < 60) return hi ? `${m} मि॰ पहले` : `${m}m ago`;
    const h = Math.floor(m / 60);
    if (h < 24) return hi ? `${h} घं॰ पहले` : `${h}h ago`;
    const d = Math.floor(h / 24);
    if (d < 30) return hi ? `${d} दिन पहले` : `${d}d ago`;
    const dt = new Date(tsMs);
    const mos = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
    return `${dt.getDate()} ${mos[dt.getMonth()]}`;
  }

  function fmtNum(n) {
    const v = Number(n || 0);
    if (v >= 100000) return (v / 100000).toFixed(1).replace(/\.0$/, "") + "L";
    if (v >= 1000) return (v / 1000).toFixed(1).replace(/\.0$/, "") + "K";
    return String(v);
  }

  function getSbCfg() {
    if (window.fpSupabaseMedia && typeof window.fpSupabaseMedia.getConfig === "function") {
      const c = window.fpSupabaseMedia.getConfig();
      if (c && /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(c.url || "") && String(c.anonKey || "").length > 15) return c;
    }
    try {
      const s = JSON.parse(localStorage.getItem(SB_CFG_KEY) || "null");
      if (s && /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(s.url || "") && String(s.anonKey || "").length > 15) return s;
    } catch (e) {}
    return null;
  }

  function sbHeaders(cfg, extra) {
    const h = Object.assign({ "apikey": cfg.anonKey, "Content-Type": "application/json" }, extra || {});
    if (String(cfg.anonKey).startsWith("eyJ")) h["Authorization"] = "Bearer " + cfg.anonKey;
    return h;
  }

  function saveGraphCache() {
    try { localStorage.setItem(GRAPH_CACHE_KEY, JSON.stringify(edgesMap)); } catch (e) {}
  }

  /* ---------------- 1. Bidirectional Follow Graph & In-Memory Sync ---------------- */
  function migrateLocalEngagedFollows() {
    const me = getMe();
    if (!me || !me.username) return;
    const peers = (window.fpVadSambad && window.fpVadSambad.getPeers) ? window.fpVadSambad.getPeers() : [];
    let eng = {};
    try { eng = JSON.parse(localStorage.getItem(ENGAGE_KEY) || "{}") || {}; } catch (e) {}
    const folMap = eng.followed || {};
    let changed = false;

    Object.keys(folMap).forEach(uid => {
      if (!folMap[uid]) return;
      const target = peers.find(p => p && p.uid === uid);
      if (!target) return;
      const tH = cleanH(target.username, target.name, target.uid);
      if (!tH || tH === me.username) return;
      const k = `${me.username}->${tH}`;
      if (!edgesMap[k]) {
        edgesMap[k] = {
          followerHandle: me.username,
          followerUid: me.uid || "",
          followerName: me.name,
          followerAvatar: me.avatar || "./icon-192.png",
          followerRole: me.role || "farmer",
          targetHandle: tH,
          targetUid: target.uid || "",
          ts: Date.now()
        };
        changed = true;
      }
    });
    if (changed) saveGraphCache();
  }

  function syncLegacyEngagedStorageForMe(redrawFeed) {
    const me = getMe();
    if (!me || !me.username) return;
    const peers = (window.fpVadSambad && window.fpVadSambad.getPeers) ? window.fpVadSambad.getPeers() : [];
    let eng = {};
    try { eng = JSON.parse(localStorage.getItem(ENGAGE_KEY) || "{}") || {}; } catch (e) {}
    if (!eng.followed) eng.followed = {};

    const myFollowingHandles = new Set(
      Object.values(edgesMap)
        .filter(e => e && e.followerHandle === me.username)
        .map(e => e.targetHandle)
    );
    let lastUid = "";
    peers.forEach(p => {
      if (!p || !p.uid) return;
      const h = cleanH(p.username, p.name, p.uid);
      if (h) {
        const isOn = myFollowingHandles.has(h);
        eng.followed[p.uid] = isOn;
        lastUid = p.uid;
        if (window.fpVadSambad && typeof window.fpVadSambad.setFollowState === "function") {
          window.fpVadSambad.setFollowState(p.uid, isOn, false);
        }
      }
    });
    try { localStorage.setItem(ENGAGE_KEY, JSON.stringify(eng)); } catch (e) {}
    if (redrawFeed && lastUid && window.fpVadSambad && typeof window.fpVadSambad.setFollowState === "function") {
      window.fpVadSambad.setFollowState(lastUid, Boolean(eng.followed[lastUid]), true);
    }
  }

  function getFollowersOf(handle) {
    const h = cleanH(handle);
    return Object.values(edgesMap)
      .filter(e => e && e.targetHandle === h && e.followerHandle !== h)
      .sort((a, b) => (b.ts || 0) - (a.ts || 0));
  }

  function getFollowingOf(handle) {
    const h = cleanH(handle);
    return Object.values(edgesMap)
      .filter(e => e && e.followerHandle === h && e.targetHandle !== h)
      .sort((a, b) => (b.ts || 0) - (a.ts || 0));
  }

  function isFollowingHandle(followerH, targetH) {
    const f = cleanH(followerH), t = cleanH(targetH);
    if (!f || !t) return false;
    return Boolean(edgesMap[`${f}->${t}`]);
  }

  window._fpIsFollowedConn = function(uidOrHandle) {
    const me = getMe();
    if (!me) return false;
    const peers = (window.fpVadSambad && window.fpVadSambad.getPeers) ? window.fpVadSambad.getPeers() : [];
    const hit = peers.find(p => p && (p.uid === uidOrHandle || cleanH(p.username, p.name, p.uid) === cleanH(uidOrHandle)));
    const tH = hit ? cleanH(hit.username, hit.name, hit.uid) : cleanH(uidOrHandle);
    return isFollowingHandle(me.username, tH);
  };

  window.fpSocialGraphV50 = {
    getFollowersCount: h => getFollowersOf(h).length,
    getFollowingCount: h => getFollowingOf(h).length,
    isLiveHandle: h => {
      const clean = cleanH(h);
      const me = getMe();
      if (me && me.username === clean) return true;
      const rec = presenceByHandle[clean];
      return Boolean(rec && (Date.now() - rec.ts) < 75000);
    }
  };

  async function ensureSbFollowsTable(cfg) {
    if (!cfg || sbFollowsReady !== "unknown") return sbFollowsReady === "ready";
    try {
      const r = await fetch(`${cfg.url}/rest/v1/fp_social_follows?select=follower_handle&limit=1`, {
        method: "GET", headers: sbHeaders(cfg)
      });
      sbFollowsReady = r.ok ? "ready" : "missing";
    } catch (e) { sbFollowsReady = "missing"; }
    return sbFollowsReady === "ready";
  }

  async function pullCloudFollowGraph() {
    const cfg = getSbCfg();
    if (!cfg || !(await ensureSbFollowsTable(cfg))) return;
    try {
      const r = await fetch(`${cfg.url}/rest/v1/fp_social_follows?select=*&order=created_at.desc&limit=1500`, {
        method: "GET", headers: sbHeaders(cfg)
      });
      if (!r.ok) return;
      const rows = await r.json();
      if (!Array.isArray(rows)) return;
      const next = {};
      rows.forEach(row => {
        const fH = cleanH(row.follower_handle);
        const tH = cleanH(row.target_handle);
        if (!fH || !tH || fH === tH) return;
        next[`${fH}->${tH}`] = {
          followerHandle: fH,
          followerUid: row.follower_uid || "",
          followerName: row.follower_name || ("@" + fH),
          followerAvatar: row.follower_avatar || "./icon-192.png",
          followerRole: row.follower_role || "farmer",
          targetHandle: tH,
          targetUid: row.target_uid || "",
          ts: parseAnyTsMs(row.created_at) || Date.now()
        };
      });
      edgesMap = next;
      saveGraphCache();
      syncLegacyEngagedStorageForMe(false);
      decorateDirectoryAndRailPresence();
      refreshOpenProfileIfNeeded();
    } catch (e) {}
  }

  async function setFollowRelationship(targetPeer, shouldFollow, redrawFeed) {
    const me = getMe();
    if (!me || !me.username) {
      document.getElementById("vsMemberSheet")?.classList.remove("open");
      window.fpVadSambad?.openIdentity("profile");
      if (typeof showToast === "function") showToast(isHi() ? "जुड़ने हेतु पहले अपना @username चुनें" : "Claim your @username first to follow peers");
      return;
    }
    const tH = cleanH(targetPeer.username, targetPeer.name, targetPeer.uid);
    if (!tH || tH === me.username) return;
    const key = `${me.username}->${tH}`;

    if (shouldFollow) {
      edgesMap[key] = {
        followerHandle: me.username,
        followerUid: me.uid || "",
        followerName: me.name,
        followerAvatar: (me.avatar && me.avatar.length < 24000) ? me.avatar : "./icon-192.png",
        followerRole: me.role || "farmer",
        targetHandle: tH,
        targetUid: targetPeer.uid || "",
        ts: Date.now()
      };
    } else {
      delete edgesMap[key];
    }
    saveGraphCache();
    syncLegacyEngagedStorageForMe(Boolean(redrawFeed) || (window.fpVadSambad?.getSubFilter && window.fpVadSambad.getSubFilter() === 'following'));
    decorateDirectoryAndRailPresence();

    const pkt = {
      op: shouldFollow ? "follow" : "unfollow",
      edge: edgesMap[key] || { followerHandle: me.username, followerUid: me.uid || "", followerName: me.name, targetHandle: tH, targetUid: targetPeer.uid || "" }
    };
    sendSocialWsBroadcast("social_follow", pkt);
    if (socBc) { try { socBc.postMessage(pkt); } catch (e) {} }

    refreshOpenProfileIfNeeded();

    /* Persist permanently to Supabase REST */
    const cfg = getSbCfg();
    if (cfg && (await ensureSbFollowsTable(cfg))) {
      try {
        if (shouldFollow) {
          const e = edgesMap[key];
          await fetch(`${cfg.url}/rest/v1/fp_social_follows`, {
            method: "POST",
            headers: sbHeaders(cfg, { "Prefer": "resolution=merge-duplicates,return=minimal" }),
            body: JSON.stringify({
              follower_handle: e.followerHandle,
              follower_uid: e.followerUid,
              follower_name: e.followerName,
              follower_avatar: e.followerAvatar,
              follower_role: e.followerRole,
              target_handle: e.targetHandle,
              target_uid: e.targetUid
            })
          });
        } else {
          await fetch(`${cfg.url}/rest/v1/fp_social_follows?follower_handle=eq.${encodeURIComponent(me.username)}&target_handle=eq.${encodeURIComponent(tH)}`, {
            method: "DELETE",
            headers: sbHeaders(cfg)
          });
        }
      } catch (e) {}
    }

    /* Backup Analytics Event Beacon to Google Sheets */
    if (window.fpVadSambad && window.fpVadSambad.postGas) {
      window.fpVadSambad.postGas({
        action: "track",
        deviceId: me.uid || "web",
        sessionId: "soc_v50",
        events: [{ e: shouldFollow ? "vs_follow" : "vs_unfollow", card: `${me.username}->${tH}`, q: me.name }]
      }, 7000);
    }
  }

  /* ---------------- 2. True Live WebSocket Presence & Real-Time Follower Bell ---------------- */
  function sendSocialWsBroadcast(eventName, payload) {
    if (!socSocket || socSocket.readyState !== 1 || !socJoined) return false;
    try {
      socSocket.send(JSON.stringify({
        topic: "realtime:fp_community_social_v50",
        event: "broadcast",
        payload: { type: "broadcast", event: eventName, payload: payload },
        ref: String(++socRef)
      }));
      return true;
    } catch (e) { return false; }
  }

  function broadcastMyPresenceNow() {
    if (document.visibilityState !== "visible") return;
    const me = getMe();
    if (!me || !me.username) return;
    const vert = document.body.getAttribute("data-vertical") || "vad";
    const info = { handle: me.username, uid: me.uid || "", name: me.name, vertical: vert, ts: Date.now() };
    presenceByHandle[me.username] = info;
    sendSocialWsBroadcast("social_presence", info);
  }

  function recordPeerPresence(info) {
    if (!info || !info.handle) return;
    const h = cleanH(info.handle);
    if (!h) return;
    presenceByHandle[h] = {
      handle: h,
      uid: info.uid || "",
      name: info.name || "",
      vertical: info.vertical || "vad",
      ts: Date.now()
    };
    try { localStorage.setItem(PRESENCE_KEY, JSON.stringify(presenceByHandle)); } catch (e) {}
    decorateDirectoryAndRailPresence();
    if (activeProfHandle === h) refreshOpenProfileIfNeeded();
  }

  function notifyIncomingFollowLive(edge) {
    const me = getMe();
    if (!me || !edge || cleanH(edge.targetHandle) !== me.username || cleanH(edge.followerHandle) === me.username) return;
    const fH = cleanH(edge.followerHandle);
    const fName = edge.followerName || ("@" + fH);

    if (typeof window.fpPushLiveNotification === "function") {
      window.fpPushLiveNotification({
        id: `rtn_fol_${fH}_${Math.floor(Date.now() / 60000)}`,
        kind: "follow",
        icon: "🤝",
        actorUid: edge.followerUid || fH,
        actorName: `${fName} (@${fH})`,
        actorRole: edge.followerRole || "Community",
        actorAvatar: edge.followerAvatar || "./icon-192.png",
        en: "started following you on Fasal Panna Community.",
        hi: "फ़सल पन्ना समुदाय पर आपसे जुड़ गए हैं।"
      }, true, true);
      return;
    }

    const bar = document.getElementById("fpRtToast");
    const hi = isHi();
    if (bar) {
      document.getElementById("fpRtToastImg").src = edge.followerAvatar || "./icon-192.png";
      document.getElementById("fpRtToastMsg").innerHTML = `🤝 <b>${esc(fName)} (@${esc(fH)})</b> ${hi ? "अब आपसे जुड़ गए हैं!" : "started following you!"}`;
      const btn = document.getElementById("fpRtToastBtn");
      btn.textContent = hi ? "प्रोफ़ाइल देखें →" : "View Profile →";
      btn.onclick = () => {
        bar.classList.remove("show");
        renderRealtimeProfileModal(fH);
      };
      bar.classList.add("show");
      setTimeout(() => bar.classList.remove("show"), 5800);
    }
  }

  async function connectSocialRealtimeSocket() {
    const cfg = getSbCfg();
    if (!cfg || typeof WebSocket === "undefined" || !navigator.onLine) return;
    if (socSocket && (socSocket.readyState === 0 || socSocket.readyState === 1) && socJoined) return;

    const tableReady = await ensureSbFollowsTable(cfg);
    const wsUrl = `${cfg.url.replace(/^http/i, "ws")}/realtime/v1/websocket?apikey=${encodeURIComponent(cfg.anonKey)}&vsn=1.0.0`;

    /* Multiplex over v47's existing Phoenix WebSocket whenever active (1 socket per tab instead of 2!) */
    const sharedWs = window._fpPrimaryRealtimeWs;
    const reusingShared = Boolean(sharedWs && (sharedWs.readyState === 0 || sharedWs.readyState === 1) && window._fpPrimaryRealtimeUrl === wsUrl);
    if (reusingShared && socSocket === sharedWs && socSocket._v50Multiplexed) return;

    if (reusingShared) {
      socSocket = sharedWs;
    } else {
      if (socSocket && (socSocket.readyState === 0 || socSocket.readyState === 1)) return;
      try { socSocket = new WebSocket(wsUrl); } catch (e) { return; }
    }
    socSocket._v50Multiplexed = true;

    const joinSocialChannelOnOpen = () => {
      const joinConfig = {
        broadcast: { ack: false, self: false },
        presence: { key: "" }
      };
      if (tableReady) {
        joinConfig.postgres_changes = [{ event: "*", schema: "public", table: "fp_social_follows" }];
      }
      const joinPayload = { config: joinConfig };
      if (String(cfg.anonKey).startsWith("eyJ")) joinPayload.access_token = cfg.anonKey;
      socSocket.send(JSON.stringify({
        topic: "realtime:fp_community_social_v50",
        event: "phx_join",
        payload: joinPayload,
        ref: String(++socRef)
      }));

      clearInterval(socHbTimer);
      if (!reusingShared) {
        socHbTimer = setInterval(() => {
          if (socSocket && socSocket.readyState === 1) {
            socSocket.send(JSON.stringify({ topic: "phoenix", event: "heartbeat", payload: {}, ref: String(++socRef) }));
          }
        }, 25000);
      }

      clearInterval(socPresenceTimer);
      socPresenceTimer = setInterval(broadcastMyPresenceNow, 28000);
    };

    if (socSocket.readyState === 1) joinSocialChannelOnOpen();
    else socSocket.addEventListener("open", joinSocialChannelOnOpen, { once: true });

    socSocket.addEventListener("message", ev => {
      let pkt = null;
      try { pkt = JSON.parse(ev.data); } catch (e) {}
      if (!pkt) return;

      if (pkt.event === "phx_reply" && pkt.topic === "realtime:fp_community_social_v50" && pkt.payload?.status === "ok") {
        socJoined = true;
        broadcastMyPresenceNow();
        sendSocialWsBroadcast("presence_who", { targetHandle: "" });
        if (tableReady) pullCloudFollowGraph();
        return;
      }

      if (pkt.event === "broadcast" && pkt.payload) {
        const bEv = pkt.payload.event;
        const data = pkt.payload.payload;
        if (bEv === "social_presence" && data) {
          recordPeerPresence(data);
        } else if (bEv === "presence_who" && data) {
          const me = getMe();
          if (me && (!data.targetHandle || cleanH(data.targetHandle) === me.username)) {
            broadcastMyPresenceNow();
          }
        } else if (bEv === "social_follow" && data && data.edge) {
          const e = data.edge;
          const k = `${cleanH(e.followerHandle)}->${cleanH(e.targetHandle)}`;
          if (data.op === "follow") {
            edgesMap[k] = Object.assign({ ts: Date.now() }, e);
            notifyIncomingFollowLive(e);
          } else {
            delete edgesMap[k];
          }
          saveGraphCache();
          syncLegacyEngagedStorageForMe(false);
          decorateDirectoryAndRailPresence();
          refreshOpenProfileIfNeeded();
        }
        return;
      }

      if (pkt.event === "postgres_changes" && pkt.topic === "realtime:fp_community_social_v50" && pkt.payload?.data) {
        pullCloudFollowGraph();
      }
    });

    socSocket.addEventListener("close", () => {
      socJoined = false;
      clearInterval(socHbTimer);
      const jitter = 5200 + Math.floor(Math.random() * 2200);
      setTimeout(() => {
        if (document.visibilityState === "visible" && navigator.onLine) connectSocialRealtimeSocket();
      }, jitter);
    }, { once: true });
    if (!reusingShared) {
      socSocket.onerror = () => { try { socSocket.close(); } catch (e) {} };
    }
  }

  if (socBc) {
    socBc.onmessage = ev => {
      const d = ev.data;
      if (!d || !d.edge) return;
      const k = `${cleanH(d.edge.followerHandle)}->${cleanH(d.edge.targetHandle)}`;
      if (d.op === "follow") edgesMap[k] = d.edge;
      else delete edgesMap[k];
      saveGraphCache();
      syncLegacyEngagedStorageForMe(true);
      decorateDirectoryAndRailPresence();
      refreshOpenProfileIfNeeded();
    };
  }

  /* ---------------- 3. Complete Real-Time Activity & Reputation Aggregator ---------------- */
  function computeLastSeenAndState(handle, uid, isMe) {
    const me = getMe();
    const self = isMe || Boolean(me && ((handle && me.username === handle) || (uid && me.uid === uid)));
    const liveRec = presenceByHandle[handle];
    if (self || (liveRec && (Date.now() - liveRec.ts) < 75000)) {
      return { state: "live", lastMs: Date.now(), vertical: self ? (document.body.getAttribute("data-vertical") || "vad") : (liveRec?.vertical || "vad") };
    }

    let lastMs = (liveRec && liveRec.ts) ? liveRec.ts : 0;
    const bump = ms => { if (ms > lastMs) lastMs = ms; };
    const allPosts = (window.fpVadSambad && window.fpVadSambad.getPosts) ? window.fpVadSambad.getPosts() : [];
    allPosts.forEach(p => {
      if (!p) return;
      const pH = cleanH(p.username, p.authorName, p.uid);
      if (!String(p.id || "").startsWith("vs_seed_") && ((handle && pH === handle) || (uid && p.uid === uid))) {
        bump(parseAnyTsMs(p.updatedAt || p.createdAt));
      }
      (p.comments || []).forEach(c => {
        if (!c || String(c.id || "").startsWith("vsc_seed_")) return;
        const cH = cleanH(c.username, c.authorName, c.uid);
        if ((handle && cH === handle) || (uid && c.uid === uid)) bump(parseAnyTsMs(c.createdAt));
      });
    });

    getFollowingOf(handle).forEach(f => bump(f.ts || 0));
    if (lastMs > 0) {
      const ageMin = (Date.now() - lastMs) / 60000;
      return { state: ageMin <= 60 ? "recent" : "offline", lastMs: lastMs, vertical: "vad" };
    }
    return { state: "neutral", lastMs: 0, vertical: "vad" };
  }

  function aggregateMemberIntelligence(peer) {
    const hi = isHi();
    const me = getMe();
    const handle = cleanH(peer.username, peer.name, peer.uid);
    const uid = peer.uid || "";
    const isMe = Boolean(me && ((handle && me.username === handle) || (uid && me.uid === uid)));

    const allPosts = (window.fpVadSambad && window.fpVadSambad.getPosts) ? window.fpVadSambad.getPosts() : [];
    const matchesMember = (itemUid, itemHandle, itemName) => {
      const iH = cleanH(itemHandle, itemName, itemUid);
      if (handle && iH && iH === handle) return true;
      return Boolean(uid && itemUid && itemUid === uid);
    };

    const authoredPosts = [];
    const authoredAnswers = [];
    const activeCropSet = new Set();
    const pulseEvents = [];

    String(peer.crops || "").split(",").map(s => s.trim()).filter(Boolean).forEach(c => activeCropSet.add(c));

    let postLikes = 0, postViews = 0, postReactions = 0, reelsCount = 0;
    let answerLikes = 0, verifiedSolutions = 0;
    let lastActivityMs = 0;
    const bumpTs = ms => { if (ms > lastActivityMs) lastActivityMs = ms; };

    allPosts.forEach(p => {
      if (!p) return;
      const pText = (p.text && typeof p.text === "object") ? (hi ? (p.text.hi || p.text.en) : (p.text.en || p.text.hi)) : String(p.text || "");
      const pTs = parseAnyTsMs(p.updatedAt || p.createdAt);

      if (matchesMember(p.uid, p.username, p.authorName)) {
        authoredPosts.push({ post: p, text: pText, tsMs: pTs });
        if (!String(p.id || "").startsWith("vs_seed_")) bumpTs(pTs);
        if (p.cropTag) activeCropSet.add(p.cropTag);
        if (p.mediaType === "video") reelsCount++;
        postLikes += Number(p.likes || 0);
        postViews += Number(p.impressions || 0);
        if (p.reactions) {
          postReactions += Number(p.reactions.field || 0) + Number(p.reactions.fire || 0) + Number(p.reactions.clap || 0);
        }
        pulseEvents.push({
          tsMs: pTs,
          icon: p.mediaType === "video" ? "🎬" : (p.poll ? "📊" : "📝"),
          title: p.mediaType === "video" ? (hi ? "रील साझा की" : "Published a Reel") : (p.poll ? (hi ? "लाइव पोल शुरू किया" : "Started a Live Poll") : (hi ? "पोस्ट साझा की" : "Published a Post")),
          snippet: pText.slice(0, 110),
          postId: p.id,
          isReel: p.mediaType === "video"
        });
      }

      (p.comments || []).forEach(c => {
        if (!c) return;
        if (matchesMember(c.uid, c.username, c.authorName)) {
          const cTs = parseAnyTsMs(c.createdAt);
          if (!String(c.id || "").startsWith("vsc_seed_")) bumpTs(cTs);
          if (p.cropTag) activeCropSet.add(p.cropTag);
          const cLikes = Number(c.likes || 0);
          answerLikes += cLikes;
          if (c.isSolution) verifiedSolutions++;
          authoredAnswers.push({
            comment: c,
            parentPost: p,
            parentTitle: pText.slice(0, 85),
            tsMs: cTs
          });
          pulseEvents.push({
            tsMs: cTs,
            icon: c.isSolution ? "✅" : "💬",
            title: c.isSolution
              ? (hi ? `प्रमाणित समाधान दिया (@${cleanH(p.username, p.authorName, p.uid)})` : `Marked Verified Solution on @${cleanH(p.username, p.authorName, p.uid)}'s post`)
              : (hi ? `@${cleanH(p.username, p.authorName, p.uid)} के संवाद पर जवाब दिया` : `Answered @${cleanH(p.username, p.authorName, p.uid)}`),
            snippet: String(c.text || "").slice(0, 110),
            postId: p.id,
            openThread: true
          });
        }
      });
    });

    (window._vsRemoteWaves || []).forEach(w => {
      if (!w) return;
      const wTs = parseAnyTsMs(w.ts);
      if (uid && w.fromUid === uid) {
        bumpTs(wTs);
        pulseEvents.push({
          tsMs: wTs,
          icon: "👋",
          title: hi ? `${w.toName || "साथी"} को नमस्ते भेजा` : `Waved Namaste to ${w.toName || "a peer"}`,
          snippet: w.note || ""
        });
      }
    });

    const dms = (window._fpPeerHubApi && window._fpPeerHubApi.getDms) ? window._fpPeerHubApi.getDms() : [];
    dms.forEach(m => {
      if (!m || m.id === "dm_welcome_1") return;
      if (cleanH(m.fromHandle) === handle) bumpTs(parseAnyTsMs(m.createdAt));
    });

    const followers = getFollowersOf(handle);
    const following = getFollowingOf(handle);
    following.forEach(f => bumpTs(f.ts || 0));
    followers.slice(0, 10).forEach(f => {
      pulseEvents.push({
        tsMs: f.ts || 0,
        icon: "🤝",
        title: hi ? `${f.followerName} (@${f.followerHandle}) जुड़े` : `Followed by ${f.followerName} (@${f.followerHandle})`,
        snippet: "",
        peerHandle: f.followerHandle
      });
    });

    authoredPosts.sort((a, b) => b.tsMs - a.tsMs);
    authoredAnswers.sort((a, b) => b.tsMs - a.tsMs);
    pulseEvents.sort((a, b) => b.tsMs - a.tsMs);

    /* Truthful 3-Tier Presence Evaluation */
    const liveRec = presenceByHandle[handle];
    if (liveRec && liveRec.ts) bumpTs(liveRec.ts);
    const isLiveSocket = isMe || Boolean(liveRec && (Date.now() - liveRec.ts) < 75000);

    let presenceState = "neutral"; // "live" | "recent" | "neutral"
    let presenceLabel = "";
    if (isLiveSocket) {
      presenceState = "live";
      const vCode = isMe ? (document.body.getAttribute("data-vertical") || "vad") : (liveRec?.vertical || "vad");
      const vName = vCode === "crop" ? (hi ? "फ़सल गाइड" : "Crop Guide") : (vCode === "news" ? (hi ? "60w ख़बरें" : "60w News") : (hi ? "समुदाय" : "Community"));
      presenceLabel = hi ? `🟢 अभी लाइव • ${vName}` : `🟢 Live now • ${vName}`;
    } else if (lastActivityMs > 0) {
      const ageMin = (Date.now() - lastActivityMs) / 60000;
      presenceState = ageMin <= 60 ? "recent" : "neutral";
      presenceLabel = `${ageMin <= 60 ? "🟡" : "🕒"} ${hi ? "सक्रिय" : "Active"} ${fmtRelAgo(lastActivityMs, hi)}`;
    } else {
      const rm = ROLE_META[String(peer.role || "user").toLowerCase()] || ROLE_META.user;
      presenceLabel = `${rm.icon} ${hi ? rm.hi : rm.en}`;
    }

    const totalHelpful = postLikes + answerLikes + postReactions;
    /* 100% Earned Reputation (Zero artificial +20 base score!) */
    const earnedPoints =
      authoredPosts.length * 10 +
      authoredAnswers.length * 6 +
      verifiedSolutions * 25 +
      totalHelpful * 2 +
      followers.length * 5;

    return {
      handle,
      isMe,
      me,
      followers,
      following,
      iFollowThem: me ? isFollowingHandle(me.username, handle) : false,
      theyFollowMe: me ? isFollowingHandle(handle, me.username) : false,
      authoredPosts,
      authoredAnswers,
      reelsCount,
      verifiedSolutions,
      postLikes,
      answerLikes,
      postReactions,
      totalHelpful,
      postViews,
      earnedPoints,
      activeCrops: Array.from(activeCropSet).slice(0, 6),
      pulseEvents: pulseEvents.slice(0, 16),
      presenceState,
      presenceLabel
    };
  }

  /* ---------------- 4. Render Rich Real-Time Profile Hub Inside #vsMemberCardHost ---------------- */
  function isRedundantBio(bio, roleObj, locationStr) {
    const b = String(bio || "").trim().toLowerCase();
    if (!b) return true;
    const city = String(locationStr || "").split(",")[0].trim().toLowerCase();
    const rEn = String(roleObj.en || "").toLowerCase();
    const rHi = String(roleObj.hi || "").toLowerCase();
    const stripped = b.replace(rEn, "").replace(rHi, "").replace(city, "").replace(/[•·\-,\s]/g, "");
    return stripped.length < 3;
  }

  function buildProfileSocialChipsHtml(peer) {
    const out = [];
    if (peer.linkedin) {
      const u = peer.linkedin.startsWith("http") ? peer.linkedin : ("https://www.linkedin.com/in/" + peer.linkedin.replace(/^@/, ""));
      out.push(`<a class="vs-soc-chip light" href="${esc(u)}" target="_blank" rel="noopener">in LinkedIn</a>`);
    }
    if (peer.youtube) {
      const u = peer.youtube.startsWith("http") ? peer.youtube : ("https://www.youtube.com/@" + peer.youtube.replace(/^@/, ""));
      out.push(`<a class="vs-soc-chip light" href="${esc(u)}" target="_blank" rel="noopener">▶ YouTube</a>`);
    }
    if (peer.social) {
      const u = peer.social.startsWith("http") ? peer.social : ("https://www.instagram.com/" + peer.social.replace(/^@/, ""));
      out.push(`<a class="vs-soc-chip light" href="${esc(u)}" target="_blank" rel="noopener">🌐 Link</a>`);
    }
    return out.length ? `<div class="vs-soc-strip" style="margin-top:7px">${out.join("")}</div>` : "";
  }

  function renderRealtimeProfileModal(uidOrHandle) {
    if (!window.fpVadSambad) return;
    const peer = window.fpVadSambad.findPeer ? window.fpVadSambad.findPeer(uidOrHandle) : null;
    if (!peer) {
      window.fpVadSambad.openIdentity && window.fpVadSambad.openIdentity();
      return;
    }

    const host = document.getElementById("vsMemberCardHost");
    const sheet = document.getElementById("vsMemberSheet");
    if (!host || !sheet) return;

    const prevScroll = host.querySelector(".v50-tab-stream")?.scrollTop || 0;
    const hi = isHi();
    const intel = aggregateMemberIntelligence(peer);
    const prevHandle = activeProfHandle;
    activeProfHandle = intel.handle;

    if (prevHandle !== intel.handle) {
      activeProfTab = intel.authoredPosts.length > 0
        ? "posts"
        : (intel.authoredAnswers.length > 0 ? "answers" : "pulse");
      showBreakdown = false;
      sendSocialWsBroadcast("presence_who", { targetHandle: intel.handle });
    }

    const rm = ROLE_META[String(peer.role || "user").toLowerCase()] || ROLE_META.user;
    const showBio = !isRedundantBio(peer.position, rm, peer.location);
    const cleanPhone = (!intel.isMe && !(peer.prefs && peer.prefs.hidePhone))
      ? String(peer.whatsapp || "").replace(/\D+/g, "").slice(-10)
      : "";
    const vanityUrl = `fasalpanna.in/#@${intel.handle}`;

    /* Build Active Tab Stream */
    let tabBodyHtml = "";
    if (activeProfTab === "posts") {
      tabBodyHtml = intel.authoredPosts.length
        ? intel.authoredPosts.slice(0, 12).map(({ post, text, tsMs }) => {
            const isReel = post.mediaType === "video";
            const thumb = post.mediaThumb || (post.mediaType === "image" ? post.mediaUrl : "");
            return `
              <div class="v50-item-card" data-v50-open-post="${esc(post.id)}" data-v50-is-reel="${isReel ? "1" : "0"}">
                ${thumb && !thumb.startsWith("blob:") ? `<img class="v50-item-thumb" src="${esc(thumb)}" alt="">` : ""}
                <div class="v50-item-main">
                  <div class="v50-item-top">
                    <span class="v50-item-tag">${isReel ? "🎬 Reel" : (post.poll ? "📊 Poll" : "📝 Post")}${post.cropTag ? " • 🌱 " + esc(post.cropTag) : ""}</span>
                    <time>${esc(fmtRelAgo(tsMs, hi))}</time>
                  </div>
                  <div class="v50-item-txt">${esc(text.slice(0, 135))}${text.length > 135 ? "…" : ""}</div>
                  <div class="v50-item-metrics">
                    <span>❤️ ${fmtNum(post.likes || 0)}</span>
                    <span>💬 ${fmtNum((post.comments && post.comments.length) || post.commentsCount || 0)}</span>
                    <span>👁️ ${fmtNum(post.impressions || 0)}</span>
                    <b class="v50-item-jump">${isReel ? (hi ? "▶ चलाएं" : "▶ Watch") : (hi ? "खोलें ↗" : "Open ↗")}</b>
                  </div>
                </div>
              </div>`;
          }).join("") +
          `<button type="button" class="v50-feed-filter-btn" id="v50FilterFullFeedBtn">🔍 ${hi ? `फ़ीड में @${intel.handle} की सभी पोस्ट देखें` : `Filter main feed by @${intel.handle}`} (${intel.authoredPosts.length})</button>`
        : `<div class="v50-empty">${hi ? "अभी तक कोई पोस्ट या रील प्रकाशित नहीं हुई है।" : "No posts or Reels published yet."}</div>`;
    } else if (activeProfTab === "answers") {
      tabBodyHtml = intel.authoredAnswers.length
        ? intel.authoredAnswers.slice(0, 12).map(({ comment, parentPost, parentTitle, tsMs }) => `
            <div class="v50-item-card" data-v50-open-thread="${esc(parentPost.id)}">
              <div class="v50-item-main">
                <div class="v50-item-top">
                  <span class="v50-item-tag ${comment.isSolution ? "sol" : ""}">${comment.isSolution ? (hi ? "✅ प्रमाणित समाधान" : "✅ Verified Solution") : (hi ? "💬 फ़ील्ड जवाब" : "💬 Field Answer")}</span>
                  <time>${esc(fmtRelAgo(tsMs, hi))}</time>
                </div>
                <div class="v50-item-quote">↳ @${esc(cleanH(parentPost.username, parentPost.authorName, parentPost.uid))}: "${esc(parentTitle)}"</div>
                <div class="v50-item-txt">${esc(String(comment.text || "").slice(0, 140))}</div>
                <div class="v50-item-metrics">
                  <span>❤️ ${fmtNum(comment.likes || 0)}</span>
                  <b class="v50-item-jump">${hi ? "चर्चा देखें ↗" : "View Thread ↗"}</b>
                </div>
              </div>
            </div>`).join("")
        : `<div class="v50-empty">${hi ? "अभी तक किसी सवाल पर जवाब नहीं दिया है।" : "No field answers or solutions posted yet."}</div>`;
    } else if (activeProfTab === "pulse") {
      tabBodyHtml = intel.pulseEvents.length
        ? intel.pulseEvents.map(ev => `
            <div class="v50-pulse-row" ${ev.postId ? `data-v50-open-post="${esc(ev.postId)}" data-v50-open-tr="${ev.openThread ? "1" : "0"}"` : (ev.peerHandle ? `data-v50-jump-peer="${esc(ev.peerHandle)}"` : "")}>
              <span class="v50-pulse-ic">${ev.icon}</span>
              <div class="v50-pulse-body">
                <div class="v50-pulse-top"><strong>${esc(ev.title)}</strong><time>${esc(fmtRelAgo(ev.tsMs, hi))}</time></div>
                ${ev.snippet ? `<div class="v50-pulse-sub">${esc(ev.snippet)}</div>` : ""}
              </div>
            </div>`).join("")
        : `<div class="v50-empty">${hi ? "अभी कोई हालिया गतिविधि दर्ज नहीं है।" : "No recent timestamped activity recorded yet."}</div>`;
    } else {
      const list = activeNetSub === "followers" ? intel.followers : intel.following;
      const allPeers = window.fpVadSambad.getPeers ? window.fpVadSambad.getPeers() : [];
      tabBodyHtml = `
        <div class="v50-net-subtabs">
          <button type="button" class="${activeNetSub === "followers" ? "on" : ""}" data-v50-netsub="followers">${hi ? "फ़ॉलोअर्स" : "Followers"} (${intel.followers.length})</button>
          <button type="button" class="${activeNetSub === "following" ? "on" : ""}" data-v50-netsub="following">${hi ? "फ़ॉलोइंग" : "Following"} (${intel.following.length})</button>
        </div>
        ${list.length ? list.map(edge => {
          const pH = activeNetSub === "followers" ? edge.followerHandle : edge.targetHandle;
          const found = allPeers.find(x => cleanH(x.username, x.name, x.uid) === pH) || {
            uid: activeNetSub === "followers" ? edge.followerUid : edge.targetUid,
            username: pH,
            name: activeNetSub === "followers" ? edge.followerName : ("@" + pH),
            avatar: (activeNetSub === "followers" ? edge.followerAvatar : "") || "./icon-192.png",
            role: (activeNetSub === "followers" ? edge.followerRole : "farmer") || "farmer"
          };
          const isLiveP = window.fpSocialGraphV50.isLiveHandle(pH);
          const iFolRow = intel.me ? isFollowingHandle(intel.me.username, pH) : false;
          const isSelfRow = Boolean(intel.me && intel.me.username === pH);
          return `
            <div class="v50-net-row">
              <div class="v50-net-who" data-v50-jump-peer="${esc(pH)}">
                <div class="v50-net-av">
                  <img src="${esc(found.avatar || "./icon-192.png")}" alt="">
                  ${isLiveP ? '<i class="live"></i>' : ""}
                </div>
                <div style="min-width:0">
                  <strong>${esc(found.name)}</strong>
                  <small>@${esc(pH)}</small>
                </div>
              </div>
              ${!isSelfRow ? `<button type="button" class="v50-net-fbtn ${iFolRow ? "on" : ""}" data-v50-row-follow="${esc(pH)}">${iFolRow ? (hi ? "✓ जुड़े" : "✓ Following") : (hi ? "+ जुड़ें" : "+ Follow")}</button>` : ""}
            </div>`;
        }).join("") : `<div class="v50-empty">${activeNetSub === "followers" ? (hi ? "अभी कोई फ़ॉलोअर नहीं है — जुड़ने वाले पहले साथी बनें!" : "No followers yet — be the first to follow!") : (hi ? "अभी किसी को फ़ॉलो नहीं किया है।" : "Not following any peers yet.")}</div>`}
      `;
    }

    renderingV50Card = true;
    try {
      host.setAttribute("data-v50-rendered", intel.handle);
      host.innerHTML = `
        <div class="sheet-hdr" style="margin-bottom:9px">
          <div style="display:flex;align-items:center;gap:7px;min-width:0;flex-wrap:wrap">
            <h3 style="margin:0">🪪 @${esc(intel.handle)}</h3>
            ${intel.theyFollowMe && !intel.isMe ? `<span class="v50-mutual-pill">${hi ? "🤝 आपको फ़ॉलो करते हैं" : "🤝 Follows you"}</span>` : ""}
            ${intel.isMe ? `<span class="v50-mutual-pill">${hi ? "🟢 आपका खाता" : "🟢 Your Profile"}</span>` : ""}
          </div>
          <button class="close-x" onclick="document.getElementById('vsMemberSheet').classList.remove('open')">✕</button>
        </div>

        <div class="vs-prof-hero v50-hero">
          <div class="vs-prof-cover role-${esc(peer.role || "farmer")}">
            <span class="v50-presence-pill ${intel.presenceState}">${esc(intel.presenceLabel)}</span>
          </div>
          <div class="vs-prof-body">
            <div style="display:flex;justify-content:space-between;align-items:flex-end;gap:10px;margin-bottom:8px">
              <div class="vs-av-ring xl role-${esc(peer.role || "farmer")}">
                <img class="vs-av-img" src="${esc(peer.avatar || "./icon-192.png")}" alt="">
                <span class="vs-presence-dot v50-dot-${intel.presenceState}"></span>
                <span class="vs-av-emblem" style="width:22px;height:22px;font-size:.74rem">${rm.icon}</span>
              </div>
              <div style="display:flex;gap:6px;align-items:center">
                <button type="button" class="dbtn share" style="height:32px;padding:0 11px;font-size:.72rem;width:auto" id="v50ShareProfBtn">
                  📤 ${hi ? "प्रोफ़ाइल शेयर" : "Share Profile"}
                </button>
              </div>
            </div>

            <div style="font-size:1.05rem;font-weight:900;display:flex;align-items:center;gap:6px;flex-wrap:wrap;color:var(--txt)">
              <span>${esc(peer.name)}</span>
              ${peer.verified
                ? '<span class="vs-ver-tick" title="Verified">✓</span>'
                : (intel.isMe ? `<button type="button" class="vs-earn-ver-chip" id="v50EarnVerBtn">🛡️ ${hi ? "ब्लू ✓ पाएं" : "Get Verified ✓"}</button>` : "")}
              <span class="vs-role-chip role-${esc(peer.role || "farmer")} ${(String(peer.role||"").toLowerCase()==="expert"&&!peer.verified)?"fp-contrib-tag":""}">${(String(peer.role||"").toLowerCase()==="expert"&&!peer.verified)?(hi?"🌱 कृषि सहयोगी (जांच लंबित)":"🌱 Agri Contributor (Verify Pending)"):`${rm.icon} ${hi ? rm.hi : rm.en}`}</span>
            </div>

            <div class="v50-meta-line">
              <button type="button" class="vs-handle-tag" id="v50CopyLinkBtn" title="Copy profile link">📋 ${esc(vanityUrl)}</button>
              <span>📍 ${esc(peer.location || "India")}</span>
              <button type="button" class="v50-following-link" id="v50JumpFollowingBtn"><b>${intel.following.length}</b> ${hi ? "फ़ॉलोइंग" : "Following"}</button>
            </div>

            ${showBio ? `<div style="font-size:.79rem;color:var(--txt-2);margin-top:6px;font-weight:700;line-height:1.38">${esc(peer.position)}</div>` : ""}

            ${intel.activeCrops.length ? `
              <div class="vs-peer-crops" style="margin-top:7px">
                ${intel.activeCrops.map(c => `<span class="vs-pcrop-tag">🌱 ${esc(c)}</span>`).join("")}
              </div>` : ""}

            ${buildProfileSocialChipsHtml(peer)}

            ${cleanPhone.length === 10 ? `
              <div class="vs-contact-grid" style="margin-top:8px">
                <a class="vs-cway" href="tel:+91${esc(cleanPhone)}">📞 ${hi ? "कॉल करें" : "Call"}</a>
                <a class="vs-cway" href="https://wa.me/91${esc(cleanPhone)}" target="_blank" rel="noopener">💬 WhatsApp</a>
              </div>` : ""}
          </div>
        </div>

        <!-- 4 Actionable, Clickable Real-Time Stat Tiles -->
        <div class="v50-stats-grid">
          <button type="button" class="v50-stat-box ${activeProfTab === "network" ? "on" : ""}" data-v50-stat="followers">
            <b>${fmtNum(intel.followers.length)}</b>
            <small>${hi ? "फ़ॉलोअर्स" : "Followers"}</small>
          </button>
          <button type="button" class="v50-stat-box ${activeProfTab === "posts" ? "on" : ""}" data-v50-stat="posts">
            <b>${fmtNum(intel.authoredPosts.length)}</b>
            <small>${intel.reelsCount > 0 ? (hi ? `पोस्ट • ${intel.reelsCount} रील` : `Posts • ${intel.reelsCount} Reel`) : (hi ? "पोस्ट" : "Posts")}</small>
          </button>
          <button type="button" class="v50-stat-box ${activeProfTab === "answers" ? "on" : ""}" data-v50-stat="answers">
            <b>${fmtNum(intel.authoredAnswers.length)}</b>
            <small>${intel.verifiedSolutions > 0 ? `✅ ${intel.verifiedSolutions} ${hi ? "समाधान" : "Solutions"}` : (hi ? "सवाल जवाब" : "Answers")}</small>
          </button>
          <button type="button" class="v50-stat-box ${showBreakdown ? "on" : ""}" data-v50-stat="helpful" title="Tap for transparent contribution breakdown">
            <b>❤️ ${fmtNum(intel.totalHelpful)}</b>
            <small>👁️ ${fmtNum(intel.postViews)} ${hi ? "व्यूज़" : "Reach"} ▾</small>
          </button>
        </div>

        ${showBreakdown ? `
          <div class="v50-breakdown-bar">
            <span>📝 ${intel.authoredPosts.length} ${hi ? "पोस्ट" : "Posts"}</span>
            <span>💬 ${intel.authoredAnswers.length} ${hi ? "जवाब" : "Answers"}</span>
            <span>✅ ${intel.verifiedSolutions} ${hi ? "समाधान" : "Solutions"}</span>
            <span>❤️ ${intel.postLikes + intel.answerLikes} ${hi ? "लाइक्स" : "Likes"} + ${intel.postReactions} ${hi ? "प्रतिक्रिया" : "Reacts"}</span>
            <span>⚡ ${fmtNum(intel.earnedPoints)} ${hi ? "अर्जित स्कोर" : "Earned Rep"}</span>
          </div>` : ""}

        <!-- Primary Action Row -->
        ${!intel.isMe ? `
          <div class="v50-act-row">
            <button type="button" class="dbtn ${intel.iFollowThem ? "bm-on" : "share"}" id="v50MainFollowBtn">
              ${intel.iFollowThem ? (hi ? "✓ जुड़े हुए" : "✓ Following") : (hi ? "+ जुड़ें (Follow)" : "+ Follow")}
            </button>
            <button type="button" class="dbtn" style="background:#eff6ff;border-color:#93c5fd;color:#1d4ed8;font-weight:850" id="v50MainMsgBtn">
              ✉️ ${hi ? "संदेश" : "Message"}
            </button>
            <button type="button" class="dbtn" style="background:#fefce8;border-color:#fde68a;color:#854d0e;font-weight:850" id="v50MainWaveBtn">
              👋 ${hi ? "नमस्ते" : "Wave"}
            </button>
            <button type="button" class="dbtn" style="width:38px;padding:0;color:#dc2626;flex:none" id="vsBlockMemBtn" title="${hi ? "यूज़र हाइड करें" : "Hide User"}">🚫</button>
          </div>` : `
          <div class="v50-act-row">
            <button type="button" class="dbtn share" id="v50NewPostSelfBtn">✍️ ${hi ? "नई पोस्ट" : "Create Post"}</button>
            <button type="button" class="dbtn" id="v50InboxSelfBtn">💬 ${hi ? "इनबॉक्स" : "My Inbox"}</button>
            <button type="button" class="dbtn" id="v50EditSelfBtn">⚙️ ${hi ? "प्रोफ़ाइल व खाता" : "Edit Account"}</button>
          </div>`}

        <!-- Inline Real-Time Activity Tabs -->
        <div class="v50-tabs">
          <button type="button" class="${activeProfTab === "posts" ? "on" : ""}" data-v50-tab="posts">📝 ${hi ? "पोस्ट" : "Posts"} <i>${intel.authoredPosts.length}</i></button>
          <button type="button" class="${activeProfTab === "answers" ? "on" : ""}" data-v50-tab="answers">💬 ${hi ? "जवाब" : "Answers"} <i>${intel.authoredAnswers.length}</i></button>
          <button type="button" class="${activeProfTab === "pulse" ? "on" : ""}" data-v50-tab="pulse">⚡ ${hi ? "लाइव" : "Activity"}</button>
          <button type="button" class="${activeProfTab === "network" ? "on" : ""}" data-v50-tab="network">👥 ${hi ? "नेटवर्क" : "Network"} <i>${intel.followers.length}</i></button>
        </div>

        <div class="v50-tab-stream">${tabBodyHtml}</div>
      `;

      wireProfileModalEvents(host, sheet, peer, intel);
      if (prevHandle === intel.handle && prevScroll > 0) {
        const nextStream = host.querySelector(".v50-tab-stream");
        if (nextStream) nextStream.scrollTop = prevScroll;
      }
      sheet.classList.add("open");
    } finally {
      renderingV50Card = false;
    }
  }

  window._fpRenderRealtimeProfileV50 = renderRealtimeProfileModal;

  function wireProfileModalEvents(host, sheet, peer, intel) {
    const hi = isHi();

    document.getElementById("v50CopyLinkBtn")?.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(`https://fasalpanna.in/#@${intel.handle}`); } catch (e) {}
      if (typeof showToast === "function") showToast(`🔗 https://fasalpanna.in/#@${intel.handle}`);
    });

    document.getElementById("v50ShareProfBtn")?.addEventListener("click", () => {
      sheet.classList.remove("open");
      if (typeof window.shareMemberIdentityCard === "function") {
        window.shareMemberIdentityCard(Object.assign({}, peer, { username: intel.handle }), intel.earnedPoints);
      }
    });

    document.getElementById("v50EarnVerBtn")?.addEventListener("click", () => {
      sheet.classList.remove("open");
      window.fpVadSambad?.openIdentity("security");
    });

    document.getElementById("v50JumpFollowingBtn")?.addEventListener("click", () => {
      activeProfTab = "network";
      activeNetSub = "following";
      renderRealtimeProfileModal(intel.handle);
    });

    host.querySelectorAll("[data-v50-stat]").forEach(btn => {
      btn.addEventListener("click", () => {
        const s = btn.getAttribute("data-v50-stat");
        if (s === "followers") { activeProfTab = "network"; activeNetSub = "followers"; }
        else if (s === "posts") activeProfTab = "posts";
        else if (s === "answers") activeProfTab = "answers";
        else if (s === "helpful") showBreakdown = !showBreakdown;
        renderRealtimeProfileModal(intel.handle);
      });
    });

    host.querySelectorAll("[data-v50-tab]").forEach(btn => {
      btn.addEventListener("click", () => {
        activeProfTab = btn.getAttribute("data-v50-tab") || "posts";
        renderRealtimeProfileModal(intel.handle);
      });
    });

    host.querySelectorAll("[data-v50-netsub]").forEach(btn => {
      btn.addEventListener("click", () => {
        activeNetSub = btn.getAttribute("data-v50-netsub") || "followers";
        renderRealtimeProfileModal(intel.handle);
      });
    });

    document.getElementById("v50MainFollowBtn")?.addEventListener("click", () => {
      const nextFollow = !intel.iFollowThem;
      setFollowRelationship(peer, nextFollow, true);
      if (typeof showToast === "function") {
        showToast(nextFollow
          ? (hi ? `✓ अब आप @${intel.handle} से जुड़े हैं!` : `✓ Following @${intel.handle}!`)
          : (hi ? `@${intel.handle} को अनफ़ॉलो किया` : `Unfollowed @${intel.handle}`));
      }
    });

    document.getElementById("v50MainMsgBtn")?.addEventListener("click", () => {
      sheet.classList.remove("open");
      window.fpOpenDirectChatWith?.(Object.assign({}, peer, { username: intel.handle }));
    });

    document.getElementById("v50MainWaveBtn")?.addEventListener("click", () => {
      window.sendRealtimePeerWave?.(peer);
    });

    document.getElementById("vsBlockMemBtn")?.addEventListener("click", () => {
      if (peer.uid && window.fpVadSambad && typeof window.fpVadSambad.blockMember === "function") {
        window.fpVadSambad.blockMember(peer.uid);
      }
      sheet.classList.remove("open");
      if (typeof showToast === "function") {
        showToast(hi ? "सदस्य की पोस्ट हाइड कर दी गईं" : "Hidden posts from this user");
      }
    });

    document.getElementById("v50NewPostSelfBtn")?.addEventListener("click", () => {
      sheet.classList.remove("open");
      window.fpVadSambad?.openComposer("text");
    });
    document.getElementById("v50InboxSelfBtn")?.addEventListener("click", () => {
      sheet.classList.remove("open");
      window.fpOpenDmInbox?.();
    });
    document.getElementById("v50EditSelfBtn")?.addEventListener("click", () => {
      sheet.classList.remove("open");
      window.fpVadSambad?.openIdentity("profile");
    });

    host.querySelectorAll("[data-v50-open-post]").forEach(el => {
      el.addEventListener("click", () => {
        const pid = el.getAttribute("data-v50-open-post");
        const isReel = el.getAttribute("data-v50-is-reel") === "1";
        const openTr = el.getAttribute("data-v50-open-tr") === "1";
        sheet.classList.remove("open");
        if (isReel && window.fpCommunityReels?.openPostInReels) {
          window.fpCommunityReels.openPostInReels(pid);
        } else {
          window.fpVadSambad?.focusPost(pid, openTr);
        }
      });
    });

    host.querySelectorAll("[data-v50-open-thread]").forEach(el => {
      el.addEventListener("click", () => {
        const pid = el.getAttribute("data-v50-open-thread");
        sheet.classList.remove("open");
        window.fpVadSambad?.focusPost(pid, true);
      });
    });

    host.querySelectorAll("[data-v50-jump-peer]").forEach(el => {
      el.addEventListener("click", () => {
        renderRealtimeProfileModal(el.getAttribute("data-v50-jump-peer"));
      });
    });

    host.querySelectorAll("[data-v50-row-follow]").forEach(btn => {
      btn.addEventListener("click", e => {
        e.stopPropagation();
        const tH = btn.getAttribute("data-v50-row-follow");
        const target = window.fpVadSambad?.findPeer(tH) || { uid: "", username: tH, name: "@" + tH };
        const curOn = intel.me ? isFollowingHandle(intel.me.username, tH) : false;
        setFollowRelationship(target, !curOn, true);
      });
    });

    document.getElementById("v50FilterFullFeedBtn")?.addEventListener("click", () => {
      sheet.classList.remove("open");
      if (window.fpVadSambad && typeof window.fpVadSambad.filterByMember === "function") {
        window.fpVadSambad.filterByMember(peer.uid || intel.handle);
      }
    });
  }

  function refreshOpenProfileIfNeeded() {
    const sheet = document.getElementById("vsMemberSheet");
    if (!sheet || !sheet.classList.contains("open") || !activeProfHandle || renderingV50Card) return;
    renderRealtimeProfileModal(activeProfHandle);
  }

  /* ---------------- 5. Decorate Peers Directory & Desktop Right Rail With Truthful Presence & Follower Counts ---------------- */
  function decorateDirectoryAndRailPresence() {
    if (!window.fpVadSambad || !window.fpVadSambad.findPeer) return;
    const hi = isHi();

    /* A. Peers Directory Cards (#vsPeersResultsHost .vs-modern-pcard) */
    document.querySelectorAll("#vsPeersResultsHost .vs-modern-pcard").forEach(card => {
      const top = card.querySelector("[data-open-uid]");
      if (!top) return;
      const uid = top.getAttribute("data-open-uid");
      const peer = window.fpVadSambad.findPeer(uid);
      if (!peer) return;
      const h = cleanH(peer.username, peer.name, peer.uid);
      const pInfo = computeLastSeenAndState(h, uid, false);

      const dot = card.querySelector(".vs-presence-dot");
      if (dot) {
        dot.classList.remove("v50-dot-live", "v50-dot-recent", "v50-dot-neutral");
        dot.classList.add(pInfo.state === "live" ? "v50-dot-live" : (pInfo.state === "recent" ? "v50-dot-recent" : "v50-dot-neutral"));
      }

      const folCnt = getFollowersOf(h).length;
      let statChip = card.querySelector(".v50-dir-fchip");
      if (folCnt > 0) {
        if (!statChip) {
          statChip = document.createElement("span");
          statChip.className = "v50-dir-fchip";
          const hTag = card.querySelector(".vs-handle-tag");
          hTag?.insertAdjacentElement("afterend", statChip);
        }
        statChip.textContent = `👥 ${fmtNum(folCnt)} ${hi ? "फ़ॉलोअर्स" : (folCnt === 1 ? "Follower" : "Followers")}`;
      } else if (statChip) {
        statChip.remove();
      }
    });

    /* B. Quick Top People Discovery Strip (.vs-sp-ring[data-pchip-uid]) */
    document.querySelectorAll(".vs-sp-ring[data-pchip-uid]").forEach(ring => {
      const uid = ring.getAttribute("data-pchip-uid");
      const peer = window.fpVadSambad.findPeer(uid);
      if (!peer) return;
      const h = cleanH(peer.username, peer.name, peer.uid);
      const pInfo = computeLastSeenAndState(h, uid, false);
      const dot = ring.querySelector(".vs-spr-dot");
      if (dot) {
        dot.style.display = (pInfo.state === "live" || pInfo.state === "recent") ? "block" : "none";
        dot.style.background = pInfo.state === "live" ? "#10b981" : "#f59e0b";
      }
    });
  }

  function installInterceptors() {
    if (window.fpVadSambad && !window.fpVadSambad._v50MemberHooked) {
      window.fpVadSambad._v50MemberHooked = true;
      window.fpVadSambad.openMember = uidOrHandle => renderRealtimeProfileModal(uidOrHandle);
    }

    /* Fallback DOM observer on #vsMemberCardHost */
    const host = document.getElementById("vsMemberCardHost");
    if (host && !host._v50Obs) {
      host._v50Obs = true;
      new MutationObserver(() => {
        if (renderingV50Card) return;
        if (!host.querySelector(".v50-hero")) {
          const h3Txt = (host.querySelector(".sheet-hdr h3")?.textContent || "").replace("🪪", "").trim();
          const h = cleanH(h3Txt);
          if (h) renderRealtimeProfileModal(h);
        }
      }).observe(host, { childList: true });
    }

    /* Sync any + Follow button click on Feed Cards, Reels, or Directory to Cloud Follow Graph */
    if (!document._v50FollowDelegated) {
      document._v50FollowDelegated = true;
      document.addEventListener("click", e => {
        const fBtn = e.target.closest("[data-follow-uid]");
        if (!fBtn) return;
        const uid = fBtn.getAttribute("data-follow-uid");
        if (!uid) return;
        setTimeout(() => {
          const target = window.fpVadSambad?.findPeer(uid);
          if (!target) return;
          let eng = {};
          try { eng = JSON.parse(localStorage.getItem(ENGAGE_KEY) || "{}") || {}; } catch (err) {}
          const nowFollowing = Boolean(eng.followed && eng.followed[uid]);
          setFollowRelationship(target, nowFollowing, false);
        }, 25);
      });
    }

    /* Hook Supabase config save so Social Graph WebSocket connects right after activation */
    if (window.fpSupabaseMedia && typeof window.fpSupabaseMedia.syncRemoteConfig === "function" && !window.fpSupabaseMedia._v50Hooked) {
      window.fpSupabaseMedia._v50Hooked = true;
      const origCfg = window.fpSupabaseMedia.syncRemoteConfig;
      window.fpSupabaseMedia.syncRemoteConfig = function(cfg) {
        const r = origCfg(cfg);
        sbFollowsReady = "unknown";
        setTimeout(() => {
          connectSocialRealtimeSocket();
          pullCloudFollowGraph();
        }, 160);
        return r;
      };
    }
  }

  function bootV50() {
    migrateLocalEngagedFollows();
    installInterceptors();
    setTimeout(installInterceptors, 400);
    window.addEventListener("fp-primary-ws-open", () => {
      setTimeout(connectSocialRealtimeSocket, 40);
    });
    setTimeout(() => {
      connectSocialRealtimeSocket();
      pullCloudFollowGraph();
      decorateDirectoryAndRailPresence();
    }, 950);

    /* Keep open profile relative timestamps & directory presence dots live */
    setInterval(() => {
      if (document.visibilityState !== "visible") return;
      decorateDirectoryAndRailPresence();
      refreshOpenProfileIfNeeded();
    }, 15000);

    const stage = document.getElementById("vadSambadStage");
    if (stage && typeof MutationObserver !== "undefined") {
      let raf = 0;
      new MutationObserver(() => {
        if (raf) return;
        raf = requestAnimationFrame(() => { raf = 0; decorateDirectoryAndRailPresence(); });
      }).observe(stage, { childList: true, subtree: true });
    }

    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible" && navigator.onLine) {
        connectSocialRealtimeSocket();
        broadcastMyPresenceNow();
      }
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => setTimeout(bootV50, 210));
  else setTimeout(bootV50, 210);
})();

/* =======================================================================
   FASAL PANNA v51.0 — PLATFORM STABILITY, SELF-HEALING STORAGE QUOTA GUARD,
   LRU BLOB URL GARBAGE COLLECTOR, POLYFILLS & GLOBAL ERROR TELEMETRY
   ======================================================================= */
(function initFasalPannaV51PlatformStabilityEngine() {
  const MAX_BLOB_URLS = 45;
  const ERR_RING_MAX  = 25;
  const errorRing     = [];
  const blobUrlQueue  = [];

  /* 1. Universal CSS.escape Polyfill for Older Android / In-App WebViews */
  if (typeof window.CSS === "undefined") window.CSS = {};
  if (typeof window.CSS.escape !== "function") {
    window.CSS.escape = function(val) {
      return String(val == null ? "" : val).replace(/([^a-zA-Z0-9_-])/g, "\\$1");
    };
  }

  /* 2. Self-Healing localStorage Quota Guard (Prevents 5MB QuotaExceededError Freezes!) */
  const EVICTABLE_CACHE_KEYS = [
    "fp_indic_trans_cache_v33",
    "fp_indic_trans_cache_v30",
    "fp_trans_cache_v16",
    "fp_song_preview_cache_v23",
    "fp_live_news_v16_3",
    "fp_live_news_v15",
    "fp_growth_bundle_v44"
  ];

  let origSetItem = null;

  function compactHeavyBase64InLocalStorage() {
    if (!origSetItem) return;
    try {
      const rawDms = localStorage.getItem("fp_vs_dms_v22");
      if (rawDms && rawDms.length > 900000) {
        const arr = JSON.parse(rawDms);
        if (Array.isArray(arr) && arr.length > 40) {
          const cutoff = arr.length - 35;
          for (let i = 0; i < cutoff; i++) {
            if (arr[i] && typeof arr[i].text === "string" && arr[i].text.length > 14000 && arr[i].text.includes("data:image/")) {
              arr[i].text = arr[i].text.replace(/"src"\s*:\s*"data:image\/[^"]+"/, '"src":""');
            }
          }
          origSetItem.call(localStorage, "fp_vs_dms_v22", JSON.stringify(arr.slice(-180)));
        }
      }
    } catch (e) {}

    try {
      const rawPosts = localStorage.getItem("fp_vs_posts_v26");
      if (rawPosts && rawPosts.length > 1200000) {
        const pArr = JSON.parse(rawPosts);
        if (Array.isArray(pArr) && pArr.length > 25) {
          origSetItem.call(localStorage, "fp_vs_posts_v26", JSON.stringify(pArr.slice(0, 45)));
        }
      }
    } catch (e) {}
  }

  try {
    if (typeof Storage !== "undefined" && Storage.prototype && !Storage.prototype._v51Guarded) {
      origSetItem = Storage.prototype.setItem;
      Storage.prototype.setItem = function(key, value) {
        try {
          return origSetItem.call(this, key, value);
        } catch (err) {
          if (this === window.localStorage) {
            for (let i = 0; i < EVICTABLE_CACHE_KEYS.length; i++) {
              try { localStorage.removeItem(EVICTABLE_CACHE_KEYS[i]); } catch (e2) {}
            }
            compactHeavyBase64InLocalStorage();
            try {
              return origSetItem.call(this, key, value);
            } catch (err2) {
              recordDiagnostic("storage_quota_full", String(key));
            }
          }
        }
      };
      Storage.prototype._v51Guarded = true;
    }
  } catch (e) {}

  /* 3. Bounded LRU Object-URL Garbage Collector (Prevents Mobile RAM Bloat in Long Media Sessions) */
  try {
    if (typeof URL !== "undefined" && typeof URL.createObjectURL === "function" && !URL.createObjectURL._v51Tracked) {
      const origCreate = URL.createObjectURL.bind(URL);
      const origRevoke = URL.revokeObjectURL.bind(URL);

      URL.createObjectURL = function(obj) {
        const u = origCreate(obj);
        if (u && typeof u === "string") {
          blobUrlQueue.push(u);
          while (blobUrlQueue.length > MAX_BLOB_URLS) {
            const oldest = blobUrlQueue.shift();
            const stillMounted = Boolean(oldest && document.querySelector(`[src="${CSS.escape(oldest)}"]`));
            if (oldest && !stillMounted) {
              try { origRevoke(oldest); } catch (e) {}
            }
          }
        }
        return u;
      };
      URL.createObjectURL._v51Tracked = true;
    }
  } catch (e) {}

  /* 4. Idle Background Tab WebSocket Saver (Releases Battery & Cloud Sockets After 3 Min Hidden) */
  let hiddenIdleTimer = null;
  document.addEventListener("visibilitychange", () => {
    clearTimeout(hiddenIdleTimer);
    if (document.visibilityState === "hidden") {
      hiddenIdleTimer = setTimeout(() => {
        if (document.visibilityState === "hidden" && window._fpPrimaryRealtimeWs) {
          try { window._fpPrimaryRealtimeWs.close(); } catch (e) {}
        }
      }, 180000);
    }
  });

  /* 5. Non-Intrusive Global Error & Unhandled Promise Boundary (`window.fpDiagnostics`) */
  function recordDiagnostic(kind, detail) {
    errorRing.push({
      ts: new Date().toISOString(),
      kind: kind,
      detail: String(detail || "").slice(0, 260)
    });
    if (errorRing.length > ERR_RING_MAX) errorRing.shift();
  }

  window.addEventListener("error", ev => {
    const msg = String((ev && ev.message) || "");
    if (/ResizeObserver loop/i.test(msg)) return;
    recordDiagnostic("runtime_error", `${msg} @ ${ev.filename || ""}:${ev.lineno || 0}`);
  });

  window.addEventListener("unhandledrejection", ev => {
    const reason = ev && ev.reason;
    const msg = String((reason && reason.message) ? reason.message : reason);
    if (/AbortError|The user aborted a request/i.test(msg)) {
      ev.preventDefault();
      return;
    }
    recordDiagnostic("unhandled_promise", msg);
  });

  window.fpDiagnostics = {
    version: "v64.2",
    getReport: () => ({
      version: "v64.2",
      online: navigator.onLine,
      realtimeConnected: Boolean(window._fpV47RealtimeConnected),
      sharedWebSocketOpen: Boolean(window._fpPrimaryRealtimeWs && window._fpPrimaryRealtimeWs.readyState === 1),
      activeBlobUrls: blobUrlQueue.length,
      recentErrors: errorRing.slice()
    }),
    compactStorageNow: compactHeavyBase64InLocalStorage
  };
})();

/* =======================================================================
   FASAL PANNA v52.0 — SENTINEL CLIENT TELEMETRY PROBE, SLOW-API DETECTOR
   & REMOTE SELF-HEALING COMMAND RECEIVER (ZERO PII • MULTIPLEXED SOCKET)
   ======================================================================= */
(function initFasalPannaV52ClientSentinelProbe() {
  const SB_CFG_KEY         = "fp_supabase_cfg_v42";
  const CLIENT_SESSION_ID  = "fps_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const MAX_PERSISTED_ERRS = 4;
  const SLOW_API_MS        = 5800;

  let persistedCount = 0;
  let seenErrorSigs  = {};
  let sentinelWs     = null;
  let sentinelJoined = false;
  let sentinelRef    = 5000;
  let sbOpsTableOk   = "unknown"; // "unknown" | "ready" | "missing"

  function detectClientPlatform() {
    const ua = navigator.userAgent || "";
    if (/Instagram/i.test(ua)) return "Instagram WebView";
    if (/FBAN|FBAV/i.test(ua)) return "Facebook WebView";
    if (/WhatsApp/i.test(ua))  return "WhatsApp WebView";
    if (String(document.referrer || "").indexOf("android-app://") === 0) return "Android APK / TWA";
    if (document.body?.classList.contains("fp-is-installed") || window.navigator.standalone) return "Installed PWA";
    return /Android|iPhone|iPad|iPod/i.test(ua) ? "Mobile Web" : "Desktop Web";
  }

  function getClientContext() {
    const prof = (window.fpVadSambad && window.fpVadSambad.getProfile) ? window.fpVadSambad.getProfile() : null;
    const handle = (prof && prof.name && window.fpVadSambad?.normalizeHandle)
      ? ("@" + window.fpVadSambad.normalizeHandle(prof.username, prof.name, prof.uid))
      : "guest";
    const dist = document.getElementById("dist")?.value
      || document.getElementById("locDistLabel")?.textContent?.replace("▾", "").trim()
      || "Jaipur";
    const crop = (typeof cropId !== "undefined" && cropId) ? String(cropId) : "wheat";
    const vert = document.body?.getAttribute("data-vertical") || "vad";
    const diag = (window.fpDiagnostics && window.fpDiagnostics.getReport) ? window.fpDiagnostics.getReport() : {};
    return {
      clientId: CLIENT_SESSION_ID,
      version: "v64.2",
      platform: detectClientPlatform(),
      vertical: vert,
      district: String(dist).slice(0, 40),
      crop: String(crop).slice(0, 28),
      role: (prof && prof.role) ? String(prof.role) : "visitor",
      handleHint: handle,
      wsOk: Boolean(window._fpPrimaryRealtimeWs && window._fpPrimaryRealtimeWs.readyState === 1),
      errorsCount: Array.isArray(diag.recentErrors) ? diag.recentErrors.length : 0,
      lastError: (Array.isArray(diag.recentErrors) && diag.recentErrors.length)
        ? diag.recentErrors[diag.recentErrors.length - 1].detail
        : "",
      ts: new Date().toISOString()
    };
  }

  function getSbCfg() {
    if (window.fpSupabaseMedia && typeof window.fpSupabaseMedia.getConfig === "function") {
      const c = window.fpSupabaseMedia.getConfig();
      if (c && /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(c.url || "") && String(c.anonKey || "").length > 15) return c;
    }
    try {
      const s = JSON.parse(localStorage.getItem(SB_CFG_KEY) || "null");
      if (s && /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(s.url || "") && String(s.anonKey || "").length > 15) return s;
    } catch (e) {}
    return null;
  }

  function sbHeaders(cfg, extra) {
    const h = Object.assign({ "apikey": cfg.anonKey, "Content-Type": "application/json" }, extra || {});
    if (String(cfg.anonKey).startsWith("eyJ")) h["Authorization"] = "Bearer " + cfg.anonKey;
    return h;
  }

  function sendSentinelWs(eventName, payload) {
    if (!sentinelWs || sentinelWs.readyState !== 1 || !sentinelJoined) return false;
    try {
      sentinelWs.send(JSON.stringify({
        topic: "realtime:fp_ops_sentinel_v52",
        event: "broadcast",
        payload: { type: "broadcast", event: eventName, payload: payload },
        ref: String(++sentinelRef)
      }));
      return true;
    } catch (e) { return false; }
  }

  async function reportIncidentToCloud(severity, kind, message, extraMeta) {
    const cleanMsg = String(message || "").trim().slice(0, 320);
    if (!cleanMsg || !navigator.onLine) return;
    const sig = `${kind}::${cleanMsg.slice(0, 110)}`;
    if (seenErrorSigs[sig]) return;
    seenErrorSigs[sig] = 1;

    const ctx = getClientContext();
    const incident = {
      id: "ops_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 6),
      created_at: new Date().toISOString(),
      severity: severity || "error",
      kind: String(kind || "runtime_error").slice(0, 40),
      message: cleanMsg,
      platform: ctx.platform,
      vertical: ctx.vertical,
      district: ctx.district,
      app_version: ctx.version,
      meta: Object.assign({ crop: ctx.crop, clientId: ctx.clientId }, extraMeta || {})
    };

    /* 1. Instant zero-cost WebSocket broadcast to open Admin Ops Agent console */
    sendSentinelWs("sentinel_incident", incident);

    /* 2. Throttled persistent storage (max 4 incidents per session) */
    if (persistedCount >= MAX_PERSISTED_ERRS) return;
    persistedCount++;

    const cfg = getSbCfg();
    if (cfg && sbOpsTableOk !== "missing") {
      try {
        const r = await fetch(`${cfg.url}/rest/v1/fp_ops_telemetry`, {
          method: "POST",
          headers: sbHeaders(cfg, { "Prefer": "return=minimal" }),
          body: JSON.stringify(incident)
        });
        if (r.ok) {
          sbOpsTableOk = "ready";
          return;
        }
        if (r.status === 404 || r.status === 400) sbOpsTableOk = "missing";
      } catch (e) {}
    }

    /* Fallback: lightweight beacon to Code.gs ops_telemetry_ingest */
    if (window.fpVadSambad && typeof window.fpVadSambad.postGas === "function") {
      window.fpVadSambad.postGas({
        action: "ops_telemetry_ingest",
        severity: incident.severity,
        kind: incident.kind,
        message: incident.message,
        platform: incident.platform,
        vertical: incident.vertical,
        district: incident.district,
        version: incident.app_version
      }, 7000);
    }
  }

  /* Execute safe remote self-healing commands broadcast by Admin Ops Agent */
  function executeRemoteOpsCommand(cmdObj) {
    if (!cmdObj || !cmdObj.cmd) return;
    const c = cmdObj.cmd;
    if (c === "ping_clients") {
      sendSentinelWs("sentinel_pong", getClientContext());
    } else if (c === "force_sw_update") {
      if ("serviceWorker" in navigator) {
        navigator.serviceWorker.getRegistration().then(reg => {
          if (reg) reg.update().catch(() => {});
        }).catch(() => {});
      }
      sendSentinelWs("sentinel_pong", Object.assign(getClientContext(), { healed: "sw_update_triggered" }));
    } else if (c === "purge_volatile_caches") {
      [
        "fp_indic_trans_cache_v33", "fp_indic_trans_cache_v30",
        "fp_live_news_v16_3", "fp_growth_bundle_v44"
      ].forEach(k => { try { localStorage.removeItem(k); } catch (e) {} });
      if (window.fpDiagnostics && typeof window.fpDiagnostics.compactStorageNow === "function") {
        window.fpDiagnostics.compactStorageNow();
      }
      sendSentinelWs("sentinel_pong", Object.assign(getClientContext(), { healed: "volatile_caches_purged" }));
    }
  }

  /* Multiplex onto v47's existing Phoenix WebSocket (0 extra sockets!) */
  function attachSentinelChannelToSharedWs() {
    const ws = window._fpPrimaryRealtimeWs;
    if (!ws || (ws.readyState !== 0 && ws.readyState !== 1)) return;
    if (sentinelWs === ws && ws._v52SentinelAttached) return;

    sentinelWs = ws;
    ws._v52SentinelAttached = true;
    sentinelJoined = false;

    const doJoin = () => {
      if (ws.readyState !== 1) return;
      const cfg = getSbCfg();
      const joinPayload = {
        config: { broadcast: { ack: false, self: false }, presence: { key: "" } }
      };
      if (cfg && String(cfg.anonKey).startsWith("eyJ")) joinPayload.access_token = cfg.anonKey;
      try {
        ws.send(JSON.stringify({
          topic: "realtime:fp_ops_sentinel_v52",
          event: "phx_join",
          payload: joinPayload,
          ref: String(++sentinelRef)
        }));
      } catch (e) {}
    };

    if (ws.readyState === 1) doJoin();
    else ws.addEventListener("open", doJoin, { once: true });

    ws.addEventListener("message", ev => {
      let pkt = null;
      try { pkt = JSON.parse(ev.data); } catch (e) {}
      if (!pkt) return;
      if (pkt.event === "phx_reply" && pkt.topic === "realtime:fp_ops_sentinel_v52" && pkt.payload?.status === "ok") {
        sentinelJoined = true;
        sendSentinelWs("sentinel_pong", getClientContext());
        return;
      }
      if (pkt.topic === "realtime:fp_ops_sentinel_v52" && pkt.event === "broadcast" && pkt.payload?.event === "sentinel_command") {
        executeRemoteOpsCommand(pkt.payload.payload);
      }
    });

    ws.addEventListener("close", () => { sentinelJoined = false; }, { once: true });
  }

  /* Passive API Latency & HTTP Failure Probe (Monitors Apps Script & Supabase calls) */
  function installApiLatencyProbe() {
    if (!window.fetch || window.fetch._v52LatencyHooked) return;
    const prevFetch = window.fetch.bind(window);
    window.fetch = async function(input, init) {
      const urlStr = typeof input === "string" ? input : (input && input.url ? input.url : "");
      const isMonitored = urlStr.includes("script.google.com") || urlStr.includes("supabase.co/storage") || urlStr.includes("supabase.co/rest");
      if (!isMonitored || urlStr.includes("fp_ops_telemetry") || urlStr.includes("ops_telemetry_ingest")) {
        return prevFetch(input, init);
      }
      const t0 = performance.now();
      try {
        const res = await prevFetch(input, init);
        const dur = Math.round(performance.now() - t0);
        if (!res.ok && res.status >= 500) {
          const target = urlStr.includes("supabase.co") ? "Supabase" : "AppsScript";
          reportIncidentToCloud("error", "api_http_5xx", `${target} HTTP ${res.status} (${dur}ms)`, { status: res.status, ms: dur });
        } else if (dur >= SLOW_API_MS) {
          const target = urlStr.includes("supabase.co") ? "Supabase" : "AppsScript";
          reportIncidentToCloud("warning", "slow_api_latency", `${target} slow response: ${dur}ms`, { ms: dur });
        }
        return res;
      } catch (err) {
        const msg = String((err && err.message) ? err.message : err);
        if (!/AbortError|aborted/i.test(msg) && navigator.onLine) {
          const target = urlStr.includes("supabase.co") ? "Supabase" : "AppsScript";
          reportIncidentToCloud("warning", "network_fetch_fail", `${target} fetch error: ${msg.slice(0, 120)}`);
        }
        throw err;
      }
    };
    window.fetch._v52LatencyHooked = true;
  }

  window.addEventListener("error", ev => {
    const msg = String((ev && ev.message) || "");
    if (!msg || /ResizeObserver loop|Script error\.?$/i.test(msg)) return;
    const loc = `${(ev.filename || "").split("/").pop()}:${ev.lineno || 0}`;
    reportIncidentToCloud("error", "js_runtime_error", `${msg} (${loc})`);
  });

  window.addEventListener("unhandledrejection", ev => {
    const r = ev && ev.reason;
    const msg = String((r && r.message) ? r.message : r);
    if (!msg || /AbortError|aborted/i.test(msg)) return;
    reportIncidentToCloud("error", "unhandled_promise", msg);
  });

  window.addEventListener("fp-primary-ws-open", () => setTimeout(attachSentinelChannelToSharedWs, 60));
  installApiLatencyProbe();
  setTimeout(attachSentinelChannelToSharedWs, 1200);

  window.fpSentinelClient = {
    getContext: getClientContext,
    reportIncident: reportIncidentToCloud
  };
})();

/* =======================================================================
   FASAL PANNA v53.0 — UNIFIED LANGUAGE ENGINE, REAL-TIME ACTIVITY
   NOTIFICATION CENTER & CROSS-PLATFORM STATE SYNC (ALL 3 VERTICALS)
   ======================================================================= */
(function initFasalPannaV53UnifiedPlatformSync() {
  const NOTIF_KEY_V53   = "fp_rt_notifs_v53";
  const READ_IDS_KEY    = "fp_rt_read_ids_v53";
  const LEGACY_NOTIF_K  = "fp_rt_notifs_v19";
  const COMPLETE_MED_RE = /\[\[FP_MEDIA:(\{[\s\S]*?\})\]\]\s*([\s\S]*)$/;

  const ROLE_LABELS = {
    farmer:  { icon: "🌾", en: "Farmer",        hi: "किसान" },
    expert:  { icon: "🔬", en: "Agronomist",    hi: "कृषि विशेषज्ञ" },
    student: { icon: "🎓", en: "Agri Student",  hi: "कृषि छात्र" },
    dealer:  { icon: "🏪", en: "Agri Supplier", hi: "कृषि विक्रेता" },
    user:    { icon: "🌱", en: "Member",        hi: "सदस्य" }
  };

  let readMap = {};
  let customNotifs = [];
  let activeBellTab = "activity"; // "activity" | "weather"
  let syncDebounce = null;

  try { readMap = JSON.parse(localStorage.getItem(READ_IDS_KEY) || "{}") || {}; } catch (e) { readMap = {}; }
  try {
    const rawOld = JSON.parse(localStorage.getItem(NOTIF_KEY_V53) || localStorage.getItem(LEGACY_NOTIF_K) || "[]") || [];
    customNotifs = rawOld.filter(n =>
      n && n.id &&
      !String(n.id).startsWith("rtn_seed_") &&
      !String(n.postId || "").startsWith("vs_seed_")
    ).slice(0, 40);
    localStorage.setItem(NOTIF_KEY_V53, JSON.stringify(customNotifs));
    localStorage.setItem(LEGACY_NOTIF_K, JSON.stringify(customNotifs));
  } catch (e) { customNotifs = []; }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  /* ---------------- 1. Deterministic Language Truth ---------------- */
  function getLangState() {
    if (window.fpIndicLang && typeof window.fpIndicLang.getMeta === "function") {
      const m = window.fpIndicLang.getMeta();
      if (m && m.code) {
        return {
          code: m.code,
          base: m.base === "hi" ? "hi" : "en",
          isHiBase: m.base === "hi",
          isRegional: m.code !== "en" && m.code !== "hi",
          meta: m
        };
      }
    }
    const l = (typeof lang !== "undefined" && lang === "hi") ? "hi" : "en";
    return { code: l, base: l, isHiBase: l === "hi", isRegional: false, meta: { code: l, base: l } };
  }

  function syncHtmlAndCoreLangAttr() {
    const st = getLangState();
    document.documentElement.setAttribute("lang", st.code);
    if (typeof lang !== "undefined" && lang !== st.base) {
      try { lang = st.base; } catch (e) {}
    }
  }

  function getMeProfile() {
    const p = (window.fpVadSambad && window.fpVadSambad.getProfile) ? window.fpVadSambad.getProfile() : null;
    if (p && p.name) {
      const h = window.fpVadSambad.normalizeHandle ? window.fpVadSambad.normalizeHandle(p.username, p.name, p.uid) : (p.username || "member");
      return Object.assign({}, p, { username: h });
    }
    return null;
  }

  function roleBadgeLabel(roleId, hi) {
    const rm = ROLE_LABELS[String(roleId || "user").toLowerCase()] || ROLE_LABELS.user;
    return `${rm.icon} ${hi ? rm.hi : rm.en}`;
  }

  function parseTsMs(raw) {
    if (typeof raw === "number" && raw > 1000000000000) return raw;
    const s = String(raw || "").trim();
    if (!s) return 0;
    const iso = /^\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}/.test(s) ? (s.replace(" ", "T") + "+05:30") : s;
    const t = Date.parse(iso);
    return isNaN(t) ? 0 : t;
  }

  const BASELINE_INIT_KEY = "fp_rt_baseline_v55";
  let showClearedHistory  = false;
  let activeNotifFilter   = "all"; // "all" | "dm" | "replies" | "social"
  let notifWsHooked       = null;

  function fmtAgo(tsMs, hi) {
    if (!tsMs || tsMs <= 0) return hi ? "अभी" : "now";
    const sec = Math.max(1, Math.round((Date.now() - tsMs) / 1000));
    if (sec < 55) return hi ? "अभी" : "now";
    const m = Math.floor(sec / 60);
    if (m < 60) return hi ? `${m} मि॰` : `${m}m`;
    const h = Math.floor(m / 60);
    if (h < 24) return hi ? `${h} घं॰` : `${h}h`;
    const d = Math.floor(h / 24);
    return hi ? `${d} दि॰` : `${d}d`;
  }

  function injectV55NotifStyles() {
    if (document.getElementById("fpV55NotifStyles")) return;
    const st = document.createElement("style");
    st.id = "fpV55NotifStyles";
    st.textContent = `
      #rtNotifSheet .sheet{max-width:460px;padding:14px 14px 16px}
      #rtNotifSheet .rt-hub-tabs{margin-bottom:8px}
      .v55-ntoolbar{display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:8px;flex-wrap:wrap}
      .v55-nfilters{display:flex;align-items:center;gap:4px;overflow-x:auto;scrollbar-width:none;flex:1}
      .v55-nfilters::-webkit-scrollbar{display:none}
      .v55-nfpill{border:1px solid #e2e8f0;background:#f8fafc;color:#475569;border-radius:999px;padding:3px 9px;font-size:.68rem;font-weight:800;cursor:pointer;white-space:nowrap;transition:all .13s}
      .v55-nfpill.on{background:#0b2218;border-color:#0b2218;color:#fff}
      .v55-ntools-r{display:flex;align-items:center;gap:6px;flex-shrink:0;margin-left:auto}
      .v55-nhist-btn{border:1px solid #e2e8f0;background:#fff;color:#64748b;border-radius:999px;padding:3px 8px;font-size:.67rem;font-weight:800;cursor:pointer;white-space:nowrap}
      .v55-nhist-btn.on{background:#eff6ff;border-color:#93c5fd;color:#1d4ed8}
      .v55-nclr-btn{border:none;background:#ecfdf5;color:#047857;border-radius:999px;padding:3px 9px;font-size:.68rem;font-weight:850;cursor:pointer;white-space:nowrap}
      .v55-nclr-btn:hover{background:#d1fae5}
      #rtNotifList{display:flex;flex-direction:column;gap:6px;max-height:60vh;overflow-y:auto;overflow-x:hidden;padding-right:1px}
      .v55-nrow{
        display:flex;align-items:center;gap:9px;padding:8px 10px;border-radius:13px;
        background:#ffffff;border:1px solid #e2e8f0;border-left:3px solid #10b981;
        cursor:pointer;position:relative;transition:transform .16s ease,opacity .16s ease,background .12s;
        user-select:none;box-shadow:0 1px 3px rgba(15,23,42,.03);
      }
      .v55-nrow:hover{background:#f8fafc}
      .v55-nrow:active{transform:scale(.992)}
      .v55-nrow.is-cleared{border-left-color:#cbd5e1;background:#f8fafc;opacity:.76}
      .v55-nrow.is-urgent{border-left-color:#ef4444;background:#fffafa}
      .v55-nrow.dismissing{transform:translateX(36px);opacity:0;pointer-events:none}
      .v55-nav{position:relative;width:37px;height:37px;flex-shrink:0}
      .v55-nav img{width:37px;height:37px;border-radius:50%;object-fit:cover;border:1.5px solid #e2e8f0;background:#f1f5f9}
      .v55-nkind{
        position:absolute;right:-3px;bottom:-2px;width:17px;height:17px;border-radius:50%;
        background:#0b2218;color:#fff;font-size:.58rem;display:flex;align-items:center;justify-content:center;
        border:1.5px solid #fff;box-shadow:0 1px 3px rgba(0,0,0,.16);
      }
      .v55-nlive{
        position:absolute;left:-1px;top:-1px;width:10px;height:10px;border-radius:50%;
        background:#10b981;border:2px solid #fff;
      }
      .v55-nmain{min-width:0;flex:1}
      .v55-ntop{display:flex;align-items:center;gap:5px;min-width:0}
      .v55-nname{font-size:.78rem;font-weight:850;color:#0f172a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:155px}
      .v55-nbadge{font-size:.6rem;font-weight:850;padding:1px 6px;border-radius:999px;background:#ecfdf5;color:#047857;border:1px solid #a7f3d0;white-space:nowrap;flex-shrink:0}
      .v55-nbadge.role{background:#f1f5f9;color:#475569;border-color:#e2e8f0}
      .v55-ntime{font-size:.65rem;font-weight:750;color:#64748b;margin-left:auto;flex-shrink:0;font-variant-numeric:tabular-nums}
      .v55-ntxt{
        font-size:.74rem;line-height:1.34;color:#334155;margin-top:2px;
        display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;
      }
      .v55-nright{display:flex;align-items:center;gap:4px;flex-shrink:0}
      .v55-ngo{
        height:25px;padding:0 8px;border-radius:8px;border:1px solid #a7f3d0;
        background:#ecfdf5;color:#065f46;font-size:.67rem;font-weight:850;cursor:pointer;white-space:nowrap;
      }
      .v55-ngo:hover{background:#10b981;border-color:#10b981;color:#fff}
      .v55-nx{
        width:24px;height:24px;border-radius:50%;border:none;background:transparent;
        color:#94a3b8;font-size:.74rem;font-weight:900;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;
      }
      .v55-nx:hover{background:#fee2e2;color:#b91c1c}
      .v55-nempty{padding:20px 14px;text-align:center;background:#f8fafc;border:1px dashed #cbd5e1;border-radius:14px}
      .v55-live-dot{display:inline-block;width:7px;height:7px;border-radius:50%;background:#10b981;box-shadow:0 0 0 3px rgba(16,185,129,.2);margin-right:4px;vertical-align:middle}
    `;
    document.head.appendChild(st);
  }

  /* Complete Humanizer for All 8 Internal [[FP_*:...]] Envelopes (Zero Raw JSON Leaks!) */
  function cleanDmPreviewText(rawText, hi) {
    let s = String(rawText || "").trim();
    if (!s) return "";

    /* 1. Suppress internal control / chunk protocol packets completely */
    if (/^\[\[FP_(?:CTL|MCHK):/i.test(s)) return "";

    /* 2. Strip leading [[FP_REPLY:{...}]] envelope to expose user's actual reply text */
    s = s.replace(/^\[\[FP_REPLY:\{[\s\S]*?\}\]\]\s*/i, "").trim();

    /* 3. [[FP_SHARE:{kind:"reel"|"post", author:"@...", cap:"...", song:"..."}]] (handles full or truncated!) */
    if (s.includes("[[FP_SHARE:")) {
      const mFull = s.match(/\[\[FP_SHARE:(\{[\s\S]*?\})\]\]\s*([\s\S]*)$/i);
      let meta = {};
      let trailingNote = "";
      if (mFull) {
        try { meta = JSON.parse(mFull[1]); } catch (e) {}
        trailingNote = String(mFull[2] || "").trim();
      } else {
        const kM = s.match(/"kind"\s*:\s*"([^"]+)"/i);
        const aM = s.match(/"author"\s*:\s*"([^"]+)"/i);
        const cM = s.match(/"cap"\s*:\s*"([^"]*)"/i);
        meta = { kind: kM ? kM[1] : "post", author: aM ? aM[1] : "", cap: cM ? cM[1] : "" };
      }
      const isReel = String(meta.kind || "").toLowerCase() === "reel";
      const auth = meta.author ? (String(meta.author).startsWith("@") ? meta.author : "@" + meta.author) : "";
      const label = isReel
        ? (hi ? `🎬 ${auth ? auth + " की " : ""}रील साझा की` : `🎬 Shared ${auth ? auth + "'s " : "a "}Reel`)
        : (hi ? `📝 ${auth ? auth + " की " : ""}पोस्ट साझा की` : `📝 Shared ${auth ? auth + "'s " : "a "}post`);
      const extra = trailingNote || String(meta.cap || "").trim();
      return extra ? `${label}: "${extra.slice(0, 48)}${extra.length > 48 ? "…" : ""}"` : label;
    }

    /* 4. [[FP_MEDIA:{kind:"image"|"video"|"audio"|...}]] */
    if (s.includes("[[FP_MEDIA:")) {
      const mMed = s.match(COMPLETE_MED_RE);
      let meta = {}, cap = "";
      if (mMed) {
        try { meta = JSON.parse(mMed[1]); } catch (e) {}
        cap = String(mMed[2] || "").trim();
      } else {
        const kM = s.match(/"kind"\s*:\s*"([^"]+)"/i);
        meta = { kind: kM ? kM[1] : "file" };
      }
      const kind = String(meta.kind || "").toLowerCase();
      const prefix = kind === "image" ? (hi ? "📷 फ़ोटो भेजी" : "📷 Sent a photo")
        : (kind === "video" ? (hi ? "🎬 वीडियो भेजा" : "🎬 Sent a video")
        : (kind === "audio" ? (hi ? "🎤 वॉइस नोट भेजा" : "🎤 Voice note")
        : (hi ? "📄 दस्तावेज़ भेजा" : "📄 Sent a document")));
      return cap ? `${prefix}: "${cap.slice(0, 46)}${cap.length > 46 ? "…" : ""}"` : prefix;
    }

    /* 5. [[FP_CROP:{icon, crop, title}]] */
    if (s.includes("[[FP_CROP:")) {
      let meta = {};
      const mCr = s.match(/\[\[FP_CROP:(\{[\s\S]*?\})\]\]/i);
      if (mCr) { try { meta = JSON.parse(mCr[1]); } catch (e) {} }
      const ic = meta.icon || "🌾";
      const cr = meta.crop || (hi ? "फ़सल गाइड" : "Crop Guide");
      return hi ? `${ic} ${cr} गाइड कार्ड साझा किया` : `${ic} Shared ${cr} guide card`;
    }

    /* 6. [[FP_MANDI:{quote, delta}]] */
    if (s.includes("[[FP_MANDI:")) {
      let meta = {};
      const mMd = s.match(/\[\[FP_MANDI:(\{[\s\S]*?\})\]\]/i);
      if (mMd) { try { meta = JSON.parse(mMd[1]); } catch (e) {} }
      return hi ? `📈 मंडी भाव: ${meta.quote || "लाइव मंडी"}` : `📈 Mandi rate: ${meta.quote || "Live APMC"}`;
    }

    /* 7. [[FP_WAVE:{...}]] */
    if (s.includes("[[FP_WAVE:")) {
      const cleanWave = s.replace(/\[\[FP_WAVE:\{[\s\S]*?\}\]\]\s*/i, "").trim();
      return cleanWave ? cleanWave.slice(0, 68) : (hi ? "👋 नमस्ते भेजा!" : "👋 Waved Namaste!");
    }

    /* 8. Safety strip for any unknown future bracket token */
    s = s.replace(/\[\[FP_[A-Z0-9_]+:[\s\S]*?\]\]/gi, "").trim();
    return s.slice(0, 76);
  }

  function persistReadMap() {
    try {
      /* Bound readMap size cleanly to 600 recent keys */
      const keys = Object.keys(readMap);
      if (keys.length > 650) {
        keys.slice(0, keys.length - 500).forEach(k => delete readMap[k]);
      }
      localStorage.setItem(READ_IDS_KEY, JSON.stringify(readMap));
    } catch (e) {}
  }

  function markNotificationIdsRead(idsArr) {
    if (!Array.isArray(idsArr) || !idsArr.length) return;
    const now = Date.now();
    let changed = false;
    idsArr.forEach(id => {
      if (id && !readMap[id]) {
        readMap[id] = now;
        changed = true;
      }
    });
    if (changed) {
      persistReadMap();
      syncBellBadgeCount();
    }
  }

  /* ---------------- 2. Real-Time De-Clumped Zero-Inbox Notification Synthesizer ---------------- */
  function buildLiveActivityNotifications() {
    const st = getLangState();
    const hi = st.isHiBase;
    const me = getMeProfile();
    const myUid = (me && me.uid) || "";
    const myH = (me && me.username) || "";
    const curDist = String(document.getElementById("dist")?.value || "Jaipur").trim();

    let peerReadTs = {};
    try { peerReadTs = JSON.parse(localStorage.getItem("fp_dm_read_ts_v39") || "{}") || {}; } catch (e) {}
    const isFirstBaseline = !localStorage.getItem(BASELINE_INIT_KEY);
    let baselineTouched = false;

    const activeItems  = [];
    const clearedItems = [];

    const pushRow = obj => {
      if (!obj || !obj.id) return;
      const subs = (Array.isArray(obj.subIds) && obj.subIds.length) ? obj.subIds : [obj.id];
      obj.subIds = subs;
      const unreadSubs = subs.filter(sid => !readMap[sid]);
      obj.unread = unreadSubs.length > 0;
      obj.unreadSubCount = unreadSubs.length;
      if (obj.unread) activeItems.push(obj);
      else clearedItems.push(obj);
    };

    /* A. Real-Time Pushed Events (Live WS Events) */
    customNotifs.forEach(n => {
      if (!n || String(n.id).startsWith("rtn_seed_") || String(n.postId || "").startsWith("vs_seed_")) return;
      const rawTxt = hi ? (n.hi || n.en || "") : (n.en || n.hi || "");
      const cleanTxt = cleanDmPreviewText(rawTxt, hi) || rawTxt;
      if (!cleanTxt) return;
      pushRow({
        id: n.id,
        subIds: [n.id],
        cat: n.kind === "dm" ? "dm" : ((n.kind === "reply" || n.kind === "mention" || n.kind === "solution") ? "replies" : "social"),
        kind: n.kind || "activity",
        icon: n.icon || "⚡",
        actorUid: n.actorUid || "",
        actorHandle: n.actorHandle || "",
        actorName: n.actorName || "Community Peer",
        badgeTxt: n.actorRole || "",
        isRoleBadge: true,
        actorAvatar: n.actorAvatar || "./icon-192.png",
        body: cleanTxt,
        postId: n.postId || "",
        ts: Number(n.ts || Date.now()),
        priority: 3
      });
    });

    /* B. Incoming 1-on-1 Direct Messages — Rolled Up Cleanly Per Sender (1 Sleek Row per Peer!) */
    const dms = (window._fpPeerHubApi && window._fpPeerHubApi.getDms) ? window._fpPeerHubApi.getDms() : [];
    const dmGroups = new Map(); // senderKey -> { msgs, unreadIds, allIds, latestMsg, latestTs, senderName, senderAv, senderUid, senderH }

    dms.forEach(m => {
      if (!m || !m.id || m.id === "dm_welcome_1") return;
      const fH = String(m.fromHandle || "").toLowerCase().replace(/^['@]+/, "").trim();
      const tH = String(m.toHandle || "").toLowerCase().replace(/^['@]+/, "").trim();
      const toMe = Boolean(me && ((myH && tH === myH) || (myUid && m.toUid === myUid)) && fH !== myH && (!myUid || m.fromUid !== myUid));
      if (!toMe) return;

      const preview = cleanDmPreviewText(m.text, hi);
      if (!preview) return; // Skips [[FP_CTL:...]] and [[FP_MCHK:...]] silently!

      const ts = parseTsMs(m.createdAt) || Date.now();
      const dmKey = "dm_" + m.id;

      /* Auto-sync with Messenger's own read receipts & thread read timestamps! */
      const lastReadThreadMs = Math.max(
        Number(peerReadTs["h:" + fH] || 0),
        Number(peerReadTs[fH] || 0),
        Number(m.fromUid ? (peerReadTs["u:" + m.fromUid] || peerReadTs[m.fromUid] || 0) : 0)
      );
      if (m.seenAt || (lastReadThreadMs > 0 && ts <= lastReadThreadMs)) {
        if (!readMap[dmKey]) { readMap[dmKey] = Date.now(); baselineTouched = true; }
      }

      const gKey = fH || m.fromUid || "peer";
      if (!dmGroups.has(gKey)) {
        dmGroups.set(gKey, {
          senderH: fH,
          senderUid: m.fromUid || fH,
          senderName: m.fromName || ("@" + fH),
          senderAv: m.fromAvatar || "",
          allIds: [],
          unreadIds: [],
          latestPreview: preview,
          latestUnreadPreview: "",
          latestTs: 0,
          latestUnreadTs: 0
        });
      }
      const grp = dmGroups.get(gKey);
      grp.allIds.push(dmKey);
      if (m.fromAvatar && !grp.senderAv) grp.senderAv = m.fromAvatar;
      if (m.fromName && grp.senderName.startsWith("@")) grp.senderName = m.fromName;
      if (ts >= grp.latestTs) {
        grp.latestTs = ts;
        grp.latestPreview = preview;
      }
      if (!readMap[dmKey]) {
        grp.unreadIds.push(dmKey);
        if (ts >= grp.latestUnreadTs) {
          grp.latestUnreadTs = ts;
          grp.latestUnreadPreview = preview;
        }
      }
    });

    const peersList = window.fpVadSambad?.getPeers ? window.fpVadSambad.getPeers() : [];
    dmGroups.forEach((grp, gKey) => {
      let av = grp.senderAv;
      if (!av || av === "./icon-192.png") {
        const hit = peersList.find(p => p && ((grp.senderH && window.fpVadSambad?.normalizeHandle?.(p.username, p.name, p.uid) === grp.senderH) || p.uid === grp.senderUid));
        if (hit && hit.avatar) av = hit.avatar;
      }
      const uCnt = grp.unreadIds.length;
      const badgeTxt = uCnt > 1
        ? (hi ? `${uCnt} नए संदेश` : `${uCnt} new`)
        : (hi ? "संदेश" : "Chat");
      pushRow({
        id: "dmgrp_" + gKey,
        subIds: uCnt > 0 ? grp.unreadIds : grp.allIds.slice(-5),
        cat: "dm",
        kind: "dm",
        icon: "✉️",
        actorUid: grp.senderUid,
        actorHandle: grp.senderH,
        actorName: grp.senderName,
        badgeTxt: badgeTxt,
        isRoleBadge: uCnt <= 1,
        actorAvatar: av || "./icon-192.png",
        body: uCnt > 0 ? grp.latestUnreadPreview : grp.latestPreview,
        ts: uCnt > 0 ? grp.latestUnreadTs : grp.latestTs,
        priority: 5
      });
    });

    /* C. Cloud Followers Graph (fp_social_follows) */
    if (myH) {
      try {
        const edges = JSON.parse(localStorage.getItem("fp_social_graph_v50") || "{}") || {};
        Object.values(edges).forEach(e => {
          if (!e || e.targetHandle !== myH || e.followerHandle === myH) return;
          const id = `fol_${e.followerHandle}_${myH}`;
          pushRow({
            id: id,
            subIds: [id],
            cat: "social",
            kind: "follow",
            icon: "🤝",
            actorUid: e.followerUid || e.followerHandle,
            actorHandle: e.followerHandle,
            actorName: e.followerName || ("@" + e.followerHandle),
            badgeTxt: roleBadgeLabel(e.followerRole || "farmer", hi),
            isRoleBadge: true,
            actorAvatar: e.followerAvatar || "./icon-192.png",
            body: hi ? "आपसे फ़सल पन्ना समुदाय पर जुड़ गए।" : "Started following you.",
            ts: Number(e.ts || Date.now()),
            priority: 4
          });
        });
      } catch (e) {}
    }

    /* D. Community Posts: Replies, Solutions, Grouped Likes on YOUR Posts, Mentions & Fresh Peer Posts */
    const allPosts = (window.fpVadSambad && window.fpVadSambad.getPosts) ? window.fpVadSambad.getPosts() : [];
    const livePosts = allPosts.filter(p => p && p.id && !String(p.id).startsWith("vs_seed_"));
    let allLikesMap = {};
    try { allLikesMap = JSON.parse(localStorage.getItem("fp_post_likes_map_v54") || "{}") || {}; } catch (e) {}

    livePosts.forEach(p => {
      const pH = (window.fpVadSambad?.normalizeHandle) ? window.fpVadSambad.normalizeHandle(p.username, p.authorName, p.uid) : (p.username || "");
      const isMine = Boolean(me && ((myH && pH === myH) || (myUid && p.uid === myUid)));
      const pTxt = (p.text && typeof p.text === "object") ? (hi ? (p.text.hi || p.text.en) : (p.text.en || p.text.hi)) : String(p.text || "");
      const pTs = parseTsMs(p.updatedAt || p.createdAt) || Date.now();
      const shortPost = `"${pTxt.slice(0, 40)}${pTxt.length > 40 ? "…" : ""}"`;

      if (isMine) {
        let hasDirectInteractionUnread = false;

        /* 1. Replies & Verified Solutions on YOUR Post */
        (p.comments || []).forEach(c => {
          if (!c || !c.id || String(c.id).startsWith("vsc_seed_")) return;
          const cH = (window.fpVadSambad?.normalizeHandle) ? window.fpVadSambad.normalizeHandle(c.username, c.authorName, c.uid) : (c.username || "");
          if ((myH && cH === myH) || (myUid && c.uid === myUid)) return;
          const cid = "myrep_" + c.id;
          if (!readMap[cid]) hasDirectInteractionUnread = true;
          pushRow({
            id: cid,
            subIds: [cid],
            cat: "replies",
            kind: c.isSolution ? "solution" : "reply",
            icon: c.isSolution ? "✅" : "💬",
            actorUid: c.uid || cH,
            actorHandle: cH,
            actorName: c.authorName || ("@" + cH),
            badgeTxt: c.isSolution ? (hi ? "समाधान" : "Solution") : roleBadgeLabel(c.role, hi),
            isRoleBadge: !c.isSolution,
            actorAvatar: c.authorAvatar || "./icon-192.png",
            body: `${hi ? "जवाब:" : "Replied:"} "${String(c.text || "").slice(0, 64)}"`,
            postId: p.id,
            ts: parseTsMs(c.createdAt) || pTs,
            priority: 5
          });
        });

        /* 2. Named Peer Likes & Reactions Rolled Up Per Post (Zero Multi-Like Clumpiness!) */
        const rawLikers = Object.values(allLikesMap[p.id] || {}).filter(lk =>
          lk && lk.handle && lk.handle !== myH && (!myUid || lk.uid !== myUid)
        ).sort((a, b) => (Number(b.ts || 0) - Number(a.ts || 0)));

        if (rawLikers.length > 0) {
          const rxIcons = { heart: "❤️", crop: "🌾", fire: "🔥", clap: "👏", pray: "🙏" };
          const allLikeIds = rawLikers.map(lk => `mylike_${p.id}_${lk.handle}`);
          const unreadLikers = rawLikers.filter(lk => !readMap[`mylike_${p.id}_${lk.handle}`]);
          if (unreadLikers.length > 0) hasDirectInteractionUnread = true;

          const activePool = unreadLikers.length > 0 ? unreadLikers : rawLikers;
          const lead = activePool[0];
          const em = rxIcons[lead.reaction] || "❤️";
          const othersCnt = activePool.length - 1;
          const leadName = lead.name || ("@" + lead.handle);
          const actorDisplay = othersCnt > 0
            ? (hi ? `${leadName} +${othersCnt}` : `${leadName} +${othersCnt}`)
            : leadName;

          pushRow({
            id: `likegrp_${p.id}`,
            subIds: unreadLikers.length > 0 ? unreadLikers.map(lk => `mylike_${p.id}_${lk.handle}`) : allLikeIds,
            cat: "social",
            kind: "like",
            icon: em,
            actorUid: lead.uid || lead.handle,
            actorHandle: lead.handle,
            actorName: actorDisplay,
            badgeTxt: activePool.length > 1 ? `${activePool.length} ${em}` : roleBadgeLabel(lead.role || "farmer", hi),
            isRoleBadge: activePool.length <= 1,
            actorAvatar: lead.avatar || "./icon-192.png",
            body: hi ? `ने आपकी पोस्ट ${shortPost} पसंद की` : `Liked your post ${shortPost}`,
            postId: p.id,
            ts: Number(lead.ts || pTs),
            priority: 4
          });
        }

        /* 3. Clean Milestone-Only Post Reach Pulse (10, 25, 50, 100, 250, 500 views — disappears permanently once read!) */
        const views = Number(p.impressions || 0);
        const likes = Number(p.likes || 0);
        const milestones = [500, 250, 100, 50, 25, 10];
        const hitMilestone = milestones.find(ms => views >= ms) || 0;
        if (hitMilestone > 0 && !hasDirectInteractionUnread) {
          const mId = `mymilestone_${p.id}_v${hitMilestone}`;
          pushRow({
            id: mId,
            subIds: [mId],
            cat: "social",
            kind: "own_impact",
            icon: "📈",
            actorUid: myUid,
            actorHandle: myH,
            actorName: hi ? "पोस्ट रीच" : "Post Milestone",
            badgeTxt: `${views} ${hi ? "व्यूज़" : "views"}`,
            isRoleBadge: false,
            actorAvatar: (me && me.avatar) || "./icon-192.png",
            body: hi
              ? `${shortPost} ${views} किसानों तक पहुँची${likes > 0 ? ` (${likes} पसंद)` : ""}।`
              : `${shortPost} reached ${views} views${likes > 0 ? ` (${likes} likes)` : ""}.`,
            postId: p.id,
            ts: pTs,
            priority: 1
          });
        }
      } else {
        /* 4. Fresh Posts / Reels from Followed or Nearby Peers (Auto-baseline posts older than 18h on first load) */
        const pidKey = "livep_" + p.id;
        if (isFirstBaseline && (Date.now() - pTs > 18 * 3600 * 1000)) {
          readMap[pidKey] = Date.now();
          baselineTouched = true;
        }
        const isFollowed = window._fpIsFollowedConn ? window._fpIsFollowedConn(p.uid || pH) : false;
        const sameDist = curDist && String(p.location || "").toLowerCase().includes(curDist.toLowerCase());
        if (isFollowed || sameDist || (Date.now() - pTs < 24 * 3600 * 1000)) {
          const kindVerb = p.mediaType === "video"
            ? (hi ? "नई रील:" : "New Reel:")
            : (p.intent === "advice" ? (hi ? "फ़सल सवाल:" : "Asked:") : (hi ? "नई पोस्ट:" : "Posted:"));
          pushRow({
            id: pidKey,
            subIds: [pidKey],
            cat: "social",
            kind: p.intent === "advice" ? "question" : "post",
            icon: p.mediaType === "video" ? "🎬" : (p.poll ? "📊" : (p.intent === "advice" ? "❓" : "✍️")),
            actorUid: p.uid || pH,
            actorHandle: pH,
            actorName: p.authorName || ("@" + pH),
            badgeTxt: sameDist ? `📍 ${curDist}` : roleBadgeLabel(p.role, hi),
            isRoleBadge: !sameDist,
            actorAvatar: p.authorAvatar || "./icon-192.png",
            body: `${kindVerb} "${pTxt.slice(0, 62)}${pTxt.length > 62 ? "…" : ""}"`,
            postId: p.id,
            ts: pTs,
            priority: (isFollowed || sameDist) ? 2 : 1
          });
        }

        /* 5. @Mentions of You in Any Thread */
        if (myH) {
          (p.comments || []).forEach(c => {
            if (!c || !c.id || !String(c.text || "").toLowerCase().includes("@" + myH)) return;
            const cH = (window.fpVadSambad?.normalizeHandle) ? window.fpVadSambad.normalizeHandle(c.username, c.authorName, c.uid) : "";
            if (cH === myH) return;
            const mid = "ment_" + c.id;
            pushRow({
              id: mid,
              subIds: [mid],
              cat: "replies",
              kind: "mention",
              icon: "@",
              actorUid: c.uid || cH,
              actorHandle: cH,
              actorName: c.authorName || ("@" + cH),
              badgeTxt: hi ? "टैग किया" : "Mention",
              isRoleBadge: false,
              actorAvatar: c.authorAvatar || "./icon-192.png",
              body: `"${String(c.text || "").slice(0, 66)}"`,
              postId: p.id,
              ts: parseTsMs(c.createdAt) || pTs,
              priority: 5
            });
          });
        }
      }
    });

    /* E. Incoming Live Peer Waves */
    (window._vsRemoteWaves || []).forEach(w => {
      if (!w || !w.id) return;
      if (myUid && w.fromUid === myUid) return;
      if (w.toUid && myUid && w.toUid !== myUid) return;
      const wid = "wave_" + w.id;
      pushRow({
        id: wid,
        subIds: [wid],
        cat: "social",
        kind: "wave",
        icon: "👋",
        actorUid: w.fromUid,
        actorHandle: "",
        actorName: w.fromName || "Community Peer",
        badgeTxt: roleBadgeLabel(w.fromRole, hi),
        isRoleBadge: true,
        actorAvatar: w.fromAvatar || "./icon-192.png",
        body: cleanDmPreviewText(w.note || (hi ? "👋 नमस्ते भेजा!" : "👋 Waved Namaste!"), hi),
        ts: parseTsMs(w.ts) || Date.now(),
        priority: 3
      });
    });

    /* F. Active Regional Alerts Matching User's State & District */
    try {
      const gb = JSON.parse(localStorage.getItem("fp_growth_bundle_v44") || "null");
      const curSt = (typeof stateCode !== "undefined" && stateCode) ? String(stateCode).toUpperCase() : "RJ";
      (gb?.regionalAlerts || []).forEach(a => {
        if (!a || !a.id) return;
        const stOk = !a.targetState || a.targetState === "ALL" || a.targetState === curSt;
        const distOk = !a.targetDistricts || a.targetDistricts.toUpperCase() === "ALL" || a.targetDistricts.toLowerCase().includes(curDist.toLowerCase());
        if (!stOk || !distOk) return;
        const aid = "alrt_" + a.id;
        pushRow({
          id: aid,
          subIds: [aid],
          cat: "social",
          kind: "regional_alert",
          isUrgent: a.severity === "critical",
          icon: a.severity === "critical" ? "🚨" : "⚠️",
          actorUid: "",
          actorHandle: "",
          actorName: hi ? (a.titleHi || a.titleEn) : (a.titleEn || a.titleHi),
          badgeTxt: `${curDist}, ${curSt}`,
          isRoleBadge: false,
          actorAvatar: "./icon-192.png",
          body: hi ? (a.msgHi || a.msgEn || "") : (a.msgEn || a.msgHi || ""),
          ctaTarget: a.ctaTarget || "",
          ts: parseTsMs(a.updatedAt) || Date.now(),
          priority: 6
        });
      });
    } catch (e) {}

    if (isFirstBaseline) {
      try { localStorage.setItem(BASELINE_INIT_KEY, "1"); } catch (e) {}
    }
    if (baselineTouched) persistReadMap();

    const sortFn = (a, b) => (b.priority !== a.priority ? b.priority - a.priority : 0) || (b.ts - a.ts);
    activeItems.sort((a, b) => (b.ts - a.ts) || (b.priority - a.priority));
    clearedItems.sort(sortFn);

    return {
      unreadList: activeItems.slice(0, 30),
      clearedList: clearedItems.slice(0, 20)
    };
  }

  function syncBellBadgeCount() {
    const bundle = buildLiveActivityNotifications();
    const unread = bundle.unreadList.length;
    const badge = document.getElementById("notifUnreadBadge");
    if (badge) {
      badge.textContent = unread > 9 ? "9+" : String(unread);
      badge.classList.toggle("show", unread > 0);
    }
    return bundle;
  }

  function executeNotificationJump(target, sheet) {
    if (!target) return;
    markNotificationIdsRead(target.subIds || [target.id]);
    sheet?.classList.remove("open");
    showClearedHistory = false;

    if (target.kind === "dm") {
      const peer = window.fpVadSambad?.findPeer(target.actorHandle || target.actorUid)
        || { uid: target.actorUid, username: target.actorHandle, name: target.actorName, avatar: target.actorAvatar };
      if (typeof window.fpOpenDirectChatWith === "function") window.fpOpenDirectChatWith(peer);
    } else if (target.kind === "like" && target.postId && typeof window.fpOpenPostLikesModal === "function") {
      window.fpVadSambad?.focusPost(target.postId, false);
      setTimeout(() => window.fpOpenPostLikesModal(target.postId), 220);
    } else if (target.postId && window.fpVadSambad) {
      window.fpVadSambad.focusPost(target.postId, target.kind === "reply" || target.kind === "solution" || target.kind === "mention");
    } else if (target.kind === "regional_alert") {
      if (typeof openSheet === "function") openSheet("weatherSheet");
    } else if ((target.actorHandle || target.actorUid) && window.fpVadSambad) {
      window.fpVadSambad.openMember(target.actorHandle || target.actorUid);
    }
  }

  function renderUnifiedBellModalV53() {
    injectV55NotifStyles();
    const sheet = document.getElementById("rtNotifSheet");
    if (!sheet) return;
    const st = getLangState();
    const hi = st.isHiBase;
    const bundle = syncBellBadgeCount();
    const unreadList  = bundle.unreadList;
    const clearedList = bundle.clearedList;

    const hdrH3 = sheet.querySelector(".sheet-hdr h3");
    if (hdrH3) hdrH3.textContent = hi ? "🔔 लाइव गतिविधि व अलर्ट" : "🔔 Live Activity & Alerts";

    const tabAct = document.getElementById("rtTabActBtn");
    const tabWx  = document.getElementById("rtTabWxBtn");
    if (tabAct) {
      const uCnt = unreadList.length;
      tabAct.textContent = hi
        ? `⚡ नई गतिविधि${uCnt ? ` (${uCnt})` : ""}`
        : `⚡ Live Activity${uCnt ? ` (${uCnt})` : ""}`;
      tabAct.classList.toggle("on", activeBellTab === "activity");
    }
    if (tabWx) {
      tabWx.textContent = hi ? "🌦️ मौसम व मंडी" : "🌦️ Field & Mandi";
      tabWx.classList.toggle("on", activeBellTab === "weather");
    }

    const paneAct = document.getElementById("rtPaneActivity");
    const paneWx  = document.getElementById("rtPaneWeather");
    if (paneAct) paneAct.style.display = activeBellTab === "activity" ? "block" : "none";
    if (paneWx)  paneWx.style.display  = activeBellTab === "weather" ? "block" : "none";

    if (activeBellTab === "weather") {
      if (typeof refreshSeasonalPopupUI === "function") refreshSeasonalPopupUI();
      const curDist = document.getElementById("dist")?.value || "Jaipur";
      const curSt   = (typeof stateCode !== "undefined" && stateCode) ? stateCode : "RJ";
      const mandiQuote = document.getElementById("mandiTickerTxt")?.textContent || `${curDist} • APMC Mandi`;
      const mandiDelta = document.getElementById("mandiTickerDelta")?.textContent || "";
      const wxQuote    = document.getElementById("wxStripTxt")?.textContent?.replace("›", "").trim() || "Spray Weather";
      const advTitle   = document.getElementById("npAlertTitle")?.textContent || (hi ? "क्षेत्रीय फ़सल व मौसम सलाह" : "Regional Crop & Weather Advisory");
      const advDesc    = document.getElementById("npAlertDesc")?.innerHTML || "";

      const wxHost = document.getElementById("rtWeatherHost");
      if (wxHost) {
        wxHost.innerHTML = `
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:9px">
            <div style="background:#ecfdf5;border:1px solid #a7f3d0;border-radius:13px;padding:10px;cursor:pointer" id="v53BellOpenMandi">
              <div style="font-size:.63rem;font-weight:850;color:#047857;text-transform:uppercase">${hi ? "मंडी भाव व MSP" : "LIVE APMC MANDI"}</div>
              <div style="font-size:.82rem;font-weight:900;color:#064e3b;margin-top:3px">${esc(mandiQuote)}</div>
              <div style="font-size:.7rem;font-weight:800;color:#059669;margin-top:2px">${esc(mandiDelta)} →</div>
            </div>
            <div style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:13px;padding:10px;cursor:pointer" id="v53BellOpenWx">
              <div style="font-size:.63rem;font-weight:850;color:#1d4ed8;text-transform:uppercase">${hi ? "7-दिन स्प्रे मौसम" : "7-DAY SPRAY WINDOW"}</div>
              <div style="font-size:.82rem;font-weight:900;color:#1e3a8a;margin-top:3px">${esc(wxQuote)}</div>
              <div style="font-size:.7rem;font-weight:800;color:#2563eb;margin-top:2px">📍 ${esc(curDist)}, ${esc(curSt)} →</div>
            </div>
          </div>
          <div style="background:linear-gradient(135deg,#072217,#064e3b);color:#fff;border-radius:15px;padding:13px;margin-bottom:9px">
            <div style="font-size:.66rem;font-weight:850;color:#6ee7b7;margin-bottom:4px">📍 ${esc(curDist)}, ${esc(curSt)}</div>
            <div style="font-size:.9rem;font-weight:850;margin-bottom:6px">${esc(advTitle)}</div>
            <div style="font-size:.78rem;line-height:1.48;color:#e2e8f0">${advDesc}</div>
          </div>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px">
            <button type="button" class="dbtn" id="v53WxTab0">🌫️ ${hi ? "कीट अलर्ट" : "Pest Watch"}</button>
            <button type="button" class="dbtn" id="v53WxTab1">🌧️ ${hi ? "स्प्रे मौसम" : "Spray Window"}</button>
            <button type="button" class="dbtn" id="v53WxTab2">📈 ${hi ? "मंडी व MSP" : "Mandi & MSP"}</button>
          </div>
        `;
        document.getElementById("v53BellOpenMandi")?.addEventListener("click", () => { sheet.classList.remove("open"); if (typeof openSheet === "function") openSheet("mandiSheet"); });
        document.getElementById("v53BellOpenWx")?.addEventListener("click", () => { sheet.classList.remove("open"); if (typeof openSheet === "function") openSheet("weatherSheet"); });
        [0, 1, 2].forEach(idx => {
          document.getElementById("v53WxTab" + idx)?.addEventListener("click", () => {
            if (typeof switchNotifTab === "function") switchNotifTab(idx);
            renderUnifiedBellModalV53();
          });
        });
      }
      if (st.isRegional && window.fpIndicLang?.refreshNow) window.fpIndicLang.refreshNow(25);
      return;
    }

    /* Hide legacy clumpy .rt-toolbar and mount sleek v55 toolbar */
    const legacyTb = sheet.querySelector("#rtPaneActivity > .rt-toolbar");
    if (legacyTb) legacyTb.style.display = "none";

    let v55Tb = document.getElementById("v55NotifToolbar");
    if (!v55Tb && paneAct) {
      v55Tb = document.createElement("div");
      v55Tb.id = "v55NotifToolbar";
      v55Tb.className = "v55-ntoolbar";
      paneAct.insertBefore(v55Tb, paneAct.firstChild);
    }

    const sourceList = showClearedHistory ? clearedList : unreadList;
    const catCounts = { all: sourceList.length, dm: 0, replies: 0, social: 0 };
    sourceList.forEach(n => { if (catCounts[n.cat] != null) catCounts[n.cat]++; });
    if (activeNotifFilter !== "all" && catCounts[activeNotifFilter] === 0) activeNotifFilter = "all";

    if (v55Tb) {
      const showFilterPills = sourceList.length >= 2;
      const filterPillsHtml = showFilterPills ? `
        <div class="v55-nfilters">
          <button type="button" class="v55-nfpill ${activeNotifFilter === "all" ? "on" : ""}" data-v55-nf="all">${hi ? "सभी" : "All"} (${catCounts.all})</button>
          ${catCounts.dm ? `<button type="button" class="v55-nfpill ${activeNotifFilter === "dm" ? "on" : ""}" data-v55-nf="dm">✉️ ${hi ? "चैट" : "Chats"} (${catCounts.dm})</button>` : ""}
          ${catCounts.replies ? `<button type="button" class="v55-nfpill ${activeNotifFilter === "replies" ? "on" : ""}" data-v55-nf="replies">💬 ${hi ? "जवाब" : "Replies"} (${catCounts.replies})</button>` : ""}
          ${catCounts.social ? `<button type="button" class="v55-nfpill ${activeNotifFilter === "social" ? "on" : ""}" data-v55-nf="social">❤️ ${hi ? "अपडेट" : "Social"} (${catCounts.social})</button>` : ""}
        </div>` : `<div style="font-size:.7rem;font-weight:750;color:#64748b"><i class="v55-live-dot"></i>${showClearedHistory ? (hi ? "हाल में पढ़ी गई गतिविधि" : "Recently cleared activity") : (hi ? "पढ़ते ही स्वतः क्लियर (Live)" : "Auto-clears once read")}</div>`;

      v55Tb.innerHTML = `
        ${filterPillsHtml}
        <div class="v55-ntools-r">
          ${clearedList.length > 0 ? `<button type="button" class="v55-nhist-btn ${showClearedHistory ? "on" : ""}" id="v55ToggleHistBtn">${showClearedHistory ? (hi ? "← नई देखें" : "← Active") : `🕘 ${hi ? "पढ़ी हुई" : "Recent"} (${clearedList.length})`}</button>` : ""}
          ${(!showClearedHistory && unreadList.length > 0) ? `<button type="button" class="v55-nclr-btn" id="v55ClearAllBtn">✓ ${hi ? "सब क्लियर" : "Clear all"}</button>` : ""}
        </div>
      `;

      v55Tb.querySelectorAll("[data-v55-nf]").forEach(b => b.addEventListener("click", () => {
        activeNotifFilter = b.getAttribute("data-v55-nf") || "all";
        renderUnifiedBellModalV53();
      }));
      document.getElementById("v55ToggleHistBtn")?.addEventListener("click", () => {
        showClearedHistory = !showClearedHistory;
        activeNotifFilter = "all";
        renderUnifiedBellModalV53();
      });
      document.getElementById("v55ClearAllBtn")?.addEventListener("click", () => {
        const allSubs = [];
        unreadList.forEach(item => (item.subIds || [item.id]).forEach(sid => allSubs.push(sid)));
        markNotificationIdsRead(allSubs);
        renderUnifiedBellModalV53();
      });
    }

    const listEl = document.getElementById("rtNotifList");
    if (!listEl) return;

    const visibleList = activeNotifFilter === "all"
      ? sourceList
      : sourceList.filter(n => n.cat === activeNotifFilter);

    if (!visibleList.length) {
      listEl.innerHTML = `
        <div class="v55-nempty">
          <div style="font-size:1.3rem;margin-bottom:4px">✨</div>
          <div style="font-size:.82rem;font-weight:850;color:#0f172a">${hi ? "सब पढ़ लिया गया — इनबॉक्स बिल्कुल साफ़!" : "All caught up — zero unread alerts!"}</div>
          <div style="font-size:.72rem;color:#64748b;margin:3px 0 10px">${hi ? "नए संदेश, पोस्ट लाइक्स और जवाब रियल-टाइम में यहां दिखेंगे और पढ़ते ही हट जाएंगे।" : "New messages, likes, replies, and district alerts appear here live and disappear once read."}</div>
          <div style="display:flex;justify-content:center;gap:7px;flex-wrap:wrap">
            <button type="button" class="v55-ngo" style="height:31px;padding:0 12px" id="v55EmptyInboxBtn">✉️ ${hi ? "मैसेंजर खोलें" : "Open Messenger"}</button>
            ${clearedList.length > 0 && !showClearedHistory ? `<button type="button" class="v55-nhist-btn" style="height:31px;padding:0 11px" id="v55EmptyHistBtn">🕘 ${hi ? `पढ़ी हुई देखें (${clearedList.length})` : `View Recent (${clearedList.length})`}</button>` : ""}
          </div>
        </div>`;
      document.getElementById("v55EmptyInboxBtn")?.addEventListener("click", () => {
        sheet.classList.remove("open");
        window.fpOpenDmInbox?.();
      });
      document.getElementById("v55EmptyHistBtn")?.addEventListener("click", () => {
        showClearedHistory = true;
        renderUnifiedBellModalV53();
      });
      return;
    }

    listEl.innerHTML = visibleList.map(n => {
      const isOnline = Boolean(n.actorHandle && window.fpSocialGraphV50?.isLiveHandle && window.fpSocialGraphV50.isLiveHandle(n.actorHandle));
      const canFollowBack = Boolean(n.kind === "follow" && n.actorHandle && !(window._fpIsFollowedConn && window._fpIsFollowedConn(n.actorHandle)));
      const ctaShort = canFollowBack
        ? (hi ? "+ जुड़ें" : "+ Follow")
        : (n.kind === "dm" ? (hi ? "चैट ›" : "Chat ›") : (n.postId ? (hi ? "खोलें ›" : "Open ›") : (hi ? "देखें ›" : "View ›")));

      return `
        <div class="v55-nrow ${showClearedHistory ? "is-cleared" : ""} ${n.isUrgent ? "is-urgent" : ""}" data-v55-row="${esc(n.id)}">
          <div class="v55-nav" data-v55-av="${esc(n.actorHandle || n.actorUid || "")}">
            <img src="${esc(n.actorAvatar || "./icon-192.png")}" alt="">
            ${isOnline ? '<span class="v55-nlive" title="Online now"></span>' : ""}
            <span class="v55-nkind">${n.icon || "⚡"}</span>
          </div>
          <div class="v55-nmain">
            <div class="v55-ntop">
              <span class="v55-nname">${esc(n.actorName)}</span>
              ${n.badgeTxt ? `<span class="v55-nbadge ${n.isRoleBadge ? "role" : ""}">${esc(n.badgeTxt)}</span>` : ""}
              <span class="v55-ntime">${esc(fmtAgo(n.ts, hi))}</span>
            </div>
            <div class="v55-ntxt">${esc(n.body)}</div>
          </div>
          <div class="v55-nright">
            <button type="button" class="v55-ngo" data-v55-cta="${esc(n.id)}">${esc(ctaShort)}</button>
            ${!showClearedHistory ? `<button type="button" class="v55-nx" data-v55-dismiss="${esc(n.id)}" title="${hi ? "हटाएं" : "Dismiss"}">✕</button>` : ""}
          </div>
        </div>`;
    }).join("");

    const dismissRowSmoothly = (rowEl, item) => {
      if (!item) return;
      rowEl?.classList.add("dismissing");
      markNotificationIdsRead(item.subIds || [item.id]);
      setTimeout(() => renderUnifiedBellModalV53(), 155);
    };

    listEl.querySelectorAll(".v55-nrow[data-v55-row]").forEach(rowEl => {
      const id = rowEl.getAttribute("data-v55-row");
      const item = visibleList.find(x => x.id === id);
      if (!item) return;

      /* 1-Tap anywhere on row -> mark read (disappears!) & jump to activity */
      rowEl.addEventListener("click", e => {
        if (e.target.closest("[data-v55-dismiss], [data-v55-av]")) return;
        executeNotificationJump(item, sheet);
      });

      /* Mobile horizontal swipe-to-dismiss (>58px) */
      if (!showClearedHistory) {
        let sx = 0, sy = 0, tracking = false;
        rowEl.addEventListener("touchstart", e => {
          if (e.touches.length !== 1) return;
          sx = e.touches[0].clientX;
          sy = e.touches[0].clientY;
          tracking = true;
        }, { passive: true });
        rowEl.addEventListener("touchend", e => {
          if (!tracking) return;
          tracking = false;
          const ch = e.changedTouches && e.changedTouches[0];
          if (!ch) return;
          const dx = ch.clientX - sx;
          const dy = ch.clientY - sy;
          if (Math.abs(dx) > 58 && Math.abs(dx) > Math.abs(dy) * 1.6) {
            dismissRowSmoothly(rowEl, item);
          }
        }, { passive: true });
      }
    });

    listEl.querySelectorAll("[data-v55-av]").forEach(avEl => {
      avEl.addEventListener("click", e => {
        e.stopPropagation();
        const key = avEl.getAttribute("data-v55-av");
        const rowId = avEl.closest("[data-v55-row]")?.getAttribute("data-v55-row");
        const item = visibleList.find(x => x.id === rowId);
        if (item) markNotificationIdsRead(item.subIds || [item.id]);
        if (key && window.fpVadSambad) {
          sheet.classList.remove("open");
          window.fpVadSambad.openMember(key);
        }
      });
    });

    listEl.querySelectorAll("[data-v55-dismiss]").forEach(xBtn => {
      xBtn.addEventListener("click", e => {
        e.stopPropagation();
        const id = xBtn.getAttribute("data-v55-dismiss");
        const item = visibleList.find(x => x.id === id);
        dismissRowSmoothly(xBtn.closest(".v55-nrow"), item);
      });
    });

    if (st.isRegional && window.fpIndicLang?.refreshNow) window.fpIndicLang.refreshNow(25);
  }

  window.openUnifiedNotificationHub = function(forceTab) {
    document.getElementById("seasonalPopup")?.classList.remove("show");
    activeBellTab = (forceTab === "weather") ? "weather" : "activity";
    showClearedHistory = false; // Always open crisp on unread live items!
    renderUnifiedBellModalV53();
    document.getElementById("rtNotifSheet")?.classList.add("open");
  };

  window.fpPushLiveNotification = function(item, showBanner) {
    if (!item || !item.id || String(item.id).startsWith("rtn_seed_")) return;
    const hi = getLangState().isHiBase;
    const rawMsg = hi ? (item.hi || item.en || "") : (item.en || item.hi || "");
    const cleanMsg = cleanDmPreviewText(rawMsg, hi) || rawMsg;
    if (!cleanMsg) return;

    if (!customNotifs.some(x => x.id === item.id)) {
      customNotifs.unshift(Object.assign({ ts: Date.now() }, item));
      customNotifs = customNotifs.slice(0, 40);
      try { localStorage.setItem(NOTIF_KEY_V53, JSON.stringify(customNotifs)); } catch (e) {}
    }
    /* Ensure brand-new pushed event starts unread */
    delete readMap[item.id];
    syncBellBadgeCount();

    const bell = document.getElementById("notifBellBtn");
    if (bell) {
      bell.classList.remove("bell-ring");
      void bell.offsetWidth;
      bell.classList.add("bell-ring");
    }

    if (showBanner) {
      const bar = document.getElementById("fpRtToast");
      if (bar) {
        document.getElementById("fpRtToastImg").src = item.actorAvatar || "./icon-192.png";
        document.getElementById("fpRtToastMsg").innerHTML = `${item.icon || "⚡"} <b>${esc(item.actorName || "Update")}</b> ${esc(cleanMsg)}`;
        const btn = document.getElementById("fpRtToastBtn");
        btn.textContent = hi ? "खोलें →" : "Open →";
        btn.onclick = () => {
          bar.classList.remove("show");
          markNotificationIdsRead([item.id]);
          if (item.kind === "dm" && (item.actorHandle || item.actorUid)) {
            const peer = window.fpVadSambad?.findPeer(item.actorHandle || item.actorUid) || { uid: item.actorUid, username: item.actorHandle, name: item.actorName, avatar: item.actorAvatar };
            window.fpOpenDirectChatWith?.(peer);
          } else if (item.postId && window.fpVadSambad) {
            window.fpVadSambad.focusPost(item.postId, true);
          } else {
            window.openUnifiedNotificationHub("activity");
          }
        };
        bar.classList.add("show");
        setTimeout(() => bar.classList.remove("show"), 5200);
      }
    }
    if (document.getElementById("rtNotifSheet")?.classList.contains("open")) renderUnifiedBellModalV53();
  };

  /* Real-Time WebSocket & Cross-App Auto-Clear Hooks (Chat Open / Post Open = Auto-Disappear!) */
  function attachRealtimeNotifHooksV55() {
    /* 1. Direct WebSocket listener for instant <80ms DM, Follow & Like Bell updates */
    const ws = window._fpPrimaryRealtimeWs;
    if (ws && (ws.readyState === 0 || ws.readyState === 1) && notifWsHooked !== ws) {
      notifWsHooked = ws;
      ws.addEventListener("message", ev => {
        let pkt = null;
        try { pkt = JSON.parse(ev.data); } catch (e) {}
        if (!pkt) return;
        const isBroadcast = pkt.event === "broadcast" && pkt.payload;
        const isPgChange  = pkt.event === "postgres_changes" && pkt.payload?.data;
        if (!isBroadcast && !isPgChange) return;

        if (isBroadcast && pkt.payload.event === "dm_new" && pkt.payload.payload?.msg) {
          const m = pkt.payload.payload.msg;
          const me = getMeProfile();
          const fH = String(m.fromHandle || "").toLowerCase().replace(/^['@]+/, "");
          const tH = String(m.toHandle || "").toLowerCase().replace(/^['@]+/, "");
          const toMe = Boolean(me && ((me.username && tH === me.username) || (me.uid && m.toUid === me.uid)) && fH !== me.username);
          if (toMe) {
            const hi = getLangState().isHiBase;
            const prev = cleanDmPreviewText(m.text, hi);
            const activePeer = window._fpPeerHubApi?.getActivePeer?.();
            const chatOpenWithSender = Boolean(
              document.getElementById("fpPeerHubModal")?.classList.contains("open") &&
              activePeer && String(activePeer.username || "").toLowerCase().replace(/^@/, "") === fH
            );
            if (chatOpenWithSender) {
              markNotificationIdsRead(["dm_" + m.id]);
            } else if (prev) {
              const bar = document.getElementById("fpRtToast");
              if (bar) {
                document.getElementById("fpRtToastImg").src = m.fromAvatar || "./icon-192.png";
                document.getElementById("fpRtToastMsg").innerHTML = `✉️ <b>${esc(m.fromName || "@" + fH)}</b> ${esc(prev)}`;
                const btn = document.getElementById("fpRtToastBtn");
                btn.textContent = hi ? "चैट →" : "Reply →";
                btn.onclick = () => {
                  bar.classList.remove("show");
                  markNotificationIdsRead(["dm_" + m.id]);
                  const peer = window.fpVadSambad?.findPeer(fH) || { uid: m.fromUid || fH, username: fH, name: m.fromName || "@" + fH, avatar: m.fromAvatar };
                  window.fpOpenDirectChatWith?.(peer);
                };
                bar.classList.add("show");
                setTimeout(() => bar.classList.remove("show"), 5200);
              }
            }
          }
        }

        setTimeout(() => {
          syncBellBadgeCount();
          if (document.getElementById("rtNotifSheet")?.classList.contains("open")) renderUnifiedBellModalV53();
        }, 45);
      });
    }

    /* 2. Auto-clear peer DM notifications whenever that peer's chat is opened in Messenger */
    if (typeof window.fpOpenDirectChatWith === "function" && !window.fpOpenDirectChatWith._v55NotifHook) {
      const origOpenChat = window.fpOpenDirectChatWith;
      const wrappedChat = function(peer) {
        const res = origOpenChat.apply(this, arguments);
        if (peer) {
          const pH = String(peer.username || "").toLowerCase().replace(/^['@]+/, "");
          const dms = window._fpPeerHubApi?.getDms ? window._fpPeerHubApi.getDms() : [];
          const toClear = [];
          dms.forEach(m => {
            if (!m || !m.id) return;
            const fH = String(m.fromHandle || "").toLowerCase().replace(/^['@]+/, "");
            if ((pH && fH === pH) || (peer.uid && m.fromUid === peer.uid)) toClear.push("dm_" + m.id);
          });
          markNotificationIdsRead(toClear);
        }
        return res;
      };
      wrappedChat._v55NotifHook = true;
      window.fpOpenDirectChatWith = wrappedChat;
    }

    if (window._fpPeerHubApi && typeof window._fpPeerHubApi.markIncomingSeenLocal === "function" && !window._fpPeerHubApi.markIncomingSeenLocal._v55NotifHook) {
      const origSeenLocal = window._fpPeerHubApi.markIncomingSeenLocal;
      const wrappedSeenLocal = function(peerH) {
        const res = origSeenLocal.apply(this, arguments);
        const cleanPeer = String(peerH || "").toLowerCase().replace(/^['@]+/, "");
        if (cleanPeer) {
          const dms = window._fpPeerHubApi?.getDms ? window._fpPeerHubApi.getDms() : [];
          const toClear = dms
            .filter(m => m && m.id && String(m.fromHandle || "").toLowerCase().replace(/^['@]+/, "") === cleanPeer)
            .map(m => "dm_" + m.id);
          markNotificationIdsRead(toClear);
        }
        return res;
      };
      wrappedSeenLocal._v55NotifHook = true;
      window._fpPeerHubApi.markIncomingSeenLocal = wrappedSeenLocal;
    }

    /* 3. Auto-clear post notifications whenever user opens or focuses that post */
    if (window.fpVadSambad && typeof window.fpVadSambad.openEngageBox === "function" && !window.fpVadSambad.openEngageBox._v55NotifHook) {
      const origEng = window.fpVadSambad.openEngageBox;
      const wrappedEng = function(pid) {
        const r = origEng.apply(this, arguments);
        if (pid) {
          const bundle = buildLiveActivityNotifications();
          const hitIds = [];
          bundle.unreadList.forEach(item => {
            if (item.postId === pid) (item.subIds || [item.id]).forEach(sid => hitIds.push(sid));
          });
          markNotificationIdsRead(hitIds);
        }
        return r;
      };
      wrappedEng._v55NotifHook = true;
      window.fpVadSambad.openEngageBox = wrappedEng;
    }
  }

  function wireBellTabButtonsV53() {
    attachRealtimeNotifHooksV55();
    const tAct = document.getElementById("rtTabActBtn");
    const tWx  = document.getElementById("rtTabWxBtn");
    if (tAct && !tAct._v53Wired) {
      tAct._v53Wired = true;
      tAct.addEventListener("click", e => { e.stopImmediatePropagation(); activeBellTab = "activity"; renderUnifiedBellModalV53(); }, true);
    }
    if (tWx && !tWx._v53Wired) {
      tWx._v53Wired = true;
      tWx.addEventListener("click", e => { e.stopImmediatePropagation(); activeBellTab = "weather"; renderUnifiedBellModalV53(); }, true);
    }
  }

  /* ---------------- 3. Sync Quick Drawer, Geo-Sheet, Farm Setup & Right-Rail 60w Wire ---------------- */
  function syncQuickDrawerV53() {
    const dr = document.getElementById("upperQuickDrawer");
    if (!dr) return;
    const st = getLangState();
    const hi = st.isHiBase;
    const me = getMeProfile();
    const curVert = document.body.getAttribute("data-vertical") || "vad";

    const badge = document.getElementById("uqdVerticalBadge");
    if (badge) {
      badge.textContent = curVert === "news"
        ? (hi ? "📰 60w ख़बरें शॉर्टकट" : "📰 60w News Shortcuts")
        : (curVert === "crop"
          ? (hi ? "🌾 फ़सल गाइड शॉर्टकट" : "🌾 Crop Guide Shortcuts")
          : (hi ? "🌐 समुदाय शॉर्टकट" : "🌐 Community Shortcuts"));
    }

    const instBanner = document.getElementById("uqdInstallBanner");
    if (instBanner && document.body.classList.contains("fp-is-installed")) {
      instBanner.style.display = "none";
    } else if (instBanner) {
      const iT = document.getElementById("uqdInstallTitle");
      const iS = document.getElementById("uqdInstallSub");
      const iP = document.getElementById("uqdInstallPill");
      if (iT) iT.textContent = hi ? "फ़सल पन्ना ऐप इंस्टॉल करें" : "Install Fasal Panna App";
      if (iS) iS.textContent = hi ? "1-टैप होम स्क्रीन • तेज़ व ऑफ़लाइन" : "1-Tap Home Screen • Fast & Offline Ready";
      if (iP) iP.textContent = hi ? "इंस्टॉल ↓" : "Install ↓";
    }

    const curDist = document.getElementById("dist")?.value || "Jaipur";
    const curSt   = (typeof stateCode !== "undefined" && stateCode) ? stateCode : "RJ";
    const curUnit = document.getElementById("setupSummary")?.textContent?.replace("▾", "").trim() || "1 Acre";

    const tileLabels = {
      uqdIdTitle:    me ? `@${me.username}` : (hi ? "खाता व @प्रोफ़ाइल" : "Account & @Profile"),
      uqdIdSub:      me ? me.name : (hi ? "OTP लॉक व सेटिंग्स" : "OTP Lock & Settings"),
      uqdSavedTitle: hi ? "सेव पन्ने" : "Saved Deck",
      uqdSavedSub:   hi ? "ऑफ़लाइन कार्ड्स" : "Offline Cards",
      uqdGeoTitle:   hi ? "राज्य व ज़िला" : "Region & GPS",
      uqdGeoSub:     `${curDist}, ${curSt}`,
      uqdFarmTitle:  hi ? "खेत व स्प्रे टंकी" : "Farm & Spray Tank",
      uqdFarmSub:    curUnit,
      uqdQrLbl:      hi ? "संदेश" : "Messages",
      uqdShareLbl:   hi ? "शेयर" : "Share",
      uqdSunLbl:     hi ? "धूप मोड" : "High-Contrast"
    };
    Object.keys(tileLabels).forEach(id => {
      const el = document.getElementById(id);
      if (el) el.textContent = tileLabels[id];
    });

    const card = document.getElementById("uqdLoggedPersonCard");
    if (card && me) {
      const metaLine = card.querySelector(".uqd-me-meta");
      const roleTxt = roleBadgeLabel(me.role, hi);
      const locTxt = me.location || `${curDist}, ${curSt}`;
      if (metaLine) metaLine.textContent = `${roleTxt} • 📍 ${locTxt}`;

      const statusEl = card.querySelector(".uqd-me-status");
      if (statusEl) statusEl.textContent = me.verified ? (hi ? "✓ सत्यापित" : "✓ Verified") : (hi ? "🟢 लॉग-इन" : "🟢 Active");

      const unreadDms = Number(document.getElementById("inboxUnreadBadge")?.classList.contains("show") ? (parseInt(document.getElementById("inboxUnreadBadge").textContent, 10) || 1) : 0);
      const inbBtn = document.getElementById("uqdOpenMyInboxBtn");
      const prfBtn = document.getElementById("uqdViewMyCardBtn");
      const edtBtn = document.getElementById("uqdEditMyProfBtn");
      if (inbBtn) inbBtn.textContent = `💬 ${hi ? "इनबॉक्स" : "My Inbox"}${unreadDms ? ` (${unreadDms})` : ""}`;
      if (prfBtn) prfBtn.textContent = `🪪 ${hi ? "प्रोफ़ाइल" : "Profile"}`;
      if (edtBtn) edtBtn.textContent = `✏️ ${hi ? "बदलें" : "Edit"}`;
    }

    const cloudSp = document.querySelector("#uqdCloudMediaBtn span");
    if (cloudSp) {
      const sbOk = Boolean(window.fpSupabaseMedia && window.fpSupabaseMedia.isReady && window.fpSupabaseMedia.isReady());
      cloudSp.textContent = sbOk
        ? (hi ? "Supabase HD क्लाउड सक्रिय ✓" : "Supabase HD Media Active ✓")
        : (hi ? "Supabase HD मीडिया सेटअप" : "Setup Supabase HD Media");
    }
  }

  function healGeoSheetAndInlineDistrictV53() {
    const geoSheet = document.getElementById("geoSheet");
    if (!geoSheet) return;
    const st = getLangState();
    const hi = st.isHiBase;

    const distEn = String(document.getElementById("dist")?.value || "Jaipur").trim();
    if (typeof geoState !== "undefined" && geoState && geoState.locality) {
      const locClean = String(geoState.locality).trim();
      if (locClean.toLowerCase() === distEn.toLowerCase()) geoState.locality = "";
    }
    const headline = document.getElementById("geoSheetHeadline");
    if (headline && headline.textContent) {
      headline.textContent = headline.textContent
        .replace(/\b([A-Za-z\u0900-\u097F\s]+),\s*\1\b/gi, "$1")
        .replace(/,\s*,/g, ",");
    }

    const geoStateSel = document.getElementById("geoStateSel");
    const mainDistSel = document.getElementById("dist");
    if (geoStateSel && mainDistSel) {
      let geoDistWrap = document.getElementById("v53GeoDistWrap");
      if (!geoDistWrap) {
        geoDistWrap = document.createElement("div");
        geoDistWrap.id = "v53GeoDistWrap";
        geoDistWrap.className = "form-full";
        geoDistWrap.style.marginTop = "8px";
        geoDistWrap.innerHTML = `
          <label id="v53GeoDistLbl">Select District</label>
          <select id="v53GeoDistSel"></select>
        `;
        geoStateSel.parentElement?.insertAdjacentElement("afterend", geoDistWrap);
        document.getElementById("v53GeoDistSel")?.addEventListener("change", async e => {
          if (mainDistSel) {
            mainDistSel.value = e.target.value;
            if (typeof onManualDistrictChange === "function") await onManualDistrictChange();
            if (typeof refreshGeoSheetUI === "function") refreshGeoSheetUI();
            runPlatformActivitySyncV53();
          }
        });
      }
      const gDistLbl = document.getElementById("v53GeoDistLbl");
      const gDistSel = document.getElementById("v53GeoDistSel");
      if (gDistLbl) gDistLbl.textContent = hi ? "ज़िला चुनें (District)" : "Select District";
      if (gDistSel && gDistSel.innerHTML !== mainDistSel.innerHTML) {
        gDistSel.innerHTML = mainDistSel.innerHTML;
      }
      if (gDistSel) gDistSel.value = mainDistSel.value;
    }
  }

  function healFarmSetupSheetV53() {
    const setup = document.getElementById("setupSheet");
    if (!setup) return;
    const st = getLangState();
    const hi = st.isHiBase;
    const me = getMeProfile();

    const bTitle = document.getElementById("setupProfBannerTitle");
    const bSub   = document.getElementById("setupProfBannerSub");
    const bBtn   = document.getElementById("setupProfBannerBtn");
    if (bTitle && bSub && bBtn && me) {
      bTitle.textContent = `${me.verified ? "✓" : "🟢"} ${me.name} (@${me.username})`;
      const curDist = document.getElementById("dist")?.value || "Jaipur";
      const curSt   = (typeof stateCode !== "undefined" && stateCode) ? stateCode : "RJ";
      bSub.textContent = `${roleBadgeLabel(me.role, hi)} • 📍 ${me.location || (curDist + ", " + curSt)}${me.crops ? " • 🌱 " + me.crops : ""}`;
      bBtn.textContent = hi ? "प्रोफ़ाइल →" : "Profile →";
    }

    const unitSel = document.getElementById("unit");
    if (unitSel) {
      Array.from(unitSel.options).forEach(opt => {
        const en = opt.getAttribute("data-en");
        const hiLbl = opt.getAttribute("data-hi");
        if (en && hiLbl) opt.textContent = hi ? hiLbl : en;
      });
    }

    const h3 = setup.querySelector(".sheet-hdr h3");
    if (h3) h3.textContent = hi ? "⚙️ खेत, क्षेत्र व स्प्रे सेटअप" : "⚙️ Farm, Region & Spray Setup";

    const stateLbl = document.getElementById("stateSel")?.previousElementSibling?.querySelector("label");
    if (stateLbl) stateLbl.textContent = hi ? "राज्य / केंद्र शासित प्रदेश (36)" : "State / UT (All 36 India)";

    const lblPairs = [
      ["area",        "Field Size",         "खेत का आकार"],
      ["unit",        "Regional Land Unit", "क्षेत्रीय भूमि इकाई"],
      ["tank",        "Spray Tank",         "स्प्रे टंकी क्षमता"],
      ["flipModeSel", "Page Transition",    "पन्ना पलटने का तरीका"]
    ];
    lblPairs.forEach(([inpId, en, hiTxt]) => {
      const lbl = document.getElementById(inpId)?.previousElementSibling;
      if (lbl && lbl.tagName === "LABEL") lbl.textContent = hi ? hiTxt : en;
    });

    const tankSel = document.getElementById("tank");
    if (tankSel && tankSel.options.length >= 4) {
      const tEn = ["15 L Knapsack", "16 L Battery Pump", "20 L Pump", "500 L Tractor Tank"];
      const tHi = ["15 ली॰ पीठ पंप", "16 ली॰ बैटरी पंप", "20 ली॰ स्प्रे पंप", "500 ली॰ ट्रैक्टर टैंक"];
      tEn.forEach((t, idx) => { if (tankSel.options[idx]) tankSel.options[idx].textContent = hi ? tHi[idx] : t; });
    }

    const flipSel = document.getElementById("flipModeSel");
    if (flipSel && flipSel.options.length >= 2) {
      flipSel.options[0].textContent = hi ? "📖 3D पन्ना पेज फ़्लिप" : "📖 3D Panna Page Flip";
      flipSel.options[1].textContent = hi ? "↕️ स्मूथ स्क्रॉल" : "↕️ Smooth Snap Scroll";
    }

    const toolsLbl = document.getElementById("shareAppTopBtn")?.parentElement?.previousElementSibling;
    if (toolsLbl && toolsLbl.tagName === "LABEL") {
      toolsLbl.textContent = hi ? "टूल्स, पार्टनर ब्रांडिंग व प्रिंट" : "Tools, Co-Branding & Print";
    }
    const applyBtn = setup.querySelector(".sheet > .dbtn.share");
    if (applyBtn) applyBtn.textContent = hi ? "✓ लागू करें व वापस जाएं" : "✓ Apply & Return";
  }

  function healDesktopRightRailNewsWire() {
    const wireBox = document.getElementById("fpdNewsWire");
    if (!wireBox || wireBox.children.length > 0) return;
    const st = getLangState();
    const hi = st.isHiBase;

    let stories = [];
    try {
      const raw = localStorage.getItem("fp_live_news_v16")
        || localStorage.getItem("fp_live_news_v16_3")
        || localStorage.getItem("fp_live_news_v15");
      const parsed = raw ? JSON.parse(raw) : null;
      if (parsed && Array.isArray(parsed.items)) stories = parsed.items.slice(0, 3);
    } catch (e) {}

    if (!stories.length) return;
    wireBox.innerHTML = stories.map((item, idx) => {
      const rawT = (item.title && typeof item.title === "object")
        ? (hi ? (item.title.hi || item.title.en) : (item.title.en || item.title.hi))
        : String(item.title || "");
      const cleanT = rawT.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim();
      return `<div class="fpd-wire-item" data-v53-nwire="${idx}"><small>${esc(item.source || "60w Live")}</small><div>${esc(cleanT.slice(0, 96))}${cleanT.length > 96 ? "…" : ""}</div></div>`;
    }).join("");
    wireBox.querySelectorAll("[data-v53-nwire]").forEach(el => {
      el.addEventListener("click", () => {
        const idx = Number(el.getAttribute("data-v53-nwire") || 0);
        if (window.fpSwitchVertical) window.fpSwitchVertical("news");
        setTimeout(() => document.querySelector(`#newsRail [data-jump="${idx}"]`)?.click(), 80);
      });
    });
  }

  async function sweepOpenPopoversRegionalV53() {
    const st = getLangState();
    if (!st.isRegional || !navigator.onLine || typeof window.fpIndicLang?.translateSingleText !== "function") return;
    const roots = document.querySelectorAll("#upperQuickDrawer.open, #fpV48VisModal.open, #rtNotifSheet.open");
    if (!roots.length) return;

    const nodes = [];
    roots.forEach(r => {
      r.querySelectorAll("b, strong, small, span, button, h3").forEach(el => {
        if (el.children.length > 0 || el.closest(".uqd-me-handle, .vs-handle-tag, code")) return;
        const txt = (el.textContent || "").trim();
        if (!txt || txt.length < 2 || /^[@\d\s/•%+–\-.,:₹°()×↑↓→›✓✕]+$/.test(txt)) return;
        if (el.getAttribute("data-v53-tlang") === st.code && el.getAttribute("data-v53-tval") === txt) return;
        const orig = (el.getAttribute("data-v53-tval") === txt && el.getAttribute("data-v53-orig")) ? el.getAttribute("data-v53-orig") : txt;
        el.setAttribute("data-v53-orig", orig);
        nodes.push({ el, orig });
      });
    });

    await Promise.allSettled(nodes.slice(0, 26).map(async item => {
      const tr = await window.fpIndicLang.translateSingleText(item.orig);
      if (tr && tr.text && item.el.isConnected && getLangState().code === st.code) {
        item.el.textContent = tr.text;
        item.el.setAttribute("data-v53-tlang", st.code);
        item.el.setAttribute("data-v53-tval", tr.text);
      }
    }));
  }

  /* ---------------- 4. Master Activity Sync Orchestrator ---------------- */
  function runPlatformActivitySyncV53() {
    syncHtmlAndCoreLangAttr();
    wireBellTabButtonsV53();
    syncQuickDrawerV53();
    healGeoSheetAndInlineDistrictV53();
    healFarmSetupSheetV53();
    healDesktopRightRailNewsWire();
    syncBellBadgeCount();
    if (document.getElementById("rtNotifSheet")?.classList.contains("open")) {
      renderUnifiedBellModalV53();
    }
    sweepOpenPopoversRegionalV53();
  }

  function scheduleSyncV53(ms) {
    clearTimeout(syncDebounce);
    syncDebounce = setTimeout(runPlatformActivitySyncV53, typeof ms === "number" ? ms : 40);
  }

  function installHooksV53() {
    const origToggleDrawer = window.toggleUpperQuickDrawer;
    if (typeof origToggleDrawer === "function" && !origToggleDrawer._v53) {
      const wrapped = function() {
        syncHtmlAndCoreLangAttr();
        const r = origToggleDrawer.apply(this, arguments);
        syncQuickDrawerV53();
        sweepOpenPopoversRegionalV53();
        return r;
      };
      wrapped._v53 = true;
      window.toggleUpperQuickDrawer = wrapped;
    }

    const origOpenSheet = window.openSheet;
    if (typeof origOpenSheet === "function" && !origOpenSheet._v53) {
      const wrappedSheet = function(id) {
        syncHtmlAndCoreLangAttr();
        const r = origOpenSheet.apply(this, arguments);
        if (id === "setupSheet") healFarmSetupSheetV53();
        if (id === "geoSheet") healGeoSheetAndInlineDistrictV53();
        scheduleSyncV53(35);
        return r;
      };
      wrappedSheet._v53 = true;
      window.openSheet = wrappedSheet;
    }

    if (window.fpIndicLang && typeof window.fpIndicLang.setLanguage === "function" && !window.fpIndicLang.setLanguage._v53) {
      const origSetLang = window.fpIndicLang.setLanguage;
      const wrappedLang = function() {
        document.querySelectorAll("[data-v53-orig]").forEach(el => {
          el.textContent = el.getAttribute("data-v53-orig");
          el.removeAttribute("data-v53-tlang");
          el.removeAttribute("data-v53-tval");
        });
        const res = origSetLang.apply(this, arguments);
        document.getElementById("fpdNewsWire")?.replaceChildren();
        scheduleSyncV53(30);
        setTimeout(runPlatformActivitySyncV53, 220);
        return res;
      };
      wrappedLang._v53 = true;
      window.fpIndicLang.setLanguage = wrappedLang;
    }

    ["stateSel", "geoStateSel", "dist", "unit", "area", "tank"].forEach(id => {
      const el = document.getElementById(id);
      if (el && !el._v53Wired) {
        el._v53Wired = true;
        el.addEventListener("change", () => scheduleSyncV53(60));
      }
    });
    if (!window._v64StoreWired) {
      window._v64StoreWired = true;
      window.addEventListener("fp:storechange", ev => {
        healGeoSheetAndInlineDistrictV53();
        const nearChip = document.querySelector('#vadSambadStage [data-v565-chip="nearby"], #vadSambadStage [data-vs-sf="nearby"]');
        if (nearChip && ev?.detail?.district) {
          const isHi = getLangState().isHiBase;
          nearChip.textContent = `📍 ${isHi ? (ev.detail.districtHi || ev.detail.district) : ev.detail.district}`;
        }
        scheduleSyncV53(20);
      });
    }
  }

  function bootV53() {
    injectV55NotifStyles();
    window.addEventListener("fp-primary-ws-open", () => setTimeout(attachRealtimeNotifHooksV55, 60));
    installHooksV53();
    runPlatformActivitySyncV53();
    setTimeout(() => { installHooksV53(); runPlatformActivitySyncV53(); }, 320);
    setTimeout(runPlatformActivitySyncV53, 1400);

    document.addEventListener("click", e => {
      if (e.target.closest("#notifBellBtn, #topIdentityBtn, #locDistLabel, #setupSummary, #vsPublishBtn, #vsSaveIdBtn, .fp-lcard, #fpLangDefEn, #fpLangDefHi")) {
        scheduleSyncV53(50);
      }
    }, true);

    setInterval(() => {
      if (document.visibilityState === "visible") {
        syncBellBadgeCount();
        healDesktopRightRailNewsWire();
      }
    }, 15000);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => setTimeout(bootV53, 230));
  else setTimeout(bootV53, 230);
})();

/* =======================================================================
   FASAL PANNA v56.5 — SPACIOUS ZERO-JANK COMMUNITY UI, IN-PLACE REACTIONS,
   UNIFIED 1-ROW FILTERS & ZERO-SQL "WHO LIKED & WHO VIEWED" INSIGHTS
   ======================================================================= */
(function initFasalPannaV565SpaciousStableCommunity() {
  const LIKES_CACHE_KEY = "fp_post_likes_map_v54";
  const VIEWS_CACHE_KEY = "fp_post_views_map_v56";
  const ENGAGE_KEY      = "fp_vs_engaged_v18";
  const SB_CFG_KEY      = "fp_supabase_cfg_v42";

  const REACTIONS = {
    heart: { icon: "❤️", en: "Helpful",   hi: "उपयोगी" },
    crop:  { icon: "🌾", en: "Crop Tip",  hi: "फ़सल टिप" },
    fire:  { icon: "🔥", en: "Top Trial", hi: "शानदार ट्रायल" },
    clap:  { icon: "👏", en: "Well Done", hi: "शाबाश" },
    pray:  { icon: "🙏", en: "Namaste",   hi: "धन्यवाद" }
  };

  const ROLE_META = {
    farmer:  { icon: "🌾", en: "Farmer",        hi: "किसान" },
    expert:  { icon: "🔬", en: "Agronomist",    hi: "कृषि विशेषज्ञ" },
    student: { icon: "🎓", en: "Agri Student",  hi: "कृषि छात्र" },
    dealer:  { icon: "🏪", en: "Agri Supplier", hi: "कृषि विक्रेता" },
    visitor: { icon: "👀", en: "Visitor",       hi: "विज़िटर" },
    user:    { icon: "🌱", en: "Member",        hi: "सदस्य" }
  };

  let likesMap         = {};
  let viewsMap         = {};
  let sessionViewedMap = {};
  let sbLikesTable     = "unknown"; // "unknown" | "ready" | "fallback"
  let sbViewsTable     = "unknown"; // "unknown" | "ready" | "fallback"
  let v56Ws            = null;
  let v56WsRef         = 14000;
  let viewObserver     = null;
  let syncingDomV565   = false;

  /* Unified Single-Row Filter State */
  let quickFilterMode  = "all";    // "all" | "following" | "nearby"
  let sortModeV565     = "latest"; // "latest" | "top"
  let activeHashtag    = "";

  /* Unified 2-Tab Modal State */
  let modalPostId      = "";
  let modalPrimaryMode = "likes";  // "likes" | "views"
  let modalRxFilter    = "all";
  let modalQuery       = "";

  try { likesMap = JSON.parse(localStorage.getItem(LIKES_CACHE_KEY) || "{}") || {}; } catch (e) { likesMap = {}; }
  try { viewsMap = JSON.parse(localStorage.getItem(VIEWS_CACHE_KEY) || "{}") || {}; } catch (e) { viewsMap = {}; }

  function saveCaches() {
    try { localStorage.setItem(LIKES_CACHE_KEY, JSON.stringify(likesMap)); } catch (e) {}
    try { localStorage.setItem(VIEWS_CACHE_KEY, JSON.stringify(viewsMap)); } catch (e) {}
  }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function isHi() {
    if (window.fpIndicLang && typeof window.fpIndicLang.getMeta === "function") {
      return window.fpIndicLang.getMeta().base === "hi";
    }
    return (typeof lang !== "undefined" && lang === "hi");
  }

  function cleanH(raw, fallbackName, uidHint) {
    let h = String(raw || "").replace(/^['@]+/, "").trim().toLowerCase();
    if (!h && fallbackName && window.fpVadSambad?.normalizeHandle) {
      h = window.fpVadSambad.normalizeHandle("", fallbackName, uidHint || "");
    }
    return String(h || "").toLowerCase().replace(/[^a-z0-9._]+/g, ".").replace(/\.{2,}/g, ".").replace(/^[._]+|[._]+$/g, "");
  }

  function detectPlatformShort() {
    const ua = navigator.userAgent || "";
    if (/Instagram/i.test(ua)) return "Instagram";
    if (/WhatsApp/i.test(ua))  return "WhatsApp";
    if (/FBAN|FBAV/i.test(ua)) return "Facebook";
    if (document.body?.classList.contains("fp-is-installed") || window.navigator.standalone) return "Installed App";
    return /Android|iPhone|iPad|iPod/i.test(ua) ? "Mobile Web" : "Desktop Web";
  }

  function getActiveDistrictLabel() {
    const d = document.getElementById("dist")?.value
      || document.getElementById("locDistLabel")?.textContent?.replace("▾", "").trim()
      || "Jaipur";
    const st = (typeof stateCode !== "undefined" && stateCode) ? stateCode : "RJ";
    return d.includes(",") ? d : `${d}, ${st}`;
  }

  function getDeviceUidFallback() {
    try {
      let u = localStorage.getItem("fp_vs_uid_v17") || localStorage.getItem("fp_device_uid_v14") || "";
      if (!u) {
        u = "vsu_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
        localStorage.setItem("fp_vs_uid_v17", u);
      }
      return u;
    } catch (e) { return "vsu_guest"; }
  }

  function getActorIdentity() {
    const p = window.fpVadSambad?.getProfile ? window.fpVadSambad.getProfile() : null;
    const dist = getActiveDistrictLabel();
    const plat = detectPlatformShort();
    if (p && p.name) {
      const h = cleanH(p.username, p.name, p.uid);
      return {
        isGuest: false, key: h, handle: h, uid: p.uid || getDeviceUidFallback(),
        name: p.name, avatar: (p.avatar && p.avatar.length < 22000) ? p.avatar : "./icon-192.png",
        role: p.role || "farmer", verified: Boolean(p.verified), district: p.location || dist, platform: plat
      };
    }
    const devUid = getDeviceUidFallback();
    const shortId = devUid.replace(/[^a-z0-9]/gi, "").slice(-6).toLowerCase() || "vis01";
    let legacyProf = null;
    try { legacyProf = JSON.parse(localStorage.getItem("fp_user_profile_v14") || "null"); } catch (e) {}
    const gName = (legacyProf && legacyProf.name) ? legacyProf.name : `Visitor • ${dist.split(",")[0]}`;
    return {
      isGuest: true, key: "guest." + shortId, handle: "", uid: devUid,
      name: gName, avatar: "./icon-192.png",
      role: (legacyProf && legacyProf.role) ? String(legacyProf.role).toLowerCase() : "visitor",
      verified: false, district: dist, platform: plat
    };
  }

  function getSbCfg() {
    if (window.fpSupabaseMedia?.getConfig) {
      const c = window.fpSupabaseMedia.getConfig();
      if (c && /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(c.url || "") && String(c.anonKey || "").length > 15) return c;
    }
    try {
      const s = JSON.parse(localStorage.getItem(SB_CFG_KEY) || "null");
      if (s && /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(s.url || "") && String(s.anonKey || "").length > 15) return s;
    } catch (e) {}
    return null;
  }

  function sbHeaders(cfg, extra) {
    const h = Object.assign({ apikey: cfg.anonKey, "Content-Type": "application/json" }, extra || {});
    if (String(cfg.anonKey).startsWith("eyJ")) h.Authorization = "Bearer " + cfg.anonKey;
    return h;
  }

  function fmtAgo(tsMs, hi) {
    if (!tsMs) return "";
    const s = Math.max(1, Math.round((Date.now() - Number(tsMs)) / 1000));
    if (s < 55) return hi ? "अभी" : "Just now";
    const m = Math.floor(s / 60);
    if (m < 60) return hi ? `${m} मि॰` : `${m}m`;
    const h = Math.floor(m / 60);
    if (h < 24) return hi ? `${h} घं॰` : `${h}h`;
    return hi ? `${Math.floor(h / 24)} दि॰` : `${Math.floor(h / 24)}d`;
  }

  /* ---------------- 1. Isolate Zero-SQL Fallback Rows From v50 Follower Counts ---------------- */
  function installFollowFetchFilterGuard() {
    if (!window.fetch || window.fetch._v56FollowGuard) return;
    const origFetch = window.fetch.bind(window);
    window.fetch = async function(input, init) {
      const urlStr = typeof input === "string" ? input : (input && input.url ? input.url : "");
      const res = await origFetch(input, init);
      if (
        urlStr.includes("/rest/v1/fp_social_follows") &&
        urlStr.includes("select=*") &&
        !urlStr.includes("v56_raw=1") &&
        (!init || !init.method || init.method.toUpperCase() === "GET")
      ) {
        const origJson = res.json.bind(res);
        res.json = async function() {
          const data = await origJson();
          return Array.isArray(data) ? data.filter(r => !String(r?.target_handle || "").startsWith("__")) : data;
        };
      }
      return res;
    };
    window.fetch._v56FollowGuard = true;
  }

  /* ---------------- 2. Inject Scoped Interactive Component Styles ---------------- */
  function injectV565Styles() {
    if (document.getElementById("fpV565InteractiveStyles")) return;
    const st = document.createElement("style");
    st.id = "fpV565InteractiveStyles";
    st.textContent = `
      .vs-hash{cursor:pointer;color:#1d4ed8;font-weight:800}
      .vs-hash:hover{text-decoration:underline}
      .vs-v54-qa-badge{display:inline-flex;align-items:center;gap:4px;font-size:.63rem;font-weight:850;padding:1.5px 7px;border-radius:999px;margin-left:6px;vertical-align:middle}
      .vs-v54-qa-badge.solved{background:#dcfce7;color:#166534;border:1px solid #86efac}
      .vs-v54-qa-badge.open{background:#fef3c7;color:#92400e;border:1px solid #fde68a}

      .vs-v54-likedby-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 14px 5px;border-top:1px solid #f1f5f9;user-select:none}
      .vs-v54-lb-left{display:flex;align-items:center;gap:7px;min-width:0;flex:1;cursor:pointer}
      .vs-v54-av-stack{display:flex;align-items:center;flex-shrink:0}
      .vs-v54-av-stack img{width:20px;height:20px;border-radius:50%;object-fit:cover;border:2px solid #fff;margin-left:-6px;box-shadow:0 1px 3px rgba(15,23,42,.14);background:#e2e8f0}
      .vs-v54-av-stack img:first-child{margin-left:0}
      .vs-v54-emo-stack{display:inline-flex;font-size:.74rem;letter-spacing:-2px;margin-right:1px}
      .vs-v54-lb-txt{font-size:.73rem;color:#475569;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .vs-v54-lb-txt b{color:#0f172a;font-weight:850}
      .vs-v54-lb-right{display:inline-flex;align-items:center;gap:4px;padding:2px 8px;border-radius:999px;background:#f8fafc;border:1px solid #e2e8f0;font-size:.69rem;color:#334155;font-weight:800;flex-shrink:0;cursor:pointer;transition:all .13s}
      .vs-v54-lb-right:hover{background:#ecfdf5;border-color:#6ee7b7;color:#065f46}
      .v56-mini-vavs{display:inline-flex;align-items:center;margin-right:2px}
      .v56-mini-vavs img{width:15px;height:15px;border-radius:50%;object-fit:cover;border:1.5px solid #fff;margin-left:-4px}
      .v56-mini-vavs img:first-child{margin-left:0}

      .vr-v54-reel-likers{display:inline-flex;align-items:center;gap:6px;background:rgba(15,23,42,.62);backdrop-filter:blur(8px);border:1px solid rgba(255,255,255,.22);color:#fff;border-radius:999px;padding:3px 9px;font-size:.7rem;font-weight:750;margin-bottom:5px;cursor:pointer;max-width:100%}
      .vr-v54-reel-likers img{width:17px;height:17px;border-radius:50%;object-fit:cover;border:1.5px solid #fff;margin-left:-5px}
      .vr-v54-reel-likers img:first-child{margin-left:0}

      .vs-sbtn-rx-wrap{position:relative;display:inline-flex;align-items:center}
      .vs-v54-rx-tray{position:absolute;bottom:calc(100% + 6px);left:0;display:none;align-items:center;gap:4px;background:#ffffff;border:1px solid #cbd5e1;border-radius:999px;padding:4px 8px;box-shadow:0 10px 26px rgba(15,23,42,.18);z-index:35}
      .vs-v54-rx-tray.open,.vs-sbtn-rx-wrap:hover .vs-v54-rx-tray{display:inline-flex}
      .vs-v54-rx-opt{border:none;background:transparent;font-size:1.1rem;padding:3px 5px;cursor:pointer;border-radius:50%;transition:transform .12s}
      .vs-v54-rx-opt:hover{transform:scale(1.26);background:#f1f5f9}
      .vs-sbtn.v54-saved{color:#059669;font-weight:850}

      .v565-newposts-pill{
        position:fixed;top:106px;left:50%;transform:translateX(-50%);
        background:#0b2218;color:#ffffff;border:1.5px solid #10b981;
        border-radius:999px;padding:6px 14px;font-size:.73rem;font-weight:850;
        box-shadow:0 8px 24px rgba(11,34,24,.24);z-index:95;cursor:pointer;
        display:none;align-items:center;gap:6px;
      }
      .v565-newposts-pill.show{display:inline-flex}

      .v56-mode-switch{display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:10px 14px 8px;background:#f8fafc;border-bottom:1px solid #e2e8f0}
      .v56-mbtn{height:35px;border-radius:10px;border:1px solid #cbd5e1;background:#fff;color:#334155;font-size:.77rem;font-weight:850;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px;transition:all .14s}
      .v56-mbtn.on{background:#0b2218;border-color:#0b2218;color:#fff;box-shadow:0 3px 10px rgba(11,34,24,.15)}
      .v56-kpi-strip{display:grid;grid-template-columns:repeat(3,1fr);gap:7px;padding:9px 14px;background:#f0fdf4;border-bottom:1px solid #bbf7d0}
      .v56-kpi-box{background:#fff;border:1px solid #dcfce7;border-radius:10px;padding:6px 8px;text-align:center}
      .v56-kpi-box b{display:block;font-size:.88rem;font-weight:900;color:#064e3b;font-variant-numeric:tabular-nums}
      .v56-kpi-box small{font-size:.62rem;font-weight:800;color:#047857;text-transform:uppercase}
      .v54-likes-tabs{display:flex;gap:6px;overflow-x:auto;padding:9px 14px 7px;border-bottom:1px solid #e2e8f0;scrollbar-width:none}
      .v54-likes-tabs::-webkit-scrollbar{display:none}
      .v54-ltab{border:1px solid #cbd5e1;background:#f8fafc;color:#334155;border-radius:999px;padding:4px 11px;font-size:.72rem;font-weight:850;cursor:pointer;white-space:nowrap}
      .v54-ltab.on{background:#0b2218;border-color:#0b2218;color:#fff}
      .v54-liker-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 14px;border-bottom:1px solid #f1f5f9}
      .v54-liker-row:last-child{border-bottom:none}
      .v54-l-left{display:flex;align-items:center;gap:10px;min-width:0;flex:1;cursor:pointer}
      .v54-l-av{position:relative;width:39px;height:39px;flex-shrink:0}
      .v54-l-av img{width:39px;height:39px;border-radius:50%;object-fit:cover;border:1.5px solid #cbd5e1}
      .v54-l-emo{position:absolute;right:-3px;bottom:-3px;background:#fff;border-radius:50%;font-size:.72rem;width:18px;height:18px;display:flex;align-items:center;justify-content:center;box-shadow:0 1px 4px rgba(0,0,0,.18)}
      .v54-l-live{position:absolute;left:0;bottom:0;width:10px;height:10px;border-radius:50%;background:#10b981;border:2px solid #fff}
      .v54-l-acts{display:flex;align-items:center;gap:6px;flex-shrink:0}
      .v54-l-btn{height:29px;padding:0 10px;border-radius:8px;border:1px solid #cbd5e1;background:#fff;color:#0f172a;font-size:.71rem;font-weight:800;cursor:pointer}
      .v54-l-btn.pri{background:#059669;border-color:#059669;color:#fff}
      .v56-tag-src{font-size:.61rem;font-weight:800;padding:1px 6px;border-radius:999px;background:#eff6ff;color:#1d4ed8;border:1px solid #bfdbfe}
      .v56-tag-guest{font-size:.61rem;font-weight:800;padding:1px 6px;border-radius:999px;background:#fef3c7;color:#92400e;border:1px solid #fde68a}
      .v56-anon-card{margin:10px 14px 12px;padding:10px 12px;border-radius:12px;background:#f8fafc;border:1px dashed #cbd5e1;font-size:.73rem;color:#475569;line-height:1.44}
    `;
    document.head.appendChild(st);
  }

  /* ---------------- 3. Cloud Sync: Dedicated Tables + Zero-SQL fp_social_follows Fallback + Sheets ---------------- */
  function mergeRemoteSheetsLikes(remoteObj) {
    if (!remoteObj || typeof remoteObj !== "object") return;
    let touched = false;
    Object.keys(remoteObj).forEach(pid => {
      const arr = remoteObj[pid];
      if (!Array.isArray(arr)) return;
      if (!likesMap[pid]) likesMap[pid] = {};
      arr.forEach(item => {
        if (!item) return;
        const h = cleanH(item.handle || item.username, item.name, item.uid);
        const k = h || (item.uid ? "guest." + String(item.uid).slice(-6).toLowerCase() : "");
        if (!k) return;
        likesMap[pid][k] = {
          postId: pid, key: k, handle: h, isGuest: !h, uid: item.uid || "",
          name: item.name || (h ? "@" + h : "Visitor"),
          avatar: item.avatar || "./icon-192.png", role: item.role || "farmer",
          verified: Boolean(item.verified),
          reaction: REACTIONS[item.reaction] ? item.reaction : "heart",
          ts: Date.parse(String(item.ts || "").replace(" ", "T") + "+05:30") || Number(item.ts) || Date.now()
        };
        touched = true;
      });
    });
    if (touched) {
      saveCaches();
      refreshVisibleCardsInPlace();
      if (modalPostId) renderInsightsModalBody();
    }
  }

  function mergeRemoteSheetsViews(remoteObj) {
    if (!remoteObj || typeof remoteObj !== "object") return;
    let touched = false;
    Object.keys(remoteObj).forEach(pid => {
      const arr = remoteObj[pid];
      if (!Array.isArray(arr)) return;
      if (!viewsMap[pid]) viewsMap[pid] = {};
      arr.forEach(item => {
        if (!item) return;
        const rawH = String(item.handle || "").trim();
        const isGuest = !rawH || rawH.startsWith("guest.");
        const h = isGuest ? "" : cleanH(rawH, item.name, item.uid);
        const k = h || (rawH || (item.uid ? "guest." + String(item.uid).replace(/[^a-z0-9]/gi, "").slice(-6).toLowerCase() : ""));
        if (!k) return;
        viewsMap[pid][k] = {
          postId: pid, key: k, handle: h, isGuest: isGuest, uid: item.uid || "",
          name: item.name || (h ? "@" + h : "Visitor"),
          avatar: item.avatar || "./icon-192.png", role: item.role || (isGuest ? "visitor" : "farmer"),
          verified: Boolean(item.verified), district: item.district || "",
          views: Math.max(1, Number(item.views || 1)),
          ts: Date.parse(String(item.ts || "").replace(" ", "T") + "+05:30") || Number(item.ts) || Date.now()
        };
        touched = true;
      });
    });
    if (touched) {
      saveCaches();
      refreshVisibleCardsInPlace();
      if (modalPostId) renderInsightsModalBody();
    }
  }

  async function checkDedicatedTables(cfg) {
    if (!cfg) return;
    if (sbLikesTable === "unknown") {
      try {
        const r = await fetch(`${cfg.url}/rest/v1/fp_post_likes?select=post_id&limit=1`, { method: "GET", headers: sbHeaders(cfg) });
        sbLikesTable = r.ok ? "ready" : "fallback";
      } catch (e) { sbLikesTable = "fallback"; }
    }
    if (sbViewsTable === "unknown") {
      try {
        const r2 = await fetch(`${cfg.url}/rest/v1/fp_post_views?select=post_id&limit=1`, { method: "GET", headers: sbHeaders(cfg) });
        sbViewsTable = r2.ok ? "ready" : "fallback";
      } catch (e) { sbViewsTable = "fallback"; }
    }
  }

  async function persistLikeCloud(postId, actor, rxKey, isRemove) {
    const cfg = getSbCfg();
    if (!cfg || !postId || !actor?.key) return;
    await checkDedicatedTables(cfg);

    if (sbLikesTable === "ready") {
      if (isRemove) {
        fetch(`${cfg.url}/rest/v1/fp_post_likes?post_id=eq.${encodeURIComponent(postId)}&user_handle=eq.${encodeURIComponent(actor.key)}`, { method: "DELETE", headers: sbHeaders(cfg) }).catch(() => {});
      } else {
        fetch(`${cfg.url}/rest/v1/fp_post_likes`, {
          method: "POST", headers: sbHeaders(cfg, { Prefer: "resolution=merge-duplicates,return=minimal" }),
          body: JSON.stringify({ post_id: postId, user_handle: actor.key, user_uid: actor.uid || "", user_name: actor.name, user_avatar: actor.avatar || "./icon-192.png", user_role: actor.role || "farmer", verified: Boolean(actor.verified), reaction: rxKey || "heart" })
        }).catch(() => {});
      }
    } else {
      const tH = `__like__:${postId}`;
      if (isRemove) {
        fetch(`${cfg.url}/rest/v1/fp_social_follows?follower_handle=eq.${encodeURIComponent(actor.key)}&target_handle=eq.${encodeURIComponent(tH)}`, { method: "DELETE", headers: sbHeaders(cfg) }).catch(() => {});
      } else {
        fetch(`${cfg.url}/rest/v1/fp_social_follows`, {
          method: "POST", headers: sbHeaders(cfg, { Prefer: "resolution=merge-duplicates,return=minimal" }),
          body: JSON.stringify({
            follower_handle: actor.key, follower_uid: actor.uid || "", follower_name: actor.name,
            follower_avatar: actor.avatar || "./icon-192.png", follower_role: actor.role || "farmer",
            target_handle: tH,
            target_uid: JSON.stringify({ rx: rxKey || "heart", ver: Boolean(actor.verified), loc: actor.district || "", plat: actor.platform || "", guest: Boolean(actor.isGuest), h: actor.handle || "", ts: Date.now() })
          })
        }).catch(() => {});
      }
    }
  }

  async function persistViewCloud(postId, actor, cnt) {
    const cfg = getSbCfg();
    if (!cfg || !postId || !actor?.key) return;
    await checkDedicatedTables(cfg);

    if (sbViewsTable === "ready") {
      fetch(`${cfg.url}/rest/v1/fp_post_views`, {
        method: "POST", headers: sbHeaders(cfg, { Prefer: "resolution=merge-duplicates,return=minimal" }),
        body: JSON.stringify({ post_id: postId, viewer_key: actor.key, user_handle: actor.handle || "", user_uid: actor.uid || "", user_name: actor.name, user_avatar: actor.avatar || "./icon-192.png", user_role: actor.role || "visitor", verified: Boolean(actor.verified), district: actor.district || "", platform: actor.platform || "", view_count: cnt || 1, last_viewed_at: new Date().toISOString() })
      }).catch(() => {});
    } else {
      fetch(`${cfg.url}/rest/v1/fp_social_follows`, {
        method: "POST", headers: sbHeaders(cfg, { Prefer: "resolution=merge-duplicates,return=minimal" }),
        body: JSON.stringify({
          follower_handle: actor.key, follower_uid: actor.uid || "", follower_name: actor.name,
          follower_avatar: actor.avatar || "./icon-192.png", follower_role: actor.role || "visitor",
          target_handle: `__view__:${postId}`,
          target_uid: JSON.stringify({ ver: Boolean(actor.verified), loc: actor.district || "", plat: actor.platform || "", guest: Boolean(actor.isGuest), h: actor.handle || "", cnt: cnt || 1, ts: Date.now() })
        })
      }).catch(() => {});
    }
  }

  async function pullCloudLikesAndViews() {
    if (window._vsRemotePostLikes) mergeRemoteSheetsLikes(window._vsRemotePostLikes);
    if (window._vsRemotePostViews) mergeRemoteSheetsViews(window._vsRemotePostViews);

    const cfg = getSbCfg();
    if (!cfg || !navigator.onLine) return;
    await checkDedicatedTables(cfg);
    let touched = false;

    if (sbLikesTable === "ready") {
      try {
        const r = await fetch(`${cfg.url}/rest/v1/fp_post_likes?select=*&order=created_at.desc&limit=2000`, { method: "GET", headers: sbHeaders(cfg) });
        if (r.ok) {
          const rows = await r.json();
          if (Array.isArray(rows)) {
            rows.forEach(row => {
              const pid = String(row.post_id || "").trim();
              const k = String(row.user_handle || "").trim().toLowerCase();
              if (!pid || !k) return;
              if (!likesMap[pid]) likesMap[pid] = {};
              const isG = k.startsWith("guest.");
              likesMap[pid][k] = { postId: pid, key: k, handle: isG ? "" : cleanH(k), isGuest: isG, uid: row.user_uid || "", name: row.user_name || ("@" + k), avatar: row.user_avatar || "./icon-192.png", role: row.user_role || "farmer", verified: Boolean(row.verified), reaction: REACTIONS[row.reaction] ? row.reaction : "heart", ts: Date.parse(row.created_at || "") || Date.now() };
              touched = true;
            });
          }
        }
      } catch (e) {}
    }

    if (sbViewsTable === "ready") {
      try {
        const r2 = await fetch(`${cfg.url}/rest/v1/fp_post_views?select=*&order=last_viewed_at.desc&limit=2500`, { method: "GET", headers: sbHeaders(cfg) });
        if (r2.ok) {
          const rows2 = await r2.json();
          if (Array.isArray(rows2)) {
            rows2.forEach(row => {
              const pid = String(row.post_id || "").trim();
              const k = String(row.viewer_key || row.user_handle || "").trim().toLowerCase();
              if (!pid || !k) return;
              if (!viewsMap[pid]) viewsMap[pid] = {};
              const h = row.user_handle ? cleanH(row.user_handle) : (k.startsWith("guest.") ? "" : cleanH(k));
              viewsMap[pid][k] = { postId: pid, key: k, handle: h, isGuest: !h, uid: row.user_uid || "", name: row.user_name || (h ? "@" + h : "Visitor"), avatar: row.user_avatar || "./icon-192.png", role: row.user_role || "visitor", verified: Boolean(row.verified), district: row.district || "", platform: row.platform || "", views: Math.max(1, Number(row.view_count || 1)), ts: Date.parse(row.last_viewed_at || "") || Date.now() };
              touched = true;
            });
          }
        }
      } catch (e) {}
    }

    /* Zero-SQL Fallback Read from fp_social_follows (__like__:* & __view__:*) */
    try {
      const r3 = await fetch(`${cfg.url}/rest/v1/fp_social_follows?select=*&order=created_at.desc&limit=2200&v56_raw=1`, { method: "GET", headers: sbHeaders(cfg) });
      if (r3.ok) {
        const rows3 = await r3.json();
        if (Array.isArray(rows3)) {
          rows3.forEach(row => {
            const tH = String(row.target_handle || "");
            if (!tH.startsWith("__like__:") && !tH.startsWith("__view__:")) return;
            const k = String(row.follower_handle || "").trim().toLowerCase();
            if (!k) return;
            let meta = {};
            try { meta = JSON.parse(row.target_uid || "{}"); } catch (e) {}
            const isGuest = Boolean(meta.guest || k.startsWith("guest."));
            const handle = isGuest ? cleanH(meta.h || "") : cleanH(meta.h || k);
            const ts = Number(meta.ts) || Date.parse(row.created_at || "") || Date.now();

            if (tH.startsWith("__like__:")) {
              const pid = tH.slice(9);
              if (!pid) return;
              if (!likesMap[pid]) likesMap[pid] = {};
              likesMap[pid][k] = { postId: pid, key: k, handle, isGuest: isGuest && !handle, uid: row.follower_uid || "", name: row.follower_name || (handle ? "@" + handle : "Visitor"), avatar: row.follower_avatar || "./icon-192.png", role: row.follower_role || "farmer", verified: Boolean(meta.ver), district: meta.loc || "", platform: meta.plat || "", reaction: REACTIONS[meta.rx] ? meta.rx : "heart", ts };
              touched = true;
            } else if (tH.startsWith("__view__:")) {
              const pid = tH.slice(9);
              if (!pid) return;
              if (!viewsMap[pid]) viewsMap[pid] = {};
              viewsMap[pid][k] = { postId: pid, key: k, handle, isGuest: isGuest && !handle, uid: row.follower_uid || "", name: row.follower_name || (handle ? "@" + handle : "Visitor"), avatar: row.follower_avatar || "./icon-192.png", role: row.follower_role || "visitor", verified: Boolean(meta.ver), district: meta.loc || "", platform: meta.plat || "", views: Math.max(1, Number(meta.cnt || 1)), ts };
              touched = true;
            }
          });
        }
      }
    } catch (e) {}

    if (touched) {
      saveCaches();
      refreshVisibleCardsInPlace();
      if (modalPostId) renderInsightsModalBody();
    }
  }

  /* ---------------- 4. Directory Enrichment & Live Liker / Viewer Lists ---------------- */
  function buildPeersLookup() {
    const peers = window.fpVadSambad?.getPeers ? window.fpVadSambad.getPeers() : [];
    const byHandle = {}, byUid = {};
    peers.forEach(p => {
      if (!p) return;
      const h = cleanH(p.username, p.name, p.uid);
      if (h) byHandle[h] = p;
      if (p.uid) byUid[p.uid] = p;
    });
    const me = window.fpVadSambad?.getProfile?.();
    if (me && me.name) {
      const mh = cleanH(me.username, me.name, me.uid);
      if (mh) byHandle[mh] = me;
      if (me.uid) byUid[me.uid] = me;
    }
    return { byHandle, byUid };
  }

  function enrichActor(rec, lookup) {
    if (!rec) return null;
    const hit = (rec.handle && lookup.byHandle[cleanH(rec.handle)])
      || (rec.uid && lookup.byUid[rec.uid])
      || (!String(rec.key || "").startsWith("guest.") && rec.key && lookup.byHandle[cleanH(rec.key)])
      || null;
    if (!hit) return Object.assign({}, rec);
    const realH = cleanH(hit.username, hit.name, hit.uid);
    return Object.assign({}, rec, {
      isGuest: false, handle: realH || rec.handle, uid: hit.uid || rec.uid,
      name: hit.name || rec.name,
      avatar: (hit.avatar && hit.avatar !== "./icon-192.png") ? hit.avatar : (rec.avatar || "./icon-192.png"),
      role: hit.role || rec.role || "farmer", verified: Boolean(hit.verified || rec.verified),
      district: hit.location || rec.district || ""
    });
  }

  function getLikersList(postId) {
    const lookup = buildPeersLookup();
    const dedup = new Map();
    Object.values(likesMap[postId] || {}).forEach(item => {
      const enr = enrichActor(item, lookup);
      if (!enr) return;
      const k = enr.handle ? ("h:" + enr.handle) : ("k:" + (enr.uid || enr.key));
      if (!dedup.has(k) || (enr.ts || 0) >= (dedup.get(k).ts || 0)) dedup.set(k, enr);
    });
    const myAct = getActorIdentity();
    return Array.from(dedup.values()).sort((a, b) => {
      const aMe = Boolean(!a.isGuest && myAct.handle && a.handle === myAct.handle);
      const bMe = Boolean(!b.isGuest && myAct.handle && b.handle === myAct.handle);
      if (aMe !== bMe) return aMe ? -1 : 1;
      if (Boolean(a.isGuest) !== Boolean(b.isGuest)) return a.isGuest ? 1 : -1;
      return (b.ts || 0) - (a.ts || 0);
    });
  }

  function getViewersList(postId, postObj) {
    const lookup = buildPeersLookup();
    const dedup = new Map();
    const put = (rec, tag) => {
      const enr = enrichActor(rec, lookup);
      if (!enr) return;
      const k = enr.handle ? ("h:" + enr.handle) : ("k:" + (enr.uid || enr.key));
      const ex = dedup.get(k);
      if (!ex) dedup.set(k, Object.assign({ activityTag: tag || "" }, enr));
      else {
        if ((enr.ts || 0) > (ex.ts || 0)) ex.ts = enr.ts;
        if ((enr.views || 1) > (ex.views || 1)) ex.views = enr.views;
        if (tag && !ex.activityTag) ex.activityTag = tag;
      }
    };
    Object.values(viewsMap[postId] || {}).forEach(v => put(v, ""));
    Object.values(likesMap[postId] || {}).forEach(lk => put(lk, `${(REACTIONS[lk.reaction] || REACTIONS.heart).icon} Liked`));
    (postObj?.comments || []).forEach(c => {
      if (!c || String(c.id || "").startsWith("vsc_seed_")) return;
      const cH = cleanH(c.username, c.authorName, c.uid);
      put({ postId, key: cH || c.uid, handle: cH, isGuest: false, uid: c.uid || "", name: c.authorName || ("@" + cH), avatar: c.authorAvatar || "./icon-192.png", role: c.role || "farmer", verified: Boolean(c.verified), ts: Date.parse(String(c.createdAt || "").replace(" ", "T") + "+05:30") || Date.now() }, c.isSolution ? "✅ Solution" : "💬 Replied");
    });
    const myAct = getActorIdentity();
    return Array.from(dedup.values()).sort((a, b) => {
      const aMe = Boolean(!a.isGuest && myAct.handle && a.handle === myAct.handle);
      const bMe = Boolean(!b.isGuest && myAct.handle && b.handle === myAct.handle);
      if (aMe !== bMe) return aMe ? -1 : 1;
      if (Boolean(a.isGuest) !== Boolean(b.isGuest)) return a.isGuest ? 1 : -1;
      if (Boolean(a.activityTag) !== Boolean(b.activityTag)) return a.activityTag ? -1 : 1;
      return (b.ts || 0) - (a.ts || 0);
    });
  }

  function broadcastWs(eventName, payload) {
    const ws = window._fpPrimaryRealtimeWs;
    if (!ws || ws.readyState !== 1) return;
    try {
      ws.send(JSON.stringify({ topic: "realtime:fp_community_social_v50", event: "broadcast", payload: { type: "broadcast", event: eventName, payload }, ref: String(++v56WsRef) }));
    } catch (e) {}
  }

  function notifyMyPostLikedLive(rec) {
    const myAct = getActorIdentity();
    if (myAct.isGuest || !rec || rec.handle === myAct.handle) return;
    const posts = window.fpVadSambad?.getPosts ? window.fpVadSambad.getPosts() : [];
    const p = posts.find(x => x && x.id === rec.postId);
    if (!p) return;
    const pH = cleanH(p.username, p.authorName, p.uid);
    if (pH !== myAct.handle && p.uid !== myAct.uid) return;

    const rx = REACTIONS[rec.reaction] || REACTIONS.heart;
    const snippet = String(typeof p.text === "object" ? (p.text.en || p.text.hi) : (p.text || "")).slice(0, 44);
    window.fpPushLiveNotification?.({
      id: `rtn_like_${rec.postId}_${rec.key || rec.handle}_${rec.reaction}`,
      kind: "like",
      icon: rx.icon,
      actorUid: rec.uid || rec.handle || rec.key,
      actorHandle: rec.handle || "",
      actorName: rec.name || (rec.handle ? "@" + rec.handle : "Visitor"),
      actorRole: (ROLE_META[rec.role] ? ROLE_META[rec.role].en : "Member"),
      actorAvatar: rec.avatar || "./icon-192.png",
      en: `liked ${rx.icon} your post: "${snippet}${snippet.length >= 44 ? "…" : ""}"`,
      hi: `ने आपकी पोस्ट पर ${rx.icon} पसंद किया: "${snippet}${snippet.length >= 44 ? "…" : ""}"`,
      postId: rec.postId
    }, true);
  }

  function recordView(postId) {
    if (!postId || String(postId).startsWith("vs_seed_")) return;
    const actor = getActorIdentity();
    if (!actor || !actor.key || sessionViewedMap[postId] === actor.key) return;
    sessionViewedMap[postId] = actor.key;

    if (!viewsMap[postId]) viewsMap[postId] = {};
    if (!actor.isGuest && actor.uid) {
      const oldG = "guest." + actor.uid.replace(/[^a-z0-9]/gi, "").slice(-6).toLowerCase();
      delete viewsMap[postId][oldG];
    }
    const nextCnt = (viewsMap[postId][actor.key]?.views || 0) + 1;
    const rec = Object.assign({}, actor, { postId, views: nextCnt, ts: Date.now() });
    viewsMap[postId][actor.key] = rec;
    saveCaches();
    broadcastWs("post_view_v56", rec);
    persistViewCloud(postId, actor, nextCnt);
    updateCardDomInPlace(postId);
    if (modalPostId === postId) renderInsightsModalBody();
  }

  function recordReaction(postId, reactionKey, isRemove, alsoCallGas) {
    if (!postId) return;
    const actor = getActorIdentity();
    if (!likesMap[postId]) likesMap[postId] = {};
    if (!actor.isGuest && actor.uid) {
      const oldG = "guest." + actor.uid.replace(/[^a-z0-9]/gi, "").slice(-6).toLowerCase();
      delete likesMap[postId][oldG];
    }

    let eng = {};
    try { eng = JSON.parse(localStorage.getItem(ENGAGE_KEY) || "{}") || {}; } catch (e) {}
    if (!eng.liked) eng.liked = {};
    const posts = window.fpVadSambad?.getPosts ? window.fpVadSambad.getPosts() : [];
    const p = posts.find(x => x && x.id === postId);

    if (isRemove) {
      const had = Boolean(likesMap[postId][actor.key] || eng.liked[postId]);
      delete likesMap[postId][actor.key];
      eng.liked[postId] = false;
      if (p && had && alsoCallGas) p.likes = Math.max(Object.keys(likesMap[postId]).length, Number(p.likes || 1) - 1);
      saveCaches();
      try { localStorage.setItem(ENGAGE_KEY, JSON.stringify(eng)); } catch (e) {}
      broadcastWs("post_like_v54", { op: "unlike", postId, key: actor.key, handle: actor.handle });
      persistLikeCloud(postId, actor, "heart", true);
      if (alsoCallGas) window.fpVadSambad?.postGas?.({ action: "vs_engage", kind: "unlike", postId, uid: actor.uid, username: actor.handle }, 7000);
    } else {
      const rx = REACTIONS[reactionKey] ? reactionKey : "heart";
      const wasLiked = Boolean(likesMap[postId][actor.key] || eng.liked[postId]);
      const rec = Object.assign({}, actor, { postId, reaction: rx, ts: Date.now() });
      likesMap[postId][actor.key] = rec;
      eng.liked[postId] = true;
      if (p && !wasLiked && alsoCallGas) p.likes = Math.max(Object.keys(likesMap[postId]).length, Number(p.likes || 0) + 1);
      saveCaches();
      try { localStorage.setItem(ENGAGE_KEY, JSON.stringify(eng)); } catch (e) {}
      broadcastWs("post_like_v54", Object.assign({ op: "like" }, rec));
      persistLikeCloud(postId, actor, rx, false);
      if (alsoCallGas) {
        window.fpVadSambad?.postGas?.({ action: "vs_engage", kind: "like", postId, uid: actor.uid, username: actor.handle, fromName: actor.name, fromRole: actor.role, verified: actor.verified, reaction: rx }, 7000);
      }
      recordView(postId);
    }

    updateCardDomInPlace(postId);
    if (modalPostId === postId) renderInsightsModalBody();
  }

  /* ---------------- 5. Unified 2-Tab Likes & Viewers Insights Modal ---------------- */
  function openInsightsModal(postId, mode) {
    if (!postId) return;
    modalPostId = postId;
    modalPrimaryMode = (mode === "views") ? "views" : "likes";
    modalRxFilter = "all";
    modalQuery = "";

    let modal = document.getElementById("fpPostLikesModal");
    if (!modal || !modal.querySelector("#v56ModeSwitch")) {
      modal?.remove();
      const wrap = document.createElement("div");
      wrap.style.display = "contents";
      wrap.innerHTML = `
        <div class="sheet-backdrop vs-pop-backdrop" id="fpPostLikesModal" onclick="if(event.target===this)this.classList.remove('open')">
          <div class="sheet vs-pop-box" style="max-width:470px!important;padding:0;overflow:hidden">
            <div class="vs-pop-hdr" style="background:linear-gradient(135deg,#0b2218,#065f46)">
              <div>
                <h3 style="font-size:.93rem;font-weight:900;color:#fff" id="v56ModalTitle">📊 Post Likes &amp; Viewers</h3>
                <div style="font-size:.69rem;color:#a7f3d0;margin-top:2px" id="v56ModalSub">Real-time community reach</div>
              </div>
              <button type="button" class="vs-pop-close" onclick="document.getElementById('fpPostLikesModal').classList.remove('open')">✕</button>
            </div>
            <div class="v56-mode-switch" id="v56ModeSwitch">
              <button type="button" class="v56-mbtn on" id="v56TabLikesBtn">❤️ Likes</button>
              <button type="button" class="v56-mbtn" id="v56TabViewsBtn">👁️ Viewed By</button>
            </div>
            <div id="v56SubHeaderHost"></div>
            <div style="padding:8px 14px 4px;display:none" id="v56SearchWrap">
              <input type="search" class="f-inp" id="v56SearchInp" placeholder="Search @username, name, or district..." style="width:100%;height:33px;border-radius:9px;border:1px solid #cbd5e1;padding:0 10px;font-size:.77rem">
            </div>
            <div id="v56ListHost" style="max-height:56vh;overflow-y:auto"></div>
          </div>
        </div>`;
      document.body.appendChild(wrap);
      modal = document.getElementById("fpPostLikesModal");
      document.getElementById("v56TabLikesBtn")?.addEventListener("click", () => { modalPrimaryMode = "likes"; renderInsightsModalBody(); });
      document.getElementById("v56TabViewsBtn")?.addEventListener("click", () => { modalPrimaryMode = "views"; renderInsightsModalBody(); });
      document.getElementById("v56SearchInp")?.addEventListener("input", e => {
        modalQuery = (e.target.value || "").trim().toLowerCase();
        renderInsightsModalBody();
      });
    }
    recordView(postId);
    pullCloudLikesAndViews();
    renderInsightsModalBody();
    modal.classList.add("open");
  }
  window.fpOpenPostLikesModal = openInsightsModal;

  function renderPersonRowHtml(u, hi, myAct, mode) {
    const isSelf = Boolean((!u.isGuest && myAct.handle && u.handle === myAct.handle) || (u.uid && myAct.uid && u.uid === myAct.uid));
    const rm = ROLE_META[u.role] || ROLE_META.user;
    const isLive = Boolean(!u.isGuest && u.handle && window.fpSocialGraphV50?.isLiveHandle && window.fpSocialGraphV50.isLiveHandle(u.handle));
    const isFol = Boolean(!u.isGuest && u.handle && window._fpIsFollowedConn && window._fpIsFollowedConn(u.handle));
    const badge = mode === "likes" ? (REACTIONS[u.reaction] || REACTIONS.heart).icon : (u.activityTag ? u.activityTag.split(" ")[0] : "👁️");
    const meta = [u.handle ? `@${u.handle}` : (hi ? "विज़िटर" : "Visitor"), u.district ? `📍 ${u.district.split(",")[0]}` : "", fmtAgo(u.ts, hi)].filter(Boolean).join(" • ");

    return `
      <div class="v54-liker-row">
        <div class="v54-l-left" ${!u.isGuest && u.handle ? `data-v56-p="${esc(u.handle)}"` : ""}>
          <div class="v54-l-av">
            <img src="${esc(u.avatar || "./icon-192.png")}" alt="">
            ${isLive ? '<span class="v54-l-live" title="Online now"></span>' : ""}
            <span class="v54-l-emo">${badge}</span>
          </div>
          <div style="min-width:0;flex:1">
            <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap">
              <strong style="font-size:.82rem;color:#0f172a">${esc(u.name)}</strong>
              ${u.verified ? '<span style="color:#059669;font-weight:900;font-size:.75rem">✓</span>' : ""}
              ${u.isGuest
                ? `<span class="v56-tag-guest">${hi ? "विज़िटर" : "Visitor"}</span>`
                : `<span style="font-size:.62rem;background:#f1f5f9;color:#334155;padding:1px 6px;border-radius:99px;font-weight:800">${rm.icon} ${esc(hi ? rm.hi : rm.en)}</span>`}
              ${mode === "views" && u.activityTag ? `<span class="v56-tag-src">${esc(u.activityTag)}</span>` : ""}
              ${mode === "views" && Number(u.views || 1) > 1 ? `<span class="v56-tag-src">${u.views}×</span>` : ""}
            </div>
            <div style="font-size:.7rem;color:#64748b;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(meta)}</div>
          </div>
        </div>
        <div class="v54-l-acts">
          ${isSelf
            ? `<span style="font-size:.65rem;font-weight:900;background:#dbeafe;color:#1e40af;padding:3px 8px;border-radius:99px">${hi ? "आप" : "YOU"}</span>`
            : (!u.isGuest && u.handle
              ? `<button type="button" class="v54-l-btn ${isFol ? "" : "pri"}" data-v56-fol="${esc(u.uid || u.handle)}">${isFol ? (hi ? "✓ जुड़े" : "✓ Following") : (hi ? "+ जुड़ें" : "+ Follow")}</button>
                 <button type="button" class="v54-l-btn" data-v56-chat="${esc(u.handle)}" title="Direct Message">💬</button>`
              : "")}
        </div>
      </div>`;
  }

  function renderInsightsModalBody() {
    const modal = document.getElementById("fpPostLikesModal");
    if (!modal || !modalPostId) return;
    const hi = isHi();
    const myAct = getActorIdentity();
    const posts = window.fpVadSambad?.getPosts ? window.fpVadSambad.getPosts() : [];
    const post = posts.find(x => x && x.id === modalPostId);
    const likers = getLikersList(modalPostId);
    const viewers = getViewersList(modalPostId, post);
    const totalL = Math.max(Number(post?.likes || 0), likers.length);
    const totalV = Math.max(Number(post?.impressions || 1), viewers.length);

    document.getElementById("v56ModalTitle").textContent = hi ? "📊 पोस्ट लाइक्स एवं व्यूअर्स" : "📊 Post Likes & Viewers";
    document.getElementById("v56ModalSub").textContent = post ? `@${cleanH(post.username, post.authorName, post.uid)} • ❤️ ${totalL} • 👁️ ${totalV}` : "";
    const btnL = document.getElementById("v56TabLikesBtn");
    const btnV = document.getElementById("v56TabViewsBtn");
    if (btnL) { btnL.textContent = hi ? `❤️ पसंद (${totalL})` : `❤️ Likes (${totalL})`; btnL.classList.toggle("on", modalPrimaryMode === "likes"); }
    if (btnV) { btnV.textContent = hi ? `👁️ किसने देखा (${totalV})` : `👁️ Viewed By (${totalV})`; btnV.classList.toggle("on", modalPrimaryMode === "views"); }

    const subHost = document.getElementById("v56SubHeaderHost");
    const sWrap   = document.getElementById("v56SearchWrap");
    const host    = document.getElementById("v56ListHost");

    if (modalPrimaryMode === "likes") {
      const countsByRx = { all: likers.length };
      likers.forEach(u => { countsByRx[u.reaction] = (countsByRx[u.reaction] || 0) + 1; });
      const tabs = [{ id: "all", lbl: `${hi ? "सभी" : "All"} (${totalL})` }];
      Object.keys(REACTIONS).forEach(rk => { if (countsByRx[rk]) tabs.push({ id: rk, lbl: `${REACTIONS[rk].icon} ${countsByRx[rk]}` }); });
      subHost.innerHTML = `<div class="v54-likes-tabs">${tabs.map(t => `<button type="button" class="v54-ltab ${modalRxFilter === t.id ? "on" : ""}" data-v56-rx="${t.id}">${esc(t.lbl)}</button>`).join("")}</div>`;
      subHost.querySelectorAll("[data-v56-rx]").forEach(b => b.addEventListener("click", () => { modalRxFilter = b.getAttribute("data-v56-rx"); renderInsightsModalBody(); }));

      if (sWrap) sWrap.style.display = likers.length >= 4 ? "block" : "none";
      const listL = likers.filter(u => (modalRxFilter === "all" || u.reaction === modalRxFilter) && (!modalQuery || `${u.name} ${u.handle} ${u.district || ""}`.toLowerCase().includes(modalQuery)));
      const remL = Math.max(0, totalL - likers.length);
      host.innerHTML = (listL.length
        ? listL.map(u => renderPersonRowHtml(u, hi, myAct, "likes")).join("")
        : (remL === 0 ? `<div style="padding:24px 16px;text-align:center;color:#64748b;font-size:.8rem">${hi ? "अभी कोई लाइक नहीं है।" : "No likes on this post yet."}</div>` : ""))
        + (remL > 0 && modalRxFilter === "all" ? `<div class="v56-anon-card"><b>+ ${remL} ${hi ? "पूर्व अनाम लाइक" : "earlier anonymous like(s)"}</b> — ${hi ? "प्रोफ़ाइल सिंक से पहले दर्ज। हर नया लाइक सदस्य के @username व फ़ोटो सहित ऊपर दिखता है।" : "recorded before live identity sync. Every new like & reaction displays the member's @username and profile above."}</div>` : "");
    } else {
      const memCnt = viewers.filter(v => !v.isGuest).length;
      const visCnt = viewers.filter(v => v.isGuest).length;
      const remV = Math.max(0, totalV - viewers.length);
      subHost.innerHTML = `
        <div class="v56-kpi-strip">
          <div class="v56-kpi-box"><b>${memCnt}</b><small>${hi ? "@सदस्य" : "Members"}</small></div>
          <div class="v56-kpi-box"><b>${visCnt}</b><small>${hi ? "विज़िटर" : "Visitors"}</small></div>
          <div class="v56-kpi-box"><b>${totalV}</b><small>${hi ? "कुल व्यूज़" : "Total Views"}</small></div>
        </div>`;
      if (sWrap) sWrap.style.display = viewers.length >= 4 ? "block" : "none";
      const listV = viewers.filter(u => !modalQuery || `${u.name} ${u.handle} ${u.district || ""}`.toLowerCase().includes(modalQuery));
      host.innerHTML = (listV.length
        ? listV.map(u => renderPersonRowHtml(u, hi, myAct, "views")).join("")
        : `<div style="padding:22px 16px;text-align:center;color:#64748b;font-size:.8rem">${hi ? "लाइव व्यूअर्स यहां तुरंत दिखेंगे।" : "Live viewers appear here as peers view this post."}</div>`)
        + (remV > 0 ? `<div class="v56-anon-card"><b>+ ${remV} ${hi ? "पूर्व स्क्रॉल व्यूज़" : "earlier scroll impressions"}</b> — ${hi ? "अब जो भी सदस्य या विज़िटर इस पोस्ट को देखता है, वह ऊपर लाइव जुड़ता है।" : "counted prior to v56.5 live viewer tracking. Every member and district visitor now appears above in real time."}</div>` : "");
    }

    host.querySelectorAll("[data-v56-p]").forEach(el => el.addEventListener("click", () => { modal.classList.remove("open"); window.fpVadSambad?.openMember(el.getAttribute("data-v56-p")); }));
    host.querySelectorAll("[data-v56-fol]").forEach(b => b.addEventListener("click", () => { modal.classList.remove("open"); window.fpVadSambad?.openMember(b.getAttribute("data-v56-fol")); }));
    host.querySelectorAll("[data-v56-chat]").forEach(b => b.addEventListener("click", () => {
      const h = b.getAttribute("data-v56-chat");
      modal.classList.remove("open");
      window.fpOpenDirectChatWith?.(window.fpVadSambad?.findPeer(h) || { uid: h, username: h, name: "@" + h });
    }));
  }

  /* ---------------- 6. In-Place Card Decoration & Spacious Single-Row Top Bar ---------------- */
  function updateCardDomInPlace(postId) {
    const card = document.querySelector(`#vadSambadStage .vs-card[data-post-id="${CSS.escape(postId)}"]`);
    if (!card || !window.fpVadSambad) return;
    const posts = window.fpVadSambad.getPosts ? window.fpVadSambad.getPosts() : [];
    const p = posts.find(x => x && x.id === postId);
    const foot = card.querySelector(".vs-sleek-foot");
    if (!p || !foot) return;

    const hi = isHi();
    const myAct = getActorIdentity();
    let eng = {};
    try { eng = JSON.parse(localStorage.getItem(ENGAGE_KEY) || "{}") || {}; } catch (e) {}

    /* v57.0: Single-line Q&A/Solved micro-tag is rendered natively in fp-community.js */

    /* 2. Split "Liked By" (left) + "Viewed By" (right) Bar */
    const likers = getLikersList(postId);
    const viewers = getViewersList(postId, p);
    const totalL = Math.max(Number(p.likes || 0), likers.length);
    const totalV = Math.max(Number(p.impressions || 1), viewers.length);

    let lbBar = foot.querySelector(".vs-v54-likedby-bar");
    if (!lbBar) {
      lbBar = document.createElement("div");
      lbBar.className = "vs-v54-likedby-bar";
      foot.insertBefore(lbBar, foot.firstChild);
    }

    const likeAvs = likers.slice(0, 3).map(u => `<img src="${esc(u.avatar || "./icon-192.png")}" alt="">`).join("");
    const usedEmos = Array.from(new Set(likers.map(u => (REACTIONS[u.reaction] || REACTIONS.heart).icon)));
    if (!usedEmos.length && totalL > 0) usedEmos.push("❤️");

    let likeSummary = "";
    if (likers.length > 0) {
      const names = likers.slice(0, 2).map(u => (!u.isGuest && myAct.handle && u.handle === myAct.handle) ? (hi ? "आप" : "You") : (u.handle ? `@${u.handle}` : u.name));
      const rem = Math.max(0, totalL - names.length);
      likeSummary = rem > 0
        ? (hi ? `<b>${esc(names.join(", "))}</b> + <b>${rem}</b> ने पसंद किया` : `Liked by <b>${esc(names.join(", "))}</b> + <b>${rem}</b>`)
        : (hi ? `<b>${esc(names.join(" व "))}</b> ने पसंद किया` : `Liked by <b>${esc(names.join(" & "))}</b>`);
    } else if (totalL > 0) {
      likeSummary = hi ? `<b>${totalL} पसंद</b> • सूची देखें` : `<b>${totalL} ${totalL === 1 ? "like" : "likes"}</b> • Tap to view`;
    } else {
      likeSummary = hi ? "पहली प्रतिक्रिया दें" : "Be the first to like";
    }

    const namedV = viewers.filter(v => !v.isGuest);
    const viewAvs = namedV.slice(0, 2).map(v => `<img src="${esc(v.avatar || "./icon-192.png")}" alt="">`).join("");
    const viewTxt = namedV.length > 0
      ? `👁️ ${totalV} • ${namedV[0].handle ? "@" + namedV[0].handle : namedV[0].name}${totalV > 1 ? ` +${totalV - 1}` : ""}`
      : `👁️ ${totalV}`;

    const nextHtml = `
      <div class="vs-v54-lb-left" data-v56-open-likes="${esc(postId)}">
        ${likeAvs ? `<span class="vs-v54-av-stack">${likeAvs}</span>` : ""}
        ${usedEmos.length ? `<span class="vs-v54-emo-stack">${usedEmos.slice(0, 3).join("")}</span>` : ""}
        <span class="vs-v54-lb-txt">${likeSummary}</span>
      </div>
      <div class="vs-v54-lb-right" data-v56-open-views="${esc(postId)}" title="${hi ? "देखें किस-किस ने देखा" : "See who viewed this post"}">
        ${viewAvs ? `<span class="v56-mini-vavs">${viewAvs}</span>` : ""}
        <span>${esc(viewTxt)}</span>
      </div>`;
    if (lbBar.getAttribute("data-v565") !== nextHtml) {
      lbBar.setAttribute("data-v565", nextHtml);
      lbBar.innerHTML = nextHtml;
    }

    /* 3. 5-Emoji Hover/Hold Reaction Tray + Custom Emoji State on Like Button */
    const likeBtn = foot.querySelector(`[data-act-like="${CSS.escape(postId)}"]`);
    if (likeBtn && !likeBtn.parentElement.classList.contains("vs-sbtn-rx-wrap")) {
      const wrap = document.createElement("span");
      wrap.className = "vs-sbtn-rx-wrap";
      likeBtn.parentNode.insertBefore(wrap, likeBtn);
      wrap.appendChild(likeBtn);

      const tray = document.createElement("div");
      tray.className = "vs-v54-rx-tray";
      tray.innerHTML = Object.keys(REACTIONS).map(rk =>
        `<button type="button" class="vs-v54-rx-opt" data-v565-rx="${rk}" title="${esc(hi ? REACTIONS[rk].hi : REACTIONS[rk].en)}">${REACTIONS[rk].icon}</button>`
      ).join("");
      wrap.appendChild(tray);

      let pressTmr = null;
      likeBtn.addEventListener("touchstart", () => { pressTmr = setTimeout(() => tray.classList.add("open"), 420); }, { passive: true });
      likeBtn.addEventListener("touchend", () => clearTimeout(pressTmr), { passive: true });
      tray.querySelectorAll("[data-v565-rx]").forEach(rb => rb.addEventListener("click", ev => {
        ev.stopPropagation(); ev.preventDefault();
        tray.classList.remove("open");
        recordReaction(postId, rb.getAttribute("data-v565-rx"), false, true);
      }));
    }

    if (likeBtn) {
      const myRec = likesMap[postId]?.[myAct.key];
      const cntSp = likeBtn.querySelector("span");
      if (cntSp) cntSp.textContent = totalL > 0 ? String(totalL) : "";
      likeBtn.classList.toggle("liked", Boolean(myRec || (eng.liked && eng.liked[postId])));
      if (myRec && myRec.reaction !== "heart") {
        let customIc = likeBtn.querySelector(".v54-custom-rx");
        const svg = likeBtn.querySelector("svg");
        if (svg) svg.style.display = "none";
        if (!customIc) {
          customIc = document.createElement("i");
          customIc.className = "v54-custom-rx";
          customIc.style.fontStyle = "normal";
          likeBtn.insertBefore(customIc, likeBtn.firstChild);
        }
        customIc.textContent = REACTIONS[myRec.reaction].icon;
      } else {
        likeBtn.querySelector(".v54-custom-rx")?.remove();
        const svg = likeBtn.querySelector("svg");
        if (svg) svg.style.display = "";
      }
    }

    /* 4. 1-Tap Bookmark (🔖) Button on Action Bar */
    const sbRight = foot.querySelector(".vs-sb-right");
    if (sbRight) {
      const isSaved = Boolean(eng.pinned && eng.pinned[postId]);
      let bmBtn = sbRight.querySelector(".v54-bmark-btn");
      if (!bmBtn) {
        bmBtn = document.createElement("button");
        bmBtn.type = "button";
        bmBtn.className = "vs-sbtn v54-bmark-btn";
        bmBtn.title = hi ? "सेव करें" : "Save Post";
        bmBtn.addEventListener("click", e => {
          e.stopPropagation();
          card.querySelector(`[data-act-pin="${CSS.escape(postId)}"]`)?.click();
        });
        sbRight.insertBefore(bmBtn, sbRight.firstChild);
      }
      bmBtn.classList.toggle("v54-saved", isSaved);
      bmBtn.textContent = isSaved ? "🔖" : "🏷️";
    }
  }

  function decorateReelsLikersInPlace() {
    const stage = document.getElementById("vadSambadStage");
    if (!stage || !stage.classList.contains("reels-mode") || !window.fpVadSambad) return;
    const hi = isHi();
    const posts = window.fpVadSambad.getPosts ? window.fpVadSambad.getPosts() : [];
    const byId = {};
    posts.forEach(p => { if (p && p.id) byId[p.id] = p; });

    stage.querySelectorAll(".vr-slide[data-rpost-id]").forEach(slide => {
      const pid = slide.getAttribute("data-rpost-id");
      const p = byId[pid];
      const botInfo = slide.querySelector(".vr-bot-info");
      if (!p || !botInfo) return;
      const likers = getLikersList(pid);
      const viewers = getViewersList(pid, p);
      const totalL = Math.max(Number(p.likes || 0), likers.length);
      const totalV = Math.max(Number(p.impressions || 1), viewers.length);
      let pill = botInfo.querySelector(".vr-v54-reel-likers");
      if (totalL > 0 || totalV > 1) {
        if (!pill) {
          pill = document.createElement("div");
          pill.className = "vr-v54-reel-likers";
          pill.addEventListener("click", e => { e.stopPropagation(); openInsightsModal(pid, totalL > 0 ? "likes" : "views"); });
          botInfo.insertBefore(pill, botInfo.querySelector(".vr-caption") || botInfo.firstChild);
        }
        const avs = (likers.length ? likers : viewers.filter(v => !v.isGuest)).slice(0, 3).map(u => `<img src="${esc(u.avatar || "./icon-192.png")}" alt="">`).join("");
        const txt = likers.length
          ? `❤️ ${likers[0].handle ? "@" + likers[0].handle : likers[0].name}${totalL > 1 ? ` +${totalL - 1}` : ""} • 👁️ ${totalV}`
          : (hi ? `❤️ ${totalL} • 👁️ ${totalV} व्यूअर्स` : `❤️ ${totalL} • 👁️ ${totalV} views`);
        const html = `${avs}<span>${esc(txt)}</span>`;
        if (pill.innerHTML !== html) pill.innerHTML = html;
      }
    });
  }

  function enhanceSpaciousTopComposerAndSingleFilterRow() {
    const stage = document.getElementById("vadSambadStage");
    if (!stage || !window.fpVadSambad) return;
    const hi = isHi();

    /* 1. Compact 📷 Photo & ❓ Ask Icons Inside Single-Line Composer */
    const slimComp = stage.querySelector(".vs-top-stream-bar .vs-slim-comp");
    if (slimComp && !slimComp.querySelector(".v565-comp-icbtn")) {
      const camBtn = document.createElement("button");
      camBtn.type = "button";
      camBtn.className = "v565-comp-icbtn";
      camBtn.title = hi ? "फ़सल फ़ोटो / रील" : "Add Photo / Reel";
      camBtn.textContent = "📷";
      camBtn.addEventListener("click", e => {
        e.stopPropagation();
        window.fpVadSambad.openComposer("text");
        setTimeout(() => document.getElementById("vsPicInp")?.click(), 140);
      });

      const askBtn = document.createElement("button");
      askBtn.type = "button";
      askBtn.className = "v565-comp-icbtn";
      askBtn.title = hi ? "सवाल पूछें" : "Ask Field Question";
      askBtn.textContent = "❓";
      askBtn.addEventListener("click", e => {
        e.stopPropagation();
        window.fpVadSambad.openComposerWithPreset("text", { intent: "advice", topic: "pest" });
      });

      slimComp.appendChild(camBtn);
      slimComp.appendChild(askBtn);
    }

    /* 2. Consolidate Key Filters Into the Single Existing .vs-subfilter-strip Row */
    const strip = stage.querySelector(".vs-top-stream-bar .vs-subfilter-strip");
    if (!strip) return;

    if (!strip.querySelector("[data-v565-chip]")) {
      const curDist = (document.getElementById("dist")?.value || "Jaipur").split(",")[0].trim();

      const folChip = document.createElement("button");
      folChip.type = "button";
      folChip.className = "vs-sf-chip" + (quickFilterMode === "following" ? " on" : "");
      folChip.setAttribute("data-v565-chip", "following");
      folChip.textContent = hi ? "🤝 जुड़े साथी" : "🤝 Following";

      const distChip = document.createElement("button");
      distChip.type = "button";
      distChip.className = "vs-sf-chip" + (quickFilterMode === "nearby" ? " on" : "");
      distChip.setAttribute("data-v565-chip", "nearby");
      distChip.textContent = `📍 ${curDist}`;

      const sortChip = document.createElement("button");
      sortChip.type = "button";
      sortChip.className = "vs-sf-chip" + (sortModeV565 === "top" ? " on" : "");
      sortChip.setAttribute("data-v565-sort", "1");
      sortChip.textContent = sortModeV565 === "top" ? (hi ? "🔥 टॉप" : "🔥 Top") : (hi ? "🕒 ताज़ा" : "🕒 Latest");

      const allChip = strip.querySelector('[data-vs-sf="all"]');
      if (allChip && allChip.nextSibling) {
        strip.insertBefore(folChip, allChip.nextSibling);
        strip.insertBefore(distChip, folChip.nextSibling);
      } else {
        strip.appendChild(folChip);
        strip.appendChild(distChip);
      }
      strip.appendChild(sortChip);

      strip.querySelectorAll("[data-vs-sf], [data-v42-fmode]").forEach(c => {
        c.addEventListener("click", () => { quickFilterMode = "all"; activeHashtag = ""; applySingleRowFilters(); });
      });
      [folChip, distChip].forEach(c => c.addEventListener("click", () => {
        const m = c.getAttribute("data-v565-chip");
        quickFilterMode = (quickFilterMode === m) ? "all" : m;
        strip.querySelectorAll("[data-v565-chip]").forEach(x => x.classList.toggle("on", x.getAttribute("data-v565-chip") === quickFilterMode));
        strip.querySelector('[data-vs-sf="all"]')?.classList.toggle("on", quickFilterMode === "all" && !activeHashtag);
        applySingleRowFilters();
      }));
      sortChip.addEventListener("click", () => {
        sortModeV565 = (sortModeV565 === "latest") ? "top" : "latest";
        sortChip.classList.toggle("on", sortModeV565 === "top");
        sortChip.textContent = sortModeV565 === "top" ? (hi ? "🔥 टॉप" : "🔥 Top") : (hi ? "🕒 ताज़ा" : "🕒 Latest");
        applySingleRowFilters();
      });
    }

    /* Show removable #Hashtag chip right inside the same single filter row when active */
    let tagPill = strip.querySelector(".v565-tag-pill");
    if (activeHashtag) {
      if (!tagPill) {
        tagPill = document.createElement("button");
        tagPill.type = "button";
        tagPill.className = "vs-sf-chip v565-tag-pill";
        tagPill.addEventListener("click", () => { activeHashtag = ""; refreshVisibleCardsInPlace(); });
        strip.insertBefore(tagPill, strip.firstChild);
      }
      tagPill.textContent = `${activeHashtag} ✕`;
    } else if (tagPill) {
      tagPill.remove();
    }
  }

  function applySingleRowFilters() {
    const feedCol = document.querySelector("#vadSambadStage .vs-feed-col");
    if (!feedCol || !window.fpVadSambad || window.fpVadSambad.getActiveFilter?.() !== "all") return;
    const posts = window.fpVadSambad.getPosts ? window.fpVadSambad.getPosts() : [];
    const byId = {};
    posts.forEach(p => { if (p && p.id) byId[p.id] = p; });
    const myDist = (document.getElementById("dist")?.value || "Jaipur").toLowerCase();

    const cards = Array.from(feedCol.querySelectorAll(".vs-card[data-post-id]"));
    cards.forEach(card => {
      const p = byId[card.getAttribute("data-post-id")];
      if (!p) return;
      const pH = cleanH(p.username, p.authorName, p.uid);
      const txt = String(typeof p.text === "object" ? `${p.text.en || ""} ${p.text.hi || ""}` : (p.text || ""));
      let show = true;
      if (activeHashtag && !txt.toLowerCase().includes(activeHashtag.toLowerCase())) show = false;
      if (show && quickFilterMode === "following" && !(window._fpIsFollowedConn && window._fpIsFollowedConn(p.uid || pH))) show = false;
      if (show && quickFilterMode === "nearby" && !String(p.location || "").toLowerCase().includes(myDist)) show = false;

      if (show) {
        if (card.getAttribute("data-v565-hide") === "1") { card.style.display = ""; card.removeAttribute("data-v565-hide"); }
      } else {
        card.style.display = "none";
        card.setAttribute("data-v565-hide", "1");
      }
    });

    if (sortModeV565 === "top" && cards.length > 1) {
      cards.slice().sort((a, b) => {
        const pa = byId[a.getAttribute("data-post-id")] || {};
        const pb = byId[b.getAttribute("data-post-id")] || {};
        return ((Number(pb.likes || 0) * 3) + ((pb.comments || []).length * 4) + Number(pb.impressions || 0) * 0.2)
             - ((Number(pa.likes || 0) * 3) + ((pa.comments || []).length * 4) + Number(pa.impressions || 0) * 0.2);
      }).forEach(c => feedCol.appendChild(c));
    }
  }

  function attachLiveViewportViewObserver() {
    if (!("IntersectionObserver" in window)) return;
    if (viewObserver) viewObserver.disconnect();
    viewObserver = new IntersectionObserver(entries => {
      entries.forEach(ent => {
        if (!ent.isIntersecting || ent.intersectionRatio < 0.45) return;
        const pid = ent.target.getAttribute("data-post-id") || ent.target.getAttribute("data-rpost-id");
        if (!pid || sessionViewedMap[pid] === getActorIdentity().key) return;
        setTimeout(() => { if (document.visibilityState === "visible") recordView(pid); }, 450);
      });
    }, { threshold: [0.45] });

    document.querySelectorAll("#vadSambadStage .vs-card[data-post-id], #vadSambadStage .vr-slide[data-rpost-id]").forEach(el => {
      viewObserver.observe(el);
    });
  }

  function refreshVisibleCardsInPlace() {
    if (syncingDomV565) return;
    syncingDomV565 = true;
    try {
      document.querySelectorAll("#vadSambadStage .vs-card[data-post-id]").forEach(card => {
        updateCardDomInPlace(card.getAttribute("data-post-id"));
      });
      decorateReelsLikersInPlace();
      attachLiveViewportViewObserver();
    } finally {
      Promise.resolve().then(() => { syncingDomV565 = false; });
    }
  }

  function attachRealtimeWsV565() {
    const ws = window._fpPrimaryRealtimeWs;
    if (!ws || (ws.readyState !== 0 && ws.readyState !== 1)) return;
    if (v56Ws === ws && ws._v565Attached) return;
    v56Ws = ws;
    ws._v565Attached = true;

    ws.addEventListener("message", ev => {
      let pkt = null;
      try { pkt = JSON.parse(ev.data); } catch (e) {}
      if (!pkt) return;
      if (pkt.topic === "realtime:fp_community_social_v50" && pkt.event === "broadcast" && pkt.payload) {
        const bEv = pkt.payload.event, d = pkt.payload.payload;
        if (bEv === "post_view_v56" && d?.postId && d?.key) {
          if (!viewsMap[d.postId]) viewsMap[d.postId] = {};
          viewsMap[d.postId][d.key] = Object.assign({}, d, { ts: Date.now() });
          saveCaches();
          updateCardDomInPlace(d.postId);
          if (modalPostId === d.postId) renderInsightsModalBody();
        } else if (bEv === "post_like_v54" && d?.postId) {
          const k = String(d.key || d.handle || "").toLowerCase();
          if (!k) return;
          if (d.op === "unlike") {
            if (likesMap[d.postId]) delete likesMap[d.postId][k];
          } else {
            if (!likesMap[d.postId]) likesMap[d.postId] = {};
            likesMap[d.postId][k] = Object.assign({ key: k }, d, { ts: Date.now() });
            notifyMyPostLikedLive(likesMap[d.postId][k]);
          }
          saveCaches();
          updateCardDomInPlace(d.postId);
          if (modalPostId === d.postId) renderInsightsModalBody();
        }
      }
      if (pkt.event === "postgres_changes" && pkt.topic === "realtime:fp_community_social_v50") {
        pullCloudLikesAndViews();
      }
    });
  }

  function migrateMyLocalLikesV565() {
    const actor = getActorIdentity();
    let eng = {};
    try { eng = JSON.parse(localStorage.getItem(ENGAGE_KEY) || "{}") || {}; } catch (e) {}
    Object.keys(eng.liked || {}).forEach(pid => {
      if (eng.liked[pid] && (!likesMap[pid] || !likesMap[pid][actor.key])) {
        recordReaction(pid, "heart", false, false);
      }
    });
  }

  function bootV565() {
    installFollowFetchFilterGuard();
    injectV565Styles();
    migrateMyLocalLikesV565();
    attachRealtimeWsV565();
    pullCloudLikesAndViews();
    refreshVisibleCardsInPlace();

    /* Non-intrusive "New posts" floating pill when background sync finds new posts mid-scroll */
    let newPill = document.getElementById("v565NewPostsPill");
    if (!newPill) {
      newPill = document.createElement("button");
      newPill.type = "button";
      newPill.id = "v565NewPostsPill";
      newPill.className = "v565-newposts-pill";
      newPill.addEventListener("click", () => {
        newPill.classList.remove("show");
        const st = document.getElementById("vadSambadStage");
        if (st) st.scrollTo({ top: 0, behavior: "smooth" });
        setTimeout(() => window.fpVadSambad?.refresh?.(), 220);
      });
      document.body.appendChild(newPill);
    }

    document.getElementById("vadSambadStage")?.addEventListener("scroll", e => {
      if (e.target.scrollTop < 45) newPill?.classList.remove("show");
    }, { passive: true });

    window.addEventListener("fp-quiet-feed-merged", ev => {
      refreshVisibleCardsInPlace();
      const cnt = Number(ev?.detail?.newArrivals || 0);
      if (cnt > 0 && newPill) {
        newPill.textContent = isHi() ? `↑ ${cnt} नई पोस्ट देखें` : `↑ ${cnt} new ${cnt === 1 ? "post" : "posts"}`;
        newPill.classList.add("show");
      }
    });

    window.addEventListener("fp-local-like-toggled", ev => {
      const d = ev && ev.detail;
      if (!d || !d.postId) return;
      recordReaction(d.postId, d.reaction || "heart", !d.liked, false);
    });

    window.addEventListener("fp-remote-likes-synced", ev => { if (ev?.detail) mergeRemoteSheetsLikes(ev.detail); });
    window.addEventListener("fp-remote-views-synced", ev => { if (ev?.detail) mergeRemoteSheetsViews(ev.detail); });
    window.addEventListener("fp-primary-ws-open", () => setTimeout(() => { attachRealtimeWsV565(); pullCloudLikesAndViews(); }, 80));

    document.addEventListener("click", e => {
      if (!e.target.closest(".vs-sbtn-rx-wrap")) {
        document.querySelectorAll(".vs-v54-rx-tray.open").forEach(t => t.classList.remove("open"));
      }

      /* Open Views Tab directly */
      const vBtn = e.target.closest("[data-v56-open-views]");
      if (vBtn) {
        e.stopImmediatePropagation(); e.preventDefault();
        openInsightsModal(vBtn.getAttribute("data-v56-open-views"), "views");
        return;
      }

      /* Open Likes Tab directly */
      const lBtn = e.target.closest("[data-v56-open-likes], .vs-v54-likedby-bar");
      if (lBtn) {
        const pid = lBtn.getAttribute("data-v56-open-likes") || lBtn.closest("[data-post-id]")?.getAttribute("data-post-id");
        if (pid) { e.stopImmediatePropagation(); e.preventDefault(); openInsightsModal(pid, "likes"); return; }
      }

      /* Clickable #Hashtag filter -> delegate to unified fpVadSambad state */
      const hashEl = e.target.closest("#vadSambadStage .vs-hash");
      if (hashEl) {
        e.stopPropagation();
        const tag = (hashEl.textContent || "").trim();
        if (tag.startsWith("#") && window.fpVadSambad?.filterByHashtag) {
          window.fpVadSambad.filterByHashtag(tag);
        }
        return;
      }

      /* Record immediate view on photo zoom, read-more, or reply modal open */
      const inter = e.target.closest("[data-zoom-img], [data-expand-txt], [data-open-engage]");
      if (inter) {
        const pid = inter.closest("[data-post-id]")?.getAttribute("data-post-id");
        if (pid) recordView(pid);
      }

      /* Add Likes & Viewers button inside #vsEngageSheet discussion modal */
      const engBtn = e.target.closest("[data-open-engage]");
      if (engBtn) {
        const pid = engBtn.getAttribute("data-open-engage");
        if (pid) {
          setTimeout(() => {
            const emoGrid = document.querySelector("#vsEngageSheet .vs-pop-emo-grid");
            if (emoGrid && !document.getElementById("v565PopInsightsBtn")) {
              const bar = document.createElement("button");
              bar.type = "button";
              bar.id = "v565PopInsightsBtn";
              bar.style.cssText = "width:100%;padding:7px 12px;border:none;border-bottom:1px solid #e2e8f0;background:#f0fdf4;color:#065f46;font-size:.74rem;font-weight:850;cursor:pointer;text-align:left";
              bar.textContent = isHi()
                ? "📊 देखें किस-किस ने यह पोस्ट देखी व पसंद की →"
                : "📊 View everyone who liked & viewed this post →";
              bar.addEventListener("click", () => {
                window.fpVadSambad?.closeEngageBox?.();
                openInsightsModal(pid, "likes");
              });
              emoGrid.insertAdjacentElement("afterend", bar);
            }
          }, 75);
        }
      }

      /* Re-upgrade guest views/likes once user saves an @username */
      if (e.target.closest("#vsSaveIdBtn")) {
        setTimeout(() => { sessionViewedMap = {}; migrateMyLocalLikesV565(); refreshVisibleCardsInPlace(); }, 700);
      }
    }, true);

    /* Observe ONLY top-level stage swaps (childList without subtree) — zero micro-mutation jitter! */
    const stage = document.getElementById("vadSambadStage");
    if (stage && typeof MutationObserver !== "undefined") {
      let raf = 0;
      new MutationObserver(() => {
        if (syncingDomV565 || raf) return;
        raf = requestAnimationFrame(() => { raf = 0; refreshVisibleCardsInPlace(); });
      }).observe(stage, { childList: true });
    }

    setInterval(() => {
      if (document.visibilityState === "visible" && navigator.onLine) {
        attachRealtimeWsV565();
        pullCloudLikesAndViews();
      }
    }, 30000);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => setTimeout(bootV565, 270));
  else setTimeout(bootV565, 270);
})();

/* =======================================================================
   FASAL PANNA v58.0 — REAL-TIME ASPECT-RATIO FRAMING STUDIO (PHOTOS & REELS),
   2-STEP PRE-PUBLISH LIVE CARD VERIFICATION & REAL-TIME WS POST BROADCAST
   ======================================================================= */
(function initFasalPannaV58RatioAndTwoStepPreviewStudio() {
  const RATIO_STORAGE_KEY = "fp_vs_media_ratios_v58";
  const LEGACY_RATIO_KEY  = "fp_vs_media_ratios_v37";

  const RATIO_SPECS = {
    original:  { id: "original",  cssRatio: "auto",    num: 0,      fit: "cover",   en: "Original",   hi: "मूल आकार",   spec: "Native Frame",       forImg: true,  forVid: false },
    reel916:   { id: "reel916",   cssRatio: "9 / 16",  num: 9 / 16, fit: "cover",   en: "9:16 Reel",  hi: "9:16 रील",    spec: "1080×1920 Vertical", forImg: true,  forVid: true  },
    portrait:  { id: "portrait",  cssRatio: "4 / 5",   num: 4 / 5,  fit: "cover",   en: "4:5 Feed",   hi: "4:5 फ़ीड",    spec: "1080×1350 Portrait", forImg: true,  forVid: true  },
    square:    { id: "square",    cssRatio: "1 / 1",   num: 1,      fit: "cover",   en: "1:1 Square", hi: "1:1 चौकोर",   spec: "1080×1080 Square",   forImg: true,  forVid: true  },
    landscape: { id: "landscape", cssRatio: "16 / 9",  num: 16 / 9, fit: "cover",   en: "16:9 Wide",  hi: "16:9 चौड़ा",  spec: "1600×900 Wide",      forImg: true,  forVid: true  },
    diagram:   { id: "diagram",   cssRatio: "auto",    num: 0,      fit: "contain", en: "Full Fit",   hi: "पूरा दिखाएं", spec: "Uncropped Full Fit", forImg: true,  forVid: true  }
  };

  const ROLE_LABELS = {
    farmer:  { en: "Farmer",        hi: "किसान" },
    expert:  { en: "Agronomist",    hi: "कृषि विशेषज्ञ" },
    student: { en: "Agri Student",  hi: "कृषि छात्र" },
    dealer:  { en: "Agri Supplier", hi: "कृषि विक्रेता" },
    user:    { en: "Member",        hi: "सदस्य" }
  };

  let savedRatiosMap   = {}; // postId -> { shape, focalX, focalY }
  let activeStep       = 1;  // 1 = Edit & Ratio (Check 1) | 2 = Final Live Preview (Check 2)
  let previewSurface   = "feed"; // "feed" | "reel"
  let activeShape      = "portrait";
  let focalX           = 50;
  let focalY           = 50;
  let naturalMeta      = { w: 0, h: 0, dur: 0, kind: "none" };
  let rawPickedImgFile = null;
  let confirmedStep2   = false;
  let activeEditPostId = "";
  let v58Syncing       = false;
  let v58WsAttached    = null;
  let v58WsRef         = 18000;

  try {
    const oldMap = JSON.parse(localStorage.getItem(LEGACY_RATIO_KEY) || "{}") || {};
    const curMap = JSON.parse(localStorage.getItem(RATIO_STORAGE_KEY) || "{}") || {};
    Object.keys(oldMap).forEach(pid => {
      if (!curMap[pid] && typeof oldMap[pid] === "string") {
        curMap[pid] = { shape: oldMap[pid], focalX: 50, focalY: 50 };
      }
    });
    savedRatiosMap = curMap;
  } catch (e) { savedRatiosMap = {}; }

  function persistRatiosMap() {
    try {
      localStorage.setItem(RATIO_STORAGE_KEY, JSON.stringify(savedRatiosMap));
      const flat = {};
      Object.keys(savedRatiosMap).forEach(k => { if (savedRatiosMap[k]?.shape) flat[k] = savedRatiosMap[k].shape; });
      localStorage.setItem(LEGACY_RATIO_KEY, JSON.stringify(flat));
    } catch (e) {}
  }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function isHi() {
    if (window.fpIndicLang && typeof window.fpIndicLang.getMeta === "function") {
      return window.fpIndicLang.getMeta().base === "hi";
    }
    return (typeof lang !== "undefined" && lang === "hi");
  }

  function fmtDur(sec) {
    const s = Math.max(1, Math.round(Number(sec || 0)));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  }

  function formatCaptionHtml(raw) {
    return esc(raw)
      .replace(/\n/g, "<br>")
      .replace(/@([a-z0-9._]{3,20})/gi, '<span class="vs-handle-tag">@$1</span>')
      .replace(/(#[A-Za-z0-9_\u0900-\u097F]+)/g, '<span class="vs-hash">$1</span>');
  }

  /* Expose ratio getter & recorder to fp-community.js publishPostFromModal */
  window.fpGetChosenPostRatioMeta = function() {
    return { shape: activeShape, focalX: focalX, focalY: focalY };
  };
  window.fpRecordChosenPostRatio = function(postId) {
    if (postId && !String(postId).startsWith("vs_seed_")) {
      savedRatiosMap[postId] = { shape: activeShape, focalX: focalX, focalY: focalY };
      persistRatiosMap();
    }
    setTimeout(applySavedRatiosToFeedCards, 30);
  };

  /* ---------------- 1. Real-Time WebSocket Post & Ratio Broadcast Across Connected Devices ---------------- */
  function attachLivePostWsV58() {
    const ws = window._fpPrimaryRealtimeWs;
    if (!ws || (ws.readyState !== 0 && ws.readyState !== 1) || v58WsAttached === ws) return;
    v58WsAttached = ws;

    ws.addEventListener("message", ev => {
      let pkt = null;
      try { pkt = JSON.parse(ev.data); } catch (e) {}
      if (!pkt || pkt.topic !== "realtime:fp_community_social_v50" || pkt.event !== "broadcast") return;
      if (pkt.payload?.event === "post_live_v58" && pkt.payload?.payload?.post) {
        const d = pkt.payload.payload;
        const p = d.post;
        if (p.mediaShape) {
          savedRatiosMap[p.id] = { shape: p.mediaShape, focalX: p.focalX ?? 50, focalY: p.focalY ?? 50 };
          persistRatiosMap();
        }
        window.fpVadSambad?.ingestLivePostWs?.(d.op || "create", p);
        setTimeout(applySavedRatiosToFeedCards, 50);
      }
    });
  }

  function broadcastPublishedPostLive(op, postObj) {
    const ws = window._fpPrimaryRealtimeWs;
    if (!ws || ws.readyState !== 1 || !postObj || !postObj.id) return;
    const mUrl = String(postObj.mediaUrl || "");
    /* Only broadcast safe remote URLs or compact inline thumbnails over WebSocket */
    if (mUrl.startsWith("blob:") || mUrl.length > 24000) return;
    try {
      const slim = Object.assign({}, postObj, {
        authorAvatar: (postObj.authorAvatar && postObj.authorAvatar.length < 16000) ? postObj.authorAvatar : ""
      });
      ws.send(JSON.stringify({
        topic: "realtime:fp_community_social_v50",
        event: "broadcast",
        payload: { type: "broadcast", event: "post_live_v58", payload: { op: op, post: slim } },
        ref: String(++v58WsRef)
      }));
    } catch (e) {}
  }

  /* ---------------- 2. Bake Chosen Aspect Ratio & Focal Crop Into New Photo Uploads ---------------- */
  function cropImageSourceToFile(srcOrBlob, shapeId, fxPct, fyPct) {
    return new Promise(resolve => {
      const spec = RATIO_SPECS[shapeId];
      if (!spec || !spec.num || spec.fit === "contain") { resolve(null); return; }

      const im = new Image();
      im.crossOrigin = "anonymous";
      let objUrl = "";
      im.onload = () => {
        try {
          const sw = im.naturalWidth, sh = im.naturalHeight;
          if (!sw || !sh) { if (objUrl) URL.revokeObjectURL(objUrl); resolve(null); return; }
          const srcRatio = sw / sh;
          const tgtRatio = spec.num;
          let cw = sw, ch = sh;
          if (srcRatio > tgtRatio) { cw = Math.round(sh * tgtRatio); ch = sh; }
          else { cw = sw; ch = Math.round(sw / tgtRatio); }

          const maxX = Math.max(0, sw - cw);
          const maxY = Math.max(0, sh - ch);
          const sx = Math.round((Math.max(0, Math.min(100, fxPct)) / 100) * maxX);
          const sy = Math.round((Math.max(0, Math.min(100, fyPct)) / 100) * maxY);

          const scale = Math.min(1, 1600 / Math.max(cw, ch));
          const dw = Math.max(1, Math.round(cw * scale));
          const dh = Math.max(1, Math.round(ch * scale));

          const cv = document.createElement("canvas");
          cv.width = dw; cv.height = dh;
          cv.getContext("2d").drawImage(im, sx, sy, cw, ch, 0, 0, dw, dh);
          cv.toBlob(blob => {
            if (objUrl) URL.revokeObjectURL(objUrl);
            if (!blob) { resolve(null); return; }
            const croppedFile = new File([blob], `fp_${shapeId}_${Date.now()}.jpg`, { type: "image/jpeg" });
            resolve({ file: croppedFile });
          }, "image/jpeg", 0.91);
        } catch (err) {
          if (objUrl) URL.revokeObjectURL(objUrl);
          resolve(null);
        }
      };
      im.onerror = () => { if (objUrl) URL.revokeObjectURL(objUrl); resolve(null); };
      if (srcOrBlob instanceof Blob) {
        objUrl = URL.createObjectURL(srcOrBlob);
        im.src = objUrl;
      } else {
        im.src = String(srcOrBlob || "");
      }
    });
  }

  /* ---------------- 3. View 1 (Step 1) — Real-Time Ratio & Focal-Crop Studio Inside #vsMediaPrevBox ---------------- */
  function getAttachedMediaElement() {
    const box = document.getElementById("vsMediaPrevBox");
    if (!box || box.style.display === "none") return null;
    return box.querySelector("video, iframe, img");
  }

  function detectDefaultShapeFromMedia(el) {
    if (!el) return "portrait";
    if (el.tagName === "VIDEO" || el.tagName === "IFRAME") {
      const vw = el.videoWidth || 0, vh = el.videoHeight || 0;
      if (vw && vh && vw > vh * 1.15) return "landscape";
      return "reel916";
    }
    const iw = el.naturalWidth || 0, ih = el.naturalHeight || 0;
    if (!iw || !ih) return "portrait";
    const r = iw / ih;
    if (r > 1.85) return "diagram";
    if (r > 1.18) return "landscape";
    if (r >= 0.92) return "square";
    return "portrait";
  }

  function applyLiveFramingToView1() {
    const box = document.getElementById("vsMediaPrevBox");
    const mediaEl = getAttachedMediaElement();
    if (!box || !mediaEl) return;
    const hi = isHi();
    const isVid = (mediaEl.tagName === "VIDEO" || mediaEl.tagName === "IFRAME");

    if (isVid && activeShape === "original") activeShape = "reel916";

    if (!box.querySelector(".v58-frame-stage")) {
      const clrBtn  = document.getElementById("vsClrMediaBtn");
      const muteBtn = document.getElementById("vsCompVidMuteBtn");

      const stageOuter = document.createElement("div");
      stageOuter.className = "v58-stage-outer";
      const frameStage = document.createElement("div");
      frameStage.className = "v58-frame-stage";
      stageOuter.appendChild(frameStage);

      const ratioStrip = document.createElement("div");
      ratioStrip.className = "v58-ratio-strip";

      const focusBar = document.createElement("div");
      focusBar.className = "v58-focus-bar";

      const topRow = box.firstElementChild;
      if (topRow) {
        topRow.className = "v58-mhead";
        if (!topRow.querySelector(".v58-mspec")) {
          const sp = document.createElement("span");
          sp.className = "v58-mspec";
          topRow.insertBefore(sp, clrBtn || null);
        }
      }

      const oldParent = mediaEl.parentElement;
      frameStage.appendChild(mediaEl);
      if (muteBtn) frameStage.appendChild(muteBtn);
      if (oldParent && oldParent !== box && oldParent.children.length === 0) oldParent.remove();

      box.appendChild(ratioStrip);
      box.appendChild(stageOuter);
      box.appendChild(focusBar);

      /* Interactive Pointer Drag-to-Pan Crop Focus Directly on Media */
      let dragging = false, sx = 0, sy = 0, startFx = 50, startFy = 50;
      frameStage.addEventListener("pointerdown", ev => {
        const curSpec = RATIO_SPECS[activeShape] || RATIO_SPECS.portrait;
        if (ev.target.closest("button") || curSpec.fit === "contain" || !curSpec.num) return;
        dragging = true; sx = ev.clientX; sy = ev.clientY; startFx = focalX; startFy = focalY;
        try { frameStage.setPointerCapture(ev.pointerId); } catch (e) {}
      });
      frameStage.addEventListener("pointermove", ev => {
        if (!dragging) return;
        const rect = frameStage.getBoundingClientRect();
        const dx = ((ev.clientX - sx) / Math.max(80, rect.width)) * -85;
        const dy = ((ev.clientY - sy) / Math.max(80, rect.height)) * -85;
        focalX = Math.round(Math.max(0, Math.min(100, startFx + dx)));
        focalY = Math.round(Math.max(0, Math.min(100, startFy + dy)));
        mediaEl.style.objectPosition = `${focalX}% ${focalY}%`;
      });
      const stopDrag = () => { dragging = false; };
      frameStage.addEventListener("pointerup", stopDrag);
      frameStage.addEventListener("pointercancel", stopDrag);

      if (mediaEl.tagName === "IMG" && !mediaEl._v58MetaHook) {
        mediaEl._v58MetaHook = true;
        const readImg = () => {
          naturalMeta = { w: mediaEl.naturalWidth || 1080, h: mediaEl.naturalHeight || 1350, dur: 0, kind: "image" };
          updateView1ControlsText(box, mediaEl, isVid, hi);
        };
        if (mediaEl.complete && mediaEl.naturalWidth) readImg();
        else mediaEl.addEventListener("load", readImg, { once: true });
      } else if (mediaEl.tagName === "VIDEO" && !mediaEl._v58MetaHook) {
        mediaEl._v58MetaHook = true;
        const readVid = () => {
          naturalMeta = { w: mediaEl.videoWidth || 1080, h: mediaEl.videoHeight || 1920, dur: mediaEl.duration || 0, kind: "video" };
          updateView1ControlsText(box, mediaEl, isVid, hi);
        };
        if (mediaEl.readyState >= 1) readVid();
        else mediaEl.addEventListener("loadedmetadata", readVid, { once: true });
      }
    }

    updateView1ControlsText(box, mediaEl, isVid, hi);
  }

  function updateView1ControlsText(box, mediaEl, isVid, hi) {
    const spec = RATIO_SPECS[activeShape] || RATIO_SPECS.portrait;
    const frameStage = box.querySelector(".v58-frame-stage");
    const ratioStrip = box.querySelector(".v58-ratio-strip");
    const focusBar   = box.querySelector(".v58-focus-bar");
    const specBadge  = box.querySelector(".v58-mspec");

    if (frameStage) frameStage.setAttribute("data-shape", activeShape);
    mediaEl.style.objectFit = spec.fit;
    mediaEl.style.objectPosition = `${focalX}% ${focalY}%`;

    if (specBadge) {
      const dims = (naturalMeta.w && naturalMeta.h) ? `${naturalMeta.w}×${naturalMeta.h}px` : spec.spec;
      const durTxt = (isVid && naturalMeta.dur > 0) ? ` • ${fmtDur(naturalMeta.dur)}` : "";
      specBadge.textContent = `${hi ? spec.hi : spec.en} • ${dims}${durTxt}`;
    }

    const rSig = `${isVid}|${hi}|${activeShape}`;
    if (ratioStrip && ratioStrip.getAttribute("data-sig") !== rSig) {
      ratioStrip.setAttribute("data-sig", rSig);
      const opts = Object.values(RATIO_SPECS).filter(o => isVid ? o.forVid : o.forImg);
      ratioStrip.innerHTML = opts.map(o =>
        `<button type="button" class="v58-rpill ${o.id === activeShape ? "on" : ""}" data-v58-pick="${o.id}">📐 ${esc(hi ? o.hi : o.en)}</button>`
      ).join("");
      ratioStrip.querySelectorAll("[data-v58-pick]").forEach(btn => {
        btn.addEventListener("click", e => {
          e.stopPropagation();
          activeShape = btn.getAttribute("data-v58-pick") || "portrait";
          applyLiveFramingToView1();
          if (activeStep === 2) renderStep2LivePreview();
        });
      });
    }

    const canCrop = spec.num > 0 && spec.fit === "cover" && mediaEl.tagName !== "IFRAME";
    const fBucket = focalY <= 28 ? "top" : (focalY >= 72 ? "bot" : "mid");
    const fSig = `${canCrop}|${hi}|${fBucket}`;
    if (focusBar && focusBar.getAttribute("data-sig") !== fSig) {
      focusBar.setAttribute("data-sig", fSig);
      focusBar.innerHTML = canCrop ? `
        <div class="v58-focus-grp">
          <span class="v58-drag-hint">${hi ? "फोकस:" : "Crop Focus:"}</span>
          <button type="button" class="v58-fpill ${fBucket === "top" ? "on" : ""}" data-v58-fy="18">⬆️ ${hi ? "ऊपर" : "Top"}</button>
          <button type="button" class="v58-fpill ${fBucket === "mid" ? "on" : ""}" data-v58-fy="50">🎯 ${hi ? "बीच में" : "Center"}</button>
          <button type="button" class="v58-fpill ${fBucket === "bot" ? "on" : ""}" data-v58-fy="82">⬇️ ${hi ? "नीचे" : "Bottom"}</button>
        </div>
        <span class="v58-drag-hint">✋ ${hi ? "खिसकाकर सेट करें" : "Drag media to frame"}</span>
      ` : `<span class="v58-drag-hint">✓ ${hi ? "पूरा फ्रेम बिना कटे दिखेगा" : "Full uncropped frame active"}</span>`;

      focusBar.querySelectorAll("[data-v58-fy]").forEach(b => {
        b.addEventListener("click", e => {
          e.stopPropagation();
          focalY = Number(b.getAttribute("data-v58-fy") || 50);
          focalX = 50;
          applyLiveFramingToView1();
        });
      });
    }
  }

  /* ---------------- 4. View 2 (Step 2) — Live Community Feed Card & 9:16 Reel Verification ---------------- */
  function setComposerStep(stepNum) {
    const sheetModal = document.getElementById("vsComposeSheet");
    if (!sheetModal) return;
    const hi = isHi();

    if (stepNum === 2) {
      const txt = (document.getElementById("vsCompText")?.value || "").trim();
      const mediaEl = getAttachedMediaElement();
      const linkVal = (document.getElementById("vsVidLinkInp")?.value || "").trim();
      const pollOn  = document.getElementById("vsPollBuilderBox")?.style.display !== "none";
      const songOn  = Boolean(document.getElementById("vsMusicPrevBox")?.innerHTML.trim());
      if (!txt && !mediaEl && !linkVal && !pollOn && !songOn) {
        if (typeof showToast === "function") {
          showToast(hi ? "प्रीव्यू देखने से पहले संदेश, फ़ोटो या रील जोड़ें" : "Write a caption or attach a Photo / Reel first");
        }
        return;
      }
      if (!((mediaEl && (mediaEl.tagName === "VIDEO" || mediaEl.tagName === "IFRAME")) || linkVal)) {
        previewSurface = "feed";
      }
    }

    activeStep = stepNum;
    sheetModal.classList.toggle("v58-step2-active", stepNum === 2);
    document.querySelectorAll("#v58TopStepper [data-v58-step]").forEach(b => {
      b.classList.toggle("on", Number(b.getAttribute("data-v58-step")) === stepNum);
    });

    if (stepNum === 2) renderStep2LivePreview();
    sheetModal.querySelector(".sheet")?.scrollTo({ top: 0, behavior: "smooth" });
  }

  function renderStep2LivePreview() {
    const pane = document.getElementById("v58Step2Pane");
    if (!pane) return;
    const hi = isHi();
    const prof = (window.fpVadSambad && window.fpVadSambad.getProfile) ? window.fpVadSambad.getProfile() : {};
    const myName = prof?.name || "Community Member";
    const myH = (window.fpVadSambad?.normalizeHandle)
      ? window.fpVadSambad.normalizeHandle(prof?.username, myName, prof?.uid)
      : (prof?.username || "member");
    const myAv = prof?.avatar || "./icon-192.png";
    const roleKey = String(prof?.role || "farmer").toLowerCase();
    const roleLbl = (ROLE_LABELS[roleKey] || ROLE_LABELS.farmer)[hi ? "hi" : "en"];
    const locShort = String(prof?.location || document.getElementById("dist")?.value || "Jaipur").split(",")[0].trim();

    const txt = (document.getElementById("vsCompText")?.value || "").trim();
    const cropSel = document.getElementById("vsCompCrop");
    const cropTxt = (cropSel && cropSel.value) ? (cropSel.options[cropSel.selectedIndex]?.textContent || "").replace(/\s*\([^)]*\)/g, "").trim() : "";
    const topicSel = document.getElementById("vsCompTopic");
    const topicTxt = topicSel ? (topicSel.options[topicSel.selectedIndex]?.textContent || "").trim() : "";
    const intentVal = document.getElementById("vsCompIntent")?.value || "hack";
    const isEditing = Boolean(activeEditPostId);

    const mediaEl = getAttachedMediaElement();
    const linkVal = (document.getElementById("vsVidLinkInp")?.value || "").trim();
    const isVid = Boolean((mediaEl && (mediaEl.tagName === "VIDEO" || mediaEl.tagName === "IFRAME")) || (!mediaEl && linkVal));
    const hasImg = Boolean(mediaEl && mediaEl.tagName === "IMG");
    const spec = RATIO_SPECS[activeShape] || RATIO_SPECS.portrait;

    const songTitle = document.querySelector("#vsMusicPrevBox strong, #vsMusicPrevBox .vs-song-only-title")?.textContent?.trim() || "";
    const pollOn = document.getElementById("vsPollBuilderBox")?.style.display !== "none";
    const pollQ = pollOn ? (document.getElementById("vsPollQInp")?.value || "").trim() : "";
    const pollOpts = pollOn
      ? ["vsPollOpt1", "vsPollOpt2", "vsPollOpt3", "vsPollOpt4"].map(id => (document.getElementById(id)?.value || "").trim()).filter(Boolean)
      : [];

    const ratioChoices = (hasImg || isVid)
      ? Object.values(RATIO_SPECS).filter(o => isVid ? o.forVid : o.forImg).map(o =>
          `<button type="button" class="v58-fpill ${o.id === activeShape ? "on" : ""}" data-v58-s2ratio="${o.id}">${esc(hi ? o.hi : o.en)}</button>`
        ).join("")
      : "";

    let mediaCardHtml = "";
    if (hasImg && mediaEl) {
      const boxStyle = spec.cssRatio !== "auto"
        ? `aspect-ratio:${spec.cssRatio};max-width:${activeShape === "reel916" ? "240px" : (activeShape === "portrait" ? "305px" : "100%")};margin:4px auto 10px;`
        : `margin:4px 12px 10px;`;
      const imgStyle = spec.cssRatio !== "auto"
        ? `width:100%;height:100%;object-fit:cover;object-position:${focalX}% ${focalY}%;display:block`
        : `width:100%;height:auto;max-height:330px;object-fit:${spec.fit};display:block`;
      mediaCardHtml = `<div style="border-radius:14px;overflow:hidden;background:#07111e;${boxStyle}"><img src="${esc(mediaEl.src)}" alt="" style="${imgStyle}"></div>`;
    } else if (isVid) {
      const vSrc = mediaEl ? (mediaEl.getAttribute("src") || "") : linkVal;
      const isIframe = (mediaEl && mediaEl.tagName === "IFRAME") || /youtube\.com|youtu\.be|drive\.google\.com/i.test(vSrc);
      const boxStyle = spec.cssRatio !== "auto"
        ? `aspect-ratio:${spec.cssRatio};max-width:${activeShape === "reel916" ? "235px" : (activeShape === "portrait" ? "300px" : "100%")};margin:4px auto 10px;`
        : `margin:4px 12px 10px;`;
      mediaCardHtml = `
        <div style="position:relative;border-radius:14px;overflow:hidden;background:#040b16;${boxStyle}">
          ${isIframe
            ? `<iframe src="${esc(vSrc)}" style="width:100%;height:100%;min-height:220px;border:none" allow="autoplay; encrypted-media"></iframe>`
            : `<video id="v58Step2Vid" src="${esc(vSrc)}" autoplay loop muted playsinline style="width:100%;height:100%;object-fit:${spec.fit};object-position:${focalX}% ${focalY}%;display:block"></video>
               <button type="button" id="v58Step2MuteBtn" style="position:absolute;right:8px;bottom:8px;background:rgba(0,0,0,.72);color:#fff;border:1px solid rgba(255,255,255,.3);border-radius:999px;padding:4px 10px;font-size:.67rem;font-weight:800;cursor:pointer">🔇 ${hi ? "आवाज़ सुनें" : "Check Sound"}</button>`}
          <span style="position:absolute;left:8px;top:8px;background:rgba(11,34,24,.82);color:#6ee7b7;border-radius:999px;padding:2px 8px;font-size:.63rem;font-weight:900">🎬 ${esc(hi ? spec.hi : spec.en)}</span>
        </div>`;
    }

    const reelFullPlayerHtml = isVid ? `
      <div class="v58-reel-sim">
        ${(mediaEl && mediaEl.tagName === "VIDEO")
          ? `<video id="v58Step2Vid" src="${esc(mediaEl.src)}" autoplay loop muted playsinline style="object-fit:${spec.fit};object-position:${focalX}% ${focalY}%"></video>`
          : `<iframe src="${esc(mediaEl ? mediaEl.src : linkVal)}" style="border:none"></iframe>`}
        <div class="v58-reel-sim-ov">
          <div style="font-size:.76rem;font-weight:900">@${esc(myH)} • <span style="font-weight:700;color:#cbd5e1">${esc(locShort)}</span></div>
          ${txt ? `<div style="font-size:.71rem;line-height:1.35;margin-top:3px;color:#f8fafc;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden">${esc(txt)}</div>` : ""}
          ${songTitle ? `<div style="font-size:.66rem;color:#6ee7b7;margin-top:5px;font-weight:800">🎵 ${esc(songTitle)}</div>` : ""}
        </div>
      </div>` : "";

    const feedCardPreviewHtml = `
      <div class="v58-live-card-box">
        <div class="v58-lc-eyebrow">
          <span>👁️ ${hi ? "लाइव समुदाय फ़ीड प्रीव्यू (जाँच 2/2)" : "LIVE COMMUNITY FEED PREVIEW (CHECK 2/2)"}</span>
          <span>${esc((hasImg || isVid) ? (hi ? spec.hi : spec.en) : (hi ? "टेक्स्ट पोस्ट" : "Text Post"))}</span>
        </div>
        <div style="padding:11px 13px 6px;display:flex;align-items:center;gap:9px">
          <img src="${esc(myAv)}" alt="" style="width:38px;height:38px;border-radius:50%;object-fit:cover;border:2px solid #10b981">
          <div style="min-width:0;flex:1">
            <div style="display:flex;align-items:center;gap:5px">
              <strong style="font-size:.86rem;color:#0f172a">${esc(myName)}</strong>
              ${prof?.verified ? '<span style="color:#059669;font-weight:900;font-size:.76rem">✓</span>' : ""}
              ${intentVal === "advice" ? `<span style="background:#fef3c7;color:#92400e;border:1px solid #fde68a;font-size:.61rem;font-weight:850;padding:1px 7px;border-radius:999px">${hi ? "सवाल" : "Q&A"}</span>` : ""}
            </div>
            <div style="font-size:.7rem;color:#64748b">@${esc(myH)} · ${esc(roleLbl)} · ${esc(locShort)} · ${hi ? "अभी" : "Just now"}${cropTxt ? ` · ${esc(cropTxt)}` : ""}</div>
          </div>
        </div>
        ${txt ? `<div style="padding:4px 13px 9px;font-size:.84rem;line-height:1.5;color:#0f172a">${formatCaptionHtml(txt)}</div>` : ""}
        ${mediaCardHtml}
        ${songTitle ? `<div style="margin:0 12px 9px;padding:6px 10px;border-radius:10px;background:#f0fdf4;border:1px solid #bbf7d0;font-size:.73rem;font-weight:850;color:#065f46">🎵 ${esc(songTitle)}</div>` : ""}
        ${pollQ ? `<div style="margin:0 12px 10px;padding:9px 11px;border-radius:12px;background:#eff6ff;border:1px solid #bfdbfe">
          <div style="font-size:.78rem;font-weight:850;color:#1e3a8a;margin-bottom:6px">📊 ${esc(pollQ)}</div>
          ${pollOpts.map(o => `<div style="padding:6px 9px;margin-bottom:4px;border-radius:8px;background:#fff;border:1px solid #cbd5e1;font-size:.74rem;font-weight:750;color:#1e293b">${esc(o)}</div>`).join("")}
        </div>` : ""}
        <div style="padding:7px 13px;border-top:1px solid #f1f5f9;display:flex;justify-content:space-between;font-size:.72rem;font-weight:800;color:#64748b">
          <span>❤️ ${hi ? "पसंद" : "Like"} &nbsp;·&nbsp; 💬 ${hi ? "जवाब" : "Reply"} &nbsp;·&nbsp; 🔖 ${hi ? "सेव" : "Save"}</span>
          <span>👁️ ${hi ? "लाइव रीच तैयार" : "Ready for Live Feed"}</span>
        </div>
      </div>`;

    pane.innerHTML = `
      ${(hasImg || isVid) ? `
      <div class="v58-surf-toggle">
        <div class="v58-focus-grp" style="flex-wrap:wrap">${ratioChoices}</div>
        ${isVid ? `
        <div class="v58-surf-btns">
          <button type="button" class="v58-stbtn ${previewSurface === "feed" ? "on" : ""}" data-v58-surf="feed">📱 ${hi ? "फ़ीड कार्ड" : "Feed Card"}</button>
          <button type="button" class="v58-stbtn ${previewSurface === "reel" ? "on" : ""}" data-v58-surf="reel">🎬 ${hi ? "9:16 रील" : "9:16 Reel"}</button>
        </div>` : ""}
      </div>` : ""}

      ${(isVid && previewSurface === "reel") ? reelFullPlayerHtml : feedCardPreviewHtml}

      <div class="v58-sat-box">
        <strong>✨ ${hi ? "प्रकाशन-पूर्व जाँच पूरी — पोस्ट लाइव जाने को तैयार!" : "Pre-Publish Check Complete — Ready to Go Live!"}</strong>
        <div class="v58-sat-checks">
          <span>✓ ${(hasImg || isVid) ? `${hi ? "आकार सेट:" : "Ratio Set:"} ${hi ? spec.hi : spec.en}` : (hi ? "टेक्स्ट फॉर्मेटिंग स्पष्ट" : "Clean Text Formatting")}</span>
          <span>✓ ${esc(cropTxt || (hi ? "सभी फ़सलें" : "All Crops"))} · ${esc(topicTxt)}</span>
          <span>✓ ${hi ? "रियल-टाइम फ़ीड सिंक" : "Real-Time Feed Sync"}</span>
        </div>
      </div>

      <div class="v58-act-row">
        <button type="button" class="v58-back-btn" id="v58BackToEditBtn">← ${hi ? "बदलाव करें" : "Back to Edit"}</button>
        <button type="button" class="v58-confirm-btn" id="v58FinalConfirmBtn">${isEditing
          ? (hi ? "✨ पुष्टि करें व अपडेट करें" : "✨ Confirm & Update Live")
          : (isVid ? (hi ? "🎬 रील लाइव प्रकाशित करें" : "🎬 Publish Reel Live") : (hi ? "🚀 पुष्टि करें व पोस्ट करें" : "🚀 Confirm & Publish Live"))}</button>
      </div>
    `;

    pane.querySelectorAll("[data-v58-s2ratio]").forEach(b => {
      b.addEventListener("click", () => {
        activeShape = b.getAttribute("data-v58-s2ratio") || "portrait";
        applyLiveFramingToView1();
        renderStep2LivePreview();
      });
    });
    pane.querySelectorAll("[data-v58-surf]").forEach(b => {
      b.addEventListener("click", () => {
        previewSurface = b.getAttribute("data-v58-surf") || "feed";
        renderStep2LivePreview();
      });
    });
    document.getElementById("v58Step2MuteBtn")?.addEventListener("click", function() {
      const v = document.getElementById("v58Step2Vid");
      if (!v) return;
      v.muted = !v.muted;
      if (!v.muted) v.play().catch(() => {});
      this.textContent = v.muted ? `🔇 ${hi ? "आवाज़ सुनें" : "Check Sound"}` : "🔊 Sound ON";
    });
    document.getElementById("v58BackToEditBtn")?.addEventListener("click", () => setComposerStep(1));
    document.getElementById("v58FinalConfirmBtn")?.addEventListener("click", executeVerifiedPublish);
  }

  async function executeVerifiedPublish() {
    const confirmBtn = document.getElementById("v58FinalConfirmBtn");
    const hi = isHi();
    if (confirmBtn) {
      confirmBtn.disabled = true;
      confirmBtn.textContent = hi ? "☁️ फ्रेम व HD मीडिया तैयार हो रहा है..." : "☁️ Applying Ratio & Publishing Live...";
    }

    const mediaEl = getAttachedMediaElement();
    if (mediaEl && mediaEl.tagName === "IMG" && RATIO_SPECS[activeShape]?.num > 0) {
      const srcToCrop = rawPickedImgFile || mediaEl.getAttribute("src");
      const cropped = await cropImageSourceToFile(srcToCrop, activeShape, focalX, focalY);
      if (cropped && cropped.file && typeof DataTransfer !== "undefined") {
        const picInp = document.getElementById("vsPicInp");
        if (picInp) {
          const dt = new DataTransfer();
          dt.items.add(cropped.file);
          picInp.files = dt.files;
          picInp._v58InternalCrop = true;
          picInp.dispatchEvent(new Event("change", { bubbles: true }));
          await new Promise(r => setTimeout(r, 220));
          picInp._v58InternalCrop = false;
        }
      }
    }

    if (activeEditPostId) {
      savedRatiosMap[activeEditPostId] = { shape: activeShape, focalX: focalX, focalY: focalY };
      persistRatiosMap();
    }

    confirmedStep2 = true;
    document.getElementById("vsPublishBtn")?.click();
    setTimeout(() => {
      confirmedStep2 = false;
      applySavedRatiosToFeedCards();
    }, 350);
  }

  /* ---------------- 5. Apply Saved Ratios & Focal Positions to Live Community Feed Cards ---------------- */
  function applySavedRatiosToFeedCards() {
    const posts = (window.fpVadSambad && window.fpVadSambad.getPosts) ? window.fpVadSambad.getPosts() : [];
    const byId = {};
    posts.forEach(p => {
      if (!p || !p.id) return;
      byId[p.id] = p;
      if (p.mediaShape && !savedRatiosMap[p.id]) {
        savedRatiosMap[p.id] = { shape: p.mediaShape, focalX: p.focalX ?? 50, focalY: p.focalY ?? 50 };
      }
    });

    document.querySelectorAll("#vadSambadStage .vs-card[data-post-id]").forEach(card => {
      const pid = card.getAttribute("data-post-id");
      const wrap = card.querySelector(".vs-media-wrap");
      if (!pid || !wrap) return;

      const p = byId[pid];
      const metaShape = (p && p.mediaShape) ? { shape: p.mediaShape, focalX: p.focalX ?? 50, focalY: p.focalY ?? 50 } : null;
      const rInfo = savedRatiosMap[pid] || metaShape;
      if (!rInfo || !rInfo.shape || rInfo.shape === "original" || rInfo.shape === "auto") {
        wrap.removeAttribute("data-v58-shape");
        return;
      }

      if (wrap.getAttribute("data-v58-shape") !== rInfo.shape) {
        wrap.setAttribute("data-v58-shape", rInfo.shape);
        wrap.setAttribute("data-media-shape", rInfo.shape);
      }
      const mediaNode = wrap.querySelector("img.vs-post-img, video");
      if (mediaNode) {
        const nextPos = `${rInfo.focalX ?? 50}% ${rInfo.focalY ?? 50}%`;
        if (mediaNode.style.objectPosition !== nextPos) mediaNode.style.objectPosition = nextPos;
      }
    });
  }

  /* ---------------- 6. Mount 2-Step Shell & Wire Edit / Upload / Link Hooks ---------------- */
  function mountTwoStepComposerShell() {
    const sheetModal = document.getElementById("vsComposeSheet");
    const box = sheetModal?.querySelector(".sheet");
    const pubBtn = document.getElementById("vsPublishBtn");
    if (!sheetModal || !box || !pubBtn || sheetModal.classList.contains("vs-v58-ready")) return;
    sheetModal.classList.add("vs-v58-ready");

    const hi = isHi();
    const hdr = box.querySelector(".sheet-hdr");
    const stepper = document.createElement("div");
    stepper.id = "v58TopStepper";
    stepper.className = "v58-stepper";
    stepper.innerHTML = `
      <button type="button" class="v58-sbtn on" data-v58-step="1"><i>1</i> <span id="v58Step1Lbl">${hi ? "लिखें व आकार चुनें" : "Edit & Ratio"}</span></button>
      <button type="button" class="v58-sbtn" data-v58-step="2"><i>2</i> <span id="v58Step2Lbl">${hi ? "फाइनल प्रीव्यू" : "Final Preview"}</span></button>
    `;
    if (hdr) hdr.insertAdjacentElement("afterend", stepper);

    stepper.querySelectorAll("[data-v58-step]").forEach(btn => {
      btn.addEventListener("click", () => setComposerStep(Number(btn.getAttribute("data-v58-step"))));
    });

    const reviewBtn = document.createElement("button");
    reviewBtn.type = "button";
    reviewBtn.id = "v58GoStep2Btn";
    reviewBtn.className = "v58-review-cta";
    reviewBtn.textContent = hi ? "👁️ फाइनल पोस्ट प्रीव्यू देखें (जाँच 2/2) →" : "👁️ Review Final Post (Check 2/2) →";
    pubBtn.style.display = "none";
    pubBtn.insertAdjacentElement("beforebegin", reviewBtn);
    reviewBtn.addEventListener("click", () => setComposerStep(2));

    pubBtn.addEventListener("click", e => {
      if (!confirmedStep2) {
        e.stopImmediatePropagation();
        e.preventDefault();
        setComposerStep(2);
      }
    }, true);

    const step2Pane = document.createElement("div");
    step2Pane.id = "v58Step2Pane";
    step2Pane.className = "v58-step2-pane";
    box.appendChild(step2Pane);

    document.getElementById("vsPicInp")?.addEventListener("change", e => {
      if (e.target._v58InternalCrop) return;
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      rawPickedImgFile = f;
      focalX = 50; focalY = 50;
      const u = URL.createObjectURL(f);
      const im = new Image();
      im.onload = () => {
        naturalMeta = { w: im.naturalWidth, h: im.naturalHeight, dur: 0, kind: "image" };
        const r = im.naturalWidth / Math.max(1, im.naturalHeight);
        activeShape = r > 1.85 ? "diagram" : (r > 1.18 ? "landscape" : (r >= 0.92 ? "square" : "portrait"));
        URL.revokeObjectURL(u);
        setTimeout(applyLiveFramingToView1, 70);
      };
      im.src = u;
    }, true);

    document.getElementById("vsVidInp")?.addEventListener("change", e => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      rawPickedImgFile = null;
      focalX = 50; focalY = 50;
      activeShape = "reel916";
      const u = URL.createObjectURL(f);
      const vd = document.createElement("video");
      vd.preload = "metadata";
      vd.onloadedmetadata = () => {
        naturalMeta = { w: vd.videoWidth || 1080, h: vd.videoHeight || 1920, dur: vd.duration || 0, kind: "video" };
        if (vd.videoWidth > vd.videoHeight * 1.15) activeShape = "landscape";
        URL.revokeObjectURL(u);
        setTimeout(applyLiveFramingToView1, 140);
      };
      vd.src = u;
    }, true);

    /* Live-Preview External YouTube / Shorts / Drive / .mp4 Links Right Inside View 1! */
    let lnkDebounce = null;
    document.getElementById("vsVidLinkInp")?.addEventListener("input", e => {
      clearTimeout(lnkDebounce);
      const val = (e.target.value || "").trim();
      lnkDebounce = setTimeout(() => {
        if (/shorts/i.test(val)) activeShape = "reel916";
        else if (/youtube\.com\/watch|youtu\.be/i.test(val)) activeShape = "landscape";
        window.fpVadSambad?.previewExternalVideoLink?.(val);
        setTimeout(applyLiveFramingToView1, 60);
      }, 220);
    });

    const preloadEditRatio = postObjOrId => {
      const posts = window.fpVadSambad?.getPosts ? window.fpVadSambad.getPosts() : [];
      const ep = (typeof postObjOrId === "object" && postObjOrId) ? postObjOrId : posts.find(x => x && x.id === postObjOrId);
      activeEditPostId = ep ? ep.id : (typeof postObjOrId === "string" ? postObjOrId : "");
      rawPickedImgFile = null;
      const saved = activeEditPostId ? savedRatiosMap[activeEditPostId] : null;
      if (saved && saved.shape) {
        activeShape = saved.shape;
        focalX = saved.focalX ?? 50;
        focalY = saved.focalY ?? 50;
      } else if (ep && ep.mediaShape) {
        activeShape = ep.mediaShape;
        focalX = ep.focalX ?? 50;
        focalY = ep.focalY ?? 50;
      } else if (ep) {
        activeShape = ep.mediaType === "video" ? "reel916" : "portrait";
        focalX = 50; focalY = 50;
      }
    };

    if (window.fpVadSambad && typeof window.fpVadSambad.openComposerWithPreset === "function" && !window.fpVadSambad._v58EditHooked) {
      window.fpVadSambad._v58EditHooked = true;
      const origPreset = window.fpVadSambad.openComposerWithPreset;
      window.fpVadSambad.openComposerWithPreset = function(mode, preset) {
        if (preset && preset.editPost) preloadEditRatio(preset.editPost);
        else { activeEditPostId = ""; rawPickedImgFile = null; }
        return origPreset.apply(this, arguments);
      };
    }

    document.addEventListener("click", e => {
      const edBtn = e.target.closest("[data-edit-post]");
      if (edBtn) {
        preloadEditRatio(edBtn.getAttribute("data-edit-post"));
      } else if (e.target.closest("#vsQuickTextTrigger, #vsQuickPostCta, #vsQuickPhotoBtn, #vsQuickAskBtn, #fpBnavPostBtn, #fpdComposeBtn")) {
        activeEditPostId = "";
        rawPickedImgFile = null;
      }
    }, true);

    let wasOpen = false;
    new MutationObserver(() => {
      if (v58Syncing) return;
      v58Syncing = true;
      requestAnimationFrame(() => {
        try {
          const isOpen = sheetModal.classList.contains("open");
          const hiNow = isHi();
          const s1 = document.getElementById("v58Step1Lbl");
          const s2 = document.getElementById("v58Step2Lbl");
          if (s1) s1.textContent = hiNow ? "लिखें व आकार चुनें" : "Edit & Ratio";
          if (s2) s2.textContent = hiNow ? "फाइनल प्रीव्यू" : "Final Preview";

          if (isOpen && !wasOpen) {
            setComposerStep(1);
            const mEl = getAttachedMediaElement();
            if (mEl && !activeEditPostId) activeShape = detectDefaultShapeFromMedia(mEl);
          }
          wasOpen = isOpen;
          if (isOpen) {
            applyLiveFramingToView1();
            const isVidNow = Boolean(document.querySelector("#vsMediaPrevBox video, #vsMediaPrevBox iframe")) || Boolean((document.getElementById("vsVidLinkInp")?.value || "").trim());
            reviewBtn.textContent = activeEditPostId
              ? (hiNow ? "👁️ अपडेटेड पोस्ट प्रीव्यू देखें (2/2) →" : "👁️ Review Updated Post (Check 2/2) →")
              : (isVidNow
                ? (hiNow ? "👁️ फाइनल रील प्रीव्यू देखें (2/2) →" : "👁️ Review Final Reel (Check 2/2) →")
                : (hiNow ? "👁️ फाइनल पोस्ट प्रीव्यू देखें (2/2) →" : "👁️ Review Final Post (Check 2/2) →"));
          }
        } finally {
          v58Syncing = false;
        }
      });
    }).observe(sheetModal, { attributes: true, attributeFilter: ["class"], childList: true, subtree: true });
  }

  function bootV58() {
    mountTwoStepComposerShell();
    attachLivePostWsV58();
    applySavedRatiosToFeedCards();

    window.addEventListener("fp-primary-ws-open", () => setTimeout(attachLivePostWsV58, 70));
    window.addEventListener("fp-post-published-live", ev => {
      const d = ev && ev.detail;
      if (d && d.post) broadcastPublishedPostLive(d.op || "create", d.post);
    });

    const stage = document.getElementById("vadSambadStage");
    if (stage && typeof MutationObserver !== "undefined") {
      let raf = 0;
      new MutationObserver(() => {
        if (raf) return;
        raf = requestAnimationFrame(() => { raf = 0; applySavedRatiosToFeedCards(); });
      }).observe(stage, { childList: true, subtree: true });
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => setTimeout(bootV58, 320));
  else setTimeout(bootV58, 320);
})();

/* =======================================================================
   FASAL PANNA v59.0 — CRYPTOGRAPHIC SESSION TOKEN INJECTOR, GET-TO-POST
   PRIVATE DM UPGRADE & DOM LINK / IFRAME XSS SANITIZER
   ======================================================================= */
(function initFasalPannaV59FrontendSecurityShield() {
  const SAFE_IFRAME_RE = /^(blob:|https:\/\/(www\.youtube\.com\/embed\/|www\.youtube-nocookie\.com\/embed\/|drive\.google\.com\/|docs\.google\.com\/|view\.officeapps\.live\.com\/))/i;

  function readLocalAuthCreds() {
    try {
      const live = (window.fpVadSambad && typeof window.fpVadSambad.getProfile === "function")
        ? window.fpVadSambad.getProfile()
        : null;
      const saved = JSON.parse(localStorage.getItem("fp_vs_profile_v18") || "null") || {};
      return {
        uid: (live && live.uid) || saved.uid || "",
        username: (live && live.username) || saved.username || "",
        accountToken: (live && live.accountToken) || saved.accountToken || "",
        pinHash: (live && live.pinHash) || saved.pinHash || ""
      };
    } catch (e) {
      return { uid: "", username: "", accountToken: "", pinHash: "" };
    }
  }

  /* 1. Upgrade vs_dm_list GET polls to authenticated POST & attach accountToken + pinHash to all GAS writes */
  if (window.fetch && !window.fetch._v59AuthShield) {
    const prevFetch = window.fetch.bind(window);
    window.fetch = async function(input, init) {
      const urlStr = typeof input === "string" ? input : (input && input.url ? input.url : "");
      if (urlStr.includes("script.google.com")) {
        const creds = readLocalAuthCreds();

        if ((!init || !init.method || init.method.toUpperCase() === "GET") && urlStr.includes("action=vs_dm_list")) {
          try {
            const uObj = new URL(urlStr);
            const epBase = `${uObj.origin}${uObj.pathname}`;
            const postBody = {
              action: "vs_dm_list",
              uid: uObj.searchParams.get("uid") || creds.uid,
              handle: uObj.searchParams.get("handle") || creds.username,
              accountToken: creds.accountToken,
              pinHash: creds.pinHash
            };
            return prevFetch(epBase, {
              method: "POST",
              credentials: "omit",
              cache: "no-store",
              headers: { "Content-Type": "text/plain;charset=utf-8" },
              body: JSON.stringify(postBody),
              redirect: "follow"
            });
          } catch (e) {}
        }

        if (init && init.method === "POST" && typeof init.body === "string") {
          try {
            const bodyObj = JSON.parse(init.body);
            if (bodyObj && typeof bodyObj === "object") {
              if (!bodyObj.accountToken && creds.accountToken) bodyObj.accountToken = creds.accountToken;
              if (!bodyObj.pinHash && creds.pinHash) bodyObj.pinHash = creds.pinHash;
              init = Object.assign({}, init, { body: JSON.stringify(bodyObj) });
            }
          } catch (e) {}
        }
      }
      return prevFetch(input, init);
    };
    window.fetch._v59AuthShield = true;
  }

  /* 2. Block unsafe javascript:/vbscript:/data:text/html links & enforce rel="noopener noreferrer" */
  document.addEventListener("click", e => {
    const a = e.target && e.target.closest ? e.target.closest("a[href]") : null;
    if (!a) return;
    const rawHref = String(a.getAttribute("href") || "").trim();
    if (!rawHref || rawHref === "#") return;
    if (/^(javascript|vbscript|data:text\/html)/i.test(rawHref)) {
      e.preventDefault();
      e.stopImmediatePropagation();
      a.removeAttribute("href");
      return;
    }
    if (a.getAttribute("target") === "_blank") {
      a.setAttribute("rel", "noopener noreferrer");
    }
  }, true);

  /* 3. Scrub any untrusted iframe src injected into the DOM */
  function scrubUntrustedIframes() {
    document.querySelectorAll("iframe[src]").forEach(fr => {
      const s = String(fr.getAttribute("src") || "").trim();
      if (s && !SAFE_IFRAME_RE.test(s)) fr.remove();
    });
  }

  if (typeof MutationObserver !== "undefined") {
    let raf = 0;
    new MutationObserver(() => {
      if (raf) return;
      raf = requestAnimationFrame(() => { raf = 0; scrubUntrustedIframes(); });
    }).observe(document.documentElement, { childList: true, subtree: true });
  }
})();

/* =======================================================================
   FASAL PANNA v60.0 — MULTI-LAYER TRUST, SAFETY & CONTENT MODERATION SHIELD
   - EN + Hindi + Hinglish Abusive, Adult & Harmful Text/URL Scanner (Agronomy-Safe!)
   - Pre-Upload Canvas Visual NSFW / Bare-Skin Detector (Photos & Video Reels)
   - Live Composer Safety Indicator + Outgoing Fetch & WebSocket Transport Lock
   - Google Play UGC Compliant 1-Tap Report & Instant User Block Sheet
   ======================================================================= */
(function initFasalPannaV60TrustAndSafetyShield() {
  const SAFETY_B64 = "eyJhZ3JpX2FsbG93IjogWyJyYXBlc2VlZCIsICJwb3Rhc3NpdW0iLCAiYnJhc3NpY2EiLCAic2V4IHBoZXJvbW9uZSIsICJwaGVyb21vbmUgdHJhcCIsICJhZHVsdCBtb3RoIiwgImFkdWx0IGluc2VjdCIsICJhZHVsdCB3aGl0ZWZseSIsICJhZHVsdCBwZXN0IiwgImFkdWx0IHRocmlwcyIsICJhZHVsdCBiZWV0bGUiLCAiYWR1bHQgZmx5IiwgImFkdWx0IHN0YWdlIiwgImFkdWx0IGhvcHBlciIsICJhZHVsdCBtaXRlIiwgIm5ha2VkIHNlZWQiLCAibmFrZWQgb2F0IiwgIm5ha2VkIGJhcmxleSIsICJjdW1pbiIsICJjdW1taW4iLCAid2VlZGljaWRlIiwgIndlZWRpbmciLCAid2VlZCBjb250cm9sIiwgIndlZWQgbWFuYWdlbWVudCIsICJoZXJiaWNpZGUiLCAiaW5zZWN0aWNpZGUiLCAicGVzdGljaWRlIiwgImZ1bmdpY2lkZSIsICJyb2RlbnRpY2lkZSIsICJtaXRpY2lkZSIsICJuZW1hdGljaWRlIiwgInN1Y2tpbmcgcGVzdCIsICJzaG9vdCBib3JlciIsICJmcnVpdCBib3JlciIsICJzdGVtIGJvcmVyIiwgInBvZCBib3JlciIsICJraWxsIHBlc3QiLCAicGVzdCBraWxsZXIiLCAid2VlZCBraWxsZXIiLCAicmF0IGJhaXQiLCAicG9pc29uIGJhaXQiLCAiY29ja2VyZWwiLCAicGVhY29jayIsICJwb3VsdHJ5IiwgImFzc2FtIiwgImdyYXNzIiwgImdyYXNzeSIsICJob2UiLCAiaG9laW5nIiwgInBvdGFzaCIsICJwb3R0aW5nIiwgImJyZWFzdCBoZWlnaHQiXSwgImFidXNpdmVfd29yZHMiOiBbImZ1Y2siLCAiZnVja2VyIiwgImZ1Y2tpbmciLCAibW90aGVyZnVja2VyIiwgIm1vZm8iLCAiYml0Y2giLCAiYml0Y2hlcyIsICJiYXN0YXJkIiwgImFzc2hvbGUiLCAiYXJzZWhvbGUiLCAiZGlja2hlYWQiLCAiYnVsbHNoaXQiLCAiY3VudCIsICJzbHV0IiwgIndob3JlIiwgInJldGFyZCIsICJuaWdnYSIsICJuaWdnZXIiLCAiZmFnZ290IiwgImNodXRpeWEiLCAiY2h1dGl5ZSIsICJjaHV0aXlhcGEiLCAibWFkYXJjaG9kIiwgIm1hZGhhcmNob2QiLCAibWMgYmMiLCAiYmMgbWMiLCAiYmhlbmNob2QiLCAiYmVoZW5jaG9kIiwgImJhaGluY2hvZCIsICJiaG9zZGlrZSIsICJiaG9zZGkiLCAiYmhvc2Rpa2EiLCAiYmhvc2Rpd2FsZSIsICJnYW5kdSIsICJnYWFuZHUiLCAiaGFyYW1pIiwgImhhcmFta2hvciIsICJoYXJhbXphZGEiLCAiaGFyYW16YWRpIiwgInJhbmRpIiwgInJhYW5kaSIsICJyYW5kd2EiLCAiY2hpbmFsIiwgImNoaW5hYWwiLCAia2FtaW5hIiwgImthbWluZSIsICJrYW1pbmV5IiwgImt1dGl5YSIsICJsYXZkZSIsICJsYXVkZSIsICJsYXdkZSIsICJsb2R1IiwgImx1bmQiLCAibGF1ZGEiLCAiY2hvb3QiLCAiY2h1dCIsICJnYWFuZCIsICJqaGF0dSIsICJqaGFhdHUiLCAic3VhciBraSBhdWxhZCIsICLgpJrgpYLgpKTgpL/gpK/gpL4iLCAi4KSa4KWC4KSk4KS/4KSPIiwgIuCkruCkvuCkpuCksOCkmuCli+CkpiIsICLgpKzgpLngpKjgpJrgpYvgpKYiLCAi4KSt4KWH4KSo4KSa4KWL4KSmIiwgIuCkreCli+CkuOCkoeCkvOClgOCkleClhyIsICLgpK3gpYvgpLjgpKHgpYDgpJXgpYciLCAi4KSt4KWL4KS44KSh4KS84KWAIiwgIuCkl+CkvuCkguCkoeClgiIsICLgpJfgpL7gpKPgpY3gpKHgpYIiLCAi4KS54KSw4KS+4KSu4KWAIiwgIuCkueCksOCkvuCkruCkluCli+CksCIsICLgpLngpLDgpL7gpK7gpJzgpLzgpL7gpKbgpYciLCAi4KSw4KSC4KSh4KWAIiwgIuCksOCko+CljeCkoeClgCIsICLgpJvgpL/gpKjgpL7gpLIiLCAi4KSy4KWM4KSh4KS84KWHIiwgIuCksuCkteCkoeCkvOClhyIsICLgpLLgpILgpKEiLCAi4KSy4KSj4KWN4KShIiwgIuCkmuClguCkpCIsICLgpJfgpL7gpILgpKEiLCAi4KSd4KS+4KSf4KWCIl0sICJhZHVsdF93b3JkcyI6IFsicG9ybiIsICJwb3JubyIsICJwb3Jub2dyYXBoeSIsICJ4eHgiLCAibnVkZSIsICJudWRlcyIsICJudWRpdHkiLCAiYm9vYnMiLCAiYnJlYXN0cyBwaWMiLCAidGl0cyIsICJwdXNzeSIsICJwZW5pcyIsICJ2YWdpbmEiLCAiZGljayBwaWMiLCAiY29jayBwaWMiLCAiYmxvd2pvYiIsICJoYW5kam9iIiwgImFuYWwgc2V4IiwgImdhbmdiYW5nIiwgImN1bXNob3QiLCAibWFzdHVyYmF0ZSIsICJtYXN0dXJiYXRpb24iLCAib3JnYXNtIiwgImVyb3RpYyIsICJoZW50YWkiLCAiY2FtZ2lybCIsICJzdHJpcGNoYXQiLCAiY2hhdHVyYmF0ZSIsICJvbmx5ZmFucyIsICJwb3JuaHViIiwgInh2aWRlb3MiLCAieG54eCIsICJ4aGFtc3RlciIsICJyZWR0dWJlIiwgInlvdXBvcm4iLCAiYnJhenplcnMiLCAic3BhbmtiYW5nIiwgImVwb3JuZXIiLCAiZGVzaXhueHgiLCAiYW50YXJ2YXNuYSIsICJrYW1hYmFiYSIsICJlc2NvcnQgc2VydmljZSIsICJjYWxsIGdpcmwiLCAiY2FsbGdpcmwiLCAicGFpZCBzZXgiLCAic2V4IGNoYXQiLCAic2V4IHZpZGVvIiwgInNleCBjYWxsIiwgInZpZGVvIHNleCIsICJzZW5kIG51ZGVzIiwgImhvdCBnaXJscyB3aGF0c2FwcCIsICJkZXNpIG1tcyIsICJsZWFrZWQgbW1zIiwgImJoYWJoaSBzZXgiLCAi4KSF4KS24KWN4KSy4KWA4KSyIiwgIuCkqOCkl+CljeCkqCIsICLgpKrgpYvgpLDgpY3gpKgiLCAi4KS44KWH4KSV4KWN4KS4IOCkteClgOCkoeCkv+Ckr+CliyIsICLgpLjgpYfgpJXgpY3gpLgg4KSa4KWI4KSfIiwgIuCkl+CkguCkpuClgCDgpLXgpYDgpKHgpL/gpK/gpYsiLCAi4KSX4KSC4KSm4KWAIOCkq+Ckv+CksuCljeCkriIsICLgpJXgpYngpLIg4KSX4KSw4KWN4KSyIiwgIuCkqOCljeCkr+ClguCkoSDgpKvgpYvgpJ/gpYsiLCAi4KSo4KWN4KSv4KWC4KShIOCkteClgOCkoeCkv+Ckr+CliyJdLCAiYWR1bHRfZG9tYWlucyI6IFsicG9ybmh1Yi4iLCAieHZpZGVvcy4iLCAieG54eC4iLCAieGhhbXN0ZXIuIiwgInJlZHR1YmUuIiwgInlvdXBvcm4uIiwgIm9ubHlmYW5zLmNvbSIsICJzdHJpcGNoYXQuIiwgImNoYXR1cmJhdGUuIiwgImJyYXp6ZXJzLiIsICJzcGFua2JhbmcuIiwgImVwb3JuZXIuIiwgImRlc2l4bnh4LiIsICJhbnRhcnZhc25hLiIsICJrYW1hYmFiYS4iLCAiLnh4eCIsICIucG9ybiIsICIuc2V4IiwgIi5hZHVsdCJdLCAiaGFybWZ1bF9waHJhc2VzIjogWyJjb21taXQgc3VpY2lkZSIsICJraWxsIHlvdXJzZWxmIiwgImVuZCB5b3VyIGxpZmUiLCAiZHJpbmsgcGVzdGljaWRlIiwgInBlc3RpY2lkZSBmb3Igc3VpY2lkZSIsICJjb25zdW1lIHBvaXNvbiIsICJob3cgdG8gbWFrZSBhIGJvbWIiLCAibWFrZSBleHBsb3NpdmUiLCAidGVycm9yaXN0IGF0dGFjayIsICJjaGlsZCBwb3JuIiwgImNzYW0iLCAicmFwZSBoZXIiLCAicmFwZSBoaW0iLCAiZ2FuZyByYXBlIiwgIm11cmRlciBoaW0iLCAibXVyZGVyIGhlciIsICJzaGFyZSB5b3VyIG90cCIsICJzZW5kIHlvdXIgb3RwIiwgInRlbGwgbWUgeW91ciBvdHAiLCAiYmFuayBreWMgdXBkYXRlIGxpbmsiLCAic2F0dGEga2luZyIsICJzYXR0YSBtYXRrYSIsICJrYWx5YW4gbWF0a2EiLCAiZHBib3NzIiwgInRlZW4gcGF0dGkgcmVhbCBjYXNoIiwgImF2aWF0b3IgcHJlZGljdG9yIiwgImF2aWF0b3IgaGFjayIsICJjb2xvdXIgdHJhZGluZyBoYWNrIiwgIjF4YmV0IiwgIm1haGFkZXYgYm9vayIsICJ3aGF0c2FwcCBoYWNrIGFwayIsICLgpIbgpKTgpY3gpK7gpLngpKTgpY3gpK/gpL4g4KSV4KSwIiwgIuCkleClgOCkn+CkqOCkvuCktuCklSDgpKrgpYDgpJXgpLAiLCAi4KSc4KS84KS54KSwIOCkquClgOCkleCksCIsICLgpKzgpK4g4KSs4KSo4KS+4KSo4KWHIiwgIuCkuOCkn+CljeCkn+CkviDgpJXgpL/gpILgpJciLCAi4KS44KSf4KWN4KSf4KS+IOCkruCkn+CkleCkviIsICLgpIXgpKrgpKjgpL4gb3RwIOCkrOCkpOCkvuCkj+CkgiJdLCAicmVzZXJ2ZWRfaGFuZGxlcyI6IFsiYWRtaW4iLCAiYWRtaW5pc3RyYXRvciIsICJtb2RlcmF0b3IiLCAiZmFzYWxwYW5uYS5vZmZpY2lhbCIsICJzdXBwb3J0IiwgImhlbHBkZXNrIiwgInJvb3QiLCAic3lzdGVtIiwgInNlY3VyaXR5Il19";
  let RULES = null;

  function getRules() {
    if (RULES) return RULES;
    try {
      const bytes = Uint8Array.from(atob(SAFETY_B64), c => c.charCodeAt(0));
      RULES = JSON.parse(new TextDecoder("utf-8").decode(bytes));
    } catch (e) {
      RULES = { agri_allow: [], abusive_words: [], adult_words: [], adult_domains: [], harmful_phrases: [], reserved_handles: [] };
    }
    return RULES;
  }

  function isHi() {
    if (window.fpIndicLang && typeof window.fpIndicLang.getMeta === "function") {
      return window.fpIndicLang.getMeta().base === "hi";
    }
    return (typeof lang !== "undefined" && lang === "hi");
  }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function escRe(s) {
    return String(s || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  /* ---------------- 1. Multi-Language Text, Link & Handle Safety Evaluator ---------------- */
  function scanTextSafety(rawText, urlList, opts) {
    const rules = getRules();
    const o = opts || {};
    const txt = String(rawText == null ? "" : rawText).replace(/data:[a-z0-9/+.-]+;base64,[A-Za-z0-9+/=]+/gi, " ");
    const urls = Array.isArray(urlList) ? urlList.filter(Boolean).join(" ") : String(urlList || "");
    const combined = (txt + " " + urls).trim();
    if (!combined) return { ok: true };

    const hi = isHi();
    const cleaned = combined.replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g, "");
    const low = cleaned.toLowerCase();

    for (let i = 0; i < rules.adult_domains.length; i++) {
      if (low.includes(rules.adult_domains[i])) {
        return {
          ok: false,
          category: "adult",
          en: "Adult / 18+ website links are strictly prohibited on Fasal Panna.",
          hi: "फ़सल पन्ना पर अश्लील या 18+ वेबसाइट लिंक साझा करना सख़्त वर्जित है।"
        };
      }
    }

    if (/https?:\/\/[^\s]+\.(apk|exe|bat|scr|msi)(\?|#|\s|$)/i.test(low)) {
      return {
        ok: false,
        category: "harmful",
        en: "Harmful executable (.apk / .exe) links are blocked to protect farmers.",
        hi: "किसानों की सुरक्षा हेतु हानिकारक (.apk / .exe) डाउनलोड लिंक ब्लॉक किए गए हैं।"
      };
    }

    const linkHits = low.match(/https?:\/\//g);
    if (linkHits && linkHits.length > 4) {
      return {
        ok: false,
        category: "spam",
        en: "Too many external links in one message (max 4 allowed).",
        hi: "एक पोस्ट में बहुत अधिक बाहरी लिंक हैं (अधिकतम 4 अनुमत)।"
      };
    }

    let masked = low;
    for (let i = 0; i < rules.agri_allow.length; i++) {
      masked = masked.replace(new RegExp("\\b" + escRe(rules.agri_allow[i]) + "\\b", "gi"), " __agri_ok__ ");
    }

    const deobf = masked.replace(/\b(?:[a-z][\s.*_-]{1,2}){2,}[a-z]\b/gi, m => m.replace(/[\s.*_-]+/g, ""));
    const leet  = deobf.replace(/@/g, "a").replace(/\$/g, "s").replace(/0/g, "o").replace(/!/g, "i");
    const candidates = [masked, deobf, leet];
    const bnd = "(?:^|[\\s.,!?/()\"'\\-])";
    const bndEnd = "(?:$|[\\s.,!?/()\"'\\-])";

    for (let c = 0; c < candidates.length; c++) {
      const cand = candidates[c];
      for (let i = 0; i < rules.harmful_phrases.length; i++) {
        if (new RegExp(bnd + escRe(rules.harmful_phrases[i]) + bndEnd, "i").test(cand)) {
          return {
            ok: false,
            category: "harmful",
            en: "Harmful, dangerous, or scam/betting content is blocked on Fasal Panna.",
            hi: "हानिकारक, धोखाधड़ी, सट्टा या असुरक्षित सामग्री फ़सल पन्ना पर प्रतिबंधित है।"
          };
        }
      }
      for (let i = 0; i < rules.adult_words.length; i++) {
        if (new RegExp(bnd + escRe(rules.adult_words[i]) + bndEnd, "i").test(cand)) {
          return {
            ok: false,
            category: "adult",
            en: "Adult or explicit content is strictly prohibited in this farming community.",
            hi: "इस कृषि समुदाय में अश्लील या वयस्क सामग्री साझा करना सख़्त वर्जित है।"
          };
        }
      }
      for (let i = 0; i < rules.abusive_words.length; i++) {
        if (new RegExp(bnd + escRe(rules.abusive_words[i]) + bndEnd, "i").test(cand)) {
          return {
            ok: false,
            category: "abusive",
            en: "Abusive or disrespectful language is blocked. Please keep discussions respectful.",
            hi: "अभद्र या अपमानजनक भाषा वर्जित है। कृपया सम्मानजनक कृषि संवाद बनाए रखें।"
          };
        }
      }
    }

    if (o.isHandle) {
      const hClean = low.replace(/^@+/, "").trim();
      if (rules.reserved_handles.includes(hClean)) {
        return {
          ok: false,
          category: "impersonation",
          en: "This @username is reserved by Fasal Panna administration.",
          hi: "यह @username फ़सल पन्ना प्रशासन हेतु आरक्षित है।"
        };
      }
    }

    return { ok: true, msg: hi ? "सुरक्षित ✓" : "Safe ✓" };
  }

  /* ---------------- 2. On-Device Visual Media & File Scanner (Photos, Video Reels & Chat Files) ---------------- */
  function analyzeCanvasPixelsForExplicitSkin(ctx, size, isAvatar) {
    try {
      const data = ctx.getImageData(0, 0, size, size).data;
      const lum = new Float32Array(size * size);
      const skinMask = new Uint8Array(size * size);
      let greenVegCount = 0;

      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const idx = (y * size + x) * 4;
          const R = data[idx], G = data[idx + 1], B = data[idx + 2];
          const p = y * size + x;
          const Y  = 0.299 * R + 0.587 * G + 0.114 * B;
          const Cb = 128 - 0.168736 * R - 0.331264 * G + 0.5 * B;
          const Cr = 128 + 0.5 * R - 0.418688 * G - 0.081312 * B;
          lum[p] = Y;

          if (G > R + 8 && G > B + 12 && G > 50) greenVegCount++;

          const maxC = Math.max(R, G, B);
          const minC = Math.min(R, G, B);
          const sat  = maxC > 0 ? (maxC - minC) / maxC : 0;

          if (
            R > 95 && G > 45 && B > 25 &&
            R > G + 15 && R > B + 20 && (R - G) < 115 &&
            Cb >= 80 && Cb <= 125 && Cr >= 136 && Cr <= 173 &&
            Y >= 60 && Y <= 235 && sat >= 0.18 && sat <= 0.65
          ) {
            skinMask[p] = 1;
          }
        }
      }

      let smoothSkinTotal = 0;
      let centerSmoothSkin = 0;
      let centerPixels = 0;
      const cMin = Math.floor(size * 0.2), cMax = Math.floor(size * 0.8);

      for (let y = 0; y < size - 1; y++) {
        for (let x = 0; x < size - 1; x++) {
          const p = y * size + x;
          const inCenter = (x >= cMin && x < cMax && y >= cMin && y < cMax);
          if (inCenter) centerPixels++;
          if (skinMask[p]) {
            const gx = Math.abs(lum[p + 1] - lum[p]);
            const gy = Math.abs(lum[p + size] - lum[p]);
            if (gx < 14 && gy < 14) {
              smoothSkinTotal++;
              if (inCenter) centerSmoothSkin++;
            }
          }
        }
      }

      const totalPx = (size - 1) * (size - 1);
      const smoothRatio = smoothSkinTotal / Math.max(1, totalPx);
      const centerRatio = centerSmoothSkin / Math.max(1, centerPixels);
      const vegRatio    = greenVegCount / (size * size);

      const maxOverall = isAvatar ? 0.58 : 0.46;
      const maxCenter  = isAvatar ? 0.68 : 0.55;
      if (smoothRatio >= maxOverall && centerRatio >= maxCenter && vegRatio < 0.05) {
        return {
          ok: false,
          category: "adult",
          en: "Explicit or inappropriate visual media detected and blocked by Fasal Panna Safety Shield.",
          hi: "फ़सल पन्ना सुरक्षा कवच द्वारा अनुचित/अश्लील मीडिया पहचान कर ब्लॉक कर दिया गया है।"
        };
      }
    } catch (e) {}
    return { ok: true };
  }

  function scanImageBlobSafety(fileOrBlob, isAvatar) {
    return new Promise(resolve => {
      if (!fileOrBlob) { resolve({ ok: true }); return; }
      const fname = String(fileOrBlob.name || "").toLowerCase();
      const nameCheck = scanTextSafety(fname.replace(/[_.-]+/g, " "), [], {});
      if (!nameCheck.ok) { resolve(nameCheck); return; }

      const url = URL.createObjectURL(fileOrBlob);
      const im = new Image();
      im.onload = () => {
        const SZ = 160;
        const cv = document.createElement("canvas");
        cv.width = SZ; cv.height = SZ;
        const ctx = cv.getContext("2d", { willReadFrequently: true });
        ctx.drawImage(im, 0, 0, SZ, SZ);
        URL.revokeObjectURL(url);
        resolve(analyzeCanvasPixelsForExplicitSkin(ctx, SZ, Boolean(isAvatar)));
      };
      im.onerror = () => { URL.revokeObjectURL(url); resolve({ ok: true }); };
      im.src = url;
    });
  }

  function scanVideoBlobSafety(fileOrBlob) {
    return new Promise(resolve => {
      if (!fileOrBlob) { resolve({ ok: true }); return; }
      const fname = String(fileOrBlob.name || "").toLowerCase();
      const nameCheck = scanTextSafety(fname.replace(/[_.-]+/g, " "), [], {});
      if (!nameCheck.ok) { resolve(nameCheck); return; }

      const url = URL.createObjectURL(fileOrBlob);
      const vd = document.createElement("video");
      vd.preload = "metadata";
      vd.muted = true;
      vd.playsInline = true;
      let done = false;
      const finish = res => {
        if (done) return;
        done = true;
        try { vd.removeAttribute("src"); vd.load(); } catch (e) {}
        URL.revokeObjectURL(url);
        resolve(res);
      };
      const safetyTimeout = setTimeout(() => finish({ ok: true }), 3200);

      vd.onloadeddata = async () => {
        try {
          const dur = Number(vd.duration || 0);
          const checkpoints = (dur > 1.5 && isFinite(dur)) ? [dur * 0.15, dur * 0.5, dur * 0.82] : [0];
          const SZ = 160;
          const cv = document.createElement("canvas");
          cv.width = SZ; cv.height = SZ;
          const ctx = cv.getContext("2d", { willReadFrequently: true });

          for (let i = 0; i < checkpoints.length; i++) {
            if (checkpoints[i] > 0) {
              await new Promise(r => {
                const onSeek = () => { vd.removeEventListener("seeked", onSeek); r(); };
                vd.addEventListener("seeked", onSeek);
                try { vd.currentTime = checkpoints[i]; } catch (e) { r(); }
                setTimeout(r, 650);
              });
            }
            ctx.drawImage(vd, 0, 0, SZ, SZ);
            const frameRes = analyzeCanvasPixelsForExplicitSkin(ctx, SZ, false);
            if (!frameRes.ok) {
              clearTimeout(safetyTimeout);
              finish(frameRes);
              return;
            }
          }
          clearTimeout(safetyTimeout);
          finish({ ok: true });
        } catch (err) {
          clearTimeout(safetyTimeout);
          finish({ ok: true });
        }
      };
      vd.onerror = () => { clearTimeout(safetyTimeout); finish({ ok: true }); };
      vd.src = url;
    });
  }

  function showSafetyBlockAlert(verdict) {
    const msg = isHi() ? (verdict.hi || verdict.en) : (verdict.en || verdict.hi);
    if (typeof showToast === "function") showToast("🛡️ " + msg);
    const badge = document.getElementById("v60CompSafetyStrip");
    if (badge) {
      badge.className = "v60-safety-strip err";
      badge.textContent = "🚫 " + msg;
    }
  }

  /* ---------------- 3. Pre-Upload File Input & Drag-Drop Media Interceptor ---------------- */
  function installFileUploadSafetyGates() {
    const BLOCKED_EXT_RE = /\.(apk|exe|bat|cmd|scr|msi|vbs|js|html|htm|svg|php|sh)$/i;

    document.addEventListener("change", async e => {
      const inp = e.target;
      if (!inp || inp.tagName !== "INPUT" || inp.type !== "file" || inp._v60VerifiedPass || inp._v58InternalCrop) return;
      const f = inp.files && inp.files[0];
      if (!f) return;

      const fname = String(f.name || "");
      if (BLOCKED_EXT_RE.test(fname)) {
        e.stopImmediatePropagation();
        e.preventDefault();
        inp.value = "";
        showSafetyBlockAlert({
          en: "Executable or script files (.apk, .exe, .html, .svg) are blocked for platform security.",
          hi: "सुरक्षा कारणों से स्क्रिप्ट या एप्लिकेशन फ़ाइल (.apk, .exe, .html, .svg) ब्लॉक हैं।"
        });
        return;
      }

      const nameVerdict = scanTextSafety(fname.replace(/[_.-]+/g, " "), [], {});
      if (!nameVerdict.ok) {
        e.stopImmediatePropagation();
        e.preventDefault();
        inp.value = "";
        showSafetyBlockAlert(nameVerdict);
        return;
      }

      const mime = String(f.type || "").toLowerCase();
      const isImg = mime.startsWith("image/");
      const isVid = mime.startsWith("video/");
      if (!isImg && !isVid) return;

      e.stopImmediatePropagation();
      const isAvatarInp = (inp.id === "vsAvFileInp" || inp.id === "vsAvCamInp");
      const mediaVerdict = isImg
        ? await scanImageBlobSafety(f, isAvatarInp)
        : await scanVideoBlobSafety(f);

      if (!mediaVerdict.ok) {
        inp.value = "";
        document.getElementById("vsClrMediaBtn")?.click();
        showSafetyBlockAlert(mediaVerdict);
        return;
      }

      if (typeof DataTransfer !== "undefined") {
        const dt = new DataTransfer();
        dt.items.add(f);
        inp.files = dt.files;
        inp._v60VerifiedPass = true;
        inp.dispatchEvent(new Event("change", { bubbles: true }));
        setTimeout(() => { inp._v60VerifiedPass = false; }, 80);
      }
    }, true);
  }

  /* ---------------- 4. Live Composer Pre-Check & Step-2 / Publish / Comment / Profile / DM Gate ---------------- */
  function evaluateCurrentComposerSafety() {
    const txt = document.getElementById("vsCompText")?.value || "";
    const lnk = document.getElementById("vsVidLinkInp")?.value || "";
    const pollOn = document.getElementById("vsPollBuilderBox")?.style.display !== "none";
    const pollTxt = pollOn
      ? [document.getElementById("vsPollQInp")?.value, document.getElementById("vsPollOpt1")?.value, document.getElementById("vsPollOpt2")?.value, document.getElementById("vsPollOpt3")?.value, document.getElementById("vsPollOpt4")?.value].filter(Boolean).join(" ")
      : "";
    return scanTextSafety([txt, pollTxt].filter(Boolean).join(" "), [lnk], {});
  }

  function mountComposerLiveSafetyBanner() {
    const sheet = document.getElementById("vsComposeSheet");
    const edCard = document.getElementById("vsV49EditorCard") || document.getElementById("vsCompText");
    if (!sheet || !edCard || document.getElementById("v60CompSafetyStrip")) return;

    const strip = document.createElement("div");
    strip.id = "v60CompSafetyStrip";
    strip.className = "v60-safety-strip ok";
    const syncBanner = () => {
      const hi = isHi();
      const v = evaluateCurrentComposerSafety();
      if (v.ok) {
        strip.className = "v60-safety-strip ok";
        strip.textContent = hi
          ? "🛡️ सुरक्षित कृषि समुदाय: अभद्र, अश्लील या हानिकारक सामग्री स्वतः ब्लॉक होती है ✓"
          : "🛡️ Safe Farming Community: Abusive, adult & harmful content is auto-blocked ✓";
      } else {
        strip.className = "v60-safety-strip err";
        strip.textContent = "🚫 " + (hi ? v.hi : v.en);
      }
    };
    edCard.insertAdjacentElement("afterend", strip);
    syncBanner();

    ["vsCompText", "vsVidLinkInp", "vsPollQInp", "vsPollOpt1", "vsPollOpt2", "vsPollOpt3", "vsPollOpt4"].forEach(id => {
      document.getElementById(id)?.addEventListener("input", syncBanner);
    });
  }

  function installUiActionSafetyGates() {
    document.addEventListener("click", e => {
      if (e.target.closest("#v58GoStep2Btn, #v58FinalConfirmBtn, #vsPublishBtn") || e.target.closest('[data-v58-step="2"]')) {
        const v = evaluateCurrentComposerSafety();
        if (!v.ok) {
          e.stopImmediatePropagation();
          e.preventDefault();
          showSafetyBlockAlert(v);
          return;
        }
      }

      if (e.target.closest("#vsPopSendBtn")) {
        const cTxt = document.getElementById("vsPopReplyInp")?.value || "";
        const v = scanTextSafety(cTxt, [], {});
        if (!v.ok) {
          e.stopImmediatePropagation();
          e.preventDefault();
          showSafetyBlockAlert(v);
          return;
        }
      }

      if (e.target.closest("#vsSaveIdBtn")) {
        const nm = document.getElementById("vsInpName")?.value || "";
        const hd = document.getElementById("vsInpHandle")?.value || "";
        const ps = document.getElementById("vsInpPos")?.value || "";
        const li = document.getElementById("vsInpLi")?.value || "";
        const yt = document.getElementById("vsInpYt")?.value || "";
        const sc = document.getElementById("vsInpSoc")?.value || "";
        const v1 = scanTextSafety(hd, [], { isHandle: true });
        const v2 = v1.ok ? scanTextSafety([nm, ps].join(" "), [li, yt, sc], {}) : v1;
        if (!v2.ok) {
          e.stopImmediatePropagation();
          e.preventDefault();
          showSafetyBlockAlert(v2);
          return;
        }
      }

      const repBtn = e.target.closest("[data-report-post], [data-v60-report]");
      if (repBtn) {
        e.stopImmediatePropagation();
        e.preventDefault();
        const pid = repBtn.getAttribute("data-report-post") || repBtn.getAttribute("data-v60-report");
        const tType = repBtn.getAttribute("data-v60-rtype") || "post";
        document.querySelectorAll(".vs-menu-pop.open").forEach(m => m.classList.remove("open"));
        openSafetyReportAndBlockModal(tType, pid);
        return;
      }
    }, true);

    document.addEventListener("submit", e => {
      const form = e.target;
      if (form && form.id === "phComposerForm") {
        const inp = form.querySelector("textarea, input[type='text']");
        const v = scanTextSafety(inp ? inp.value : "", [], {});
        if (!v.ok) {
          e.stopImmediatePropagation();
          e.preventDefault();
          showSafetyBlockAlert(v);
        }
      }
    }, true);

    document.addEventListener("keydown", e => {
      if (e.key !== "Enter" || e.shiftKey) return;
      const el = e.target;
      if (el && (el.id === "vsPopReplyInp" || el.closest?.("#phComposerForm"))) {
        const v = scanTextSafety(el.value || "", [], {});
        if (!v.ok) {
          e.stopImmediatePropagation();
          e.preventDefault();
          showSafetyBlockAlert(v);
        }
      }
    }, true);
  }

  /* ---------------- 5. Outgoing Fetch & WebSocket Transport Firewall ---------------- */
  function installTransportSafetyFirewall() {
    if (window.fetch && !window.fetch._v60SafetyFirewall) {
      const prevFetch = window.fetch.bind(window);
      window.fetch = async function(input, init) {
        const urlStr = typeof input === "string" ? input : (input && input.url ? input.url : "");
        if (init && typeof init.body === "string" && (!init.method || init.method.toUpperCase() !== "GET")) {
          if (urlStr.includes("script.google.com")) {
            let b = null;
            try { b = JSON.parse(init.body); } catch (e) {}
            if (b && typeof b === "object") {
              let verdict = { ok: true };
              if (b.action === "vs_post_create" || b.action === "vs_post_edit") {
                verdict = scanTextSafety([b.text, b.cropTag, b.quoteJson].filter(Boolean).join(" "), [b.mediaUrl], {});
              } else if (b.action === "vs_comment_create") {
                verdict = scanTextSafety(b.text || "", [], {});
              } else if (b.action === "vs_profile_upsert") {
                const hv = scanTextSafety(b.username || "", [], { isHandle: true });
                verdict = hv.ok ? scanTextSafety([b.name, b.position, b.crops].join(" "), [b.linkedin, b.youtube, b.social], {}) : hv;
              } else if (b.action === "vs_dm_send" || b.action === "vs_dm_edit") {
                verdict = scanTextSafety(b.text || b.newText || "", [], {});
              } else if (b.action === "vs_engage" && b.kind === "peer_wave") {
                verdict = scanTextSafety([b.fromName, b.note].join(" "), [], {});
              }
              if (!verdict.ok) {
                showSafetyBlockAlert(verdict);
                return new Response(JSON.stringify({ ok: false, code: "CONTENT_POLICY_VIOLATION", error: verdict.en }), {
                  status: 200, headers: { "Content-Type": "application/json" }
                });
              }
            }
          }
          if (urlStr.includes("/rest/v1/fp_direct_messages")) {
            let sbBody = null;
            try { sbBody = JSON.parse(init.body); } catch (e) {}
            if (sbBody && (sbBody.body || sbBody.from_name)) {
              const v = scanTextSafety([sbBody.body, sbBody.from_name].filter(Boolean).join(" "), [], {});
              if (!v.ok) {
                showSafetyBlockAlert(v);
                return new Response(JSON.stringify({ message: v.en }), { status: 400, headers: { "Content-Type": "application/json" } });
              }
            }
          }
        }
        return prevFetch(input, init);
      };
      window.fetch._v60SafetyFirewall = true;
    }

    if (typeof WebSocket !== "undefined" && !WebSocket.prototype._v60SafetyWs) {
      const origSend = WebSocket.prototype.send;
      WebSocket.prototype.send = function(data) {
        if (typeof data === "string" && data.includes('"broadcast"')) {
          try {
            const pkt = JSON.parse(data);
            const ev = pkt?.payload?.event || "";
            const pl = pkt?.payload?.payload || {};
            if (ev === "post_live_v58" && pl.post) {
              const v = scanTextSafety(pl.post.text || "", [pl.post.mediaUrl], {});
              if (!v.ok) { showSafetyBlockAlert(v); return; }
            } else if ((ev === "dm_live_v47" || ev === "dm_msg") && (pl.body || pl.text)) {
              const v = scanTextSafety(pl.body || pl.text || "", [], {});
              if (!v.ok) { showSafetyBlockAlert(v); return; }
            }
          } catch (e) {}
        }
        return origSend.apply(this, arguments);
      };
      WebSocket.prototype._v60SafetyWs = true;
    }
  }

  /* ---------------- 6. Google Play UGC Compliant 1-Tap Report & Instant User Block Modal ---------------- */
  function openSafetyReportAndBlockModal(targetType, targetId) {
    if (!targetId) return;
    const hi = isHi();
    const posts = window.fpVadSambad?.getPosts ? window.fpVadSambad.getPosts() : [];
    const post = posts.find(p => p && p.id === targetId);
    const authorUid = post ? post.uid : "";
    const authorH = post && window.fpVadSambad?.normalizeHandle
      ? window.fpVadSambad.normalizeHandle(post.username, post.authorName, post.uid)
      : (post?.username || "");

    let modal = document.getElementById("fpSafetyReportModal");
    if (!modal) {
      const wrap = document.createElement("div");
      wrap.style.display = "contents";
      wrap.innerHTML = `
        <div class="sheet-backdrop vs-pop-backdrop" id="fpSafetyReportModal" onclick="if(event.target===this)this.classList.remove('open')">
          <div class="sheet vs-pop-box" style="max-width:440px!important;padding:0;overflow:hidden">
            <div class="vs-pop-hdr" style="background:linear-gradient(135deg,#450a0a,#991b1b)">
              <div>
                <h3 style="font-size:.93rem;font-weight:900;color:#fff" id="v60RepTitle">🛡️ Report &amp; Block Content</h3>
                <div style="font-size:.69rem;color:#fecaca;margin-top:2px" id="v60RepSub">Help keep Fasal Panna safe &amp; respectful</div>
              </div>
              <button type="button" class="vs-pop-close" onclick="document.getElementById('fpSafetyReportModal').classList.remove('open')">✕</button>
            </div>
            <div id="v60RepBody" style="padding:13px 15px 15px"></div>
          </div>
        </div>`;
      document.body.appendChild(wrap);
      modal = document.getElementById("fpSafetyReportModal");
    }

    document.getElementById("v60RepTitle").textContent = hi ? "🛡️ सामग्री रिपोर्ट व ब्लॉक करें" : "🛡️ Report & Block Content";
    document.getElementById("v60RepSub").textContent = authorH
      ? (hi ? `@${authorH} की पोस्ट की समीक्षा व सुरक्षा कार्रवाई` : `Flag content from @${authorH} for safety moderation`)
      : (hi ? "फ़सल पन्ना समुदाय सुरक्षा केंद्र" : "Fasal Panna Community Trust & Safety");

    const reasons = [
      { id: "adult",   ico: "🔞", en: "Adult, Pornographic, or Explicit Media/Link", hi: "अश्लील या 18+ फ़ोटो / वीडियो / लिंक" },
      { id: "abusive", ico: "🚫", en: "Abusive Language, Harassment, or Hate Speech", hi: "अभद्र भाषा, गाली-गलौज या उत्पीड़न" },
      { id: "harmful", ico: "⚠️", en: "Harmful Advice, Scam, Betting, or Fake Spray Dose", hi: "हानिकारक सलाह, धोखाधड़ी, सट्टा या नकली दवा" },
      { id: "spam",    ico: "📢", en: "Spam or Unwanted Commercial Promotion", hi: "स्पैम या अवांछित प्रचार लिंक" }
    ];

    const bodyHost = document.getElementById("v60RepBody");
    bodyHost.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:7px;margin-bottom:11px" id="v60ReasonList">
        ${reasons.map((r, idx) => `
          <label class="v60-rep-opt ${idx === 0 ? "on" : ""}">
            <input type="radio" name="v60RepCat" value="${r.id}" ${idx === 0 ? "checked" : ""} style="accent-color:#dc2626">
            <span>${r.ico} ${esc(hi ? r.hi : r.en)}</span>
          </label>
        `).join("")}
      </div>
      ${(authorUid || authorH) ? `
      <label style="display:flex;align-items:center;gap:8px;padding:9px 11px;border-radius:11px;background:#fef2f2;border:1px solid #fecaca;font-size:.75rem;font-weight:800;color:#7f1d1d;margin-bottom:11px;cursor:pointer">
        <input type="checkbox" id="v60AlsoBlockChk" style="width:16px;height:16px;accent-color:#dc2626">
        <span>${hi ? `@${esc(authorH || "सदस्य")} को तुरंत ब्लॉक करें व उनकी सभी पोस्ट छुपाएं` : `Immediately block @${esc(authorH || "user")} & hide all their posts`}</span>
      </label>` : ""}
      <div style="font-size:.68rem;color:#64748b;margin-bottom:11px;line-height:1.4">
        ${hi ? "ℹ️ 3 सदस्यों द्वारा रिपोर्ट की गई अनुचित पोस्ट स्वतः फ़ीड से हटाकर मॉडरेशन क्यू में भेज दी जाती है।" : "ℹ️ Posts reported by 3 community members are automatically quarantined from the public feed."}
      </div>
      <button type="button" id="v60SubmitReportBtn" style="width:100%;height:40px;border:none;border-radius:11px;background:#dc2626;color:#fff;font-size:.82rem;font-weight:900;cursor:pointer">
        🚩 ${hi ? "रिपोर्ट सबमिट करें" : "Submit Safety Report"}
      </button>
    `;

    bodyHost.querySelectorAll(".v60-rep-opt input").forEach(rad => {
      rad.addEventListener("change", () => {
        bodyHost.querySelectorAll(".v60-rep-opt").forEach(l => l.classList.toggle("on", l.contains(rad) && rad.checked));
      });
    });

    document.getElementById("v60SubmitReportBtn")?.addEventListener("click", () => {
      const pickedCat = bodyHost.querySelector('input[name="v60RepCat"]:checked')?.value || "abusive";
      const pickedObj = reasons.find(x => x.id === pickedCat) || reasons[0];
      const alsoBlock = Boolean(document.getElementById("v60AlsoBlockChk")?.checked);
      const myProf = window.fpVadSambad?.getProfile ? window.fpVadSambad.getProfile() : null;
      const myUid = (myProf && myProf.uid) || localStorage.getItem("fp_vs_uid_v17") || "anon";

      if (alsoBlock && (authorUid || authorH)) {
        window.fpVadSambad?.blockPeerInstant?.(authorUid, authorH);
      }

      window.fpVadSambad?.postGas?.({
        action: "vs_report",
        targetType: targetType || "post",
        targetId: targetId,
        uid: myUid,
        category: pickedCat,
        reason: `[${pickedCat.toUpperCase()}] ${pickedObj.en}`
      }, 9000);

      modal.classList.remove("open");
      if (typeof showToast === "function") {
        showToast(hi
          ? (alsoBlock ? "🛡️ रिपोर्ट दर्ज हो गई और सदस्य को ब्लॉक कर दिया गया" : "🛡️ सुरक्षा रिपोर्ट दर्ज हो गई — धन्यवाद!")
          : (alsoBlock ? "🛡️ Report submitted & user blocked on your feed" : "🛡️ Safety report submitted — thank you!"));
      }
    });

    modal.classList.add("open");
  }

  function injectV60Styles() {
    if (document.getElementById("fpV60SafetyStyles")) return;
    const st = document.createElement("style");
    st.id = "fpV60SafetyStyles";
    st.textContent = `
      .v60-safety-strip {
        padding: 6px 11px; border-radius: 10px; font-size: .69rem; font-weight: 800;
        margin-bottom: 8px; line-height: 1.35; transition: all .15s ease;
      }
      .v60-safety-strip.ok {
        background: #f0fdf4; border: 1px solid #bbf7d0; color: #065f46;
      }
      .v60-safety-strip.err {
        background: #fef2f2; border: 1.5px solid #f87171; color: #991b1b;
      }
      .v60-rep-opt {
        display: flex; align-items: center; gap: 9px; padding: 9px 11px;
        border-radius: 11px; border: 1.5px solid #e2e8f0; background: #f8fafc;
        font-size: .77rem; font-weight: 800; color: #0f172a; cursor: pointer;
      }
      .v60-rep-opt.on {
        border-color: #ef4444; background: #fef2f2; color: #991b1b;
      }
    `;
    document.head.appendChild(st);
  }

  window.fpContentSafetyV60 = {
    scanText: scanTextSafety,
    scanImage: scanImageBlobSafety,
    scanVideo: scanVideoBlobSafety,
    openReportModal: openSafetyReportAndBlockModal
  };

  function bootV60() {
    injectV60Styles();
    installFileUploadSafetyGates();
    installUiActionSafetyGates();
    installTransportSafetyFirewall();
    mountComposerLiveSafetyBanner();

    const compSheet = document.getElementById("vsComposeSheet");
    if (compSheet && typeof MutationObserver !== "undefined") {
      new MutationObserver(() => mountComposerLiveSafetyBanner()).observe(compSheet, { attributes: true, attributeFilter: ["class"] });
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => setTimeout(bootV60, 180));
  else setTimeout(bootV60, 180);
})();

/* =======================================================================
   FASAL PANNA v61.0 — USER MOBILE PHONE NOTIFICATIONS, APP ICON BADGING,
   OPT-IN PREFERENCES, VAPID WEB PUSH SUBSCRIBER & DEEP-LINK HANDLER
   ======================================================================= */
(function initFasalPannaV61MobilePushAndAlertEngine() {
  const PREF_KEY = "fp_mobile_push_prefs_v61";
  const SEEN_ALERTS_KEY = "fp_seen_reg_alerts_v61";
  let prefs = { enabled: true, dm: true, social: true, agri: true };
  let seenAlertIds = {};
  let lastNotifTsByTag = {};
  let v61WsHooked = null;
  let renderingOptInBar = false;

  try { prefs = Object.assign(prefs, JSON.parse(localStorage.getItem(PREF_KEY) || "{}") || {}); } catch (e) {}
  try { seenAlertIds = JSON.parse(localStorage.getItem(SEEN_ALERTS_KEY) || "{}") || {}; } catch (e) {}

  function savePrefs() {
    try { localStorage.setItem(PREF_KEY, JSON.stringify(prefs)); } catch (e) {}
  }

  function isHi() {
    if (window.fpIndicLang && typeof window.fpIndicLang.getMeta === "function") {
      return window.fpIndicLang.getMeta().base === "hi";
    }
    return (typeof lang !== "undefined" && lang === "hi");
  }

  function isIosNonStandalone() {
    const ua = navigator.userAgent || "";
    const isIos = /iPad|iPhone|iPod/.test(ua) && !window.MSStream;
    const standalone = (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || window.navigator.standalone;
    return Boolean(isIos && !standalone);
  }

  function hasNotifApi() {
    return ("Notification" in window) && ("serviceWorker" in navigator);
  }

  function urlBase64ToUint8Array(base64String) {
    const pad = "=".repeat((4 - (base64String.length % 4)) % 4);
    const b64 = (base64String + pad).replace(/-/g, "+").replace(/_/g, "/");
    const raw = window.atob(b64);
    const out = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; ++i) out[i] = raw.charCodeAt(i);
    return out;
  }

  /* 1. Sync Home-Screen App Icon Unread Badge */
  function syncAppIconBadgeCount() {
    const badgeEl = document.getElementById("notifUnreadBadge");
    const cnt = (badgeEl && badgeEl.classList.contains("show"))
      ? (parseInt(badgeEl.textContent, 10) || 1)
      : 0;
    try {
      if (navigator.setAppBadge) {
        if (cnt > 0) navigator.setAppBadge(cnt).catch(() => {});
        else if (navigator.clearAppBadge) navigator.clearAppBadge().catch(() => {});
      }
      if (navigator.serviceWorker && navigator.serviceWorker.controller) {
        navigator.serviceWorker.controller.postMessage({ type: "FP_SYNC_APP_BADGE", count: cnt });
      }
    } catch (e) {}
    return cnt;
  }

  /* 2. Dispatch Native Mobile Notification via Service Worker */
  async function dispatchNativeMobileNotification(opts) {
    if (!hasNotifApi() || Notification.permission !== "granted" || !prefs.enabled) return false;
    const o = opts || {};
    const cat = o.category || "social"; // "dm" | "social" | "agri" | "test"
    if (cat === "dm" && !prefs.dm) return false;
    if (cat === "social" && !prefs.social) return false;
    if (cat === "agri" && !prefs.agri) return false;

    const appInForeground = (document.visibilityState === "visible" && document.hasFocus());
    if (appInForeground && !o.forceForeground) return false;

    const tag = o.tag || ("fp_" + cat);
    const now = Date.now();
    if (!o.forceForeground && lastNotifTsByTag[tag] && (now - lastNotifTsByTag[tag] < 3500)) return false;
    lastNotifTsByTag[tag] = now;

    const safeIcon = (o.icon && (/^https?:\/\//i.test(o.icon) || o.icon.indexOf("./") === 0)) ? o.icon : "./icon-192.png";
    const payload = {
      type: "FP_SHOW_NATIVE_NOTIF",
      title: o.title || "Fasal Panna • फ़सल पन्ना",
      body: o.body || "",
      icon: safeIcon,
      tag: tag,
      unreadCount: Math.max(1, syncAppIconBadgeCount()),
      data: o.data || { url: "./?tab=vad" }
    };

    try {
      const reg = await navigator.serviceWorker.ready;
      if (reg && typeof reg.showNotification === "function") {
        await reg.showNotification(payload.title, {
          body: payload.body,
          icon: payload.icon,
          badge: "./icon-maskable-192.png",
          tag: payload.tag,
          renotify: true,
          vibrate: [110, 55, 110],
          data: payload.data
        });
        return true;
      }
    } catch (e) {
      if (navigator.serviceWorker && navigator.serviceWorker.controller) {
        navigator.serviceWorker.controller.postMessage(payload);
      }
    }
    return false;
  }

  /* 3. Optional VAPID Web Push Subscription Sync (Supabase + Apps Script) */
  async function subscribeDeviceToWebPushIfConfigured() {
    if (!hasNotifApi() || Notification.permission !== "granted") return;
    const vapidKey = String(window._fpVapidPublicKeyV61 || localStorage.getItem("fp_vapid_pub_v61") || "").trim();
    if (vapidKey.length < 40) return;

    try {
      const reg = await navigator.serviceWorker.ready;
      if (!reg || !reg.pushManager) return;
      let sub = await reg.pushManager.getSubscription();
      if (!sub) {
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(vapidKey)
        });
      }
      if (!sub) return;
      const subJson = sub.toJSON();
      const prof = (window.fpVadSambad && window.fpVadSambad.getProfile) ? (window.fpVadSambad.getProfile() || {}) : {};
      const dist = document.getElementById("dist")?.value || "Jaipur";
      const st = (typeof stateCode !== "undefined" && stateCode) ? stateCode : "RJ";
      const platform = (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) ? "Installed PWA" : "Mobile Web";

      const row = {
        endpoint: subJson.endpoint,
        p256dh: (subJson.keys && subJson.keys.p256dh) || "",
        auth: (subJson.keys && subJson.keys.auth) || "",
        user_uid: prof.uid || localStorage.getItem("fp_vs_uid_v17") || "anon",
        user_handle: prof.username || "",
        state: st,
        district: dist,
        platform: platform,
        updated_at: new Date().toISOString()
      };

      const sbRaw = localStorage.getItem("fp_supabase_media_cfg_v42");
      const sb = sbRaw ? JSON.parse(sbRaw) : null;
      if (sb && sb.url && sb.anonKey) {
        const hdrs = {
          "apikey": sb.anonKey,
          "Content-Type": "application/json",
          "Prefer": "resolution=merge-duplicates"
        };
        if (String(sb.anonKey).startsWith("eyJ")) hdrs["Authorization"] = "Bearer " + sb.anonKey;
        fetch(`${sb.url}/rest/v1/fp_push_subscriptions`, {
          method: "POST", headers: hdrs, body: JSON.stringify(row)
        }).catch(() => {});
      }

      window.fpVadSambad?.postGas?.({ action: "push_sub_save", sub: row }, 9000);
    } catch (e) {}
  }

  /* 4. Request Permission on Explicit User Tap & Send Confirmation Tray Alert */
  async function requestMobileAlertsOptIn() {
    const hi = isHi();
    if (isIosNonStandalone()) {
      if (typeof showToast === "function") {
        showToast(hi
          ? "📲 iPhone पर अलर्ट पाने हेतु नीचे Share → 'Add to Home Screen' दबाएं"
          : "📲 On iPhone, tap Share → 'Add to Home Screen' first to enable notifications");
      }
      return;
    }
    if (!hasNotifApi()) {
      if (typeof showToast === "function") {
        showToast(hi ? "⚠️ फ़ोन नोटिफ़िकेशन हेतु Chrome में खोलें या ऐप इंस्टॉल करें" : "⚠️ Open in Chrome or Install App for phone notifications");
      }
      return;
    }
    const perm = await Notification.requestPermission();
    renderOptInBannerInBellSheet();
    syncMessengerHeaderPushBtn();
    if (perm === "granted") {
      prefs.enabled = true;
      savePrefs();
      subscribeDeviceToWebPushIfConfigured();
      await dispatchNativeMobileNotification({
        category: "test",
        forceForeground: true,
        tag: "fp_welcome_push",
        title: hi ? "🌾 फ़सल पन्ना मोबाइल अलर्ट चालू!" : "🌾 Fasal Panna Mobile Alerts Active!",
        body: hi
          ? "अब नए चैट संदेश, फ़सल सवालों के जवाब और मंडी अलर्ट सीधे आपके फ़ोन पर दिखेंगे।"
          : "You will now receive direct messages, crop replies & regional Mandi alerts on your phone.",
        data: { url: "./?tab=vad" }
      });
    } else if (perm === "denied" && typeof showToast === "function") {
      showToast(hi
        ? "ℹ️ ब्राउज़र सेटिंग्स (🔒 URL बार आइकन) से Notifications को Allow करें"
        : "ℹ️ Tap the 🔒 icon in your browser address bar to Allow Notifications");
    }
  }

  /* 5. Mount Opt-In & Category Controls Inside Bell Sheet (#rtNotifSheet) & Messenger (#fpPeerHubModal) */
  function syncMessengerHeaderPushBtn() {
    const lhdr = document.querySelector("#fpPeerHubModal .fp-ph-lhdr > div:last-child");
    if (!lhdr || isIosNonStandalone() || !hasNotifApi()) return;
    let btn = document.getElementById("v61PhPushBtn");
    if (Notification.permission === "granted") {
      if (btn) btn.remove();
      return;
    }
    if (!btn) {
      btn = document.createElement("button");
      btn.type = "button";
      btn.id = "v61PhPushBtn";
      btn.className = "fp-ph-iconbtn";
      btn.title = isHi() ? "चैट मोबाइल अलर्ट चालू करें" : "Enable Mobile Chat Alerts";
      btn.textContent = "🔔";
      btn.addEventListener("click", requestMobileAlertsOptIn);
      lhdr.insertBefore(btn, lhdr.firstChild);
    }
  }

  function renderOptInBannerInBellSheet() {
    if (renderingOptInBar) return;
    const paneAct = document.getElementById("rtPaneActivity");
    if (!paneAct) return;
    renderingOptInBar = true;
    try {
      const hi = isHi();
      let box = document.getElementById("v61PhonePushBar");
      if (!box) {
        box = document.createElement("div");
        box.id = "v61PhonePushBar";
        box.style.cssText = "margin:0 0 9px;padding:9px 11px;border-radius:13px;border:1px solid #a7f3d0;background:linear-gradient(135deg,#ecfdf5,#f8fafc);font-size:.74rem";
        paneAct.insertBefore(box, paneAct.firstChild);
      }

      const perm = hasNotifApi() ? Notification.permission : "unsupported";
      if (isIosNonStandalone()) {
        box.innerHTML = `<div style="font-weight:850;color:#065f46">📲 ${hi ? "iPhone होम-स्क्रीन अलर्ट:" : "iPhone Lock-Screen Alerts:"} <span style="font-weight:650;color:#334155">${hi ? "Share → Add to Home Screen से ऐप इंस्टॉल करें।" : "Tap Share → Add to Home Screen to enable push."}</span></div>`;
        return;
      }
      if (perm !== "granted") {
        box.innerHTML = `
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
            <div style="min-width:0;flex:1">
              <strong style="color:#064e3b;display:block">📲 ${hi ? "मोबाइल फ़ोन नोटिफ़िकेशन चालू करें" : "Get Alerts on Your Mobile Phone"}</strong>
              <span style="font-size:.68rem;color:#475569">${perm === "denied"
                ? (hi ? "ब्राउज़र 🔒 आइकन से Notifications Allow करें" : "Blocked in browser — tap 🔒 in URL bar to Allow")
                : (hi ? "नए चैट संदेश, सवालों के जवाब और मंडी/मौसम चेतावनी तुरंत पाएं" : "Instant DMs, crop question replies & regional frost/Mandi alerts")}</span>
            </div>
            ${(perm !== "denied" && perm !== "unsupported") ? `<button type="button" id="v61EnablePushBtn" style="height:31px;padding:0 13px;border:none;border-radius:999px;background:#059669;color:#fff;font-size:.73rem;font-weight:900;cursor:pointer;flex-shrink:0">🔔 ${hi ? "चालू करें" : "Enable"}</button>` : ""}
          </div>`;
        box.querySelector("#v61EnablePushBtn")?.addEventListener("click", requestMobileAlertsOptIn);
        return;
      }

      const pillStyle = on => `height:25px;padding:0 9px;border-radius:999px;font-size:.67rem;font-weight:800;cursor:pointer;border:1px solid ${on ? "#059669" : "#cbd5e1"};background:${on ? "#059669" : "#fff"};color:${on ? "#fff" : "#475569"}`;
      box.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;margin-bottom:6px">
          <strong style="color:#065f46">🟢 ${hi ? "फ़ोन अलर्ट सक्रिय" : "Phone Alerts Active"} ${!prefs.enabled ? `(${hi ? "म्यूट" : "Muted"})` : ""}</strong>
          <div style="display:flex;gap:5px">
            <button type="button" id="v61TestPushBtn" style="height:25px;padding:0 9px;border-radius:999px;border:1px solid #10b981;background:#fff;color:#065f46;font-size:.67rem;font-weight:850;cursor:pointer">📲 ${hi ? "टेस्ट अलर्ट" : "Test on Phone"}</button>
            <button type="button" id="v61MutePushBtn" style="height:25px;padding:0 8px;border-radius:999px;border:1px solid #cbd5e1;background:#fff;color:#475569;font-size:.66rem;font-weight:800;cursor:pointer">${prefs.enabled ? (hi ? "म्यूट" : "Mute") : (hi ? "अनम्यूट" : "Unmute")}</button>
          </div>
        </div>
        <div style="display:flex;gap:5px;flex-wrap:wrap">
          <button type="button" data-v61-cat="dm" style="${pillStyle(prefs.dm)}">✉️ ${hi ? "चैट संदेश" : "Chats"}</button>
          <button type="button" data-v61-cat="social" style="${pillStyle(prefs.social)}">💬 ${hi ? "जवाब व लाइक्स" : "Replies & Likes"}</button>
          <button type="button" data-v61-cat="agri" style="${pillStyle(prefs.agri)}">🚨 ${hi ? "मंडी व मौसम" : "Mandi & Weather"}</button>
        </div>`;

      box.querySelector("#v61TestPushBtn")?.addEventListener("click", () => {
        prefs.enabled = true; savePrefs();
        dispatchNativeMobileNotification({
          category: "test",
          forceForeground: true,
          tag: "fp_manual_test_" + Date.now(),
          title: hi ? "✅ फ़सल पन्ना टेस्ट नोटिफ़िकेशन" : "✅ Fasal Panna Phone Alert Working!",
          body: hi ? "आपका मोबाइल फ़ोन रियल-टाइम अपडेट पाने के लिए तैयार है।" : "Your phone is connected for real-time Fasal Panna activity alerts.",
          data: { url: "./?tab=vad" }
        });
      });
      box.querySelector("#v61MutePushBtn")?.addEventListener("click", () => {
        prefs.enabled = !prefs.enabled; savePrefs(); renderOptInBannerInBellSheet();
      });
      box.querySelectorAll("[data-v61-cat]").forEach(b => {
        b.addEventListener("click", () => {
          const k = b.getAttribute("data-v61-cat");
          prefs[k] = !prefs[k]; savePrefs(); renderOptInBannerInBellSheet();
        });
      });
    } finally {
      Promise.resolve().then(() => { renderingOptInBar = false; });
    }
  }

  /* 6. Hook Live In-App Notifications, DMs, Regional Alerts & Admin Broadcasts */
  function hookLiveNotificationStreams() {
    const origPush = window.fpPushLiveNotification;
    if (typeof origPush === "function" && !origPush._v61Wrapped) {
      const wrapped = function(item) {
        const res = origPush.apply(this, arguments);
        syncAppIconBadgeCount();
        if (item && item.id) {
          const hi = isHi();
          const body = hi ? (item.hi || item.en || "") : (item.en || item.hi || "");
          const cat = item.kind === "dm" ? "dm" : (item.kind === "regional_alert" ? "agri" : "social");
          dispatchNativeMobileNotification({
            category: cat,
            tag: "fp_item_" + (item.postId || item.actorHandle || item.id),
            title: `${item.icon || "🌾"} ${item.actorName || "Fasal Panna"}`,
            body: body,
            icon: item.actorAvatar || "./icon-192.png",
            data: {
              url: item.postId ? `./?tab=vad#post=${item.postId}` : "./?tab=vad",
              kind: item.kind || "activity",
              postId: item.postId || "",
              actorHandle: item.actorHandle || "",
              actorUid: item.actorUid || ""
            }
          });
        }
        return res;
      };
      wrapped._v61Wrapped = true;
      window.fpPushLiveNotification = wrapped;
    }

    const attachWs = () => {
      const ws = window._fpPrimaryRealtimeWs;
      if (!ws || (ws.readyState !== 0 && ws.readyState !== 1) || v61WsHooked === ws) return;
      v61WsHooked = ws;
      ws.addEventListener("message", ev => {
        let pkt = null;
        try { pkt = JSON.parse(ev.data); } catch (e) {}
        if (!pkt || pkt.event !== "broadcast" || !pkt.payload) return;
        const bEv = pkt.payload.event;
        const d = pkt.payload.payload || {};

        if (bEv === "dm_new" && d.msg) {
          const me = window.fpVadSambad?.getProfile?.();
          const fH = String(d.msg.fromHandle || "").toLowerCase().replace(/^['@]+/, "");
          const tH = String(d.msg.toHandle || "").toLowerCase().replace(/^['@]+/, "");
          if (me && ((me.username && tH === me.username) || (me.uid && d.msg.toUid === me.uid)) && fH !== me.username) {
            const hi = isHi();
            const cleanTxt = String(d.msg.text || "").startsWith("[[FP_")
              ? (hi ? "📎 नया मीडिया/फ़सल कार्ड भेजा" : "📎 Sent an attachment")
              : String(d.msg.text || "").slice(0, 140);
            dispatchNativeMobileNotification({
              category: "dm",
              tag: "fp_dm_" + fH,
              title: `✉️ ${d.msg.fromName || ("@" + fH)}`,
              body: cleanTxt,
              icon: d.msg.fromAvatar || "./icon-192.png",
              data: { url: "./?tab=vad", kind: "dm", actorHandle: fH, actorUid: d.msg.fromUid || "" }
            });
          }
        } else if (bEv === "push_broadcast_v61" && d.title) {
          const mySt = ((typeof stateCode !== "undefined" && stateCode) ? stateCode : "RJ").toUpperCase();
          const myDist = (document.getElementById("dist")?.value || "Jaipur").toLowerCase();
          const stOk = !d.targetState || d.targetState === "ALL" || d.targetState.toUpperCase() === mySt;
          const distOk = !d.targetDistricts || d.targetDistricts.toUpperCase() === "ALL" || d.targetDistricts.toLowerCase().includes(myDist);
          if (stOk && distOk) {
            const hi = isHi();
            dispatchNativeMobileNotification({
              category: "agri",
              forceForeground: true,
              tag: "fp_bcast_" + (d.id || Date.now()),
              title: hi ? (d.titleHi || d.title) : d.title,
              body: hi ? (d.bodyHi || d.body || "") : (d.body || ""),
              data: { url: "./?tab=vad", kind: "regional_alert", ctaTarget: d.ctaTarget || "" }
            });
          }
        }
      });
    };
    attachWs();
    window.addEventListener("fp-primary-ws-open", () => setTimeout(attachWs, 60));

    if (navigator.serviceWorker) {
      navigator.serviceWorker.addEventListener("message", ev => {
        const msg = ev.data || {};
        if (msg.type !== "FP_NOTIF_CLICK_JUMP" || !msg.data) return;
        const d = msg.data;
        if (d.kind === "dm" && (d.actorHandle || d.actorUid)) {
          const peer = window.fpVadSambad?.findPeer?.(d.actorHandle || d.actorUid) || { uid: d.actorUid, username: d.actorHandle, name: "@" + d.actorHandle };
          window.fpOpenDirectChatWith?.(peer);
        } else if (d.postId && window.fpVadSambad?.focusPost) {
          window.fpVadSambad.focusPost(d.postId, true);
        } else if (d.ctaTarget && d.ctaTarget.startsWith("sheet:") && typeof openSheet === "function") {
          openSheet(d.ctaTarget.split(":")[1]);
        } else if (d.ctaTarget && d.ctaTarget.startsWith("crop:") && typeof selectCrop === "function") {
          if (window.fpSwitchVertical) window.fpSwitchVertical("crop");
          selectCrop(d.ctaTarget.split(":")[1]);
        } else if (d.ctaTarget === "tab:news" && window.fpSwitchVertical) {
          window.fpSwitchVertical("news");
        }
      });
    }

    window.addEventListener("fp-post-published-live", () => {
      if (hasNotifApi() && Notification.permission === "default" && !sessionStorage.getItem("fp_push_nudged_v61")) {
        sessionStorage.setItem("fp_push_nudged_v61", "1");
        setTimeout(() => {
          window.openUnifiedNotificationHub?.("activity");
        }, 1400);
      }
    });
  }

  if (window.fetch && !window.fetch._v61PushMetaHook) {
    const origFetch = window.fetch.bind(window);
    window.fetch = async function(input, init) {
      const res = await origFetch(input, init);
      const urlStr = typeof input === "string" ? input : ((input && input.url) || "");
      if (urlStr.includes("script.google.com") && (urlStr.includes("growth_bundle") || urlStr.includes("vs_feed"))) {
        res.clone().json().then(j => {
          if (j && j.vapidPublicKey) {
            window._fpVapidPublicKeyV61 = j.vapidPublicKey;
            try { localStorage.setItem("fp_vapid_pub_v61", j.vapidPublicKey); } catch (e) {}
            subscribeDeviceToWebPushIfConfigured();
          }
          if (j && Array.isArray(j.regionalAlerts)) {
            const mySt = ((typeof stateCode !== "undefined" && stateCode) ? stateCode : "RJ").toUpperCase();
            const myDist = (document.getElementById("dist")?.value || "Jaipur").toLowerCase();
            j.regionalAlerts.forEach(a => {
              if (!a || !a.id || seenAlertIds[a.id]) return;
              seenAlertIds[a.id] = 1;
              try { localStorage.setItem(SEEN_ALERTS_KEY, JSON.stringify(seenAlertIds)); } catch (e) {}
              const stOk = !a.targetState || a.targetState === "ALL" || a.targetState === mySt;
              const distOk = !a.targetDistricts || a.targetDistricts.toUpperCase() === "ALL" || a.targetDistricts.toLowerCase().includes(myDist);
              if (stOk && distOk && a.severity === "critical") {
                const hi = isHi();
                dispatchNativeMobileNotification({
                  category: "agri",
                  tag: "fp_reg_" + a.id,
                  title: hi ? (a.titleHi || a.titleEn) : a.titleEn,
                  body: hi ? (a.msgHi || a.msgEn || "") : (a.msgEn || ""),
                  data: { url: "./?tab=vad", kind: "regional_alert", ctaTarget: a.ctaTarget || "sheet:weatherSheet" }
                });
              }
            });
          }
        }).catch(() => {});
      }
      return res;
    };
    window.fetch._v61PushMetaHook = true;
  }

  window.fpMobileAlertsV61 = {
    requestOptIn: requestMobileAlertsOptIn,
    notify: dispatchNativeMobileNotification,
    syncBadge: syncAppIconBadgeCount
  };

  function bootV61() {
    hookLiveNotificationStreams();
    syncAppIconBadgeCount();
    syncMessengerHeaderPushBtn();
    if (hasNotifApi() && Notification.permission === "granted") {
      subscribeDeviceToWebPushIfConfigured();
    }
    const notifSheet = document.getElementById("rtNotifSheet");
    if (notifSheet && typeof MutationObserver !== "undefined") {
      new MutationObserver(() => {
        if (notifSheet.classList.contains("open") && !renderingOptInBar) renderOptInBannerInBellSheet();
        syncAppIconBadgeCount();
      }).observe(notifSheet, { attributes: true, attributeFilter: ["class"], childList: true });
    }
    const phModal = document.getElementById("fpPeerHubModal");
    if (phModal && typeof MutationObserver !== "undefined") {
      new MutationObserver(() => {
        if (phModal.classList.contains("open")) syncMessengerHeaderPushBtn();
      }).observe(phModal, { attributes: true, attributeFilter: ["class"] });
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => setTimeout(bootV61, 260));
  else setTimeout(bootV61, 260);
})();


/* =======================================================================
   FASAL PANNA v64.2 — HIDDEN USER & POST RECOVERY STUDIO, IN-APP UNHIDE
   BANNER, PROFILE UNBLOCK TOGGLE & ACCIDENTAL-HIDE CONFIRMATION GUARD
   ======================================================================= */
(function initFasalPannaV641HiddenDataRecoveryAndBlockGuard() {
  const SAFE_ENG_SUBS = new Set([
    "liked", "pinned", "followed", "saved", "voted",
    "polls", "commentLikes", "cmtLiked", "reactions"
  ]);
  const LEDGER_KEY  = "fp_hidden_ledger_v641";
  const RESYNC_FLAG = "fp_force_cloud_resync_v641";

  function isHi() {
    if (window.fpIndicLang && typeof window.fpIndicLang.getMeta === "function") {
      return window.fpIndicLang.getMeta().base === "hi";
    }
    return (typeof lang !== "undefined" && lang === "hi");
  }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function normHandle(raw) {
    return String(raw || "").trim().toLowerCase().replace(/^@+/, "");
  }

  function getEngageKeysInStorage() {
    const keys = new Set(["fp_vs_engaged_v18", "fp_vs_engaged_v17"]);
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i) || "";
        if (/^fp_vs_engaged/i.test(k)) keys.add(k);
      }
    } catch (e) {}
    return Array.from(keys);
  }

  /* Build a rich lookup of known peers from Directory, Likes, Views, Posts & DMs */
  function buildKnownPeerLookup() {
    const byId = {};
    const register = (uid, handle, name, avatar, role, loc) => {
      const u = String(uid || "").trim();
      const h = normHandle(handle);
      if (!u && !h) return;
      const rec = {
        uid: u,
        handle: h,
        name: String(name || (h ? "@" + h : u) || "Community Member").trim(),
        avatar: String(avatar || "./icon-192.png"),
        role: String(role || "Member"),
        location: String(loc || "")
      };
      if (u) {
        if (!byId[u] || byId[u].name.startsWith("@") || byId[u].name === u) byId[u] = rec;
      }
      if (h) {
        if (!byId[h] || byId[h].name.startsWith("@") || byId[h].name === h) byId[h] = rec;
      }
    };

    try {
      const ledger = JSON.parse(localStorage.getItem(LEDGER_KEY) || "{}") || {};
      Object.values(ledger).forEach(p => p && register(p.uid, p.handle, p.name, p.avatar, p.role, p.location));
    } catch (e) {}

    const peers = (window.fpVadSambad && window.fpVadSambad.getPeers) ? window.fpVadSambad.getPeers() : [];
    (peers || []).forEach(p => p && register(p.uid, p.username, p.name, p.avatar, p.role, p.location));

    try {
      const dir = JSON.parse(localStorage.getItem("fp_vs_directory_v26") || "[]") || [];
      dir.forEach(p => p && register(p.uid, p.username, p.name, p.avatar, p.role, p.location));
    } catch (e) {}

    const posts = (window.fpVadSambad && window.fpVadSambad.getPosts) ? window.fpVadSambad.getPosts() : [];
    (posts || []).forEach(p => {
      if (p) register(p.uid, p.username, p.authorName, p.authorAvatar, p.role, p.location);
      (p?.comments || []).forEach(c => c && register(c.uid, c.username, c.authorName, c.authorAvatar, c.role, ""));
    });

    ["fp_post_likes_map_v54", "fp_post_views_map_v56"].forEach(k => {
      try {
        const mp = JSON.parse(localStorage.getItem(k) || "{}") || {};
        Object.values(mp).forEach(postMap => {
          Object.values(postMap || {}).forEach(actor => {
            if (actor && !actor.isGuest) {
              register(actor.uid, actor.handle || actor.key, actor.name, actor.avatar, actor.role, actor.district);
            }
          });
        });
      } catch (e) {}
    });

    try {
      const dms = JSON.parse(localStorage.getItem("fp_vs_dms_v22") || "[]") || [];
      dms.forEach(m => {
        if (m) {
          register(m.fromUid, m.fromHandle, m.fromName, m.fromAvatar, "Member", "");
          register(m.toUid, m.toHandle, m.toName, "", "Member", "");
        }
      });
    } catch (e) {}

    return byId;
  }

  /* Scan all localStorage structures where fp-community.js stores hidden/blocked users or posts */
  function scanHiddenItems() {
    const lookup = buildKnownPeerLookup();
    const userTokens = new Set();
    const postTokens = new Set();

    const classifyToken = (tok, keyHint) => {
      const clean = String(tok || "").trim();
      if (!clean || clean === "sentinel") return;
      const isPostId = /^vs_p|^post_|^p_/i.test(clean) || (/post|deleted/i.test(keyHint) && !/^vsu_|^fp_u/i.test(clean) && !clean.includes("."));
      if (isPostId) postTokens.add(clean);
      else userTokens.add(clean);
    };

    getEngageKeysInStorage().forEach(ek => {
      try {
        const eng = JSON.parse(localStorage.getItem(ek) || "{}") || {};
        Object.keys(eng).forEach(sub => {
          if (SAFE_ENG_SUBS.has(sub)) return;
          const val = eng[sub];
          if (Array.isArray(val)) {
            val.forEach(v => classifyToken(v, sub));
          } else if (val && typeof val === "object") {
            Object.keys(val).forEach(id => { if (val[id]) classifyToken(id, sub); });
          }
        });
      } catch (e) {}
    });

    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i) || "";
        if (k === "fp_bi_ignored_uids_v62" || k === LEDGER_KEY) continue;
        if (/^fp_(?:vs_)?[a-z0-9_]*(?:block|blocked|hide|hidden|mute|muted|quarantin|suppress)/i.test(k)) {
          const parsed = JSON.parse(localStorage.getItem(k) || "null");
          if (Array.isArray(parsed)) parsed.forEach(v => classifyToken(v, k));
          else if (parsed && typeof parsed === "object") {
            Object.keys(parsed).forEach(id => { if (parsed[id]) classifyToken(id, k); });
          }
        }
      }
    } catch (e) {}

    try {
      const delArr = JSON.parse(localStorage.getItem("fp_vs_deleted_v22") || "[]") || [];
      delArr.forEach(pid => { if (pid) postTokens.add(String(pid)); });
    } catch (e) {}

    const groupedUsers = [];
    const seenCanonical = new Set();
    userTokens.forEach(tok => {
      const cleanH = normHandle(tok);
      const info = lookup[tok] || lookup[cleanH] || null;
      const canon = info ? (info.uid || info.handle || tok) : tok;
      if (seenCanonical.has(canon)) {
        const ex = groupedUsers.find(g => g.canon === canon);
        if (ex && !ex.tokens.includes(tok)) ex.tokens.push(tok);
        return;
      }
      seenCanonical.add(canon);
      const allToks = Array.from(new Set([
        tok,
        cleanH,
        cleanH ? "@" + cleanH : "",
        info?.uid || "",
        info?.handle || "",
        info?.handle ? "@" + info.handle : ""
      ].filter(Boolean)));
      groupedUsers.push({
        canon: canon,
        tokens: allToks,
        name: info?.name || (cleanH ? "@" + cleanH : tok),
        handle: info?.handle || cleanH,
        avatar: info?.avatar || "./icon-192.png",
        role: info?.role || "Member",
        location: info?.location || ""
      });
    });

    return {
      users: groupedUsers,
      posts: Array.from(postTokens),
      total: groupedUsers.length + postTokens.size
    };
  }

  function isPeerHidden(uid, handle) {
    const st = scanHiddenItems();
    const u = String(uid || "").trim();
    const h = normHandle(handle);
    return st.users.some(item =>
      item.tokens.some(t => (u && t === u) || (h && normHandle(t) === h))
    );
  }

  /* Non-destructively unhide a specific user, hidden posts, or ALL hidden items */
  function restoreHiddenData(opts) {
    const o = opts || { all: true };
    const matchTok = raw => {
      if (o.all) return true;
      const s = String(raw || "").trim();
      const sh = normHandle(s);
      return (o.tokens || []).some(t => t === s || (normHandle(t) && normHandle(t) === sh));
    };

    getEngageKeysInStorage().forEach(ek => {
      try {
        const eng = JSON.parse(localStorage.getItem(ek) || "{}") || {};
        Object.keys(eng).forEach(sub => {
          if (SAFE_ENG_SUBS.has(sub)) return;
          const val = eng[sub];
          if (Array.isArray(val)) {
            eng[sub] = val.filter(v => !matchTok(v));
          } else if (val && typeof val === "object") {
            Object.keys(val).forEach(id => { if (matchTok(id)) delete val[id]; });
          }
        });
        localStorage.setItem(ek, JSON.stringify(eng));
      } catch (e) {}
    });

    try {
      const lsKeys = [];
      for (let i = 0; i < localStorage.length; i++) lsKeys.push(localStorage.key(i) || "");
      lsKeys.forEach(k => {
        if (k === "fp_bi_ignored_uids_v62" || k === LEDGER_KEY) return;
        if (!/^fp_(?:vs_)?[a-z0-9_]*(?:block|blocked|hide|hidden|mute|muted|quarantin|suppress)/i.test(k)) return;
        if (o.all) { localStorage.removeItem(k); return; }
        const parsed = JSON.parse(localStorage.getItem(k) || "null");
        if (Array.isArray(parsed)) {
          localStorage.setItem(k, JSON.stringify(parsed.filter(v => !matchTok(v))));
        } else if (parsed && typeof parsed === "object") {
          Object.keys(parsed).forEach(id => { if (matchTok(id)) delete parsed[id]; });
          localStorage.setItem(k, JSON.stringify(parsed));
        }
      });
    } catch (e) {}

    if (o.all || o.restorePosts) {
      try {
        if (o.all || !o.postId) localStorage.removeItem("fp_vs_deleted_v22");
        else {
          const delArr = JSON.parse(localStorage.getItem("fp_vs_deleted_v22") || "[]") || [];
          localStorage.setItem("fp_vs_deleted_v22", JSON.stringify(delArr.filter(id => id !== o.postId)));
        }
      } catch (e) {}
    }

    /* Purge filtered local post snapshot so fresh cloud feed restores every hidden post */
    try {
      localStorage.removeItem("fp_vs_posts_v26");
      sessionStorage.setItem(RESYNC_FLAG, "1");
    } catch (e) {}

    window.location.hash = "#tab=vad";
    window.location.reload();
  }

  function openHiddenRecoveryModal() {
    const hi = isHi();
    const st = scanHiddenItems();
    let modal = document.getElementById("fpHiddenRecoverySheet");
    if (!modal) {
      const wrap = document.createElement("div");
      wrap.style.display = "contents";
      wrap.innerHTML = `
        <div class="sheet-backdrop vs-pop-backdrop" id="fpHiddenRecoverySheet" onclick="if(event.target===this)this.classList.remove('open')">
          <div class="sheet vs-pop-box" style="max-width:440px!important;padding:0;overflow:hidden">
            <div class="vs-pop-hdr" style="background:linear-gradient(135deg,#064e3b,#047857)">
              <div>
                <h3 style="font-size:.93rem;font-weight:900;color:#fff" id="v641RecTitle">👁️ Hidden Users &amp; Posts</h3>
                <div style="font-size:.69rem;color:#a7f3d0;margin-top:2px" id="v641RecSub">Restore hidden members or posts to your feed</div>
              </div>
              <button type="button" class="vs-pop-close" onclick="document.getElementById('fpHiddenRecoverySheet').classList.remove('open')">✕</button>
            </div>
            <div id="v641RecBody" style="padding:13px 14px 15px;max-height:68vh;overflow-y:auto"></div>
          </div>
        </div>`;
      document.body.appendChild(wrap);
      modal = document.getElementById("fpHiddenRecoverySheet");
    }

    document.getElementById("v641RecTitle").textContent = hi ? "👁️ छुपे हुए सदस्य व पोस्ट (Unhide)" : "👁️ Hidden Users & Posts";
    document.getElementById("v641RecSub").textContent = hi
      ? "गलती से हाइड किए गए सदस्य और उनकी सभी पोस्ट वापस लाएं"
      : "Restore accidentally hidden members and all their posts";

    const body = document.getElementById("v641RecBody");
    const usersHtml = st.users.map((u, idx) => `
      <div style="display:flex;align-items:center;gap:10px;padding:9px 10px;border:1px solid #e2e8f0;border-radius:12px;margin-bottom:7px;background:#f8fafc">
        <img src="${esc(u.avatar)}" alt="" style="width:38px;height:38px;border-radius:50%;object-fit:cover;border:1.5px solid #10b981;flex-shrink:0">
        <div style="min-width:0;flex:1">
          <strong style="display:block;font-size:.82rem;color:#0f172a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(u.name)}</strong>
          <small style="display:block;font-size:.69rem;color:#2563eb;font-weight:750">${u.handle ? "@" + esc(u.handle) : esc(u.canon)}${u.location ? " • " + esc(u.location) : ""}</small>
        </div>
        <button type="button" data-v641-unhide-idx="${idx}" style="height:31px;padding:0 11px;border:none;border-radius:9px;background:#059669;color:#fff;font-size:.73rem;font-weight:850;cursor:pointer;flex-shrink:0">
          👁️ ${hi ? "अनहाइड" : "Unhide"}
        </button>
      </div>
    `).join("");

    const postsHtml = st.posts.length ? `
      <div style="margin-top:8px;padding:9px 11px;border:1px solid #fde68a;background:#fffbeb;border-radius:11px;font-size:.74rem;color:#92400e;display:flex;justify-content:space-between;align-items:center;gap:8px">
        <span>📝 ${st.posts.length} ${hi ? "छुपी/लोकल हटाई गई पोस्ट मिलीं" : "locally hidden post(s) found"}</span>
        <button type="button" id="v641RestorePostsOnlyBtn" style="height:28px;padding:0 10px;border:1px solid #f59e0b;border-radius:8px;background:#fff;color:#92400e;font-weight:850;font-size:.71rem;cursor:pointer">↺ ${hi ? "वापस लाएं" : "Restore"}</button>
      </div>` : "";

    body.innerHTML = `
      ${st.users.length ? usersHtml : `<div style="padding:14px;text-align:center;color:#64748b;font-size:.78rem;background:#f8fafc;border-radius:11px;border:1px dashed #cbd5e1">${hi ? "लोकल ब्लॉक सूची साफ़ है — नीचे बटन से क्लाउड की सभी पोस्ट री-सिंक करें।" : "No locally blocked @username listed — tap below to force-resync all live cloud posts."}</div>`}
      ${postsHtml}
      <button type="button" id="v641RestoreAllBtn" style="margin-top:12px;width:100%;height:41px;border:none;border-radius:11px;background:linear-gradient(135deg,#059669,#10b981);color:#fff;font-size:.82rem;font-weight:900;cursor:pointer;box-shadow:0 4px 12px rgba(5,150,105,.24)">
        ↺ ${hi ? "सभी छुपे सदस्य वापस लाएं व लाइव फ़ीड सिंक करें" : "Unhide All Users & Resync Live Cloud Feed"}
      </button>
    `;

    body.querySelectorAll("[data-v641-unhide-idx]").forEach(btn => {
      btn.addEventListener("click", () => {
        const item = st.users[Number(btn.getAttribute("data-v641-unhide-idx"))];
        if (item) restoreHiddenData({ all: false, tokens: item.tokens });
      });
    });
    document.getElementById("v641RestorePostsOnlyBtn")?.addEventListener("click", () => {
      restoreHiddenData({ all: false, tokens: [], restorePosts: true });
    });
    document.getElementById("v641RestoreAllBtn")?.addEventListener("click", () => restoreHiddenData({ all: true }));

    modal.classList.add("open");
  }

  window.fpOpenHiddenRecoveryStudio = openHiddenRecoveryModal;

  function syncRecoverySurfaces() {
    const hi = isHi();
    const st = scanHiddenItems();

    /* 1. Top-Right Avatar Quick Drawer (#upperQuickDrawer) */
    const uqdFoot = document.querySelector("#upperQuickDrawer .uqd-foot");
    if (uqdFoot && !document.getElementById("uqdHiddenMgrBtn")) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.id = "uqdHiddenMgrBtn";
      btn.className = "uqd-fbtn";
      btn.style.cssText = "grid-column: 1 / -1; margin-top: 4px; background: #fffbeb; border-color: #fde68a; color: #92400e; font-weight: 850";
      btn.addEventListener("click", () => {
        window.closeUpperQuickDrawer && window.closeUpperQuickDrawer();
        openHiddenRecoveryModal();
      });
      uqdFoot.appendChild(btn);
    }
    const qBtn = document.getElementById("uqdHiddenMgrBtn");
    if (qBtn) {
      const lbl = `${hi ? "छुपे सदस्य / पोस्ट वापस लाएं" : "Hidden Users & Posts"}${st.total > 0 ? ` (${st.total})` : ""}`;
      if (qBtn.getAttribute("data-lbl") !== lbl) {
        qBtn.setAttribute("data-lbl", lbl);
        qBtn.innerHTML = `👁️ <span>${esc(lbl)}</span>`;
      }
    }

    /* 2. Automatic 1-Tap Feed Recovery Pill right below Community Sub-Filter Strip whenever a user or post is hidden */
    const topBar = document.querySelector("#vadSambadStage .vs-top-stream-bar");
    let banner = document.getElementById("fpHiddenBannerV641");
    if (topBar && st.total > 0) {
      if (!banner) {
        banner = document.createElement("div");
        banner.id = "fpHiddenBannerV641";
        banner.style.cssText = "margin:6px 0 2px;padding:7px 11px;border-radius:11px;background:#fffbeb;border:1px solid #fcd34d;display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:.74rem;color:#92400e;font-weight:800";
        topBar.appendChild(banner);
      }
      const summary = st.users.length
        ? (hi ? `छुपे सदस्य: ${st.users.slice(0, 2).map(u => u.name).join(", ")}` : `Hidden on feed: ${st.users.slice(0, 2).map(u => u.name).join(", ")}`)
        : (hi ? `${st.posts.length} छुपी पोस्ट उपलब्ध` : `${st.posts.length} hidden post(s) restorable`);
      if (banner.getAttribute("data-sig") !== summary) {
        banner.setAttribute("data-sig", summary);
        banner.innerHTML = `
          <span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">🙈 ${esc(summary)}</span>
          <button type="button" id="fpHiddenBannerBtn" style="height:27px;padding:0 10px;border:none;border-radius:8px;background:#059669;color:#fff;font-size:.71rem;font-weight:850;cursor:pointer;flex-shrink:0">
            👁️ ${hi ? "वापस लाएं" : "Unhide"}
          </button>`;
        document.getElementById("fpHiddenBannerBtn")?.addEventListener("click", openHiddenRecoveryModal);
      }
    } else if (banner) {
      banner.remove();
    }

    /* 3. Convert Profile 🚫 button into 👁️ Unhide if viewing a hidden peer's profile */
    const blkBtn = document.getElementById("vsBlockMemBtn");
    const memHost = document.getElementById("vsMemberCardHost");
    if (blkBtn && memHost) {
      const h = memHost.getAttribute("data-v50-rendered") || "";
      const peer = (h && window.fpVadSambad?.findPeer) ? window.fpVadSambad.findPeer(h) : null;
      if (peer && isPeerHidden(peer.uid, h)) {
        blkBtn.style.width = "auto";
        blkBtn.style.padding = "0 10px";
        blkBtn.style.background = "#ecfdf5";
        blkBtn.style.borderColor = "#6ee7b7";
        blkBtn.style.color = "#065f46";
        blkBtn.textContent = hi ? "👁️ अनहाइड" : "👁️ Unhide";
        blkBtn.setAttribute("data-v641-is-hidden", "1");
      } else {
        blkBtn.removeAttribute("data-v641-is-hidden");
      }
    }
  }

  /* Capture-phase guard on #vsBlockMemBtn & post-menu block triggers */
  document.addEventListener("click", e => {
    const blkBtn = e.target.closest("#vsBlockMemBtn, [data-block-uid], [data-block-member], [data-hide-user]");
    if (!blkBtn) return;
    const hi = isHi();

    let h = document.getElementById("vsMemberCardHost")?.getAttribute("data-v50-rendered") || "";
    const attrUid = blkBtn.getAttribute("data-block-uid") || blkBtn.getAttribute("data-block-member") || blkBtn.getAttribute("data-hide-user") || "";
    const peer = (window.fpVadSambad?.findPeer)
      ? (window.fpVadSambad.findPeer(attrUid || h) || null)
      : null;
    if (!h && peer?.username) h = normHandle(peer.username);

    if (blkBtn.getAttribute("data-v641-is-hidden") === "1" || (peer && isPeerHidden(peer.uid, h))) {
      e.stopImmediatePropagation();
      e.preventDefault();
      restoreHiddenData({ all: false, tokens: [peer?.uid, attrUid, h, h ? "@" + h : ""].filter(Boolean) });
      return;
    }

    const label = peer?.name ? `${peer.name}${h ? " (@" + h + ")" : ""}` : (h ? "@" + h : "this member");
    const ok = window.confirm(
      hi
        ? `क्या आप ${label} की पोस्ट अपनी फ़ीड से छुपाना चाहते हैं?\n(आप प्रोफ़ाइल मेनू → 'छुपे सदस्य' से कभी भी 1-टैप में वापस ला सकते हैं)`
        : `Hide posts from ${label} on your feed?\n(You can unhide anytime in 1 tap from Profile Menu → Hidden Users & Posts.)`
    );
    if (!ok) {
      e.stopImmediatePropagation();
      e.preventDefault();
      return;
    }
    if (peer || attrUid || h) {
      try {
        const ledger = JSON.parse(localStorage.getItem(LEDGER_KEY) || "{}") || {};
        const key = peer?.uid || attrUid || h;
        ledger[key] = {
          uid: peer?.uid || attrUid || "",
          handle: h,
          name: peer?.name || h || attrUid,
          avatar: peer?.avatar || "./icon-192.png",
          role: peer?.role || "Member",
          location: peer?.location || ""
        };
        localStorage.setItem(LEDGER_KEY, JSON.stringify(ledger));
      } catch (err) {}
    }
    setTimeout(syncRecoverySurfaces, 140);
  }, true);

  function bootV641() {
    if ((window.location.hash || "").includes("unhide=all")) {
      restoreHiddenData({ all: true });
      return;
    }
    try {
      if (sessionStorage.getItem(RESYNC_FLAG) === "1") {
        sessionStorage.removeItem(RESYNC_FLAG);
        if (window.fpVadSambad?.fetchRemoteUsersLive) {
          window.fpVadSambad.fetchRemoteUsersLive("", () => {});
        }
        if (window.fpVadSambad?.postGas) {
          window.fpVadSambad.postGas({ action: "vs_feed", refresh: true }, 12000).then(() => {
            window.fpVadSambad?.refreshQuiet?.();
            window.fpVadSambad?.openFilter?.("all");
          }).catch(() => {});
        } else {
          window.fpVadSambad?.refreshQuiet?.();
        }
        setTimeout(() => {
          window.fpVadSambad?.openFilter?.("all");
          if (typeof showToast === "function") {
            showToast(isHi() ? "✓ छुपे सदस्य व उनकी सभी पोस्ट वापस आ गईं!" : "✓ Restored hidden user & synced live community posts!");
          }
        }, 550);
      }
    } catch (e) {}

    syncRecoverySurfaces();
    if (typeof MutationObserver !== "undefined") {
      let raf = 0;
      new MutationObserver(() => {
        if (raf) return;
        raf = requestAnimationFrame(() => { raf = 0; syncRecoverySurfaces(); });
      }).observe(document.body, { childList: true, subtree: true });
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => setTimeout(bootV641, 220));
  else setTimeout(bootV641, 220);
})();
