/* js/sdk.js — DIFFPIX SDK bridge (Poki + Y8) */

const SDK = (() => {
  let _pokiReady = false;
  let _y8Ready   = false;

  // ── Poki ────────────────────────────────────────────────────────────────────
  function initPoki() {
    if (typeof PokiSDK === 'undefined') return;
    PokiSDK.init()
      .then(() => {
        _pokiReady = true;
        console.log('[SDK] Poki ready');
      })
      .catch(() => {
        console.warn('[SDK] Poki init failed (dev mode OK)');
        _pokiReady = true; // still mark ready so gameplay isn't blocked
      });
  }

  // ── Y8 ──────────────────────────────────────────────────────────────────────
  function initY8() {
    if (typeof Y8 === 'undefined') return;
    try {
      Y8.init({ gameId: 'diffpix' });
      _y8Ready = true;
      console.log('[SDK] Y8 ready');
    } catch(e) {
      console.warn('[SDK] Y8 init error', e);
    }
  }

  // ── Public API ──────────────────────────────────────────────────────────────

  /** Call when gameplay starts (after menu / ad) */
  function gameplayStart() {
    if (_pokiReady && typeof PokiSDK !== 'undefined') PokiSDK.gameplayStart();
    if (_y8Ready  && typeof Y8        !== 'undefined') Y8.gameplayStarted();
  }

  /** Call when gameplay stops (pause / game over / back to menu) */
  function gameplayStop() {
    if (_pokiReady && typeof PokiSDK !== 'undefined') PokiSDK.gameplayStop();
    if (_y8Ready  && typeof Y8        !== 'undefined') Y8.gameplayStopped();
  }

  /**
   * Request a commercial break (mid-game ad).
   * Pass a callback — it fires when ad is done (or SDK unavailable).
   */
  function commercialBreak(cb) {
    cb = cb || function(){};
    if (_pokiReady && typeof PokiSDK !== 'undefined') {
      PokiSDK.commercialBreak().then(cb).catch(cb);
    } else {
      cb(); // no SDK — just continue
    }
  }

  /**
   * Request a rewarded break (optional ad for hints).
   * onSuccess fires if user watched ad; onSkip if they skipped.
   */
  function rewardedBreak(onSuccess, onSkip) {
    onSuccess = onSuccess || function(){};
    onSkip    = onSkip    || function(){};
    if (_pokiReady && typeof PokiSDK !== 'undefined') {
      PokiSDK.rewardedBreak()
        .then(withReward => { withReward ? onSuccess() : onSkip(); })
        .catch(onSkip);
    } else {
      onSuccess(); // dev mode: always reward
    }
  }

  /** Submit score to Y8 leaderboard */
  function submitScore(score) {
    if (_y8Ready && typeof Y8 !== 'undefined') {
      try { Y8.submitScore({ value: score }); } catch(e) {}
    }
  }

  /** Happy time – Poki celebratory effect */
  function happyTime(intensity) {
    if (_pokiReady && typeof PokiSDK !== 'undefined') {
      try { PokiSDK.happyTime(intensity || 1.0); } catch(e) {}
    }
  }

  // init both SDKs on load
  window.addEventListener('load', () => {
    initPoki();
    initY8();
  });

  return { gameplayStart, gameplayStop, commercialBreak, rewardedBreak, submitScore, happyTime };
})();
