// Run with: node --test
import assert from 'node:assert/strict';
import test from 'node:test';
import '../js/names.js';
import '../js/obituary.js';

const { FIRST_NAMES, firstNameFor, fullName } = globalThis.RatRaceNames;
const { forSon, allLines, obituaryFor } = globalThis.RatRaceObituary;

test('an heir keeps the family name', () => {
  const firstName = firstNameFor({ seed: 0, generation: 2, child: 0, isSon: true });
  assert.equal(fullName(0), 'Marguerite Bell');
  assert.equal(fullName(0, firstName), `${FIRST_NAMES[firstName]} Bell`);
});

test('up to twelve sisters all have different names', () => {
  const names = Array.from({ length: 12 }, (_, child) => firstNameFor({ seed: 4_000_000_000, generation: 2, child, isSon: false }));
  assert.equal(new Set(names).size, 12);
});

test('no line about a son still speaks of a woman', () => {
  for (const line of allLines()) assert.doesNotMatch(forSon(line), /\b(she|her|hers|herself)\b/i);
});

test('"her" becomes "him" or "his", whichever is meant', () => {
  const pairs = {
    'You made her rich, but did you make her happy?': 'You made him rich, but did you make him happy?',
    "They loved her, even if they didn't see her much.": "They loved him, even if they didn't see him much.",
    'Investments allowed her more time with her family.': 'Investments allowed him more time with his family.',
    'They missed her more when she was alive.': 'They missed him more when he was alive.',
    'She loved them more than herself.': 'He loved them more than himself.',
    'Her spouse barely knew her.': 'His spouse barely knew him.',
  };
  for (const [about, expected] of Object.entries(pairs)) assert.equal(forSon(about), expected);
});

test('the survivors of a son are his', () => {
  const family = { spouse: 1, kid: 0, dog: 0, cat: 0 };
  assert.equal(obituaryFor(family, 'wife', 5000, { isSon: true }), 'Survived by his wife, who inherited his estate of $5,000.');
});
