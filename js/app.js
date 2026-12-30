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
const FIRST_RUN_NOTE = 'The clock starts on your first pick. Get as much money as you can before it hits zero.';
const LATER_RUN_NOTE = 'The clock starts on your first pick.';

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

let best = store.get('rr-best-per-pick', 0);
let run = null;     // the rules' state of the current run
let session = null; // what the game adds to it: { seed, ticket, startedAt, picks, isRunning, cast, faces, life }
let runCount = 0, isMuted = false;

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
  View.showFamily({
    ...present,
    kids: run.children.map(({ outcome, income }, index) => ({
      face: present.kids[index],
      age: outcome ?? 'child',
      stillCosts: outcome !== null && income !== 0,
    })),
  });
}

/** Whether a choice would kill her right now. It still pays its money. */
const isDeadly = ({ seconds }) => run.timeLeftMs + seconds * 1000 <= 0;

let heardTenths = null; // the time left that the music last heard about, in tenths of a second

function drawClock() {
  View.showClock(run.timeLeftMs);
  View.showDeadly(run.pair.map(isDeadly));
  const tenths = Math.ceil(run.timeLeftMs / 100);
  if (tenths === heardTenths) return;
  heardTenths = tenths;
  Music.setTimeLeft(tenths / 10);
}

// ---- A run ----
const lifeMsNow = () => Math.floor(performance.now() - session.startedAt);

/** Deals the first pair. From here on, what the player sees only changes when they pick. */
function dealRun() {
  const ticket = tuning.isChanged() || Watch.isOn ? null : leaderboard.takeTicket();
  const seed = ticket?.seed ?? crypto.getRandomValues(new Uint32Array(1))[0];
  run = Rules.createRun(seed, tuning.current());
  const cast = globalThis.RatRaceCast.create(globalThis.BadTripPictures);
  session = { seed, ticket, startedAt: 0, picks: [], isRunning: false, cast, faces: [], life: globalThis.RatRaceLife.create() };
  drawPair();
  drawStanding();
  drawClock();
}

/** Everything but the choices: a new scene, a full clock and the note. */
function setUpRun() {
  View.newScene();
  runCount++;
  board.clear();
  $('note').textContent = (runCount === 1 ? FIRST_RUN_NOTE : LATER_RUN_NOTE) + (best ? ` Your best is ${View.money(best)}.` : '');
  $('intro').hidden = false;
}

function fresh() {
  setUpRun();
  dealRun();
}

function begin() {
  session.isRunning = true;
  session.startedAt = performance.now();
  $('intro').hidden = true;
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
  if (!run || run.isDead || board.isOpen()) return;
  const isFirstPick = !session.isRunning;
  if (isFirstPick) begin();
  // Not measured for the first pick: begin() takes a few ms on a phone, and the server only accepts 0.
  const atMs = isFirstPick ? 0 : lifeMsNow();
  Rules.advanceTo(run, atMs);
  if (run.isDead) return die(); // the clock ran out between two screen refreshes
  session.life.note(run, side);
  const standing = run.standing, diesRich = isDeadly(run.pair[side]) && run.pair[side].money + run.standing > 0;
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
  if (session?.isRunning) {
    Rules.advanceTo(run, lifeMsNow());
    if (run.isDead) die();
    else drawClock();
  }
  requestAnimationFrame(frame);
}

// ---- Input ----
['a', 'b'].forEach((id, side) => {
  $(id).addEventListener('pointerdown', event => { if (event.button === 0) choose(side); });
  $(id).addEventListener('click', event => { if (event.detail === 0) choose(side); }); // keyboard and assistive tech
});
$('again').onclick = fresh;
document.querySelectorAll('.openboard').forEach(button => { button.onclick = board.open; });
$('mute').onclick = () => {
  isMuted = !isMuted;
  Music.setMuted(isMuted);
  View.showMuted(isMuted);
  $('mute').setAttribute('aria-pressed', isMuted);
};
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
    fresh();
  }
});

/** The server's ticket decides the first pair, so the mouths stay shut until it is here, or not coming. */
async function startFirstRun() {
  setUpRun();
  const longEnough = new Promise(resolve => setTimeout(resolve, LONGEST_WAIT_FOR_TICKET_MS));
  await Promise.race([leaderboard.fetchTickets(), longEnough]);
  dealRun();
}

requestAnimationFrame(frame);
if (Watch.isOn) {
  fresh();
  Watch.start({ getRun: () => run, choose, restart: fresh });
} else startFirstRun();
}
