import { ENTITY, SPEED_MODES } from './constants.js?v=2';

// Palette presets that levels & color-shift gates transition between smoothly
export const PALETTES = {
  cyberCyan: {
    name: 'Cyber Cyan',
    skyTop: '#08051a',
    skyMid: '#180c3d',
    skyBottom: '#3c1258',
    sunTop: '#ffde59',
    sunBottom: '#ff2a85',
    grid: '#00f5ff',
    ground: '#0d0926',
    groundLine: '#00f5ff',
    squareFill: '#0c2340',
    squareStroke: '#00f5ff',
    hazardFill: '#3b0724',
    hazardStroke: '#ff2a85',
    circleColor: '#ffb703',
    playerPrimary: '#00f5ff',
    playerSecondary: '#ff2a85',
    tunnelTint: 'rgba(10, 4, 34, 0.55)',
  },
  violetTunnel: {
    name: 'Ultraviolet Tunnel',
    skyTop: '#060318',
    skyMid: '#1e0836',
    skyBottom: '#420c5c',
    sunTop: '#c77dff',
    sunBottom: '#ff2a85',
    grid: '#c77dff',
    ground: '#120629',
    groundLine: '#c77dff',
    squareFill: '#1d0d42',
    squareStroke: '#c77dff',
    hazardFill: '#45051f',
    hazardStroke: '#ff4d6d',
    circleColor: '#00f5ff',
    playerPrimary: '#00f5ff',
    playerSecondary: '#c77dff',
    tunnelTint: 'rgba(20, 4, 48, 0.65)',
  },
  sunsetAmber: {
    name: 'Outrun Sunset',
    skyTop: '#12061c',
    skyMid: '#3a0c38',
    skyBottom: '#7c1838',
    sunTop: '#fff07c',
    sunBottom: '#ff4d6d',
    grid: '#ff9e00',
    ground: '#1c081f',
    groundLine: '#ffb703',
    squareFill: '#2f112e',
    squareStroke: '#ffb703',
    hazardFill: '#47061e',
    hazardStroke: '#ff2a85',
    circleColor: '#00f5ff',
    playerPrimary: '#ffb703',
    playerSecondary: '#ff2a85',
    tunnelTint: 'rgba(32, 6, 26, 0.6)',
  },
  deepPrism: {
    name: 'Deep Prism',
    skyTop: '#040a1a',
    skyMid: '#0a1f44',
    skyBottom: '#1c3b6f',
    sunTop: '#48bfe3',
    sunBottom: '#7209b7',
    grid: '#4cc9f0',
    ground: '#07142b',
    groundLine: '#4cc9f0',
    squareFill: '#0b2545',
    squareStroke: '#4cc9f0',
    hazardFill: '#4a0628',
    hazardStroke: '#f72585',
    circleColor: '#ffd166',
    playerPrimary: '#4cc9f0',
    playerSecondary: '#f72585',
    tunnelTint: 'rgba(5, 16, 40, 0.62)',
  },
  acidHyper: {
    name: 'Acid Hypercore',
    skyTop: '#050d0c',
    skyMid: '#0b2620',
    skyBottom: '#1f103d',
    sunTop: '#ccff00',
    sunBottom: '#00f5d4',
    grid: '#39ff14',
    ground: '#071713',
    groundLine: '#39ff14',
    squareFill: '#0b291e',
    squareStroke: '#39ff14',
    hazardFill: '#4a0415',
    hazardStroke: '#ff1e56',
    circleColor: '#00f5ff',
    playerPrimary: '#39ff14',
    playerSecondary: '#00f5ff',
    tunnelTint: 'rgba(4, 24, 18, 0.62)',
  },
  crimsonOverdrive: {
    name: 'Crimson Overdrive',
    skyTop: '#12030c',
    skyMid: '#36071d',
    skyBottom: '#5e0b2e',
    sunTop: '#ffbe0b',
    sunBottom: '#ff0054',
    grid: '#ff0054',
    ground: '#1a040f',
    groundLine: '#ff4d6d',
    squareFill: '#33081c',
    squareStroke: '#ffbe0b',
    hazardFill: '#4d0016',
    hazardStroke: '#ff0054',
    circleColor: '#39ff14',
    playerPrimary: '#ffbe0b',
    playerSecondary: '#ff0054',
    tunnelTint: 'rgba(34, 2, 16, 0.65)',
  },
  arachnidNeon: {
    name: 'Arachnid Neon',
    skyTop: '#070316',
    skyMid: '#1f083d',
    skyBottom: '#3e0e63',
    sunTop: '#00f5ff',
    sunBottom: '#c77dff',
    grid: '#c77dff',
    ground: '#0e0524',
    groundLine: '#c77dff',
    squareFill: '#1a0c3d',
    squareStroke: '#00f5ff',
    hazardFill: '#450526',
    hazardStroke: '#ff2a85',
    circleColor: '#ffb703',
    playerPrimary: '#c77dff',
    playerSecondary: '#00f5ff',
    tunnelTint: 'rgba(14, 4, 38, 0.64)',
  },
  mirrorPendulum: {
    name: 'Mirror Pendulum',
    skyTop: '#040a1c',
    skyMid: '#0d1b3e',
    skyBottom: '#2d1246',
    sunTop: '#00f5d4',
    sunBottom: '#ff6b35',
    grid: '#00f5d4',
    ground: '#081028',
    groundLine: '#00f5d4',
    squareFill: '#0e2242',
    squareStroke: '#00f5d4',
    hazardFill: '#470a24',
    hazardStroke: '#ff6b35',
    circleColor: '#ffb703',
    playerPrimary: '#00f5d4',
    playerSecondary: '#ff6b35',
    tunnelTint: 'rgba(6, 16, 40, 0.64)',
  },
  calmStarter: {
    name: 'Calm Starter',
    skyTop: '#070b1d',
    skyMid: '#0e1733',
    skyBottom: '#162447',
    sunTop: '#8ecae6',
    sunBottom: '#4cc9f0',
    grid: '#3a6ea5',
    ground: '#091024',
    groundLine: '#5ce1e6',
    squareFill: '#10294a',
    squareStroke: '#5ce1e6',
    hazardFill: '#3f0c24',
    hazardStroke: '#ff5c8a',
    circleColor: '#ffe066',
    playerPrimary: '#5ce1e6',
    playerSecondary: '#ff5c8a',
    tunnelTint: 'rgba(9, 16, 36, 0.55)',
  },
};

// Clean DSL helper for authoring precise geometric level layouts
class LevelBuilder {
  constructor() {
    this.entities = [];
    this.tunnels = [];
    this.hints = [];
    this._id = 1;
  }

  _add(item) {
    item.id = this._id++;
    this.entities.push(item);
    return this;
  }

  // Solid safe square block (bottom-left at x, y; width w, height h)
  square(x, y, w = 1, h = 1, style = 'normal') {
    return this._add({ type: ENTITY.SQUARE, x, y, w, h, style });
  }

  // Moving safe square platform oscillating on Y or X (optional beatSync locks motion to level BPM!)
  movingSquare(x, y, w = 2, h = 0.85, ampX = 0, ampY = 1.2, freq = 1.6, phase = 0, beatSync = false, beatsPerCycle = 2) {
    return this._add({
      type: ENTITY.MOVING_SQUARE,
      x,
      y,
      baseX: x,
      baseY: y,
      w,
      h,
      ampX,
      ampY,
      freq,
      phase,
      beatSync,
      beatsPerCycle,
    });
  }

  // Pointed triangle hazard pointing UP (base at y, tip at y + h)
  spike(x, y = 0, w = 1, h = 1) {
    return this._add({ type: ENTITY.SPIKE, x, y, w, h });
  }

  // Row of pointed spikes
  spikes(startX, count, y = 0, small = false) {
    for (let i = 0; i < count; i++) {
      if (small) {
        this.spikeSmall(startX + i, y);
      } else {
        this.spike(startX + i, y);
      }
    }
    return this;
  }

  spikeSmall(x, y = 0, w = 1, h = 0.68) {
    return this._add({ type: ENTITY.SPIKE_SMALL, x, y, w, h });
  }

  // Pointed triangle hanging DOWN from ceiling (tip at y, base at y + h)
  spikeDown(x, y, w = 1, h = 1) {
    return this._add({ type: ENTITY.SPIKE_DOWN, x, y, w, h });
  }

  // Floating pointed diamond hazard (center at x, y)
  diamond(x, y, size = 0.95) {
    return this._add({ type: ENTITY.DIAMOND, x, y, w: size, h: size });
  }

