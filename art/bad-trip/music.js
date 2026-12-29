/*
 * Rat Race (Direction 5: Bad Trip) — Programmatic Darkwave/Synthwave Soundtrack
 * Based on Erik Satie's "Gnossienne No. 1" (1890, Public Domain) in F minor / F Dorian #4.
 *
 * Pure Web Audio API (zero external dependencies, zero network requests, works on file:// and mobile).
 * Exposes window.BadTripMusic with:
 *   unlock()           — call on first user tap/keydown to start AudioContext on mobile/desktop
 *   start() / stop()   — start or stop the sequencer
 *   setMuted(bool)     — mute/unmute master output cleanly
 *   isMuted()          — returns current mute state
 *   isRunning()        — returns whether sequencer is playing
 *   setTimeLeft(sec)   — smoothly maps 10..0s to the 4 surreal stages (1: >8s, 2: 5-8s, 3: 2-5s, 4: <2s)
 *   setStage(1..4)     — directly set intensity stage (for auditioning or game states)
 *   setDead(bool)      — instant sober cutoff on death (cold office reality)
 *   setBpm(bpm)        — optional tempo control (default 106 BPM)
 *   playPick(type)     — subtle in-key surreal mouth-swallow chime ('gain' | 'time' | 'family')
 *   getAnalyser()      — returns AnalyserNode for optional visualizers
 */
