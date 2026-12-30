/*
 * The rules of Rat Race. The game and the leaderboard server both run this exact file:
 * the server replays a player's picks through it to work out the score for itself.
 *
 * For a replay to match, everything here must be deterministic:
 * - randomness comes only from the run's seed, never Math.random;
 * - time is whole milliseconds and money whole dollars, so it makes no difference how
 *   often the screen refreshes;
 * - no Math.pow, whose last digits differ between browsers.
 *
 * A plain script, not a module, so index.html still opens with a double-click.
 */
globalThis.RatRaceRules = (() => {
  'use strict';

  const START_MS = 10_000;
  const PETS = ['dog', 'cat'];

  // Every tunable number lives here.
  const percent = value => value + '%';
  const KNOBS = [
    { id: 'cap', label: 'Most time you can hold', value: 10, min: 10, max: 30, step: 1, format: value => value + 's' },
    { id: 'fade', label: 'Time rewards shrink per pick', value: 2, min: 0, max: 6, step: .5, format: percent },
    { id: 'rush', label: 'How much time ordinary choices cost', value: 100, min: 0, max: 300, step: 25, format: percent },
    { id: 'living', label: 'Basic expenses per pick at the start', value: 14, min: 0, max: 60, step: 1, format: value => '$' + value },
    { id: 'lifestyle', label: 'Expenses per pick, as a share of the most money ever had', value: 2, min: 0, max: 10, step: .5, format: percent },
    { id: 'grow', label: 'Money grows per second lived', value: 7, min: 0, max: 15, step: 1, format: percent },
    { id: 'trap', label: 'How often one button is a trap', value: 0, min: 0, max: 60, step: 5, format: percent },
    { id: 'ring', label: 'How often a ring is offered when single', value: 15, min: 0, max: 100, step: 5, format: percent },
    { id: 'stale', label: 'A spouse\'s effect on time shrinks per pick', value: 5, min: 0, max: 20, step: 1, format: percent },
    { id: 'divorce', label: 'How often divorce comes up in a marriage', value: 6, min: 0, max: 50, step: 1, format: percent },
    { id: 'baby', label: 'How often a baby is offered to newlyweds', value: 30, min: 0, max: 100, step: 5, format: percent },
    { id: 'babydrop', label: 'Each baby with a spouse makes the next rarer by', value: 50, min: 0, max: 100, step: 5, format: percent },
    { id: 'single', label: 'How often a baby is offered when single', value: 8, min: 0, max: 50, step: 1, format: percent },
    { id: 'childhood', label: 'How long a child takes to grow up', value: 8, min: 1, max: 30, step: 1, format: value => value + ' picks' },
    { id: 'goodkid', label: 'How often a child turns out well', value: 60, min: 0, max: 100, step: 5, format: percent },
    { id: 'dependent', label: 'How often a grown child still costs money', value: 35, min: 0, max: 100, step: 5, format: percent },
    { id: 'pet', label: 'How often a dog or cat is offered', value: 5, min: 0, max: 50, step: 1, format: percent },
    { id: 'warm', label: 'How much family raises the stakes of time', value: 100, min: 0, max: 300, step: 25, format: percent },
    { id: 'upkeep', label: 'What family costs', value: 60, min: 0, max: 300, step: 10, format: percent },
    { id: 'asset', label: 'How often an asset is offered', value: 40, min: 0, max: 100, step: 5, format: percent },
    { id: 'yield', label: 'How well assets pay', value: 150, min: 25, max: 300, step: 25, format: percent },
    { id: 'greed', label: 'How often big money costs a lot of time', value: 55, min: 0, max: 100, step: 5, format: percent },
  ];
  const DEFAULT_SETTINGS = Object.freeze({
    fatal: true,
    ...Object.fromEntries(KNOBS.map(knob => [knob.id, knob.value])),
  });

  // ---- Deterministic numbers ----

  /** The next random number from 0 up to 1 (mulberry32). Advances the run's generator. */
  function nextRandom(run) {
    run.randomState = (run.randomState + 0x6D2B79F5) | 0;
    let mixed = run.randomState;
    mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  }

  function wholePower(base, exponent) {
    let result = 1;
    for (let step = 0; step < exponent; step++) result *= base;
    return result;
  }

  /** Compound growth. Runs straight between whole seconds, within 0.1% of the true curve. */
  function growthAfter(rate, elapsedMs) {
    const wholeSeconds = Math.floor(elapsedMs / 1000);
    const partOfSecond = (elapsedMs % 1000) / 1000;
    return wholePower(1 + rate, wholeSeconds) * (1 + rate * partOfSecond);
  }

  const roundDollars = value =>
    value < 100 ? Math.max(5, Math.round(value / 5) * 5)
      : value < 1000 ? Math.round(value / 10) * 10
        : Math.round(value / 100) * 100;
  const roundTenth = value => Math.round(value * 10) / 10;

  // ---- Family raises the stakes ----
  // Everyone makes gains and costs of time bigger, by these shares. It wears off as a marriage gets
  // old and as children grow.
  const SPOUSE_STAKE = .5;      // on the wedding day
  const CHILD_STAKE = .3;       // at birth, gone when they are grown
  const GROWN_CHILD_STAKE = .1; // for good: on gains if they turned out well, on costs if badly
  const PET_STAKE = .1;

  /** How much time rewards have shrunk after the picks so far. Costs don't shrink, so nobody is immortal. */
  const rewardFade = run => wholePower(1 - run.settings.fade / 100, run.picks);

  const spouseStake = (run, picksMarried) => SPOUSE_STAKE * wholePower(1 - run.settings.stale / 100, picksMarried);

  /** How many times bigger the family makes each gain and each cost of time right now. */
  function familyStakes(run) {
    const shared = (run.marriage ? spouseStake(run, run.marriage.picks) : 0)
      + (run.family.dog + run.family.cat) * PET_STAKE
      + run.children.reduce((total, { outcome, picks }) =>
        outcome === null ? total + CHILD_STAKE * Math.max(0, 1 - picks / run.settings.childhood) : total, 0);
    const grown = wanted => GROWN_CHILD_STAKE * run.children.filter(({ outcome }) => outcome === wanted).length;
    const warmth = run.settings.warm / 100;
    return { gain: 1 + warmth * (shared + grown('good')), cost: 1 + warmth * (shared + grown('bad')) };
  }

  // ---- Expenses ----

  /**
   * What every pick adds or takes, whichever side is chosen: investments, minus the expenses.
   * Those are what the family costs, a basic cost of living that rises like all prices, and a
   * standard of living that follows the most money ever had and never goes down.
   */
  function standingMoney(run) {
    const { living, lifestyle, grow } = run.settings;
    const basics = living * growthAfter(grow / 100, run.lifeMs);
    return run.income - Math.round(basics + run.mostDollars * lifestyle / 100);
  }

  // ---- Offers ----
  // An option is { money, seconds, income, stake, member, leaver }:
  // dollars now, seconds now, change in dollars per pick, change in what the family adds to the stakes
  // of time, who joins, who leaves. What both sides have in common, standingMoney, is not in it.

  const option = parts => ({ money: 0, seconds: 0, income: 0, stake: 0, member: null, leaver: null, ...parts });

  function rollerFor(run) {
    const { settings } = run;
    const between = (low, high) => low + nextRandom(run) * (high - low);
    return {
      between,
      chance: percentage => nextRandom(run) < percentage / 100,
      // By time lived, so mashing can't skip ahead to the big offers.
      money: (low, high) => roundDollars(between(low, high) * growthAfter(settings.grow / 100, run.lifeMs)),
      gain: (low, high) => between(low, high) * rewardFade(run), // rounded by raiseStakes
      cost: (low, high) => -roundTenth(between(low, high) * settings.rush / 100),
    };
  }

  /** Dollars per pick that someone costs, scaled by the family cost setting. */
  const upkeepOf = (settings, dollars) =>
    -Math.max(settings.upkeep ? 1 : 0, Math.round(dollars * settings.upkeep / 100));

  /** The ordinary alternative to a special offer. Always time when she is about to die. */
  function everydayOption(run, roll, moneyChance) {
    const LIFELINE_MS = 2_000;
    const isMoney = roll.chance(moneyChance) && run.timeLeftMs >= LIFELINE_MS * familyStakes(run).cost;
    return isMoney
      ? option({ money: roll.money(25, 95), seconds: roll.cost(.2, .8) })
      : option({ seconds: roll.gain(3, 5) });
  }

  function ringPair(run, roll, price) {
    const ring = option({ member: 'spouse', money: -price, seconds: roll.cost(1, 2), stake: SPOUSE_STAKE * run.settings.warm / 100 });
    return [ring, everydayOption(run, roll, 65)];
  }

  function babyPair(run, roll) {
    const baby = option({
      member: 'kid',
      seconds: roll.cost(.3, .8),
      income: upkeepOf(run.settings, roll.money(60, 110) / 10),
      stake: CHILD_STAKE * run.settings.warm / 100,
    });
    return [baby, everydayOption(run, roll, 65)];
  }

  /** A dog or a cat. They work the same way, and she can have one of each. */
  function petPair(run, roll) {
    const missing = PETS.filter(pet => !run.family[pet]);
    const pet = option({
      member: missing[Math.floor(nextRandom(run) * missing.length)],
      seconds: roll.cost(.2, .5),
      income: upkeepOf(run.settings, roll.money(20, 40) / 10),
      stake: PET_STAKE * run.settings.warm / 100,
    });
    return [pet, everydayOption(run, roll, 65)];
  }

  /**
   * Two losses. Divorce is the smaller one now and leaves alimony for the rest of the run, but
   * it brings back the chance of babies and of a new spouse. The other is one bigger loss.
   */
  function divorcePair(run, roll) {
    const divorce = option({
      leaver: 'spouse',
      seconds: roll.cost(.3, 1),
      income: upkeepOf(run.settings, roll.money(60, 110) / 10),
      stake: -spouseStake(run, run.marriage.picks) * run.settings.warm / 100,
    });
    return [divorce, roll.chance(50)
      ? option({ seconds: -roundTenth(roll.between(2.5, 4)) })
      : option({ money: -roll.money(250, 500), seconds: roll.cost(.3, .8) })];
  }

  function assetPair(run, roll) {
    const income = dollars => Math.max(1, Math.round(dollars * run.settings.yield / 100));
    const price = roll.money(60, 160);
    const seconds = roundTenth(roll.between(.5, 2.5));
    // Bought with money when you can afford it, otherwise (or half the time) with seconds.
    const isBoughtWithMoney = run.dollars >= price && roll.chance(50);
    const asset = isBoughtWithMoney
      ? option({ money: -price, seconds: roll.cost(.2, .6), income: income(price / roll.between(7, 14)) })
      : option({ seconds: -seconds, income: income(seconds * roll.money(60, 110) / 12) });
    return [asset, everydayOption(run, roll, 50)];
  }

  function greedyPair(run, roll) {
    const cost = roundTenth(roll.between(.5, 3));
    const bigMoney = option({ money: roundDollars(roll.money(40, 75) * (1 + cost)), seconds: -cost });
    return [bigMoney, everydayOption(run, roll, 35)];
  }

  function plainPair(roll) {
    return roll.chance(70)
      ? [option({ money: roll.money(20, 90), seconds: roll.cost(.2, .8) }), option({ seconds: roll.gain(3, 5) })]
      : [option({ money: roll.money(50, 90), seconds: roll.cost(.6, 1.4) }), option({ money: roll.money(10, 30), seconds: roll.gain(.5, 1.5) })];
  }

  /** One button is clearly bad, often with a tempting number on it. The other is plain money. */
  function trapPair(run, roll) {
    const kind = nextRandom(run);
    const trap = kind < .5 ? option({ money: roll.money(40, 110), seconds: -roundTenth(roll.between(2, 4)) })
      : kind < .75 ? option({ money: -roll.money(80, 200), seconds: .5 })
        : option({ seconds: -roundTenth(roll.between(1, 2.5)) });
    return [trap, option({ money: roll.money(30, 90), seconds: roll.cost(.2, .4) })];
  }

  /** Every baby with the same spouse makes the next one rarer. Single people have a small, steady chance. */
  function babyChance({ settings, marriage }) {
    return marriage
      ? settings.baby * wholePower(1 - settings.babydrop / 100, marriage.babies)
      : settings.single;
  }

  function familyPair(run, roll) {
    const SAFE_DIVORCE_MS = 3_000; // both sides cost time, so never when she is nearly dead
    const { settings, marriage, family } = run;
    if (marriage) {
      if (run.timeLeftMs >= SAFE_DIVORCE_MS * familyStakes(run).cost && roll.chance(settings.divorce)) return divorcePair(run, roll);
    } else if (roll.chance(settings.ring)) {
      const price = settings.upkeep ? roundDollars(roll.money(80, 200) * settings.upkeep / 100) : 0;
      if (run.dollars >= price) return ringPair(run, roll, price);
    }
    if (roll.chance(babyChance(run))) return babyPair(run, roll);
    if (PETS.some(pet => !family[pet]) && roll.chance(settings.pet)) return petPair(run, roll);
    return null;
  }

  function regularPair(run, roll) {
    const { settings } = run;
    const pair = familyPair(run, roll);
    if (pair) return pair;
    if (roll.chance(settings.asset)) return assetPair(run, roll);
    if (roll.chance(settings.greed)) return greedyPair(run, roll);
    return plainPair(roll);
  }

  /** Makes the time in an option as big as the family makes it, so the button shows exactly what a pick does. */
  function raiseStakes(run, base) {
    const { gain, cost } = familyStakes(run);
    const isGain = base.seconds > 0;
    // At least a tenth, so that every choice moves the clock, but no more: a higher floor would let
    // a fast player with a big family live forever.
    const size = Math.max(.1, roundTenth(Math.abs(base.seconds) * (isGain ? gain : cost)));
    return { ...base, seconds: isGain ? size : -size };
  }

  function dealPair(run) {
    const roll = rollerFor(run);
    const regular = regularPair(run, roll);
    const pair = roll.chance(run.settings.trap) ? trapPair(run, roll) : regular;
    const [left, right] = roll.chance(50) ? pair : pair.reverse();
    run.pair = [raiseStakes(run, left), raiseStakes(run, right)];
    run.standing = standingMoney(run);
  }

  // ---- A run ----

  function createRun(seed, settings = DEFAULT_SETTINGS) {
    const run = {
      settings: { ...settings },
      randomState: seed | 0,
      timeLeftMs: START_MS,
      lifeMs: 0,
      dollars: 0,
      mostDollars: 0,                       // the most she ever had, which sets her standard of living
      income: 0,                            // dollars per pick from investments, minus family and alimony
      marriage: null,                       // { picks, babies } with the current spouse
      children: [],                         // { picks, income, outcome }: income is what they cost, outcome is null until grown, then 'good' or 'bad'
      family: { spouse: 0, kid: 0, dog: 0, cat: 0 },  // how many of each she has now
      picks: 0,
      isDead: false,
      pair: null,
      standing: 0,                          // what the next pick adds or takes, whichever side it is
    };
    dealPair(run);
    return run;
  }

  /** Lets the clock run until `lifeMs` milliseconds after the first pick, or until she dies. */
  function advanceTo(run, lifeMs) {
    if (run.isDead) return;
    const passed = Math.min(lifeMs - run.lifeMs, run.timeLeftMs);
    if (passed <= 0) return;
    run.lifeMs += passed;
    run.timeLeftMs -= passed;
    if (run.timeLeftMs === 0) run.isDead = true;
  }

  /** One pick older. Those who grow up turn out well or badly, and separately may go on costing money. */
  function ageChildren(run) {
    for (const child of run.children) {
      if (child.outcome !== null || ++child.picks < run.settings.childhood) continue;
      child.outcome = nextRandom(run) < run.settings.goodkid / 100 ? 'good' : 'bad';
      const isIndependent = nextRandom(run) >= run.settings.dependent / 100;
      if (isIndependent) {
        run.income -= child.income;
        child.income = 0;
      }
    }
  }

  function changeFamily(run, { member, leaver, income }) {
    if (member) run.family[member]++;
    if (leaver) run.family[leaver]--;
    if (leaver === 'spouse') run.marriage = null;
    if (member === 'spouse') run.marriage = { picks: 0, babies: 0 };
    if (member === 'kid') {
      run.children.push({ picks: 0, income, outcome: null });
      if (run.marriage) run.marriage.babies++;
    }
  }

  /** Takes the option on one side (0 or 1). Returns it, or null if she is already dead. */
  function pick(run, side) {
    if (run.isDead) return null;
    const chosen = run.pair[side];
    const chosenMs = Math.round(chosen.seconds * 1000);
    const isFatal = run.timeLeftMs + chosenMs <= 0;
    run.picks++;
    run.dollars += run.standing;
    if (!isFatal || run.settings.fatal) run.dollars += chosen.money;
    run.mostDollars = Math.max(run.mostDollars, run.dollars);
    if (isFatal) {
      run.timeLeftMs = 0;
      run.isDead = true;
      return chosen;
    }
    run.timeLeftMs = Math.min(run.settings.cap * 1000, run.timeLeftMs + chosenMs);
    run.income += chosen.income;
    if (run.marriage) run.marriage.picks++;
    ageChildren(run);
    changeFamily(run, chosen);
    dealPair(run);
    return chosen;
  }

  const estate = run => run.dollars;
  const ageAtDeath = lifeMs => 20 + Math.round(lifeMs / 1000);

  /**
   * Plays a finished run again from its log: [[milliseconds since the first pick, side], ...].
   * Returns the dead run, or null if the log could not have come from a real run.
   */
  function replay(seed, log) {
    const run = createRun(seed);
    let previousMs = 0;
    for (const [atMs, side] of log) {
      if (atMs < previousMs) return null;
      previousMs = atMs;
      advanceTo(run, atMs);
      if (!pick(run, side)) return null;
    }
    advanceTo(run, Number.MAX_SAFE_INTEGER);
    return run;
  }

  /**
   * A short code that changes whenever the rules or their numbers change, found by playing a
   * fixed set of runs. The game and server compare codes, so scores from different rules never mix.
   */
  function rulesFingerprint() {
    const SAMPLE_RUNS = 40;
    let hash = 0x811C9DC5;
    const absorb = text => {
      for (let index = 0; index < text.length; index++) {
        hash = Math.imul(hash ^ text.charCodeAt(index), 0x01000193);
      }
    };
    for (let seed = 1; seed <= SAMPLE_RUNS; seed++) {
      const run = createRun(seed);
      for (let turn = 0; !run.isDead; turn++) {
        absorb(JSON.stringify(run.pair));
        pick(run, (seed + turn * turn) % 3 ? 0 : 1);
        advanceTo(run, run.lifeMs + 300 + seed * 20);
      }
      absorb(`${run.dollars},${run.lifeMs},${run.picks}`);
    }
    return (hash >>> 0).toString(36);
  }

  return {
    KNOBS, DEFAULT_SETTINGS,
    createRun, advanceTo, pick, replay, familyStakes, babyChance, estate, ageAtDeath, rulesFingerprint,
  };
})();
