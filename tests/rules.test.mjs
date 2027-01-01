// Run with: node --test
import assert from 'node:assert/strict';
import test from 'node:test';
import '../js/heirs.js';
import '../js/rules.js';

const { DEFAULT_SETTINGS, createRun, advanceTo, pick, replay, estate, familyStakes, babyChance, rulesFingerprint } = globalThis.RatRaceRules;

const SEEDS = Array.from({ length: 300 }, (_, index) => index * 7919 + 1);

/** Plays as a browser would, refreshing the screen every `frameMs` between picks. */
function playInFrames(seed, { frameMs, pickEveryMs }) {
  const run = createRun(seed);
  const log = [];
  let now = 0;
  while (!run.isDead) {
    const side = (seed + log.length) % 2;
    log.push([now, side]);
    pick(run, side);
    const nextPick = now + pickEveryMs;
    for (let frame = now + frameMs; frame < nextPick; frame += frameMs) advanceTo(run, frame);
    now = nextPick;
    advanceTo(run, now);
  }
  return { run, log };
}

test('replaying a log gives the same score whatever the screen refresh rate was', () => {
  for (const seed of SEEDS) {
    for (const frameMs of [7, 16, 33, 1000]) {
      const { run, log } = playInFrames(seed, { frameMs, pickEveryMs: 437 });
      const [replayed] = replay(seed, [{ picks: log }]);
      assert.equal(replayed.dollars, run.dollars);
      assert.equal(replayed.lifeMs, run.lifeMs);
      assert.deepEqual(replayed.family, run.family);
    }
  }
});

test('money stays a whole number of dollars, so sums are exact', () => {
  for (const seed of SEEDS) {
    assert.ok(Number.isSafeInteger(playInFrames(seed, { frameMs: 16, pickEveryMs: 700 }).run.dollars));
  }
});

test('a log with a pick after death is refused', () => {
  const { log } = playInFrames(5, { frameMs: 16, pickEveryMs: 500 });
  assert.equal(replay(5, [{ picks: [...log, [log.at(-1)[0] + 60_000, 0]] }]), null);
});

test('a log that goes back in time is refused', () => {
  assert.equal(replay(5, [{ picks: [[0, 0], [300, 0], [100, 0]] }]), null);
});

test('the same seed always deals the same first pair, and different seeds vary', () => {
  assert.deepEqual(createRun(42).pair, createRun(42).pair);
  const firstPairs = new Set(SEEDS.map(seed => JSON.stringify(createRun(seed).pair)));
  assert.ok(firstPairs.size > SEEDS.length / 2);
});

test('a pick that kills still pays its money', () => {
  const run = createRun(1);
  advanceTo(run, 9_900);
  run.pair = [{ ...run.pair[0], money: 500, seconds: -1 }, run.pair[1]];
  pick(run, 0);
  assert.equal(run.isDead, true);
  assert.equal(estate(run), 500 + run.standing);
});

test('time never goes above the cap', () => {
  for (const seed of SEEDS) {
    const run = createRun(seed);
    while (!run.isDead) {
      pick(run, 0);
      assert.ok(run.timeLeftMs <= DEFAULT_SETTINGS.cap * 1000);
      advanceTo(run, run.lifeMs + 250);
    }
  }
});

/** Plays by `chooseSide` and collects what `inspect` returns before each pick. */
function playThrough(seed, chooseSide, inspect, settings = DEFAULT_SETTINGS) {
  const run = createRun(seed, settings);
  const found = [];
  while (!run.isDead) {
    const seen = inspect(run);
    if (seen !== undefined) found.push(seen);
    pick(run, chooseSide(run));
    advanceTo(run, run.lifeMs + 300);
  }
  return found;
}
const longerSide = ({ pair }) => pair[0].seconds >= pair[1].seconds ? 0 : 1;
const sideWith = (run, wanted) => run.pair.findIndex(wanted);
/** Takes any family member on offer, and otherwise the button that gives more time. */
const familySide = run => {
  const side = sideWith(run, option => option.member);
  return side >= 0 ? side : longerSide(run);
};
/** Stops a run at the first pair that has a wanted option in it, or returns null. The clock never kills here, so it gives up at some point. */
function runOffered(seed, wanted, settings) {
  const MOST_PICKS = 500;
  const run = createRun(seed, settings);
  while (!run.isDead && sideWith(run, wanted) < 0) {
    if (run.picks >= MOST_PICKS) return null;
    pick(run, familySide(run));
    advanceTo(run, Math.min(run.lifeMs + 300, run.lifeMs + run.timeLeftMs - 1));
  }
  return run.isDead ? null : run;
}
const runsOffered = wanted => SEEDS.map(seed => runOffered(seed, wanted)).filter(Boolean);

test('every choice shows a time cost or a time boost', () => {
  for (const seed of SEEDS) {
    playThrough(seed, familySide, ({ pair }) => { for (const { seconds } of pair) assert.notEqual(seconds, 0); });
  }
});

