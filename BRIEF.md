# Rat Race (working title): brief for Claude Code

A two-button push-your-luck game for Slapjam #4. The theme is **10 Seconds**. `index.html` is a working prototype: the rules are fun, the look is a placeholder.

**Deadline: Thursday 31 December 2026, 17:00 Israel time (15:00 UTC).** Builds can't be changed after that, not even for a game-breaking bug.

## How we work

- Aurore is the designer. Rules, numbers, names and all obituary text are her decisions. Suggest and ask; don't change them on your own.
- Make one rule change at a time, so she can feel what each one does.
- She plays before anything gets rebalanced. Simulations are fine for diagnosing a problem she has found, not for driving the design.
- Keep every tunable number in one place with a slider, as it is now (`js/rules.js`). Hide the panel in the jam build.
- Keep `DESIGN_JOURNAL.md`, noting who made each decision (Aurore or Claude).

## The game

You have 10 seconds to live. The clock starts on your first pick and never pauses. Two buttons each offer some trade between money, time, income and family. Pick one, get the next pair, repeat. At zero you die and get an obituary. The score is the money you leave behind.

The metaphor is the rat race: work gives you money, people give you life.

### Decided by Aurore

- 10 seconds in total, and some choices add time.
- Two buttons, with **no words during play**. Numbers and symbols only.
- Assets pay income every second. They are bought with money or with time.
- Family gives time and costs money.
- The run ends in a tiny obituary, with a "survived by" line. Her reference line: "survived by her wife, three kids, and a dog who inherited her estate of $5000".
- Wildcards are wanted (see Next).

### How the prototype works now

The numbers are Claude's placeholders.

| Thing | Behaviour |
|---|---|
| Clock | Starts at 10s and can't go above 10s |
| Money offers | Grow 7% per **second lived**, compounding |
| Time offers | Shrink 2% per pick |
| Income | Flat $/s, added while the clock runs; can go negative |
| 💍 Wife | One at most. One-off price, only offered when affordable |
| 💔 Divorce | Only while married, 5% of pairs. Costs a little time, $/s for the rest of the run, and the wife with her ↻. Always against another loss: 4 to 6 seconds, or a one-off bill. She can marry again |
| 👶 Kids | Six at most. Each costs $/s |
| 🐕 Dog | One at most. Cheap $/s |
| ↻ | Time that family gives back on every later pick. Shrinks 2% per pick, so nobody is immortal |
| Fatal picks | A pick that takes you to zero still pays its money (switchable) |
| Traps | One button is clearly bad. **Off (0%)**, on a slider |
| Obituary | Random name, age = 20 + seconds lived, then who survived her and what they inherit |

Offers are drawn in this order: divorce 5% if married, then family 30%, otherwise asset 40%, otherwise "big money that costs time" 55%, otherwise a plain pair. The two buttons are shuffled between left and right.

## Lesson already learned: don't reintroduce this

Money used to grow per **pick**. Mashing one button then beat thinking by a wide margin, because it raced ahead to the huge late offers. Growth now follows seconds lived. Aurore's own results after the fix: about $8k mashing, $44k thinking.

**Still open:** in simulation, a slow thinker (1.1s a pick) only ties with a steady masher (0.25s a pick), at about $11k to $12k. First-time players and judges will be slow. Traps hurt both groups, so they don't fix this alone. Re-check mashing after every rule change.

## Next, in order

1. **Wildcard kids.** Each kid turns out differently, for better or worse. *Ask Aurore:* do you find out right away or later in the run, and what kinds are there? Loose ideas so far: costs double, pays you back later, only changes the obituary.
2. **Freeze the rules** by midday on Wednesday 30 December.
3. **Look and sound.** Visual direction is undecided, so ask her. The current yellow, the emoji and the beeps are all placeholders.
4. **Obituary text.** She writes it. The planned addition is one line about how the person lived, chosen by play style (greedy, cautious, asset hoarder, broke and so on). Set up the slots and the play-style tracking, and leave the lines to her. The names and the "Survived by no one", "went unclaimed" and "debts" lines are placeholders too.
5. **Watch a new player.** Is ↻ understood without help? Do they press Again unprompted?
6. **Package and upload,** with hours to spare.

Raised but not decided: debt, a "retire" exit you can buy with a rising price, life stages, and whether family is too strong. Don't build these unless she asks.

## Requirements

- Mobile portrait, aimed at 720×1280, with touch controls. Keep keyboard support for desktop.
- Runs in the browser on itch.io: an HTML5 `.zip` with `index.html` at the top level.
- Bundle the font. The prototype loads Rubik from Google Fonts.
- Buttons respond on press, not on release. Keep that.
- "Again" is always one tap away, and the obituary stays at two or three lines. It has a half-second lock so a last frantic tap doesn't skip it.
- The people in the game are women, non-binary or non-human. No cisgender men.
- Judging gives equal weight to Fun, Visual Appeal and Theme Following, so 10 seconds should be obvious on screen.
- The jam page is https://itch.io/jam/slapjam-ai-4

## Before uploading

- [ ] Tuning panel hidden
- [ ] No network requests except the leaderboard
- [ ] Leaderboard server deployed with the final rules (see `LEADERBOARD.md`), and a real run appears on it
- [ ] Mashing still loses to thinking
- [ ] Sound starts on a phone after the first tap, and mute works
- [ ] Played on a real phone, inside the itch.io page, in a private window
- [ ] Submitted through the jam page, not only uploaded to itch.io
