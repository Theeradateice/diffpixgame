/* js/main.js — DIFFPIX Entry Point */

window.addEventListener('DOMContentLoaded', () => {

  // ── Init canvases ────────────────────────────────────────────────────────────
  Game.initCanvases();
  Game.resetFromMenu();
  UI.showScreen('menu');

  // ── Menu buttons ─────────────────────────────────────────────────────────────
  document.getElementById('btn-play').addEventListener('click', () => {
    UI.showScreen('game');
    Game.startGame();
  });

  document.getElementById('btn-how').addEventListener('click', () => {
    UI.showOverlay('overlay-how');
  });

  document.getElementById('btn-close-how').addEventListener('click', () => {
    UI.hideOverlay('overlay-how');
  });
  document.getElementById('btn-close-how2').addEventListener('click', () => {
    UI.hideOverlay('overlay-how');
  });

  // ── Game header buttons ───────────────────────────────────────────────────────
  document.getElementById('btn-pause').addEventListener('click', () => {
    Game.pause();
  });

  document.getElementById('btn-hint').addEventListener('click', () => {
    Game.useHint();
  });

  // ── Pause overlay ─────────────────────────────────────────────────────────────
  document.getElementById('btn-resume').addEventListener('click', () => {
    Game.resume();
  });

  document.getElementById('btn-quit').addEventListener('click', () => {
    UI.hidePause();
    UI.hideOverlay('overlay-pause');
    Game.resetFromMenu();
    UI.showScreen('menu');
  });

  // ── Round clear overlay ───────────────────────────────────────────────────────
  document.getElementById('btn-next').addEventListener('click', () => {
    UI.hideOverlay('overlay-clear');
    Game.nextRound();
  });

  // ── Game over overlay ─────────────────────────────────────────────────────────
  document.getElementById('btn-retry').addEventListener('click', () => {
    UI.hideOverlay('overlay-gameover');
    Game.startGame();
  });

  document.getElementById('btn-menu').addEventListener('click', () => {
    UI.hideOverlay('overlay-gameover');
    Game.resetFromMenu();
    UI.showScreen('menu');
  });

  // ── Keyboard shortcuts (desktop) ─────────────────────────────────────────────
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const gs = Game.getState();
      if (gs.phase === 'playing') Game.pause();
      else if (gs.phase === 'paused') Game.resume();
    }
    if (e.key === 'h' || e.key === 'H') {
      if (Game.getState().phase === 'playing') Game.useHint();
    }
  });

  // ── Visibility change (tab switching) ────────────────────────────────────────
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && Game.getState().phase === 'playing') {
      Game.pause();
    }
  });

  console.log('%cDIFFPIX loaded 🎮', 'color:#FF6B35;font-size:16px;font-weight:bold;');
});
