// Procedural Web Audio API Synthwave Music & Sound Effects Engine
// Generates 3 distinct multi-track synthwave songs + beat-reactive telemetry + crisp SFX.

const MIDI_TO_HZ = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

// 3 handcrafted synthwave tracks (16th-note step patterns across 4-bar / 64-step loops)
const TRACKS = [
  {
    name: 'Neon Horizon',
    bpm: 128,
    // A minor -> F -> C -> G (each chord lasts 16 steps = 1 bar)
    bassRoots: [33, 29, 36, 31], // A1, F1, C2, G1
    chords: [
      [57, 60, 64], // Am
      [53, 57, 60], // F
      [60, 64, 67], // C
      [55, 59, 62], // G
    ],
    // 64-step melodic lead (0 = rest)
    lead: [
      69, 0, 72, 0, 76, 0, 72, 0, 79, 0, 76, 0, 72, 0, 71, 0,
      69, 0, 65, 0, 69, 0, 72, 0, 76, 0, 72, 0, 69, 0, 0, 0,
      72, 0, 76, 0, 79, 0, 76, 0, 81, 0, 79, 0, 76, 0, 72, 0,
      74, 0, 71, 0, 74, 0, 79, 0, 76, 0, 74, 0, 71, 0, 67, 0,
    ],
    arpOffsets: [0, 7, 12, 7, 0, 12, 15, 12],
    leadWave: 'sawtooth',
    bassCutoff: 780,
  },
  {
    name: 'Prism Tunnel',
    bpm: 138,
    // D minor -> Bb -> G -> A
    bassRoots: [38, 34, 31, 33], // D2, Bb1, G1, A1
    chords: [
      [62, 65, 69], // Dm
      [58, 62, 65], // Bb
      [55, 58, 62], // Gm
      [57, 61, 64], // A
    ],
    lead: [
      74, 0, 77, 0, 81, 0, 77, 74, 0, 72, 74, 0, 77, 0, 0, 0,
      70, 0, 74, 0, 77, 0, 74, 70, 0, 69, 70, 0, 74, 0, 0, 0,
      67, 0, 70, 0, 74, 0, 79, 0, 77, 0, 74, 0, 70, 0, 0, 0,
      73, 0, 76, 0, 81, 0, 79, 0, 76, 0, 73, 0, 69, 0, 0, 0,
    ],
    arpOffsets: [0, 12, 7, 12, 3, 12, 7, 15],
    leadWave: 'square',
    bassCutoff: 960,
  },
  {
    name: 'Hypercore',
    bpm: 148,
    // E minor -> C -> D -> B
    bassRoots: [40, 36, 38, 35], // E2, C2, D2, B1
    chords: [
      [64, 67, 71], // Em
      [60, 64, 67], // C
      [62, 66, 69], // D
      [59, 63, 66], // B
    ],
    lead: [
      76, 79, 83, 0, 79, 0, 83, 0, 88, 0, 86, 0, 83, 0, 79, 0,
      72, 76, 79, 0, 76, 0, 79, 0, 84, 0, 83, 0, 79, 0, 76, 0,
      74, 78, 81, 0, 78, 0, 81, 0, 86, 0, 83, 0, 81, 0, 78, 0,
      75, 0, 78, 0, 83, 0, 86, 83, 78, 0, 75, 0, 71, 0, 0, 0,
    ],
    arpOffsets: [0, 7, 12, 19, 12, 7, 15, 12],
    leadWave: 'sawtooth',
    bassCutoff: 1150,
  },
  {
    name: 'Arachnid Velocity',
    bpm: 142,
    // F# minor -> D -> E -> C# (sharp cybernetic synthwave energy for Spider & Speed Chains!)
    bassRoots: [42, 38, 40, 37], // F#2, D2, E2, C#2
    chords: [
      [66, 69, 73], // F#m
      [62, 66, 69], // D
      [64, 68, 71], // E
      [61, 65, 68], // C#
    ],
    lead: [
      78, 0, 81, 78, 85, 0, 81, 0, 88, 0, 85, 81, 78, 0, 76, 0,
      74, 0, 78, 74, 81, 0, 78, 0, 86, 0, 85, 81, 78, 0, 74, 0,
      76, 0, 80, 76, 83, 0, 80, 0, 88, 0, 86, 83, 80, 0, 76, 0,
      77, 0, 80, 0, 85, 0, 89, 85, 80, 0, 77, 0, 73, 0, 0, 0,
    ],
    arpOffsets: [0, 7, 12, 15, 12, 7, 19, 12],
    leadWave: 'square',
    bassCutoff: 1080,
  },
  {
    name: 'Mirror Swing',
    bpm: 136,
    // C minor -> Ab -> Bb -> G (hypnotic pendulum synthwave groove for Ball, Swing & R<->L Mirror!)
    bassRoots: [36, 32, 34, 31], // C2, Ab1, Bb1, G1
    chords: [
      [60, 63, 67], // Cm
      [56, 60, 63], // Ab
      [58, 62, 65], // Bb
      [55, 59, 62], // G
    ],
    lead: [
      72, 0, 75, 0, 79, 75, 72, 0, 84, 0, 82, 0, 79, 0, 75, 0,
      72, 0, 68, 0, 72, 75, 79, 0, 80, 0, 79, 0, 75, 0, 72, 0,
      74, 0, 77, 0, 82, 77, 74, 0, 86, 0, 82, 0, 77, 0, 74, 0,
      79, 0, 74, 0, 71, 0, 74, 79, 83, 0, 79, 0, 74, 0, 0, 0,
    ],
    arpOffsets: [0, 3, 7, 12, 15, 12, 7, 3],
    leadWave: 'sawtooth',
    bassCutoff: 1020,
  },
  {
    name: 'First Steps',
    bpm: 108,
    soft: true,
    // C major -> G -> Am -> F (calm, bright, gentle starter groove)
    bassRoots: [36, 31, 33, 29], // C2, G1, A1, F1
    chords: [
      [60, 64, 67], // C
      [55, 59, 62], // G
      [57, 60, 64], // Am
      [53, 57, 60], // F
    ],
    lead: [
      72, 0, 0, 0, 76, 0, 0, 0, 79, 0, 0, 0, 76, 0, 0, 0,
      74, 0, 0, 0, 71, 0, 0, 0, 74, 0, 0, 0, 71, 0, 0, 0,
      72, 0, 0, 0, 76, 0, 0, 0, 81, 0, 0, 0, 76, 0, 0, 0,
      77, 0, 0, 0, 72, 0, 0, 0, 76, 0, 0, 0, 72, 0, 0, 0,
    ],
    arpOffsets: [0, 4, 7, 12, 7, 4, 0, 7],
    leadWave: 'triangle',
    bassCutoff: 580,
  },
  {
    name: 'Prism Overload',
    bpm: 160,
    // F minor -> Db -> Ab -> Eb (hyper-upbeat 160 BPM rave/synthwave overdrive!)
    bassRoots: [41, 37, 44, 39], // F2, Db2, Ab2, Eb2
    chords: [
      [65, 68, 72], // Fm
      [61, 65, 68], // Db
      [68, 72, 75], // Ab
      [63, 67, 70], // Eb
    ],
    lead: [
      77, 80, 84, 80, 89, 0, 87, 84, 80, 84, 87, 0, 84, 80, 77, 0,
      73, 77, 80, 77, 85, 0, 84, 80, 77, 80, 85, 0, 84, 80, 77, 0,
      80, 84, 87, 84, 92, 0, 91, 87, 84, 87, 92, 0, 91, 87, 84, 0,
      75, 79, 82, 79, 87, 0, 89, 87, 82, 87, 91, 0, 87, 82, 79, 0,
    ],
    arpOffsets: [0, 7, 12, 15, 19, 15, 12, 7],
    leadWave: 'sawtooth',
    bassCutoff: 1280,
  },
];

