# Leaderboard

The game never sends a score. It sends when each button was pressed, and the server plays the run again with the same rules to work out the score.

1. Before a run, the server hands out a **ticket**: a run id and the random seed that decides every offer.
2. When the mouths open, the game tells the server the clock has started, and at death that it has stopped. It does so for every generation, so reading the will takes no time.
3. When the player stops, or nobody can go on, the game sends the picks of every life and which child took over each time. The server replays them all, checks that each life took about as long as it should have, saves the last estate as the score and answers with the place.
4. Players sign with three letters. There is a board for each generation, and the fourth also has all the later ones. A run counts only where it ended. Each board shows every player's best run on it. It doesn't mention cats, because the table has no column for them.

A ticket works once. Runs with tuned numbers, or started without a connection, are not ranked. The clock stops while a player reads a sign with a new rule, so a life may take up to two minutes longer than its own clock says. The mouths are shut meanwhile, so that there is nothing to study. The game is fully playable without the server.

## Two leaderboards

The jam version and the dev version each have their own table and server, both in the shared `game-lab` Supabase project (`zavdrnttsfcupopdidda`). Neither can touch the other's scores.

| | Jam version | Dev version |
|---|---|---|
| Played at | itch.io | GitHub Pages, from `main` |
| Code | The tag `jam-version` | `main` |
| Server | `ratrace-leaderboard` | `ratrace-dev-leaderboard` |
| Tables | `ratrace_runs` | `ratrace_dev_runs`, and `ratrace_dev_lives` for when each life started and ended |
| Generations | no | yes |

**Never deploy to `ratrace-leaderboard` from `main`.** It must keep the jam version's rules, or the jam version's runs stop being ranked. Its code is in the tag.

## What it can't stop

A program that reads the offers and really plays them, or one that slows the game by a little. Runs with inhumanly fast or even timing get `is_suspicious`, but still show. To take a run off the board, set `is_hidden` to true on its row in `ratrace_dev_runs`, or `ratrace_runs` for the jam version.

## Where things are

| | |
|---|---|
| `js/rules.js`, `js/heirs.js` | The rules, run by both the game and the server |
| `js/leaderboard.js` | The game's side |
| `supabase/functions/ratrace-dev-leaderboard/` | The dev version's server |
| `supabase/migrations/` | The tables: `ratrace_001` for the jam version, `ratrace_dev_001` for the dev version |

## After any rule or number change

**Deploy `ratrace-dev-leaderboard` again**, with "Verify JWT" off. Until then the game says "The leaderboard is being updated" and runs are not ranked. Nothing else needs changing: the game and server compare a code calculated from the rules, and each version of the rules gets its own empty board.

`game-lab` must stay active until judging ends on 7 January 2027. Supabase pauses free projects that go unused.

Tests: `node --test`
