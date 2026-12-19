import { PHYSICS, SKIN_UNLOCKS, SPEED_MODES } from './constants.js?v=3';
import { LEVELS } from './levels.js?v=3';
import { SynthAudio } from './audio.js?v=3';
import { GameEngine } from './engine.js?v=3';
import { SynthRenderer } from './renderer.js?v=3';

const canvas = document.getElementById('game-canvas');
const hud = document.getElementById('hud');
const menuOverlay = document.getElementById('menu-overlay');
const pauseOverlay = document.getElementById('pause-overlay');
const completeOverlay = document.getElementById('complete-overlay');

const hudLevelName = document.getElementById('hud-level-name');
const hudPracticeBadge = document.getElementById('hud-practice-badge');
const hudModeBadge = document.getElementById('hud-mode-badge');
const hudMirrorBadge = document.getElementById('hud-mirror-badge');
const hudGravityBadge = document.getElementById('hud-gravity-badge');
const hudSpeedBadge = document.getElementById('hud-speed-badge');
const hudAttempt = document.getElementById('hud-attempt');
const hudRings = document.getElementById('hud-rings');
const hudCoinEls = document.querySelectorAll('.hud-coin');
const menuCoinTotal = document.getElementById('menu-coin-total');
const progressFill = document.getElementById('progress-fill');
const progressText = document.getElementById('progress-text');
const checkpointMarkers = document.getElementById('checkpoint-markers');
const hudHint = document.getElementById('hud-hint');

const btnCpAdd = document.getElementById('btn-checkpoint-add');
const btnCpDel = document.getElementById('btn-checkpoint-del');
const btnHudGhost = document.getElementById('btn-hud-ghost');
const btnMenuGhost = document.getElementById('btn-menu-ghost');
const menuGhostTitle = document.getElementById('menu-ghost-title');
const btnPauseGhost = document.getElementById('btn-pause-ghost');
const btnResetTier = document.getElementById('btn-reset-tier');
const btnMute = document.getElementById('btn-mute');
const btnPause = document.getElementById('btn-pause');

const levelsGrid = document.getElementById('levels-grid');
const modeButtons = document.querySelectorAll('.mode-btn[data-mode]');
const skinButtons = document.querySelectorAll('.skin-btn');

const pauseLevelTitle = document.getElementById('pause-level-title');
const pauseProgress = document.getElementById('pause-progress');
const pauseAttempt = document.getElementById('pause-attempt');
const pauseMode = document.getElementById('pause-mode');
const btnTogglePractice = document.getElementById('btn-toggle-practice');

const completeKicker = document.getElementById('complete-kicker');
const completeTitle = document.getElementById('complete-title');
const completeBadge = document.getElementById('complete-badge');
const completeAttempts = document.getElementById('complete-attempts');
const completeCoins = document.getElementById('complete-coins');
const completeRings = document.getElementById('complete-rings');
const completeMode = document.getElementById('complete-mode');
const completeNote = document.getElementById('complete-note');
const btnNextLevel = document.getElementById('btn-next-level');
const btnReplay = document.getElementById('btn-replay');

let selectedPracticeMode = false;

const audio = new SynthAudio();
const engine = new GameEngine(audio, {
  onHudUpdate: updateHud,
  onLevelComplete: showLevelComplete,
  onHintChange: updateHint,
});
const renderer = new SynthRenderer(canvas, engine, audio);

// Expose for clean debugging/verification
window.__PRISM_PULSE__ = { engine, audio, renderer, LEVELS };

let lastMarkersKey = '';
let lastLevelName = '';
let lastAttemptStr = '';
let lastRingsStr = '';
let lastProgressStr = '';

