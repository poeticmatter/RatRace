# Rat Race: five art directions to compare

**The rules have changed since this was written. Read `ART_UPDATE.md` as well; where they disagree, it wins. Above all: nothing is SVG any more. Everything is painted.**

For Gemini (Antigravity), from Claude, 2026-12-29. Build **the same small sample in all five styles**. Aurore then picks one, and only that one gets finished.

| | Direction | Style | Ten seconds are |
|---|---|---|---|
| 1 | **Rat wheel** | Flat screen-printed cartoon | Ten rungs of a running wheel |
| 2 | **Dance of Death** | Medieval manuscript | Ten bands of a burning candle |
| 3 | **Beat the Clock** | 1970s TV game show | Ten giant light bulbs |
| 4 | **Crossing** | Road signs and pictograms | Ten stripes of a zebra crossing |
| 5 | **Bad Trip** | Surrealist painting, going psychedelic | Ten eyes on a clock face, closing |

Direction 1 is described in `ART_DIRECTION.md`. Use its look and characters, but build only the sample described here. Directions 2 to 5 are below. Both 1 and 5 have a rat, so take special care that they look nothing alike: 1 is a cheerful cartoon animal, 5 is a painted human being who is losing her grip.

**Keep them apart.** Don't share drawings, fonts, layouts or textures between directions. If two samples look like the same game with different colours, one of them has failed.

## Rules for all five

- **Two buttons, side by side, at the bottom**, each at least 300 px wide and 300 px tall on a 720 × 1280 screen. Everything else in the layout may change with the direction.
- **A pair must be readable in half a second.** At most two rows on a button: the gain on top and larger, the cost below and smaller.
- **Colour says which resource it is** (money, time or family). **Shape says whether you gain it or pay it.** Every number also has a `+` or `−`. Never use red and green for good and bad.
- **Income uses the money colour** but a clearly different icon from one-off money.
- **No words on the play screen and no emoji.** Only numbers, `$`, `s` and `/s`.
- **The seconds left are always shown as a large number too**, not only as a picture.
- **No men anywhere.** People are women or non-binary; animals and other creatures are fine.
- **No more than three flashes a second.** With "reduce motion" on, keep the changes and drop the movement.
- **Nothing loads from the web.** Fonts are bundled files with a licence that allows it. Pictures may be SVG or generated images, but all numbers and text must be real text.

## The sample

One page per direction: `art/rat-wheel/index.html`, `art/dance-of-death/index.html`, `art/beat-the-clock/index.html`, `art/crossing/index.html` and `art/bad-trip/index.html`. Everything it needs stays in its own folder. It must open by double-clicking, with no build step or server, and scale to fit any window while keeping the 9:16 shape.

The part of the address after `#` chooses what it shows. Use exactly this content, so the five can be compared fairly:

| Address | Shows |
|---|---|
| `#early` | 7.4s left, $1,240, +$34/s. Family: wife, one kid. **Left button:** +$180, −1.5s. **Right button:** a kid joins, who gives +0.25s on every later pick and costs −$8/s |
| `#late` | 2.1s left, $8,600, +$120/s. Family: wife, three kids, dog. **Left button:** +2.0s. **Right button:** +$45/s, −$600 |
| `#dead` | The obituary: "Marguerite Bell, 34" and "Survived by her wife, three kids, and a dog who inherited her estate of $5000." Below it, a large "Again" button |
| `#run` | The clock runs from 10 to 0, using the `#late` family, then shows `#dead` for three seconds and repeats. Pressing either button gives back two seconds, with its animation |

`#early` and `#late` are still pictures. With nothing after the address, show `#run`.

**Don't edit** `index.html` in the main folder, `art/compare.html`, or another direction's folder.

---

## 2. Dance of Death

**Style: a medieval illuminated manuscript.** Parchment, wobbly black pen lines, flat paint, a little gold leaf, and the strange deadpan creatures monks drew in the margins.

**Why it fits.** Medieval artists painted the *Danse Macabre*, where Death leads away rich and poor alike, to say what this game says: you can't take it with you.

**The scene.** A tall candle with ten painted bands stands in the middle of the page. It burns down one band per second; when she gains time, wax climbs back up. The seconds left are written in the glow of its flame. She stands on one side of it, a merchant woman in a big hat, her purse getting fatter. On the other side a small, polite skeleton waits, and takes a step closer with each lost band. At 1 second it offers her its hand.

