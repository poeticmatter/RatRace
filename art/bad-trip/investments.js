/*
 * What she invested in: objects that float in the sky, and bounce each time they pay. Buying more of
 * the same makes the one that is there grow.
 */
(function (global) {
  'use strict';

  const SIZE_IN_PIXELS = { small: 112, medium: 138, large: 168 };
  const GROWTH_PER_COPY = 0.24;
  const BIGGEST_GROWTH = 2.1;
  // Where they float, in the order they are bought: spread out, and clear of the sound button.
  const PLACES = [[190, 300], [530, 290], [350, 170], [150, 120], [560, 440], [100, 440], [480, 90], [330, 400]];
  const MOUTH_X = [180, 540]; // new objects come out of the mouth that was pressed
  const MOUTH_Y = 1021;
  const ARRIVE_DELAY_MS = 110; // the mouth is shut by then
  const FLIGHT_MS = 620;
  const BETWEEN_BOUNCES_MS = 45;

  const STYLE = `
    .bt-sky{position:absolute;inset:0;pointer-events:none;z-index:5}
    .bt-thing{position:absolute;left:0;top:0;will-change:transform}
    .bt-thing img{display:block;width:100%;height:100%;filter:drop-shadow(0 10px 10px rgba(20,8,26,.45))}`;

  function addStyle() {
    if (document.getElementById('bt-investments-style')) return;
    document.head.append(Object.assign(document.createElement('style'), { id: 'bt-investments-style', textContent: STYLE }));
  }

  /** How many times bigger an object is after buying it this many times. */
  const growthOf = count => Math.min(BIGGEST_GROWTH, 1 + GROWTH_PER_COPY * (count - 1));

  function create(parent, reducedMotion) {
    addStyle();
    const sky = Object.assign(document.createElement('div'), { className: 'bt-sky' });
    parent.append(sky);
    const things = new Map(); // by picture: { element, picture, count, base, growth, x, y, phase }
    let time = 0;

    function add({ src, size, count }) {
      const element = Object.assign(document.createElement('div'), { className: 'bt-thing' });
      const picture = Object.assign(new Image(), { src, alt: '' });
      const base = SIZE_IN_PIXELS[size];
      element.style.width = element.style.height = `${base}px`;
      element.append(picture);
      sky.append(element);
      const [x, y] = PLACES[things.size % PLACES.length];
      const thing = { element, picture, count, base, growth: growthOf(count), x, y, phase: Math.random() * 6.3 };
      things.set(src, thing);
      return thing;
    }

    /** Flies a copy up from the mouth. A first one stays; a later one is swallowed by the one that is there. */
    function flyUp(thing, side, isFirst) {
      const fromX = MOUTH_X[side] - thing.x, fromY = MOUTH_Y - thing.y;
      const flier = isFirst ? thing.picture : thing.element.appendChild(thing.picture.cloneNode());
      if (!isFirst) flier.style.cssText = 'position:absolute;inset:0';
      const start = { opacity: 0, transform: `translate(${fromX}px,${fromY}px) scale(.3)`, easing: 'cubic-bezier(.2,.7,.4,1)' };
      const end = isFirst
        ? [{ offset: 0.75, transform: 'translate(0,-14px) scale(1.18)', easing: 'ease-in-out' }, { transform: 'none' }]
        : [{ offset: 0.9, opacity: 1 }, { opacity: 0, transform: 'scale(.6)' }];
      const flight = flier.animate([start, { offset: 0.1, opacity: 1 }, ...end], { duration: FLIGHT_MS, delay: ARRIVE_DELAY_MS, fill: 'both' });
      flight.onfinish = () => { if (isFirst) flight.cancel(); else flier.remove(); };
    }

    return {
      /** Shows these: [{ src, size: 'small' | 'medium' | 'large', count }]. New ones fly up from the mouth on `side`. */
      show(investments, { side, isAnimated }) {
        const canMove = isAnimated && !reducedMotion.matches;
        const wanted = new Set(investments.map(({ src }) => src));
        for (const [src, { element }] of things) {
          if (wanted.has(src)) continue;
          element.remove();
          things.delete(src);
        }
        for (const investment of investments) {
          const isFirst = !things.has(investment.src);
          const thing = things.get(investment.src) ?? add(investment);
          const hasMore = investment.count > thing.count;
          thing.count = investment.count;
          if (canMove && (isFirst || hasMore)) flyUp(thing, side, isFirst);
        }
        if (!canMove) this.move(0, 0);
      },
      /** Everything that was here before this pick bounces, because it just paid. */
      pay() {
        if (reducedMotion.matches) return;
        [...things.values()].forEach(({ picture }, index) => picture.animate([
          { scale: 1 }, { offset: 0.25, scale: '1.12 .88' }, { offset: 0.55, scale: '.93 1.12' }, { offset: 0.8, scale: '1.04 .97' }, { scale: 1 },
        ], { duration: 320, delay: index * BETWEEN_BOUNCES_MS }));
      },
      /** Lets everything float, further and faster when the room goes wild, and grow softly to its size. */
      move(seconds, wildness) {
        time += seconds * (1 + 1.4 * wildness);
        for (const thing of things.values()) {
          const { element, base, x, y, phase, count } = thing;
          thing.growth += (growthOf(count) - thing.growth) * (seconds ? 1 - Math.exp(-6 * seconds) : 1);
          const still = reducedMotion.matches ? 0 : 1;
          const left = x - base / 2 + still * (34 + 20 * wildness) * Math.sin(time * 0.43 + phase);
          const top = y - base / 2 + still * (15 + 12 * wildness) * Math.sin(time * 0.8 + phase * 1.7);
          const turn = still * (5 + 14 * wildness) * Math.sin(time * 0.55 + phase * 0.6);
          element.style.transform = `translate(${left.toFixed(1)}px,${top.toFixed(1)}px) rotate(${turn.toFixed(2)}deg) scale(${thing.growth.toFixed(3)})`;
        }
      },
    };
  }

  global.BadTripInvestments = { create, growthOf };
})(window);
