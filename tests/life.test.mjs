// Run with: node --test
import assert from 'node:assert/strict';
import test from 'node:test';
import '../js/life.js';
import '../js/names.js';
import '../js/obituary.js';

const { lifeLine } = globalThis.RatRaceObituary;
const option = parts => ({ money: 0, seconds: 1, income: 0, member: null, leaver: null, ...parts });
const NOBODY = { spouse: 0, kid: 0, dog: 0, cat: 0 };

/** Lives through these pairs, always taking the first side, and returns the summary. */
function liveThrough(pairs, { timeLeftMs = 8000, dollars = 100 } = {}) {
  const life = globalThis.RatRaceLife.create();
  for (const pair of pairs) life.note({ pair, timeLeftMs, standing: -10 }, 0);
  return life.summary({ lifeMs: 30_000, dollars, mostDollars: 200, family: NOBODY });
}

test('it remembers weddings, refused rings, divorces and investments', () => {
  const ring = option({ member: 'spouse' }), plain = option({});
  const life = liveThrough([[ring, plain], [option({ leaver: 'spouse' }), plain], [plain, ring], [option({ income: 9 }), plain]]);
  assert.deepEqual(
    [life.weddings, life.divorces, life.ringsRefused, life.investments, life.picks], [1, 1, 1, 1, 4]);
});

test('it counts time against money only when there was a choice between them', () => {
  const life = liveThrough([
    [option({ seconds: 3 }), option({ seconds: -1 })],
    [option({ seconds: -1 }), option({ seconds: 3 })],
    [option({ seconds: -1 }), option({ seconds: -2 })],
  ]);
  assert.deepEqual([life.tookTime, life.tookMoney], [1, 1]);
});

test('dying rich means the last pick was deadly, paid, and left her out of debt', () => {
  const cashOut = [option({ seconds: -2, money: 500 }), option({})];
  assert.equal(liveThrough([cashOut], { timeLeftMs: 1000 }).diedRich, true);
  assert.equal(liveThrough([cashOut], { timeLeftMs: 5000 }).diedRich, false);
  assert.equal(liveThrough([cashOut], { timeLeftMs: 1000, dollars: -50 }).diedRich, false);
});

test('there is a line for every life, and special lives get special lines', () => {
  const ordinary = { ...liveThrough([]), picks: 20 };
  assert.ok(lifeLine(ordinary, 3).length > 0);
  assert.notEqual(lifeLine({ ...ordinary, divorces: 3 }, 3), lifeLine(ordinary, 3));
});

/** Every line that some seed gives this life. */
const linesFor = life => new Set(Array.from({ length: 1000 }, (_, seed) => lifeLine(life, seed)));

test('leaving $30,000 gets its own lines, even after three divorces', () => {
  const rich = { ...liveThrough([]), picks: 20, divorces: 3, estate: 30_000 };
  assert.ok(linesFor(rich).has('They escaped the rat race.'));
  assert.ok(!linesFor({ ...rich, estate: 29_999 }).has('They escaped the rat race.'));
});

test('a line about her children only comes up when she had some', () => {
  const rich = { ...liveThrough([]), picks: 20, estate: 30_000 };
  const aboutChildren = 'Their children will have a better future.';
  assert.ok(!linesFor(rich).has(aboutChildren));
  assert.ok(linesFor({ ...rich, family: { ...NOBODY, kid: 1 } }).has(aboutChildren));
});

test('the same name can get different lines', () => {
  const { fullName } = globalThis.RatRaceNames;
  const short = { ...liveThrough([]), picks: 1 };
  const seeds = Array.from({ length: 1000 }, (_, seed) => seed).filter(seed => fullName(seed) === fullName(0));
  assert.ok(new Set(seeds.map(seed => lifeLine(short, seed))).size > 1);
});

test('lines about "their pet" only come up when she left exactly one', () => {
  const withPets = pets => ({ ...liveThrough([]), picks: 20, family: { ...NOBODY, ...pets } });
  assert.ok(linesFor(withPets({ dog: 1 })).has('Their pet found a new home.'));
  assert.ok(!linesFor(withPets({ dog: 1, cat: 1 })).has('Their pet found a new home.'));
});
