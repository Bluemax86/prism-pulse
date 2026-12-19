import { ENTITY, PHYSICS, SPEED_MODES, TILE } from './constants.js?v=3';

export class SynthRenderer {
  constructor(canvas, engine, audio) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.engine = engine;
    this.audio = audio;

    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.tilePx = TILE;
    this.groundScreenY = 0;

    // Static twinkling starfield
    this.stars = Array.from({ length: 75 }, () => ({
      x: Math.random(),
      y: Math.random() * 0.56,
      r: 0.7 + Math.random() * 1.6,
      phase: Math.random() * Math.PI * 2,
    }));

    // Precompute exact 4D Hypercube (Tesseract): 16 vertices (±1,±1,±1,±1) and 32 edges
    this.tesseractVerts = [];
    for (let i = 0; i < 16; i++) {
      this.tesseractVerts.push([
        i & 1 ? 1 : -1,
        i & 2 ? 1 : -1,
        i & 4 ? 1 : -1,
        i & 8 ? 1 : -1,
      ]);
    }
    this.tesseractEdges = [];
    for (let a = 0; a < 16; a++) {
      for (let b = a + 1; b < 16; b++) {
        const diff = a ^ b;
        // Connect vertices differing in exactly 1 of the 4 dimensions
        if (diff && (diff & (diff - 1)) === 0) {
          this.tesseractEdges.push([a, b, (a & 8) !== (b & 8)]);
        }
      }
    }

