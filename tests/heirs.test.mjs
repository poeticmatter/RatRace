// Run with: node --test
import assert from 'node:assert/strict';
import test from 'node:test';
import '../js/heirs.js';
import '../js/rules.js';

const { createRun, advanceTo, pick, readWill, inherit, replay, familyStakes } = globalThis.RatRaceRules;
const { TRAITS, UPBRINGINGS, ORDINARY, natureOf, divideMoney } = globalThis.RatRaceHeirs;

const PICK_EVERY_MS = 500;
const SEEDS = Array.from({ length: 200 }, (_, index) => index * 7919 + 1);

/** Takes every child on offer, and otherwise money while there is time for it. Returns the log. */
function playLife(run, pickEveryMs = PICK_EVERY_MS) {
  const picks = [];
  while (!run.isDead) {
    const [left, right] = run.pair;
    const child = run.pair.findIndex(({ member }) => member === 'kid');
    const longer = left.seconds >= right.seconds ? 0 : 1;
    const side = child >= 0 && run.timeLeftMs > 3000 ? child : run.timeLeftMs > 5000 ? 1 - longer : longer;
    picks.push([run.lifeMs, side]);
    pick(run, side);
    advanceTo(run, run.lifeMs + pickEveryMs);
  }
  return picks;
}

/** First generations that ended with something to leave to children. */
function parents() {
  const runs = SEEDS.map(seed => {
    const run = createRun(seed);
    playLife(run);
    return run;
  });
  return runs.filter(run => readWill(run).length);
}

test('the children get the whole estate between them, in whole dollars', () => {
  assert.ok(parents().length > 20);
  for (const run of parents()) {
    const will = readWill(run);
    assert.equal(will.length, run.children.length);
    assert.equal(will.reduce((total, { dollars }) => total + dollars, 0), run.dollars);
    assert.ok(will.every(({ dollars }) => Number.isSafeInteger(dollars)));
  }
});

test('the stronger the child, the smaller the share', () => {
  const [weak, strong, middling] = divideMoney(9000, [0, 3, 1]);
  assert.ok(strong < middling && middling < weak);
  assert.deepEqual(divideMoney(9001, [2]), [9001]);
});

test('every investment goes to exactly one child, who is paid by it', () => {
  for (const run of parents()) {
    const will = readWill(run);
    assert.deepEqual(will.flatMap(({ assets }) => assets).sort((one, other) => one - other), run.assets.map((_, index) => index));
    will.forEach(({ assets }, child) => {
      assert.equal(inherit(run, child).income, assets.reduce((total, index) => total + run.assets[index], 0));
    });
  }
});

test('nobody inherits from someone who is alive, childless, in debt or without a dollar', () => {
  const [parent] = parents();
  for (const changes of [{ isDead: false }, { children: [] }, { dollars: -5 }, { dollars: 0 }]) {
    assert.deepEqual(readWill({ ...parent, ...changes }), []);
    assert.equal(inherit({ ...parent, ...changes }, 0), null);
  }
});

test('the will stays the same however often it is read', () => {
  const [parent] = parents();
  assert.deepEqual(readWill(parent), readWill(parent));
});

test('a grown heir starts alone, with the expenses of the parent and lower prices', () => {
  const parent = parents().find(run => readWill(run).some(({ upbringing }) => upbringing !== 'child'));
  const index = readWill(parent).findIndex(({ upbringing }) => upbringing !== 'child');
  const heir = inherit(parent, index);
  assert.deepEqual(heir.family, { spouse: 0, kid: 0, dog: 0, cat: 0 });
  assert.equal(heir.marriage, null);
  assert.equal(heir.generation, 2);
  const expenses = run => (run.income - run.standing) / run.nature.expenses;
  parent.standing = 0; // what it cost to live at the very end
  const atDeath = 14 * 1.07 ** (parent.lifeMs / 1000) + parent.mostDollars * .02;
  assert.ok(Math.abs(expenses(heir) - atDeath) < atDeath * .01 + 1);
  assert.ok(heir.pricesStartMs < parent.lifeMs / 2);
});