function updateHud(info) {
  if (lastLevelName !== info.levelName) {
    lastLevelName = info.levelName;
    hudLevelName.textContent = info.levelName;
  }
  const attemptStr = String(info.attempt);
  if (lastAttemptStr !== attemptStr) {
    lastAttemptStr = attemptStr;
    hudAttempt.textContent = attemptStr;
  }
  const ringsStr = String(info.rings);
  if (lastRingsStr !== ringsStr) {
    lastRingsStr = ringsStr;
    hudRings.textContent = ringsStr;
  }

  const pct = Math.min(100, Math.max(0, info.progress));
  progressFill.style.width = `${pct.toFixed(1)}%`;
  const pctStr = `${Math.floor(pct)}%`;
  if (lastProgressStr !== pctStr) {
    lastProgressStr = pctStr;
    progressText.textContent = pctStr;
  }

  hudPracticeBadge.classList.toggle('hidden', !info.practiceMode);
  btnCpAdd.classList.toggle('hidden', !info.practiceMode);
  btnCpDel.classList.toggle('hidden', !info.practiceMode);

  if (hudModeBadge) {
    const isSpecialMode = info.mode && info.mode !== 'cube';
    hudModeBadge.classList.toggle('hidden', !isSpecialMode);
    if (isSpecialMode) {
      hudModeBadge.textContent = info.mode === 'serrated_ball' ? 'SERRATED' : info.mode.toUpperCase();
      hudModeBadge.classList.toggle('wave-badge', info.mode === 'wave');
      hudModeBadge.classList.toggle('spider-badge', info.mode === 'spider');
      hudModeBadge.classList.toggle('ball-badge', info.mode === 'ball');
      hudModeBadge.classList.toggle('serrated-badge', info.mode === 'serrated_ball');
      hudModeBadge.classList.toggle('swing-badge', info.mode === 'swing');
      hudModeBadge.classList.toggle('ship-badge', info.mode === 'ship');
      hudModeBadge.classList.toggle('ufo-badge', info.mode === 'ufo');
    }
  }
  if (hudMirrorBadge) {
    hudMirrorBadge.classList.toggle('hidden', info.mirrorDir !== -1);
  }
  if (hudGravityBadge) {
    hudGravityBadge.classList.toggle('hidden', info.gravityDir !== -1);
  }
  if (hudSpeedBadge) {
    const isCustomSpeed = info.speedKey && info.speedKey !== 'normal';
    hudSpeedBadge.classList.toggle('hidden', !isCustomSpeed);
    if (isCustomSpeed && SPEED_MODES[info.speedKey]) {
      const sm = SPEED_MODES[info.speedKey];
      hudSpeedBadge.textContent = sm.label;
      hudSpeedBadge.style.color = sm.color;
      hudSpeedBadge.style.borderColor = sm.color;
    }
  }
  if (hudCoinEls && info.runCoins) {
    hudCoinEls.forEach((el, idx) => {
      const gotRun = !!info.runCoins[idx];
      const gotSaved = !!(info.savedCoins && info.savedCoins[idx]);
      el.classList.toggle('collected', gotRun);
      el.classList.toggle('saved', !gotRun && gotSaved);
    });
  }

  // Only rebuild checkpoint/gate marker DOM nodes when markers actually change!
  const gateKey = info.gateMarkers ? info.gateMarkers.map((g) => `${g.pct.toFixed(1)}:${g.reached ? 1 : 0}`).join('|') : '';
  const cpKey = info.checkpoints ? info.checkpoints.filter((c) => !c.isGate).map((c) => c.pct.toFixed(1)).join('|') : '';
  const markersKey = `${gateKey}#${cpKey}`;
  if (markersKey !== lastMarkersKey) {
    lastMarkersKey = markersKey;
    checkpointMarkers.innerHTML = '';
    if (info.gateMarkers && info.gateMarkers.length > 0) {
      for (const gm of info.gateMarkers) {
        const dot = document.createElement('div');
        dot.className = gm.reached ? 'cp-marker gate-reached' : 'cp-marker gate-upcoming';
        dot.style.left = `${Math.min(100, Math.max(0, gm.pct))}%`;
        checkpointMarkers.appendChild(dot);
      }
    }
    if (info.checkpoints && info.checkpoints.length > 0) {
      for (const cp of info.checkpoints) {
        if (cp.isGate) continue; // already shown as a glowing gate marker
        const dot = document.createElement('div');
        dot.className = 'cp-marker';
        dot.style.left = `${Math.min(100, Math.max(0, cp.pct))}%`;
        checkpointMarkers.appendChild(dot);
      }
    }
  }
}

function updateHint(text) {
  if (text) {
    hudHint.textContent = text;
    hudHint.classList.add('visible');
  } else {
    hudHint.classList.remove('visible');
  }
}

