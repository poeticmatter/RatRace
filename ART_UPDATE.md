# Bad Trip: full art brief

For Gemini (Antigravity), from Claude, 2026-12-29. **Aurore chose Bad Trip.** Leave `art/dance-of-death/` exactly as it is and work only in `art/bad-trip/`.

The style, colours and scene are in `ART_OPTIONS.md`, section 5. Where that file and this one disagree, this one wins. These rules from it still hold: no words or emoji during play, nothing loaded from the web, `+` or `−` on every number, never red and green for good and bad, no drugs shown.

**Deadline.** The jam closes on Thursday 31 December at 17:00 Israel time, and the art still has to be built into the game. Have the must-haves (section 8) done by **Wednesday evening**.

**Don't edit** anything outside `art/bad-trip/`. To see the rules working, open the main `index.html`. Its look is a placeholder, but its button layout is the one to follow.

## Do this next (30 December)

The first delivery is now in the real game: open the main `index.html`. It uses your `pictures.js`, `scene.js` and `music.js` directly, so anything you improve appears there. **Keep every file name and function as it is.**

The scene, the mouths, the clock and the cubicle are right. In this order:

1. **Repaint 22 of the 27 portraits.** They are flat cartoon avatars drawn with code, all with the same head. They must be **paintings, made with your image generator**, in the same oil style as `spouse-01`, `kid-01-child`, `kid-02-child`, `kid-03-child` and `dog-01`, which are right. Replace, under the same names:
   - `spouse-02` to `spouse-08`
   - `kid-01`, `kid-02` and `kid-03`: `-good` and `-bad`, recognisably the same person as the painted child
   - `kid-04`, `kid-05` and `kid-06`: all three ages. The child must look like a small child, not a small adult
   - `cat-01`
   
   Keep the ideas: the moth bow tie, the door in the forehead, the fish in the glasses, the clock being eaten. Don't draw any picture of a person or animal with shapes or code. If you can't paint them all, deliver fewer and take the rest out of `pictures.js`. **Six good paintings are better than twenty avatars.**
2. **Repaint `sky-01` to `sky-04`** the same way. They are flat drawings too.
3. **Crop `kid-03-child`** so that only the child is in the picture. Half of another person's face is showing.
4. **Smooth the melting** in `scene.js`. Each strip moves by its own random amount, so under 5 seconds the picture looks cut into blocks, like a broken video. Neighbouring strips should move almost alike, in slow waves, with more and thinner strips. The same goes for the seam across the picture at 40% of its height.
5. **Smooth her change of stage.** Halfway through she looks like two see-through ghosts. Keep one of the two solid while the other dissolves over it.
6. Then carry on with "Then" in section 8. New portraits first.

## 1. Make many variations

People play this game again and again, a minute at a time. It should never look quite the same twice.

- For every picture below, make **several different versions**, not one. The table gives the target numbers.
- Variations must differ in something you notice at phone size: the person, pose, light, composition, or what is melting. A new tint is not a variation.
- They must still look like one game: same painter, same light from the upper left, same palette.
- Make the first version of everything before the second version of anything. If time runs out, we still have a complete set.

| Picture | Versions | Shape |
|---|---|---|
| Spouses | 24 people | Square, 320 px |
| Children | 16 people, each at 3 ages (see section 3) | Square, 320 px |
| Dogs | 6 | Square, 320 px |
| Cats | 6 | Square, 320 px |
| The world, for each of her 4 stages | 3 each | 720 × 1280 |
| Her, for each of her 4 stages | 3 poses each | Transparent PNG or WebP |
| Things that drift through the sky | 12 | Transparent, up to 256 px |
| Death: the empty cubicle | 3 | 720 wide |

All the pictures together must stay **under 12 MB**. Use WebP or JPG at about 80% quality.

## 2. The people

**She is always a woman, and always the same woman.** Every pose and stage must be recognisable as her: same face, hair and blazer.

**Spouses can be any gender.** Make 8 women, 8 men and 8 non-binary people. The old "no men" rule is gone, for spouses and for children.

**Everyone should look like a different person.** Across the spouses and children, vary age, skin colour, face shape, body size, hair, clothes and culture. Include glasses, grey hair, headscarves, freckles, hearing aids, wheelchairs and so on, as ordinary details and never as a joke. No two should be mistaken for each other at 60 px wide. Don't make them all young, thin or glamorous, and don't base anyone on a real person.

