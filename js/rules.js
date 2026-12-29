/*
 * The rules of Rat Race. The game and the leaderboard server both run this exact file:
 * the server replays a player's picks through it to work out the score for itself.
 *
 * For a replay to match, everything here must be deterministic:
 * - randomness comes only from the run's seed, never Math.random;
 * - time is whole milliseconds and money whole thousandths of a dollar, so it makes no
 *   difference how often the screen refreshes;
 * - no Math.pow, whose last digits differ between browsers.
 *
 * A plain script, not a module, so index.html still opens with a double-click.
 */
globalThis.RatRaceRules = (() => {
  'use strict';

  const START_MS = 10_000;
  const MAX_KIDS = 6;
  const WIFE_GIFT = .3; // seconds on every later pick, for as long as she stays

  // Every tunable number lives here.
  const percent = value => value + '%';
  const KNOBS = [
    { id: 'cap', label: 'Most time you can hold', value: 10, min: 10, max: 30, step: 1, format: value => value + 's' },
    { id: 'fade', label: 'Time rewards shrink per pick', value: 2, min: 0, max: 6, step: .5, format: percent },
    { id: 'grow', label: 'Money grows per second lived', value: 7, min: 0, max: 15, step: 1, format: percent },
    { id: 'trap', label: 'How often one button is a trap', value: 0, min: 0, max: 60, step: 5, format: percent },
    { id: 'family', label: 'How often family is offered', value: 30, min: 0, max: 100, step: 5, format: percent },
    { id: 'warm', label: 'How much time family gives', value: 100, min: 0, max: 300, step: 25, format: percent },
    { id: 'upkeep', label: 'What family costs', value: 100, min: 0, max: 300, step: 25, format: percent },
    { id: 'divorce', label: 'How often divorce comes up in a marriage', value: 5, min: 0, max: 50, step: 1, format: percent },
    { id: 'asset', label: 'How often an asset is offered', value: 40, min: 0, max: 100, step: 5, format: percent },
    { id: 'yield', label: 'How well assets pay', value: 100, min: 25, max: 300, step: 25, format: percent },
    { id: 'greed', label: 'How often a button costs time', value: 55, min: 0, max: 100, step: 5, format: percent },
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

  // ---- Offers ----
  // An option is { money, seconds, income, member, leaver, gift }:
  // dollars now, seconds now, dollars per second, who joins, who leaves, and the seconds that
  // adds to (or takes from) every later pick.

  const option = parts => ({ money: 0, seconds: 0, income: 0, member: null, leaver: null, gift: 0, ...parts });

  function rollerFor(run) {
    const { settings } = run;
    const between = (low, high) => low + nextRandom(run) * (high - low);
    return {
      between,
      chance: probability => nextRandom(run) < probability,
      // By time lived, so mashing can't skip ahead to the big offers.
      money: (low, high) => roundDollars(between(low, high) * growthAfter(settings.grow / 100, run.lifeMs)),
      seconds: (low, high) => Math.max(.2, roundTenth(between(low, high) * giftFade(run))),
    };
  }

  /** How much time rewards have shrunk after the picks so far. */
  const giftFade = run => wholePower(1 - run.settings.fade / 100, run.picks);

  /** Dollars per second that someone costs, scaled by the family cost setting. */
  const upkeepOf = (settings, dollars) =>
    -Math.max(settings.upkeep ? 1 : 0, Math.round(dollars * settings.upkeep / 100));

  function relativeOffer(run, roll) {
    const { settings, family } = run;
    const candidates = [];
    const ringPrice = roundDollars(roll.money(80, 200) * settings.upkeep / 100);
    if (!family.wife && run.milliDollars >= ringPrice * 1000) candidates.push('wife', 'wife');
    if (family.kid < MAX_KIDS) candidates.push('kid', 'kid');
    if (!family.dog) candidates.push('dog');
    if (!candidates.length) return null;

    const member = candidates[Math.floor(nextRandom(run) * candidates.length)];
    const warmth = settings.warm / 100;
    if (member === 'wife') return option({ member, money: settings.upkeep ? -ringPrice : 0, gift: WIFE_GIFT * warmth });
    if (member === 'kid') return option({ member, gift: .25 * warmth, income: upkeepOf(settings, roll.money(60, 110) / 10) });
    return option({ member, gift: .1 * warmth, income: upkeepOf(settings, roll.money(20, 40) / 10) });
  }

  /**
   * Two bad options. Divorce is the smaller loss now, but the alimony and the lost time go on for
   * the rest of the run. The other is one bigger loss: of time, or of money when losing that much
   * time could leave no way to survive the pair.
   */
  function divorcePair(run, roll) {
    const SPARE_MS = 2_000; // to read the pair and still survive it
    const { settings } = run;
    const divorce = option({
      leaver: 'wife',
      seconds: -roundTenth(roll.between(.3, 1)),
      income: upkeepOf(settings, roll.money(60, 110) / 10),
      gift: -WIFE_GIFT * settings.warm / 100,
    });
    const lostSeconds = roundTenth(roll.between(4, 6));
    const canLoseTime = run.timeLeftMs >= lostSeconds * 1000 + SPARE_MS;
    return [divorce, canLoseTime && roll.chance(.5)
      ? option({ seconds: -lostSeconds })
      : option({ money: -roll.money(400, 800) })];
  }

  function familyPair(relative, roll) {
    return [relative, roll.chance(.65)
      ? option({ money: roll.money(30, 100) })
      : option({ seconds: roll.seconds(1, 3) })];
  }

  function assetPair(run, roll) {
    const income = dollars => Math.max(1, Math.round(dollars * run.settings.yield / 100));
    const price = roll.money(60, 160);
    const seconds = roundTenth(roll.between(.5, 2.5));
    // Bought with money when you can afford it, otherwise (or half the time) with seconds.
    const isBoughtWithMoney = run.milliDollars >= price * 1000 && roll.chance(.5);
    const asset = isBoughtWithMoney
      ? option({ money: -price, income: income(price / roll.between(5, 10)) })
      : option({ seconds: -seconds, income: income(seconds * roll.money(60, 110) / 8) });
    return [asset, roll.chance(.5)
      ? option({ money: roll.money(20, 90) })
      : option({ seconds: roll.seconds(1, 3) })];
  }

  function greedyPair(roll) {
    const cost = roundTenth(roll.between(.5, 3));
    const bigMoney = option({ money: roundDollars(roll.money(40, 75) * (1 + cost)), seconds: -cost });
    return [bigMoney, roll.chance(.65)
      ? option({ seconds: roll.seconds(1, 3) })
      : option({ money: roll.money(20, 50) })];
  }

  function plainPair(roll) {
    return roll.chance(.7)
      ? [option({ money: roll.money(20, 90) }), option({ seconds: roll.seconds(.8, 3) })]
      : [option({ money: roll.money(50, 90) }), option({ money: roll.money(10, 30), seconds: roll.seconds(.5, 1.5) })];
  }

  /** One button is clearly bad, often with a tempting number on it. The other is plain money. */
  function trapPair(run, roll) {
    const kind = nextRandom(run);
    const trap = kind < .5 ? option({ money: roll.money(40, 110), seconds: -roundTenth(roll.between(2, 4)) })
      : kind < .75 ? option({ money: -roll.money(80, 200), seconds: .5 })
        : option({ seconds: -roundTenth(roll.between(1, 2.5)) });
    return [trap, option({ money: roll.money(30, 90) })];
  }

  function regularPair(run, roll) {
    const { settings } = run;
    if (run.family.wife && roll.chance(settings.divorce / 100)) return divorcePair(run, roll);
    const relative = roll.chance(settings.family / 100) ? relativeOffer(run, roll) : null;
    if (relative) return familyPair(relative, roll);
    if (roll.chance(settings.asset / 100)) return assetPair(run, roll);
    if (roll.chance(settings.greed / 100)) return greedyPair(roll);
    return plainPair(roll);
  }

  function dealPair(run) {
    const roll = rollerFor(run);
    const regular = regularPair(run, roll);
    const pair = roll.chance(run.settings.trap / 100) ? trapPair(run, roll) : regular;
    run.pair = roll.chance(.5) ? pair : pair.reverse();
  }

  // ---- A run ----

  function createRun(seed, settings = DEFAULT_SETTINGS) {
    const run = {
      settings: { ...settings },
      randomState: seed | 0,
      timeLeftMs: START_MS,
      lifeMs: 0,
      milliDollars: 0,
      income: 0,
      gift: 0,
      family: { wife: 0, kid: 0, dog: 0 },
      picks: 0,
      isDead: false,
      pair: null,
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
    run.milliDollars += run.income * passed;
    if (run.timeLeftMs === 0) run.isDead = true;
  }

  /** Takes the option on one side (0 or 1). Returns it, or null if she is already dead. */
  function pick(run, side) {
    if (run.isDead) return null;
    const chosen = run.pair[side];
    const chosenMs = Math.round(chosen.seconds * 1000);
    const isFatal = run.timeLeftMs + chosenMs <= 0;
    run.picks++;
    if (!isFatal || run.settings.fatal) run.milliDollars += chosen.money * 1000;
    if (isFatal) {
      run.timeLeftMs = 0;
      run.isDead = true;
      return chosen;
    }
    run.timeLeftMs += Math.round(run.gift * giftFade(run) * 1000);
    run.income += chosen.income;
    run.gift += chosen.gift;
    if (chosen.member) run.family[chosen.member]++;
    if (chosen.leaver) run.family[chosen.leaver]--;
    run.timeLeftMs = Math.min(run.settings.cap * 1000, run.timeLeftMs + chosenMs);
    dealPair(run);
    return chosen;
  }

  const estate = run => Math.floor(run.milliDollars / 1000);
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
      absorb(`${run.milliDollars},${run.lifeMs},${run.picks}`);
    }
    return (hash >>> 0).toString(36);
  }

  return {
    KNOBS, DEFAULT_SETTINGS,
    createRun, advanceTo, pick, replay, giftFade, estate, ageAtDeath, rulesFingerprint,
  };
})();