  // Rotating pointed neon star/saw hazard (center at x, y)
  star(x, y, radius = 0.72, ampY = 0, freq = 1.5, phase = 0, beatSync = false, beatsPerCycle = 2) {
    return this._add({
      type: ENTITY.STAR,
      x,
      y,
      baseX: x,
      baseY: y,
      radius,
      ampY,
      freq,
      phase,
      beatSync,
      beatsPerCycle,
    });
  }

  // Music-synced oscillating neon laser prism pillar (pulses cleanly to level BPM!)
  beatPillar(x, baseY, w = 0.9, h = 1.35, ampY = 0.8, beatsPerCycle = 2, phase = 0) {
    return this._add({
      type: ENTITY.BEAT_PILLAR,
      x,
      y: baseY,
      baseY,
      w,
      h,
      ampY,
      beatsPerCycle,
      phase,
    });
  }

  // Secret Neon Prism Coin (3 per level, unlocks extra avatar skins!)
  coin(x, y, coinIndex = 0, radius = 0.62) {
    return this._add({ type: ENTITY.COIN, x, y, coinIndex, radius });
  }

  // Glowing circle you can jump THROUGH to refresh / trigger a mid-air jump (optional speedKey for speed-change rings!)
  circle(x, y, radius = 0.76, speedKey = null, jumpVel = null) {
    return this._add({ type: ENTITY.CIRCLE, x, y, radius, speedKey, jumpVel });
  }

  // High-launch neon chevron bounce pad resting on y
  bouncePad(x, y = 0, w = 1.1) {
    return this._add({ type: ENTITY.BOUNCE_PAD, x, y, w, h: 0.34 });
  }

  // Speed-change launch pad you jump off to shift speed & chain into mid-air rings
  speedPad(x, y = 0, speedKey = 'fast', jumpVel = null, w = 1.25) {
    return this._add({ type: ENTITY.SPEED_PAD, x, y, w, h: 0.38, speedKey, jumpVel });
  }

  // GD-style speed change portal ('slow' | 'normal' | 'fast' | 'hyper' | 'ultra' | 'warp')
  speedPortal(x, speedKey = 'fast', y = 0.2, h = 4.6) {
    return this._add({ type: ENTITY.SPEED_PORTAL, x, y, w: 0.9, h, speedKey });
  }

  // Mode switch portal ('spider' | 'cube' | 'wave' | 'ball' | 'swing' | 'ship')
  modePortal(x, mode = 'spider', label = '', y = 0.1, h = 4.9) {
    return this._add({ type: ENTITY.MODE_PORTAL, x, y, w: 0.95, h, mode, label });
  }

  // Gravity flip portal (-1 = inverted ceiling gravity, 1 = normal floor gravity)
  gravityPortal(x, gravityDir = -1, label = '', y = 0.1, h = 4.9) {
    return this._add({ type: ENTITY.GRAVITY_PORTAL, x, y, w: 0.9, h, gravityDir, label });
  }

  // R <-> L Mirror direction switch portal (-1 = <-L Left Flow, 1 = R-> Right Flow)
  mirrorPortal(x, mirrorDir = -1, label = '', y = 0.1, h = 4.9) {
    return this._add({ type: ENTITY.MIRROR_PORTAL, x, y, w: 0.95, h, mirrorDir, label });
  }

  // Non-lethal glowing takeoff cue chevron before big jumps / step-ups
  jumpMarker(x, y = 0) {
    return this._add({ type: ENTITY.JUMP_MARKER, x, y, w: 0.6, h: 0.8 });
  }

  // Color-shift / zone portal gate (non-lethal, smoothly shifts visuals)
  gate(x, paletteKey, label = '') {
    return this._add({ type: ENTITY.GATE, x, y: 0, w: 0.7, h: 6.5, paletteKey, label });
  }

  // Creates a full neon geometric tunnel section with solid safe ceiling blocks & tunnel atmosphere
  tunnel(xStart, xEnd, ceilingY = 4.6, label = '') {
    this.tunnels.push({ xStart, xEnd, ceilingY, label });
    // Build solid safe ceiling blocks (height 1.5 tiles thick) across the entire tunnel
    const segLen = 2;
    for (let x = xStart; x < xEnd; x += segLen) {
      const w = Math.min(segLen, xEnd - x);
      this.square(x, ceilingY, w, 1.5, 'tunnel');
    }
    return this;
  }

  hint(xStart, xEnd, text) {
    this.hints.push({ xStart, xEnd, text });
    return this;
  }

  finish(x) {
    this._add({ type: ENTITY.FINISH, x, y: 0, w: 1.5, h: 6.0 });
    return {
      entities: this.entities,
      tunnels: this.tunnels,
      hints: this.hints,
      length: x,
    };
  }
}

// =========================================================================
// LEVEL 0: FIRST STEPS (108 BPM | Speed 6.0 | Starter Practice Level)
// Quick, calm 1x speed warm-up: 10 solo spikes, safe landing blocks, calm sky
// =========================================================================
function buildStarterLevel() {
  const b = new LevelBuilder();

  b.hint(1, 18, 'TAP SPACE OR CLICK ON THE GLOWING ARROWS TO HOP OVER SPIKES!');
  b.jumpMarker(10.6, 0);
  b.spikeSmall(12, 0);
  b.jumpMarker(22.6, 0);
  b.spikeSmall(24, 0);
  b.jumpMarker(34.6, 0);
  b.spikeSmall(36, 0);
  b.coin(36.5, 2.0, 0);
  b.jumpMarker(46.6, 0);
  b.spike(48, 0);

  b.hint(53, 74, 'SAFE BLUE SQUARES ARE FOR LANDING — ONLY JUMP OVER PINK SPIKES!');
  b.jumpMarker(56.6, 0);
  b.square(58, 0, 5.5, 1);
  b.jumpMarker(68.6, 0);
  b.spikeSmall(70, 0);

  b.gate(77, 'calmStarter', 'HALFWAY CHECKPOINT');
  b.jumpMarker(84.6, 0);
  b.spikeSmall(86, 0);
  b.jumpMarker(94.6, 0);
  b.square(96, 0, 6.0, 1);
  b.coin(99.0, 1.55, 1);
  b.jumpMarker(107.6, 0);
  b.spike(109, 0);
  b.jumpMarker(119.6, 0);
  b.spikeSmall(121, 0);
  b.jumpMarker(131.6, 0);
  b.spike(133, 0);
  b.coin(133.5, 2.1, 2);
  b.jumpMarker(142.6, 0);
  b.spikeSmall(144, 0);

  return {
    id: 'first-steps',
    index: 0,
    name: 'FIRST STEPS',
    hudName: 'FIRST STEPS',
    difficulty: 'STARTER',
    bpm: 108,
    speed: 6.0,
    trackIndex: 5,
    accent: '#5ce1e6',
    initialPalette: 'calmStarter',
    backgroundTheme: 'calm',
    initialMode: 'cube',
    initialSpeed: 'normal',
    tier: 1,
    isEscalating: false,
    isStarterPractice: true,
    hasOverdrive: false,
    description: 'A quick, calm 1x starter practice run with gentle single hops, glowing jump cues, and a non-distracting background.',
    ...b.finish(154),
  };
}

