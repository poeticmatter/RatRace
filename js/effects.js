/* What a choice sets in motion: coins fly to the money, seconds fly to the clock, and expenses tear off. */
globalThis.RatRaceEffects = (() => {
  'use strict';

  // Places on the 720 × 1280 stage
  // Things leave and enter at the lips, so that they never cover the next choice inside.
  const UPPER_LIPS = [{ x: 215, y: 880 }, { x: 505, y: 880 }];
  const LOWER_LIPS = [{ x: 200, y: 1168 }, { x: 520, y: 1168 }];
  const CLOCK = { x: 360, y: 796 };
  const MONEY = { x: 360, y: 1235 };
  const EXPENSES = { x: 530, y: 1235 };
  const START_MS = 60; // the lips are closing by then
  const FLIGHT_MS = 420;
  const BETWEEN_MS = 45;
  const MOST_COINS = 7;
  const MOST_EYES = 4;

  const reducedMotion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const scatter = amount => (Math.random() - .5) * amount;

  /** More coins for more money, but ten times the money is only a few coins more. */
  const coinsFor = dollars => Math.min(MOST_COINS, Math.max(1, Math.round(Math.log10(Math.abs(dollars) + 1) * 2 - 1)));
  const eyesFor = seconds => Math.min(MOST_EYES, Math.max(1, Math.round(Math.abs(seconds))));

  /** `layer` is where things fly, `clock` and `money` react when they arrive, and `icon` finds a picture. */
  function create({ layer, clock, money, icon }) {
    function add(element, size, from) {
      element.style.cssText = `left:${from.x - size / 2}px;top:${from.y - size / 2}px;width:${size}px`;
      layer.append(element);
      return element;
    }
    const picture = name => Object.assign(new Image(), { src: icon(name), alt: '' });

    function fly(name, from, to, { size, delay, onArrival }) {
      const start = { x: from.x + scatter(110), y: from.y + scatter(20) };
      const distanceX = to.x + scatter(40) - start.x, distanceY = to.y + scatter(16) - start.y;
      const element = add(picture(name), size, start);
      element.animate([
        { transform: 'scale(.3)', opacity: 0 },
        { offset: .2, transform: `translate(${distanceX * .1 + scatter(30)}px,${distanceY * .15}px) scale(1.1) rotate(${scatter(80)}deg)`, opacity: 1, easing: 'cubic-bezier(.5,0,.9,.5)' },
        { transform: `translate(${distanceX}px,${distanceY}px) scale(.55) rotate(${scatter(300)}deg)`, opacity: 1 },
      ], { duration: FLIGHT_MS, delay, fill: 'both' }).onfinish = () => {
        element.remove();
        onArrival?.();
      };
    }

    /** Time that drips off the clock. */
    function drip(delay) {
      const element = add(picture('timeCost'), 48, { x: CLOCK.x + scatter(90), y: CLOCK.y + 90 });
      element.animate([
        { transform: 'scale(.5)', opacity: 0 },
        { offset: .2, transform: 'scale(1)', opacity: 1, easing: 'cubic-bezier(.5,0,.9,.6)' },
        { transform: `translate(${scatter(50)}px,190px) scale(.8,1.3)`, opacity: 0 },
      ], { duration: 560, delay, fill: 'both' }).onfinish = () => element.remove();
    }

    /** The expenses, torn off the money bar like a strip of paper. */
    function tearOff(text) {
      const element = add(Object.assign(document.createElement('b'), { textContent: text }), 200, EXPENSES);
      element.animate([
        { transform: 'none', opacity: 1, easing: 'ease-out' },
        { offset: .25, transform: 'translate(6px,-8px) rotate(-7deg) scale(1.15)', opacity: 1, easing: 'cubic-bezier(.4,0,1,.7)' },
        { transform: 'translate(80px,60px) rotate(38deg)', opacity: 0 },
      ], { duration: 620, delay: START_MS, fill: 'both' }).onfinish = () => element.remove();
    }

    const pop = (element, size) => element.animate([{ scale: 1 }, { scale: size }, { scale: 1 }], { duration: 170, easing: 'ease-out' });
    const shakeClock = strength => clock.animate(
      [0, -1, 1, -.7, .5, 0].map(share => ({ translate: `${share * strength}px 0`, rotate: `${share * strength / 4}deg` })),
      { duration: 260, delay: START_MS });

    function eachInTurn(count, start) {
      for (let index = 0; index < count; index++) start(START_MS + index * BETWEEN_MS);
    }

    return {
      /** Plays what choosing this side did. `expenses` is text, or empty when there were none. */
      play(side, { money: dollars, seconds }, expenses) {
        if (reducedMotion?.matches) return;
        if (dollars > 0) eachInTurn(coinsFor(dollars), delay => fly('coinGain', LOWER_LIPS[side], MONEY, { size: 58, delay, onArrival: () => pop(money, 1.12) }));
        if (dollars < 0) eachInTurn(coinsFor(dollars), delay => fly('coinCost', MONEY, LOWER_LIPS[side], { size: 54, delay }));
        if (seconds > 0) eachInTurn(eyesFor(seconds), delay => fly('timeGain', UPPER_LIPS[side], CLOCK, { size: 74, delay, onArrival: () => pop(clock, 1.09) }));
        if (seconds < 0) {
          shakeClock(8 + 5 * Math.min(4, -seconds));
          eachInTurn(eyesFor(seconds), drip);
        }
        if (expenses) tearOff(expenses);
      },
    };
  }

  return { create, coinsFor, eyesFor };
})();
