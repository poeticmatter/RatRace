/* The screen, sound and input. The rules are in rules.js and the obituary text in obituary.js. */
{
const Rules = globalThis.RatRaceRules;
const Obituary = globalThis.RatRaceObituary;
const $ = id => document.getElementById(id);

const LOW_TIME_MS = 3000;
const LONGEST_WAIT_FOR_TICKET_MS = 1500;
const FIRST_RUN_NOTE = 'The clock starts on your first pick. Get as much money as you can before it hits zero.';
const ICON = { wife: '💍', kid: '👶', dog: '🐕' };
const DIVORCE_ICON = '💔';

const store = {
  get(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } },
  set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage can be blocked; nothing is lost but the memory */ } },
};
const leaderboard = globalThis.RatRaceLeaderboard.create({ fingerprint: Rules.rulesFingerprint(), store });

let settings = { ...Rules.DEFAULT_SETTINGS, ...store.get('rr-cfg', {}) };
let best = store.get('rr-best-seconds', 0);
let run = null;     // the rules' state of the current run
let session = null; // what the screen adds to it: { seed, ticket, startedAt, picks, isRunning }
let runCount = 0, isMuted = false, audio, lastBeat = 0;

// ---- Numbers on screen ----
const money = value => value < 0 ? '−' + money(-value)
  : '$' + ((value = Math.floor(value)) >= 1e6 ? (value / 1e6).toFixed(1) + 'M'
    : value >= 1e4 ? (value / 1e3).toFixed(1) + 'k' : value.toLocaleString('en-US'));
const signed = (value, text) => (value < 0 ? '−' : '+') + text;
const giftNow = gift => `↻ ${signed(gift, Math.abs(gift * Rules.giftFade(run)).toFixed(2))}s`;
const familyIcons = family => (family.wife ? ICON.wife : '') + ICON.kid.repeat(family.kid) + (family.dog ? ICON.dog : '');

function face(option) {
  const rows = [];
  if (option.member) rows.push(`<b class="w">${ICON[option.member]}</b><b class="t">${giftNow(option.gift)}</b>`);
  if (option.leaver) rows.push(`<b class="w">${DIVORCE_ICON}</b><b class="bad">${giftNow(option.gift)}</b>`);
  if (option.income) rows.push(`<b class="${option.income < 0 ? 'bad' : 'i'}">${signed(option.income, money(Math.abs(option.income)))}/s</b>`);
  if (option.money) rows.push(`<b class="${option.money < 0 ? 'bad' : 'm'}">${signed(option.money, money(Math.abs(option.money)))}</b>`);
  if (option.seconds) rows.push(`<b class="${option.seconds < 0 ? 'bad' : 't'}">${signed(option.seconds, Math.abs(option.seconds).toFixed(1))}s</b>`);
  return rows.join('');
}

function drawPair() {
  $('a').innerHTML = face(run.pair[0]);
  $('b').innerHTML = face(run.pair[1]);
}

function draw() {
  $('clock').textContent = (Math.ceil(run.timeLeftMs / 100) / 10).toFixed(1);
  $('cash').textContent = money(run.milliDollars / 1000);
  $('inc').textContent = [
    run.income ? (run.income > 0 ? '+' : '') + money(run.income) + '/s' : '',
    run.gift ? giftNow(run.gift) : '',
  ].filter(Boolean).join('   ');
  $('fam').textContent = familyIcons(run.family);
  $('fill').style.transform = `scaleY(${Math.min(1, run.timeLeftMs / (run.settings.cap * 1000))})`;
  $('game').classList.toggle('low', run.timeLeftMs < LOW_TIME_MS);
}

// ---- Sound ----
function tone(frequency, duration = .09, type = 'triangle', volume = .16) {
  if (isMuted || !audio) return;
  const oscillator = audio.createOscillator(), gain = audio.createGain(), now = audio.currentTime;
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, now);
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(.001, now + duration);
  oscillator.connect(gain).connect(audio.destination);
  oscillator.start(now);
  oscillator.stop(now + duration);
}

function wakeAudio() {
  // Browsers only allow sound after a tap, and some block it entirely; the game works without it.
  if (!audio) try { audio = new AudioContext(); } catch { return; }
  audio.resume?.();
}

