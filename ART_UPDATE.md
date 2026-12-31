# Bad Trip: full art brief

For Gemini (Antigravity), from Claude, 2026-12-29. **Aurore chose Bad Trip.** Leave `art/dance-of-death/` exactly as it is and work only in `art/bad-trip/`.

The style, colours and scene are in `ART_OPTIONS.md`, section 5. Where that file and this one disagree, this one wins. These rules from it still hold: no words or emoji during play, nothing loaded from the web, `+` or `−` on every number, never red and green for good and bad, no drugs shown.

**Deadline.** The jam closes on Thursday 31 December at 17:00 Israel time, and the art still has to be built into the game. Have the must-haves (section 8) done by **Wednesday evening**.

**Don't edit** anything outside `art/bad-trip/`. To see the rules working, open the main `index.html`. Its look is a placeholder, but its button layout is the one to follow.

## NEW, do this first: a distorted frame

**One picture:** `img/ui/portrait-frame-distorted.webp`, 320 × 320 px. It goes around the portraits of children who grew up badly, during play and at the end.

- The **same carved gold frame** as `portrait-frame.webp`, but **distorted**, as if the world of `cubicle-4` had bent it: twisted, wavy, melting out of shape.
- **Not deteriorated.** Aurore's words. No cracks, rust, dirt, missing pieces or dull gold. It is as rich and shiny as the straight one.
- The difference must be obvious at 60 px wide, next to straight frames.
- See-through in the middle and around it, clean edges without a halo.
- Behind it lies a square picture, from pixel 45 to 275 both ways. The wood must **cover the edge of that square all the way round**, so nothing sticks out and there are no gaps.
- Aurore rejected a version that only bent the straight frame into waves with a script. Paint a new one.
- When it is finished, add it to `ui` in `pictures.js`: `distortedFrame: 'img/ui/portrait-frame-distorted.webp'`. The game then uses it by itself.

The open hand (`still-costs-hand`) is no longer used.

---

## Done: investments

Everything you delivered so far is in the game, and it looks wonderful. All the steps below this section are done.

**Why.** Family fills the scene with portraits, but the things that make her rich are only a small number. Aurore wants them to be **real objects on the desk**. Then you see at a glance whether her life has filled up with people or with money.

**What to paint: 12 objects,** surreal, in the same oil style as the sky objects (`sky-01` to `sky-04` are exactly right). Each one is something that makes money by itself. As she gets richer, they get stranger and more greedy.

| Size | Files in `img/investments/` | Ideas |
|---|---|---|
| **Small:** modest and a little sad | `small-1.webp` to `small-4.webp` | A potted plant with coins for leaves. A piggy bank with a real pig's worried face. A jar in which banknotes swim like goldfish. A desk lamp that drips golden light into a saucer |
| **Medium:** something is off | `medium-1.webp` to `medium-4.webp` | A tiny oil pump drilling into a stack of paper. A typewriter with fingers for keys, typing banknotes. A goose made of office paper on a golden egg. A little house with a mouth for a door, eating coins |
| **Large:** monstrous wealth | `large-1.webp` to `large-4.webp` | A golden tooth as big as a throne, with roots growing into the wood. A small skyscraper with one huge eye at the top. A heart-shaped safe that beats, its door half open. A golden calf in a necktie |

Your own ideas are welcome instead, if they make money and look alive.

**How they are used**

- They **float in the sky** above the cubicle, 110 to 170 px wide on the 720 px screen, and **grow to twice that** when she buys the same one again. At the end they stand on her desk. The same picture is shown inside the mouth when it is offered, only 56 px wide. So the outline must be clear and different for each object, without small details that matter.
- The game wobbles them, and makes them hop each time they pay. Don't paint movement or motion lines.
- Each run uses two kinds of each size.

**Requirements**

- 256 × 256 px, WebP, see-through background, clean edges without a halo.
- **The object stands on the bottom edge** of the picture, seen from slightly above, like the phone in `cubicle-1`. A soft shadow directly under it, no table or floor.
- Light from the upper left. Medium and large objects fill more of the picture than small ones.
- No people, no readable words, no currency sign other than `$`.
- Paint them with the image generator. No shapes drawn with code.

**Add them to `pictures.js`** when they are finished, and add only finished ones:

```js
investments: {
  small: ['img/investments/small-1.webp'],
  medium: ['img/investments/medium-1.webp'],
  large: ['img/investments/large-1.webp'],
},
```

**Order:** one of each size first, then the rest. Tell Aurore after the first three, so that she can say whether the style is right.

**Don't edit any other file.** Claude is changing the layout, the effects and the sounds right now, including `music.js`, `world.js`, `family.js` and `scene.js`.

**Also one icon:** `img/icons/skull.webp`, 160 × 160 px, a small painted rat skull, bone white, simple and bold. Add it to `icons` in `pictures.js` as `skull`. It marks a choice that would kill her.

**If there is quota left after that,** in this order: `dog-03` and `dog-04`, then `kid-07` to `kid-10` at all three ages, then `sky-05` to `sky-08`.

---

## Earlier steps (all done)

