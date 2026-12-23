# PW Pip walks

## 1. Status
Status: done

Pip goes through the hill on two legs with knees. He walks, ducks under a roof with his ears back, gathers, leaps, peeks, climbs, claps, and goes to bed with a yawn. The figure, the springs and the gestures that all Pip games share are unchanged: what is new stands in `render/pip/walk.js`, `render/pip/extras.js` (legs) and `render/travel/gaits/pip.js` (the numbers and his balls). `render/pip/shape.js` fits the shared shape to the legs.

Two things go differently from the plan's words: **in bed he does not lie flat** (a flat Pip does not fit his room), he sits down small with his head to one side; and **where he only sits in the open he reaches further than 0.43**, because that is the figure of every Pip game, left as it is.

## 2. Done when

| Line | How it was checked |
| --- | --- |
| No foot that slides | `tests/render/pip/walk.test.js`: walking, a standing foot moves at most 0.02, under a roof and without, in calm motion, and when a board draws him at 0.72; setting off, turning on the spot and hurrying, at most 0.04. A push turns him round in a tenth of a second, so he hops round, both feet just off the floor, and does not twist on them. Setting off from a stand he picks the foot up at once. Over real pushes (`tests/render/travel/paws.test.js`) a standing foot of his moves 0.025 walking and 0.039 changing pose |
| No jump between poses, or between a pose and a mood | Same file: a walk through every `how`, 60 pictures a second. Without a mood no vertex (lids and mouth aside) moves more than 0.17 from one picture to the next; with moods at most 0.3, where the shared figure's own quickest mood moves 0.34 |
| Within his balls (0.43) for every `how` and every mood in a tunnel | Same file: every drawn vertex within 0.03, for eight `how`s from start to end, and eight moods while standing, walking and peeking, with `low` 0 and 1. Under a roof nothing above 1.0, in a leap nothing above 0.92, nothing below the floor by more than 0.02. Not the sitting figure in the open (above), and not moods during the other `how`s |
| In budget | `tests/render/pip/pip.test.js` holds; the legs are the only new parts |
| Calm | A still pose moves at most 0.03 in calm motion; walking has no bob, sway or wag |
| Rows of pictures of each movement, looked at, at the size he has in the game | Rows of walking (side, ducked, three quarters), gathering and leaping, peeking, climbing, bed, clapping and moods; a film of a push in and out again with the real hill and animals; the built game at 375x667 and 1024x768 (level 1) |
| Nobody through anybody | `npm run clip`: 850 hills, smallest gap 0.051, deepest 0.014, the same as before |

## 3. Lessons
- **Numbers measured in Node:** `gaits/pip.js` has no Three.js; the walk is measured on the skinned mesh.
- **Take Pip, do not remake him:** `Fox.js`, `motion.js`, `gestures.js` and `pipModel.js` are untouched. `fitShape` tucks away the hidden stubs of the hind legs and gives each haunch a bone; sitting he looks as before. The test that compares the steps with the whole shape now compares with the fitted one.

## 4. Not checked
- A real device, a child, frames per second.
- Peeking under a finger, the ladder and the bed in a real level: there is none with a shaft or a bed yet.
- From behind on a ladder his hands and feet show only at the sides; body and tail cover the rest.
- On a phone he is small: a few dozen points high.
- Self-overlap was measured only for paws and feet in his head: the one case is the shared "oops" gesture (a paw to his head), the same as in every Pip game.

## 5. Changes needed in files of others
- **B1:** none. Its board takes `PIP_SIZE` (0.66) from `render/travel/gaits/pip.js`; at the 0.72 of before, his ears came to 1.07 under a roof of 1.08.
- **MW:** `nest` wants `turn` 0; the blanket is the bed's to draw, up to about 0.4 above the floor. `climb` takes its hands from `pose.y` (a hold for each 0.44 of height) and reaches about 0.38 ahead. Pip's gait now: speed 1.9, hop 0.08, stride 0.66.
- **MV's files:** `body.js` takes Pip's balls from `gaits/pip.js`; `gaits/index.js` has his line. The `low` of `Pose` was added to `contracts.js` in a commit of its own.

## 6. For the other Pip games
Where Pip has to walk: the legs with knees (`extras.js`), a layer over the fox instead of changes in it (`walk.js`), and a test that holds every drawn vertex inside the balls.