function celebrate(option) {
  if (option.member) { tone(523, .12, 'sine'); setTimeout(() => tone(784, .25, 'sine'), 90); }
  else if (option.leaver) { tone(330, .15, 'sine'); setTimeout(() => tone(196, .35, 'sine'), 110); }
  else if (option.income) { tone(440, .1); setTimeout(() => tone(660, .16), 70); }
  else if (option.money) {
    tone(Math.min(1500, 500 + Math.max(-400, option.money / 2)));
    if (option.money > 150) setTimeout(() => tone(1200, .14), 60);
    const cash = $('cash');
    cash.classList.remove('pop');
    void cash.offsetWidth; // restarts the animation
    cash.classList.add('pop');
  } else tone(330, .12, 'sine');
}

// ---- A run ----
const hasTunedNumbers = () => Object.keys(Rules.DEFAULT_SETTINGS).some(id => settings[id] !== Rules.DEFAULT_SETTINGS[id]);
const lifeMsNow = () => Math.floor(performance.now() - session.startedAt);

function dealRun() {
  const ticket = hasTunedNumbers() ? null : leaderboard.takeTicket();
  const seed = ticket?.seed ?? crypto.getRandomValues(new Uint32Array(1))[0];
  run = Rules.createRun(seed, settings);
  session = { seed, ticket, startedAt: 0, picks: [], isRunning: false };
  drawPair();
  draw();
}

function fresh() {
  dealRun();
  runCount++;
  $('game').classList.remove('over', 'playing');
  $('runs').textContent = 'Run ' + runCount + (best ? ' · Best ' + money(best) : '');
  $('note').textContent = runCount === 1 ? FIRST_RUN_NOTE : 'The clock starts on your first pick.';
  showPlace('');
}

function begin() {
  session.isRunning = true;
  session.startedAt = performance.now();
  $('game').classList.add('playing');
  $('note').textContent = '';
  if (session.ticket) leaderboard.startRun(session.ticket);
}

function choose(side) {
  if (!run || run.isDead || $('board').open) return;
  wakeAudio();
  const isFirstPick = !session.isRunning;
  if (isFirstPick) begin();
  // Not measured for the first pick: begin() takes a few ms on a phone, and the server only accepts 0.
  const atMs = isFirstPick ? 0 : lifeMsNow();
  Rules.advanceTo(run, atMs);
  const chosen = Rules.pick(run, side);
  if (!chosen) return die(); // the clock ran out between two screen refreshes
  session.picks.push([atMs, side]);
  celebrate(chosen);
  if (run.isDead) return die();
  drawPair();
  draw();
}

function die() {
  session.isRunning = false;
  const estate = Rules.estate(run);
  const isRecord = estate > best;
  if (isRecord) store.set('rr-best-seconds', best = estate);
  draw();
  $('game').classList.remove('playing');
  $('game').classList.add('over');
  $('note').textContent = `${isRecord ? 'New best. ' : 'Best is ' + money(best) + '. '}${run.picks} picks in ${(run.lifeMs / 1000).toFixed(1)} seconds.`;
  const heading = document.createElement('strong');
  heading.textContent = `${Obituary.nameFor(session.seed)}, ${Rules.ageAtDeath(run.lifeMs)}`;
  $('obit').replaceChildren(heading, Obituary.obituaryFor(run.family, estate));
  tone(110, .5, 'sawtooth', .12);
  $('again').disabled = true; // so a last frantic tap doesn't skip the obituary
  setTimeout(() => $('again').disabled = false, 500);
  rankRun(session);
}

function frame() {
  if (session?.isRunning) {
    Rules.advanceTo(run, lifeMsNow());
    if (run.isDead) die();
    else {
      const now = performance.now();
      if (run.timeLeftMs < LOW_TIME_MS && now - lastBeat > (run.timeLeftMs < 1500 ? 220 : 420)) {
        lastBeat = now;
        tone(80, .08, 'sine', .3);
      }
      draw();
    }
  }
  requestAnimationFrame(frame);
}

// ---- Leaderboard ----
const PROBLEM_TEXT = {
  'offline': "Can't reach the leaderboard.",
  'different-rules': 'The leaderboard is being updated.',
  'not-counted': "This run couldn't be checked, so it isn't ranked.",
  'too-many-runs': 'Too many runs from your network. Try again in an hour.',
  'bad-initials': 'Use three letters, A to Z.',
  'blocked-initials': 'Please pick other initials.',
};
const problemText = error => PROBLEM_TEXT[error.code] ?? 'The leaderboard has a problem. Try again later.';

function showPlace(text, { canSign = false } = {}) {
  $('place').textContent = text;
  $('sign').hidden = !canSign;
}