Your work is in the real game now, and `preview.html` in the main folder shows all of it. **Aurore looked at it and says: there is too much vector art, and it doesn't match the paintings.**

### The rule from now on: everything is painted

**No vector art anywhere.** No SVG, no shapes drawn with code, and no CSS gradients or borders pretending to be objects. This replaces every line in `ART_OPTIONS.md` that asks for SVG.

- Paint everything with your **image generator**, in the same oil style as `spouse-01`, `dog-01` and the worlds: visible brush strokes, light from the upper left, soft shadows.
- Saving an SVG as a WebP does **not** count. If it has flat colours and even outlines, it isn't finished.
- Icons too. Paint each as a small oil painting of a real object on a see-through background. Keep it simple and bold: it is shown about 23 px wide on a phone, and must still be recognised.
- The only thing that stays as real text is letters and numbers.
- **Colour now also says gain or loss**, because the signs were too slow to read: gains keep their colour (time cyan, money yellow, family pink), and every loss is hot orange `#FF7A3D`. The game does this with the numbers and with light around the throat, so the icons can stay as they are.
- Everything is WebP, see-through where needed, with clean edges and no white or dark halo.

### Order of work

**Done and approved: step 0 (the cubicles), 1 (the mouth), 2 (the icons) and 3 (the portraits).** They are beautiful. **Open: step 4, then step 5.**

**0. FIRST: four new backgrounds, before any portrait.** Aurore's decision: no more running woman. The background is now **one empty office cubicle that slowly goes insane**. The game blends each picture into the next as time runs out, and puts the mouths, clock and family on top.

Files, 720 × 1280 px or larger in the same shape, in `img/worlds/`. Overwrite the tinted stand-ins that are there now:

| File | Time left | What |
|---|---|---|
| `cubicle-1.webp` | 10 to 9 s | **Reality.** An ordinary, slightly sad office. Straight walls, clean desk. Where the maze is in picture 4, there is a **suspended office ceiling with square tiles and strip lights**, seen in the same perspective. Where the dunes are, rows of other cubicles fade into the distance. Calm beige, grey and wood |
| `cubicle-2.webp` | about 6.5 s | **Something is off.** The same room. The ceiling tiles ripple and a few hang loose, showing a strange sky behind them. The wall tops begin to sag, the wood grain moves, the phone cord floats. The far cubicles start to look like dunes. Colours slightly wrong |
| `cubicle-3.webp` | about 4 s | **The sky goes dark.** The ceiling is gone. A dark, swirling purple and teal sky like in `world-3-01`, in which the lines of the maze begin to show. Dunes behind the walls. The walls drip |
| `cubicle-4.webp` | under 1.5 s | **The maze.** `world-4-01` as it is, but **without the big rat and without the small one in the maze**. Paint the cubicle and the wooden desk where the rat was |

**They must line up.** This matters more than anything else:

- Same camera, same room, same objects. The corners of the walls, the edge of the desk, the phone, the papers, the pen cup and the drawers are **on the same pixels** in all four. Only their state changes.
- Start with picture 4, by editing `world-4-01`. Then make 3 by editing 4, make 2 by editing 3, and make 1 by editing 2. Never start one from nothing.
- Lay them over each other at 50%. If you see two phones or two desks, it isn't finished.
- **Nobody is in them.** No woman, no rat, no people or animals.

**What gets covered** (on 720 × 1280): the clock at x 246 to 474, y 376 to 604. The mouths from y 530 to 890, almost the whole width. The money bar at y 890 to 962. The family on the desk from y 978 to 1262. So the maze or ceiling at the top, the horizon, the outer edges and the wood of the desk are what players really see. Make the top 400 px the most interesting part. Keep the desk below y 960 free of objects, because the family photos stand there.

Tell Aurore when the four are done. **Then go on with the cat and the spouses in step 3.**

**1. The mouth, as a real animation.** 8 painted frames, `img/mouth/bite-1.webp` to `bite-8.webp`:

| Frame | Shows | Time |
|---|---|---|
| 1 | At rest: wide open. The mouth looks like this most of the time | Until pressed |
| 2 | Closing: both lips have moved about a third of the way | 30 ms |
| 3 | Nearly shut: a narrow gap, a glimpse of teeth | 30 ms |
| 4 | Shut: lips pressed together and wrinkled. **Nothing of the throat shows** | 50 ms |
| 5 | Swallowing: still shut, pushed forward, cheeks and corners pulled in | 50 ms |
| 6 | Opening: about half, the lips stretching apart | 35 ms |
| 7 | Open too wide: a bit taller than frame 1, the lips thin and stretched | 45 ms |
| 8 | Settling: between frames 7 and 1 | 45 ms |

