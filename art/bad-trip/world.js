/*
 * The painted world: it wobbles, melts, and turns from one stage into the next.
 *
 * Each painting is bent in two passes. The first shifts thin rows sideways and the second stretches
 * thin columns up and down, so together they move like liquid. Only drawImage is used, because
 * browsers block reading the pixels of pictures in a page that was opened by double-clicking.
 */
(function (global) {
  'use strict';

  const WIDTH = 720;
  const HEIGHT = 936;
  const CROP = 0.77;          // which part of the taller paintings shows: 0 is the top, 1 the bottom
  const HORIZON = 180;        // where the sky meets the desert on screen, in all the paintings
  const HER_X = 360;          // she is painted in the middle
  const SIDE_MARGIN = 34;     // extra picture left and right, so that bending never shows an edge
  const TOP_MARGIN = 26;
  const MELT_SECONDS = 0.8;   // from one stage to the next
  const CALM_DOWN_RATE = 2.4; // how fast the wobble follows the clock; without this, every pick makes it jump
  const STAGE_FLOORS = [8, 5, 2, 0]; // a stage lasts while more than this many seconds are left
  const STAGE_SLACK = 0.35;   // extra seconds needed to go back a stage, so that it doesn't flicker
  const SKY_OBJECTS = 4;
  const DEEPEST_DRIP = 100;

  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
  const smooth = value => value * value * (3 - 2 * value);
  /** A soft bump, 1 in the middle and 0 far away. */
  const bump = (distance, width) => Math.exp(-((distance / width) ** 2));

  function createLayer() {
    const canvas = document.createElement('canvas');
    canvas.width = WIDTH;
    canvas.height = HEIGHT;
    return { canvas, context: canvas.getContext('2d') };
  }

  function loadImage(src) {
    const image = new Image();
    image.src = src;
    return image;
  }
  const isLoaded = image => image.complete && image.naturalWidth > 0;

  /** Paint running down: soft bulges that slowly sink, then ease back, each at its own time and place. */
  function createDrips() {
    const renew = (drip, age) => Object.assign(drip, {
      x: Math.random() * WIDTH, width: 70 + Math.random() * 60, depth: 65 + Math.random() * 50,
      life: 3 + Math.random() * 3, age,
    });
    const drips = Array.from({ length: 6 }, () => renew({}, Math.random() * 3));
    return {
      advance(seconds) {
        for (const drip of drips) {
          drip.age += seconds;
          if (drip.age > drip.life) renew(drip, 0);
        }
      },
      /** How far the paint has sunk at x. */
      depthAt(x) {
        let depth = 0;
        for (const { x: center, width, depth: full, life, age } of drips) {
          depth += full * Math.sin(Math.PI * (age / life) ** 1.6) * bump(x - center, width);
        }
        // Two drips in the same place don't sink twice as far, and her face is mostly spared.
        return DEEPEST_DRIP * Math.tanh(depth / DEEPEST_DRIP) * (1 - 0.7 * bump(x - HER_X, 130));
      },
    };
  }

  /**
   * Draws one thin column of a picture, from sourceTop to sourceBottom, moved to new heights.
   * `slope` tilts it to meet its neighbour, so that steep waves don't turn into stairs.
   */
  function drawColumn(target, picture, { x, width, sourceTop, sourceBottom, top, bottom, slope }) {
    target.setTransform(1, slope, 0, 1, x, top - slope * width / 2);
    target.drawImage(picture, x, sourceTop, width, sourceBottom - sourceTop, 0, 0, width + 0.6, bottom - top);
  }

  /**
   * `worlds` maps stages 1 to 4 to the addresses of the paintings, and `sky` lists things that drift by.
   * Returns { setTimeLeft, draw, drawStill }.
   */
  function create(canvas, { worlds, sky }) {
    canvas.width = WIDTH;
    canvas.height = HEIGHT;
    const screen = canvas.getContext('2d', { alpha: false });
    const paintings = Object.fromEntries(Object.entries(worlds).map(([stage, src]) => [stage, loadImage(src)]));
    const rows = createLayer(), calmLayer = createLayer(), wildLayer = createLayer(), blend = createLayer();
    const drips = createDrips();
    const meltDelays = Array.from({ length: 3 }, () => Math.random() * 7);
    const drifters = sky.slice(0, SKY_OBJECTS).map((src, index) => ({
      image: loadImage(src),
      x: (index + Math.random() * 0.6) * (WIDTH / SKY_OBJECTS),
      y: 50 + (index * 61) % 130,
      speed: (index % 2 ? -1 : 1) * (10 + index * 5),
      size: 70 + (index % 3) * 24,
      turn: Math.random() * 6.3,
      turnSpeed: index % 2 ? -0.22 : 0.17,
    }));

    let timeLeft = 10;
    let stage = 1;
    let wildness = 0;      // 0 calm to 1 wild; follows the clock softly
    let doubleVision = 0;  // comes in under 3 seconds
    let vertigo = 0;       // comes in under 2 seconds
    let flow = Math.random() * 60; // runs faster when it is wild; adding up keeps the waves from skipping
    let steps = 0;         // her running, the same way
    let columnWidth = 4;   // grows on slow phones
    // While she changes stage, the calmer painting melts off the wilder one, or climbs back over it.
    let melt = null;       // { calm, wild, amount, target }: 0 is all calm, 1 is all wild

    // ---- Bending one painting ----
    function rowShift(y) {
      const height = y / HEIGHT;
      const skyward = smooth(clamp((HORIZON + 75 - y) / 170, 0, 1));
      const reach = skyward * (7 + 21 * wildness) + (1 - skyward) * (1.5 + 5 * wildness);
      return reach * (0.6 * Math.sin(height * 13 + flow * 0.9) + 0.4 * Math.sin(height * 25 - flow * 0.6));
    }

    /** Her own small movement: running, typing, or breathing as a rat. */
    function herBounce(paintingStage) {
      if (paintingStage <= 2) return -7 * Math.abs(Math.sin(steps * 4.6));
      if (paintingStage === 3) return 1.6 * Math.sin(steps * 17) * Math.max(0, Math.sin(steps * 2.1));
      return 4 * Math.sin(steps * 3.2);
    }

    function bend(paintingStage, target) {
      const image = paintings[paintingStage];
      if (!isLoaded(image)) {
        target.fillStyle = '#6FB7C9';
        target.fillRect(0, 0, WIDTH, HEIGHT);
        return;
      }
      const scale = image.naturalWidth / WIDTH;
      const sourceTop = Math.max(0, (image.naturalHeight - HEIGHT * scale) * CROP);
      const rowHeight = columnWidth + 2; // the sideways waves are gentle enough for thicker rows
      for (let y = 0; y < HEIGHT; y += rowHeight) {
        rows.context.drawImage(image, 0, sourceTop + y * scale, image.naturalWidth, rowHeight * scale,
          rowShift(y) - SIDE_MARGIN, y, WIDTH + 2 * SIDE_MARGIN, rowHeight + 0.5);
      }

      const bounce = herBounce(paintingStage);
      const melting = wildness ** 1.5;
      /** Where the top, the horizon and the bottom of the painting are at x. */
      function heightsAt(x) {
        const across = x / WIDTH;
        const drip = melting * drips.depthAt(x);
        const top = (4 + 15 * wildness) * (0.6 * Math.sin(across * 7 + flow * 0.7) + 0.4 * Math.sin(across * 12 - flow * 0.5));
        const middle = (2 + 7 * wildness) * Math.sin(across * 5 - flow * 0.55) + drip * 0.75 + bounce * bump(x - HER_X, 110);
        const bottom = 20 + drip + bounce * bump(x - HER_X, 130);
        return { top: top - TOP_MARGIN, middle: HORIZON + middle, bottom: HEIGHT + bottom };
      }
      let left = heightsAt(0);
      for (let x = 0; x < WIDTH; x += columnWidth) {
        const right = heightsAt(x + columnWidth);
        const slope = (right.middle - left.middle) / columnWidth;
        const [top, middle, bottom] = ['top', 'middle', 'bottom'].map(part => (left[part] + right[part]) / 2);
        // Sky and desert share the horizon, so there is never a gap between them.
        drawColumn(target, rows.canvas, { x, width: columnWidth, sourceTop: 0, sourceBottom: HORIZON, top, bottom: middle + 0.5, slope });
        drawColumn(target, rows.canvas, { x, width: columnWidth, sourceTop: HORIZON, sourceBottom: HEIGHT, top: middle, bottom, slope });
        left = right;
      }
      target.setTransform(1, 0, 0, 1, 0, 0);
    }

    // ---- From one stage to the next ----
    function stageFor(seconds) {
      const reached = STAGE_FLOORS.findIndex(floor => seconds > floor) + 1 || STAGE_FLOORS.length;
      if (reached >= stage) return reached;
      return seconds > STAGE_FLOORS[reached - 1] + STAGE_SLACK ? reached : Math.min(stage, reached + 1);
    }

    function changeStage(next) {
      const isInMelt = melt && (next === melt.calm || next === melt.wild);
      if (!isInMelt) {
        const shown = melt ? (melt.amount < 0.5 ? melt.calm : melt.wild) : stage;
        melt = { calm: Math.min(shown, next), wild: Math.max(shown, next), amount: next > shown ? 0 : 1 };
        if (shown === next) melt = null;
      }
      if (melt) melt.target = next === melt.wild ? 1 : 0;
      stage = next;
    }

    /** How far the calm painting has run down at x, in pixels. */
    function meltedDepth(x) {
      const across = x / WIDTH;
      const delay = 0.5 + 0.22 * Math.sin(across * 9 + meltDelays[0]) + 0.17 * Math.sin(across * 17 + meltDelays[1]) + 0.11 * Math.sin(across * 31 + meltDelays[2]);
      const progress = clamp(melt.amount * 1.55 - delay * 0.55, 0, 1);
      return HEIGHT * 1.05 * progress ** 2.1;
    }

    function composeMelt() {
      bend(melt.wild, wildLayer.context);
      bend(melt.calm, calmLayer.context);
      blend.context.drawImage(wildLayer.canvas, 0, 0);
      let left = meltedDepth(0);
      for (let x = 0; x < WIDTH; x += columnWidth) {
        const right = meltedDepth(x + columnWidth);
        const depth = (left + right) / 2;
        drawColumn(blend.context, calmLayer.canvas, {
          x, width: columnWidth, sourceTop: 0, sourceBottom: HEIGHT, top: depth, bottom: depth + HEIGHT, slope: (right - left) / columnWidth,
        });
        left = right;
      }
      blend.context.setTransform(1, 0, 0, 1, 0, 0);
      return blend.canvas;
    }

    // ---- The whole picture ----
    function drawTilted(picture, { zoom, angle, shiftX = 0, shiftY = 0, opacity = 1 }) {
      const centerX = WIDTH / 2, centerY = HEIGHT * 0.6; // low, so that she stays in view
      screen.save();
      screen.globalAlpha = opacity;
      screen.translate(centerX + shiftX, centerY + shiftY);
      screen.rotate(angle);
      screen.scale(zoom, zoom);
      screen.drawImage(picture, -centerX, -centerY);
      screen.restore();
    }

    function drawDrifters(seconds) {
      for (const [index, drifter] of drifters.entries()) {
        drifter.x += drifter.speed * seconds * (1 + 2 * wildness);
        drifter.turn += drifter.turnSpeed * seconds * (1 + 2 * wildness);
        const edge = drifter.size;
        if (drifter.x > WIDTH + edge) drifter.x = -edge;
        if (drifter.x < -edge) drifter.x = WIDTH + edge;
        if (!isLoaded(drifter.image)) continue;
        screen.save();
        screen.globalAlpha = 0.75;
        // They float on the same waves as the sky behind them.
        screen.translate(drifter.x + rowShift(drifter.y), drifter.y + 12 * Math.sin(flow * 0.8 + index * 2));
        screen.rotate(drifter.turn);
        screen.drawImage(drifter.image, -edge / 2, -edge / 2, edge, edge);
        screen.restore();
      }
    }

    function follow(value, target, seconds) {
      return value + (target - value) * (1 - Math.exp(-CALM_DOWN_RATE * seconds));
    }

    function advance(seconds) {
      wildness = follow(wildness, clamp((9.2 - timeLeft) / 7.4, 0, 1), seconds);
      doubleVision = follow(doubleVision, clamp((3 - timeLeft) / 2, 0, 1), seconds);
      vertigo = follow(vertigo, clamp((2 - timeLeft) / 1.5, 0, 1), seconds);
      flow += seconds * (0.8 + 1.7 * wildness);
      steps += seconds * (1 + 0.5 * wildness);
      drips.advance(seconds);
      if (!melt) return;
      const step = seconds / MELT_SECONDS;
      melt.amount = melt.target ? Math.min(1, melt.amount + step) : Math.max(0, melt.amount - step);
      if (melt.amount === melt.target) melt = null;
    }

    /** Draws thicker strips when the phone can't keep up. */
    function adjustDetail(seconds) {
      if (seconds > 0.034) columnWidth = Math.min(10, columnWidth + 1);
      else if (seconds < 0.018 && columnWidth > 4 && Math.random() < 0.02) columnWidth--;
    }

    return {
      setTimeLeft(seconds) {
        timeLeft = clamp(seconds, 0, 10);
        const next = stageFor(timeLeft);
        if (next !== stage) changeStage(next);
      },

      /** Draws the next frame, `seconds` after the last one. */
      draw(seconds) {
        adjustDetail(seconds);
        advance(seconds);
        let picture;
        if (melt) picture = composeMelt();
        else {
          bend(stage, calmLayer.context);
          picture = calmLayer.canvas;
        }
        const zoom = 1 + 0.12 * vertigo;
        const angle = 0.03 * vertigo * Math.sin(flow * 0.7);
        drawTilted(picture, { zoom, angle });
        if (doubleVision > 0.02) {
          drawTilted(picture, {
            zoom: zoom + 0.05 * doubleVision, angle: -angle, opacity: 0.36 * doubleVision,
            shiftX: 20 * doubleVision * Math.sin(flow * 0.8), shiftY: 7 * doubleVision * Math.cos(flow * 0.6),
          });
        }
        drawDrifters(seconds);
        return wildness;
      },

      /** The painting as it is, without any movement. */
      drawStill() {
        melt = null;
        const image = paintings[stage];
        if (!isLoaded(image)) {
          image.addEventListener('load', () => this.drawStill(), { once: true });
          return;
        }
        const scale = image.naturalWidth / WIDTH;
        screen.drawImage(image, 0, Math.max(0, (image.naturalHeight - HEIGHT * scale) * CROP), image.naturalWidth, HEIGHT * scale, 0, 0, WIDTH, HEIGHT);
      },
    };
  }

  global.BadTripWorld = { create, WIDTH, HEIGHT };
})(window);
