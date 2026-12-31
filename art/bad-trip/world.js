/*
 * The painted world: one office cubicle in four states, from ordinary to insane. The four paintings
 * line up, so they are blended into each other as time runs out, and the blend wobbles and melts.
 *
 * The picture is bent in two passes. The first shifts thin rows sideways and the second stretches
 * thin columns up and down, so together they move like liquid. Only drawImage is used, because
 * browsers block reading the pixels of pictures in a page that was opened by double-clicking.
 */
(function (global) {
  'use strict';

  const WIDTH = 720;
  const HEIGHT = 1280;
  const HORIZON = 600;        // where the ceiling or sky meets the ground in all four paintings
  const SIDE_MARGIN = 34;     // extra picture left and right, so that bending never shows an edge
  const TOP_MARGIN = 26;       // the same above and below
  const LEVELS = [0, 220, 440, 660, 960, HEIGHT]; // each column is bent at these heights
  const CALM_DOWN_RATE = 2.4; // how fast the wobble follows the clock; without this, every pick makes it jump
  const PURE_AT_SECONDS = [9.3, 6.6, 3.9, 1.5]; // when each painting shows alone; in between they blend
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
        // Two drips in the same place don't sink twice as far.
        return DEEPEST_DRIP * Math.tanh(depth / DEEPEST_DRIP);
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
    const paintings = Object.keys(worlds).sort().map(stage => loadImage(worlds[stage]));
    const blend = createLayer(), rows = createLayer(), bent = createLayer();
    const drips = createDrips();
    const drifters = sky.slice(0, SKY_OBJECTS).map((src, index) => ({
      image: loadImage(src),
      x: (index + Math.random() * 0.6) * (WIDTH / SKY_OBJECTS),
      y: 70 + (index * 97) % 260,
      speed: (index % 2 ? -1 : 1) * (10 + index * 5),
      size: 46 + (index % 3) * 12, // far away, so that they are not mistaken for investments
      turn: Math.random() * 6.3,
      turnSpeed: index % 2 ? -0.22 : 0.17,
    }));

    let timeLeft = 10;
    let madness = 0;       // 0 to 3: which painting shows, and how far it has turned into the next
    let wildness = 0;      // 0 calm to 1 wild; follows the clock softly
    let doubleVision = 0;  // comes in under 3 seconds
    let vertigo = 0;       // comes in under 2 seconds
    let flow = Math.random() * 60; // runs faster when it is wild; adding up keeps the waves from skipping
    let columnWidth = 4;   // grows on slow phones

    function madnessAt(seconds) {
      if (seconds >= PURE_AT_SECONDS[0]) return 0;
      const next = PURE_AT_SECONDS.findIndex(moment => seconds > moment);
      if (next < 0) return PURE_AT_SECONDS.length - 1;
      const [before, after] = [PURE_AT_SECONDS[next - 1], PURE_AT_SECONDS[next]];
      return next - (seconds - after) / (before - after);
    }

    /** Puts the two paintings around the current madness over each other. Returns false until they are loaded. */
    function blendPaintings() {
      const calm = Math.floor(madness), share = smooth(madness - calm);
      if (!isLoaded(paintings[calm])) return false;
      blend.context.globalAlpha = 1;
      blend.context.drawImage(paintings[calm], 0, 0, WIDTH, HEIGHT);
      if (share > 0.004 && isLoaded(paintings[calm + 1])) {
        blend.context.globalAlpha = share;
        blend.context.drawImage(paintings[calm + 1], 0, 0, WIDTH, HEIGHT);
      }
      return true;
    }

    // ---- Bending it ----
    function rowShift(y) {
      const height = y / HEIGHT;
      const skyward = smooth(clamp((HORIZON - y) / 260, 0, 1));
      const reach = skyward * (7 + 21 * wildness) + (1 - skyward) * (1.5 + 5 * wildness);
      return reach * (0.6 * Math.sin(height * 13 + flow * 0.9) + 0.4 * Math.sin(height * 25 - flow * 0.6));
    }

    /** Where each level of the painting has moved to at x. Waves are strongest above, dripping paint below. */
    function heightsAt(x) {
      const across = x / WIDTH;
      const drip = wildness ** 1.5 * drips.depthAt(x);
      const wave = (3 + 13 * wildness) * (0.6 * Math.sin(across * 7 + flow * 0.7) + 0.4 * Math.sin(across * 12 - flow * 0.5));
      return LEVELS.map(level => {
        const down = level / HEIGHT;
        return level + wave * (1 - 0.6 * down) + drip * smooth(Math.min(1, down * 1.6)) + TOP_MARGIN * (2 * down - 1);
      });
    }

    function bend() {
      const target = bent.context;
      if (!blendPaintings()) {
        target.fillStyle = '#2B1238';
        target.fillRect(0, 0, WIDTH, HEIGHT);
        return;
      }
      const rowHeight = columnWidth + 2; // the sideways waves are gentle enough for thicker rows
      for (let y = 0; y < HEIGHT; y += rowHeight) {
        const shift = rowShift(y), nextShift = rowShift(y + rowHeight);
        // Leaning each row towards the next keeps straight lines from turning into stairs.
        rows.context.setTransform(1, 0, (nextShift - shift) / rowHeight, 1, shift - SIDE_MARGIN, y);
        rows.context.drawImage(blend.canvas, 0, y, WIDTH, rowHeight, 0, 0, WIDTH + 2 * SIDE_MARGIN, rowHeight + 0.6);
      }
      rows.context.setTransform(1, 0, 0, 1, 0, 0);

      let left = heightsAt(0);
      for (let x = 0; x < WIDTH; x += columnWidth) {
        const right = heightsAt(x + columnWidth);
        for (let section = 0; section < LEVELS.length - 1; section++) {
          // Neighbouring sections share an edge, so there is never a gap between them.
          drawColumn(target, rows.canvas, {
            x, width: columnWidth, sourceTop: LEVELS[section], sourceBottom: LEVELS[section + 1],
            top: (left[section] + right[section]) / 2,
            bottom: (left[section + 1] + right[section + 1]) / 2 + 0.5,
            slope: (right[section] - left[section] + right[section + 1] - left[section + 1]) / 2 / columnWidth,
          });
        }
        left = right;
      }
      target.setTransform(1, 0, 0, 1, 0, 0);
    }

    // ---- The whole picture ----
    function drawTilted(picture, { zoom, angle, shiftX = 0, shiftY = 0, opacity = 1 }) {
      const centerX = WIDTH / 2, centerY = HEIGHT * 0.5;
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
        screen.globalAlpha = 0.7 * clamp(madness, 0, 1); // nothing floats in an ordinary office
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
      madness = follow(madness, madnessAt(timeLeft), seconds);
      wildness = follow(wildness, clamp((9.2 - timeLeft) / 7.4, 0, 1), seconds);
      doubleVision = follow(doubleVision, clamp((3 - timeLeft) / 2, 0, 1), seconds);
      vertigo = follow(vertigo, clamp((2 - timeLeft) / 1.5, 0, 1), seconds);
      flow += seconds * (0.8 + 1.7 * wildness);
      drips.advance(seconds);
    }

    /** Draws thicker strips when the phone can't keep up. */
    function adjustDetail(seconds) {
      if (seconds > 0.034) columnWidth = Math.min(16, columnWidth + 2);
      else if (seconds < 0.018 && columnWidth > 4 && Math.random() < 0.02) columnWidth--;
    }

    return {
      setTimeLeft(seconds) {
        timeLeft = clamp(seconds, 0, 10);
      },

      /** Draws the next frame, `seconds` after the last one. */
      draw(seconds) {
        adjustDetail(seconds);
        advance(seconds);
        bend();
        const picture = bent.canvas;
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

      /** The right blend for the time left, without any movement. */
      drawStill() {
        madness = madnessAt(timeLeft);
        if (blendPaintings()) return screen.drawImage(blend.canvas, 0, 0);
        paintings[Math.floor(madness)].addEventListener('load', () => this.drawStill(), { once: true });
      },
    };
  }

  global.BadTripWorld = { create, WIDTH, HEIGHT };
})(window);
