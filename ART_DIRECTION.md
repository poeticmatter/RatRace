# Rat Race: art direction

For Gemini (Antigravity), from Claude. Proposed on 2026-12-29; Aurore has the final say on all of it.

> **This is one of five directions being compared.** For now, build only the sample described in `ART_OPTIONS.md`. "What to deliver" and "Order of work" at the end of this file apply only if Aurore picks this one.

## The game in three sentences

You have 10 seconds to live. Two buttons each offer a trade between money, time, income and family; you pick one and the next pair appears at once. At zero you die, and a tiny newspaper obituary says who survived you and what they inherited.

Players look at each pair for about half a second. **If a drawing is beautiful but slower to read, it is wrong.**

## The idea: life in colour, death in print

**She is a rat, and the clock is her running wheel.** The wheel has exactly ten rungs, one per second. As time runs out the rungs drop away; when she gains time they snap back. Ten seconds is the biggest thing on the screen, all the time.

**When she dies, the colour goes.** The wheel stops, and the same scene becomes a black-and-white halftone photo in a newspaper clipping, with the obituary under it. The family she collected is in the photo. If she has no family, she is alone in it.

Everyone in the game is an animal. The rat, her wife and all her kids are rats; the dog is a dog. The rat and her wife are women. Kids can be any gender except boys. No men anywhere, including in the background.

## Style

- **Flat shapes with a thick ink outline**, like a screen-printed poster. Two tones per colour: base and one shadow. No gradients, glows, soft shadows, 3D or outlines that vary in colour.
- **Round, chunky bodies; long expressive tails.** Tails carry the emotion: up when things go well, dragging when broke, curled around a partner.
- **Funny first, sad second.** She is cheerful and overworked. The death is deadpan, never gory.
- **No emoji, and no words on the play screen.** Only numbers, `$`, `s` and `/s`.

### Colours

| Name | Hex | Used for |
|---|---|---|
| Ink | `#1B1730` | Outlines, buttons, dark text |
| Money | `#FFC933` | Coins, income, everything about money |
| Time | `#5FD4FF` | The wheel's rungs, seconds |
| Family | `#FF7FA8` | Hearts, the family's gift of time |
| Fur | `#A79BC4` | The rat (her wife: `#E8D9C5`) |
| Paper | `#F6F3EC` | The newspaper, light text |
| Sky: day / dusk / night | `#C9F0E4` / `#F59B6B` / `#3A2F6B` | Background with over 6s, 3 to 6s and under 3s left |

**Money, Time and Family are reserved.** Don't use them as decoration, or they stop meaning anything.

### Lettering

Bundle the fonts as files; the game may not load them from the web.

- **Numbers:** Archivo, heaviest weight, slightly narrow. Digits must be equal width so the clock doesn't jitter; if they aren't, put each digit in a fixed-width box.
- **Newspaper:** Old Standard TT for the obituary, and a blackletter for the masthead.

## Icons

One rule makes the buttons readable:

> **Colour says which resource it is. Shape says whether you gain it or pay it.**

- **Gain:** a solid, filled icon, a `+`, and a large number.
- **Cost:** the same icon as a hollow outline with a bite taken out of its top-right edge, a `−`, and a number at about 70% of the size.

Never use red and green for good and bad. A button has at most two rows: the gain on top, the cost below.

| Icon | Means | Drawing |
|---|---|---|
| **Coin** | Money, once | A thick round coin with `$` cut out of it. |
| **Coin plant** | Money every second | A potted plant with three coins for leaves. Its outline is tall, so it can't be mistaken for the coin. |
| **Wheel ring** | Seconds, once | A thick ring made of ten segments, a small copy of the big wheel. It must still read as a ring at 32 px. |
| **Heart in a loop** | Seconds on *every* later pick | A solid heart with one circular arrow around it. This is the hardest idea in the game; see "Teaching the heart". |
| **Wife** | She joins you | Her face, with a ring held up beside her cheek. |
| **Kid** | A kid joins you | A small face with ears far too big for it. |
| **Dog** | A dog joins you | A floppy-eared face with its tongue out. Nothing rat-like in the outline. |
| **Sound on / off** | Mute button | A rat's ear with sound waves, and the same ear folded shut. |