// =========================================================================
// LEVEL 1: NEON HORIZON (128 BPM | Speed 7.4 tiles/s | Friendly & Rhythmic)
// Teaches spikes -> squares -> jump-through circles -> neon tunnel -> finale
// =========================================================================
function buildLevel1() {
  const b = new LevelBuilder();

  b.hint(2, 16, 'TAP SPACE OR CLICK TO JUMP OVER POINTED SHAPES');
  // Section 1: Clean rhythmic warm-up over pointed triangles
  b.jumpMarker(10.8, 0);
  b.spike(12, 0);
  b.spike(20, 0);
  b.jumpMarker(26.8, 0);
  b.spikes(28, 2, 0); // double spike (easily cleared)

  // Section 2: Safe Neon Squares to jump onto and ride
  b.hint(33, 50, 'LAND ON TOP OF NEON SQUARES — AVOID POINTED TIPS');
  b.square(37, 0, 3, 1);
  b.spike(40, 0);
  b.square(43, 0, 3, 1);
  b.square(46, 0, 3, 2); // clean 1-tile step up
  b.spikes(49, 2, 0);    // hop off the y=2 square cleanly over 2 spikes
  b.square(53, 0, 3, 1);
  b.spike(56, 0);
  b.square(59, 0, 2.5, 1);

  // Section 3: Glowing Circles — Jump Through for Mid-Air Leap!
  b.hint(63, 86, 'JUMP THROUGH GLOWING CIRCLES TO CHAIN MID-AIR LEAPS!');
  b.gate(65, 'deepPrism', 'RING ZONE');
  // Single circle over a 5-tile spike valley
  b.jumpMarker(70.0, 0);
  b.spikes(71, 5, 0);
  b.circle(73.2, 2.35);
  b.square(76, 0, 4, 1);

  // Double circle chain over a dramatic 8-tile spike pit! (Secret Coin 1 at the high arc!)
  b.jumpMarker(79.4, 1);
  b.spikes(82, 8, 0);
  b.circle(83.8, 2.45);
  b.coin(85.9, 4.35, 0);
  b.circle(87.6, 2.85);
  b.square(90, 0, 4, 1);
  b.diamond(96.5, 2.95); // floating pointed diamond (stay on ground/low!)
  b.spike(100, 0);

  // Section 4: Smooth Neon Staircase & Bounce Pad
  b.jumpMarker(104.7, 0);
  b.square(106, 0, 3, 1);
  b.jumpMarker(108.4, 1);
  b.square(110, 0, 3, 2);
  b.jumpMarker(112.4, 2);
  b.square(114.2, 0, 3.5, 3);
  b.spikes(117.7, 3, 0);
  b.square(121.2, 0, 4.8, 1); // wider landing pad leading right into bounce pad!
  b.bouncePad(124.8, 1); // big high-arc jump over tall pointed barrier!
  b.square(127.5, 0, 1.5, 2);
  b.spike(127.75, 2);    // spike on top of pillar (bounce pad sails right over y=3!)
  b.square(129.8, 0, 4.5, 2);

  // Section 5: First Geometric Neon Tunnel + Gravity Flip!
  b.hint(137, 152, 'ENTERING NEON TUNNEL — WATCH GRAVITY FLIP & CEILING POINTS!');
  b.gate(139, 'violetTunnel', 'NEON TUNNEL');
  b.tunnel(141, 184, 5.2, 'NEON TUNNEL');
  b.spike(146, 0);
  // Gravity Flip segment inside the tunnel!
  b.gravityPortal(151, -1, 'GRAVITY FLIP');
  b.spikes(155, 6, 0);        // floor spikes harmless while running on ceiling!
  b.spikeDown(158, 4.2);      // tap to jump DOWN off ceiling past hanging spike!
  b.coin(158.9, 2.15, 1);     // Secret Coin 2: right at the inverted ceiling-hop apex!
  b.gravityPortal(166, 1, 'NORMAL GRAVITY');
  b.spikes(170, 2, 0, true);  // crisp landing back on floor -> hop twin small spikes
  b.square(175, 0, 3, 1);
  b.jumpMarker(177.4, 1);
  b.circle(179.8, 2.15);      // ring leap inside the tunnel exit with plenty of headroom!
  b.spikes(178, 4, 0);

  // Section 6: Beat-Synced Sprint & Moving Square
  b.gate(184.5, 'cyberCyan', 'BEAT PULSE');
  b.square(188, 0, 3, 1);
  b.jumpMarker(190.4, 1);
  b.movingSquare(193.2, 1.3, 3.0, 0.85, 0, 0.65, 1.8, 0, true, 2);
  b.spikes(192, 6, 0);
  b.square(198.2, 0, 3.3, 1);
  b.beatPillar(204, 2.75, 0.85, 1.3, 0.7, 2, 0); // music-synced laser prism!
  b.spike(209, 0);
  b.spikes(214, 5, 0);
  b.circle(216.2, 2.35);
  b.square(220, 0, 3, 1);

  // Section 7: Wave Glide Finale!
  b.hint(225, 246, 'WAVE MODE: HOLD TO FLY UP, RELEASE TO DIVE DOWN!');
  b.gate(225, 'deepPrism', 'WAVE HORIZON');
  b.tunnel(226, 268, 5.2, 'WAVE HORIZON');
  b.modePortal(226, 'wave', 'WAVE MODE');
  b.diamond(235, 1.35, 1.0);
  b.diamond(243, 3.85, 1.0);
  b.beatPillar(251, 2.05, 0.9, 1.25, 0.75, 2, 0);
  b.diamond(259.5, 1.35, 1.0);
  b.coin(259.5, 4.25, 2); // Secret Coin 3: ride high on the wave trail!
  b.modePortal(268, 'cube', 'APEX');

  return {
    id: 'neon-horizon',
    index: 1,
    name: 'NEON HORIZON',
    difficulty: 'NORMAL',
    bpm: 128,
    speed: 7.4,
    trackIndex: 0,
    accent: '#00f5ff',
    initialPalette: 'cyberCyan',
    description: 'Master pointed shapes, neon squares, jump circles, gravity flips, beat prisms, and your first Wave glide.',
    ...b.finish(274),
  };
}

// =========================================================================
// LEVEL 2: PRISM TUNNEL (138 BPM | Speed 8.2 tiles/s | Tunnels & Chains)
// Multi-tier tunnels, moving squares, triple ring chains, rotating stars
// =========================================================================
function buildLevel2() {
  const b = new LevelBuilder();

  // Opening fast outrun rhythm
  b.spike(11, 0);
  b.spikes(18, 2, 0);
  b.square(23, 0, 3, 1);
  b.jumpMarker(25.4, 1);
  b.spikes(26, 2, 0);
  b.square(28.2, 0, 3.2, 2);
  b.jumpMarker(30.8, 2);
  b.spikes(31.4, 3, 0);
  b.circle(33.2, 2.65);
  b.square(36, 0, 3.5, 1);

  // Tunnel 1: High-Headroom Synth Corridor (ceiling 5.3 so mid-tunnel ring NEVER bonks!)
  b.gate(41, 'violetTunnel', 'PRISM CORRIDOR');
  b.tunnel(43, 94, 5.3, 'PRISM CORRIDOR');
  b.spikeSmall(48, 0);
  b.spikeDown(53, 4.2);
  b.spikeDown(54, 4.2);
  b.square(57, 0, 3, 1);
  b.jumpMarker(59.4, 1);
  b.spikes(60, 2, 0);
  b.square(63, 0, 4, 1);
  b.spikeDown(65.5, 4.3); // high above y=1 square — safe to ride under!
  b.jumpMarker(66.4, 1);
  b.spikes(67, 5, 0);
  b.circle(69.2, 1.95);   // crisp mid-tunnel circle leap with full ceiling clearance!
  b.square(72.2, 0, 3.5, 1);
  b.spikeSmall(78, 0);
  b.spikeDown(82, 4.1);
  b.spikes(85, 2, 0, true);
  b.star(90.5, 3.3, 0.65); // rotating star tucked near ceiling - stay low!

  // Open Sky Section: Beat-Synced Moving Platforms & Triple Circle Valley
  b.gate(96, 'sunsetAmber', 'SOLAR DRIFT');
  b.square(100, 0, 3, 1);
  b.jumpMarker(102.4, 1);
  b.spikes(103, 14, 0);
  b.movingSquare(105.2, 1.3, 3.0, 0.85, 0, 0.65, 1.7, 0, true, 2);
  b.movingSquare(110.8, 1.7, 3.0, 0.85, 0, 0.65, 1.7, Math.PI * 0.7, true, 2);
  b.square(116.8, 0, 3.8, 1);

  // Bounce pad launch onto elevated square skyway (Secret Coin 1 at apex!)
  b.bouncePad(119.2, 1);
  b.coin(121.6, 4.7, 0);
  b.spikes(120.5, 3, 0);
  b.square(123.8, 0, 5.5, 3);
  b.jumpMarker(128.6, 3);
  b.square(131.6, 0, 4.0, 2);
  b.diamond(136.8, 5.35); // floating crystal safely above even a full hop!
  b.square(137.8, 0, 4.5, 1);

  // Triple Jump-Through Circle Chain! (Secret Coin 2 at middle ring peak!)
  b.gate(144, 'deepPrism', 'RING CASCADE');
  b.jumpMarker(146.8, 0);
  b.spikes(148, 13, 0);
  b.circle(150.2, 2.4);
  b.circle(154.6, 2.85);
  b.coin(156.8, 4.55, 1);
  b.circle(159.0, 2.45);
  b.square(161.5, 0, 4, 1);

  // Tunnel 2: Gravity-Flipped Deep Tunnel + Beat Pillar!
  b.gate(167, 'violetTunnel', 'GRAVITY TUNNEL');
  b.tunnel(169, 222, 5.2, 'GRAVITY TUNNEL');
  b.spikes(173, 2, 0);
  b.gravityPortal(178, -1, 'GRAVITY FLIP');
  b.spikes(182, 7, 0);
  b.spikeDown(185, 4.2);
  b.spikeDown(186, 4.2);
  b.gravityPortal(193, 1, 'NORMAL GRAVITY');
  b.beatPillar(201, 2.95, 0.9, 1.3, 0.65, 2, 0); // pulses cleanly on 138 BPM kick!
  b.spikes(206, 2, 0, true);
  b.square(211, 0, 3, 1);
  b.jumpMarker(213.4, 1);
  b.spikes(214, 4, 0);
  b.circle(216.2, 2.15);

  // Open sprint into Prism Wave Finale!
  b.gate(221.6, 'sunsetAmber', 'OUTRUN SPRINT');
  b.square(226, 0, 3, 1);
  b.spikes(231, 2, 0);
  b.square(236, 0, 3.0, 1);
  b.jumpMarker(238.3, 1);
  b.spikes(239, 6, 0);
  b.circle(241.4, 2.75);
  b.square(245.5, 0, 3.5, 1);

  // Prism Wave Slalom Finale!
  b.gate(250, 'violetTunnel', 'PRISM WAVE');
  b.tunnel(251, 295, 5.2, 'PRISM WAVE');
  b.modePortal(251, 'wave', 'WAVE MODE');
  b.diamond(260, 1.45, 1.05);
  b.diamond(268, 3.75, 1.05);
  b.beatPillar(276, 2.0, 0.9, 1.3, 0.8, 2, Math.PI * 0.5);
  b.diamond(284.5, 1.4, 1.0);
  b.coin(284.5, 4.2, 2); // Secret Coin 3 high above wave diamond!
  b.modePortal(295, 'cube', 'APEX');

  return {
    id: 'prism-tunnel',
    index: 2,
    name: 'PRISM TUNNEL',
    difficulty: 'HARD',
    bpm: 138,
    speed: 8.2,
    trackIndex: 1,
    accent: '#ffb703',
    initialPalette: 'sunsetAmber',
    backgroundTheme: 'subway',
    description: 'Race alongside a beat-reactive neon subway through gravity-flipped tunnels, triple ring chains, and a Wave slalom.',
    ...b.finish(302),
  };
}

