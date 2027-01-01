// Run with: node --test
import assert from 'node:assert/strict';
import test from 'node:test';
import '../js/names.js';
import '../js/obituary.js';

const { obituaryFor } = globalThis.RatRaceObituary;
const NOBODY = { spouse: 0, kid: 0, dog: 0, cat: 0 };

test('a spouse is always called a spouse', () => {
  assert.equal(obituaryFor({ ...NOBODY, spouse: 1 }, 5000), 'Survived by their spouse, who inherited their estate of $5,000.');
});

test('a cat is listed after the dog', () => {
  assert.equal(
    obituaryFor({ spouse: 1, kid: 3, dog: 1, cat: 1 }, 5000),
    'Survived by their spouse, three kids, a dog, and a cat who inherited their estate of $5,000.',
  );
});

test('someone who divorced and never remarried has no spouse listed', () => {
  assert.equal(obituaryFor({ ...NOBODY, cat: 1 }, 100), 'Survived by a cat who inherited their estate of $100.');
});
