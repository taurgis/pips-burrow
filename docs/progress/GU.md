# GU Depth in the landscapes

## 1. Status

Status: done. All seven places have depth, each with its own land, plant and shapes. The owner saw the meadow and said yes to it and to doing the other six.

The owner asked whether the landscapes could look better and more 3D, with an eye on speed, and then whether the background could move gently without drawing the eye. The camera looks almost straight ahead and cannot turn (a ledge would hide the feet), so depth is painted in.

| What | Where (`src/render/places/`) |
| --- | --- |
| Land far off: mountains and three rows of rounded ridges with fields, a path and woods, paler the further, lit from the front left | `vista.js`, `meadow-land.js` |
| The hill: lit from one side, its edge rounded, grass that hangs over the cut, shade under every ledge and inside every tunnel | `relief.js`, `hill.js` |
| Behind the hill: the grass round the cut as a slope with clumps on it, and a plant of the place where the flat small hill was | `back.js`, `shrubs.js` |
| The grass: clumps in the lawn, the shadow of the hill, of the mushrooms and of the stones, flowers near the camera | `yard.js` |
| A windmill, farm, haycocks and trees with a lit and a shaded side, their feet behind the knolls | `meadow.js` |
| A glow round the sun; clouds that sail by (0.1 to 0.18 units a second) and sails that turn (once in 16 s), both still in calm motion | `kit.js`, `drift.js` |

A recipe takes part with `relief: true` and `painted`; what grows behind a side of the hill is its `shrub` (`shrubs.js`).

The vegetable garden, on the same recipe:

| What | Where |
| --- | --- |
| Land far off: soft blue hills, fields, ripe wheat beside ploughed rows, hedges and an orchard | `patch-land.js` |
| A berry hedge on stakes behind the hill | `shrubs.js` |
| A shed, greenhouse and apple tree with a lit side, standing on the ground | `patch.js` |
| Only the clouds sail: what is drawn above `sunFrom` is the sun and stays | `drift.js` |
| The glow round the sun fades upwards, so the top of the sky stays blue | `kit.js` |

The other five, in the order children meet them:

| Place | Its land far off (`*-land.js`) | Behind the hill | What moves far off |
| --- | --- | --- | --- |
| Among the tree roots | Rows of tall trunks in the mist, ferns, mossy banks. The leaves overhead stay still (`sunFrom: -Infinity`) | Ferns | |
| At the stream | A reed bank, a still lake with glints, slim poplars, sharp blue mountains | Cattails | Clouds; the water mill's wheel turns |
| Autumn wood | Hills covered in crowns of red, orange and gold, dark pines | Rose hips | Clouds |
| Evening | Dark hills with firs, mountains, the lit windows of a village | Foxgloves | Clouds |
| The party | Round hills with striped tents, strings of flags and lanterns | Roses | Clouds |

What the painted land can hold is in the `Ridge` type of `vista.js`; the things that stand on it are drawn by `vista-things.js`.

In every place the flowers near the camera have their own spots (`yard.seed`, `yard.shift`); where there is water (`yard.water`) water lilies float instead. A thing far off that would hang in the air gets a knoll under it (`kit.js`).

## 2. How it was checked

| Line | How |
| --- | --- |
| Budgets | `places.test.js`, every shape of hill, all three qualities. Meadow: numbers below |
| Nothing in front of a tunnel, ledge, mushroom or the grass | `clear.test.js`; `relief.test.js` for the flowers near the camera, which are part of the lawn |
| Frame time | Headless Chromium with a software picture and no frame limit, old and new in turns, 375x667 and 1024x768 at twice the pixels: the same to within 4% on all three qualities |
| Loading | Processor slowed six times: longest step 37 ms, as before under 50 |
| Calm motion | `relief.test.js`: clouds and sails do not move in it, and do without it |
| Looks | Meadow, old beside new in the game: start screen and levels at 375x667, 1024x768, 667x375 and 320x568, and in grey: animals, arrows and signs still stand out most. Ten seconds of level 1 filmed. Garden: start screen and levels at 375x667 and 1024x768 |
| Garden speed | Measured the same way: frame time within 2%, longest loading step slowed six times 38 ms (was 18) |
| The other five | Old beside new: start screen and a level of each at 375x667 and 1024x768. Every shape of hill and every level on Battery saver within the budgets (most: place 26,230 / 19,610 / 7,908, hill 28,369 / 14,830 / 5,986). Frame time within 6% (High among the roots), otherwise within 4%; longest loading step slowed six times 47 ms |

| A whole frame of level d45 with its animals | Before | After |
| --- | --- | --- |
| High: calls / triangles | 18 / 79,106 | 19 / 94,153 |
| Balanced | 16 / 49,038 | 17 / 57,992 |
| Battery saver | 11 / 12,582 | 12 / 15,259 |

| Most over all hills of the meadow, triangles | High | Balanced | Battery saver |
| --- | --- | --- | --- |
| Place (budget 40,000 / 20,000 / 8,000) | 24,900 | 18,800 | 7,900 |
| Hill (budget 30,000 / 15,000 / 6,000) | 28,200 | 14,800 | 5,960 |

| The garden | High | Balanced | Battery saver |
| --- | --- | --- | --- |
| A whole frame of level d45, triangles before / after | 77,334 / 93,823 | 47,519 / 57,248 | 12,789 / 15,448 |
| Most over all its hills: place | 26,230 | 18,938 | 7,892 |
| Most over all its hills: hill | 28,099 | 14,830 | 5,982 |

## 3. Lessons

- **The hill has no room to grow:** it was within 2% of its budget on Balanced and Battery saver. So the shade on it is a few strips in colours, paid for with fewer stones and with a flat back where no ink line is drawn. Battery saver draws no shade inside the tunnels, and its hedge has no stakes or berries.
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
