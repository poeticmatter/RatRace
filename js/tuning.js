/* The sliders for the rules' numbers. Only shown when the address ends in #tune. */
globalThis.RatRaceTuning = (() => {
  'use strict';

  const STORE_KEY = 'rr-cfg-per-pick';
  const $ = id => document.getElementById(id);
  const isShown = location.hash === '#tune';

  function create({ knobs, defaults, store }) {
    // Without the panel, old slider changes would keep runs off the leaderboard with no way to see why.
    let settings = { ...defaults, ...(isShown ? store.get(STORE_KEY, {}) : {}) };

    function save(changes) {
      settings = { ...settings, ...changes };
      store.set(STORE_KEY, settings);
    }

    function draw() {
      $('knobs').innerHTML = knobs.map(({ id, label, min, max, step, format }) =>
        `<label>${label}<output id="o-${id}">${format(settings[id])}</output><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${settings[id]}"></label>`).join('');
      for (const { id, format } of knobs) {
        $(id).oninput = event => {
          save({ [id]: +event.target.value });
          $('o-' + id).textContent = format(settings[id]);
        };
      }
      $('fatal').checked = settings.fatal;
    }

    if (isShown) {
      $('tune').hidden = false;
      $('fatal').onchange = event => save({ fatal: event.target.checked });
      $('reset').onclick = () => { save(defaults); draw(); };
      draw();
    }
    return {
      current: () => settings,
      isChanged: () => Object.keys(defaults).some(id => settings[id] !== defaults[id]),
    };
  }

  return { create };
})();
