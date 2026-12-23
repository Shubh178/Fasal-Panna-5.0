/* =======================================================================
   FASAL PANNA v27.0 — STREAMLINED COMMUNITY REELS & AUDIO-VISUAL SYNC
   - Native-Smooth Top-Down Scroll Snap (Zero 3D Tilt Interference)
   - In-Place Zero-Flash Sound & Music Track Bar Alignment
   - Cinema-Grade Field Visuals + Live Floating Expressions + Glass Replies
   ======================================================================= */
(function initFasalPannaCommunityReelsV27() {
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
  let activeReelPid = "";
  let activeCtxApi = null;
  let currentReelsList = [];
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

  function safeSel(s) {
    const str = String(s == null ? "" : s);
    return (typeof CSS !== "undefined" && typeof CSS.escape === "function") ? CSS.escape(str) : str.replace(/["\\]/g, "\\$&");
  }

  function locText(val, isHi) {
    if (val && typeof val === "object") return (isHi ? val.hi : val.en) || val.en || val.hi || "";
    return String(val == null ? "" : val);
  }

  function fmtNum(n) {
    const v = Number(n || 0);
    return v >= 1000 ? ((v / 1000).toFixed(1).replace(/\.0$/, "") + "K") : String(v);
  }

  function isReelEligiblePost(p) {
    if (!p) return false;
    if (p.mediaType === "video" && p.mediaUrl) return true;
    if (p.musicTrack && p.mediaUrl) return true;
    return false;
  }

  function buildReelListFromCommunity(allPosts) {
    const vids = (allPosts || []).filter(p => p && p.mediaType === "video" && p.mediaUrl);
    const musVisuals = (allPosts || []).filter(p => p && p.mediaType !== "video" && p.musicTrack && p.mediaUrl);
    return vids.concat(musVisuals);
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
    if (window.fpMusicStudio && typeof window.fpMusicStudio.stopIfReelContext === "function") {
      window.fpMusicStudio.stopIfReelContext();
    } else if (window.fpMusicStudio && activeReelPid) {
      window.fpMusicStudio.stop();
    }
    activeReelPid = "";
  }

  function flashCenterIndicator(slideEl, iconName) {
    const badge = slideEl?.querySelector(".vr-center-state");
    if (!badge) return;
    badge.innerHTML = ic(iconName, 26);
    badge.classList.remove("pop");
    void badge.offsetWidth;
    badge.classList.add("pop");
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
        const offsetRight = 20 + Math.round(Math.random() * 54);
        const drift = Math.round((Math.random() - 0.5) * 34);
        b.style.right = offsetRight + "px";
        b.style.setProperty("--vr-drift", drift + "px");
        layer.appendChild(b);
        setTimeout(() => b.remove(), 1400);
      }, i * 105);
    }
  }

  /* ---------------- In-Place Audio-Visual Synchronizer (Zero DOM Rebuild) ---------------- */
  function refreshSoundIndicatorsInDOM() {
    const stage = document.getElementById("vadSambadStage");
    if (!stage) return;
    const isHi = activeCtxApi ? activeCtxApi.isHi() : false;

    const topSoundBtn = document.getElementById("vrGlobalSoundPill");
    if (topSoundBtn) {
      topSoundBtn.classList.toggle("on", soundEnabled);
      topSoundBtn.innerHTML = `${ic(soundEnabled ? "volumeOn" : "volumeOff", 14)} <span>${soundEnabled ? (isHi ? "ध्वनि चालू" : "Sound ON") : (isHi ? "ध्वनि सुनें" : "Tap Sound")}</span>`;
    }

    stage.querySelectorAll(".vr-slide").forEach(sl => {
      const pid = sl.getAttribute("data-rpost-id");
      const isAct = (pid === activeReelPid);
      const vid = sl.querySelector("video");
      const cv = sl.querySelector("canvas[data-reel]");
      const cvSt = cv ? canvasLoops.get(cv) : null;
      const isPaused = (vid && vid.paused) || (cvSt && cvSt.paused);
      const playingAudioHere = Boolean(isAct && soundEnabled && !isPaused);

      const mBar = sl.querySelector(".vr-music-bar");
      if (mBar) {
        mBar.classList.toggle("playing", playingAudioHere);
        const mToggle = mBar.querySelector(".vr-mbar-state");
        if (mToggle) {
          mToggle.innerHTML = ic(playingAudioHere ? "volumeOn" : "volumeOff", 14);
        }
      }
    });
  }

  async function syncAudioForActiveSlide(slideEl) {
    if (!slideEl) return;
    const pid = slideEl.getAttribute("data-rpost-id") || "";
    activeReelPid = pid;
    const postObj = currentReelsList.find(x => x.id === pid);
    const vid = slideEl.querySelector("video");
    const cv  = slideEl.querySelector("canvas[data-reel]");
    const cvSt = cv ? canvasLoops.get(cv) : null;

    /* Pause all non-active slides immediately */
    document.querySelectorAll(".vr-slide").forEach(other => {
      if (other !== slideEl) {
        const ov = other.querySelector("video");
        if (ov) { try { ov.pause(); ov.muted = true; } catch (e) {} }
        const oc = other.querySelector("canvas[data-reel]");
        const ost = oc ? canvasLoops.get(oc) : null;
        if (ost) ost.paused = true;
      }
    });

    if (cvSt) cvSt.paused = false;

    if (!soundEnabled) {
      if (vid) { vid.muted = true; vid.play().catch(() => {}); }
      if (window.fpMusicStudio) window.fpMusicStudio.stop();
      refreshSoundIndicatorsInDOM();
      return;
    }

    /* Sound is ENABLED: prioritize attached Song track if present, otherwise native video audio */
    if (postObj && postObj.musicTrack && window.fpMusicStudio && typeof window.fpMusicStudio.playTrackDirect === "function") {
      if (vid) {
        vid.muted = true; // Prevent mic wind/noise from clashing with attached music track
        vid.play().catch(() => {});
      }
      refreshSoundIndicatorsInDOM();
      await window.fpMusicStudio.playTrackDirect(postObj.musicTrack, "reel::" + pid, hydrated => {
        Object.assign(postObj.musicTrack, hydrated);
        const artImg = slideEl.querySelector(".vr-mbar-disc img");
        if (artImg && hydrated.artUrl) artImg.src = hydrated.artUrl;
      });
      refreshSoundIndicatorsInDOM();
    } else {
      /* Native video audio (no attached song) */
      if (window.fpMusicStudio) window.fpMusicStudio.stop();
      if (vid) {
        vid.muted = false;
        vid.volume = 1.0;
        vid.play().catch(() => {
          vid.muted = true;
          vid.play().catch(() => {});
        });
      }
      refreshSoundIndicatorsInDOM();
    }
  }

  /* ---------------- Cinema-Grade Atmospheric Field Reel Canvas Renderer ---------------- */
  function mountAnimatedCanvasInReel(cv) {
    const kind = cv.getAttribute("data-reel") || "tomato";
    const maxSec = Number(cv.getAttribute("data-sec") || 15) || 15;
    const slide = cv.closest(".vr-slide");
    const progEl = slide?.querySelector(".vr-prog-fill");
    const ctx = cv.getContext("2d");
    const state = { t0: performance.now(), elapsed: 0, paused: false, raf: 0 };

    function drawLeaf(cx, cy, rx, ry, ang, color) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(ang);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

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
      ctx.clearRect(0, 0, W, H);

      if (kind.includes("tomato")) {
        /* Lush Sunset Protected Horticulture Greenhouse & Drip Scene */
        const sky = ctx.createLinearGradient(0, 0, 0, H);
        sky.addColorStop(0, "#042217");
        sky.addColorStop(0.48, "#073b27");
        sky.addColorStop(0.82, "#05291b");
        sky.addColorStop(1, "#1c140d");
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, W, H);

        /* Warm golden sunbeams + floating pollen bokeh */
        const sun = ctx.createRadialGradient(W - 80, 110, 12, W - 80, 110, 220);
        sun.addColorStop(0, "rgba(253, 224, 71, 0.34)");
        sun.addColorStop(0.5, "rgba(52, 211, 153, 0.08)");
        sun.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = sun;
        ctx.fillRect(0, 0, W, H);

        for (let b = 0; b < 14; b++) {
          const bx = (b * 41 + t * 14) % W;
          const by = 90 + ((b * 53 - t * 18) % 420 + 420) % 420;
          ctx.fillStyle = "rgba(254, 240, 138, 0.16)";
          ctx.beginPath(); ctx.arc(bx, by, 2 + (b % 3), 0, Math.PI * 2); ctx.fill();
        }

        /* Greenhouse arch ribs & trellis wires */
        ctx.strokeStyle = "rgba(167, 243, 208, 0.13)";
        ctx.lineWidth = 1.5;
        for (let wy = 190; wy <= 500; wy += 95) {
          ctx.beginPath(); ctx.moveTo(20, wy); ctx.lineTo(W - 20, wy); ctx.stroke();
        }

        /* Raised Soil Bed & Pressurized Drip Lateral */
        ctx.fillStyle = "#291d14";
        ctx.fillRect(0, H - 175, W, 175);
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(24, H - 168); ctx.lineTo(W - 24, H - 168); ctx.stroke();

        for (let i = 0; i < 4; i++) {
          const x = 76 + i * 108;
          const sway = Math.sin(t * 1.8 + i * 0.9) * 4;

          /* Bamboo Stake */
          ctx.strokeStyle = "#a16207";
          ctx.lineWidth = 4.5;
          ctx.beginPath(); ctx.moveTo(x, H - 168); ctx.lineTo(x, 195); ctx.stroke();

          /* Organic Climbing Vine + Layered Leaves */
          ctx.strokeStyle = "#22c55e";
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.moveTo(x, H - 168);
          ctx.bezierCurveTo(x - 16 + sway, H - 280, x + 16 + sway, 320, x + sway, 215);
          ctx.stroke();

          for (let lv = 0; lv < 5; lv++) {
            const ly = 245 + lv * 62;
            drawLeaf(x - 18 + sway, ly, 20, 9, -0.42, "#15803d");
            drawLeaf(x + 18 + sway, ly + 14, 20, 9, 0.42, "#16a34a");
          }

          /* Glossy Ripening Tomato Clusters */
          const clusters = [[x - 11 + sway, 310, "#ef4444"], [x + 12 + sway, 324, "#dc2626"], [x - 9 + sway, 412, "#f97316"], [x + 10 + sway, 424, "#ef4444"]];
          clusters.forEach(([tx, ty, col]) => {
            ctx.fillStyle = col;
            ctx.beginPath(); ctx.arc(tx, ty, 9.5, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = "rgba(255,255,255,0.35)";
            ctx.beginPath(); ctx.arc(tx - 3, ty - 3, 2.5, 0, Math.PI * 2); ctx.fill();
          });

          /* Staggered Yellow / Blue IPM Sticky Card Above Canopy */
          const trapY = 152 + Math.sin(t * 2.1 + i) * 2.5;
          ctx.strokeStyle = "rgba(255,255,255,0.4)";
          ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.moveTo(x, 190); ctx.lineTo(x, trapY + 18); ctx.stroke();
          ctx.fillStyle = i % 2 === 0 ? "#facc15" : "#38bdf8";
          ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x - 15, trapY, 30, 21, 4) : ctx.rect(x - 15, trapY, 30, 21); ctx.fill();

          /* Pulsing Drip Water Droplet + Root Moisture Halo */
          const phase = (t * 1.5 + i * 0.35) % 1;
          const dropY = (H - 164) + phase * 32;
          ctx.fillStyle = "#38bdf8";
          ctx.beginPath(); ctx.arc(x, dropY, 3.6 * (1 - phase * 0.4), 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = `rgba(56, 189, 248, ${(0.45 * (1 - phase)).toFixed(2)})`;
          ctx.lineWidth = 1.8;
          ctx.beginPath(); ctx.ellipse(x, H - 155, 8 + phase * 22, 3 + phase * 7, 0, 0, Math.PI * 2); ctx.stroke();
        }
      } else if (kind.includes("mustard")) {
        /* Golden Hour Rajasthan Sarson (Mustard) Full-Bloom Field */
        const sky = ctx.createLinearGradient(0, 0, 0, H);
        sky.addColorStop(0, "#0c1e4a");
        sky.addColorStop(0.42, "#1d4ed8");
        sky.addColorStop(0.66, "#f59e0b");
        sky.addColorStop(1, "#052e16");
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, W, H);

        const sunG = ctx.createRadialGradient(110, 175, 8, 110, 175, 130);
        sunG.addColorStop(0, "rgba(254, 249, 195, 0.92)");
        sunG.addColorStop(0.35, "rgba(250, 204, 21, 0.38)");
        sunG.addColorStop(1, "rgba(250, 204, 21, 0)");
        ctx.fillStyle = sunG;
        ctx.fillRect(0, 40, 260, 270);

        /* Distant Aravalli Hills Silhouette */
        ctx.fillStyle = "rgba(15, 23, 42, 0.38)";
        ctx.beginPath();
        ctx.moveTo(0, 360);
        ctx.quadraticCurveTo(130, 305, 260, 345);
        ctx.quadraticCurveTo(380, 300, W, 350);
        ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();

        /* Lush Mustard Canopy Layers */
        ctx.fillStyle = "#064e3b";
        ctx.fillRect(0, 355, W, H - 355);

        for (let row = 0; row < 2; row++) {
          const baseY = row === 0 ? H - 180 : H - 125;
          const count = row === 0 ? 9 : 7;
          for (let i = 0; i < count; i++) {
            const x = 34 + i * (W / count);
            const sway = Math.sin(t * 2.0 + i * 0.8 + row) * (row === 0 ? 6 : 10);
            const topY = (row === 0 ? 310 : 255) + (i % 2) * 16;

            ctx.strokeStyle = row === 0 ? "#15803d" : "#22c55e";
            ctx.lineWidth = row === 0 ? 3.5 : 5;
            ctx.beginPath();
            ctx.moveTo(x, baseY + 80);
            ctx.quadraticCurveTo(x + sway * 0.5, (baseY + topY) / 2, x + sway, topY);
            ctx.stroke();

            /* Branching 4-petal golden flower clusters */
            const blooms = [[0, 0, 12], [-15, 22, 10], [15, 20, 10], [-10, 44, 9], [12, 42, 9]];
            blooms.forEach(([ox, oy, rad]) => {
              ctx.fillStyle = row === 0 ? "#eab308" : "#fde047";
              for (let p = 0; p < 4; p++) {
                const a = (p * Math.PI) / 2 + t * 0.4;
                ctx.beginPath();
                ctx.arc(x + sway + ox + Math.cos(a) * (rad * 0.45), topY + oy + Math.sin(a) * (rad * 0.45), rad * 0.48, 0, Math.PI * 2);
                ctx.fill();
              }
            });
          }
        }
      } else {
        /* Precision Agricultural Drone Over Lush Chickpea Rows */
        const sky = ctx.createLinearGradient(0, 0, 0, H);
        sky.addColorStop(0, "#071126");
        sky.addColorStop(0.55, "#0f2942");
        sky.addColorStop(1, "#052415");
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, W, H);

        /* Perspective Crop Rows */
        ctx.fillStyle = "#042012";
        ctx.fillRect(0, 430, W, H - 430);
        for (let r = -3; r <= 7; r++) {
          ctx.strokeStyle = "#16a34a";
          ctx.lineWidth = 10;
          ctx.beginPath();
          ctx.moveTo(W / 2 + (r - 2) * 26, 435);
          ctx.lineTo(W / 2 + (r - 2) * 105, H);
          ctx.stroke();
        }

        const dx = W / 2 + Math.sin(t * 0.95) * 135;
        const dy = 210 + Math.sin(t * 3.1) * 7;

        /* Dual Anti-Drift Atomized Spray Cones */
        [-38, 38].forEach(nozX => {
          const cone = ctx.createLinearGradient(dx + nozX, dy + 16, dx + nozX, 465);
          cone.addColorStop(0, "rgba(110, 231, 183, 0.55)");
          cone.addColorStop(0.6, "rgba(56, 189, 248, 0.18)");
          cone.addColorStop(1, "rgba(56, 189, 248, 0)");
          ctx.fillStyle = cone;
          ctx.beginPath();
          ctx.moveTo(dx + nozX - 6, dy + 16);
          ctx.lineTo(dx + nozX - 56, 465);
          ctx.lineTo(dx + nozX + 56, 465);
          ctx.lineTo(dx + nozX + 6, dy + 16);
          ctx.closePath();
          ctx.fill();
        });

        /* Quadcopter Arms, Spinning Rotors & Tank */
        ctx.strokeStyle = "#e2e8f0";
        ctx.lineWidth = 4.5;
        ctx.beginPath(); ctx.moveTo(dx - 64, dy); ctx.lineTo(dx + 64, dy); ctx.stroke();
        [-64, 64].forEach(rx => {
          ctx.strokeStyle = "rgba(147, 197, 253, 0.7)";
          ctx.lineWidth = 2.5;
          const span = 20 + Math.sin(t * 40) * 6;
          ctx.beginPath(); ctx.moveTo(dx + rx - span, dy - 7); ctx.lineTo(dx + rx + span, dy - 7); ctx.stroke();
        });
        ctx.fillStyle = "#f8fafc";
        ctx.beginPath(); ctx.roundRect ? ctx.roundRect(dx - 24, dy - 11, 48, 22, 7) : ctx.rect(dx - 24, dy - 11, 48, 22); ctx.fill();
        ctx.fillStyle = "#10b981";
        ctx.beginPath(); ctx.arc(dx, dy, 5, 0, Math.PI * 2); ctx.fill();
      }

      state.raf = requestAnimationFrame(paint);
    }

    state.raf = requestAnimationFrame(paint);
    canvasLoops.set(cv, state);
  }

  /* ---------------- Render Streamlined Reels Stage ---------------- */
  function renderReelsStage(stage, ctxApi) {
    stopAllReelsMedia();
    activeCtxApi = ctxApi;
    const isHi = ctxApi.isHi();
    const reels = buildReelListFromCommunity(ctxApi.getPosts());
    currentReelsList = reels;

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
      const vSec = Math.min(180, Number(p.videoSec || 16) || 16);
      const extEmb = ctxApi.parseEmbed(p.embedUrl || p.mediaUrl);

      let visualStageHtml = "";
      if (p.mediaType === "video" && String(p.mediaUrl).startsWith("canvas_reel://")) {
        const rKind = p.mediaUrl.replace("canvas_reel://", "");
        visualStageHtml = `<canvas class="vr-media-el" width="480" height="760" data-reel="${esc(rKind)}" data-sec="${vSec}"></canvas>`;
      } else if (p.mediaType === "video" && extEmb) {
        visualStageHtml = `<iframe class="vr-media-el" src="${esc(extEmb)}" allow="autoplay; encrypted-media" allowfullscreen></iframe>`;
      } else if (p.mediaType === "video") {
        const rFit = p.mediaShape === "diagram" ? "contain" : "cover";
        const rPos = `${Number(p.focalX != null ? p.focalX : 50)}% ${Number(p.focalY != null ? p.focalY : 50)}%`;
        visualStageHtml = `<video class="vr-media-el" src="${esc(p.mediaUrl)}" style="object-fit:${rFit};object-position:${rPos}" loop playsinline webkit-playsinline muted></video>`;
      } else {
        const iFit = p.mediaShape === "diagram" ? "contain" : "cover";
        const iPos = `${Number(p.focalX != null ? p.focalX : 50)}% ${Number(p.focalY != null ? p.focalY : 50)}%`;
        visualStageHtml = `<img class="vr-media-el vr-kenburns" src="${esc(p.mediaUrl)}" style="object-fit:${iFit};object-position:${iPos}" alt="">`;
      }

      const exprBtnsHtml = EXPRESSIONS.map(ex => {
        const cnt = getExprCount(p, ex.key);
        return `
          <button type="button" class="vr-expr-chip" data-rexpr="${esc(p.id)}::${ex.key}" data-emoji="${ex.emoji}" title="${esc(isHi ? ex.hi : ex.en)}">
            <span class="vr-em">${ex.emoji}</span>
            <span class="vr-ecnt">${fmtNum(cnt)}</span>
          </button>`;
      }).join("");

      /* Unified Aligned Bottom Music Track Bar (Disc + Equalizer + Progress + Toggle) */
      const musicBarHtml = p.musicTrack ? `
        <div class="vr-music-bar ${soundEnabled ? "playing" : ""}" data-rtoggle-sound="${esc(p.id)}">
          <div class="vr-mbar-disc">
            <img src="${esc(p.musicTrack.artUrl || p.authorAvatar || "./icon-192.png")}" alt="">
          </div>
          <div class="vr-mbar-meta">
            <div class="vr-mbar-row1">
              <span class="vs-eq-bars"><i></i><i></i><i></i></span>
              <span class="vr-mbar-title">🎵 ${esc(p.musicTrack.title)}</span>
            </div>
            <div class="vr-mbar-prog"><i data-song-prog="reel::${esc(p.id)}"></i></div>
          </div>
          <span class="vr-mbar-state">${ic(soundEnabled ? "volumeOn" : "volumeOff", 14)}</span>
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
            <div class="vr-center-state"></div>
            <div class="vr-float-layer"></div>
          </div>

          <!-- Clean 5-Action Right Rail (Zero Overlap with Bottom Music or Expressions) -->
          <aside class="vr-side-rail">
            <div class="vr-av-box" data-ropen-uid="${esc(p.uid)}">
              <img src="${esc(p.authorAvatar || "./icon-192.png")}" alt="">
              ${!isMe ? `<button type="button" class="vr-av-plus ${isFol ? "on" : ""}" data-rfollow="${esc(p.uid)}">${isFol ? "✓" : "+"}</button>` : ""}
            </div>

            <button type="button" class="vr-rail-btn ${liked ? "liked" : ""}" data-rlike="${esc(p.id)}" aria-label="Like">
              <span class="vr-ric">${ic(liked ? "heartFill" : "heart", 21)}</span>
              <small data-rlikecnt="${esc(p.id)}">${fmtNum(p.likes)}</small>
            </button>

            <button type="button" class="vr-rail-btn ${cmtOpen ? "active" : ""}" data-rcmt-tog="${esc(p.id)}" aria-label="Comments">
              <span class="vr-ric">${ic("comment", 20)}</span>
              <small>${fmtNum(cmtCnt)}</small>
            </button>

            <button type="button" class="vr-rail-btn" data-rrepost="${esc(p.id)}" aria-label="Repost">
              <span class="vr-ric">${ic("repost", 19)}</span>
              <small>${fmtNum(p.reposts)}</small>
            </button>

            <button type="button" class="vr-rail-btn" data-rshare="${esc(p.id)}" aria-label="Share">
              <span class="vr-ric">${ic("share", 19)}</span>
              <small>${isHi ? "शेयर" : "Share"}</small>
            </button>
          </aside>

          <!-- Aligned Bottom Stack: Author -> Caption -> Unified Music Bar -> Expressions -->
          <div class="vr-bot-info">
            <div class="vr-author-row" data-ropen-uid="${esc(p.uid)}">
              <strong>@${esc(handle)}</strong>
              ${p.verified ? '<span class="vs-ver-tick">✓</span>' : ""}
              <span class="vr-loc-pill">${esc((p.location || "India").split(",")[0])}</span>
            </div>
            <p class="vr-caption">${esc(locText(p.text, isHi))}</p>
            ${musicBarHtml}
            <div class="vr-expr-bar">
              ${exprBtnsHtml}
            </div>
          </div>

          <!-- In-Reel Glass Comments Drawer -->
          <div class="vr-cmt-drawer ${cmtOpen ? "open" : ""}">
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

    /* Whisper-Clean Top Overlay (No Redundant Back Button; Direct Sound Pill + Create Reel) */
    stage.innerHTML = `
      <div class="vr-shell" data-no-3dswipe="1">
        <div class="vr-top-hud">
          <span class="vr-hud-counter" id="vrHudCounter">1 / ${reels.length}</span>
          <div style="display:flex;gap:7px;align-items:center">
            <button type="button" class="vr-hud-pill sound ${soundEnabled ? "on" : ""}" id="vrGlobalSoundPill">
              ${ic(soundEnabled ? "volumeOn" : "volumeOff", 14)}
              <span>${soundEnabled ? (isHi ? "ध्वनि चालू" : "Sound ON") : (isHi ? "ध्वनि सुनें" : "Tap Sound")}</span>
            </button>
            <button type="button" class="vr-hud-pill pri" id="vrCreateReelBtn">${ic("camera", 14)} <span>${isHi ? "+ रील" : "+ Reel"}</span></button>
          </div>
        </div>
        <div class="vr-vdeck" id="vrVerticalDeck">
          ${slidesHtml}
        </div>
      </div>
    `;

    const deckEl = document.getElementById("vrVerticalDeck");
    document.getElementById("vrCreateReelBtn")?.addEventListener("click", () => ctxApi.openCompose("video"));

    /* In-place Global Sound Toggle (Zero DOM Flash!) */
    const toggleReelSoundInPlace = async () => {
      soundEnabled = !soundEnabled;
      const curSlide = deckEl?.querySelector(`.vr-slide[data-rpost-id="${safeSel(activeReelPid)}"]`) || deckEl?.querySelector(".vr-slide");
      await syncAudioForActiveSlide(curSlide);
    };

    document.getElementById("vrGlobalSoundPill")?.addEventListener("click", e => {
      e.stopPropagation();
      toggleReelSoundInPlace();
    });

    stage.querySelectorAll("[data-rtoggle-sound]").forEach(bar => {
      bar.addEventListener("click", e => {
        e.stopPropagation();
        toggleReelSoundInPlace();
      });
    });

    stage.querySelectorAll("canvas[data-reel]").forEach(mountAnimatedCanvasInReel);

    /* Wire Vertical Top-Down Snap Observer */
    if ("IntersectionObserver" in window && deckEl) {
      reelObserver = new IntersectionObserver(entries => {
        entries.forEach(ent => {
          if (ent.isIntersecting && ent.intersectionRatio >= 0.6) {
            const slide = ent.target;
            const pid = slide.getAttribute("data-rpost-id");
            const idx = Number(slide.getAttribute("data-ridx") || 0);
            const cntLbl = document.getElementById("vrHudCounter");
            if (cntLbl) cntLbl.textContent = `${idx + 1} / ${reels.length}`;
            if (activeReelPid !== pid) {
              syncAudioForActiveSlide(slide);
            }
            ctxApi.recordImpression(pid);
          }
        });
      }, { root: deckEl, threshold: [0.62] });

      stage.querySelectorAll(".vr-slide").forEach(s => reelObserver.observe(s));
    }

    /* Double-Tap Heart + Single-Tap Lockstep Visual/Audio Pause-Play */
    stage.querySelectorAll("[data-rdbl]").forEach(surface => {
      let lastTap = 0;
      let singleTimer = null;
      surface.addEventListener("click", e => {
        const pid = surface.getAttribute("data-rdbl");
        const slide = surface.closest(".vr-slide");
        const now = Date.now();
        if (now - lastTap < 280) {
          clearTimeout(singleTimer);
          e.preventDefault();
          spawnFloatingExpression(slide, "❤️", 5);
          flashCenterIndicator(slide, "heartFill");
          if (!ctxApi.isLiked(pid)) {
            ctxApi.toggleLike(pid, true);
            const lBtn = slide?.querySelector("[data-rlike]");
            lBtn?.classList.add("liked");
            const lIc = lBtn?.querySelector(".vr-ric");
            if (lIc) lIc.innerHTML = ic("heartFill", 21);
            const lCnt = slide?.querySelector(`[data-rlikecnt="${safeSel(pid)}"]`);
            const post = reels.find(x => x.id === pid);
            if (lCnt && post) lCnt.textContent = fmtNum(post.likes);
          }
          lastTap = 0;
        } else {
          lastTap = now;
          singleTimer = setTimeout(() => {
            const vid = surface.querySelector("video");
            const cv  = surface.querySelector("canvas[data-reel]");
            const cvSt = cv ? canvasLoops.get(cv) : null;
            let nowPaused = false;
            if (vid) {
              if (vid.paused) { vid.play().catch(() => {}); nowPaused = false; }
              else { vid.pause(); nowPaused = true; }
            } else if (cvSt) {
              cvSt.paused = !cvSt.paused;
              nowPaused = cvSt.paused;
            }
            if (soundEnabled && window.fpMusicStudio && typeof window.fpMusicStudio.setPaused === "function") {
              window.fpMusicStudio.setPaused(nowPaused);
            }
            flashCenterIndicator(slide, nowPaused ? "pause" : "play");
            refreshSoundIndicatorsInDOM();
          }, 240);
        }
      });
    });

    /* Live Floating Expressions (In-Place Update) */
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
          const slide = btn.closest(".vr-slide");
          slide?.querySelector("[data-rlike]")?.classList.add("liked");
          const lCnt = slide?.querySelector(`[data-rlikecnt="${safeSel(pid)}"]`);
          if (lCnt) lCnt.textContent = fmtNum(post.likes);
        }
      });
    });

    /* Right-Rail Like (In-Place Update Without Resetting Reel!) */
    stage.querySelectorAll("[data-rlike]").forEach(b => {
      b.addEventListener("click", e => {
        e.stopPropagation();
        const pid = b.getAttribute("data-rlike");
        const slide = b.closest(".vr-slide");
        const wasLiked = ctxApi.isLiked(pid);
        if (!wasLiked) spawnFloatingExpression(slide, "❤️", 4);
        ctxApi.toggleLike(pid, true);
        const nowLiked = ctxApi.isLiked(pid);
        b.classList.toggle("liked", nowLiked);
        const ric = b.querySelector(".vr-ric");
        if (ric) ric.innerHTML = ic(nowLiked ? "heartFill" : "heart", 21);
        const post = reels.find(x => x.id === pid);
        const lCnt = slide?.querySelector(`[data-rlikecnt="${safeSel(pid)}"]`);
        if (lCnt && post) lCnt.textContent = fmtNum(post.likes);
      });
    });

    stage.querySelectorAll("[data-rfollow]").forEach(b => {
      b.addEventListener("click", e => {
        e.stopPropagation();
        const uid = b.getAttribute("data-rfollow");
        ctxApi.toggleFollow(uid, true);
        const nowFol = ctxApi.isFollowed(uid);
        b.classList.toggle("on", nowFol);
        b.textContent = nowFol ? "✓" : "+";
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
      b.addEventListener("click", e => {
        e.preventDefault();
        e.stopPropagation();
        const pid = b.getAttribute("data-rshare");
        if (typeof window.fpOpenInternalShareStudio === "function") {
          window.fpOpenInternalShareStudio(pid);
        } else {
          ctxApi.sharePost(pid);
        }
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
        const inp = stage.querySelector(`input[data-rcmt-inp="${safeSel(pid)}"]`);
        const val = (inp?.value || "").trim();
        if (val) {
          ctxApi.submitComment(pid, val);
        }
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
    isReelPost: isReelEligiblePost,
    renderStage: renderReelsStage,
    stop: stopAllReelsMedia,
    openPostInReels: postId => {
      if (!window.fpVadSambad) return;
      window.fpVadSambad.openFilter("videos");
      setTimeout(() => {
        const deck = document.getElementById("vrVerticalDeck");
        const sl = deck?.querySelector(`.vr-slide[data-rpost-id="${safeSel(postId)}"]`);
        if (sl) sl.scrollIntoView({ behavior: "smooth" });
      }, 90);
    }
  };
})();
