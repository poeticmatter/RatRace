/*
 * The flow of the game: dealing, picking, dying, starting again.
 * The rules are in rules.js, the screen in view.js and the faces in cast.js.
 */
{
const Rules = globalThis.RatRaceRules;
const Obituary = globalThis.RatRaceObituary;
const Names = globalThis.RatRaceNames;
const Will = globalThis.RatRaceWill;
const View = globalThis.RatRaceView;
const Music = globalThis.BadTripMusic;
const Watch = globalThis.RatRaceWatch;
const { boardOf } = globalThis.RatRaceLeaderboard;
const { ordinal } = globalThis.RatRaceBoard;
const $ = id => document.getElementById(id);

const LONGEST_WAIT_FOR_TICKET_MS = 5000; // a sleeping server needs about two seconds
const LAST_TAP_LOCK_MS = 500; // so a last frantic tap doesn't skip the obituary, and a double tap doesn't start an heir's clock
const OPENING_MS = 300;   // a double tap must not pick something that nobody has seen yet
const START_NOTE = 'Tap a mouth to start.';
const LINE_STEP = 101; // so that every generation gets another line about how they lived
const BESTS_KEY = 'rr-best-by-generation';

const store = {
  get(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } },
  set(key, value) {
    if (Watch.isOn) return; // a run that plays itself must not become the player's best
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage can be blocked; nothing is lost but the memory */ }
  },
};
const tuning = globalThis.RatRaceTuning.create({ knobs: Rules.KNOBS, defaults: Rules.DEFAULT_SETTINGS, store });
const leaderboard = globalThis.RatRaceLeaderboard.create({ fingerprint: Rules.rulesFingerprint(), store });
const board = globalThis.RatRaceBoard.create({ leaderboard, describeEntry, money: View.money });
const lessons = globalThis.RatRaceLessons.create({ store, show: hangLesson });

let bests = store.get(BESTS_KEY, {}); // the best estate for each leaderboard, by its number
let run = null;     // the rules' state of the current life, or null before the first one
let session = null; // what the game adds to it: { seed, ticket, cast } for the whole run, and for this life what newLife returns
let isMuted = false;

function describeEntry({ seed, firstName, generation, lifeMs, spouses, kids, dogs }) {
  const isBoardShared = boardOf(generation + 1) === boardOf(generation);
  const family = [spouses && 'married', kids && `${kids} ${kids === 1 ? 'kid' : 'kids'}`, dogs && 'dog', isBoardShared && `${ordinal(generation)} generation`].filter(Boolean);
  return [`${Names.fullName(seed, firstName)}, ${Rules.ageAtDeath(lifeMs)}`, ...family].join(' · ');
}

// ---- Drawing ----
/** Shows the current pair. After a pick, the mouth on `bittenSide` bites before it shows its half. */
function drawPair(bittenSide = null) {
  session.faces = run.pair.map(option => session.cast.faceFor(option));
  if (bittenSide === null) View.openOnPair(run.pair, session.faces);
  else View.bite(bittenSide, run.pair, session.faces);
}

function drawStanding() {
  const { present } = session.cast;
  View.showTotals({ dollars: run.dollars, standing: run.standing });
  View.showInvestments(present.investments);
  View.showFamily({
    ...present,
    kids: run.children.map(({ outcome }, index) => ({ face: present.kids[index], age: outcome ?? 'child' })),
  });
}

/** Whether a choice would kill her right now. It still pays its money. */
const isDeadly = ({ seconds }) => run.timeLeftMs + seconds * 1000 <= 0;

/** Whether a choice would bring more time than the clock can hold. */
const wouldLoseTime = ({ seconds }) => run.timeLeftMs + seconds * 1000 > run.settings.cap * 1000;

let heardTenths = null; // the time left that the music last heard about, in tenths of a second

