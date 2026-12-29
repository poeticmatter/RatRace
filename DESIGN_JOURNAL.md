# Rat Race: design journal

Slapjam #4, theme "10 Seconds". Decisions made before 2026-12-29 are in `BRIEF.md`.

**Who decided:** AURORE (her idea or call) · CLAUDE (proposed or placed by Claude, not yet confirmed by her) · GEMINI (made by Gemini from a brief).

## 2026-12-29

- **A leaderboard is wanted, and it should resist fake scores.** AURORE.
- **Gemini, in Antigravity, makes the art.** AURORE.
- **Art direction: a rat in a ten-rung wheel; life in colour, death as a newspaper clipping.** CLAUDE, waiting for Aurore. Full text in `ART_DIRECTION.md`.
- **Compare several art directions, all built by Gemini, before picking one.** AURORE.
- **Three more directions: medieval manuscript, 1970s game show, road signs.** CLAUDE, waiting for Aurore. Full text in `ART_OPTIONS.md`.
- **A fifth, surrealist direction: a person on an acid trip who imagines she is a literal rat, as a metaphor for her rat race.** AURORE. The details (ten closing eyes, turning into a rat as time runs out, mouths as buttons, sobering up at death): CLAUDE, waiting for Aurore.
- **Build the leaderboard, with the server replaying each run.** AURORE, choosing Claude's proposal. How it works: `LEADERBOARD.md`.
- **It lives in the shared `game-lab` Supabase project, not its own.** AURORE.
- **Three-letter initials, one row per player, each showing the obituary name, age and family.** CLAUDE, waiting for Aurore. The board's wording is placeholder text.
- **The clock keeps running if the browser stutters or the tab is hidden.** CLAUDE. It used to slow down, which could be used to cheat. The rules and numbers are otherwise the same as the prototype's, checked over 20,000 runs in each of three play styles.
