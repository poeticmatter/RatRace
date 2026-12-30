/* Remembers how she lived, for the obituary. Only watches; it changes nothing. */
globalThis.RatRaceLife = (() => {
  'use strict';

  function create() {
    const life = {
      picks: 0, weddings: 0, divorces: 0, ringsRefused: 0, investments: 0,
      tookTime: 0, tookMoney: 0, // when one side gave time and the other cost it
      diedRich: false,           // the last pick ended her life and still paid
    };
    return {
      /** Call before each pick, while the pair is still as it was offered. */
      note({ pair, timeLeftMs, standing }, side) {
        const chosen = pair[side], other = pair[1 - side];
        life.picks++;
        if (chosen.member === 'spouse') life.weddings++;
        if (other.member === 'spouse') life.ringsRefused++;
        if (chosen.leaver) life.divorces++;
        if (chosen.income > 0) life.investments++;
        if ((chosen.seconds > 0) !== (other.seconds > 0)) life[chosen.seconds > 0 ? 'tookTime' : 'tookMoney']++;
        life.diedRich = timeLeftMs + chosen.seconds * 1000 <= 0 && chosen.money + standing > 0;
      },
      /** Everything about a finished run that the obituary may want to know. */
      summary: run => ({
        ...life,
        diedRich: life.diedRich && run.dollars > 0,
        seconds: run.lifeMs / 1000,
        estate: run.dollars,
        richest: run.mostDollars,
        family: run.family,
      }),
    };
  }

  return { create };
})();
