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
- **Divorce, offered only after marriage, purely negative: it costs time, and money over time.** AURORE.
- **The other button is another loss, so she picks which way to be hurt. The wife leaves with her time bonus. She can marry again, any number of times.** AURORE, choosing from Claude's suggestions.
- **The numbers: 5% of pairs while married, −0.3 to −1s and kid-sized alimony, against −4 to −6s or a big bill. The bill is used when she is too short of time to survive the other.** CLAUDE, waiting for Aurore to play it. The first, harsher divorce was almost never worth taking in simulation.
- **Divorce gets an upside: each baby with the same wife makes the next one rarer, and divorce brings the chance back.** AURORE.
- **A wife costs time and money at once and nothing later. A child costs money until it grows up, then gives or takes time at random.** AURORE.
- **Family time and income are part of the numbers on the buttons, not passive. Every choice shows time. Time, money and money per pick each have a fixed place.** AURORE.
- **Income is paid per pick, and money nearly always costs time so that mashing doesn't win. Growing up is a permanent change. Each marriage starts with a full, faster-fading boost.** AURORE, choosing from Claude's suggestions.
- **Babies can also come when single.** AURORE, against Claude's suggestion of only while married.
- **All the numbers, the dog working like a child that never grows up, no limit on kids, time always on offer under 2 seconds, and the 😇 and 😈 placeholders.** CLAUDE, waiting for Aurore to play it.
- **A grown child may also go on costing money, separately from giving or taking time. It never gives money.** AURORE. The 35% chance, the same cost as in childhood, and the 💸 placeholder: CLAUDE, waiting for Aurore to play it.
- **Bad Trip is the art direction. Dance of Death is kept but not used.** AURORE.
- **The protagonist is always a woman. She can marry someone of any gender. A cat can join too.** AURORE.
- **Many different spouses and children, many variations of the art, and surreal animations made by bending the paintings in code.** AURORE.
- **The cat works exactly like the dog, and she can have one of each. A marriage is called wife, husband or spouse at random.** CLAUDE.
- **Aurore has no more capacity to playtest, so these are the last planned rule changes.** CLAUDE's reading, for Aurore to correct.
- **Children can be any gender too, including boys.** AURORE.

## 2026-12-30

- **The game now has the Bad Trip look and music, using Gemini's files directly.** GEMINI made the art, scene and music. CLAUDE built them into the game.
- **The obituary's wife, husband or spouse now matches the person in the portrait.** CLAUDE.
- **A child is always offered as a baby, and nobody is offered twice until everyone has been seen.** CLAUDE.
- **Most portraits were flat avatars, so Gemini is asked to paint them.** CLAUDE, checking Gemini's delivery.
- **No vector art anywhere, not even the icons: everything is painted.** AURORE.
- **The bite is a proper animation made of frames.** AURORE. Eight painted frames, where the lips close over the old numbers and open on the new ones: CLAUDE.
- **Gemini's finished music and painted mouth are in the game.** The music was too eager to catch up after a death, and played every missed note at once; the game now tells it to pick up from where it is. CLAUDE.
- **Improve the animations made in code. The wobbly sky was good; others felt off.** AURORE.
- **Rebuilt around the wobbly sky: each world melts off the next one and climbs back up, the wobble follows the clock softly instead of jumping at every pick, paint runs in drips, double vision and vertigo near the end, new faces fly up from the mouth, frames break in two, and children stretch like taffy.** CLAUDE, checked by filming each one frame by frame.
- **Glitch fixed: while the game loaded, the choices appeared and then changed before the first click.** Found by AURORE. The mouths now start shut and open once, when the real choices are ready. CLAUDE.
- **The information was too far from the mouths to see while playing.** AURORE. The clock now sits between the mouths, the money right below them, and the family just above. Under 3 seconds the clock beats and turns red: CLAUDE.
- **New backgrounds: the same empty cubicle four times, from reality to the maze, close enough to blend into each other. No main character, so that everything else can lie on top.** AURORE.
- **The mouths move to the middle of the picture, with the clock right above them.** AURORE. The money below them, the family as photos standing on the desk, and the maze starting out as an office ceiling with square tiles: CLAUDE.
- **The blend follows the clock all the time, instead of the worlds melting off each other.** CLAUDE, following from Aurore's idea.
- **Only the time could be read, because + and − had the same colour and took too long to tell apart.** AURORE. Losses are now orange, and light around the throat shows whether a choice gives or costs time: CLAUDE. This replaces Claude's earlier rule that colour only says which resource it is.
- **Is always taking time a good strategy? It must not be.** AURORE asked. In simulation it was: about as good as thinking, and the best way to play slowly. So a choice of only time now costs a little money, and assets pay 25% more to make up for it. CLAUDE's suggestion, approved by AURORE.
- **The game got much harder, so ease the times a bit.** AURORE. Ordinary choices cost a third less time, and time choices give 3 to 5 seconds instead of 2 to 4, for slightly more money: CLAUDE, chosen by simulation so that always taking time still doesn't pay.
- **The four cubicles and all the portraits are painted and in the game.** GEMINI. The flat sky objects are out until they are painted: CLAUDE.
- **A finished run ended in debt without the player noticing.** AURORE. The total now turns orange below zero: CLAUDE.
- **Every pick costs expenses, the same on both sides. They grow with the most money ever had and never shrink, because she is used to a higher standard of living. Weddings and investments cost extra.** AURORE.
- **Family and pets make both gains and costs of time bigger, and this wears off as marriages last and children grow.** AURORE. This replaces time added to every choice, and the price on time from this afternoon.
- **Expenses are shown once, in the money bar, and no longer in the mouths.** CLAUDE.
- **Grown children who turned out well only make gains bigger, and badly only costs. Basic expenses also rise with age, because otherwise always taking time was the best strategy again.** CLAUDE, the first approved by AURORE, the second found in simulation.
- **When a pick would end the run but still pay, the mouth glows gold.** CLAUDE.
- **The painted clock, frames, panels, buttons and sky objects are in the game.** GEMINI painted them. CLAUDE fitted them in, with the ten blinking eyes on the gold rim of the clock.
- **Investments become painted objects on the desk.** CLAUDE's idea, chosen by AURORE. Gemini paints them.
- **Choices land: coins fly to the money, eyes to the clock, lost time drips off it, and expenses are torn off. Time gained and lost sound different.** CLAUDE's ideas, chosen by AURORE.
- **The obituary gets one line about how she lived.** CLAUDE's idea, chosen by AURORE. The lines are Claude's placeholders until Aurore writes them, in `js/obituary.js`.
- **The mouths move down, to show the desk and to be in reach of the thumbs. The family stands on the cubicle wall.** The first part AURORE, the second CLAUDE.
- **The note at death was sometimes empty, and the text at the start spilled out of its frame.** Found by AURORE, fixed by CLAUDE.
- **No gold glow on a deadly pick: it is too attractive, and does not say what it means. Black, for death.** AURORE. It now marks every pick that would kill her, and the lips turn grey: CLAUDE.
- **The mouths start shut. Players tap to start playing, and only then see the choices.** AURORE. That tap also starts the clock: CLAUDE.

