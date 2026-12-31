/* Dust that hangs in the light between a sign and what the sign is about, and drifts slowly towards it. */
globalThis.RatRaceDust = (() => {
  'use strict';

  const MOTES = 38;
  const SMALLEST = 7, LARGEST = 20; // on the 720 × 1280 stage
  const DRIFT_MS = { from: 6000, to: 11_000 };
  const SWAY_MS = { from: 1800, to: 3600 };
  const SWAY = 44;
  const SHARE_OF_SIGN = .75;  // how much of the sign's width the dust leaves from
  const SHARE_OF_TARGET = .6; // so that it gathers inside the lit part

  const reducedMotion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const between = ({ from, to }) => from + Math.random() * (to - from);
  const scatter = amount => (Math.random() - .5) * amount;

  function addMote(layer, sign, target) {
    const closeness = Math.random() ** 2; // mostly small motes, and a few large ones near the eye
    const size = SMALLEST + closeness * (LARGEST - SMALLEST);
    const brightness = 1 - closeness * .3; // the near ones are out of focus, so fainter
    const start = { x: sign.x + scatter(sign.width * SHARE_OF_SIGN), y: sign.bottom };
    const end = { x: target.x + scatter(target.width * SHARE_OF_TARGET), y: target.y + scatter(target.height * SHARE_OF_TARGET) };

    const mote = document.createElement('i');
    mote.style.cssText = `left:${start.x - size / 2}px;top:${start.y - size / 2}px;width:${size}px;height:${size}px`;
    layer.append(mote);

    const driftMs = between(DRIFT_MS);
    // Already under way, so that the air is full of dust as soon as the sign hangs.
    const drift = { duration: driftMs, delay: -Math.random() * driftMs, iterations: Infinity };
    mote.animate({ translate: ['0 0', `${end.x - start.x}px ${end.y - start.y}px`] }, drift);
    mote.animate({ opacity: [0, 1, .7, 1, .75, 0].map(share => share * brightness) }, drift);
    mote.animate(
      { transform: [`translate(${scatter(SWAY)}px,${scatter(SWAY)}px)`, `translate(${scatter(SWAY)}px,${scatter(SWAY)}px)`] },
      { duration: between(SWAY_MS), iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' });
  }

  function create(layer) {
    return {
      /** `sign` is { x, bottom, width } and `target` is { x, y, width, height }, where x and y are centres. */
      drift(sign, target) {
        layer.replaceChildren();
        if (reducedMotion?.matches) return;
        for (let count = 0; count < MOTES; count++) addMote(layer, sign, target);
      },
      clear() {
        layer.replaceChildren();
      },
    };
  }

  return { create };
})();
