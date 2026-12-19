import { ENTITY, PHYSICS, SKIN_UNLOCKS, SPEED_MODES, STORAGE_KEY } from './constants.js?v=3';
import { LEVELS, PALETTES } from './levels.js?v=3';

export function loadSaveData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        skin: typeof parsed.skin === 'number' ? parsed.skin : 0,
        ghostEnabled: typeof parsed.ghostEnabled === 'boolean' ? parsed.ghostEnabled : true,
        levels: parsed.levels || {},
      };
    }
  } catch {
    // ignore storage errors
  }
  return { skin: 0, ghostEnabled: true, levels: {} };
}

export function saveProgressData(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore storage errors
  }
}

export class GameEngine {
  constructor(audio, callbacks = {}) {
    this.audio = audio;
    this.callbacks = callbacks; // onHudUpdate, onLevelComplete, onHintChange

    this.saveData = loadSaveData();
    this.skin = this.saveData.skin || 0;
    this.ghostEnabled = this.saveData.ghostEnabled !== false;

    this.state = 'menu'; // 'menu' | 'playing' | 'paused' | 'dead' | 'complete'
    this.practiceMode = false;
    this.levelIndex = 0;
    this.level = LEVELS[0];

    // Runtime dynamic state
    this.time = 0;         // elapsed level clock (drives moving squares & stars)
    this.attempt = 1;
    this.deathTimer = 0;
    this.completeTimer = 0;
    this.shake = 0;
    this.flash = 0;
    this.flashColor = '#ffffff';
    this.currentPaletteKey = this.level.initialPalette;
    this.paletteMix = 1;
    this.prevPalette = PALETTES[this.level.initialPalette];
    this.targetPalette = PALETTES[this.level.initialPalette];
    this.zoneBanner = { text: '', timer: 0 };

    // Player physics state (coordinates in world tiles; y=0 is floor surface)
    this.player = {
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      rotation: 0,
      onGround: true,
      mode: 'cube',        // 'cube' | 'spider' | 'wave' | 'ball' | 'swing' | 'ship' | 'ufo' | 'serrated_ball'
      gravityDir: 1,       // 1 = normal (down), -1 = inverted (up, ceiling)
      speedKey: 'normal',  // 'slow' | 'normal' | 'fast' | 'hyper' | 'turbo' | 'ultra' | 'warp' | 'sonic' | 'mach' | 'nova' | 'apex'
      speedMult: 1.0,
      legPhase: 0,         // spider leg scurry animation phase
      waveAngle: 0,        // wave dart / swing orientation angle in radians
      coyoteTimer: 0,
      jumpBuffer: 0,
      ringCharge: 0,       // > 0 after passing through a glowing circle! Allows mid-air leap
      ringCombo: 0,
      ringsChained: 0,
      scaleX: 1,
      scaleY: 1,
      alive: true,
    };

    // Input state
    this.input = {
      jumpHeld: false,
      jumpJustPressed: false,
      airJumpReleasedSinceGround: false,
    };

    // Per-run entity tracking
    this.triggeredCircles = new Set();
    this.passedCircles = new Set();
    this.triggeredGates = new Set();
    this.triggeredPads = new Set();
    this.triggeredPortals = new Set();
    this.collectedCoinIds = new Set();
    this.runCoins = [false, false, false];

    // Ghost / Best-Run Replay tracking
    this.ghostSamples = [];
    this.currentRunSamples = [];
    this.ghostSampleAccum = 0;
    this.prevBestNormal = 0;
    this.prevBestX = 0;
    this.newBestAnnounced = false;

    // Beat-synced timing telemetry & R<->L Mirror state
    this.beatPhase = 0;
    this.beatPulse = 0;
    this.mirrorDir = 1;    // 1 = R-> (Normal Left-to-Right), -1 = <-L (Mirrored Right-to-Left)
    this.mirrorMix = 0;    // 0 = Normal Right, 1 = Mirrored Left (smoothly animated!)

    // Practice Mode checkpoints
    this.checkpoints = [];
    this.lastAutoCpX = 0;

    // Visual FX pools
    this.trail = [];
    this.waveTrail = [];
    this.spiderWarps = [];
    this.particles = [];
    this.ripples = [];
    this.cameraX = -3;
    this.cameraY = 0;
    this.activeHint = '';
    this._levelGates = [];
    this._hudTick = 0;
  }

  setSkin(skinIdx) {
    if (!this.isSkinUnlocked(skinIdx)) return false;
    this.skin = skinIdx;
    this.saveData.skin = skinIdx;
    saveProgressData(this.saveData);
    return true;
  }

  getTotalCoins() {
    let total = 0;
    for (const lvl of LEVELS) {
      const stats = this.getLevelStats(lvl.id);
      if (Array.isArray(stats.coins)) {
        for (const c of stats.coins) {
          if (c) total++;
        }
      }
    }
    return total;
  }

  isSkinUnlocked(skinIdx) {
    const info = SKIN_UNLOCKS[skinIdx];
    if (!info) return false;
    return this.getTotalCoins() >= info.coinsRequired;
  }

  setPracticeMode(enabled) {
    this.practiceMode = !!enabled;
  }

  setGhostEnabled(enabled) {
    this.ghostEnabled = !!enabled;
    this.saveData.ghostEnabled = this.ghostEnabled;
    saveProgressData(this.saveData);
    return this.ghostEnabled;
  }

  toggleGhost() {
    return this.setGhostEnabled(!this.ghostEnabled);
  }

  getLevelStats(levelId) {
    const base = this.saveData.levels[levelId] || {};
    return {
      bestNormal: base.bestNormal || 0,
      bestPractice: base.bestPractice || 0,
      completed: !!base.completed,
      clears: typeof base.clears === 'number' ? base.clears : 0,
      coins: Array.isArray(base.coins) ? [!!base.coins[0], !!base.coins[1], !!base.coins[2]] : [false, false, false],
      bestGhost: Array.isArray(base.bestGhost) ? base.bestGhost : [],
    };
  }

  resetEscalatingTier(levelId) {
    const prev = this.getLevelStats(levelId);
    prev.clears = 0;
    this.saveData.levels[levelId] = prev;
    saveProgressData(this.saveData);
  }

  _recordProgress(pct, completed = false, saveGhost = false) {
    const id = this.level.id;
    const prev = this.getLevelStats(id);
    const rounded = Math.min(100, Math.max(0, Math.floor(pct)));
    let changed = false;
    if (this.practiceMode) {
      if (rounded > (prev.bestPractice || 0)) {
        prev.bestPractice = rounded;
        changed = true;
      }
    } else {
      const isNewRecord = rounded > (prev.bestNormal || 0) || (completed && !prev.completed);
      if (rounded > (prev.bestNormal || 0)) {
        prev.bestNormal = rounded;
        changed = true;
      }
      if (completed) {
        prev.bestNormal = 100;
        prev.completed = true;
        prev.clears = (prev.clears || 0) + 1;
        changed = true;
      }
      if (saveGhost && this.currentRunSamples.length >= 4 && (isNewRecord || prev.bestGhost.length === 0)) {
        prev.bestGhost = this.currentRunSamples.slice();
        changed = true;
      }
    }
    if (changed) {
      this.saveData.levels[id] = prev;
      saveProgressData(this.saveData);
    }
  }

  _encodeMode(mode) {
    return mode === 'spider'
      ? 1
      : mode === 'wave'
        ? 2
        : mode === 'ball'
          ? 3
          : mode === 'swing'
            ? 4
            : mode === 'ship'
              ? 5
              : mode === 'ufo'
                ? 6
                : mode === 'serrated_ball'
                  ? 7
                  : 0;
  }

  _decodeMode(code) {
    return code === 1
      ? 'spider'
      : code === 2
        ? 'wave'
        : code === 3
          ? 'ball'
          : code === 4
            ? 'swing'
            : code === 5
              ? 'ship'
              : code === 6
                ? 'ufo'
                : code === 7
                  ? 'serrated_ball'
                  : 'cube';
  }

  getGhostStateAtTime(t) {
    const samples = this.ghostSamples;
    if (!samples || samples.length < 2) return null;
    if (t <= samples[0][0]) {
      const s = samples[0];
      return { x: s[1], y: s[2], mode: this._decodeMode(s[3]), gravityDir: s[4] || 1 };
    }
    const last = samples[samples.length - 1];
    if (t >= last[0]) {
      return null; // ghost already finished/ended its previous best run
    }
    // Binary search for bracketing samples
    let lo = 0;
    let hi = samples.length - 1;
    while (lo + 1 < hi) {
      const mid = (lo + hi) >> 1;
      if (samples[mid][0] <= t) lo = mid;
      else hi = mid;
    }
    const a = samples[lo];
    const b = samples[hi];
    const span = Math.max(0.0001, b[0] - a[0]);
    const frac = Math.min(1, Math.max(0, (t - a[0]) / span));
    return {
      x: a[1] + (b[1] - a[1]) * frac,
      y: a[2] + (b[2] - a[2]) * frac,
      mode: this._decodeMode(a[3]),
      gravityDir: a[4] || 1,
    };
  }

  _resolveLevel(levelIndex) {
    const base = LEVELS[levelIndex];
    if (base && base.isEscalating && typeof base.buildTier === 'function') {
      const stats = this.getLevelStats(base.id);
      const tier = (stats.clears || 0) + 1;
      return base.buildTier(tier);
    }
    return base;
  }

  startLevel(levelIndex, practiceMode = this.practiceMode) {
    this.levelIndex = levelIndex;
    this.level = this._resolveLevel(levelIndex);
    this.practiceMode = practiceMode;
    this.attempt = 1;
    this.checkpoints = [];
    this.lastAutoCpX = 0;

    this._resetToStart(true);
    this.state = 'playing';
    this.audio.startMusic(this.level.trackIndex, 0);
    this._emitHud();
  }

  restartLevel() {
    this.level = this._resolveLevel(this.levelIndex);
    this.attempt = 1;
    this.checkpoints = [];
    this.lastAutoCpX = 0;
    this._resetToStart(true);
    this.state = 'playing';
    this.audio.startMusic(this.level.trackIndex, 0);
    this._emitHud();
  }

  returnToMenu() {
    this.state = 'menu';
    this.audio.stopMusic();
    this._setHint('');
  }

  togglePause() {
    if (this.state === 'playing') {
      this.state = 'paused';
      this.audio.pauseMusic();
      return true;
    } else if (this.state === 'paused') {
      this.state = 'playing';
      const elapsedSec = Math.max(0, this.time);
      this.audio.startMusic(this.level.trackIndex, elapsedSec);
      return false;
    }
    return false;
  }

