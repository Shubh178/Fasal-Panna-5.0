/* =======================================================================
   FASAL PANNA v65.42.1 — ZERO-VERTICAL-SPACE @USERNAME MUTE & UNHIDE CHIP
   - Keeps v65.42 fp-connect.js 100% untouched byte-for-byte
   - Fixes V641 false-positive "hidden post(s)" banner caused by engaged.reacts,
     engaged.pollVotes, engaged.reposted & fp_vs_deleted_v22 tombstones
   - Renders 0px-vertical-height inline `.vs-sf-chip` pill + 324px @username
     mini-popover + 1-tap post `⋯` split row + slim 4.5s floating Undo pill
   ======================================================================= */
(function initFasalPannaV6542CompactMuteEngine() {
  if (window._fpCompactMuteV6542Booted) return;
  window._fpCompactMuteV6542Booted = true;

  const PREFS_KEY         = "fp_vs_compact_prefs_v6542";
  const LEGACY_BLOCK_KEY  = "fp_vs_blocked_v17";
  const LEGACY_LEDGER_KEY = "fp_hidden_ledger_v641";

  let popOpen       = false;
  let popAnchorEl   = null;
  let popFilterQ    = "";
  let undoTimer     = null;
  let lastUndoFn    = null;
  let syncRaf       = 0;
  let mutatingOwn   = false;
  let origClosureIsBlocked = null;

  function isHi() {
    if (window.fpIndicLang && typeof window.fpIndicLang.getMeta === "function") {
      return window.fpIndicLang.getMeta().base === "hi";
    }
    const hl = String(document.documentElement.getAttribute("lang") || "en").toLowerCase();
    return hl.indexOf("hi") === 0;
  }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function normH(raw) {
    return String(raw || "")
      .trim()
      .toLowerCase()
      .replace(/^['@]+/, "")
      .replace(/[^a-z0-9._-]+/g, "");
  }

  function isLikelyPostId(tok) {
    const s = String(tok || "").trim();
    return /^(?:vs_p|vsp_|vs_seed_|post_|p_\d)/i.test(s);
  }

  function loadPrefs() {
    try {
      const raw = JSON.parse(localStorage.getItem(PREFS_KEY) || "null");
      if (raw && typeof raw === "object") {
        return {
          users: (raw.users && typeof raw.users === "object") ? raw.users : {},
          posts: Array.isArray(raw.posts) ? raw.posts : []
        };
      }
    } catch (e) {}
    return { users: {}, posts: [] };
  }

  function savePrefs(prefs) {
    try {
      prefs.posts = (prefs.posts || []).slice(0, 80);
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch (e) {}
  }

  function buildPeerIndex() {
    const idx = {};
    const put = (uid, handle, name, avatar, role, loc) => {
      const u = String(uid || "").trim();
      const h = normH(handle);
      if (!u && !h) return;
      const entry = {
        uid: u,
        handle: h,
        name: String(name || (h ? "@" + h : u) || "Member").trim(),
        avatar: String(avatar || "./icon-192.png"),
        role: String(role || "Member"),
        location: String(loc || "")
      };
      if (u && (!idx[u] || idx[u].name.indexOf("@") === 0 || idx[u].name === u)) idx[u] = entry;
      if (h && (!idx[h] || idx[h].name.indexOf("@") === 0 || idx[h].name === h)) idx[h] = entry;
    };

    try {
      const led = JSON.parse(localStorage.getItem(LEGACY_LEDGER_KEY) || "{}") || {};
      Object.values(led).forEach(p => p && put(p.uid, p.handle, p.name, p.avatar, p.role, p.location));
    } catch (e) {}

    const peers = window.fpVadSambad?.getPeers ? window.fpVadSambad.getPeers() : [];
    (peers || []).forEach(p => p && put(p.uid, p.username, p.name, p.avatar, p.role, p.location));

    const posts = window.fpVadSambad?.getPosts ? window.fpVadSambad.getPosts() : [];
    (posts || []).forEach(p => {
      if (!p) return;
      const ph = window.fpVadSambad?.normalizeHandle
        ? window.fpVadSambad.normalizeHandle(p.username, p.authorName, p.uid)
        : normH(p.username);
      put(p.uid, ph, p.authorName, p.authorAvatar, p.role, p.location);
    });

    return idx;
  }

  /* Migrate genuine blocked users from `fp_vs_blocked_v17` (never touches `fp_vs_engaged_*` or `fp_vs_deleted_v22`) */
  function migrateLegacyBlockedUsersOnce() {
    const prefs = loadPrefs();
    let dirty = false;
    try {
      const oldArr = JSON.parse(localStorage.getItem(LEGACY_BLOCK_KEY) || "[]") || [];
      if (Array.isArray(oldArr) && oldArr.length > 0) {
        const idx = buildPeerIndex();
        oldArr.forEach(tok => {
          const clean = String(tok || "").trim();
          if (!clean || isLikelyPostId(clean)) return;
          const h = normH(clean);
          const info = idx[clean] || idx[h] || null;
          const key = (info && (info.handle || info.uid)) || h || clean;
          if (!key) return;
          if (!prefs.users[key]) {
            prefs.users[key] = {
              key: key,
              uid: (info && info.uid) || (clean.indexOf("@") === 0 ? "" : clean),
              handle: (info && info.handle) || (clean.indexOf("@") === 0 ? h : ""),
              name: (info && info.name) || ("@" + (h || clean)),
              avatar: (info && info.avatar) || "./icon-192.png",
              location: (info && info.location) || "",
              ts: Date.now()
            };
            dirty = true;
          }
        });
        localStorage.removeItem(LEGACY_BLOCK_KEY);
      }
    } catch (e) {}
    if (dirty) savePrefs(prefs);
  }

  function isUserMuted(uid, handle) {
    const u = String(uid || "").trim();
    const h = normH(handle);
    if (!u && !h) return false;
    const users = loadPrefs().users;
    if (h && users[h]) return true;
    if (u && users[u]) return true;
    return Object.values(users).some(it =>
      Boolean(it && ((u && it.uid === u) || (h && it.handle && normH(it.handle) === h)))
    );
  }

  function isPostHidden(postId) {
    if (!postId) return false;
    const pid = String(postId);
    return loadPrefs().posts.some(x => x && String(x.id) === pid);
  }

  /* ---------------- 1. Compact Styles (Suppresses Bulky #fpHiddenBannerV641) ---------------- */
  function injectCompactMuteStyles() {
    if (document.getElementById("fpCompactMuteStylesV6542")) return;
    const st = document.createElement("style");
    st.id = "fpCompactMuteStylesV6542";
    st.textContent = `
      #fpHiddenBannerV641, #uqdHiddenMgrBtn { display: none !important; }
      .vs-card[data-v641-muted="1"], .vr-slide[data-v641-muted="1"] { display: none !important; }

      #fpCompactMuteChip {
        background: #fffbeb !important;
        border: 1px solid #fcd34d !important;
        color: #92400e !important;
        font-weight: 850 !important;
        display: inline-flex !important;
        align-items: center !important;
        gap: 4px !important;
        flex-shrink: 0 !important;
      }
      #fpCompactMuteChip:hover, #fpCompactMuteChip.open {
        background: #fef3c7 !important;
        border-color: #f59e0b !important;
      }

      .fp-cm-split-row {
        display: grid;
        grid-template-columns: 1fr 1.15fr;
        gap: 4px;
        padding: 3px 4px;
        margin: 2px 0;
        border-top: 1px solid #f1f5f9;
        border-bottom: 1px solid #f1f5f9;
      }
      .fp-cm-sbtn {
        height: 27px;
        padding: 0 7px;
        border-radius: 7px;
        border: 1px solid #e2e8f0;
        background: #f8fafc;
        color: #334155;
        font-size: .7rem;
        font-weight: 800;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 4px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .fp-cm-sbtn:hover { background: #fffbeb; border-color: #fcd34d; color: #92400e; }

      #fpCompactMutePop {
        position: fixed;
        z-index: 10040;
        width: min(92vw, 324px);
        background: #ffffff;
        border: 1px solid #cbd5e1;
        border-radius: 14px;
        box-shadow: 0 14px 34px rgba(15, 23, 42, 0.18);
        overflow: hidden;
        display: none;
      }
      #fpCompactMutePop.open { display: block; }
      .fp-cm-hdr {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
        padding: 7px 10px;
        background: #f8fafc;
        border-bottom: 1px solid #e2e8f0;
        font-size: .75rem;
        font-weight: 850;
        color: #0f172a;
      }
      .fp-cm-linkbtn {
        border: none;
        background: #ecfdf5;
        color: #047857;
        border-radius: 999px;
        padding: 2px 8px;
        font-size: .68rem;
        font-weight: 850;
        cursor: pointer;
      }
      .fp-cm-linkbtn:hover { background: #d1fae5; }
      .fp-cm-x {
        border: none;
        background: transparent;
        color: #64748b;
        font-size: .82rem;
        font-weight: 900;
        width: 22px;
        height: 22px;
        border-radius: 50%;
        cursor: pointer;
      }
      .fp-cm-x:hover { background: #e2e8f0; color: #0f172a; }
      .fp-cm-search {
        padding: 6px 8px 4px;
        border-bottom: 1px solid #f1f5f9;
      }
      .fp-cm-search input {
        width: 100%;
        height: 28px;
        border-radius: 8px;
        border: 1px solid #cbd5e1;
        padding: 0 9px;
        font-size: .74rem;
        outline: none;
      }
      .fp-cm-list {
        max-height: 224px;
        overflow-y: auto;
        padding: 4px 8px 6px;
      }
      .fp-cm-row {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 5px 2px;
        border-bottom: 1px dashed #f1f5f9;
      }
      .fp-cm-row:last-child { border-bottom: none; }
      .fp-cm-av {
        width: 24px;
        height: 24px;
        border-radius: 50%;
        object-fit: cover;
        border: 1px solid #cbd5e1;
        flex-shrink: 0;
      }
      .fp-cm-meta {
        min-width: 0;
        flex: 1;
        line-height: 1.2;
      }
      .fp-cm-hnd {
        font-size: .75rem;
        font-weight: 850;
        color: #0f172a;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        display: block;
        cursor: pointer;
      }
      .fp-cm-hnd:hover { color: #059669; }
      .fp-cm-sub {
        font-size: .66rem;
        color: #64748b;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        display: block;
      }
      .fp-cm-unbtn {
        height: 24px;
        padding: 0 9px;
        border-radius: 999px;
        border: 1px solid #6ee7b7;
        background: #ecfdf5;
        color: #065f46;
        font-size: .68rem;
        font-weight: 850;
        cursor: pointer;
        flex-shrink: 0;
      }
      .fp-cm-unbtn:hover { background: #059669; border-color: #059669; color: #fff; }

      .fp-cm-peer-pill {
        display: inline-flex;
        align-items: center;
        gap: 3px;
        padding: 1px 7px;
        border-radius: 999px;
        background: #fffbeb;
        border: 1px solid #fcd34d;
        color: #92400e;
        font-size: .62rem;
        font-weight: 850;
        cursor: pointer;
      }

      #fpCompactUndoBar {
        position: fixed;
        left: 50%;
        bottom: 76px;
        transform: translateX(-50%) translateY(16px);
        z-index: 10045;
        height: 34px;
        padding: 0 6px 0 12px;
        border-radius: 999px;
        background: #0b2218;
        color: #ecfdf5;
        border: 1px solid rgba(110, 231, 183, 0.38);
        box-shadow: 0 8px 22px rgba(6, 24, 16, 0.28);
        display: inline-flex;
        align-items: center;
        gap: 8px;
        font-size: .74rem;
        font-weight: 800;
        opacity: 0;
        pointer-events: none;
        transition: opacity .16s ease, transform .16s ease;
        white-space: nowrap;
        max-width: 92vw;
      }
      @media (min-width: 1024px) {
        #fpCompactUndoBar { bottom: 22px; }
      }
      #fpCompactUndoBar.show {
        opacity: 1;
        pointer-events: auto;
        transform: translateX(-50%) translateY(0);
      }
      #fpCompactUndoBtn {
        height: 24px;
        padding: 0 10px;
        border-radius: 999px;
        border: none;
        background: #10b981;
        color: #042f1e;
        font-size: .7rem;
        font-weight: 900;
        cursor: pointer;
      }
    `;
    document.head.appendChild(st);
  }

  /* ---------------- 2. Instant In-Place DOM Mute / Unhide Applier ---------------- */
  function applyMuteMaskToFeedAndReels() {
    const stage = document.getElementById("vadSambadStage");
    if (!stage) return;

    const prefs = loadPrefs();
    const hasAny = Object.keys(prefs.users).length > 0 || prefs.posts.length > 0;
    const posts = window.fpVadSambad?.getPosts ? (window.fpVadSambad.getPosts() || []) : [];
    const byId = {};
    posts.forEach(p => { if (p && p.id) byId[String(p.id)] = p; });

    stage.querySelectorAll(".vs-card[data-post-id]").forEach(card => {
      if (!hasAny) {
        if (card.hasAttribute("data-v641-muted")) card.removeAttribute("data-v641-muted");
        return;
      }
      const pid = card.getAttribute("data-post-id") || "";
      const p = byId[pid];
      const h = p
        ? (window.fpVadSambad?.normalizeHandle ? window.fpVadSambad.normalizeHandle(p.username, p.authorName, p.uid) : normH(p.username))
        : normH(card.querySelector(".vs-handle-tag, [data-open-uid]")?.textContent || "");
      const u = (p && p.uid) || card.querySelector("[data-open-uid]")?.getAttribute("data-open-uid") || "";

      const hideNow = isPostHidden(pid) || isUserMuted(u, h);
      if (hideNow) {
        if (card.getAttribute("data-v641-muted") !== "1") card.setAttribute("data-v641-muted", "1");
      } else if (card.hasAttribute("data-v641-muted")) {
        card.removeAttribute("data-v641-muted");
      }
    });

    stage.querySelectorAll(".vr-slide[data-rpost-id]").forEach(sl => {
      const pid = sl.getAttribute("data-rpost-id") || "";
      const p = byId[pid];
      const h = p ? normH(p.username) : "";
      const u = (p && p.uid) || "";
      const hideNow = hasAny && (isPostHidden(pid) || isUserMuted(u, h));
      if (hideNow) {
        if (sl.getAttribute("data-v641-muted") !== "1") sl.setAttribute("data-v641-muted", "1");
      } else if (sl.hasAttribute("data-v641-muted")) {
        sl.removeAttribute("data-v641-muted");
      }
    });
  }

  /* ---------------- 3. Mute / Unhide Mutations & Slim Floating Undo ---------------- */
  function showUndoBar(labelTxt, undoCallback) {
    let bar = document.getElementById("fpCompactUndoBar");
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "fpCompactUndoBar";
      bar.innerHTML = `<span id="fpCompactUndoLbl"></span><button type="button" id="fpCompactUndoBtn"></button>`;
      document.body.appendChild(bar);
      bar.querySelector("#fpCompactUndoBtn").addEventListener("click", () => {
        bar.classList.remove("show");
        clearTimeout(undoTimer);
        if (typeof lastUndoFn === "function") {
          const fn = lastUndoFn;
          lastUndoFn = null;
          fn();
        }
      });
    }
    lastUndoFn = undoCallback;
    bar.querySelector("#fpCompactUndoLbl").textContent = labelTxt;
    bar.querySelector("#fpCompactUndoBtn").textContent = isHi() ? "वापस लाएं" : "Undo";
    bar.classList.add("show");
    clearTimeout(undoTimer);
    undoTimer = setTimeout(() => bar.classList.remove("show"), 4500);
  }

  function muteUser(meta, silentToast) {
    const idx = buildPeerIndex();
    const rawU = String((meta && meta.uid) || "").trim();
    const rawH = normH((meta && meta.handle) || "");
    const info = idx[rawH] || idx[rawU] || {};
    const h = rawH || info.handle || "";
    const u = rawU || info.uid || "";
    const key = h || u;
    if (!key) return;

    const myProf = window.fpVadSambad?.getProfile ? window.fpVadSambad.getProfile() : null;
    if (myProf && ((u && myProf.uid === u) || (h && normH(myProf.username) === h))) return;

    const prefs = loadPrefs();
    prefs.users[key] = {
      key: key,
      uid: u,
      handle: h,
      name: String((meta && meta.name) || info.name || (h ? "@" + h : u)),
      avatar: String((meta && meta.avatar) || info.avatar || "./icon-192.png"),
      location: String((meta && meta.location) || info.location || ""),
      ts: Date.now()
    };
    savePrefs(prefs);
    syncAllSurfaces();

    if (!silentToast) {
      const disp = h ? "@" + h : prefs.users[key].name;
      showUndoBar(
        isHi() ? `🔇 ${disp} म्यूट किया गया` : `🔇 Muted ${disp}`,
        () => unmuteUser(key)
      );
    }
  }

  function unmuteUser(keyOrHandle) {
    const prefs = loadPrefs();
    const target = normH(keyOrHandle);
    let removedEntry = null;
    Object.keys(prefs.users).forEach(k => {
      const it = prefs.users[k];
      if (k === keyOrHandle || normH(k) === target || (it && (it.uid === keyOrHandle || normH(it.handle) === target))) {
        removedEntry = it;
        delete prefs.users[k];
      }
    });
    savePrefs(prefs);
    syncAllSurfaces();
    if (popOpen) renderCompactPopoverList();

    if (removedEntry && origClosureIsBlocked && origClosureIsBlocked(removedEntry.uid, removedEntry.handle)) {
      window.location.reload();
    }
  }

  function hideSinglePost(postObj) {
    if (!postObj || !postObj.id) return;
    const pid = String(postObj.id);
    const prefs = loadPrefs();
    if (!prefs.posts.some(x => x && String(x.id) === pid)) {
      const h = window.fpVadSambad?.normalizeHandle
        ? window.fpVadSambad.normalizeHandle(postObj.username, postObj.authorName, postObj.uid)
        : normH(postObj.username);
      const rawTxt = (postObj.text && typeof postObj.text === "object")
        ? String(postObj.text.hi || postObj.text.en || "")
        : String(postObj.text || "");
      prefs.posts.unshift({
        id: pid,
        uid: String(postObj.uid || ""),
        handle: h,
        authorName: String(postObj.authorName || (h ? "@" + h : "Member")),
        snippet: rawTxt.replace(/\s+/g, " ").trim().slice(0, 34),
        ts: Date.now()
      });
      savePrefs(prefs);
    }
    syncAllSurfaces();
    showUndoBar(
      isHi() ? "🙈 यह पोस्ट छुपाई गई" : "🙈 Post hidden",
      () => unhideSinglePost(pid)
    );
  }

  function unhideSinglePost(pid) {
    const prefs = loadPrefs();
    prefs.posts = prefs.posts.filter(x => x && String(x.id) !== String(pid));
    savePrefs(prefs);
    syncAllSurfaces();
    if (popOpen) renderCompactPopoverList();
  }

  function unhideEverything() {
    const prevUsers = Object.values(loadPrefs().users);
    savePrefs({ users: {}, posts: [] });
    closeCompactPopover();
    syncAllSurfaces();
    if (prevUsers.some(u => origClosureIsBlocked && origClosureIsBlocked(u.uid, u.handle))) {
      window.location.reload();
    }
  }

  /* ---------------- 4. Anchored Compact Mini-Popover (`#fpCompactMutePop`) ---------------- */
  function ensurePopoverDom() {
    let pop = document.getElementById("fpCompactMutePop");
    if (pop) return pop;
    pop = document.createElement("div");
    pop.id = "fpCompactMutePop";
    pop.setAttribute("role", "dialog");
    pop.innerHTML = `
      <div class="fp-cm-hdr">
        <span id="fpCmHdrTitle">🙈 Muted</span>
        <div style="display:flex;align-items:center;gap:5px">
          <button type="button" class="fp-cm-linkbtn" id="fpCmUnhideAllBtn"></button>
          <button type="button" class="fp-cm-x" id="fpCmCloseBtn" aria-label="Close">✕</button>
        </div>
      </div>
      <div class="fp-cm-search" id="fpCmSearchWrap" style="display:none">
        <input type="search" id="fpCmSearchInp" autocomplete="off">
      </div>
      <div class="fp-cm-list" id="fpCmListHost"></div>
    `;
    document.body.appendChild(pop);

    pop.querySelector("#fpCmCloseBtn").addEventListener("click", closeCompactPopover);
    pop.querySelector("#fpCmUnhideAllBtn").addEventListener("click", unhideEverything);
    pop.querySelector("#fpCmSearchInp").addEventListener("input", e => {
      popFilterQ = e.target.value || "";
      renderCompactPopoverList();
    });
    return pop;
  }

  function positionPopoverNearAnchor(pop, anchor) {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const pw = Math.min(Math.round(vw * 0.92), 324);
    if (anchor && anchor.isConnected && anchor.getBoundingClientRect) {
      const r = anchor.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        const left = Math.max(10, Math.min(vw - pw - 10, Math.round(r.right - pw)));
        const spaceBelow = vh - r.bottom - 14;
        const top = spaceBelow >= 190
          ? Math.round(r.bottom + 6)
          : Math.max(12, Math.round(r.top - Math.min(260, pop.offsetHeight || 210) - 6));
        pop.style.left = left + "px";
        pop.style.top = top + "px";
        return;
      }
    }
    pop.style.left = Math.round((vw - pw) / 2) + "px";
    pop.style.top = "74px";
  }

  function renderCompactPopoverList() {
    const pop = ensurePopoverDom();
    const hi = isHi();
    const prefs = loadPrefs();
    const usersArr = Object.values(prefs.users).sort((a, b) => (b.ts || 0) - (a.ts || 0));
    const postsArr = prefs.posts || [];
    const total = usersArr.length + postsArr.length;

    if (total === 0) {
      closeCompactPopover();
      return;
    }

    pop.querySelector("#fpCmHdrTitle").textContent = hi
      ? `🙈 छुपे सदस्य व पोस्ट (${total})`
      : `🙈 Muted & Hidden (${total})`;
    pop.querySelector("#fpCmUnhideAllBtn").textContent = hi ? "↺ सब वापस लाएं" : "↺ Unhide All";

    const sWrap = pop.querySelector("#fpCmSearchWrap");
    const sInp = pop.querySelector("#fpCmSearchInp");
    sWrap.style.display = total >= 4 ? "block" : "none";
    if (sInp) sInp.placeholder = hi ? "@username खोजें..." : "Filter @username...";

    const q = normH(popFilterQ);
    const fUsers = q
      ? usersArr.filter(u => `${u.handle} ${u.name}`.toLowerCase().includes(q))
      : usersArr;
    const fPosts = q
      ? postsArr.filter(p => `${p.handle} ${p.authorName} ${p.snippet}`.toLowerCase().includes(q))
      : postsArr;

    const listEl = pop.querySelector("#fpCmListHost");
    const uRows = fUsers.map(u => {
      const dispH = u.handle ? "@" + u.handle : u.name;
      const sub = (u.handle && u.name && u.name !== "@" + u.handle) ? u.name : (u.location || (hi ? "सदस्य" : "Member"));
      return `
        <div class="fp-cm-row">
          <img class="fp-cm-av" src="${esc(u.avatar || "./icon-192.png")}" alt="">
          <div class="fp-cm-meta">
            <span class="fp-cm-hnd vs-handle-tag" translate="no" data-cm-open-prof="${esc(u.uid || u.handle)}">${esc(dispH)}</span>
            <span class="fp-cm-sub">${esc(sub)}</span>
          </div>
          <button type="button" class="fp-cm-unbtn" data-cm-unmute="${esc(u.key)}">${hi ? "अनहाइड" : "Unhide"}</button>
        </div>`;
    }).join("");

    const pRows = fPosts.map(p => {
      const who = p.handle ? "@" + p.handle : p.authorName;
      return `
        <div class="fp-cm-row">
          <span style="font-size:.88rem;flex-shrink:0">📝</span>
          <div class="fp-cm-meta">
            <span class="fp-cm-hnd vs-handle-tag" translate="no" style="cursor:default">${esc(who)}</span>
            <span class="fp-cm-sub">${esc(p.snippet ? '"' + p.snippet + '…"' : (hi ? "छुपाई गई पोस्ट" : "Hidden post"))}</span>
          </div>
          <button type="button" class="fp-cm-unbtn" data-cm-unpost="${esc(p.id)}">${hi ? "अनहाइड" : "Unhide"}</button>
        </div>`;
    }).join("");

    listEl.innerHTML = (uRows + pRows) || `<div style="padding:10px;text-align:center;font-size:.73rem;color:#64748b">${hi ? "कोई मिलान नहीं" : "No match"}</div>`;

    listEl.querySelectorAll("[data-cm-unmute]").forEach(b => {
      b.addEventListener("click", e => {
        e.stopPropagation();
        unmuteUser(b.getAttribute("data-cm-unmute"));
      });
    });
    listEl.querySelectorAll("[data-cm-unpost]").forEach(b => {
      b.addEventListener("click", e => {
        e.stopPropagation();
        unhideSinglePost(b.getAttribute("data-cm-unpost"));
      });
    });
    listEl.querySelectorAll("[data-cm-open-prof]").forEach(el => {
      el.addEventListener("click", () => {
        const target = el.getAttribute("data-cm-open-prof");
        closeCompactPopover();
        if (target && window.fpVadSambad?.openMember) window.fpVadSambad.openMember(target);
      });
    });
  }

  function openCompactPopover(anchorEl) {
    const prefs = loadPrefs();
    if (Object.keys(prefs.users).length + prefs.posts.length === 0) return;
    const pop = ensurePopoverDom();
    popOpen = true;
    popAnchorEl = anchorEl || document.getElementById("fpCompactMuteChip");
    popFilterQ = "";
    const sInp = pop.querySelector("#fpCmSearchInp");
    if (sInp) sInp.value = "";
    renderCompactPopoverList();
    pop.classList.add("open");
    document.getElementById("fpCompactMuteChip")?.classList.add("open");
    positionPopoverNearAnchor(pop, popAnchorEl);
  }

  function closeCompactPopover() {
    popOpen = false;
    document.getElementById("fpCompactMutePop")?.classList.remove("open");
    document.getElementById("fpCompactMuteChip")?.classList.remove("open");
  }

  window.fpOpenHiddenRecoveryStudio = function () {
    openCompactPopover(null);
  };

  /* ---------------- 5. Sync Filter Chip, Post `⋯` Menu, Peers & Profile ---------------- */
  function syncInlineFilterChip(prefs, hi) {
    const strip = document.querySelector("#vadSambadStage:not(.reels-mode) .vs-top-stream-bar .vs-subfilter-strip");
    let chip = document.getElementById("fpCompactMuteChip");
    const usersArr = Object.values(prefs.users).sort((a, b) => (b.ts || 0) - (a.ts || 0));
    const postsCnt = (prefs.posts || []).length;
    const total = usersArr.length + postsCnt;

    if (!strip || total === 0) {
      if (chip) chip.remove();
      return;
    }

    if (!chip) {
      chip = document.createElement("button");
      chip.type = "button";
      chip.id = "fpCompactMuteChip";
      chip.className = "vs-sf-chip";
      chip.setAttribute("translate", "no");
      chip.addEventListener("click", e => {
        e.stopPropagation();
        if (popOpen) closeCompactPopover();
        else openCompactPopover(chip);
      });
      strip.appendChild(chip);
    } else if (chip.parentElement !== strip) {
      strip.appendChild(chip);
    }

    let lbl = "";
    if (usersArr.length > 0) {
      const firstH = usersArr[0].handle
        ? "@" + usersArr[0].handle.slice(0, 14)
        : usersArr[0].name.slice(0, 12);
      const extra = total - 1;
      lbl = extra > 0 ? `🙈 ${firstH} +${extra}` : `🙈 ${firstH}`;
    } else {
      lbl = hi ? `🙈 ${postsCnt} छुपी` : `🙈 ${postsCnt} hidden`;
    }

    if (chip.getAttribute("data-cm-lbl") !== lbl) {
      chip.setAttribute("data-cm-lbl", lbl);
      chip.textContent = lbl;
    }
  }

  function syncPostDotsMenus(hi) {
    const stage = document.getElementById("vadSambadStage");
    if (!stage) return;
    const posts = window.fpVadSambad?.getPosts ? (window.fpVadSambad.getPosts() || []) : [];

    stage.querySelectorAll(".vs-menu-pop[data-menu-box]").forEach(menu => {
      if (menu.querySelector("[data-del-post]")) return;
      if (menu.querySelector(".fp-cm-split-row")) return;

      const pid = menu.getAttribute("data-menu-box") || "";
      const p = posts.find(x => x && String(x.id) === pid);
      if (!p) return;
      const h = window.fpVadSambad?.normalizeHandle
        ? window.fpVadSambad.normalizeHandle(p.username, p.authorName, p.uid)
        : normH(p.username);
      const shortH = h ? "@" + (h.length > 13 ? h.slice(0, 12) + "…" : h) : (hi ? "सदस्य" : "User");

      const row = document.createElement("div");
      row.className = "fp-cm-split-row";
      row.innerHTML = `
        <button type="button" class="fp-cm-sbtn" data-cm-hide-post="${esc(pid)}" title="${hi ? "केवल यह पोस्ट छुपाएं" : "Hide this single post"}">
          🙈 ${hi ? "पोस्ट" : "Post"}
        </button>
        <button type="button" class="fp-cm-sbtn" translate="no" data-cm-mute-post="${esc(pid)}" title="${hi ? `${shortH} की सभी पोस्ट म्यूट करें` : `Mute all posts from ${shortH}`}">
          🔇 ${esc(shortH)}
        </button>
      `;

      const repBtn = menu.querySelector("[data-report-post]");
      if (repBtn) menu.insertBefore(row, repBtn);
      else menu.appendChild(row);
    });
  }

  function syncProfileAndPeersSurfaces(prefs, hi) {
    const blkBtn = document.getElementById("vsBlockMemBtn");
    const memHost = document.getElementById("vsMemberCardHost");
    if (blkBtn && memHost) {
      const h = normH(memHost.getAttribute("data-v50-rendered") || "");
      const peer = (h && window.fpVadSambad?.findPeer) ? window.fpVadSambad.findPeer(h) : null;
      const muted = isUserMuted(peer?.uid || "", h);
      if (muted && blkBtn.getAttribute("data-cm-is-muted") !== "1") {
        blkBtn.style.width = "auto";
        blkBtn.style.padding = "0 10px";
        blkBtn.style.background = "#ecfdf5";
        blkBtn.style.borderColor = "#6ee7b7";
        blkBtn.style.color = "#065f46";
        blkBtn.textContent = hi ? "👁️ अनहाइड" : "👁️ Unhide";
        blkBtn.setAttribute("data-cm-is-muted", "1");
      } else if (!muted && blkBtn.getAttribute("data-cm-is-muted") === "1") {
        blkBtn.removeAttribute("data-cm-is-muted");
        blkBtn.style.width = "38px";
        blkBtn.style.padding = "0";
        blkBtn.style.background = "";
        blkBtn.style.borderColor = "";
        blkBtn.style.color = "#dc2626";
        blkBtn.textContent = "🚫";
      }
    }

    const peersHost = document.getElementById("vsPeersResultsHost");
    if (peersHost) {
      peersHost.querySelectorAll(".vs-modern-pcard").forEach(card => {
        const uid = card.querySelector("[data-open-uid]")?.getAttribute("data-open-uid") || "";
        const hTag = card.querySelector(".vs-handle-tag");
        const h = normH(hTag?.textContent || "");
        const muted = isUserMuted(uid, h);
        let badge = card.querySelector(".fp-cm-peer-pill");
        if (muted && hTag) {
          const bTxt = hi ? "🔇 म्यूट • अनहाइड" : "🔇 Muted • Unhide";
          if (!badge) {
            badge = document.createElement("button");
            badge.type = "button";
            badge.className = "fp-cm-peer-pill";
            badge.addEventListener("click", e => {
              e.stopPropagation();
              unmuteUser(h || uid);
            });
            hTag.insertAdjacentElement("afterend", badge);
          }
          if (badge.textContent !== bTxt) badge.textContent = bTxt;
        } else if (badge) {
          badge.remove();
        }
      });
    }

    const uqdFoot = document.querySelector("#upperQuickDrawer .uqd-foot");
    const total = Object.keys(prefs.users).length + (prefs.posts || []).length;
    let dBtn = document.getElementById("uqdCompactMuteBtn");
    if (uqdFoot && total > 0) {
      if (!dBtn) {
        dBtn = document.createElement("button");
        dBtn.type = "button";
        dBtn.id = "uqdCompactMuteBtn";
        dBtn.className = "uqd-fbtn";
        dBtn.style.cssText = "grid-column:1/-1;margin-top:4px;background:#fffbeb;border-color:#fde68a;color:#92400e;font-weight:850";
        dBtn.addEventListener("click", () => {
          window.closeUpperQuickDrawer && window.closeUpperQuickDrawer();
          openCompactPopover(null);
        });
        uqdFoot.appendChild(dBtn);
      }
      const txt = hi ? `🙈 छुपे @सदस्य व पोस्ट (${total})` : `🙈 Muted @Users & Posts (${total})`;
      if (dBtn.getAttribute("data-lbl") !== txt) {
        dBtn.setAttribute("data-lbl", txt);
        dBtn.textContent = txt;
      }
    } else if (dBtn) {
      dBtn.remove();
    }
  }

  function syncAllSurfaces() {
    if (mutatingOwn) return;
    mutatingOwn = true;
    try {
      const hi = isHi();
      const prefs = loadPrefs();
      applyMuteMaskToFeedAndReels();
      syncInlineFilterChip(prefs, hi);
      syncPostDotsMenus(hi);
      syncProfileAndPeersSurfaces(prefs, hi);
    } finally {
      Promise.resolve().then(() => { mutatingOwn = false; });
    }
  }

  function scheduleSync() {
    if (syncRaf || mutatingOwn) return;
    syncRaf = requestAnimationFrame(() => {
      syncRaf = 0;
      syncAllSurfaces();
    });
  }

  function wrapVadSambadBlockApis() {
    const api = window.fpVadSambad;
    if (!api || api._fpCompactMuteWrapped) return;
    api._fpCompactMuteWrapped = true;

    if (typeof api.isBlockedPeer === "function") {
      origClosureIsBlocked = api.isBlockedPeer.bind(api);
    }
    api.blockMember = function (uid) {
      if (uid) muteUser({ uid: String(uid) });
    };
    api.blockPeerInstant = function (uid, handle) {
      muteUser({ uid: String(uid || ""), handle: String(handle || "") }, true);
    };
    api.isBlockedPeer = function (uid, handle) {
      return isUserMuted(uid, handle) || Boolean(origClosureIsBlocked && origClosureIsBlocked(uid, handle));
    };
  }

  function bootCompactMuteV6542() {
    injectCompactMuteStyles();
    migrateLegacyBlockedUsersOnce();
    wrapVadSambadBlockApis();
    syncAllSurfaces();
    setTimeout(() => { wrapVadSambadBlockApis(); syncAllSurfaces(); }, 900);

    // Window capture phase intercepts before legacy V641 document listeners
    window.addEventListener("click", e => {
      const t = e.target;
      if (!t || !t.closest) return;

      const hidePostBtn = t.closest("[data-cm-hide-post]");
      if (hidePostBtn) {
        e.stopImmediatePropagation();
        e.preventDefault();
        const pid = hidePostBtn.getAttribute("data-cm-hide-post");
        document.querySelectorAll(".vs-menu-pop.open").forEach(m => m.classList.remove("open"));
        const p = (window.fpVadSambad?.getPosts?.() || []).find(x => x && String(x.id) === pid);
        if (p) hideSinglePost(p);
        return;
      }

      const mutePostBtn = t.closest("[data-cm-mute-post]");
      if (mutePostBtn) {
        e.stopImmediatePropagation();
        e.preventDefault();
        const pid = mutePostBtn.getAttribute("data-cm-mute-post");
        document.querySelectorAll(".vs-menu-pop.open").forEach(m => m.classList.remove("open"));
        const p = (window.fpVadSambad?.getPosts?.() || []).find(x => x && String(x.id) === pid);
        if (p) {
          const h = window.fpVadSambad?.normalizeHandle
            ? window.fpVadSambad.normalizeHandle(p.username, p.authorName, p.uid)
            : normH(p.username);
          muteUser({ uid: p.uid, handle: h, name: p.authorName, avatar: p.authorAvatar, location: p.location });
        }
        return;
      }

      const blkBtn = t.closest("#vsBlockMemBtn, [data-hide-uid], [data-block-uid], [data-block-member], [data-hide-user]");
      if (blkBtn) {
        e.stopImmediatePropagation();
        e.preventDefault();
        const memHost = document.getElementById("vsMemberCardHost");
        const renderedH = normH(memHost?.getAttribute("data-v50-rendered") || "");
        const attrTok = blkBtn.getAttribute("data-hide-uid") || blkBtn.getAttribute("data-block-uid") || blkBtn.getAttribute("data-block-member") || blkBtn.getAttribute("data-hide-user") || "";
        const peer = window.fpVadSambad?.findPeer ? window.fpVadSambad.findPeer(attrTok || renderedH) : null;
        const h = normH((peer && peer.username) || renderedH || attrTok);
        const u = (peer && peer.uid) || (attrTok.indexOf("@") === 0 ? "" : attrTok);

        if (blkBtn.getAttribute("data-cm-is-muted") === "1" || isUserMuted(u, h)) {
          unmuteUser(h || u);
        } else {
          muteUser({
            uid: u,
            handle: h,
            name: peer?.name || "",
            avatar: peer?.avatar || "",
            location: peer?.location || ""
          });
          document.getElementById("vsMemberSheet")?.classList.remove("open");
        }
        return;
      }

      if (popOpen && !t.closest("#fpCompactMutePop, #fpCompactMuteChip, #uqdCompactMuteBtn")) {
        closeCompactPopover();
      }
    }, true);

    window.addEventListener("keydown", e => {
      if (e.key === "Escape" && popOpen) closeCompactPopover();
    });

    window.addEventListener("resize", () => {
      if (popOpen) {
        const pop = document.getElementById("fpCompactMutePop");
        if (pop) positionPopoverNearAnchor(pop, popAnchorEl);
      }
    }, { passive: true });

    window.addEventListener("scroll", () => {
      if (popOpen) {
        const pop = document.getElementById("fpCompactMutePop");
        if (pop && popAnchorEl) positionPopoverNearAnchor(pop, popAnchorEl);
      }
    }, { passive: true, capture: true });

    if (typeof MutationObserver !== "undefined" && document.body) {
      new MutationObserver(muts => {
        if (mutatingOwn) return;
        for (let i = 0; i < muts.length; i++) {
          const el = muts[i].target && muts[i].target.nodeType === 1 ? muts[i].target : null;
          if (
            el &&
            el.closest &&
            el.closest("#fpCompactMutePop, #fpCompactUndoBar, #fpCompactMuteChip, .fp-cm-split-row, .fp-cm-peer-pill, #uqdCompactMuteBtn")
          ) {
            continue;
          }
          scheduleSync();
          break;
        }
      }).observe(document.body, { childList: true, subtree: true });
    }
  }

  window.FPCompactMute = {
    version: "v65.42.1",
    getState: loadPrefs,
    muteUser: muteUser,
    unmuteUser: unmuteUser,
    hidePost: hideSinglePost,
    unhidePost: unhideSinglePost,
    unhideAll: unhideEverything,
    openPopover: () => openCompactPopover(null)
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => setTimeout(bootCompactMuteV6542, 240));
  } else {
    setTimeout(bootCompactMuteV6542, 240);
  }
})();
