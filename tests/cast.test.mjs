// Run with: node --test
import assert from 'node:assert/strict';
import test from 'node:test';
import '../js/cast.js';

const PICTURES = {
  spouses: [{ id: 's1', word: 'wife' }, { id: 's2', word: 'husband' }, { id: 's3', word: 'spouse' }],
  kids: [{ id: 'k1' }, { id: 'k2' }],
  dogs: ['dog.webp'],
  cats: ['cat.webp'],
  investments: { small: ['plant.webp'], medium: ['pump.webp'], large: ['tooth.webp'] },
};
const createCast = () => globalThis.RatRaceCast.create(PICTURES);
const joining = member => ({ member, leaver: null });

test('nobody is offered twice until everyone has been offered', () => {
  const cast = createCast();
  const offered = PICTURES.spouses.map(() => cast.faceFor(joining('spouse')).id);
  assert.equal(new Set(offered).size, PICTURES.spouses.length);
});

test('the same face never comes up twice in a row', () => {
  const cast = createCast();
  let previous = null;
  for (let offer = 0; offer < 200; offer++) {
    const face = cast.faceFor(joining('kid'));
    assert.notEqual(face, previous);
    previous = face;
  }
});

test('divorce shows the person she is married to, and removes them', () => {
  const cast = createCast();
  const spouse = cast.faceFor(joining('spouse'));
  cast.apply(joining('spouse'), spouse);
  const divorce = { member: null, leaver: 'spouse' };
  assert.equal(cast.faceFor(divorce), spouse);
  cast.apply(divorce, spouse);
  assert.equal(cast.present.spouse, null);
});

test('children stay in the order they were born', () => {
  const cast = createCast();
  const born = [1, 2, 3].map(() => {
    const face = cast.faceFor(joining('kid'));
    cast.apply(joining('kid'), face);
    return face;
  });
  assert.deepEqual(cast.present.kids, born);
});

test('investments look stranger the more they pay, and stay on the desk once bought', () => {
  const cast = createCast();
  const investment = income => ({ member: null, leaver: null, income });
  const faces = [15, 90, 600].map(income => cast.faceFor(investment(income)));
  assert.deepEqual(faces.map(({ file }) => file), ['plant.webp', 'pump.webp', 'tooth.webp']);
  cast.apply(investment(90), faces[1]);
  assert.deepEqual(cast.present.investments, [faces[1]]);
});

test('a run uses few kinds of investment, so that copies come up and they grow', () => {
  const many = { ...PICTURES, investments: { small: ['a', 'b', 'c', 'd'], medium: ['e'], large: ['f'] } };
  const cast = globalThis.RatRaceCast.create(many);
  const offered = Array.from({ length: 30 }, () => cast.faceFor({ member: null, leaver: null, income: 10 }).file);
  assert.equal(new Set(offered).size, 2);
});

test('an option about money shows nobody', () => {
  assert.equal(createCast().faceFor(joining(null)), null);
});