  // Input handlers
  onJumpDown() {
    if (!this.input.jumpHeld) {
      this.input.jumpJustPressed = true;
      this.player.jumpBuffer = PHYSICS.JUMP_BUFFER;
    }
    this.input.jumpHeld = true;
  }

  onJumpUp() {
    this.input.jumpHeld = false;
    if (!this.player.onGround) {
      this.input.airJumpReleasedSinceGround = true;
    }
  }

  // Practice Mode manual checkpoint placement
  placeCheckpoint(manual = true) {
    if (!this.practiceMode || this.state !== 'playing' || !this.player.alive) return false;
    // Prevent stacking checkpoints too close together
    const last = this.checkpoints[this.checkpoints.length - 1];
    if (last && Math.abs(this.player.x - last.x) < 2.2) return false;

    const cp = {
      x: this.player.x,
      y: this.player.y,
      vy: this.player.gravityDir === 1 ? Math.max(0, this.player.vy) : Math.min(0, this.player.vy),
      onGround: this.player.onGround,
      mode: this.player.mode,
      gravityDir: this.player.gravityDir,
      mirrorDir: this.mirrorDir,
      speedKey: this.player.speedKey,
      speedMult: this.player.speedMult,
      time: this.time,
      paletteKey: this.currentPaletteKey,
      ringCharge: this.player.ringCharge,
      ringsChained: this.player.ringsChained,
      pct: this.getProgress(),
      manual,
    };
    this.checkpoints.push(cp);
    this.lastAutoCpX = this.player.x;
    this._spawnRipple(cp.x + PHYSICS.PLAYER_W * 0.5, cp.y + PHYSICS.PLAYER_H * 0.5, '#39ff14', 1.6);
    if (manual) {
      this.audio.playCheckpoint();
    }
    this._emitHud();
    return true;
  }

  _placeGateCheckpoint(ent) {
    const p = this.player;
    // Prevent duplicating the exact same gate checkpoint
    if (this.checkpoints.some((c) => c.gateId === ent.id)) return false;

    // Guarantee safe respawn height: if a solid platform sits right under/at the gate,
    // snap the checkpoint cleanly onto its top surface so respawning can NEVER slam into a front wall!
    let safeY = p.y;
    let safeVy = p.vy;
    let safeOnGround = p.onGround;
    if (p.gravityDir === 1 && p.mode !== 'wave' && p.mode !== 'swing' && p.mode !== 'ship' && p.mode !== 'ufo') {
      for (const sq of this.level.entities) {
        if (sq.type !== ENTITY.SQUARE || sq.style === 'tunnel') continue;
        if (p.x + PHYSICS.PLAYER_W + 0.9 > sq.x && p.x < sq.x + sq.w - 0.1) {
          const sqTop = sq.y + sq.h;
          if (safeY <= sqTop + 0.35 && sqTop <= 3.5) {
            safeY = sqTop;
            safeVy = 0;
            safeOnGround = true;
          }
        }
      }
    }

    const cp = {
      x: p.x,
      y: safeY,
      vy: safeVy,
      onGround: safeOnGround,
      mode: p.mode,
      gravityDir: p.gravityDir,
      mirrorDir: this.mirrorDir,
      speedKey: p.speedKey,
      speedMult: p.speedMult,
      time: this.time,
      paletteKey: this.currentPaletteKey,
      ringCharge: p.ringCharge,
      ringsChained: p.ringsChained,
      pct: this.getProgress(),
      manual: false,
      isGate: true,
      gateId: ent.id,
    };
    this.checkpoints.push(cp);
    this.lastAutoCpX = Math.max(this.lastAutoCpX, p.x);
    this.audio.playCheckpoint();
    this._spawnRipple(p.x + PHYSICS.PLAYER_W * 0.5, p.y + PHYSICS.PLAYER_H * 0.5, '#39ff14', 2.2);
    this._emitHud();
    return true;
  }

  removeLastCheckpoint() {
    if (!this.practiceMode || this.checkpoints.length === 0) return false;
    this.checkpoints.pop();
    const last = this.checkpoints[this.checkpoints.length - 1];
    this.lastAutoCpX = last ? last.x : 0;
    this._emitHud();
    return true;
  }

  _resetToStart(clearVisuals = false) {
    this.time = 0;
    this.player.x = 0;
    this.player.y = 0;
    this.player.mode = this.level.initialMode || 'cube';
    this.player.gravityDir = 1;
    this.player.speedKey = this.level.initialSpeed || 'normal';
    this.player.speedMult = (SPEED_MODES[this.player.speedKey] || SPEED_MODES.normal).mult;
    this.player.legPhase = 0;
    this.player.waveAngle = 0;
    this.player.vx = this.level.speed * this.player.speedMult;
    this.player.vy = 0;
    this.player.rotation = 0;
    this.player.onGround = true;
    this.player.coyoteTimer = 0;
    this.player.jumpBuffer = 0;
    this.player.ringCharge = 0;
    this.player.ringCombo = 0;
    this.player.ringsChained = 0;
    this.player.scaleX = 1;
    this.player.scaleY = 1;
    this.player.alive = true;

    this.input.jumpJustPressed = false;
    this.input.airJumpReleasedSinceGround = false;

    this.triggeredCircles.clear();
    this.passedCircles.clear();
    this.triggeredGates.clear();
    this.triggeredPads.clear();
    this.triggeredPortals.clear();
    this.collectedCoinIds.clear();
    this.runCoins = [false, false, false];

    // Load Ghost Runner & previous Best % marker for Normal Mode runs
    const stats = this.getLevelStats(this.level.id);
    this.ghostSamples = !this.practiceMode ? stats.bestGhost || [] : [];
    this.prevBestNormal = !this.practiceMode ? stats.bestNormal || 0 : 0;
    this.prevBestX = (this.prevBestNormal / 100) * this.level.length;
    this.newBestAnnounced = false;
    this.currentRunSamples = [[0, 0, 0, this._encodeMode(this.player.mode), 1]];
    this.ghostSampleAccum = 0;

    this.currentPaletteKey = this.level.initialPalette;
    this.prevPalette = PALETTES[this.currentPaletteKey];
    this.targetPalette = PALETTES[this.currentPaletteKey];
    this.paletteMix = 1;
    this.mirrorDir = 1;
    this.mirrorMix = 0;
    this.zoneBanner = { text: this.level.name, timer: 1.8 };

    this.cameraX = this.player.x - 4.2;
    this.cameraY = 0;
    this._levelGates = this.level.entities.filter((e) => e.type === ENTITY.GATE);
    this._hudTick = 0;
    this.trail = [];
    this.waveTrail = [];
    this.spiderWarps = [];
    if (clearVisuals) {
      this.particles = [];
      this.ripples = [];
    }
    this._updateMovingEntities(this.time);
  }

  _respawnAtCheckpoint() {
    if (this.checkpoints.length === 0) {
      this._resetToStart(false);
      this.audio.startMusic(this.level.trackIndex, 0);
      return;
    }

    const cp = this.checkpoints[this.checkpoints.length - 1];
    this.time = cp.time;
    this.player.x = cp.x;
    this.player.y = cp.y;
    this.player.mode = cp.mode || this.level.initialMode || 'cube';
    this.player.gravityDir = cp.gravityDir || 1;
    this.player.speedKey = cp.speedKey || this.level.initialSpeed || 'normal';
    this.player.speedMult = cp.speedMult || 1.0;
    this.player.vx = this.level.speed * this.player.speedMult;
    this.player.vy = cp.vy;
    this.player.rotation = 0;
    this.player.onGround = cp.onGround;
    this.player.coyoteTimer = cp.onGround ? PHYSICS.COYOTE_TIME : 0;
    this.player.jumpBuffer = 0;
    this.player.ringCharge = cp.ringCharge;
    this.player.ringCombo = 0;
    this.player.ringsChained = cp.ringsChained;
    this.player.scaleX = 1;
    this.player.scaleY = 1;
    this.player.alive = true;

    this.input.jumpJustPressed = false;
    this.input.airJumpReleasedSinceGround = false;

    // Trim current ghost recording cleanly back to checkpoint time
    if (this.currentRunSamples && this.currentRunSamples.length > 0) {
      this.currentRunSamples = this.currentRunSamples.filter((s) => s[0] <= cp.time);
    }

    // Clear triggers ahead of checkpoint so rings/gates/pads/portals/coins work again!
    for (const ent of this.level.entities) {
      if (ent.type === ENTITY.GATE) {
        if (ent.x > cp.x + 0.5 && ent.id !== cp.gateId) {
          this.triggeredGates.delete(ent.id);
        }
      } else if (ent.x >= cp.x - 0.3) {
        this.triggeredCircles.delete(ent.id);
        this.passedCircles.delete(ent.id);
        this.triggeredPads.delete(ent.id);
        this.triggeredPortals.delete(ent.id);
        if (ent.type === ENTITY.COIN && this.collectedCoinIds.has(ent.id)) {
          this.collectedCoinIds.delete(ent.id);
          if (typeof ent.coinIndex === 'number') this.runCoins[ent.coinIndex] = false;
        }
      }
    }

    this.currentPaletteKey = cp.paletteKey;
    this.prevPalette = PALETTES[cp.paletteKey];
    this.targetPalette = PALETTES[cp.paletteKey];
    this.paletteMix = 1;
    this.mirrorDir = cp.mirrorDir || 1;
    this.mirrorMix = this.mirrorDir === -1 ? 1 : 0;
    this.trail = [];
    this.waveTrail = [];
    this.spiderWarps = [];
    this.cameraX = this.player.x - 4.2;
    this._updateMovingEntities(this.time);

    const musicOffset = Math.max(0, cp.time);
    this.audio.startMusic(this.level.trackIndex, musicOffset);
    this._spawnRipple(cp.x + 0.44, cp.y + 0.44, '#39ff14', 1.8);
  }

  getProgress() {
    return Math.min(100, Math.max(0, (this.player.x / this.level.length) * 100));
  }

  _setHint(text) {
    if (this.activeHint !== text) {
      this.activeHint = text;
      if (this.callbacks.onHintChange) {
        this.callbacks.onHintChange(text);
      }
    }
  }

  _emitHud() {
    if (this.callbacks.onHudUpdate) {
      const savedStats = this.getLevelStats(this.level.id);
      const gates = this._levelGates.length > 0 ? this._levelGates : this.level.entities.filter((e) => e.type === ENTITY.GATE);
      const gatePcts = gates.map((e) => ({
        pct: Math.min(100, Math.max(0, (e.x / this.level.length) * 100)),
        reached: this.triggeredGates.has(e.id),
      }));
      this.callbacks.onHudUpdate({
        levelName: this.level.hudName || this.level.name,
        practiceMode: this.practiceMode,
        attempt: this.attempt,
        progress: this.getProgress(),
        rings: this.player.ringsChained,
        checkpoints: this.checkpoints,
        gateMarkers: gatePcts,
        mode: this.player.mode,
        speedKey: this.player.speedKey,
        speedMult: this.player.speedMult,
        gravityDir: this.player.gravityDir,
        mirrorDir: this.mirrorDir,
        runCoins: this.runCoins,
        savedCoins: savedStats.coins,
      });
    }
  }