test('a small child starts with lower prices and expenses than a grown one', () => {
  const [parent] = parents();
  const startAs = outcome => inherit({ ...parent, children: [{ picks: 3, income: 0, outcome }] }, 0);
  const small = startAs(null), grown = startAs('good');
  assert.ok(small.pricesStartMs < grown.pricesStartMs);
  assert.ok(small.inheritedExpensesMs < grown.inheritedExpensesMs && small.mostDollars <= grown.mostDollars);
});

test('each sibling makes gains and costs of time 10% bigger', () => {
  const stakes = familyStakes({ ...createRun(1), siblings: 3 });
  assert.ok(Math.abs(stakes.gain - 1.3) < 1e-9 && Math.abs(stakes.cost - 1.3) < 1e-9);
});

test('siblings all have different traits until there are more of them than traits', () => {
  const [parent] = parents();
  const children = count => ({ ...parent, children: Array.from({ length: count }, () => ({ picks: 9, income: 0, outcome: 'good' })) });
  assert.equal(new Set(readWill(children(TRAITS.length)).map(({ trait }) => trait)).size, TRAITS.length);
  assert.equal(readWill(children(TRAITS.length + 3)).length, TRAITS.length + 3);
});

test('a trait and an upbringing add up', () => {
  const nature = natureOf('investor', 'bad');
  assert.equal(nature.assetPrice, .5);
  assert.equal(nature.money, 1.3);
  assert.equal(nature.expenses, 1);
});

test('traits and upbringings only change things that the rules know', () => {
  for (const { changes } of [...TRAITS, ...Object.values(UPBRINGINGS)]) {
    for (const what of Object.keys(changes)) assert.ok(what in ORDINARY, what);
  }
});

/** What the offers of many lives look like for someone with this trait. */
function offersFor(trait) {
  const [parent] = parents();
  return SEEDS.flatMap(seed => {
    const run = { ...inherit({ ...parent, randomState: seed, children: [{ picks: 9, income: 0, outcome: 'good' }] }, 0), nature: natureOf(trait, 'good') };
    const offers = [];
    for (let count = 0; count < 30 && !run.isDead; count++) {
      run.timeLeftMs = 9000;
      pick(run, 0);
      offers.push(...run.pair);
    }
    return offers;
  });
}

test('a loner is never offered a marriage, and a big family sees more babies', () => {
  const share = (offers, member) => offers.filter(option => option.member === member).length / offers.length;
  assert.equal(share(offersFor('loner'), 'spouse'), 0);
  assert.ok(share(offersFor('investor'), 'spouse') > 0);
  assert.ok(share(offersFor('bigFamily'), 'kid') > share(offersFor('investor'), 'kid'));
});

test('replaying the lives of a family gives the same last estate', () => {
  for (const seed of SEEDS.slice(0, 60)) {
    let run = createRun(seed);
    const lives = [{ child: null, picks: playLife(run) }];
    while (lives.length < 4 && readWill(run).length) {
      const child = seed % run.children.length;
      run = inherit(run, child);
      lives.push({ child, picks: playLife(run) });
    }
    const replayed = replay(seed, lives);
    assert.equal(replayed.length, lives.length);
    assert.equal(replayed.at(-1).dollars, run.dollars);
    assert.equal(replayed.at(-1).lifeMs, run.lifeMs);
  }
});

test('a log with an heir who does not exist is refused', () => {
  const run = createRun(SEEDS[0]);
  const picks = playLife(run);
  for (const child of [99, -1, undefined]) assert.equal(replay(SEEDS[0], [{ picks }, { child, picks: [[0, 0]] }]), null);
});

test('no heir lives forever, even without spending any time thinking', () => {
  const [parent] = parents();
  const siblings = Array.from({ length: 8 }, () => ({ picks: 9, income: 0, outcome: 'good' }));
  for (let child = 0; child < siblings.length; child++) {
    const heir = inherit({ ...parent, children: siblings }, child);
    while (!heir.isDead && heir.picks < 3000) {
      pick(heir, heir.pair[0].seconds >= heir.pair[1].seconds ? 0 : 1);
      advanceTo(heir, heir.lifeMs + 150);
    }
    assert.ok(heir.isDead, readWill({ ...parent, children: siblings })[child].trait);
  }
});
