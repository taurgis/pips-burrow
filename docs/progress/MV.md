# MV Moving without touching

## 1. Status
Status: done

A push into a tunnel is worked out as numbers (`render/travel/`): across the grass, up by a mushroom, in, everybody one place on, out, down by the other mushroom and back. `npm run clip` measures 850 hills and finds nobody touching anybody and nobody more than 0.02 into anything. The smallest gap is 0.051, the deepest a foot goes 0.014.

**The animals are not drawn yet.** The balls of rabbit, mole and hedgehog are taken from the sketch, and Pip's are a first guess. The measure is only as true as the balls: F1 and PW fit them to their figures, and `npm run clip` has to stay green then.

## 2. Done when

| Line | How it was checked |
| --- | --- |
| Everything of the table holds for the reference levels without shaft, bend or second one outside, and for fifty drafts of every size, in all the ways it names | `npm run clip`: the plain levels of the reference (21), of both files of drafts (226) and 600 made-up hills, fifty of each size from two tunnels of two places to five of four. **The drafts alone do not have fifty of every size** (7 to 52), so the made-up hills do that. Ways: see below |
| The test finds a mistake put in on purpose | `tests/render/travel/clip.test.js`: a leap 0.1 too short, a neighbour 0.2 s too early, a foot 0.05 in a floor. Each makes it fail |
| The run for one level takes under two seconds | The slowest hill took 1.41 s with four running side by side |
| The report says how a push feels in seconds | Below |

**Ways measured:** the plan; every push from the start; ten random ways of eight pushes; a step back of the plan, of the first pushes and of two pushes in each way; calm motion of the plan and the first pushes; a finger that leans, a quarter to fully, and the push that starts from that lean.

**Read "in the middle of" narrowly.** A finger that ends a movement, a step back during a push and Again all bring everybody to rest first (`Board.finish`, as `app/game.js` does), so they are pushes from rest. `planBack` cannot start from somebody in mid-air. A finger that slides from one lean to another is blended by the board and is not measured here.

### How a push feels
Times in seconds from the tap, three tunnels of three, the middle one:

| Who goes in and comes out | On the mushroom | Inside | The row sets off | Out at the other end | On the far mushroom | On the grass | At rest | Step back |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Rabbit | 1.25 | 2.04 | 2.17 | 2.98 | 3.65 | 4.24 | 5.00 | 2.50 |
| Mole (turns over at 4.50) | 1.18 | 1.87 | 1.98 | 2.77 | 3.35 | 3.87 | 5.00 | 2.50 |
| Hedgehog (rolls from 4.00) | 1.18 | 1.87 | 1.98 | 2.90 | 3.48 | 4.00 | 5.00 | 2.50 |

A push takes 4.6 to 5.0 s. **A long one is played quicker:** by its own gaits a mole or a hedgehog would take 6 s here, so everything is played 1.2 times as fast to stay at 5. If that looks hurried with the real figures, the walk across the grass is the part to shorten, or the limit (`LONGEST_S` in `travel/index.js`) goes up.

## 3. Lessons

- **Numbers in Node, over every push from a position:** as above.
- **Dressing:** the two mushrooms (pressed down too), floors, roof, back wall and grass are measured. What an idea puts on the hill is not there yet; it goes into `Layout.solids`.
- **Too fast:** see above. Nobody drops: every leap is thrown like a ball, and a further one takes longer.
- **Hopping up floor by floor:** not done. To the front first, then up or down by a mushroom.
- **Who is who:** the row is taken from `Turn.line`.
- **A tap ends it:** `Board.finish`, unchanged.
- **Animals:** rabbit (front feet one after the other, hind feet together, a twist on the way down), mole (diagonal legs, a somersault), hedgehog (one foot after the other, comes down as a ball) after [research/animals.md](../research/animals.md). How far the feet reach and how high they leap are our own numbers, without a source.

## 4. Not checked

- Any drawn figure: looked at as balls in rows of pictures, and in the built game with the stand-in boxes at 375x667 and 1024x768.
- Shaft, bend, two outside and the queue: they still move in straight lines through everything (`travel/rough.js`), and `npm run clip` leaves those hills out.
- A real device, and a child.

## 5. Changes needed in files of others

- **B1:** `tests/render/scene/board.test.js` was changed by this package, because a push now takes up to 5 s and has more cues: longer waits, and the four cues are looked for among the others. It is yours from now on. Finish a push before a step back. Measure the blend of two leans. Press the mushroom by `SPRING.press`.
- **G1:** draw `Layout.floors` as given, and the mushrooms by `SPRING` (`shared/layout.js`).
- **F1, PW:** fit your balls in `travel/body.js` and draw with the numbers of `travel/gaits/`. The rabbit bobs and tips a little while it goes: a standing foot has to be held still against that.
- **F2 to F4:** add `gaits/<animal>.js` and an entry in `SHAPES`. Until then your animals are one round body that walks.
- **MW:** replace `rough.js`, take `plain` out of `tools/clip/ways.mjs`, and cut what a shaft needs beyond the holes that `layout.js` makes in floors and roof.
- **I1 to I6:** what stands where somebody comes gets blocks in `Layout.solids`.

## 6. For the other Pip games
A gap test that takes anything with `end` and `sample(t)` can be handed a spoiled plan, so it proves in the normal tests that it still finds things.