// =========================================================================
// LEVEL 3: HYPERCORE (148 BPM | Speed 9.0 tiles/s | High-Energy Finale)
// Rapid geometry flow, laser tunnels, stairways, bounce vaults & ring gauntlets
// =========================================================================
function buildLevel3() {
  const b = new LevelBuilder();

  // High-speed cyber opening (tightened gaps + takeoff markers!)
  b.jumpMarker(10.4, 0);
  b.spikes(12, 2, 0);
  b.square(18, 0, 3, 1);
  b.jumpMarker(20.4, 1);
  b.spikes(21, 2, 0);
  b.square(23.2, 0, 3.3, 2);
  b.jumpMarker(25.8, 2);
  b.spikes(26.5, 5, 0);
  b.circle(29.0, 2.75);
  b.square(32.5, 0, 3.5, 1);
  b.spike(37.5, 0);

  // Rapid Staircase + Ring Valley (Secret Coin 1 on the high ring arc!)
  b.jumpMarker(40.5, 0);
  b.square(42, 0, 3, 1);
  b.jumpMarker(44.4, 1);
  b.square(46.5, 0, 3, 2);
  b.jumpMarker(48.9, 2);
  b.square(51, 0, 3.5, 3);
  b.jumpMarker(53.9, 3);
  b.diamond(56.8, 4.85); // hover crystal cleanly above the ring arc
  b.circle(56.8, 2.65);  // glowing jump ring bridges the 5-spike valley cleanly!
  b.coin(58.8, 4.15, 0);
  b.spikes(54.5, 5, 0);
  b.square(59.8, 0, 3.5, 2);
  b.jumpMarker(62.7, 2);
  b.spikes(63.3, 5, 0);
  b.circle(65.6, 2.6);
  b.square(69, 0, 3.5, 1);

  // Laser Tunnel 1: High-Speed Acid Corridor (ceiling raised to 5.8 so rings NEVER bonk!)
  b.gate(74, 'acidHyper', 'HYPER TUNNEL');
  b.tunnel(76, 128, 5.8, 'HYPER TUNNEL');
  b.spikes(81, 2, 0, true);
  b.spikeDown(87, 4.6);
  b.spikeDown(88, 4.6);
  b.square(90.6, 0, 3.4, 1);
  b.jumpMarker(93.4, 1);
  b.spikes(94, 6, 0);
  b.circle(96.6, 2.65);
  b.square(100.2, 0, 3.3, 1);
  b.spikeDown(102.0, 4.7); // ride smoothly across the y=1 block without jumping!
  b.spikes(105, 2, 0);
  b.star(111, 3.35, 0.65);
  b.square(114.6, 0, 3.4, 1);
  b.jumpMarker(117.4, 1);
  b.spikes(118, 7, 0);
  b.circle(120.5, 2.65);
  b.circle(124.8, 2.75);

  // Overdrive Sky Gauntlet: Bounce Pad + Beat-Synced Moving Square + Ring Chain
  b.square(130.5, 0, 5.0, 1);
  b.gate(131.4, 'crimsonOverdrive', 'OVERDRIVE');
  b.bouncePad(134.2, 1);
  b.coin(136.8, 4.7, 1); // Secret Coin 2 soaring above the spiked pillar!
  b.square(138, 0, 1.8, 1.8);
  b.spike(138.4, 1.8);
  b.square(141.2, 0, 4.3, 1.5);
  b.jumpMarker(144.8, 1.5);
  b.spikes(145.5, 15, 0);
  b.movingSquare(148.2, 2.0, 3.0, 0.85, 0, 0.75, 2.0, 0, true, 2);
  b.circle(155.0, 3.65);
  b.circle(159.2, 3.15);
  b.square(161.5, 0, 4, 1);

  // Rapid Floor / Beat-Pillar Sprint
  b.spikes(168, 2, 0);
  b.beatPillar(174.5, 2.95, 0.9, 1.3, 0.65, 2, 0);
  b.spikes(179, 2, 0);
  b.square(184, 0, 3, 1);
  b.square(189, 0, 3, 2);
  b.bouncePad(190.8, 2);
  b.spikes(192, 4, 0);
  b.square(196.5, 0, 5.5, 3);

  // Core Breach Gravity-Flipped Tunnel (raised ceiling 5.2!)
  b.gate(204, 'acidHyper', 'CORE BREACH');
  b.tunnel(206, 248, 5.2, 'CORE BREACH');
  b.spikes(210, 2, 0, true);
  b.gravityPortal(214, -1, 'GRAVITY FLIP');
  b.spikes(218, 9, 0);
  b.spikeDown(222, 4.2);
  b.spikeDown(223, 4.2);
  b.gravityPortal(231, 1, 'NORMAL GRAVITY');
  b.spikes(237, 2, 0, true);
  b.spikeDown(242, 3.9);
  b.spikes(245, 2, 0, true);

  // Victory Ring Leap into Acid Wave Gauntlet!
  b.gate(247.6, 'crimsonOverdrive', 'OVERDRIVE LEAP');
  b.square(252, 0, 3, 1);
  b.spikes(255, 8, 0);
  b.circle(257.6, 2.6);
  b.circle(262.0, 3.55);
  b.square(265.5, 0, 3.5, 1);

  // Acid Wave Finale!
  b.gate(270, 'acidHyper', 'ACID WAVE');
  b.tunnel(271, 316, 5.2, 'ACID WAVE');
  b.modePortal(271, 'wave', 'HYPER WAVE');
  b.diamond(280, 1.45, 1.1);
  b.diamond(288.5, 3.75, 1.1);
  b.beatPillar(297, 2.0, 0.9, 1.3, 0.85, 2, 0);
  b.diamond(306, 3.8, 1.1);
  b.coin(306, 1.25, 2); // Secret Coin 3: sharp dive beneath the final wave crystal!
  b.modePortal(316, 'cube', 'APEX');

  return {
    id: 'hypercore',
    index: 3,
    name: 'HYPERCORE',
    difficulty: 'INSANE',
    bpm: 148,
    speed: 9.0,
    trackIndex: 2,
    accent: '#39ff14',
    initialPalette: 'acidHyper',
    backgroundTheme: 'tesseract',
    description: 'High-velocity cyber gauntlet with a 4D beat-reactive tesseract, gravity-flipped tunnels, and an Acid Wave finale.',
    ...b.finish(323),
  };
}

