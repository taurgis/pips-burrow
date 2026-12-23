# Two hundred levels that stay different

Worked out on 2026-12-23. The game plan with ten ideas had been approved, and the owner then asked for enough ways to vary, so that it stays fun over that many levels. **So the approved plan was tested first, and it fell short in one respect.** This is what was found, what was added, and what is still open.

## 1. What others do

| Finding | Source | Used for |
| --- | --- | --- |
| Level makers at Rovio plan a new element, let it return in other company, and put easier levels after a peak | [Rovio](https://www.rovio.com/articles/the-craft-behind-the-levels-a-look-into-level-design-in-rovio-games/) | One new thing per part, and it keeps returning |
| In a bubble shooter with 500 levels, each combination of mechanics carried 15 to 20 levels before it wore out | [the maker](https://dev.to/imagebear/building-popverse-what-i-learned-designing-a-bubble-shooter-with-500-levels-1i83) | Count combinations, not only ideas |
| Teach, use, mix, rest: a wave and not a line | [pacing](https://ghostdoor.itch.io/igeo-dx/devlog/170968/level-progression-and-pacing-in-puzzle-games) | The ten roles of a part |
| New rooms, characters and gadgets keep a children's puzzle going | [Thinkrolls](https://www.commonsensemedia.org/app-reviews/thinkrolls-kings-queens) | Places, families, dressing |

All read as summaries or short pieces. The numbers of the bubble shooter are one maker's experience.

## 2. The test

A program made drafts for the 200 places, once by the approved plan and once by the wider one, with the same rules for difficulty, and chose the least alike each time. 196 places were filled in both. Code and drafts: [`reference/level-variety/`](../reference/level-variety/README.md).

| | Approved plan | Wider plan |
| --- | --- | --- |
| Different sets of ideas | 40 | **65** |
| Shapes of hill | 25 | **36** |
| **Levels whose goal is "families together"** | 173 | **132** |
| **Longest run with that same goal** | 107 | **44** |
| Features shared with the nearest other level, of 10 | 7.67 | 7.39 |
| Levels that share all ten with another | 21 | **4** |
| Same shape, families, ideas and place as another | 13 | 10 |
| Levels that ask the same kind of moment as the one before | 121 | 123 |

**What it says**

1. **Enough ideas, too little to aim for.** In the approved plan a child sorts families from level 1 to 107 without a break. That was the weak spot, and no sixth or seventh kind of tunnel changes it. The wider plan has five goals and two other kinds of home. In the drafts "together" still ran for 44 levels; the rules of [level-plan.md](../level-plan.md) section 2 make it seven at most.
2. **The numbers improve a little, what a child sees improves more.** Nearest neighbours went from 7.67 to 7.39 shared features. That is a modest step, and we say so. Goals, outlines and families are what a child notices.
3. **Neither plan varies the thinking.** About 150 of the 196 drafts ask to park somebody for a moment, whatever ideas they hold. A program that picks at random will not solve this. So every part needs three kinds of moment, and `levels check` holds the makers to it.
4. **Difficulty stayed where it was.** The same roles, the same ranges.

**What changed with the level tools.** The count of point 3 came from a measure that took any dip in how right the hill looks as parking, and counted Pip outside as half right. So Pip going in first was parking, in nearly every level. The check reads the kinds from all shortest ways and leaves that first push out (level-plan.md section 4). By that measure the drafts are 80 `chain`, 54 `park`, 28 `reopen`, 28 `side` and 6 `through`. The conclusion stays: 24 thinking levels have the kind of the one before, six parts have fewer than three kinds, and 68 drafts are solved by one of three orders of tunnels (`npm run levels compare -- --drafts`).

**What was added:** sleepover, photo, Pip goes to sleep and the queue as goals; a second shaft; tunnels that jut out left or right; and the otter, the shelduck and the bat. All are small on the rules the owner approved: pushing works the same everywhere.

**Dropped:** a snake of tunnels, three shafts, "fetch one animal". See [fun-and-difficulty.md](fun-and-difficulty.md) section 2.

## 3. The ten features

Two levels are compared on: set of ideas · number of tunnels · places in each tunnel · number of families · pushes · homes right at the start · first pushes that are good (1, 2, 3 or more) · how often it gets worse on the way to the solution · number of different ways used · longest run in the same way. The rule is in level-plan.md section 5, rule 6: at most eight in common, at most seven within ten levels. By that rule 19 of the 196 wide drafts would be refused for the first half alone.

## 4. Variety that is not in the rules

- **Seven places,** and in each a light that moves on, with things to tap that answer (design.md section 6).
- **Each hill dressed anew:** which roots, stones, plants and windows, drawn from the number of the level. So it is always the same for the same level.
- **A guest of Pip's hill** at the end of each part, and eight treasures for real achievements.
- **Small rituals of the families** when a tunnel is right: each its own, never longer than the next push.

## 5. Open

- No child has seen one of these levels. **Fourteen ideas and goals is a lot for a child of 7.** They come one in ten levels, and only one that is new at a time. If the child test says it is too much, the queue goes first and then the rooms.
- Whether a child feels the difference between "park" and "reopen". The simulated player cannot tell.
- The program found no good draft for places 3, 51, 151 and 161. They introduce something, so they are drawn by hand. In an earlier run 54 and 111 were hard too.