  // Fixed-timestep simulation step
  step(dt) {
    this.audio.updateVisuals(dt);

    // Decay global FX
    this.shake = Math.max(0, this.shake - dt * 2.8);
    this.flash = Math.max(0, this.flash - dt * 2.6);
    if (this.paletteMix < 1) {
      this.paletteMix = Math.min(1, this.paletteMix + dt * 1.6);
    }
    if (this.zoneBanner.timer > 0) {
      this.zoneBanner.timer = Math.max(0, this.zoneBanner.timer - dt);
    }

    // Smooth R <-> L Mirror flip animation (0 = Right, 1 = Mirrored Left)
    const mirrorTarget = this.mirrorDir === -1 ? 1 : 0;
    if (this.mirrorMix !== mirrorTarget) {
      const stepAmt = dt * 2.8;
      if (this.mirrorMix < mirrorTarget) this.mirrorMix = Math.min(mirrorTarget, this.mirrorMix + stepAmt);
      else this.mirrorMix = Math.max(mirrorTarget, this.mirrorMix - stepAmt);
    }

    this._updateParticles(dt);
    this._updateRipples(dt);
    this._updateSpiderWarps(dt);

    if (this.state === 'menu') {
      // Gentle attract-mode scrolling camera in background
      this.time += dt;
      this.cameraX = (this.time * 3.2) % 80;
      this._updateMovingEntities(this.time);
      return;
    }

    if (this.state === 'paused') {
      return;
    }

    if (this.state === 'dead') {
      this.deathTimer -= dt;
      if (this.deathTimer <= 0) {
        this.attempt += 1;
        this.state = 'playing';
        this._respawnAtCheckpoint();
        this._emitHud();
      }
      return;
    }

    if (this.state === 'complete') {
      this.completeTimer += dt;
      // Celebratory floating motion into vortex
      this.player.x += this.level.speed * 0.25 * dt;
      this.player.rotation += 5.5 * dt;
      return;
    }

    // === PLAYING STATE ===
    this.time += dt;
    const beatsNow = (this.time * (this.level.bpm || 128)) / 60;
    this.beatPhase = beatsNow % 1;
    this.beatPulse = Math.pow(1 - this.beatPhase, 2.6);
    this._updateMovingEntities(this.time);

    const p = this.player;
    const prevX = p.x;
    const prevY = p.y;

    // Smooth squash & stretch recovery
    p.scaleX += (1 - p.scaleX) * Math.min(1, dt * 14);
    p.scaleY += (1 - p.scaleY) * Math.min(1, dt * 14);

    // Timers
    if (p.onGround) {
      p.coyoteTimer = PHYSICS.COYOTE_TIME;
      p.ringCombo = 0;
      this.input.airJumpReleasedSinceGround = false;
    } else {
      p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
    }

    if (p.jumpBuffer > 0) {
      p.jumpBuffer = Math.max(0, p.jumpBuffer - dt);
    }

    // Horizontal movement (respects live speed multiplier from speed portals/pads/rings!)
    p.vx = this.level.speed * p.speedMult;
    p.x += p.vx * dt;

    // Mode-specific vertical motion: Wave, Spider, Ball, Swing, Cube
    let warpedThisFrame = false;
    if (p.mode === 'wave') {
      const waveDir = (this.input.jumpHeld ? 1 : -1) * p.gravityDir;
      p.vy = waveDir * p.vx * PHYSICS.WAVE_SLOPE;
      p.y += p.vy * dt;
      p.onGround = false;
    } else if (p.mode === 'spider') {
      const wantsSpiderWarp = this.input.jumpJustPressed || p.jumpBuffer > 0;
      if (wantsSpiderWarp && (p.onGround || p.coyoteTimer > 0)) {
        const crashedInSweep = this._executeSpiderWarp(false);
        warpedThisFrame = true;
        if (crashedInSweep) {
          this.input.jumpJustPressed = false;
          return;
        }
      }
    } else if (p.mode === 'ball') {
      // Ball Mode: when grounded, tapping flips gravity smoothly to roll/arc to the opposite surface!
      const wantsBallFlip = this.input.jumpJustPressed || p.jumpBuffer > 0;
      if (wantsBallFlip && (p.onGround || p.coyoteTimer > 0)) {
        p.gravityDir = -p.gravityDir;
        p.vy = -p.gravityDir * 4.2;
        p.onGround = false;
        p.coyoteTimer = 0;
        p.jumpBuffer = 0;
        p.scaleX = 1.24;
        p.scaleY = 0.78;
        this.audio.playSwingFlip(p.gravityDir === -1);
        const surfY = p.gravityDir === -1 ? p.y : p.y + PHYSICS.PLAYER_H;
        this._spawnDust(p.x + PHYSICS.PLAYER_W * 0.5, surfY, 8, this.targetPalette.playerPrimary, -p.gravityDir);
        this._spawnRipple(p.x + PHYSICS.PLAYER_W * 0.5, p.y + PHYSICS.PLAYER_H * 0.5, this.targetPalette.playerPrimary, 1.45);
      }
    } else if (p.mode === 'swing') {
      // Swing (Swingcopter) Mode: tap ANYTIME in mid-air to flip gravity into smooth curved arcs!
      if (this.input.jumpJustPressed) {
        p.gravityDir = -p.gravityDir;
        p.vy = p.vy * 0.35 + (-p.gravityDir) * PHYSICS.SWING_FLIP_IMPULSE;
        p.onGround = false;
        p.coyoteTimer = 0;
        p.jumpBuffer = 0;
        p.scaleX = 1.18;
        p.scaleY = 0.84;
        const swingColor = p.gravityDir === -1 ? '#00f5d4' : '#ff6b35';
        this.audio.playSwingFlip(p.gravityDir === -1);
        this._spawnRipple(p.x + PHYSICS.PLAYER_W * 0.5, p.y + PHYSICS.PLAYER_H * 0.5, swingColor, 1.6);
        this._spawnBurst(
          p.x + PHYSICS.PLAYER_W * 0.3,
          p.y + (p.gravityDir === -1 ? 0.05 : PHYSICS.PLAYER_H - 0.05),
          6,
          swingColor
        );
      }
    } else if (p.mode === 'serrated_ball') {
      // Serrated Ball Mode: hyper-snappy surface-flip sawblade orb!
      const wantsSerratedFlip = this.input.jumpJustPressed || p.jumpBuffer > 0;
      if (wantsSerratedFlip && (p.onGround || p.coyoteTimer > 0)) {
        p.gravityDir = -p.gravityDir;
        p.vy = -p.gravityDir * PHYSICS.SERRATED_BALL_IMPULSE;
        p.onGround = false;
        p.coyoteTimer = 0;
        p.jumpBuffer = 0;
        p.scaleX = 1.28;
        p.scaleY = 0.75;
        this.audio.playSwingFlip(p.gravityDir === -1);
        const surfY = p.gravityDir === -1 ? p.y : p.y + PHYSICS.PLAYER_H;
        this._spawnDust(p.x + PHYSICS.PLAYER_W * 0.5, surfY, 10, '#ff1e56', -p.gravityDir);
        this._spawnRipple(p.x + PHYSICS.PLAYER_W * 0.5, p.y + PHYSICS.PLAYER_H * 0.5, '#ffde59', 1.55);
      }
    } else if (p.mode === 'ufo') {
      // UFO Mode: Flappy-style mid-air hops on every tap (including buffered taps)!
      const wantsUfoHop = this.input.jumpJustPressed || p.jumpBuffer > 0;
      if (wantsUfoHop) {
        p.vy = PHYSICS.UFO_JUMP_VEL * p.gravityDir;
        p.onGround = false;
        p.coyoteTimer = 0;
        p.jumpBuffer = 0;
        p.scaleX = 1.22;
        p.scaleY = 0.82;
        this.audio.playJump();
        this._spawnRipple(p.x + PHYSICS.PLAYER_W * 0.5, p.y + PHYSICS.PLAYER_H * 0.35, '#ff9e00', 1.45);
        this._spawnDust(p.x + PHYSICS.PLAYER_W * 0.5, p.y + 0.1, 6, '#00f5ff', -p.gravityDir);
      }
      if (p.gravityDir === 1) {
        p.vy = Math.max(-PHYSICS.UFO_MAX_VEL, p.vy - PHYSICS.UFO_GRAVITY * dt);
      } else {
        p.vy = Math.min(PHYSICS.UFO_MAX_VEL, p.vy + PHYSICS.UFO_GRAVITY * dt);
      }
      p.y += p.vy * dt;
    } else if (p.mode === 'ship') {
      // Ship Mode: hold to thrust upward, release to glide downward smoothly
      const accel = this.input.jumpHeld ? PHYSICS.SHIP_THRUST : -PHYSICS.SHIP_GRAVITY;
      p.vy += accel * p.gravityDir * dt;
      p.vy = Math.max(-PHYSICS.SHIP_MAX_VEL, Math.min(PHYSICS.SHIP_MAX_VEL, p.vy));
      p.y += p.vy * dt;
    } else {
      // Cube mode supports holding jump for crisp rhythmic auto-hops OR buffered press (normal & inverted gravity!)
      const wantsGroundJump = p.jumpBuffer > 0 || this.input.jumpHeld;
      if (wantsGroundJump && (p.onGround || p.coyoteTimer > 0)) {
        this._executeJump(PHYSICS.JUMP_VEL * p.gravityDir, false);
      }
    }

    // Gravity & vertical integration (Cube, Spider, Ball, Serrated Ball, Swing; Wave, Ship & UFO integrate directly!)
    if (!warpedThisFrame && p.mode !== 'wave' && p.mode !== 'ship' && p.mode !== 'ufo') {
      const grav =
        p.mode === 'swing'
          ? PHYSICS.SWING_GRAVITY
          : p.mode === 'serrated_ball'
            ? PHYSICS.SERRATED_BALL_GRAVITY
            : p.mode === 'ball'
              ? PHYSICS.BALL_GRAVITY
              : PHYSICS.GRAVITY;
      const maxVel = p.mode === 'swing' ? PHYSICS.SWING_MAX_VEL : -PHYSICS.MAX_FALL_VEL;
      if (p.gravityDir === 1) {
        p.vy = Math.max(-maxVel, p.vy - grav * dt);
      } else {
        p.vy = Math.min(maxVel, p.vy + grav * dt);
      }
      p.y += p.vy * dt;
    }

    // Check circles (jump-through rings & speed rings) BEFORE hazard collision so crisp ring timing wins!
    if (p.mode !== 'wave' && this._handleCirclesAndMidAirLeap()) {
      this.input.jumpJustPressed = false;
      return;
    }

    // Floor (y = 0) & Ceiling boundary collision
    let landedThisFrame = false;
    if (p.mode === 'wave' || p.mode === 'swing' || p.mode === 'ship' || p.mode === 'ufo') {
      const ceilY = this._getActiveCeilingY(p.x);
      const ph = PHYSICS.PLAYER_H;
      if (p.y <= 0) {
        p.y = 0;
        if (p.vy < 0) p.vy = 0;
        p.onGround = true;
      } else if (p.y + ph >= ceilY) {
        p.y = ceilY - ph;
        if (p.vy > 0) p.vy = 0;
        p.onGround = true;
      } else {
        p.onGround = false;
      }
    } else if (p.gravityDir === 1) {
      if (p.y <= 0) {
        if (!p.onGround && p.vy < -4) {
          landedThisFrame = true;
        }
        p.y = 0;
        p.vy = 0;
        p.onGround = true;
        p.ringCharge = 0;
      } else if (!warpedThisFrame) {
        p.onGround = false;
      }
    } else {
      const ceilY = this._getActiveCeilingY(p.x);
      if (p.y + PHYSICS.PLAYER_H >= ceilY) {
        if (!p.onGround && p.vy > 4) {
          landedThisFrame = true;
        }
        p.y = ceilY - PHYSICS.PLAYER_H;
        p.vy = 0;
        p.onGround = true;
        p.ringCharge = 0;
      } else if (!warpedThisFrame) {
        p.onGround = false;
      }
    }

    // Solid Squares & Moving Squares collision
    if (!warpedThisFrame && this._handleSolidSquares(prevX, prevY)) {
      // Crashed into front wall of square
      this.input.jumpJustPressed = false;
      return;
    }

    if (landedThisFrame) {
      p.scaleX = 1.2;
      p.scaleY = 0.82;
      const dustY = p.gravityDir === 1 ? p.y : p.y + PHYSICS.PLAYER_H;
      this._spawnDust(p.x + PHYSICS.PLAYER_W * 0.4, dustY, 5, this.targetPalette.playerPrimary, p.gravityDir);
    }

    // Bounce pads, Speed pads, Speed/Mode/Gravity Portals, Coins & Color-Shift Gates
    this._handlePadsAndGates();

    // Pointed shapes & Beat-Synced Pillar collision (lethal!)
    if (this._handlePointedHazards()) {
      this.input.jumpJustPressed = false;
      return;
    }

    // Rotation, Spider legs, Ball spin, Swing tilt & Wave dart angle / zigzag trail
    if (p.mode === 'wave') {
      const targetAngle = Math.atan2(p.vy, p.vx);
      p.waveAngle += (targetAngle - p.waveAngle) * Math.min(1, dt * 28);
      p.rotation = 0;
      const wx = p.x + PHYSICS.PLAYER_W * 0.5;
      const wy = p.y + PHYSICS.PLAYER_H * 0.5;
      this.waveTrail.push({ x: wx, y: wy, speedKey: p.speedKey, grav: p.gravityDir });
      if (this.waveTrail.length > 68) {
        this.waveTrail.shift();
      }
    } else if (p.mode === 'ball') {
      // Continuous rolling spin synchronized with speed & gravity surface
      p.rotation += p.vx * 1.45 * p.gravityDir * dt;
      if (p.onGround && Math.random() < 0.36) {
        const sparkY = p.gravityDir === 1 ? p.y + 0.05 : p.y + PHYSICS.PLAYER_H - 0.05;
        this.particles.push({
          x: p.x + 0.14,
          y: sparkY,
          vx: -2.4 - Math.random() * 2.2,
          vy: (0.7 + Math.random() * 1.8) * p.gravityDir,
          size: 0.065 + Math.random() * 0.065,
          life: 0.22 + Math.random() * 0.14,
          maxLife: 0.36,
          color: this.targetPalette.playerPrimary,
          shape: 'square',
          rot: Math.random() * Math.PI,
          vrot: (Math.random() - 0.5) * 10,
        });
      }
    } else if (p.mode === 'swing') {
      // Smooth aerodynamic tilt + dual plasma jet exhaust sparks
      const targetAngle = Math.atan2(p.vy, p.vx) * 0.55;
      p.waveAngle += (targetAngle - p.waveAngle) * Math.min(1, dt * 16);
      p.rotation += 2.2 * dt;
      if (Math.random() < 0.45) {
        const jetY = p.gravityDir === -1 ? p.y + 0.08 : p.y + PHYSICS.PLAYER_H - 0.08;
        this.particles.push({
          x: p.x + 0.15,
          y: jetY,
          vx: -3.2 - Math.random() * 2.4,
          vy: p.gravityDir * (1.5 + Math.random() * 2.0),
          size: 0.075 + Math.random() * 0.07,
          life: 0.2 + Math.random() * 0.14,
          maxLife: 0.34,
          color: p.gravityDir === -1 ? '#00f5d4' : '#ff6b35',
          shape: 'square',
          rot: Math.random() * Math.PI,
          vrot: (Math.random() - 0.5) * 12,
        });
      }
    } else if (p.mode === 'serrated_ball') {
      // High-RPM razor sawblade spin + blazing crimson/gold sparks!
      p.rotation += p.vx * 2.4 * p.gravityDir * dt;
      if (Math.random() < (p.onGround ? 0.65 : 0.3)) {
        const sparkY = p.gravityDir === 1 ? p.y + 0.06 : p.y + PHYSICS.PLAYER_H - 0.06;
        this.particles.push({
          x: p.x + 0.14,
          y: sparkY,
          vx: -3.2 - Math.random() * 2.8,
          vy: (0.8 + Math.random() * 2.4) * p.gravityDir,
          size: 0.075 + Math.random() * 0.07,
          life: 0.2 + Math.random() * 0.14,
          maxLife: 0.34,
          color: Math.random() < 0.55 ? '#ff1e56' : '#ffde59',
          shape: 'triangle',
          rot: Math.random() * Math.PI,
          vrot: (Math.random() - 0.5) * 16,
        });
      }
    } else if (p.mode === 'ufo') {
      // Smooth slight aerodynamic hover tilt + neon saucer glow sparks
      const targetAngle = Math.max(-0.45, Math.min(0.45, Math.atan2(p.vy, p.vx) * 0.45));
      p.waveAngle += (targetAngle - p.waveAngle) * Math.min(1, dt * 16);
      p.rotation = 0;
      if (Math.random() < 0.38) {
        this.particles.push({
          x: p.x + PHYSICS.PLAYER_W * 0.3,
          y: p.y + 0.12,
          vx: -2.4 - Math.random() * 2.0,
          vy: -0.8 * p.gravityDir + (Math.random() - 0.5) * 1.2,
          size: 0.065 + Math.random() * 0.06,
          life: 0.18 + Math.random() * 0.14,
          maxLife: 0.32,
          color: Math.random() < 0.5 ? '#ff9e00' : '#00f5ff',
          shape: 'square',
          rot: Math.random() * Math.PI,
          vrot: (Math.random() - 0.5) * 10,
        });
      }
    } else if (p.mode === 'ship') {
      // Smooth aerodynamic pitch + thruster exhaust sparks
      const targetAngle = Math.max(-0.68, Math.min(0.68, Math.atan2(p.vy, p.vx) * 0.72));
      p.waveAngle += (targetAngle - p.waveAngle) * Math.min(1, dt * 18);
      p.rotation = 0;
      const thrusting = this.input.jumpHeld;
      if (Math.random() < (thrusting ? 0.7 : 0.25)) {
        const speedColor = SPEED_MODES[p.speedKey] ? SPEED_MODES[p.speedKey].color : '#ffbe0b';
        this.particles.push({
          x: p.x + 0.08,
          y: p.y + PHYSICS.PLAYER_H * 0.45 + (Math.random() - 0.5) * 0.16,
          vx: -3.4 - Math.random() * 2.6,
          vy: (thrusting ? -1.4 : 0.3) * p.gravityDir + (Math.random() - 0.5) * 1.4,
          size: thrusting ? 0.08 + Math.random() * 0.075 : 0.055 + Math.random() * 0.05,
          life: 0.18 + Math.random() * 0.14,
          maxLife: 0.32,
          color: thrusting ? (Math.random() < 0.5 ? '#ffbe0b' : speedColor) : this.targetPalette.playerPrimary,
          shape: 'square',
          rot: Math.random() * Math.PI,
          vrot: (Math.random() - 0.5) * 12,
        });
      }
    } else if (p.mode === 'spider') {
      p.rotation += (0 - p.rotation) * Math.min(1, dt * 24);
      if (p.onGround) {
        p.legPhase += dt * p.vx * 3.1;
        if (Math.random() < 0.34) {
          const sparkY = p.gravityDir === 1 ? p.y + 0.05 : p.y + PHYSICS.PLAYER_H - 0.05;
          this.particles.push({
            x: p.x + 0.1,
            y: sparkY,
            vx: -2.4 - Math.random() * 2.4,
            vy: (0.6 + Math.random() * 1.9) * p.gravityDir,
            size: 0.065 + Math.random() * 0.065,
            life: 0.22 + Math.random() * 0.14,
            maxLife: 0.36,
            color: this.targetPalette.playerSecondary,
            shape: 'square',
            rot: Math.random() * Math.PI,
            vrot: (Math.random() - 0.5) * 10,
          });
        }
      } else {
        p.legPhase += dt * 10;
      }
    } else if (p.onGround) {
      const snapAngle = Math.round(p.rotation / (Math.PI / 2)) * (Math.PI / 2);
      p.rotation += (snapAngle - p.rotation) * Math.min(1, dt * 26);
      if (Math.random() < 0.38) {
        const sparkY = p.gravityDir === 1 ? p.y + 0.05 : p.y + PHYSICS.PLAYER_H - 0.05;
        this.particles.push({
          x: p.x + 0.08,
          y: sparkY,
          vx: -2.2 - Math.random() * 2.2,
          vy: (0.6 + Math.random() * 2.1) * p.gravityDir,
          size: 0.07 + Math.random() * 0.07,
          life: 0.24 + Math.random() * 0.14,
          maxLife: 0.38,
          color: this.targetPalette.playerPrimary,
          shape: 'square',
          rot: Math.random() * Math.PI,
          vrot: (Math.random() - 0.5) * 10,
        });
      }
    } else {
      // ~320 deg/s spin (flips direction smoothly under inverted gravity!)
      p.rotation += 5.65 * p.gravityDir * dt;
    }

    // Standard ribbon trail record (pause adding during wave mode since wave uses razor zigzag trail!)
    if (p.mode !== 'wave') {
      this.trail.push({
        x: p.x + PHYSICS.PLAYER_W * 0.5,
        y: p.y + PHYSICS.PLAYER_H * 0.5,
        charge: p.ringCharge > 0,
        speedKey: p.speedKey,
        spider: p.mode === 'spider',
      });
      if (this.trail.length > 40) {
        this.trail.shift();
      }
    }

    // Ghost Runner sample recording & mid-run NEW BEST celebration (Normal Mode)
    if (!this.practiceMode) {
      this.ghostSampleAccum += dt;
      if (this.ghostSampleAccum >= 0.12) {
        this.ghostSampleAccum = 0;
        const mCode = this._encodeMode(p.mode);
        this.currentRunSamples.push([
          Number(this.time.toFixed(2)),
          Number(p.x.toFixed(2)),
          Number(p.y.toFixed(2)),
          mCode,
          p.gravityDir,
        ]);
      }
      if (!this.newBestAnnounced && this.prevBestNormal >= 5 && this.prevBestNormal < 100 && p.x > this.prevBestX) {
        this.newBestAnnounced = true;
        this.audio.playNewBest();
        this.zoneBanner = { text: '★ NEW BEST! ★', timer: 1.5 };
        this.flash = 0.22;
        this.flashColor = '#39ff14';
        this._spawnBurst(p.x + PHYSICS.PLAYER_W * 0.5, p.y + PHYSICS.PLAYER_H * 0.5, 18, '#39ff14');
      }
    }

    // Smooth camera tracking
    this.cameraX = p.x - 4.2;
    const targetCamY = Math.max(0, p.y - 2.6) * 0.48;
    this.cameraY += (targetCamY - this.cameraY) * Math.min(1, dt * 6.5);

    // Practice Mode auto-checkpoints on safe grounded segments
    if (
      this.practiceMode &&
      p.onGround &&
      p.x - this.lastAutoCpX >= PHYSICS.PRACTICE_AUTO_CP_DIST &&
      p.x < this.level.length - 8 &&
      this._isSafeForAutoCheckpoint(p.x, p.y)
    ) {
      this.placeCheckpoint(false);
    }

    // Contextual hints
    let hintText = '';
    for (const h of this.level.hints) {
      if (p.x >= h.xStart && p.x <= h.xEnd) {
        hintText = h.text;
        break;
      }
    }
    this._setHint(hintText);

    // Progress tracking & Finish Portal check
    const pct = this.getProgress();
    if (p.x >= this.level.length) {
      this._triggerLevelComplete();
    } else {
      this._recordProgress(pct, false);
      if (++this._hudTick >= 4) {
        this._hudTick = 0;
        this._emitHud();
      }
    }

    this.input.jumpJustPressed = false;
  }