function renderSkinPreviews() {
  const totalCoins = engine.getTotalCoins();
  if (menuCoinTotal) {
    menuCoinTotal.textContent = `★ ${totalCoins}/${LEVELS.length * 3}`;
  }
  skinButtons.forEach((btn) => {
    const skinIdx = Number(btn.dataset.skin);
    const info = SKIN_UNLOCKS[skinIdx] || { name: 'Skin', coinsRequired: 0 };
    const unlocked = engine.isSkinUnlocked(skinIdx);
    btn.classList.toggle('active', skinIdx === engine.skin);
    btn.classList.toggle('locked', !unlocked);
    btn.title = unlocked ? info.name : `${info.name} — Collect ${info.coinsRequired} Prism Coins to unlock`;
    btn.innerHTML = '';
    const c = document.createElement('canvas');
    c.width = 48;
    c.height = 48;
    c.style.width = '100%';
    c.style.height = '100%';
    const g = c.getContext('2d');
    g.translate(24, 24);
    g.strokeStyle = unlocked ? '#00f5ff' : '#555b7a';
    g.lineWidth = 3;
    g.fillStyle = '#0a0e29';
    g.fillRect(-14, -14, 28, 28);
    g.strokeRect(-14, -14, 28, 28);

    if (skinIdx === 0) {
      g.fillStyle = '#ff2a85';
      g.fillRect(-7, -7, 14, 14);
      g.fillStyle = '#ffffff';
      g.fillRect(-3, -3, 6, 6);
    } else if (skinIdx === 1) {
      g.strokeStyle = '#ff2a85';
      g.lineWidth = 3.5;
      g.beginPath();
      g.moveTo(-8, 0);
      g.lineTo(8, 0);
      g.moveTo(0, -8);
      g.lineTo(0, 8);
      g.stroke();
      g.fillStyle = '#fff';
      g.beginPath();
      g.arc(0, 0, 3, 0, Math.PI * 2);
      g.fill();
    } else if (skinIdx === 2) {
      g.fillStyle = '#ff2a85';
      g.beginPath();
      g.moveTo(0, -9);
      g.lineTo(9, 0);
      g.lineTo(0, 9);
      g.lineTo(-9, 0);
      g.closePath();
      g.fill();
    } else if (skinIdx === 3) {
      g.fillStyle = '#ffffff';
      g.fillRect(-8, -5, 5, 5);
      g.fillRect(3, -5, 5, 5);
      g.fillStyle = '#ff2a85';
      g.fillRect(-7, 3, 14, 3.5);
    } else if (skinIdx === 4) {
      g.fillStyle = '#ffde59';
      g.beginPath();
      for (let i = 0; i < 8; i++) {
        const rad = i % 2 === 0 ? 10 : 4.2;
        const a = (i * Math.PI) / 4;
        if (i === 0) g.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else g.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      g.closePath();
      g.fill();
    } else if (skinIdx === 5) {
      g.strokeStyle = '#c77dff';
      g.lineWidth = 2.5;
      g.strokeRect(-9, -9, 18, 18);
      g.fillStyle = '#ff2a85';
      g.fillRect(-6, -4, 4, 4);
      g.fillRect(2, -4, 4, 4);
      g.fillStyle = '#39ff14';
      g.fillRect(-5, 4, 10, 3);
    } else {
      g.strokeStyle = '#ff6b35';
      g.lineWidth = 2.5;
      g.beginPath();
      g.arc(0, 0, 9, 0, Math.PI * 2);
      g.stroke();
      g.fillStyle = '#00f5d4';
      g.beginPath();
      g.arc(0, 0, 5, -Math.PI * 0.5, Math.PI * 0.5);
      g.fill();
      g.fillStyle = '#ff6b35';
      g.beginPath();
      g.arc(0, 0, 5, Math.PI * 0.5, Math.PI * 1.5);
      g.fill();
    }
    btn.appendChild(c);

    if (!unlocked) {
      const lock = document.createElement('span');
      lock.className = 'skin-lock';
      lock.textContent = `${info.coinsRequired}★`;
      btn.appendChild(lock);
    }
  });
}

function renderLevelCards() {
  levelsGrid.innerHTML = '';
  LEVELS.forEach((baseLvl, idx) => {
    const stats = engine.getLevelStats(baseLvl.id);
    const currentTier = (stats.clears || 0) + 1;
    const lvl = baseLvl.isEscalating && typeof baseLvl.buildTier === 'function' ? baseLvl.buildTier(currentTier) : baseLvl;
    const card = document.createElement('div');
    card.setAttribute('role', 'button');
    card.setAttribute('tabindex', '0');
    card.className = idx === LEVELS.length - 1 && LEVELS.length % 2 === 1 ? 'level-card featured-card' : 'level-card';
    card.style.setProperty('--card-accent', lvl.accent);
    card.dataset.levelIndex = String(idx);

    const isStarter = !baseLvl.isEscalating;
    const statusTag = isStarter
      ? stats.completed
        ? 'PRACTICE START • ★'
        : 'PRACTICE START • 1x'
      : currentTier === 1
        ? `TIER 1 • ${lvl.difficulty}`
        : currentTier >= 5
          ? `TIER ${currentTier} • 5x/6x + SHIP`
          : `TIER ${currentTier} • ${stats.clears} CLEAR${stats.clears === 1 ? '' : 'S'}`;
    const coinDots = (stats.coins || [false, false, false])
      .map((c) => `<span class="card-coin ${c ? 'collected' : ''}">★</span>`)
      .join('');
    const ctaText = isStarter
      ? selectedPracticeMode
        ? 'PRACTICE STARTER'
        : 'PLAY STARTER'
      : selectedPracticeMode
        ? `PRACTICE TIER ${currentTier}`
        : `PLAY TIER ${currentTier}`;
    const resetBtnHtml =
      !isStarter && currentTier > 1
        ? `<button class="card-reset-btn" type="button" title="Reset ${lvl.name} back to Tier 1">↺ T1</button>`
        : '';
    const metaRight = isStarter
      ? '10 SPIKES • QUICK START'
      : `${lvl.tunnels.length} TUNNEL${lvl.tunnels.length === 1 ? '' : 'S'}`;
    const metaLeft = isStarter
      ? `${lvl.bpm} BPM • 1x SPEED`
      : `${lvl.bpm} BPM • SPD ${lvl.speed}${currentTier >= 5 ? ' • OVERDRIVE' : ''}`;

    card.innerHTML = `
      <div class="level-header">
        <span class="level-num">LEVEL 0${idx + 1}</span>
        <div class="level-badges">
          <span class="card-coins" title="Secret Prism Coins">${coinDots}</span>
          <span class="level-diff">${statusTag}</span>
        </div>
      </div>
      <div class="level-name">${lvl.name}</div>
      <div class="level-desc">${lvl.description}</div>
      <div class="level-meta">
        <span>${metaLeft}</span>
        <span>${metaRight}</span>
      </div>
      <div class="level-bars">
        <div class="mini-bar-row">
          <span>NORMAL</span>
          <div class="mini-bar"><div class="mini-bar-fill" style="width:${stats.bestNormal || 0}%"></div></div>
          <span>${stats.bestNormal || 0}%</span>
        </div>
        <div class="mini-bar-row">
          <span>PRACTICE</span>
          <div class="mini-bar"><div class="mini-bar-fill practice" style="width:${stats.bestPractice || 0}%"></div></div>
          <span>${stats.bestPractice || 0}%</span>
        </div>
      </div>
      <div class="card-footer">
        <div class="play-cta">${ctaText}</div>
        ${resetBtnHtml}
      </div>
    `;

    card.addEventListener('click', () => {
      launchLevel(idx, selectedPracticeMode);
    });
    card.addEventListener('keydown', (e) => {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        launchLevel(idx, selectedPracticeMode);
      }
    });

    const resetBtn = card.querySelector ? card.querySelector('.card-reset-btn') : null;
    if (resetBtn) {
      resetBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        engine.resetEscalatingTier(baseLvl.id);
        renderLevelCards();
      });
    }

    levelsGrid.appendChild(card);
  });
}

