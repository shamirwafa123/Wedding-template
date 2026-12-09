/* ==========================================================================
   Main Entry Point
   ========================================================================== */

(function () {
  const cfg = window.WEDDING_CONFIG;
  const {
    initEnvelopeIntro,
    initCountdown,
    initLightbox,
    initVenueActions,
    initMusicControl,
  } = window.WEDDING_COMPONENTS;
  const {
    revealHero,
    initRevealObservers,
    initScrollEffects,
    initAtmosphere,
    initAutoScroll,
  } = window.WEDDING_MOTION;

  document.addEventListener("DOMContentLoaded", () => {
    const music = initMusicControl(cfg);
    initCountdown(cfg);
    initLightbox(cfg);
    initVenueActions(cfg);
    initRevealObservers();

    let alreadyOpened = false;
    function handleInvitationOpened() {
      if (alreadyOpened) return;
      alreadyOpened = true;
      revealHero();
      initScrollEffects();
      initAtmosphere();
      initAutoScroll({ speed: 120, startDelay: 3200, resumeAfter: 5000 });
      if (music && typeof music.showButton === "function") {
        music.showButton();
      }
    }

    initEnvelopeIntro(handleInvitationOpened);
  });
})();