test('a pick gives exactly the time on its button, and its money after expenses', () => {
  for (const seed of SEEDS) {
    const run = createRun(seed);
    while (!run.isDead) {
      const { dollars, timeLeftMs, pair, standing } = run;
      const side = longerSide(run);
      pick(run, side);
      assert.equal(run.dollars, dollars + pair[side].money + standing);
      if (!run.isDead) assert.equal(run.timeLeftMs, Math.min(10_000, timeLeftMs + Math.round(pair[side].seconds * 1000)));
      advanceTo(run, run.lifeMs + 300);
    }
  }
});

test('expenses are the same on both sides, and are not in the buttons', () => {
  for (const seed of SEEDS) {
    const poorer = Object.assign(createRun(seed), { dollars: 1e6, mostDollars: 1e6 });
    const richer = Object.assign(createRun(seed), { dollars: 1e6, mostDollars: 1e6, income: 350 });
    const side = longerSide(poorer);
    pick(poorer, side);
    pick(richer, side);
    assert.deepEqual(richer.pair, poorer.pair);
    assert.equal(richer.standing, poorer.standing + 350);
  }
});

test('expenses grow with the most money ever had, and do not shrink when it is lost', () => {
  const standingAfterPick = money => {
    const run = Object.assign(createRun(3), money);
    pick(run, longerSide(run));
    return run.standing;
  };
  const modest = standingAfterPick({ dollars: 100, mostDollars: 100 });
  const rich = standingAfterPick({ dollars: 50_000, mostDollars: 50_000 });
  const formerlyRich = standingAfterPick({ dollars: 100, mostDollars: 50_000 });
  assert.ok(rich < modest);
  assert.ok(Math.abs(formerlyRich - rich) <= 5);
});

test('family makes both gains and costs of time bigger', () => {
  const alone = familyStakes(createRun(1));
  const withDog = familyStakes(Object.assign(createRun(1), { family: { spouse: 0, kid: 0, dog: 1, cat: 0 } }));
  assert.deepEqual(alone, { gain: 1, cost: 1 });
  assert.ok(withDog.gain > 1 && withDog.cost > 1);
});

/** The typical estate of a player who chooses like this, picking every 0.7 seconds. */
function typicalEstate(chooseSide) {
  const estates = SEEDS.map(seed => {
    const run = createRun(seed);
    while (!run.isDead) {
      pick(run, chooseSide(run));
      advanceTo(run, run.lifeMs + 700);
    }
    return estate(run);
  });
  return estates.sort((a, b) => a - b)[Math.floor(estates.length / 2)];
}

test('always taking the most time is clearly worse than weighing time against money', () => {
  const weighing = run => {
    const secondsLeft = run.timeLeftMs / 1000;
    const secondValue = (secondsLeft < 4 ? 120 : 60) * 1.07 ** (run.lifeMs / 1000);
    const worth = ({ money, seconds, income }) => secondsLeft + seconds <= .4 ? -1e9
      : money + Math.min(seconds, 10 - secondsLeft) * secondValue + income * 12;
    return worth(run.pair[0]) >= worth(run.pair[1]) ? 0 : 1;
  };
  assert.ok(typicalEstate(weighing) > 2 * typicalEstate(longerSide));
});

test('waiting earns nothing', () => {
  const run = createRun(1);
  run.income = 100;
  advanceTo(run, 5_000);
  assert.equal(estate(run), 0);
});

test('a ring costs time and money at once and nothing later', () => {
  for (const run of runsOffered(option => option.member === 'spouse')) {
    const ring = run.pair.find(option => option.member === 'spouse');
    assert.ok(ring.money < 0);
    assert.equal(ring.income, 0);
  }
});

test('babies get rarer with each one, and are rare without a spouse', () => {
  const ordinary = createRun(1);
  const chanceAfter = babies => babyChance({ ...ordinary, marriage: { picks: 0, babies } });
  const chanceWhenSingle = babyChance({ ...ordinary, dollars: 2500 });
  assert.ok(chanceAfter(0) > chanceAfter(1) && chanceAfter(1) > chanceAfter(2));
  assert.ok(chanceWhenSingle < chanceAfter(2));
});

test('without a spouse, the chance of a baby rises with money from $2,500 to $10,000', () => {
  const chanceWith = dollars => babyChance({ ...createRun(1), dollars });
  assert.deepEqual([2499, 2500, 6250, 10_000, 500_000].map(chanceWith), [0, 3, 5.5, 8, 8]);
});

test('a baby alone costs a flat price and needs some money, and a couple pays nothing at once', () => {
  const isBaby = ({ member }) => member === 'kid';
  const settings = { ...DEFAULT_SETTINGS, single: 100, richsingle: 100, baby: 100, ring: 0 };
  const babyFor = changes => SEEDS.slice(0, 50).map(seed => {
    const run = Object.assign(createRun(seed, settings), changes);
    pick(run, longerSide(run));
    return run.pair.find(isBaby);
  });
  const marriage = { picks: 0, babies: 0 };
  assert.ok(babyFor({ dollars: 2000 }).every(baby => !baby));
  assert.ok(babyFor({ dollars: 3000 }).every(baby => baby.money === -5000));
  assert.ok(babyFor({ dollars: 3000, lifeMs: 60_000 }).every(baby => baby.money === -5000));
  assert.ok(babyFor({ dollars: 0, marriage, family: { spouse: 1, kid: 0, dog: 0, cat: 0 } }).filter(Boolean).every(baby => baby.money === 0));
});

