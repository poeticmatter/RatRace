/* Plays the game by itself, for looking at the art. Used when the address ends in #watch. */
globalThis.RatRaceWatch = (() => {
  'use strict';

  const PICK_EVERY_MS = 1000;
  const OBITUARY_MS = 5000;
  const LOW_TIME_MS = 4000;
  const SPARE_MS = 1200; // enough to live until the next pick

  /** Prefers whatever there is most to see in: divorces, then new family, then staying alive, then money. */
  function chooseSide({ pair, timeLeftMs }) {
    const appeal = option => {
      if (timeLeftMs + option.seconds * 1000 < SPARE_MS) return -1e9 + option.seconds;
      if (option.leaver) return 3e6;
      if (option.member) return 2e6;
      return timeLeftMs < LOW_TIME_MS ? 1e6 + option.seconds : option.money + option.income * 10;
    };
    return appeal(pair[0]) >= appeal(pair[1]) ? 0 : 1;
  }

  /** `getRun` returns the current run, `choose` picks a side and `restart` deals a new run. */
  function start({ getRun, choose, restart }) {
    function step() {
      const run = getRun();
      if (run?.isDead) {
        setTimeout(() => { restart(); setTimeout(step, PICK_EVERY_MS); }, OBITUARY_MS);
        return;
      }
      choose(run ? chooseSide(run) : 0); // the first tap opens the mouths
      setTimeout(step, PICK_EVERY_MS);
    }
    setTimeout(step, PICK_EVERY_MS);
  }

  return { isOn: globalThis.location?.hash === '#watch', chooseSide, start };
})();
