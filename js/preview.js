/* The art preview page: every animation on a loop, and every picture. Reads the game's own art files. */
(() => {
  'use strict';

  const ART = 'art/bad-trip/';
  const SCENE_WIDTH = 720;
  const TICK_MS = 50;
  const pictures = globalThis.BadTripPictures;
  const $ = id => document.getElementById(id);

  // ---- Animations ----
  const pickOne = list => list[Math.floor(Math.random() * list.length)];
  const childOf = (kid, index, age = 'child', stillCosts = false) => ({ id: `child-${index}`, file: kid[age], age, stillCosts });
  const nobody = { spouse: null, kids: [], dog: null, cat: null };

  function smallFamily() {
    return { spouse: pickOne(pictures.spouses).file, kids: [childOf(pickOne(pictures.kids), 0)], dog: pickOne(pictures.dogs), cat: pickOne(pictures.cats) };
  }

  function crowd() {
    const ages = ['good', 'child', 'bad'];
    const kids = Array.from({ length: 10 }, (_, index) =>
      childOf(pictures.kids[index % pictures.kids.length], index, ages[index % ages.length], index % 4 === 0));
    return { ...smallFamily(), kids };
  }

  /** Shows the steps one after another, forever: [[how long in ms, what to do], ...]. */
  function steps(list) {
    const total = list.reduce((sum, [duration]) => sum + duration, 0);
    let shown = -1;
    return (scene, elapsedMs) => {
      let left = elapsedMs % total;
      const current = list.findIndex(([duration]) => (left -= duration) < 0);
      if (current === shown) return;
      shown = current;
      list[current][1](scene);
    };
  }

  // Each `play` returns a function that is called again and again with the scene and the time.
  const DEMOS = [
    {
      name: 'Calm', about: 'Over 9 seconds left. An ordinary office, swaying very slightly.',
      timeLeft: 9, family: () => nobody,
    },
    {
      name: 'Melting', about: '3.5 seconds left. The room flows, and the paint runs down in drips.',
      timeLeft: 3.5, family: () => nobody,
    },
    {
      name: 'Losing her mind', about: 'From 10 seconds to 0 and back, through all four paintings.',
      timeLeft: 10, family: () => nobody,
      play: () => (scene, elapsedMs) => scene.setTimeLeft(5 + 5 * Math.cos(elapsedMs / 2500)),
    },
    {
      name: 'Double vision', about: 'Under 3 seconds, she starts to see double.',
      timeLeft: 2.2, family: () => nobody,
    },
    {
      name: 'Vertigo', about: 'Under 2 seconds, the room tips and closes in.',
      timeLeft: 1, family: () => nobody,
    },
    {
      name: 'Portraits glance', about: 'They lean towards the mouth being pressed: left, then right.',
      timeLeft: 6, family: smallFamily,
      play: () => steps([[1200, scene => scene.swallow(0)], [1200, scene => scene.swallow(1)]]),
    },
    {
      name: 'Portraits reach', about: 'Under 2 seconds, the family strains up towards her.',
      timeLeft: 9, family: smallFamily,
      play: () => steps([[2000, scene => scene.setTimeLeft(9)], [3000, scene => scene.setTimeLeft(1.5)]]),
    },
    {
      name: 'Wedding and divorce', about: 'A new spouse comes out of the mouth and rocks on the desk. Later the frame cracks and falls in two pieces.',
      timeLeft: 7, family: () => nobody,
      play: () => {
        let spouse = null;
        return steps([
          [2500, scene => { spouse = pickOne(pictures.spouses).file; scene.setFamily({ ...nobody, spouse }); }],
          [2500, scene => scene.setFamily(nobody)],
        ]);
      },
    },
    {
      name: 'Growing up', about: 'Pulled up like taffy. The left child turns out well and bounces, the right one badly and slumps. The hand means one still costs money.',
      timeLeft: 7, family: () => nobody,
      play: () => {
        const pickPair = () => {
          const first = Math.floor(Math.random() * pictures.kids.length);
          return [pictures.kids[first], pictures.kids[(first + 1) % pictures.kids.length]];
        };
        let pair = pickPair(); // a slow page can start with the second step
        return steps([
          [1600, scene => {
            pair = pickPair();
            scene.setFamily({ ...nobody, kids: pair.map((kid, index) => childOf(kid, index)) });
          }],
          [2800, scene => scene.setFamily({ ...nobody, kids: [childOf(pair[0], 0, 'good', true), childOf(pair[1], 1, 'bad')] })],
        ]);
      },
    },
    {
      name: 'A big family', about: 'A spouse, ten kids, a dog and a cat.',
      timeLeft: 6, family: crowd,
    },
    {
      name: 'Investments', about: 'They fly up out of the mouth, bounce each time they pay, and grow with every copy.',
      timeLeft: 5, family: () => nobody,
      play: () => {
        const all = Object.entries(pictures.investments).map(([size, files]) => ({ file: files[0], size }));
        const counts = new Map();
        return steps(Array.from({ length: 11 }, (_, index) => [900, scene => {
          if (index === 0) counts.clear();
          scene.swallow(index % 2);
          const next = all[(index - 1 + all.length) % all.length];
          if (index > 0) counts.set(next, (counts.get(next) ?? 0) + 1);
          scene.setInvestments([...counts].map(([thing, count]) => ({ ...thing, count })));
        }]));
      },
    },
    {
      name: 'Sobering up', about: 'At death everything stops at once.',
      timeLeft: 1.2, family: smallFamily,
      play: () => steps([[2500, scene => scene.setDead(false)], [2000, scene => scene.setDead(true)]]),
    },
  ];

  function createDemoCard({ name, about }) {
    const card = document.createElement('article');
    card.className = 'demo';
    card.innerHTML = '<div class="window"><div class="mount"></div></div><h3></h3><p></p>';
    card.querySelector('h3').textContent = name;
    card.querySelector('p').textContent = about;
    return card;
  }

  /** Starts a demo and returns a function that stops it. */
  function startDemo({ timeLeft, family, play }, card) {
    const mount = card.querySelector('.mount');
    mount.style.transform = `scale(${mount.parentElement.clientWidth / SCENE_WIDTH})`;
    const scene = globalThis.BadTripScene.create(mount, { basePath: ART });
    scene.setTimeLeft(timeLeft);
    scene.setFamily(family());
    const update = play?.();
    const startedAt = performance.now();
    const timer = update && setInterval(() => update(scene, performance.now() - startedAt), TICK_MS);
    return () => { clearInterval(timer); scene.destroy(); };
  }

  function showDemos() {
    const demoOf = new Map(DEMOS.map(demo => [createDemoCard(demo), demo]));
    const stopOf = new Map();
    // Eleven moving paintings at once would be too much for a phone.
    const observer = new IntersectionObserver(entries => {
      for (const { target: card, isIntersecting } of entries) {
        if (isIntersecting && !stopOf.has(card)) stopOf.set(card, startDemo(demoOf.get(card), card));
        else if (!isIntersecting && stopOf.has(card)) {
          stopOf.get(card)();
          stopOf.delete(card);
        }
      }
    });
    for (const card of demoOf.keys()) {
      $('demos').append(card);
      observer.observe(card);
    }
  }

  // ---- The bite ----
  function showBites() {
    const frames = pictures.mouth?.bite.map(file => ART + file);
    if (!frames) return;
    const speeds = [{ name: 'The bite', speed: 1, everyMs: 1200 }, { name: 'The bite, five times slower', speed: .2, everyMs: 2600 }];
    for (const { name, speed, everyMs } of speeds) {
      const card = document.createElement('article');
      card.className = 'demo';
      card.innerHTML = `<div class="bite"><canvas></canvas><span class="inside"></span></div><h3>${name}</h3>`;
      $('bites').append(card);
      const mouth = globalThis.RatRaceMouth.create(card.firstElementChild, { frames, speed });
      let seconds = 1;
      mouth.show(`+${seconds}.0s`);
      setInterval(() => { seconds = seconds % 9 + 1; mouth.bite(`+${seconds}.0s`); }, everyMs);
    }
  }

  // ---- Pictures ----
  const baseName = file => file.split('/').at(-1);
  const figure = (file, caption = baseName(file)) =>
    `<figure><a href="${ART + file}"><img loading="lazy" src="${ART + file}" alt=""></a><figcaption>${caption}</figcaption></figure>`;
  const group = (title, figures, className = '') => `<h3>${title} (${figures.length})</h3><div class="grid ${className}">${figures.join('')}</div>`;
  const byStage = stages => Object.entries(stages).flatMap(([stage, files]) => files.map(file => figure(file, `Stage ${stage}: ${baseName(file)}`)));

  function showPictures() {
    const { spouses, kids, dogs, cats, her, worlds, sky, death, icons, mouth, ui, investments } = pictures;
    $('portraits').innerHTML = [
      group('Spouses', spouses.map(({ file, word }) => figure(file, `${baseName(file)} (${word})`))),
      group('Children, then grown up well, then badly', kids.map(({ child, good, bad }) =>
        `<div class="trio">${figure(child)}${figure(good)}${figure(bad)}</div>`), 'trios'),
      group('Dogs', dogs.map(file => figure(file))),
      group('Cats', cats.map(file => figure(file))),
      group('Investments', Object.values(investments).flat().map(file => figure(file))),
    ].join('');
    $('paintings').innerHTML = [
      group('Worlds', byStage(worlds)),
      group('Her', byStage(her)),
      group('Things in the sky', sky.map(file => figure(file))),
      group('Death', death.map(file => figure(file))),
    ].join('');
    $('symbols').innerHTML = [
      group('Icons', Object.values(icons).map(file => figure(file))),
      ...(mouth ? [group('The mouth, frame by frame', mouth.bite.map(file => figure(file)))] : []),
      ...(ui ? [group('Clock, frames and panels', Object.values(ui).flat().map(file => figure(file)))] : []),
    ].join('');
  }

  showDemos();
  showBites();
  showPictures();
})();