test('divorce is only offered to the married, and takes the spouse and leaves alimony', () => {
  const runs = runsOffered(option => option.leaver);
  assert.ok(runs.length > 20);
  for (const run of runs) {
    assert.equal(run.family.spouse, 1);
    const side = sideWith(run, option => option.leaver);
    assert.ok(run.pair[side].income < 0);
    run.timeLeftMs = 9_000;
    run.children = []; // so that nobody growing up changes the income too
    const incomeAfter = run.income + run.pair[side].income;
    pick(run, side);
    assert.equal(run.income, incomeAfter);
    assert.equal(run.family.spouse, 0);
    assert.equal(run.marriage, null);
  }
});

test('a new marriage raises the stakes of time most, and wears off', () => {
  const run = runsOffered(option => option.member === 'spouse')[0];
  pick(run, sideWith(run, option => option.member === 'spouse'));
  const onTheWeddingDay = familyStakes({ ...run, children: [], family: { ...run.family, dog: 0, cat: 0 } });
  const later = familyStakes({ ...run, marriage: { picks: 20, babies: 0 }, children: [], family: { ...run.family, dog: 0, cat: 0 } });
  assert.deepEqual(onTheWeddingDay, { gain: 1.5, cost: 1.5 });
  assert.ok(later.gain < 1.25 && later.cost < 1.25);
});

/** A run in which one child has just grown up under these settings, and the income that pick should leave. */
function growOneChild(chances) {
  const settings = { ...DEFAULT_SETTINGS, childhood: 1, ...chances };
  const run = SEEDS.map(seed => runOffered(seed, option => option.member === 'kid', settings)).find(Boolean);
  run.timeLeftMs = 9_000;
  pick(run, sideWith(run, option => option.member === 'kid'));
  const [child] = run.children;
  const cost = child.income;
  assert.equal(child.outcome, null);
  assert.ok(cost < 0);
  const side = longerSide(run);
  const incomeIfStillCosting = run.income + run.pair[side].income;
  pick(run, side);
  return { run, child, cost, incomeIfStillCosting };
}

test('children raise the stakes less as they grow, and then only help or only harm, whatever they cost', () => {
  for (const dependent of [0, 100]) {
    assert.equal(growOneChild({ goodkid: 100, dependent }).child.outcome, 'good');
    assert.equal(growOneChild({ goodkid: 0, dependent }).child.outcome, 'bad');
  }
  const stakesWith = child => familyStakes({ ...createRun(1), children: [{ income: 0, ...child }] });
  const newborn = stakesWith({ picks: 0, outcome: null }), older = stakesWith({ picks: 6, outcome: null });
  assert.ok(newborn.gain > older.gain && newborn.cost > older.cost && older.gain > 1);
  const good = stakesWith({ picks: 8, outcome: 'good' }), bad = stakesWith({ picks: 8, outcome: 'bad' });
  assert.ok(good.gain > 1 && good.cost === 1);
  assert.ok(bad.cost > 1 && bad.gain === 1);
});

test('an independent grown child stops costing money, and a dependent one goes on', () => {
  const independent = growOneChild({ dependent: 0 });
  assert.equal(independent.run.income, independent.incomeIfStillCosting - independent.cost);
  assert.equal(independent.child.income, 0);
  const dependent = growOneChild({ dependent: 100 });
  assert.equal(dependent.run.income, dependent.incomeIfStillCosting);
  assert.equal(dependent.child.income, dependent.cost);
});

test('she can have one dog and one cat, never two of either', () => {
  const settings = { ...DEFAULT_SETTINGS, pet: 100 };
  const families = SEEDS.map(seed => {
    const run = createRun(seed, settings);
    while (!run.isDead) {
      assert.ok(!run.pair.some(({ member }) => (member === 'dog' || member === 'cat') && run.family[member]));
      pick(run, familySide(run));
      advanceTo(run, run.lifeMs + 300);
    }
    return run.family;
  });
  assert.ok(families.some(({ dog, cat }) => dog && cat));
});

test('there is always a side that can be survived when the pair is dealt', () => {
  for (const seed of SEEDS) {
    const run = createRun(seed, { ...DEFAULT_SETTINGS, goodkid: 100 });
    while (!run.isDead) {
      assert.ok(run.pair.some(({ seconds }) => run.timeLeftMs + seconds * 1000 > 0));
      pick(run, longerSide(run));
      advanceTo(run, run.lifeMs + 300);
    }
  }
});

test('nobody lives forever, even without spending any time thinking', () => {
  for (const seed of SEEDS.slice(0, 50)) {
    const run = createRun(seed);
    while (!run.isDead && run.picks < 5_000) {
      pick(run, familySide(run));
      advanceTo(run, run.lifeMs + 150);
    }
    assert.ok(run.isDead);
  }
});

test('the rules fingerprint is stable', () => {
  assert.equal(rulesFingerprint(), rulesFingerprint());
});
