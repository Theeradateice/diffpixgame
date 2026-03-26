/* js/game.js — DIFFPIX Core Game Logic */

const Game = (() => {

  // ── State ────────────────────────────────────────────────────────────────────
  const state = {
    phase: 'menu', // menu | playing | paused | roundclear | gameover
    score: 0,
    level: 1,
    hintsLeft: 3,
    timeLeft: 30,
    timeMax: 30,
    timerTick: null,
    sceneData: null,
    hotspots: [],  // { x, y, r, found }
    foundCount: 0,
    difficulty: 0,  // increases each round
    totalRounds: 0,
    bestScore: 0,
    canvasW: 0,
    canvasH: 0,
  };

  // ── Canvas refs ──────────────────────────────────────────────────────────────
  let cvLeft, cvRight, ctxL, ctxR;

  // ── Overlay elements for hotspot rings ───────────────────────────────────────
  const rings = { left: [], right: [] };

  function initCanvases() {
    cvLeft  = document.getElementById('canvas-left');
    cvRight = document.getElementById('canvas-right');
    ctxL = cvLeft.getContext('2d');
    ctxR = cvRight.getContext('2d');

    function resize() {
      const wrapL = document.getElementById('canvas-left-wrap');
      const rect  = wrapL.getBoundingClientRect();
      const W = Math.floor(rect.width);
      const H = Math.floor(rect.height);
      cvLeft.width  = W; cvLeft.height  = H;
      cvRight.width = W; cvRight.height = H;
      state.canvasW = W; state.canvasH = H;
      if (state.phase === 'playing' || state.phase === 'paused') redraw();
    }

    window.addEventListener('resize', debounce(resize, 150));
    resize();

    // Click handlers
    cvLeft.addEventListener('click', (e) => onCanvasClick(e, 'left'));
    cvLeft.addEventListener('touchend', (e) => { e.preventDefault(); onCanvasTouch(e, 'left'); }, { passive: false });
    cvRight.addEventListener('click', (e) => onCanvasClick(e, 'right'));
    cvRight.addEventListener('touchend', (e) => { e.preventDefault(); onCanvasTouch(e, 'right'); }, { passive: false });
  }

  function redraw() {
    if (!state.sceneData) return;
    SceneGen.renderA(ctxL, state.canvasW, state.canvasH, state.sceneData);
    SceneGen.renderB(ctxR, state.canvasW, state.canvasH, state.sceneData);
    // Redraw found rings
    state.hotspots.forEach((h, i) => {
      if (h.found) {
        drawFoundRing(ctxL, h.x, h.y, h.r);
        // mirror on B only if not removed (always removed = always show ring on A)
        drawFoundRing(ctxR, h.x, h.y, h.r);
      }
    });
  }

  function drawFoundRing(ctx, x, y, r) {
    ctx.save();
    ctx.strokeStyle = '#4ECDC4';
    ctx.lineWidth = 3;
    ctx.shadowColor = 'rgba(78,205,196,0.7)';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(x, y, r + 4, 0, Math.PI*2);
    ctx.stroke();
    ctx.restore();
  }

  // ── Timer ────────────────────────────────────────────────────────────────────
  function startTimer() {
    clearInterval(state.timerTick);
    state.timerTick = setInterval(() => {
      if (state.phase !== 'playing') return;
      state.timeLeft = Math.max(0, state.timeLeft - 1);
      UI.updateTimer(state.timeLeft, state.timeMax);
      if (state.timeLeft <= 0) endGame();
    }, 1000);
  }

  function stopTimer() { clearInterval(state.timerTick); }

  function addTimePenalty(sec) {
    state.timeLeft = Math.max(0, state.timeLeft - sec);
    UI.updateTimer(state.timeLeft, state.timeMax);
    if (state.timeLeft <= 0) endGame();
  }

  // ── Scoring ──────────────────────────────────────────────────────────────────
  const SCORE_PER_DIFF   = 100;
  const SCORE_TIME_BONUS = 10; // per second remaining
  const PENALTY_SEC      = 5;

  function addScore(pts) {
    state.score += pts;
    UI.updateScore(state.score);
  }

  // ── New round ────────────────────────────────────────────────────────────────
  function newRound() {
    state.phase = 'playing';
    state.foundCount = 0;

    // Time increases slightly with difficulty, capped
    state.timeMax  = Math.min(30 + state.difficulty * 2, 60);
    state.timeLeft = state.timeMax;

    // Generate scene
    state.sceneData = SceneGen.generate(state.canvasW, state.canvasH, state.difficulty);
    state.hotspots  = SceneGen.getHotspots(state.sceneData, state.canvasW, state.canvasH);

    // Render
    SceneGen.renderA(ctxL, state.canvasW, state.canvasH, state.sceneData);
    SceneGen.renderB(ctxR, state.canvasW, state.canvasH, state.sceneData);

    // UI
    UI.updateLevel(state.level);
    UI.updateScore(state.score);
    UI.updateTimer(state.timeLeft, state.timeMax);
    UI.updateDiffProgress(0, state.hotspots.length);
    UI.updateHints(state.hintsLeft);

    startTimer();
  }

  // ── Click handling ───────────────────────────────────────────────────────────
  function onCanvasClick(e, side) {
    if (state.phase !== 'playing') return;
    const canvas = side === 'left' ? cvLeft : cvRight;
    const rect = canvas.getBoundingClientRect();
    const scaleX = state.canvasW / rect.width;
    const scaleY = state.canvasH / rect.height;
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top)  * scaleY;
    processClick(x, y, side);
  }

  function onCanvasTouch(e, side) {
    if (state.phase !== 'playing') return;
    const touch = e.changedTouches[0];
    const canvas = side === 'left' ? cvLeft : cvRight;
    const rect = canvas.getBoundingClientRect();
    const scaleX = state.canvasW / rect.width;
    const scaleY = state.canvasH / rect.height;
    const x = (touch.clientX - rect.left) * scaleX;
    const y = (touch.clientY - rect.top)  * scaleY;
    processClick(x, y, side);
  }

  function processClick(x, y, side) {
    let hit = false;
    for (let i = 0; i < state.hotspots.length; i++) {
      const h = state.hotspots[i];
      if (h.found) continue;
      const dist = Math.hypot(x - h.x, y - h.y);
      if (dist <= h.r * 1.15) {
        hit = true;
        h.found = true;
        state.foundCount++;

        // Draw rings on both sides
        drawFoundRing(ctxL, h.x, h.y, h.r);
        drawFoundRing(ctxR, h.x, h.y, h.r);

        addScore(SCORE_PER_DIFF);
        UI.updateDiffProgress(state.foundCount, state.hotspots.length);
        UI.showFoundFeedback();
        SDK.happyTime(0.5);

        if (state.foundCount >= state.hotspots.length) {
          roundClear();
          return;
        }
        break;
      }
    }

    if (!hit) {
      // Wrong click
      addTimePenalty(PENALTY_SEC);
      UI.showMissFeedback();
      flashCanvas(side);
    }
  }

  function flashCanvas(side) {
    const wrap = document.getElementById(side === 'left' ? 'canvas-left-wrap' : 'canvas-right-wrap');
    wrap.style.outline = '3px solid #FF4444';
    setTimeout(() => { wrap.style.outline = ''; }, 300);
  }

  // ── Round clear ───────────────────────────────────────────────────────────────
  function roundClear() {
    stopTimer();
    state.phase = 'roundclear';

    const timeBonus = state.timeLeft * SCORE_TIME_BONUS;
    addScore(timeBonus);

    UI.showRoundClear(state.timeLeft, timeBonus, state.score);

    // Every 3 levels → show ad
    if (state.level % 3 === 0) {
      SDK.commercialBreak(() => {});
    }
  }

  function nextRound() {
    state.level++;
    state.difficulty = Math.floor((state.level - 1) / 2);
    state.totalRounds++;
    // Restore 1 hint every 5 levels
    if (state.level % 5 === 0) state.hintsLeft = Math.min(state.hintsLeft + 1, 5);
    newRound();
  }

  // ── Game over ─────────────────────────────────────────────────────────────────
  function endGame() {
    stopTimer();
    state.phase = 'gameover';
    SDK.gameplayStop();

    const isNewBest = state.score > state.bestScore;
    if (isNewBest) state.bestScore = state.score;

    // Save to localStorage
    try {
      localStorage.setItem('diffpix_best', state.bestScore);
      localStorage.setItem('diffpix_rounds', state.totalRounds + parseInt(localStorage.getItem('diffpix_rounds')||'0'));
    } catch(e) {}

    SDK.submitScore(state.score);
    UI.showGameOver(state.score, isNewBest);
  }

  // ── Hint ─────────────────────────────────────────────────────────────────────
  function useHint() {
    if (state.phase !== 'playing') return;
    if (state.hintsLeft <= 0) {
      // Offer rewarded ad for a free hint
      SDK.rewardedBreak(
        () => { state.hintsLeft++; UI.updateHints(state.hintsLeft); revealHint(); },
        () => { UI.toast('Watch an ad to get a free hint!'); }
      );
      return;
    }
    state.hintsLeft--;
    UI.updateHints(state.hintsLeft);
    revealHint();
  }

  function revealHint() {
    // Find first unfound hotspot and blink it
    const h = state.hotspots.find(hs => !hs.found);
    if (!h) return;
    let blinkCount = 0;
    const interval = setInterval(() => {
      blinkCount++;
      if (blinkCount % 2 === 0) {
        drawFoundRing(ctxL, h.x, h.y, h.r + blinkCount*1.5);
        drawFoundRing(ctxR, h.x, h.y, h.r + blinkCount*1.5);
      } else {
        // re-render to clear
        redraw();
      }
      if (blinkCount >= 6) {
        clearInterval(interval);
        redraw();
      }
    }, 200);
  }

  // ── Start / Reset ────────────────────────────────────────────────────────────
  function startGame() {
    state.score = 0;
    state.level = 1;
    state.difficulty = 0;
    state.hintsLeft = 3;
    state.foundCount = 0;
    state.totalRounds = 0;

    SDK.gameplayStart();
    newRound();
  }

  function resetFromMenu() {
    stopTimer();
    state.phase = 'menu';
    // Load saved best
    try {
      state.bestScore = parseInt(localStorage.getItem('diffpix_best')) || 0;
      const rounds    = parseInt(localStorage.getItem('diffpix_rounds')) || 0;
      UI.updateMenuStats(state.bestScore, rounds);
    } catch(e) {}
  }

  // ── Pause ─────────────────────────────────────────────────────────────────────
  function pause() {
    if (state.phase !== 'playing') return;
    state.phase = 'paused';
    stopTimer();
    SDK.gameplayStop();
    UI.showPause(state.score);
  }

  function resume() {
    if (state.phase !== 'paused') return;
    state.phase = 'playing';
    SDK.gameplayStart();
    startTimer();
    UI.hidePause();
  }

  // ── Utils ─────────────────────────────────────────────────────────────────────
  function debounce(fn, ms) {
    let t;
    return function(...args) { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
  }

  return {
    initCanvases,
    startGame,
    nextRound,
    pause,
    resume,
    useHint,
    resetFromMenu,
    getState: () => state,
  };
})();