## 2026-12-31

- **Investments stand on the desk and hop each time they pay. The more one pays, the stranger it looks: small under $50 a pick, large from $250.** CLAUDE, with GEMINI's paintings.
- **Space between the clock and the mouths.** AURORE.
- **Investments float in the sky, grow when she buys more of the same, and show in the obituary.** AURORE. This replaces standing on the desk. Only two kinds per size in each run, so that they grow, and the other sky objects move into the distance: CLAUDE.
- **A new clock with every eye in its own gold frame.** AURORE asked for it, GEMINI painted it. All twelve investments are painted too.
- **The start screen shows what each picture means, and a question mark opens the same guide.** AURORE. Only between runs, not during one: AURORE.
- **Signs that explain a rule once, when it first matters: expenses, family, investments, the black mouth.** CLAUDE's idea, chosen by AURORE. The game pauses while one shows, but only in the first play. Later signs don't stop the clock: AURORE.
- **A sign only goes when the player taps its frame, so nobody passes it too quickly. It shows the picture it is about.** AURORE, who also wanted signs to point at things. They do it with light, everything else goes dark: CLAUDE.
- **Separate signs for spouse, child, a child growing up, pet and divorce,** because the family symbol was unclear. The guide only says that family changes your time. AURORE. Rare offers get their sign first, and the light also points at the grown child's portrait: CLAUDE.
- **The first play never goes on the leaderboard,** so that pauses can't be used to cheat. AURORE.
- **Children who grew up badly get an impossible frame, like an Escher square.** AURORE's idea, painted by GEMINI from AURORE's prompt: "I need another frame for kids that grew up bad. I don't want it to look old, or evil, just different, maybe a bit more surreal. Maybe like an escher impossible square?" AURORE had rejected CLAUDE's version before it, the gold frame bent into waves by a script.
- **No more hands on the portraits.** They meant that a grown child still costs money, and looked weird. AURORE.
- **At the end, everything she collected moves: investments rain into the cubicle, bounce and float, and the family sways.** AURORE. Before, they stood on the desk and looked like a wrong still picture.
- **Every sign pauses the game, in every run, and the mouths shut meanwhile.** AURORE. The mouth that the sign is about stays open, so that players see what it looks like: AURORE.
- **Every run counts for the leaderboard, also the first.** This replaces the unranked first play. With the mouths shut, a pause gives nothing to study, and each sign shows only once: suggested by CLAUDE, chosen by AURORE.
- **The sign about growing up shows the same child both ways: well and badly.** AURORE.
- **The iPhone fixes from One Command Crew, checked here before the upload.** AURORE asked; a player had reported the problem there. Rat Race had the same weak spot: if sound failed, the first tap never started the game. Now sound switches itself off when it fails, a failed frame can't freeze the game, two thumbs can't zoom the page, and `?debug=1` shows errors on the screen: CLAUDE.
- **The start sign loses its leaderboard button, gets more space inside its frame, and says how to start in gold like the other signs. The other signs now say "Tap this frame to continue."** AURORE. The leaderboard still opens from the end screen.
- **Light particles drift slowly from a sign to what it is about, like dust in the light.** AURORE. How many, how fast and their warm gold colour: CLAUDE, waiting for Aurore to see it.
- **The first 67 lines about how she lived, several for each kind of life.** AURORE, who also added a new kind: leaving $30,000 or more. It goes before everything but a life of one or two picks, because it is rare. Lines that speak of "them" or of her children only come up when she left somebody: CLAUDE.
- **The rest of the lines about how she lived, 29 of them.** AURORE. "She was home for dinner twice." is CLAUDE's placeholder, which AURORE chose to keep. The lines about her pet need exactly one pet: CLAUDE.
- **The twelve names and the "Survived by" sentences stay as they are.** CLAUDE's placeholders, approved by AURORE.
- **The sign texts stay as they are for the prototype.** AURORE.
- **An itch.io upload with only the files the game loads.** AURORE. `python itch/build.py` makes it again: CLAUDE.
- **A cover image for itch.io, from the game's own paintings: the mouth with the title inside, the clock, a husband, a child, a coin and a dripping eye.** AURORE asked for it. The composition: CLAUDE, waiting for Aurore. `python itch/cover.py` makes it again.
- **A sign the first time a pick brings more time than the clock can hold, saying that 10 seconds is the most.** AURORE. The wording, and that it comes up at once and lights the clock: CLAUDE, waiting for Aurore.

