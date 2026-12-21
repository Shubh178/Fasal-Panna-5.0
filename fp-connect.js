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
   FASAL PANNA v31.0 — PRECISION AGRONOMY 23-LANGUAGE ENGINE & DESKTOP SYNC
   - Full-Content Alignment Across Mobile & 3-Column Desktop Workspace
   - Curated 40-Crop Botanical Glossary + Domain Context Disambiguator
   - Chemical Molecule, Brand, Hybrid, Dosage & Price Token Vault ({{n}})
   - Batched Client Cache + Pre-Translated Crop Deck + Silent Offline Fallback
   ======================================================================= */
(function initFasalPannaPanIndiaAndDesktopV31() {
  const DISPLAY_LANG_KEY = "fp_display_lang_v30";
  const TRANS_CACHE_KEY  = "fp_indic_cache_v31";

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

  /* 1. Curated UI & Desktop/Mobile Chrome Dictionary (Prevents Feed/Save/Tank/Scout Mistranslations) */
  const UI_DICT = {
    en: {
      title: "Fasal Panna", sub: "Smart Farming • 60w • Community", crop: "Crop Guide", news: "60w News", comm: "Community",
      feed: "Feed", reels: "Reels", peers: "Peers", msgs: "Messages", saved: "Saved", post: "Post", tr: "Translate", orig: "View Original",
      guide: "Guide", save: "Save", savedOn: "Saved", share: "Share", next: "Next", first: "First", source: "Source ↗", impact: "Impact:",
      follow: "+ Follow", following: "Following", reply: "Reply", readMore: "Read more",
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
      follow: "+ जुड़ें", following: "जुड़े", reply: "जवाब", readMore: "और पढ़ें",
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
      follow: "+ जोडा", following: "जोडलेले", reply: "उत्तर", readMore: "अधिक वाचा",
      vHdr: "मुख्य विभाग", wHdr: "कृषी कार्यक्षेत्र", nHdr: "60W बातम्या विभाग", cHdr: "समुदाय विभाग",
      mandi: "बाजारभाव व MSP", wx7: "७-दिवसीय फवारणी हवामान", sDeck: "जतन केलेली पाने", alerts: "थेट शेत अलर्ट", contrast: "खरखरीत सूर्यप्रकाश मोड",
      searchPh: "@username, ४० पिके, वाण शोधा...", pulseHdr: "बाजारभाव व फवारणी स्थिती", apmcLbl: "कृषी उत्पन्न बाजार समिती व MSP",
      wxWinLbl: "७-दिवसीय फवारणी हवामान अंदाज", peersHdr: "सक्रिय कृषी सहकारी", wireHdr: "60w कृषी-व्यवसाय बातम्या",
      qrTitle: "मोबाईलवर उघडा", qrSub: "ऑफलाइन शेती अ‍ॅपसाठी QR स्कॅन करा", seeAll: "सर्व पहा →", readAll: "वाचा →", view: "पहा",
      claimTitle: "@username निवडा", claimSub: "५ सेकंदांत प्रोफाइल →", createPost: "नवीन पोस्ट / रील", syncRss: "↻ ताज्या बातम्या",
      symLbl: "लक्षणे व नुकसान पातळी (ETL):", ipmLbl: "प्राथमिक एकात्मिक नियंत्रण (IPM):", lookLbl: "समान दिसणारी लक्षणे:", brandsLbl: "ब्रँड:"
    },
    gu: {
      title: "ફસલ પન્ના", sub: "સ્માર્ટ ખેતી • 60w • સમુદાય", crop: "પાક માર્ગદર્શિકા", news: "60w સમાચાર", comm: "સમુદાય",
      feed: "ફીડ", reels: "રીલ્સ", peers: "સાથીઓ", msgs: "સંદેશા", saved: "સેવ", post: "પોસ્ટ", tr: "અનુવાદ", orig: "મૂળ લખાણ",
      guide: "માર્ગદર્શિકા", save: "સેવ કરો", savedOn: "સેવ થયું", share: "શેર", next: "આગળ", first: "પ્રથમ પાનું", source: "મૂળ સ્ત્રોત ↗", impact: "મુખ્ય લાભ:",
      follow: "+ જોડાઓ", following: "જોડાયેલા", reply: "જવાબ", readMore: "વધુ વાંચો",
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
      follow: "+ ਜੁੜੋ", following: "ਜੁੜੇ", reply: "ਜਵਾਬ", readMore: "ਹੋਰ ਪੜ੍ਹੋ",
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
      follow: "+ যুক্ত হন", following: "যুক্ত", reply: "উত্তর", readMore: "আরও পড়ুন",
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
      follow: "+ ఫాలో", following: "ఫాలోయింగ్", reply: "రిప్లై", readMore: "మరింత చదవండి",
      vHdr: "ప్రధాన విభాగాలు", wHdr: "వ్యవసాయ వేదిక", nHdr: "60W వార్తా విభాగాలు", cHdr: "కమ్యూనిటీ వీక్షణలు",
      mandi: "మండి ధరలు & MSP", wx7: "7-రోజుల స్ప్రే వాతావరణం", sDeck: "సేవ్ చేసిన పేజీలు", alerts: "లైవ్ పంట హెచ్చరికలు", contrast: "ఎండ కాంట్రాస్ట్ మోడ్",
      searchPh: "@username, 40 పంటలు, వంగడాలు వెతకండి...", pulseHdr: "మార్కెట్ ధర & స్ప్రే స్థಿతి", apmcLbl: "మార్కెట్ యార్డ్ ధర & MSP",
      wxWinLbl: "7-రోజుల స్ప్రే వాతావరణ సమయం", peersHdr: "క్రియాశీల రైతు సభ్యులు", wireHdr: "60w అగ్రి-బిజినెస్ వార్తలు",
      qrTitle: "మొబైల్‌లో తెరవండి", qrSub: "ఆఫ్‌లైన్ యాప్ కోసం QR స్కాన్ చేయండి", seeAll: "అన్నీ చూడండి →", readAll: "చదవండి →", view: "చూడండి",
      claimTitle: "@username పొందండి", claimSub: "5 సెకన్లలో సెటప్ →", createPost: "కొత్త పోస్ట్ / రీల్", syncRss: "↻ తాజా వార్తలు",
      symLbl: "లక్షణాలు & ఆర్థిక నష్ట స్థాయి (ETL):", ipmLbl: "ప్రాథమిక సమగ్ర సస్యరక్షణ (IPM):", lookLbl: "పోలి ఉండే లక్షణాలు:", brandsLbl: "బ్రాండ్లు:"
    },
    ta: {
      title: "ஃபசல் பன்னா", sub: "ஸ்மார்ட் விவசாயம் • 60w • சமூகம்", crop: "பயிர் வழிகாட்டி", news: "60w செய்திகள்", comm: "சமூகம்",
      feed: "ஃபீட்", reels: "ரீல்ஸ்", peers: "உறுப்பினர்கள்", msgs: "செய்திகள்", saved: "சேமித்தவை", post: "பதிவு", tr: "மொழிபெயர்", orig: "மூல உரை",
      guide: "வழிகாட்டி", save: "சேமி", savedOn: "சேமிக்கப்பட்டது", share: "பகிர்", next: "அடுத்தது", first: "முதல் பக்கம்", source: "ஆதாரம் ↗", impact: "முக்கிய பயன்:",
      follow: "+ பின்தொடர்", following: "பின்தொடர்கிறீர்கள்", reply: "பதில்", readMore: "மேலும் படிக்க",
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
      follow: "+ ಅನುಸರಿಸಿ", following: "ಅನುಸರಿಸುತ್ತಿದ್ದೀರಿ", reply: "ಉತ್ತರ", readMore: "ಮತ್ತಷ್ಟು ಓದಿ",
      vHdr: "ಪ್ರಮುಖ ವಿಭಾಗಗಳು", wHdr: "ಕೃಷಿ ಕಾರ್ಯಕ್ಷೇತ್ರ", nHdr: "60W ಸುದ್ದಿ ವಿಭಾಗ", cHdr: "ಸಮುದಾಯ ನೋಟ",
      mandi: "ಮಂಡಿ ದರ & MSP", wx7: "7-ದಿನದ ಸ್ಪ್ರೇ ಹವಾಮಾನ", sDeck: "ಉಳಿಸಿದ ಪುಟಗಳು", alerts: "ಲೈವ್ ಬೆಳೆ ಎಚ್ಚರಿಕೆ", contrast: "ಬಿಸಿಲು ಮೋಡ್",
      searchPh: "@username, 40 ಬೆಳೆಗಳು, ತಳಿಗಳನ್ನು ಹುಡುಕಿ...", pulseHdr: "ಮಾರುಕಟ್ಟೆ ದರ & ಸ್ಪ್ರೇ ಸ್ಥಿತಿ", apmcLbl: "APMC ಮಂಡಿ ದರ & MSP",
      wxWinLbl: "7-ದಿನದ ಸಿಂಪಡಣೆ ಹವಾಮಾನ", peersHdr: "ಸಕ್ರಿಯ ಕೃಷಿ ಸದಸ್ಯರು", wireHdr: "60w ಕೃಷಿ-ವ್ಯವಹಾರ ಸುದ್ದಿ",
      qrTitle: "ಮೊಬೈಲ್‌ನಲ್ಲಿ ತೆರೆಯಿರಿ", qrSub: "ಆಫ್‌ಲೈನ್ ಆಪ್‌ಗಾಗಿ QR ಸ್ಕ್ಯಾನ್ ಮಾಡಿ", seeAll: "ಎಲ್ಲಾ ನೋಡಿ →", readAll: "ಓದಿ →", view: "ನೋಡಿ",
      claimTitle: "@username ಪಡೆಯಿರಿ", claimSub: "5 ಸೆಕೆಂಡ್ ಸೆಟಪ್ →", createPost: "ಹೊಸ ಪೋಸ್ಟ್ / ರೀಲ್", syncRss: "↻ ತಾಜಾ ಸುದ್ದಿ",
      symLbl: "ಲಕ್ಷಣಗಳು & ಆರ್ಥಿಕ ಹಾನಿ ಮಟ್ಟ (ETL):", ipmLbl: "ಪ್ರಾಥಮಿಕ ಸಮಗ್ರ ಹತೋಟಿ (IPM):", lookLbl: "ಹೋಲುವ ಲಕ್ಷಣಗಳು:", brandsLbl: "ಬ್ರ್ಯಾಂಡ್‌ಗಳು:"
    },
    ml: {
      title: "ഫസൽ പന്ന", sub: "സ്മാർട്ട് കൃഷി • 60w • കമ്മ്യൂണിറ്റി", crop: "വിള ഗൈഡ്", news: "60w വാർത്തകൾ", comm: "കമ്മ്യൂണിറ്റി",
      feed: "ഫീഡ്", reels: "റീൽസ്", peers: "അംഗങ്ങൾ", msgs: "സന്ദേശങ്ങൾ", saved: "സേവ്", post: "പോസ്റ്റ്", tr: "വിവർത്തനം", orig: "യഥാർത്ഥ രൂപം",
      guide: "ഗൈഡ്", save: "സേവ്", savedOn: "സേവ് ചെയ്തു", share: "ഷെയർ", next: "അടുത്തത്", first: "ആദ്യ പേജ്", source: "ഉറവിടം ↗", impact: "പ്രധാന നേട്ടം:",
      symLbl: "ലക്ഷണങ്ങളും പരിധിയും (ETL):", ipmLbl: "പ്രാഥമിക സംയോജിത നിയന്ത്രണം (IPM):", lookLbl: "സമാന ലക്ഷണങ്ങൾ:", brandsLbl: "ബ്രാൻഡുകൾ:"
    },
    or: {
      title: "ଫସଲ ପନ୍ନା", sub: "ସ୍ମାର୍ଟ ଚାଷ • 60w • ସମ୍ପ୍ରଦାୟ", crop: "ଫସଲ ଗାଇଡ୍", news: "60w ଖବର", comm: "ସମ୍ପ୍ରଦାୟ",
      feed: "ଫିଡ୍", reels: "ରିଲ୍ସ", peers: "ସାଥୀ", msgs: "ବାର୍ତ୍ତା", saved: "ସେଭ୍", post: "ପୋଷ୍ଟ", tr: "ଅନୁବାଦ", orig: "ମୂଳ ଲେଖା",
      guide: "ଗାଇଡ୍", save: "ସେଭ୍ କରନ୍ତୁ", savedOn: "ସେଭ୍ ହୋଇଛି", share: "ସେୟାର", next: "ପରବର୍ତ୍ତୀ", first: "ପ୍ରଥମ ପୃଷ୍ଠା", source: "ଉତ୍ସ ↗", impact: "ମୁଖ୍ୟ ଲାଭ:",
      symLbl: "ଲକ୍ଷଣ ଓ କ୍ଷତି ସୀମା (ETL):", ipmLbl: "ପ୍ରାଥମିକ ସମନ୍ୱିତ ପରିଚାଳନା (IPM):", lookLbl: "ସମାନ ଦିଶୁଥିବା ଲକ୍ଷଣ:", brandsLbl: "ବ୍ରାଣ୍ଡ:"
    },
    as: {
      title: "ফচল পান্না", sub: "স্মাৰ্ট কৃষি • 60w • সমুদায়", crop: "শস্য গাইড", news: "60w বাতৰি", comm: "সমুদায়",
      feed: "ফিড", reels: "ৰিলছ", peers: "সতীৰ্থ", msgs: "বাৰ্তা", saved: "ছেভ", post: "পোষ্ট", tr: "অনুবাদ", orig: "মূল পাঠ",
      guide: "গাইড", save: "ছেভ কৰক", savedOn: "ছেভ কৰা হৈছে", share: "শ্বেয়াৰ", next: "পৰৱৰ୍ତ୍ତী", first: "প্ৰথম পৃষ্ঠা", source: "উৎস ↗", impact: "মূল লাভালাভ:",
      symLbl: "লক্ষণ আৰু ক্ষতিৰ সীমা (ETL):", ipmLbl: "প্ৰাথমিক সমন্বিত ব্যৱস্থাপনা (IPM):", lookLbl: "একে ধৰণৰ লক্ষণ:", brandsLbl: "ব্ৰেণ্ড:"
    },
    ur: {
      title: "فصل پنہ", sub: "سمارٹ کھیتی • 60w • کمیونٹی", crop: "فصل گائیڈ", news: "60w خبریں", comm: "کمیونٹی",
      feed: "فیڈ", reels: "ریلز", peers: "ساتھی", msgs: "پیغامات", saved: "محفوظ", post: "پوسٹ", tr: "ترجمہ", orig: "اصل تحریر",
      guide: "مکمل گائیڈ", save: "محفوظ کریں", savedOn: "محفوظ شدہ", share: "شیئر", next: "اگلا", first: "پہلا صفحہ", source: "ماخذ ↗", impact: "اہم فائدہ:",
      symLbl: "علامات اور نقصان کی حد (ETL):", ipmLbl: "ابتدائی مربوط تدارک (IPM):", lookLbl: "ملتی جلتی علامات:", brandsLbl: "برانڈز:"
    }
  };

  /* 2. Verified 40-Crop Botanical Name Glossary (Eliminates "Gram -> 1g weight" & Crop Mistranslations) */
  const CROP_NAMES_INDIC = {
    wheat:       { mr: "गहू", gu: "ઘઉં", pa: "ਕਣਕ", bn: "গম", te: "గోధుమ", ta: "கோதுமை", kn: "ಗೋಧಿ", ml: "ഗോതമ്പ്", or: "ଗହମ", as: "ঘেঁহু", ur: "گندم" },
    paddy:       { mr: "भात (धान)", gu: "ડાંગર", pa: "ਝੋਨਾ", bn: "ধান", te: "వరి", ta: "நெல்", kn: "ಭತ್ತ", ml: "നെല്ല്", or: "ଧାନ", as: "ধান", ur: "دھان" },
    maize:       { mr: "मका", gu: "મકાઈ", pa: "ਮੱਕੀ", bn: "ভুট্টা", te: "మొక్కజొన్న", ta: "மக்காச்சோளம்", kn: "ಮೆಕ್ಕೆಜೋಳ", ml: "ചോളം", or: "ମକା", as: "মাকৈ", ur: "مکئی" },
    bajra:       { mr: "बाजरी", gu: "બાજરી", pa: "ਬਾજਰਾ", bn: "বাজরা", te: "సజ్జలు", ta: "கம்பு", kn: "ಸಜ್ಜೆ", ml: "കമ്പം", or: "ବାଜରା", as: "বাজৰা", ur: "باجرہ" },
    jowar:       { mr: "ज्वारी", gu: "જુવાર", pa: "ਜਵਾਰ", bn: "জোয়ার", te: "జొన్నలు", ta: "சோளம்", kn: "ಜೋಳ", ml: "മണിച്ചോളം", or: "ଜୁଆର", as: "জোৱাৰ", ur: "جوار" },
    barley:      { mr: "जव (बार्ली)", gu: "જવ", pa: "ਜੌਂ", bn: "যব", te: "బార్లీ", ta: "பார்லி", kn: "ಜವೆಗೋಧಿ", ml: "ബാർലി", or: "ଯବ", as: "যৱ", ur: "جو" },
    mustard:     { mr: "मोहरी", gu: "રાયડો", pa: "ਸਰ੍ਹੋਂ", bn: "সরিষা", te: "ఆవాలు", ta: "கடுகு", kn: "ಸಾಸಿವೆ", ml: "കടുക്", or: "ସୋରିଷ", as: "সৰিয়হ", ur: "سرسوں" },
    soybean:     { mr: "सोयाबीन", gu: "સોયાબીન", pa: "ਸੋਇਆਬੀਨ", bn: "সয়াবিন", te: "సోయాబీన్", ta: "சோயாபீன்", kn: "ಸೋಯಾಬೀನ್", ml: "സോയാബീൻ", or: "ସୋୟାବିନ୍", as: "চয়াবিন", ur: "سویابین" },
    groundnut:   { mr: "भुईमूग", gu: "મગફળી", pa: "ਮੂੰਗਫਲੀ", bn: "চিনাবাদাম", te: "వేరుశనగ", ta: "நிலக்கடலை", kn: "ಶೇಂಗಾ", ml: "നിലക്കടല", or: "ଚିନାବାଦାମ", as: "বাদাম", ur: "مونگ پھلی" },
    sesame:      { mr: "तीळ", gu: "તલ", pa: "ਤਿਲ", bn: "তিল", te: "నువ్వులు", ta: "எள்", kn: "ಎಳ್ಳು", ml: "എള്ള്", or: "ରାଶି", as: "তিল", ur: "تل" },
    castor:      { mr: "एरंडी", gu: "એરંડા", pa: "ਅਰਿੰਡ", bn: "রেড়ি", te: "ఆముదం", ta: "ஆமணக்கு", kn: "ಹರಳು", ml: "ആവണക്ക്", or: "ଜଡ଼ା", as: "এৰা", ur: "ارنڈی" },
    sunflower:   { mr: "सूर्यफूल", gu: "સૂર્યમુખી", pa: "ਸੂਰਜਮੁਖੀ", bn: "সূর্যমুখী", te: "పొద్దుతిరుగుడు", ta: "சூரியகாந்தி", kn: "ಸೂರ್ಯಕಾಂತಿ", ml: "സൂര്യകാന്തി", or: "ସୂର୍ଯ୍ୟମୁଖୀ", as: "সূৰ্যমুখী", ur: "سورج مکھی" },
    gram:        { mr: "हरभरा", gu: "ચણા", pa: "ਛੋਲੇ", bn: "ছোলা", te: "శనగలు", ta: "கொண்டைக்கடலை", kn: "ಕಡಲೆ", ml: "കടല", or: "ବୁଟ (ଚଣା)", as: "বুটমাহ", ur: "چنا" },
    tur:         { mr: "तूर", gu: "તુવેર", pa: "ਅਰਹਰ", bn: "অড়হর", te: "కందులు", ta: "துவரை", kn: "ತೊಗರಿ", ml: "തുവര", or: "ହରଡ଼", as: "অৰহৰ", ur: "ارہر (تور)" },
    moong:       { mr: "मूग", gu: "મગ", pa: "ਮੂੰਗੀ", bn: "মুগ", te: "పెసలు", ta: "பாசிப்பயறு", kn: "ಹೆಸರುಕಾಳು", ml: "ചെറുപയർ", or: "ମୁଗ", as: "মগু", ur: "مونگ" },
    urad:        { mr: "उडीद", gu: "અડદ", pa: "ਮਾਂਹ", bn: "মাষকলাই", te: "మినుములు", ta: "உளுந்து", kn: "ಉದ್ದು", ml: "ഉഴുന്ന്", or: "ବିରି", as: "মাটিমাহ", ur: "اڑد" },
    masoor:      { mr: "मसूर", gu: "મસૂર", pa: "ਮਸਰ", bn: "মসুর", te: "మసూర్ పప్పు", ta: "மைசூர் பருப்பு", kn: "ಮಸೂರ್ ಬೇಳೆ", ml: "മസൂർ പരിപ്പ്", or: "ମସୁର", as: "মচুৰ", ur: "مسور" },
    guar:        { mr: "गवार", gu: "ગુવાર", pa: "ਗੁਆਰ", bn: "গোয়ার", te: "గోరుచిక్కుడు", ta: "கொத்தவரங்காய்", kn: "ಗೋರಿಕಾಯಿ", ml: "കൊത്തമര", or: "ଗୁଆର", as: "গুৱাৰ", ur: "گوار" },
    cotton:      { mr: "कापूस", gu: "કપાસ", pa: "ਨਰਮਾ (ਕਪਾਹ)", bn: "তুলা", te: "పత్తి", ta: "பருத்தி", kn: "ಹತ್ತಿ", ml: "പരുത്തി", or: "କପା", as: "কপাহ", ur: "کپاس" },
    sugarcane:   { mr: "ऊस", gu: "શેરડી", pa: "ਗੰਨਾ", bn: "আখ", te: "చెరకు", ta: "கரும்பு", kn: "ಕಬ್ಬು", ml: "കരിമ്പ്", or: "ଆଖୁ", as: "কুঁহিয়াৰ", ur: "گنا" },
    tomato:      { mr: "टोमॅटो", gu: "ટામેટા", pa: "ਟਮਾਟਰ", bn: "টমেটো", te: "టమాటా", ta: "தக்காளி", kn: "ಟೊಮೆಟೊ", ml: "തക്കാളി", or: "ଟମାଟୋ", as: "বিলাহী", ur: "ٹماٹر" },
    onion:       { mr: "कांदा", gu: "ડુંગળી", pa: "ਪਿਆਜ਼", bn: "পেঁয়াজ", te: "ఉల్లిపాయ", ta: "வெங்காயம்", kn: "ಈರುಳ್ಳಿ", ml: "ഉള്ളി", or: "ପିଆଜ", as: "পিঁয়াজ", ur: "پیاز" },
    potato:      { mr: "बटाटा", gu: "બટાટા", pa: "ਆਲੂ", bn: "আলু", te: "బంగాళాదుంప", ta: "உருளைக்கிழங்கு", kn: "ಆಲೂಗಡ್ಡೆ", ml: "ഉരുളക്കിഴങ്ങ്", or: "ଆଳୁ", as: "আলু", ur: "آلو" },
    chilli:      { mr: "मिरची", gu: "મરચાં", pa: "ਮਿਰਚ", bn: "মরিচ (লঙ্কা)", te: "మిరప", ta: "மிளகாய்", kn: "ಮೆಣಸಿನಕಾಯಿ", ml: "മുളക്", or: "ଲଙ୍କା", as: "জলকীয়া", ur: "مرچ" },
    brinjal:     { mr: "वांगी", gu: "રીંગણ", pa: "ਬੈਂਗਣ", bn: "বেগুন", te: "వంకాయ", ta: "கத்திரிக்காய்", kn: "ಬದನೆಕಾಯಿ", ml: "വഴുതന", or: "ବାଇଗଣ", as: "বেঙেনা", ur: "بینگن" },
    okra:        { mr: "भेंडी", gu: "ભીંડા", pa: "ਭਿੰਡੀ", bn: "ঢেঁড়স", te: "బెండకాయ", ta: "வெண்டைக்காய்", kn: "ಬೆಂಡೆಕಾಯಿ", ml: "വെണ്ട", or: "ଭେଣ୍ଡି", as: "ভেণ্ডি", ur: "بھنڈی" },
    cauliflower: { mr: "फुलकोबी व कोबी", gu: "ફ્લાવર અને કોબીજ", pa: "ਫੁੱਲਗੋਭੀ ਤੇ ਬੰਦਗੋਭੀ", bn: "ফুলকপি ও বাঁধাকপি", te: "కాలీఫ్లవర్ & క్యాబేజీ", ta: "காலிஃபிளவர் & முட்டைக்கோஸ்", kn: "ಹೂಕೋಸು & ಎಲೆಕೋಸು", ml: "കോളിഫ്ലവർ & കാബേജ്", or: "ଫୁଲକୋବି ଓ ବନ୍ଧାକୋବି", as: "ফুলকবি আৰু বন্ধাকবি", ur: "پھول گوبھی اور بند گوبھی" },
    pea:         { mr: "हिरवा वाटाणा", gu: "લીલા વટાણા", pa: "ਹਰੇ ਮਟਰ", bn: "মটরশুঁটি", te: "పచ్చి బఠానీ", ta: "பச்சை பட்டாணி", kn: "ಹಸಿರು ಬಟಾಣಿ", ml: "ഗ്രീൻ പീസ്", or: "ମଟର", as: "মটৰ", ur: "مٹر" },
    cucurbits:   { mr: "दुधी, कारले व वेलवर्गीय", gu: "દૂધી, કારેલા અને વેલાવાળા", pa: "ਘੀਆ, ਕਰੇਲਾ ਤੇ ਵੇਲਾਂ", bn: "লাউ, করলা ও লতাজাতীয়", te: "సొర, కాకర & తీగజాతి", ta: "சுரை, பாகல் & கொடி காய்கறி", kn: "ಸೋರೆ, ಹಾಗಲ & ಬಳ್ಳಿ ತರಕಾರಿ", ml: "ചുരയ്ക്ക, പാവൽ & വള്ളുവിളകൾ", or: "ଲାଉ, କଲରା ଓ ଲତା ପନିପରିବା", as: "লাউ, তিতা কেৰেলা", ur: "لوکی، کریلا اور بیل والی سبزیاں" },
    melon:       { mr: "कलिंगड व खरबूज", gu: "તરબૂચ અને ટેટી", pa: "ਤਰਬੂਜ ਤੇ ਖਰਬੂਜਾ", bn: "তরমুজ ও খরমুজ", te: "పుచ్చకాయ & కర్బూజ", ta: "தர்பூசணி & முலாம்பழம்", kn: "ಕಲ್ಲಂಗಡಿ & ಕರಬೂಜ", ml: "തണ്ണീർമത്തൻ & തയ്ക്കുമ്പളം", or: "ତରଭୁଜ ଓ ଖରଭୁଜ", as: "তৰমুজ আৰু বাঙ্গী", ur: "تربوز اور خربوزہ" },
    jeera:       { mr: "जिरे", gu: "જીરું", pa: "ਜ਼ੀਰਾ", bn: "জিরা", te: "జీలకర్ర", ta: "சீரகம்", kn: "ಜೀರಿಗೆ", ml: "ജീരകം", or: "ଜିରା", as: "জিৰা", ur: "زیرہ" },
    coriander:   { mr: "धणे (कोथिंबीर)", gu: "ધાણા", pa: "ਧਨੀਆ", bn: "ধনে", te: "ధనియాలు", ta: "மல்லி (கொத்தமல்லி)", kn: "ಕೊತ್ತಂಬರಿ", ml: "മല്ലി", or: "ଧନିଆ", as: "ধনিয়া", ur: "دھنیا" },
    garlic:      { mr: "लसूण", gu: "લસણ", pa: "ਲਸਣ", bn: "রসুন", te: "వెల్లుల్లి", ta: "பூண்டு", kn: "ಬೆಳ್ಳುಳ್ಳಿ", ml: "വെളുത്തുള്ളി", or: "ରସୁଣ", as: "নহৰু", ur: "لہسن" },
    turmeric:    { mr: "हळद", gu: "હળદર", pa: "ਹਲਦੀ", bn: "হলুদ", te: "పసుపు", ta: "மஞ்சள்", kn: "ಅರಿಶಿನ", ml: "മഞ്ഞൾ", or: "ହଳଦୀ", as: "হালধি", ur: "ہلدی" },
    methi:       { mr: "मेथी", gu: "મેથી", pa: "ਮੇਥੀ", bn: "মেথি", te: "మెంతులు", ta: "வெந்தயம்", kn: "ಮೆಂತ್ಯ", ml: "ഉലുവ", or: "ମେଥି", as: "মেথি", ur: "میتھی" },
    isabgol:     { mr: "इसबगोल", gu: "ઈસબગુલ", pa: "ਇਸਬਗੋਲ", bn: "ইসবগুল", te: "ఇసబ్గోల్", ta: "இசப்கோல்", kn: "ಇಸಬ್ಗೋಲ್", ml: "ഇസബ്ഗോൾ", or: "ଇସବଗୋଲ", as: "ইচবগুল", ur: "اسپغول" },
    pomegranate: { mr: "डाळिंब", gu: "દાડમ", pa: "ਅਨਾਰ", bn: "ডালিম (বেদানা)", te: "దానిమ్మ", ta: "மாதுளை", kn: "ದಾಳಿಂಬೆ", ml: "മാതളം", or: "ଡାଳିମ୍ବ", as: "ডালিম", ur: "انار" },
    kinnow:      { mr: "संत्रा, मोसंबी व लिंबू", gu: "સંતરા અને લીંબુ", pa: "ਕਿੰਨੂ ਤੇ ਨਿੰਬੂ ਜਾਤੀ", bn: "কমলা ও লেবু", te: "బత్తాయి, నారింజ & నిమ్మ", ta: "ஆரஞ்சு & எலுமிச்சை", kn: "ಕಿತ್ತಳೆ & ನಿಂಬೆ", ml: "ഓറഞ്ച് & നാരങ്ങ", or: "କମଳା ଓ ଲେମ୍ବୁ", as: "কমলা আৰু নেমু", ur: "کنو، سنگترہ اور لیموں" },
    mango:       { mr: "आंबा", gu: "કેરી (આંબો)", pa: "ਅੰਬ", bn: "আম", te: "మామిడి", ta: "மாம்பழம்", kn: "ಮಾವು", ml: "മാമ്പഴം", or: "ଆମ୍ବ", as: "আম", ur: "آم" },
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

  /* Never translate inside chemical molecules, brand tabs, PHI chips, calculated doses, variety codes, prices, or @handles */
  const NEVER_TRANSLATE_CLOSEST = ".mol-title, .mol-tabs, .mtab, .meta-chip.phi, .mbox b, .bp-var-card > b, .mr-price, .mr-kg, .m-trend, .vs-author-name, .vs-handle-plain, .vs-handle-tag, .fpd-peer-row strong, .fpd-peer-row small, #fpLangSheet, code, kbd";

  let displayLang = "en";
  let transCache = {};
  let langSearchQ = "";
  let domTranslateTimer = null;
  let deskSyncTimer = null;
  let isApplyingTranslation = false;
  let activeTransSeq = 0;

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

  function getDict(meta) {
    return Object.assign({}, UI_DICT.en, meta.base === "hi" ? UI_DICT.hi : {}, UI_DICT[meta.code] || {});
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
      if (keys.length > 850) keys.slice(0, 260).forEach(k => delete transCache[k]);
      localStorage.setItem(TRANS_CACHE_KEY, JSON.stringify(transCache));
    } catch (e) {}
  }

  /* ---------------- 3. Agronomic Context Disambiguator & Dosage/Brand Token Vault ---------------- */
  function disambiguateAgronomySource(srcText) {
    return String(srcText || "")
      .replace(/\bScout:\s*/gi, "Inspect plant part: ")
      .replace(/\bCrop Window:\s*/gi, "Crop stage: ")
      .replace(/\b(\d+\s*L)\s+Tank\b/gi, "$1 Spray Tank")
      .replace(/\bSafe Spray Window\b/gi, "Safe weather time for crop spraying")
      .replace(/\bSpray OK\b/gi, "Safe to spray");
  }

  function shieldAgronomicTokens(rawText) {
    const vault = [];
    const put = match => {
      const idx = vault.length;
      vault.push(match);
      return `{{${idx}}}`;
    };

    let s = disambiguateAgronomySource(rawText);
    /* 1. URLs, @usernames, #hashtags */
    s = s.replace(/https?:\/\/\S+|@[a-zA-Z0-9._]{2,24}|#[A-Za-z0-9_\u0900-\u0D7F]+/g, put);
    /* 2. NPK fertilizer ratios & toll-free helplines */
    s = s.replace(/\b\d{2}:\d{2}:\d{2}(?::\d{2})?\b|\b1800[-\s]?\d{3}[-\s]?\d{4}\b/g, put);
    /* 3. Rupee prices & deltas */
    s = s.replace(/[+-]?\s*₹\s*[\d,]+(?:\.\d+)?(?:\s*\/\s*[A-Za-zक्विं.]+)?/g, put);
    /* 4. Exact dosages, concentrations, PHI/DAS/CRI windows, temperatures & formulations */
    s = s.replace(/\bPHI\s*\d+\s*d?\b|\b(?:IRAC|FRAC)\s*[0-9A-Za-z+]+\b/g, put);
    s = s.replace(/\b\d+(?:\.\d+)?(?:\s*[–\-]\s*\d+(?:\.\d+)?)?\s*(?:%|°C|g\/L|ml\/L|g\/kg|ml\/kg|kg\/ac(?:re)?|kg\/ha|L\/ac(?:re)?|mg\/L|g|kg|ml|L|cm|mm|km\/h|bar|DAS|DAT|CRI|WP|WG|WDG|SC|SL|EC|OD|SP|FS|WS|GR|SG|d)\b/g, put);
    /* 5. Agronomy acronyms, chemical abbreviations & flagship brand/hybrid identifiers */
    s = s.replace(/\b(?:CIB&RC|IPM|ETL|PHI|DAS|DAT|CRI|MSP|APMC|FPO|FPC|ICAR|APEDA|NABARD|KCC|DAP|MOP|SSP|FYM|PSB|NPK|EDTA|W-A-L-E|45S46|RH\s*725|HD\s*\d{4}|Raj\s*\d{4}|Arize\s*\d{4}|Coragen|Amistar\s*Top|Simodis|Exponus|Gracia|Nativo|Confidor|Actara|Ridomil\s*Gold|Bavistin|Saaf|Saaho)\b/g, put);

    return { shielded: s, vault: vault };
  }

  function unshieldAndVerifyTokens(translatedStr, vault, fallbackOrig) {
    if (!translatedStr) return fallbackOrig;
    let out = String(translatedStr);
    let allRestored = true;
    for (let i = 0; i < vault.length; i++) {
      const re = new RegExp(`\\{\\{\\s*${i}\\s*\\}\\}`, "g");
      if (!re.test(out)) {
        allRestored = false;
        break;
      }
      out = out.replace(re, () => vault[i]);
    }
    /* Precision safety rule: if any dosage, molecule %, or price placeholder was dropped, keep verified base text */
    if (!allRestored || /\{\{\s*\d+\s*\}\}/.test(out)) return fallbackOrig;
    return out.trim();
  }

  async function translateBatchSafe(stringsArr, targetGtCode) {
    if (!stringsArr.length) return [];
    const results = new Array(stringsArr.length);
    const toFetch = [];

    stringsArr.forEach((raw, idx) => {
      const clean = String(raw || "").trim();
      if (!clean || clean.length < 2 || /^[\d\s/•%+–\-.,:₹°()]+$/.test(clean)) {
        results[idx] = clean;
        return;
      }
      const cKey = targetGtCode + "::" + clean.slice(0, 160) + "::" + clean.length;
      if (transCache[cKey]) {
        results[idx] = transCache[cKey];
      } else {
        const pack = shieldAgronomicTokens(clean);
        toFetch.push({ idx, clean, cKey, shielded: pack.shielded, vault: pack.vault });
      }
    });

    if (!toFetch.length || !navigator.onLine) {
      toFetch.forEach(it => { results[it.idx] = it.clean; });
      return results;
    }

    const CHUNK = 10;
    for (let c = 0; c < toFetch.length; c += CHUNK) {
      const slice = toFetch.slice(c, c + CHUNK);
      const joined = slice.map((it, k) => `[#${k}#] ${it.shielded}`).join("\n");
      let parsedMap = null;

      try {
        const ctrl = new AbortController();
        const tm = setTimeout(() => ctrl.abort(), 6000);
        const u = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${encodeURIComponent(targetGtCode)}&dt=t&q=${encodeURIComponent(joined)}`;
        const res = await fetch(u, { signal: ctrl.signal });
        clearTimeout(tm);
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data) && Array.isArray(data[0])) {
            const fullTr = data[0].map(seg => (seg && seg[0]) ? String(seg[0]) : "").join("");
            const parts = fullTr.split(/\[\s*#\s*(\d+)\s*#\s*\]/);
            if (parts.length >= 3) {
              parsedMap = {};
              for (let p = 1; p < parts.length; p += 2) {
                parsedMap[Number(parts[p])] = (parts[p + 1] || "").trim();
              }
            }
          }
        }
      } catch (e) {}

      /* Secondary single-line fallback via MyMemory if GTX batch was blocked on strict network */
      if (!parsedMap) {
        parsedMap = {};
        await Promise.allSettled(slice.map(async (it, k) => {
          try {
            const ctrl2 = new AbortController();
            const tm2 = setTimeout(() => ctrl2.abort(), 5000);
            const r2 = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(it.shielded.slice(0, 460))}&langpair=${encodeURIComponent("en|" + targetGtCode)}`, { signal: ctrl2.signal });
            clearTimeout(tm2);
            if (r2.ok) {
              const j2 = await r2.json();
              const t2 = (j2 && j2.responseData && j2.responseData.translatedText) ? String(j2.responseData.translatedText).trim() : "";
              if (t2 && !t2.includes("MYMEMORY WARNING")) parsedMap[k] = t2;
            }
          } catch (err) {}
        }));
      }

      slice.forEach((it, k) => {
        const rawPiece = parsedMap && typeof parsedMap[k] === "string" ? parsedMap[k] : "";
        const verified = rawPiece ? unshieldAndVerifyTokens(rawPiece, it.vault, it.clean) : it.clean;
        results[it.idx] = verified;
        if (verified && verified !== it.clean) {
          transCache[it.cKey] = verified;
        }
      });
    }

    saveTransCache();
    return results;
  }

  /* ---------------- 4. Instant Synchronous Dictionary Pass (0ms Mobile & Desktop) ---------------- */
  function applyInstantGlossaryPass(meta) {
    const dict = getDict(meta);
    isApplyingTranslation = true;
    try {
      const btn = document.getElementById("langBtn");
      if (btn) {
        btn.innerHTML = `${ic("globe", 12)} <span>${esc(meta.code === "en" ? "EN / हिं" : meta.native.split(" ")[0])}</span>`;
        btn.title = `Language: ${meta.en}`;
      }

      const idMap = {
        appTitle: dict.title,
        fpLblCropTab: dict.crop,
        fpLblNewsTab: dict.news,
        fpLblVadTab: dict.comm,
        vsFabLbl: dict.post,
        uqdSavedTitle: dict.sDeck,
        uqdQrLbl: dict.msgs,
        uqdSunLbl: dict.contrast
      };
      Object.keys(idMap).forEach(id => {
        const el = document.getElementById(id);
        if (el && idMap[id]) el.textContent = idMap[id];
      });

      /* Community Filter Rail & Post CTA */
      const filterMap = { all: dict.feed, videos: dict.reels, peers: dict.peers, inbox: dict.msgs, pinned: dict.saved };
      Object.keys(filterMap).forEach(fid => {
        document.querySelectorAll(`#vadTopicRail [data-vf="${fid}"] span:nth-of-type(1)`).forEach(sp => {
          if (filterMap[fid]) sp.textContent = filterMap[fid];
        });
      });
      const qPostSp = document.querySelector("#vsQuickPostCta span");
      if (qPostSp && dict.post) qPostSp.textContent = dict.post;

      if (meta.code !== "en" && meta.code !== "hi") {
        /* A. All 40 Crop Pills + Category Dropdown Pill + Inline Community Crop Tags */
        document.querySelectorAll("#cropBar .cpill[data-cid]").forEach(pill => {
          const cid = pill.getAttribute("data-cid");
          const sp = pill.querySelector("span:last-child");
          const cname = CROP_NAMES_INDIC[cid] && CROP_NAMES_INDIC[cid][meta.code];
          if (sp && cname) {
            sp.textContent = cname;
            sp.setAttribute("data-fp-tlang", meta.code);
            sp.setAttribute("data-fp-tval", cname);
          }
        });

        document.querySelectorAll("#vadSambadStage .vs-inline-crop[data-jump-crop]").forEach(tag => {
          const cid = tag.getAttribute("data-jump-crop");
          const cname = CROP_NAMES_INDIC[cid] && CROP_NAMES_INDIC[cid][meta.code];
          const crObj = (typeof CROPS !== "undefined" && CROPS.find(x => x.id === cid)) || null;
          if (cname && crObj) {
            const val = `${crObj.icon} ${cname} ↗`;
            tag.textContent = val;
            tag.setAttribute("data-fp-tlang", meta.code);
            tag.setAttribute("data-fp-tval", val);
          }
        });

        if (typeof cropCategory !== "undefined") {
          const catSp = document.querySelector("#cropBar .cat-pill span");
          const cLbl = CAT_NAMES_INDIC[cropCategory] && CAT_NAMES_INDIC[cropCategory][meta.code];
          if (catSp && cLbl) {
            catSp.textContent = cLbl + " ▾";
            catSp.setAttribute("data-fp-tlang", meta.code);
            catSp.setAttribute("data-fp-tval", cLbl + " ▾");
          }
        }

        /* Update Mobile Top Mandi Ticker Crop Name Safely Without Touching ₹ Price */
        const tickerEl = document.getElementById("mandiTickerTxt");
        if (tickerEl && typeof cropId !== "undefined" && CROP_NAMES_INDIC[cropId]?.[meta.code]) {
          const bEl = tickerEl.querySelector("b");
          const crObj = (typeof CROPS !== "undefined" && CROPS.find(x => x.id === cropId)) || null;
          if (bEl && crObj) {
            const cname = CROP_NAMES_INDIC[cropId][meta.code];
            bEl.textContent = bEl.textContent.replace(crObj.name.en, cname).replace(crObj.name.hi, cname);
          }
        }

        /* B. Crop Card Insight Bold Labels & Dock Buttons Across ALL Slides in Deck */
        document.querySelectorAll("#stageWrap .insight-txt > b").forEach(b => {
          const orig = b.getAttribute("data-fp-orig") || b.textContent.trim();
          if (!b.getAttribute("data-fp-orig")) b.setAttribute("data-fp-orig", orig);
          let rep = "";
          if (/Symptom|पहचान/i.test(orig)) rep = dict.symLbl;
          else if (/First-Line IPM|प्रथम बचाव/i.test(orig)) rep = dict.ipmLbl;
          else if (/Look-Alike|भ्रम/i.test(orig)) rep = dict.lookLbl;
          if (rep) {
            b.textContent = rep;
            b.setAttribute("data-fp-tlang", meta.code);
            b.setAttribute("data-fp-tval", rep);
          }
        });

        document.querySelectorAll("#stageWrap .brands-inline > span").forEach(sp => {
          sp.textContent = dict.brandsLbl;
          sp.setAttribute("data-fp-tlang", meta.code);
          sp.setAttribute("data-fp-tval", dict.brandsLbl);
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
          if (rep) {
            sp.textContent = rep;
            sp.setAttribute("data-fp-tlang", meta.code);
            sp.setAttribute("data-fp-tval", rep);
          }
        });

        /* C. 60w News Takeaway Label & Dock Buttons */
        document.querySelectorAll("#newsSlidesHost .ntake-content > b").forEach(b => {
          if (dict.impact) b.textContent = dict.impact;
        });
        document.querySelectorAll("#newsSlidesHost footer.ndock .dbtn").forEach(btn => {
          if (btn.hasAttribute("data-save")) {
            const on = btn.classList.contains("bm-on");
            btn.textContent = "🔖 " + (on ? dict.savedOn : dict.save);
          } else if (btn.hasAttribute("data-share")) {
            btn.textContent = "📤 " + dict.share;
          } else if (btn.hasAttribute("data-flip-next")) {
            const isFirst = /↑/.test(btn.textContent);
            btn.textContent = isFirst ? (dict.first + " ↑") : (dict.next + " ↓");
          } else if (btn.tagName === "A") {
            btn.textContent = "🔗 " + dict.source;
          }
        });

        /* D. Community Card Action Labels */
        document.querySelectorAll("#vadSambadStage .vs-follow-clean").forEach(b => { if (dict.follow) b.textContent = dict.follow; });
        document.querySelectorAll("#vadSambadStage .vs-read-more").forEach(b => { if (dict.readMore) b.textContent = dict.readMore; });
        document.querySelectorAll("#vadSambadStage .vs-sbtn.trans span").forEach(sp => {
          if (dict.tr && !/Orig|मूल/.test(sp.textContent)) sp.textContent = dict.tr;
        });
      }
    } finally {
      isApplyingTranslation = false;
    }
  }

  /* ---------------- 5. Full-Content Viewport & Deck Sweep (Mobile + Desktop Aligned) ---------------- */
  function collectTranslatableJobsForScope(rootScopeSel, meta, jobs) {
    const leafSelectors = [
      `${rootScopeSel} .hbadge`,
      `${rootScopeSel} .organ-target-pill span:last-child`,
      `${rootScopeSel} .organ-stage-line`,
      `${rootScopeSel} .organ-scout-hint`,
      `${rootScopeSel} .bp-hero-titles h3`,
      `${rootScopeSel} .bp-hero-titles p`,
      `${rootScopeSel} .bp-kpi small`,
      `${rootScopeSel} .bp-kpi b`,
      `${rootScopeSel} .rules-hero-title`,
      `${rootScopeSel} .rules-hero-sub`,
      `${rootScopeSel} .wale-lbl`,
      `${rootScopeSel} .meta-eyebrow`,
      `${rootScopeSel} .meta-chip:not(.phi)`,
      `${rootScopeSel} h2.headline`,
      `${rootScopeSel} .bp-var-hdr small`,
      `${rootScopeSel} .fert-hdr span`,
      `${rootScopeSel} .fert-name small`,
      `${rootScopeSel} .fert-val`,
      `${rootScopeSel} .mbox small`,
      `${rootScopeSel} .mbox i`,
      `${rootScopeSel} .bp-box small`,
      `${rootScopeSel} .bp-box b`
    ];

    leafSelectors.forEach(sel => {
      document.querySelectorAll(sel).forEach(el => {
        if (el.closest(NEVER_TRANSLATE_CLOSEST)) return;
        if (el.children.length > 0) return;
        const curTxt = (el.textContent || "").trim();
        if (!curTxt || curTxt.length < 2) return;
        if (el.getAttribute("data-fp-tlang") === meta.code && el.getAttribute("data-fp-tval") === curTxt) return;
        const baseSrc = (el.getAttribute("data-fp-tval") === curTxt && el.getAttribute("data-fp-orig"))
          ? el.getAttribute("data-fp-orig")
          : curTxt;
        el.setAttribute("data-fp-orig", baseSrc);
        jobs.push({ kind: "el", el, src: baseSrc });
      });
    });

    /* Mixed nodes: .insight-txt & .fert-name (preserving <b> and <small> child elements) */
    document.querySelectorAll(`${rootScopeSel} .insight-txt, ${rootScopeSel} .fert-name`).forEach(box => {
      if (box.classList.contains("insight-txt")) {
        const bTag = box.querySelector("b");
        if (bTag && !/Symptom|First-Line|Look-Alike|पहचान|प्रथम|भ्रम/i.test(bTag.getAttribute("data-fp-orig") || bTag.textContent)) {
          const bCur = bTag.textContent.trim();
          if (!(bTag.getAttribute("data-fp-tlang") === meta.code && bTag.getAttribute("data-fp-tval") === bCur)) {
            const bSrc = (bTag.getAttribute("data-fp-tval") === bCur && bTag.getAttribute("data-fp-orig")) ? bTag.getAttribute("data-fp-orig") : bCur;
            bTag.setAttribute("data-fp-orig", bSrc);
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
          const leadSpace = /^\s/.test(nd.nodeValue) ? " " : "";
          const trailSpace = /\s$/.test(nd.nodeValue) ? " " : "";
          jobs.push({ kind: "textNode", textNode: nd, parentEl: box, src: origVal, leadSpace, trailSpace });
        }
      });
    });
  }

  async function translateFullAvailableContent() {
    const mySeq = ++activeTransSeq;
    const meta = getLangMeta(displayLang);
    applyInstantGlossaryPass(meta);
    syncDesktopSidebars();

    if (meta.code === "en" || meta.code === "hi" || !navigator.onLine) return;

    const dict = getDict(meta);
    const jobs = [];

    /* Pass 1 Priority: Visible Active Crop Slide FIRST so active card updates in <150ms */
    collectTranslatableJobsForScope("#stageWrap .slide.active", meta, jobs);

    /* Global Chrome, 60w News, Community & Open Modals */
    const globalLeafSelectors = [
      "#wxStripTxt", "#fpdWxQuote",
      "#fpdNewsWire .fpd-wire-item div",
      "#newsTopicRail .ntopic-pill",
      "#newsSlidesHost .slide.active .nheadline",
      "#newsSlidesHost .slide.active .nsummary",
      "#newsSlidesHost .slide.active .nword-txt",
      "#newsSlidesHost .slide.active .ntake-txt",
      "#vadSambadStage .vs-sf-chip",
      "#vadSambadStage .vs-slim-trigger",
      "#vadSambadStage .vs-role-subtle",
      "#vadSambadStage .vs-poll-q",
      "#vadSambadStage .vs-poll-otxt",
      "#vadSambadStage .vs-poll-foot",
      "#vadSambadStage .vr-caption",
      ".sheet-backdrop.open .sheet-hdr h3",
      "#mandiSheet.open #mandiYardLbl", "#mandiSheet.open #mandiEstSub", "#mandiSheet.open .mr-name span:first-child", "#mandiSheet.open .mr-sub", "#mandiSheet.open .mr-msp-tag",
      "#weatherSheet.open #wxCondSub", "#weatherSheet.open #wxSprayBadge", "#weatherSheet.open #wxSprayReason", "#weatherSheet.open .wx-kpi small", "#weatherSheet.open #lblRainChartTitle", "#weatherSheet.open #wxRainAdvice",
      "#geoSheet.open #geoSheetHeadline", "#geoSheet.open #geoSheetSub", "#geoSheet.open #geoIntelTitle", "#geoSheet.open #geoIntelWatch"
    ];

    globalLeafSelectors.forEach(sel => {
      document.querySelectorAll(sel).forEach(el => {
        if (el.closest(NEVER_TRANSLATE_CLOSEST)) return;
        if (el.children.length > 0) return;
        const curTxt = (el.textContent || "").trim();
        if (!curTxt || curTxt.length < 2) return;
        if (el.getAttribute("data-fp-tlang") === meta.code && el.getAttribute("data-fp-tval") === curTxt) return;
        const baseSrc = (el.getAttribute("data-fp-tval") === curTxt && el.getAttribute("data-fp-orig"))
          ? el.getAttribute("data-fp-orig")
          : curTxt;
        el.setAttribute("data-fp-orig", baseSrc);
        jobs.push({ kind: "el", el, src: baseSrc });
      });
    });

    /* Community Post Bodies (.vs-text) with Transparent "View Original" Toggle */
    document.querySelectorAll("#vadSambadStage .vs-text").forEach(pEl => {
      if (pEl.getAttribute("data-user-show-orig") === "1") return;
      const curTxt = (pEl.textContent || "").trim();
      if (!curTxt || curTxt.length < 4) return;
      if (pEl.getAttribute("data-fp-tlang") === meta.code && pEl.getAttribute("data-fp-tval") === curTxt) return;
      const origTxt = (pEl.getAttribute("data-fp-tval") === curTxt && pEl.getAttribute("data-fp-orig"))
        ? pEl.getAttribute("data-fp-orig")
        : curTxt;
      pEl.setAttribute("data-fp-orig", origTxt);
      jobs.push({ kind: "post", el: pEl, src: origTxt });
    });

    /* Pass 2 Pre-Warm: Remaining 3–4 Inactive Slides of Current Crop so 3D Page Flips Have 0ms Flash! */
    if (jobs.length < 24) {
      collectTranslatableJobsForScope("#stageWrap .slide:not(.active)", meta, jobs);
    }

    if (!jobs.length) return;

    const batchSize = 32;
    const cappedJobs = jobs.slice(0, batchSize);
    const translatedArr = await translateBatchSafe(cappedJobs.map(j => j.src), meta.gt);
    if (mySeq !== activeTransSeq || getLangMeta(displayLang).code !== meta.code) return;

    isApplyingTranslation = true;
    try {
      cappedJobs.forEach((job, i) => {
        const tr = translatedArr[i];
        if (!tr || tr === job.src) return;

        if (job.kind === "textNode" && job.textNode.parentNode) {
          job.textNode.nodeValue = (job.leadSpace || " ") + tr + (job.trailSpace || "");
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
              isApplyingTranslation = true;
              if (!showingOrig) {
                job.el.setAttribute("data-user-show-orig", "1");
                job.el.textContent = job.el.getAttribute("data-fp-orig") || "";
                job.el.removeAttribute("dir");
                note.querySelector("button").textContent = dict.tr;
              } else {
                job.el.removeAttribute("data-user-show-orig");
                note.remove();
                scheduleViewportTranslation(30);
              }
              isApplyingTranslation = false;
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
      isApplyingTranslation = false;
    }

    if (jobs.length > batchSize) {
      scheduleViewportTranslation(130);
    }
  }

  function scheduleViewportTranslation(delayMs) {
    clearTimeout(domTranslateTimer);
    domTranslateTimer = setTimeout(translateFullAvailableContent, typeof delayMs === "number" ? delayMs : 85);
  }

  function restoreOriginalDomNodes() {
    isApplyingTranslation = true;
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
      isApplyingTranslation = false;
    }
  }

  function selectIndianLanguage(langCode) {
    const meta = getLangMeta(langCode);
    displayLang = meta.code;
    try { localStorage.setItem(DISPLAY_LANG_KEY, displayLang); } catch (e) {}

    restoreOriginalDomNodes();

    const desiredBase = meta.base === "hi" ? "hi" : "en";
    try {
      if (typeof lang !== "undefined" && lang !== desiredBase && typeof window.origToggleLangV30 === "function") {
        window.origToggleLangV30();
      } else {
        if (typeof renderAll === "function") renderAll();
        if (window.fpVadSambad && document.getElementById("fpTabVadBtn")?.classList.contains("on")) {
          const activeF = window.fpVadSambad.getActiveFilter ? window.fpVadSambad.getActiveFilter() : "all";
          window.fpVadSambad.openFilter(activeF);
        }
      }
    } catch (e) {}

    document.getElementById("fpLangSheet")?.classList.remove("open");
    renderLangPickerGrid();
    applyInstantGlossaryPass(meta);
    syncDesktopSidebars();
    scheduleViewportTranslation(35);

    if (typeof showToast === "function") {
      showToast(`🌐 ${meta.native} (${meta.en})`);
    }
  }

  /* ---------------- 6. Pan-India Language Studio & 3-Column Desktop Sync ---------------- */
  function renderLangPickerGrid() {
    const grid = document.getElementById("fpLangGridHost");
    if (!grid) return;
    const q = langSearchQ.trim().toLowerCase();
    const list = INDIAN_LANGUAGES.filter(l => {
      if (l.primary && !q) return false;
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

  function mountLanguageAndDesktopDOM() {
    if (!document.getElementById("fpLangSheet")) {
      const modalHost = document.createElement("div");
      modalHost.style.display = "contents";
      modalHost.innerHTML = `
        <div class="sheet-backdrop vs-pop-backdrop" id="fpLangSheet" onclick="if(event.target===this)this.classList.remove('open')">
          <div class="sheet vs-pop-box fp-lang-modal">
            <div class="vs-pop-hdr">
              <div>
                <h3 style="font-size:.94rem;font-weight:900;color:#fff">🌐 Choose Language • भाषा चुनें</h3>
                <div style="font-size:.69rem;color:#bfdbfe;margin-top:2px">Default: English &amp; हिन्दी • Precision Agronomy Mode Across All 22 Indian Languages</div>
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
    }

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

    renderDesktopRailsSkeleton(leftRail, rightRail);
    document.body.classList.add("fp-desk-ready");
    syncDesktopSidebars();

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
          <div class="fpd-bsub" id="fpdBrandSub">Smart Farming • 60w • Community</div>
        </div>
      </div>

      <div class="fpd-ctx-pills">
        <button type="button" class="fpd-cpill" onclick="openSheet('geoSheet')">📍 <span id="fpdLocTxt">Jaipur, RJ</span></button>
        <button type="button" class="fpd-cpill" onclick="openSheet('setupSheet')">⚙️ <span id="fpdUnitTxt">1 Acre</span></button>
      </div>

      <nav class="fpd-vnav" aria-label="Main Verticals">
        <div class="fpd-sec-lbl" id="fpdSecVerts">PLATFORM VERTICALS</div>
        <button type="button" class="fpd-vbtn on" id="fpdNavCrop" onclick="window.fpSwitchVertical('crop')">
          <span class="fpd-vico crop">🌾</span>
          <span class="fpd-vlbl" id="fpdLblCrop">Crop Guide</span>
          <kbd>1</kbd>
        </button>
        <button type="button" class="fpd-vbtn" id="fpdNavNews" onclick="window.fpSwitchVertical('news')">
          <span class="fpd-vico news">📰</span>
          <span class="fpd-vlbl" id="fpdLblNews">60w News</span>
          <span class="fpd-vcnt" id="fpdCntNews">35</span>
        </button>
        <button type="button" class="fpd-vbtn" id="fpdNavVad" onclick="window.fpSwitchVertical('vad')">
          <span class="fpd-vico vad">🌐</span>
          <span class="fpd-vlbl" id="fpdLblVad">Community</span>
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
          <span id="fpdOmniboxLbl">Search @username, 40 crops, hybrids...</span>
          <kbd>/</kbd>
        </div>
      </div>

      <section class="fpd-widget pulse-widget">
        <div class="fpd-whdr">
          <strong id="fpdPulseHdr">📊 Regional Market &amp; Spray Pulse</strong>
          <span class="fpd-live-tag">LIVE</span>
        </div>
        <div class="fpd-pulse-tile mandi" onclick="openSheet('mandiSheet')">
          <div class="fpd-pt-lbl" id="fpdApmcLbl">APMC MANDI &amp; MSP</div>
          <div class="fpd-pt-val" id="fpdMandiQuote">Jaipur • Mustard ₹9,160/Q</div>
          <div class="fpd-pt-sub" id="fpdMandiDelta">+₹115</div>
        </div>
        <div class="fpd-pulse-tile wx" onclick="openSheet('weatherSheet')">
          <div class="fpd-pt-lbl" id="fpdWxWinLbl">7-DAY FIELD &amp; SPRAY WINDOW</div>
          <div class="fpd-pt-val" id="fpdWxQuote">22°C • Spray OK</div>
          <div class="fpd-pt-sub" id="fpdWxSubLbl">7-Day Spray Weather →</div>
        </div>
      </section>

      <section class="fpd-widget">
        <div class="fpd-whdr">
          <strong id="fpdPeersHdr">👥 Active Community Peers</strong>
          <button type="button" class="fpd-wlink" id="fpdSeeAllPeersBtn">See all →</button>
        </div>
        <div class="fpd-peers-mini" id="fpdPeersList"></div>
      </section>

      <section class="fpd-widget">
        <div class="fpd-whdr">
          <strong id="fpdWireHdr">⚡ 60w Agri-Business Wire</strong>
          <button type="button" class="fpd-wlink" id="fpdReadAllWireBtn" onclick="window.fpSwitchVertical('news')">Read all →</button>
        </div>
        <div class="fpd-wire-list" id="fpdNewsWire"></div>
      </section>

      <section class="fpd-qr-footer" onclick="openAppShare()">
        <canvas id="fpdMiniQrCanvas" width="54" height="54"></canvas>
        <div style="min-width:0;flex:1">
          <strong id="fpdQrTitle">📲 Open on Mobile Phone</strong>
          <small id="fpdQrSub">Scan QR for offline field PWA • fasalpanna.in</small>
        </div>
      </section>
    `;

    document.getElementById("fpdBrandHome")?.addEventListener("click", () => window.fpSwitchVertical && window.fpSwitchVertical("crop"));
    document.getElementById("fpdOpenLangBtn")?.addEventListener("click", openLanguageStudioSheet);
    document.getElementById("fpdMeCardBtn")?.addEventListener("click", () => window.openGlobalIdentityHub && window.openGlobalIdentityHub());
    document.getElementById("fpdSeeAllPeersBtn")?.addEventListener("click", () => {
      if (window.fpVadSambad) window.fpVadSambad.openFilter("peers");
    });

    window.addEventListener("keydown", e => {
      if (window.innerWidth < 1024) return;
      const tag = document.activeElement?.tagName || "";
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || document.querySelector(".sheet-backdrop.open")) return;
      if (e.key === "/") { e.preventDefault(); if (typeof openSheet === "function") openSheet("searchSheet"); }
      else if (e.key === "1") window.fpSwitchVertical && window.fpSwitchVertical("crop");
      else if (e.key === "2") window.fpSwitchVertical && window.fpSwitchVertical("news");
      else if (e.key === "3") window.fpSwitchVertical && window.fpSwitchVertical("vad");
    });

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
    const dict = getDict(meta);

    isApplyingTranslation = true;
    try {
      const setTxt = (id, val) => { const el = document.getElementById(id); if (el && val) el.textContent = val; };
      setTxt("fpdTitleTxt", dict.title);
      setTxt("fpdBrandSub", dict.sub);
      setTxt("fpdSecVerts", dict.vHdr);
      setTxt("fpdLblCrop", dict.crop);
      setTxt("fpdLblNews", dict.news);
      setTxt("fpdLblVad", dict.comm);
      setTxt("fpdOmniboxLbl", dict.searchPh);
      setTxt("fpdPulseHdr", "📊 " + dict.pulseHdr);
      setTxt("fpdApmcLbl", dict.apmcLbl);
      setTxt("fpdWxWinLbl", dict.wxWinLbl);
      setTxt("fpdWxSubLbl", dict.wx7 + " →");
      setTxt("fpdPeersHdr", "👥 " + dict.peersHdr);
      setTxt("fpdSeeAllPeersBtn", dict.seeAll);
      setTxt("fpdWireHdr", "⚡ " + dict.wireHdr);
      setTxt("fpdReadAllWireBtn", dict.readAll);
      setTxt("fpdQrTitle", "📲 " + dict.qrTitle);
      setTxt("fpdQrSub", dict.qrSub);

      document.getElementById("fpdNavCrop")?.classList.toggle("on", curV === "crop");
      document.getElementById("fpdNavNews")?.classList.toggle("on", curV === "news");
      document.getElementById("fpdNavVad")?.classList.toggle("on", curV === "vad");

      const locTxt = document.getElementById("locDistLabel")?.textContent?.replace("▾", "").trim() || "Jaipur, RJ";
      const unitTxt = document.getElementById("setupSummary")?.textContent?.replace("▾", "").trim() || "1 Acre";
      setTxt("fpdLocTxt", locTxt);
      setTxt("fpdUnitTxt", unitTxt);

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
            { id: "all",    ico: "feed",  lbl: dict.feed },
            { id: "videos", ico: "reel",  lbl: dict.reels },
            { id: "peers",  ico: "users", lbl: dict.peers },
            { id: "inbox",  ico: "mail",  lbl: dict.msgs },
            { id: "pinned", ico: "pin",   lbl: dict.saved }
          ];
          subHost.innerHTML = `
            <div class="fpd-sec-lbl">${esc(dict.cHdr)}</div>
            <div class="fpd-sub-list">
              ${items.map(it => `<button type="button" class="fpd-sbtn ${actF === it.id ? "on" : ""}" data-desk-vf="${it.id}">${ic(it.ico, 15)} <span>${esc(it.lbl)}</span></button>`).join("")}
            </div>
            <button type="button" class="fpd-primary-cta" id="fpdNewPostBtn">${ic("plus", 15)} <span>${esc(dict.createPost)}</span></button>
          `;
          subHost.querySelectorAll("[data-desk-vf]").forEach(b => {
            b.addEventListener("click", () => window.fpVadSambad.openFilter(b.getAttribute("data-desk-vf")));
          });
          document.getElementById("fpdNewPostBtn")?.addEventListener("click", () => window.fpVadSambad.openComposer("text"));
        } else if (curV === "news") {
          const nTopics = Array.from(document.querySelectorAll("#newsTopicRail .ntopic-pill"));
          subHost.innerHTML = `
            <div class="fpd-sec-lbl">${esc(dict.nHdr)}</div>
            <div class="fpd-sub-list">
              ${nTopics.map((el, idx) => `<button type="button" class="fpd-sbtn ${el.classList.contains("on") ? "on" : ""}" data-desk-nt="${idx}">${esc(el.textContent.trim())}</button>`).join("")}
            </div>
            <button type="button" class="fpd-primary-cta news" onclick="window.fpLiveNews&&window.fpLiveNews.refresh()">${esc(dict.syncRss)}</button>
          `;
          subHost.querySelectorAll("[data-desk-nt]").forEach(b => {
            b.addEventListener("click", () => {
              document.querySelectorAll("#newsTopicRail .ntopic-pill")[Number(b.getAttribute("data-desk-nt"))]?.click();
              setTimeout(syncDesktopSidebars, 60);
            });
          });
        } else {
          const savedCnt = document.getElementById("lblSavedBtn")?.textContent || "0";
          subHost.innerHTML = `
            <div class="fpd-sec-lbl">${esc(dict.wHdr)}</div>
            <div class="fpd-sub-list">
              <button type="button" class="fpd-sbtn" onclick="openSheet('mandiSheet')">📊 <span>${esc(dict.mandi)}</span></button>
              <button type="button" class="fpd-sbtn" onclick="openSheet('weatherSheet')">🌦️ <span>${esc(dict.wx7)}</span></button>
              <button type="button" class="fpd-sbtn" onclick="onSavedToolbarTap()">🔖 <span>${esc(dict.sDeck)} (${esc(savedCnt)})</span></button>
              <button type="button" class="fpd-sbtn" onclick="openUnifiedNotificationHub()">🔔 <span>${esc(dict.alerts)}</span></button>
              <button type="button" class="fpd-sbtn" onclick="toggleSun()">☀️ <span>${esc(dict.contrast)}</span></button>
            </div>
          `;
        }
      }

      /* Right-Rail Market, Weather, Peers & 60w Wire */
      let mTxt = document.getElementById("mandiTickerTxt")?.textContent || "";
      if (meta.code !== "en" && meta.code !== "hi" && typeof cropId !== "undefined" && CROP_NAMES_INDIC[cropId]?.[meta.code]) {
        const crObj = (typeof CROPS !== "undefined" && CROPS.find(x => x.id === cropId)) || null;
        if (crObj) {
          mTxt = mTxt.replace(crObj.name.en, CROP_NAMES_INDIC[cropId][meta.code]).replace(crObj.name.hi, CROP_NAMES_INDIC[cropId][meta.code]);
        }
      }
      const mDel = document.getElementById("mandiTickerDelta")?.textContent || "";
      const wTxt = document.getElementById("wxStripTxt")?.textContent?.replace("›", "").trim() || "";
      if (mTxt) setTxt("fpdMandiQuote", mTxt);
      if (mDel) setTxt("fpdMandiDelta", `${mDel} • ${dict.mandi} →`);
      if (wTxt) setTxt("fpdWxQuote", wTxt);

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
              <span class="fpd-pview">${esc(dict.view)}</span>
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
        if (stories.length) {
          wireBox.innerHTML = stories.map(st => {
            const t = typeof st.title === "object" ? (meta.base === "hi" ? (st.title.hi || st.title.en) : (st.title.en || st.title.hi)) : st.title;
            return `
              <div class="fpd-wire-item" onclick="window.fpSwitchVertical('news')">
                <small>${esc(st.source || "60w")}</small>
                <div>${esc(String(t || "").slice(0, 92))}${String(t || "").length > 92 ? "…" : ""}</div>
              </div>`;
          }).join("");
        }
      }
    } finally {
      isApplyingTranslation = false;
    }
  }

  function scheduleDesktopSync() {
    if (isApplyingTranslation) return;
    clearTimeout(deskSyncTimer);
    deskSyncTimer = setTimeout(syncDesktopSidebars, 90);
  }

  window.fpIndicLang = {
    openPicker: openLanguageStudioSheet,
    getCode: () => displayLang,
    getMeta: () => getLangMeta(displayLang),
    setLanguage: selectIndianLanguage,
    translateSingleText: async rawText => {
      const meta = getLangMeta(displayLang);
      let targetMeta = meta;
      if (meta.code === "en") {
        const hasIndic = /[\u0900-\u0D7F\u0600-\u06FF]/.test(String(rawText || ""));
        targetMeta = hasIndic ? getLangMeta("en") : getLangMeta("hi");
      }
      const resArr = await translateBatchSafe([rawText], targetMeta.gt);
      return {
        text: resArr[0] || rawText,
        langCode: targetMeta.code,
        langLabel: targetMeta.native,
        rtl: Boolean(targetMeta.rtl)
      };
    }
  };

  function bootPanIndiaAndDesktopV31() {
    if (window._fpPanIndiaDeskV31Booted) return;
    window._fpPanIndiaDeskV31Booted = true;
    loadLanguageState();
    mountLanguageAndDesktopDOM();
    applyInstantGlossaryPass(getLangMeta(displayLang));
    scheduleViewportTranslation(50);

    if (typeof MutationObserver !== "undefined") {
      new MutationObserver(() => {
        if (isApplyingTranslation) return;
        scheduleDesktopSync();
        if (displayLang !== "en" && displayLang !== "hi") {
          scheduleViewportTranslation(95);
        }
      }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class", "data-vertical"] });
    }
    window.addEventListener("resize", scheduleDesktopSync);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bootPanIndiaAndDesktopV31);
  else bootPanIndiaAndDesktopV31();
})();