- Every frame is **684 × 724 px**, with the mouth in the same place and the **corners of the mouth on exactly the same pixels**. Otherwise it jumps.
- It is one mouth in one light. Paint frame 1 first, then make each next frame by **editing the one before it**, not from nothing.
- The lips move like flesh: they bulge, fold and stretch, and the lower lip moves more than the upper. Don't just slide or squash the picture.
- Paint the **dark plum throat** into every frame. The game puts the numbers on top of it, so keep it very dark and calm in the middle. Around the mouth, the picture is see-through.
- The game hides the numbers as the lips close, so the opening must have these heights, always centred on the middle of the picture (y = 362): frame 1: 488 px, frame 2: 320, frame 3: 100, frames 4 and 5: 0, frame 6: 245, frame 7: 520, frame 8: 500. In frames 1, 7 and 8 it is at least 548 px wide.
- Teeth, tongue and wet shine may show at the edges of the opening in frames 2, 3 and 6.

The game already plays these frames. Add this to `pictures.js` and the bite works at once:

```js
mouth: {
  bite: ['img/mouth/bite-1.webp', /* … */ 'img/mouth/bite-8.webp'],
},
```

Check it in `preview.html`, which shows the bite at normal speed and five times slower.

**2. The icons.** All of `img/icons/`, painted, 160 × 160 px, with the same names but ending in `.webp`. Change the file names in `pictures.js` and nothing else. Gain and cost must be told apart by **shape**: the cost version is melting, bitten or broken.

**3. The portraits.** 22 of the 27 are flat avatars that all have the same head. Repaint, under the same names:

- `spouse-02` to `spouse-08`
- `kid-01`, `kid-02` and `kid-03`: `-good` and `-bad`, recognisably the same person as the painted child
- `kid-04`, `kid-05` and `kid-06`: all three ages. The child must look like a small child, not a small adult
- `cat-01`
- `kid-03-child`: crop it so that only the child is in the picture

Keep the ideas: the moth bow tie, the door in the forehead, the fish in the glasses, the clock being eaten. If you can't paint them all, deliver fewer and take the rest out of `pictures.js`. **Six good paintings are better than twenty avatars.**

**4. The clock, frames and panels.** Paint these, and list them in `pictures.js` under `ui`. Claude will put them in the game.

| Name in `ui` | File in `img/ui/` | Size in px | What |
|---|---|---|---|
| `clockFace` | `clock-face.webp` | 612 × 612 | The round clock without eyes. Pale and calm in the middle. It sits in the notch between the two mouths, 224 px wide on the 720 px screen, so keep it bold and simple |
| `eye` (a list) | `eye-1.webp` to `eye-4.webp` | 120 × 96 | One eye closing: open, half shut, nearly shut, shut. Same position in each |
| `portraitFrame` | `portrait-frame.webp` | 320 × 320 | Carved gold picture frame, see-through in the middle |
| `totals` | `totals.webp` | 1184 × 144 | Long, low dark plaque with a gold edge, empty. It lies under the two mouths, with the money in the middle |
| `soundButton` | `sound-button.webp` | 176 × 176 | Round, dark, gold edge, empty |
| `panel` | `panel.webp` | 1000 × 560 | Dark plum panel with a gold edge, empty |
| `memo` | `memo.webp` | 1288 × 560 | Paper memo with a red pin at the top, empty |
| `button` | `button.webp` | 760 × 224 | Yellow painted button, empty |

**5. The sky objects.** Repaint `sky-01` to `sky-04`: a melting pocket watch, a paper plane, a key with a wing, a coffee cup with a cloud. The flat ones have been taken out of `sky` in `pictures.js`; add each one back when it is painted. More are welcome, such as a stapler with legs or a floating phone.

**6. Animations: done, please leave them.** Claude has rebuilt them. `scene.js` now only puts the parts together, `world.js` bends and melts the paintings, and `family.js` moves the portraits. Don't edit these three files. Tell Aurore if something looks wrong in them.

- The pictures in `img/her/` and the old `world-1-01` to `world-4-01` are **no longer used**. Don't make more of them.
- The sample page `art/bad-trip/index.html` is out of date. Use the main `index.html` and `preview.html` instead.
- The gold frames use `ui.portraitFrame` as soon as it is in `pictures.js`.

**8. Then** carry on with "Then" in section 8. New portraits first.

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

**Money bar:** the money she has, and her expenses per pick. Either can be negative.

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

- Use a 2D canvas (`drawImage` in strips or a grid), and CSS transforms, to move the paintings. **Don't use WebGL, `getImageData` or `toDataURL` on the pictures.** The page must work when opened by double-clicking, and browsers block those on local files.
- Avoid SVG filters and CSS blur. They are too slow on phones.
- Aim for 60 frames a second on an ordinary phone, and never below 30. Drop effects before dropping frames.
- Pressing a button must respond at once. Never wait for an animation before showing the next pair.
- **The clock number and everything inside the mouths stay still and sharp.** Only the background, the scene and the frames move.
- No more than three flashes a second. Slow movement only, so that nobody feels sick.
- With "reduce motion" on: no bending, zooming or drifting. Pictures still change.

## 6. Files

Aurore's game will use these directly, so the names and structure matter.

- Every picture and icon is **its own file** in `art/bad-trip/img/`, in the folders `spouses/`, `kids/`, `dogs/`, `cats/`, `worlds/`, `her/`, `sky/`, `death/`, `icons/`, `mouth/` and `ui/`. All of them are painted WebP pictures, never SVG.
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

No longer used. Check your work in the main `index.html` and in `preview.html`.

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