  _updateMovingEntities(t) {
    const beats = (t * (this.level.bpm || 128)) / 60;
    for (const ent of this.level.entities) {
      if (ent.type === ENTITY.MOVING_SQUARE) {
        ent.prevX = ent.x;
        ent.prevY = ent.y;
        const osc = ent.beatSync
          ? Math.sin((beats * Math.PI) / (ent.beatsPerCycle || 2) + (ent.phase || 0))
          : Math.sin(t * ent.freq + ent.phase);
        ent.x = ent.baseX + osc * ent.ampX;
        ent.y = ent.baseY + osc * ent.ampY;
      } else if (ent.type === ENTITY.STAR && ent.ampY) {
        const osc = ent.beatSync
          ? Math.sin((beats * Math.PI) / (ent.beatsPerCycle || 2) + (ent.phase || 0))
          : Math.sin(t * ent.freq + ent.phase);
        ent.y = ent.baseY + osc * ent.ampY;
      } else if (ent.type === ENTITY.BEAT_PILLAR) {
        const osc = Math.sin((beats * Math.PI) / (ent.beatsPerCycle || 2) + (ent.phase || 0));
        ent.y = ent.baseY + osc * ent.ampY;
      }
    }
  }

  _executeJump(vel, isRing = false) {
    const p = this.player;
    p.vy = vel;
    p.onGround = false;
    p.coyoteTimer = 0;
    p.jumpBuffer = 0;
    p.scaleX = 0.8;
    p.scaleY = 1.24;

    if (isRing) {
      p.ringCombo += 1;
      p.ringsChained += 1;
      p.ringCharge = 0;
      this.audio.playRingJump(p.ringCombo);
      this.flash = 0.2;
      this.flashColor = this.targetPalette.circleColor;
      this._spawnBurst(
        p.x + PHYSICS.PLAYER_W * 0.5,
        p.y + PHYSICS.PLAYER_H * 0.5,
        14,
        this.targetPalette.circleColor
      );
      this._spawnRipple(
        p.x + PHYSICS.PLAYER_W * 0.5,
        p.y + PHYSICS.PLAYER_H * 0.5,
        this.targetPalette.circleColor,
        2.1
      );
    } else {
      this.audio.playJump();
      this._spawnDust(p.x + PHYSICS.PLAYER_W * 0.5, p.y, 7, this.targetPalette.playerPrimary);
    }
  }

