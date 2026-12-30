/*
 * Rat Race (Direction 5: Bad Trip) — Surreal 2D Canvas Scene & Animation Engine
 * Plain script (not an ES module). Zero WebGL, zero getImageData, zero toDataURL,
 * zero heavy SVG filters or CSS blur. Runs smoothly on file:// and mobile at 60 FPS.
 *
 * Public API:
 *   const scene = BadTripScene.create(element, options);
 *   scene.setTimeLeft(seconds);
 *   scene.setFamily({ spouse, kids, dog, cat });
 *   scene.swallow(side); // 0 = left, 1 = right
 *   scene.setDead(isDead);
 *   scene.destroy();
 *
 * Animations included:
 *   1. Breathing          — uneven sinusoidal lung-like world swell (2D canvas strips)
 *   2. Melting            — vertical strips sliding downward with smears as time drops
 *   3. Turning into a rat — strip-wobble morph between her 4 stages
 *   4. Portraits alive    — subtle tilt, float, and gaze/lean following button presses
 *   5. Swallowing         — mouth snap-shut + traveling throat lump via hook/callback
 *   6. Growing up         — upward taffy stretch (<0.4s) snapping into grown-up portrait
 *   7. Wedding / Divorce  — new spouse flies in; divorced spouse cracks & walks into desert
 *   8. Echoes             — under 3s, rat-morph ghost trails behind her
 *   9. Endless picture    — under 2s, slow recursive zoom behind the clock center number
 *  10. Drifting sky       — surreal objects drifting across the sky at layered depths
 *  11. Sobering up        — instant single-frame stop to plain beige cubicle with actual family on desk
 */
