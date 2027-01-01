# Generations: plan

Signed off by Aurore on 2027-01-01, to be changed after playing where it doesn't work. Built the same day; "What simulation changed" says where the result differs.

## Decided

- When a character dies, the estate is distributed among the children. The player picks one child and plays on. AURORE.
- The child starts with the money they inherited, and with the parent's expenses. AURORE.
- **Heirs differ in three ways:** how they turned out (well, badly, or still small), a trait of their own, and unequal shares of the estate. AURORE, from Claude's suggestions.
- **Prices go partly back:** offers start somewhere between the parent's level and the beginning. AURORE, from Claude's suggestions. The number comes from simulation.
- **Investments are divided among the children,** shown before the player picks. AURORE, from Claude's suggestion.
- **Each sibling works like a pet:** time gains and time costs are both 10% bigger. AURORE.
- **At 1 million dollars the clock stops,** and the player can think as long as they want. The game becomes much more complex from there. AURORE.
- **Dying without children ends the run, and so does dying in debt.** AURORE, from Claude's suggestions.
- **Upbringing:** well = time gains 20% bigger. Badly = money offers 30% bigger, time costs 20% bigger. Still small = no bonus, but lower prices and expenses at the start, to grow into. AURORE, from Claude's suggestion. Numbers to be tuned by simulation.
- **Shares: the better the child, the less money.** AURORE, from Claude's suggestions.
- **Each trait pushes towards a different way of playing,** with an upside and a downside. AURORE, from Claude's suggestions.
- **The heir starts alone:** no spouse, pets or children, only siblings. What the household cost leaves the expenses. AURORE, from Claude's suggestion.
- **After a million, only choices use time.** The clock no longer runs by itself, but choices still add and take seconds, and she still dies at zero. AURORE, from Claude's suggestion.
- **Generations are built first.** The part after a million is designed after Aurore has played them. Until then a million does nothing special. AURORE, from Claude's suggestion.
- **The score is the last estate, and the player can stop at any death** instead of continuing with a child. AURORE. So each death is a choice between keeping the whole estate and risking it on a child who gets only a share.
- **Picking an heir is not timed.** AURORE, from Claude's suggestion.
- **Eight traits,** one per child at random. AURORE, chosen from Claude's list. Numbers to be tuned by simulation.
  - Investor: investments cost half, ordinary money pays 25% less.
  - Frugal: expenses 40% lower, big money offers never come.
  - Gambler: big money comes more often and pays more, time rewards are smaller.
  - Workaholic: money choices cost half the time, family comes up half as often.
  - Romantic: a marriage's effect on time never fades, divorce costs twice as much.
  - Big family: babies come twice as often and cost half, investments come half as often.
  - Loner: time gains 30% bigger while single, marriage is never offered. Children are still possible.
  - Late bloomer: starts with half the clock, time rewards never shrink.
- **Traits are revealed only at death,** when the player chooses an heir. AURORE.
- **First the obituary, then the will.** The obituary has the buttons "Stop here" and "Read the will". The will shows the children, and the player can still stop from there. AURORE, from Claude's suggestion.
- **Any child can inherit, and everyone is "they".** AURORE. This replaces separate words for sons and daughters.
- **The server times each life separately,** with the same limit as today. AURORE, from Claude's suggestion.

- **A leaderboard for each generation.** AURORE. A run counts only on the board of the generation where it ended. Four boards: 1st, 2nd, 3rd, and 4th or later. CLAUDE's suggestions, accepted by AURORE.

## Details filled in by Claude, accepted by Aurore

1. The first woman has no trait, no siblings and no upbringing bonus.
2. An only child gets the whole estate. With more, the shares follow strength, for example 20%, 30% and 50%.
3. "In debt" includes exactly $0: there must be something to inherit.
4. Every heir starts with a full clock, and time rewards start unshrunk. Late bloomers start with 5 seconds.
5. Inherited expenses are the basic costs and the standard of living. They go on rising from there, so every generation has it harder. The parent's alimony, family costs and pets are gone.
6. Every sibling counts, grown or small, and the effect never fades.
7. Heirs keep the family name and get a first name of their own. Claude writes placeholder names for Aurore to replace.
8. The obituary says "they" for everyone. Lines that became unclear were rewritten by Claude, for Aurore to check.
9. The leaderboard opens on the generation just finished, and shows the last person's name. The last board also shows the exact generation.
10. Closing the game at the will, without choosing, leaves the run unranked.
11. Traits are shown in words until there are painted pictures. One new sign explains the will the first time.
12. The game remembers a best score for each generation, starting over from the jam version. The will shows the best for the next one.

## Children without a spouse

- **A single person is offered a child for a flat $5,000, and only with at least $2,500.** So it can lead into debt. Couples pay what they paid before. AURORE.
- **The chance is 3% with $2,500 and rises evenly to 8% with $10,000,** where it stays. Before, it was always 8%. AURORE. In 120 jam runs, 46% of children were born to single people.
- **Loners follow the same rule,** so they are often the last of the family. AURORE, from Claude's suggestions.
- The $5,000 doesn't rise with prices, and a big family doesn't pay less. CLAUDE's reading of "flat".

## What simulation changed

The stand-in for a good player picked every 0.6 to 1 second, and stopped tapping when there was no hope.

- **Prices start from 40% of the time the parent's prices had been rising** (25% for a small child). With prices only halved, every generation was 20 to 30 times richer than the last, without end.
- **Basic expenses stay at the parent's level until the heir's own prices have caught up,** and only then rise again. When they went on rising at once, between half and nearly all heirs ended in debt, in a rougher simulation.
- **The result:** an heir leaves more than the parent in 4 to 5 out of 10 lives, and about 2 in 10 end in debt. The best tenth of third generations reaches about a million. Real players will do worse than the stand-in.
- **Late bloomer:** time rewards shrink 30% more slowly, instead of never. Never shrinking made them immortal.
- **Frugal:** expenses 25% lower instead of 40%. **Gambler:** big money pays 60% more, time gains 10% smaller. **Big family:** babies cost a quarter instead of half, investments come up 25% less often instead of half. **Loner:** time gains 20% bigger instead of 30%.
- **Strongest to weakest, for the shares:** investor and frugal, then workaholic, loner and late bloomer, then romantic, then gambler and big family. A small child counts as stronger than one who grew up well, and that one as stronger than one who grew up badly.
- **Instead of a sign that shows once, the will always explains itself** in two lines at the top.

## What the jam runs show (388 finished runs)

- Estate: median $3,362, top 10% $34,781, best $108,909.
- Life: median 35 seconds and 48 picks, top 10% 68 seconds and 100 picks.
- 23% of runs ended without children, and 5% in debt.
- Basic expenses grow 7% per second lived, and expenses also include 2% of the most money ever had. After 68 seconds with a peak of $35,000 that is about $2,100 per pick.

## Open

- Later: what makes the part after a million more complex, and how it ends.

## Build order

1. Rules for several lives in `js/rules.js`, with tests, and simulations to tune the numbers. Judged by whether the choice of heir, and stopping or going on, are real decisions.
2. The will, the heirs, the obituary for sons and daughters, and the new sign.
3. Server and dev table. Tested here, but deployed and pushed only when Aurore says so.
