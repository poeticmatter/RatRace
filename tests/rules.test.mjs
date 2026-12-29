// Run with: node --test
import assert from 'node:assert/strict';
import test from 'node:test';
import '../js/rules.js';

const { DEFAULT_SETTINGS, createRun, advanceTo, pick, replay, estate, rulesFingerprint } = globalThis.RatRaceRules;

const SEEDS = Array.from({ length: 300 }, (_, index) => index * 7919 + 1);

/** Plays as a browser would, refreshing the screen every `frameMs` between picks. */
function playInFrames(seed, { frameMs, pickEveryMs }) {
  const run = createRun(seed);
  const log = [];
  let now = 0;
  while (!run.isDead) {
    const side = (seed + log.length) % 2;
    log.push([now, side]);
    pick(run, side);
    const nextPick = now + pickEveryMs;
    for (let frame = now + frameMs; frame < nextPick; frame += frameMs) advanceTo(run, frame);
    now = nextPick;
    advanceTo(run, now);
  }
  return { run, log };
}

test('replaying a log gives the same score whatever the screen refresh rate was', () => {
  for (const seed of SEEDS) {
    for (const frameMs of [7, 16, 33, 1000]) {
      const { run, log } = playInFrames(seed, { frameMs, pickEveryMs: 437 });
      const replayed = replay(seed, log);
      assert.equal(replayed.milliDollars, run.milliDollars);
      assert.equal(replayed.lifeMs, run.lifeMs);
      assert.deepEqual(replayed.family, run.family);
    }
  }
});

test('money stays a whole number of thousandths, so sums are exact', () => {
  for (const seed of SEEDS) {
    assert.ok(Number.isSafeInteger(playInFrames(seed, { frameMs: 16, pickEveryMs: 700 }).run.milliDollars));
  }
});

test('a log with a pick after death is refused', () => {
  const { log } = playInFrames(5, { frameMs: 16, pickEveryMs: 500 });
  assert.equal(replay(5, [...log, [log.at(-1)[0] + 60_000, 0]]), null);
});

test('a log that goes back in time is refused', () => {
  assert.equal(replay(5, [[0, 0], [300, 0], [100, 0]]), null);
});

test('the same seed always deals the same first pair, and different seeds vary', () => {
  assert.deepEqual(createRun(42).pair, createRun(42).pair);
  const firstPairs = new Set(SEEDS.map(seed => JSON.stringify(createRun(seed).pair)));
  assert.ok(firstPairs.size > SEEDS.length / 2);
});

test('a pick that kills still pays its money', () => {
  const run = createRun(1);
  advanceTo(run, 9_900);
  run.pair = [{ money: 500, seconds: -1, income: 0, member: null, gift: 0 }, run.pair[1]];
  pick(run, 0);
  assert.equal(run.isDead, true);
  assert.equal(estate(run), 500);
});

test('time never goes above the cap', () => {
  for (const seed of SEEDS) {
    const run = createRun(seed);
    while (!run.isDead) {
      pick(run, 0);
      assert.ok(run.timeLeftMs <= DEFAULT_SETTINGS.cap * 1000);
      advanceTo(run, run.lifeMs + 250);
    }
  }
});

test('the rules fingerprint is stable', () => {
  assert.equal(rulesFingerprint(), rulesFingerprint());
});