function launchLevel(idx, practice) {
  menuOverlay.classList.add('hidden');
  pauseOverlay.classList.add('hidden');
  completeOverlay.classList.add('hidden');
  hud.classList.remove('hidden');
  engine.startLevel(idx, practice);
}

function openMenu() {
  engine.returnToMenu();
  hud.classList.add('hidden');
  pauseOverlay.classList.add('hidden');
  completeOverlay.classList.add('hidden');
  menuOverlay.classList.remove('hidden');
  renderSkinPreviews();
  renderLevelCards();
}

function openPause() {
  if (engine.state !== 'playing') return;
  engine.togglePause();
  pauseLevelTitle.textContent = engine.level.hudName || engine.level.name;
  pauseProgress.textContent = `${Math.floor(engine.getProgress())}%`;
  pauseAttempt.textContent = String(engine.attempt);
  pauseMode.textContent = engine.practiceMode ? 'PRACTICE' : 'NORMAL';
  btnTogglePractice.textContent = engine.practiceMode ? 'SWITCH TO NORMAL' : 'SWITCH TO PRACTICE';
  if (btnResetTier) {
    const canReset = !!(engine.level.isEscalating && (engine.level.tier || 1) > 1);
    btnResetTier.classList.toggle('hidden', !canReset);
  }
  pauseOverlay.classList.remove('hidden');
}

