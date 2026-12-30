# Rat Race (working title): brief for Claude Code

A two-button push-your-luck game for Slapjam #4. The theme is **10 Seconds**. `index.html` is the game, in the Bad Trip look.

**Deadline: Thursday 31 December 2026, 17:00 Israel time (15:00 UTC).** Builds can't be changed after that, not even for a game-breaking bug.

## How we work

- Aurore is the designer. Rules, numbers, names and all obituary text are her decisions. Suggest and ask; don't change them on your own.
- Make one rule change at a time, so she can feel what each one does.
- She plays before anything gets rebalanced. Simulations are fine for diagnosing a problem she has found, not for driving the design.
- Keep every tunable number in one place with a slider, as it is now (`js/rules.js`). The panel only shows when the address ends in `#tune`.
- Keep `DESIGN_JOURNAL.md`, noting who made each decision (Aurore or Claude).

## The game

You have 10 seconds to live. The mouths start shut. A tap opens them on the first choice and starts the clock, which never pauses. Two buttons each offer some trade between money, time, income and family. Pick one, get the next pair, repeat. At zero you die and get an obituary. The score is the money you leave behind.

The metaphor is the rat race: work gives you money, people give you life.

### Decided by Aurore

- 10 seconds in total, and some choices add time.
- Two buttons, with **no words during play**. Numbers and symbols only.
- Assets pay income on every pick. They are bought with money or with time.
- Every choice shows a time cost or a time boost, always in the same place. Money and money per pick have their own fixed places too.
- **Expenses** are paid on every pick, the same on both sides, so they are shown once, in the money bar. The mouths only show what differs between the choices. Expenses follow the most money ever had, and never go down when money is lost.
- She is always a woman. She can marry someone of any gender.
- She can have a dog and a cat.
- **Family raises the stakes of time:** it makes gains and costs of time bigger. This wears off as a marriage gets old and children grow. A wedding costs time and money at once.
- Each baby with the same spouse makes the next one rarer. Divorce brings the chance back. Babies can also come when single.
- A child adds to the expenses until it grows up, and some go on. A grown child never gives money.
- The run ends in a tiny obituary, with a "survived by" line. Her reference line: "survived by her wife, three kids, and a dog who inherited her estate of $5000".

### How the prototype works now

The numbers are Claude's placeholders.

| Thing | Behaviour |
|---|---|
| Clock | Starts at 10s and can't go above 10s |
| Money offers | Grow 7% per **second lived**, compounding |
| Time offers | 3 to 5 seconds, shrinking 2% per pick. They have no price: the expenses of the pick are the price |
| Expenses | Every pick, on both sides: a basic $14 that grows 7% per second lived like all prices, plus 2% of the most money ever had, plus family and alimony. Investments count against them |
| 💍 Spouse | One at a time, when affordable. Makes time gains and costs 50% bigger on the wedding day, wearing off 5% with each pick of the marriage |
| 💔 Divorce | 6% of pairs while married, with 3 seconds or more left. A little time, and alimony in the expenses for the rest of the run. Ends what the spouse did to the stakes. Always against another loss: 2.5 to 4 seconds, or a one-off bill |
| 👶 Babies | 30% of pairs for newlyweds, halved by each baby with that spouse. 8% when single. No limit |
| Children | Add to the expenses for 8 picks. Make time gains and costs 30% bigger at birth, less and less as they grow. Then 60% turn out well (gains 10% bigger for good) and 40% badly (costs 10% bigger for good). Separately, 35% stay in the expenses |
| 🐕 🐈 Pets | One dog and one cat at most. Each adds a little to the expenses and makes time gains and costs 10% bigger |
| Fading | Time gains shrink 2% per pick, costs of time don't, so nobody is immortal. A gain can shrink to 0.1s; a higher floor made fast players with a big family live forever |
| Last pick | A pick that takes you to zero still pays its money. Every pick that would kill her turns the mouth grey, with darkness around it |
| Traps | One button is clearly bad. **Off (0%)**, on a slider |
| Obituary | Random name, age = 20 + seconds lived, then who survived her and what they inherit |

Offers are drawn in this order: divorce or ring, baby, pet, asset 40%, "big money that costs time" 55%, otherwise a plain pair. The other side of a special offer is always time when she has under 2 seconds left, so there is always a way out. The two buttons are shuffled between left and right.

## Lesson already learned: don't reintroduce this

Money used to grow per **pick**. Mashing one button then beat thinking by a wide margin, because it raced ahead to the huge late offers. Growth now follows seconds lived. Aurore's own results after the fix: about $8k mashing, $44k thinking.

Expenses are paid per pick, which punishes mashing. In simulation (30 December, evening) a masher at 0.25s a pick makes about $1.0k, a newcomer who makes mistakes $1.3k at 0.8s, and a thinker $25k at 0.5s and $13k at 0.8s. Thinkers who take family make $31k and $11k, with far higher peaks and debt in 7 to 20% of runs.

**Always taking the most time** must stay a bad strategy; there is a test for it. It ends in debt in most runs, because the basic expenses grow with age.

**Still open:** at 1.2s a pick, always taking time makes $2.1k against $3.3k for thinking, so slow players notice the difference least. Re-check mashing after every rule change.

## Next, in order

1. **Development continues** until about 14:00 on Thursday 31 December, which leaves three hours of buffer. Nothing is frozen before that.
2. **Look and sound.** Aurore chose **Bad Trip**. Gemini makes the art and music in `art/bad-trip/` from `ART_UPDATE.md`, and the game uses those files directly. `js/view.js` draws the screen, and `js/cast.js` picks the faces. Many portraits are still flat placeholders.
3. **Obituary text.** She writes it. The planned addition is one line about how the person lived, chosen by play style (greedy, cautious, asset hoarder, broke and so on). Set up the slots and the play-style tracking, and leave the lines to her. The names and the "Survived by no one", "went unclaimed" and "debts" lines are placeholders too.
4. **Watch a new player.** Is ↻ understood without help? Do they press Again unprompted?
5. **Package and upload,** with hours to spare.

Raised but not decided: debt, a "retire" exit you can buy with a rising price, life stages, and whether family is too strong. Don't build these unless she asks.

## Requirements

- Mobile portrait, aimed at 720×1280, with touch controls. Keep keyboard support for desktop.
- Runs in the browser on itch.io: an HTML5 `.zip` with `index.html` at the top level.
- Fonts, pictures and music are bundled. Nothing loads from the web except the leaderboard.
- Buttons respond on press, not on release. Keep that.
- "Again" is always one tap away, and the obituary stays at two or three lines. It has a half-second lock so a last frantic tap doesn't skip it.
- The protagonist is always a woman. Spouses and children can be any gender.
- Judging gives equal weight to Fun, Visual Appeal and Theme Following, so 10 seconds should be obvious on screen.
- The jam page is https://itch.io/jam/slapjam-ai-4

## Before uploading

- [x] Tuning panel hidden
- [x] No network requests except the leaderboard
- [ ] Leaderboard server deployed with the final rules (see `LEADERBOARD.md`), and a real run appears on it
- [ ] Mashing still loses to thinking
- [ ] Sound starts on a phone after the first tap, and mute works
- [ ] Played on a real phone, inside the itch.io page, in a private window
- [ ] Submitted through the jam page, not only uploaded to itch.io