// =========================================================================
// LEVEL 4: ARACHNID VELOCITY (142 BPM | Base 7.8 | Spider Mode + Speed Chains)
// Geometry Dash Spider instant floor<->ceiling warps with vertical trails,
// plus speed-change launch pads & speed rings for high-velocity chain jumps!
// =========================================================================
function buildLevel4() {
  const b = new LevelBuilder();

  // Section 1: Speed-Change Launch Pads & Speed-Ring Chain Jumps (Cube)
  b.hint(2, 26, 'HIT SPEED PADS & SPEED RINGS TO BOOST SPEED AND CHAIN JUMPS!');
  b.spike(12, 0);
  b.square(18, 0, 4, 1);
  // Jump off 2x FAST speed pad straight into a 2x -> 3x HYPER double ring chain!
  b.speedPad(20.8, 1, 'fast');
  b.spikes(22, 15, 0);
  b.circle(25.4, 3.15);
  b.circle(31.0, 3.85, 0.78, 'hyper'); // 3x HYPER speed-change ring!
  b.coin(34.2, 5.15, 0);               // Secret Coin 1 riding the 3x HYPER arc!
  b.square(37.5, 0, 6, 2);
  b.speedPortal(41.5, 'normal');

  // Second speed-chain combo: 3x HYPER pad -> ring -> 1x NORMAL ring
  b.square(49, 0, 3.5, 1);
  b.speedPad(51.3, 1, 'hyper');
  b.spikes(52.5, 15, 0);
  b.circle(56.6, 3.35);
  b.circle(63.2, 3.35, 0.78, 'normal');
  b.square(67.5, 0, 6.5, 1);

  // Section 2: First Spider Mode Corridor (Floor <-> Ceiling Instant Warps + Vertical Trail!)
  b.hint(76, 102, 'SPIDER MODE: TAP SPACE / CLICK TO WARP BETWEEN FLOOR & CEILING!');
  b.gate(76, 'arachnidNeon', 'ARACHNID CORRIDOR');
  b.tunnel(78, 158, 5.2, 'ARACHNID CORRIDOR');
  b.modePortal(78, 'spider', 'SPIDER MODE');

  // Crisp alternating floor & ceiling spikes with clear reaction rhythm
  b.spikes(87, 3, 0);
  b.spikeDown(95, 4.2);
  b.spikeDown(96, 4.2);
  b.spikeDown(97, 4.2);

  // Floating mid-corridor block: warp onto underside (standard) OR early onto main ceiling for Secret Coin 2!
  b.square(102, 2.3, 6, 0.9);
  b.coin(105.0, 4.35, 1);
  b.spikes(103, 5, 0);
  b.spikeDown(112, 4.2);
  b.spikeDown(113, 4.2);
  b.spikeDown(114, 4.2);

  // Mid-corridor 2x FAST speed shift inside Spider Mode!
  b.speedPortal(117, 'fast');
  b.spikes(124, 4, 0);
  b.spikeDown(134, 4.2);
  b.spikeDown(135, 4.2);
  b.spikeDown(136, 4.2);
  b.spikeDown(137, 4.2);
  b.spikes(143, 4, 0);
  b.spikeDown(152, 4.2);
  b.spikeDown(153, 4.2);
  b.spikeDown(154, 4.2);
  b.spikeDown(155, 4.2);

  // Section 3: Open Sky Multi-Speed Chain-Jump Canyon (Cube)
  b.gate(160, 'sunsetAmber', 'VELOCITY CHAIN');
  b.modePortal(161, 'cube', 'CUBE MODE');
  b.speedPortal(164, 'normal');
  b.hint(162, 188, 'LAUNCH OFF SPEED PADS & CHAIN THROUGH 2x / 3x SPEED RINGS!');

  b.square(168, 0, 4, 1);
  b.speedPad(170.8, 1, 'fast');
  b.spikes(172, 23, 0);
  b.circle(175.6, 3.25);
  b.circle(181.2, 3.7, 0.78, 'hyper'); // mid-chain boost to 3x HYPER!
  b.circle(188.2, 3.65);
  b.square(195, 0, 6, 1);

  // Slow-mo precision launch -> snap into 2x FAST speed-ring chain!
  b.speedPad(199.8, 1, 'slow', 16.8);
  b.spikes(201, 13, 0);
  b.circle(201.9, 2.75, 0.8, 'fast');  // hit in slow-mo to surge into 2x FAST!
  b.circle(207.4, 3.25);
  b.square(214, 0, 6.5, 1);
  b.speedPortal(222, 'normal');
  b.beatPillar(224.2, 2.85, 0.85, 1.25, 0.6, 2, 0);

  // Section 4: Gravity-Flipped Velocity Wave + Beat Pillar!
  b.hint(226, 250, 'WAVE MODE + GRAVITY FLIP — WEAVE PAST BEAT PRISMS!');
  b.gate(226, 'acidHyper', 'VELOCITY WAVE');
  b.tunnel(227, 282, 5.4, 'VELOCITY WAVE');
  b.modePortal(227, 'wave', 'WAVE MODE');
  b.speedPortal(230, 'fast');
  b.diamond(239, 1.5, 1.1);
  b.diamond(247, 3.9, 1.1);
  b.gravityPortal(254, -1, 'INVERTED WAVE');
  b.beatPillar(263, 2.1, 0.9, 1.35, 0.85, 2, 0);
  b.diamond(272.5, 4.0, 1.1);
  b.coin(272.5, 1.35, 2); // Secret Coin 3 tucked low in inverted wave!
  b.gravityPortal(279, 1, 'NORMAL GRAVITY');

  // Section 5: Hyper Spider Core Finale (2x FAST -> 3x HYPER Spider Tunnel!)
  b.gate(286, 'crimsonOverdrive', 'HYPER SPIDER CORE');
  b.tunnel(288, 372, 5.4, 'HYPER SPIDER CORE');
  b.modePortal(288, 'spider', 'HYPER SPIDER');
  b.speedPortal(293, 'fast');
  b.hint(288, 310, 'HYPER SPIDER CORE — RIDE THE VERTICAL WARP BEAMS TO VICTORY!');

  b.spikes(300, 4, 0);
  b.spikeDown(309, 4.4);
  b.spikeDown(310, 4.4);
  b.spikeDown(311, 4.4);
  b.spikeDown(312, 4.4);

  // Mid-corridor floating platform in fast Spider mode + mid-air Spider Warp Ring!
  b.square(317, 2.4, 7, 0.9);
  b.spikes(318, 6, 0);
  b.circle(325.8, 2.85); // mid-air spider warp ring right off the block!
  b.spikeDown(330, 4.4);
  b.spikeDown(331, 4.4);
  b.spikeDown(332, 4.4);
  b.spikeDown(333, 4.4);

  // 3x HYPER Spider Sprint!
  b.speedPortal(337, 'hyper');
  b.spikes(345, 5, 0);
  b.spikeDown(356, 4.4);
  b.spikeDown(357, 4.4);
  b.spikeDown(358, 4.4);
  b.spikeDown(359, 4.4);
  b.spikeDown(360, 4.4);
  b.spikes(366, 4, 0);

  // Exit vortex
  b.modePortal(373, 'cube', 'APEX');

  return {
    id: 'arachnid-velocity',
    index: 4,
    name: 'ARACHNID VELOCITY',
    difficulty: 'SPIDER',
    bpm: 142,
    speed: 7.8,
    trackIndex: 3,
    accent: '#c77dff',
    initialPalette: 'arachnidNeon',
    backgroundTheme: 'arachnid',
    initialMode: 'cube',
    initialSpeed: 'normal',
    description: 'Warp floor-to-ceiling in Spider Mode with vertical neon trails, glide inverted Wave, and chain 2x/3x speed jumps.',
    ...b.finish(379),
  };
}

