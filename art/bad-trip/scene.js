/*
 * The Bad Trip scene: the painted world (world.js), the family portraits (family.js), the investments
 * in the sky (investments.js) and the sober cubicle at death. Load pictures.js and those three first.
 *
 *   const scene = BadTripScene.create(element, { basePath });
 *   scene.setTimeLeft(seconds);
 *   scene.setFamily({ spouse, kids: [{ id, file, age }], dog, cat });
 *   scene.setInvestments([{ file, size, count }]);  // size is 'small', 'medium' or 'large'
 *   scene.swallow(side);     // 0 is left, 1 is right; investments pay
 *   scene.setDead(isDead);
 *   scene.destroy();
 */
(function (global) {
  'use strict';

  const LONGEST_STEP_SECONDS = 0.05; // after a hiccup, carry on instead of leaping ahead

  const STYLE = `
    .bt-scene-root{position:relative;width:100%;height:100%;overflow:hidden;background:#2B1238}
    .bt-canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
    .bt-cubicle{position:absolute;inset:0;z-index:20;background:#CFC8BA}
    .bt-cubicle img{width:100%;height:100%;object-fit:cover;display:block}
    .bt-cubicle[hidden]{display:none}`;

  function addStyle() {
    if (document.getElementById('bt-scene-style')) return;
    document.head.append(Object.assign(document.createElement('style'), { id: 'bt-scene-style', textContent: STYLE }));
  }

  const pickOne = list => list[Math.floor(Math.random() * list.length)];
  function shuffle(list) {
    const shuffled = [...list];
    for (let index = shuffled.length - 1; index > 0; index--) {
      const other = Math.floor(Math.random() * (index + 1));
      [shuffled[index], shuffled[other]] = [shuffled[other], shuffled[index]];
    }
    return shuffled;
  }

  function create(element, { basePath = '', staticMode = false, onSwallow } = {}) {
    addStyle();
    const pictures = global.BadTripPictures;
    const address = file => basePath && file ? `${basePath.replace(/\/+$/, '')}/${file}` : file;
    const reducedMotion = global.matchMedia('(prefers-reduced-motion: reduce)');

    // This run's own pictures
    const picked = {
      worlds: Object.fromEntries(Object.entries(pictures.worlds).map(([stage, files]) => [stage, address(pickOne(files))])),
      sky: shuffle(pictures.sky).map(address),
      death: address(pickOne(pictures.death)),
    };

    element.innerHTML = '<div class="bt-scene-root"><canvas class="bt-canvas"></canvas><div class="bt-cubicle" hidden><img alt=""></div></div>';
    const root = element.firstElementChild;
    const cubicle = root.querySelector('.bt-cubicle');
    cubicle.firstElementChild.src = picked.death;

    const world = global.BadTripWorld.create(root.querySelector('canvas'), picked);
    const family = global.BadTripFamily.create(root, {
      crack: address(pictures.icons.frameCrack),
      gold: address(pictures.ui?.portraitFrame),
      badFrame: address(pictures.ui?.portraitFrameBad),
    }, reducedMotion);

    const investments = global.BadTripInvestments.create(root, reducedMotion);
    let pressedSide = 0;
    let timeLeft = 10;
    let isDead = false;
    let isStill = staticMode;
    let nextFrame = 0;
    let lastFrameAt = 0;

    function frame(now) {
      nextFrame = requestAnimationFrame(frame); // first, so that one failed frame can't freeze the scene
      const seconds = lastFrameAt ? Math.min(LONGEST_STEP_SECONDS, (now - lastFrameAt) / 1000) : 0;
      lastFrameAt = now;
      const wildness = world.draw(seconds);
      family.move(seconds, { wildness, timeLeft });
      investments.move(seconds, wildness);
    }

    function play() {
      cancelAnimationFrame(nextFrame);
      lastFrameAt = 0;
      if (isDead) return;
      if (isStill || reducedMotion.matches) world.drawStill();
      else nextFrame = requestAnimationFrame(frame);
    }

    function kidPicture({ id, file, age = 'child' }) {
      return file ?? pictures.kids.find(kid => kid.id === id)?.[age];
    }

    play();
    return {
      setStatic(shouldBeStill) {
        isStill = shouldBeStill;
        play();
      },
      setTimeLeft(seconds) {
        timeLeft = seconds;
        world.setTimeLeft(seconds);
        if (isStill || reducedMotion.matches) world.drawStill();
      },
      setFamily({ spouse, kids, dog, cat }) {
        const people = [
          spouse && { key: 'spouse', src: address(spouse.file ?? spouse) },
          ...kids.map((kid, index) => ({ key: `kid ${kid.id} ${kid.file ? '' : index}`, src: address(kidPicture(kid)), age: kid.age })),
          dog && { key: 'dog', src: address(dog) },
          cat && { key: 'cat', src: address(cat) },
        ].filter(Boolean);
        family.show(people, { isAnimated: !isStill });
      },
      setInvestments(list) {
        investments.show(list.map(({ file, size, count }) => ({ src: address(file), size, count })), { side: pressedSide, isAnimated: !isStill });
      },
      swallow(side) {
        pressedSide = side;
        family.glance(side);
        investments.pay();
        onSwallow?.(side);
      },
      /** Sobering up is a hard cut on purpose. */
      setDead(shouldBeDead) {
        isDead = shouldBeDead;
        cubicle.hidden = !isDead;
        play();
      },
      getPickedAssets: () => picked,
      destroy() {
        cancelAnimationFrame(nextFrame);
        element.innerHTML = '';
      },
    };
  }

  global.BadTripScene = { create };
})(window);
