/*
 * Who can take over when someone dies: what their upbringing and trait change, and what the will leaves them.
 * Run by both the game and the leaderboard server, like rules.js, so everything here must be deterministic too.
 */
globalThis.RatRaceHeirs = (() => {
  'use strict';

  // What can be different about a person. Numbers are multiplied with the ordinary rule, so 1 changes nothing.
  const ORDINARY = Object.freeze({
    timeGain: 1,          // every gain of time
    timeGainSingle: 1,    // every gain of time while not married
    timeCost: 1,          // every cost of time
    moneyTimeCost: 1,     // what choices that pay money cost in time
    money: 1,             // every offer of money
    ordinaryMoney: 1,     // offers of money, except the big ones
    bigMoney: 1,          // the big offers of money
    bigMoneyChance: 1,
    expenses: 1,          // the cost of living, without what the family costs
    assetPrice: 1,
    assetChance: 1,
    familyChance: 1,      // how often rings, babies and pets come up
    babyChance: 1,
    babyCost: 1,
    divorceCost: 1,
    marriageFade: 1,      // how fast a marriage's effect on time wears off
    rewardFade: 1,        // how fast time rewards shrink
    startingTime: 1,
    canMarry: true,
  });

  // `strength` is how much better than an ordinary child someone does, found by simulation. The stronger, the less money.
  const TRAITS = [
    { id: 'investor', strength: 3, changes: { assetPrice: .5, ordinaryMoney: .75 } },
    { id: 'frugal', strength: 3, changes: { expenses: .75, bigMoneyChance: 0 } },
    { id: 'gambler', strength: 0, changes: { bigMoneyChance: 1.6, bigMoney: 1.6, timeGain: .9 } },
    { id: 'workaholic', strength: 2, changes: { moneyTimeCost: .5, familyChance: .5 } },
    { id: 'romantic', strength: 1, changes: { marriageFade: 0, divorceCost: 2 } },
    { id: 'bigFamily', strength: 0, changes: { babyChance: 2, babyCost: .25, assetChance: .75 } },
    { id: 'loner', strength: 2, changes: { timeGainSingle: 1.2, canMarry: false } },
    { id: 'lateBloomer', strength: 2, changes: { startingTime: .5, rewardFade: .7 } },
  ];

  const UPBRINGINGS = {
    good: { strength: 1, changes: { timeGain: 1.2 } },
    bad: { strength: 0, changes: { money: 1.3, timeCost: 1.2 } },
    child: { strength: 2, changes: {} }, // starts with lower prices and expenses instead, see inherit in rules.js
  };

  const traitWith = wanted => TRAITS.find(({ id }) => id === wanted);

  /** Everything that is different about someone with this trait and upbringing. */
  function natureOf(traitId, upbringing) {
    const nature = { ...ORDINARY };
    for (const changes of [traitWith(traitId).changes, UPBRINGINGS[upbringing].changes]) {
      for (const [what, change] of Object.entries(changes)) {
        nature[what] = typeof change === 'number' ? nature[what] * change : change;
      }
    }
    return nature;
  }

  /** Gives every child a trait. Nobody shares one until all of them are taken. */
  function dealTraits(count, random) {
    let undealt = [];
    return Array.from({ length: count }, () => {
      if (!undealt.length) undealt = TRAITS.map(({ id }) => id);
      return undealt.splice(Math.floor(random() * undealt.length), 1)[0];
    });
  }

  /** Divides whole dollars: the strongest heir gets the smallest share, and the weakest gets what rounding leaves. */
  function divideMoney(dollars, strengths) {
    const SMALLEST_SHARE = 2; // against 3 for the next heir, 4 for the one after that, and so on
    const strongestFirst = strengths.map((_, index) => index)
      .sort((one, other) => strengths[other] - strengths[one] || one - other);
    const total = strengths.reduce((sum, _, rank) => sum + SMALLEST_SHARE + rank, 0);
    const shares = [];
    let left = dollars;
    strongestFirst.forEach((heir, rank) => {
      const isLast = rank === strengths.length - 1;
      shares[heir] = isLast ? left : Math.floor(dollars * (SMALLEST_SHARE + rank) / total);
      left -= shares[heir];
    });
    return shares;
  }

  /**
   * What every child would start with, in the order they were born: { trait, upbringing, dollars, assets, siblings }.
   * `assets` are the places in the parent's list of investments that this child gets.
   */
  function writeWill({ children, assets, dollars }, random) {
    const traits = dealTraits(children.length, random);
    const upbringings = children.map(({ outcome }) => outcome ?? 'child');
    const shares = divideMoney(dollars, traits.map((trait, index) => traitWith(trait).strength + UPBRINGINGS[upbringings[index]].strength));
    const owners = assets.map(() => Math.floor(random() * children.length));
    return children.map((_, index) => ({
      trait: traits[index],
      upbringing: upbringings[index],
      dollars: shares[index],
      assets: owners.flatMap((owner, asset) => owner === index ? [asset] : []),
      siblings: children.length - 1,
    }));
  }

  return { ORDINARY, TRAITS, UPBRINGINGS, natureOf, divideMoney, writeWill };
})();
