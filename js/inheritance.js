/* What she leaves behind, on the end screen: her investments rain into the empty cubicle, bounce, and float. */
globalThis.RatRaceInheritance = (() => {
  'use strict';

  const WIDTH_IN_PIXELS = { small: 74, medium: 88, large: 104 }; // before growing with copies
  // Where they float, as the middle of each object: clear of the question mark and of the portraits.
  const PLACES = [[330, 130], [150, 210], [555, 245], [415, 262], [250, 285], [530, 105]];
  const FLOOR_Y = 330; // where they bounce
  const FALL_MS = 1000;
  const BETWEEN_FALLS_MS = 170;
  const FIRST_FALL_MS = 250;

  const createPart = className => Object.assign(document.createElement('div'), { className });
  const between = (low, high) => low + Math.random() * (high - low);

  /** Falls from above the picture, squashes on the floor, and rises to its place. */
  function rain(element, { y, width, delay }) {
    const down = FLOOR_Y - y - width / 2;
    const lean = Math.random() < .5 ? -1 : 1;
    element.animate([
      { transform: `translateY(${-y - width}px) rotate(${lean * 25}deg)`, easing: 'cubic-bezier(.5,0,.9,.6)' },
      { offset: .42, transform: `translateY(${down}px) rotate(0)`, easing: 'ease-out' },
      { offset: .5, transform: `translateY(${down + width * .1}px) scale(1.2,.78)`, easing: 'cubic-bezier(.2,.6,.4,1)' },
      { offset: .8, transform: `translateY(-16px) rotate(${lean * -7}deg) scale(.96,1.05)`, easing: 'ease-in-out' },
      { transform: 'none' },
    ], { duration: FALL_MS, delay, fill: 'backwards' });
  }

  /** Drifts from here on. Every object has its own rhythm, so that they never move together. */
  function float(element) {
    const loop = { iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' };
    const x = between(14, 26), y = between(9, 16), turn = between(5, 11);
    const start = -between(0, 6000);
    element.animate([{ translate: `${-x}px` }, { translate: `${x}px` }], { ...loop, duration: between(3400, 5200), delay: start });
    element.firstElementChild.animate([{ translate: `0 ${-y}px` }, { translate: `0 ${y}px` }], { ...loop, duration: between(1700, 2600), delay: start });
    element.firstElementChild.animate([{ rotate: `${-turn}deg` }, { rotate: `${turn}deg` }], { ...loop, duration: between(2500, 3900), delay: start });
  }

  /** Fills `layer` with these: [{ src, size: 'small' | 'medium' | 'large', growth }], in the order they were bought. */
  function show(layer, things) {
    const isStill = matchMedia('(prefers-reduced-motion: reduce)').matches;
    layer.replaceChildren(...things.map(({ src, size, growth }, index) => {
      const [x, y] = PLACES[index % PLACES.length];
      const width = WIDTH_IN_PIXELS[size] * growth;
      const falling = createPart('heirloom'), floating = createPart('');
      falling.style.cssText = `left:${x - width / 2}px;top:${y - width / 2}px;width:${width}px`;
      floating.append(Object.assign(new Image(), { src, alt: '' }));
      falling.append(floating);
      if (!isStill) {
        rain(falling, { y, width, delay: FIRST_FALL_MS + index * BETWEEN_FALLS_MS });
        float(floating);
      }
      return falling;
    }));
  }

  return { show };
})();
