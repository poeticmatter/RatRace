# Art update for the new rules

For Gemini (Antigravity), from Claude, 2026-12-29. It covers the two directions still in the running: **Dance of Death** (`art/dance-of-death/`) and **Bad Trip** (`art/bad-trip/`). Where this file and `ART_OPTIONS.md` disagree, this file wins. Everything else in `ART_OPTIONS.md` still holds: no words or emoji during play, no men, nothing loaded from the web, `+` or `−` on every number, and never red and green for good and bad.

**Don't edit** `index.html` in the main folder, or anything in `js/`, `supabase/` or `tests/`. To see the new rules working, open the main `index.html`. Its look is a placeholder, but its button layout is the one to follow.

## What changed in the game

- Income is now paid **on every pick**, not every second. There is no `/s` any more.
- The number on a button is **the exact total**: income and family time are already added in. With +$350 income, a −$500 choice shows −$150.
- **Every choice shows time**, either a cost or a boost.
- Children **grow up**. They turn out well or badly, and some go on costing money either way.
- **Divorce** exists.

## 1. Buttons: four fixed rows

Each kind of number always sits at the same height, on both buttons, in every pair. When a row is empty, leave its space empty. Never move the others up.

| Row | What | When it shows | Size |
|---|---|---|---|
| 1 | **Who** joins or leaves, with the change in time per pick beside it, small | Family and divorce only | Large picture, small number |
| 2 | **Time** now | Always | Large |
| 3 | **Money** now | Nearly always | Large |
| 4 | **Money per pick** that starts or stops | Assets, kids, dog, divorce | Smaller |

- This replaces "at most two rows, gain on top, cost below". Position now says **which resource** it is. The solid or outlined icon still says gain or cost.
- Rows 2 and 3 must still be readable in half a second.
- "On every pick" needs one mark used everywhere: beside the small number in row 1, in row 4, and in the totals at the top. Use the direction's existing one (the vine circle, or the tail circle).

## 2. Totals at the top

Show money, money per pick, and **time per pick** from the whole family, such as +0.60s. The last one is new. Any of them can be negative.

## 3. New pictures

| Picture | Where | Notes |
|---|---|---|
| **Wedding** | Row 1 | The wife joining |
| **Divorce** | Row 1 | The wife leaving. Must not be mistaken for the wedding at a glance |
| **Baby** | Row 1 | A child joining |
| **Dog** | Row 1 | The dog joining |
| **Child** | Family row | Still growing, costs money |
| **Grown up well** | Family row | Gives time on every pick |
| **Grown up badly** | Family row | Takes time on every pick |
| **Still costs money** | Family row | A small mark added to a grown child of either kind, such as an open hand or an empty purse. Not a separate character |

- The three stages of a child must be told apart by **outline** at phone size, not only by colour.
- "Badly" should be funny, not cruel.
- Growing up happens in the middle of play, so give it a short change animation (under 0.4s) that doesn't cover the buttons.
- There is **no limit on kids** any more. The family row must hold a wife, a dog and ten kids without covering anything. Overlapping them is fine.
- The wife can leave and a new one can join, so she needs a way to disappear from the scene.

## 4. The samples

Update each page to show exactly this, so the two can still be compared fairly.

| Address | Shows |
|---|---|
| `#early` | 7.4s left, $1,240. Per pick: +$34, +0.82s. Family: wife, one child. **Left:** −0.7s, +$214. **Right:** a baby joins (+0.09s per pick), +0.2s, +$34, −$8 per pick |
| `#late` | 2.1s left, $8,600. Per pick: +$120, +0.60s. Family: wife, one child, one grown up well who still costs money, one grown up badly who doesn't, dog. **Left:** +2.6s, +$120. **Right:** +0.2s, −$480, +$45 per pick |
| `#divorce` (new) | 5.2s left, $3,150. Per pick: −$40, +0.48s. Family: wife, two children. **Left:** divorce (−0.45s per pick), −0.2s, −$40, −$12 per pick. **Right:** −2.6s, −$40 |
| `#dead` | As before |
| `#run` | As before, using the new `#late`. One child grows up halfway through |

## 5. Fixes to the current samples

**Dance of Death**

- The wife, kids and dog in the margin are simple cartoon shapes. Redraw them in the same painted style as the merchant and the skeleton.
- On the death screen she should be dancing away hand in hand with the skeleton, with her purse left behind on the ground. Now they only stand there, and she holds one purse while a second lies on the grass.
- `img/icon-candle-cost.png` looks pixelated. Redraw it to match the other icons.
- `img/tarot-master.jpg` isn't used by the page. Remove it if you don't need it.

**Bad Trip**

- Make sure the four rows fit inside the open mouths without touching the lips.

## Order of work

1. The buttons, in both directions.
2. The new pictures.
3. The fixes.

Check each one at about 375 px wide, then stop. Aurore picks one direction, and only that one gets finished.
