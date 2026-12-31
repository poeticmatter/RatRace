/*
 * One mouth button: the choice inside it, and the bite, played from painted frames.
 * The choice lies over the frames and is cut to the size of the opening, so the lips seem to close
 * over the old numbers. While the mouth is shut the choice is swapped, and it opens on the new one.
 */
globalThis.RatRaceMouth = (() => {
  'use strict';

  // How long each painted frame shows, and the oval of the choice that its opening leaves visible,
  // as fitted to the paintings by eye. The first frame is the mouth at rest, so it isn't listed.
  const NOTHING = 'ellipse(0 0)';
  const BITE = [
    { frame: 1, ms: 30, opening: 'ellipse(46% 27%)' },  // closing
    { frame: 2, ms: 30, opening: 'ellipse(30% 6%)' },   // nearly shut
    { frame: 3, ms: 50, opening: NOTHING },  // shut
    { frame: 4, ms: 50, opening: NOTHING },  // swallowing
    { frame: 5, ms: 35, opening: 'ellipse(35% 10% at 50% 47%)' },  // opening
    { frame: 6, ms: 45, opening: 'none' },  // open too wide
    { frame: 7, ms: 45, opening: 'none' },  // settling
  ];
  const SHUT_FRAME = 3;
  const SHUT_AT_MS = BITE.slice(0, SHUT_FRAME - 1).reduce((total, { ms }) => total + ms, 0);

  /** What shows this long after the press, and whether the new choice is in place yet. */
  function biteAt(elapsedMs) {
    let left = elapsedMs;
    for (const { frame, ms, opening } of BITE) {
      if (left < ms) return { frame, opening, isSwapped: frame >= SHUT_FRAME, isOver: false };
      left -= ms;
    }
    return { frame: 0, opening: 'none', isSwapped: true, isOver: true };
  }

  /**
   * `button` holds a canvas with an .inside element over it.
   * `frames` are the addresses of the 8 painted frames, or undefined while there are none.
   */
  function create(button, { frames, speed = 1 } = {}) {
    const inside = button.querySelector('.inside');
    const canvas = button.querySelector('canvas');
    const context = canvas.getContext('2d');
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    const images = (frames ?? []).map(src => Object.assign(new Image(), { src }));
    let isReady = false;
    let waiting = null; // the choice that appears once the mouth is shut
    let animation = 0;
    let isShut = false;
    let shownOpening = NOTHING;

    function draw({ frame, opening }) {
      shownOpening = opening;
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.drawImage(images[frame], 0, 0, canvas.width, canvas.height);
      inside.style.clipPath = opening;
    }
    /** The mouth when nothing is moving: open on a choice, or shut while there is none. */
    function drawAtRest() {
      draw(isShut ? { frame: SHUT_FRAME, opening: NOTHING } : { frame: 0, opening: 'none' });
    }

    function putWaitingInside() {
      if (waiting === null) return;
      inside.innerHTML = waiting;
      waiting = null;
    }

    /** Shows a choice at once, with the mouth open. */
    function show(choice) {
      cancelAnimationFrame(animation);
      waiting = null;
      isShut = false;
      inside.innerHTML = choice;
      if (isReady) drawAtRest();
    }

    /** Bites off the choice that is showing, and opens on the next one. */
    function bite(nextChoice) {
      putWaitingInside(); // a quick second press bites the choice that was on its way
      playTo(nextChoice, 0);
    }

    /** Shuts the mouth, with nothing in it. */
    function shut() {
      show('');
      isShut = true;
      if (isReady) drawAtRest();
    }

    /** Closes the mouth over its choice, and keeps it shut. */
    function close() {
      if (!isReady || reducedMotion.matches || shownOpening === NOTHING) return shut();
      cancelAnimationFrame(animation);
      waiting = null;
      const startedAt = performance.now();
      (function step() {
        const moment = biteAt((performance.now() - startedAt) * speed);
        if (moment.isSwapped) return shut();
        draw(moment);
        animation = requestAnimationFrame(step);
      })();
    }

    /** Opens a shut mouth on a choice. */
    const open = choice => playTo(choice, SHUT_AT_MS);

    /** Plays the bite from `fromMs` on, and ends open on the next choice. */
    function playTo(nextChoice, fromMs) {
      if (!isReady || reducedMotion.matches) return show(nextChoice);
      cancelAnimationFrame(animation);
      isShut = false;
      waiting = nextChoice;
      const startedAt = performance.now() - fromMs / speed;
      let shownFrame = null;
      (function step() {
        const moment = biteAt((performance.now() - startedAt) * speed);
        if (moment.isSwapped) putWaitingInside();
        if (moment.frame !== shownFrame) {
          shownFrame = moment.frame;
          draw(moment);
        }
        if (!moment.isOver) animation = requestAnimationFrame(step);
      })();
    }

    /** iPhones sometimes refuse to decode a picture early. It can still be drawn once it has loaded. */
    const prepare = image => image.decode().catch(error => {
      if (image.naturalWidth) return undefined;
      if (image.complete) throw error; // it could not be loaded at all
      return new Promise((resolve, reject) => { image.onload = resolve; image.onerror = () => reject(error); });
    });

    if (images.length) {
      // Decoded before the first bite, or the first one would stutter.
      Promise.all(images.map(prepare)).then(() => {
        canvas.width = images[0].naturalWidth;
        canvas.height = images[0].naturalHeight;
        isReady = true;
        drawAtRest();
      }).catch(error => console.error('The mouth frames could not be loaded.', error));
    }
    return { show, bite, shut, close, open };
  }

  return { create, biteAt, FRAME_COUNT: BITE.length + 1 };
})();
