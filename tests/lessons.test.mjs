// Run with: node --test
import assert from 'node:assert/strict';
import test from 'node:test';
import '../js/lessons.js';

const { create, SHORTEST_READING_MS, PICKS_BETWEEN } = globalThis.RatRaceLessons;
const option = parts => ({ member: null, leaver: null, income: 0, ...parts });
const quiet = { picks: 0, pair: [option({}), option({})], isDeadly: [false, false], children: [] };
const withBaby = { ...quiet, pair: [option({ member: 'kid' }), option({})] };

function createPlayer(memory = {}) {
  const signs = [], clock = { ms: 0 };
  const store = { get: (key, fallback) => memory[key] ?? fallback, set: (key, value) => { memory[key] = value; } };
  const lessons = create({ store, show: sign => signs.push(sign), now: () => clock.ms });
  const readAndTap = () => { clock.ms += SHORTEST_READING_MS; return lessons.dismiss(); };
  return { lessons, signs, clock, memory, readAndTap };
}

test('nothing is said until a rule matters', () => {
  assert.equal(createPlayer().lessons.notice(quiet), false);
});

test('each lesson is shown once, also in later visits', () => {
  const first = createPlayer();
  assert.equal(first.lessons.notice({ ...quiet, picks: 1 }), true);
  first.readAndTap();
  assert.equal(first.lessons.notice({ ...quiet, picks: 9 }), false);
  assert.equal(createPlayer(first.memory).lessons.notice({ ...quiet, picks: 1 }), false);
});

test('a sign knows which choice it is about', () => {
  const { lessons, signs } = createPlayer();
  lessons.notice({ ...quiet, pair: [option({}), option({ income: 20 })] });
  assert.deepEqual(signs[0].subject, { place: 'choice', index: 1 });
});

test('a child who grew up gets a sign, and one who is still small does not', () => {
  const { lessons, signs } = createPlayer();
  assert.equal(lessons.notice({ ...quiet, children: [{ outcome: null }] }), false);
  lessons.notice({ ...quiet, children: [{ outcome: null }, { outcome: 'bad' }] });
  assert.deepEqual(signs[0].subject, { place: 'child', index: 1 });
});

test('a rare offer goes before the expenses, which can wait', () => {
  const { lessons, signs } = createPlayer();
  lessons.notice({ ...quiet, picks: 5, pair: [option({ leaver: 'spouse' }), option({})] });
  assert.equal(signs[0].id, 'divorce');
});

test('a sign stays until it can have been read, and then goes at a tap', () => {
  const { lessons, clock } = createPlayer();
  lessons.notice({ ...quiet, picks: 1 });
  clock.ms = SHORTEST_READING_MS - 1;
  assert.equal(lessons.dismiss(), false);
  clock.ms = SHORTEST_READING_MS;
  assert.equal(lessons.dismiss(), true);
});

test('there is room to play between lessons, but the black mouth cannot wait', () => {
  const { lessons, readAndTap } = createPlayer();
  lessons.notice({ ...withBaby, picks: 1 });
  readAndTap();
  assert.equal(lessons.notice({ ...withBaby, picks: 1 }), false);
  assert.equal(lessons.notice({ ...withBaby, picks: 1, isDeadly: [true, false] }), true);
  readAndTap();
  assert.equal(lessons.notice({ ...withBaby, picks: 1 + PICKS_BETWEEN }), true);
});

test('time over the maximum gets its sign at once, even right after another one', () => {
  const { lessons, signs, readAndTap } = createPlayer();
  lessons.notice({ ...withBaby, picks: 1 });
  readAndTap();
  assert.equal(lessons.notice({ ...quiet, picks: 2, isTimeLost: true }), true);
  assert.deepEqual([signs.at(-1).id, signs.at(-1).subject], ['fullClock', { place: 'clock' }]);
});
