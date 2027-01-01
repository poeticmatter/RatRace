/* What people are called. Aurore approved the first list; the first names of the children are Claude's placeholders. */
globalThis.RatRaceNames = (() => {
  'use strict';

  const FOUNDERS = ['Marguerite Bell', 'Odile Marsh', 'Ines Calloway', 'Ruth Pemberton', 'Thea Lindqvist', 'Dalia Roth', 'Wren Adeyemi', 'Colette Finch', 'Noor Haddad', 'Beatrix Stone', 'Yuki Tanabe', 'Paloma Reyes'];
  // The leaderboard stores places in this list, so keep the order. They fit anyone, because nobody's gender is told.
  const FIRST_NAMES = [
    'Robin', 'Sasha', 'Quinn', 'Noa', 'Jules', 'Remy', 'Ariel', 'Kit', 'Yuval', 'Charlie', 'Rowan', 'Sam',
    'Alex', 'Shai', 'Morgan', 'Andrea', 'Jamie', 'Hikaru', 'Nico', 'Lior', 'Frankie', 'Ash', 'Billie', 'Eden',
  ];

  const founderName = seed => FOUNDERS[seed % FOUNDERS.length];

  /** The place in FIRST_NAMES of a child's name. Siblings get different ones. */
  function firstNameFor({ seed, generation, child }) {
    const GENERATION_STEP = 5; // so that a child isn't named like the parent
    return (seed + generation * GENERATION_STEP + child) % FIRST_NAMES.length;
  }

  /** The full name of the person playing. `firstName` is null for the one who started the family. */
  function fullName(seed, firstName = null) {
    const founder = founderName(seed);
    return firstName === null ? founder : `${FIRST_NAMES[firstName] ?? 'Someone'} ${founder.split(' ').at(-1)}`;
  }

  return { FOUNDERS, FIRST_NAMES, firstNameFor, fullName };
})();
