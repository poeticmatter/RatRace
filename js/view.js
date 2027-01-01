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
    shownDollars = 0;
    $('effects').replaceChildren();
    $('dead').hidden = true;
    $('who').hidden = true;
    showClock(FULL_CLOCK_MS);
    showDeadly([false, false]);
    mouths.forEach(mouth => mouth.shut());
  }

  // ---- The clock ----
  const EYE_FRAME_MS = 45;
  const eyeFrames = pictures.ui.eye.map(file => ART + file); // from open to shut
  const eyes = Array.from({ length: CLOCK_EYES }, (_, index) => {
    const image = Object.assign(new Image(), { alt: '', src: eyeFrames[0] });
    const angle = (index / CLOCK_EYES) * 2 * Math.PI - Math.PI / 2;
    image.style.left = `${50 + 43.5 * Math.cos(angle)}%`;
    image.style.top = `${50 + 43.5 * Math.sin(angle)}%`;
    $('eyes').append(image);
    return { image, frame: 0, target: 0, timer: 0 };
  });

  /** Moves an eye one painted frame towards open or shut, until it is there. */
  function blink(eye) {
    if (eye.frame === eye.target) { eye.timer = 0; return; }
    eye.frame += Math.sign(eye.target - eye.frame);
    eye.image.src = eyeFrames[eye.frame];
    eye.timer = setTimeout(() => blink(eye), EYE_FRAME_MS);
  }

  function drawEyes(openCount) {
    eyes.forEach((eye, index) => {
      eye.target = index < openCount ? 0 : eyeFrames.length - 1;
      if (!eye.timer) blink(eye);
    });
  }

  function showClock(timeLeftMs) {
    const seconds = Math.ceil(timeLeftMs / 100) / 10;
    $('clock').textContent = seconds === 10 ? '10' : seconds.toFixed(1); // "10.0" is too wide for the dial
    $('dial').classList.toggle('low', timeLeftMs < LOW_CLOCK_MS);
    drawEyes(Math.ceil(timeLeftMs / 1000));
    scene.setTimeLeft(timeLeftMs / 1000);
  }

  // ---- The totals ----
  const COUNTING_MS = 380;
  let shownDollars = 0, counting = 0;

  function showAmount(id, value, text) {
    $(id).textContent = text;
    $(id).classList.toggle('loss', value < 0);
  }

  /** The money she has counts up or down to its new amount. The other number is her expenses for every pick. */
  function showTotals({ dollars, standing }) {
    showAmount('standing', standing, signedMoney(standing));
    $('standing').parentElement.hidden = !standing;
    cancelAnimationFrame(counting);
    const from = shownDollars, startedAt = performance.now();
    (function count() {
      const share = Math.min(1, (performance.now() - startedAt) / COUNTING_MS);
      shownDollars = Math.round(from + (dollars - from) * share);
      showAmount('cash', shownDollars, money(shownDollars));
      if (share < 1) counting = requestAnimationFrame(count);
    })();
  }

  // ---- The mouths ----
  /** The picture on a button. A child is always offered as a baby. */
  const pictureOf = face => ART + (face.file ?? face.child);

  function whoRow(option, face) {
    if (!face) return '<div class="row who"></div>';
    if (face.isThing) return `<div class="row who"><img class="thing" src="${pictureOf(face)}" alt="investment"></div>`;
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

  let choices = []; // what is in the two mouths

  /** Opens the mouths on the first pair of a run. */
  function openOnPair(pair, faces) {
    choices = pair.map((option, side) => choice(option, faces[side]));
    mouths.forEach((mouth, side) => mouth.open(choices[side]));
  }

  /** Bites the choice on one side. That mouth opens on the next pair; the other shows it at once. */
  function bite(bittenSide, nextPair, nextFaces) {
    scene.swallow(bittenSide); // the portraits glance at the mouth
    choices = nextPair.map((option, side) => choice(option, nextFaces[side]));
    mouths.forEach((mouth, side) => {
      if (side === bittenSide) mouth.bite(choices[side]);
      else mouth.show(choices[side]);
    });
  }

  /** Marks the sides that would kill her right now. */
  function showDeadly(isDeadly) {
    ['a', 'b'].forEach((id, side) => $(id).classList.toggle('deadly', isDeadly[side]));
  }

  // ---- The family, and what she owned ----
  let owned = []; // what she invested in, for the end

  /**
   * Shows exactly these people: { spouse, kids, dog, cat }.
   * Each kid is { face, age: 'child' | 'good' | 'bad' }.
   */
  function showFamily({ spouse, kids, dog, cat }) {
    const family = {
      spouse: spouse?.file ?? null,
      // Numbered, because the scene follows each child by id and the same face can appear twice.
      kids: kids.map(({ face, age }, index) => ({ id: `child-${index}`, file: face[age], age })),
      dog: dog?.file ?? null,
      cat: cat?.file ?? null,
    };
    const description = JSON.stringify(family);
    if (description === shownFamily) return;
    shownFamily = description;
    scene.setFamily(family);
    showDeskPhotos(family);
  }

  /** Shows what she invested in, in the order it was bought. Copies of the same thing become one bigger thing. */
  function showInvestments(investments) {
    const things = new Map();
    for (const { file, size } of investments) things.set(file, { file, size, count: (things.get(file)?.count ?? 0) + 1 });
    scene.setInvestments([...things.values()]);
    owned = [...things.values()].map(({ file, size, count }) => ({ src: ART + file, size, growth: globalThis.BadTripInvestments.growthOf(count) }));
  }

  const framed = (file, { age, style = '' } = {}) =>
    `<span class="portrait${age === 'bad' ? ' grewupbadly' : ''}" style="${style}"><img src="${ART + file}" alt=""></span>`;

  /** The family at the end, swinging as if they hung on nails. */
  function showDeskPhotos({ spouse, kids, dog, cat }) {
    const photos = [spouse && { file: spouse }, ...kids, dog && { file: dog }, cat && { file: cat }].filter(Boolean);
    const size = photos.length <= 4 ? 92 : photos.length <= 7 ? 74 : 54;
    $('photos').innerHTML = photos.map(({ file, age }, index) =>
      framed(file, { age, style: `width:${size}px;height:${size}px;--tilt:${(index % 5 - 2) * 1.5}deg;animation-duration:${2.3 + index % 4 * .35}s;animation-delay:-${index * .9}s` })).join('');
  }

  // ---- The start screen, the guide to the pictures, and lessons ----
  function showStartScreen() {
    $('intro').classList.remove('guideonly', 'heironly');
    $('intro').hidden = false;
    $('help').hidden = true; // the guide is already showing
  }

  /** Before an heir's first pick: the note without the guide. `who` stays at the top for as long as they live. */
  function showHeirScreen(who) {
    $('intro').classList.remove('guideonly');
    $('intro').classList.add('heironly');
    $('intro').hidden = false;
    $('help').hidden = true;
    $('who').textContent = who;
    $('who').hidden = false;
  }

  function hideStartScreen() {
    $('intro').hidden = true;
    $('intro').classList.remove('heironly');
    $('intro').classList.add('guideonly');
  }

  /** The question mark, which is only there between runs: shows or hides the guide. */
  function toggleGuide() {
    $('intro').hidden = !$('intro').hidden;
  }

  /** What a lesson is about, looking the same as it does in play. */
  const LESSON_PICTURES = {
    deadly: () => `<img class="deadmouth" src="${icon('mouthLips')}" alt="">`,
    fullClock: () => `<div class="row time"><img src="${icon('timeGain')}" alt="">10s</div>`,
    expenses: ({ standing }) => `<div class="row income${standing < 0 ? ' loss' : ''}"><img src="${icon('tailLoopMoney')}" alt="">${signedMoney(standing)}</div>`,
    spouse: ({ option, face }) => whoRow(option, face),
    divorce: ({ option, face }) => whoRow(option, face),
    child: ({ option, face }) => whoRow(option, face),
    pet: ({ option, face }) => whoRow(option, face),
    grownChild: ({ face }) => `<div class="row who">${framed(face.good)}${framed(face.bad, { age: 'bad' })}</div>`,
    investment: ({ option, face }) => whoRow(option, face) + numberRow('income', option.income, signedMoney(option.income), 'income'),
  };

  const LESSON_PLACES = {
    choice: index => [$('a'), $('b')][index],
    child: index => $('scene').querySelector(`[data-who^="kid child-${index} "]`),
    expenses: () => $('standing').parentElement,
    clock: () => $('dial'),
  };

  const dust = globalThis.RatRaceDust.create($('dust'));

  /** Where an element is on the 720 × 1280 stage: its centre and its size. */
  function placeOnStage(element) {
    const stage = $('stage').getBoundingClientRect(), spot = element.getBoundingClientRect();
    const scale = stage.width / STAGE_WIDTH;
    return { x: (spot.left + spot.width / 2 - stage.left) / scale, y: (spot.top + spot.height / 2 - stage.top) / scale, width: spot.width / scale, height: spot.height / scale };
  }

  /** Leaves only this place in the light when the rest goes dark. */
  function pointLightAt(place) {
    for (const [name, value] of Object.entries(place)) $('pause').style.setProperty(`--spot-${name}`, `${value}px`);
  }

  let sidesShutForLesson = [];

  /**
   * Hangs up a sign with one rule. The mouths shut meanwhile, so that nobody can study the choices while
   * the clock stands still. Only the mouth that the sign is about stays open.
   */
  function showLesson({ id, text, subject }, details) {
    sidesShutForLesson = [0, 1].filter(side => subject.place !== 'choice' || subject.index !== side);
    sidesShutForLesson.forEach(side => mouths[side].close());
    $('lesson').textContent = text;
    $('lessonpicture').innerHTML = LESSON_PICTURES[id](details);
    const target = placeOnStage(LESSON_PLACES[subject.place](subject.index));
    pointLightAt(target);
    $('pause').hidden = false;
    // Offsets, because they ignore that the sign is still swinging into place. They need the sign to be visible.
    const sign = $('lessonsign');
    dust.drift({ x: sign.offsetLeft + sign.offsetWidth / 2, bottom: sign.offsetTop + sign.offsetHeight, width: sign.offsetWidth }, target);
  }

  /** Takes the sign down, and opens the mouths again on the same choices. */
  function hideLesson() {
    $('pause').hidden = true;
    dust.clear();
    sidesShutForLesson.forEach(side => mouths[side].open(choices[side]));
    sidesShutForLesson = [];
  }

  // ---- Death ----
  /** `canGoOn` is whether there is a will to read. */
  function showDeath({ name, obituary, life, summary, canGoOn }) {
    scene.setDead(true);
    $('help').hidden = false;
    $('cubicle').src = scene.getPickedAssets().death;
    $('name').textContent = name;
    $('obituary').textContent = obituary;
    $('life').textContent = life;
    showSummary(summary);
    showDecision(canGoOn);
    $('dead').hidden = false;
    globalThis.RatRaceInheritance.show($('inheritance'), owned);
  }

  const showSummary = text => { $('summary').textContent = text; };

  /** Shows the buttons for stopping or going on, or else the ones for after the run. */
  function showDecision(isOpen) {
    $('decision').hidden = !isOpen;
    $('afterwards').hidden = isOpen;
  }

  /** What the will shows of a child, and of the investments that child gets, as HTML. */
  const heirPortrait = (face, upbringing) => framed(face[upbringing], { age: upbringing });
  const thingPictures = things => things.map(({ file }) => `<img src="${ART + file}" alt="">`).join('');

  const effects = globalThis.RatRaceEffects.create({ layer: $('effects'), clock: $('dial'), money: $('totals'), icon });

  /** Shows a choice landing. `standing` is what the pick cost or brought besides what was on the button. */
  function landChoice(side, option, standing) {
    effects.play(side, option, standing < 0 ? signedMoney(standing) : '');
  }

  /** Loads the portraits early, so that a face never pops in late on a button. */
  function preloadPortraits() {
    const { spouses, kids, dogs, cats } = pictures;
    const files = [...pictures.ui.eye, ...Object.values(pictures.investments).flat(), ...spouses.map(({ file }) => file), ...kids.flatMap(({ child, good, bad }) => [child, good, bad]), ...dogs, ...cats];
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

  return { money, newScene, showClock, showTotals, openOnPair, showDeadly, landChoice, showFamily, showInvestments, showStartScreen, showHeirScreen, hideStartScreen, toggleGuide, showLesson, hideLesson, bite, showDeath, showSummary, showDecision, heirPortrait, thingPictures, showMuted };
})();