function closePause() {
  if (engine.state !== 'paused') return;
  pauseOverlay.classList.add('hidden');
  engine.togglePause();
}

function showLevelComplete(result) {
  completeTitle.textContent = result.level.hudName || result.level.name;
  completeAttempts.textContent = String(result.attempts);
  if (completeCoins) {
    const runCount = (result.coins || []).filter(Boolean).length;
    completeCoins.textContent = `${runCount}/3 ★`;
  }
  completeRings.textContent = String(result.ringsChained);
  completeMode.textContent = result.practiceMode ? 'PRACTICE' : 'NORMAL';

  const hasNext = result.level.index + 1 < LEVELS.length;
  if (!result.level.isEscalating) {
    completeKicker.textContent = result.practiceMode ? 'PRACTICE COMPLETE' : 'STARTER COMPLETE';
    completeBadge.textContent = 'GREAT JOB! ★';
    completeNote.textContent =
      'Awesome warm-up! Play again anytime or jump into Neon Horizon for the next challenge.';
    if (btnReplay) btnReplay.textContent = 'PLAY AGAIN';
    btnNextLevel.textContent = 'NEXT LEVEL';
    btnNextLevel.classList.toggle('hidden', !hasNext);
  } else if (!result.practiceMode) {
    completeKicker.textContent = `TIER ${result.completedTier} COMPLETE`;
    completeBadge.textContent = result.nextTier === 5 ? 'OVERDRIVE UNLOCKED: TIER 5 ↑' : `NEXT: TIER ${result.nextTier} ↑`;
    completeNote.textContent =
      result.nextTier === 5
        ? 'Tier 5 Overdrive unlocked! Replay now to experience 5x & 6x Speed Pads/Circles and Ship Mode at the finale.'
        : `Tier ${result.completedTier} cleared! Replay this level at Tier ${result.nextTier} (slightly faster & tougher), or advance to the next level.`;
    if (btnReplay) btnReplay.textContent = `PLAY TIER ${result.nextTier} ↑`;
    btnNextLevel.textContent = 'NEXT LEVEL';
    btnNextLevel.classList.toggle('hidden', !hasNext);
  } else {
    completeKicker.textContent = 'PRACTICE COMPLETE';
    completeBadge.textContent = 'PRACTICED';
    completeNote.textContent = 'Great practice run! Switch to Normal Mode to earn your 100% completion star and level up the Tier.';
    if (btnReplay) btnReplay.textContent = 'PLAY AGAIN';
    btnNextLevel.textContent = 'NEXT LEVEL';
    btnNextLevel.classList.toggle('hidden', !hasNext);
  }
  completeOverlay.classList.remove('hidden');
}

function syncGhostToggleUI() {
  const on = engine.ghostEnabled;
  if (btnMenuGhost) {
    btnMenuGhost.classList.toggle('active', on);
  }
  if (menuGhostTitle) {
    menuGhostTitle.textContent = on ? '👻 GHOST: ON' : '👻 GHOST: OFF';
  }
  if (btnHudGhost) {
    btnHudGhost.classList.toggle('ghost-off', !on);
    btnHudGhost.title = on ? 'Ghost Guide: ON (Press G to hide)' : 'Ghost Guide: OFF (Press G to show)';
  }
  if (btnPauseGhost) {
    btnPauseGhost.textContent = on ? '👻 GHOST GUIDE: ON' : '👻 GHOST GUIDE: OFF';
  }
}

function toggleGhostMode() {
  engine.toggleGhost();
  syncGhostToggleUI();
}

// Mode toggle buttons
modeButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    selectedPracticeMode = btn.dataset.mode === 'practice';
    modeButtons.forEach((b) => b.classList.toggle('active', b === btn));
    renderLevelCards();
  });
});

// Skin selector buttons
skinButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    engine.setSkin(Number(btn.dataset.skin));
    renderSkinPreviews();
  });
});