    this.resize();
  }

  resize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;

    // Adaptive tile size so mobile, laptop, and ultrawide all see the exact same fair lookahead!
    const idealTile = Math.min(this.width / 22, this.height / 11.5);
    this.tilePx = Math.max(34, Math.min(62, idealTile));
    this.groundScreenY = Math.floor(this.height * 0.74);
  }

  worldToScreenX(wx) {
    return (wx - this.engine.cameraX) * this.tilePx;
  }

  worldToScreenY(wy) {
    return this.groundScreenY - (wy - this.engine.cameraY) * this.tilePx;
  }

  render() {
    const ctx = this.ctx;
    const eng = this.engine;
    const pal = eng.getCurrentPalette();
    const beat = eng.state === 'playing' ? Math.max(this.audio.getBeatPulse(), eng.beatPulse || 0) : this.audio.getBeatPulse();
    const t = performance.now() * 0.001;

    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    const theme = eng.state !== 'menu' && eng.level ? eng.level.backgroundTheme : null;
    const isCrazyHalf =
      eng.state === 'playing' && theme === 'hybrid' && typeof eng.getProgress === 'function' && eng.getProgress() >= 50;

    // Beat-synced subtle camera micro-zoom pulse during gameplay (disabled for calm starter background)
    if (eng.state === 'playing' && theme !== 'calm' && beat > 0.02) {
      const zoom = 1 + beat * (isCrazyHalf ? 0.018 : 0.011);
      ctx.translate(this.width * 0.5, this.height * 0.5);
      ctx.scale(zoom, zoom);
      ctx.translate(-this.width * 0.5, -this.height * 0.5);
    }

    // Screen shake offset
    if (eng.shake > 0.001) {
      const mag = eng.shake * 14;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    // 1 & 2. Per-Level Custom Background Theme
    if (theme === 'calm') {
      this._drawCalmBackground(ctx, pal);
    } else if (theme === 'hybrid') {
      this._drawHybridBackground(ctx, pal, beat, t, isCrazyHalf);
    } else if (theme === 'subway') {
      this._drawSubwayBackground(ctx, pal, beat, t);
    } else if (theme === 'tesseract') {
      this._drawTesseractBackground(ctx, pal, beat, t);
    } else if (theme === 'arachnid') {
      this._drawArachnidBackground(ctx, pal, beat, t);
    } else if (theme === 'mirrors') {
      this._drawMirrorsBackground(ctx, pal, beat, t);
    } else {
      // Classic Synthwave Sky & Retro Sun (Level 1 + Menu)
      this._drawSkyAndSun(ctx, pal, beat, t);
      this._drawBackgroundLayers(ctx, pal, beat, t);
    }

    // Smooth R <-> L Mirror World Transform (0 = Left-to-Right, 1 = Mirrored Right-to-Left!)
    const m = eng.state !== 'menu' ? eng.mirrorMix || 0 : 0;
    const smoothM = m * m * (3 - 2 * m);
    let flipX = 1 - 2 * smoothM;
    if (Math.abs(flipX) < 0.04) flipX = flipX >= 0 ? 0.04 : -0.04;
    this._currentFlipX = flipX;

    ctx.save();
    if (flipX !== 1) {
      ctx.translate(this.width * 0.5, 0);
      ctx.scale(flipX, 1);
      ctx.translate(-this.width * 0.5, 0);
    }

    // 3. Tunnel Ambient Backdrop (behind entities)
    this._drawTunnelBackdrops(ctx, pal, beat, t);

    // 4. Perspective 3D Neon Grid Floor
    this._drawNeonFloor(ctx, pal, theme === 'calm' ? 0 : beat);

    // 5. Checkpoint Crystals (Active in both Normal Mode gate checkpoints & Practice Mode!)
    if (eng.checkpoints.length > 0) {
      this._drawCheckpoints(ctx, t);
    }

    // 6. World Geometric Entities
    this._drawEntities(ctx, pal, beat, t);

    // 6b. Ghost / Best-Run Replay Line & Previous Best Milestone Flag (when Ghost Guide is enabled)
    if (eng.state === 'playing' && !eng.practiceMode && eng.ghostEnabled) {
      this._drawGhostRunner(ctx, t);
    }

    // 7. Player Ribbon Trail, Wave Zigzag Trail, Vertical Spider Warp Trails & Avatar
    if (eng.state !== 'menu') {
      this._drawTrail(ctx, pal);
      this._drawWaveTrail(ctx, pal);
      this._drawSpiderWarps(ctx, t);
      if (eng.player.alive) {
        this._drawPlayer(ctx, pal, beat, t);
      }
    }

    // 8. Expanding Shockwave Ripples & Particles
    this._drawRipples(ctx);
    this._drawParticles(ctx);

    // 8b. High-Speed Motion Lines when boosted (2x Fast / 3x Hyper)
    if (eng.state === 'playing' && eng.player.speedMult >= 1.2) {
      this._drawSpeedLines(ctx, t);
    }

    ctx.restore();
    this._currentFlipX = 1;

    // 9. Zone Title Banner (when entering a level or crossing a color-shift gate)
    if (eng.state === 'playing' && eng.zoneBanner.timer > 0) {
      this._drawZoneBanner(ctx, pal);
    }

    // 10. Impact / Ring Flash Overlay
    if (eng.flash > 0.01) {
      ctx.fillStyle = eng.flashColor;
      ctx.globalAlpha = eng.flash * (theme === 'calm' ? 0.12 : 0.32);
      ctx.fillRect(0, 0, this.width, this.height);
      ctx.globalAlpha = 1;
    }

    // 10b. Crazy 50%-100% Beat-Synced Neon Strobe Wash (Hybrid Overload second half)
    if (isCrazyHalf) {
      const strobeColors = ['#ff007f', '#00f5ff', '#ccff00', '#ff5500', '#d946ef', '#ffbe0b'];
      const beatIdx = Math.floor(t * 5.33) % strobeColors.length;
      const strobePulse = Math.max(beat, Math.pow(0.5 + 0.5 * Math.sin(t * 22), 3) * 0.55);
      const speedBoost = Math.min(1, Math.max(0.35, (eng.player.speedMult - 0.9) * 0.55));
      ctx.fillStyle = strobeColors[beatIdx];
      ctx.globalAlpha = Math.min(0.17, strobePulse * 0.14 * speedBoost);
      ctx.fillRect(0, 0, this.width, this.height);
      ctx.globalAlpha = 1;
    }

    // Subtle synthwave vignette
    const vig = ctx.createRadialGradient(
      this.width * 0.5,
      this.height * 0.5,
      this.width * 0.28,
      this.width * 0.5,
      this.height * 0.5,
      this.width * 0.78
    );
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(4,2,14,0.42)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, this.width, this.height);

    ctx.restore();
  }

  _drawHybridBackground(ctx, pal, beat, t, isCrazyHalf = false) {
    // Hybrid background blending Sky/EQ (Neon Horizon), Tunnel Arches (Subway),
    // 4D Tesseract (Hypercore), Corner Webs (Arachnid), and Prism Beams (Mirrors)!
    const grad = ctx.createLinearGradient(0, 0, 0, this.groundScreenY);
    grad.addColorStop(0, pal.skyTop);
    grad.addColorStop(0.55, pal.skyMid);
    grad.addColorStop(1, pal.skyBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.groundScreenY + 2);

    const w = this.width;
    const h = this.groundScreenY;
    const cam = this.engine.cameraX;
    const energy = isCrazyHalf ? 1.65 : 1.0;

    ctx.save();
    // 1. Scrolling Subway-style Neon Tunnel Rib Arches
    const archSpacing = Math.max(150, this.tilePx * 3.8);
    const archOffset = ((cam * this.tilePx * 0.55) % archSpacing + archSpacing) % archSpacing;
    ctx.strokeStyle = isCrazyHalf ? '#00f5ff' : pal.grid;
    ctx.lineWidth = isCrazyHalf ? 2.4 : 1.6;
    for (let ax = -archOffset; ax < w + archSpacing; ax += archSpacing) {
      ctx.globalAlpha = (0.12 + beat * 0.12) * (isCrazyHalf ? 1.35 : 1);
      ctx.beginPath();
      ctx.moveTo(ax, h);
      ctx.lineTo(ax + 26, h * 0.14);
      ctx.lineTo(ax + archSpacing * 0.5, h * 0.06);
      ctx.stroke();
    }

    // 2. Diagonal Mirror Prism Sweeping Light Beams
    const beamColors = [pal.grid, pal.hazardStroke, '#00f5d4', '#ffbe0b'];
    for (let i = 0; i < 4; i++) {
      const bx = ((i * w * 0.28 + t * (isCrazyHalf ? 155 : 42)) % (w + 260)) - 130;
      const bw = 42 + (i % 2) * 28;
      ctx.globalAlpha = (0.06 + beat * 0.08) * energy;
      ctx.fillStyle = beamColors[i % beamColors.length];
      ctx.beginPath();
      ctx.moveTo(bx, 0);
      ctx.lineTo(bx + bw, 0);
      ctx.lineTo(bx - h * 0.35 + bw, h);
      ctx.lineTo(bx - h * 0.35, h);
      ctx.closePath();
      ctx.fill();
    }

    // 3. Corner Arachnid Neon Spiderweb Anchors (batched into 1 stroke call!)
    ctx.strokeStyle = pal.playerSecondary;
    ctx.lineWidth = 1.2;
    ctx.globalAlpha = 0.14 + beat * 0.08;
    ctx.beginPath();
    for (const side of [0, 1]) {
      const ox = side === 0 ? 0 : w;
      const dir = side === 0 ? 1 : -1;
      for (let r = 1; r <= 4; r++) {
        const rad = r * 44;
        const startA = side === 0 ? 0 : Math.PI * 0.5;
        const endA = side === 0 ? Math.PI * 0.5 : Math.PI;
        ctx.moveTo(ox + Math.cos(startA) * rad, Math.sin(startA) * rad);
        ctx.arc(ox, 0, rad, startA, endA);
      }
      for (let a = 0; a < 4; a++) {
        const ang = (a / 3) * (Math.PI * 0.45) + 0.04;
        ctx.moveTo(ox, 0);
        ctx.lineTo(ox + dir * Math.cos(ang) * 185, Math.sin(ang) * 185);
      }
    }
    ctx.stroke();

    // 4. Center Rotating 4D Neon Tesseract (batched fake-bloom, ZERO GPU shadowBlur!)
    const tcx = w * 0.5;
    const tcy = h * 0.44;
    const rotSpd = isCrazyHalf ? 1.85 : 0.72;
    const a1 = t * rotSpd;
    const a2 = t * rotSpd * 0.73;
    const c1 = Math.cos(a1), s1 = Math.sin(a1);
    const c2 = Math.cos(a2), s2 = Math.sin(a2);
    const baseScale = Math.min(w, h) * (0.22 + beat * (isCrazyHalf ? 0.05 : 0.02));
    const projected = this.tesseractVerts.map(([x, y, z, w4]) => {
      const xw = x * c1 - w4 * s1;
      const ww = x * s1 + w4 * c1;
      const yz = y * c2 - z * s2;
      const zz = y * s2 + z * c2;
      const d4 = 1 / (2.7 - ww * 0.65);
      const d3 = 1 / (3.1 - zz * d4 * 0.7);
      return [tcx + xw * d4 * d3 * baseScale * 4.2, tcy + yz * d4 * d3 * baseScale * 4.2];
    });
    ctx.shadowBlur = 0;
    ctx.lineCap = 'round';
    for (const isWPass of [false, true]) {
      ctx.beginPath();
      for (const [ia, ib, isW] of this.tesseractEdges) {
        if (isW !== isWPass) continue;
        const pa = projected[ia];
        const pb = projected[ib];
        ctx.moveTo(pa[0], pa[1]);
        ctx.lineTo(pb[0], pb[1]);
      }
      ctx.strokeStyle = isWPass ? pal.hazardStroke : pal.grid;
      // Fast fake-bloom outer glow stroke (zero GPU shadowBlur!)
      ctx.lineWidth = (isCrazyHalf ? 7.0 : 5.0) + beat * 3.0;
      ctx.globalAlpha = (isWPass ? 0.16 : 0.11) + beat * (isCrazyHalf ? 0.14 : 0.06);
      ctx.stroke();
      // Crisp bright wireframe stroke
      ctx.lineWidth = isCrazyHalf ? 2.1 : 1.5;
      ctx.globalAlpha = (isWPass ? 0.55 : 0.38) + beat * (isCrazyHalf ? 0.3 : 0.14);
      ctx.stroke();
    }

    // 5. Audio-Reactive Horizon Equalizer Bars
    const spectrum = this.audio.getSpectrum();
    const barCount = spectrum.length;
    const barW = w / barCount;
    ctx.globalAlpha = (0.2 + beat * 0.14) * (isCrazyHalf ? 1.35 : 1);
    for (let i = 0; i < barCount; i++) {
      const lvl = spectrum[i] || 0.08;
      const bh = (16 + lvl * this.tilePx * (isCrazyHalf ? 2.9 : 2.1)) * (0.85 + 0.15 * Math.sin(t * 3 + i));
      ctx.fillStyle = i % 2 === 0 ? pal.grid : pal.hazardStroke;
      ctx.fillRect(i * barW + 4, h - bh, barW - 8, bh);
    }
    ctx.restore();
  }

  _drawCalmBackground(ctx, pal) {
    // Minimal, non-distracting static twilight sky with soft horizon mist & sparse steady stars
    const grad = ctx.createLinearGradient(0, 0, 0, this.groundScreenY);
    grad.addColorStop(0, pal.skyTop);
    grad.addColorStop(0.62, pal.skyMid);
    grad.addColorStop(1, pal.skyBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.groundScreenY + 2);

    ctx.save();
    ctx.fillStyle = '#d8f3ff';
    ctx.globalAlpha = 0.18;
    for (let i = 0; i < this.stars.length; i += 3) {
      const s = this.stars[i];
      ctx.beginPath();
      ctx.arc(s.x * this.width, s.y * this.groundScreenY, s.r * 0.85, 0, Math.PI * 2);
      ctx.fill();
    }

    const mistH = Math.max(40, this.groundScreenY * 0.24);
    const mist = ctx.createLinearGradient(0, this.groundScreenY - mistH, 0, this.groundScreenY);
    mist.addColorStop(0, 'rgba(92, 225, 230, 0)');
    mist.addColorStop(1, 'rgba(92, 225, 230, 0.07)');
    ctx.globalAlpha = 1;
    ctx.fillStyle = mist;
    ctx.fillRect(0, this.groundScreenY - mistH, this.width, mistH);
    ctx.restore();
  }

  _drawSkyAndSun(ctx, pal, beat, t) {
    const grad = ctx.createLinearGradient(0, 0, 0, this.groundScreenY);
    grad.addColorStop(0, pal.skyTop);
    grad.addColorStop(0.58, pal.skyMid);
    grad.addColorStop(1, pal.skyBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.groundScreenY + 2);

    // Twinkling stars
    for (const s of this.stars) {
      const alpha = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t * 2.2 + s.phase));
      ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(s.x * this.width, s.y * this.groundScreenY, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Giant Synthwave Striped Sun pulsing subtly with kick beat
    const sunX = this.width * 0.52;
    const sunY = this.groundScreenY - this.tilePx * 2.6;
    const sunR = Math.min(this.width, this.height) * (0.175 + beat * 0.012);

    ctx.save();
    // Outer sun halo
    const halo = ctx.createRadialGradient(sunX, sunY, sunR * 0.4, sunX, sunY, sunR * 2.1);
    halo.addColorStop(0, pal.sunBottom);
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.28 + beat * 0.14;
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunR * 2.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Clipped sun disc with iconic retro horizontal scanline bands
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
    ctx.clip();

    const sunGrad = ctx.createLinearGradient(sunX, sunY - sunR, sunX, sunY + sunR);
    sunGrad.addColorStop(0, pal.sunTop);
    sunGrad.addColorStop(1, pal.sunBottom);
    ctx.fillStyle = sunGrad;
    ctx.fillRect(sunX - sunR, sunY - sunR, sunR * 2, sunR * 2);

    // Cutout horizontal stripes on lower half of sun
    ctx.fillStyle = pal.skyBottom;
    for (let i = 0; i < 6; i++) {
      const stripeY = sunY + sunR * (0.08 + i * 0.145);
      const stripeH = 2.5 + i * 2.4;
      ctx.fillRect(sunX - sunR - 2, stripeY, sunR * 2 + 4, stripeH);
    }
    ctx.restore();
  }

  _drawSubwayBackground(ctx, pal, beat, t) {
    const eng = this.engine;
    const cam = eng.cameraX;
    const horizonY = this.groundScreenY;
    const w = this.width;
    const beats = (eng.time * (eng.level.bpm || 138)) / 60;

    // 1. Deep subterranean tiled vault wall gradient
    const wallGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
    wallGrad.addColorStop(0, '#050312');
    wallGrad.addColorStop(0.35, pal.skyTop);
    wallGrad.addColorStop(0.75, pal.skyMid);
    wallGrad.addColorStop(1, pal.ground);
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 0, w, horizonY + 4);

    // 2. Subtle tiled subway brick/ceramic wall pattern scrolling with the player
    ctx.save();
    const tileW = 46;
    const tileH = 24;
    const tileScrollX = ((cam * this.tilePx * 0.36) % tileW + tileW) % tileW;
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.08 + beat * 0.05;
    for (let y = 26; y < horizonY; y += tileH) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    for (let x = -tileW; x <= w + tileW; x += tileW) {
      const gx = x - tileScrollX;
      ctx.beginPath();
      ctx.moveTo(gx, 26);
      ctx.lineTo(gx, horizonY);
      ctx.stroke();
    }
    ctx.restore();

    // 3. Recessed Subway Station Arches, Steel Columns & Beat-Pulsing Fluorescent Ceiling Lights
    ctx.save();
    const baySpan = 240;
    const bayScroll = ((cam * this.tilePx * 0.48) % baySpan + baySpan) % baySpan;
    const ceilingBarY = Math.max(22, horizonY - this.tilePx * 7.2);

    // Overhead dark steel tunnel girder ceiling
    ctx.fillStyle = 'rgba(4, 2, 14, 0.88)';
    ctx.fillRect(0, 0, w, ceilingBarY + 14);
    ctx.strokeStyle = pal.grid;
    ctx.globalAlpha = 0.35 + beat * 0.25;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, ceilingBarY + 14);
    ctx.lineTo(w, ceilingBarY + 14);
    ctx.stroke();

    for (let x = -baySpan; x <= w + baySpan * 2; x += baySpan) {
      const bx = x - bayScroll;
      const bayIndex = Math.floor((x + cam * this.tilePx * 0.48) / baySpan);

      // Steel support I-beam column
      ctx.globalAlpha = 0.78;
      ctx.fillStyle = '#0b0820';
      ctx.fillRect(bx - 13, ceilingBarY + 10, 26, horizonY - ceilingBarY);
      ctx.strokeStyle = pal.squareStroke;
      ctx.globalAlpha = 0.28 + beat * 0.16;
      ctx.lineWidth = 1.6;
      ctx.strokeRect(bx - 13, ceilingBarY + 10, 26, horizonY - ceilingBarY);

      // Glowing overhead fluorescent subway light tube pulsing to the beat!
      const lightX = bx + baySpan * 0.5;
      const lightW = baySpan * 0.56;
      const lightGlow = 0.45 + beat * 0.55;
      ctx.save();
      ctx.shadowColor = pal.grid;
      ctx.shadowBlur = 16 + beat * 20;
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = lightGlow;
      ctx.fillRect(lightX - lightW * 0.5, ceilingBarY + 4, lightW, 5);

      // Downward volumetric light cone from each subway ceiling tube
      const cone = ctx.createLinearGradient(lightX, ceilingBarY + 9, lightX, horizonY);
      cone.addColorStop(0, pal.grid);
      cone.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.shadowBlur = 0;
      ctx.fillStyle = cone;
      ctx.globalAlpha = 0.06 + beat * 0.08;
      ctx.beginPath();
      ctx.moveTo(lightX - lightW * 0.45, ceilingBarY + 9);
      ctx.lineTo(lightX + lightW * 0.45, ceilingBarY + 9);
      ctx.lineTo(lightX + lightW * 0.85, horizonY);
      ctx.lineTo(lightX - lightW * 0.85, horizonY);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Backlit Subway Station Route Signboard between every other column
      if (Math.abs(bayIndex) % 2 === 0) {
        const signW = 148;
        const signH = 44;
        const signX = lightX - signW * 0.5;
        const signY = ceilingBarY + 34;

        ctx.save();
        ctx.fillStyle = 'rgba(7, 5, 22, 0.82)';
        ctx.strokeStyle = pal.grid;
        ctx.lineWidth = 1.5;
        ctx.globalAlpha = 0.85;
        this._roundedRect(ctx, signX, signY, signW, signH, 6);
        ctx.fill();
        ctx.stroke();

        // Neon transit line + beat-chasing station dots
        ctx.strokeStyle = pal.hazardStroke;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(signX + 16, signY + 29);
        ctx.lineTo(signX + signW - 16, signY + 29);
        ctx.stroke();

        const activeDot = Math.floor(beats) % 5;
        for (let d = 0; d < 5; d++) {
          const dx = signX + 18 + (d * (signW - 36)) / 4;
          const isLit = d === activeDot;
          ctx.fillStyle = isLit ? '#ffffff' : pal.grid;
          ctx.shadowColor = isLit ? '#ffffff' : pal.grid;
          ctx.shadowBlur = isLit ? 10 : 0;
          ctx.beginPath();
          ctx.arc(dx, signY + 29, isLit ? 4.2 : 2.6, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.shadowBlur = 0;
        ctx.font = '700 9px Orbitron, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = 0.75 + beat * 0.25;
        ctx.fillText('PRISM LINE • EXPRESS', lightX, signY + 16);
        ctx.restore();
      }
    }
    ctx.restore();

    // 4. Audio-Reactive Underground Wall Equalizer Strip
    const spectrum = this.audio.getSpectrum();
    const barCount = spectrum.length;
    const barW = w / barCount;
    ctx.save();
    ctx.globalAlpha = 0.16 + beat * 0.1;
    for (let i = 0; i < barCount; i++) {
      const lvl = spectrum[i] || 0.08;
      const h = (14 + lvl * this.tilePx * 2.1) * (0.85 + 0.15 * Math.sin(t * 2 + i));
      ctx.fillStyle = i % 2 === 0 ? pal.grid : pal.hazardStroke;
      ctx.fillRect(i * barW + 6, horizonY - h, barW - 12, h);
    }
    ctx.restore();

    // 5. Moving Neon Subway Train! Moves WITH the player & bounces/surges WITH the beat!
    const railY = horizonY - this.tilePx * 0.18;
    const carW = Math.max(210, this.tilePx * 5.2);
    const carH = Math.max(82, this.tilePx * 2.05);
    const carGap = 14;
    const carPitch = carW + carGap;

    // Train stays synced to player movement + subtle rhythmic surge on the beat!
    const playerFollowShift = Math.sin(cam * 0.09) * this.tilePx * 1.1 + beat * 8;
    const wheelSpin = cam * 2.4;
    const suspensionBounce = -beat * 6.5 - Math.abs(Math.sin(beats * Math.PI)) * 1.5;
    const trainBaseY = railY - carH - 12 + suspensionBounce;
    const strapSway = Math.sin(beats * Math.PI) * 5;

    ctx.save();
    // Steel track rails beneath the train
    ctx.strokeStyle = pal.grid;
    ctx.globalAlpha = 0.35 + beat * 0.15;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, railY);
    ctx.lineTo(w, railY);
    ctx.stroke();

    // Draw continuous linked subway cars spanning the viewport (drifting gently with player & beat!)
    const trainOffset = (((cam * this.tilePx * 0.12 - playerFollowShift) % carPitch) + carPitch) % carPitch;
    for (let sx = -carPitch; sx <= w + carPitch; sx += carPitch) {
      const cx = sx - trainOffset;

      // Flexible accordion coupler between cars
      ctx.fillStyle = 'rgba(12, 8, 30, 0.78)';
      ctx.fillRect(cx + carW, trainBaseY + carH * 0.18, carGap, carH * 0.68);
      ctx.strokeStyle = pal.grid;
      ctx.globalAlpha = 0.25;
      ctx.lineWidth = 1;
      ctx.strokeRect(cx + carW + 2, trainBaseY + carH * 0.2, carGap - 4, carH * 0.64);

      // Undercarriage bogie wheels (spinning cleanly with player motion!)
      ctx.globalAlpha = 0.75;
      const wheelR = 9;
      for (const wx of [cx + 32, cx + 62, cx + carW - 62, cx + carW - 32]) {
        const wy = railY - wheelR + suspensionBounce * 0.25;
        ctx.fillStyle = '#0a081e';
        ctx.strokeStyle = pal.grid;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(wx, wy, wheelR, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Rotating wheel spoke
        ctx.beginPath();
        ctx.moveTo(wx - Math.cos(wheelSpin) * (wheelR - 2), wy - Math.sin(wheelSpin) * (wheelR - 2));
        ctx.lineTo(wx + Math.cos(wheelSpin) * (wheelR - 2), wy + Math.sin(wheelSpin) * (wheelR - 2));
        ctx.stroke();
      }

      // Main sleek metallic subway car body (semi-translucent dark synth hull so foreground stays crystal clear!)
      ctx.globalAlpha = 0.76;
      const hullGrad = ctx.createLinearGradient(cx, trainBaseY, cx, trainBaseY + carH);
      hullGrad.addColorStop(0, '#18143c');
      hullGrad.addColorStop(0.55, '#0d0a26');
      hullGrad.addColorStop(1, '#070518');
      ctx.fillStyle = hullGrad;
      this._roundedRect(ctx, cx, trainBaseY, carW, carH, 10);
      ctx.fill();

      // Car neon outline
      ctx.strokeStyle = pal.squareStroke;
      ctx.globalAlpha = 0.55 + beat * 0.25;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Glowing beat-reactive synthwave racing stripe along the lower body
      ctx.save();
      ctx.shadowColor = pal.hazardStroke;
      ctx.shadowBlur = 10 + beat * 14;
      ctx.fillStyle = pal.hazardStroke;
      ctx.globalAlpha = 0.65 + beat * 0.35;
      ctx.fillRect(cx + 6, trainBaseY + carH * 0.68, carW - 12, 4.5);

      ctx.shadowColor = pal.grid;
      ctx.fillStyle = pal.grid;
      ctx.globalAlpha = 0.55 + beat * 0.35;
      ctx.fillRect(cx + 6, trainBaseY + carH * 0.75, carW - 12, 2.2);
      ctx.restore();

      // Illuminated Subway Windows & Doors with swaying grab straps inside!
      const winCount = 4;
      const padX = 18;
      const winGap = 12;
      const winW = (carW - padX * 2 - winGap * (winCount - 1)) / winCount;
      const winH = carH * 0.38;
      const winY = trainBaseY + carH * 0.16;

      for (let wi = 0; wi < winCount; wi++) {
        const wx = cx + padX + wi * (winW + winGap);
        ctx.save();
        // Warm/cool neon cabin interior glow pulsing gently with beat
        const winGrad = ctx.createLinearGradient(wx, winY, wx, winY + winH);
        winGrad.addColorStop(0, pal.grid);
        winGrad.addColorStop(1, pal.skyBottom);
        ctx.globalAlpha = 0.26 + beat * 0.22;
        ctx.fillStyle = winGrad;
        this._roundedRect(ctx, wx, winY, winW, winH, 5);
        ctx.fill();

        // Crisp window frame
        ctx.globalAlpha = 0.65;
        ctx.strokeStyle = pal.grid;
        ctx.lineWidth = 1.4;
        ctx.stroke();

        // Subtle swaying subway grab handles inside the window (swaying with the BPM!)
        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx.lineWidth = 1.4;
        for (const frac of [0.32, 0.68]) {
          const hx = wx + winW * frac;
          ctx.beginPath();
          ctx.moveTo(hx, winY + 2);
          ctx.lineTo(hx + strapSway * 0.45, winY + winH * 0.44);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(hx + strapSway * 0.45, winY + winH * 0.52, 3.2, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Roof HVAC / neon status light strip
      ctx.fillStyle = pal.circleColor;
      ctx.globalAlpha = 0.45 + beat * 0.45;
      ctx.fillRect(cx + carW * 0.35, trainBaseY - 4, carW * 0.3, 3.5);
    }

    // Subtle glowing third-rail electric spark streak on strong kick beats
    if (beat > 0.55) {
      ctx.shadowColor = pal.circleColor;
      ctx.shadowBlur = 12;
      ctx.strokeStyle = '#ffffff';
      ctx.globalAlpha = (beat - 0.55) * 1.4;
      ctx.lineWidth = 2;
      for (let s = 0; s < 3; s++) {
        const sx = ((t * 520 + s * 310) % w);
        ctx.beginPath();
        ctx.moveTo(sx, railY);
        ctx.lineTo(sx - 24, railY - 3);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  // =========================================================================
  // LEVEL 3 (HYPERCORE): 4D TESSERACT BACKGROUND (Moves & Morphs to the Beat!)
  // =========================================================================
  _drawTesseractBackground(ctx, pal, beat, t) {
    const eng = this.engine;
    const horizonY = this.groundScreenY;
    const w = this.width;
    const beats = (eng.time * (eng.level.bpm || 148)) / 60;

    // 1. Deep hyper-void gradient + twinkling starfield
    const grad = ctx.createLinearGradient(0, 0, 0, horizonY);
    grad.addColorStop(0, pal.skyTop);
    grad.addColorStop(0.55, pal.skyMid);
    grad.addColorStop(1, pal.skyBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, horizonY + 2);

    for (const s of this.stars) {
      const alpha = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t * 2.8 + s.phase));
      ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(s.x * w, s.y * horizonY, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Audio equalizer skyline along horizon
    const spectrum = this.audio.getSpectrum();
    const barW = w / spectrum.length;
    ctx.save();
    ctx.globalAlpha = 0.2 + beat * 0.12;
    for (let i = 0; i < spectrum.length; i++) {
      const lvl = spectrum[i] || 0.08;
      const h = (18 + lvl * this.tilePx * 2.5) * (0.85 + 0.15 * Math.sin(t * 2.2 + i));
      ctx.fillStyle = i % 2 === 0 ? pal.grid : pal.hazardStroke;
      ctx.fillRect(i * barW + 4, horizonY - h, barW - 8, h);
    }
    ctx.restore();

    // 3. Flanking parallax 4D mini-tesseracts drifting gently with player motion
    const miniShift = Math.sin(eng.cameraX * 0.08) * 35;
    this._drawSingleTesseract(
      ctx,
      w * 0.18 - miniShift,
      horizonY - this.tilePx * 3.8,
      Math.min(w, this.height) * (0.09 + beat * 0.014),
      beats * 0.45 + 0.6,
      pal,
      beat,
      0.38
    );
    this._drawSingleTesseract(
      ctx,
      w * 0.85 + miniShift,
      horizonY - this.tilePx * 3.5,
      Math.min(w, this.height) * (0.085 + beat * 0.014),
      -beats * 0.4 + 1.4,
      pal,
      beat,
      0.38
    );

    // 4. Giant Hero 4D Tesseract centered in the sky, rotating & pulsing directly with the beat!
    const heroX = w * 0.52;
    const heroY = horizonY - this.tilePx * 3.1;
    const heroScale = Math.min(w, this.height) * (0.21 + beat * 0.036);

    // Beat-pulsing hyper-core radial halo & concentric energy rings behind the tesseract
    ctx.save();
    const halo = ctx.createRadialGradient(heroX, heroY, heroScale * 0.12, heroX, heroY, heroScale * 1.9);
    halo.addColorStop(0, pal.grid);
    halo.addColorStop(0.45, pal.hazardStroke);
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.22 + beat * 0.24;
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(heroX, heroY, heroScale * 1.9, 0, Math.PI * 2);
    ctx.fill();

    // Expanding beat ring around the 4D core
    const ringPhase = eng.beatPhase || (t * 2.4) % 1;
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 2;
    ctx.globalAlpha = (1 - ringPhase) * 0.45;
    ctx.beginPath();
    ctx.arc(heroX, heroY, heroScale * (0.65 + ringPhase * 1.1), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Render the true 4D-projected hypercube!
    const angleBase = beats * 0.55 + beat * 0.22;
    this._drawSingleTesseract(ctx, heroX, heroY, heroScale, angleBase, pal, beat, 0.92);
  }

  _drawSingleTesseract(ctx, cx, cy, scale, phase, pal, beat, alphaMult = 0.9) {
    // 4D rotation angles across XW, YZ, ZW, and XY planes
    const aXW = phase * 0.95;
    const aYZ = phase * 0.65;
    const aZW = phase * 0.55 + beat * 0.14;
    const aXY = phase * 0.35;

    const cXW = Math.cos(aXW), sXW = Math.sin(aXW);
    const cYZ = Math.cos(aYZ), sYZ = Math.sin(aYZ);
    const cZW = Math.cos(aZW), sZW = Math.sin(aZW);
    const cXY = Math.cos(aXY), sXY = Math.sin(aXY);

    const wDist = 2.65 - beat * 0.22;
    const zDist = 3.2;

    const projected = this.tesseractVerts.map(([vx, vy, vz, vw]) => {
      // Rotate in XW plane (classic inside-out 4D hypercube fold!)
      let x = vx * cXW - vw * sXW;
      let w4 = vx * sXW + vw * cXW;
      // Rotate in YZ plane
      let y = vy * cYZ - vz * sYZ;
      let z = vy * sYZ + vz * cYZ;
      // Rotate in ZW plane
      const z2 = z * cZW - w4 * sZW;
      w4 = z * sZW + w4 * cZW;
      z = z2;
      // Rotate in XY plane
      const x2 = x * cXY - y * sXY;
      y = x * sXY + y * cXY;
      x = x2;

      // 4D -> 3D perspective projection
      const p4 = 1 / Math.max(0.45, wDist - w4);
      const x3 = x * p4;
      const y3 = y * p4;
      const z3 = z * p4;

      // 3D -> 2D perspective projection
      const p3 = 1 / Math.max(0.5, zDist - z3);
      return {
        sx: cx + x3 * p3 * scale * 2.55,
        sy: cy + y3 * p3 * scale * 2.55,
        depth: p4,
        w4,
      };
    });

    // Batched high-FPS rendering (ZERO per-edge shadowBlur calls so 60/120 FPS stays buttery smooth!)
    ctx.save();
    ctx.lineCap = 'round';
    ctx.shadowBlur = 0;

    // Group edges into 3 clean batches: outer cube, inner cube, and 4D hyper-struts
    const batches = [
      { color: pal.grid, width: 2.6, glowW: 7.5, edges: [] },
      { color: '#ffffff', width: 2.0, glowW: 5.5, edges: [] },
      { color: pal.playerSecondary, width: 2.2, glowW: 6.5, edges: [] },
    ];
    for (const [i, j, isHyperStrut] of this.tesseractEdges) {
      const a = projected[i];
      const b = projected[j];
      const idx = isHyperStrut ? 2 : a.w4 + b.w4 < 0 ? 1 : 0;
      batches[idx].edges.push([a, b]);
    }

    for (const batch of batches) {
      if (batch.edges.length === 0) continue;
      ctx.beginPath();
      for (const [a, b] of batch.edges) {
        ctx.moveTo(a.sx, a.sy);
        ctx.lineTo(b.sx, b.sy);
      }
      // Fast fake-bloom outer stroke (zero GPU shadowBlur cost!)
      ctx.strokeStyle = batch.color;
      ctx.lineWidth = batch.glowW + beat * 3.5;
      ctx.globalAlpha = (0.18 + beat * 0.14) * alphaMult;
      ctx.stroke();

      // Crisp bright inner wireframe stroke
      ctx.lineWidth = batch.width + beat * 0.8;
      ctx.globalAlpha = (0.72 + beat * 0.22) * alphaMult;
      ctx.stroke();
    }

    // Batched glowing 4D vertex nodes (only 2 fill calls instead of 16 shadowed arcs!)
    ctx.fillStyle = pal.grid;
    ctx.globalAlpha = (0.55 + beat * 0.3) * alphaMult;
    ctx.beginPath();
    for (const pt of projected) {
      const nr = Math.max(2.0, 3.4 * pt.depth + beat * 1.4);
      ctx.moveTo(pt.sx + nr, pt.sy);
      ctx.arc(pt.sx, pt.sy, nr, 0, Math.PI * 2);
    }
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = (0.75 + beat * 0.2) * alphaMult;
    ctx.beginPath();
    for (const pt of projected) {
      const nr = Math.max(1.2, 1.8 * pt.depth + beat * 0.6);
      ctx.moveTo(pt.sx + nr, pt.sy);
      ctx.arc(pt.sx, pt.sy, nr, 0, Math.PI * 2);
    }
    ctx.fill();

    ctx.restore();
  }

  // =========================================================================
  // LEVEL 4 (ARACHNID VELOCITY): NEON SPIDERWEBS & MOVING CYBER-SPIDERS!
  // =========================================================================
  _drawArachnidBackground(ctx, pal, beat, t) {
    const eng = this.engine;
    const cam = eng.cameraX;
    const horizonY = this.groundScreenY;
    const w = this.width;
    const beats = (eng.time * (eng.level.bpm || 142)) / 60;

    // 1. Deep twilight arachnid void gradient + stars
    const grad = ctx.createLinearGradient(0, 0, 0, horizonY);
    grad.addColorStop(0, pal.skyTop);
    grad.addColorStop(0.55, pal.skyMid);
    grad.addColorStop(1, pal.skyBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, horizonY + 2);

    for (const s of this.stars) {
      const alpha = 0.2 + 0.5 * (0.5 + 0.5 * Math.sin(t * 2.4 + s.phase));
      ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(s.x * w, s.y * horizonY, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Parallax Cyber-Gothic Spires & Strung Neon Spiderwebs
    const spireSpan = 280;
    const spireScroll = ((cam * this.tilePx * 0.26) % spireSpan + spireSpan) % spireSpan;
    ctx.save();
    for (let x = -spireSpan; x <= w + spireSpan * 2; x += spireSpan) {
      const sx = x - spireScroll;
      const idx = Math.floor((x + cam * this.tilePx * 0.26) / spireSpan);
      const spireH = 140 + ((Math.abs(Math.sin(idx * 9.31)) * 120) | 0);
      const topY = horizonY - spireH;

      // Dark silhouette spire
      ctx.fillStyle = 'rgba(10, 4, 28, 0.72)';
      ctx.beginPath();
      ctx.moveTo(sx - 22, horizonY);
      ctx.lineTo(sx - 8, topY + 22);
      ctx.lineTo(sx, topY);
      ctx.lineTo(sx + 8, topY + 22);
      ctx.lineTo(sx + 22, horizonY);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = pal.grid;
      ctx.globalAlpha = 0.28 + beat * 0.18;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Parallax radial neon spiderweb anchored between spires!
      const webCenterX = sx + spireSpan * 0.5;
      const webCenterY = Math.max(70, topY + 35);
      this._drawRadialWeb(ctx, webCenterX, webCenterY, 108 + beat * 5, 8, 5, pal.grid, 0.22 + beat * 0.14);

      // Long shimmering silk strand connecting spire tops
      ctx.strokeStyle = pal.playerSecondary;
      ctx.globalAlpha = 0.26 + beat * 0.16;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(sx, topY + 12);
      ctx.quadraticCurveTo(webCenterX, topY + 58 + beat * 6, sx + spireSpan, topY + 12);
      ctx.stroke();
    }
    ctx.restore();

    // 3. Dramatic Giant Corner Radial Spiderwebs (pulsing subtly to the beat!)
    this._drawRadialWeb(ctx, 14, 14, Math.min(w, horizonY) * 0.44 + beat * 6, 10, 6, pal.grid, 0.34 + beat * 0.2);
    this._drawRadialWeb(ctx, w - 14, 14, Math.min(w, horizonY) * 0.44 + beat * 6, 10, 6, pal.playerSecondary, 0.32 + beat * 0.2);

    // 4. Audio-reactive horizon equalizer
    const spectrum = this.audio.getSpectrum();
    const barW = w / spectrum.length;
    ctx.save();
    ctx.globalAlpha = 0.18 + beat * 0.1;
    for (let i = 0; i < spectrum.length; i++) {
      const lvl = spectrum[i] || 0.08;
      const h = (14 + lvl * this.tilePx * 2.1) * (0.85 + 0.15 * Math.sin(t * 2 + i));
      ctx.fillStyle = i % 2 === 0 ? pal.grid : pal.hazardStroke;
      ctx.fillRect(i * barW + 5, horizonY - h, barW - 10, h);
    }
    ctx.restore();

    // 5. Moving Dangling Spiders rappelling up & down vertical silk threads with the beat!
    const spiderSpan = 260;
    const spScroll = ((cam * this.tilePx * 0.34) % spiderSpan + spiderSpan) % spiderSpan;
    for (let x = -spiderSpan; x <= w + spiderSpan; x += spiderSpan) {
      const sx = x - spScroll + 95;
      const idx = Math.floor((x + cam * this.tilePx * 0.34) / spiderSpan);
      const bob = Math.sin(beats * Math.PI * 0.5 + idx * 1.7) * 58 + beat * 12;
      const baseDepth = 95 + (Math.abs(idx * 47) % 85);
      const sy = Math.min(horizonY - 56, Math.max(44, baseDepth + bob));
      const spSize = 15 + (Math.abs(idx) % 3) * 4;

      // Glowing vertical silk thread from top of screen to spider
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.38)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx, sy);
      ctx.stroke();
      ctx.restore();

      // Animated dangling cyber-spider
      this._drawBackgroundSpider(
        ctx,
        sx,
        sy,
        spSize,
        Math.PI * 0.5 + Math.sin(t * 3 + idx) * 0.15,
        t * 9 + idx * 2,
        pal,
        beat,
        0.78
      );
    }

    // 6. Crawling Background Spiders scurrying horizontally across silk strands!
    for (let c = 0; c < 3; c++) {
      const dir = c % 2 === 0 ? 1 : -1;
      const crawlY = horizonY * (0.28 + c * 0.18);
      const rawX = ((t * (72 + c * 28) * dir + c * 380 - cam * 18) % (w + 160) + (w + 160)) % (w + 160) - 80;
      const crawlYOffset = Math.sin(rawX * 0.012 + c) * 18;

      // Faint silk line the spider is crawling along
      ctx.save();
      ctx.strokeStyle = pal.grid;
      ctx.globalAlpha = 0.16;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, crawlY);
      ctx.lineTo(w, crawlY);
      ctx.stroke();
      ctx.restore();

      this._drawBackgroundSpider(
        ctx,
        rawX,
        crawlY + crawlYOffset,
        12 + c * 2,
        dir === 1 ? 0 : Math.PI,
        t * 14 + c * 3,
        pal,
        beat,
        0.62
      );
    }
  }

  _drawRadialWeb(ctx, cx, cy, radius, spokes, rings, color, alpha) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.globalAlpha = alpha;
    ctx.lineWidth = 1.25;

    // Radial silk spokes
    for (let s = 0; s < spokes; s++) {
      const a = (s * Math.PI * 2) / spokes;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a) * radius, cy + Math.sin(a) * radius);
      ctx.stroke();
    }

    // Scalloped concentric silk rings
    for (let r = 1; r <= rings; r++) {
      const rad = (radius * r) / rings;
      ctx.beginPath();
      for (let s = 0; s < spokes; s++) {
        const a1 = (s * Math.PI * 2) / spokes;
        const a2 = ((s + 1) * Math.PI * 2) / spokes;
        const am = (a1 + a2) * 0.5;
        const x1 = cx + Math.cos(a1) * rad;
        const y1 = cy + Math.sin(a1) * rad;
        const x2 = cx + Math.cos(a2) * rad;
        const y2 = cy + Math.sin(a2) * rad;
        // Slight inward curve like real spiderweb silk!
        const xm = cx + Math.cos(am) * (rad * 0.86);
        const ym = cy + Math.sin(am) * (rad * 0.86);
        if (s === 0) ctx.moveTo(x1, y1);
        ctx.quadraticCurveTo(xm, ym, x2, y2);
      }
      ctx.closePath();
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawBackgroundSpider(ctx, x, y, r, angle, legPhase, pal, beat, alpha = 0.75) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.globalAlpha = alpha;

    // 8 articulated wiggling neon legs (4 per side)
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = Math.max(1.4, r * 0.12);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const side of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const baseAng = side * (0.45 + i * 0.42);
        const wiggle = Math.sin(legPhase + i * 1.4 + side) * 0.24;
        const kAng = baseAng + wiggle;
        const kneeX = Math.cos(kAng) * r * 1.45;
        const kneeY = Math.sin(kAng) * r * 1.45;
        const footX = Math.cos(kAng + side * 0.28) * r * 2.15;
        const footY = Math.sin(kAng + side * 0.28) * r * 2.15;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(kneeX, kneeY);
        ctx.lineTo(footX, footY);
        ctx.stroke();
      }
    }

    // Abdomen + Cephalothorax (fast non-shadowBlur neon aura for smooth 60/120 FPS)
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#0d0522';
    ctx.strokeStyle = pal.playerPrimary;
    ctx.lineWidth = 1.8;

    // Rear abdomen
    ctx.beginPath();
    ctx.ellipse(-r * 0.65, 0, r * 0.78, r * 0.56, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Glowing neon hourglass mark on abdomen
    ctx.fillStyle = pal.hazardStroke;
    ctx.beginPath();
    ctx.moveTo(-r * 0.9, -r * 0.22);
    ctx.lineTo(-r * 0.65, 0);
    ctx.lineTo(-r * 0.9, r * 0.22);
    ctx.lineTo(-r * 0.4, 0);
    ctx.closePath();
    ctx.fill();

    // Head
    ctx.fillStyle = '#0d0522';
    ctx.beginPath();
    ctx.arc(r * 0.35, 0, r * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Glowing twin cyber eyes
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(r * 0.58, -r * 0.16, Math.max(1.4, r * 0.12), 0, Math.PI * 2);
    ctx.arc(r * 0.58, r * 0.16, Math.max(1.4, r * 0.12), 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // =========================================================================
  // LEVEL 5 (MIRROR SWING): HALL OF MIRRORS THAT REFLECT THE PLAYER LIVE!
  // =========================================================================
  _drawMirrorsBackground(ctx, pal, beat, t) {
    const eng = this.engine;
    const cam = eng.cameraX;
    const horizonY = this.groundScreenY;
    const w = this.width;
    const p = eng.player;
    const mirrored = eng.mirrorDir === -1;

    // 1. Deep cosmic hall-of-mirrors backdrop + stars
    const grad = ctx.createLinearGradient(0, 0, 0, horizonY);
    grad.addColorStop(0, pal.skyTop);
    grad.addColorStop(0.52, pal.skyMid);
    grad.addColorStop(1, pal.skyBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, horizonY + 2);

    for (const s of this.stars) {
      const alpha = 0.22 + 0.52 * (0.5 + 0.5 * Math.sin(t * 2.5 + s.phase));
      ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(s.x * w, s.y * horizonY, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Subtle horizon audio equalizer behind the mirrors
    const spectrum = this.audio.getSpectrum();
    const barW = w / spectrum.length;
    ctx.save();
    ctx.globalAlpha = 0.15 + beat * 0.08;
    for (let i = 0; i < spectrum.length; i++) {
      const lvl = spectrum[i] || 0.08;
      const h = (16 + lvl * this.tilePx * 2.0) * (0.85 + 0.15 * Math.sin(t * 2 + i));
      ctx.fillStyle = i % 2 === 0 ? pal.grid : pal.hazardStroke;
      ctx.fillRect(i * barW + 5, horizonY - h, barW - 10, h);
    }
    ctx.restore();

    // 3. Giant Scrolling Beveled Crystal Mirror Panels with LIVE PLAYER REFLECTIONS!
    const mirrorSpan = 290;
    const mirrorScroll = ((cam * this.tilePx * 0.28) % mirrorSpan + mirrorSpan) % mirrorSpan;
    const mirrorW = 162;
    const mirrorH = Math.min(horizonY - 46, this.tilePx * 6.4);
    const mirrorTopY = horizonY - mirrorH - 12;
    const frameColor = mirrored ? '#ff6b35' : '#00f5d4';
    const accentColor = mirrored ? '#00f5d4' : '#ff6b35';

    // Exact live player vertical screen coordinate so reflections track every jump, Ball roll & Swing arc!
    const playerScreenY = this.worldToScreenY(p.y + PHYSICS.PLAYER_H * 0.5);

    for (let x = -mirrorSpan; x <= w + mirrorSpan; x += mirrorSpan) {
      const mx = x - mirrorScroll + 60;
      const idx = Math.floor((x + cam * this.tilePx * 0.28) / mirrorSpan);
      const bevel = 20;
      const mTop = mirrorTopY + Math.sin(t * 1.8 + idx) * 5;
      const mCenterX = mx + mirrorW * 0.5;

      ctx.save();
      // Define beveled crystal mirror polygon
      ctx.beginPath();
      ctx.moveTo(mx + bevel, mTop);
      ctx.lineTo(mx + mirrorW - bevel, mTop);
      ctx.lineTo(mx + mirrorW, mTop + bevel);
      ctx.lineTo(mx + mirrorW, mTop + mirrorH - bevel);
      ctx.lineTo(mx + mirrorW - bevel, mTop + mirrorH);
      ctx.lineTo(mx + bevel, mTop + mirrorH);
      ctx.lineTo(mx, mTop + mirrorH - bevel);
      ctx.lineTo(mx, mTop + bevel);
      ctx.closePath();

      // Mirror glass interior fill + clip everything inside the glass!
      ctx.save();
      ctx.clip();

      const glassGrad = ctx.createLinearGradient(mx, mTop, mx + mirrorW, mTop + mirrorH);
      glassGrad.addColorStop(0, 'rgba(18, 42, 74, 0.62)');
      glassGrad.addColorStop(0.5, 'rgba(8, 16, 40, 0.72)');
      glassGrad.addColorStop(1, 'rgba(34, 18, 60, 0.66)');
      ctx.fillStyle = glassGrad;
      ctx.fillRect(mx, mTop, mirrorW, mirrorH);

      // Subtle reflective grid horizon inside each mirror
      ctx.strokeStyle = frameColor;
      ctx.globalAlpha = 0.14 + beat * 0.08;
      ctx.lineWidth = 1;
      for (let gy = mTop + 36; gy < mTop + mirrorH; gy += 36) {
        ctx.beginPath();
        ctx.moveTo(mx, gy);
        ctx.lineTo(mx + mirrorW, gy);
        ctx.stroke();
      }

      // LIVE REFLECTED PLAYER & TRAIL INSIDE THE MIRROR!!
      if (p.alive) {
        // Horizontal parallax inside the mirror so reflection glides across the glass as you pass!
        const relScreenPos = (mCenterX - w * 0.35) / w;
        const reflX = mCenterX - relScreenPos * 42;
        const reflY = Math.max(mTop + 26, Math.min(mTop + mirrorH - 26, playerScreenY));

        // Reflected glowing ribbon trail behind the mirrored player
        if (eng.trail.length > 2) {
          ctx.save();
          ctx.strokeStyle = frameColor;
          ctx.lineCap = 'round';
          for (let ti = 1; ti < Math.min(18, eng.trail.length); ti++) {
            const ptA = eng.trail[eng.trail.length - ti];
            const ptB = eng.trail[eng.trail.length - ti - 1];
            const dxA = (ptA.x - (p.x + PHYSICS.PLAYER_W * 0.5)) * this.tilePx * 0.78;
            const dyA = (ptA.y - (p.y + PHYSICS.PLAYER_H * 0.5)) * this.tilePx * 0.78;
            const dxB = (ptB.x - (p.x + PHYSICS.PLAYER_W * 0.5)) * this.tilePx * 0.78;
            const dyB = (ptB.y - (p.y + PHYSICS.PLAYER_H * 0.5)) * this.tilePx * 0.78;
            const frac = 1 - ti / 18;
            ctx.globalAlpha = frac * 0.32;
            ctx.lineWidth = Math.max(2, this.tilePx * 0.24 * frac);
            ctx.beginPath();
            // Horizontally mirrored (-dx) so the reflection runs opposite you inside the mirror!
            ctx.moveTo(reflX - dxA, reflY - dyA);
            ctx.lineTo(reflX - dxB, reflY - dyB);
            ctx.stroke();
          }
          ctx.restore();
        }

        // Draw live reflected player avatar (horizontally mirrored!)
        this._drawReflectedPlayerAvatar(ctx, reflX, reflY, frameColor, accentColor, beat, t);
      }

      // Sweeping diagonal glass specular highlight sheen pulsing on the beat
      const sheenShift = (((t * 0.55 + idx * 0.37) % 1) * (mirrorW + mirrorH)) - mirrorH * 0.4;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.085)';
      ctx.beginPath();
      ctx.moveTo(mx + sheenShift, mTop);
      ctx.lineTo(mx + sheenShift + 28, mTop);
      ctx.lineTo(mx + sheenShift - 64, mTop + mirrorH);
      ctx.lineTo(mx + sheenShift - 92, mTop + mirrorH);
      ctx.closePath();
      ctx.fill();

      ctx.restore(); // end clip

      // Glowing crystal mirror frame border
      ctx.shadowColor = frameColor;
      ctx.shadowBlur = 14 + beat * 12;
      ctx.strokeStyle = frameColor;
      ctx.lineWidth = 2.6;
      ctx.globalAlpha = 0.72 + beat * 0.24;
      ctx.stroke();

      // Inner crisp silver bevel trim
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 1;
      ctx.strokeRect(mx + 6, mTop + 6, mirrorW - 12, mirrorH - 12);

      // Small R/L mirror indicator emblem at top of each mirror frame
      ctx.font = '700 9px Orbitron, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = frameColor;
      ctx.globalAlpha = 0.65 + beat * 0.3;
      ctx.fillText(mirrored ? '◀ REFLECT' : 'REFLECT ▶', mCenterX, mTop + 18);

      ctx.restore();
    }
  }

  _drawReflectedPlayerAvatar(ctx, cx, cy, primary, secondary, beat, t) {
    const p = this.engine.player;
    const sz = PHYSICS.PLAYER_W * this.tilePx * 0.92;
    const half = sz * 0.5;

    ctx.save();
    ctx.translate(cx, cy);
    // Horizontal mirror reflection!
    ctx.scale(-p.scaleX, p.scaleY);
    ctx.globalAlpha = 0.52 + beat * 0.16;
    ctx.shadowColor = primary;
    ctx.shadowBlur = 14;
    ctx.strokeStyle = primary;
    ctx.fillStyle = 'rgba(0, 245, 212, 0.18)';
    ctx.lineWidth = 2.4;

    if (p.mode === 'ball') {
      ctx.rotate(p.rotation);
      const teeth = 8;
      ctx.beginPath();
      for (let i = 0; i < teeth * 2; i++) {
        const rad = i % 2 === 0 ? half * 1.04 : half * 0.74;
        const a = (i * Math.PI) / teeth;
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, half * 0.22, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.mode === 'swing') {
      ctx.rotate(-p.waveAngle);
      const pullingUp = p.gravityDir === -1;
      // Reflected thruster flame
      ctx.fillStyle = pullingUp ? '#00f5d4' : '#ff6b35';
      ctx.beginPath();
      if (pullingUp) {
        ctx.moveTo(-half * 0.75, half * 0.5);
        ctx.lineTo(-half * 1.3, half * 0.9);
        ctx.lineTo(-half * 0.3, half * 0.78);
      } else {
        ctx.moveTo(-half * 0.75, -half * 0.5);
        ctx.lineTo(-half * 1.3, -half * 0.9);
        ctx.lineTo(-half * 0.3, -half * 0.78);
      }
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = 'rgba(0, 245, 212, 0.2)';
      ctx.beginPath();
      ctx.arc(0, 0, half * 0.85, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(half * 0.3, 0, half * 0.2, half * 0.3, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.mode === 'ufo') {
      ctx.rotate(-p.waveAngle);
      ctx.scale(1, p.gravityDir);
      ctx.beginPath();
      ctx.ellipse(0, half * 0.12, half * 0.96, half * 0.34, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -half * 0.06, half * 0.48, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (p.mode === 'serrated_ball') {
      ctx.rotate(p.rotation);
      const teeth = 14;
      ctx.beginPath();
      for (let i = 0; i < teeth * 2; i++) {
        const rad = i % 2 === 0 ? half * 1.12 : half * 0.72;
        const a = (i * Math.PI) / teeth;
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (p.mode === 'ship') {
      ctx.rotate(-p.waveAngle);
      ctx.scale(1, p.gravityDir);
      ctx.beginPath();
      ctx.moveTo(half * 1.0, half * 0.08);
      ctx.lineTo(half * 0.2, -half * 0.52);
      ctx.lineTo(-half * 0.88, -half * 0.35);
      ctx.lineTo(-half * 0.68, half * 0.42);
      ctx.lineTo(half * 0.45, half * 0.45);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (p.mode === 'wave') {
      ctx.rotate(-p.waveAngle);
      ctx.beginPath();
      ctx.moveTo(half * 0.95, 0);
      ctx.lineTo(-half * 0.8, -half * 0.65);
      ctx.lineTo(-half * 0.38, 0);
      ctx.lineTo(-half * 0.8, half * 0.65);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (p.mode === 'spider') {
      ctx.scale(1, p.gravityDir);
      ctx.beginPath();
      ctx.arc(0, 0, half * 0.65, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.rotate(p.rotation);
      this._roundedRect(ctx, -half, -half, sz, sz, sz * 0.14);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = secondary;
      ctx.fillRect(-half * 0.36, -half * 0.36, half * 0.72, half * 0.72);
    }

    ctx.restore();
  }

  _drawBackgroundLayers(ctx, pal, beat, t) {
    const cam = this.engine.cameraX;
    const horizonY = this.groundScreenY;

    // Audio-reactive equalizer bars along the horizon
    const spectrum = this.audio.getSpectrum();
    const barCount = spectrum.length;
    const barW = this.width / barCount;
    ctx.save();
    ctx.globalAlpha = 0.22 + beat * 0.1;
    for (let i = 0; i < barCount; i++) {
      const lvl = spectrum[i] || 0.08;
      const h = (18 + lvl * this.tilePx * 2.4) * (0.85 + 0.15 * Math.sin(t * 2 + i));
      ctx.fillStyle = i % 2 === 0 ? pal.grid : pal.hazardStroke;
      ctx.fillRect(i * barW + 4, horizonY - h, barW - 8, h);
    }
    ctx.restore();

    // Far parallax wireframe neon mountain range
    ctx.save();
    const peakSpan = 160;
    const offset = (cam * this.tilePx * 0.14) % peakSpan;
    ctx.beginPath();
    ctx.moveTo(-peakSpan, horizonY);
    for (let x = -peakSpan; x <= this.width + peakSpan * 2; x += peakSpan) {
      const idx = Math.floor((x + cam * this.tilePx * 0.14) / peakSpan);
      const h = 46 + ((Math.abs(Math.sin(idx * 12.9898) * 43758.5453) % 1) * 85);
      ctx.lineTo(x - offset + peakSpan * 0.5, horizonY - h);
      ctx.lineTo(x - offset + peakSpan, horizonY);
    }
    ctx.closePath();
    ctx.fillStyle = 'rgba(8, 5, 24, 0.72)';
    ctx.fill();
    ctx.strokeStyle = pal.grid;
    ctx.globalAlpha = 0.42 + beat * 0.2;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();

    // Floating faint geometric wireframes in sky
    ctx.save();
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1.2;
    const shapeSpan = 260;
    const shapeOff = (cam * this.tilePx * 0.22) % shapeSpan;
    for (let i = -1; i <= Math.ceil(this.width / shapeSpan) + 1; i++) {
      const sx = i * shapeSpan - shapeOff + 90;
      const sy = horizonY - this.tilePx * (3.6 + (Math.abs(i) % 3) * 0.9) + Math.sin(t * 1.4 + i) * 10;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(t * 0.35 + i);
      ctx.globalAlpha = 0.14 + beat * 0.08;
      ctx.strokeRect(-16, -16, 32, 32);
      ctx.restore();
    }
    ctx.restore();
  }

  _drawTunnelBackdrops(ctx, pal, beat, t) {
    const tunnels = this.engine.level.tunnels;
    const floorY = this.worldToScreenY(0);

    for (const tun of tunnels) {
      const sx1 = this.worldToScreenX(tun.xStart);
      const sx2 = this.worldToScreenX(tun.xEnd);
      if (sx2 < -40 || sx1 > this.width + 40) continue;

      const ceilY = this.worldToScreenY(tun.ceilingY);
      const h = floorY - ceilY;

      ctx.save();
      // Deep atmospheric tunnel interior fill
      ctx.fillStyle = pal.tunnelTint;
      ctx.fillRect(sx1, ceilY, sx2 - sx1, h);

      // Glowing vertical structural ribs every 3 tiles
      const ribSpacing = 3;
      ctx.strokeStyle = pal.squareStroke;
      ctx.lineWidth = 2;
      for (let wx = Math.ceil(tun.xStart); wx <= tun.xEnd; wx += ribSpacing) {
        const rx = this.worldToScreenX(wx);
        if (rx < -20 || rx > this.width + 20) continue;
        ctx.globalAlpha = 0.2 + beat * 0.18;
        ctx.beginPath();
        ctx.moveTo(rx, ceilY);
        ctx.lineTo(rx, floorY);
        ctx.stroke();

        // Small glowing ceiling light fixtures
        ctx.fillStyle = pal.circleColor;
        ctx.globalAlpha = 0.5 + beat * 0.35;
        ctx.fillRect(rx - 8, ceilY + 2, 16, 4);
      }

      // Horizontal speed lines inside tunnel
      ctx.strokeStyle = pal.grid;
      ctx.lineWidth = 1;
      for (let k = 1; k <= 3; k++) {
        const ly = ceilY + (h * k) / 4;
        ctx.globalAlpha = 0.14;
        ctx.setLineDash([28, 36]);
        ctx.lineDashOffset = t * 240;
        ctx.beginPath();
        ctx.moveTo(sx1, ly);
        ctx.lineTo(sx2, ly);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      // Entrance & exit glowing neon archway frames
      ctx.globalAlpha = 0.9;
      ctx.strokeStyle = pal.squareStroke;
      ctx.lineWidth = 4;
      ctx.shadowColor = pal.squareStroke;
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.moveTo(sx1, floorY);
      ctx.lineTo(sx1, ceilY);
      ctx.moveTo(sx2, floorY);
      ctx.lineTo(sx2, ceilY);
      ctx.stroke();

      ctx.restore();
    }
  }

  _drawNeonFloor(ctx, pal, beat) {
    const floorY = this.worldToScreenY(0);
    const floorH = Math.max(0, this.height - floorY);

    ctx.save();
    // Solid dark synth floor
    ctx.fillStyle = pal.ground;
    ctx.fillRect(0, floorY, this.width, floorH + 4);

    // Perspective horizontal grid lines below ground
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1.2;
    const rows = 7;
    for (let i = 1; i <= rows; i++) {
      const p = Math.pow(i / rows, 1.55);
      const y = floorY + p * floorH;
      ctx.globalAlpha = 0.15 + (1 - p) * (0.28 + beat * 0.15);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(this.width, y);
      ctx.stroke();
    }

    // Scrolling perspective vertical grid lines synced to world tile coordinates
    const startTile = Math.floor(this.engine.cameraX) - 2;
    const endTile = Math.ceil(this.engine.cameraX + this.width / this.tilePx) + 4;
    const vanishX = this.width * 0.5;
    for (let tx = startTile; tx <= endTile; tx++) {
      const topX = this.worldToScreenX(tx);
      const spread = (topX - vanishX) * 2.15;
      ctx.globalAlpha = 0.24 + beat * 0.12;
      ctx.beginPath();
      ctx.moveTo(topX, floorY);
      ctx.lineTo(vanishX + spread, this.height + 10);
      ctx.stroke();
    }

    // Bright glowing top ground horizon beam (fast fake-bloom, zero GPU shadowBlur!)
    ctx.strokeStyle = pal.groundLine;
    ctx.globalAlpha = 0.26 + beat * 0.14;
    ctx.lineWidth = 9 + beat * 4;
    ctx.beginPath();
    ctx.moveTo(0, floorY);
    ctx.lineTo(this.width, floorY);
    ctx.stroke();

    ctx.globalAlpha = 1;
    ctx.lineWidth = 3.2;
    ctx.stroke();

    ctx.restore();
  }

  _drawCheckpoints(ctx, t) {
    for (const cp of this.engine.checkpoints) {
      const sx = this.worldToScreenX(cp.x + 0.44);
      if (sx < -40 || sx > this.width + 40) continue;
      const sy = this.worldToScreenY(cp.y + 0.9) + Math.sin(t * 4.5 + cp.x) * 4;
      const r = this.tilePx * 0.26;

      ctx.save();
      ctx.translate(sx, sy);
      ctx.shadowColor = '#39ff14';
      ctx.shadowBlur = 14;
      ctx.fillStyle = 'rgba(57, 255, 20, 0.32)';
      ctx.strokeStyle = '#39ff14';
      ctx.lineWidth = 2.2;

      ctx.beginPath();
      ctx.moveTo(0, -r * 1.35);
      ctx.lineTo(r * 0.85, 0);
      ctx.lineTo(0, r * 1.35);
      ctx.lineTo(-r * 0.85, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  _drawEntities(ctx, pal, beat, t) {
    const ents = this.engine.level.entities;
    const leftBound = this.engine.cameraX - 3;
    const rightBound = this.engine.cameraX + this.width / this.tilePx + 4;

    for (const ent of ents) {
      const entW = ent.w || (ent.radius ? ent.radius * 2 : 1);
      if (ent.x + entW < leftBound || ent.x - entW > rightBound) continue;

      switch (ent.type) {
        case ENTITY.SQUARE:
        case ENTITY.MOVING_SQUARE:
          this._drawSquare(ctx, ent, pal, beat);
          break;
        case ENTITY.SPIKE:
        case ENTITY.SPIKE_SMALL:
          this._drawSpikeUp(ctx, ent, pal, beat);
          break;
        case ENTITY.SPIKE_DOWN:
          this._drawSpikeDown(ctx, ent, pal, beat);
          break;
        case ENTITY.DIAMOND:
          this._drawDiamond(ctx, ent, pal, beat, t);
          break;
        case ENTITY.STAR:
          this._drawStar(ctx, ent, pal, beat, t);
          break;
        case ENTITY.BEAT_PILLAR:
          this._drawBeatPillar(ctx, ent, pal, beat, t);
          break;
        case ENTITY.COIN:
          this._drawCoin(ctx, ent, beat, t);
          break;
        case ENTITY.CIRCLE:
          this._drawCircle(ctx, ent, pal, beat, t);
          break;
        case ENTITY.BOUNCE_PAD:
          this._drawBouncePad(ctx, ent, pal, t);
          break;
        case ENTITY.SPEED_PAD:
          this._drawSpeedPad(ctx, ent, beat, t);
          break;
        case ENTITY.SPEED_PORTAL:
          this._drawSpeedPortal(ctx, ent, beat, t);
          break;
        case ENTITY.MODE_PORTAL:
          this._drawModePortal(ctx, ent, beat, t);
          break;
        case ENTITY.GRAVITY_PORTAL:
          this._drawGravityPortal(ctx, ent, beat, t);
          break;
        case ENTITY.MIRROR_PORTAL:
          this._drawMirrorPortal(ctx, ent, beat, t);
          break;
        case ENTITY.JUMP_MARKER:
          this._drawJumpMarker(ctx, ent, pal, beat, t);
          break;
        case ENTITY.GATE:
          this._drawGate(ctx, ent, pal, t);
          break;
        case ENTITY.FINISH:
          this._drawFinishPortal(ctx, ent, pal, beat, t);
          break;
      }
    }
  }

  _drawSquare(ctx, ent, pal, beat) {
    const sx = this.worldToScreenX(ent.x);
    const sy = this.worldToScreenY(ent.y + ent.h);
    const sw = ent.w * this.tilePx;
    const sh = ent.h * this.tilePx;

    ctx.save();

    // Draw dotted motion track behind moving squares
    if (ent.type === ENTITY.MOVING_SQUARE) {
      const cx = this.worldToScreenX(ent.baseX + ent.w * 0.5);
      const cy1 = this.worldToScreenY(ent.baseY + ent.h * 0.5 - ent.ampY);
      const cy2 = this.worldToScreenY(ent.baseY + ent.h * 0.5 + ent.ampY);
      ctx.strokeStyle = pal.squareStroke;
      ctx.globalAlpha = 0.35;
      ctx.setLineDash([5, 6]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy1);
      ctx.lineTo(cx, cy2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
    }

    // Block body
    ctx.fillStyle = pal.squareFill;
    ctx.fillRect(sx, sy, sw, sh);

    // Subtle geometric inner grid lines
    ctx.strokeStyle = pal.squareStroke;
    ctx.globalAlpha = 0.22;
    ctx.lineWidth = 1;
    const cols = Math.max(1, Math.round(ent.w));
    const rows = Math.max(1, Math.round(ent.h));
    for (let c = 1; c < cols; c++) {
      const gx = sx + (sw * c) / cols;
      ctx.beginPath();
      ctx.moveTo(gx, sy);
      ctx.lineTo(gx, sy + sh);
      ctx.stroke();
    }
    for (let r = 1; r < rows; r++) {
      const gy = sy + (sh * r) / rows;
      ctx.beginPath();
      ctx.moveTo(sx, gy);
      ctx.lineTo(sx + sw, gy);
      ctx.stroke();
    }

    // Inner bevel accent
    ctx.globalAlpha = 0.32;
    ctx.strokeRect(sx + 5, sy + 5, Math.max(0, sw - 10), Math.max(0, sh - 10));

    // Glowing neon outline (fast 2-pass fake-bloom — zero per-block shadowBlur!)
    ctx.strokeStyle = pal.squareStroke;
    ctx.globalAlpha = 0.22 + beat * 0.1;
    ctx.lineWidth = 5.4;
    ctx.strokeRect(sx + 1, sy + 1, sw - 2, sh - 2);

    ctx.globalAlpha = 1;
    ctx.lineWidth = 2.4;
    ctx.strokeRect(sx + 1, sy + 1, sw - 2, sh - 2);

    // Bright top cap strip on non-tunnel blocks
    if (ent.style !== 'tunnel') {
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = 0.72;
      ctx.fillRect(sx + 2, sy + 1, sw - 4, 3);
    }

    ctx.restore();
  }

  _drawSpikeUp(ctx, ent, pal, beat) {
    const sx = this.worldToScreenX(ent.x);
    const syBase = this.worldToScreenY(ent.y);
    const sw = ent.w * this.tilePx;
    const sh = ent.h * this.tilePx;
    const tipX = sx + sw * 0.5;
    const tipY = syBase - sh;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(sx + 2, syBase);
    ctx.lineTo(tipX, tipY);
    ctx.lineTo(sx + sw - 2, syBase);
    ctx.closePath();

    ctx.fillStyle = pal.hazardFill;
    ctx.fill();

    // Fast fake-bloom outer glow + sharp neon outline (zero GPU shadowBlur!)
    ctx.strokeStyle = pal.hazardStroke;
    ctx.globalAlpha = 0.24 + beat * 0.12;
    ctx.lineWidth = 5.6;
    ctx.stroke();

    ctx.globalAlpha = 1;
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Inner razor highlight pointing to the tip
    ctx.strokeStyle = 'rgba(255,255,255,0.68)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(tipX, tipY + 6);
    ctx.lineTo(tipX, syBase - 5);
    ctx.stroke();

    ctx.restore();
  }

  _drawSpikeDown(ctx, ent, pal, beat) {
    const sx = this.worldToScreenX(ent.x);
    const syTip = this.worldToScreenY(ent.y);
    const sw = ent.w * this.tilePx;
    const sh = ent.h * this.tilePx;
    const syBase = syTip - sh;
    const tipX = sx + sw * 0.5;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(sx + 2, syBase);
    ctx.lineTo(tipX, syTip);
    ctx.lineTo(sx + sw - 2, syBase);
    ctx.closePath();

    ctx.fillStyle = pal.hazardFill;
    ctx.fill();

    ctx.strokeStyle = pal.hazardStroke;
    ctx.globalAlpha = 0.24 + beat * 0.12;
    ctx.lineWidth = 5.6;
    ctx.stroke();

    ctx.globalAlpha = 1;
    ctx.lineWidth = 2.4;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(tipX, syBase + 5);
    ctx.lineTo(tipX, syTip - 6);
    ctx.stroke();
    ctx.restore();
  }

  _drawDiamond(ctx, ent, pal, beat, t) {
    const cx = this.worldToScreenX(ent.x);
    const cy = this.worldToScreenY(ent.y) + Math.sin(t * 4 + ent.x) * 3;
    const r = ent.w * 0.52 * this.tilePx;

    ctx.save();
    ctx.translate(cx, cy);

    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(r * 0.88, 0);
    ctx.lineTo(0, r);
    ctx.lineTo(-r * 0.88, 0);
    ctx.closePath();

    ctx.fillStyle = pal.hazardFill;
    ctx.fill();

    ctx.strokeStyle = pal.hazardStroke;
    ctx.globalAlpha = 0.26 + beat * 0.12;
    ctx.lineWidth = 6.2;
    ctx.stroke();

    ctx.globalAlpha = 1;
    ctx.lineWidth = 2.6;
    ctx.stroke();

    // Inner bright crystal core
    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = 0.7;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.38);
    ctx.lineTo(r * 0.3, 0);
    ctx.lineTo(0, r * 0.38);
    ctx.lineTo(-r * 0.3, 0);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  _drawStar(ctx, ent, pal, beat, t) {
    const cx = this.worldToScreenX(ent.x);
    const cy = this.worldToScreenY(ent.y);
    const outerR = ent.radius * this.tilePx;
    const innerR = outerR * 0.44;
    const points = 6;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(t * 4.2);
    ctx.shadowColor = pal.hazardStroke;
    ctx.shadowBlur = 14 + beat * 8;

    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = (i * Math.PI) / points;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();

    ctx.fillStyle = pal.hazardFill;
    ctx.fill();
    ctx.strokeStyle = pal.hazardStroke;
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Glowing core
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, innerR * 0.45, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  _drawBeatPillar(ctx, ent, pal, beat, t) {
    const sx = this.worldToScreenX(ent.x);
    const sy = this.worldToScreenY(ent.y + ent.h);
    const sw = ent.w * this.tilePx;
    const sh = ent.h * this.tilePx;

    ctx.save();
    // Dotted vertical beat track
    const cx = sx + sw * 0.5;
    const trackBot = this.worldToScreenY(ent.baseY - ent.ampY);
    const trackTop = this.worldToScreenY(ent.baseY + ent.h + ent.ampY);
    ctx.strokeStyle = pal.hazardStroke;
    ctx.globalAlpha = 0.28 + beat * 0.2;
    ctx.setLineDash([5, 6]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, trackBot);
    ctx.lineTo(cx, trackTop);
    ctx.stroke();
    ctx.setLineDash([]);

    // Pulsing neon laser prism pillar body
    ctx.globalAlpha = 1;
    ctx.shadowColor = pal.hazardStroke;
    ctx.shadowBlur = 14 + beat * 16;
    const grad = ctx.createLinearGradient(sx, sy, sx + sw, sy + sh);
    grad.addColorStop(0, pal.hazardStroke);
    grad.addColorStop(0.5, '#3b0724');
    grad.addColorStop(1, pal.hazardStroke);
    ctx.fillStyle = grad;
    this._roundedRect(ctx, sx + 2, sy + 2, sw - 4, sh - 4, 6);
    ctx.fill();

    ctx.strokeStyle = beat > 0.45 ? '#ffffff' : pal.hazardStroke;
    ctx.lineWidth = 2.4 + beat * 1.4;
    ctx.stroke();

    // Inner beat-reactive equalizer bands across the pillar
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = 0.4 + beat * 0.55;
    const stripes = Math.max(2, Math.floor(ent.h * 2));
    for (let i = 0; i < stripes; i++) {
      const ly = sy + 6 + ((sh - 12) * i) / stripes;
      ctx.fillRect(sx + 6, ly, sw - 12, 2.5);
    }

    // Small pointed laser caps on top & bottom
    ctx.globalAlpha = 0.95;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(cx, sy - 4);
    ctx.lineTo(cx + 5, sy + 4);
    ctx.lineTo(cx - 5, sy + 4);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(cx, sy + sh + 4);
    ctx.lineTo(cx + 5, sy + sh - 4);
    ctx.lineTo(cx - 5, sy + sh - 4);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  _drawCoin(ctx, ent, beat, t) {
    if (this.engine.collectedCoinIds.has(ent.id)) return;
    const cx = this.worldToScreenX(ent.x);
    const cy = this.worldToScreenY(ent.y) + Math.sin(t * 4.5 + ent.x) * 4;
    const r = (ent.radius || 0.62) * this.tilePx * (1 + beat * 0.1);
    const saved = this.engine.getLevelStats(this.engine.level.id).coins?.[ent.coinIndex];
    const mainColor = saved ? '#00f5ff' : '#ffde59';

    ctx.save();
    ctx.translate(cx, cy);

    // Outer radiant halo
    const halo = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 1.6);
    halo.addColorStop(0, saved ? 'rgba(0,245,255,0.45)' : 'rgba(255,222,89,0.5)');
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.6, 0, Math.PI * 2);
    ctx.fill();

    // Rotating sparkle ring
    ctx.save();
    ctx.rotate(t * 3.2);
    ctx.strokeStyle = mainColor;
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Faceted 3D spinning coin body
    const spinScaleX = 0.55 + 0.45 * Math.abs(Math.cos(t * 3.0 + ent.coinIndex));
    ctx.scale(spinScaleX, 1);
    ctx.shadowColor = mainColor;
    ctx.shadowBlur = 18;
    ctx.fillStyle = saved ? '#0c3a52' : '#4a3200';
    ctx.strokeStyle = mainColor;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.85, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Inner bright 4-point Prism star emblem
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const rad = i % 2 === 0 ? r * 0.52 : r * 0.2;
      const a = (i * Math.PI) / 4 - Math.PI / 2;
      const px = Math.cos(a) * rad;
      const py = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  _drawCircle(ctx, ent, pal, beat, t) {
    const cx = this.worldToScreenX(ent.x);
    const cy = this.worldToScreenY(ent.y);
    const triggered = this.engine.triggeredCircles.has(ent.id);
    const baseR = ent.radius * this.tilePx * (1 + beat * 0.08);
    const speedMode = ent.speedKey ? SPEED_MODES[ent.speedKey] : null;
    const color = triggered ? '#39ff14' : speedMode ? speedMode.color : pal.circleColor;

    ctx.save();
    ctx.translate(cx, cy);

    // Translucent glow disc (open center so it clearly reads as jump-THROUGH!)
    const grad = ctx.createRadialGradient(0, 0, baseR * 0.2, 0, 0, baseR * 1.4);
    grad.addColorStop(0, 'rgba(255,255,255,0.1)');
    grad.addColorStop(0.65, triggered ? 'rgba(57,255,20,0.24)' : speedMode ? 'rgba(255,42,133,0.22)' : 'rgba(255,183,3,0.18)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, baseR * 1.4, 0, Math.PI * 2);
    ctx.fill();

    // Outer rotating dashed ring
    ctx.save();
    ctx.rotate(t * (speedMode ? 4.0 : 2.4));
    ctx.strokeStyle = color;
    ctx.lineWidth = speedMode ? 2.6 : 2.2;
    ctx.setLineDash([8, 7]);
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.arc(0, 0, baseR * 1.14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Main bright glowing jump-through ring
    ctx.shadowColor = color;
    ctx.shadowBlur = 16 + beat * 10;
    ctx.strokeStyle = color;
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.arc(0, 0, baseR * 0.82, 0, Math.PI * 2);
    ctx.stroke();

    // Crisp white inner rim
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.4;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.arc(0, 0, baseR * 0.56, 0, Math.PI * 2);
    ctx.stroke();

    if (speedMode) {
      // Speed-Change Jump Circle: draw forward speed chevrons inside + crisp speed tag!
      const count = Math.min(speedMode.chevrons, 5);
      const spacing = count >= 4 ? baseR * (0.98 / count) : baseR * 0.26;
      const chevHalfW = count >= 4 ? baseR * 0.075 : baseR * 0.12;
      const chevHalfH = count >= 4 ? baseR * 0.17 : baseR * 0.22;
      const startX = -((count - 1) * spacing) * 0.5;
      const pulseX = Math.sin(t * 9) * 2;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = count >= 4 ? 1.8 : 2.4;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (let i = 0; i < count; i++) {
        const ox = startX + i * spacing + pulseX;
        ctx.beginPath();
        ctx.moveTo(ox - chevHalfW, -chevHalfH);
        ctx.lineTo(ox + chevHalfW * 0.85, 0);
        ctx.lineTo(ox - chevHalfW, chevHalfH);
        ctx.stroke();
      }
      ctx.font = '700 10px Orbitron, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = color;
      this._drawUprightText(ctx, speedMode.label.split(' ')[0], 0, -baseR * 1.32);
    } else {
      // Subtle upward jump chevron inside the circle
      const bob = Math.sin(t * 6) * 2.5;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-baseR * 0.24, baseR * 0.1 + bob);
      ctx.lineTo(0, -baseR * 0.16 + bob);
      ctx.lineTo(baseR * 0.24, baseR * 0.1 + bob);
      ctx.stroke();
    }

    ctx.restore();
  }

  _drawBouncePad(ctx, ent, pal, t) {
    const sx = this.worldToScreenX(ent.x);
    const sy = this.worldToScreenY(ent.y);
    const sw = ent.w * this.tilePx;
    const sh = ent.h * this.tilePx;

    ctx.save();
    ctx.shadowColor = '#00f5ff';
    ctx.shadowBlur = 16;
    ctx.fillStyle = '#00f5ff';
    ctx.beginPath();
    ctx.ellipse(sx + sw * 0.5, sy - 3, sw * 0.48, sh * 0.55, 0, Math.PI, 0);
    ctx.fill();

    // Animated rising neon chevrons above pad
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    for (let i = 0; i < 2; i++) {
      const phase = ((t * 2.5 + i * 0.5) % 1);
      const cy = sy - 8 - phase * this.tilePx * 0.7;
      ctx.globalAlpha = 1 - phase;
      ctx.beginPath();
      ctx.moveTo(sx + sw * 0.25, cy + 6);
      ctx.lineTo(sx + sw * 0.5, cy);
      ctx.lineTo(sx + sw * 0.75, cy + 6);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawSpeedPad(ctx, ent, beat, t) {
    const mode = SPEED_MODES[ent.speedKey] || SPEED_MODES.fast;
    const sx = this.worldToScreenX(ent.x);
    const sy = this.worldToScreenY(ent.y);
    const sw = ent.w * this.tilePx;
    const sh = ent.h * this.tilePx;

    ctx.save();
    // Glowing angled launch ramp pad
    ctx.shadowColor = mode.color;
    ctx.shadowBlur = 16 + beat * 8;
    ctx.fillStyle = mode.color;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + sw * 0.15, sy - sh * 0.72);
    ctx.lineTo(sx + sw * 0.92, sy - sh * 1.15);
    ctx.lineTo(sx + sw, sy);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Animated rising + forward speed chevrons above the pad
    const count = Math.min(mode.chevrons, 5);
    const phase = (t * 3.2) % 1;
    const baseY = sy - sh - 8 - phase * this.tilePx * 0.55;
    ctx.globalAlpha = 1 - phase * 0.85;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = count >= 4 ? 2.0 : 2.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const spacing = count >= 4 ? 6.5 : 9;
    const chevW = count >= 4 ? 3 : 4;
    const chevH = count >= 4 ? 4 : 5;
    const startX = sx + sw * 0.5 - ((count - 1) * spacing) * 0.5;
    for (let i = 0; i < count; i++) {
      const cx = startX + i * spacing;
      ctx.beginPath();
      ctx.moveTo(cx - chevW, baseY + chevH);
      ctx.lineTo(cx + chevW * 0.75, baseY);
      ctx.lineTo(cx - chevW, baseY - chevH);
      ctx.stroke();
    }

    // Compact speed multiplier tag above pad
    ctx.globalAlpha = 0.95;
    ctx.shadowBlur = 8;
    ctx.font = '700 10px Orbitron, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = mode.color;
    this._drawUprightText(ctx, mode.label.split(' ')[0], sx + sw * 0.5, sy - sh - 22);

    ctx.restore();
  }

  _drawSpeedPortal(ctx, ent, beat, t) {
    const mode = SPEED_MODES[ent.speedKey] || SPEED_MODES.fast;
    const cx = this.worldToScreenX(ent.x + ent.w * 0.5);
    const cy = this.worldToScreenY(ent.y + ent.h * 0.5);
    const r = this.tilePx * 0.82;

    ctx.save();
    ctx.translate(cx, cy);

    // Subtle vertical energy beam
    const beamH = ent.h * this.tilePx;
    const grad = ctx.createLinearGradient(0, -beamH * 0.5, 0, beamH * 0.5);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(0.5, mode.color);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.25 + beat * 0.12;
    ctx.fillStyle = grad;
    ctx.fillRect(-r * 0.28, -beamH * 0.5, r * 0.56, beamH);

    // Animated GD-style forward chevrons (> / >> / >>> / up to 6 glyphs + exact Nx label)
    const count = Math.min(mode.chevrons, 6);
    const spacing = count >= 4 ? r * (1.35 / count) : r * 0.42;
    const chevW = count >= 4 ? r * 0.16 : r * 0.26;
    const chevH = count >= 4 ? r * 0.38 : r * 0.52;
    const startX = -((count - 1) * spacing) * 0.5;
    ctx.shadowColor = mode.color;
    ctx.shadowBlur = 16 + beat * 8;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (let i = 0; i < count; i++) {
      const pulse = 0.55 + 0.45 * Math.sin(t * 8 - i * 1.1);
      const ox = startX + i * spacing;
      ctx.globalAlpha = pulse;
      ctx.strokeStyle = mode.color;
      ctx.lineWidth = count >= 4 ? 4.4 : 6;
      ctx.beginPath();
      ctx.moveTo(ox - chevW, -chevH);
      ctx.lineTo(ox + chevW * 0.85, 0);
      ctx.lineTo(ox - chevW, chevH);
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = count >= 4 ? 1.5 : 2;
      ctx.stroke();
    }

    // Speed badge text
    ctx.globalAlpha = 0.95;
    ctx.font = '900 11px Orbitron, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    this._drawUprightText(ctx, mode.label.split(' ')[0], 0, -r * 0.78);

    ctx.restore();
  }

  _drawModePortal(ctx, ent, beat, t) {
    const mode = ent.mode || 'spider';
    const isSpider = mode === 'spider';
    const isWave = mode === 'wave';
    const isBall = mode === 'ball';
    const isSerrated = mode === 'serrated_ball';
    const isSwing = mode === 'swing';
    const isShip = mode === 'ship';
    const isUfo = mode === 'ufo';
    const primary = isSpider
      ? '#c77dff'
      : isWave
        ? '#39ff14'
        : isBall
          ? '#ff2a85'
          : isSerrated
            ? '#ff1e56'
            : isSwing
              ? '#00f5d4'
              : isShip
                ? '#ffbe0b'
                : isUfo
                  ? '#ff9e00'
                  : '#00f5ff';
    const secondary = isSpider
      ? '#ff2a85'
      : isWave
        ? '#00f5ff'
        : isBall
          ? '#ffb703'
          : isSerrated
            ? '#ffde59'
            : isSwing
              ? '#ff6b35'
              : isShip
                ? '#ff5500'
                : isUfo
                  ? '#00f5ff'
                  : '#39ff14';
    const cx = this.worldToScreenX(ent.x + ent.w * 0.5);
    const cy = this.worldToScreenY(ent.y + ent.h * 0.5);
    const rx = this.tilePx * 0.54;
    const ry = ent.h * this.tilePx * 0.48;

    ctx.save();
    ctx.translate(cx, cy);

    // Outer glowing portal arch
    ctx.shadowColor = primary;
    ctx.shadowBlur = 22 + beat * 10;
    ctx.strokeStyle = primary;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Inner counter-pulsing portal ring
    ctx.strokeStyle = secondary;
    ctx.lineWidth = 2.6;
    ctx.setLineDash([10, 7]);
    ctx.lineDashOffset = -t * 60;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx * 0.72, ry * 0.82, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Translucent interior aura
    const aura = ctx.createRadialGradient(0, 0, 2, 0, 0, ry * 0.8);
    aura.addColorStop(
      0,
      isSpider
        ? 'rgba(199,125,255,0.45)'
        : isWave
          ? 'rgba(57,255,20,0.42)'
          : isBall
            ? 'rgba(255,42,133,0.45)'
            : isSerrated
              ? 'rgba(255,30,86,0.48)'
              : isSwing
                ? 'rgba(0,245,212,0.45)'
                : isShip
                  ? 'rgba(255,190,11,0.45)'
                  : isUfo
                    ? 'rgba(255,158,0,0.45)'
                    : 'rgba(0,245,255,0.45)'
    );
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx * 0.9, ry * 0.9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Crisp upright mode badge label at top
    ctx.shadowBlur = 10;
    ctx.font = '900 11px Orbitron, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    const labelText = isSpider
      ? 'SPIDER'
      : isWave
        ? 'WAVE'
        : isBall
          ? 'BALL'
          : isSerrated
            ? 'SERRATED'
            : isSwing
              ? 'SWING'
              : isShip
                ? 'SHIP'
                : isUfo
                  ? 'UFO'
                  : 'CUBE';
    this._drawUprightText(ctx, labelText, 0, -ry - 10);

    // Mini glyph inside portal
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    if (isSpider) {
      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      for (const s of [-1, 1]) {
        for (const dy of [-5, 0, 5]) {
          ctx.beginPath();
          ctx.moveTo(s * 6, dy * 0.5);
          ctx.lineTo(s * 13, dy - 2);
          ctx.lineTo(s * 15, dy + 4);
          ctx.stroke();
        }
      }
    } else if (isWave) {
      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.moveTo(12, 0);
      ctx.lineTo(-9, -8);
      ctx.lineTo(-5, 0);
      ctx.lineTo(-9, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (isBall) {
      ctx.save();
      ctx.rotate(t * 3.5);
      ctx.fillStyle = primary;
      ctx.beginPath();
      for (let i = 0; i < 12; i++) {
        const rad = i % 2 === 0 ? 11 : 7;
        const a = (i * Math.PI) / 6;
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else if (isSwing) {
      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.arc(0, 0, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Top & bottom thruster flames
      ctx.fillStyle = secondary;
      ctx.fillRect(-9, -12, 7, 4);
      ctx.fillRect(-9, 8, 7, 4);
    } else if (isShip) {
      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.moveTo(12, 1);
      ctx.lineTo(2, -6);
      ctx.lineTo(-10, -4);
      ctx.lineTo(-7, 6);
      ctx.lineTo(7, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = secondary;
      ctx.fillRect(-13, -1, 5, 4);
    } else if (isUfo) {
      ctx.fillStyle = secondary;
      ctx.beginPath();
      ctx.arc(0, -1, 6, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.ellipse(0, 3, 12, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (isSerrated) {
      ctx.save();
      ctx.rotate(t * 7);
      ctx.fillStyle = primary;
      ctx.beginPath();
      for (let i = 0; i < 20; i++) {
        const rad = i % 2 === 0 ? 12 : 6.5;
        const a = (i * Math.PI) / 10;
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else {
      ctx.fillStyle = primary;
      ctx.fillRect(-7, -7, 14, 14);
      ctx.strokeRect(-7, -7, 14, 14);
    }

    ctx.restore();
  }

  _drawMirrorPortal(ctx, ent, beat, t) {
    const toLeft = ent.mirrorDir === -1;
    const primary = toLeft ? '#ff6b35' : '#00f5ff';
    const secondary = toLeft ? '#ff2a85' : '#39ff14';
    const cx = this.worldToScreenX(ent.x + ent.w * 0.5);
    const cy = this.worldToScreenY(ent.y + ent.h * 0.5);
    const rx = this.tilePx * 0.56;
    const ry = ent.h * this.tilePx * 0.48;

    ctx.save();
    ctx.translate(cx, cy);

    // Tall diamond-beveled mirror portal frame
    ctx.shadowColor = primary;
    ctx.shadowBlur = 24 + beat * 12;
    ctx.strokeStyle = primary;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(0, -ry);
    ctx.lineTo(rx, -ry * 0.52);
    ctx.lineTo(rx, ry * 0.52);
    ctx.lineTo(0, ry);
    ctx.lineTo(-rx, ry * 0.52);
    ctx.lineTo(-rx, -ry * 0.52);
    ctx.closePath();
    ctx.stroke();

    // Inner counter-rotating dashed mirror glow
    ctx.strokeStyle = secondary;
    ctx.lineWidth = 2.4;
    ctx.setLineDash([9, 6]);
    ctx.lineDashOffset = (toLeft ? 1 : -1) * t * 75;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx * 0.65, ry * 0.78, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Animated R<->L directional arrows inside the portal (drawn upright!)
    ctx.save();
    if (this._currentFlipX < 0) ctx.scale(-1, 1);
    const dir = toLeft ? -1 : 1;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = -1; i <= 1; i++) {
      const shift = (((t * 2.6 + (i + 1) * 0.33) % 1) - 0.5) * 14 * dir;
      const ay = i * 24;
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.moveTo(shift - 5 * dir, ay - 7);
      ctx.lineTo(shift + 5 * dir, ay);
      ctx.lineTo(shift - 5 * dir, ay + 7);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.font = '900 12px Orbitron, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = primary;
    ctx.fillText(toLeft ? '◀ L' : 'R ▶', 0, -ry - 10);
    ctx.restore();

    ctx.restore();
  }

  _drawGravityPortal(ctx, ent, beat, t) {
    const inverted = ent.gravityDir === -1;
    const primary = inverted ? '#ffb703' : '#00f5ff';
    const secondary = inverted ? '#ff2a85' : '#4cc9f0';
    const cx = this.worldToScreenX(ent.x + ent.w * 0.5);
    const cy = this.worldToScreenY(ent.y + ent.h * 0.5);
    const rx = this.tilePx * 0.48;
    const ry = ent.h * this.tilePx * 0.46;

    ctx.save();
    ctx.translate(cx, cy);

    ctx.shadowColor = primary;
    ctx.shadowBlur = 20 + beat * 10;
    ctx.strokeStyle = primary;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = secondary;
    ctx.lineWidth = 2.2;
    ctx.setLineDash([8, 6]);
    ctx.lineDashOffset = (inverted ? -1 : 1) * t * 65;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx * 0.68, ry * 0.8, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Animated directional gravity arrows inside the portal
    const dirScreen = inverted ? -1 : 1;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = -1; i <= 1; i++) {
      const bob = ((t * 2.4 + i * 0.33) % 1) * 14 * dirScreen;
      const ay = i * 18 + bob - 7 * dirScreen;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.moveTo(-7, ay - 5 * dirScreen);
      ctx.lineTo(0, ay + 4 * dirScreen);
      ctx.lineTo(7, ay - 5 * dirScreen);
      ctx.stroke();
    }

    ctx.globalAlpha = 0.95;
    ctx.font = '900 10px Orbitron, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = primary;
    this._drawUprightText(ctx, inverted ? 'FLIP ▲' : 'NORM ▼', 0, -ry - 9);

    ctx.restore();
  }

  _drawJumpMarker(ctx, ent, pal, beat, t) {
    const cx = this.worldToScreenX(ent.x);
    const sy = this.worldToScreenY(ent.y);
    const pulse = 0.65 + 0.35 * Math.sin(t * 7 + ent.x);
    const bob = Math.sin(t * 6 + ent.x) * 3;
    const sz = this.tilePx * 0.24;

    ctx.save();
    ctx.translate(cx, sy - this.tilePx * 0.34 + bob);
    ctx.shadowColor = '#00f5ff';
    ctx.shadowBlur = 10 + beat * 6;
    ctx.strokeStyle = '#00f5ff';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Double sleek rising neon takeoff chevrons
    for (let i = 0; i < 2; i++) {
      const oy = i * 7;
      ctx.globalAlpha = (i === 0 ? 0.92 : 0.48) * pulse;
      ctx.beginPath();
      ctx.moveTo(-sz, oy + sz * 0.55);
      ctx.lineTo(0, oy - sz * 0.45);
      ctx.lineTo(sz, oy + sz * 0.55);
      ctx.stroke();
    }

    // Subtle glowing takeoff dot on the surface below
    ctx.globalAlpha = 0.7 * pulse;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, this.tilePx * 0.28 - bob, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawGate(ctx, ent, pal, t) {
    const sx = this.worldToScreenX(ent.x + ent.w * 0.5);
    const syBot = this.worldToScreenY(0);
    const syTop = this.worldToScreenY(ent.h);
    const reached = this.engine.triggeredGates.has(ent.id);

    ctx.save();
    const grad = ctx.createLinearGradient(sx, syTop, sx, syBot);
    if (reached) {
      grad.addColorStop(0, 'rgba(57,255,20,0)');
      grad.addColorStop(0.5, 'rgba(57,255,20,0.75)');
      grad.addColorStop(1, 'rgba(0,245,255,0.85)');
    } else {
      grad.addColorStop(0, 'rgba(0,245,255,0)');
      grad.addColorStop(0.5, 'rgba(0,245,255,0.62)');
      grad.addColorStop(1, 'rgba(255,42,133,0.82)');
    }

    ctx.strokeStyle = grad;
    ctx.lineWidth = reached ? 4.5 : 4;
    ctx.setLineDash([12, 8]);
    ctx.lineDashOffset = -t * 70;
    ctx.beginPath();
    ctx.moveTo(sx, syBot);
    ctx.lineTo(sx, syTop);
    ctx.stroke();
    ctx.setLineDash([]);

    // Glowing Checkpoint Diamond emblem right on the color-change line!
    const badgeY = this.worldToScreenY(4.95) + Math.sin(t * 4.5 + ent.x) * 3;
    const dr = this.tilePx * 0.22;
    const badgeColor = reached ? '#39ff14' : '#00f5ff';
    ctx.shadowColor = badgeColor;
    ctx.shadowBlur = 14;
    ctx.fillStyle = reached ? 'rgba(57,255,20,0.45)' : 'rgba(0,245,255,0.25)';
    ctx.strokeStyle = badgeColor;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(sx, badgeY - dr * 1.3);
    ctx.lineTo(sx + dr, badgeY);
    ctx.lineTo(sx, badgeY + dr * 1.3);
    ctx.lineTo(sx - dr, badgeY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.font = '700 9px Orbitron, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = badgeColor;
    this._drawUprightText(ctx, reached ? 'SAVED' : 'CP', sx, badgeY - dr * 1.65);

    ctx.restore();
  }

  _drawFinishPortal(ctx, ent, pal, beat, t) {
    const cx = this.worldToScreenX(ent.x + ent.w * 0.5);
    const cy = this.worldToScreenY(2.6);
    const rx = this.tilePx * 0.85;
    const ry = this.tilePx * 2.55;

    ctx.save();
    ctx.translate(cx, cy);

    // Swirling vortex rings
    for (let i = 3; i >= 0; i--) {
      const scale = 0.35 + i * 0.24 + Math.sin(t * 5 - i) * 0.04;
      ctx.strokeStyle = i % 2 === 0 ? '#39ff14' : '#00f5ff';
      ctx.lineWidth = 3.5;
      ctx.shadowColor = ctx.strokeStyle;
      ctx.shadowBlur = 18 + beat * 10;
      ctx.globalAlpha = 0.45 + (3 - i) * 0.16;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx * scale, ry * scale, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Bright center core
    const core = ctx.createRadialGradient(0, 0, 2, 0, 0, rx * 0.9);
    core.addColorStop(0, '#ffffff');
    core.addColorStop(0.5, 'rgba(57,255,20,0.45)');
    core.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry * 0.9, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  _drawGhostRunner(ctx, t) {
    const eng = this.engine;

    // 1. Previous Best % Vertical Milestone Line in World Space
    if (eng.prevBestNormal >= 5 && eng.prevBestNormal < 100) {
      const bx = this.worldToScreenX(eng.prevBestX);
      if (bx > -40 && bx < this.width + 40) {
        const floorY = this.worldToScreenY(0);
        const topY = this.worldToScreenY(6.2);
        ctx.save();
        ctx.strokeStyle = '#39ff14';
        ctx.globalAlpha = 0.55;
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.moveTo(bx, floorY);
        ctx.lineTo(bx, topY);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.globalAlpha = 0.9;
        ctx.fillStyle = 'rgba(8, 12, 28, 0.85)';
        ctx.strokeStyle = '#39ff14';
        ctx.lineWidth = 1.5;
        this._roundedRect(ctx, bx - 42, topY - 24, 84, 22, 6);
        ctx.fill();
        ctx.stroke();

        ctx.font = '700 10px Orbitron, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#39ff14';
        this._drawUprightText(ctx, `BEST ${eng.prevBestNormal}%`, bx, topY - 9);
        ctx.restore();
      }
    }

    // 2. Translucent Holographic Ghost Avatar & Dotted Path of Previous Best Run
    const samples = eng.ghostSamples;
    if (!samples || samples.length < 2) return;

    // Subtle dotted ghost trajectory line nearby
    ctx.save();
    ctx.strokeStyle = 'rgba(0, 245, 255, 0.25)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    let started = false;
    for (let i = 0; i < samples.length; i++) {
      const sx = this.worldToScreenX(samples[i][1] + PHYSICS.PLAYER_W * 0.5);
      if (sx < -60 || sx > this.width + 60) continue;
      const sy = this.worldToScreenY(samples[i][2] + PHYSICS.PLAYER_H * 0.5);
      if (!started) {
        ctx.moveTo(sx, sy);
        started = true;
      } else {
        ctx.lineTo(sx, sy);
      }
    }
    if (started) ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    const ghost = eng.getGhostStateAtTime(eng.time);
    if (!ghost) return;

    const gx = this.worldToScreenX(ghost.x + PHYSICS.PLAYER_W * 0.5);
    const gy = this.worldToScreenY(ghost.y + PHYSICS.PLAYER_H * 0.5);
    if (gx < -60 || gx > this.width + 60) return;

    const sz = PHYSICS.PLAYER_W * this.tilePx * 0.96;
    const half = sz * 0.5;
    ctx.save();
    ctx.translate(gx, gy);
    ctx.globalAlpha = 0.34 + 0.08 * Math.sin(t * 8);
    ctx.strokeStyle = '#00f5ff';
    ctx.fillStyle = 'rgba(0, 245, 255, 0.16)';
    ctx.lineWidth = 2;
    ctx.shadowColor = '#00f5ff';
    ctx.shadowBlur = 12;

    if (ghost.mode === 'wave') {
      ctx.beginPath();
      ctx.moveTo(half * 0.9, 0);
      ctx.lineTo(-half * 0.7, -half * 0.65);
      ctx.lineTo(-half * 0.35, 0);
      ctx.lineTo(-half * 0.7, half * 0.65);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (ghost.mode === 'ship') {
      ctx.scale(1, ghost.gravityDir);
      ctx.beginPath();
      ctx.moveTo(half * 0.95, half * 0.08);
      ctx.lineTo(half * 0.2, -half * 0.5);
      ctx.lineTo(-half * 0.85, -half * 0.34);
      ctx.lineTo(-half * 0.65, half * 0.42);
      ctx.lineTo(half * 0.45, half * 0.44);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (ghost.mode === 'ufo') {
      ctx.scale(1, ghost.gravityDir);
      ctx.beginPath();
      ctx.ellipse(0, half * 0.14, half * 0.92, half * 0.34, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -half * 0.04, half * 0.45, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (ghost.mode === 'spider' || ghost.mode === 'ball' || ghost.mode === 'swing' || ghost.mode === 'serrated_ball') {
      ctx.scale(1, ghost.gravityDir);
      ctx.beginPath();
      ctx.arc(0, 0, half * 0.72, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      this._roundedRect(ctx, -half, -half, sz, sz, sz * 0.14);
      ctx.fill();
      ctx.stroke();
    }

    ctx.shadowBlur = 0;
    ctx.globalAlpha = 0.65;
    ctx.font = '700 9px Orbitron, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#00f5ff';
    this._drawUprightText(ctx, 'GHOST', 0, -half - 6);
    ctx.restore();
  }

  _drawWaveTrail(ctx, pal) {
    const wt = this.engine.waveTrail;
    if (!wt || wt.length < 2) return;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'miter';

    // Outer neon electric zigzag beam
    ctx.shadowColor = '#39ff14';
    ctx.shadowBlur = 16;
    ctx.strokeStyle = '#39ff14';
    ctx.lineWidth = Math.max(6, this.tilePx * 0.24);
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    for (let i = 0; i < wt.length; i++) {
      const sx = this.worldToScreenX(wt[i].x);
      const sy = this.worldToScreenY(wt[i].y);
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.stroke();

    // Razor-sharp glowing white core zigzag line
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(2.2, this.tilePx * 0.085);
    ctx.globalAlpha = 0.95;
    ctx.stroke();

    ctx.restore();
  }

  _drawTrail(ctx, pal) {
    const trail = this.engine.trail;
    if (trail.length < 2) return;

    ctx.save();
    for (let i = 1; i < trail.length; i++) {
      const a = trail[i - 1];
      const b = trail[i];
      const frac = i / trail.length;
      const isWarpSegment = a.warpStart && b.warpEnd;
      const speedMode = b.speedKey && b.speedKey !== 'normal' ? SPEED_MODES[b.speedKey] : null;
      ctx.strokeStyle = isWarpSegment
        ? '#ffffff'
        : b.charge
          ? pal.circleColor
          : speedMode
            ? speedMode.color
            : pal.playerPrimary;
      ctx.globalAlpha = isWarpSegment ? frac * 0.92 : frac * 0.55;
      ctx.lineWidth = isWarpSegment ? this.tilePx * 0.22 * frac : this.tilePx * 0.44 * frac;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(this.worldToScreenX(a.x), this.worldToScreenY(a.y));
      ctx.lineTo(this.worldToScreenX(b.x), this.worldToScreenY(b.y));
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawSpiderWarps(ctx, t) {
    const warps = this.engine.spiderWarps;
    if (!warps || warps.length === 0) return;

    ctx.save();
    for (const w of warps) {
      const alpha = Math.max(0, w.life / w.maxLife);
      const sx = this.worldToScreenX(w.x);
      const syFrom = this.worldToScreenY(w.yFrom);
      const syTo = this.worldToScreenY(w.yTo);
      const span = Math.abs(syTo - syFrom);
      if (span < 2) continue;

      ctx.save();
      // 1. Wide outer neon laser aura
      ctx.shadowColor = w.color;
      ctx.shadowBlur = 22 * alpha;
      ctx.strokeStyle = w.color;
      ctx.globalAlpha = alpha * 0.65;
      ctx.lineWidth = this.tilePx * (0.34 * alpha + 0.08);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sx, syFrom);
      ctx.lineTo(sx, syTo);
      ctx.stroke();

      // 2. Crisp blazing white inner core beam
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#ffffff';
      ctx.globalAlpha = alpha * 0.95;
      ctx.lineWidth = Math.max(2, this.tilePx * 0.1 * alpha);
      ctx.beginPath();
      ctx.moveTo(sx, syFrom);
      ctx.lineTo(sx, syTo);
      ctx.stroke();

      // 3. Directional energy chevrons along the vertical warp beam (pointing up or down!)
      const chevCount = Math.max(2, Math.min(6, Math.floor(span / (this.tilePx * 0.72))));
      const progress = 1 - alpha;
      ctx.strokeStyle = w.accent || '#ffffff';
      ctx.globalAlpha = alpha * 0.9;
      ctx.lineWidth = 2.4;
      const chevW = this.tilePx * 0.24;
      const chevH = this.tilePx * 0.15;
      const screenDir = w.dir === 1 ? -1 : 1;
      for (let i = 0; i < chevCount; i++) {
        const frac = (i + 0.35 + progress * 0.55) / (chevCount + 0.3);
        if (frac > 0.96) continue;
        const cy = syFrom + (syTo - syFrom) * frac;
        ctx.beginPath();
        ctx.moveTo(sx - chevW, cy - screenDir * chevH);
        ctx.lineTo(sx, cy + screenDir * chevH);
        ctx.lineTo(sx + chevW, cy - screenDir * chevH);
        ctx.stroke();
      }

      // 4. Glowing departure & arrival anchor rings
      ctx.strokeStyle = w.color;
      ctx.globalAlpha = alpha * 0.85;
      ctx.lineWidth = 2.2;
      const rFrom = this.tilePx * (0.18 + (1 - alpha) * 0.28);
      const rTo = this.tilePx * (0.24 + (1 - alpha) * 0.42);
      ctx.beginPath();
      ctx.ellipse(sx, syFrom, rFrom * 1.3, rFrom * 0.45, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(sx, syTo, rTo * 1.3, rTo * 0.45, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.restore();
    }
    ctx.restore();
  }

  _drawSpeedLines(ctx, t) {
    const mult = this.engine.player.speedMult;
    const mode = SPEED_MODES[this.engine.player.speedKey] || SPEED_MODES.fast;
    const intensity = Math.min(1.5, (mult - 1.15) * 2.5);
    ctx.save();
    ctx.strokeStyle = mode.color;
    ctx.lineWidth = mult >= 2.0 ? 2.4 : mult >= 1.65 ? 2.0 : 1.6;
    const count = mult >= 2.0 ? 28 : mult >= 1.65 ? 18 : 12;
    for (let i = 0; i < count; i++) {
      const band = i < count / 2 ? 0.06 + (i / (count / 2)) * 0.28 : 0.68 + ((i - count / 2) / (count / 2)) * 0.26;
      const y = this.height * band;
      const len = (mult >= 2.0 ? 110 : 70) + (i * 37) % 160;
      const speed = 820 * mult + (i * 95);
      const x = this.width - (((t * speed + i * 211) % (this.width + len + 120)) - 60);
      ctx.globalAlpha = Math.min(0.55, (0.14 + (i % 3) * 0.06) * intensity);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + len, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawPlayer(ctx, pal, beat, t) {
    const p = this.engine.player;
    if (p.mode === 'spider') {
      this._drawSpiderAvatar(ctx, pal, beat, t);
      return;
    }
    if (p.mode === 'wave') {
      this._drawWaveAvatar(ctx, pal, beat, t);
      return;
    }
    if (p.mode === 'ball') {
      this._drawBallAvatar(ctx, pal, beat, t);
      return;
    }
    if (p.mode === 'serrated_ball') {
      this._drawSerratedBallAvatar(ctx, pal, beat, t);
      return;
    }
    if (p.mode === 'swing') {
      this._drawSwingAvatar(ctx, pal, beat, t);
      return;
    }
    if (p.mode === 'ship') {
      this._drawShipAvatar(ctx, pal, beat, t);
      return;
    }
    if (p.mode === 'ufo') {
      this._drawUfoAvatar(ctx, pal, beat, t);
      return;
    }
    const cx = this.worldToScreenX(p.x + PHYSICS.PLAYER_W * 0.5);
    const cy = this.worldToScreenY(p.y + PHYSICS.PLAYER_H * 0.5);
    const size = PHYSICS.PLAYER_W * this.tilePx * 1.06;
    const half = size * 0.5;

    ctx.save();
    ctx.translate(cx, cy);

    // If holding a refreshed Ring Jump Charge, draw an orbiting golden/cyan energy halo!
    if (p.ringCharge > 0) {
      ctx.save();
      ctx.rotate(t * 7);
      ctx.strokeStyle = pal.circleColor;
      ctx.lineWidth = 2.6;
      ctx.shadowColor = pal.circleColor;
      ctx.shadowBlur = 14;
      ctx.setLineDash([9, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.78, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.scale(p.scaleX, p.scaleY);
    ctx.rotate(p.rotation);

    // Outer neon glow cube
    ctx.shadowColor = pal.playerPrimary;
    ctx.shadowBlur = 18 + beat * 8;
    ctx.fillStyle = '#0a0e29';
    ctx.strokeStyle = pal.playerPrimary;
    ctx.lineWidth = 3.2;

    this._roundedRect(ctx, -half, -half, size, size, size * 0.14);
    ctx.fill();
    ctx.stroke();

    // Inner selectable avatar geometric pattern (7 skins, 3 unlockable via Prism Coins!)
    ctx.shadowBlur = 0;
    const skin = this.engine.skin % 7;
    if (skin === 0) {
      // Prism Core
      ctx.fillStyle = pal.playerSecondary;
      ctx.fillRect(-half * 0.48, -half * 0.48, half * 0.96, half * 0.96);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-half * 0.2, -half * 0.2, half * 0.4, half * 0.4);
    } else if (skin === 1) {
      // Cyber Cross
      ctx.strokeStyle = pal.playerSecondary;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-half * 0.55, 0);
      ctx.lineTo(half * 0.55, 0);
      ctx.moveTo(0, -half * 0.55);
      ctx.lineTo(0, half * 0.55);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, half * 0.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (skin === 2) {
      // Neon Diamond
      ctx.fillStyle = pal.playerSecondary;
      ctx.beginPath();
      ctx.moveTo(0, -half * 0.62);
      ctx.lineTo(half * 0.62, 0);
      ctx.lineTo(0, half * 0.62);
      ctx.lineTo(-half * 0.62, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.8;
      ctx.stroke();
    } else if (skin === 3) {
      // Pulse Circuit (stylized visor eyes!)
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-half * 0.52, -half * 0.34, half * 0.34, half * 0.3);
      ctx.fillRect(half * 0.18, -half * 0.34, half * 0.34, half * 0.3);
      ctx.fillStyle = pal.playerSecondary;
      ctx.fillRect(-half * 0.46, half * 0.22, half * 0.92, half * 0.22);
    } else if (skin === 4) {
      // Solar Prism (Unlocked at 3 Prism Coins!)
      ctx.fillStyle = '#ffde59';
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const rad = i % 2 === 0 ? half * 0.64 : half * 0.26;
        const a = (i * Math.PI) / 4;
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, half * 0.18, 0, Math.PI * 2);
      ctx.fill();
    } else if (skin === 5) {
      // Arachnid Prime (Unlocked at 6 Prism Coins!)
      ctx.strokeStyle = '#c77dff';
      ctx.lineWidth = 3;
      ctx.strokeRect(-half * 0.62, -half * 0.62, half * 1.24, half * 1.24);
      ctx.fillStyle = '#ff2a85';
      ctx.beginPath();
      ctx.moveTo(-half * 0.42, -half * 0.25);
      ctx.lineTo(-half * 0.08, -half * 0.05);
      ctx.lineTo(-half * 0.42, half * 0.12);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(half * 0.42, -half * 0.25);
      ctx.lineTo(half * 0.08, -half * 0.05);
      ctx.lineTo(half * 0.42, half * 0.12);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#39ff14';
      ctx.fillRect(-half * 0.34, half * 0.28, half * 0.68, half * 0.18);
    } else {
      // Mirror Orb (Unlocked at 9 Prism Coins!)
      ctx.strokeStyle = '#ff6b35';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, half * 0.56, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#00f5d4';
      ctx.beginPath();
      ctx.arc(0, 0, half * 0.3, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.fill();
      ctx.fillStyle = '#ff6b35';
      ctx.beginPath();
      ctx.arc(0, 0, half * 0.3, Math.PI * 0.5, Math.PI * 1.5);
      ctx.fill();
    }

    ctx.restore();
  }

  _drawBallAvatar(ctx, pal, beat, t) {
    const p = this.engine.player;
    const cx = this.worldToScreenX(p.x + PHYSICS.PLAYER_W * 0.5);
    const cy = this.worldToScreenY(p.y + PHYSICS.PLAYER_H * 0.5);
    const r = PHYSICS.PLAYER_W * this.tilePx * 0.56;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(p.scaleX, p.scaleY);
    ctx.rotate(p.rotation);

    // Neon serrated Geometry Dash Ball wheel
    ctx.shadowColor = '#ff2a85';
    ctx.shadowBlur = 18 + beat * 8;
    ctx.fillStyle = '#0c0a2a';
    ctx.strokeStyle = '#ff2a85';
    ctx.lineWidth = 3;

    const teeth = 8;
    ctx.beginPath();
    for (let i = 0; i < teeth * 2; i++) {
      const rad = i % 2 === 0 ? r * 1.08 : r * 0.78;
      const a = (i * Math.PI) / teeth;
      const px = Math.cos(a) * rad;
      const py = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner glowing ring & geometric spokes
    ctx.shadowBlur = 0;
    ctx.strokeStyle = pal.playerPrimary;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.55, 0, Math.PI * 2);
    ctx.stroke();

    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 0.22, Math.sin(a) * r * 0.22);
      ctx.lineTo(Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.72);
      ctx.stroke();
    }

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  _drawSwingAvatar(ctx, pal, beat, t) {
    const p = this.engine.player;
    const cx = this.worldToScreenX(p.x + PHYSICS.PLAYER_W * 0.5);
    const cy = this.worldToScreenY(p.y + PHYSICS.PLAYER_H * 0.5);
    const r = PHYSICS.PLAYER_W * this.tilePx * 0.54;
    const pullingUp = p.gravityDir === -1;
    const activeColor = pullingUp ? '#00f5d4' : '#ff6b35';

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(p.scaleX, p.scaleY);
    ctx.rotate(-p.waveAngle);

    // Dual top & bottom thruster pods
    const jetFlicker = 0.75 + 0.35 * Math.sin(t * 42);
    // Top thruster flame (fires when gravity pulls DOWN, i.e., pushing downward)
    if (!pullingUp) {
      ctx.save();
      ctx.shadowColor = '#ff6b35';
      ctx.shadowBlur = 16;
      ctx.fillStyle = '#ff6b35';
      ctx.beginPath();
      ctx.moveTo(-r * 0.85, -r * 0.55);
      ctx.lineTo(-r * 1.45 * jetFlicker, -r * 0.95 * jetFlicker);
      ctx.lineTo(-r * 0.35, -r * 0.85);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else {
      // Bottom thruster flame (fires when gravity pulls UP, pushing upward!)
      ctx.save();
      ctx.shadowColor = '#00f5d4';
      ctx.shadowBlur = 16;
      ctx.fillStyle = '#00f5d4';
      ctx.beginPath();
      ctx.moveTo(-r * 0.85, r * 0.55);
      ctx.lineTo(-r * 1.45 * jetFlicker, r * 0.95 * jetFlicker);
      ctx.lineTo(-r * 0.35, r * 0.85);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Thruster nozzle brackets
    ctx.fillStyle = '#1b1d45';
    ctx.strokeStyle = activeColor;
    ctx.lineWidth = 2;
    ctx.fillRect(-r * 0.95, -r * 0.82, r * 0.55, r * 0.32);
    ctx.strokeRect(-r * 0.95, -r * 0.82, r * 0.55, r * 0.32);
    ctx.fillRect(-r * 0.95, r * 0.5, r * 0.55, r * 0.32);
    ctx.strokeRect(-r * 0.95, r * 0.5, r * 0.55, r * 0.32);

    // Main armored Swing orb chassis
    ctx.shadowColor = activeColor;
    ctx.shadowBlur = 18 + beat * 8;
    ctx.fillStyle = '#0a0f2c';
    ctx.strokeStyle = activeColor;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Inner glowing energy halo + cyber eye visor
    ctx.shadowBlur = 0;
    ctx.strokeStyle = pal.playerSecondary;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.56, 0, Math.PI * 2);
    ctx.stroke();

    // Forward glowing visor eye
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = '#ffffff';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.ellipse(r * 0.34, 0, r * 0.24, r * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  _drawShipAvatar(ctx, pal, beat, t) {
    const p = this.engine.player;
    const cx = this.worldToScreenX(p.x + PHYSICS.PLAYER_W * 0.5);
    const cy = this.worldToScreenY(p.y + PHYSICS.PLAYER_H * 0.5);
    const r = PHYSICS.PLAYER_W * this.tilePx * 0.56;
    const thrusting = this.engine.input.jumpHeld;
    const hullColor = '#ffbe0b';

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(p.scaleX, p.scaleY * p.gravityDir);
    ctx.rotate(-p.waveAngle * p.gravityDir);

    // Rear thruster flame cone
    const flameFlicker = 0.78 + 0.34 * Math.sin(t * 48);
    const flameLen = (thrusting ? 1.55 : 0.92) * r * flameFlicker;
    const flameHalfH = (thrusting ? 0.34 : 0.2) * r;
    ctx.save();
    ctx.shadowColor = thrusting ? '#ff5500' : '#00f5ff';
    ctx.shadowBlur = thrusting ? 20 : 12;
    ctx.fillStyle = thrusting ? '#ff5500' : '#00f5ff';
    ctx.beginPath();
    ctx.moveTo(-r * 0.78, -flameHalfH);
    ctx.lineTo(-r * 0.78 - flameLen, r * 0.08);
    ctx.lineTo(-r * 0.78, flameHalfH + r * 0.14);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(-r * 0.78, -flameHalfH * 0.5);
    ctx.lineTo(-r * 0.78 - flameLen * 0.55, r * 0.08);
    ctx.lineTo(-r * 0.78, flameHalfH * 0.5 + r * 0.06);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Swept dorsal & ventral neon wing fins
    ctx.fillStyle = '#19143a';
    ctx.strokeStyle = pal.playerPrimary;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-r * 0.15, -r * 0.25);
    ctx.lineTo(-r * 0.78, -r * 0.85);
    ctx.lineTo(-r * 0.95, -r * 0.32);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Main armored neon synthwave ship fuselage
    ctx.shadowColor = hullColor;
    ctx.shadowBlur = 18 + beat * 8;
    ctx.fillStyle = '#0c1230';
    ctx.strokeStyle = hullColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(r * 1.08, r * 0.12);
    ctx.lineTo(r * 0.32, -r * 0.48);
    ctx.lineTo(-r * 0.78, -r * 0.38);
    ctx.lineTo(-r * 0.88, r * 0.26);
    ctx.lineTo(-r * 0.45, r * 0.54);
    ctx.lineTo(r * 0.56, r * 0.52);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing cockpit canopy + mini pilot cube core
    ctx.shadowBlur = 10;
    ctx.shadowColor = '#00f5ff';
    ctx.fillStyle = 'rgba(0, 245, 255, 0.28)';
    ctx.strokeStyle = '#00f5ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(r * 0.05, -r * 0.18, r * 0.44, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Mini pilot cube inside canopy
    ctx.shadowBlur = 0;
    ctx.fillStyle = pal.playerPrimary;
    ctx.fillRect(-r * 0.14, -r * 0.42, r * 0.36, r * 0.32);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(-r * 0.14, -r * 0.42, r * 0.36, r * 0.32);

    ctx.restore();
  }

  _drawUfoAvatar(ctx, pal, beat, t) {
    const p = this.engine.player;
    const cx = this.worldToScreenX(p.x + PHYSICS.PLAYER_W * 0.5);
    const cy = this.worldToScreenY(p.y + PHYSICS.PLAYER_H * 0.5);
    const r = PHYSICS.PLAYER_W * this.tilePx * 0.56;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(p.scaleX, p.scaleY * p.gravityDir);
    ctx.rotate(-p.waveAngle * p.gravityDir);

    // Subtle underside hover beam glow
    const beamGlow = 0.55 + 0.35 * Math.sin(t * 28);
    ctx.fillStyle = 'rgba(0, 245, 255, 0.25)';
    ctx.beginPath();
    ctx.moveTo(-r * 0.45, r * 0.35);
    ctx.lineTo(-r * 0.72, r * (0.85 + beamGlow * 0.25));
    ctx.lineTo(r * 0.72, r * (0.85 + beamGlow * 0.25));
    ctx.lineTo(r * 0.45, r * 0.35);
    ctx.closePath();
    ctx.fill();

    // Glowing glass dome + mini pilot cube
    ctx.shadowColor = '#00f5ff';
    ctx.shadowBlur = 14;
    ctx.fillStyle = 'rgba(0, 245, 255, 0.26)';
    ctx.strokeStyle = '#00f5ff';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, -r * 0.04, r * 0.56, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.shadowBlur = 0;
    ctx.fillStyle = pal.playerPrimary;
    ctx.fillRect(-r * 0.2, -r * 0.34, r * 0.4, r * 0.3);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(-r * 0.2, -r * 0.34, r * 0.4, r * 0.3);

    // Metallic neon saucer rim
    ctx.shadowColor = '#ff9e00';
    ctx.shadowBlur = 18 + beat * 8;
    ctx.fillStyle = '#141338';
    ctx.strokeStyle = '#ff9e00';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.ellipse(0, r * 0.16, r * 1.04, r * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Pulsing rim beacon lights
    ctx.shadowBlur = 6;
    const lights = [-0.62, -0.22, 0.22, 0.62];
    lights.forEach((lx, idx) => {
      const lit = Math.floor(t * 10 + idx) % 2 === 0;
      ctx.fillStyle = lit ? '#ffffff' : '#00f5ff';
      ctx.beginPath();
      ctx.arc(r * lx, r * 0.16, r * 0.1, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.restore();
  }

  _drawSerratedBallAvatar(ctx, pal, beat, t) {
    const p = this.engine.player;
    const cx = this.worldToScreenX(p.x + PHYSICS.PLAYER_W * 0.5);
    const cy = this.worldToScreenY(p.y + PHYSICS.PLAYER_H * 0.5);
    const r = PHYSICS.PLAYER_W * this.tilePx * 0.56;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(p.scaleX, p.scaleY);
    ctx.rotate(p.rotation);

    // Outer razor-serrated sawblade teeth (14 curved jagged blades!)
    const teeth = 14;
    ctx.shadowColor = '#ff1e56';
    ctx.shadowBlur = 20 + beat * 12;
    ctx.fillStyle = '#240718';
    ctx.strokeStyle = '#ff1e56';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    for (let i = 0; i < teeth * 2; i++) {
      const isTip = i % 2 === 0;
      const rad = isTip ? r * 1.14 : r * 0.72;
      const a = (i * Math.PI) / teeth + (isTip ? 0.12 : 0);
      if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
      else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner counter-accent gold energy ring
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#ffde59';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.56, 0, Math.PI * 2);
    ctx.stroke();

    // Cross-blade spokes
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 0.2, Math.sin(a) * r * 0.2);
      ctx.lineTo(Math.cos(a) * r * 0.54, Math.sin(a) * r * 0.54);
      ctx.stroke();
    }

    // Blazing white-hot core
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  _drawWaveAvatar(ctx, pal, beat, t) {
    const p = this.engine.player;
    const cx = this.worldToScreenX(p.x + PHYSICS.PLAYER_W * 0.5);
    const cy = this.worldToScreenY(p.y + PHYSICS.PLAYER_H * 0.5);
    const size = PHYSICS.PLAYER_W * this.tilePx * 0.96;
    const half = size * 0.5;

    ctx.save();
    ctx.translate(cx, cy);
    // Screen Y is inverted vs World Y, so rotate by -p.waveAngle!
    ctx.rotate(-p.waveAngle);

    ctx.shadowColor = '#39ff14';
    ctx.shadowBlur = 18 + beat * 10;

    // Sleek neon dart/arrowhead
    ctx.fillStyle = '#081424';
    ctx.strokeStyle = '#39ff14';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(half * 1.05, 0);
    ctx.lineTo(-half * 0.85, -half * 0.72);
    ctx.lineTo(-half * 0.42, 0);
    ctx.lineTo(-half * 0.85, half * 0.72);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing inner razor chevron core
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(half * 0.62, 0);
    ctx.lineTo(-half * 0.34, -half * 0.34);
    ctx.lineTo(-half * 0.14, 0);
    ctx.lineTo(-half * 0.34, half * 0.34);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  _drawSpiderAvatar(ctx, pal, beat, t) {
    const p = this.engine.player;
    const cx = this.worldToScreenX(p.x + PHYSICS.PLAYER_W * 0.5);
    const cy = this.worldToScreenY(p.y + PHYSICS.PLAYER_H * 0.5);
    const size = PHYSICS.PLAYER_W * this.tilePx * 1.08;
    const half = size * 0.5;

    ctx.save();
    ctx.translate(cx, cy);

    // Ring jump charge halo (when passing through mid-corridor jump ring)
    if (p.ringCharge > 0) {
      ctx.save();
      ctx.rotate(t * 7);
      ctx.strokeStyle = pal.circleColor;
      ctx.lineWidth = 2.6;
      ctx.shadowColor = pal.circleColor;
      ctx.shadowBlur = 14;
      ctx.setLineDash([9, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Flip vertically when Spider is clinging upside-down to the ceiling!
    ctx.scale(p.scaleX, p.scaleY * p.gravityDir);

    // Animated articulated mechanical spider legs (4 legs visible in side profile, scurrying rapidly)
    ctx.shadowColor = pal.playerPrimary;
    ctx.shadowBlur = 12 + beat * 6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const legConfigs = [
      { attachX: -half * 0.55, kneeX: -half * 0.95, footX: -half * 1.02, phase: 0 },
      { attachX: -half * 0.18, kneeX: -half * 0.48, footX: -half * 0.42, phase: Math.PI },
      { attachX: half * 0.22,  kneeX: half * 0.55,  footX: half * 0.46,  phase: Math.PI * 0.5 },
      { attachX: half * 0.55,  kneeX: half * 1.02,  footX: half * 0.98,  phase: Math.PI * 1.5 },
    ];

    for (let i = 0; i < legConfigs.length; i++) {
      const leg = legConfigs[i];
      const swing = Math.sin(p.legPhase + leg.phase);
      const lift = Math.max(0, Math.cos(p.legPhase + leg.phase)) * half * 0.22;
      const footX = leg.footX + swing * half * 0.16;
      const footY = half * 0.96 - lift;
      const kneeX = leg.kneeX + swing * half * 0.08;
      const kneeY = -half * 0.06 - lift * 0.45;

      ctx.strokeStyle = i === 1 || i === 2 ? pal.playerSecondary : pal.playerPrimary;
      ctx.lineWidth = Math.max(2.6, size * 0.095);
      ctx.beginPath();
      ctx.moveTo(leg.attachX, half * 0.12);
      ctx.lineTo(kneeX, kneeY);
      ctx.lineTo(footX, footY);
      ctx.stroke();

      // Knee joint glow node
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(kneeX, kneeY, Math.max(1.8, size * 0.045), 0, Math.PI * 2);
      ctx.fill();
    }

    // Angular armored spider body (Geometry Dash silhouette!)
    ctx.fillStyle = '#0a0e29';
    ctx.strokeStyle = pal.playerPrimary;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-half * 0.72, -half * 0.12);
    ctx.lineTo(-half * 0.34, -half * 0.62);
    ctx.lineTo(half * 0.46, -half * 0.58);
    ctx.lineTo(half * 0.82, -half * 0.08);
    ctx.lineTo(half * 0.62, half * 0.4);
    ctx.lineTo(-half * 0.58, half * 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner glowing chassis core stripe
    ctx.shadowBlur = 0;
    ctx.fillStyle = pal.playerSecondary;
    ctx.beginPath();
    ctx.moveTo(-half * 0.38, -half * 0.22);
    ctx.lineTo(half * 0.12, -half * 0.42);
    ctx.lineTo(half * 0.22, half * 0.12);
    ctx.lineTo(-half * 0.32, half * 0.12);
    ctx.closePath();
    ctx.fill();

    // Sharp forward cyber-spider visor eye + fangs
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = '#ffffff';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.moveTo(half * 0.18, -half * 0.24);
    ctx.lineTo(half * 0.64, -half * 0.12);
    ctx.lineTo(half * 0.34, half * 0.08);
    ctx.closePath();
    ctx.fill();

    // Tiny glowing front mandibles
    ctx.shadowBlur = 0;
    ctx.strokeStyle = pal.playerSecondary;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(half * 0.64, half * 0.22);
    ctx.lineTo(half * 0.84, half * 0.46);
    ctx.stroke();

    ctx.restore();
  }

  _drawRipples(ctx) {
    ctx.save();
    for (const rp of this.engine.ripples) {
      const alpha = Math.max(0, rp.life / rp.maxLife);
      ctx.strokeStyle = rp.color;
      ctx.globalAlpha = alpha * 0.85;
      ctx.lineWidth = 3 * alpha + 1;
      ctx.beginPath();
      ctx.arc(
        this.worldToScreenX(rp.x),
        this.worldToScreenY(rp.y),
        rp.radius * this.tilePx,
        0,
        Math.PI * 2
      );
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawParticles(ctx) {
    ctx.save();
    for (const pt of this.engine.particles) {
      const alpha = Math.max(0, pt.life / pt.maxLife);
      const sx = this.worldToScreenX(pt.x);
      const sy = this.worldToScreenY(pt.y);
      const sz = pt.size * this.tilePx * (0.4 + 0.6 * alpha);

      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(pt.rot);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = pt.color;
      if (pt.shape === 'triangle') {
        ctx.beginPath();
        ctx.moveTo(0, -sz);
        ctx.lineTo(sz * 0.85, sz * 0.7);
        ctx.lineTo(-sz * 0.85, sz * 0.7);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillRect(-sz * 0.5, -sz * 0.5, sz, sz);
      }
      ctx.restore();
    }
    ctx.restore();
  }

  _drawZoneBanner(ctx, pal) {
    const b = this.engine.zoneBanner;
    const alpha = Math.min(1, b.timer * 1.4, (1.8 - b.timer) * 3.5);
    if (alpha <= 0.01) return;

    ctx.save();
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.font = '900 22px Orbitron, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = pal.grid;
    ctx.shadowBlur = 18;
    ctx.fillText(b.text, this.width * 0.5, this.height * 0.22);
    ctx.restore();
  }

  _drawUprightText(ctx, text, x, y) {
    if (this._currentFlipX < 0) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(-1, 1);
      ctx.fillText(text, 0, 0);
      ctx.restore();
    } else {
      ctx.fillText(text, x, y);
    }
  }

  _roundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }
}
