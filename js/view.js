/* The Bad Trip screen. Shows what it is told and knows nothing about the rules. */
globalThis.RatRaceView = (() => {
  'use strict';

  const ART = 'art/bad-trip/';
  const STAGE_WIDTH = 720;
  const STAGE_HEIGHT = 1280;
  const CLOCK_EYES = 10;
  const FULL_CLOCK_MS = 10_000;
  const LOW_CLOCK_MS = 3000;
  const $ = id => document.getElementById(id);
  const pictures = globalThis.BadTripPictures;
  const icon = name => ART + pictures.icons[name];

  // ---- Numbers ----
  const money = value => value < 0 ? '−' + money(-value)
    : value >= 1e6 ? '$' + (value / 1e6).toFixed(1) + 'M'
      : value >= 1e4 ? '$' + (value / 1e3).toFixed(1) + 'k' : '$' + value.toLocaleString('en-US');
  const signed = (value, text) => (value < 0 ? '−' : '+') + text;
  const signedMoney = value => signed(value, money(Math.abs(value)));
  const signedSeconds = (value, digits) => signed(value, Math.abs(value).toFixed(digits)) + 's';

  // ---- The stage, drawn at 720 × 1280 and scaled to fit ----
  function fitStage() {
    // A phone's keyboard shrinks the window; the stage must not shrink with it.
    if (document.activeElement?.matches('#initials')) return;
    const scale = Math.min(innerWidth / STAGE_WIDTH, innerHeight / STAGE_HEIGHT);
    $('stage').style.transform = `translate(-50%, -50%) scale(${scale})`;
  }

  // ---- The painted scene ----
  let scene = null;
  let shownFamily = '';

  /** Starts a new trip with its own random pictures, a full clock, and the mouths shut until the first pair. */
  function newScene() {
    scene?.destroy();
    scene = globalThis.BadTripScene.create($('scene'), { basePath: ART });
    shownFamily = '';
    $('dead').hidden = true;
    showClock(FULL_CLOCK_MS);
    mouths.forEach(mouth => mouth.shut());
  }

  // ---- The clock ----
  const OPEN_EYE = `
    <path d="M-22 0C-12-14 12-14 22 0C12 14-12 14-22 0Z" fill="#fffdf8" stroke="#2b1238" stroke-width="2.8" stroke-linejoin="round"/>
    <circle r="10.2" fill="#58e1f5" stroke="#164e5e" stroke-width="1.8"/><circle r="4.6" fill="#2b1238"/><circle cx="-3.4" cy="-3.4" r="2.3" fill="#fff"/>
    <path d="M-16-6L-20-12M-7-11L-9-17M7-11L9-17M16-6L20-12" stroke="#2b1238" stroke-width="1.8" stroke-linecap="round"/>`;
  const CLOSED_EYE = `
    <path d="M-21 0C-10 9 10 9 21 0" fill="none" stroke="#2b1238" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M-13 5L-17 12M-5 7L-6 14M5 7L6 14M13 5L17 12" stroke="#2b1238" stroke-width="1.8" stroke-linecap="round"/>`;
  let openEyes = null;

  function drawEyes(count) {
    if (count === openEyes) return;
    openEyes = count;
    $('eyes').innerHTML = Array.from({ length: CLOCK_EYES }, (_, index) => {
      const angle = (index / CLOCK_EYES) * 2 * Math.PI - Math.PI / 2;
      const x = (163 + 120 * Math.cos(angle)).toFixed(1), y = (163 + 120 * Math.sin(angle)).toFixed(1);
      return `<g transform="translate(${x} ${y})">${index < count ? OPEN_EYE : CLOSED_EYE}</g>`;
    }).join('');
  }

  function showClock(timeLeftMs) {
    const seconds = Math.ceil(timeLeftMs / 100) / 10;
    $('clock').textContent = seconds === 10 ? '10' : seconds.toFixed(1); // "10.0" is too wide for the dial
    $('dial').classList.toggle('low', timeLeftMs < LOW_CLOCK_MS);
    drawEyes(Math.ceil(timeLeftMs / 1000));
    scene.setTimeLeft(timeLeftMs / 1000);
  }

  // ---- The totals ----
  /** The money she has, and what every pick adds or takes whichever side it is: her expenses. */
  function showTotals({ dollars, standing }) {
    for (const [id, value, text] of [['cash', dollars, money(dollars)], ['standing', standing, signedMoney(standing)]]) {
      $(id).textContent = text;
      $(id).classList.toggle('loss', value < 0);
    }
  }

  // ---- The mouths ----
  /** The picture on a button. A child is always offered as a baby. */
  const pictureOf = face => ART + (face.file ?? face.child);

  function whoRow(option, face) {
    if (!face) return '<div class="row who"></div>';
    const mark = option.leaver ? `<img class="crack" src="${icon('frameCrack')}" alt="">`
      : option.member === 'spouse' ? `<img class="ring" src="${icon('weddingRing')}" alt="">` : '';
    return `<div class="row who${option.stake < 0 ? ' loss' : ''}">
      <span class="portrait${option.leaver ? ' leaving' : ''}"><img src="${pictureOf(face)}" alt="${option.leaver ? 'divorce' : option.member}">${mark}</span>
      <img src="${icon(option.stake < 0 ? 'familyLoopCost' : 'familyLoopGain')}" alt="">${signed(option.stake, Math.round(Math.abs(option.stake) * 100))}%</div>`;
  }

  function numberRow(kind, value, text, iconName) {
    if (!value) return `<div class="row ${kind}"></div>`;
    return `<div class="row ${kind}${value < 0 ? ' loss' : ''}"><img src="${icon(iconName + (value < 0 ? 'Cost' : 'Gain'))}" alt="">${text}</div>`;
  }

  /**
   * Light around the throat that shows whether a choice gives or costs time, and roughly how much.
   * It is seen from the corner of the eye, which leaves the time to read the other numbers.
   */
  function timeGlow(seconds) {
    const SECONDS_FOR_FULL_GLOW = 3;
    const strength = 0.45 + 0.55 * Math.min(1, Math.abs(seconds) / SECONDS_FOR_FULL_GLOW);
    return `<div class="glow ${seconds < 0 ? 'loss' : 'gain'}" style="opacity:${strength.toFixed(2)}"></div>`;
  }

  /** Every mouth has the same four rows, so each kind of number is always in the same place. */
  function choice(option, face) {
    return timeGlow(option.seconds)
      + whoRow(option, face)
      + numberRow('time', option.seconds, signedSeconds(option.seconds, 1), 'time')
      + numberRow('money', option.money, signedMoney(option.money), 'coin')
      + numberRow('income', option.income, signedMoney(option.income), 'income');
  }

  const mouths = ['a', 'b'].map(id => globalThis.RatRaceMouth.create($(id), {
    frames: pictures.mouth?.bite.map(file => ART + file),
  }));

  /** Opens the mouths on the first pair of a run. */
  function openOnPair(pair, faces) {
    mouths.forEach((mouth, side) => mouth.open(choice(pair[side], faces[side])));
  }

  /** Bites the choice on one side. That mouth opens on the next pair; the other shows it at once. */
  function bite(bittenSide, nextPair, nextFaces) {
    scene.swallow(bittenSide); // the portraits glance at the mouth
    mouths.forEach((mouth, side) => {
      const next = choice(nextPair[side], nextFaces[side]);
      if (side === bittenSide) mouth.bite(next);
      else mouth.show(next);
    });
  }

  /** Marks the sides that would end the run but still pay: the chance to die rich. */
  function showLastPicks(isLastPick) {
    ['a', 'b'].forEach((id, side) => $(id).classList.toggle('lastpick', isLastPick[side]));
  }

  // ---- The family ----
  /**
   * Shows exactly these people: { spouse, kids, dog, cat }.
   * Each kid is { face, age: 'child' | 'good' | 'bad', stillCosts }.
   */
  function showFamily({ spouse, kids, dog, cat }) {
    const family = {
      spouse: spouse?.file ?? null,
      // Numbered, because the scene follows each child by id and the same face can appear twice.
      kids: kids.map(({ face, age, stillCosts }, index) => ({ id: `child-${index}`, file: face[age], age, stillCosts })),
      dog: dog?.file ?? null,
      cat: cat?.file ?? null,
    };
    const description = JSON.stringify(family);
    if (description === shownFamily) return;
    shownFamily = description;
    scene.setFamily(family);
    showDeskPhotos(family);
  }

  function showDeskPhotos({ spouse, kids, dog, cat }) {
    const photos = [spouse && { file: spouse }, ...kids, dog && { file: dog }, cat && { file: cat }].filter(Boolean);
    const size = photos.length <= 4 ? 92 : photos.length <= 7 ? 74 : 54;
    $('photos').innerHTML = photos.map(({ file, stillCosts }, index) => {
      const hand = stillCosts ? `<img class="hand" src="${icon('stillCostsHand')}" alt="">` : '';
      const tilt = (index % 5 - 2) * 2.4;
      return `<span class="portrait" style="width:${size}px;height:${size}px;rotate:${tilt}deg"><img src="${ART + file}" alt="">${hand}</span>`;
    }).join('');
  }

  // ---- Death ----
  function showDeath({ name, obituary, summary }) {
    scene.setDead(true);
    $('cubicle').src = scene.getPickedAssets().death;
    $('name').textContent = name;
    $('obituary').textContent = obituary;
    $('summary').textContent = summary;
    $('dead').hidden = false;
  }

  /** Loads the portraits early, so that a face never pops in late on a button. */
  function preloadPortraits() {
    const { spouses, kids, dogs, cats } = pictures;
    const files = [...spouses.map(({ file }) => file), ...kids.flatMap(({ child, good, bad }) => [child, good, bad]), ...dogs, ...cats];
    for (const file of files) new Image().src = ART + file;
  }

  const showMuted = isMuted => { $('mute').firstElementChild.src = icon(isMuted ? 'soundOff' : 'soundOn'); };

  /** Icons named in the page itself, so that every picture's file name is only in pictures.js. */
  function loadPageIcons() {
    for (const image of document.querySelectorAll('img[data-icon]')) image.src = icon(image.dataset.icon);
  }

  addEventListener('resize', fitStage);
  $('initials').addEventListener('blur', fitStage);
  fitStage();
  loadPageIcons();
  preloadPortraits();

  return { money, newScene, showClock, showTotals, openOnPair, showLastPicks, showFamily, bite, showDeath, showMuted };
})();
