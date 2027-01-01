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
 * A plain script, not a module, so index.html still opens with a double-click. Load heirs.js first.
 */
globalThis.RatRaceRules = (() => {
  'use strict';

  const Heirs = globalThis.RatRaceHeirs;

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
    { id: 'single', label: 'How often a baby is offered when single, with just enough money', value: 3, min: 0, max: 50, step: 1, format: percent },
    { id: 'singleprice', label: 'What a baby costs at once when single', value: 5000, min: 0, max: 20_000, step: 500, format: value => '$' + value },
    { id: 'singlemoney', label: 'Money you need for that offer', value: 2500, min: 0, max: 20_000, step: 500, format: value => '$' + value },
    { id: 'richsingle', label: 'How often a baby is offered when single and rich', value: 8, min: 0, max: 50, step: 1, format: percent },
    { id: 'richmoney', label: 'Money that counts as rich for that', value: 10_000, min: 0, max: 50_000, step: 500, format: value => '$' + value },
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
  const SIBLING_STAKE = .1;     // for good, like a pet

  /** How much time rewards have shrunk after the picks so far. Costs don't shrink, so nobody is immortal. */
  const rewardFade = run => wholePower(1 - run.settings.fade / 100 * run.nature.rewardFade, run.picks);

  const spouseStake = (run, picksMarried) =>
    SPOUSE_STAKE * wholePower(1 - run.settings.stale / 100 * run.nature.marriageFade, picksMarried);

  /** How many times bigger the family makes each gain and each cost of time right now. */
  function familyStakes(run) {
    const shared = (run.marriage ? spouseStake(run, run.marriage.picks) : 0)
      + (run.family.dog + run.family.cat) * PET_STAKE
      + run.siblings * SIBLING_STAKE
      + run.children.reduce((total, { outcome, picks }) =>
        outcome === null ? total + CHILD_STAKE * Math.max(0, 1 - picks / run.settings.childhood) : total, 0);
    const grown = wanted => GROWN_CHILD_STAKE * run.children.filter(({ outcome }) => outcome === wanted).length;
    const warmth = run.settings.warm / 100;
    return { gain: 1 + warmth * (shared + grown('good')), cost: 1 + warmth * (shared + grown('bad')) };
  }

  /** How many times bigger someone's own nature makes the time in an option. */
  function natureStakes({ nature, marriage }, { seconds, money }) {
    if (seconds > 0) return nature.timeGain * (marriage ? 1 : nature.timeGainSingle);
    return nature.timeCost * (money > 0 ? nature.moneyTimeCost : 1);
  }

  // ---- Expenses ----

  /**
   * What every pick adds or takes, whichever side is chosen: investments, minus the expenses.
   * Those are what the family costs, a basic cost of living that rises like all prices, and a
   * standard of living that follows the most money ever had and never goes down. An heir
   * starts with the parent's: the basic cost only rises again once prices have caught up with it.
   */
  function standingMoney(run) {
    const { living, lifestyle, grow } = run.settings;
    const basics = living * growthAfter(grow / 100, Math.max(run.inheritedExpensesMs, run.pricesStartMs + run.lifeMs));
    return run.income - Math.round((basics + run.mostDollars * lifestyle / 100) * run.nature.expenses);
  }

  // ---- Offers ----
  // An option is { money, seconds, income, stake, member, leaver }:
  // dollars now, seconds now, change in dollars per pick, change in what the family adds to the stakes
  // of time, who joins, who leaves. What both sides have in common, standingMoney, is not in it.

  const option = parts => ({ money: 0, seconds: 0, income: 0, stake: 0, member: null, leaver: null, ...parts });

  function rollerFor(run) {
    const { settings, nature } = run;
    const between = (low, high) => low + nextRandom(run) * (high - low);
    // By time lived, so mashing can't skip ahead to the big offers.
    const priceLevel = growthAfter(settings.grow / 100, run.pricesStartMs + run.lifeMs);
    return {
      between,
      chance: percentage => nextRandom(run) < percentage / 100,
      money: (low, high) => roundDollars(between(low, high) * priceLevel), // prices, and what things are worth
      pay: (low, high) => roundDollars(between(low, high) * priceLevel * nature.money * nature.ordinaryMoney), // offers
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
      ? option({ money: roll.pay(25, 95), seconds: roll.cost(.2, .8) })
      : option({ seconds: roll.gain(3, 5) });
  }

  function ringPair(run, roll, price) {
    const ring = option({ member: 'spouse', money: -price, seconds: roll.cost(1, 2), stake: SPOUSE_STAKE * run.settings.warm / 100 });
    return [ring, everydayOption(run, roll, 65)];
  }

  /** Having a baby alone has a flat price, which doesn't rise with the others. For a couple it only costs upkeep. */
  function babyPair(run, roll) {
    const baby = option({
      member: 'kid',
      money: run.marriage ? 0 : -run.settings.singleprice,
      seconds: roll.cost(.3, .8),
      income: upkeepOf(run.settings, roll.money(60, 110) / 10 * run.nature.babyCost),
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
      seconds: roll.cost(.3, 1) * run.nature.divorceCost,
      income: upkeepOf(run.settings, roll.money(60, 110) / 10 * run.nature.divorceCost),
      stake: -spouseStake(run, run.marriage.picks) * run.settings.warm / 100,
    });
    return [divorce, roll.chance(50)
      ? option({ seconds: -roundTenth(roll.between(2.5, 4)) })
      : option({ money: -roll.money(250, 500), seconds: roll.cost(.3, .8) })];
  }

  function assetPair(run, roll) {
    const income = dollars => Math.max(1, Math.round(dollars * run.settings.yield / 100));
    const { assetPrice } = run.nature;
    const worth = roll.money(60, 160);
    const price = roundDollars(worth * assetPrice);
    const seconds = roundTenth(roll.between(.5, 2.5));
    // Bought with money when you can afford it, otherwise (or half the time) with seconds.
    const isBoughtWithMoney = run.dollars >= price && roll.chance(50);
    const asset = isBoughtWithMoney
      ? option({ money: -price, seconds: roll.cost(.2, .6), income: income(worth / roll.between(7, 14)) })
      : option({ seconds: -seconds * assetPrice, income: income(seconds * roll.money(60, 110) / 12) });
    return [asset, everydayOption(run, roll, 50)];
  }

  function greedyPair(run, roll) {
    const cost = roundTenth(roll.between(.5, 3));
    const { money, bigMoney } = run.nature;
    const offer = option({ money: roundDollars(roll.money(40, 75) * (1 + cost) * money * bigMoney), seconds: -cost });
    return [offer, everydayOption(run, roll, 35)];
  }

  function plainPair(roll) {
    return roll.chance(70)
      ? [option({ money: roll.pay(20, 90), seconds: roll.cost(.2, .8) }), option({ seconds: roll.gain(3, 5) })]
      : [option({ money: roll.pay(50, 90), seconds: roll.cost(.6, 1.4) }), option({ money: roll.pay(10, 30), seconds: roll.gain(.5, 1.5) })];
  }

  /** One button is clearly bad, often with a tempting number on it. The other is plain money. */
  function trapPair(run, roll) {
    const kind = nextRandom(run);
    const trap = kind < .5 ? option({ money: roll.money(40, 110), seconds: -roundTenth(roll.between(2, 4)) })
      : kind < .75 ? option({ money: -roll.money(80, 200), seconds: .5 })
        : option({ seconds: -roundTenth(roll.between(1, 2.5)) });
    return [trap, option({ money: roll.money(30, 90), seconds: roll.cost(.2, .4) })];
  }

  /** Without a spouse: nothing below a certain amount of money, then a chance that rises evenly until she is rich. */
  function singleBabyChance({ settings, dollars }) {
    const { single, singlemoney, richsingle, richmoney } = settings;
    if (dollars < singlemoney) return 0;
    if (dollars >= richmoney) return richsingle;
    return single + (richsingle - single) * (dollars - singlemoney) / (richmoney - singlemoney);
  }

  /** Every baby with the same spouse makes the next one rarer. */
  function babyChance(run) {
    const { settings, marriage, nature } = run;
    const chance = marriage
      ? settings.baby * wholePower(1 - settings.babydrop / 100, marriage.babies)
      : singleBabyChance(run);
    return chance * nature.babyChance * nature.familyChance;
  }

  function familyPair(run, roll) {
    const SAFE_DIVORCE_MS = 3_000; // both sides cost time, so never when she is nearly dead
    const { settings, marriage, family, nature } = run;
    if (marriage) {
      if (run.timeLeftMs >= SAFE_DIVORCE_MS * familyStakes(run).cost && roll.chance(settings.divorce)) return divorcePair(run, roll);
    } else if (nature.canMarry && roll.chance(settings.ring * nature.familyChance)) {
      const price = settings.upkeep ? roundDollars(roll.money(80, 200) * settings.upkeep / 100) : 0;
      if (run.dollars >= price) return ringPair(run, roll, price);
    }
    if (roll.chance(babyChance(run))) return babyPair(run, roll);
    if (PETS.some(pet => !family[pet]) && roll.chance(settings.pet * nature.familyChance)) return petPair(run, roll);
    return null;
  }

  function regularPair(run, roll) {
    const { settings, nature } = run;
    const pair = familyPair(run, roll);
    if (pair) return pair;
    if (roll.chance(settings.asset * nature.assetChance)) return assetPair(run, roll);
    if (roll.chance(settings.greed * nature.bigMoneyChance)) return greedyPair(run, roll);
    return plainPair(roll);
  }

  /** Makes the time in an option as big as the family and her nature make it, so the button shows exactly what a pick does. */
  function raiseStakes(run, base) {
    const { gain, cost } = familyStakes(run);
    const isGain = base.seconds > 0;
    // At least a tenth, so that every choice moves the clock, but no more: a higher floor would let
    // a fast player with a big family live forever.
    const size = Math.max(.1, roundTenth(Math.abs(base.seconds) * (isGain ? gain : cost) * natureStakes(run, base)));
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

  /**
   * One life, ready for its first pick. `inherited` is what differs from a life that starts from nothing.
   * A run of several generations is several of these, each made from the one before by `inherit`.
   */
  function beginLife(inherited) {
    const run = {
      generation: 1,
      nature: Heirs.ORDINARY,               // what this person's trait and upbringing change, see heirs.js
      siblings: 0,
      pricesStartMs: 0,                     // prices and offers are as high as after living this long
      inheritedExpensesMs: 0,               // and the basic cost of living never lower than after this long
      lifeMs: 0,
      dollars: 0,
      mostDollars: 0,                       // the most the family ever had, which sets the standard of living
      income: 0,                            // dollars per pick from investments, minus family and alimony
      assets: [],                           // dollars per pick from each investment, in the order they were bought
      marriage: null,                       // { picks, babies } with the current spouse
      children: [],                         // { picks, income, outcome }: income is what they cost, outcome is null until grown, then 'good' or 'bad'
      family: { spouse: 0, kid: 0, dog: 0, cat: 0 },  // how many of each she has now
      picks: 0,
      isDead: false,
      pair: null,
      standing: 0,                          // what the next pick adds or takes, whichever side it is
      ...inherited,
    };
    run.timeLeftMs = START_MS * run.nature.startingTime;
    dealPair(run);
    return run;
  }

  const createRun = (seed, settings = DEFAULT_SETTINGS) => beginLife({ settings: { ...settings }, randomState: seed | 0 });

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
    if (chosen.income > 0) run.assets.push(chosen.income);
    if (run.marriage) run.marriage.picks++;
    ageChildren(run);
    changeFamily(run, chosen);
    dealPair(run);
    return chosen;
  }

  const estate = run => run.dollars;
  const ageAtDeath = lifeMs => 20 + Math.round(lifeMs / 1000);

  // ---- The next generation ----
  // How much of the parent's level an heir starts with. Prices follow a share of the time the parent's
  // prices had been rising, and not a fixed step back, or every generation would be richer without end.
  const PRICES_KEPT = { grown: .4, small: .25 };
  const EXPENSES_KEPT = { grown: 1, small: .9 };
  const STANDARD_KEPT = { grown: 1, small: .75 };

  /** What each child would start with, or an empty list when nobody can go on: she had no children, or nothing to leave. */
  function readWill(run) {
    if (!run.isDead || !run.children.length || run.dollars <= 0) return [];
    const draws = { randomState: run.randomState }; // a copy, so that reading the will twice gives the same will
    return Heirs.writeWill(run, () => nextRandom(draws));
  }

  /** The life of the child that was born as number `child` (from 0), or null if that child can't take over. */
  function inherit(run, child) {
    const heir = readWill(run)[child];
    if (!heir) return null;
    const age = heir.upbringing === 'child' ? 'small' : 'grown';
    const assets = heir.assets.map(index => run.assets[index]);
    const pricesEndMs = run.pricesStartMs + run.lifeMs;
    return beginLife({
      settings: run.settings,
      randomState: (run.randomState + Math.imul(child + 1, 0x9E3779B1)) | 0, // every child has a fate of their own
      generation: run.generation + 1,
      nature: Heirs.natureOf(heir.trait, heir.upbringing),
      siblings: heir.siblings,
      pricesStartMs: Math.round(pricesEndMs * PRICES_KEPT[age]),
      inheritedExpensesMs: Math.round(Math.max(run.inheritedExpensesMs, pricesEndMs) * EXPENSES_KEPT[age]),
      dollars: heir.dollars,
      mostDollars: Math.max(Math.round(run.mostDollars * STANDARD_KEPT[age]), heir.dollars),
      income: assets.reduce((total, income) => total + income, 0),
      assets,
    });
  }

  /** Plays one life by its log, [[milliseconds since the first pick, side], ...]. Returns whether that was possible. */
  function playLog(run, log) {
    let previousMs = 0;
    for (const [atMs, side] of log) {
      if (atMs < previousMs) return false;
      previousMs = atMs;
      advanceTo(run, atMs);
      if (!pick(run, side)) return false;
    }
    advanceTo(run, Number.MAX_SAFE_INTEGER);
    return true;
  }

  /**
   * Plays a finished run again from its lives: [{ child, picks }, ...]. `child` is which child of the last
   * one this is, and is ignored for the first life. Returns the dead run of every life, or null if the
   * log could not have come from a real run.
   */
  function replay(seed, lives) {
    const runs = [];
    for (const { child, picks } of lives) {
      const run = runs.length ? inherit(runs.at(-1), child) : createRun(seed);
      if (!run || !playLog(run, picks)) return null;
      runs.push(run);
    }
    return runs;
  }

  /**
   * A short code that changes whenever the rules or their numbers change, found by playing a
   * fixed set of runs. The game and server compare codes, so scores from different rules never mix.
   */
  function rulesFingerprint() {
    const SAMPLE_RUNS = 40;
    const SAMPLE_GENERATIONS = 3;
    let hash = 0x811C9DC5;
    const absorb = text => {
      for (let index = 0; index < text.length; index++) {
        hash = Math.imul(hash ^ text.charCodeAt(index), 0x01000193);
      }
    };
    for (let seed = 1; seed <= SAMPLE_RUNS; seed++) {
      let run = createRun(seed);
      while (run && run.generation <= SAMPLE_GENERATIONS) {
        for (let turn = 0; !run.isDead; turn++) {
          absorb(JSON.stringify(run.pair));
          const newChild = run.pair.findIndex(({ member }) => member === 'kid');
          pick(run, newChild >= 0 ? newChild : (seed + turn * turn) % 3 ? 0 : 1);
          advanceTo(run, run.lifeMs + 300 + seed * 20);
        }
        absorb(`${run.dollars},${run.lifeMs},${run.picks}`);
        absorb(JSON.stringify(readWill(run)));
        run = inherit(run, seed % Math.max(1, run.children.length));
      }
    }
    absorb(JSON.stringify([Heirs.TRAITS, Heirs.UPBRINGINGS])); // in case no sample run used all of them
    return (hash >>> 0).toString(36);
  }

  return {
    KNOBS, DEFAULT_SETTINGS,
    createRun, advanceTo, pick, readWill, inherit, replay, familyStakes, babyChance, estate, ageAtDeath, rulesFingerprint,
  };
})();
