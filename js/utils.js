/* ==========================================================================
   Shared Utilities: Reduced Motion, Clipboard, Toast, Countdown & Calendar URLs
   ========================================================================== */

(function (global) {
  const prefersReducedMotion = () =>
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const isCoarseOrSmall = () =>
    window.matchMedia &&
    window.matchMedia("(pointer: coarse), (max-width: 768px)").matches;

  async function copyToClipboard(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (_) {
      // Fall back to execCommand below
    }
    try {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      textarea.setSelectionRange(0, text.length);
      const ok = document.execCommand("copy");
      document.body.removeChild(textarea);
      return ok;
    } catch (_) {
      return false;
    }
  }

  let toastTimer = null;
  function showToast(message) {
    const region = document.getElementById("toast-region");
    if (!region) return;
    if (toastTimer) clearTimeout(toastTimer);

    region.innerHTML = `
      <div class="toast" role="status">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M20 6 9 17l-5-5"></path>
        </svg>
        <span></span>
      </div>
    `;
    const toastEl = region.querySelector(".toast");
    toastEl.querySelector("span").textContent = message;

    requestAnimationFrame(() => {
      toastEl.classList.add("is-shown");
    });

    toastTimer = setTimeout(() => {
      toastEl.classList.remove("is-shown");
      setTimeout(() => {
        if (!toastEl.classList.contains("is-shown")) {
          region.innerHTML = "";
        }
      }, 360);
    }, 2600);
  }

  function formatUtcForGoogle(date) {
    const pad = (n) => String(n).padStart(2, "0");
    return (
      date.getUTCFullYear() +
      pad(date.getUTCMonth() + 1) +
      pad(date.getUTCDate()) +
      "T" +
      pad(date.getUTCHours()) +
      pad(date.getUTCMinutes()) +
      pad(date.getUTCSeconds()) +
      "Z"
    );
  }

  function getWeddingTimestamps(cfg) {
    const start = new Date(
      `${cfg.date.iso}T${cfg.date.time.start}:00${cfg.date.utcOffset}`
    );
    const end = new Date(
      `${cfg.date.iso}T${cfg.date.time.end}:00${cfg.date.utcOffset}`
    );
    return { start, end };
  }

  function buildCalendarLinks(cfg) {
    const { start, end } = getWeddingTimestamps(cfg);
    const location = `${cfg.venue.displayName}, ${cfg.venue.address}`;
    const details = `${cfg.calendar.description}\n\nVenue: ${location}\nDirections: ${cfg.venue.mapsUrl}`;

    const googleParams = new URLSearchParams({
      action: "TEMPLATE",
      text: cfg.calendar.title,
      dates: `${formatUtcForGoogle(start)}/${formatUtcForGoogle(end)}`,
      details,
      location,
      ctz: cfg.date.timezone,
    });

    const outlookParams = new URLSearchParams({
      path: "/calendar/action/compose",
      rru: "addevent",
      subject: cfg.calendar.title,
      body: details,
      location,
      startdt: start.toISOString(),
      enddt: end.toISOString(),
    });

    return {
      google: `https://calendar.google.com/calendar/render?${googleParams.toString()}`,
      apple: cfg.calendar.icsPath,
      outlook: `https://outlook.live.com/calendar/0/action/compose?${outlookParams.toString()}`,
      ics: cfg.calendar.icsPath,
    };
  }

  function computeCountdown(targetMs, nowMs) {
    const diff = targetMs - nowMs;
    if (diff <= 0) {
      return { done: true, days: 0, hours: 0, minutes: 0, seconds: 0 };
    }
    const totalSeconds = Math.floor(diff / 1000);
    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    return { done: false, days, hours, minutes, seconds };
  }

  global.WEDDING_UTILS = {
    prefersReducedMotion,
    isCoarseOrSmall,
    copyToClipboard,
    showToast,
    getWeddingTimestamps,
    buildCalendarLinks,
    computeCountdown,
  };
})(window);