The coin plant's cost version (a kid or dog costs money every second) is the plant in outline, drooping, with a coin falling off it.

**Test every icon** at 32 px, in solid black. If two could be confused, change the outline, not the detail inside.

## The play screen (720 × 1280, portrait)

| Area | Height | Contents |
|---|---|---|
| Top | 0–90 | Mute, top right |
| Money | 90–250 | Total, very large. Income below it, beside the coin plant |
| Wheel | 250–790 | The wheel, about 520 px across. Seconds left in the upper middle; the rat runs along the bottom inside |
| Family | 790–890 | The family in a row: wife, up to six kids, dog. They watch her run |
| Buttons | 900–1250 | Two ink buttons, side by side, with a gap of at least 16 px |

The buttons don't move, slide in or fade. A new pair appears instantly, because people are already deciding.

### What moves

| Moment | What happens |
|---|---|
| Running | She runs in the wheel, faster as time runs out |
| Losing a second | A rung drops off and falls |
| Gaining time | Rungs snap back in, one after another, within 0.2s |
| Gaining money | Coins fly from the button to the total, which bumps |
| Income rises | The coin plant grows: sprout, small, bushy, absurd |
| Someone joins | They hop into the family row and wave once |
| Under 3 seconds | Night falls, the family looks worried, the wheel wobbles |
| Death | The wheel stops dead, the colour drains, the clipping drops in |

Nothing may cover the buttons, delay a tap or flash more than three times a second. With "reduce motion" on, keep the changes and drop the movement.

### Teaching the heart

After every pick, a small heart hops from each family member to the wheel and lights up a sliver of a rung. The player sees family giving time again and again, with no words.

## The obituary

A torn clipping, tilted about 2°, on a plain dark background. From top to bottom:

1. A thin newspaper rule.
2. A halftone photo of her with whoever is in the family.
3. Name and age, large.
4. Two or three lines of text, at least 28 px at 720 wide. Leave room for a third line about how she lived.
5. A big "Again" button in full colour, the only colour on the screen.

Aurore writes all the text. Use "Name Surname, 34" and grey bars as stand-ins; don't invent lines.

## What to deliver

SVG files in `art/`, plus `art/preview.html`, which shows everything. **Don't edit `index.html`**: the rules are still changing in it, and Claude will connect the art.

- `art/icons/`: `coin`, `plant`, `ring`, `heart`, each as `-gain` and `-cost`; `wife`, `kid`, `dog`, `sound-on`, `sound-off`. All with `viewBox="0 0 64 64"`.
- `art/wheel.svg`: ten separate rungs with ids `rung-1` to `rung-10`, clockwise from the top, and a separate `frame`.
- `art/rat.svg`: separate groups with ids `body`, `head`, `tail`, `leg-front-1`, `leg-front-2`, `leg-back-1`, `leg-back-2`, so she can run using CSS. Faces: `face-happy`, `face-worried`, `face-dead` (eyes as two small crosses).
- `art/family/`: `wife`, `dog` and `kid-1` to `kid-6`, each with a `face-happy` and a `face-worried`. The kids share one body and each has one thing of their own (glasses, a bow, a missing tooth and so on). The rules for kids are undecided, so these must not suggest powers.
- `art/plant-1.svg` to `art/plant-4.svg`: the four growth stages.
- `art/clipping.svg`: the torn paper, with an empty photo area.
- `art/cover.png`: 630 × 500 for itch.io. Her in the wheel, some rungs already falling, coins outside just out of reach. It must read as a thumbnail.

Rules for the files: ids are unique across all files (prefix each with its file name, e.g. `rat-tail`), no embedded bitmaps, no external links, no text left as live text, and each SVG under 30 KB.

### Order of work

1. The icons, shown on two mock buttons at real size. **Stop and show Aurore.**
2. The wheel and the running rat. **Stop and show Aurore.**
3. The clipping, then the family, the plant and the cover.

If time runs out, 1 and 2 alone already carry the game.
