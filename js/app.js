/*
 * The flow of the game: dealing, picking, dying, starting again.
 * The rules are in rules.js, the screen in view.js and the faces in cast.js.
 */
{
const Rules = globalThis.RatRaceRules;
const Obituary = globalThis.RatRaceObituary;
const View = globalThis.RatRaceView;
const Music = globalThis.BadTripMusic;
const Watch = globalThis.RatRaceWatch;
const $ = id => document.getElementById(id);

const LONGEST_WAIT_FOR_TICKET_MS = 5000; // a sleeping server needs about two seconds
const AGAIN_LOCK_MS = 500; // so a last frantic tap doesn't skip the obituary
const OPENING_MS = 300;   // a double tap must not pick something that nobody has seen yet
const START_NOTE = 'Tap a mouth to start.';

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

let best = store.get('rr-best-per-pick', 0);
let run = null;     // the rules' state of the current run, or null while the mouths are shut
let session = null; // what the game adds to it: { seed, ticket, startedAt, picks, isRunning, cast, faces, life, isTimeLost, pausedAt }
let isMuted = false;

function describeEntry({ seed, lifeMs, spouses, kids, dogs }) {
  const family = [spouses && 'married', kids && `${kids} ${kids === 1 ? 'kid' : 'kids'}`, dogs && 'dog'].filter(Boolean);
  return [`${Obituary.nameFor(seed)}, ${Rules.ageAtDeath(lifeMs)}`, ...family].join(' · ');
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

// ---- A run ----
const lifeMsNow = () => Math.floor((session.pausedAt ?? performance.now()) - session.startedAt);

/** Takes the lesson away and lets the clock run on from where it stopped. */
function passLesson() {
  if (!lessons.dismiss()) return;
  session.startedAt += performance.now() - session.pausedAt;
  session.pausedAt = null;
}

/** Deals the first pair. From here on, what the player sees only changes when they pick. */
function dealRun() {
  const ticket = tuning.isChanged() || Watch.isOn ? null : leaderboard.takeTicket();
  const seed = ticket?.seed ?? crypto.getRandomValues(new Uint32Array(1))[0];
  run = Rules.createRun(seed, tuning.current());
  const cast = globalThis.RatRaceCast.create(globalThis.BadTripPictures);
  session = { seed, ticket, startedAt: 0, picks: [], isRunning: false, cast, faces: [], life: globalThis.RatRaceLife.create(), isTimeLost: false, pausedAt: null };
  drawPair();
  drawStanding();
  drawClock();
}

/** A new scene with a full clock, a note, and the mouths shut. The first tap on one starts the run. */
function setUpRun() {
  run = session = null;
  board.clear();
  View.newScene();
  View.showTotals({ dollars: 0, standing: 0 });
  $('note').textContent = START_NOTE + (best ? ` Your best is ${View.money(best)}.` : '');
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
  dealRun();
  session.isRunning = true;
  session.startedAt = performance.now();
  View.hideStartScreen();
  Music.setDead(false); // must come before start(), or the music plays all the notes it missed while she was dead
  Music.start();
  if (session.ticket) leaderboard.startRun(session.ticket);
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

function die() {
  session.isRunning = false;
  const estate = Rules.estate(run);
  const isRecord = estate > best;
  if (isRecord) store.set('rr-best-per-pick', best = estate);
  drawStanding();
  lessons.reset();
  Music.setDead(true);
  View.showDeath({
    name: `${Obituary.nameFor(session.seed)}, ${Rules.ageAtDeath(run.lifeMs)}`,
    obituary: Obituary.obituaryFor(run.family, session.cast.present.spouse?.word, estate),
    life: Obituary.lifeLine(session.life.summary(run), session.seed),
    summary: `${isRecord ? 'New best.' : `Best is ${View.money(best)}.`} ${run.picks} ${run.picks === 1 ? 'pick' : 'picks'} in ${(run.lifeMs / 1000).toFixed(1)} seconds.`,
  });
  $('again').disabled = true;
  setTimeout(() => { $('again').disabled = false; }, AGAIN_LOCK_MS);
  board.rank(session);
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
$('screen').addEventListener('touchmove', event => event.preventDefault(), { passive: false });
// Some phones only allow sound once a tap has ended, and picks happen when it starts.
addEventListener('pointerup', () => { if (session?.isRunning) Music.unlock(); });
document.addEventListener('visibilitychange', () => Music.setMuted(isMuted || document.hidden));
addEventListener('keydown', event => {
  if (event.repeat || event.target.matches('input') || board.isOpen()) return;
  const key = event.key.toLowerCase();
  if (key === 'arrowleft' || key === 'a') { event.preventDefault(); choose(0); }
  else if (key === 'arrowright' || key === 'd') { event.preventDefault(); choose(1); }
  else if ((key === ' ' || key === 'enter') && !event.target.matches('button') && run?.isDead && !$('again').disabled) {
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