// =========================================================================
// LEVEL 5: MIRROR SWING (136 BPM | Base 7.8 | Ball + Swing + R <-> L Portals)
// Combines Ball rolling gravity flips, mid-air Swingcopter arcs, and
// R <-> L Mirror Portals that flip the entire gameplay direction!
// =========================================================================
function buildLevel5() {
  const b = new LevelBuilder();

  // Section 1: Ball Mode Intro (R -> Right Flow)
  b.hint(2, 26, 'BALL MODE: TAP ON FLOOR OR CEILING TO FLIP GRAVITY & ROLL ACROSS!');
  b.spike(10, 0);
  b.tunnel(14, 78, 5.2, 'BALL CORRIDOR');
  b.modePortal(15, 'ball', 'BALL MODE');

  // Rhythmic floor <-> ceiling Ball flips
  b.spikes(25, 4, 0);
  b.spikeDown(36, 4.2);
  b.spikeDown(37, 4.2);
  b.spikeDown(38, 4.2);
  b.spikeDown(39, 4.2);

  // Mid-corridor floating block: roll on underside or take high ceiling line for Secret Coin 1!
  b.square(47, 2.2, 7, 0.9);
  b.coin(50.5, 4.35, 0);
  b.spikes(48, 6, 0);
  b.spikeDown(60, 4.2);
  b.spikeDown(61, 4.2);
  b.spikeDown(62, 4.2);
  b.spikes(70, 4, 0);

  // Section 2: First <-L Mirror Switch + Swing Mode (<-L Left Flow!)
  b.hint(79, 108, '◀ L MIRROR FLIP + SWING MODE: TAP ANYTIME IN MID-AIR TO SWING!');
  b.gate(79, 'sunsetAmber', '◀ MIRROR SWING');
  b.tunnel(80, 168, 5.8, '◀ MIRROR SWING');
  b.mirrorPortal(80, -1, '◀ L MIRROR');
  b.modePortal(83, 'swing', 'SWING MODE');

  // Spacious Swingcopter obstacles while racing Right-to-Left (<-L)!
  b.diamond(95, 1.5, 1.1);
  b.diamond(105, 4.2, 1.1);
  b.beatPillar(116, 2.2, 0.9, 1.35, 0.85, 2, 0);
  b.diamond(127, 1.5, 1.1);
  b.coin(127, 4.65, 1); // Secret Coin 2: swing high over the diamond!
  b.speedPortal(134, 'fast');
  b.diamond(145, 4.2, 1.1);
  b.beatPillar(157, 2.3, 0.9, 1.3, 0.8, 2, Math.PI * 0.5);

  // Section 3: Rapid R <-> L Switching Ball Corridor (R -> to <- L -> R ->!)
  b.hint(170, 198, 'R ↔ L MIRROR SWITCHING IN BALL MODE — STAY LOCKED TO THE RHYTHM!');
  b.gate(170, 'violetTunnel', 'R ▶ PENDULUM BALL');
  b.tunnel(171, 258, 5.2, 'PENDULUM BALL');
  b.mirrorPortal(171, 1, 'R ▶ NORMAL');
  b.modePortal(174, 'ball', 'BALL MODE');
  b.speedPortal(177, 'normal');

  // Fast R-> Ball hops
  b.spikes(187, 4, 0);
  b.spikeDown(198, 4.2);
  b.spikeDown(199, 4.2);
  b.spikeDown(200, 4.2);
  b.spikeDown(201, 4.2);

  // Mid-Ball <-L Mirror Switch!
  b.mirrorPortal(207, -1, '◀ L MIRROR');
  b.speedPortal(210, 'fast');
  b.spikes(221, 5, 0);
  b.spikeDown(234, 4.2);
  b.spikeDown(235, 4.2);
  b.spikeDown(236, 4.2);
  b.spikeDown(237, 4.2);
  b.spikes(246, 5, 0);

  // Section 4: Open Sky Speed-Ring Transition (R ->) into Swing Finale (<- L -> R ->)!
  b.gate(260, 'mirrorPendulum', 'R ▶ VELOCITY LAUNCH');
  b.mirrorPortal(260, 1, 'R ▶ NORMAL');
  b.modePortal(263, 'cube', 'CUBE MODE');
  b.speedPortal(266, 'normal');

  b.square(271, 0, 4, 1);
  b.speedPad(273.8, 1, 'fast');
  b.spikes(275, 13, 0);
  b.circle(278.4, 3.2);
  b.circle(284.0, 3.35);
  b.square(288.5, 0, 5.5, 1);

  // Section 5: Final <-L Mirror Swing Overdrive!
  b.hint(295, 318, 'FINAL ◀ L MIRROR SWING — WEAVE THE BEAT PRISMS TO THE PORTAL!');
  b.gate(295, 'crimsonOverdrive', '◀ HYPER SWING');
  b.tunnel(296, 366, 5.8, '◀ HYPER SWING');
  b.mirrorPortal(296, -1, '◀ L MIRROR');
  b.modePortal(299, 'swing', 'HYPER SWING');
  b.speedPortal(302, 'fast');

  b.diamond(314, 1.5, 1.1);
  b.beatPillar(326, 2.2, 0.9, 1.35, 0.85, 2, 0);
  b.diamond(338, 4.2, 1.1);
  b.coin(338, 1.35, 2); // Secret Coin 3: dive low in mirrored Swing!
  b.diamond(350, 1.5, 1.1);

  // Final triumphant R -> flip right before the Finish Portal!
  b.mirrorPortal(360, 1, 'R ▶ APEX');
  b.modePortal(366, 'cube', 'APEX');

  return {
    id: 'mirror-swing',
    index: 5,
    name: 'MIRROR SWING',
    difficulty: 'SWING',
    bpm: 136,
    speed: 7.8,
    trackIndex: 4,
    accent: '#00f5d4',
    initialPalette: 'mirrorPendulum',
    backgroundTheme: 'mirrors',
    initialMode: 'cube',
    initialSpeed: 'normal',
    description: 'Master Ball gravity rolls, mid-air Swingcopter arcs, and R ↔ L Mirror Portals that flip gameplay left and right.',
    ...b.finish(374),
  };
}

