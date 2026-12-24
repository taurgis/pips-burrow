# MW The other ways

## 1. Status
Status: done

The shaft (one or two, up and down), the bend, two outside, the queue, Pip's bed and nests move, and `npm run clip` covers them. Two things are short of what one would want, both under 2: a standing paw still slides more than 0.02 while a pose changes, and almost every push is played quicker than its gaits to fit in 5 s.

## 2. Done when

| Line | How it was checked |
| --- | --- |
| Everything of the table of architecture.md holds, for all levels of the reference and all 392 drafts, in all the ways it names | `npm run clip`: 1213 hills (3 of the game, 26 of the reference, 392 drafts, 600 made-up hills of every size, 192 made-up hills with every kind of way and goal). Nobody touches anybody: smallest gap 0.077. Deepest into something solid 0.019, where 0.02 is allowed. Nobody stands over an open lid. 0 bad. No limit was changed and no hill left out |
| The test finds a mistake put in on purpose | `tests/render/travel/clip.test.js`, as before: a leap 0.1 too short, a neighbour 0.2 s too early, a foot 0.05 in a floor |
| One level under two seconds | The slowest hill took 1.96 s and 1.87 s in two runs with four side by side |
| `npm run clip` under ten minutes on four processors | 3 min 12 s |
| The report says how a push feels in seconds | Below |

**Ways measured** as in MV's report: the plan, every push from the start, ten random ways of eight pushes, steps back, calm motion, and a lean with the push that starts from it. The same narrow reading of "in the middle of": a tap, a step back during a push and Again bring everybody to rest first.

### How a push feels
A push takes at most 5 s, a step back half of that. Seconds from the tap, as played, the middle one of the pushes where an animal goes in and one of its own family comes out:

| Animal and way | On the mushroom | Inside | The row sets off | Out | On the far mushroom | On the grass | At rest | Length at its own pace |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Rabbit, tunnel | 1.2 | 2.0 | 2.2 | 3.0 | 3.7 | 4.3 | 5.0 | 5.4 |
| Rabbit, shaft | | 1.2 | 1.3 | 3.0 | 3.7 | 4.2 | 5.0 | 6.4 |
| Rabbit, bend | 1.2 | 2.1 | 2.2 | 3.0 | 3.7 | 4.3 | 5.0 | 5.4 |
| Mole, tunnel | 1.3 | 1.9 | 2.0 | 2.8 | 3.2 | 3.7 | 5.0 | 6.5 |
| Mole, shaft | 1.4 | 2.0 | 2.1 | 3.4 | | 4.1 | 5.0 | 7.5 |
| Mole, bend | 1.2 | 1.8 | 1.9 | 2.7 | 3.3 | 3.9 | 5.0 | 6.0 |
| Hedgehog, tunnel | 1.3 | 1.9 | 2.0 | 2.9 | 3.4 | 3.8 | 5.0 | 6.5 |
| Hedgehog, shaft | 1.5 | 2.1 | 2.2 | 3.7 | | 4.4 | 5.0 | 7.1 |
| Hedgehog, bend | 1.2 | 1.9 | 2.0 | 2.9 | 3.5 | 4.0 | 5.0 | 6.1 |

An empty cell is a way through the gate at the foot of a shaft, without that mushroom. Pip going in takes 6.0 s of its own in a tunnel, 6.7 s in a shaft, 5.9 s in a bend; a squirrel 7.3, 8.1 and 9.4 s.

**This is quicker than the gaits were made for.** All shaft and bend pushes and 2378 of 2391 first pushes into a tunnel are squeezed to 5 s, usually 1.05 to 1.5 times, a squirrel through a bend 1.9 times. The owner found motion too fast before, so this needs a verdict from somebody who watches it in the game. If it looks hurried: raise `LONGEST_S` in `travel/index.js` (design.md says about five seconds), or shorten the walk across the grass.

### Standing paws that slide
F1's report found this and it was given to this package. How far a paw that is on the floor moves, in world units (a column is 1.04), where 0.02 is allowed:

| While | F1's numbers | Before this package's fix | Now: the small animals | Now: Pip |
| --- | --- | --- | --- | --- |
| Going straight on | 0.00 | 0.10 to 0.15 | 0.014 | 0.025 |
| Starting and stopping | 0.10 | 0.14 to 0.16 | 0.014 | 0.025 |
| Turning on the spot | 0.44 | 0.17 to 0.52 (Pip 0.20) | 0.014 | 0.025 |
| One pose going over into another | 0.13 | 0.06 to 0.15 | 0.039 | 0.039 |

The "before" column is from a first version of the measure that sorted the moments a little differently. What changed: a turn on the spot is a little hop, walking goes at one pace with a short start and stop and never fades `k`, nobody turns while standing on a mushroom, and PW changed Pip's walk. The turn to the child at the end of a push now takes about 0.2 s where it took 0.1 s, because a hop that quick read as a snap. No push got longer by it.

**No paw on the floor slides while turning.** A second measure once said 0.44: it counted paws that are in the air during the hop. In that case all four are 0.04 to 0.11 above the floor in the middle of the turn. What is left is one pose going over into another, 0.039 for the small animals and for Pip. The last two were 0.050 and 0.233 when this package ended; PW has since lifted Pip's first step. A measure of paws has to go by their height.

