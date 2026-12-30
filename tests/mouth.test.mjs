// Run with: node --test
import assert from 'node:assert/strict';
import test from 'node:test';
import '../js/mouth.js';

const { biteAt, FRAME_COUNT } = globalThis.RatRaceMouth;
const everyMs = Array.from({ length: 1000 }, (_, elapsedMs) => biteAt(elapsedMs));

test('a bite plays every frame once, in order, and ends at rest', () => {
  const played = everyMs.map(({ frame }) => frame).filter((frame, index, all) => frame !== all[index - 1]);
  assert.deepEqual(played, [1, 2, 3, 4, 5, 6, 7, 0]);
  assert.equal(played.length, FRAME_COUNT);
});

test('the choice is only swapped once the mouth is shut', () => {
  assert.equal(everyMs.find(({ isSwapped }) => isSwapped).frame, 3);
});

test('the next choice can be read within a fifth of a second', () => {
  assert.ok(everyMs.findIndex(({ frame }) => frame === 5) <= 200);
});