  _getActiveCeilingY(px) {
    for (const tun of this.level.tunnels) {
      if (px + PHYSICS.PLAYER_W >= tun.xStart - 0.4 && px <= tun.xEnd + 0.4) {
        return tun.ceilingY;
      }
    }
    return PHYSICS.SPIDER_DEFAULT_CEILING;
  }

  _executeSpiderWarp(isRing = false, speedKey = null) {
    const p = this.player;
    const pw = PHYSICS.PLAYER_W;
    const ph = PHYSICS.PLAYER_H;
    const oldY = p.y;
    const newGravDir = -p.gravityDir;
    const spanLeft = p.x + 0.08;
    const spanRight = p.x + pw - 0.08;

    let destY = oldY;
    if (newGravDir === -1) {
      // Warping STRAIGHT UP to nearest underside of a solid square or corridor ceiling
      let destTopY = this._getActiveCeilingY(p.x);
      for (const ent of this.level.entities) {
        if (ent.type !== ENTITY.SQUARE && ent.type !== ENTITY.MOVING_SQUARE) continue;
        if (ent.x + ent.w <= spanLeft || ent.x >= spanRight) continue;
        if (ent.y >= oldY + ph - 0.12 && ent.y < destTopY) {
          destTopY = ent.y;
        }
      }
      destY = Math.max(oldY, destTopY - ph);
    } else {
      // Warping STRAIGHT DOWN to nearest top of a solid square or base floor (y = 0)
      let destFloorY = 0;
      for (const ent of this.level.entities) {
        if (ent.type !== ENTITY.SQUARE && ent.type !== ENTITY.MOVING_SQUARE) continue;
        if (ent.x + ent.w <= spanLeft || ent.x >= spanRight) continue;
        const entTop = ent.y + ent.h;
        if (entTop <= oldY + 0.12 && entTop > destFloorY) {
          destFloorY = entTop;
        }
      }
      destY = Math.min(oldY, destFloorY);
    }

    const cx = p.x + pw * 0.5;
    const yFrom = oldY + ph * 0.5;
    const yTo = destY + ph * 0.5;
    const warpColor = speedKey && SPEED_MODES[speedKey]
      ? SPEED_MODES[speedKey].color
      : isRing
        ? this.targetPalette.circleColor
        : this.targetPalette.playerPrimary;

    // 1. Add dramatic vertical teleport beam trail (stays pinned at warp X as you run!)
    this.spiderWarps.push({
      x: cx,
      yFrom,
      yTo,
      dir: newGravDir === -1 ? 1 : -1, // +1 = up, -1 = down
      color: warpColor,
      accent: this.targetPalette.playerSecondary,
      life: 0.44,
      maxLife: 0.44,
    });

    // 2. Also record crisp vertical teleport vertices in the continuous ribbon trail
    this.trail.push({ x: cx, y: yFrom, charge: isRing, speedKey: p.speedKey, spider: true, warpStart: true });
    this.trail.push({ x: cx, y: yTo, charge: isRing, speedKey: p.speedKey, spider: true, warpEnd: true });
    while (this.trail.length > 40) {
      this.trail.shift();
    }

    // 3. Move spider & flip gravity
    p.y = destY;
    p.vy = 0;
    p.gravityDir = newGravDir;
    p.onGround = true;
    p.coyoteTimer = 0;
    p.jumpBuffer = 0;
    p.rotation = 0;
    p.scaleX = 1.34;
    p.scaleY = 0.68;

    if (isRing) {
      p.ringCombo += 1;
      p.ringsChained += 1;
      p.ringCharge = 0;
      this.audio.playRingJump(p.ringCombo);
    }
    if (speedKey) {
      this._applySpeedChange(speedKey, true);
    }
    this.audio.playSpiderWarp(newGravDir === -1);

    // 4. Departure & arrival visual impact bursts + vertical sparks
    this._spawnRipple(cx, yFrom, warpColor, 1.35);
    this._spawnRipple(cx, yTo, '#ffffff', 1.85);
    const arriveSurfaceY = newGravDir === -1 ? destY + ph : destY;
    this._spawnDust(cx, arriveSurfaceY, 8, warpColor, newGravDir);

    // Subtle trail sparks along the vertical teleport beam
    const steps = Math.max(3, Math.min(9, Math.round(Math.abs(yTo - yFrom) * 2)));
    for (let i = 1; i < steps; i++) {
      const frac = i / steps;
      this.particles.push({
        x: cx + (Math.random() - 0.5) * 0.22,
        y: yFrom + (yTo - yFrom) * frac,
        vx: -1.8 - Math.random() * 2.5,
        vy: (Math.random() - 0.5) * 2.2,
        size: 0.08 + Math.random() * 0.08,
        life: 0.26 + Math.random() * 0.16,
        maxLife: 0.42,
        color: i % 2 === 0 ? warpColor : '#ffffff',
        shape: 'square',
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 12,
      });
    }

    // 5. Check if the spider warped straight through a mid-air floating hazard (diamond/star)
    return this._checkSpiderSweepHazard(oldY, destY);
  }

  _checkSpiderSweepHazard(oldY, destY) {
    const p = this.player;
    const minY = Math.min(oldY, destY) + 0.25;
    const maxY = Math.max(oldY, destY) + PHYSICS.PLAYER_H - 0.25;
    const pcx = p.x + PHYSICS.PLAYER_W * 0.5;
    if (maxY <= minY) return false;

    for (const ent of this.level.entities) {
      if (ent.type !== ENTITY.DIAMOND && ent.type !== ENTITY.STAR) continue;
      if (Math.abs(ent.x - pcx) > 1.2) continue;
      const rad = ent.type === ENTITY.STAR ? ent.radius * 0.72 : ent.w * 0.4;
      if (Math.abs(ent.x - pcx) < rad + 0.28 && ent.y > minY && ent.y < maxY) {
        this._triggerDeath('spider-sweep');
        return true;
      }
    }
    return false;
  }