function drawClock() {
  View.showClock(run.timeLeftMs);
  const deadly = run.pair.map(isDeadly);
  View.showDeadly(deadly);
  const situation = { picks: run.picks, pair: run.pair, isDeadly: deadly, isTimeLost: session.isTimeLost, children: run.children };
  if (session.isRunning && !Watch.isOn && lessons.notice(situation)) session.pausedAt = performance.now();
  const tenths = Math.ceil(run.timeLeftMs / 100);
  if (tenths === heardTenths) return;
  heardTenths = tenths;
  Music.setTimeLeft(tenths / 10);
}

/** Shows a lesson with the very thing it is about, or takes it down for null. */
function hangLesson(lesson) {
  if (!lesson) return View.hideLesson();
  const { place, index } = lesson.subject;
  const details = {
    choice: () => ({ option: run.pair[index], face: session.faces[index] }),
    child: () => ({ face: session.cast.present.kids[index] }),
    expenses: () => ({ standing: run.standing }),
    clock: () => ({}),
  }[place]();
  View.showLesson(lesson, details);
}

// ---- A life ----
const lifeMsNow = () => Math.floor((session.pausedAt ?? performance.now()) - session.startedAt);

/** Takes the lesson away and lets the clock run on from where it stopped. */
function passLesson() {
  if (!lessons.dismiss()) return;
  session.startedAt += performance.now() - session.pausedAt;
  session.pausedAt = null;
}

/** The parts of the session that are new in every life. `child` is which child of the last one this is, or null. */
function newLife({ child = null, firstName = null, isSon = false } = {}) {
  const picks = [];
  return {
    lives: [...(session?.lives ?? []), { child, picks }], picks, firstName, isSon,
    startedAt: 0, isRunning: false, waitingSince: null, isOver: false, faces: [],
    life: globalThis.RatRaceLife.create(), isTimeLost: false, pausedAt: null,
  };
}

/** Shows the first pair and starts the clock. From here on, what the player sees only changes when they pick. */
function beginLife() {
  session.waitingSince = null;
  drawPair();
  drawStanding();
  drawClock();
  session.isRunning = true;
  session.startedAt = performance.now();
  View.hideStartScreen();
  Music.setDead(false); // must come before start(), or the music plays all the notes it missed while she was dead
  Music.start();
  if (session.ticket) leaderboard.startLife(session.ticket, session.lives.length - 1);
}

/** A new scene with a full clock, a note, and the mouths shut. The first tap on one starts the run. */
function setUpRun() {
  run = session = null;
  board.clear();
  Will.hide();
  View.newScene();
  View.showTotals({ dollars: 0, standing: 0 });
  $('note').textContent = START_NOTE + (bests[1] ? ` Your best first generation is ${View.money(bests[1])}.` : '');
  View.showStartScreen();
}

let isStarting = false;

/** Opens the mouths and starts the clock, as soon as the server's ticket is here or not coming. */
async function startRun() {
  if (isStarting) return;
  isStarting = true;
  Music.unlock(); // while this still counts as the player's tap
  await firstTickets;
  isStarting = false;
  const ticket = tuning.isChanged() || Watch.isOn ? null : leaderboard.takeTicket();
  const seed = ticket?.seed ?? crypto.getRandomValues(new Uint32Array(1))[0];
  run = Rules.createRun(seed, tuning.current());
  session = { seed, ticket, cast: globalThis.RatRaceCast.create(globalThis.BadTripPictures), ...newLife() };
  beginLife();
}

/** What a pick sounds like: always its time, then its money and whatever happened in the family. */
function playSounds(chosen, diesRich, grownUps) {
  const event = diesRich ? 'dieRich' : chosen.leaver ? 'divorce' : chosen.member
    ?? (grownUps.includes('good') ? 'grewUpWell' : grownUps.includes('bad') ? 'grewUpBadly' : null);
  Music.playChoice({ seconds: chosen.seconds, money: chosen.money, event });
}