## 2027-01-01

- **The jam version keeps its own leaderboard, and the version in development gets a new one.** AURORE. This way the rules can change without touching the jam's scores. The jam version stays on itch.io, and GitHub Pages has the dev version: AURORE. A second table and server in the same Supabase project: CLAUDE.
- **The children play on.** When she dies, her estate is divided among the children. The player picks one and starts with that money and with the parent's expenses. Each sibling makes time gains and costs 10% bigger. AURORE.
- **At a million dollars the clock will stop, and the game becomes much more complex.** AURORE. Only choices will use time then. That part is designed after playing the generations: suggested by CLAUDE, chosen by AURORE.
- **The player can stop at any death. The last estate is the score.** AURORE. So each death is a choice between keeping the whole estate and risking it on a child with a share.
- **A leaderboard for each generation.** AURORE. A run counts only where it ended, and the fourth board has all the later generations too: suggested by CLAUDE, accepted by AURORE.
- **Heirs differ by upbringing, by one of eight traits, and by share: the better the child, the less money.** CLAUDE's suggestions, chosen by AURORE. Traits only show at death: AURORE.
- **Dying childless or in debt ends the run. Investments are divided too. The heir starts alone, and sons can inherit as well as daughters.** CLAUDE's suggestions, chosen by AURORE.
- **Prices fall back a long way for an heir, and expenses wait for them to catch up.** AURORE wanted them partly back. The numbers: CLAUDE, found by simulation, waiting for Aurore to play it. Halving the prices made every generation 20 times richer, and a late bloomer whose time never shrinks lived forever.
- **First names for the children, the texts of the will, and the line at the top that says who is playing.** CLAUDE's placeholders, waiting for Aurore.
- **Everyone is "they", also the first person in the family.** AURORE. This replaces "she" in the obituary, and separate words for sons. Twelve lines became unclear and were reworded, and the children's first names now fit anyone: CLAUDE, waiting for Aurore.
- **A spouse is always called "spouse".** AURORE. This replaces "wife, husband or spouse" to match the portrait.
- **Without a spouse, children are rarer and cost a flat $5,000, offered only to those who have at least $2,500.** AURORE. Couples pay nothing extra, and loners get no exception: AURORE, choosing from Claude's suggestions. From 8% to 3% of the offers: suggested by CLAUDE, chosen by AURORE.
- **Without a spouse, the chance of a child is 3% with $2,500 and rises to 8% with $10,000.** AURORE. This replaces a fixed 3%. It rises evenly and stays at 8% above that: CLAUDE.
