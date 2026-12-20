/* =======================================================================
   FASAL PANNA v24.0 — DETACHABLE COMMUNITY REELS & LIVE EXPRESSIONS ENGINE
   - Lives Strictly Inside Community Section (Reels Filter / Expand Reel)
   - Regular Top-Down Full-Stage Swipe (scroll-snap-type: y mandatory)
   - Live Floating Expressions Fountain + In-Reel Glass Comments + Song Sync
   ======================================================================= */
(function initFasalPannaCommunityReelsV24() {
  const EXPR_KEY = "fp_reel_expr_v24";
  const EXPRESSIONS = [
    { key: "fire",  emoji: "🔥", en: "Lit",    hi: "दमदार" },
    { key: "heart", emoji: "❤️", en: "Love",   hi: "पसंद" },
    { key: "clap",  emoji: "👏", en: "Bravo",  hi: "शाबाश" },
    { key: "field", emoji: "🌱", en: "Tested", hi: "आज़माया" },
    { key: "idea",  emoji: "💡", en: "Smart",  hi: "सटीक" }
  ];

  let exprCounts = {};
  let reelObserver = null;
  let canvasLoops = new Map();
  let soundEnabled = false;
  let openCommentsPostId = "";

  try { exprCounts = JSON.parse(localStorage.getItem(EXPR_KEY) || "{}") || {}; } catch (e) { exprCounts = {}; }

  function saveExpr() {
    try { localStorage.setItem(EXPR_KEY, JSON.stringify(exprCounts)); } catch (e) {}
  }

  function ic(name, sz) {
    return (window.FP_UI && window.FP_UI.icon) ? window.FP_UI.icon(name, sz || 18) : "";
  }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function locText(val, isHi) {
    if (val && typeof val === "object") return (isHi ? val.hi : val.en) || val.en || val.hi || "";
    return String(val == null ? "" : val);
  }

  function fmtNum(n) {
    const v = Number(n || 0);
    return v >= 1000 ? ((v / 1000).toFixed(1).replace(/\.0$/, "") + "K") : String(v);
  }

  function getExprCount(post, key) {
    const k = post.id + "::" + key;
    if (typeof exprCounts[k] === "number") return exprCounts[k];
    const rx = post.reactions || {};
    if (key === "heart") return Number(post.likes || rx.heart || 18);
    if (key === "fire")  return Number(rx.fire || 24);
    if (key === "field") return Number(rx.field || 19);
    if (key === "clap")  return Number(rx.clap || 15);
    return 12;
  }

  function stopAllReelsMedia() {
    if (reelObserver) { reelObserver.disconnect(); reelObserver = null; }
    canvasLoops.forEach(st => { st.paused = true; cancelAnimationFrame(st.raf); });
    canvasLoops.clear();
    document.querySelectorAll(".vr-slide video").forEach(v => { try { v.pause(); } catch (e) {} });
  }

  function spawnFloatingExpression(slideEl, emojiChar, countToSpawn) {
    const layer = slideEl?.querySelector(".vr-float-layer");
    if (!layer) return;
    const total = countToSpawn || 3;
    for (let i = 0; i < total; i++) {
      setTimeout(() => {
        const b = document.createElement("span");
        b.className = "vr-float-bubble";
        b.textContent = emojiChar;
        const offsetRight = 18 + Math.round(Math.random() * 58);
        const drift = Math.round((Math.random() - 0.5) * 38);
        b.style.right = offsetRight + "px";
        b.style.setProperty("--vr-drift", drift + "px");
        layer.appendChild(b);
        setTimeout(() => b.remove(), 1450);
      }, i * 110);
    }
  }

  function mountAnimatedCanvasInReel(cv) {
    const kind = cv.getAttribute("data-reel") || "tomato";
    const maxSec = Number(cv.getAttribute("data-sec") || 15) || 15;
    const slide = cv.closest(".vr-slide");
    const progEl = slide?.querySelector(".vr-prog-fill");
    const ctx = cv.getContext("2d");
    const state = { t0: performance.now(), elapsed: 0, paused: false, raf: 0 };

    function paint(now) {
      if (!cv.isConnected) return;
      if (!state.paused) {
        const dt = (now - state.t0) / 1000;
        state.t0 = now;
        state.elapsed = (state.elapsed + dt) % maxSec;
      } else {
        state.t0 = now;
      }
      const t = state.elapsed;
      if (progEl) progEl.style.width = Math.min(100, (t / maxSec) * 100).toFixed(1) + "%";

      const W = cv.width, H = cv.height;
      const grd = ctx.createLinearGradient(0, 0, 0, H);
      if (kind.includes("tomato")) {
        grd.addColorStop(0, "#031c10"); grd.addColorStop(0.55, "#064e3b"); grd.addColorStop(1, "#02180e");
        ctx.fillStyle = grd; ctx.fillRect(0, 0, W, H);
        /* Sunburst + Staked Tomato Rows + Drip Emitters + Sticky Traps */
        ctx.fillStyle = "rgba(250,204,21,0.12)";
        ctx.beginPath(); ctx.arc(W - 85, 95, 65 + Math.sin(t * 2) * 5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#34d399"; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(28, H - 140); ctx.lineTo(W - 28, H - 140); ctx.stroke();
        for (let i = 0; i < 5; i++) {
          const x = 68 + i * 86;
          ctx.strokeStyle = "#a3e635"; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.moveTo(x, H - 140); ctx.lineTo(x, 220); ctx.stroke();
          ctx.fillStyle = "#16a34a";
          ctx.beginPath(); ctx.arc(x, 285 + Math.sin(t * 2.3 + i) * 4, 30, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#ef4444";
          ctx.beginPath(); ctx.arc(x - 10, 290, 8, 0, Math.PI * 2); ctx.arc(x + 11, 278, 7, 0, Math.PI * 2); ctx.fill();
          const dropY = (H - 136) + ((t * 48 + i * 9) % 44);
          ctx.fillStyle = "#38bdf8";
          ctx.beginPath(); ctx.arc(x, dropY, 4.5, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = i % 2 === 0 ? "#facc15" : "#38bdf8";
          ctx.fillRect(x - 14, 175 + Math.sin(t * 2 + i) * 3, 28, 20);
        }
      } else if (kind.includes("mustard")) {
        grd.addColorStop(0, "#0b1938"); grd.addColorStop(0.5, "#1e3a8a"); grd.addColorStop(1, "#052e16");
        ctx.fillStyle = grd; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = "#fde047";
        ctx.beginPath(); ctx.arc(95, 110, 36, 0, Math.PI * 2); ctx.fill();
        for (let i = 0; i < 8; i++) {
          const x = 44 + i * 56;
          const sway = Math.sin(t * 2.2 + i * 0.7) * 8;
          ctx.strokeStyle = "#4ade80"; ctx.lineWidth = 5;
          ctx.beginPath(); ctx.moveTo(x, H - 120); ctx.quadraticCurveTo(x + sway, H - 250, x + sway * 1.3, 240); ctx.stroke();
          ctx.fillStyle = "#facc15";
          ctx.beginPath();
          ctx.arc(x + sway * 1.3, 232, 16, 0, Math.PI * 2);
          ctx.arc(x + sway - 14, 265, 12, 0, Math.PI * 2);
          ctx.arc(x + sway + 14, 268, 12, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        grd.addColorStop(0, "#081226"); grd.addColorStop(0.6, "#134e4a"); grd.addColorStop(1, "#042414");
        ctx.fillStyle = grd; ctx.fillRect(0, 0, W, H);
        for (let r = 0; r < 9; r++) {
          ctx.fillStyle = "#15803d";
          ctx.beginPath(); ctx.arc(42 + r * 52, H - 130, 22, 0, Math.PI * 2); ctx.fill();
        }
        const dx = 85 + ((Math.sin(t * 0.85) + 1) / 2) * (W - 170);
        const dy = 165 + Math.sin(t * 3.4) * 6;
        const cone = ctx.createLinearGradient(dx, dy + 14, dx, H - 130);
        cone.addColorStop(0, "rgba(110,231,183,0.52)"); cone.addColorStop(1, "rgba(56,189,248,0.03)");
        ctx.fillStyle = cone;
        ctx.beginPath(); ctx.moveTo(dx - 20, dy + 14); ctx.lineTo(dx - 95, H - 130); ctx.lineTo(dx + 95, H - 130); ctx.lineTo(dx + 20, dy + 14); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = "#f8fafc"; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(dx - 54, dy); ctx.lineTo(dx + 54, dy); ctx.stroke();
        ctx.fillStyle = "#ffffff"; ctx.fillRect(dx - 22, dy - 10, 44, 18);
        ctx.fillStyle = "#10b981"; ctx.fillRect(dx - 11, dy - 5, 22, 8);
      }
      state.raf = requestAnimationFrame(paint);
    }

    state.raf = requestAnimationFrame(paint);
    canvasLoops.set(cv, state);
  }

  function buildReelListFromCommunity(allPosts) {
    /* Primary: all video posts; Secondary: music-backed visual posts so Reels deck always feels rich */
    const vids = (allPosts || []).filter(p => p && p.mediaType === "video" && p.mediaUrl);
    const musVisuals = (allPosts || []).filter(p => p && p.mediaType !== "video" && p.musicTrack && p.mediaUrl);
    return vids.concat(musVisuals);
  }

  function renderReelsStage(stage, ctxApi) {
    stopAllReelsMedia();
    const isHi = ctxApi.isHi();
    const reels = buildReelListFromCommunity(ctxApi.getPosts());

    if (!reels.length) {
      stage.innerHTML = `
        <div class="vs-card" style="padding:28px;text-align:center;margin:14px auto">
          <div style="margin-bottom:10px;color:#2563eb">${ic("reel", 34)}</div>
          <h3 style="font-size:.95rem;font-weight:850;margin-bottom:6px">${isHi ? "अभी कोई कम्युनिटी रील नहीं है" : "No Community Reels Yet"}</h3>
          <p style="font-size:.78rem;color:var(--mut);margin-bottom:14px">${isHi ? "अपनी पहली 2–3 मिनट की फील्ड रील और गाना साझा करें!" : "Post the first 2–3 min field Reel with music!"}</p>
          <button type="button" class="dbtn share" style="margin:0 auto;padding:0 18px;width:auto" id="vrEmptyPostBtn">${ic("plus", 15)} <span>${isHi ? "रील पोस्ट करें" : "Post a Reel"}</span></button>
        </div>`;
      document.getElementById("vrEmptyPostBtn")?.addEventListener("click", () => ctxApi.openCompose("video"));
      return;
    }

    const slidesHtml = reels.map((p, idx) => {
      const handle = ctxApi.normalizeHandle(p.username, p.authorName, p.uid);
      const liked = ctxApi.isLiked(p.id);
      const isFol = ctxApi.isFollowed(p.uid);
      const isMe  = ctxApi.isMe(p.uid);
      const cmts  = p.comments || [];
      const cmtCnt = Math.max(Number(p.commentsCount || 0), cmts.length);
      const cmtOpen = openCommentsPostId === p.id;
      const vSec = Math.min(180, Number(p.videoSec || 15) || 15);
      const extEmb = ctxApi.parseEmbed(p.embedUrl || p.mediaUrl);

      let visualStageHtml = "";
      if (p.mediaType === "video" && String(p.mediaUrl).startsWith("canvas_reel://")) {
        const rKind = p.mediaUrl.replace("canvas_reel://", "");
        visualStageHtml = `<canvas class="vr-media-el" width="480" height="760" data-reel="${esc(rKind)}" data-sec="${vSec}"></canvas>`;
      } else if (p.mediaType === "video" && extEmb) {
        visualStageHtml = `<iframe class="vr-media-el" src="${esc(extEmb)}" allow="autoplay; encrypted-media" allowfullscreen></iframe>`;
      } else if (p.mediaType === "video") {
        visualStageHtml = `<video class="vr-media-el" src="${esc(p.mediaUrl)}" loop playsinline webkit-playsinline ${soundEnabled ? "" : "muted"}></video>`;
      } else {
        visualStageHtml = `<img class="vr-media-el vr-kenburns" src="${esc(p.mediaUrl)}" alt="">`;
      }

      const exprBtnsHtml = EXPRESSIONS.map(ex => {
        const cnt = getExprCount(p, ex.key);
        return `
          <button type="button" class="vr-expr-chip" data-rexpr="${esc(p.id)}::${ex.key}" data-emoji="${ex.emoji}" title="${esc(isHi ? ex.hi : ex.en)}">
            <span class="vr-em">${ex.emoji}</span>
            <span class="vr-ecnt">${fmtNum(cnt)}</span>
          </button>`;
      }).join("");

      const songLineHtml = p.musicTrack ? `
        <div class="vr-song-pill" data-rplay-song="${esc(p.id)}">
          ${ic("music", 13)}
          <span class="vr-song-marquee">${esc(p.musicTrack.title)}${p.musicTrack.artist ? " • " + esc(p.musicTrack.artist) : ""}</span>
        </div>` : "";

      const drawerCmtsHtml = cmts.map(c => {
        const ch = ctxApi.normalizeHandle(c.username, c.authorName, c.uid);
        return `
          <div class="vr-dcmt">
            <img src="${esc(c.authorAvatar || "./icon-192.png")}" alt="">
            <div style="min-width:0;flex:1">
              <div style="font-size:.7rem;font-weight:800;color:#e2e8f0">@${esc(ch)} <span style="color:#94a3b8;font-weight:600">${esc(c.authorName)}</span></div>
              <div style="font-size:.76rem;color:#ffffff;margin-top:1px">${esc(locText(c.text, isHi))}</div>
            </div>
          </div>`;
      }).join("");

      return `
        <section class="vr-slide" data-rpost-id="${esc(p.id)}" data-ridx="${idx}">
          <div class="vr-media-stage" data-rdbl="${esc(p.id)}">
            ${visualStageHtml}
            <div class="vr-scrim-top"></div>
            <div class="vr-scrim-bot"></div>
            <div class="vr-float-layer"></div>
          </div>

          <!-- Right-Side Vertical Modern Vector Icon Rail -->
          <aside class="vr-side-rail">
            <div class="vr-av-box" data-ropen-uid="${esc(p.uid)}">
              <img src="${esc(p.authorAvatar || "./icon-192.png")}" alt="">
              ${!isMe ? `<button type="button" class="vr-av-plus ${isFol ? "on" : ""}" data-rfollow="${esc(p.uid)}">${isFol ? "✓" : "+"}</button>` : ""}
            </div>

            <button type="button" class="vr-rail-btn ${liked ? "liked" : ""}" data-rlike="${esc(p.id)}" aria-label="Like">
              <span class="vr-ric">${ic(liked ? "heartFill" : "heart", 22)}</span>
              <small>${fmtNum(p.likes)}</small>
            </button>

            <button type="button" class="vr-rail-btn ${cmtOpen ? "active" : ""}" data-rcmt-tog="${esc(p.id)}" aria-label="Comments">
              <span class="vr-ric">${ic("comment", 21)}</span>
              <small>${fmtNum(cmtCnt)}</small>
            </button>

            <button type="button" class="vr-rail-btn" data-rrepost="${esc(p.id)}" aria-label="Repost">
              <span class="vr-ric">${ic("repost", 20)}</span>
              <small>${fmtNum(p.reposts)}</small>
            </button>

            <button type="button" class="vr-rail-btn" data-rshare="${esc(p.id)}" aria-label="Share">
              <span class="vr-ric">${ic("share", 20)}</span>
              <small>${isHi ? "शेयर" : "Share"}</small>
            </button>

            <button type="button" class="vr-rail-btn ${soundEnabled ? "active" : ""}" data-rsound="${esc(p.id)}" aria-label="Sound">
              <span class="vr-ric">${ic(soundEnabled ? "volumeOn" : "volumeOff", 20)}</span>
              <small>${soundEnabled ? "ON" : (isHi ? "ध्वनि" : "Sound")}</small>
            </button>

            ${p.musicTrack ? `
              <div class="vr-disc ${soundEnabled ? "spin" : ""}" data-rplay-song="${esc(p.id)}" title="${esc(p.musicTrack.title)}">
                <img src="${esc(p.musicTrack.artUrl || p.authorAvatar || "./icon-192.png")}" alt="">
              </div>` : ""}
          </aside>

          <!-- Bottom Caption + Live Expressions Bar Directly on Reel -->
          <div class="vr-bot-info">
            <div class="vr-author-row" data-ropen-uid="${esc(p.uid)}">
              <strong>@${esc(handle)}</strong>
              ${p.verified ? '<span class="vs-ver-tick">✓</span>' : ""}
              <span class="vr-loc-pill">${esc(p.location || "India")}</span>
            </div>
            <p class="vr-caption">${esc(locText(p.text, isHi))}</p>
            ${songLineHtml}

            <!-- Live Tactile Expressions Bar (Community Reel Exclusive) -->
            <div class="vr-expr-bar" data-no-3dswipe="1">
              ${exprBtnsHtml}
            </div>
          </div>

          <!-- In-Reel Translucent Glass Comments Drawer -->
          <div class="vr-cmt-drawer ${cmtOpen ? "open" : ""}" data-no-3dswipe="1">
            <div class="vr-cd-hdr">
              <strong>${ic("comment", 14)} ${cmtCnt} ${isHi ? "टिप्पणियां" : "Comments"}</strong>
              <button type="button" class="vr-cd-close" data-rcmt-tog="${esc(p.id)}">${ic("close", 15)}</button>
            </div>
            <div class="vr-cd-list">
              ${drawerCmtsHtml || `<div style="padding:18px;text-align:center;color:#94a3b8;font-size:.76rem">${isHi ? "पहली टिप्पणी लिखें!" : "Add the first comment on this Reel!"}</div>`}
            </div>
            <div class="vr-cd-inp-row">
              <input type="text" class="vr-cd-inp" data-rcmt-inp="${esc(p.id)}" placeholder="${isHi ? "रील पर टिप्पणी लिखें..." : "Comment on this Reel..."}" maxlength="500">
              <button type="button" class="vr-cd-send" data-rcmt-send="${esc(p.id)}">${ic("send", 15)}</button>
            </div>
          </div>

          <div class="vr-prog-track"><div class="vr-prog-fill"></div></div>
        </section>`;
    }).join("");

    stage.innerHTML = `
      <div class="vr-shell">
        <div class="vr-top-hud">
          <button type="button" class="vr-hud-pill" id="vrBackToFeedBtn">${ic("arrowLeft", 14)} <span>${isHi ? "फ़ीड" : "Feed"}</span></button>
          <span class="vr-hud-counter" id="vrHudCounter">1 / ${reels.length} • ${isHi ? "ऊपर स्वाइप करें ↕" : "Swipe Up/Down ↕"}</span>
          <button type="button" class="vr-hud-pill pri" id="vrCreateReelBtn">${ic("camera", 14)} <span>${isHi ? "+ रील" : "+ Reel"}</span></button>
        </div>
        <div class="vr-vdeck" id="vrVerticalDeck">
          ${slidesHtml}
        </div>
      </div>
    `;

    const deckEl = document.getElementById("vrVerticalDeck");
    document.getElementById("vrBackToFeedBtn")?.addEventListener("click", () => ctxApi.switchFilter("all"));
    document.getElementById("vrCreateReelBtn")?.addEventListener("click", () => ctxApi.openCompose("video"));

    stage.querySelectorAll("canvas[data-reel]").forEach(mountAnimatedCanvasInReel);

    /* Wire Vertical Top-Down Snap Observer (Auto-Play Active Reel + Song Sync) */
    if ("IntersectionObserver" in window && deckEl) {
      reelObserver = new IntersectionObserver(entries => {
        entries.forEach(ent => {
          const slide = ent.target;
          const pid = slide.getAttribute("data-rpost-id");
          const idx = Number(slide.getAttribute("data-ridx") || 0);
          const vid = slide.querySelector("video");
          const cv  = slide.querySelector("canvas[data-reel]");
          const cvState = cv ? canvasLoops.get(cv) : null;

          if (ent.isIntersecting && ent.intersectionRatio >= 0.6) {
            const cntLbl = document.getElementById("vrHudCounter");
            if (cntLbl) cntLbl.textContent = `${idx + 1} / ${reels.length} • ${isHi ? "रील्स ↕" : "Reels ↕"}`;
            if (cvState) cvState.paused = false;
            if (vid) {
              vid.muted = !soundEnabled;
              vid.play().catch(() => {});
            }
            const postObj = reels.find(x => x.id === pid);
            if (soundEnabled && postObj && postObj.musicTrack && !postObj.musicTrack.spotifyId && window.fpMusicStudio) {
              if (!window.fpMusicStudio.isPlayingTrack(postObj.musicTrack.id, pid)) {
                window.fpMusicStudio.toggleTrackFromPost(postObj.musicTrack, pid);
              }
            }
            ctxApi.recordImpression(pid);
          } else {
            if (cvState) cvState.paused = true;
            if (vid) { try { vid.pause(); } catch (e) {} }
          }
        });
      }, { root: deckEl, threshold: [0.62] });

      stage.querySelectorAll(".vr-slide").forEach(s => reelObserver.observe(s));
    }

    /* Double-Tap Center 3D Heart + Single-Tap Play/Pause on Reel Surface */
    stage.querySelectorAll("[data-rdbl]").forEach(surface => {
      let lastTap = 0;
      surface.addEventListener("click", e => {
        const pid = surface.getAttribute("data-rdbl");
        const slide = surface.closest(".vr-slide");
        const now = Date.now();
        if (now - lastTap < 300) {
          e.preventDefault();
          spawnFloatingExpression(slide, "❤️", 5);
          if (!ctxApi.isLiked(pid)) {
            ctxApi.toggleLike(pid);
          }
          lastTap = 0;
        } else {
          lastTap = now;
          const vid = surface.querySelector("video");
          if (vid) {
            if (vid.paused) vid.play().catch(() => {});
            else vid.pause();
          }
        }
      });
    });

    /* Live Floating Expressions on Reel */
    stage.querySelectorAll("[data-rexpr]").forEach(btn => {
      btn.addEventListener("click", e => {
        e.stopPropagation();
        const [pid, key] = String(btn.getAttribute("data-rexpr")).split("::");
        const emoji = btn.getAttribute("data-emoji") || "🔥";
        const post = reels.find(x => x.id === pid);
        if (!post) return;
        const cur = getExprCount(post, key) + 1;
        exprCounts[pid + "::" + key] = cur;
        saveExpr();

        const cntEl = btn.querySelector(".vr-ecnt");
        if (cntEl) cntEl.textContent = fmtNum(cur);
        btn.classList.remove("pop");
        void btn.offsetWidth;
        btn.classList.add("pop");

        spawnFloatingExpression(btn.closest(".vr-slide"), emoji, 4);
        if (key === "heart" && !ctxApi.isLiked(pid)) {
          ctxApi.toggleLike(pid, true);
        } else {
          ctxApi.bumpReaction(pid, key === "idea" ? "clap" : key);
        }
      });
    });

    stage.querySelectorAll("[data-rlike]").forEach(b => {
      b.addEventListener("click", e => {
        e.stopPropagation();
        const pid = b.getAttribute("data-rlike");
        const slide = b.closest(".vr-slide");
        if (!ctxApi.isLiked(pid)) spawnFloatingExpression(slide, "❤️", 4);
        ctxApi.toggleLike(pid);
      });
    });

    stage.querySelectorAll("[data-rfollow]").forEach(b => {
      b.addEventListener("click", e => {
        e.stopPropagation();
        ctxApi.toggleFollow(b.getAttribute("data-rfollow"));
      });
    });

    stage.querySelectorAll("[data-ropen-uid]").forEach(el => {
      el.addEventListener("click", e => {
        if (e.target.closest("[data-rfollow]")) return;
        e.stopPropagation();
        ctxApi.openMember(el.getAttribute("data-ropen-uid"));
      });
    });

    stage.querySelectorAll("[data-rrepost]").forEach(b => {
      b.addEventListener("click", e => { e.stopPropagation(); ctxApi.openRepost(b.getAttribute("data-rrepost")); });
    });

    stage.querySelectorAll("[data-rshare]").forEach(b => {
      b.addEventListener("click", e => { e.stopPropagation(); ctxApi.sharePost(b.getAttribute("data-rshare")); });
    });

    stage.querySelectorAll("[data-rsound], [data-rplay-song]").forEach(b => {
      b.addEventListener("click", async e => {
        e.stopPropagation();
        const pid = b.getAttribute("data-rsound") || b.getAttribute("data-rplay-song");
        soundEnabled = !soundEnabled;
        stage.querySelectorAll(".vr-slide video").forEach(v => { v.muted = !soundEnabled; });
        const postObj = reels.find(x => x.id === pid);
        if (soundEnabled && postObj && postObj.musicTrack && !postObj.musicTrack.spotifyId && window.fpMusicStudio) {
          await window.fpMusicStudio.toggleTrackFromPost(postObj.musicTrack, pid);
        } else if (!soundEnabled && window.fpMusicStudio) {
          window.fpMusicStudio.stop();
        }
        renderReelsStage(stage, ctxApi);
        /* Restore scroll position to the exact slide */
        const newDeck = document.getElementById("vrVerticalDeck");
        const targetSlide = newDeck?.querySelector(`.vr-slide[data-rpost-id="${CSS.escape ? CSS.escape(pid) : pid}"]`);
        if (targetSlide) targetSlide.scrollIntoView({ behavior: "instant" });
      });
    });

    stage.querySelectorAll("[data-rcmt-tog]").forEach(b => {
      b.addEventListener("click", e => {
        e.stopPropagation();
        const pid = b.getAttribute("data-rcmt-tog");
        openCommentsPostId = (openCommentsPostId === pid) ? "" : pid;
        const drawer = b.closest(".vr-slide")?.querySelector(".vr-cmt-drawer");
        if (drawer) {
          drawer.classList.toggle("open", openCommentsPostId === pid);
          if (openCommentsPostId === pid) {
            setTimeout(() => drawer.querySelector("input")?.focus(), 80);
          }
        }
      });
    });

    stage.querySelectorAll("[data-rcmt-send]").forEach(b => {
      b.addEventListener("click", e => {
        e.stopPropagation();
        const pid = b.getAttribute("data-rcmt-send");
        const inp = stage.querySelector(`input[data-rcmt-inp="${CSS.escape ? CSS.escape(pid) : pid}"]`);
        const val = (inp?.value || "").trim();
        if (val) ctxApi.submitComment(pid, val);
      });
    });

    stage.querySelectorAll("input[data-rcmt-inp]").forEach(inp => {
      inp.addEventListener("keydown", e => {
        if (e.key === "Enter") {
          e.preventDefault();
          const pid = inp.getAttribute("data-rcmt-inp");
          if (inp.value.trim()) ctxApi.submitComment(pid, inp.value.trim());
        }
      });
    });
  }

  window.fpCommunityReels = {
    renderStage: renderReelsStage,
    stop: stopAllReelsMedia,
    openPostInReels: postId => {
      if (!window.fpVadSambad) return;
      window.fpVadSambad.openFilter("videos");
      setTimeout(() => {
        const deck = document.getElementById("vrVerticalDeck");
        const sl = deck?.querySelector(`.vr-slide[data-rpost-id="${CSS.escape ? CSS.escape(postId) : postId}"]`);
        if (sl) sl.scrollIntoView({ behavior: "smooth" });
      }, 90);
    }
  };
})();