// =========================================================================
// LEVEL 6: PRISM OVERLOAD (160 BPM | Base 8.2 | EXTREME 1x -> 10x CHAOS!)
// First 50%: spike-heavy hard gauntlet.
// Next 50%: 10 distinct escalating sections (1x -> 10x) cycling UFO, Ship,
// Ball, and Serrated Ball with dense spikes, hybrid visuals & beat flashes!
// =========================================================================
function buildLevel6() {
  const b = new LevelBuilder();

  // === FIRST 50% (x = 0..260): Spike-Heavy Hard Opening ===
  b.hint(2, 24, 'EXTREME LEVEL: SURVIVE THE SPIKE GAUNTLET TO REACH THE 50% 1x→10x DROP!');
  b.spikes(11, 2, 0);
  b.spikes(18, 2, 0);
  b.square(24, 0, 3.2, 1);
  b.spikes(27.2, 3, 0);
  b.square(30.4, 0, 3.2, 2);
  b.spikes(33.6, 5, 0);
  b.circle(36.0, 2.8);
  b.square(39.2, 0, 4.0, 1);
  b.spikes(45, 2, 0);
  b.spikes(52, 2, 0);

  // Spike Canyon + Speed Pad Chain (Secret Coin 1!)
  b.square(58, 0, 4.0, 1);
  b.speedPad(60.8, 1, 'fast');
  b.spikes(62, 18, 0);
  b.circle(65.6, 3.25);
  b.circle(71.4, 3.65, 0.78, 'hyper');
  b.coin(74.8, 4.95, 0);
  b.square(80, 0, 5.5, 1);
  b.speedPortal(83.5, 'normal');

  // Spike Staircase + Rotating Stars
  b.spikes(88, 2, 0);
  b.square(93, 0, 3, 1);
  b.spikes(96, 2, 0);
  b.square(98.5, 0, 3, 2);
  b.spikes(101.5, 5, 0);
  b.circle(104.0, 3.1);
  b.square(107, 0, 3.8, 1);
  b.star(114, 3.1, 0.68);
  b.spikes(118, 2, 0);

  // Mid-First-Half Checkpoint Gate + Gravity Spike Tunnel (x = 128..198)
  b.gate(128, 'deepPrism', 'SPIKE BREACH');
  b.tunnel(130, 198, 5.4, 'SPIKE BREACH');
  b.spikes(135, 2, 0);
  b.gravityPortal(140, -1, 'GRAVITY FLIP');
  b.spikes(144, 12, 0);
  b.spikeDown(148, 4.4);
  b.spikeDown(149, 4.4);
  b.spikeDown(157, 4.4);
  b.spikeDown(158, 4.4);
  b.gravityPortal(164, 1, 'NORMAL GRAVITY');
  b.spikes(170, 2, 0);
  b.square(176, 0, 3.2, 1);
  b.spikes(179.2, 6, 0);
  b.circle(182.0, 2.45);
  b.square(186, 0, 4.0, 1);
  b.spikes(192, 2, 0);

  // Pre-Drop Hyper Wave Surge (x = 200..256, Secret Coin 2!)
  b.gate(200, 'acidHyper', 'PRE-DROP SURGE');
  b.tunnel(201, 252, 5.6, 'PRE-DROP SURGE');
  b.modePortal(201, 'wave', 'WAVE SURGE');
  b.speedPortal(204, 'fast');
  b.spikes(210, 5, 0);
  b.diamond(214, 1.5, 1.05);
  b.spikeDown(221, 4.6);
  b.spikeDown(222, 4.6);
  b.spikeDown(223, 4.6);
  b.diamond(223, 4.0, 1.05);
  b.beatPillar(233, 2.1, 0.9, 1.25, 0.75, 2, 0);
  b.diamond(243, 1.5, 1.05);
  b.coin(243, 4.45, 1);
  b.modePortal(252, 'cube', 'DROP PREP');
  b.speedPortal(254, 'normal');

  // === NEXT 50% (x = 260..520): 10 SECTIONS, 1x -> 10x SPEED, UFO / SHIP / BALL / SERRATED BALL! ===
  b.hint(260, 294, '50% CHAOS DROP: 10 SECTIONS FROM 1x TO 10x — UFO, SHIP, BALL & SERRATED BALL!');
  b.gate(258.8, 'crimsonOverdrive', '50% • 1x→10x OVERLOAD');
  b.tunnel(260, 512, 5.8, '10x OVERLOAD');

  // Section 1 (1x NORMAL — UFO): x = 260..278
  b.modePortal(260, 'ufo', '1x UFO', 0.1, 5.6);
  b.speedPortal(261.8, 'normal', 0.2, 5.4);
  b.spikes(266, 5, 0);
  b.diamond(271.5, 4.35, 1.0);
  b.spikes(274, 3, 0);

  // Section 2 (2x FAST — Ship): x = 278..298
  b.modePortal(278, 'ship', '2x SHIP', 0.1, 5.6);
  b.speedPortal(279.8, 'fast', 0.2, 5.4);
  b.spikes(284, 4, 0);
  b.diamond(286, 1.45, 1.0);
  b.spikeDown(292, 4.8);
  b.spikeDown(293, 4.8);
  b.spikeDown(294, 4.8);
  b.diamond(293.5, 4.25, 1.0);

  // Section 3 (3x HYPER — Ball): x = 298..320
  b.modePortal(298, 'ball', '3x BALL', 0.1, 5.6);
  b.speedPortal(299.8, 'hyper', 0.2, 5.4);
  b.spikes(305, 4, 0);
  b.spikeDown(315, 4.8);
  b.spikeDown(316, 4.8);
  b.spikeDown(317, 4.8);
  b.spikeDown(318, 4.8);

  // Section 4 (4x TURBO — Serrated Ball): x = 320..343
  b.modePortal(320, 'serrated_ball', '4x SERRATED', 0.1, 5.6);
  b.speedPortal(321.8, 'turbo', 0.2, 5.4);
  b.spikes(327, 4, 0);
  b.spikeDown(337, 4.8);
  b.spikeDown(338, 4.8);
  b.spikeDown(339, 4.8);
  b.spikeDown(340, 4.8);

  // Section 5 (5x ULTRA — UFO): x = 343..368
  b.modePortal(343, 'ufo', '5x UFO', 0.1, 5.6);
  b.speedPortal(344.8, 'ultra', 0.2, 5.4);
  b.spikes(350, 6, 0);
  b.diamond(353, 1.45, 1.05);
  b.spikeDown(361, 4.8);
  b.spikeDown(362, 4.8);
  b.spikeDown(363, 4.8);
  b.spikeDown(364, 4.8);
  b.diamond(363, 4.25, 1.05);

  // Section 6 (6x WARP — Ship + Secret Coin 3!): x = 368..394
  b.gate(367, 'acidHyper', '6x HYPER FLASH');
  b.modePortal(368, 'ship', '6x SHIP', 0.1, 5.6);
  b.speedPortal(369.8, 'warp', 0.2, 5.4);
  b.spikes(376, 5, 0);
  b.beatPillar(379, 2.1, 0.9, 1.2, 0.65, 2, 0);
  b.spikes(386, 5, 0);
  b.diamond(388.5, 1.45, 1.05);
  b.coin(388.5, 4.45, 2);

  // Section 7 (7x SONIC — Ball): x = 394..422
  b.modePortal(394, 'ball', '7x BALL', 0.1, 5.6);
  b.speedPortal(395.8, 'sonic', 0.2, 5.4);
  b.spikes(403, 5, 0);
  b.spikeDown(416, 4.8);
  b.spikeDown(417, 4.8);
  b.spikeDown(418, 4.8);
  b.spikeDown(419, 4.8);
  b.spikeDown(420, 4.8);

  // Section 8 (8x MACH — Serrated Ball): x = 422..452
  b.modePortal(422, 'serrated_ball', '8x SERRATED', 0.1, 5.6);
  b.speedPortal(423.8, 'mach', 0.2, 5.4);
  b.spikes(431, 5, 0);
  b.spikeDown(444, 4.8);
  b.spikeDown(445, 4.8);
  b.spikeDown(446, 4.8);
  b.spikeDown(447, 4.8);
  b.spikeDown(448, 4.8);

  // Section 9 (9x NOVA — UFO): x = 452..484
  b.gate(451, 'violetTunnel', '9x→10x SINGULARITY');
  b.modePortal(452, 'ufo', '9x UFO', 0.1, 5.6);
  b.speedPortal(453.8, 'nova', 0.2, 5.4);
  b.spikes(462, 6, 0);
  b.diamond(465, 1.45, 1.05);
  b.spikeDown(476, 4.8);
  b.spikeDown(477, 4.8);
  b.spikeDown(478, 4.8);
  b.spikeDown(479, 4.8);
  b.spikeDown(480, 4.8);
  b.diamond(478, 4.25, 1.05);

  // Section 10 (10x APEX — Ship Finale!): x = 484..512
  b.modePortal(484, 'ship', '10x APEX SHIP', 0.1, 5.6);
  b.speedPortal(485.8, 'apex', 0.2, 5.4);
  b.spikes(493, 6, 0);
  b.diamond(496, 1.45, 1.05);
  b.spikeDown(504, 4.8);
  b.spikeDown(505, 4.8);
  b.spikeDown(506, 4.8);
  b.spikeDown(507, 4.8);
  b.spikeDown(508, 4.8);
  b.diamond(506.5, 4.25, 1.05);

  // Exit vortex
  b.modePortal(512, 'cube', 'APEX', 0.1, 5.6);
  b.speedPortal(514, 'normal', 0.2, 5.4);

  return {
    id: 'prism-overload',
    index: 6,
    name: 'PRISM OVERLOAD',
    difficulty: 'EXTREME',
    bpm: 160,
    speed: 8.2,
    trackIndex: 6,
    accent: '#ff007f',
    initialPalette: 'crimsonOverdrive',
    backgroundTheme: 'hybrid',
    initialMode: 'cube',
    initialSpeed: 'normal',
    description: 'Hard spike gauntlet leading into a crazy 50%–100% 10-section 1x→10x overload across UFO, Ship, Ball, and Serrated Ball.',
    ...b.finish(520),
  };
}