(function (global) {
  'use strict';

  /* --- MIDI to Frequency --- */
  function m2f(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  /* Note constants (F minor + B natural + E natural = Satie's iconic F Dorian #4 / Hungarian minor) */
  const N = {
    C1: 24, Db1: 25, E1: 28, F1: 29, G1: 31, Ab1: 32, Bb1: 34, B1: 35,
    C2: 36, Db2: 37, D2: 38, Eb2: 39, E2: 40, F2: 41, G2: 43, Ab2: 44, Bb2: 46, B2: 47,
    C3: 48, Db3: 49, D3: 50, Eb3: 51, E3: 52, F3: 53, G3: 55, Ab3: 56, Bb3: 58, B3: 59,
    C4: 60, Db4: 61, D4: 62, Eb4: 63, E4: 64, F4: 65, G4: 67, Ab4: 68, A4: 69, Bb4: 70, B4: 71,
    C5: 72, Db5: 73, D5: 74, Eb5: 75, E5: 76, F5: 77, G5: 79, Ab5: 80, Bb5: 82, B5: 83,
    C6: 84
  };

  /* --- HARMONIC PROGRESSION (32 bars, 4 beats/bar, 16 sixteenths/bar) ---
   * Rooted directly in Satie's hypnotic Gnossienne No. 1 F-minor ostinato,
   * expanding through Bbm, C7/G, Dbmaj7, and back into the haunting Fm pedal.
   */
  const CHORDS = {
    Fm:   { bass: N.F1,  altBass: N.C2,  notes: [N.Ab3, N.C4, N.F4],       arp: [N.F4, N.Ab4, N.C5, N.B4, N.C5, N.F5, N.C5, N.Ab4] },
    Bbm:  { bass: N.Bb1, altBass: N.F2,  notes: [N.Db3, N.F3, N.Bb3],      arp: [N.Bb4, N.Db5, N.F5, N.E5, N.F5, N.Db5, N.Bb4, N.F4] },
    C7:   { bass: N.C2,  altBass: N.G1,  notes: [N.E3, N.G3, N.Bb3, N.Db4],arp: [N.C4, N.E4, N.G4, N.Bb4, N.C5, N.Db5, N.B4, N.G4] },
    DbM7: { bass: N.Db2, altBass: N.Ab1, notes: [N.F3, N.Ab3, N.C4],       arp: [N.Db4, N.F4, N.Ab4, N.C5, N.F5, N.C5, N.Ab4, N.F4] },
    FmB:  { bass: N.F1,  altBass: N.B1,  notes: [N.Ab3, N.B3, N.F4],       arp: [N.F4, N.Ab4, N.B4, N.C5, N.F5, N.B4, N.Ab4, N.G4] }
  };

  const PROGRESSION = [
    // Section A: Classic Gnossienne No. 1 Opening (Bars 0–7)
    'Fm', 'Fm', 'Fm', 'Fm',
    'Bbm', 'Bbm', 'Fm', 'Fm',
    // Section B: Exotic Augmented-2nd Climb & Grace Cadences (Bars 8–15)
    'Fm', 'FmB', 'Fm', 'C7',
    'Bbm', 'C7', 'Fm', 'Fm',
    // Section C: Surreal Darkwave Dream Bridge (Bars 16–23)
    'DbM7', 'DbM7', 'Bbm', 'Bbm',
    'C7', 'C7', 'Fm', 'FmB',
    // Section D: Haunted Octave Reprise & Resolution (Bars 24–31)
    'Fm', 'Fm', 'Bbm', 'Bbm',
    'FmB', 'C7', 'Fm', 'Fm'
  ];

  /* --- MELODY SCORE (32 bars) ---
   * Each event: { bar, step (0..15 in 16ths), n (MIDI), dur (in 16ths), vel (0..1), grace (optional MIDI) }
   * Captures Satie's signature Gnossienne No. 1 contours:
   *   - Opening minor-third rise & sigh (F4 -> Ab4 -> G4 -> F4 -> E4 -> C4)
   *   - Signature grace-note appoggiaturas ({B4}->C5, {E4}->F4, {Ab4}->G4)
   *   - Exotic Hungarian-minor augmented-second climb (Ab4 -> B4 -> C5 -> B4 -> Ab4 -> G4 -> F4)
   *   - Hypnotic repeating cadence figures before resolving home.
   */
  const MELODY = [
    // === SECTION A (Bars 0–7): The Unmistakable Gnossienne No. 1 Theme ===
    // Bar 0 (Fm): Opening sighing rise F4 -> Ab4 -> G4 -> F4
    { bar: 0, step: 0,  n: N.F4,  dur: 4,  vel: 0.85 },
    { bar: 0, step: 4,  n: N.Ab4, dur: 2,  vel: 0.82 },
    { bar: 0, step: 6,  n: N.G4,  dur: 2,  vel: 0.78 },
    { bar: 0, step: 8,  n: N.F4,  dur: 4,  vel: 0.80 },
    { bar: 0, step: 12, n: N.E4,  dur: 4,  vel: 0.74 },

    // Bar 1 (Fm): Signature Satie grace-note cadence ({E4}->F4, {B4}->C5)
    { bar: 1, step: 0,  n: N.F4,  dur: 6,  vel: 0.82, grace: N.E4 },
    { bar: 1, step: 8,  n: N.C5,  dur: 6,  vel: 0.88, grace: N.B4 },

    // Bar 2 (Fm): Exotic augmented-2nd descent C5 -> B4 -> Ab4 -> G4 -> F4
    { bar: 2, step: 0,  n: N.B4,  dur: 3,  vel: 0.84 },
    { bar: 2, step: 3,  n: N.Ab4, dur: 3,  vel: 0.80 },
    { bar: 2, step: 6,  n: N.G4,  dur: 2,  vel: 0.76 },
    { bar: 2, step: 8,  n: N.F4,  dur: 4,  vel: 0.82 },
    { bar: 2, step: 12, n: N.E4,  dur: 4,  vel: 0.74 },

    // Bar 3 (Fm): Hypnotic echoing Satie turn
    { bar: 3, step: 0,  n: N.F4,  dur: 8,  vel: 0.84, grace: N.G4 },
    { bar: 3, step: 8,  n: N.C4,  dur: 8,  vel: 0.68, grace: N.B3 },

    // Bar 4 (Bbm): Harmonic shift to Bb minor — yearning rise
    { bar: 4, step: 0,  n: N.Bb4, dur: 4,  vel: 0.88 },
    { bar: 4, step: 4,  n: N.Db5, dur: 2,  vel: 0.85 },
    { bar: 4, step: 6,  n: N.C5,  dur: 2,  vel: 0.80 },
    { bar: 4, step: 8,  n: N.Bb4, dur: 4,  vel: 0.82 },
    { bar: 4, step: 12, n: N.Ab4, dur: 4,  vel: 0.76 },

    // Bar 5 (Bbm): Sighing grace-note echo on F4 & Bb4
    { bar: 5, step: 0,  n: N.F4,  dur: 6,  vel: 0.80, grace: N.E4 },
    { bar: 5, step: 8,  n: N.Bb4, dur: 6,  vel: 0.82, grace: N.A4 },

    // Bar 6 (Fm): Return to F minor — hypnotic modal oscillation
    { bar: 6, step: 0,  n: N.Ab4, dur: 4,  vel: 0.82 },
    { bar: 6, step: 4,  n: N.G4,  dur: 2,  vel: 0.76 },
    { bar: 6, step: 6,  n: N.F4,  dur: 2,  vel: 0.78 },
    { bar: 6, step: 8,  n: N.E4,  dur: 4,  vel: 0.74 },
    { bar: 6, step: 12, n: N.G4,  dur: 4,  vel: 0.76 },

    // Bar 7 (Fm): Suspended stillness with grace note
    { bar: 7, step: 0,  n: N.F4,  dur: 12, vel: 0.84, grace: N.E4 },

    // === SECTION B (Bars 8–15): The Exotic Dorian #4 Climb ===
    // Bar 8 (Fm): Climbing through Ab4 -> B4 -> C5
    { bar: 8, step: 0,  n: N.C5,  dur: 4,  vel: 0.88, grace: N.B4 },
    { bar: 8, step: 4,  n: N.B4,  dur: 2,  vel: 0.84 },
    { bar: 8, step: 6,  n: N.Ab4, dur: 2,  vel: 0.80 },
    { bar: 8, step: 8,  n: N.B4,  dur: 4,  vel: 0.86 },
    { bar: 8, step: 12, n: N.C5,  dur: 4,  vel: 0.90 },

    // Bar 9 (FmB): High exotic peak with E natural & F5
    { bar: 9, step: 0,  n: N.F5,  dur: 6,  vel: 0.92, grace: N.E5 },
    { bar: 9, step: 6,  n: N.E5,  dur: 2,  vel: 0.84 },
    { bar: 9, step: 8,  n: N.Db5, dur: 4,  vel: 0.82 },
    { bar: 9, step: 12, n: N.C5,  dur: 4,  vel: 0.84 },

    // Bar 10 (Fm): Winding descent through the augmented 2nd
    { bar: 10, step: 0,  n: N.B4,  dur: 4,  vel: 0.84 },
    { bar: 10, step: 4,  n: N.Ab4, dur: 4,  vel: 0.80 },
    { bar: 10, step: 8,  n: N.G4,  dur: 4,  vel: 0.78 },
    { bar: 10, step: 12, n: N.F4,  dur: 4,  vel: 0.80 },

    // Bar 11 (C7): Darkwave tension over dominant C7b9
    { bar: 11, step: 0,  n: N.E4,  dur: 6,  vel: 0.84, grace: N.F4 },
    { bar: 11, step: 8,  n: N.G4,  dur: 4,  vel: 0.80 },
    { bar: 11, step: 12, n: N.Bb4, dur: 4,  vel: 0.82 },

    // Bar 12 (Bbm): Melancholic fall
    { bar: 12, step: 0,  n: N.Db5, dur: 6,  vel: 0.86, grace: N.C5 },
    { bar: 12, step: 6,  n: N.C5,  dur: 2,  vel: 0.80 },
    { bar: 12, step: 8,  n: N.Bb4, dur: 4,  vel: 0.82 },
    { bar: 12, step: 12, n: N.Ab4, dur: 4,  vel: 0.78 },

    // Bar 13 (C7): Signature Satie oscillating grace cadence
    { bar: 13, step: 0,  n: N.G4,  dur: 6,  vel: 0.84, grace: N.Ab4 },
    { bar: 13, step: 8,  n: N.E4,  dur: 6,  vel: 0.80, grace: N.F4 },

    // Bar 14 (Fm): Repeating meditative pulse
    { bar: 14, step: 0,  n: N.F4,  dur: 6,  vel: 0.82, grace: N.E4 },
    { bar: 14, step: 8,  n: N.F4,  dur: 6,  vel: 0.74, grace: N.E4 },

    // Bar 15 (Fm): Breathing space before the darkwave dream bridge
    { bar: 15, step: 0,  n: N.C4,  dur: 10, vel: 0.70, grace: N.B3 },

    // === SECTION C (Bars 16–23): Surreal Synthwave Dream Bridge ===
    // Bar 16 (DbM7): Vast desert horizon chord, high shimmering melody
    { bar: 16, step: 0,  n: N.C5,  dur: 6,  vel: 0.86 },
    { bar: 16, step: 6,  n: N.Db5, dur: 2,  vel: 0.82 },
    { bar: 16, step: 8,  n: N.F5,  dur: 8,  vel: 0.90 },

    // Bar 17 (DbM7): Floating downward echo
    { bar: 17, step: 0,  n: N.E5,  dur: 4,  vel: 0.84 },
    { bar: 17, step: 4,  n: N.C5,  dur: 4,  vel: 0.80 },
    { bar: 17, step: 8,  n: N.Ab4, dur: 8,  vel: 0.78 },

    // Bar 18 (Bbm): Deep darkwave sway
    { bar: 18, step: 0,  n: N.Bb4, dur: 6,  vel: 0.86, grace: N.C5 },
    { bar: 18, step: 6,  n: N.Ab4, dur: 2,  vel: 0.80 },
    { bar: 18, step: 8,  n: N.F4,  dur: 8,  vel: 0.82 },

    // Bar 19 (Bbm): Reaching up through the melting sky
    { bar: 19, step: 0,  n: N.Db5, dur: 6,  vel: 0.84 },
    { bar: 19, step: 8,  n: N.C5,  dur: 4,  vel: 0.82 },
    { bar: 19, step: 12, n: N.Bb4, dur: 4,  vel: 0.78 },

    // Bar 20 (C7): Hypnotic tritone/augmented-second tension
    { bar: 20, step: 0,  n: N.B4,  dur: 6,  vel: 0.88, grace: N.C5 },
    { bar: 20, step: 6,  n: N.Ab4, dur: 2,  vel: 0.80 },
    { bar: 20, step: 8,  n: N.G4,  dur: 4,  vel: 0.82 },
    { bar: 20, step: 12, n: N.E4,  dur: 4,  vel: 0.78 },

    // Bar 21 (C7): Rising darkwave anticipation
    { bar: 21, step: 0,  n: N.G4,  dur: 4,  vel: 0.82 },
    { bar: 21, step: 4,  n: N.Bb4, dur: 4,  vel: 0.84 },
    { bar: 21, step: 8,  n: N.Db5, dur: 4,  vel: 0.88 },
    { bar: 21, step: 12, n: N.E5,  dur: 4,  vel: 0.90 },

    // Bar 22 (Fm): Peak shimmering cry on high F5
    { bar: 22, step: 0,  n: N.F5,  dur: 8,  vel: 0.92, grace: N.E5 },
    { bar: 22, step: 8,  n: N.C5,  dur: 4,  vel: 0.84 },
    { bar: 22, step: 12, n: N.B4,  dur: 4,  vel: 0.84 },

    // Bar 23 (FmB): Uncanny Dorian #4 suspension
    { bar: 23, step: 0,  n: N.Ab4, dur: 4,  vel: 0.82 },
    { bar: 23, step: 4,  n: N.B4,  dur: 4,  vel: 0.86 },
    { bar: 23, step: 8,  n: N.C5,  dur: 8,  vel: 0.88 },

    // === SECTION D (Bars 24–31): Haunted Octave Reprise ===
    // Bar 24 (Fm): Opening theme an octave higher — ghostly & luminous
    { bar: 24, step: 0,  n: N.F5,  dur: 4,  vel: 0.88 },
    { bar: 24, step: 4,  n: N.Ab5, dur: 2,  vel: 0.84 },
    { bar: 24, step: 6,  n: N.G5,  dur: 2,  vel: 0.80 },
    { bar: 24, step: 8,  n: N.F5,  dur: 4,  vel: 0.84 },
    { bar: 24, step: 12, n: N.E5,  dur: 4,  vel: 0.78 },

    // Bar 25 (Fm): High grace-note answer
    { bar: 25, step: 0,  n: N.F5,  dur: 6,  vel: 0.84, grace: N.E5 },
    { bar: 25, step: 8,  n: N.C5,  dur: 6,  vel: 0.82, grace: N.B4 },

    // Bar 26 (Bbm): Descending lament
    { bar: 26, step: 0,  n: N.Db5, dur: 4,  vel: 0.86 },
    { bar: 26, step: 4,  n: N.C5,  dur: 2,  vel: 0.82 },
    { bar: 26, step: 6,  n: N.Bb4, dur: 2,  vel: 0.80 },
    { bar: 26, step: 8,  n: N.Ab4, dur: 4,  vel: 0.78 },
    { bar: 26, step: 12, n: N.F4,  dur: 4,  vel: 0.78 },

    // Bar 27 (Bbm): Fragile echo
    { bar: 27, step: 0,  n: N.Bb4, dur: 8,  vel: 0.82, grace: N.C5 },
    { bar: 27, step: 8,  n: N.F4,  dur: 8,  vel: 0.74 },

    // Bar 28 (FmB): Final augmented-second curve
    { bar: 28, step: 0,  n: N.B4,  dur: 4,  vel: 0.86 },
    { bar: 28, step: 4,  n: N.Ab4, dur: 4,  vel: 0.82 },
    { bar: 28, step: 8,  n: N.G4,  dur: 4,  vel: 0.78 },
    { bar: 28, step: 12, n: N.F4,  dur: 4,  vel: 0.80 },

    // Bar 29 (C7): Leading-tone suspense
    { bar: 29, step: 0,  n: N.E4,  dur: 6,  vel: 0.82, grace: N.F4 },
    { bar: 29, step: 8,  n: N.G4,  dur: 6,  vel: 0.78, grace: N.Ab4 },

    // Bar 30 (Fm): Returning to the quiet F4 center
    { bar: 30, step: 0,  n: N.F4,  dur: 6,  vel: 0.82, grace: N.E4 },
    { bar: 30, step: 8,  n: N.C4,  dur: 6,  vel: 0.72, grace: N.B3 },

    // Bar 31 (Fm): Open breath right into Bar 0
    { bar: 31, step: 0,  n: N.F4,  dur: 12, vel: 0.78, grace: N.E4 }
  ];

  // Index melody by bar*16 + step for O(1) scheduler lookup
  const MELODY_MAP = new Map();
  for (const ev of MELODY) {
    const k = ev.bar * 16 + ev.step;
    if (!MELODY_MAP.has(k)) MELODY_MAP.set(k, []);
    MELODY_MAP.get(k).push(ev);
  }

  /* --- SYNTHESIS ENGINE --- */
  let ctx = null;
  let masterGain = null;
  let musicBus = null;
  let sfxBus = null;
  let reverbSend = null;
  let delaySend = null;
  let analyser = null;
  let noiseBuffer = null;
  let tapeLfo = null;
  let tapeWowGain = null;

  let running = false;
  let muted = false;
  let dead = false;
  let bpm = 106;
  let stage = 1; // 1 (>8s calm), 2 (5-8s sagging), 3 (2-5s acid), 4 (<2s maze)
  let darkwaveMix = 1.0; // 0..1 intensity scale for audition console

  let stepIdx = 0; // 0 .. 32*16 - 1
  let nextStepTime = 0;
  let timerId = null;

  function makeSoftClipCurve(amount) {
    const n = 1024;
    const curve = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / n - 1;
      curve[i] = ((1 + amount) * x) / (1 + amount * Math.abs(x));
    }
    return curve;
  }

  function createHallImpulse(audioCtx, duration, decay) {
    const sr = audioCtx.sampleRate;
    const len = Math.floor(sr * duration);
    const buf = audioCtx.createBuffer(2, len, sr);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const t = i / len;
        const env = Math.pow(1 - t, decay);
        const white = (Math.random() * 2 - 1) * env;
        // One-pole low-pass inside IR for warm dark-hall tail
        lp = lp * 0.72 + white * 0.28;
        data[i] = lp;
      }
    }
    return buf;
  }

  function createNoiseBuffer(audioCtx) {
    const len = audioCtx.sampleRate * 1.5;
    const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  function initAudio() {
    if (ctx) return ctx;
    const AudioCtx = global.AudioContext || global.webkitAudioContext;
    if (!AudioCtx) return null;
    ctx = new AudioCtx();

    // Master chain: musicBus + sfxBus -> warm saturator -> compressor -> analyser -> masterGain -> out
    masterGain = ctx.createGain();
    masterGain.gain.value = muted ? 0 : 0.82;

    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.knee.value = 18;
    comp.ratio.value = 4;
    comp.attack.value = 0.008;
    comp.release.value = 0.18;

    const saturator = ctx.createWaveShaper();
    saturator.curve = makeSoftClipCurve(0.45);
    saturator.oversample = '2x';

    analyser = ctx.createAnalyser();
    analyser.fftSize = 1024;
    analyser.smoothingTimeConstant = 0.82;

    musicBus = ctx.createGain();
    musicBus.gain.value = 0.92;

    sfxBus = ctx.createGain();
    sfxBus.gain.value = 0.85;

    // Lush darkwave hall reverb
    const convolver = ctx.createConvolver();
    convolver.buffer = createHallImpulse(ctx, 2.35, 2.6);
    const revFilter = ctx.createBiquadFilter();
    revFilter.type = 'lowpass';
    revFilter.frequency.value = 2800;
    const revReturn = ctx.createGain();
    revReturn.gain.value = 0.42;

    reverbSend = ctx.createGain();
    reverbSend.gain.value = 1.0;
    reverbSend.connect(convolver);
    convolver.connect(revFilter);
    revFilter.connect(revReturn);
    revReturn.connect(musicBus);

    // Stereo tape ping-pong delay (dotted 8th feel)
    delaySend = ctx.createGain();
    delaySend.gain.value = 0.42;
    const delayL = ctx.createDelay(1.0);
    const delayR = ctx.createDelay(1.0);
    delayL.delayTime.value = (60 / bpm) * 0.75;
    delayR.delayTime.value = (60 / bpm) * 0.5;
    const fbL = ctx.createGain(); fbL.gain.value = 0.34;
    const fbR = ctx.createGain(); fbR.gain.value = 0.30;
    const delFilt = ctx.createBiquadFilter();
    delFilt.type = 'lowpass';
    delFilt.frequency.value = 2100;
    const panL = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    const panR = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    if (panL && panR) { panL.pan.value = -0.62; panR.pan.value = 0.62; }

    delaySend.connect(delFilt);
    delFilt.connect(delayL);
    delayL.connect(fbL); fbL.connect(delayR);
    delayR.connect(fbR); fbR.connect(delayL);
    if (panL && panR) {
      delayL.connect(panL); panL.connect(musicBus);
      delayR.connect(panR); panR.connect(musicBus);
    } else {
      delayL.connect(musicBus);
      delayR.connect(musicBus);
    }

    // Subtle analog cassette wow/flutter LFO (modulates detune of melodic voices!)
    tapeLfo = ctx.createOscillator();
    tapeLfo.type = 'sine';
    tapeLfo.frequency.value = 0.55;
    tapeWowGain = ctx.createGain();
    tapeWowGain.gain.value = 5; // cents; scales up in stages 3 & 4
    tapeLfo.connect(tapeWowGain);
    tapeLfo.start();

    noiseBuffer = createNoiseBuffer(ctx);

    musicBus.connect(saturator);
    sfxBus.connect(saturator);
    saturator.connect(comp);
    comp.connect(analyser);
    analyser.connect(masterGain);
    masterGain.connect(ctx.destination);

    return ctx;
  }

  function updateStageModulation() {
    if (!ctx || !tapeWowGain) return;
    const now = ctx.currentTime;
    // Cassette pitch-warble deepens gently as the surreal trip intensifies
    const wowCents = [4, 7, 13, 21][stage - 1] * (0.4 + 0.6 * darkwaveMix);
    const wowHz = [0.42, 0.55, 0.82, 1.15][stage - 1];
    tapeWowGain.gain.setTargetAtTime(wowCents, now, 0.25);
    tapeLfo.frequency.setTargetAtTime(wowHz, now, 0.25);
  }

  /* --- INSTRUMENTS --- */

  // 1. Satie Felt-Piano / Glass-Bell Hybrid Lead
  function triggerLead(midi, time, durSec, vel, isGrace) {
    const freq = m2f(midi);
    const out = ctx.createGain();
    const filt = ctx.createBiquadFilter();
    filt.type = 'lowpass';
    const brightness = [1650, 2150, 3100, 4200][stage - 1];
    filt.frequency.setValueAtTime(brightness * (isGrace ? 0.85 : 1.15), time);
    filt.frequency.exponentialRampToValueAtTime(Math.max(420, brightness * 0.34), time + durSec * 0.9);
    filt.Q.value = 1.4;

    // Warm detuned triangle + analog saw body
    const osc1 = ctx.createOscillator();
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, time);
    osc1.detune.setValueAtTime(-4, time);
    tapeWowGain.connect(osc1.detune);

    const osc2 = ctx.createOscillator();
    osc2.type = 'sawtooth';
    osc2.frequency.setValueAtTime(freq, time);
    osc2.detune.setValueAtTime(5, time);
    tapeWowGain.connect(osc2.detune);
    const sawGain = ctx.createGain();
    sawGain.gain.value = 0.22 + (stage - 1) * 0.08 * darkwaveMix;

    // Subtle glassy celesta bell attack (gives it that haunting surreal Satie sparkle)
    const bell = ctx.createOscillator();
    bell.type = 'sine';
    bell.frequency.setValueAtTime(freq * 3.0, time);
    const bellGain = ctx.createGain();
    bellGain.gain.setValueAtTime(0.0001, time);
    bellGain.gain.linearRampToValueAtTime(0.11 * vel, time + 0.008);
    bellGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.14);

    // Stage 4 eerie shimmer: subtle octave ghost
    let ghost = null;
    if (stage === 4 && !isGrace && darkwaveMix > 0.3) {
      ghost = ctx.createOscillator();
      ghost.type = 'sine';
      ghost.frequency.setValueAtTime(freq * 2, time);
      ghost.detune.setValueAtTime(-9, time);
      const gg = ctx.createGain();
      gg.gain.value = 0.10 * darkwaveMix;
      ghost.connect(gg);
      gg.connect(filt);
      ghost.start(time);
      ghost.stop(time + durSec + 0.45);
    }

    const peak = (isGrace ? 0.14 : 0.26) * vel;
    out.gain.setValueAtTime(0.0001, time);
    out.gain.linearRampToValueAtTime(peak, time + 0.014);
    out.gain.exponentialRampToValueAtTime(peak * 0.42, time + Math.min(0.28, durSec * 0.45));
    out.gain.exponentialRampToValueAtTime(0.0001, time + durSec + 0.42);

    osc1.connect(filt);
    osc2.connect(sawGain); sawGain.connect(filt);
    bell.connect(bellGain); bellGain.connect(out);
    filt.connect(out);

    out.connect(musicBus);
    out.connect(reverbSend);
    if (!isGrace) out.connect(delaySend);

    osc1.start(time); osc2.start(time); bell.start(time);
    const stopAt = time + durSec + 0.48;
    osc1.stop(stopAt); osc2.stop(stopAt); bell.stop(time + 0.18);
  }

  // 2. Warm Juno-106 Detuned Darkwave Pad / Satie Off-Beat Chord
  function triggerChord(midiNotes, time, durSec, vel) {
    const out = ctx.createGain();
    const filt = ctx.createBiquadFilter();
    filt.type = 'lowpass';
    const cut = [720, 1050, 1650, 2350][stage - 1];
    filt.frequency.setValueAtTime(cut * 1.25, time);
    filt.frequency.exponentialRampToValueAtTime(cut * 0.55, time + durSec);
    filt.Q.value = 1.6;

    const peak = 0.085 * vel;
    out.gain.setValueAtTime(0.0001, time);
    out.gain.linearRampToValueAtTime(peak, time + 0.032);
    out.gain.exponentialRampToValueAtTime(0.0001, time + durSec + 0.35);

    for (const m of midiNotes) {
      const f = m2f(m);
      for (const dt of [-7, 7]) {
        const o = ctx.createOscillator();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(f, time);
        o.detune.setValueAtTime(dt, time);
        tapeWowGain.connect(o.detune);
        o.connect(filt);
        o.start(time);
        o.stop(time + durSec + 0.4);
      }
    }
    filt.connect(out);
    out.connect(musicBus);
    out.connect(reverbSend);
  }

  // 3. Punchy Analog Darkwave Bass (SH-101 / Prophet Sub + Filtered Saw)
  function triggerBass(midi, time, durSec, vel, accented) {
    const freq = m2f(midi);
    const out = ctx.createGain();
    const filt = ctx.createBiquadFilter();
    filt.type = 'lowpass';
    const baseCut = [240, 380, 620, 920][stage - 1];
    const peakCut = baseCut * (accented ? 2.5 : 1.7) * (0.55 + 0.45 * darkwaveMix);
    filt.frequency.setValueAtTime(peakCut, time);
    filt.frequency.exponentialRampToValueAtTime(Math.max(120, baseCut * 0.65), time + Math.min(0.24, durSec));
    filt.Q.value = 2.8;

    const saw = ctx.createOscillator();
    saw.type = 'sawtooth';
    saw.frequency.setValueAtTime(freq, time);
    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(freq, time);
    const subG = ctx.createGain();
    subG.gain.value = 0.65;

    const peak = 0.28 * vel;
    out.gain.setValueAtTime(0.0001, time);
    out.gain.linearRampToValueAtTime(peak, time + 0.008);
    out.gain.exponentialRampToValueAtTime(peak * 0.55, time + durSec * 0.6);
    out.gain.exponentialRampToValueAtTime(0.0001, time + durSec + 0.08);

    saw.connect(filt);
    sub.connect(subG); subG.connect(out);
    filt.connect(out);
    out.connect(musicBus);

    saw.start(time); sub.start(time);
    saw.stop(time + durSec + 0.12); sub.stop(time + durSec + 0.12);
  }

  // 4. Shimmering Darkwave Synthwave 16th Arpeggiator
  function triggerArp(midi, time, durSec, vel) {
    const freq = m2f(midi);
    const out = ctx.createGain();
    const filt = ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.setValueAtTime(Math.min(4800, freq * 2.4), time);
    filt.Q.value = 1.8;

    const osc = ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(freq, time);
    tapeWowGain.connect(osc.detune);

    const peak = 0.075 * vel * darkwaveMix;
    out.gain.setValueAtTime(0.0001, time);
    out.gain.linearRampToValueAtTime(peak, time + 0.006);
    out.gain.exponentialRampToValueAtTime(0.0001, time + durSec + 0.12);

    osc.connect(filt);
    filt.connect(out);
    out.connect(musicBus);
    out.connect(delaySend);
    out.connect(reverbSend);

    osc.start(time);
    osc.stop(time + durSec + 0.15);
  }

  // 5. Vintage Darkwave Percussion (Kick, Gated Snare, Metallic Hat)
  function triggerKick(time, vel) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(128, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.11);
    const peak = 0.34 * vel * darkwaveMix;
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(peak, time + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.24);
    osc.connect(g);
    g.connect(musicBus);
    osc.start(time);
    osc.stop(time + 0.26);
  }

  function triggerSnare(time, vel) {
    // Filtered white-noise darkwave gated snare + woody body
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const hp = ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.value = 1850;
    hp.Q.value = 0.85;
    const ng = ctx.createGain();
    const peak = 0.20 * vel * darkwaveMix;
    ng.gain.setValueAtTime(0.0001, time);
    ng.gain.linearRampToValueAtTime(peak, time + 0.005);
    ng.gain.exponentialRampToValueAtTime(0.0001, time + 0.17);
    src.connect(hp); hp.connect(ng);
    ng.connect(musicBus);
    ng.connect(reverbSend);
    src.start(time);
    src.stop(time + 0.19);

    const body = ctx.createOscillator();
    body.type = 'triangle';
    body.frequency.setValueAtTime(185, time);
    body.frequency.exponentialRampToValueAtTime(115, time + 0.07);
    const bg = ctx.createGain();
    bg.gain.setValueAtTime(peak * 0.65, time);
    bg.gain.exponentialRampToValueAtTime(0.0001, time + 0.09);
    body.connect(bg); bg.connect(musicBus);
    body.start(time); body.stop(time + 0.11);
  }

  function triggerHat(time, vel, open) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 6800;
    const g = ctx.createGain();
    const peak = 0.075 * vel * darkwaveMix;
    const decay = open ? 0.13 : 0.038;
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(peak, time + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, time + decay);
    src.connect(hp); hp.connect(g);
    g.connect(musicBus);
    src.start(time);
    src.stop(time + decay + 0.02);
  }

  /* --- SEQUENCER STEP LOGIC (16th-note grid) --- */
  function scheduleStep(idx, time) {
    const bar = Math.floor(idx / 16) % PROGRESSION.length;
    const step = idx % 16;
    const stepSec = 60 / bpm / 4; // duration of one 16th note
    const chordName = PROGRESSION[bar];
    const chord = CHORDS[chordName];

    // 1. Satie Gnossienne No. 1 Melody (always present across all 4 stages!)
    const events = MELODY_MAP.get(bar * 16 + step);
    if (events) {
      for (const ev of events) {
        if (ev.grace) {
          const graceDur = Math.min(0.075, stepSec * 0.48);
          triggerLead(ev.grace, Math.max(ctx.currentTime, time - graceDur), graceDur, ev.vel * 0.78, true);
        }
        triggerLead(ev.n, time, ev.dur * stepSec, ev.vel, false);
      }
    }

    // 2. Satie Left-Hand Offbeat Chords (beats 2 & 4 -> steps 4 & 12)
    if (step === 4 || step === 12) {
      triggerChord(chord.notes, time, stepSec * 3.6, step === 4 ? 0.92 : 0.78);
    }

    // 3. Darkwave Bass:
    //    Stage 1 (>8s): Satie classic bass on beats 1 & 3 (steps 0 & 8)
    //    Stage 2–4: Motorik darkwave 8th-note octave pulse underneath!
    if (step === 0) {
      triggerBass(chord.bass, time, stepSec * (stage === 1 ? 3.8 : 1.9), 1.0, true);
    } else if (step === 8) {
      triggerBass(chord.altBass, time, stepSec * (stage === 1 ? 3.8 : 1.9), 0.88, true);
    } else if (stage >= 2 && step % 2 === 0 && darkwaveMix > 0.1) {
      // Classic 80s darkwave/synthwave driving octave bounce
      const octNote = (step % 4 === 2) ? chord.bass + 12 : (step < 8 ? chord.bass : chord.altBass);
      const pulseVel = stage === 2 ? 0.42 : stage === 3 ? 0.65 : 0.82;
      triggerBass(octNote, time, stepSec * 1.6, pulseVel, false);
    }

    // 4. Shimmering Synthwave Arpeggio (fades in from Stage 2, full 16th surge in Stages 3 & 4)
    if (stage >= 2 && darkwaveMix > 0.15) {
      const playThisStep = (stage === 2 && step % 4 === 2) || (stage === 3 && step % 2 === 0) || (stage === 4);
      if (playThisStep) {
        const arpIdx = (step + bar * 2) % chord.arp.length;
        const arpVel = stage === 2 ? 0.42 : stage === 3 ? 0.64 : 0.85;
        triggerArp(chord.arp[arpIdx], time, stepSec * 1.5, arpVel);
      }
    }

    // 5. Darkwave Drum Machine (evolves organically with the surreal metamorphosis)
    if (stage >= 2 && darkwaveMix > 0.15) {
      // Heartbeat kick on 1 & 3 (plus syncopated darkwave push in Stage 3–4)
      if (step === 0 || step === 8) {
        triggerKick(time, stage === 2 ? 0.55 : stage === 3 ? 0.85 : 1.0);
      } else if (stage === 4 && (step === 6 || step === 14)) {
        triggerKick(time, 0.72);
      }

      // Gated 80s darkwave snare on beats 2 & 4 (Stages 3 & 4)
      if (stage >= 3 && (step === 4 || step === 12)) {
        triggerSnare(time, stage === 3 ? 0.72 : 0.95);
      }

      // Crisp metallic hi-hats (8ths in Stage 2-3, driving 16ths in Stage 4)
      if (stage === 2 && (step === 2 || step === 6 || step === 10 || step === 14)) {
        triggerHat(time, 0.45, false);
      } else if (stage === 3 && step % 2 === 0) {
        triggerHat(time, step % 4 === 2 ? 0.85 : 0.45, step === 14);
      } else if (stage === 4) {
        triggerHat(time, step % 2 === 0 ? 0.82 : 0.48, step === 14);
      }
    }
  }

  function scheduler() {
    if (!running || !ctx || dead) return;
    const lookAhead = 0.12;
    const stepSec = 60 / bpm / 4;
    while (nextStepTime < ctx.currentTime + lookAhead) {
      scheduleStep(stepIdx, nextStepTime);
      nextStepTime += stepSec;
      stepIdx = (stepIdx + 1) % (PROGRESSION.length * 16);
    }
  }

  /* --- SOBER DEATH CUTOFF SOUND (cold dry single F-minor decay, no reverb/melting) --- */
  function playDeathStopTone() {
    if (!ctx || muted) return;
    const now = ctx.currentTime;
    // Cold dry low F2 muted thud — the dream cuts off abruptly
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(m2f(N.F2), now);
    osc.frequency.exponentialRampToValueAtTime(m2f(N.F1), now + 0.55);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.18, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);
    osc.connect(g);
    g.connect(sfxBus);
    osc.start(now);
    osc.stop(now + 0.7);
  }

  /* --- PUBLIC API --- */
  const api = {
    unlock: function () {
      const c = initAudio();
      if (!c) return;
      if (c.state === 'suspended') {
        c.resume().catch(function () {});
      }
    },

    start: function () {
      const c = initAudio();
      if (!c) return;
      if (c.state === 'suspended') {
        c.resume().catch(function () {});
      }
      dead = false;
      if (musicBus) {
        musicBus.gain.cancelScheduledValues(c.currentTime);
        musicBus.gain.setTargetAtTime(0.92, c.currentTime, 0.05);
      }
      if (running) return;
      running = true;
      stepIdx = 0;
      nextStepTime = c.currentTime + 0.06;
      updateStageModulation();
      timerId = setInterval(scheduler, 25);
    },

    stop: function () {
      running = false;
      if (timerId) {
        clearInterval(timerId);
        timerId = null;
      }
      if (ctx && musicBus) {
        musicBus.gain.cancelScheduledValues(ctx.currentTime);
        musicBus.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.04);
      }
    },

    setMuted: function (isM) {
      muted = !!isM;
      if (ctx && masterGain) {
        masterGain.gain.cancelScheduledValues(ctx.currentTime);
        masterGain.gain.setTargetAtTime(muted ? 0.0001 : 0.82, ctx.currentTime, 0.03);
      }
    },

    isMuted: function () { return muted; },
    isRunning: function () { return running && !dead; },

    setStage: function (s) {
      const clamped = Math.max(1, Math.min(4, Math.round(s)));
      if (clamped !== stage) {
        stage = clamped;
        updateStageModulation();
      }
    },

    setTimeLeft: function (sec) {
      let s = 1;
      if (sec > 8) s = 1;
      else if (sec >= 5) s = 2;
      else if (sec >= 2) s = 3;
      else s = 4;
      api.setStage(s);
    },

    setDead: function (isDead) {
      const next = !!isDead;
      if (next === dead) return;
      dead = next;
      if (!ctx || !musicBus) return;
      const now = ctx.currentTime;
      if (dead) {
        // Instant sober reality: dry abrupt cutoff of the psychedelic soundtrack
        musicBus.gain.cancelScheduledValues(now);
        musicBus.gain.setTargetAtTime(0.0001, now, 0.025);
        playDeathStopTone();
      } else {
        musicBus.gain.cancelScheduledValues(now);
        musicBus.gain.setTargetAtTime(0.92, now, 0.06);
        nextStepTime = now + 0.08;
        if (!running) api.start();
      }
    },

    setBpm: function (newBpm) {
      bpm = Math.max(72, Math.min(140, Number(newBpm) || 106));
    },

    setDarkwaveMix: function (val) {
      darkwaveMix = Math.max(0, Math.min(1, Number(val)));
      updateStageModulation();
    },

    playPick: function (kind) {
      if (muted) return;
      const c = initAudio();
      if (!c) return;
      if (c.state === 'suspended') c.resume().catch(function () {});
      const now = c.currentTime;
      // In-key F Dorian #4 surreal glass swallow chime
      const chords = {
        money:  [N.F5, N.Ab5],
        time:   [N.B4, N.C5, N.F5],
        family: [N.Ab4, N.C5, N.F5]
      };
      const notes = chords[kind] || [N.F5, N.C6];
      notes.forEach(function (m, i) {
        const t = now + i * 0.045;
        const o = c.createOscillator();
        const g = c.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(m2f(m), t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.11, t + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
        o.connect(g);
        g.connect(sfxBus);
        g.connect(reverbSend);
        o.start(t);
        o.stop(t + 0.28);
      });
    },

    getAnalyser: function () {
      initAudio();
      return analyser;
    },

    getState: function () {
      return {
        running: running && !dead,
        muted: muted,
        dead: dead,
        stage: stage,
        bpm: bpm,
        darkwaveMix: darkwaveMix,
        bar: Math.floor(stepIdx / 16) + 1
      };
    }
  };

  global.BadTripMusic = api;
})(window);