export class SynthAudio {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.noiseBuffer = null;

    this.muted = false;
    this.playing = false;
    this.trackIndex = 0;
    this.currentStep = 0;
    this.nextStepTime = 0;
    this.timerId = null;

    // Beat-reactive state for visuals
    this.lastBeatTime = 0;
    this.beatDuration = 60 / 128;
    this.eqLevels = new Float32Array(16);
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : 0.72;
    this.masterGain.connect(this.ctx.destination);

    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = 0.56;
    this.musicGain.connect(this.masterGain);

    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.value = 0.85;
    this.sfxGain.connect(this.masterGain);

    // Pre-bake 1 second of white noise for snare, hi-hat, and shatter SFX
    const sampleRate = this.ctx.sampleRate;
    this.noiseBuffer = this.ctx.createBuffer(1, sampleRate, sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < sampleRate; i++) {
      data[i] = Math.random() * 2 - 1;
    }
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.72, this.ctx.currentTime, 0.02);
    }
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  startMusic(trackIndex = 0, offsetSeconds = 0) {
    this.init();
    if (!this.ctx) return;

    this.stopMusic();
    this.trackIndex = trackIndex % TRACKS.length;
    const track = TRACKS[this.trackIndex];
    const stepDur = 60 / track.bpm / 4; // 16th note
    this.beatDuration = 60 / track.bpm;

    // Align step roughly to offsetSeconds (handy when respawning at Practice checkpoints)
    this.currentStep = Math.floor(Math.max(0, offsetSeconds) / stepDur) % 64;
    this.nextStepTime = this.ctx.currentTime + 0.04;
    this.lastBeatTime = this.ctx.currentTime;
    this.playing = true;

    this.timerId = setInterval(() => this._scheduler(), 25);
  }

  stopMusic() {
    this.playing = false;
    if (this.timerId !== null) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  pauseMusic() {
    this.stopMusic();
  }

  _scheduler() {
    if (!this.playing || !this.ctx) return;
    const track = TRACKS[this.trackIndex];
    const stepDur = 60 / track.bpm / 4;
    const lookahead = 0.12;

    while (this.nextStepTime < this.ctx.currentTime + lookahead) {
      this._scheduleStep(this.currentStep, this.nextStepTime, stepDur, track);
      this.nextStepTime += stepDur;
      this.currentStep = (this.currentStep + 1) % 64;
    }
  }

  _scheduleStep(step, time, stepDur, track) {
    const bar = Math.floor(step / 16);
    const stepInBar = step % 16;

    // Kick drum: four-on-the-floor (steps 0, 4, 8, 12) + occasional syncopated kick
    if (stepInBar % 4 === 0 || (bar === 3 && stepInBar === 14)) {
      this._triggerKick(time);
      this.lastBeatTime = time;
      this._bumpEq(0, 4, 1.0);
    }

    // Snare: steps 4 and 12
    if (stepInBar === 4 || stepInBar === 12) {
      this._triggerSnare(time);
      this._bumpEq(4, 9, 0.85);
    }

    // Crisp Hi-Hats: off-beats & 16th accents
    if (stepInBar % 2 === 1 || (!track.soft && this.trackIndex >= 2 && stepInBar % 2 === 0)) {
      this._triggerHat(time, stepInBar % 4 === 2 ? 0.11 : 0.055);
      this._bumpEq(11, 16, 0.65);
    }

    // Rolling 16th-note Synthwave Bassline (octave bounce)
    const root = track.bassRoots[bar];
    const bassNote = stepInBar % 2 === 1 ? root + 12 : root;
    this._triggerBass(time, MIDI_TO_HZ(bassNote), stepDur * 0.92, track.bassCutoff);
    this._bumpEq(1, 5, 0.55);

    // Pad chord swell on beat 1 of each bar
    if (stepInBar === 0) {
      this._triggerPad(time, track.chords[bar], stepDur * 15.5);
    }

    // Sparkling Arpeggio (every 8th note)
    if (stepInBar % 2 === 0) {
      const arpIdx = (stepInBar / 2) % track.arpOffsets.length;
      const arpNote = root + 24 + track.arpOffsets[arpIdx];
      this._triggerArp(time, MIDI_TO_HZ(arpNote), stepDur * 1.4);
      this._bumpEq(7, 13, 0.5);
    }

    // Lead Synth Melody
    const leadMidi = track.lead[step];
    if (leadMidi > 0) {
      this._triggerLead(time, MIDI_TO_HZ(leadMidi), stepDur * 1.85, track.leadWave);
      this._bumpEq(6, 12, 0.8);
    }
  }

  _bumpEq(start, end, amount) {
    for (let i = start; i < end && i < this.eqLevels.length; i++) {
      this.eqLevels[i] = Math.min(1, Math.max(this.eqLevels[i], amount * (0.75 + Math.random() * 0.35)));
    }
  }

  updateVisuals(dt) {
    const decay = Math.exp(-dt * 8.5);
    for (let i = 0; i < this.eqLevels.length; i++) {
      this.eqLevels[i] *= decay;
    }
  }

  getBeatPulse() {
    if (!this.playing || !this.ctx) {
      // Gentle ambient pulse in menu
      const t = performance.now() * 0.001;
      const phase = (t * 2.13) % 1;
      return Math.pow(1 - phase, 2.8) * 0.55;
    }
    const elapsed = Math.max(0, this.ctx.currentTime - this.lastBeatTime);
    const phase = Math.min(1, elapsed / this.beatDuration);
    return Math.pow(1 - phase, 2.4);
  }

  getSpectrum() {
    return this.eqLevels;
  }

  // --- Synth Voices ---

  _triggerKick(time) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, time);
    osc.frequency.exponentialRampToValueAtTime(38, time + 0.11);

    gain.gain.setValueAtTime(0.75, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.22);

    osc.connect(gain);
    gain.connect(this.musicGain);
    osc.start(time);
    osc.stop(time + 0.23);
  }

  _triggerSnare(time) {
    if (!this.noiseBuffer) return;
    // Gated noise
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1850, time);
    filter.Q.value = 0.9;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.32, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.18);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    src.start(time);
    src.stop(time + 0.19);

    // Body tone
    const osc = this.ctx.createOscillator();
    const og = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(210, time);
    osc.frequency.exponentialRampToValueAtTime(115, time + 0.08);
    og.gain.setValueAtTime(0.22, time);
    og.gain.exponentialRampToValueAtTime(0.001, time + 0.09);
    osc.connect(og);
    og.connect(this.musicGain);
    osc.start(time);
    osc.stop(time + 0.1);
  }

  _triggerHat(time, volume) {
    if (!this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 7200;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.05);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    src.start(time);
    src.stop(time + 0.055);
  }

  _triggerBass(time, freq, dur, cutoff) {
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff * 1.4, time);
    filter.frequency.exponentialRampToValueAtTime(cutoff * 0.35, time + dur);
    filter.Q.value = 3.2;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.28, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    osc.start(time);
    osc.stop(time + dur + 0.01);
  }

  _triggerPad(time, midiChord, dur) {
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(950, time);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(0.065, time + 0.16);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    filter.connect(gain);
    gain.connect(this.musicGain);

    for (const midi of midiChord) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(MIDI_TO_HZ(midi), time);
      osc.detune.value = (Math.random() - 0.5) * 10;
      osc.connect(filter);
      osc.start(time);
      osc.stop(time + dur + 0.02);
    }
  }

  _triggerArp(time, freq, dur) {
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.085, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc.connect(gain);
    gain.connect(this.musicGain);
    osc.start(time);
    osc.stop(time + dur + 0.01);
  }

  _triggerLead(time, freq, dur, waveType) {
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    osc1.type = waveType;
    osc2.type = 'sawtooth';
    osc1.frequency.setValueAtTime(freq, time);
    osc2.frequency.setValueAtTime(freq, time);
    osc2.detune.value = 9;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(3200, time);
    filter.frequency.exponentialRampToValueAtTime(1100, time + dur);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(0.11, time + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);

    osc1.start(time);
    osc2.start(time);
    osc1.stop(time + dur + 0.02);
    osc2.stop(time + dur + 0.02);
  }

  // --- Gameplay SFX ---

  playJump() {
    this.init();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(270, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.09);

    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  playRingPass() {
    this.init();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.exponentialRampToValueAtTime(990, now + 0.12);

    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  playRingJump(combo = 1) {
    this.init();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const semitoneBoost = Math.min(combo - 1, 6) * 2;
    const baseMidi = 72 + semitoneBoost;
    const notes = [baseMidi, baseMidi + 4, baseMidi + 7];

    notes.forEach((midi, i) => {
      const t = now + i * 0.025;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(MIDI_TO_HZ(midi), t);

      gain.gain.setValueAtTime(0.22, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.19);
    });
  }

  playBouncePad() {
    this.init();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(1040, now + 0.16);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 2200;

    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.21);
  }

  playCheckpoint() {
    this.init();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    [76, 83].forEach((midi, idx) => {
      const t = now + idx * 0.045;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(MIDI_TO_HZ(midi), t);
      gain.gain.setValueAtTime(0.18, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.21);
    });
  }

  playGate() {
    this.init();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(920, now + 0.22);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  playSpiderWarp(goingUp = true) {
    this.init();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;

    // Snappy vertical warp zip
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    if (goingUp) {
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(1180, now + 0.085);
    } else {
      osc.frequency.setValueAtTime(980, now);
      osc.frequency.exponentialRampToValueAtTime(210, now + 0.085);
    }

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = goingUp ? 1600 : 1100;
    filter.Q.value = 1.4;

    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.11);

    // Crisp mechanical landing click
    const click = this.ctx.createOscillator();
    const cg = this.ctx.createGain();
    click.type = 'triangle';
    click.frequency.setValueAtTime(goingUp ? 720 : 480, now + 0.02);
    click.frequency.exponentialRampToValueAtTime(160, now + 0.07);
    cg.gain.setValueAtTime(0.2, now + 0.02);
    cg.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    click.connect(cg);
    cg.connect(this.sfxGain);
    click.start(now + 0.02);
    click.stop(now + 0.085);
  }

  playSpeedChange(speedKey = 'fast') {
    this.init();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const notes =
      speedKey === 'apex'
        ? [79, 84, 88, 91, 96, 100]
        : speedKey === 'nova'
          ? [77, 82, 86, 89, 94, 98]
          : speedKey === 'mach'
            ? [76, 81, 85, 88, 93, 97]
            : speedKey === 'sonic'
              ? [75, 80, 84, 88, 92, 96]
              : speedKey === 'warp'
                ? [74, 79, 84, 88, 93, 98]
                : speedKey === 'ultra'
                  ? [71, 76, 81, 86, 91]
                  : speedKey === 'turbo'
                    ? [70, 75, 80, 85]
                    : speedKey === 'hyper'
                      ? [69, 76, 81, 88]
                      : speedKey === 'fast'
                        ? [66, 73, 78]
                        : speedKey === 'slow'
                          ? [73, 69, 64]
                          : [64, 71];

    notes.forEach((midi, i) => {
      const t = now + i * 0.024;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = speedKey === 'slow' ? 'sine' : 'sawtooth';
      osc.frequency.setValueAtTime(MIDI_TO_HZ(midi), t);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 2600;

      gain.gain.setValueAtTime(0.16, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.17);
    });
  }

  playModePortal(mode = 'spider') {
    this.init();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const seq =
      mode === 'spider'
        ? [61, 68, 73, 80]
        : mode === 'wave'
          ? [67, 74, 79, 86]
          : mode === 'ball'
            ? [60, 67, 72]
            : mode === 'serrated_ball'
              ? [60, 66, 72, 78]
              : mode === 'swing'
                ? [63, 67, 72, 79]
                : mode === 'ship'
                  ? [62, 69, 74, 81]
                  : mode === 'ufo'
                    ? [65, 72, 77, 84]
                    : [64, 71, 76];
    seq.forEach((midi, i) => {
      const t = now + i * 0.032;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(MIDI_TO_HZ(midi), t);
      gain.gain.setValueAtTime(0.22, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.23);
    });
  }

  playSwingFlip(goingUp = true) {
    this.init();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    if (goingUp) {
      osc.frequency.setValueAtTime(260, now);
      osc.frequency.exponentialRampToValueAtTime(640, now + 0.11);
    } else {
      osc.frequency.setValueAtTime(580, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.11);
    }
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  playMirrorPortal(toLeft = true) {
    this.init();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const notes = toLeft ? [79, 75, 72, 67] : [67, 72, 75, 79];
    notes.forEach((midi, i) => {
      const t = now + i * 0.035;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(MIDI_TO_HZ(midi), t);
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 2400;
      gain.gain.setValueAtTime(0.17, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.21);
    });
  }

  playGravityFlip(inverted = true) {
    this.init();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    if (inverted) {
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.16);
    } else {
      osc.frequency.setValueAtTime(820, now);
      osc.frequency.exponentialRampToValueAtTime(260, now + 0.16);
    }
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  playCoin(coinIndex = 0) {
    this.init();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const base = 79 + coinIndex * 2;
    const notes = [base, base + 4, base + 7, base + 12];
    notes.forEach((midi, i) => {
      const t = now + i * 0.036;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(MIDI_TO_HZ(midi), t);
      gain.gain.setValueAtTime(0.24, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  playNewBest() {
    this.init();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    [76, 80, 83, 88].forEach((midi, i) => {
      const t = now + i * 0.04;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(MIDI_TO_HZ(midi), t);
      gain.gain.setValueAtTime(0.18, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.25);
    });
  }

  playCrash() {
    this.init();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;

    // Sub-bass drop
    const osc = this.ctx.createOscillator();
    const og = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(32, now + 0.26);
    og.gain.setValueAtTime(0.36, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(og);
    og.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.29);

    // Shatter noise burst
    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1400, now);
      filter.frequency.exponentialRampToValueAtTime(280, now + 0.24);
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.38, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      src.connect(filter);
      filter.connect(ng);
      ng.connect(this.sfxGain);
      src.start(now);
      src.stop(now + 0.27);
    }
  }

  playVictory() {
    this.init();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const fanfare = [69, 73, 76, 81, 85, 88];
    fanfare.forEach((midi, i) => {
      const t = now + i * 0.075;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(MIDI_TO_HZ(midi), t);
      gain.gain.setValueAtTime(0.25, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.44);
    });
  }
}
