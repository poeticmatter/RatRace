// Run with: node --test
import assert from 'node:assert/strict';
import test from 'node:test';
import '../js/names.js';
import '../js/obituary.js';

const { FIRST_NAMES, firstNameFor, fullName } = globalThis.RatRaceNames;
const { allLines } = globalThis.RatRaceObituary;

test('an heir keeps the family name', () => {
  const firstName = firstNameFor({ seed: 0, generation: 2, child: 0 });
  assert.equal(fullName(0), 'Marguerite Bell');
  assert.equal(fullName(0, firstName), `${FIRST_NAMES[firstName]} Bell`);
});

test('siblings all have different names until the names run out', () => {
  const names = FIRST_NAMES.map((_, child) => firstNameFor({ seed: 4_000_000_000, generation: 2, child }));
  assert.equal(new Set(names).size, FIRST_NAMES.length);
});

test('no line about a life tells a gender', () => {
  for (const line of allLines()) assert.doesNotMatch(line, /\b(s?he|hers?|his|him|herself|himself)\b/i);
});

test('no two lines are the same', () => {
  assert.equal(new Set(allLines()).size, allLines().length);
});
