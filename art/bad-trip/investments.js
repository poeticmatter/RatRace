/*
 * What she invested in: objects that stand on the desk, left and right of the clock, and hop each
 * time they pay.
 */
(function (global) {
  'use strict';

  const SIZE = 132;
  const SIDES = [{ left: 4, right: 240 }, { left: 480, right: 716 }]; // the desk on both sides of the clock
  const BACK_ROW = 822, FRONT_ROW = 850; // where the objects touch the desk
  const MOUTH_X = [180, 540];            // new objects come out of the mouth that was pressed
  const MOUTH_Y = 1021;
  const ARRIVE_DELAY_MS = 110;           // the mouth is shut by then
  const BETWEEN_HOPS_MS = 35;

  const STYLE = `
    .bt-desk{position:absolute;inset:0;pointer-events:none;z-index:5}
    .bt-thing{position:absolute;width:${SIZE}px;height:${SIZE}px;transform-origin:50% 96%;transition:left .4s cubic-bezier(.3,1.3,.5,1),top .4s}
    .bt-thing img{display:block;width:100%;height:100%;transform-origin:50% 96%}
    @media (prefers-reduced-motion:reduce){.bt-thing{transition:none}}`;

  function addStyle() {
    if (document.getElementById('bt-investments-style')) return;
    document.head.append(Object.assign(document.createElement('style'), { id: 'bt-investments-style', textContent: STYLE }));
  }

  /** Where object number `index` of `count` stands. They take turns between the sides, and crowd together. */
  function placeOf(index, count) {
    const { left, right } = SIDES[index % 2];
    const onThisSide = Math.ceil((count - index % 2) / 2), position = Math.floor(index / 2);
    const free = right - left - SIZE;
    const isInFront = position % 2 === 1;
    return {
      x: left + (onThisSide === 1 ? free / 2 : free * position / (onThisSide - 1)),
      y: (isInFront ? FRONT_ROW : BACK_ROW) - SIZE,
      layer: (isInFront ? 100 : 0) + position,
    };
  }

  function create(parent, reducedMotion) {
    addStyle();
    const desk = Object.assign(document.createElement('div'), { className: 'bt-desk' });
    parent.append(desk);
    const things = []; // { element, picture, phase }
    let time = 0;

    function flyIn(picture, { x, y }, side) {
      const fromX = MOUTH_X[side] - (x + SIZE / 2), fromY = MOUTH_Y - (y + SIZE / 2);
      picture.animate([
        { offset: 0, opacity: 0, transform: `translate(${fromX}px,${fromY}px) scale(.3)`, easing: 'cubic-bezier(.2,.7,.4,1)' },
        { offset: 0.1, opacity: 1 },
        { offset: 0.5, transform: `translate(${fromX * 0.1}px,-90px) scale(1.2)`, easing: 'cubic-bezier(.6,0,1,.7)' },
        { offset: 0.7, transform: 'scale(1.2,.72)', easing: 'ease-out' },
        { offset: 0.85, transform: 'translateY(-10px) scale(.95,1.08)' },
        { offset: 1, transform: 'none' },
      ], { duration: 720, delay: ARRIVE_DELAY_MS, fill: 'backwards' });
    }

    return {
      /** Shows these pictures, in the order they were bought. New ones fly in from the mouth on `side`. */
      show(sources, { side, isAnimated }) {
        while (things.length > sources.length) things.pop().element.remove();
        sources.forEach((src, index) => {
          const place = placeOf(index, sources.length);
          const isNew = !things[index];
          if (isNew) {
            const element = Object.assign(document.createElement('div'), { className: 'bt-thing' });
            const picture = Object.assign(new Image(), { src, alt: '' });
            element.append(picture);
            desk.append(element);
            things.push({ element, picture, phase: Math.random() * 6.3 });
          }
          const { element, picture } = things[index];
          element.style.left = `${place.x}px`;
          element.style.top = `${place.y}px`;
          element.style.zIndex = place.layer;
          if (isNew && isAnimated && !reducedMotion.matches) flyIn(picture, place, side);
        });
      },
      /** Everything that was here before this pick hops, because it just paid. */
      pay() {
        if (reducedMotion.matches) return;
        things.forEach(({ picture }, index) => picture.animate([
          { transform: 'none' }, { offset: 0.2, transform: 'scale(1.1,.86)' },
          { offset: 0.5, transform: 'translateY(-16px) scale(.94,1.1)' },
          { offset: 0.8, transform: 'scale(1.06,.93)' }, { transform: 'none' },
        ], { duration: 300, delay: index * BETWEEN_HOPS_MS }));
      },
      /** Lets everything breathe, harder when the room goes wild. */
      move(seconds, wildness) {
        if (reducedMotion.matches) return;
        time += seconds * (1 + wildness);
        for (const { element, phase } of things) {
          const breath = Math.sin(time * 1.7 + phase) * (0.012 + 0.05 * wildness);
          const lean = Math.sin(time * 1.1 + phase * 2) * 5 * wildness;
          element.style.transform = `scale(${(1 - breath).toFixed(3)},${(1 + breath).toFixed(3)}) rotate(${lean.toFixed(2)}deg)`;
        }
      },
    };
  }

  global.BadTripInvestments = { create, placeOf };
})(window);
