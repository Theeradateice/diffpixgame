/* js/ui.js — DIFFPIX UI Controller */

const UI = (() => {

  // ── Screen management ────────────────────────────────────────────────────────
  const screens = {
    menu:   document.getElementById('screen-menu'),
    game:   document.getElementById('screen-game'),
  };

  function showScreen(name) {
    Object.entries(screens).forEach(([k, el]) => {
      el.classList.remove('active', 'hidden');
      if (k === name) {
        el.classList.remove('hidden');
        requestAnimationFrame(() => el.classList.add('active'));
      } else {
        el.classList.add('hidden');
      }
    });
  }

  // ── Overlay helpers ──────────────────────────────────────────────────────────
  function showOverlay(id) {
    document.getElementById(id).classList.remove('hidden');
  }
  function hideOverlay(id) {
    document.getElementById(id).classList.add('hidden');
  }

  // ── Timer ring ───────────────────────────────────────────────────────────────
  const CIRCUM = 125.66; // 2π×20
  function updateTimer(left, max) {
    const circle = document.getElementById('timer-circle');
    const text   = document.getElementById('timer-val');
    const frac   = left / max;
    const offset = CIRCUM * (1 - frac);
    circle.style.strokeDashoffset = offset;
    text.textContent = left;

    // Color transition: green → orange → red
    if (frac > 0.5)       circle.style.stroke = '#4ECDC4';
    else if (frac > 0.25) circle.style.stroke = '#FFD166';
    else                  circle.style.stroke = '#FF4444';

    if (left <= 5) text.style.color = '#FF4444';
    else           text.style.color = '';
  }

  // ── Score / Level ────────────────────────────────────────────────────────────
  function updateScore(score) {
    const el = document.getElementById('score-val');
    el.textContent = score;
    el.style.animation = 'none';
    requestAnimationFrame(() => { el.style.animation = 'scorePop 0.25s ease'; });
  }

  function updateLevel(level) {
    document.getElementById('level-val').textContent = level;
  }

  function updateHints(count) {
    document.getElementById('hint-count').textContent = count;
  }

  // ── Diff progress ─────────────────────────────────────────────────────────────
  function updateDiffProgress(found, total) {
    document.getElementById('diff-found').textContent = found;
    document.getElementById('diff-total').textContent = total;

    const dots = document.getElementById('diff-dots');
    // Build dots on first call
    if (dots.children.length !== total) {
      dots.innerHTML = '';
      for (let i = 0; i < total; i++) {
        const d = document.createElement('div');
        d.className = 'diff-dot';
        d.id = `dot-${i}`;
        dots.appendChild(d);
      }
    }
    // Update found state
    for (let i = 0; i < total; i++) {
      const d = document.getElementById(`dot-${i}`);
      if (!d) continue;
      if (i < found) d.classList.add('found');
      else           d.classList.remove('found');
    }
  }

  // ── Feedback toasts ──────────────────────────────────────────────────────────
  function showFoundFeedback() {
    const el = document.getElementById('found-feedback');
    el.classList.remove('hidden');
    el.style.animation = 'none';
    requestAnimationFrame(() => {
      el.style.animation = 'feedbackPop 0.6s ease forwards';
    });
    setTimeout(() => el.classList.add('hidden'), 650);
  }

  function showMissFeedback() {
    const el = document.getElementById('miss-feedback');
    el.classList.remove('hidden');
    el.style.animation = 'none';
    requestAnimationFrame(() => {
      el.style.animation = 'feedbackPop 0.6s ease forwards';
    });
    setTimeout(() => el.classList.add('hidden'), 650);
  }

  // ── Pause overlay ────────────────────────────────────────────────────────────
  function showPause(score) {
    document.getElementById('pause-score-val').textContent = score;
    showOverlay('overlay-pause');
  }
  function hidePause() {
    hideOverlay('overlay-pause');
  }

  // ── Round clear overlay ──────────────────────────────────────────────────────
  function showRoundClear(timeLeft, bonus, score) {
    document.getElementById('clear-time').textContent  = timeLeft + 's';
    document.getElementById('clear-bonus').textContent = '+' + bonus;
    document.getElementById('clear-score').textContent = score;
    showOverlay('overlay-clear');
  }

  // ── Game over overlay ─────────────────────────────────────────────────────────
  function showGameOver(score, isNewBest) {
    document.getElementById('over-score-val').textContent = score;
    const bestEl = document.getElementById('over-best-wrap');
    if (isNewBest) bestEl.classList.remove('hidden');
    else           bestEl.classList.add('hidden');
    showOverlay('overlay-gameover');
  }

  // ── Menu stats ───────────────────────────────────────────────────────────────
  function updateMenuStats(best, rounds) {
    document.getElementById('menu-best').textContent   = best;
    document.getElementById('menu-rounds').textContent = rounds;
  }

  // ── Toast (simple) ───────────────────────────────────────────────────────────
  function toast(msg) {
    const t = document.createElement('div');
    t.style.cssText = `
      position:fixed;bottom:24px;left:50%;transform:translateX(-50%);
      background:rgba(0,0,0,0.85);color:#fff;padding:10px 20px;
      border-radius:24px;font-size:13px;z-index:9999;
      pointer-events:none;animation:fadeIn 0.2s ease;
    `;
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 2500);
  }

  // ── Score pop animation ───────────────────────────────────────────────────────
  const styleTag = document.createElement('style');
  styleTag.textContent = `
    @keyframes scorePop {
      0% { transform: scale(1.4); color: #FFD166; }
      100% { transform: scale(1); color: inherit; }
    }
  `;
  document.head.appendChild(styleTag);

  return {
    showScreen,
    showOverlay, hideOverlay,
    updateTimer, updateScore, updateLevel, updateHints,
    updateDiffProgress,
    showFoundFeedback, showMissFeedback,
    showPause, hidePause,
    showRoundClear,
    showGameOver,
    updateMenuStats,
    toast,
  };
})();
