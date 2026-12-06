/* ==========================================================================
   Madhav Agrawal Portfolio — Vanilla JS Interactive Physics & Simulators
   Zero dependencies
   ========================================================================== */

(() => {
  "use strict";

  const CONFIG = {
    githubUrl: "https://github.com/madhav4coding",
    linkedinUrl: "https://www.linkedin.com/in/madhav-agrawal-a59614362",
    contactEmail: "hello@madhavagrawal.dev",
    liveClientUrl: "https://shree-kv.vercel.app"
  };

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isTouchPointer = window.matchMedia("(pointer: coarse)").matches;

  /* ------------------------------------------------------------------------
     Utility Helpers
     ------------------------------------------------------------------------ */
  function showToast(message) {
    const container = document.getElementById("toastContainer");
    if (!container) return;

    const toast = document.createElement("div");
    toast.className = "toast";
    toast.textContent = message;
    container.appendChild(toast);

    window.setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transform = "translateY(6px)";
      toast.style.transition = "opacity 180ms ease, transform 180ms ease";
      window.setTimeout(() => toast.remove(), 200);
    }, 2400);
  }

  async function copyToClipboard(text, label) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const temp = document.createElement("textarea");
        temp.value = text;
        temp.style.position = "fixed";
        temp.style.opacity = "0";
        document.body.appendChild(temp);
        temp.select();
        document.execCommand("copy");
        temp.remove();
      }
      showToast(`Copied ${label}: ${text}`);
    } catch {
      showToast(`Unable to copy automatically — ${text}`);
    }
  }

  function jumpToSection(selector) {
    const el = document.querySelector(selector);
    if (!el) return;
    el.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth", block: "start" });
  }

  /* ------------------------------------------------------------------------
     1. Top Scroll Progress Bar
     ------------------------------------------------------------------------ */
  function initScrollProgress() {
    const bar = document.getElementById("scrollProgressBar");
    if (!bar) return;

    let ticking = false;
    function updateBar() {
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;
      bar.style.width = `${pct.toFixed(2)}%`;
      ticking = false;
    }

    window.addEventListener(
      "scroll",
      () => {
        if (!ticking) {
          window.requestAnimationFrame(updateBar);
          ticking = true;
        }
      },
      { passive: true }
    );
    updateBar();
  }

  /* ------------------------------------------------------------------------
     2. Hero Staggered Character & Word Reveal
     ------------------------------------------------------------------------ */
  function initHeroReveal() {
    const title = document.getElementById("heroTitle");
    const subtitle = document.getElementById("heroSubtitle");

    if (title && !prefersReducedMotion) {
      const text = title.textContent.trim();
      title.textContent = "";
      Array.from(text).forEach((char, idx) => {
        if (char === " ") {
          title.appendChild(document.createTextNode(" "));
          return;
        }
        const span = document.createElement("span");
        span.className = "char-span";
        span.textContent = char;
        span.style.animationDelay = `${80 + idx * 28}ms`;
        title.appendChild(span);
      });
    }

    if (subtitle && !prefersReducedMotion) {
      const words = subtitle.textContent.trim().split(/\s+/);
      subtitle.textContent = "";
      words.forEach((word, idx) => {
        const span = document.createElement("span");
        span.className = "word-span";
        span.textContent = word;
        span.style.animationDelay = `${240 + idx * 26}ms`;
        subtitle.appendChild(span);
        if (idx < words.length - 1) {
          subtitle.appendChild(document.createTextNode(" "));
        }
      });
    }

    document.querySelectorAll(".reveal-stagger").forEach((el) => {
      const delay = Number(el.getAttribute("data-delay") || 0);
      el.style.animationDelay = `${delay}ms`;
    });
  }

  /* ------------------------------------------------------------------------
     3. Interactive Hero Dot-Matrix Canvas (Cursor Ripple + Smooth Decay)
     ------------------------------------------------------------------------ */
  function initDotMatrixCanvas() {
    const canvas = document.getElementById("dotMatrixCanvas");
    const hero = document.getElementById("hero");
    if (!canvas || !hero) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const spacing = 28;
    const radiusInfluence = 148;
    let width = 0;
    let height = 0;
    let cols = 0;
    let rows = 0;
    let energyGrid = new Float32Array(0);
    let pointer = { x: -9999, y: -9999, active: false };
    let ripples = [];
    let rafId = null;

    function resize() {
      const rect = hero.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      cols = Math.ceil(width / spacing) + 1;
      rows = Math.ceil(height / spacing) + 1;
      energyGrid = new Float32Array(cols * rows);

      if (prefersReducedMotion) {
        drawStatic();
      }
    }

    function drawStatic() {
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = "rgba(255, 255, 255, 0.10)";
      for (let r = 0; r < rows; r++) {
        const y = r * spacing + 14;
        for (let c = 0; c < cols; c++) {
          const x = c * spacing + 14;
          ctx.beginPath();
          ctx.arc(x, y, 1.05, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    function spawnRipple(x, y) {
      ripples.push({ x, y, radius: 0, maxRadius: 220, strength: 1 });
      if (ripples.length > 5) ripples.shift();
    }

    function frame() {
      ctx.clearRect(0, 0, width, height);

      for (let i = ripples.length - 1; i >= 0; i--) {
        ripples[i].radius += 5.2;
        ripples[i].strength *= 0.96;
        if (ripples[i].radius > ripples[i].maxRadius || ripples[i].strength < 0.04) {
          ripples.splice(i, 1);
        }
      }

      for (let r = 0; r < rows; r++) {
        const y = r * spacing + 14;
        for (let c = 0; c < cols; c++) {
          const idx = r * cols + c;
          const x = c * spacing + 14;

          let target = 0;
          if (pointer.active) {
            const dx = x - pointer.x;
            const dy = y - pointer.y;
            const dist = Math.hypot(dx, dy);
            if (dist < radiusInfluence) {
              target = Math.pow(1 - dist / radiusInfluence, 1.6);
            }
          }

          for (let k = 0; k < ripples.length; k++) {
            const rp = ripples[k];
            const dist = Math.hypot(x - rp.x, y - rp.y);
            const band = Math.abs(dist - rp.radius);
            if (band < 34) {
              const wave = (1 - band / 34) * rp.strength * 0.85;
              if (wave > target) target = wave;
            }
          }

          // Smooth attack & exponential decay
          if (target > energyGrid[idx]) {
            energyGrid[idx] += (target - energyGrid[idx]) * 0.28;
          } else {
            energyGrid[idx] *= 0.91;
          }

          const e = energyGrid[idx];
          const dotRadius = 1.05 + e * 1.45;

          if (e > 0.03) {
            const alpha = 0.1 + e * 0.65;
            ctx.fillStyle = `rgba(16, 185, 129, ${alpha.toFixed(3)})`;
          } else {
            ctx.fillStyle = "rgba(255, 255, 255, 0.085)";
          }

          ctx.beginPath();
          ctx.arc(x, y, dotRadius, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      rafId = window.requestAnimationFrame(frame);
    }

    hero.addEventListener("pointermove", (e) => {
      const rect = hero.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      pointer.active = true;
    });

    hero.addEventListener("pointerleave", () => {
      pointer.active = false;
    });

    hero.addEventListener("pointerdown", (e) => {
      if (e.target.closest("a, button")) return;
      const rect = hero.getBoundingClientRect();
      spawnRipple(e.clientX - rect.left, e.clientY - rect.top);
    });

    window.addEventListener("resize", resize);
    resize();

    if (!prefersReducedMotion) {
      rafId = window.requestAnimationFrame(frame);
    }

    window.addEventListener("beforeunload", () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    });
  }

  /* ------------------------------------------------------------------------
     4. Tactile Physics: Magnetic Buttons, 3D Card Tilt & Border Spotlight
     ------------------------------------------------------------------------ */
  function initTactilePhysics() {
    if (isTouchPointer || prefersReducedMotion) return;

    // Spring-physics magnetic buttons
    document.querySelectorAll("[data-magnetic]").forEach((btn) => {
      btn.addEventListener("pointermove", (e) => {
        const rect = btn.getBoundingClientRect();
        const relX = e.clientX - (rect.left + rect.width / 2);
        const relY = e.clientY - (rect.top + rect.height / 2);
        btn.style.transform = `translate3d(${(relX * 0.18).toFixed(2)}px, ${(relY * 0.22).toFixed(2)}px, 0)`;
      });

      btn.addEventListener("pointerleave", () => {
        btn.style.transform = "translate3d(0, 0, 0)";
      });
    });

    // Subtle 3D perspective card tilt + cursor-tracking radial border spotlight
    document.querySelectorAll(".tactile-card").forEach((card) => {
      const isSpotlight = card.classList.contains("spotlight-card");
      const maxTilt = isSpotlight ? 1.1 : 2.6;

      card.addEventListener("pointermove", (e) => {
        const rect = card.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        card.style.setProperty("--spot-x", `${x.toFixed(1)}px`);
        card.style.setProperty("--spot-y", `${y.toFixed(1)}px`);
        card.style.setProperty("--spot-opacity", "1");

        // Keep sliders steady while dragging
        if (e.target.closest("input[type='range']")) {
          card.style.transform = "perspective(1200px) rotateX(0deg) rotateY(0deg)";
          return;
        }

        const normX = (x / rect.width) * 2 - 1;
        const normY = (y / rect.height) * 2 - 1;
        const rotY = (normX * maxTilt).toFixed(2);
        const rotX = (-normY * maxTilt).toFixed(2);

        card.style.transform = `perspective(1200px) rotateX(${rotX}deg) rotateY(${rotY}deg)`;
      });

      card.addEventListener("pointerleave", () => {
        card.style.setProperty("--spot-opacity", "0");
        card.style.transform = "perspective(1200px) rotateX(0deg) rotateY(0deg)";
      });
    });
  }

  /* ------------------------------------------------------------------------
     5. IntersectionObserver Scroll Reveals
     ------------------------------------------------------------------------ */
  function initScrollReveals() {
    const items = document.querySelectorAll(".scroll-reveal");
    if (!items.length) return;

    if (prefersReducedMotion || !("IntersectionObserver" in window)) {
      items.forEach((el) => el.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: "0px 0px -30px 0px" }
    );

    items.forEach((el) => observer.observe(el));
  }

  /* ------------------------------------------------------------------------
     6. Centerpiece Spotlight — Live EAR & Drowsiness Telemetry Simulator
     ------------------------------------------------------------------------ */
  const fatigueSim = {
    openness: 82,
    threshold: 0.23,
    ear: 0.313,
    state: "FOCUSED",
    closedFrames: 0,
    presetAnimId: null,
    triggerBlink: null,
    triggerDrowsy: null,
    resetFocus: null
  };

  function initFatigueSimulator() {
    const opennessSlider = document.getElementById("eyeOpennessSlider");
    const thresholdSlider = document.getElementById("earThresholdSlider");
    const opennessVal = document.getElementById("eyeOpennessValue");
    const thresholdVal = document.getElementById("earThresholdValue");
    const formulaReadout = document.getElementById("earFormulaReadout");

    const stateBadge = document.getElementById("earStateBadge");
    const stateText = document.getElementById("earStateText");
    const stageFocused = document.getElementById("stageFocused");
    const stageBlink = document.getElementById("stageBlink");
    const stageAlert = document.getElementById("stageAlert");

    const telEar = document.getElementById("telemetryEarVal");
    const telThresh = document.getElementById("telemetryThreshVal");
    const telFrames = document.getElementById("telemetryFramesVal");

    const blinkBtn = document.getElementById("simulateBlinkBtn");
    const drowsyBtn = document.getElementById("simulateDrowsyBtn");
    const resetBtn = document.getElementById("resetFocusBtn");

    // SVG landmark nodes
    const polygon = document.getElementById("eyeContourPolygon");
    const spanVertLeft = document.getElementById("eyeSpanVertLeft");
    const spanVertRight = document.getElementById("eyeSpanVertRight");
    const irisGroup = document.getElementById("eyeIrisGroup");
    const nodes = {
      p1: document.getElementById("node-p1"),
      p2: document.getElementById("node-p2"),
      p3: document.getElementById("node-p3"),
      p4: document.getElementById("node-p4"),
      p5: document.getElementById("node-p5"),
      p6: document.getElementById("node-p6")
    };

    const waveCanvas = document.getElementById("earWaveformCanvas");
    const waveCtx = waveCanvas ? waveCanvas.getContext("2d") : null;

    if (!opennessSlider || !thresholdSlider || !polygon || !waveCanvas || !waveCtx) return;

    const ALERT_FRAMES_REQUIRED = 18;
    const MAX_SAMPLES = 130;
    const samples = new Array(MAX_SAMPLES).fill(0.31);
    let waveWidth = 0;
    let waveHeight = 0;

    function resizeWaveCanvas() {
      const wrap = waveCanvas.parentElement;
      if (!wrap) return;
      const rect = wrap.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      waveWidth = rect.width;
      waveHeight = rect.height;
      waveCanvas.width = Math.floor(waveWidth * dpr);
      waveCanvas.height = Math.floor(waveHeight * dpr);
      waveCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function getStateColor(state) {
      if (state === "FATIGUE ALERT TRIGGERED") return "#EF4444";
      if (state === "BLINK") return "#F59E0B";
      return "#10B981";
    }

    function updateEyeSvg(opennessPct, state) {
      const ratio = Math.max(0, Math.min(1, opennessPct / 100));
      // Vertical half-opening in px (1.5px closed -> 43px wide open)
      const dy = 1.5 + ratio * 41.5;
      const horizSpan = 230; // p1(65) to p4(295)
      const ear = (2 * dy + 2 * dy) / (2 * horizSpan);
      fatigueSim.ear = ear;

      const topY = 100 - dy;
      const botY = 100 + dy;

      const pts = {
        p1: [65, 100],
        p2: [132, topY],
        p3: [228, topY],
        p4: [295, 100],
        p5: [228, botY],
        p6: [132, botY]
      };

      const polyString = Object.values(pts)
        .map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`)
        .join(" ");
      polygon.setAttribute("points", polyString);

      spanVertLeft.setAttribute("y1", topY.toFixed(1));
      spanVertLeft.setAttribute("y2", botY.toFixed(1));
      spanVertRight.setAttribute("y1", topY.toFixed(1));
      spanVertRight.setAttribute("y2", botY.toFixed(1));

      Object.entries(pts).forEach(([key, [x, y]]) => {
        if (nodes[key]) {
          nodes[key].setAttribute("transform", `translate(${x.toFixed(1)},${y.toFixed(1)})`);
        }
      });

      const color = getStateColor(state);
      const fillAlpha = state === "FATIGUE ALERT TRIGGERED" ? "rgba(239,68,68,0.14)" : state === "BLINK" ? "rgba(245,158,11,0.12)" : "rgba(16,185,129,0.08)";
      polygon.setAttribute("stroke", color);
      polygon.setAttribute("fill", fillAlpha);
      spanVertLeft.setAttribute("stroke", color);
      spanVertRight.setAttribute("stroke", color);

      Object.values(nodes).forEach((node) => {
        if (!node) return;
        const circle = node.querySelector("circle");
        if (circle) circle.setAttribute("stroke", color);
      });

      if (irisGroup) {
        const irisScaleY = Math.max(0.12, Math.min(1, dy / 28));
        irisGroup.setAttribute("transform", `translate(180,100) scale(1, ${irisScaleY.toFixed(3)}) translate(-180,-100)`);
        irisGroup.style.opacity = ratio < 0.08 ? "0.15" : "1";
      }

      if (formulaReadout) formulaReadout.textContent = `EAR = ${ear.toFixed(3)}`;
      if (formulaReadout) formulaReadout.style.color = color;
      if (telEar) telEar.textContent = ear.toFixed(3);
      if (telThresh) telThresh.textContent = fatigueSim.threshold.toFixed(3);
      if (opennessVal) opennessVal.textContent = `${Math.round(opennessPct)}%`;
      if (thresholdVal) thresholdVal.textContent = fatigueSim.threshold.toFixed(3);
    }

    function syncStateUI() {
      const state = fatigueSim.state;
      if (stateBadge) stateBadge.setAttribute("data-state", state);
      if (stateText) stateText.textContent = state;

      if (stageFocused) stageFocused.classList.toggle("active", state === "FOCUSED");
      if (stageBlink) stageBlink.classList.toggle("active", state === "BLINK");
      if (stageAlert) stageAlert.classList.toggle("active", state === "FATIGUE ALERT TRIGGERED");

      if (telFrames) {
        telFrames.textContent = `${Math.min(fatigueSim.closedFrames, ALERT_FRAMES_REQUIRED)} / ${ALERT_FRAMES_REQUIRED}`;
        telFrames.style.color = getStateColor(state);
      }
    }

    function drawWaveform() {
      if (!waveWidth || !waveHeight) return;
      const ctx = waveCtx;
      ctx.clearRect(0, 0, waveWidth, waveHeight);

      const padLeft = 40;
      const padRight = 12;
      const padTop = 14;
      const padBot = 20;
      const plotW = waveWidth - padLeft - padRight;
      const plotH = waveHeight - padTop - padBot;

      const minEar = 0.0;
      const maxEar = 0.42;
      const yForEar = (val) => {
        const clamped = Math.max(minEar, Math.min(maxEar, val));
        return padTop + plotH - ((clamped - minEar) / (maxEar - minEar)) * plotH;
      };

      // Subtle reference horizontal lines
      ctx.font = "10px 'JetBrains Mono', monospace";
      ctx.textBaseline = "middle";
      [0.1, 0.2, 0.3].forEach((tick) => {
        const y = yForEar(tick);
        ctx.strokeStyle = "rgba(255,255,255,0.06)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(padLeft, y);
        ctx.lineTo(waveWidth - padRight, y);
        ctx.stroke();

        ctx.fillStyle = "#71717A";
        ctx.fillText(tick.toFixed(2), 6, y);
      });

      // Shaded threshold alert zone
      const threshY = yForEar(fatigueSim.threshold);
      ctx.fillStyle = "rgba(239, 68, 68, 0.06)";
      ctx.fillRect(padLeft, threshY, plotW, padTop + plotH - threshY);

      // Dashed threshold line
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = "rgba(245, 158, 11, 0.72)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(padLeft, threshY);
      ctx.lineTo(waveWidth - padRight, threshY);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = "#F59E0B";
      ctx.fillText(`THRESH ${fatigueSim.threshold.toFixed(2)}`, padLeft + 6, Math.max(padTop + 8, threshY - 9));

      // Rolling EAR trace
      const lineColor = getStateColor(fatigueSim.state);
      ctx.strokeStyle = lineColor;
      ctx.lineWidth = 2;
      ctx.lineJoin = "round";
      ctx.beginPath();

      samples.forEach((sample, i) => {
        const x = padLeft + (i / (samples.length - 1)) * plotW;
        const y = yForEar(sample);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();

      // Live head dot
      const lastX = padLeft + plotW;
      const lastY = yForEar(samples[samples.length - 1]);
      ctx.fillStyle = "#09090B";
      ctx.strokeStyle = lineColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(lastX, lastY, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    function stopPresetAnim() {
      if (fatigueSim.presetAnimId) {
        window.cancelAnimationFrame(fatigueSim.presetAnimId);
        fatigueSim.presetAnimId = null;
      }
    }

    function setOpenness(val) {
      fatigueSim.openness = Math.max(0, Math.min(100, val));
      opennessSlider.value = String(Math.round(fatigueSim.openness));
      updateEyeSvg(fatigueSim.openness, fatigueSim.state);
    }

    function simulateBlink() {
      stopPresetAnim();
      const startOpenness = Math.max(fatigueSim.openness, 76);
      const duration = 360;
      const start = performance.now();

      function step(now) {
        const t = Math.min(1, (now - start) / duration);
        // Symmetric dip down to 6% and back up
        const dip = Math.sin(t * Math.PI);
        const current = startOpenness - dip * (startOpenness - 6);
        setOpenness(current);

        if (t < 1) {
          fatigueSim.presetAnimId = window.requestAnimationFrame(step);
        } else {
          setOpenness(82);
          fatigueSim.presetAnimId = null;
        }
      }
      fatigueSim.presetAnimId = window.requestAnimationFrame(step);
    }

    function simulateDrowsiness() {
      stopPresetAnim();
      const startVal = fatigueSim.openness;
      const targetVal = 11;
      const duration = 450;
      const start = performance.now();

      function step(now) {
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        setOpenness(startVal + (targetVal - startVal) * eased);
        if (t < 1) {
          fatigueSim.presetAnimId = window.requestAnimationFrame(step);
        } else {
          fatigueSim.presetAnimId = null;
        }
      }
      fatigueSim.presetAnimId = window.requestAnimationFrame(step);
    }

    function resetFocus() {
      stopPresetAnim();
      fatigueSim.closedFrames = 0;
      fatigueSim.threshold = 0.23;
      thresholdSlider.value = "0.23";
      fatigueSim.state = "FOCUSED";
      setOpenness(82);
      syncStateUI();
    }

    fatigueSim.triggerBlink = simulateBlink;
    fatigueSim.triggerDrowsy = simulateDrowsiness;
    fatigueSim.resetFocus = resetFocus;

    opennessSlider.addEventListener("input", () => {
      stopPresetAnim();
      fatigueSim.openness = Number(opennessSlider.value);
      updateEyeSvg(fatigueSim.openness, fatigueSim.state);
    });

    thresholdSlider.addEventListener("input", () => {
      fatigueSim.threshold = Number(thresholdSlider.value);
      updateEyeSvg(fatigueSim.openness, fatigueSim.state);
    });

    if (blinkBtn) blinkBtn.addEventListener("click", simulateBlink);
    if (drowsyBtn) drowsyBtn.addEventListener("click", simulateDrowsiness);
    if (resetBtn) resetBtn.addEventListener("click", resetFocus);

    // 30 FPS telemetry sampling loop
    let lastTick = 0;
    function tick(now) {
      if (now - lastTick >= 33) {
        lastTick = now;

        // Subtle organic ocular micro-variation when not closed
        const jitter = fatigueSim.openness > 15 ? Math.sin(now * 0.005) * 0.004 : 0;
        const measuredEar = Math.max(0.015, fatigueSim.ear + jitter);

        if (measuredEar < fatigueSim.threshold) {
          fatigueSim.closedFrames += 1;
          fatigueSim.state =
            fatigueSim.closedFrames >= ALERT_FRAMES_REQUIRED ? "FATIGUE ALERT TRIGGERED" : "BLINK";
        } else {
          fatigueSim.closedFrames = 0;
          fatigueSim.state = "FOCUSED";
        }

        samples.push(measuredEar);
        if (samples.length > MAX_SAMPLES) samples.shift();

        updateEyeSvg(fatigueSim.openness, fatigueSim.state);
        syncStateUI();
        drawWaveform();
      }
      window.requestAnimationFrame(tick);
    }

    window.addEventListener("resize", resizeWaveCanvas);
    resizeWaveCanvas();
    updateEyeSvg(fatigueSim.openness, fatigueSim.state);
    syncStateUI();
    drawWaveform();
    window.requestAnimationFrame(tick);
  }

  /* ------------------------------------------------------------------------
     7. Projects Grid: Expected Loss Calculator & Analytics Sparkline
     ------------------------------------------------------------------------ */
  function initCreditRiskCalculator() {
    const pdSlider = document.getElementById("pdSlider");
    const lgdSlider = document.getElementById("lgdSlider");
    const eadSlider = document.getElementById("eadSlider");

    const pdVal = document.getElementById("pdValue");
    const lgdVal = document.getElementById("lgdValue");
    const eadVal = document.getElementById("eadValue");
    const elAmount = document.getElementById("elAmountReadout");
    const tierBadge = document.getElementById("elRiskTierBadge");
    const lossRateEl = document.getElementById("lossRateReadout");

    if (!pdSlider || !lgdSlider || !eadSlider) return;

    const currencyFmt = new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0
    });

    function compute() {
      const pd = Number(pdSlider.value);
      const lgd = Number(lgdSlider.value);
      const ead = Number(eadSlider.value);

      const expectedLoss = (pd / 100) * (lgd / 100) * ead;
      const lossRatePct = (pd * lgd) / 100;

      if (pdVal) pdVal.textContent = `${pd.toFixed(1)}%`;
      if (lgdVal) lgdVal.textContent = `${lgd}%`;
      if (eadVal) eadVal.textContent = currencyFmt.format(ead);
      if (elAmount) elAmount.textContent = currencyFmt.format(Math.round(expectedLoss));
      if (lossRateEl) lossRateEl.textContent = `${lossRatePct.toFixed(2)}%`;

      if (tierBadge) {
        if (lossRatePct < 2.0) {
          tierBadge.dataset.tier = "LOW";
          tierBadge.textContent = "LOW RISK";
        } else if (lossRatePct < 6.0) {
          tierBadge.dataset.tier = "MODERATE";
          tierBadge.textContent = "MODERATE RISK";
        } else {
          tierBadge.dataset.tier = "HIGH";
          tierBadge.textContent = "HIGH RISK";
        }
      }
    }

    [pdSlider, lgdSlider, eadSlider].forEach((slider) => {
      slider.addEventListener("input", compute);
    });
    compute();
  }

  const analyticsController = {
    switchTab: null
  };

  function initAnalyticsDashboard() {
    const tabs = document.querySelectorAll(".metric-tab");
    const kpiLabel = document.getElementById("kpiLabel");
    const kpiValue = document.getElementById("kpiValue");
    const kpiDelta = document.getElementById("kpiDelta");
    const kpiContext = document.getElementById("kpiContext");
    const sparkLine = document.getElementById("sparkLinePath");
    const sparkArea = document.getElementById("sparkAreaPath");
    const sparkEndDot = document.getElementById("sparkEndDot");
    const gradStop = document.querySelector("#sparkFillGrad stop:first-child");

    if (!tabs.length || !sparkLine || !sparkArea) return;

    const METRICS = {
      var: {
        label: "99% VALUE AT RISK (10D)",
        value: "3.42%",
        delta: "-0.38% vs prev",
        tone: "#10B981",
        deltaAmber: false,
        context: "Rolling 12-window stress simulation curve",
        points: [4.6, 4.3, 4.5, 4.1, 3.95, 4.15, 3.85, 3.7, 3.8, 3.55, 3.48, 3.42]
      },
      default: {
        label: "PORTFOLIO DEFAULT RATE",
        value: "1.84%",
        delta: "+0.12% watch",
        tone: "#F59E0B",
        deltaAmber: true,
        context: "12-month trailing cohort delinquency trajectory",
        points: [1.45, 1.52, 1.48, 1.59, 1.64, 1.61, 1.72, 1.75, 1.7, 1.78, 1.81, 1.84]
      },
      auc: {
        label: "VALIDATION MODEL AUC",
        value: "0.864",
        delta: "+0.021 lift",
        tone: "#10B981",
        deltaAmber: false,
        context: "Out-of-time ROC discrimination across test folds",
        points: [0.79, 0.805, 0.812, 0.821, 0.828, 0.834, 0.84, 0.846, 0.851, 0.856, 0.86, 0.864]
      }
    };

    const width = 280;
    const height = 86;
    const padX = 8;
    const padY = 12;

    function normalizeSeries(values) {
      const min = Math.min(...values);
      const max = Math.max(...values);
      const span = max - min || 1;
      return values.map((v, idx) => {
        const x = padX + (idx / (values.length - 1)) * (width - padX * 2);
        const y = height - padY - ((v - min) / span) * (height - padY * 2);
        return [x, y];
      });
    }

    function renderCoords(coords, color) {
      const lineD = coords
        .map(([x, y], idx) => `${idx === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`)
        .join(" ");
      const last = coords[coords.length - 1];
      const first = coords[0];
      const areaD = `${lineD} L${last[0].toFixed(1)},${height} L${first[0].toFixed(1)},${height} Z`;

      sparkLine.setAttribute("d", lineD);
      sparkLine.setAttribute("stroke", color);
      sparkArea.setAttribute("d", areaD);
      if (gradStop) gradStop.setAttribute("stop-color", color);
      if (sparkEndDot) {
        sparkEndDot.setAttribute("cx", last[0].toFixed(1));
        sparkEndDot.setAttribute("cy", last[1].toFixed(1));
        sparkEndDot.setAttribute("stroke", color);
      }
    }

    let currentCoords = normalizeSeries(METRICS.var.points);
    let animId = null;

    function selectMetric(key) {
      const data = METRICS[key];
      if (!data) return;

      tabs.forEach((t) => {
        const active = t.getAttribute("data-metric") === key;
        t.classList.toggle("active", active);
        t.setAttribute("aria-selected", active ? "true" : "false");
      });

      if (kpiLabel) kpiLabel.textContent = data.label;
      if (kpiValue) kpiValue.textContent = data.value;
      if (kpiContext) kpiContext.textContent = data.context;
      if (kpiDelta) {
        kpiDelta.textContent = data.delta;
        kpiDelta.classList.toggle("amber", data.deltaAmber);
      }

      const targetCoords = normalizeSeries(data.points);
      if (prefersReducedMotion) {
        currentCoords = targetCoords;
        renderCoords(currentCoords, data.tone);
        return;
      }

      if (animId) window.cancelAnimationFrame(animId);
      const fromCoords = currentCoords.map((p) => [...p]);
      const start = performance.now();
      const duration = 360;

      function step(now) {
        const t = Math.min(1, (now - start) / duration);
        const ease = 1 - Math.pow(1 - t, 3);
        currentCoords = targetCoords.map(([tx, ty], i) => {
          const [fx, fy] = fromCoords[i] || [tx, ty];
          return [fx + (tx - fx) * ease, fy + (ty - fy) * ease];
        });
        renderCoords(currentCoords, data.tone);
        if (t < 1) {
          animId = window.requestAnimationFrame(step);
        } else {
          animId = null;
        }
      }
      animId = window.requestAnimationFrame(step);
    }

    analyticsController.switchTab = selectMetric;

    tabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        selectMetric(tab.getAttribute("data-metric"));
      });
    });

    renderCoords(currentCoords, METRICS.var.tone);
  }

  /* ------------------------------------------------------------------------
     8. Media Fallback Detection & Lightbox Viewer
     ------------------------------------------------------------------------ */
  const lightboxController = {
    openIndex: null
  };

  function initMediaAndLightbox() {
    // Detect missing local drop-in assets cleanly
    document.querySelectorAll("[data-media-asset]").forEach((media) => {
      const container = media.closest(".media-frame, .milestone-photo-frame");
      if (!container) return;

      const markMissing = () => container.classList.add("is-missing");
      const markReady = () => container.classList.remove("is-missing");

      if (media.tagName === "IMG") {
        media.addEventListener("error", markMissing);
        media.addEventListener("load", markReady);
        if (media.complete && media.naturalWidth === 0) markMissing();
      } else if (media.tagName === "VIDEO") {
        media.addEventListener("error", markMissing);
        media.addEventListener("loadeddata", markReady);
        if (media.error || media.networkState === HTMLMediaElement.NETWORK_NO_SOURCE) {
          markMissing();
        } else {
          window.setTimeout(() => {
            if (media.error || (media.readyState === 0 && media.networkState === HTMLMediaElement.NETWORK_NO_SOURCE)) {
              markMissing();
            }
          }, 500);
        }
      }
    });

    const triggers = Array.from(document.querySelectorAll("[data-lightbox-src]"));
    const modal = document.getElementById("lightboxModal");
    const stage = document.getElementById("lightboxStage");
    const titleEl = document.getElementById("lightboxTitle");
    const pathEl = document.getElementById("lightboxPath");
    const captionEl = document.getElementById("lightboxCaption");
    const closeBtn = document.getElementById("lightboxCloseBtn");
    const prevBtn = document.getElementById("lightboxPrevBtn");
    const nextBtn = document.getElementById("lightboxNextBtn");

    if (!modal || !stage || !triggers.length) return;

    let currentIndex = 0;

    function renderFallbackInLightbox(item) {
      stage.innerHTML = "";
      const box = document.createElement("div");
      box.className = "lightbox-fallback-box";
      box.innerHTML = `
        <span class="fallback-badge">${item.type === "video" ? "VIDEO ASSET SLOT" : "IMAGE ASSET SLOT"}</span>
        <code class="fallback-path">${item.src}</code>
        <p class="media-gallery-sub">Drop <strong>${item.src}</strong> into your project folder to preview the live media file here.</p>
      `;
      stage.appendChild(box);
    }

    function openLightbox(index) {
      currentIndex = (index + triggers.length) % triggers.length;
      const btn = triggers[currentIndex];
      const item = {
        type: btn.getAttribute("data-lightbox-type") || "image",
        src: btn.getAttribute("data-lightbox-src") || "",
        title: btn.getAttribute("data-lightbox-title") || "Media Preview",
        caption: btn.getAttribute("data-lightbox-caption") || ""
      };

      if (titleEl) titleEl.textContent = item.title;
      if (pathEl) pathEl.textContent = item.src;
      if (captionEl) captionEl.textContent = item.caption;

      stage.innerHTML = "";

      const sourceContainer = btn.querySelector(".media-frame") || btn;
      const isKnownMissing = sourceContainer.classList.contains("is-missing");

      if (isKnownMissing) {
        renderFallbackInLightbox(item);
      } else if (item.type === "video") {
        const video = document.createElement("video");
        video.src = item.src;
        video.controls = true;
        video.autoplay = true;
        video.playsInline = true;
        video.addEventListener("error", () => renderFallbackInLightbox(item));
        stage.appendChild(video);
      } else {
        const img = document.createElement("img");
        img.src = item.src;
        img.alt = item.title;
        img.addEventListener("error", () => renderFallbackInLightbox(item));
        stage.appendChild(img);
      }

      modal.hidden = false;
      document.body.style.overflow = "hidden";
      if (closeBtn) closeBtn.focus();
    }

    function closeLightbox() {
      modal.hidden = true;
      stage.innerHTML = "";
      document.body.style.overflow = "";
    }

    lightboxController.openIndex = openLightbox;

    triggers.forEach((btn, idx) => {
      btn.addEventListener("click", () => openLightbox(idx));
    });

    if (closeBtn) closeBtn.addEventListener("click", closeLightbox);
    if (prevBtn) prevBtn.addEventListener("click", () => openLightbox(currentIndex - 1));
    if (nextBtn) nextBtn.addEventListener("click", () => openLightbox(currentIndex + 1));

    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeLightbox();
    });

    document.addEventListener("keydown", (e) => {
      if (modal.hidden) return;
      if (e.key === "Escape") closeLightbox();
      else if (e.key === "ArrowLeft") openLightbox(currentIndex - 1);
      else if (e.key === "ArrowRight") openLightbox(currentIndex + 1);
    });
  }

  /* ------------------------------------------------------------------------
     9. Authentic Tech Stack Interactive Filter
     ------------------------------------------------------------------------ */
  const stackFilter = {
    activeSkill: null,
    applySkill: null
  };

  function initTechStackFilter() {
    const chips = Array.from(document.querySelectorAll(".skill-chip"));
    const cards = Array.from(document.querySelectorAll(".filterable-project"));
    const statusMsg = document.getElementById("stackFilterStatus");
    const summaryBox = document.getElementById("stackMatchesSummary");
    const matchesList = document.getElementById("stackMatchesList");
    const resetBtn = document.getElementById("stackResetBtn");
    const activeFilterBar = document.getElementById("activeFilterBar");
    const activeFilterName = document.getElementById("activeFilterName");
    const activeFilterCount = document.getElementById("activeFilterCount");
    const clearFilterBtn = document.getElementById("clearFilterBtn");

    function applyFilter(skill) {
      const nextSkill = skill === null || stackFilter.activeSkill === skill ? null : skill;
      stackFilter.activeSkill = nextSkill;

      stackFilter.clear = () => applyFilter(null);

    chips.forEach((chip) => {
        chip.classList.toggle("active", chip.getAttribute("data-skill") === nextSkill);
      });

      if (!nextSkill) {
        cards.forEach((card) => {
          card.classList.remove("filter-match", "filter-dimmed");
          card.querySelectorAll(".tech-tag").forEach((t) => t.classList.remove("tag-active"));
        });
        if (statusMsg) statusMsg.textContent = "Showing all projects";
        if (summaryBox) summaryBox.hidden = true;
        if (activeFilterBar) activeFilterBar.hidden = true;
        return;
      }

      const matchedTitles = [];
      cards.forEach((card) => {
        const raw = card.getAttribute("data-tech") || "";
        const techList = raw.split(",").map((s) => s.trim());
        const isMatch = techList.includes(nextSkill);

        card.classList.toggle("filter-match", isMatch);
        card.classList.toggle("filter-dimmed", !isMatch);

        card.querySelectorAll(".tech-tag").forEach((tag) => {
          tag.classList.toggle("tag-active", tag.textContent.trim() === nextSkill);
        });

        if (isMatch) {
          const titleEl = card.querySelector(".project-title, .milestone-title, .section-title");
          if (titleEl) {
            matchedTitles.push(titleEl.textContent.trim());
          } else {
            matchedTitles.push("Student Fatigue Detection While Studying");
          }
        }
      });

      if (statusMsg) {
        statusMsg.textContent = `Filtered by "${nextSkill}" (${matchedTitles.length} match${matchedTitles.length === 1 ? "" : "es"})`;
      }
      if (summaryBox && matchesList) {
        summaryBox.hidden = false;
        matchesList.textContent = `Highlighted: ${matchedTitles.join(" · ")}`;
      }
      if (activeFilterBar && activeFilterName && activeFilterCount) {
        activeFilterBar.hidden = false;
        activeFilterName.textContent = nextSkill;
        activeFilterCount.textContent = String(matchedTitles.length);
      }
    }

    stackFilter.applySkill = (skill) => {
      if (stackFilter.activeSkill === skill) {
        // Keep active when explicitly invoked from Command Palette
        return;
      }
      applyFilter(skill);
    };

    stackFilter.clear = () => applyFilter(null);

    chips.forEach((chip) => {
      chip.addEventListener("click", () => {
        applyFilter(chip.getAttribute("data-skill"));
      });
    });

    if (resetBtn) resetBtn.addEventListener("click", () => applyFilter(stackFilter.activeSkill));
    if (clearFilterBtn) clearFilterBtn.addEventListener("click", () => applyFilter(stackFilter.activeSkill));
  }

  /* ------------------------------------------------------------------------
     10. Email / Contact Modal
     ------------------------------------------------------------------------ */
  const contactController = {
    open: null
  };

  function initContactModal() {
    const modal = document.getElementById("contactModal");
    const closeBtn = document.getElementById("contactCloseBtn");
    const copyEmailBtn = document.getElementById("copyEmailBtn");
    const copyGithubBtn = document.getElementById("copyGithubBtn");
    const emailDisplay = document.getElementById("contactEmailDisplay");
    const form = document.getElementById("contactComposeForm");

    if (emailDisplay) emailDisplay.textContent = CONFIG.contactEmail;

    function openContact() {
      if (!modal) return;
      modal.hidden = false;
      document.body.style.overflow = "hidden";
      const msg = document.getElementById("contactMessage");
      if (msg) msg.focus();
    }

    function closeContact() {
      if (!modal) return;
      modal.hidden = true;
      document.body.style.overflow = "";
    }

    contactController.open = openContact;

    ["headerContactBtn", "heroContactBtn", "footerContactBtn"].forEach((id) => {
      const btn = document.getElementById(id);
      if (btn) btn.addEventListener("click", openContact);
    });

    if (closeBtn) closeBtn.addEventListener("click", closeContact);
    if (modal) {
      modal.addEventListener("click", (e) => {
        if (e.target === modal) closeContact();
      });
    }

    if (copyEmailBtn) {
      copyEmailBtn.addEventListener("click", () => copyToClipboard(CONFIG.contactEmail, "email"));
    }

    if (copyGithubBtn) {
      copyGithubBtn.addEventListener("click", () => copyToClipboard(CONFIG.githubUrl, "GitHub URL"));
    }

    if (form) {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const subject = document.getElementById("contactSubject")?.value || "Portfolio Inquiry";
        const body = document.getElementById("contactMessage")?.value || "";
        const mailto = `mailto:${encodeURIComponent(CONFIG.contactEmail)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
        window.location.href = mailto;
        closeContact();
      });
    }

    document.addEventListener("keydown", (e) => {
      if (modal && !modal.hidden && e.key === "Escape") {
        closeContact();
      }
    });
  }

  /* ------------------------------------------------------------------------
     11. Keyboard Command Palette (Ctrl + K / Cmd + K)
     ------------------------------------------------------------------------ */
  function initCommandPalette() {
    const modal = document.getElementById("commandPaletteModal");
    const input = document.getElementById("cmdSearchInput");
    const resultsList = document.getElementById("cmdResultsList");
    const shortcutLabel = document.getElementById("cmdShortcutLabel");

    if (!modal || !input || !resultsList) return;

    const isMac = /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent);
    if (shortcutLabel && isMac) {
      shortcutLabel.textContent = "⌘ K";
    }

    const SKILLS = [
      "Python",
      "C++",
      "OpenCV",
      "Data Structures & Algorithms (DSA)",
      "OOP",
      "HTML5",
      "CSS3",
      "JavaScript",
      "Git",
      "GitHub",
      "Vercel"
    ];

    const COMMANDS = [
      {
        group: "NAVIGATION",
        title: "Jump to Hero & Identity",
        sub: "Madhav Agrawal · SIT Pune (2025–2029)",
        tag: "SECTION",
        run: () => jumpToSection("#hero")
      },
      {
        group: "NAVIGATION",
        title: "Jump to OpenCV Fatigue Detection Spotlight",
        sub: "Live 6-point EAR & drowsiness telemetry simulator",
        tag: "SECTION",
        run: () => jumpToSection("#spotlight")
      },
      {
        group: "NAVIGATION",
        title: "Jump to Projects Grid",
        sub: "Credit Risk Engine, Analytics Dashboard, Shri Krishna Vastralay",
        tag: "SECTION",
        run: () => jumpToSection("#projects")
      },
      {
        group: "NAVIGATION",
        title: "Jump to Hackathons & Milestones",
        sub: "SIH 2025 (Team semi colon Y · SIH12507) & SIH 2026 (Team Airavat)",
        tag: "SECTION",
        run: () => jumpToSection("#milestones")
      },
      {
        group: "NAVIGATION",
        title: "Jump to Authentic Tech Stack",
        sub: "Interactive skill filter chips",
        tag: "SECTION",
        run: () => jumpToSection("#stack")
      },
      {
        group: "PROJECT PREVIEWS",
        title: "Preview: Student Fatigue Detection Demo (Lightbox)",
        sub: "Open assets/fatigue-demo.mp4 in lightbox viewer",
        tag: "PREVIEW",
        run: () => {
          jumpToSection("#spotlight");
          if (lightboxController.openIndex) lightboxController.openIndex(0);
        }
      },
      {
        group: "PROJECT PREVIEWS",
        title: "Simulator: Trigger Blink Event (OpenCV)",
        sub: "Run blink curve on the live EAR waveform",
        tag: "ACTION",
        run: () => {
          jumpToSection("#spotlight");
          if (fatigueSim.triggerBlink) fatigueSim.triggerBlink();
        }
      },
      {
        group: "PROJECT PREVIEWS",
        title: "Simulator: Trigger Drowsiness Alert (OpenCV)",
        sub: "Transition FOCUSED -> BLINK -> FATIGUE ALERT TRIGGERED",
        tag: "ACTION",
        run: () => {
          jumpToSection("#spotlight");
          if (fatigueSim.triggerDrowsy) fatigueSim.triggerDrowsy();
        }
      },
      {
        group: "PROJECT PREVIEWS",
        title: "Preview: Credit Risk & Expected Loss Engine",
        sub: "Interactive PD / LGD / EAD calculator",
        tag: "PROJECT",
        run: () => jumpToSection("#projectCreditRisk")
      },
      {
        group: "PROJECT PREVIEWS",
        title: "Preview: Analytics Dashboard — Model AUC Tab",
        sub: "Switch sparkline & KPI readout to Model AUC",
        tag: "PROJECT",
        run: () => {
          jumpToSection("#projectAnalytics");
          if (analyticsController.switchTab) analyticsController.switchTab("auc");
        }
      },
      {
        group: "PROJECT PREVIEWS",
        title: "Open Shri Krishna Vastralay (Live Client Site)",
        sub: "https://shree-kv.vercel.app",
        tag: "EXTERNAL",
        run: () => window.open(CONFIG.liveClientUrl, "_blank", "noopener,noreferrer")
      },
      {
        group: "QUICK ACTIONS",
        title: "Copy GitHub URL (github.com/madhav4coding)",
        sub: CONFIG.githubUrl,
        tag: "COPY",
        run: () => copyToClipboard(CONFIG.githubUrl, "GitHub URL")
      },
      {
        group: "QUICK ACTIONS",
        title: "Copy Email Address",
        sub: CONFIG.contactEmail,
        tag: "COPY",
        run: () => copyToClipboard(CONFIG.contactEmail, "email")
      },
      {
        group: "QUICK ACTIONS",
        title: "Open Email / Contact Modal",
        sub: "Compose message or copy contact info",
        tag: "MODAL",
        run: () => {
          if (contactController.open) contactController.open();
        }
      },
      {
        group: "QUICK ACTIONS",
        title: "Open GitHub Profile",
        sub: "github.com/madhav4coding",
        tag: "EXTERNAL",
        run: () => window.open(CONFIG.githubUrl, "_blank", "noopener,noreferrer")
      },
      ...SKILLS.map((skill) => ({
        group: "TECH STACK FILTERS",
        title: `Filter Stack: ${skill}`,
        sub: `Highlight projects built with ${skill}`,
        tag: "FILTER",
        run: () => {
          if (stackFilter.applySkill) stackFilter.applySkill(skill);
          jumpToSection("#projects");
        }
      })),
      {
        group: "TECH STACK FILTERS",
        title: "Clear Active Tech Stack Filter",
        sub: "Show all projects without filtering",
        tag: "RESET",
        run: () => {
          if (stackFilter.clear) stackFilter.clear();
        }
      }
    ];

    let filtered = [...COMMANDS];
    let selectedIdx = 0;

    function openPalette() {
      modal.hidden = false;
      document.body.style.overflow = "hidden";
      input.value = "";
      filtered = [...COMMANDS];
      selectedIdx = 0;
      renderResults();
      window.setTimeout(() => input.focus(), 10);
    }

    function closePalette() {
      modal.hidden = true;
      document.body.style.overflow = "";
    }

    function executeSelected() {
      const cmd = filtered[selectedIdx];
      if (!cmd) return;
      closePalette();
      cmd.run();
    }

    function renderResults() {
      resultsList.innerHTML = "";
      if (!filtered.length) {
        const empty = document.createElement("div");
        empty.className = "cmd-empty";
        empty.textContent = "No matching sections, projects, or skills.";
        resultsList.appendChild(empty);
        return;
      }

      let lastGroup = "";
      filtered.forEach((cmd, idx) => {
        if (cmd.group !== lastGroup) {
          lastGroup = cmd.group;
          const groupLabel = document.createElement("div");
          groupLabel.className = "cmd-group-label";
          groupLabel.textContent = lastGroup;
          resultsList.appendChild(groupLabel);
        }

        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `cmd-item${idx === selectedIdx ? " selected" : ""}`;
        btn.setAttribute("role", "option");
        btn.setAttribute("aria-selected", idx === selectedIdx ? "true" : "false");

        btn.innerHTML = `
          <div class="cmd-item-main">
            <span class="cmd-item-title"></span>
            <span class="cmd-item-sub"></span>
          </div>
          <span class="cmd-item-tag"></span>
        `;
        btn.querySelector(".cmd-item-title").textContent = cmd.title;
        btn.querySelector(".cmd-item-sub").textContent = cmd.sub;
        btn.querySelector(".cmd-item-tag").textContent = cmd.tag;

        btn.addEventListener("mouseenter", () => {
          selectedIdx = idx;
          resultsList.querySelectorAll(".cmd-item").forEach((el, i) => {
            el.classList.toggle("selected", i === selectedIdx);
          });
        });

        btn.addEventListener("click", () => {
          selectedIdx = idx;
          executeSelected();
        });

        resultsList.appendChild(btn);
      });

      const activeItem = resultsList.querySelector(".cmd-item.selected");
      if (activeItem) {
        activeItem.scrollIntoView({ block: "nearest" });
      }
    }

    input.addEventListener("input", () => {
      const q = input.value.trim().toLowerCase();
      filtered = q
        ? COMMANDS.filter(
            (c) =>
              c.title.toLowerCase().includes(q) ||
              c.sub.toLowerCase().includes(q) ||
              c.group.toLowerCase().includes(q)
          )
        : [...COMMANDS];
      selectedIdx = 0;
      renderResults();
    });

    input.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        if (filtered.length) {
          selectedIdx = (selectedIdx + 1) % filtered.length;
          renderResults();
        }
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        if (filtered.length) {
          selectedIdx = (selectedIdx - 1 + filtered.length) % filtered.length;
          renderResults();
        }
      } else if (e.key === "Enter") {
        e.preventDefault();
        executeSelected();
      } else if (e.key === "Escape") {
        e.preventDefault();
        closePalette();
      }
    });

    ["openCommandPaletteBtn", "heroCmdTrigger", "footerCmdBtn"].forEach((id) => {
      const btn = document.getElementById(id);
      if (btn) btn.addEventListener("click", openPalette);
    });

    modal.addEventListener("click", (e) => {
      if (e.target === modal) closePalette();
    });

    document.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (modal.hidden) openPalette();
        else closePalette();
      } else if (e.key === "Escape" && !modal.hidden) {
        closePalette();
      }
    });
  }

  /* ------------------------------------------------------------------------
     Bootstrap All Systems
     ------------------------------------------------------------------------ */
  document.addEventListener("DOMContentLoaded", () => {
    initScrollProgress();
    initHeroReveal();
    initDotMatrixCanvas();
    initTactilePhysics();
    initScrollReveals();
    initFatigueSimulator();
    initCreditRiskCalculator();
    initAnalyticsDashboard();
    initMediaAndLightbox();
    initTechStackFilter();
    initContactModal();
    initCommandPalette();
  });
})();
