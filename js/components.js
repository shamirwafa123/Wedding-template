/* ==========================================================================
   Interactive Components:
   EnvelopeIntro, Countdown, Lightbox, CalendarDropdown, CopyVenue, MusicControl
   ========================================================================== */

(function (global) {
  const {
    prefersReducedMotion,
    copyToClipboard,
    showToast,
    getWeddingTimestamps,
    buildCalendarLinks,
    computeCountdown,
  } = global.WEDDING_UTILS;

  /* ------------------------------------------------------------------------
     1. Envelope Intro Controller
     ------------------------------------------------------------------------ */
  function initEnvelopeIntro(onOpened) {
    const overlay = document.getElementById("intro");
    if (!overlay) {
      document.documentElement.classList.remove("intro-active");
      onOpened();
      return;
    }

    const eyebrow = overlay.querySelector(".intro-eyebrow");
    const envelopeStage = overlay.querySelector(".envelope-stage");
    const footer = overlay.querySelector(".intro-footer");
    const flap = overlay.querySelector(".envelope-flap");
    const card = overlay.querySelector(".envelope-card");
    const seal = document.getElementById("wax-seal-btn");
    const openBtn = document.getElementById("open-invitation-btn");
    const skipBtn = document.getElementById("skip-intro-btn");

    // Allow deep links (e.g. #venue) or ?skipIntro=1 to open directly
    const params = new URLSearchParams(window.location.search);
    if (params.get("skipIntro") === "1" || window.location.hash) {
      document.documentElement.classList.remove("intro-active");
      overlay.classList.add("is-gone");
      onOpened();
      if (window.location.hash) {
        const target = document.querySelector(window.location.hash);
        if (target) {
          requestAnimationFrame(() => {
            const top = target.getBoundingClientRect().top + window.scrollY;
            window.scrollTo({ top, behavior: "instant" });
          });
        }
      }
      return;
    }

    let state = "sealed";
    const timers = [];

    // Entrance choreography
    requestAnimationFrame(() => {
      eyebrow && eyebrow.classList.add("is-in");
      envelopeStage && envelopeStage.classList.add("is-in");
      footer && footer.classList.add("is-in");
      openBtn && openBtn.focus({ preventScroll: true });
    });

    function finishImmediate() {
      if (state === "gone") return;
      state = "gone";
      timers.forEach(clearTimeout);
      document.documentElement.classList.remove("intro-active");
      overlay.classList.add("is-gone");
      onOpened();
      requestAnimationFrame(() => {
        const headings = Array.from(
          document.querySelectorAll("[data-main-heading]")
        );
        const visibleHeading = headings.find((h) => h.offsetParent !== null);
        if (visibleHeading) visibleHeading.focus({ preventScroll: true });
      });
    }

    function openEnvelope() {
      if (state !== "sealed") return;
      window.dispatchEvent(new Event("invitation:open"));

      if (prefersReducedMotion()) {
        finishImmediate();
        return;
      }

      state = "opening";
      overlay.classList.add("is-opening");
      envelopeStage && envelopeStage.classList.add("is-opening");
      seal && seal.classList.add("is-opened");
      eyebrow && eyebrow.classList.add("is-fading");
      footer && footer.classList.add("is-fading");
      flap && flap.classList.add("is-open");

      // Swap flap z-index right at the 90deg midpoint so it never snaps behind early
      timers.push(
        setTimeout(() => {
          flap && flap.classList.add("is-behind");
        }, 420)
      );

      // Glide the invitation card smoothly out from inside the pocket
      timers.push(
        setTimeout(() => {
          card && card.classList.add("is-risen");
        }, 560)
      );

      // Dissolve intro gently into the Hero
      timers.push(
        setTimeout(() => {
          state = "leaving";
          overlay.classList.add("is-leaving");
          document.documentElement.classList.remove("intro-active");
          onOpened();
        }, 1680)
      );

      timers.push(setTimeout(finishImmediate, 2650));
    }

    function skipIntro() {
      window.dispatchEvent(new Event("invitation:open"));
      finishImmediate();
    }

    seal && seal.addEventListener("click", openEnvelope);
    envelopeStage && envelopeStage.addEventListener("click", openEnvelope);
    openBtn && openBtn.addEventListener("click", openEnvelope);
    skipBtn && skipBtn.addEventListener("click", skipIntro);

    window.addEventListener("keydown", function onKeyDown(e) {
      if (state === "gone") {
        window.removeEventListener("keydown", onKeyDown);
        return;
      }
      if (e.key === "Escape") {
        skipIntro();
        window.removeEventListener("keydown", onKeyDown);
      }
    });
  }

  /* ------------------------------------------------------------------------
     2. Live Countdown Timer
     ------------------------------------------------------------------------ */
  function initCountdown(cfg) {
    const container = document.getElementById("countdown-root");
    if (!container) return;

    const { start } = getWeddingTimestamps(cfg);
    const targetMs = start.getTime();
    const prev = { days: null, hours: null, minutes: null, seconds: null };

    const gridEl = container.querySelector(".countdown-grid");
    const cells = {
      days: container.querySelector('[data-unit="days"]'),
      hours: container.querySelector('[data-unit="hours"]'),
      minutes: container.querySelector('[data-unit="minutes"]'),
      seconds: container.querySelector('[data-unit="seconds"]'),
    };

    function update() {
      const res = computeCountdown(targetMs, Date.now());
      if (res.done) {
        container.innerHTML = `<p class="font-display countdown-done-msg" role="status">${cfg.copy.countdownDone}</p>`;
        return;
      }

      if (gridEl) {
        gridEl.setAttribute(
          "aria-label",
          `${res.days} days, ${res.hours} hours and ${res.minutes} minutes until the wedding day`
        );
      }

      ["days", "hours", "minutes", "seconds"].forEach((key) => {
        const el = cells[key];
        if (!el) return;
        const formatted = String(res[key]).padStart(2, "0");
        if (prev[key] !== formatted) {
          el.textContent = formatted;
          if (prev[key] !== null) {
            el.classList.remove("is-ticking");
            void el.offsetWidth; // trigger reflow for smooth tick
            el.classList.add("is-ticking");
          }
          prev[key] = formatted;
        }
      });
    }

    update();
    const interval = window.setInterval(update, 1000);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") update();
    });

    return () => window.clearInterval(interval);
  }

  /* ------------------------------------------------------------------------
     3. Lightbox Gallery Modal
     ------------------------------------------------------------------------ */
  function initLightbox(cfg) {
    const modal = document.getElementById("lightbox");
    if (!modal) return;

    const imgEl = modal.querySelector(".lightbox-img");
    const figureEl = modal.querySelector(".lightbox-figure");
    const counterEl = modal.querySelector(".lightbox-counter");
    const closeBtn = modal.querySelector(".lightbox-close");
    const prevBtn = modal.querySelector(".lightbox-prev");
    const nextBtn = modal.querySelector(".lightbox-next");
    const items = cfg.images;

    let currentIndex = null;
    let lastFocus = null;
    let touchStart = null;

    function renderSlide(index, direction = 0) {
      const item = items[index];
      if (!item) return;

      if (direction !== 0 && !prefersReducedMotion()) {
        figureEl.style.transition = "none";
        figureEl.style.opacity = "0";
        figureEl.style.transform = `translateX(${direction * 48}px)`;
        void figureEl.offsetWidth;
      }

      imgEl.src = item.src;
      imgEl.alt = item.alt;
      counterEl.textContent = `${index + 1} / ${items.length}`;
      modal.setAttribute("aria-label", `Photo ${index + 1} of ${items.length}`);

      requestAnimationFrame(() => {
        figureEl.style.transition = "";
        figureEl.style.opacity = "1";
        figureEl.style.transform = "translateX(0)";
      });
    }

    function open(index) {
      lastFocus = document.activeElement;
      currentIndex = index;
      renderSlide(currentIndex, 0);
      modal.hidden = false;
      document.documentElement.style.overflow = "hidden";
      requestAnimationFrame(() => {
        modal.classList.add("is-open");
        closeBtn && closeBtn.focus();
      });
    }

    function close() {
      if (currentIndex === null) return;
      modal.classList.remove("is-open");
      document.documentElement.style.overflow = "";
      currentIndex = null;
      setTimeout(() => {
        if (currentIndex === null) modal.hidden = true;
      }, 360);
      if (lastFocus && typeof lastFocus.focus === "function") {
        lastFocus.focus();
      }
    }

    function step(delta) {
      if (currentIndex === null) return;
      currentIndex = (currentIndex + delta + items.length) % items.length;
      renderSlide(currentIndex, delta);
    }

    // Bind gallery triggers
    document.querySelectorAll("[data-lightbox-index]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.getAttribute("data-lightbox-index")) || 0;
        open(idx);
      });
    });

    closeBtn && closeBtn.addEventListener("click", close);
    prevBtn && prevBtn.addEventListener("click", () => step(-1));
    nextBtn && nextBtn.addEventListener("click", () => step(1));

    modal.addEventListener("click", (e) => {
      if (e.target === modal) close();
    });

    // Touch swipe support
    modal.addEventListener(
      "touchstart",
      (e) => {
        const t = e.touches[0];
        if (t) touchStart = { x: t.clientX, y: t.clientY };
      },
      { passive: true }
    );

    modal.addEventListener(
      "touchend",
      (e) => {
        const t = e.changedTouches[0];
        if (!touchStart || !t) return;
        const dx = t.clientX - touchStart.x;
        const dy = t.clientY - touchStart.y;
        touchStart = null;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) {
          step(dx < 0 ? 1 : -1);
        } else if (dy > 90 && Math.abs(dy) > Math.abs(dx)) {
          close();
        }
      },
      { passive: true }
    );

    // Keyboard & focus trap
    window.addEventListener("keydown", (e) => {
      if (currentIndex === null) return;
      if (e.key === "Escape") {
        close();
      } else if (e.key === "ArrowRight") {
        step(1);
      } else if (e.key === "ArrowLeft") {
        step(-1);
      } else if (e.key === "Tab") {
        const btns = modal.querySelectorAll("button");
        const first = btns[0];
        const last = btns[btns.length - 1];
        if (!first || !last) return;
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    });
  }

  /* ------------------------------------------------------------------------
     4. Venue Actions (Embedded Map Switcher & Calendar Dropdown)
     ------------------------------------------------------------------------ */
  function initVenueActions(cfg) {
    // Embedded Map venue switcher (Reception / Nikkah)
    const mapIframe = document.getElementById("venue-map-iframe");
    const mapTabs = Array.from(document.querySelectorAll(".venue-map-tab"));
    if (mapIframe && mapTabs.length) {
      mapTabs.forEach((tab) => {
        tab.addEventListener("click", () => {
          const query = tab.getAttribute("data-map-query");
          const title = tab.getAttribute("data-map-title");
          if (!query) return;
          mapTabs.forEach((t) => {
            const active = t === tab;
            t.classList.toggle("is-active", active);
            t.setAttribute("aria-selected", String(active));
          });
          mapIframe.src = `https://maps.google.com/maps?q=${encodeURIComponent(query)}&t=&z=15&ie=UTF8&iwloc=&output=embed`;
          if (title) mapIframe.title = title;
        });
      });
    }

    // Share Invitation button (Native Web Share API with Clipboard fallback)
    const shareBtn = document.getElementById("share-invitation-btn");
    if (shareBtn) {
      shareBtn.addEventListener("click", async () => {
        const shareUrl = window.location.href.split("#")[0];
        const shareTitle = `${cfg.bride.name} & ${cfg.groom.name} — Wedding Invitation`;
        const shareText = `Insha Allah, you are cordially invited to the wedding of ${cfg.bride.name} & ${cfg.groom.name} on ${cfg.date.display} (${cfg.date.hijri}).\nNikkah: ${cfg.date.nikkah.time} at ${cfg.date.nikkah.venue}\nReception: 5:30 PM – 9:00 PM at ${cfg.venue.displayName}, Feroke.`;

        if (navigator.share) {
          try {
            await navigator.share({
              title: shareTitle,
              text: shareText,
              url: shareUrl,
            });
            return;
          } catch (err) {
            if (err && err.name === "AbortError") return;
          }
        }

        const ok = await copyToClipboard(`${shareText}\n${shareUrl}`);
        showToast(
          ok
            ? "Invitation link copied — ready to share"
            : "Couldn't share — please copy the link from your browser"
        );
      });
    }

    // Wire calendar links
    const links = buildCalendarLinks(cfg);
    const calGoogle = document.getElementById("cal-google");
    const calApple = document.getElementById("cal-apple");
    const calOutlook = document.getElementById("cal-outlook");
    const calIcs = document.getElementById("cal-ics");

    if (calGoogle) calGoogle.href = links.google;
    if (calApple) calApple.href = links.apple;
    if (calOutlook) calOutlook.href = links.outlook;
    if (calIcs) calIcs.href = links.ics;

    // Expandable panel toggle
    const trigger = document.getElementById("calendar-trigger");
    const panel = document.getElementById("calendar-panel");
    if (trigger && panel) {
      trigger.addEventListener("click", () => {
        const expanded = trigger.getAttribute("aria-expanded") === "true";
        trigger.setAttribute("aria-expanded", String(!expanded));
        panel.classList.toggle("is-open", !expanded);
      });
    }
  }

  /* ------------------------------------------------------------------------
     5. Floating Music Control with Equalizer
     ------------------------------------------------------------------------ */
  function initMusicControl(cfg) {
    const btn = document.getElementById("music-control-btn");
    if (!btn || !cfg.audio || !cfg.audio.src) return;

    const ring = btn.querySelector(".music-ring");
    const eqWrap = btn.querySelector(".music-eq");
    const noteIcon = btn.querySelector(".music-note-icon");
    const bars = Array.from(btn.querySelectorAll(".music-eq-bar"));

    const STORAGE_KEY = "invitation:music";
    const audio = new Audio(cfg.audio.src);
    audio.loop = true;
    audio.preload = "auto";
    audio.volume = 0;

    let isPlaying = false;
    let fadeRaf = null;
    let audioCtx = null;
    let analyser = null;
    let freqData = null;
    let eqRaf = null;
    let useWebAudio = false;

    function getSavedPref() {
      try {
        return sessionStorage.getItem(STORAGE_KEY);
      } catch (_) {
        return null;
      }
    }

    function setSavedPref(val) {
      try {
        sessionStorage.setItem(STORAGE_KEY, val);
      } catch (_) {}
    }

    function setupAnalyser() {
      if (audioCtx || window.location.protocol === "file:") return;
      try {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return;
        audioCtx = new Ctx();
        const src = audioCtx.createMediaElementSource(audio);
        analyser = audioCtx.createAnalyser();
        analyser.fftSize = 64;
        src.connect(analyser);
        analyser.connect(audioCtx.destination);
        freqData = new Uint8Array(analyser.frequencyBinCount);
        useWebAudio = true;
      } catch (_) {
        useWebAudio = false;
      }
    }

    function updateUI() {
      btn.classList.toggle("is-playing", isPlaying);
      btn.setAttribute("aria-pressed", String(isPlaying));
      btn.setAttribute(
        "aria-label",
        isPlaying ? "Pause background music" : "Play background music"
      );
      if (eqWrap) eqWrap.hidden = !isPlaying;
      if (noteIcon) noteIcon.hidden = isPlaying;

      bars.forEach((bar, idx) => {
        const delays = [0, 0.2, 0.4, 0.1];
        if (isPlaying && !useWebAudio) {
          bar.classList.add("fallback-anim");
          bar.style.animationDelay = `${delays[idx]}s`;
        } else {
          bar.classList.remove("fallback-anim");
          bar.style.animationDelay = "";
        }
      });
    }

    function animateEq() {
      if (!isPlaying || !useWebAudio || !analyser) return;
      analyser.getByteFrequencyData(freqData);
      const bins = [2, 5, 9, 14];
      let sum = 0;
      bins.forEach((b, i) => {
        const v = (freqData[b] || 0) / 255;
        sum += v;
        if (bars[i]) {
          bars[i].style.transform = `scaleY(${0.25 + 0.75 * v})`;
        }
      });
      if (ring) {
        const avg = sum / bins.length;
        ring.style.transform = `scale(${1 + 0.35 * avg})`;
        ring.style.opacity = String(0.15 + 0.5 * avg);
      }
      eqRaf = requestAnimationFrame(animateEq);
    }

    function fadeVolume(target, durationSec, onDone) {
      if (fadeRaf) cancelAnimationFrame(fadeRaf);
      const startVol = audio.volume;
      const startTime = performance.now();
      const durMs = Math.max(50, durationSec * 1000);

      function step(now) {
        const t = Math.min(1, (now - startTime) / durMs);
        audio.volume = Math.max(0, Math.min(1, startVol + (target - startVol) * t));
        if (t < 1) {
          fadeRaf = requestAnimationFrame(step);
        } else if (onDone) {
          onDone();
        }
      }
      fadeRaf = requestAnimationFrame(step);
    }

    async function play() {
      setupAnalyser();
      if (audioCtx && audioCtx.state === "suspended") {
        try {
          await audioCtx.resume();
        } catch (_) {}
      }
      try {
        await audio.play();
        isPlaying = true;
        updateUI();
        fadeVolume(cfg.audio.volume, cfg.audio.fadeIn);
        if (useWebAudio) {
          if (eqRaf) cancelAnimationFrame(eqRaf);
          eqRaf = requestAnimationFrame(animateEq);
        }
      } catch (_) {
        isPlaying = false;
        updateUI();
      }
    }

    function pause() {
      isPlaying = false;
      updateUI();
      if (eqRaf) cancelAnimationFrame(eqRaf);
      fadeVolume(0, 0.4, () => {
        audio.pause();
        if (audioCtx && audioCtx.state === "running") {
          audioCtx.suspend().catch(() => {});
        }
      });
    }

    function stopImmediately() {
      if (fadeRaf) cancelAnimationFrame(fadeRaf);
      if (eqRaf) cancelAnimationFrame(eqRaf);
      isPlaying = false;
      audio.pause();
      audio.volume = 0;
      if (audioCtx && audioCtx.state === "running") {
        audioCtx.suspend().catch(() => {});
      }
      updateUI();
    }

    // Stop music immediately when closing browser, leaving page, or switching apps/locking phone
    document.addEventListener("visibilitychange", () => {
      if (document.hidden && isPlaying) {
        stopImmediately();
      }
    });
    window.addEventListener("pagehide", stopImmediately);
    window.addEventListener("beforeunload", stopImmediately);
    window.addEventListener("unload", stopImmediately);

    btn.addEventListener("click", () => {
      if (isPlaying) {
        setSavedPref("off");
        pause();
      } else {
        setSavedPref("on");
        play();
      }
    });

    // Start gently when invitation opens (unless user muted)
    window.addEventListener("invitation:open", () => {
      if (getSavedPref() !== "off") {
        play();
      }
    });

    updateUI();

    return {
      showButton() {
        setTimeout(() => {
          btn.classList.add("is-visible");
        }, 900);
      },
    };
  }

  global.WEDDING_COMPONENTS = {
    initEnvelopeIntro,
    initCountdown,
    initLightbox,
    initVenueActions,
    initMusicControl,
  };
})(window);
