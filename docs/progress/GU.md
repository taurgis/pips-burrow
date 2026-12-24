# GU Depth in the landscapes

## 1. Status

Status: the flower meadow is built, and the owner said yes to it. The other six places follow, each with its own land.

The owner asked whether the landscapes could look better and more 3D, with an eye on speed, and then whether the background could move gently without drawing the eye. The camera looks almost straight ahead and cannot turn (a ledge would hide the feet), so depth is painted in.

| What | Where (`src/render/places/`) |
| --- | --- |
| Land far off: mountains and three rows of rounded ridges with fields, a path and woods, paler the further, lit from the front left | `vista.js`, `meadow-land.js` |
| The hill: lit from one side, its edge rounded, grass that hangs over the cut, shade under every ledge and inside every tunnel | `relief.js`, `hill.js` |
| Behind the hill: the grass round the cut as a slope with clumps on it, and a leafy bush in place of the flat small hill | `back.js` |
| The grass: clumps in the lawn, the shadow of the hill, of the mushrooms and of the stones, flowers near the camera | `yard.js` |
| A windmill, farm, haycocks and trees with a lit and a shaded side, their feet behind the knolls | `meadow.js` |
| A glow round the sun; clouds that sail by (0.1 to 0.18 units a second) and sails that turn (once in 16 s), both still in calm motion | `kit.js`, `drift.js` |

A recipe takes part with `relief: true` and `painted`. The other six places have neither and look as before.

## 2. How it was checked

| Line | How |
| --- | --- |
| Budgets | `places.test.js`, every shape of hill, all three qualities. Meadow: numbers below |
| Nothing in front of a tunnel, ledge, mushroom or the grass | `clear.test.js`; `relief.test.js` for the flowers near the camera, which are part of the lawn |
| Frame time | Headless Chromium with a software picture and no frame limit, old and new in turns, 375x667 and 1024x768 at twice the pixels: the same to within 4% on all three qualities |
| Loading | Processor slowed six times: longest step 37 ms, as before under 50 |
| Calm motion | `relief.test.js`: clouds and sails do not move in it, and do without it |
| Looks | Old beside new in the game: start screen and levels at 375x667, 1024x768, 667x375 and 320x568, and in grey: animals, arrows and signs still stand out most. Ten seconds of level 1 filmed |

| A whole frame of level d45 with its animals | Before | After |
| --- | --- | --- |
| High: calls / triangles | 18 / 79,106 | 19 / 94,153 |
| Balanced | 16 / 49,038 | 17 / 57,992 |
| Battery saver | 11 / 12,582 | 12 / 15,259 |

| Most over all hills of the meadow, triangles | High | Balanced | Battery saver |
| --- | --- | --- | --- |
| Place (budget 40,000 / 20,000 / 8,000) | 24,900 | 18,800 | 7,900 |
| Hill (budget 30,000 / 15,000 / 6,000) | 28,200 | 14,800 | 5,960 |

## 3. Lessons

- **The hill has no room to grow:** it was within 2% of its budget on Balanced and Battery saver. So the shade on it is a few strips in colours, paid for with fewer stones and with a flat back where no ink line is drawn.
- **No shade on the floors of a tunnel:** nothing of a place may lie where somebody comes (`room.test.js`), so there is none painted under the animals there. High and Balanced cast real shadows; Battery saver has none.
- **Unlit colours are cheap:** the land far off has its light in the colours of its corners. It takes the colour of the hour from the kit.
- **A step too long:** the lawn with its flowers took 65 ms when slowed; the flowers are now a step of their own, and each ridge one.
- **A straight seam:** a ridge that rises from the flat lawn at one depth meets it in a ruled line. Its foot goes in and out.

## 4. Not checked

- Any real device, Safari or iOS 15, frames per second.
- A child.
- A level with the board of a goal in the game itself (only by `board.test.js`).

## 5. Changes needed in files of others

None.

## 6. For the other Pip games

Ridges with their light painted into the corners give depth for one unlit drawing, and suit any game with a landscape behind the board.