Each portrait has its own small surreal detail, painted as if it were normal: clouds for hair, a fish swimming behind the glasses, a door in a forehead, a moth for a bow tie.

The family stays **calm and human** while the world goes wrong. They are the real thing.

## 3. Children grow up

Each of the 16 children is **one person painted three times**, and must be recognisable as the same person:

| File ending | Who | Effect in the game |
|---|---|---|
| `-child` | A small child | Costs money |
| `-good` | Grown up, turned out well | Gives time on every pick |
| `-bad` | Grown up, turned out badly | Takes time on every pick |

- The player must tell good from bad at 60 px without relying on colour. Good: open, bright, leaning towards her. Bad: turned away, slouching, a clock being eaten or hidden.
- "Bad" should be funny, not cruel.
- Children can be any gender: a mix of girls, boys and non-binary children, who stay the same gender when they grow up. Don't make "bad" lean towards any one gender.
- **Still costs money** is a separate small mark laid over a grown child of either kind: an open hand sticking out of the picture frame. One file.

## 4. Buttons: four fixed rows

Each kind of number always sits at the same height, in both mouths, in every pair. When a row is empty, leave its space empty. Never move the others up. Nothing may touch the lips.

| Row | What | When it shows | Size |
|---|---|---|---|
| 1 | **Who** joins or leaves, with the change in time per pick beside it, small | Family and divorce only | Large picture, small number |
| 2 | **Time** now | Always | Large |
| 3 | **Money** now | Nearly always | Large |
| 4 | **Money per pick** that starts or stops | Assets, kids, pets, divorce | Smaller |

- This replaces "at most two rows, gain on top, cost below". Position says **which resource** it is. The solid or melting icon still says gain or cost.
- Income is paid on every pick, so there is no `/s` any more. Use the tail circle as the mark for "on every pick" everywhere: in row 1, in row 4 and in the totals.
- Row 1 shows the **actual person or pet** who would join, in a small gilded frame, so that players see who they are choosing. A wedding adds a ring to the frame. Divorce shows the current spouse in a frame that is cracked in two.
- Rows 2 and 3 must be readable in half a second.

**Totals at the top:** money, money per pick, and time per pick from the whole family. Any of them can be negative.

**Family frames:** there is no limit on kids. Leave room for a spouse, a dog, a cat and ten kids without covering the clock, her or the buttons. Smaller and overlapping is fine.

## 5. Surreal animations

These should make people say "what is this game". **Don't make video.** Bend and cut the paintings with code.

Make as many of these as you can, in this order:

1. **Breathing.** The whole painting slowly swells and shrinks unevenly, as if the desert had lungs.
2. **Melting.** Vertical strips of the picture slide down at different speeds and leave smears. The cubicle walls and desk melt more as time runs out.
3. **Turning into a rat.** Change between her stages by wobbling both pictures in strips while one dissolves into the other, so that the snout seems to grow.
4. **Portraits come alive.** Eyes follow the button being pressed, a head tilts, hair clouds drift. Cut the eyes out, paint over the holes and move them separately.
5. **Swallowing.** When a button is pressed, the mouth snaps shut, a lump travels down, and it opens with the next pair at once.
6. **Growing up.** The child's picture stretches upward like taffy and snaps into the grown one. Under 0.4 s.
7. **Wedding and divorce.** A new spouse's frame flies in and hooks onto the scene. At a divorce the frame cracks, and the person calmly steps out of it and walks into the desert.
8. **Echoes.** Under 3 seconds, she leaves trails of herself, each a little more rat than the last.
9. **The endless picture.** Under 2 seconds, the scene slowly zooms into a copy of itself inside the clock's centre, behind the number.
10. **Drifting things.** The 12 sky objects float by, turning slowly, at different depths. Move the layers slightly apart for depth.
11. **Sobering up.** At death everything stops in a single frame. No fade.

How intense they are follows the time left: almost still above 8 seconds, wild below 2. Gaining time calms the world down again.

**Pick at random** which animations and pictures appear in each run, so that runs feel different.

### Technical limits

- Use a 2D canvas (`drawImage` in strips or a grid), CSS transforms and SVG. **Don't use WebGL, `getImageData` or `toDataURL` on the pictures.** The page must work when opened by double-clicking, and browsers block those on local files.
- Avoid large SVG filters and CSS blur. They are too slow on phones.
- Aim for 60 frames a second on an ordinary phone, and never below 30. Drop effects before dropping frames.
- Pressing a button must respond at once. Never wait for an animation before showing the next pair.
- **The clock number and everything inside the mouths stay still and sharp.** Only the background, the scene and the frames move.
- No more than three flashes a second. Slow movement only, so that nobody feels sick.
- With "reduce motion" on: no bending, zooming or drifting. Pictures still change.

