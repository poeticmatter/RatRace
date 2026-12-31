/*
 * Rat Race (Direction 5: Bad Trip) — Dual-Layer Programmatic Synth Soundtrack
 *
 * Track 1 (Core): Slow, hypnotic vintage-synth rendition of Erik Satie's "Gnossienne No. 1"
 *                 in F minor / F Dorian #4 (Lent, default 66 BPM).
 * Track 2 (Overlay): Locked mathematically to the EXACT same melody & harmony, subdividing
 *                    every held note and bass pulse into rapid darkwave/synthwave patterns
 *                    (e.g. a held C becomes C-F-C-Ab / C-C-C pulses; a slow F1 bass becomes
 *                    driving 16th-note octave pulses).
 *
 * Dynamic Mix:
 *   - Full time (10s): pure slow Gnossienne No. 1 (Track 2 silent).
 *   - As time drops toward 0s: Track 2 fades up smoothly and brightens over Track 1.
 *   - Gaining time immediately calms Track 2 back down.
 *   - Death: instant dry cutoff (no reverb tail / sober office silence).
 *
 * Pure Web Audio API — zero dependencies, zero network requests, works on file:// and phones.
 */
(function (global) {
  'use strict';

  function m2f(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  /* F minor + B natural + E natural (Satie's F Dorian #4 / Hungarian minor palette) */
  const N = {
    C1: 24, Db1: 25, E1: 28, F1: 29, G1: 31, Ab1: 32, Bb1: 34, B1: 35,
    C2: 36, Db2: 37, D2: 38, Eb2: 39, E2: 40, F2: 41, G2: 43, Ab2: 44, Bb2: 46, B2: 47,
    C3: 48, Db3: 49, D3: 50, Eb3: 51, E3: 52, F3: 53, G3: 55, Ab3: 56, Bb3: 58, B3: 59,
    C4: 60, Db4: 61, D4: 62, Eb4: 63, E4: 64, F4: 65, G4: 67, Ab4: 68, A4: 69, Bb4: 70, B4: 71,
    C5: 72, Db5: 73, D5: 74, Eb5: 75, E5: 76, F5: 77, G5: 79, Ab5: 80, Bb5: 82, B5: 83,
    C6: 84
  };

  /* --- SHARED 32-BAR HARMONIC MAP (4 beats/bar, 16 sixteenths/bar at slow 66 BPM) --- */
  const CHORDS = {
    Fm:   { bass: N.F1,  altBass: N.C2,  notes: [N.Ab3, N.C4, N.F4],       tones: [N.F4, N.Ab4, N.C5, N.F5] },
    Bbm:  { bass: N.Bb1, altBass: N.F2,  notes: [N.Db3, N.F3, N.Bb3],      tones: [N.F4, N.Bb4, N.Db5, N.F5] },
    C7:   { bass: N.C2,  altBass: N.G1,  notes: [N.E3, N.G3, N.Bb3, N.Db4],tones: [N.E4, N.G4, N.Bb4, N.C5] },
    DbM7: { bass: N.Db2, altBass: N.Ab1, notes: [N.F3, N.Ab3, N.C4],       tones: [N.F4, N.Ab4, N.C5, N.Db5] },
    FmB:  { bass: N.F1,  altBass: N.B1,  notes: [N.Ab3, N.B3, N.F4],       tones: [N.F4, N.Ab4, N.B4, N.C5] }
  };

  const PROGRESSION = [
    // Section A: Iconic Gnossienne No. 1 Opening (Bars 0–7)
    'Fm', 'Fm', 'Fm', 'Fm',
    'Bbm', 'Bbm', 'Fm', 'Fm',
    // Section B: Exotic Dorian #4 / Augmented-2nd Climb (Bars 8–15)
    'Fm', 'FmB', 'Fm', 'C7',
    'Bbm', 'C7', 'Fm', 'Fm',
    // Section C: Desert Dream Bridge (Bars 16–23)
    'DbM7', 'DbM7', 'Bbm', 'Bbm',
    'C7', 'C7', 'Fm', 'FmB',
    // Section D: Haunted Octave Reprise (Bars 24–31)
    'Fm', 'Fm', 'Bbm', 'Bbm',
    'FmB', 'C7', 'Fm', 'Fm'
  ];

  /* --- SHARED MELODY SCORE (32 bars, 16 steps/bar) ---
   * Each slow Gnossienne note also defines its harmonic partner notes (`sub`) or uses the bar's
   * chord tones so Track 2's rapid subdivision ALWAYS harmonizes perfectly with the exact held note!
   * Pattern types for Track 2 subdivision on a held note M (with consonant partner P and octave O):
   *   'repeat' -> M, M, P, M  (like "C C F C" / "C C C")
   *   'weave'  -> M, P, M, Q  (like "C F C Ab")
   *   'climb'  -> M, P, Q, M+12 (rising synthwave shimmer)
   */
  const MELODY = [
    // === SECTION A (Bars 0–7): Classic Gnossienne No. 1 Opening ===
    { bar: 0,  step: 0,  n: N.F4,  dur: 4,  vel: 0.86, pat: 'weave'  },
    { bar: 0,  step: 4,  n: N.Ab4, dur: 2,  vel: 0.84, pat: 'repeat' },
    { bar: 0,  step: 6,  n: N.G4,  dur: 2,  vel: 0.78, pat: 'repeat' },
    { bar: 0,  step: 8,  n: N.F4,  dur: 4,  vel: 0.82, pat: 'weave'  },
    { bar: 0,  step: 12, n: N.E4,  dur: 4,  vel: 0.76, pat: 'repeat' },

    { bar: 1,  step: 0,  n: N.F4,  dur: 8,  vel: 0.84, grace: N.E4, pat: 'weave'  },
    { bar: 1,  step: 8,  n: N.C5,  dur: 8,  vel: 0.90, grace: N.B4, pat: 'weave'  },

    { bar: 2,  step: 0,  n: N.B4,  dur: 3,  vel: 0.85, pat: 'repeat' },
    { bar: 2,  step: 3,  n: N.Ab4, dur: 3,  vel: 0.82, pat: 'weave'  },
    { bar: 2,  step: 6,  n: N.G4,  dur: 2,  vel: 0.78, pat: 'repeat' },
    { bar: 2,  step: 8,  n: N.F4,  dur: 4,  vel: 0.82, pat: 'weave'  },
    { bar: 2,  step: 12, n: N.E4,  dur: 4,  vel: 0.76, pat: 'repeat' },

    { bar: 3,  step: 0,  n: N.F4,  dur: 8,  vel: 0.84, grace: N.G4, pat: 'weave'  },
    { bar: 3,  step: 8,  n: N.C4,  dur: 8,  vel: 0.74, grace: N.B3, pat: 'climb'  },

    { bar: 4,  step: 0,  n: N.Bb4, dur: 4,  vel: 0.88, pat: 'weave'  },
    { bar: 4,  step: 4,  n: N.Db5, dur: 2,  vel: 0.86, pat: 'repeat' },
    { bar: 4,  step: 6,  n: N.C5,  dur: 2,  vel: 0.82, pat: 'repeat' },
    { bar: 4,  step: 8,  n: N.Bb4, dur: 4,  vel: 0.84, pat: 'weave'  },
    { bar: 4,  step: 12, n: N.Ab4, dur: 4,  vel: 0.78, pat: 'repeat' },

    { bar: 5,  step: 0,  n: N.F4,  dur: 8,  vel: 0.82, grace: N.E4, pat: 'weave'  },
    { bar: 5,  step: 8,  n: N.Bb4, dur: 8,  vel: 0.84, grace: N.A4, pat: 'climb'  },

    { bar: 6,  step: 0,  n: N.Ab4, dur: 4,  vel: 0.84, pat: 'weave'  },
    { bar: 6,  step: 4,  n: N.G4,  dur: 2,  vel: 0.78, pat: 'repeat' },
    { bar: 6,  step: 6,  n: N.F4,  dur: 2,  vel: 0.80, pat: 'repeat' },
    { bar: 6,  step: 8,  n: N.E4,  dur: 4,  vel: 0.76, pat: 'repeat' },
    { bar: 6,  step: 12, n: N.G4,  dur: 4,  vel: 0.78, pat: 'weave'  },

    { bar: 7,  step: 0,  n: N.F4,  dur: 16, vel: 0.84, grace: N.E4, pat: 'weave'  },

    // === SECTION B (Bars 8–15): Exotic Augmented-Second Climb ===
    { bar: 8,  step: 0,  n: N.C5,  dur: 4,  vel: 0.88, grace: N.B4, pat: 'weave'  },
    { bar: 8,  step: 4,  n: N.B4,  dur: 2,  vel: 0.84, pat: 'repeat' },
    { bar: 8,  step: 6,  n: N.Ab4, dur: 2,  vel: 0.82, pat: 'repeat' },
    { bar: 8,  step: 8,  n: N.B4,  dur: 4,  vel: 0.86, pat: 'weave'  },
    { bar: 8,  step: 12, n: N.C5,  dur: 4,  vel: 0.90, pat: 'climb'  },

    { bar: 9,  step: 0,  n: N.F5,  dur: 6,  vel: 0.92, grace: N.E5, pat: 'weave'  },
    { bar: 9,  step: 6,  n: N.E5,  dur: 2,  vel: 0.84, pat: 'repeat' },
    { bar: 9,  step: 8,  n: N.Db5, dur: 4,  vel: 0.84, pat: 'weave'  },
    { bar: 9,  step: 12, n: N.C5,  dur: 4,  vel: 0.86, pat: 'repeat' },

    { bar: 10, step: 0,  n: N.B4,  dur: 4,  vel: 0.84, pat: 'weave'  },
    { bar: 10, step: 4,  n: N.Ab4, dur: 4,  vel: 0.82, pat: 'weave'  },
    { bar: 10, step: 8,  n: N.G4,  dur: 4,  vel: 0.78, pat: 'repeat' },
    { bar: 10, step: 12, n: N.F4,  dur: 4,  vel: 0.82, pat: 'weave'  },

    { bar: 11, step: 0,  n: N.E4,  dur: 8,  vel: 0.84, grace: N.F4, pat: 'weave'  },
    { bar: 11, step: 8,  n: N.G4,  dur: 4,  vel: 0.82, pat: 'repeat' },
    { bar: 11, step: 12, n: N.Bb4, dur: 4,  vel: 0.84, pat: 'climb'  },

    { bar: 12, step: 0,  n: N.Db5, dur: 6,  vel: 0.88, grace: N.C5, pat: 'weave'  },
    { bar: 12, step: 6,  n: N.C5,  dur: 2,  vel: 0.82, pat: 'repeat' },
    { bar: 12, step: 8,  n: N.Bb4, dur: 4,  vel: 0.84, pat: 'weave'  },
    { bar: 12, step: 12, n: N.Ab4, dur: 4,  vel: 0.78, pat: 'repeat' },

    { bar: 13, step: 0,  n: N.G4,  dur: 8,  vel: 0.84, grace: N.Ab4, pat: 'weave' },
    { bar: 13, step: 8,  n: N.E4,  dur: 8,  vel: 0.80, grace: N.F4,  pat: 'weave' },

    { bar: 14, step: 0,  n: N.F4,  dur: 8,  vel: 0.84, grace: N.E4,  pat: 'repeat'},
    { bar: 14, step: 8,  n: N.F4,  dur: 8,  vel: 0.76, grace: N.E4,  pat: 'weave' },

    { bar: 15, step: 0,  n: N.C4,  dur: 16, vel: 0.74, grace: N.B3,  pat: 'climb' },

    // === SECTION C (Bars 16–23): Vast Desert Synth Bridge ===
    { bar: 16, step: 0,  n: N.C5,  dur: 6,  vel: 0.86, pat: 'weave'  },
    { bar: 16, step: 6,  n: N.Db5, dur: 2,  vel: 0.82, pat: 'repeat' },
    { bar: 16, step: 8,  n: N.F5,  dur: 8,  vel: 0.90, pat: 'weave'  },

    { bar: 17, step: 0,  n: N.E5,  dur: 4,  vel: 0.84, pat: 'repeat' },
    { bar: 17, step: 4,  n: N.C5,  dur: 4,  vel: 0.82, pat: 'weave'  },
    { bar: 17, step: 8,  n: N.Ab4, dur: 8,  vel: 0.80, pat: 'weave'  },

    { bar: 18, step: 0,  n: N.Bb4, dur: 6,  vel: 0.86, grace: N.C5, pat: 'weave'  },
    { bar: 18, step: 6,  n: N.Ab4, dur: 2,  vel: 0.80, pat: 'repeat' },
    { bar: 18, step: 8,  n: N.F4,  dur: 8,  vel: 0.82, pat: 'climb'  },

    { bar: 19, step: 0,  n: N.Db5, dur: 8,  vel: 0.86, pat: 'weave'  },
    { bar: 19, step: 8,  n: N.C5,  dur: 4,  vel: 0.82, pat: 'repeat' },
    { bar: 19, step: 12, n: N.Bb4, dur: 4,  vel: 0.80, pat: 'weave'  },

    { bar: 20, step: 0,  n: N.B4,  dur: 6,  vel: 0.88, grace: N.C5, pat: 'weave'  },
    { bar: 20, step: 6,  n: N.Ab4, dur: 2,  vel: 0.80, pat: 'repeat' },
    { bar: 20, step: 8,  n: N.G4,  dur: 4,  vel: 0.82, pat: 'weave'  },
    { bar: 20, step: 12, n: N.E4,  dur: 4,  vel: 0.78, pat: 'repeat' },

    { bar: 21, step: 0,  n: N.G4,  dur: 4,  vel: 0.82, pat: 'repeat' },
    { bar: 21, step: 4,  n: N.Bb4, dur: 4,  vel: 0.84, pat: 'weave'  },
    { bar: 21, step: 8,  n: N.Db5, dur: 4,  vel: 0.88, pat: 'weave'  },
    { bar: 21, step: 12, n: N.E5,  dur: 4,  vel: 0.90, pat: 'climb'  },

    { bar: 22, step: 0,  n: N.F5,  dur: 8,  vel: 0.92, grace: N.E5, pat: 'weave'  },
    { bar: 22, step: 8,  n: N.C5,  dur: 4,  vel: 0.84, pat: 'repeat' },
    { bar: 22, step: 12, n: N.B4,  dur: 4,  vel: 0.84, pat: 'weave'  },

    { bar: 23, step: 0,  n: N.Ab4, dur: 4,  vel: 0.82, pat: 'weave'  },
    { bar: 23, step: 4,  n: N.B4,  dur: 4,  vel: 0.86, pat: 'repeat' },
    { bar: 23, step: 8,  n: N.C5,  dur: 8,  vel: 0.88, pat: 'climb'  },

    // === SECTION D (Bars 24–31): Haunted Octave Reprise ===
    { bar: 24, step: 0,  n: N.F5,  dur: 4,  vel: 0.88, pat: 'weave'  },
    { bar: 24, step: 4,  n: N.Ab5, dur: 2,  vel: 0.84, pat: 'repeat' },
    { bar: 24, step: 6,  n: N.G5,  dur: 2,  vel: 0.80, pat: 'repeat' },
    { bar: 24, step: 8,  n: N.F5,  dur: 4,  vel: 0.84, pat: 'weave'  },
    { bar: 24, step: 12, n: N.E5,  dur: 4,  vel: 0.78, pat: 'repeat' },

    { bar: 25, step: 0,  n: N.F5,  dur: 8,  vel: 0.84, grace: N.E5, pat: 'weave'  },
    { bar: 25, step: 8,  n: N.C5,  dur: 8,  vel: 0.84, grace: N.B4, pat: 'weave'  },

    { bar: 26, step: 0,  n: N.Db5, dur: 4,  vel: 0.86, pat: 'weave'  },
    { bar: 26, step: 4,  n: N.C5,  dur: 2,  vel: 0.82, pat: 'repeat' },
    { bar: 26, step: 6,  n: N.Bb4, dur: 2,  vel: 0.80, pat: 'repeat' },
    { bar: 26, step: 8,  n: N.Ab4, dur: 4,  vel: 0.78, pat: 'weave'  },
    { bar: 26, step: 12, n: N.F4,  dur: 4,  vel: 0.80, pat: 'weave'  },

    { bar: 27, step: 0,  n: N.Bb4, dur: 8,  vel: 0.82, grace: N.C5, pat: 'weave'  },
    { bar: 27, step: 8,  n: N.F4,  dur: 8,  vel: 0.76, pat: 'repeat' },

    { bar: 28, step: 0,  n: N.B4,  dur: 4,  vel: 0.86, pat: 'weave'  },
    { bar: 28, step: 4,  n: N.Ab4, dur: 4,  vel: 0.82, pat: 'weave'  },
    { bar: 28, step: 8,  n: N.G4,  dur: 4,  vel: 0.78, pat: 'repeat' },
    { bar: 28, step: 12, n: N.F4,  dur: 4,  vel: 0.82, pat: 'weave'  },

    { bar: 29, step: 0,  n: N.E4,  dur: 8,  vel: 0.82, grace: N.F4,  pat: 'weave' },
    { bar: 29, step: 8,  n: N.G4,  dur: 8,  vel: 0.78, grace: N.Ab4, pat: 'weave' },

    { bar: 30, step: 0,  n: N.F4,  dur: 8,  vel: 0.84, grace: N.E4,  pat: 'repeat'},
    { bar: 30, step: 8,  n: N.C4,  dur: 8,  vel: 0.74, grace: N.B3,  pat: 'weave' },

    { bar: 31, step: 0,  n: N.F4,  dur: 16, vel: 0.80, grace: N.E4,  pat: 'weave' }
  ];

  // Build lookup tables for BOTH Track 1 (onset events) and Track 2 (which melody note is active at EVERY 16th step!)
  const TOTAL_STEPS = PROGRESSION.length * 16; // 512 sixteenth steps
  const ONSET_MAP = new Map();
  const ACTIVE_MELODY = new Array(TOTAL_STEPS).fill(null);

  for (const ev of MELODY) {
    const start = ev.bar * 16 + ev.step;
    ONSET_MAP.set(start, ev);
    for (let k = 0; k < ev.dur; k++) {
      const idx = (start + k) % TOTAL_STEPS;
      ACTIVE_MELODY[idx] = { ev: ev, offset: k };
    }
  }

  /* Pick consonant partner notes from the current bar's Satie chord for Track 2's rapid overlay!
   * Guarantees that if Track 1 holds e.g. C5 over Fm, Track 2 plays C5 - F5 - C5 - Ab4 or C5 - C5 - F5 - C5,
   * ALWAYS locking harmonically with zero clashes!
   */
  function pickOverlayNote(activeInfo, chord, subBeatIdx) {
    if (!activeInfo) {
      return chord.tones[subBeatIdx % chord.tones.length];
    }
    const m = activeInfo.ev.n;
    const pat = activeInfo.ev.pat || 'weave';
    const tones = chord.tones;

    // Find closest chord tone ABOVE m (or octave above) and closest chord tone BELOW m (or 5th/4th)
    let above = m + 12;
    let below = m - 5;
    for (let i = 0; i < tones.length; i++) {
      const t = tones[i];
      if (t > m && t < above) above = t;
      if (t < m && t > below) below = t;
    }
    // Keep intervals rich and melodic (avoid awkward half-step rub against held note)
    if (above - m <= 1) above = m + 7;
    if (m - below <= 1) below = m - 5;

    if (pat === 'repeat') {
      // "C  C  F  C" (driving repeated root with bright 3rd/5th bounce on beat 3)
      const seq = [m, m, above, m];
      return seq[subBeatIdx % 4];
    }
    if (pat === 'climb') {
      // "C  F  Ab C'" (rising darkwave synth shimmer)
      const seq = [m, above, Math.min(N.C6, m + 12), above];
      return seq[subBeatIdx % 4];
    }
    // 'weave': "C  F  C  G/Ab" (classic hypnotic darkwave arpeggio weaving around held Satie note)
    const seq = [m, above, m, below];
    return seq[subBeatIdx % 4];
  }

  /* --- WEB AUDIO ENGINE (TWO SYNCHRONIZED TRACK BUSES) --- */
  let ctx = null;
  let masterGain = null;
  let coreBus = null;      // Track 1: Slow Synth Gnossienne No. 1 (always calm & clear)
  let rushBus = null;      // Track 2: Fast Subdivided Darkwave Overlay (fades up as time drops!)
  let rushFilter = null;   // Smoothly opens brighter as time drops!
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
  let bpm = 66;            // Authentic slow Satie "Lent" tempo!
  let timeLeft = 10.0;
  let overlayGainTarget = 0.0; // 0.0 (full time) -> 1.0 (near 0s)
  let soloMode = 'blend';  // 'blend' | 'core' | 'overlay'
  let manualOverlay = null; // optional override for audition slider

  let stepIdx = 0;         // 0 .. TOTAL_STEPS - 1 (each step = 1/16th of a slow bar)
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
        const env = Math.pow(1 - i / len, decay);
        const white = (Math.random() * 2 - 1) * env;
        lp = lp * 0.74 + white * 0.26;
        data[i] = lp;
      }
    }
    return buf;
  }

  function createNoiseBuffer(audioCtx) {
    const len = audioCtx.sampleRate * 1.2;
    const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  /* Perceptual (dB + octave) blend tuned so:
   * - Above 6.2s: pure slow synth Gnossienne No. 1 (Track 2 silent).
   * - Around 5.0s: Track 2 becomes clearly audible (~ -17 dB, filter ~1.25 kHz).
   * - From 5.0s down to 0.5s: climbs steadily ~4 dB/sec (+ octave-linear filter sweep)
   *   all the way to full darkwave surge (+1 dB, 6.2 kHz) at 0.5s.
   */
  function computePerceptualMix(sec) {
    if (manualOverlay !== null) return manualOverlay;
    return Math.max(0, Math.min(1, (6.2 - sec) / 5.7));
  }

  function perceptualToGain(u) {
    if (u <= 0.001) return 0.0001;
    // Linear in decibels from -22 dB (u=0) to +1 dB (u=1), with a soft edge fade from silence over first 10%
    const db = -22 + 23 * u;
    const expGain = Math.pow(10, db / 20);
    const edgeRamp = Math.min(1, u / 0.10);
    return Math.max(0.0001, expGain * edgeRamp);
  }

  function perceptualToCutoff(u) {
    // Evenly spaced in octaves: 800 Hz (u=0) -> 6200 Hz (u=1), so 5s (~1250 Hz) cuts cleanly through Track 1
    return 800 * Math.pow(6200 / 800, u);
  }

  function applyMixGains() {
    if (!ctx || !coreBus || !rushBus || !rushFilter) return;
    const now = ctx.currentTime;
    overlayGainTarget = computePerceptualMix(timeLeft);

    if (dead) {
      coreBus.gain.setTargetAtTime(0.0001, now, 0.02);
      rushBus.gain.setTargetAtTime(0.0001, now, 0.02);
      return;
    }

    const u = (soloMode === 'overlay') ? 1.0 : (soloMode === 'core') ? 0.0 : overlayGainTarget;
    const rushAmp = perceptualToGain(u);
    const coreVol = (soloMode === 'overlay') ? 0.0001 : (0.94 - Math.pow(u, 1.8) * 0.18);

    coreBus.gain.setTargetAtTime(coreVol, now, 0.07);
    rushBus.gain.setTargetAtTime(Math.max(0.0001, rushAmp), now, 0.07);

    const cutoff = perceptualToCutoff(u);
    rushFilter.frequency.setTargetAtTime(cutoff, now, 0.08);

    if (tapeWowGain && tapeLfo) {
      tapeWowGain.gain.setTargetAtTime(4 + Math.pow(u, 1.5) * 12, now, 0.2);
      tapeLfo.frequency.setTargetAtTime(0.38 + u * 0.65, now, 0.2);
    }
  }

  /* Phones keep sound asleep until a tap, and iPhones also interrupt it, for a phone call for example.
     On older iPhones resume() returns nothing. */
  function wake(c) {
    if (c.state === 'running') return;
    const resumed = c.resume();
    if (resumed && resumed.catch) resumed.catch(function () {}); // the next tap tries again
  }

  function initAudio() {
    if (ctx) return ctx;
    const AudioCtx = global.AudioContext || global.webkitAudioContext;
    if (!AudioCtx) return null;
    ctx = new AudioCtx();

    masterGain = ctx.createGain();
    masterGain.gain.value = muted ? 0.0001 : 0.86;

    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -15;
    comp.knee.value = 18;
    comp.ratio.value = 3.8;
    comp.attack.value = 0.008;
    comp.release.value = 0.18;

    const saturator = ctx.createWaveShaper();
    saturator.curve = makeSoftClipCurve(0.38);
    saturator.oversample = '2x';

    analyser = ctx.createAnalyser();
    analyser.fftSize = 1024;
    analyser.smoothingTimeConstant = 0.82;

    // Two parallel synchronized musical buses + SFX bus
    coreBus = ctx.createGain();
    coreBus.gain.value = 0.94;

    rushFilter = ctx.createBiquadFilter();
    rushFilter.type = 'lowpass';
    rushFilter.frequency.value = 600;
    rushFilter.Q.value = 1.3;

    rushBus = ctx.createGain();
    rushBus.gain.value = 0.0001;

    sfxBus = ctx.createGain();
    sfxBus.gain.value = 0.82;

    // Shared lush stereo darkwave hall reverb (for Track 1 dream space)
    const convolver = ctx.createConvolver();
    convolver.buffer = createHallImpulse(ctx, 2.7, 2.4);
    const revFilt = ctx.createBiquadFilter();
    revFilt.type = 'lowpass';
    revFilt.frequency.value = 2600;
    const revReturn = ctx.createGain();
    revReturn.gain.value = 0.44;
    reverbSend = ctx.createGain();
    reverbSend.gain.value = 1.0;
    reverbSend.connect(convolver);
    convolver.connect(revFilt);
    revFilt.connect(revReturn);
    revReturn.connect(coreBus);

    // Ping-pong dotted-16th stereo tape delay (routed into rushBus so it fades smoothly WITH Track 2!)
    delaySend = ctx.createGain();
    delaySend.gain.value = 0.36;
    const delayL = ctx.createDelay(1.0);
    const delayR = ctx.createDelay(1.0);
    delayL.delayTime.value = (60 / bpm) * 0.375;
    delayR.delayTime.value = (60 / bpm) * 0.25;
    const fbL = ctx.createGain(); fbL.gain.value = 0.30;
    const fbR = ctx.createGain(); fbR.gain.value = 0.28;
    const delFilt = ctx.createBiquadFilter();
    delFilt.type = 'lowpass';
    delFilt.frequency.value = 2400;
    const panL = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    const panR = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    if (panL && panR) { panL.pan.value = -0.65; panR.pan.value = 0.65; }

    delaySend.connect(delFilt);
    delFilt.connect(delayL);
    delayL.connect(fbL); fbL.connect(delayR);
    delayR.connect(fbR); fbR.connect(delayL);
    if (panL && panR) {
      delayL.connect(panL); panL.connect(rushFilter);
      delayR.connect(panR); panR.connect(rushFilter);
    } else {
      delayL.connect(rushFilter);
      delayR.connect(rushFilter);
    }

    // Subtle analog cassette wow LFO
    tapeLfo = ctx.createOscillator();
    tapeLfo.type = 'sine';
    tapeLfo.frequency.value = 0.42;
    tapeWowGain = ctx.createGain();
    tapeWowGain.gain.value = 4.5;
    tapeLfo.connect(tapeWowGain);
    tapeLfo.start();

    noiseBuffer = createNoiseBuffer(ctx);

    coreBus.connect(saturator);
    rushFilter.connect(rushBus);
    rushBus.connect(saturator);
    sfxBus.connect(saturator);

    saturator.connect(comp);
    comp.connect(analyser);
    analyser.connect(masterGain);
    masterGain.connect(ctx.destination);

    applyMixGains();
    return ctx;
  }

  /* ============================================================================
   * TRACK 1 VOICES — SLOW SYNTH GNOSSIENNE NO. 1 (Core, routes to coreBus)
   * ============================================================================ */

  function playCoreLead(midi, time, durSec, vel, isGrace) {
    const freq = m2f(midi);
    const out = ctx.createGain();
    const filt = ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(isGrace ? 1500 : 2100, time);
    filt.frequency.exponentialRampToValueAtTime(520, time + Math.min(2.4, durSec * 0.95));
    filt.Q.value = 1.1;

    // Warm velvety analog triangle + soft detuned sawtooth (vintage felt-synth voice)
    const o1 = ctx.createOscillator();
    o1.type = 'triangle';
    o1.frequency.setValueAtTime(freq, time);
    o1.detune.setValueAtTime(-3.5, time);
    tapeWowGain.connect(o1.detune);

    const o2 = ctx.createOscillator();
    o2.type = 'sawtooth';
    o2.frequency.setValueAtTime(freq, time);
    o2.detune.setValueAtTime(4.0, time);
    tapeWowGain.connect(o2.detune);
    const o2g = ctx.createGain();
    o2g.gain.value = 0.24;

    // Delicate glassy celesta harmonic attack (like a soft hammer on a dream piano)
    const chime = ctx.createOscillator();
    chime.type = 'sine';
    chime.frequency.setValueAtTime(freq * 3.0, time);
    const cg = ctx.createGain();
    cg.gain.setValueAtTime(0.0001, time);
    cg.gain.linearRampToValueAtTime(0.08 * vel, time + 0.01);
    cg.gain.exponentialRampToValueAtTime(0.0001, time + 0.16);

    const peak = (isGrace ? 0.14 : 0.28) * vel;
    out.gain.setValueAtTime(0.0001, time);
    out.gain.linearRampToValueAtTime(peak, time + 0.018);
    out.gain.exponentialRampToValueAtTime(peak * 0.45, time + Math.min(0.42, durSec * 0.4));
    out.gain.exponentialRampToValueAtTime(0.0001, time + durSec + 0.65);

    o1.connect(filt);
    o2.connect(o2g); o2g.connect(filt);
    chime.connect(cg); cg.connect(out);
    filt.connect(out);

    out.connect(coreBus);
    out.connect(reverbSend);

    const stopAt = time + durSec + 0.72;
    o1.start(time); o2.start(time); chime.start(time);
    o1.stop(stopAt); o2.stop(stopAt); chime.stop(time + 0.2);
  }

  function playCoreChord(midiNotes, time, durSec, vel) {
    const out = ctx.createGain();
    const filt = ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(980, time);
    filt.frequency.exponentialRampToValueAtTime(420, time + durSec);
    filt.Q.value = 1.2;

    const peak = 0.095 * vel;
    out.gain.setValueAtTime(0.0001, time);
    out.gain.linearRampToValueAtTime(peak, time + 0.045);
    out.gain.exponentialRampToValueAtTime(0.0001, time + durSec + 0.55);

    for (const m of midiNotes) {
      const f = m2f(m);
      for (const dt of [-6, 6]) {
        const o = ctx.createOscillator();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(f, time);
        o.detune.setValueAtTime(dt, time);
        tapeWowGain.connect(o.detune);
        o.connect(filt);
        o.start(time);
        o.stop(time + durSec + 0.62);
      }
    }
    filt.connect(out);
    out.connect(coreBus);
    out.connect(reverbSend);
  }

  function playCoreBass(midi, time, durSec, vel) {
    const freq = m2f(midi);
    const out = ctx.createGain();
    const filt = ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(340, time);
    filt.frequency.exponentialRampToValueAtTime(140, time + Math.min(0.65, durSec));

    const tri = ctx.createOscillator();
    tri.type = 'triangle';
    tri.frequency.setValueAtTime(freq, time);
    const saw = ctx.createOscillator();
    saw.type = 'sawtooth';
    saw.frequency.setValueAtTime(freq, time);
    const sg = ctx.createGain();
    sg.gain.value = 0.35;

    const peak = 0.30 * vel;
    out.gain.setValueAtTime(0.0001, time);
    out.gain.linearRampToValueAtTime(peak, time + 0.02);
    out.gain.exponentialRampToValueAtTime(peak * 0.5, time + durSec * 0.5);
    out.gain.exponentialRampToValueAtTime(0.0001, time + durSec + 0.35);

    tri.connect(filt);
    saw.connect(sg); sg.connect(filt);
    filt.connect(out);
    out.connect(coreBus);

    const stopAt = time + durSec + 0.4;
    tri.start(time); saw.start(time);
    tri.stop(stopAt); saw.stop(stopAt);
  }

  /* ============================================================================
   * TRACK 2 VOICES — FAST SUBDIVIDED DARKWAVE OVERLAY (routes to rushFilter -> rushBus)
   * Mirrors the EXACT same Gnossienne No. 1 notes & chords with many more beats!
   * ============================================================================ */

  // 2A. Rapid Subdivided Synth Lead/Arp ("C -> C C F C" / "C F C Ab")
  function playOverlayPluck(midi, time, durSec, vel, accent) {
    const freq = m2f(midi);
    const out = ctx.createGain();
    const envFilt = ctx.createBiquadFilter();
    envFilt.type = 'lowpass';
    envFilt.frequency.setValueAtTime(accent ? 3800 : 2200, time);
    envFilt.frequency.exponentialRampToValueAtTime(540, time + durSec * 0.9);
    envFilt.Q.value = 2.4;

    const saw = ctx.createOscillator();
    saw.type = 'sawtooth';
    saw.frequency.setValueAtTime(freq, time);
    saw.detune.setValueAtTime(-5, time);
    tapeWowGain.connect(saw.detune);

    const sq = ctx.createOscillator();
    sq.type = 'square';
    sq.frequency.setValueAtTime(freq, time);
    sq.detune.setValueAtTime(6, time);
    const sqg = ctx.createGain();
    sqg.gain.value = 0.42;

    const peak = (accent ? 0.21 : 0.14) * vel;
    out.gain.setValueAtTime(0.0001, time);
    out.gain.linearRampToValueAtTime(peak, time + 0.005);
    out.gain.exponentialRampToValueAtTime(0.0001, time + durSec + 0.07);

    saw.connect(envFilt);
    sq.connect(sqg); sqg.connect(envFilt);
    envFilt.connect(out);
    out.connect(rushFilter);
    out.connect(delaySend);

    const stopAt = time + durSec + 0.09;
    saw.start(time); sq.start(time);
    saw.stop(stopAt); sq.stop(stopAt);
  }

  // 2B. Driving 16th-Note Darkwave Octave Bass Pulse (subdividing Satie's slow F1/Bb1/C2 bass)
  function playOverlayBass(midi, time, durSec, vel, isHighOct) {
    const freq = m2f(midi);
    const out = ctx.createGain();
    const filt = ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(isHighOct ? 1250 : 880, time);
    filt.frequency.exponentialRampToValueAtTime(220, time + durSec);
    filt.Q.value = 3.2;

    const saw = ctx.createOscillator();
    saw.type = 'sawtooth';
    saw.frequency.setValueAtTime(freq, time);
    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(freq, time);
    const subg = ctx.createGain();
    subg.gain.value = 0.45;

    const peak = (isHighOct ? 0.18 : 0.24) * vel;
    out.gain.setValueAtTime(0.0001, time);
    out.gain.linearRampToValueAtTime(peak, time + 0.004);
    out.gain.exponentialRampToValueAtTime(0.0001, time + durSec + 0.04);

    saw.connect(filt);
    sub.connect(subg); subg.connect(out);
    filt.connect(out);
    out.connect(rushFilter);

    const stopAt = time + durSec + 0.06;
    saw.start(time); sub.start(time);
    saw.stop(stopAt); sub.stop(stopAt);
  }

  // 2C. Tight Darkwave Pulse Kick & Crisp Tick (gives the subdivided overlay a motorik heartbeat)
  function playOverlayKick(time, vel) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(118, time);
    o.frequency.exponentialRampToValueAtTime(42, time + 0.09);
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(0.26 * vel, time + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.19);
    o.connect(g);
    g.connect(rushBus); // bypasses lowpass filter slightly so low kick stays clean
    o.start(time);
    o.stop(time + 0.21);
  }

  function playOverlaySnare(time, vel) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1950;
    bp.Q.value = 0.9;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(0.16 * vel, time + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.14);
    src.connect(bp); bp.connect(g);
    g.connect(rushFilter);
    g.connect(delaySend);
    src.start(time);
    src.stop(time + 0.16);
  }

  function playOverlayHat(time, vel, open) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 7000;
    const g = ctx.createGain();
    const dec = open ? 0.10 : 0.032;
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(0.07 * vel, time + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dec);
    src.connect(hp); hp.connect(g);
    g.connect(rushFilter);
    src.start(time);
    src.stop(time + dec + 0.02);
  }

  /* --- LOCK-STEP DUAL-TRACK SCHEDULER (16th-note master grid at slow 66 BPM) --- */
  function scheduleStep(idx, time) {
    const bar = Math.floor(idx / 16) % PROGRESSION.length;
    const step = idx % 16;
    const stepSec = 60 / bpm / 4; // ~0.227s at 66 BPM (and half-step 32nd = ~0.113s!)
    const chord = CHORDS[PROGRESSION[bar]];

    // =========================================================================
    // TRACK 1: SLOW SYNTH GNOSSIENNE NO. 1 (exact slow original rhythm!)
    // =========================================================================
    const ev = ONSET_MAP.get(idx);
    if (ev) {
      if (ev.grace) {
        const gDur = Math.min(0.095, stepSec * 0.42);
        playCoreLead(ev.grace, Math.max(ctx.currentTime, time - gDur), gDur, ev.vel * 0.78, true);
      }
      playCoreLead(ev.n, time, ev.dur * stepSec, ev.vel, false);
    }
    // Classic slow Satie left hand: Bass on 1 & 3, warm off-beat chord on 2 & 4
    if (step === 0) {
      playCoreBass(chord.bass, time, stepSec * 4.2, 0.96);
    } else if (step === 8) {
      playCoreBass(chord.altBass, time, stepSec * 4.2, 0.86);
    }
    if (step === 4 || step === 12) {
      playCoreChord(chord.notes, time, stepSec * 4.0, step === 4 ? 0.92 : 0.80);
    }

    // =========================================================================
    // TRACK 2: SUBDIVIDED FAST OVERLAY (many more beats over the exact same notes!)
    // Always scheduled in lock-step; volume & filter smoothly driven by timeLeft!
    // =========================================================================
    // Only synthesize Track 2 voices when above true silence threshold
    const rushActive = (soloMode === 'overlay') || (soloMode === 'blend' && overlayGainTarget > 0.002);
    if (!rushActive) return;

    const activeMel = ACTIVE_MELODY[idx];

    // 1. Subdivided Melody Overlay: plays 2 pulses per 16th-note (32nd-note feel at 66 BPM = crisp 16ths at 132 BPM!)
    //    So every slow quarter note in Gnossienne 1 becomes EIGHT shimmering darkwave synth pulses (C-F-C-Ab-C-F-C-Ab)!
    const n1 = pickOverlayNote(activeMel, chord, step * 2);
    const n2 = pickOverlayNote(activeMel, chord, step * 2 + 1);
    playOverlayPluck(n1, time, stepSec * 0.46, 0.95, step % 2 === 0);
    playOverlayPluck(n2, time + stepSec * 0.5, stepSec * 0.42, 0.72, false);

    // 2. Driving Darkwave Octave Bass: 16th-note alternating root & octave over the exact current bass!
    const baseRoot = step < 8 ? chord.bass : chord.altBass;
    const isOctBounce = (step % 2 === 1);
    playOverlayBass(isOctBounce ? baseRoot + 12 : baseRoot, time, stepSec * 0.85, step % 4 === 0 ? 1.0 : 0.74, isOctBounce);

    // 3. Double-time darkwave pulse (at 66 BPM, kicks on every half-beat = 132 BPM pulse!)
    if (step % 4 === 0) {
      playOverlayKick(time, step % 8 === 0 ? 1.0 : 0.82);
    }
    if (step === 2 || step === 6 || step === 10 || step === 14) {
      playOverlaySnare(time, step === 6 || step === 14 ? 0.92 : 0.65);
    }
    // Crisp hi-hat subdivisions on every 16th + off-32nd shimmer when urgency is high
    playOverlayHat(time, step % 2 === 1 ? 0.85 : 0.42, step === 14);
    if (overlayGainTarget > 0.55 || soloMode === 'overlay') {
      playOverlayHat(time + stepSec * 0.5, 0.48, false);
    }
  }

  function scheduler() {
    if (!running || !ctx || dead) return;
    const lookAhead = 0.12;
    const stepSec = 60 / bpm / 4;
    while (nextStepTime < ctx.currentTime + lookAhead) {
      scheduleStep(stepIdx, nextStepTime);
      nextStepTime += stepSec;
      stepIdx = (stepIdx + 1) % TOTAL_STEPS;
    }
  }

  /* Instant dry cold cutoff tone on death */
  function playDeathStopTone() {
    if (!ctx || muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(m2f(N.F2), now);
    osc.frequency.exponentialRampToValueAtTime(m2f(N.F1), now + 0.48);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.18, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
    osc.connect(g);
    g.connect(sfxBus);
    osc.start(now);
    osc.stop(now + 0.6);
  }

  let isBroken = false;

  /* --- PUBLIC API --- */
  const api = {
    unlock: function () {
      const c = initAudio();
      if (!c) return;
      wake(c);
    },

    start: function () {
      const c = initAudio();
      if (!c) return;
      wake(c);
      dead = false;
      applyMixGains();
      if (running) return;
      running = true;
      stepIdx = 0;
      nextStepTime = c.currentTime + 0.06;
      timerId = setInterval(guarded(scheduler), 25);
    },

    stop: function () {
      running = false;
      if (timerId) { clearInterval(timerId); timerId = null; }
      if (ctx && coreBus && rushBus) {
        coreBus.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.04);
        rushBus.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.04);
      }
    },

    setMuted: function (isM) {
      muted = !!isM;
      if (ctx && masterGain) {
        masterGain.gain.cancelScheduledValues(ctx.currentTime);
        masterGain.gain.setTargetAtTime(muted ? 0.0001 : 0.86, ctx.currentTime, 0.03);
      }
    },

    isMuted: function () { return muted; },
    isRunning: function () { return running && !dead; },

    /* Primary reactive control: 10s = pure slow Gnossienne 1; lower time = louder Track 2 overlay! */
    setTimeLeft: function (sec) {
      timeLeft = Math.max(0, Math.min(10, Number(sec)));
      manualOverlay = null;
      applyMixGains();
    },

    /* Kept for backwards compatibility with stage-based callers */
    setStage: function (s) {
      const map = { 1: 9.5, 2: 6.5, 3: 3.5, 4: 1.0 };
      api.setTimeLeft(map[s] !== undefined ? map[s] : 9.5);
    },

    /* Direct overlay volume control (0..1) for auditioning */
    setOverlayMix: function (val) {
      manualOverlay = Math.max(0, Math.min(1, Number(val)));
      applyMixGains();
    },

    /* Audition solo switch: 'blend' | 'core' | 'overlay' */
    setSoloMode: function (mode) {
      soloMode = (mode === 'core' || mode === 'overlay') ? mode : 'blend';
      applyMixGains();
    },

    setDarkwaveMix: function (val) {
      api.setOverlayMix(val);
    },

    setDead: function (isDead) {
      const next = !!isDead;
      if (next === dead) return;
      dead = next;
      if (!ctx) return;
      if (dead) {
        applyMixGains();
        playDeathStopTone();
      } else {
        applyMixGains();
        nextStepTime = ctx.currentTime + 0.08;
        if (!running) api.start();
      }
    },

    setBpm: function (newBpm) {
      bpm = Math.max(48, Math.min(96, Number(newBpm) || 66));
    },

    playPick: function (kind) {
      if (muted) return;
      const c = initAudio();
      if (!c) return;
      wake(c);
      const now = c.currentTime;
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

    /**
     * The sound of a choice. Time is always heard first: rising plucks when it is gained, a falling
     * slide when it is lost, longer for more. Coins and family events follow.
     * event: null, 'spouse', 'kid', 'dog', 'cat', 'divorce', 'grewUpWell', 'grewUpBadly' or 'dieRich'.
     */
    playChoice: function ({ seconds, money, event }) {
      if (muted) return;
      const c = initAudio();
      if (!c) return;
      wake(c);
      const now = c.currentTime;

      function note({ type = 'sine', midi, slideTo, after = 0, length, level, isDry = false }) {
        const start = now + after, end = start + length;
        const oscillator = c.createOscillator(), gain = c.createGain();
        oscillator.type = type;
        oscillator.frequency.setValueAtTime(m2f(midi), start);
        if (slideTo !== undefined) oscillator.frequency.exponentialRampToValueAtTime(m2f(slideTo), end);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(level, start + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0001, end);
        oscillator.connect(gain);
        gain.connect(sfxBus);
        if (!isDry) gain.connect(reverbSend);
        oscillator.start(start);
        oscillator.stop(end + 0.03);
      }
      const run = (notes, step, { after = 0, ...shared }) => notes.forEach((midi, index) => note({ ...shared, midi, after: after + index * step }));

      if (seconds > 0) {
        const steps = seconds >= 4 ? 4 : seconds >= 2 ? 3 : 2;
        run([N.C5, N.F5, N.Ab5, N.C6].slice(0, steps), 0.05, { type: 'triangle', length: 0.2, level: 0.13 });
      } else {
        const weight = Math.min(1, -seconds / 3);
        note({ type: 'sawtooth', midi: N.Ab3, slideTo: N.Ab3 - 5 - Math.round(9 * weight), length: 0.14 + 0.2 * weight, level: 0.05 + 0.04 * weight, isDry: true });
        note({ type: 'sine', midi: N.F3, slideTo: N.F2, length: 0.16 + 0.2 * weight, level: 0.14, isDry: true });
      }

      if (money > 0) {
        const coins = Math.min(5, Math.max(1, Math.round(Math.log10(money + 1) * 1.4 - 1)));
        run([84, 89, 92, 96, 101].slice(0, coins), 0.045, { after: 0.12, length: 0.09, level: 0.045, isDry: true });
      } else if (money < 0) {
        run([N.F3, N.C3], 0.07, { type: 'triangle', after: 0.1, length: 0.08, level: 0.08, isDry: true });
      }

      const EVENTS = {
        spouse: [[N.F4, N.Ab4, N.C5, N.F5, N.Ab5], 0.07, { after: 0.15, length: 0.55, level: 0.07 }],
        kid: [[N.C6, N.Ab5, N.C6], 0.08, { after: 0.15, length: 0.14, level: 0.07 }],
        dog: [[N.F4, N.F4], 0.11, { type: 'triangle', after: 0.15, length: 0.08, level: 0.1 }],
        cat: [[N.Ab5, N.F5], 0.12, { after: 0.15, length: 0.24, level: 0.06 }],
        divorce: [[N.B4, N.F4, N.B3], 0.1, { type: 'sawtooth', after: 0.12, length: 0.5, level: 0.04 }],
        grewUpWell: [[N.Ab4, N.C5, N.F5], 0.06, { after: 0.2, length: 0.3, level: 0.07 }],
        grewUpBadly: [[N.F4, N.E4, N.Eb4], 0.09, { type: 'triangle', after: 0.2, length: 0.2, level: 0.08 }],
        dieRich: [[N.F5, N.Ab5, N.C6, 89, 92, 96], 0.05, { type: 'triangle', length: 0.5, level: 0.09 }]
      };
      if (EVENTS[event]) run(...EVENTS[event]);
    },

    getAnalyser: function () {
      initAudio();
      return analyser;
    },

    getState: function () {
      const u = soloMode === 'core' ? 0 : soloMode === 'overlay' ? 1 : overlayGainTarget;
      const g = perceptualToGain(u);
      const db = u <= 0.001 ? -Infinity : Math.round(20 * Math.log10(g));
      return {
        running: running && !dead,
        muted: muted,
        dead: dead,
        timeLeft: timeLeft,
        overlayLevel: overlayGainTarget,
        overlayGain: g,
        overlayDb: db,
        soloMode: soloMode,
        bpm: bpm,
        bar: Math.floor(stepIdx / 16) + 1
      };
    }
  };

  /* Sound is optional. When it fails, it goes off for good and the game carries on without it. */
  function guarded(action) {
    return function (...args) {
      if (isBroken) return undefined;
      try {
        return action(...args);
      } catch (error) {
        isBroken = true;
        running = false;
        clearInterval(timerId);
        console.error('Sound is turned off, because it failed.', error);
        return undefined;
      }
    };
  }

  global.BadTripMusic = Object.fromEntries(Object.entries(api).map(([name, action]) => [name, guarded(action)]));
})(window);
