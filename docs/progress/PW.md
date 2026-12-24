# PW Pip walks

## 1. Status
Status: done

Pip goes through the hill as a fox on four legs. He trots, ducks under a roof with his ears close, gathers, leaps, peeks round a corner, climbs, cheers, goes to sleep with a yawn, and sits wherever he stops, in a tunnel too (drawn 1.13 times as large then). His body is made from soft shapes in `tools/pip-fox/` and stands in the game as numbers (`npm run pip` writes `render/pip/fox/data.js`; a test fails when that is out of date). His face and scarf are those of every Pip game.

This replaces the first figure of this package, which walked on two legs: that body did not look like a fox. `walk.js` and `shape.js` are gone. `Fox.js`, `motion.js`, `gestures.js` and `pipModel.js`, shared by all Pip games, are unchanged; the game now uses only `motion.js` and `gestures.js` of those, and `extras.js` is empty again.

One thing goes differently from the plan's words: **in bed he does not lie flat** (a flat Pip does not fit his room), he sits down small with his head to one side.

## 2. Done when

| Line | How it was checked |
| --- | --- |
| No foot that slides | `tests/render/pip/walk.test.js`: walking, a standing paw moves at most 0.02; setting off, turning on the spot and hurrying, at most 0.04. A push turns him round in a tenth of a second, so he hops round with his paws off the floor. `tests/render/travel/paws.test.js`, over real pushes, its limits unchanged: walking 0.011 (limit 0.03), changing pose 0.031 (limit 0.04) |
| No jump between poses, or between a pose and a mood | Same walk test: a walk through every `how`, 60 pictures a second. Without a mood no vertex (lids and mouth aside) moves more than 0.17 from one picture to the next; with moods at most 0.3 |
| Within his balls (0.43) for every `how` and every mood in a tunnel | Same file: every drawn vertex within its balls for every `how` and mood, under a roof and without, nothing above the roof, nothing into the floor. Not the sitting figure in the open, where a mood may wave a paw further out |
| In budget | `tests/render/pip/pip.test.js`: High 16,588 triangles of 20,000, Balanced 9,922 of 10,000, Battery saver 2,008 of 4,000 (shadow and ink line counted) |
| Calm | A still pose moves at most 0.03 in calm motion; walking has no bob, sway or wag |
| Rows of pictures of each movement, looked at | Rows of sitting, standing, the trot, gathering and leaping, peeking, climbing, the nest, clapping and moods; a film of level 4 played in the built game; the built game at 375x667 and 1024x768 |
| Nobody through anybody | `npm run clip` over all 1410 boards: none bad, smallest gap 0.022, deepest into a floor 0.019 (limit 0.02) |

## 3. Lessons
- **Numbers measured in Node:** `gaits/pip.js`, `fox/poses.js`, `fox/solve.js` and `fox/balls.js` have no Three.js; paws and balls are measured on the skinned mesh.
- **The gap test has to stay quick** (under ten minutes on four processors). Balls made anew for every moment took the job on GitHub past its 20 minutes, so `fox/balls.js` gathers them into fewer and makes a pose once, at the nearest of a few steps; the walk test holds the drawn fox against those.
- **Take Pip, do not remake him:** the face, the scarf and the moods are those of the series. The body is this game's own: the shared fox sits, and has no legs to walk on.

## 4. Not checked
- A real device, a child, frames per second. The figure is heavier than before.
- The bed and the queue were not looked at in the built game; their tests pass on the drawn mesh.
- From behind on a ladder his paws show only at the sides.
- On a phone he is small: a few dozen points high.
- Self-overlap was not measured again for the new body.

## 5. Changes needed in files of others
- **B1:** none. Its board takes `PIP_SIZE` (now 0.56) from `render/travel/gaits/pip.js`; `PIP_LIFT` is gone from `render/scene/cast.js`.
- **R1:** `PIP_ROOM` in `render/stage/home-hill-rooms.js` is measured again (done here).

## 6. For the other Pip games
Where Pip has to walk: the four-legged fox of `render/pip/fox/` with its maker in `tools/pip-fox/`, and a test that holds every drawn vertex inside the balls.