**Family.** They gather along the bottom margin: her wife, kids in pointed hoods, and a dog with the wrong, slightly human face that medieval animals have.

| | Look |
|---|---|
| Parchment `#EBDDBB`, ink `#2A1C14` | Page, outlines, all numbers |
| Money: gold `#D9A21B` | Coin stamped with a queen's head. Income: a hen on a pile of golden eggs |
| Time: blue `#2F5DA8` | A short piece of candle, lit |
| Family: rose `#C4476A` | A heart held in two hands. "On every later pick": the heart circled by a vine |
| **Gain** | Painted in solid colour inside a gold frame |
| **Cost** | Pen outline only, unpainted, with a skeleton hand taking it |
| Lettering | Numbers in a bold, plain old-style serif, such as Almendra Bold. Blackletter only for the name in the obituary; it is too slow to read elsewhere |

**Buttons:** two parchment panels with thick painted borders. Keep vines and ornament out of the middle, where the numbers are.

**Death.** The flame goes out and the page darkens. She takes the skeleton's hand and they dance off, purse left behind on the ground. The obituary is a new manuscript page: a large decorated first letter, the text, and her family in the margin already counting the coins.

**Main risk:** too much detail. The candle and the two buttons must win over everything else.

---

## 3. Beat the Clock

**Style: a 1970s TV game show.** Rounded stripes in thick bands, a glittering studio set, rows of warm bulbs, a slightly soft and grainy TV picture.

**Why it fits.** Two buttons, a loud clock, and a choice between the money and going home: the game already is a game show. Her life is the episode.

**The scene.** We look at the stage head-on. Ten giant bulbs form an arch across the top, with the seconds in huge numbers beneath it. A bulb goes out each second, and relights when she gains time. She stands at a podium in a loud wide-collared suit; the front of the podium is the scoreboard with her money. The host, a glamorous non-binary person with silver hair and a sequinned jacket, smiles all the way through, including the end.

**Family.** They are the studio audience in the front row, seen from behind, cheering. The first seats are empty; each person who joins takes one.

| | Look |
|---|---|
| Brown `#3B1F1A`, orange `#E8622C`, cream `#FFF0D0` | Set, stripes, light text |
| Money: gold `#FFC21A` | A fat stack of notes. Income: a slot machine paying out |
| Time: turquoise `#3FD0C9` | A light bulb |
| Family: pink `#FF86B0` | A heart made of small bulbs. "On every later pick": the heart with lights chasing around it |
| **Gain** | A lit sign: solid colour with glowing bulbs around it |
| **Cost** | The same sign switched off: dark, with only a thin coloured tube outline |
| Lettering | Rounded, heavy 1970s letters, such as Chango for the obituary name; a plain heavy sans for all numbers |

**Buttons:** two huge domed plastic buzzers in shiny housings, which sink when pressed. The icons and numbers sit on a flat dark panel on each dome, so the shine never covers them.

**Under 3 seconds:** the studio lights dim to one spotlight on her, and the audience leans forward.

**Death.** The picture collapses to a white dot, like an old TV being switched off. The obituary then appears as the show's closing credits, cream on brown, with a frozen picture of her waving with her family. The host is still smiling.

**Main risk:** lights everywhere. Only the clock bulbs and the gains may glow brightly.

---

## 4. Crossing

**Style: road signs and airport pictograms.** Pure geometric shapes, a few flat colours, no outlines, no texture, no faces. Think of the figure on a pedestrian light, given a whole life.

**Why it fits.** A crossing light is a countdown everyone has already hurried to beat, and its symbols are made to be understood without words.

**The scene.** We look straight down the road from above, and the crossing runs up the screen: ten thick white stripes on black asphalt. She is a pictogram woman with a bun and a briefcase, walking up it. Each second, the stripe behind her disappears. When she gains time, new stripes appear ahead of her. She stays in the same place on screen while the road slides under her, so the stripes ahead are always the time she has left. At the top, a pedestrian light shows the seconds in large dotted numbers.

**Family.** They walk behind her holding hands, like a school outing: her wife, then the kids by height, then the dog on a lead. The line gets longer and funnier. All are simple figures seen from the side, told apart by outline: hair, height and tail.