function choose(side) {
  if (board.isOpen()) return;
  if (!run) return startRun();
  if (session.waitingSince !== null) {
    if (performance.now() - session.waitingSince >= LAST_TAP_LOCK_MS) beginLife();
    return;
  }
  if (session.pausedAt !== null) return; // only a tap on the sign goes on, so that nobody passes it by accident
  const atMs = lifeMsNow();
  if (run.isDead || (!session.picks.length && atMs < OPENING_MS)) return;
  Rules.advanceTo(run, atMs);
  if (run.isDead) return die(); // the clock ran out between two screen refreshes
  session.life.note(run, side);
  const standing = run.standing, diesRich = isDeadly(run.pair[side]) && run.pair[side].money + run.standing > 0;
  session.isTimeLost = wouldLoseTime(run.pair[side]);
  const wasChild = run.children.map(({ outcome }) => outcome === null);
  const chosen = Rules.pick(run, side);
  session.picks.push([atMs, side]);
  playSounds(chosen, diesRich, run.children.filter((_, index) => wasChild[index]).map(({ outcome }) => outcome));
  if (run.isDead) return die();
  session.cast.apply(chosen, session.faces[side]);
  drawPair(side);
  View.landChoice(side, chosen, standing);
  drawStanding();
  drawClock();
}

const bestText = boardNumber => bests[boardNumber] ? `Best for this generation is ${View.money(bests[boardNumber])}.` : '';
const picksText = () => `${run.picks} ${run.picks === 1 ? 'pick' : 'picks'} in ${(run.lifeMs / 1000).toFixed(1)} seconds.`;

function lockForLastTap(...ids) {
  for (const id of ids) $(id).disabled = true;
  setTimeout(() => { for (const id of ids) $(id).disabled = false; }, LAST_TAP_LOCK_MS);
}

function die() {
  const { seed, ticket, lives, firstName, isSon, cast, life } = session;
  session.isRunning = false;
  const canGoOn = Rules.readWill(run).length > 0;
  drawStanding();
  lessons.reset();
  Music.setDead(true);
  if (ticket) leaderboard.endLife(ticket, lives.length - 1);
  View.showDeath({
    name: `${Names.fullName(seed, firstName)}, ${Rules.ageAtDeath(run.lifeMs)}`,
    obituary: Obituary.obituaryFor(run.family, cast.present.spouse?.word, Rules.estate(run), { isSon }),
    life: Obituary.lifeLine(life.summary(run), seed + run.generation * LINE_STEP, { isSon }),
    summary: `${bestText(boardOf(run.generation))} ${picksText()}`,
    canGoOn,
  });
  lockForLastTap('again', 'stop', 'readwill');
  if (!canGoOn) finishRun();
}

// ---- The end of the run, or the next generation ----
/** The last estate becomes the score. */
function finishRun() {
  if (session.isOver) return;
  session.isOver = true;
  const boardNumber = boardOf(run.generation), estate = Rules.estate(run);
  const isRecord = estate > (bests[boardNumber] ?? 0);
  if (isRecord) store.set(BESTS_KEY, bests = { ...bests, [boardNumber]: estate });
  Will.hide();
  View.showDecision(false);
  View.showSummary(`${isRecord ? 'New best for this generation.' : bestText(boardNumber)} ${picksText()}`);
  lockForLastTap('again');
  board.rank(session);
}

/** A child as the player gets to know them: what the rules leave them, with a face, a name and pictures of the investments. */
function introduceHeir(inheritance, child) {
  const { kids, investments } = session.cast.present;
  const { isSon } = kids[child];
  return {
    ...inheritance, isSon,
    face: kids[child],
    firstName: Names.firstNameFor({ seed: session.seed, generation: run.generation + 1, child, isSon }),
    things: inheritance.assets.map(index => investments[index]),
    income: inheritance.assets.reduce((total, index) => total + run.assets[index], 0),
  };
}