(function (global) {
  'use strict';

  const STAGE_W = 720;
  const STAGE_H = 1280;
  const VIEW_H = 936; // Upper painting area above the mouths

  function pickRandom(list) {
    if (!list || !list.length) return null;
    return list[Math.floor(Math.random() * list.length)];
  }

  function resolvePath(basePath, rel) {
    if (!rel) return '';
    if (/^(data:|blob:|\/)/.test(rel)) return rel;
    return basePath ? (basePath.replace(/\/+$/, '') + '/' + rel) : rel;
  }

  function loadImg(src) {
    const img = new Image();
    img.decoding = 'async';
    img.src = src;
    return img;
  }

  function stageForTime(sec) {
    if (sec > 8) return 1;
    if (sec >= 5) return 2;
    if (sec >= 2) return 3;
    return 4;
  }

  /* Inject minimal scoped CSS once for BadTripScene DOM overlays */
  let cssInjected = false;
  function injectStyles() {
    if (cssInjected) return;
    cssInjected = true;
    const style = document.createElement('style');
    style.textContent = `
      .bt-scene-root {
        position: relative;
        width: 100%;
        height: 100%;
        overflow: hidden;
        background: #2B1238;
      }
      .bt-canvas {
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        display: block;
      }
      .bt-frames-layer {
        position: absolute;
        inset: 0;
        pointer-events: none;
        z-index: 6;
      }
      .bt-frame {
        position: absolute;
        padding: 6px;
        background: linear-gradient(135deg, #F6DD8B 0%, #B88630 42%, #6B4711 68%, #E7C36A 100%);
        border: 2.5px solid #3D2507;
        border-radius: 5px;
        box-shadow: 0 8px 18px rgba(20, 8, 26, 0.58), inset 0 0 0 1.5px #FFF2C4;
        transform-origin: center center;
        will-change: transform, opacity;
        transition: left 0.35s ease, top 0.35s ease, width 0.3s ease, height 0.3s ease;
      }
      .bt-frame-img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
        border: 1.5px solid #4F330B;
      }
      .bt-still-costs {
        position: absolute;
        right: -22px;
        bottom: -8px;
        width: 44px;
        height: 38px;
        pointer-events: none;
        z-index: 4;
      }
      .bt-frame.bt-compact .bt-still-costs {
        right: -16px;
        bottom: -6px;
        width: 32px;
        height: 28px;
      }
      .bt-gaze-dot {
        position: absolute;
        inset: 0;
        pointer-events: none;
        border: 2px solid transparent;
        border-radius: 3px;
        transition: transform 0.16s ease;
      }
      /* Animation 6: Growing up taffy stretch (<0.38s) */
      .bt-frame.bt-growing {
        animation: btTaffyGrow 0.36s cubic-bezier(0.22, 1.25, 0.36, 1) both;
      }
      @keyframes btTaffyGrow {
        0%   { transform: scale(1, 1); }
        42%  { transform: scale(0.74, 1.44) translateY(-14px); }
        76%  { transform: scale(1.10, 0.90) translateY(2px); }
        100% { transform: scale(1, 1); }
      }
      /* Animation 7: Wedding fly-in & Divorce crack + calm walk into desert */
      .bt-frame.bt-wedding-in {
        animation: btWeddingFly 0.42s cubic-bezier(0.18, 1.15, 0.32, 1) both;
      }
      @keyframes btWeddingFly {
        0%   { transform: translate(-110px, -40px) rotate(-18deg) scale(0.75); opacity: 0; }
        100% { transform: translate(0, 0) rotate(0deg) scale(1); opacity: 1; }
      }
      .bt-frame.bt-divorce-out {
        animation: btDivorceWalk 1.15s ease-in forwards;
      }
      @keyframes btDivorceWalk {
        0%   { transform: translate(0, 0) rotate(0deg) scale(1); opacity: 1; }
        22%  { transform: translate(-8px, 6px) rotate(-6deg) scale(0.98); opacity: 1; }
        100% { transform: translate(-165px, -32px) rotate(-10deg) scale(0.58); opacity: 0; }
      }
      .bt-crack-ov {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        pointer-events: none;
        z-index: 5;
      }
      /* Animation 11: Instant Sober Cubicle Layer (NO FADE!) */
      .bt-death-layer {
        position: absolute;
        inset: 0;
        display: none;
        background: #CFC8BA;
        z-index: 20;
      }
      .bt-death-layer.bt-dead-on {
        display: block;
      }
      .bt-death-bg {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
      }
      .bt-desk-frames {
        position: absolute;
        left: 24px;
        right: 24px;
        bottom: 22px;
        display: flex;
        flex-wrap: wrap;
        align-items: flex-end;
        justify-content: flex-start;
        gap: 6px;
        pointer-events: none;
      }
      .bt-desk-frame {
        background: linear-gradient(135deg, #E2BE6F, #8C6A2E);
        padding: 4px;
        border: 2px solid #4A3514;
        box-shadow: 2px 5px 10px rgba(0, 0, 0, 0.38);
        position: relative;
      }
      .bt-desk-frame img {
        display: block;
        width: 100%;
        height: 100%;
        object-fit: cover;
        border: 2px solid #F3EFE6;
      }
      @media (prefers-reduced-motion: reduce) {
        .bt-frame, .bt-frame.bt-growing, .bt-frame.bt-wedding-in, .bt-frame.bt-divorce-out {
          animation: none !important;
          transition: none !important;
        }
      }
    `;
    document.head.appendChild(style);
  }

  function create(element, options) {
    injectStyles();
    const opts = options || {};
    const basePath = opts.basePath || '';
    const pics = global.BadTripPictures || {
      spouses: [], kids: [], dogs: [], cats: [],
      worlds: { 1: [], 2: [], 3: [], 4: [] },
      her: { 1: [], 2: [], 3: [], 4: [] },
      sky: [], death: [], icons: {}
    };

    const reducedMotion = global.matchMedia
      ? global.matchMedia('(prefers-reduced-motion: reduce)')
      : { matches: false };

    // Pick this run's random world, her, death cubicle, and sky drifters!
    const picked = {
      worlds: {
        1: resolvePath(basePath, pickRandom(pics.worlds[1])),
        2: resolvePath(basePath, pickRandom(pics.worlds[2])),
        3: resolvePath(basePath, pickRandom(pics.worlds[3])),
        4: resolvePath(basePath, pickRandom(pics.worlds[4]))
      },
      her: {
        1: resolvePath(basePath, pickRandom(pics.her[1])),
        2: resolvePath(basePath, pickRandom(pics.her[2])),
        3: resolvePath(basePath, pickRandom(pics.her[3])),
        4: resolvePath(basePath, pickRandom(pics.her[4]))
      },
      death: resolvePath(basePath, pickRandom(pics.death)),
      sky: (pics.sky || []).slice().sort(function () { return Math.random() - 0.5; }).slice(0, 4).map(function (s) {
        return resolvePath(basePath, s);
      })
    };

    // Randomize per-run animation personality (breathing phase, melt strip seeds, sky drifters)
    const runSeed = Math.random() * 100;
    const stripCountBase = 24;
    const meltSeeds = [];
    for (let i = 0; i < 36; i++) {
      meltSeeds.push({
        phase: (Math.sin(i * 1.9 + runSeed) * 0.5 + 0.5) * Math.PI * 2,
        speed: 0.55 + ((i * 7 + Math.floor(runSeed)) % 11) * 0.09,
        amp: 0.45 + ((i * 13 + Math.floor(runSeed * 3)) % 9) * 0.11
      });
    }

    const skyDrifters = picked.sky.map(function (src, idx) {
      return {
        img: loadImg(src),
        x: (idx * 210 + Math.random() * 90) % (STAGE_W + 140) - 70,
        y: 64 + idx * 72 + Math.random() * 24,
        speed: (idx % 2 === 0 ? 1 : -1) * (12 + idx * 5),
        size: 64 + (idx % 3) * 24,
        depth: 0.55 + (idx % 3) * 0.22,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (idx % 2 === 0 ? 0.18 : -0.14)
      };
    });

    // Preload chosen world & her images
    const worldImgs = {};
    const herImgs = {};
    for (let s = 1; s <= 4; s++) {
      worldImgs[s] = loadImg(picked.worlds[s]);
      herImgs[s] = loadImg(picked.her[s]);
    }

    // Build DOM inside `element`
    element.innerHTML = '';
    const root = document.createElement('div');
    root.className = 'bt-scene-root';

    const canvas = document.createElement('canvas');
    canvas.className = 'bt-canvas';
    canvas.width = STAGE_W;
    canvas.height = VIEW_H;
    const ctx2d = canvas.getContext('2d', { alpha: false });

    const framesLayer = document.createElement('div');
    framesLayer.className = 'bt-frames-layer';

    const deathLayer = document.createElement('div');
    deathLayer.className = 'bt-death-layer';
    const deathImg = document.createElement('img');
    deathImg.className = 'bt-death-bg';
    deathImg.src = picked.death;
    deathImg.alt = '';
    const deskFrames = document.createElement('div');
    deskFrames.className = 'bt-desk-frames';
    deathLayer.append(deathImg, deskFrames);

    root.append(canvas, framesLayer, deathLayer);
    element.appendChild(root);

    // State
    let timeLeft = 10.0;
    let currentStage = 1;
    let prevStage = 1;
    let morphProgress = 1.0; // 0..1 during stage transition (Animation 3: strip wobble morph)
    let isDead = false;
    let isStatic = !!opts.staticMode;
    let animClock = 0;
    let lastFrameTs = 0;
    let fpsStrips = stripCountBase;
    let rafId = null;
    let gazeTarget = 0; // -1 left, 0 center, +1 right
    let gazeDecay = 0;

    // Family state & diff tracking for Grow-Up (Anim 6) and Wedding/Divorce (Anim 7)
    let familyState = { spouse: null, kids: [], dog: null, cat: null };
    const kidAgeHistory = new Map();
    let prevSpouseSrc = null;

    // Lookup helper to resolve kid picture by id & age
    function kidFile(kid) {
      if (kid.file) return resolvePath(basePath, kid.file);
      const rec = (pics.kids || []).find(function (k) { return k.id === kid.id; }) || (pics.kids || [])[0];
      if (!rec) return '';
      const age = kid.age || 'child';
      return resolvePath(basePath, rec[age] || rec.child);
    }

    function normalizeMedia(entry) {
      if (!entry) return null;
      if (typeof entry === 'string') return resolvePath(basePath, entry);
      if (entry.file) return resolvePath(basePath, entry.file);
      return null;
    }

    /* Compute non-overlapping salon-wall frame slots along left & right flanks
     * Guarantees ZERO coverage of:
     *   - Ten-eyed clock (center-top: x 190..530, y 12..340)
     *   - Central protagonist (center: x 205..515, y 350..880)
     *   - Bottom mouth buttons (y >= 880)
     * Scales gracefully to hold spouse + dog + cat + 10 kids cleanly!
     */
    function computeFrameSlots(count) {
      const slots = [];
      if (count <= 0) return slots;

      // Left column safe x: 10..198; Right column safe x: 522..710; Vertical safe y: 176..865
      // When count <= 6, generous 112px frames in 1 column per side.
      // When count 7..14+, compact overlapping 2-subcolumn staggered salon clusters (74px-90px)!
      const compact = count > 6;
      const size = count <= 4 ? 114 : count <= 6 ? 104 : count <= 10 ? 84 : 74;

      if (!compact) {
        const leftCoords = [
          { x: 16, y: 344, side: 'left', rot: -2 },
          { x: 22, y: 492, side: 'left', rot: 2 },
          { x: 18, y: 640, side: 'left', rot: -3 }
        ];
        const rightCoords = [
          { x: 720 - 16 - size, y: 344, side: 'right', rot: 2 },
          { x: 720 - 22 - size, y: 492, side: 'right', rot: -2 },
          { x: 720 - 18 - size, y: 640, side: 'right', rot: 3 }
        ];
        // Alternate left, right for clean balance
        for (let i = 0; i < count; i++) {
          const src = (i % 2 === 0) ? leftCoords[Math.floor(i / 2)] : rightCoords[Math.floor(i / 2)];
          if (src) slots.push({ x: src.x, y: src.y, size: size, side: src.side, rot: src.rot, compact: false });
        }
      } else {
        // Staggered salon wall along left flank (x: 8..194) and right flank (x: 526..712), y: 215..845
        const leftCount = Math.ceil(count / 2);
        const rightCount = count - leftCount;
        function fillFlank(n, isLeft) {
          const rows = Math.ceil(n / 2);
          const topStart = 248;
          const availH = 580;
          const rowStep = rows > 1 ? Math.min(size + 12, availH / rows) : 0;
          for (let i = 0; i < n; i++) {
            const r = Math.floor(i / 2);
            const c = i % 2;
            const x = isLeft
              ? (c === 0 ? 10 : 10 + size * 0.92)
              : (c === 0 ? 710 - size : 710 - size * 1.92);
            const y = topStart + r * rowStep + (c === 1 ? 18 : 0);
            const rot = ((i % 3) - 1) * 3.5;
            slots.push({
              x: Math.round(x),
              y: Math.round(Math.min(860 - size, y)),
              size: size,
              side: isLeft ? 'left' : 'right',
              rot: rot,
              compact: true
            });
          }
        }
        fillFlank(leftCount, true);
        fillFlank(rightCount, false);
      }
      return slots;
    }

    function renderFamilyDOM(animateTransitions) {
      const entries = [];
      const spouseSrc = normalizeMedia(familyState.spouse);
      const dogSrc = normalizeMedia(familyState.dog);
      const catSrc = normalizeMedia(familyState.cat);

      // Detect divorce animation (had spouse, now null)
      const divorcedSrc = (animateTransitions && prevSpouseSrc && !spouseSrc) ? prevSpouseSrc : null;
      const isNewWedding = animateTransitions && spouseSrc && !prevSpouseSrc;
      prevSpouseSrc = spouseSrc;

      if (spouseSrc) entries.push({ key: 'spouse', src: spouseSrc, kind: 'spouse', isNew: isNewWedding });
      (familyState.kids || []).forEach(function (k, idx) {
        const prevAge = kidAgeHistory.get(k.id);
        const grewUp = animateTransitions && prevAge === 'child' && (k.age === 'good' || k.age === 'bad');
        kidAgeHistory.set(k.id, k.age || 'child');
        entries.push({
          key: 'kid-' + (k.id || idx),
          id: k.id,
          src: kidFile(k),
          kind: 'kid',
          age: k.age || 'child',
          stillCosts: !!k.stillCosts,
          grewUp: grewUp
        });
      });
      if (dogSrc) entries.push({ key: 'dog', src: dogSrc, kind: 'dog' });
      if (catSrc) entries.push({ key: 'cat', src: catSrc, kind: 'cat' });

      const slots = computeFrameSlots(entries.length);
      framesLayer.innerHTML = '';

      const stillHandSrc = resolvePath(basePath, (pics.icons && pics.icons.stillCostsHand) || 'img/icons/still-costs-hand.svg');
      const crackSrc = resolvePath(basePath, (pics.icons && pics.icons.frameCrack) || 'img/icons/frame-crack.svg');

      entries.forEach(function (ent, i) {
        const sl = slots[i] || { x: 14, y: 360 + i * 50, size: 72, side: 'left', rot: 0, compact: true };
        const el = document.createElement('div');
        el.className = 'bt-frame' + (sl.compact ? ' bt-compact' : '');
        if (ent.grewUp && !reducedMotion.matches) el.classList.add('bt-growing');
        if (ent.isNew && !reducedMotion.matches) el.classList.add('bt-wedding-in');
        el.dataset.key = ent.key;
        el.dataset.side = sl.side;
        el.dataset.baseRot = String(sl.rot);
        el.dataset.phase = String((i * 1.37) % 6.28);
        el.style.left = sl.x + 'px';
        el.style.top = sl.y + 'px';
        el.style.width = sl.size + 'px';
        el.style.height = sl.size + 'px';
        el.style.zIndex = String(10 + i);

        const img = document.createElement('img');
        img.className = 'bt-frame-img';
        img.src = ent.src;
        img.alt = '';
        el.appendChild(img);

        if (ent.stillCosts && (ent.age === 'good' || ent.age === 'bad')) {
          const hand = document.createElement('img');
          hand.className = 'bt-still-costs';
          hand.src = stillHandSrc;
          hand.alt = '';
          el.appendChild(hand);
        }

        framesLayer.appendChild(el);
      });

      // Animation 7 (Divorce): spawn cracking spouse frame that calmly walks off into the desert!
      if (divorcedSrc && !reducedMotion.matches) {
        const ghost = document.createElement('div');
        ghost.className = 'bt-frame bt-divorce-out';
        ghost.style.left = '16px';
        ghost.style.top = '344px';
        ghost.style.width = '110px';
        ghost.style.height = '110px';
        ghost.style.zIndex = '40';
        const img = document.createElement('img');
        img.className = 'bt-frame-img';
        img.src = divorcedSrc;
        const crack = document.createElement('img');
        crack.className = 'bt-crack-ov';
        crack.src = crackSrc;
        ghost.append(img, crack);
        framesLayer.appendChild(ghost);
        setTimeout(function () { if (ghost.parentNode) ghost.remove(); }, 1250);
      }

      // Sync the dynamic desk frames on the death cubicle screen too!
      renderDeskFamilyFrames(entries);
    }

    /* Dynamic Family Photo on Death Screen: small gilded frames standing on the desk matching real family! */
    function renderDeskFamilyFrames(entries) {
      deskFrames.innerHTML = '';
      if (!entries || !entries.length) return;
      const count = entries.length;
      const sz = count <= 4 ? 76 : count <= 7 ? 62 : 48;
      entries.forEach(function (ent, i) {
        const f = document.createElement('div');
        f.className = 'bt-desk-frame';
        f.style.width = sz + 'px';
        f.style.height = sz + 'px';
        f.style.transform = 'rotate(' + (((i % 5) - 2) * 2.2).toFixed(1) + 'deg)';
        const img = document.createElement('img');
        img.src = ent.src;
        img.alt = '';
        f.appendChild(img);
        deskFrames.appendChild(f);
      });
    }

    /* --- 2D CANVAS SURREAL RENDERER (Animations 1, 2, 3, 8, 9, 10) --- */
    function drawWorldWithBreathingAndMelting(img, intensity, t) {
      if (!img || !img.complete || !img.naturalWidth) {
        ctx2d.fillStyle = '#6FB7C9';
        ctx2d.fillRect(0, 0, STAGE_W, VIEW_H);
        return;
      }

      const sw = img.naturalWidth;
      const sh = img.naturalHeight;
      // Cover crop for 720 x 936
      const srcH = Math.min(sh, Math.round(sw * (VIEW_H / STAGE_W)));
      const srcY0 = Math.round((sh - srcH) * 0.42);

      if (reducedMotion.matches || isStatic || intensity < 0.02) {
        ctx2d.drawImage(img, 0, srcY0, sw, srcH, 0, 0, STAGE_W, VIEW_H);
        return;
      }

      // Animation 1 (Breathing) + Animation 2 (Melting):
      // Draw vertical strips that breathe smoothly in scale AND slide/smear downward unevenly!
      const strips = fpsStrips;
      const dstW = STAGE_W / strips;
      const stripSrcW = sw / strips;

      for (let i = 0; i < strips; i++) {
        const ms = meltSeeds[i % meltSeeds.length];
        // Breathing: uneven horizontal swell like desert lungs
        const breath = Math.sin(t * 0.85 + i * 0.24) * (4 + intensity * 14);
        // Melting: downward slide stronger in lower cubicle/desk region & stronger as time runs out
        const meltSlide = Math.max(0, Math.sin(t * ms.speed + ms.phase) * 0.5 + 0.5) * intensity * ms.amp * 34;

        const sx = i * stripSrcW;
        const dx = i * dstW;

        // Upper sky half breathes gently
        const splitDstY = VIEW_H * 0.40;
        const splitSrcH = srcH * 0.40;
        ctx2d.drawImage(
          img,
          sx, srcY0, stripSrcW + 0.6, splitSrcH,
          dx, -10 + breath * 0.45, dstW + 1, splitDstY + 14 + breath * 0.3
        );

        // Lower desert/cubicle half melts & smears downward!
        const lowerSrcY = srcY0 + splitSrcH;
        const lowerSrcH = srcH - splitSrcH;
        ctx2d.drawImage(
          img,
          sx, lowerSrcY, stripSrcW + 0.6, lowerSrcH,
          dx, splitDstY + meltSlide * 0.45, dstW + 1, (VIEW_H - splitDstY) + meltSlide + 22
        );
      }
    }

    function drawHerWithMorphAndEchoes(intensity, t) {
      const curImg = herImgs[currentStage];
      const prvImg = herImgs[prevStage];
      if (!curImg || !curImg.complete || !curImg.naturalWidth) return;

      // Aligns pixel-exact with her_box (160, 460, 560, 1020) over srcY0=144 crop of 720x1280 world
      const boxX = 160, boxY = 316, boxW = 400, boxH = 560;

      // Animation 8 (Echoes): under 3 seconds, leave ghostly afterimage trails behind her!
      if (!reducedMotion.matches && !isStatic && timeLeft < 3 && timeLeft > 0) {
        const echoStrength = Math.min(1, (3 - timeLeft) / 2.2);
        const ratImg = herImgs[Math.min(4, currentStage + 1)] || curImg;
        for (let e = 2; e >= 1; e--) {
          const ox = Math.sin(t * 2.4 - e * 0.85) * (16 * e * echoStrength);
          const oy = Math.cos(t * 1.9 - e * 0.7) * (6 * e * echoStrength);
          ctx2d.save();
          ctx2d.globalAlpha = (0.28 / e) * echoStrength;
          ctx2d.drawImage(ratImg.complete ? ratImg : curImg, boxX + ox, boxY + oy, boxW, boxH);
          ctx2d.restore();
        }
      }

      // Animation 3 (Turning into a rat): during stage transition, wobble BOTH layers in horizontal strips!
      if (!reducedMotion.matches && !isStatic && morphProgress < 1 && prvImg && prvImg.complete) {
        const hStrips = 18;
        const sh = curImg.naturalHeight / hStrips;
        const dh = boxH / hStrips;
        const wobbleAmt = Math.sin(morphProgress * Math.PI) * 26;

        for (let r = 0; r < hStrips; r++) {
          const wx = Math.sin(t * 10 + r * 0.65) * wobbleAmt;
          ctx2d.save();
          ctx2d.globalAlpha = 1 - morphProgress;
          ctx2d.drawImage(prvImg, 0, r * sh, prvImg.naturalWidth, sh + 1, boxX - wx, boxY + r * dh, boxW, dh + 1);
          ctx2d.globalAlpha = morphProgress;
          ctx2d.drawImage(curImg, 0, r * sh, curImg.naturalWidth, sh + 1, boxX + wx, boxY + r * dh, boxW, dh + 1);
          ctx2d.restore();
        }
      } else {
        // Gentle breathing wobble on her figure in active stages
        const bob = (reducedMotion.matches || isStatic) ? 0 : Math.sin(t * (2.2 + intensity * 2.5)) * (2 + intensity * 4);
        ctx2d.drawImage(curImg, boxX, boxY + bob, boxW, boxH);
      }
    }

    function drawSkyDrifters(dt, intensity, t) {
      if (reducedMotion.matches) return;
      for (let i = 0; i < skyDrifters.length; i++) {
        const d = skyDrifters[i];
        if (!isStatic) {
          d.x += d.speed * dt * (1 + intensity * 0.9);
          d.rot += d.rotSpeed * dt;
          if (d.speed > 0 && d.x > STAGE_W + 90) d.x = -90;
          if (d.speed < 0 && d.x < -90) d.x = STAGE_W + 90;
        }
        if (!d.img || !d.img.complete || !d.img.naturalWidth) continue;
        // Skip center clock zone subtly by keeping opacity dreamy
        ctx2d.save();
        ctx2d.globalAlpha = 0.52 * d.depth + intensity * 0.2;
        const py = d.y + Math.sin(t * 0.9 + i * 2) * (10 * d.depth);
        ctx2d.translate(d.x, py);
        ctx2d.rotate(d.rot);
        ctx2d.drawImage(d.img, -d.size / 2, -d.size / 2, d.size, d.size);
        ctx2d.restore();
      }
    }

    /* Animation 9 (The endless picture): under 2 seconds, slowly zoom a copy of the world inside the clock's center */
    function drawEndlessClockPortal(t) {
      if (reducedMotion.matches || isStatic || timeLeft >= 2 || timeLeft <= 0) return;
      const img = worldImgs[currentStage];
      if (!img || !img.complete || !img.naturalWidth) return;
      const cx = 360, cy = 185, r = 84;
      const zoom = 1.0 + ((t * 0.28) % 1.0) * 0.95;
      ctx2d.save();
      ctx2d.beginPath();
      ctx2d.arc(cx, cy, r, 0, Math.PI * 2);
      ctx2d.clip();
      ctx2d.globalAlpha = Math.min(0.42, (2 - timeLeft) * 0.25);
      const dw = r * 2 * zoom;
      const dh = r * 2 * zoom * 1.25;
      ctx2d.drawImage(img, cx - dw / 2, cy - dh / 2, dw, dh);
      ctx2d.restore();
    }

    /* Animation 4 (Portraits come alive): gentle float, tilt, reach under 2s, and gaze toward pressed button */
    function updateLivingFrames(t, intensity) {
      if (reducedMotion.matches) return;
      const reaching = timeLeft <= 2.2 && timeLeft > 0;
      const children = framesLayer.children;
      for (let i = 0; i < children.length; i++) {
        const el = children[i];
        if (el.classList.contains('bt-growing') || el.classList.contains('bt-wedding-in') || el.classList.contains('bt-divorce-out')) {
          continue;
        }
        const phase = parseFloat(el.dataset.phase || '0');
        const baseRot = parseFloat(el.dataset.baseRot || '0');
        const isLeft = el.dataset.side === 'left';
        const floatY = isStatic ? 0 : Math.sin(t * 1.25 + phase) * (4 + intensity * 3);
        const tilt = isStatic ? baseRot : baseRot + Math.sin(t * 0.95 + phase) * (2.2 + intensity * 2.5);
        const reachX = reaching ? (isLeft ? 14 : -14) : 0;
        const reachRot = reaching ? (isLeft ? 7 : -7) : 0;
        const gazeTilt = gazeTarget * gazeDecay * 6;
        const gazeX = gazeTarget * gazeDecay * 5;
        el.style.transform =
          'translate(' + (reachX + gazeX).toFixed(1) + 'px, ' + floatY.toFixed(1) + 'px) ' +
          'rotate(' + (tilt + reachRot + gazeTilt).toFixed(2) + 'deg)' +
          (reaching ? ' scale(1.04)' : '');
      }
    }

    function renderFrame(ts) {
      if (isDead) {
        rafId = null;
        return;
      }
      if (!lastFrameTs) lastFrameTs = ts;
      const dt = Math.min(0.1, (ts - lastFrameTs) / 1000);
      lastFrameTs = ts;

      // Adaptive performance guard: drop strip resolution before dropping below 30 FPS
      if (dt > 0.036 && fpsStrips > 12) fpsStrips = Math.max(12, fpsStrips - 2);
      else if (dt < 0.020 && fpsStrips < stripCountBase) fpsStrips = Math.min(stripCountBase, fpsStrips + 1);

      if (!isStatic) {
        animClock += dt;
        if (morphProgress < 1) {
          morphProgress = Math.min(1, morphProgress + dt / 0.42);
        }
        if (gazeDecay > 0) {
          gazeDecay = Math.max(0, gazeDecay - dt * 2.2);
        }
      }

      // Intensity: almost still above 8s (0.08), smoothly wild below 2s (1.0)
      const intensity = Math.max(0, Math.min(1, (9.2 - timeLeft) / 7.4));

      drawWorldWithBreathingAndMelting(worldImgs[currentStage], intensity, animClock);
      drawSkyDrifters(dt, intensity, animClock);
      drawHerWithMorphAndEchoes(intensity, animClock);
      drawEndlessClockPortal(animClock);
      updateLivingFrames(animClock, intensity);

      if (!isStatic) {
        rafId = requestAnimationFrame(renderFrame);
      } else {
        rafId = null;
      }
    }

    function ensureLoop() {
      if (isDead) return;
      if (isStatic) {
        // Draw once now and once after images load
        renderFrame(performance.now());
        setTimeout(function () { if (!isDead) renderFrame(performance.now()); }, 120);
        return;
      }
      if (!rafId) {
        lastFrameTs = 0;
        rafId = requestAnimationFrame(renderFrame);
      }
    }

    // Repaint once images finish loading for static screens (#early, #late, etc.)
    Object.keys(worldImgs).forEach(function (k) {
      worldImgs[k].addEventListener('load', function () { if (isStatic && !isDead) renderFrame(performance.now()); });
    });
    Object.keys(herImgs).forEach(function (k) {
      herImgs[k].addEventListener('load', function () { if (isStatic && !isDead) renderFrame(performance.now()); });
    });

    /* --- PUBLIC CONTROLLER --- */
    const controller = {
      setStatic: function (flag) {
        isStatic = !!flag;
        if (isStatic && rafId) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
        ensureLoop();
      },

      setTimeLeft: function (seconds) {
        timeLeft = Math.max(0, Math.min(10, Number(seconds)));
        const nextStage = stageForTime(timeLeft);
        if (nextStage !== currentStage) {
          prevStage = currentStage;
          currentStage = nextStage;
          morphProgress = (isStatic || reducedMotion.matches) ? 1.0 : 0.0;
        }
        if (isStatic && !isDead) renderFrame(performance.now());
        else ensureLoop();
      },

      setFamily: function (fam) {
        familyState = {
          spouse: (fam && fam.spouse) || null,
          kids: (fam && Array.isArray(fam.kids)) ? fam.kids.slice() : [],
          dog: (fam && fam.dog) || null,
          cat: (fam && fam.cat) || null
        };
        renderFamilyDOM(!isStatic);
        if (isStatic) updateLivingFrames(0, Math.max(0, Math.min(1, (9.2 - timeLeft) / 7.4)));
      },

      swallow: function (side) {
        // Portrait eye/tilt glance toward the pressed mouth (Animation 4)
        gazeTarget = side === 0 ? -1 : 1;
        gazeDecay = 1.0;
        if (typeof opts.onSwallow === 'function') {
          opts.onSwallow(side);
        }
      },

      /* Animation 11 (Sobering up): instant 1-frame cut, NO fade */
      setDead: function (flag) {
        isDead = !!flag;
        if (isDead) {
          if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = null;
          }
          deathLayer.classList.add('bt-dead-on');
        } else {
          deathLayer.classList.remove('bt-dead-on');
          ensureLoop();
        }
      },

      getPickedAssets: function () { return picked; },

      destroy: function () {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
        element.innerHTML = '';
      }
    };

    ensureLoop();
    return controller;
  }

  global.BadTripScene = { create: create };
})(window);