| | Look |
|---|---|
| Asphalt `#17191C`, white `#FFFFFF` | Road, stripes, figures, numbers |
| Money: yellow `#FFD100` | A circle with `$` cut out. Income: a parking meter with a coin going in |
| Time: light blue `#4DB8FF` | Two crossing stripes |
| Family: pink `#FF7AB8` | Two figures holding hands. "On every later pick": the same figures inside a roundabout arrow |
| **Gain** | A solid coloured sign with a black symbol |
| **Cost** | A black sign with a coloured edge and symbol, crossed by one diagonal bar, like "no parking" |
| Lettering | A clear road-sign typeface such as Overpass, heaviest weight. Dotted numbers only for the clock |

**Buttons:** two road signs, filling the space they are given. The diagonal bar goes behind the number, never through it.

**Under 3 seconds:** the crossing light starts to blink slowly and everyone breaks into a run.

**Death.** The light changes to the standing "stop" figure and everything freezes. The last stripe goes, and she becomes a painted outline on the road. The obituary is a large, tidy road sign, with the family as a row of symbols beneath the text, and an arrow pointing onward for them.

**Main risk:** looking cold or unfinished. The humour has to come from how the figures move and queue.

---

## 5. Bad Trip

**Style: surrealist oil painting, going psychedelic.** Start from the calm, exact dream paintings of the 1930s and 40s: smooth paint, long shadows, impossible things shown as if they were normal. As time runs out, the colours turn acid and everything solid begins to melt, breathe and repeat.

**Why it fits.** She isn't a rat. She is a woman in an office who is hallucinating that she is one, because that is what her life feels like.

**The scene.** An office cubicle stands in an endless desert under a painted sky. She runs on the spot in her work clothes, on a desk that stretches to the horizon. Above her hangs a huge pale clock face with **ten eyes where the numbers should be**. One eye closes each second, and one opens when she gains time. The seconds left are written large in the middle of the face.

**She turns into a rat as her time runs out**, and gaining time turns her back:

| Time left | Her | The world |
|---|---|---|
| Over 8s | A tired woman in a blazer. Only her shadow has a tail | Calm, nearly ordinary |
| 5 to 8s | Real ears and a tail; she hasn't noticed | The cubicle walls sag; the desk ripples |
| 2 to 5s | Whiskers, snout, paws on the keyboard | Acid colours; the shadows run without her |
| Under 2s | A complete rat in a blazer, on all fours | The sky is a maze seen from above, and she is also in it, tiny |

This says what the game says: people give you life, so family literally keeps her human.

**Family.** They stay calm and human, because they are real. They float beside her in gilded picture frames: her wife, the kids, the dog. In the last two seconds they lean out of the frames and reach for her.

| | Look |
|---|---|
| Desert `#E3A857`, sky `#6FB7C9`, plum `#2B1238` | The calm world, and the dark inside the buttons |
| Acid green `#B6F23C`, violet `#8A3FFC` | Take over the world as time runs out; never used in icons |
| Money: yellow `#FFE04A` | A coin with a bite missing, like cheese. Income: a brass tap dripping coins |
| Time: cyan `#58E1F5` | A wide-open eye |
| Family: coral pink `#FF7F9F` | A heart with two small ears. "On every later pick": the heart circled by a long tail that ends in an arrowhead |
| **Gain** | Solid colour, crisp edges |
| **Cost** | A hollow outline whose lower edge melts and drips |
| Lettering | A heavy, simple sans for all numbers, such as Archivo Black. Numbers never melt |

**Buttons:** two huge open mouths with painted lips. The inside is flat dark plum, and the icons and numbers sit there. When pressed, the mouth snaps shut and swallows the choice, and is open again with the next pair at once.

**Death.** The trip stops instantly: no melting, no colour. A plain beige cubicle under office lighting, painted realistically, with her blazer on an empty chair and one small, ordinary rat sitting on the desk. The obituary is a memo pinned to the cubicle wall, beside a framed photo of her family.

**How to build it.** Generate the painted scene as pictures, in separate layers (sky, desert, cubicle, her four stages, the family) so they can move independently. Draw the eyes, mouths and icons as SVG so they stay sharp. Change stages with a quick dissolve.

**Main risk:** chaos. Melting, rippling and acid colours belong to the background; the clock number and the insides of the mouths stay still and flat. Keep all distortion slow, so nobody feels sick, and switch it off with "reduce motion". Show no drugs: the trip is in how things look.

---

## Order of work

1. Build one direction completely, all four addresses, before starting the next. Order: 1, 4, 3, 5, 2.
2. After each, open `art/compare.html` and check it at the size of a real phone, about 375 px wide.
3. When all five are done, stop. Aurore picks.

Spend the effort on the buttons and the clock first, then the main character, then everything else.