  _applySpeedChange(speedKey, showBanner = true) {
    const mode = SPEED_MODES[speedKey];
    if (!mode) return;
    const p = this.player;
    const changed = p.speedKey !== speedKey;
    p.speedKey = speedKey;
    p.speedMult = mode.mult;
    p.vx = this.level.speed * p.speedMult;

    if (changed || showBanner) {
      this.audio.playSpeedChange(speedKey);
      this.flash = Math.max(this.flash, 0.18);
      this.flashColor = mode.color;
      this._spawnRipple(p.x + PHYSICS.PLAYER_W * 0.5, p.y + PHYSICS.PLAYER_H * 0.5, mode.color, 2.5);
      if (showBanner) {
        this.zoneBanner = { text: mode.label, timer: 1.15 };
      }
      this._emitHud();
    }
  }

  _handleCirclesAndMidAirLeap() {
    const p = this.player;
    const pcx = p.x + PHYSICS.PLAYER_W * 0.5;
    const pcy = p.y + PHYSICS.PLAYER_H * 0.5;

    let overlappingCircle = null;
    for (const ent of this.level.entities) {
      if (ent.type !== ENTITY.CIRCLE) continue;
      if (Math.abs(ent.x - pcx) > 2.2) continue;
      const dx = pcx - ent.x;
      const dy = pcy - ent.y;
      const dist = Math.hypot(dx, dy);
      // Generous trigger radius so jumping through a circle feels super crisp and rewarding
      if (dist <= ent.radius + 0.58) {
        if (!this.passedCircles.has(ent.id)) {
          this.passedCircles.add(ent.id);
          // Passing through a circle ALWAYS grants a mid-air jump charge + cool shimmer!
          p.ringCharge = 1;
          const ringColor = ent.speedKey && SPEED_MODES[ent.speedKey]
            ? SPEED_MODES[ent.speedKey].color
            : this.targetPalette.circleColor;
          this._spawnRipple(ent.x, ent.y, ringColor, 1.5);
          if (!this.triggeredCircles.has(ent.id)) {
            this.audio.playRingPass();
          }
        }
        if (!this.triggeredCircles.has(ent.id)) {
          overlappingCircle = ent;
        }
      }
    }

    // Trigger mid-air jump inside circle OR anytime while carrying a refreshed ringCharge!
    const wantsRingJump =
      this.input.jumpJustPressed ||
      p.jumpBuffer > 0 ||
      (overlappingCircle && this.input.jumpHeld && this.input.airJumpReleasedSinceGround);

    if (overlappingCircle && p.mode === 'ship' && overlappingCircle.speedKey) {
      // Speed circles in Ship mode trigger seamlessly on flight overlap!
      this.triggeredCircles.add(overlappingCircle.id);
      this._applySpeedChange(overlappingCircle.speedKey, true);
      p.ringCombo += 1;
      p.ringsChained += 1;
      p.ringCharge = 0;
      if (wantsRingJump) {
        p.vy = Math.max(-PHYSICS.SHIP_MAX_VEL, Math.min(PHYSICS.SHIP_MAX_VEL, p.vy * 0.5 + 4.5 * p.gravityDir));
      }
      const ringColor = SPEED_MODES[overlappingCircle.speedKey]
        ? SPEED_MODES[overlappingCircle.speedKey].color
        : this.targetPalette.circleColor;
      this.audio.playRingJump(p.ringCombo);
      this._spawnBurst(overlappingCircle.x, overlappingCircle.y, 14, ringColor);
      this._spawnRipple(overlappingCircle.x, overlappingCircle.y, '#ffffff', 2.4);
      return false;
    }

    if (overlappingCircle && wantsRingJump) {
      this.triggeredCircles.add(overlappingCircle.id);
      if (p.mode === 'spider') {
        const crashed = this._executeSpiderWarp(true, overlappingCircle.speedKey || null);
        this._spawnRipple(overlappingCircle.x, overlappingCircle.y, '#ffffff', 2.4);
        return crashed;
      }
      if (overlappingCircle.speedKey) {
        this._applySpeedChange(overlappingCircle.speedKey, true);
      }
      if (p.mode === 'ufo') {
        p.ringCombo += 1;
        p.ringsChained += 1;
        p.ringCharge = 0;
        p.vy = PHYSICS.UFO_JUMP_VEL * p.gravityDir;
        this.audio.playRingJump(p.ringCombo);
        this._spawnBurst(overlappingCircle.x, overlappingCircle.y, 14, '#ff9e00');
        this._spawnRipple(overlappingCircle.x, overlappingCircle.y, '#ffffff', 2.4);
        return false;
      }
      if (p.mode === 'serrated_ball') {
        p.gravityDir = -p.gravityDir;
        p.ringCombo += 1;
        p.ringsChained += 1;
        p.ringCharge = 0;
        p.vy = -p.gravityDir * 11.5;
        p.onGround = false;
        this.audio.playRingJump(p.ringCombo);
        this._spawnBurst(overlappingCircle.x, overlappingCircle.y, 16, '#ff1e56');
        this._spawnRipple(overlappingCircle.x, overlappingCircle.y, '#ffde59', 2.4);
        return false;
      }
      if (p.mode === 'ship') {
        p.ringCombo += 1;
        p.ringsChained += 1;
        p.ringCharge = 0;
        p.vy = PHYSICS.SHIP_RING_VEL * p.gravityDir;
        this.audio.playRingJump(p.ringCombo);
        this._spawnBurst(overlappingCircle.x, overlappingCircle.y, 14, this.targetPalette.circleColor);
        this._spawnRipple(overlappingCircle.x, overlappingCircle.y, '#ffffff', 2.4);
        return false;
      }
      if (p.mode === 'swing') {
        // Swing already flipped gravity on jumpJustPressed; add crisp ring boost & chain counter!
        p.ringCombo += 1;
        p.ringsChained += 1;
        p.ringCharge = 0;
        p.vy = -p.gravityDir * 6.5;
        this.audio.playRingJump(p.ringCombo);
        this._spawnBurst(overlappingCircle.x, overlappingCircle.y, 14, this.targetPalette.circleColor);
        this._spawnRipple(overlappingCircle.x, overlappingCircle.y, '#ffffff', 2.4);
        return false;
      }
      if (p.mode === 'ball') {
        // Mid-air Ball ring flips gravity crisply and boosts toward the new surface!
        p.gravityDir = -p.gravityDir;
        p.ringCombo += 1;
        p.ringsChained += 1;
        p.ringCharge = 0;
        p.vy = -p.gravityDir * 9.0;
        p.onGround = false;
        this.audio.playRingJump(p.ringCombo);
        this._spawnBurst(overlappingCircle.x, overlappingCircle.y, 14, this.targetPalette.circleColor);
        this._spawnRipple(overlappingCircle.x, overlappingCircle.y, '#ffffff', 2.4);
        return false;
      }
      this._executeJump((overlappingCircle.jumpVel || PHYSICS.RING_JUMP_VEL) * p.gravityDir, true);
      this._spawnRipple(overlappingCircle.x, overlappingCircle.y, '#ffffff', 2.4);
    } else if (!p.onGround && p.ringCharge > 0 && this.input.jumpJustPressed) {
      // Player jumped through a circle and tapped jump just after exiting it — honor their refreshed jump!
      if (p.mode === 'spider') {
        return this._executeSpiderWarp(true, null);
      }
      if (p.mode === 'ship' || p.mode === 'ufo') {
        p.ringCharge = 0;
        return false;
      }
      if (p.mode === 'serrated_ball') {
        p.gravityDir = -p.gravityDir;
        p.vy = -p.gravityDir * 11.5;
        p.ringCharge = 0;
        return false;
      }
      if (p.mode === 'swing') {
        p.ringCharge = 0;
        return false;
      }
      if (p.mode === 'ball') {
        p.gravityDir = -p.gravityDir;
        p.vy = -p.gravityDir * 9.0;
        p.ringCharge = 0;
        return false;
      }
      this._executeJump(PHYSICS.RING_JUMP_VEL * p.gravityDir, true);
    }
    return false;
  }

  _handleSolidSquares(prevX, prevY) {
    const p = this.player;
    const pw = PHYSICS.PLAYER_W;
    const ph = PHYSICS.PLAYER_H;

    for (const ent of this.level.entities) {
      if (ent.type !== ENTITY.SQUARE && ent.type !== ENTITY.MOVING_SQUARE) continue;
      // Broad-phase X culling
      if (ent.x + ent.w < p.x - 0.5 || ent.x > p.x + pw + 0.5) continue;

      const overlapX = p.x + pw > ent.x && p.x < ent.x + ent.w;
      const overlapY = p.y + ph > ent.y && p.y < ent.y + ent.h;
      if (!overlapX || !overlapY) continue;

      const entTop = ent.y + ent.h;
      const prevEntBot = ent.prevY !== undefined ? ent.prevY : ent.y;
      const prevEntTop = prevEntBot + ent.h;

      if (p.gravityDir === 1) {
        // 1. Safe Landing on top of square (with forgiving corner step-up!)
        const wasAbove = prevY >= prevEntTop - PHYSICS.STEP_SNAP;
        if (p.vy <= 1.2 && wasAbove) {
          if (!p.onGround && p.vy < -4) {
            p.scaleX = 1.18;
            p.scaleY = 0.84;
            this._spawnDust(p.x + pw * 0.4, entTop, 5, this.targetPalette.squareStroke, 1);
          }
          p.y = entTop;
          p.vy = 0;
          p.onGround = true;
          p.ringCharge = 0;
          continue;
        }

        // 2. Safe Head-Bonk on underside of ceiling / tunnel squares!
        const wasBelow = prevY + ph <= prevEntBot + 0.3;
        if (p.vy > 0 && wasBelow) {
          p.y = ent.y - ph;
          p.vy = 0;
          this._spawnDust(p.x + pw * 0.5, ent.y, 4, this.targetPalette.squareStroke, -1);
          continue;
        }

        // 3. Running straight into the solid front vertical face of a square
        const hitFront = prevX + pw <= ent.x + 0.25;
        if (hitFront) {
          if (entTop - p.y <= PHYSICS.STEP_SNAP) {
            p.y = entTop;
            p.vy = 0;
            p.onGround = true;
            p.ringCharge = 0;
            continue;
          }
          this._triggerDeath('square-wall');
          return true;
        }
      } else {
        // INVERTED GRAVITY (Spider clinging to ceilings & undersides of floating blocks!)
        // 1. Safe Landing/clinging on UNDERSIDE of square
        const wasBelow = prevY + ph <= prevEntBot + PHYSICS.STEP_SNAP;
        if (p.vy >= -1.2 && wasBelow) {
          if (!p.onGround && p.vy > 4) {
            p.scaleX = 1.18;
            p.scaleY = 0.84;
            this._spawnDust(p.x + pw * 0.4, ent.y, 5, this.targetPalette.squareStroke, -1);
          }
          p.y = ent.y - ph;
          p.vy = 0;
          p.onGround = true;
          p.ringCharge = 0;
          continue;
        }

        // 2. Safe Head-Bonk on top of square below
        const wasAbove = prevY >= prevEntTop - 0.3;
        if (p.vy < 0 && wasAbove) {
          p.y = entTop;
          p.vy = 0;
          this._spawnDust(p.x + pw * 0.5, entTop, 4, this.targetPalette.squareStroke, 1);
          continue;
        }

        // 3. Front vertical face crash (with forgiving underside snap)
        const hitFront = prevX + pw <= ent.x + 0.25;
        if (hitFront) {
          if ((p.y + ph) - ent.y <= PHYSICS.STEP_SNAP) {
            p.y = ent.y - ph;
            p.vy = 0;
            p.onGround = true;
            p.ringCharge = 0;
            continue;
          }
          this._triggerDeath('square-wall');
          return true;
        }
      }
    }

    return false;
  }

