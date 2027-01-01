/* What people are called. Aurore approved the first list; the first names of the children are Claude's placeholders. */
globalThis.RatRaceNames = (() => {
  'use strict';

  const FOUNDERS = ['Marguerite Bell', 'Odile Marsh', 'Ines Calloway', 'Ruth Pemberton', 'Thea Lindqvist', 'Dalia Roth', 'Wren Adeyemi', 'Colette Finch', 'Noor Haddad', 'Beatrix Stone', 'Yuki Tanabe', 'Paloma Reyes'];
  const DAUGHTERS = ['Ada', 'Mina', 'Clara', 'Juno', 'Esther', 'Lena', 'Maya', 'Rosa', 'Hana', 'Greta', 'Nadia', 'Vera'];
  const SONS = ['Theo', 'Amos', 'Felix', 'Omar', 'Hugo', 'Kenji', 'Leo', 'Silas', 'Milo', 'Rafael', 'Jonas', 'Ezra'];
  const FIRST_NAMES = [...DAUGHTERS, ...SONS]; // the leaderboard stores places in this list, so keep the order

  const founderName = seed => FOUNDERS[seed % FOUNDERS.length];

  /** The place in FIRST_NAMES of a child's name. Brothers and sisters get different ones. */
  function firstNameFor({ seed, generation, child, isSon }) {
    const GENERATION_STEP = 5; // so that a child isn't named like the parent
    const place = (seed + generation * GENERATION_STEP + child) % DAUGHTERS.length;
    return isSon ? DAUGHTERS.length + place : place;
  }

  /** The full name of the person playing. `firstName` is null for the one who started the family. */
  function fullName(seed, firstName = null) {
    const founder = founderName(seed);
    return firstName === null ? founder : `${FIRST_NAMES[firstName] ?? 'Someone'} ${founder.split(' ').at(-1)}`;
  }

  return { FOUNDERS, FIRST_NAMES, firstNameFor, fullName };
})();
