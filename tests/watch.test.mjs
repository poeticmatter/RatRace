// Run with: node --test
import assert from 'node:assert/strict';
import test from 'node:test';
import '../js/watch.js';

const { chooseSide, isOn } = globalThis.RatRaceWatch;
const option = parts => ({ money: 0, seconds: 0, income: 0, member: null, leaver: null, ...parts });

test('watching is off unless the address asks for it', () => {
  assert.equal(isOn, false);
});

test('it takes new family over money', () => {
  assert.equal(chooseSide({ timeLeftMs: 8000, pair: [option({ money: 500, seconds: -1 }), option({ member: 'kid', seconds: -1 })] }), 1);
});

test('it never takes a deadly option when the other one is safe', () => {
  assert.equal(chooseSide({ timeLeftMs: 2000, pair: [option({ member: 'spouse', seconds: -2.5 }), option({ seconds: 2 })] }), 1);
});