  _handlePadsAndGates() {
    const p = this.player;
    const pw = PHYSICS.PLAYER_W;
    const ph = PHYSICS.PLAYER_H;

    for (const ent of this.level.entities) {
      if (ent.type === ENTITY.BOUNCE_PAD) {
        if (this.triggeredPads.has(ent.id)) continue;
        if (p.x + pw > ent.x && p.x < ent.x + ent.w && p.y <= ent.y + ent.h + 0.25 && p.y + ph > ent.y) {
          this.triggeredPads.add(ent.id);
          const padVel = p.mode === 'ship'
            ? PHYSICS.SHIP_MAX_VEL * 0.9
            : p.mode === 'ufo'
              ? PHYSICS.UFO_MAX_VEL * 0.85
              : PHYSICS.PAD_JUMP_VEL;
          p.vy = padVel * p.gravityDir;
          p.onGround = false;
          p.coyoteTimer = 0;
          p.jumpBuffer = 0;
          p.scaleX = 0.72;
          p.scaleY = 1.32;
          this.audio.playBouncePad();
          this._spawnBurst(ent.x + ent.w * 0.5, ent.y + 0.2, 14, '#00f5ff');
          this._spawnRipple(ent.x + ent.w * 0.5, ent.y + 0.2, '#00f5ff', 1.9);
        }
      } else if (ent.type === ENTITY.SPEED_PAD) {
        // Speed-change launch pad you jump off to trigger chain jumps!
        if (this.triggeredPads.has(ent.id)) continue;
        if (
          p.x + pw > ent.x - 0.1 &&
          p.x < ent.x + ent.w + 0.1 &&
          p.y <= ent.y + ent.h + 0.45 &&
          p.y + ph > ent.y - 0.15
        ) {
          this.triggeredPads.add(ent.id);
          const mode = SPEED_MODES[ent.speedKey] || SPEED_MODES.fast;
          this._applySpeedChange(ent.speedKey, true);
          const launchVel = p.mode === 'ship'
            ? PHYSICS.SHIP_MAX_VEL * 0.9
            : p.mode === 'ufo'
              ? PHYSICS.UFO_MAX_VEL * 0.85
              : ent.jumpVel || PHYSICS.SPEED_PAD_JUMP_VEL;
          p.vy = launchVel * p.gravityDir;
          p.onGround = false;
          p.coyoteTimer = 0;
          p.jumpBuffer = 0;
          p.scaleX = 0.74;
          p.scaleY = 1.3;
          this.audio.playBouncePad();
          this._spawnBurst(ent.x + ent.w * 0.5, ent.y + 0.25, 16, mode.color);
          this._spawnRipple(ent.x + ent.w * 0.5, ent.y + 0.25, mode.color, 2.2);
        }
      } else if (ent.type === ENTITY.SPEED_PORTAL) {
        if (this.triggeredPortals.has(ent.id)) continue;
        if (p.x + pw > ent.x && p.x < ent.x + ent.w) {
          this.triggeredPortals.add(ent.id);
          this._applySpeedChange(ent.speedKey, true);
        }
      } else if (ent.type === ENTITY.MODE_PORTAL) {
        if (this.triggeredPortals.has(ent.id)) continue;
        if (p.x + pw > ent.x && p.x < ent.x + ent.w) {
          this.triggeredPortals.add(ent.id);
          const nextMode = ent.mode || 'spider';
          p.mode = nextMode;
          p.rotation = 0;
          if (nextMode === 'cube') {
            p.gravityDir = 1;
          } else if (nextMode === 'wave') {
            p.waveAngle = 0;
            this.waveTrail = [{ x: p.x + pw * 0.5, y: p.y + ph * 0.5, speedKey: p.speedKey, grav: p.gravityDir }];
          } else if (nextMode === 'swing') {
            p.waveAngle = 0;
            p.vy *= 0.35;
          } else if (nextMode === 'ship' || nextMode === 'ufo') {
            p.waveAngle = 0;
            p.vy *= 0.35;
          }
          const portalColor =
            nextMode === 'spider'
              ? '#c77dff'
              : nextMode === 'wave'
                ? '#39ff14'
                : nextMode === 'ball'
                  ? '#ff2a85'
                  : nextMode === 'serrated_ball'
                    ? '#ff1e56'
                    : nextMode === 'swing'
                      ? '#00f5d4'
                      : nextMode === 'ship'
                        ? '#ffbe0b'
                        : nextMode === 'ufo'
                          ? '#ff9e00'
                          : '#00f5ff';
          const defaultLabel =
            nextMode === 'spider'
              ? 'SPIDER MODE'
              : nextMode === 'wave'
                ? 'WAVE MODE'
                : nextMode === 'ball'
                  ? 'BALL MODE'
                  : nextMode === 'serrated_ball'
                    ? 'SERRATED BALL'
                    : nextMode === 'swing'
                      ? 'SWING MODE'
                      : nextMode === 'ship'
                        ? 'SHIP MODE'
                        : nextMode === 'ufo'
                          ? 'UFO MODE'
                          : 'CUBE MODE';
          this.zoneBanner = { text: ent.label || defaultLabel, timer: 1.5 };
          this.flash = 0.28;
          this.flashColor = portalColor;
          this.audio.playModePortal(nextMode);
          this._spawnBurst(p.x + pw * 0.5, p.y + ph * 0.5, 20, portalColor);
          this._spawnRipple(p.x + pw * 0.5, p.y + ph * 0.5, portalColor, 3.2);
          this._emitHud();
        }
      } else if (ent.type === ENTITY.MIRROR_PORTAL) {
        if (this.triggeredPortals.has(ent.id)) continue;
        if (p.x + pw > ent.x && p.x < ent.x + ent.w) {
          this.triggeredPortals.add(ent.id);
          const nextMirror = ent.mirrorDir === -1 ? -1 : 1;
          this.mirrorDir = nextMirror;
          const mirrorColor = nextMirror === -1 ? '#ff6b35' : '#00f5ff';
          this.zoneBanner = {
            text: ent.label || (nextMirror === -1 ? '◀ MIRROR LEFT' : 'R ▶ NORMAL RIGHT'),
            timer: 1.45,
          };
          this.flash = 0.26;
          this.flashColor = mirrorColor;
          this.audio.playMirrorPortal(nextMirror === -1);
          this._spawnBurst(p.x + pw * 0.5, p.y + ph * 0.5, 18, mirrorColor);
          this._spawnRipple(p.x + pw * 0.5, p.y + ph * 0.5, mirrorColor, 3.1);
          this._emitHud();
        }
      } else if (ent.type === ENTITY.GRAVITY_PORTAL) {
        if (this.triggeredPortals.has(ent.id)) continue;
        if (p.x + pw > ent.x && p.x < ent.x + ent.w) {
          this.triggeredPortals.add(ent.id);
          const nextGrav = ent.gravityDir === -1 ? -1 : 1;
          if (p.gravityDir !== nextGrav) {
            p.gravityDir = nextGrav;
            p.onGround = false;
            p.vy *= 0.3;
          }
          const gravColor = nextGrav === -1 ? '#ffb703' : '#00f5ff';
          this.zoneBanner = {
            text: ent.label || (nextGrav === -1 ? 'GRAVITY FLIP' : 'NORMAL GRAVITY'),
            timer: 1.35,
          };
          this.flash = 0.24;
          this.flashColor = gravColor;
          this.audio.playGravityFlip(nextGrav === -1);
          this._spawnBurst(p.x + pw * 0.5, p.y + ph * 0.5, 16, gravColor);
          this._spawnRipple(p.x + pw * 0.5, p.y + ph * 0.5, gravColor, 2.8);
          this._emitHud();
        }
      } else if (ent.type === ENTITY.COIN) {
        if (this.collectedCoinIds.has(ent.id)) continue;
        const pcx = p.x + pw * 0.5;
        const pcy = p.y + ph * 0.5;
        const dist = Math.hypot(pcx - ent.x, pcy - ent.y);
        if (dist <= (ent.radius || 0.62) + 0.58) {
          this.collectedCoinIds.add(ent.id);
          const cIdx = ent.coinIndex || 0;
          this.runCoins[cIdx] = true;
          if (!this.practiceMode) {
            const stats = this.getLevelStats(this.level.id);
            stats.coins[cIdx] = true;
            this.saveData.levels[this.level.id] = stats;
            saveProgressData(this.saveData);
          }
          this.audio.playCoin(cIdx);
          this.flash = 0.22;
          this.flashColor = '#ffde59';
          this.zoneBanner = {
            text: `★ PRISM COIN ${cIdx + 1}/3 ${this.practiceMode ? '(PRACTICE)' : 'COLLECTED!'}`,
            timer: 1.4,
          };
          this._spawnBurst(ent.x, ent.y, 22, '#ffde59');
          this._spawnBurst(ent.x, ent.y, 12, '#00f5ff');
          this._spawnRipple(ent.x, ent.y, '#ffde59', 2.8);
          this._emitHud();
        }
      } else if (ent.type === ENTITY.GATE) {
        if (this.triggeredGates.has(ent.id)) continue;
        if (p.x + pw > ent.x && p.x < ent.x + ent.w) {
          this.triggeredGates.add(ent.id);
          if (PALETTES[ent.paletteKey]) {
            this.prevPalette = this.getCurrentPalette();
            this.targetPalette = PALETTES[ent.paletteKey];
            this.currentPaletteKey = ent.paletteKey;
            this.paletteMix = 0;
          }
          // Every color-change gate acts as a Checkpoint in BOTH Normal Mode and Practice Mode!
          this._placeGateCheckpoint(ent);
          this.zoneBanner = {
            text: ent.label ? `◆ CHECKPOINT • ${ent.label}` : '◆ CHECKPOINT',
            timer: 1.8,
          };
          this.flash = 0.24;
          this.flashColor = this.targetPalette.grid;
          this.audio.playGate();
          this._spawnRipple(p.x + pw * 0.5, p.y + ph * 0.5, this.targetPalette.grid, 3.0);
          this._emitHud();
        }
      }
    }
  }

