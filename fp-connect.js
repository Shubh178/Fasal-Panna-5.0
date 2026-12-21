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
  const VERTICAL_ORDER = ["crop", "news", "vad"];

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
    return (typeof lang !== "undefined" && lang === "hi") || (document.getElementById("langBtn")?.textContent?.trim() === "EN");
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
        document.getElementById("fpMiniMusicTxt").textContent = `${loadingSongId ? "⏳ " : "🔊 "}${playingSong.title} • ${playingSong.artist || ""}`;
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
    const me = getMyIdentityOrPrompt(true);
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

    const otherPeers = allPeers.filter(p => {
      if (me && p.uid === me.uid) return false;
      if (!q) return true;
      const h = window.fpVadSambad.normalizeHandle(p.username, p.name, p.uid);
      return `${h} ${p.name || ""} ${p.role || ""} ${p.position || ""} ${p.location || ""} ${p.crops || ""}`.toLowerCase().includes(q);
    });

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
      const subText = lastMsg
        ? lastMsg.text
        : `${p.position || p.role || "Member"}${p.crops ? " • 🌱 " + p.crops : ""}`;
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
    const modalHost = document.createElement("div"); modalHost.style.display = "contents";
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

    /* 2. Ensure #fpWorkspace Wraps #fpDeskLeftRail + .app + #fpDeskRightRail (Works on Fresh AND Cached HTML!) */
    const appEl = document.querySelector(".app");
    if (!appEl) return;

    let ws = document.getElementById("fpWorkspace");
    if (!ws) {
      ws = document.createElement("div");
      ws.id = "fpWorkspace";
      ws.className = "fp-workspace";
      appEl.parentNode.insertBefore(ws, appEl);
      ws.appendChild(appEl);
    }

    let leftRail = document.getElementById("fpDeskLeftRail");
    if (!leftRail) {
      leftRail = document.createElement("aside");
      leftRail.id = "fpDeskLeftRail";
      leftRail.className = "fp-desk-rail left";
      leftRail.setAttribute("aria-label", "Desktop Navigation");
      ws.insertBefore(leftRail, appEl);
    }

    let rightRail = document.getElementById("fpDeskRightRail");
    if (!rightRail) {
      rightRail = document.createElement("aside");
      rightRail.id = "fpDeskRightRail";
      rightRail.className = "fp-desk-rail right";
      rightRail.setAttribute("aria-label", "Live Market, Weather & Peers");
      ws.appendChild(rightRail);
    }

    if (!leftRail.hasChildNodes()) {
      renderDesktopRailsSkeleton(leftRail, rightRail);
    }
    document.body.classList.add("fp-desk-ready");
    syncDesktopSidebars();

    /* Enable smooth mouse-wheel horizontal scrolling on Crop Pill Rail & Topic Rails for Desktop users */
    ["cropBar", "vadTopicRail", "newsTopicRail"].forEach(rid => {
      const railEl = document.getElementById(rid);
      if (railEl && !railEl._fpWheelWired) {
        railEl._fpWheelWired = true;
        railEl.addEventListener("wheel", ev => {
          if (Math.abs(ev.deltaY) > Math.abs(ev.deltaX)) {
            ev.preventDefault();
            railEl.scrollLeft += ev.deltaY;
          }
        }, { passive: false });
      }
    });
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
    if (window._fpPanIndiaDeskBooted) return;
    window._fpPanIndiaDeskBooted = true;
    loadLanguageState();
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
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bootPanIndiaAndDesktop);
  else bootPanIndiaAndDesktop();
})();