// Universal escalating tier modifier for all levels:
// Tier 1 = balanced base level; each Normal Mode clear steps up speed, tempo, and obstacle intensity!
export function applyTierScaling(level, tier = 1) {
  const safeTier = Math.max(1, Math.floor(tier));
  const k = safeTier - 1;
  const speed = Number(Math.min(level.speed + 2.8, level.speed + k * 0.25).toFixed(2));
  const bpm = Math.min(180, level.bpm + k * 3);

  let entities = level.entities.map((ent) => {
    const copy = { ...ent };
    if (k > 0) {
      if (copy.type === ENTITY.SPIKE_SMALL && safeTier >= 3) {
        copy.type = ENTITY.SPIKE;
        copy.h = 1.0;
      } else if (copy.type === ENTITY.DIAMOND) {
        const scale = Math.min(1.2, 1 + k * 0.03);
        copy.w = Number((copy.w * scale).toFixed(2));
        copy.h = Number((copy.h * scale).toFixed(2));
      } else if (copy.type === ENTITY.STAR) {
        const scale = Math.min(1.18, 1 + k * 0.025);
        copy.radius = Number((copy.radius * scale).toFixed(2));
      } else if (copy.type === ENTITY.BEAT_PILLAR) {
        copy.ampY = Number(Math.min(copy.ampY + 0.35, copy.ampY + k * 0.05).toFixed(2));
      } else if (copy.type === ENTITY.MOVING_SQUARE && copy.ampY) {
        copy.ampY = Number(Math.min(copy.ampY + 0.3, copy.ampY + k * 0.04).toFixed(2));
      }
    }
    return copy;
  });

  const tunnels = level.tunnels.map((t) => ({ ...t }));
  const hints = level.hints.map((h) => ({ ...h }));
  let length = level.length;
  let hasOverdrive = false;

  // Tier 5+: append a physics-calibrated Overdrive sector with 5x/6x speed pads, circles, and Ship Mode!
  if (safeTier >= 5) {
    hasOverdrive = true;
    const baseEndX = level.length;
    entities = entities.filter((e) => e.type !== ENTITY.FINISH);
    let nextId = entities.reduce((maxId, e) => Math.max(maxId, e.id || 0), 0) + 1;
    const add = (item) => {
      item.id = nextId++;
      entities.push(item);
      return item;
    };

    const overdrivePalettes = ['crimsonOverdrive', 'acidHyper', 'cyberCyan', 'arachnidNeon', 'mirrorPendulum'];
    const overdrivePalette = overdrivePalettes[(level.index || 0) % overdrivePalettes.length];

    const gateX = baseEndX - 1;
    add({
      type: ENTITY.GATE,
      x: gateX,
      y: 0,
      w: 0.7,
      h: 6.5,
      paletteKey: overdrivePalette,
      label: `TIER ${safeTier} OVERDRIVE`,
    });
    add({ type: ENTITY.SPEED_PORTAL, x: gateX + 1.5, y: 0.2, w: 0.9, h: 4.6, speedKey: 'normal' });

    const vx5 = speed * SPEED_MODES.ultra.mult;
    const vx6 = speed * SPEED_MODES.warp.mult;

    // Phase A: 5x & 6x Speed-Pad + Speed-Circle Hyper-Chain (Cube)
    hints.push({
      xStart: gateX,
      xEnd: gateX + 36,
      text: 'TIER 5+ OVERDRIVE: HIT 5x & 6x SPEED PADS AND CIRCLES!',
    });

    const x0 = gateX + 6;
    add({ type: ENTITY.SQUARE, x: x0, y: 0, w: 5.2, h: 1, style: 'normal' });
    const pad1X = x0 + 3.8;
    add({ type: ENTITY.SPEED_PAD, x: pad1X, y: 1, w: 1.25, h: 0.38, speedKey: 'ultra', jumpVel: 17.4 });

    const c1X = Number((pad1X + vx5 * 0.27).toFixed(2));
    add({ type: ENTITY.CIRCLE, x: c1X, y: 3.6, radius: 0.84, speedKey: 'warp', jumpVel: 15.2 });

    const land1X = Math.floor(c1X + vx6 * 0.44);
    const land1W = Math.ceil(vx6 * 0.44 + 4.5);
    add({ type: ENTITY.SQUARE, x: land1X, y: 0, w: land1W, h: 1, style: 'normal' });

    for (let sx = Math.ceil(x0 + 5.2); sx + 1 <= land1X - 0.4; sx++) {
      add({ type: ENTITY.SPIKE, x: sx, y: 0, w: 1, h: 1 });
    }

    const pad2X = land1X + land1W - 1.5;
    add({ type: ENTITY.SPEED_PAD, x: pad2X, y: 1, w: 1.25, h: 0.38, speedKey: 'warp', jumpVel: 16.6 });

    const c2X = Number((pad2X + vx6 * 0.27).toFixed(2));
    add({ type: ENTITY.CIRCLE, x: c2X, y: 3.5, radius: 0.84, speedKey: 'ultra', jumpVel: 14.8 });

    const pit2EndX = Math.floor(c2X + vx5 * 0.42);
    for (let sx = Math.ceil(land1X + land1W); sx + 1 <= pit2EndX; sx++) {
      add({ type: ENTITY.SPIKE, x: sx, y: 0, w: 1, h: 1 });
    }

    const shipStartX = Math.ceil(c2X + vx5 * 0.86 + 3);

    // Phase B: Ship Mode Overdrive Corridor (5x -> 6x Flight!)
    const d5 = Math.max(10.5, Number((vx5 * 0.74).toFixed(1)));
    const d6 = Math.max(12.0, Number((vx6 * 0.74).toFixed(1)));
    const midBoostX = shipStartX + d5 * 2.85;
    const shipEndX = Math.ceil(midBoostX + d6 * 3.1 + 5);

    tunnels.push({ xStart: shipStartX, xEnd: shipEndX, ceilingY: 5.6, label: 'OVERDRIVE SHIP' });
    const segLen = 2;
    for (let tx = shipStartX; tx < shipEndX; tx += segLen) {
      const w = Math.min(segLen, shipEndX - tx);
      add({ type: ENTITY.SQUARE, x: tx, y: 5.6, w, h: 1.5, style: 'tunnel' });
    }

    add({ type: ENTITY.MODE_PORTAL, x: shipStartX, y: 0.1, w: 0.95, h: 5.4, mode: 'ship', label: 'SHIP MODE' });
    add({ type: ENTITY.SPEED_PORTAL, x: shipStartX + 2.2, y: 0.2, w: 0.9, h: 5.2, speedKey: 'ultra' });

    hints.push({
      xStart: shipStartX,
      xEnd: shipStartX + 24,
      text: 'SHIP MODE: HOLD SPACE / CLICK TO FLY UP, RELEASE TO DIVE!',
    });

    // Obstacle 1 (5x ULTRA): low diamond + floor spike
    const obs1X = Number((shipStartX + d5).toFixed(2));
    add({ type: ENTITY.DIAMOND, x: obs1X, y: 1.45, w: 1.05, h: 1.05 });
    add({ type: ENTITY.SPIKE, x: Math.floor(obs1X - 0.5), y: 0, w: 1, h: 1 });

    // Obstacle 2 (5x ULTRA): high diamond + ceiling spike
    const obs2X = Number((shipStartX + d5 * 2).toFixed(2));
    add({ type: ENTITY.DIAMOND, x: obs2X, y: 4.2, w: 1.05, h: 1.05 });
    add({ type: ENTITY.SPIKE_DOWN, x: Math.floor(obs2X - 0.5), y: 4.6, w: 1, h: 1 });

    // Mid-corridor 6x WARP Boost (Circle + Portal backup)
    add({ type: ENTITY.CIRCLE, x: Number(midBoostX.toFixed(2)), y: 2.8, radius: 0.85, speedKey: 'warp', jumpVel: null });
    add({ type: ENTITY.SPEED_PORTAL, x: Number((midBoostX + 1.0).toFixed(2)), y: 0.2, w: 0.9, h: 5.2, speedKey: 'warp' });

    if (level.id === 'mirror-swing') {
      add({ type: ENTITY.MIRROR_PORTAL, x: Number((midBoostX + 2.5).toFixed(2)), y: 0.1, w: 0.95, h: 5.4, mirrorDir: -1, label: '◀ L MIRROR' });
    }

    // Obstacle 3 (6x WARP): beat-synced laser prism pillar
    const obs3X = Number((midBoostX + d6).toFixed(2));
    add({
      type: ENTITY.BEAT_PILLAR,
      x: obs3X,
      y: 2.15,
      baseY: 2.15,
      w: 0.9,
      h: 1.25,
      ampY: 0.75,
      beatsPerCycle: 2,
      phase: 0,
    });

    // Obstacle 4 & 5 (6x WARP): alternating height diamonds
    const altLowFirst = (level.index || 0) % 2 === 0;
    const obs4X = Number((midBoostX + d6 * 2).toFixed(2));
    const obs5X = Number((midBoostX + d6 * 3).toFixed(2));
    add({ type: ENTITY.DIAMOND, x: obs4X, y: altLowFirst ? 1.45 : 4.2, w: 1.05, h: 1.05 });
    add({ type: ENTITY.DIAMOND, x: obs5X, y: altLowFirst ? 4.2 : 1.45, w: 1.05, h: 1.05 });

    if (level.id === 'mirror-swing') {
      add({ type: ENTITY.MIRROR_PORTAL, x: shipEndX - 4, y: 0.1, w: 0.95, h: 5.4, mirrorDir: 1, label: 'R ▶ APEX' });
    }

    // Exit back to Cube & Finish Portal
    add({ type: ENTITY.MODE_PORTAL, x: shipEndX, y: 0.1, w: 0.95, h: 5.4, mode: 'cube', label: 'APEX' });
    add({ type: ENTITY.SPEED_PORTAL, x: shipEndX + 2, y: 0.2, w: 0.9, h: 4.6, speedKey: 'normal' });
    length = shipEndX + 8;
    add({ type: ENTITY.FINISH, x: length, y: 0, w: 1.5, h: 6.0 });
  }

  return {
    ...level,
    entities,
    tunnels,
    hints,
    length,
    speed,
    bpm,
    tier: safeTier,
    hasOverdrive,
    hudName: safeTier > 1 ? `${level.name} • T${safeTier}` : level.name,
    isEscalating: true,
    buildTier: (nextTier) => applyTierScaling(level, nextTier),
  };
}

function makeEscalatingLevel(builderFn) {
  return applyTierScaling(builderFn(), 1);
}

export const LEVELS = [
  buildStarterLevel(),
  makeEscalatingLevel(buildLevel1),
  makeEscalatingLevel(buildLevel2),
  makeEscalatingLevel(buildLevel3),
  makeEscalatingLevel(buildLevel4),
  makeEscalatingLevel(buildLevel5),
  makeEscalatingLevel(buildLevel6),
];