async function rankRun(finished) {
  const showIfCurrent = (...message) => { if (session === finished) showPlace(...message); };
  if (!finished.ticket) return showIfCurrent('This run is not ranked.');
  showIfCurrent('Finding your place…');
  try {
    const { place } = await leaderboard.finishRun(finished.ticket, finished.picks);
    finished.place = place;
    if (leaderboard.hasSigned()) showIfCurrent(`#${place} on the leaderboard`);
    else showIfCurrent(`This run is #${place}. Sign it:`, { canSign: true });
  } catch (error) {
    showIfCurrent(problemText(error));
  }
}

async function signRuns(event) {
  event.preventDefault();
  const signing = session;
  const button = $('sign').querySelector('button');
  button.disabled = true;
  try {
    await leaderboard.sign($('initials').value.trim().toUpperCase());
    if (session === signing) showPlace(`#${signing.place} on the leaderboard`);
  } catch (error) {
    if (session === signing) showPlace(problemText(error), { canSign: true });
  } finally {
    button.disabled = false;
  }
}

function boardRow(entry) {
  const row = document.createElement('li');
  row.classList.toggle('you', entry.isYou);
  const cell = (className, text) => {
    const span = document.createElement('span');
    span.className = className;
    span.textContent = text;
    return span;
  };
  const family = { wife: entry.wives, kid: entry.kids, dog: entry.dogs };
  row.append(
    cell('rank', entry.place),
    cell('who', `${entry.initials} · ${Obituary.nameFor(entry.seed)}, ${Rules.ageAtDeath(entry.lifeMs)} ${familyIcons(family)}`),
    cell('left', money(entry.score)),
  );
  return row;
}

async function openBoard() {
  if (session?.isRunning) return;
  $('entries').replaceChildren();
  $('boardnote').textContent = 'Loading…';
  $('board').showModal();
  try {
    const entries = await leaderboard.loadBoard();
    $('entries').replaceChildren(...entries.map(boardRow));
    $('boardnote').textContent = entries.length ? '' : 'Nobody has died yet.';
  } catch (error) {
    $('boardnote').textContent = problemText(error);
  }
}

// ---- Input ----
['a', 'b'].forEach((id, side) => {
  $(id).addEventListener('pointerdown', event => { if (event.button === 0) choose(side); });
  $(id).addEventListener('click', event => { if (event.detail === 0) choose(side); }); // keyboard and assistive tech
});
$('again').onclick = fresh;
$('mute').onclick = () => {
  isMuted = !isMuted;
  $('mute').textContent = isMuted ? 'Sound off' : 'Sound on';
  $('mute').setAttribute('aria-pressed', isMuted);
};
$('openboard').onclick = openBoard;
$('closeboard').onclick = () => $('board').close();
$('sign').onsubmit = signRuns;
addEventListener('keydown', event => {
  if (event.repeat || event.target.matches('input') || $('board').open) return;
  const key = event.key.toLowerCase();
  if (key === 'arrowleft' || key === 'a') { event.preventDefault(); choose(0); }
  else if (key === 'arrowright' || key === 'd') { event.preventDefault(); choose(1); }
  else if ((key === ' ' || key === 'enter') && !event.target.matches('button') && run?.isDead && !$('again').disabled) {
    event.preventDefault();
    fresh();
  }
});

// ---- Tuning panel ----
function saveSetting(id, value) {
  settings = { ...settings, [id]: value };
  store.set('rr-cfg', settings);
}

function buildKnobs() {
  $('knobs').innerHTML = Rules.KNOBS.map(({ id, label, min, max, step, format }) =>
    `<label>${label}<output id="o-${id}">${format(settings[id])}</output><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${settings[id]}"></label>`).join('');
  for (const { id, format } of Rules.KNOBS) {
    $(id).oninput = event => {
      saveSetting(id, +event.target.value);
      $('o-' + id).textContent = format(settings[id]);
    };
  }
  $('fatal').checked = settings.fatal;
}
$('fatal').onchange = event => saveSetting('fatal', event.target.checked);
$('reset').onclick = () => {
  settings = { ...Rules.DEFAULT_SETTINGS };
  store.set('rr-cfg', settings);
  buildKnobs();
};

/** Deals the untouched first run again if its ticket came too late, so that it can still be ranked. */
function adoptLateTicket() {
  const isUntouched = run && !session.isRunning && !run.isDead;
  if (isUntouched && !session.ticket) dealRun();
}

// The seed decides the first pair, so wait briefly for a ticket before dealing it.
const wait = duration => new Promise(resolve => setTimeout(resolve, duration));
buildKnobs();
requestAnimationFrame(frame);
const firstTickets = leaderboard.fetchTickets();
Promise.race([firstTickets, wait(LONGEST_WAIT_FOR_TICKET_MS)]).then(fresh);
firstTickets.then(adoptLateTicket);
}
