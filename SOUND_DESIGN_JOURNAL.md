# Rat Race: sound design journal

Slapjam #4, theme "10 Seconds", Direction 5 (**Bad Trip**). Implementation lives in `art/bad-trip/music.js` with an audition player in `art/bad-trip/music-test.html`.

**Who decided:** AURORE (her idea or direction) · GEMINI (composed, synthesized or tuned by Gemini from her direction).

## 2026-12-29

- **Programmatic music rather than generated audio files (Tone.js or another programmatic solution), fitting the surreal theme of Bad Trip.** AURORE.
- **Based on Erik Satie's *Gnossienne No. 1*, with darkwave/synthwave touches.** AURORE.
- **Implemented directly in pure Web Audio API (`art/bad-trip/music.js`) with no external library or audio files**, keeping zero network requests, tiny footprint, and double-click `file://` compatibility alongside mobile tap-to-unlock and mute support. GEMINI.
- **32-bar four-section arrangement in F minor / F Dorian #4 (`B♮` and `E♮` augmented-second contours with Satie grace-note appoggiaturas)**, avoiding a short repetitive loop. GEMINI.
- **Synth palette and FX chain:** detuned triangle/saw + celesta-bell lead with subtle cassette pitch-wow LFO, warm detuned saw off-beat chords, analog sub+saw bass, generated stereo hall reverb, ping-pong stereo tape delay, and soft-clip master saturation/compression. GEMINI.
- **First draft ran at 106 BPM with four discrete stage-based drum/arp intensity layers, plus subtle in-key F Dorian #4 mouth-swallow chimes (`playPick`) and an instant dry cutoff on death (`setDead(true)`) to match sobering up.** GEMINI.
- **Built standalone audition console (`art/bad-trip/music-test.html`) with live oscilloscope and controls.** GEMINI.

## 2026-12-30

- **Redesigned the structure into two synchronized tracks:** the core track is a **slow** synth version of *Gnossienne No. 1* (like the original), overlaid by a second synth track following the same general pattern with many more beats (e.g. subdividing a held `C` into `C C C` or `C F C`) so both always align cleanly when played together. AURORE.
- **Dynamic mix tied directly to time left:** at full time you hear *Gnossienne No. 1* alone; the lower your time drops, the louder the second track becomes. AURORE.
- **Set master tempo to 66 BPM (*Lent*) on one shared lock-step 32-bar clock**, routing Track 1 (`coreBus`) and Track 2 (`rushBus`) separately so both stay sample-accurate in sync. GEMINI.
- **Overlay subdivision generator:** reads the exact active melody note and current bar's chord on every 16th step and subdivides held notes into 32nd-note consonant darkwave synth patterns (`repeat`, `weave`, `climb`), paired with 16th-note octave bass pulses, stereo delay, and a double-time darkwave kick/snare/hat pulse. GEMINI.
- **Updated `music-test.html` with a live Time Left slider, `+2.0s` relief test button, and `Live Blend` / `Track 1 Only` / `Track 2 Only` / `Death` audition buttons.** GEMINI.
- **Identified that fading the overlay track linearly doesn't feel smooth perceptually** (the same way a linear alpha ramp doesn't look smooth to the eye). AURORE.
- **Replaced linear gain and linear filter sweeps with a logarithmic (linear-in-decibels) gain curve and octave-linear low-pass filter sweep.** GEMINI (first pass ranged `−46 dB` to `0 dB` from `9.6s` down to `0.5s`, filter `260 Hz → 5.8 kHz`).
- **Caught that the first logarithmic pass masked the overlay until `2.5s`, and directed that it should start becoming audible around `5s`.** AURORE.
- **Retuned the blend window to enter below `6.2s`**, placing `5.0s` at `−17 dB` with a `1,250 Hz` filter cutoff so the subdivided notes cut cleanly through Track 1, then climbing evenly (~`4 dB` per second) up to `+1 dB` and `6,200 Hz` at `0.5s`. GEMINI.
