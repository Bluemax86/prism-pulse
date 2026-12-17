// Core world & physics constants (tile-based so jumps are frame-rate independent and predictable)

export const TILE = 52; // pixels per world tile at base scale

export const PHYSICS = {
  FIXED_DT: 1 / 120,      // 120 Hz fixed simulation step
  GRAVITY: 55.5,          // tiles / s^2 (crisp yet forgiving jump arc)
  JUMP_VEL: 16.6,         // tiles / s -> apex = 2.48 tiles, flat air time = 0.598s
  RING_JUMP_VEL: 16.7,    // tiles / s -> fresh mid-air jump from glowing circle
  PAD_JUMP_VEL: 20.8,     // tiles / s -> high bounce pad launch (~3.90 tiles high)
  SPEED_PAD_JUMP_VEL: 17.4, // tiles / s -> crisp speed-change launch into chain jumps
  MAX_FALL_VEL: -28.0,    // terminal fall velocity in tiles / s
  PLAYER_W: 0.88,         // player hitbox width in tiles
  PLAYER_H: 0.88,         // player hitbox height in tiles
  COYOTE_TIME: 0.11,      // generous coyote jump forgiveness after walking off a square
  JUMP_BUFFER: 0.15,      // generous pre-landing / pre-circle jump input buffer
  STEP_SNAP: 0.32,        // forgiving vertical snap when player feet are near top of a square
  DEATH_PAUSE: 0.52,      // seconds to show shatter particles before respawn
  PRACTICE_AUTO_CP_DIST: 18, // tiles between automatic checkpoints in Practice Mode
  SPIDER_DEFAULT_CEILING: 5.5, // fallback upper bound if in spider mode outside a tunnel
  WAVE_SLOPE: 0.92,          // Wave mode vertical-to-horizontal slope (~42.6 deg crisp diagonal)
  WAVE_HITBOX: 0.56,         // sleek tighter hitbox for Wave dart mode
  BALL_GRAVITY: 52.0,        // crisp gravity roll arc for Ball mode
  SWING_GRAVITY: 32.0,       // smooth floaty gravity for mid-air Swing (Swingcopter) arcs
  SWING_MAX_VEL: 12.2,       // terminal vertical speed in Swing mode so arcs stay readable & rhythmic
  SWING_FLIP_IMPULSE: 2.2,   // snappy initial turn impulse when flipping Swing gravity mid-air
  SHIP_GRAVITY: 29.0,        // downward pull when jump is released in Ship mode
  SHIP_THRUST: 34.0,         // upward thrust when jump is held in Ship mode
  SHIP_MAX_VEL: 11.5,        // terminal vertical flight speed in Ship mode
  SHIP_RING_VEL: 9.8,        // crisp impulse when activating a circle in Ship mode
  UFO_GRAVITY: 42.0,         // snappy gravity for Flappy-style mid-air UFO hops
  UFO_JUMP_VEL: 13.4,        // crisp upward hop impulse on every tap in UFO mode
  UFO_MAX_VEL: 16.0,         // terminal vertical speed in UFO mode
  SERRATED_BALL_GRAVITY: 68.0, // hyper-snappy gravity for high-speed Serrated Ball flips
  SERRATED_BALL_IMPULSE: 6.2,  // punchy surface-flip launch in Serrated Ball mode
};

export const SPEED_MODES = {
  slow: { mult: 0.78, label: '0.8x SLOW', chevrons: 1, color: '#4cc9f0' },
  normal: { mult: 1.0, label: '1x NORMAL', chevrons: 1, color: '#39ff14' },
  fast: { mult: 1.28, label: '2x FAST', chevrons: 2, color: '#ffb703' },
  hyper: { mult: 1.48, label: '3x HYPER', chevrons: 3, color: '#ff2a85' },
  turbo: { mult: 1.58, label: '4x TURBO', chevrons: 4, color: '#ff3b30' },
  ultra: { mult: 1.66, label: '5x ULTRA', chevrons: 5, color: '#ff5500' },
  warp: { mult: 1.84, label: '6x WARP', chevrons: 6, color: '#d946ef' },
  sonic: { mult: 2.0, label: '7x SONIC', chevrons: 7, color: '#00f5ff' },
  mach: { mult: 2.18, label: '8x MACH', chevrons: 8, color: '#ccff00' },
  nova: { mult: 2.36, label: '9x NOVA', chevrons: 9, color: '#ff007f' },
  apex: { mult: 2.55, label: '10x APEX', chevrons: 10, color: '#ffffff' },
};

export const SKIN_UNLOCKS = [
  { id: 0, name: 'Prism Core', coinsRequired: 0 },
  { id: 1, name: 'Cyber Cross', coinsRequired: 0 },
  { id: 2, name: 'Neon Diamond', coinsRequired: 0 },
  { id: 3, name: 'Pulse Circuit', coinsRequired: 0 },
  { id: 4, name: 'Solar Prism', coinsRequired: 3 },
  { id: 5, name: 'Arachnid Prime', coinsRequired: 6 },
  { id: 6, name: 'Mirror Orb', coinsRequired: 9 },
];

export const ENTITY = {
  SQUARE: 'square',             // Safe solid neon block (land on top, bonk head safely underneath)
  MOVING_SQUARE: 'moving_square', // Oscillating safe square platform (supports beatSync!)
  SPIKE: 'spike',               // Pointed triangle (pointing up) - lethal
  SPIKE_DOWN: 'spike_down',     // Pointed triangle (pointing down, for tunnels) - lethal
  SPIKE_SMALL: 'spike_small',   // Shorter sharp pointed triangle - lethal
  DIAMOND: 'diamond',           // Floating pointed diamond crystal - lethal
  STAR: 'star',                 // Rotating pointed neon star/saw - lethal (supports beatSync!)
  BEAT_PILLAR: 'beat_pillar',   // Music-synced oscillating neon laser prism - lethal
  COIN: 'coin',                 // Secret Neon Prism Coin (3 per level, unlocks skins!)
  CIRCLE: 'circle',             // Glowing jump-through circle (refreshes mid-air jump; optional speed shift!)
  BOUNCE_PAD: 'bounce_pad',     // High-arc synth jump pad on top of floor/squares
  SPEED_PAD: 'speed_pad',       // Speed-change launch pad you jump off to trigger chain jumps
  SPEED_PORTAL: 'speed_portal', // Speed-change chevron portal (0.8x, 1x..10x)
  MODE_PORTAL: 'mode_portal',   // Mode-switch portal ('cube' | 'spider' | 'wave' | 'ball' | 'swing' | 'ship' | 'ufo' | 'serrated_ball')
  GRAVITY_PORTAL: 'gravity_portal', // Gravity-flip portal (gravityDir: -1 inverted | 1 normal)
  MIRROR_PORTAL: 'mirror_portal',   // R <-> L horizontal direction switch portal (mirrorDir: -1 left | 1 right)
  JUMP_MARKER: 'jump_marker',       // Non-lethal glowing takeoff cue chevron before big jumps
  GATE: 'gate',                     // Color/vibe shift portal gate (non-lethal, dynamic visual shift)
  FINISH: 'finish',             // Level completion vortex portal
};

export const STORAGE_KEY = 'prism_pulse_save_v1';
