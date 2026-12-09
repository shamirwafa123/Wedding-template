/* ==========================================================================
   Motion Engine:
   ScrollProgress, Stage Scroll-Scale, ScrollZoom, Parallax,
   IntersectionObserver Reveals & SVG Draw, Atmosphere Petals/Motes, AutoScroll
   ========================================================================== */

(function (global) {
  const { prefersReducedMotion, isCoarseOrSmall } = global.WEDDING_UTILS;

  /* ------------------------------------------------------------------------
     1. Hero Reveal (triggered immediately when intro opens)
     ------------------------------------------------------------------------ */
  function revealHero() {
    const hero = document.querySelector(".hero-section");
    if (!hero) return;
    hero
      .querySelectorAll("[data-reveal], [data-split-word], [data-mask-reveal]")
      .forEach((el) => {
        el.classList.add("is-revealed");
      });
  }

  /* ------------------------------------------------------------------------
     2. Viewport Reveal Observer (Reveal, SplitWords, MaskReveal, Dividers)
     ------------------------------------------------------------------------ */
  function initRevealObservers() {
    const targets = Array.from(
      document.querySelectorAll(
        "section:not(.hero-section) [data-reveal], section:not(.hero-section) [data-split-word], section:not(.hero-section) [data-mask-reveal], .ornament-divider"
      )
    );

    if (prefersReducedMotion() || !("IntersectionObserver" in window)) {
      targets.forEach((el) => {
        el.classList.add(
          el.classList.contains("ornament-divider") ? "is-drawn" : "is-revealed"
        );
      });
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          el.classList.add(
            el.classList.contains("ornament-divider")
              ? "is-drawn"
              : "is-revealed"
          );
          observer.unobserve(el);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );

    targets.forEach((el) => observer.observe(el));
  }

  /* ------------------------------------------------------------------------
     3. Scroll-Driven Effects (ScrollProgress, Stage, ScrollZoom, Parallax)
     ------------------------------------------------------------------------ */
  function initScrollEffects() {
    const progressEl = document.getElementById("scroll-progress");
    const stages = Array.from(document.querySelectorAll(".stage-wrap"));
    const zoomEl = document.querySelector("[data-scroll-zoom]");
    const parallaxEls = Array.from(document.querySelectorAll("[data-parallax]"));
    const reduced = prefersReducedMotion();

    if (progressEl) {
      progressEl.classList.add("is-visible");
    }

    let rafId = null;

    function update() {
      rafId = null;
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      const vh = window.innerHeight || 1;

      // Top progress bar
      if (progressEl && docHeight > 0) {
        const p = Math.max(0, Math.min(1, scrollTop / docHeight));
        progressEl.style.transform = `scaleX(${p})`;
      }

      if (reduced) return;

      const disableStage = isCoarseOrSmall();

      // Stage wrapper scale & border-radius
      stages.forEach((stage) => {
        if (disableStage) {
          stage.style.transform = "";
          stage.style.borderRadius = "";
          return;
        }
        const rect = stage.getBoundingClientRect();
        // Progress 0 when top hits bottom of viewport (vh), 1 when top hits 0.3 * vh
        const raw = (vh - rect.top) / (vh * 0.7);
        const t = Math.max(0, Math.min(1, raw));
        const eased = 1 - Math.pow(1 - t, 3);
        const scale = 0.9 + 0.1 * eased;
        const ty = 40 * (1 - eased);
        const radius = 56 * (1 - eased);
        stage.style.transform = `translateY(${ty.toFixed(2)}px) scale(${scale.toFixed(4)})`;
        stage.style.borderRadius = `${radius.toFixed(1)}px`;
      });

      // ScrollZoom on giant "30"
      if (zoomEl) {
        const rect = zoomEl.getBoundingClientRect();
        const total = vh + rect.height;
        const raw = (vh - rect.top) / total;
        const t = Math.max(0, Math.min(1, raw));
        const scale = t < 0.5 ? 0.78 + (t / 0.5) * 0.22 : 1 + ((t - 0.5) / 0.5) * 0.12;
        zoomEl.style.transform = `scale(${scale.toFixed(4)})`;
      }

      // Parallax photos
      parallaxEls.forEach((el) => {
        const amount = Number(el.getAttribute("data-parallax")) || 6;
        const parent = el.parentElement;
        if (!parent) return;
        const rect = parent.getBoundingClientRect();
        const raw = (vh - rect.top) / (vh + rect.height);
        const t = Math.max(0, Math.min(1, raw));
        const pct = -amount + t * amount * 2;
        el.style.transform = `translateY(${pct.toFixed(2)}%)`;
      });
    }

    function schedule() {
      if (!rafId) rafId = requestAnimationFrame(update);
    }

    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    update();
  }

  /* ------------------------------------------------------------------------
     4. Atmosphere (Falling Petals & Rising Golden Motes)
     ------------------------------------------------------------------------ */
  function initAtmosphere() {
    if (prefersReducedMotion()) return;
    const container = document.getElementById("atmosphere");
    if (!container) return;

    const hues = ["#ecd3c9", "#f3dcd3", "#cfe3dd", "#f6efe4", "#e7c9bd"];
    const rand = (min, max) => min + Math.random() * (max - min);
    const isMobile = window.matchMedia("(max-width: 640px)").matches;

    const petalCount = isMobile ? 14 : 36;
    const moteCount = isMobile ? 5 : 14;
    const petalNodes = [];

    for (let i = 0; i < petalCount; i++) {
      const left = rand(-5, 100);
      const delay = rand(0, 2.6) + (i % 3) * 0.25;
      const dur = rand(6.5, 10.5);
      const size = rand(10, 20);
      const dx = rand(-18, 18);
      const rot = rand(240, 720) * (Math.random() > 0.5 ? 1 : -1);
      const hue = hues[i % hues.length];

      const fallSpan = document.createElement("span");
      fallSpan.className = "petal-fall";
      fallSpan.style.left = `${left}%`;
      fallSpan.style.animationDuration = `${dur}s`;
      fallSpan.style.animationDelay = `${delay}s`;
      fallSpan.style.setProperty("--dx", `${dx}vw`);
      fallSpan.style.setProperty("--rot", `${rot}deg`);

      const swaySpan = document.createElement("span");
      swaySpan.className = "petal-sway";
      swaySpan.style.animationDuration = `${dur / 3}s`;
      swaySpan.innerHTML = `<svg width="${size}" height="${size * 1.25}" viewBox="0 0 20 25" aria-hidden="true"><path d="M10 0 C17 5 20 13 15 21 C13 24 7 24 5 21 C0 13 3 5 10 0 Z" fill="${hue}" opacity="0.92"></path><path d="M10 2 C11 9 11 15 10 22" stroke="#d9b6a8" stroke-width="0.5" fill="none"></path></svg>`;

      fallSpan.appendChild(swaySpan);
      container.appendChild(fallSpan);
      petalNodes.push(fallSpan);
    }

    for (let i = 0; i < moteCount; i++) {
      const mote = document.createElement("span");
      mote.className = "mote-rise";
      const size = rand(2, 4.5);
      mote.style.left = `${rand(2, 98)}%`;
      mote.style.bottom = `${rand(-10, 10)}%`;
      mote.style.width = `${size}px`;
      mote.style.height = `${size}px`;
      mote.style.animationDuration = `${rand(14, 24)}s`;
      mote.style.animationDelay = `${rand(-18, 0)}s`;
      mote.style.setProperty("--dx", `${rand(-40, 40)}px`);
      mote.style.setProperty("--o", String(rand(0.35, 0.75)));
      container.appendChild(mote);
    }

    // Remove petals after initial celebration burst (15s), keep motes
    setTimeout(() => {
      petalNodes.forEach((n) => n.remove());
    }, 15000);
  }

  /* ------------------------------------------------------------------------
     5. Gentle Auto-Scroll (matches reference 120px/s, pauses on user input)
     ------------------------------------------------------------------------ */
  function initAutoScroll({
    speed = 120,
    startDelay = 3200,
    resumeAfter = 5000,
  } = {}) {
    if (prefersReducedMotion()) return;

    const scroller = document.scrollingElement || document.documentElement;
    const dpr = window.devicePixelRatio || 1;
    let rafId = 0;
    let lastTs = 0;
    let avgDelta = 1000 / 60;
    let pos = scroller.scrollTop;
    let lastWritten = pos;
    let ramp = 0;
    let active = false;
    let finished = false;
    let resumeTimer = null;

    function tick(ts) {
      if (!active) return;
      const dt = lastTs ? Math.min(ts - lastTs, 100) : 1000 / 60;
      lastTs = ts;
      avgDelta += (dt - avgDelta) * 0.15;
      const sec = avgDelta / 1000;

      if (scroller.style.overflow !== "hidden") {
        if (Math.abs(scroller.scrollTop - lastWritten) > 3) {
          pos = scroller.scrollTop;
        }
        ramp = Math.min(1, ramp + sec / 0.9);
        const smooth = ramp * ramp * (3 - 2 * ramp);
        const maxScroll = scroller.scrollHeight - window.innerHeight;
        pos = Math.min(maxScroll, pos + speed * smooth * sec);
        const snapped = Math.round(pos * dpr) / dpr;

        if (snapped !== lastWritten) {
          window.scrollTo({ top: snapped, behavior: "instant" });
          lastWritten = snapped;
        }
        if (pos >= maxScroll - 0.5) {
          finished = true;
          active = false;
          return;
        }
      }
      rafId = requestAnimationFrame(tick);
    }

    function start() {
      if (finished || active) return;
      active = true;
      lastTs = 0;
      ramp = 0;
      pos = lastWritten = scroller.scrollTop;
      rafId = requestAnimationFrame(tick);
    }

    function pauseAndScheduleResume() {
      active = false;
      cancelAnimationFrame(rafId);
      if (resumeTimer) clearTimeout(resumeTimer);
      if (!finished) {
        resumeTimer = setTimeout(start, resumeAfter);
      }
    }

    ["wheel", "touchstart", "pointerdown", "keydown"].forEach((ev) => {
      window.addEventListener(ev, pauseAndScheduleResume, { passive: true });
    });

    window.addEventListener(
      "touchmove",
      () => {
        if (!active) pauseAndScheduleResume();
      },
      { passive: true }
    );

    resumeTimer = setTimeout(start, startDelay);
  }

  global.WEDDING_MOTION = {
    revealHero,
    initRevealObservers,
    initScrollEffects,
    initAtmosphere,
    initAutoScroll,
  };
})(window);
