/* Ala Al Raf P113 — optional local effects. Never changes game scores or rules. */
(() => {
  'use strict';
  const ready = () => {
    const dialog = document.getElementById('readerGameDialog');
    const board = document.getElementById('readerGameBoard');
    const status = document.getElementById('readerGameStatus');
    const controls = document.getElementById('rafGameEffects');
    const soundButton = document.getElementById('readerGameSoundToggle');
    const motionButton = document.getElementById('readerGameMotionToggle');
    const layer = document.getElementById('readerGameFxLayer');
    if (!dialog || !board || !status || !controls || !soundButton || !motionButton || !layer) return;
    const key = 'raf-games-p113:';
    const getSaved = (name, fallback) => {
      try { return localStorage.getItem(key + name) === null ? fallback : localStorage.getItem(key + name) === '1'; }
      catch { return fallback; }
    };
    const save = (name, value) => { try { localStorage.setItem(key + name, value ? '1' : '0'); } catch {} };
    let soundEnabled = getSaved('sound', false);
    let motionEnabled = getSaved('motion', true);
    const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let audio = null;
    let lastStatus = '';
    const renderOptions = () => {
      soundButton.setAttribute('aria-pressed', String(soundEnabled));
      motionButton.setAttribute('aria-pressed', String(motionEnabled && !reducedMotion));
      soundButton.textContent = soundEnabled ? '🔊 الصوت: يعمل' : '🔇 الصوت: مغلق';
      motionButton.textContent = motionEnabled && !reducedMotion ? '✨ المؤثرات: تعمل' : '◌ المؤثرات: مغلقة';
      dialog.dataset.rafFx = motionEnabled && !reducedMotion ? 'on' : 'off';
    };
    const audioContext = () => {
      if (!soundEnabled) return null;
      try { const Ctx = window.AudioContext || window.webkitAudioContext; if (!Ctx) return null; if (!audio) audio = new Ctx(); if (audio.state === 'suspended') audio.resume().catch(() => {}); return audio; }
      catch { return null; }
    };
    const notes = (frequencies, duration = .07) => {
      const ctx = audioContext();
      if (!ctx) return;
      frequencies.forEach((hz, i) => {
        try {
          const t = ctx.currentTime + i * (duration + .025);
          const osc = ctx.createOscillator(); const gain = ctx.createGain();
          osc.type = 'sine'; osc.frequency.setValueAtTime(hz, t);
          gain.gain.setValueAtTime(.0001, t);
          gain.gain.exponentialRampToValueAtTime(.045, t + .012);
          gain.gain.exponentialRampToValueAtTime(.0001, t + duration);
          osc.connect(gain); gain.connect(ctx.destination);
          osc.start(t); osc.stop(t + duration + .01);
        } catch {}
      });
    };
    let clearParticles;
    const celebrate = () => {
      if (!motionEnabled || reducedMotion || !dialog.open) return;
      layer.replaceChildren();
      if (clearParticles) clearTimeout(clearParticles);
      const colors = ['#e7b551','#268a7c','#e36d6e','#65b9d8','#a47cc2','#fff1b9'];
      const parts = document.createDocumentFragment();
      for (let i = 0; i < 30; i++) {
        const particle = document.createElement('i');
        particle.className = 'raf-game-confetti';
        const angle = (i / 30) * Math.PI * 2;
        const distance = 110 + Math.random() * 240;
        particle.style.setProperty('--confetti-x', `${Math.round(Math.cos(angle) * distance)}px`);
        particle.style.setProperty('--confetti-y', `${Math.round(180 + Math.sin(angle) * distance)}px`);
        particle.style.setProperty('--confetti-spin', `${Math.round(360 + Math.random() * 760)}deg`);
        particle.style.setProperty('--confetti-delay', `${Math.round(Math.random() * 120)}ms`);
        particle.style.setProperty('--confetti-duration', `${(1.05 + Math.random() * .65).toFixed(2)}s`);
        particle.style.setProperty('--confetti-color', colors[i % colors.length]);
        parts.appendChild(particle);
      }
      layer.appendChild(parts);
      clearParticles = window.setTimeout(() => layer.replaceChildren(), 2100);
    };
    const updateStatus = () => {
      const message = status.textContent.trim();
      if (!dialog.open || !message || message === lastStatus) return;
      lastStatus = message;
      const isWin = /كسبت|فزت|فاز اللاعب|وجدت كل|إجابة صحيحة|وصلت إلى|وصل اللاعب|مبروك|فزت،/.test(message) && !/الكمبيوتر فاز/.test(message);
      const isLose = /الكمبيوتر فاز|انتهت اللعبة|مش هي دي/.test(message);
      const isDraw = /تعادل/.test(message);
      status.dataset.result = isWin ? 'win' : isLose ? 'lose' : isDraw ? 'draw' : '';
      if (isWin) { celebrate(); notes([523,659,784], .11); }
      else if (isLose) notes([294,247], .12);
      else if (isDraw) notes([420,420], .08);
    };
    new MutationObserver(updateStatus).observe(status, {childList:true,subtree:true,characterData:true});
    board.addEventListener('click', event => {
      if (event.target.closest('[data-game-cell], [data-game-column], [data-memory-card], [data-merge], [data-snake], [data-ludo-roll], [data-game-new-word], #wordGameForm button')) notes([380,480], .045);
    });
    board.addEventListener('submit', event => { if (event.target.id === 'wordGameForm') notes([400,550], .05); });
    soundButton.addEventListener('click', () => { soundEnabled = !soundEnabled; save('sound', soundEnabled); renderOptions(); if (soundEnabled) notes([540,720]); });
    motionButton.addEventListener('click', () => { motionEnabled = !motionEnabled; save('motion', motionEnabled); renderOptions(); if (!motionEnabled) layer.replaceChildren(); });
    dialog.addEventListener('close', () => { layer.replaceChildren(); lastStatus = ''; status.dataset.result = ''; });
    dialog.addEventListener('click', () => { if (dialog.open && !lastStatus) lastStatus = status.textContent.trim(); }, {once:false});
    renderOptions();
    document.documentElement.dataset.rafGamesVersion = 'p113';
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready, {once:true});
  else ready();
})();