## 6. Files

Aurore's game will use these directly, so the names and structure matter.

- Every picture and icon is **its own file** in `art/bad-trip/img/`, in the folders `spouses/`, `kids/`, `dogs/`, `cats/`, `worlds/`, `her/`, `sky/`, `death/` and `icons/`. Icons are SVG files, not drawn inside the page.
- Names look like `spouse-01.webp`, `kid-01-child.webp`, `kid-01-good.webp`, `world-3-02.webp` (stage 3, version 2), `her-2-01.webp`.
- List them all in `art/bad-trip/pictures.js`, a plain script and not a module:

```js
window.BadTripPictures = {
  spouses: [{ id: 'spouse-01', word: 'wife', file: 'img/spouses/spouse-01.webp' }], // word: 'wife', 'husband' or 'spouse'
  kids: [{ id: 'kid-01', child: 'img/kids/kid-01-child.webp', good: 'img/kids/kid-01-good.webp', bad: 'img/kids/kid-01-bad.webp' }],
  dogs: ['img/dogs/dog-01.webp'],
  cats: ['img/cats/cat-01.webp'],
  worlds: { 1: [], 2: [], 3: [], 4: [] },
  her: { 1: [], 2: [], 3: [], 4: [] },
  sky: [],
  death: [],
};
```

- Put the animations in `art/bad-trip/scene.js`, separate from the sample page, with these functions:

| Function | What it does |
|---|---|
| `BadTripScene.create(element)` | Draws the scene inside an element and picks this run's random pictures |
| `.setTimeLeft(seconds)` | Chooses the stage and how wild everything is |
| `.setFamily({ spouse, kids, dog, cat })` | Shows exactly these people. `spouse`, `dog` and `cat` are a picture or `null`. Each kid is `{ id, age: 'child' \| 'good' \| 'bad', stillCosts }` |
| `.swallow(side)` | Plays the bite. Side 0 is left, 1 is right |
| `.setDead(isDead)` | Stops everything and shows the cubicle, or starts again |

- Keep `music.js` working as it does now.

## 7. The sample page

`art/bad-trip/index.html` shows these. It should use `scene.js` and `pictures.js`, not its own copies.

| Address | Shows |
|---|---|
| `#early` | 7.4s left, $1,240. Per pick: +$34, +0.82s. Family: spouse, one child. **Left:** −0.7s, +$214. **Right:** a baby joins (+0.09s per pick), +0.2s, +$34, −$8 per pick |
| `#late` | 2.1s left, $8,600. Per pick: +$120, +0.70s. Family: spouse, one child, one grown up well who still costs money, one grown up badly who doesn't, dog, cat. **Left:** +2.7s, +$120. **Right:** +0.3s, −$480, +$45 per pick |
| `#wedding` | 6.0s left, $900. Nobody yet. **Left:** a spouse joins (+0.80s per pick), −2.1s, −$160. **Right:** +3.1s |
| `#divorce` | 5.2s left, $3,150. Per pick: −$40, +0.48s. Family: spouse, two children. **Left:** divorce (−0.45s per pick), −0.2s, −$40, −$12 per pick. **Right:** −2.6s, −$40 |
| `#crowd` | As `#late`, with ten kids of mixed ages |
| `#dead` | The obituary as before, with **the same family** as `#late` in the photo frame |
| `#run` | The clock runs down with everything moving. One child grows up halfway through. Press a button to gain two seconds |
| `#gallery` | Every picture in `pictures.js` with its file name, so that Aurore can reject any she doesn't like |

The family photo on the death screen must match who she really has, so build it from the portraits in small frames on the desk. Don't paint one fixed group photo.

## 8. Order of work

**Must have**

1. The four-row buttons, clock and totals, with all icons as files.
2. `pictures.js` and `scene.js` with one version of everything, plus 8 spouses and 6 children at three ages.
3. Animations 1 to 6 and 11.
4. The death screen.

Stop here once and tell Aurore, so that Claude can start building it into the game.

**Then**

5. The rest of the spouses, children, dogs and cats.
6. The other versions of the worlds and of her.
7. The rest of the animations.

Check each step at about 375 px wide.
