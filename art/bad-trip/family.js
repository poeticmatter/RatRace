/*
 * The family portraits: gold frames that hang on both sides of her, sway, arrive, grow up and break.
 *
 * Each frame has two parts. The outer one hangs and sways all the time. The inner one plays the
 * one-off movements, so that the two never fight over the same position.
 */
(function (global) {
  'use strict';

  const WIDTH = 720;
  const BOTTOM = 936;
  const LOWEST = 840; // the mouths begin below this
  const MOUTH_X = [180, 540]; // new faces fly up from the mouth that was pressed
  const ARRIVE_DELAY_MS = 110; // the mouth is shut by then
  const REACH_BELOW_SECONDS = 2.2;

  const STYLE = `
    .bt-wall{position:absolute;inset:0;pointer-events:none;z-index:6}
    .bt-frame{position:absolute;transform-origin:50% -12%;will-change:transform;transition:left .45s cubic-bezier(.3,1.3,.5,1),top .45s cubic-bezier(.3,1.3,.5,1),width .3s,height .3s}
    .bt-body{position:absolute;inset:0;padding:6px;background:linear-gradient(135deg,#F6DD8B 0%,#B88630 42%,#6B4711 68%,#E7C36A 100%);border:2.5px solid #3D2507;border-radius:5px;box-shadow:0 8px 18px rgba(20,8,26,.58);box-sizing:border-box}
    .bt-body.bt-painted{padding:10%;background:none;border:0}
    .bt-photo{position:relative;width:100%;height:100%;overflow:hidden}
    .bt-photo img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}
    .bt-gold{position:absolute;inset:0;width:100%;height:100%}
    .bt-crack{position:absolute;inset:0;width:100%;height:100%}
    .bt-hand{position:absolute;right:-20%;bottom:-8%;width:42%}
    @media (prefers-reduced-motion:reduce){.bt-frame{transition:none}}`;

  function addStyle() {
    if (document.getElementById('bt-family-style')) return;
    document.head.append(Object.assign(document.createElement('style'), { id: 'bt-family-style', textContent: STYLE }));
  }

  /** Where each of `count` frames hangs: down both sides, close to the mouths, and clear of the clock and her. */
  function slotsFor(count) {
    if (count <= 6) {
      const size = count <= 4 ? 114 : 104;
      return Array.from({ length: count }, (_, index) => {
        const isLeft = index % 2 === 0, row = Math.floor(index / 2);
        const inset = [16, 22, 18][row];
        return { x: isLeft ? inset : WIDTH - inset - size, y: 330 + row * 158, size, tilt: (isLeft ? 1 : -1) * [-2, 2, -3][row] };
      });
    }
    const size = count <= 10 ? 84 : 74;
    const onLeft = Math.ceil(count / 2);
    const side = (amount, isLeft) => {
      const rowHeight = Math.min(size + 14, 560 / Math.ceil(amount / 2));
      return Array.from({ length: amount }, (_, index) => {
        const inset = index % 2 ? 10 + size * 0.92 : 10;
        const y = LOWEST - 18 - size - (Math.ceil(amount / 2) - 1 - Math.floor(index / 2)) * rowHeight + (index % 2 ? 18 : 0);
        return { x: isLeft ? inset : WIDTH - inset - size, y, size, tilt: (index % 3 - 1) * 3.5 };
      });
    };
    return [...side(onLeft, true), ...side(count - onLeft, false)];
  }

  // ---- One-off movements ----
  function flyIn(body, slot, side, isSpouse) {
    const fromX = MOUTH_X[side] - (slot.x + slot.size / 2);
    const fromY = BOTTOM - (slot.y + slot.size / 2);
    const lean = side ? -1 : 1;
    const flight = [
      { offset: 0, opacity: 0, transform: `translate(${fromX}px,${fromY}px) rotate(${lean * 35}deg) scale(.3)`, easing: 'cubic-bezier(.2,.7,.4,1)' },
      { offset: 0.08, opacity: 1 },
      { offset: 0.42, transform: `translate(${fromX * 0.12}px,${-46}px) rotate(${lean * -10}deg) scale(1.28)`, easing: 'ease-in' },
      { offset: 0.6, transform: `translate(0,6px) rotate(${lean * 9}deg) scale(.97)`, easing: 'ease-in-out' },
    ];
    // A spouse swings on the nail for a while; the others settle at once.
    const swing = isSpouse
      ? [[0.72, -7], [0.83, 4.5], [0.92, -2]].map(([offset, degrees]) => ({ offset, transform: `translate(0,0) rotate(${lean * degrees}deg) scale(1)`, easing: 'ease-in-out' }))
      : [{ offset: 0.8, transform: `translate(0,0) rotate(${lean * -3}deg) scale(1.01)`, easing: 'ease-in-out' }];
    body.animate([...flight, ...swing, { offset: 1, transform: 'none' }], { duration: isSpouse ? 1150 : 750, delay: ARRIVE_DELAY_MS, fill: 'backwards' });
  }

  /** The child is pulled up like taffy, and snaps into the grown one: bouncing if well, slumping if badly. */
  function growUp(body, childSrc, isGood) {
    const child = Object.assign(new Image(), { src: childSrc, alt: '' });
    body.querySelector('.bt-photo').append(child);
    child.animate([{ opacity: 1 }, { opacity: 1, offset: 0.36 }, { opacity: 0, offset: 0.52 }, { opacity: 0 }], { duration: 700 }).onfinish = () => child.remove();
    const stretch = [
      { transform: 'none', easing: 'cubic-bezier(.5,0,.3,1)' },
      { offset: 0.14, transform: 'scale(1.12,.84)', easing: 'cubic-bezier(.3,0,.2,1)' },
      { offset: 0.44, transform: 'scale(.72,1.5)', easing: 'ease-in' },
    ];
    const landing = isGood
      ? [{ offset: 0.6, transform: 'scale(1.2,.82)' }, { offset: 0.74, transform: 'translateY(-9%) scale(.95,1.1)' }, { offset: 0.88, transform: 'scale(1.05,.96)' }]
      : [{ offset: 0.62, transform: 'scale(1.25,.66) rotate(5deg)' }, { offset: 0.8, transform: 'scale(1.08,.88) rotate(9deg)' }];
    body.animate([...stretch, ...landing, { transform: 'none' }], { duration: 700 });
  }

  const LEFT_HALF = 'polygon(-20% -20%,56% -20%,44% 22%,58% 45%,42% 70%,52% 120%,-20% 120%)';
  const RIGHT_HALF = 'polygon(56% -20%,120% -20%,120% 120%,52% 120%,42% 70%,58% 45%,44% 22%)';

  /** The frame shudders, cracks, and falls down in two pieces. */
  function breakApart(frame, crackSrc) {
    const body = frame.querySelector('.bt-body');
    body.append(Object.assign(new Image(), { className: 'bt-crack', src: crackSrc, alt: '' }));
    frame.style.zIndex = 40;
    const SHUDDER_MS = 240, FALL_MS = 850;
    body.animate([0, -5, 5, -4, 4, 0].map(shift => ({ transform: `translateX(${shift}px) rotate(${shift / 2}deg)` })), { duration: SHUDDER_MS }).onfinish = () => {
      const otherHalf = body.cloneNode(true);
      frame.append(otherHalf);
      for (const [half, shape, direction] of [[body, LEFT_HALF, -1], [otherHalf, RIGHT_HALF, 1]]) {
        half.style.clipPath = shape;
        half.style.boxShadow = 'none';
        half.animate([
          { transform: 'none', opacity: 1, easing: 'cubic-bezier(.2,.6,.6,1)' },
          { offset: 0.2, transform: `translate(${direction * 22}px,-18px) rotate(${direction * 9}deg)`, opacity: 1, easing: 'cubic-bezier(.5,0,.9,.6)' },
          { transform: `translate(${direction * 95}px,${BOTTOM - 300}px) rotate(${direction * (90 + Math.random() * 60)}deg)`, opacity: 1 },
        ], { duration: FALL_MS, fill: 'forwards' });
      }
      setTimeout(() => frame.remove(), FALL_MS);
    };
  }

  // ---- The wall ----
  /** `pictures` has the addresses { crack, hand, gold }; gold may be missing. Returns { show, glance, move }. */
  function create(parent, pictures, reducedMotion) {
    addStyle();
    const wall = Object.assign(document.createElement('div'), { className: 'bt-wall' });
    parent.append(wall);
    const hanging = new Map(); // by who it is: { frame, body, person, slot, phase }
    let pressedSide = 0;
    let time = 0;
    let reach = 0;                     // 0 to 1: how much they reach for her
    const lean = { angle: 0, speed: 0 }; // everyone's glance at the pressed mouth, as a spring

    function hang(person, slot) {
      const frame = Object.assign(document.createElement('div'), { className: 'bt-frame' });
      frame.innerHTML = '<div class="bt-body"><div class="bt-photo"><img alt=""></div></div>';
      const body = frame.firstElementChild;
      if (pictures.gold) {
        body.classList.add('bt-painted');
        body.append(Object.assign(new Image(), { className: 'bt-gold', src: pictures.gold, alt: '' }));
      }
      wall.append(frame);
      return { frame, body, person, slot, phase: Math.random() * 6.3 };
    }

    function place({ frame }, slot, index) {
      frame.style.cssText += `;left:${slot.x}px;top:${slot.y}px;width:${slot.size}px;height:${slot.size}px;z-index:${10 + index}`;
    }

    function dress(item, person) {
      item.body.querySelector('.bt-photo img').src = person.src;
      const hand = item.body.querySelector('.bt-hand');
      if (person.stillCosts && !hand) item.body.append(Object.assign(new Image(), { className: 'bt-hand', src: pictures.hand, alt: '' }));
      if (!person.stillCosts) hand?.remove();
    }

    /** Shows exactly these people: [{ key, src, age, stillCosts }]. Whoever changed plays their movement. */
    function show(people, { isAnimated }) {
      const canMove = isAnimated && !reducedMotion.matches;
      const slots = slotsFor(people.length);
      const keys = new Set(people.map(({ key }) => key));
      for (const [key, { frame }] of hanging) {
        if (keys.has(key)) continue;
        hanging.delete(key);
        if (canMove && key === 'spouse') breakApart(frame, pictures.crack);
        else frame.remove();
      }
      people.forEach((person, index) => {
        const slot = slots[index];
        const isNew = !hanging.has(person.key);
        if (isNew) hanging.set(person.key, hang(person, slot));
        const item = hanging.get(person.key);
        const before = item.person;
        place(item, slot, index);
        dress(item, person);
        Object.assign(item, { person, slot });
        if (!canMove) return;
        if (isNew) flyIn(item.body, slot, pressedSide, person.key === 'spouse');
        else if (before.age === 'child' && person.age !== 'child') growUp(item.body, before.src, person.age === 'good');
      });
    }

    return {
      show,
      glance(side) {
        pressedSide = side;
        lean.speed += side ? 95 : -95;
      },
      /** Moves everyone on by `seconds`. */
      move(seconds, { wildness, timeLeft }) {
        if (reducedMotion.matches) return;
        time += seconds * (1 + 0.6 * wildness);
        reach += ((timeLeft < REACH_BELOW_SECONDS && timeLeft > 0 ? 1 : 0) - reach) * (1 - Math.exp(-5 * seconds));
        lean.speed += (-170 * lean.angle - 13 * lean.speed) * seconds;
        lean.angle += lean.speed * seconds;
        for (const { frame, slot, phase } of hanging.values()) {
          const inward = slot.x < WIDTH / 2 ? 1 : -1;
          const sway = Math.sin(time * 1.3 + phase) * (1.6 + 2.6 * wildness);
          const lift = Math.sin(time * 0.9 + phase * 1.7) * (2 + 4 * wildness);
          const strain = reach * (1 + 0.35 * Math.sin(time * 5 + phase)); // it takes effort
          frame.style.transform = `translate(${(inward * 24 * strain).toFixed(1)}px,${lift.toFixed(1)}px) rotate(${(slot.tilt + sway - lean.angle + inward * -9 * strain).toFixed(2)}deg) scale(${(1 + 0.07 * reach).toFixed(3)})`;
        }
      },
    };
  }

  global.BadTripFamily = { create };
})(window);