// HUD buttons
btnPause.addEventListener('click', (e) => {
  e.stopPropagation();
  if (engine.state === 'playing') openPause();
  else if (engine.state === 'paused') closePause();
});

btnMute.addEventListener('click', (e) => {
  e.stopPropagation();
  const muted = audio.toggleMute();
  btnMute.textContent = muted ? '🔇' : '🔊';
});

if (btnHudGhost) {
  btnHudGhost.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleGhostMode();
  });
}

if (btnMenuGhost) {
  btnMenuGhost.addEventListener('click', () => {
    toggleGhostMode();
  });
}

if (btnPauseGhost) {
  btnPauseGhost.addEventListener('click', () => {
    toggleGhostMode();
  });
}

if (btnResetTier) {
  btnResetTier.addEventListener('click', () => {
    if (engine.level && engine.level.isEscalating) {
      engine.resetEscalatingTier(engine.level.id);
      pauseOverlay.classList.add('hidden');
      engine.restartLevel();
    }
  });
}

btnCpAdd.addEventListener('click', (e) => {
  e.stopPropagation();
  engine.placeCheckpoint(true);
});

btnCpDel.addEventListener('click', (e) => {
  e.stopPropagation();
  engine.removeLastCheckpoint();
});

// Pause modal buttons
document.getElementById('btn-resume').addEventListener('click', closePause);
document.getElementById('btn-restart').addEventListener('click', () => {
  pauseOverlay.classList.add('hidden');
  engine.restartLevel();
});
btnTogglePractice.addEventListener('click', () => {
  selectedPracticeMode = !engine.practiceMode;
  modeButtons.forEach((b) =>
    b.classList.toggle('active', (b.dataset.mode === 'practice') === selectedPracticeMode)
  );
  launchLevel(engine.levelIndex, selectedPracticeMode);
});
document.getElementById('btn-menu').addEventListener('click', openMenu);

// Complete modal buttons
btnNextLevel.addEventListener('click', () => {
  const next = Math.min(LEVELS.length - 1, engine.levelIndex + 1);
  launchLevel(next, engine.practiceMode);
});
btnReplay.addEventListener('click', () => {
  completeOverlay.classList.add('hidden');
  engine.restartLevel();
});
document.getElementById('btn-complete-menu').addEventListener('click', openMenu);

// Keyboard controls
window.addEventListener('keydown', (e) => {
  if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
    e.preventDefault();
    if (engine.state === 'playing') {
      engine.onJumpDown();
    }
  } else if (e.code === 'Escape' || e.code === 'KeyP') {
    if (engine.state === 'playing') openPause();
    else if (engine.state === 'paused') closePause();
  } else if (e.code === 'KeyR') {
    if (engine.state === 'playing' || engine.state === 'paused' || engine.state === 'dead') {
      pauseOverlay.classList.add('hidden');
      engine.restartLevel();
    }
  } else if (e.code === 'KeyC') {
    if (engine.state === 'playing' && engine.practiceMode) {
      engine.placeCheckpoint(true);
    }
  } else if (e.code === 'KeyX') {
    if (engine.state === 'playing' && engine.practiceMode) {
      engine.removeLastCheckpoint();
    }
  } else if (e.code === 'KeyM') {
    const muted = audio.toggleMute();
    btnMute.textContent = muted ? '🔇' : '🔊';
  } else if (e.code === 'KeyG') {
    toggleGhostMode();
  }
});

window.addEventListener('keyup', (e) => {
  if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
    engine.onJumpUp();
  }
});

// Pointer / Touch controls on canvas
canvas.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 && e.pointerType === 'mouse') return;
  if (engine.state === 'playing') {
    engine.onJumpDown();
  }
});
window.addEventListener('pointerup', () => {
  engine.onJumpUp();
});
window.addEventListener('pointercancel', () => {
  engine.onJumpUp();
});

window.addEventListener('resize', () => {
  renderer.resize();
});

// Initialize UI
syncGhostToggleUI();
renderSkinPreviews();
renderLevelCards();

// Fixed-timestep main game loop
let lastTime = performance.now();
let accumulator = 0;

function frame(now) {
  const rawDt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  accumulator += rawDt;

  while (accumulator >= PHYSICS.FIXED_DT) {
    engine.step(PHYSICS.FIXED_DT);
    accumulator -= PHYSICS.FIXED_DT;
  }

  renderer.render();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
