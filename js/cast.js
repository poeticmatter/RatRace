/* Who appears in a run: which face each spouse, child and pet has. Only for show; the rules don't know. */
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

  /** `pictures` is the list in art/bad-trip/pictures.js. */
  function create(pictures, random = Math.random) {
    const deal = {
      spouse: createDeck(pictures.spouses, random),
      kid: createDeck(pictures.kids, random),
      dog: createDeck(pictures.dogs.map(file => ({ file })), random),
      cat: createDeck(pictures.cats.map(file => ({ file })), random),
    };
    const present = { spouse: null, kids: [], dog: null, cat: null };

    return {
      present,
      /** The face to show on a button, or null when the option is not about a person or pet. */
      faceFor(option) {
        if (option.leaver) return present[option.leaver];
        return option.member ? deal[option.member]() : null;
      },
      /** Updates who is present after an option with this face was chosen. */
      apply(option, face) {
        if (option.leaver) present[option.leaver] = null;
        if (option.member === 'kid') present.kids.push(face);
        else if (option.member) present[option.member] = face;
      },
    };
  }

  return { create };
})();
