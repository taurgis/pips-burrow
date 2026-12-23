# Fun and difficulty

Looked up and measured on 2026-12-23, before the game plan. Most sources were read as a summary, not in full. **No child has played.**

## 1. What sources say

| Finding | Source | Used for |
| --- | --- | --- |
| In the Tower of London, difficulty comes from structure (order of goals, start, number of ways) and not only from the number of moves. Measured with students | [1](https://www.sciencedirect.com/science/article/abs/pii/S0278262610000035), [2](https://www.sciencedirect.com/science/article/abs/pii/S092664100400103X) | Ideas make levels harder, not length |
| Without looking ahead about 75% goes right at 4 to 5 years. With it, under half of the four-year-olds and most six-year-olds manage | [1](https://pdfs.semanticscholar.org/7594/9fa81b0e245f11cb3b4cdbf35422b5c0977b.pdf), [2](https://www.researchgate.net/publication/5413009) | Easy levels ask for one push of looking ahead |
| Seven-year-olds remember four things nearly like adults (0.747 against 0.828). Another measure gives less (0.9 to 1.2 things at 7 to 8) | [1](https://pmc.ncbi.nlm.nih.gov/articles/PMC7932020), [2](https://pmc.ncbi.nlm.nih.gov/articles/PMC2819460) | At most four families, everything in view |
| A space of solutions has to curve towards the solution. Flat ones leave players stuck | [source](https://gamedeveloper.com/design/designing-the-solution-space) | A lamp in each tunnel that is right |
| Players who win by guessing lose heart | [source](https://www.electrondance.com/the-monte-carlo-player/) | Rest a finger to see what will happen |
| Stuck: another puzzle elsewhere, and coming back later | [1](https://www.gamedeveloper.com/game-platforms/the-relaxing-open-world-puzzle-design-of-i-a-monster-s-expedition-i-), [2](https://www.electrondance.com/?p=13373) | 8 of 10 solved opens the next part |
| Playing for fun, 124 children of 5 to 10 more often chose what was harder | [Chu and others](https://alisongopnik.com/Papers_Alison/Chue%20et%20al%20Fun%20isnt%20easy.pdf) | Peaks stay, and may be skipped |
| In sliding rows the worst case grows with the number of places, and the number of shuffles is a dial | [1](https://arxiv.org/html/2601.08989v1), [2](https://puzzles-docs.pages.dev/en/sixteen) | Make levels from solved hills, and set the pushes |
| Labyrinth: push a tile in, one falls out. The Junior edition is for 5 and up | [source](https://geekyhobbies.com/labyrinth-board-game-review) | The rule itself can be understood |
| Reviews of water sorting: colours too much alike, hidden colours too hard | [source](https://www.appgamer.com/sort-water-puzzle/reviews/) | Animals with shapes of their own, nothing hidden |
| Children differ in the difficulty they like; story and curiosity add fun (nine children of 4 to 6) | [source](https://slp-ntua.github.io/potam/preprints/conf/09_WOCCI_children.pdf) | Skipping, and something new every part |
| A choice of easy and hard, 18 to 20 levels a scene, four or five steps | [1](https://www.commonsensemedia.org/app-reviews/thinkrolls-kings-queens), [2](https://smartgames.eu/uk/node/440) | Parts of ten |

Nearest relatives: Labyrinth, and [Pet Tunnel Puzzle](https://apps.apple.com/ca/app/pet-tunnel-puzzle/id6749852114), where pets are dragged to a hole of their colour. Nobody with this exact rule was found. One may have been missed.

## 2. What was measured

A simulated player that looks one or two pushes ahead. It "wins" when it is done within about twice the shortest way. Two numbers such as 48/94 are the wins looking one and two ahead, in percent. **Never read them as a child.**

- **Nobody can get stuck.** Every push can be undone by pushes, or, with one way, by going round. Every position of 224 drafts that are small enough was looked at: none is lost. With 168 larger ones only the proof counts.
- **Exception: a badger and one way together.** Two tunnels of four: 98% of the positions lost.
- Pushing at random wins under 10% from level 4 on.
- **More tunnels alone do not make it harder.** One family each and up to 7 pushes: looking two ahead wins 93 to 100% with 2, 3, 4 or 5 tunnels. Looking one ahead wins 60 to 100%, less with longer tunnels and more pushes. **Tunnels add looking, pushes add length, ideas add thinking.** With a badger more tunnels even help (6 pushes: three tunnels 48/44, four 69/89).
- One family in several tunnels at 7 pushes does ask for thinking.
- **A name sign makes a hard idea easy.** Badger with three tunnels: 48/44 at 6 pushes without, 94/100 at 7 with.

### What each idea does

All positions of a small hill; 14 random starts for each number of pushes. From [`tools/try.mjs`](../reference/level-variety/README.md), all lines in `data/ideas.txt`. The numbers move by 10 to 15 with another draw.

| Idea or goal | Hill | 3 pushes | 5 pushes | 6 pushes | Says |
| --- | --- | --- | --- | --- | --- |
| None | 3 of 3 | 100/100 | 88/100 | 66/92 | |
| Sleepover | 3 of 3 | 100/100 | 100/100 | | Light: many hills are right |
| Sleepover, four families | 4 of 3 | 83/93 | 77/82 | | |
| One photo | 3 of 3 | 24/81 | 12/23 | 4/29 | **Hard:** one order counts. Short plans |
| Photos for all | 3 of 3 | 55/100 | 3/39 | 23/48 | |
| Pip to bed | 3 of 3 | 61/100 | 58/100 | 66/98 | In the middle |
| Pip to bed | 2 of 3 | 23/56 | 5/13 | 8/11 | Small is harder here |
| Queue | 3 of 3 | | 100/100 | 57/40 | Gets hard quickly after 5 |
| One shaft | 3 of 3 | 95/97 | 84/100 | 100/100 | Light |
| Two shafts | 3 of 3 | 64/87 | 73/85 | 40/81 | In the middle |
| Short and long, stairs | 2, 3, 4 | 76/98 | 29/49 | 11/25 | Thinking |
| Badger | 2 of 4 | 100/100 | 51/46 | 37/66 | Thinking |
| Little one in the middle | 2 of 3 | 48/56 | 0/48 | 9/8 | **Hard** |
| Two rooms | 2 of 4 | 0/18 | 38/8 | 48/20 | **Hard** |
| Bend and one tunnel | 3 of 3 | 0/43 | 11/7 | 24/24 | **Hard** |
| Bend and a shaft | 3 of 3 | 24/47 | 10/18 | 9/10 | Not used |
| Two outside, a choice | 3 of 3 | 100/100 | 95/100 | 87/84 | Light |

Tried and dropped: a snake of three tunnels (a ring with ten positions, no choice), a snake with a shaft (0/26), three shafts (nothing that two do not have), and "fetch one animal from the hill" (whoever is nearest the end is out in one or two pushes).

## 3. Help has to be found quickly

The search for help was run on 196 drafts, after 0, 4, 10 and 40 random pushes, on a fast machine: half of the answers within 0.7 ms, nine of ten within 43 ms, the longest 0.4 s. Within 60,000 positions it found nothing in 0, 1, 5 and 10 of the 196. So the search runs in pieces, stops at a limit, and then offers steps back instead. The longest shortest way was 12 pushes.

## 4. What this became

- Six of ten levels easy to the end, peaks of at most 7 pushes, two ideas at most: [level-plan.md](../level-plan.md) section 4.
- No timer and no counter of pushes. A lamp for a tunnel that is right.
- Help by steps, also after long wandering: [onboarding.md](../onboarding.md) sections 3 and 4.