  _handlePointedHazards() {
    const p = this.player;
    // Slight inset on player hitbox (even sleeker in Wave dart mode!)
    const insetX = p.mode === 'wave' ? 0.18 : p.mode === 'ship' ? 0.13 : p.mode === 'ufo' ? 0.12 : 0.1;
    const insetY = p.mode === 'wave' ? 0.18 : p.mode === 'ship' ? 0.12 : p.mode === 'ufo' ? 0.12 : 0.08;
    const px1 = p.x + insetX;
    const py1 = p.y + insetY;
    const px2 = p.x + PHYSICS.PLAYER_W - insetX;
    const py2 = p.y + PHYSICS.PLAYER_H - insetY;
    const pcx = (px1 + px2) * 0.5;
    const pcy = (py1 + py2) * 0.5;

    for (const ent of this.level.entities) {
      if (
        ent.type !== ENTITY.SPIKE &&
        ent.type !== ENTITY.SPIKE_SMALL &&
        ent.type !== ENTITY.SPIKE_DOWN &&
        ent.type !== ENTITY.DIAMOND &&
        ent.type !== ENTITY.STAR &&
        ent.type !== ENTITY.BEAT_PILLAR
      ) {
        continue;
      }

      if (Math.abs(ent.x - p.x) > 2.6) continue;

      if (ent.type === ENTITY.SPIKE || ent.type === ENTITY.SPIKE_SMALL) {
        // Inset hitbox centered on the lethal triangular point
        const hx1 = ent.x + ent.w * 0.24;
        const hx2 = ent.x + ent.w * 0.76;
        const hy1 = ent.y + 0.04;
        const hy2 = ent.y + ent.h * 0.78;
        if (px2 > hx1 && px1 < hx2 && py2 > hy1 && py1 < hy2) {
          this._triggerDeath('spike');
          return true;
        }
      } else if (ent.type === ENTITY.SPIKE_DOWN) {
        const hx1 = ent.x + ent.w * 0.24;
        const hx2 = ent.x + ent.w * 0.76;
        const hy1 = ent.y + ent.h * 0.22;
        const hy2 = ent.y + ent.h - 0.04;
        if (px2 > hx1 && px1 < hx2 && py2 > hy1 && py1 < hy2) {
          this._triggerDeath('spike-down');
          return true;
        }
      } else if (ent.type === ENTITY.DIAMOND) {
        // Manhattan distance check matches rotated diamond points!
        const r = ent.w * 0.42;
        const dx = Math.abs(pcx - ent.x);
        const dy = Math.abs(pcy - ent.y);
        if (dx + dy < r + 0.34) {
          this._triggerDeath('diamond');
          return true;
        }
      } else if (ent.type === ENTITY.STAR) {
        const dist = Math.hypot(pcx - ent.x, pcy - ent.y);
        if (dist < ent.radius * 0.78 + (p.mode === 'wave' ? 0.24 : p.mode === 'ship' ? 0.28 : 0.32)) {
          this._triggerDeath('star');
          return true;
        }
      } else if (ent.type === ENTITY.BEAT_PILLAR) {
        const hx1 = ent.x + 0.14;
        const hx2 = ent.x + ent.w - 0.14;
        const hy1 = ent.y + 0.12;
        const hy2 = ent.y + ent.h - 0.12;
        if (px2 > hx1 && px1 < hx2 && py2 > hy1 && py1 < hy2) {
          this._triggerDeath('beat-pillar');
          return true;
        }
      }
    }

    return false;
  }

  _isSafeForAutoCheckpoint(px, py) {
    // Don't drop an auto-checkpoint right on top of a hazard or immediately in front of a spike
    for (const ent of this.level.entities) {
      if (
        ent.type === ENTITY.SPIKE ||
        ent.type === ENTITY.SPIKE_SMALL ||
        ent.type === ENTITY.SPIKE_DOWN ||
        ent.type === ENTITY.DIAMOND ||
        ent.type === ENTITY.STAR
      ) {
        if (ent.x > px - 1.2 && ent.x < px + 3.2 && Math.abs(ent.y - py) < 2.2) {
          return false;
        }
      }
    }
    return true;
  }

  _triggerDeath() {
    const p = this.player;
    p.alive = false;
    this.state = 'dead';
    this.deathTimer = PHYSICS.DEATH_PAUSE;
    this.shake = 0.65;
    this.flash = 0.42;
    this.flashColor = this.targetPalette.hazardStroke;
    this.audio.playCrash();
    this.audio.stopMusic();

    this._recordProgress(this.getProgress(), false, true);

    // Dramatic geometric shard explosion
    const cx = p.x + PHYSICS.PLAYER_W * 0.5;
    const cy = p.y + PHYSICS.PLAYER_H * 0.5;
    this._spawnBurst(cx, cy, 28, this.targetPalette.playerPrimary);
    this._spawnBurst(cx, cy, 16, this.targetPalette.hazardStroke);
    this._spawnRipple(cx, cy, this.targetPalette.hazardStroke, 2.8);
  }

  _triggerLevelComplete() {
    this.state = 'complete';
    this.completeTimer = 0;
    this.flash = 0.5;
    this.flashColor = '#39ff14';
    this.audio.stopMusic();
    this.audio.playVictory();
    this._setHint('');

    const completedTier = this.level.tier || 1;
    this._recordProgress(100, true, true);
    const updatedStats = this.getLevelStats(this.level.id);
    const nextTier = (updatedStats.clears || 0) + 1;

    const cx = this.player.x + 0.5;
    const cy = this.player.y + 0.5;
    this._spawnBurst(cx, cy, 36, '#39ff14');
    this._spawnBurst(cx, cy, 28, '#00f5ff');
    this._spawnRipple(cx, cy, '#39ff14', 4.5);

    this._emitHud();
    if (this.callbacks.onLevelComplete) {
      this.callbacks.onLevelComplete({
        level: this.level,
        attempts: this.attempt,
        ringsChained: this.player.ringsChained,
        practiceMode: this.practiceMode,
        coins: this.runCoins.slice(),
        totalCoins: this.getTotalCoins(),
        completedTier,
        nextTier,
      });
    }
  }

  // --- Particle & Ripple helpers ---

  _spawnDust(x, y, count, color, gravDir = 1) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x,
        y: y + 0.05 * gravDir,
        vx: (Math.random() - 0.65) * 4.5,
        vy: (1.0 + Math.random() * 3.8) * gravDir,
        size: 0.08 + Math.random() * 0.09,
        life: 0.25 + Math.random() * 0.2,
        maxLife: 0.45,
        color,
        shape: 'square',
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 12,
      });
    }
  }

  _spawnBurst(x, y, count, color) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 2.5 + Math.random() * 11.5;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd + 1.5,
        size: 0.1 + Math.random() * 0.18,
        life: 0.35 + Math.random() * 0.38,
        maxLife: 0.73,
        color,
        shape: i % 3 === 0 ? 'triangle' : 'square',
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 16,
      });
    }
  }

  _spawnRipple(x, y, color, maxRadius = 2.0) {
    this.ripples.push({
      x,
      y,
      radius: 0.25,
      maxRadius,
      life: 0.42,
      maxLife: 0.42,
      color,
    });
  }

  _updateParticles(dt) {
    if (this.particles.length > 120) {
      this.particles.splice(0, this.particles.length - 120);
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      pt.vy -= 18 * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.rot += pt.vrot * dt;
    }
  }

  _updateRipples(dt) {
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const rp = this.ripples[i];
      rp.life -= dt;
      if (rp.life <= 0) {
        this.ripples.splice(i, 1);
        continue;
      }
      const progress = 1 - rp.life / rp.maxLife;
      rp.radius = 0.25 + (rp.maxRadius - 0.25) * (1 - Math.pow(1 - progress, 2));
    }
  }

  _updateSpiderWarps(dt) {
    for (let i = this.spiderWarps.length - 1; i >= 0; i--) {
      const w = this.spiderWarps[i];
      w.life -= dt;
      if (w.life <= 0) {
        this.spiderWarps.splice(i, 1);
      }
    }
  }

  // Smooth hex color blending for seamless palette shifts through gates
  getCurrentPalette() {
    if (this.paletteMix >= 1) return this.targetPalette;
    const t = this.paletteMix;
    const a = this.prevPalette;
    const b = this.targetPalette;
    const lerp = (c1, c2) => {
      if (!c1.startsWith('#') || !c2.startsWith('#')) return c2;
      const r1 = parseInt(c1.slice(1, 3), 16);
      const g1 = parseInt(c1.slice(3, 5), 16);
      const b1 = parseInt(c1.slice(5, 7), 16);
      const r2 = parseInt(c2.slice(1, 3), 16);
      const g2 = parseInt(c2.slice(3, 5), 16);
      const b2 = parseInt(c2.slice(5, 7), 16);
      const r = Math.round(r1 + (r2 - r1) * t);
      const g = Math.round(g1 + (g2 - g1) * t);
      const bl = Math.round(b1 + (b2 - b1) * t);
      return `rgb(${r},${g},${bl})`;
    };
    return {
      skyTop: lerp(a.skyTop, b.skyTop),
      skyMid: lerp(a.skyMid, b.skyMid),
      skyBottom: lerp(a.skyBottom, b.skyBottom),
      sunTop: lerp(a.sunTop, b.sunTop),
      sunBottom: lerp(a.sunBottom, b.sunBottom),
      grid: lerp(a.grid, b.grid),
      ground: lerp(a.ground, b.ground),
      groundLine: lerp(a.groundLine, b.groundLine),
      squareFill: lerp(a.squareFill, b.squareFill),
      squareStroke: lerp(a.squareStroke, b.squareStroke),
      hazardFill: lerp(a.hazardFill, b.hazardFill),
      hazardStroke: lerp(a.hazardStroke, b.hazardStroke),
      circleColor: lerp(a.circleColor, b.circleColor),
      playerPrimary: lerp(a.playerPrimary, b.playerPrimary),
      playerSecondary: lerp(a.playerSecondary, b.playerSecondary),
      tunnelTint: b.tunnelTint,
    };
  }
}
