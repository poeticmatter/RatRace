/* Who and what appears in a run: the face of each spouse, child and pet, and the look of each investment. Only for show; the rules don't know. */
globalThis.RatRaceCast = (() => {
  'use strict';

  /** Deals items in random order, and repeats one only after all the others have been seen. */
  function createDeck(items, random) {
    let undealt = [];
    let last = null;
    return function deal() {
      if (!undealt.length) {
        undealt = items.filter(item => item !== last || items.length === 1);
      }
      const [dealt] = undealt.splice(Math.floor(random() * undealt.length), 1);
      last = dealt;
      return dealt;
    };
  }

  // The more an investment pays, the stranger it looks.
  const MEDIUM_FROM_DOLLARS = 50;
  const LARGE_FROM_DOLLARS = 250;
  const sizeOf = income => income >= LARGE_FROM_DOLLARS ? 'large' : income >= MEDIUM_FROM_DOLLARS ? 'medium' : 'small';

  /** `pictures` is the list in art/bad-trip/pictures.js. */
  function create(pictures, random = Math.random) {
    const deal = {
      spouse: createDeck(pictures.spouses, random),
      kid: createDeck(pictures.kids, random),
      dog: createDeck(pictures.dogs.map(file => ({ file })), random),
      cat: createDeck(pictures.cats.map(file => ({ file })), random),
    };
    const dealInvestment = Object.fromEntries(Object.entries(pictures.investments)
      .map(([size, files]) => [size, createDeck(files.map(file => ({ file, isThing: true })), random)]));
    const present = { spouse: null, kids: [], dog: null, cat: null, investments: [] };

    return {
      present,
      /** The face or thing to show on a button, or null when the option is only about money and time. */
      faceFor(option) {
        if (option.leaver) return present[option.leaver];
        if (option.member) return deal[option.member]();
        return option.income > 0 ? dealInvestment[sizeOf(option.income)]() : null;
      },
      /** Updates who and what is present after an option with this face was chosen. */
      apply(option, face) {
        if (option.leaver) present[option.leaver] = null;
        if (option.member === 'kid') present.kids.push(face);
        else if (option.member) present[option.member] = face;
        else if (face?.isThing) present.investments.push(face);
      },
    };
  }

  return { create };
})();