`tests/render/travel/paws.test.js` follows the drawn feet of all eleven animals through `planPush`, normal and calm, and fails on a slide or a jump. **0.02 is not reached** in these places, and the test holds them where they are:

- **A pose changing, 0.039:** a figure's blend from one pose into the next lifts the paws a little too little. About 2 points on a phone. The test's limit is 0.055 for the small animals and 0.04 for Pip.
- **Pip walking, 0.025:** not visible.

Nothing jumps: a joint goes at most 0.14 in one picture beyond its animal on to a ladder, off it, or into bed.

## 3. Lessons
- **Numbers in Node:** all movement is in `render/travel/`, without Three.js.
- **The gap test does not see what an idea dresses the hill with:** mushrooms, floors, roof, back wall, lids, ladder, the front of a bend and the plate of a bed or nest are in it. What an idea draws beyond those boxes is not.
- **Every push that a child can do:** as under 2.
- **Too fast:** not solved, see the push times. Nobody drops: every leap is thrown like a ball, and a tap finishes a push.
- **Moves like the real one, never slides:** climbers take hold first and face the ladder, a mole and a hedgehog keep their own ways down, and the paws are measured. How fast and in what order they climb is our own, without a source.
- **Animals in the front of a tunnel:** whoever walks behind a gate or bows round another does so where it hides nobody for long.

## 4. Not checked
- A real phone or iPad, frames per second, and a child.
- The lids, the ladder, the gate, the round of earth of a bend and the bed are not drawn yet, so every movement was seen without what it goes over, through or behind.
- Rows of pictures were looked at from the real board on a page of its own, with reference levels: down and up a shaft, a bend, the queue and into bed, and a shaft and a bend at 375x667 and 1024x768. Not through the game's screens, and not in calm motion (calm is measured).
- A finger that slides from one lean to another is blended by the board, not measured here.
- The paw test takes each sole's height after half a second of standing. An animal that happens to lift a paw by itself just then (a squirrel may) is measured wrong for that paw.
- Scenery: see 5.

## 5. Changes needed in files of others
- **I1:** draw the lids (`Layout.hatches`, `Picture.hatches` 0 shut to 1 open), the ladder and the gate. The ladder is the box in `Layout.solids` against the back wall; drawn thicker, Pip's hands go into it.
- **I6:** draw the round of earth of every `Layout.bends`.
- **I5:** the bed and the nests lie on their place, their back flat against the wall; a blanket no higher than about 0.4.
- **F1:** lift the paws higher while one pose goes into another, then lower the animals' `changing` limit.
- **F1's `motion.test.js` was changed here:** `climb` is out of the poses held at `k` 1, because a climber now tips as `k` goes. `paws.test.js` holds the jump instead.
- **G1 to G4:** a leap or a way round another comes as far forward as z 2.2 (the animal's middle). The free room of `render/places/anchors.js` ends at z 1.72, so what stands beyond it could be walked through, and no test looks there. (Done by G3: `walkways` in `anchors.js` reaches z 2.7, and `tests/render/places/room.test.js` holds the travels and every place to it.)
- **Everybody who reads the contract:** `Layout.hatches`, `Layout.bends` and `sample(t).hatches` are new.

## 6. For the other Pip games
A test that follows the drawn feet through the real moves finds sliding that no screenshot shows. A turn as a little hop costs a few lines and removes most of it.

## 7. Added later: `npm run verify` in less than half the time
Asked because a dozen packages waited for each other's run. Measured on four processors, on the same code, with the same 831 tests passing before and after:

| | Before | After |
| --- | --- | --- |
| `npm run verify` | 291 s | 130 s |
| of which `npm run test` | 285 s | 125 s |
| everything else (lint, types, dead code, build, compat, licences, levels) | 6 s | 6 s |

The long files, seconds of work each while all run side by side, measured just before the newest commits of other packages came in:

| File | Before | After | What changed |
| --- | --- | --- | --- |
| `places/clear.test.js` | 223 | 59 | A mesh is put into the world once, not once for every screen. Corners are projected into plain lists. A triangle wholly farther than every point is passed over. The same camera on the same points looks at the scenery once |
| `places/room.test.js` | 103 | 60 | The same, for the rooms. An animal that has not moved since the picture before is not asked again |
| `guests/guests.test.js` | 60 | 45 | A vertex is skinned by the lighter way that the file already had |
| `figures/motion`, `bat`, `little` | 73 | 22 | The distance to the balls stops as soon as a vertex cannot be the furthest one |

Also: `npm test` runs four files side by side (`--test-concurrency=4`; Node takes one fewer than there are processors), and `worldBalls` in `tools/clip/measure.mjs` makes no passing objects.

**Nothing is checked less:** no test, sample, limit or hill was taken out, and nothing is left to GitHub that ran here. The new ways give the old answers: the see-through check on 4800 cases (1167 of them with something in the way) and the room check on 3200 cases (648) with meshes pushed about at random, the guests' vertices at 3.9 million places (no difference), and the figures' reported distances line for line.

**What is left.** Making the hills of the places (85 shapes, seven places, three looks each) is now most of the two place files. The commit hook (`.githooks/pre-commit`) runs all tests too, so a commit followed by `verify` pays twice. It was left as it is; taking the tests out of the hook would halve that wait again, and `verify` and GitHub run them anyway.