function showWill() {
  const heirs = Rules.readWill(run).map(introduceHeir);
  const next = run.generation + 1, best = bests[boardOf(next)];
  Will.show({
    parentName: Names.fullName(session.seed, session.firstName),
    target: `Stop now to keep ${View.money(run.dollars)}.${best ? ` Your best ${ordinal(next)} generation is ${View.money(best)}.` : ''}`,
    money: View.money,
    heirs: heirs.map(heir => ({
      ...heir,
      firstName: Names.FIRST_NAMES[heir.firstName],
      portrait: View.heirPortrait(heir.face, heir.upbringing),
      things: View.thingPictures(heir.things),
    })),
    onChoose: child => continueAs(child, heirs[child]),
  });
}

/** Sets the scene for an heir. As in the first life, a tap on a mouth starts the clock. */
function continueAs(child, { firstName, isSon, trait, things }) {
  run = Rules.inherit(run, child);
  session = { ...session, ...newLife({ child, firstName, isSon }), waitingSince: performance.now() };
  session.cast.startLife(things);
  Will.hide();
  View.newScene();
  View.showClock(run.timeLeftMs);
  drawStanding();
  const { name, text } = Will.TRAITS[trait];
  $('note').textContent = `${Names.fullName(session.seed, firstName)}\n${name}. ${text}\n${START_NOTE}`;
  View.showHeirScreen(`${ordinal(run.generation)} generation · ${name}`);
}

function frame() {
  requestAnimationFrame(frame); // first, so that one failed frame can't freeze the game
  if (session?.isRunning && session.pausedAt === null) {
    Rules.advanceTo(run, lifeMsNow());
    if (run.isDead) die();
    else drawClock();
  }
}

// ---- Input ----
['a', 'b'].forEach((id, side) => {
  $(id).addEventListener('pointerdown', event => { if (event.button === 0) choose(side); });
  $(id).addEventListener('click', event => { if (event.detail === 0) choose(side); }); // keyboard and assistive tech
});
$('again').onclick = setUpRun;
$('stop').onclick = finishRun;
$('stopatwill').onclick = finishRun;
$('readwill').onclick = showWill;
document.querySelectorAll('.openboard').forEach(button => { button.onclick = board.open; });
$('help').onclick = View.toggleGuide;
$('lessonsign').onclick = passLesson;
$('mute').onclick = () => {
  isMuted = !isMuted;
  Music.setMuted(isMuted);
  View.showMuted(isMuted);
  $('mute').setAttribute('aria-pressed', isMuted);
};
// Two thumbs must not zoom or scroll the page. Older iPhones ignore the touch-action in the CSS.
// Only a long list of heirs scrolls.
$('screen').addEventListener('touchmove', event => { if (!event.target.closest('#heirs')) event.preventDefault(); }, { passive: false });
// Some phones only allow sound once a tap has ended, and picks happen when it starts.
addEventListener('pointerup', () => { if (session?.isRunning) Music.unlock(); });
document.addEventListener('visibilitychange', () => Music.setMuted(isMuted || document.hidden));
addEventListener('keydown', event => {
  if (event.repeat || event.target.matches('input') || board.isOpen()) return;
  const key = event.key.toLowerCase();
  if (key === 'arrowleft' || key === 'a') { event.preventDefault(); choose(0); }
  else if (key === 'arrowright' || key === 'd') { event.preventDefault(); choose(1); }
  else if ((key === ' ' || key === 'enter') && !event.target.matches('button') && session?.isOver && !$('again').disabled) {
    event.preventDefault();
    setUpRun();
  }
});

/** The server's ticket decides the first pair. Fetched while the player reads, and not waited for too long. */
const firstTickets = Watch.isOn ? Promise.resolve() : Promise.race([
  leaderboard.fetchTickets(),
  new Promise(resolve => setTimeout(resolve, LONGEST_WAIT_FOR_TICKET_MS)),
]);

setUpRun();
requestAnimationFrame(frame);
if (Watch.isOn) Watch.start({ getRun: () => run, choose, restart: setUpRun });
}
