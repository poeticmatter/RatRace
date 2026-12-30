// Run with: node --test
import assert from 'node:assert/strict';
import test from 'node:test';
import '../js/life.js';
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
