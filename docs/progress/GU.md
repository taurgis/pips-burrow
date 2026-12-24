# GU Depth in the landscapes

## 1. Status

Status: the flower meadow is built. It waits for the owner's yes; then the other six places, each with its own land.

The owner asked whether the landscapes could look better and more 3D, with an eye on speed. The camera looks almost straight ahead and cannot turn (a ledge would hide the feet), so depth is painted in.

| What | Where (`src/render/places/`) |
| --- | --- |
| Land far off: mountains and three rows of rounded ridges with fields, a path and woods, paler the further, lit from the front left | `vista.js`, `meadow-land.js` |
| Close by: the rounded edge of the mound, a grass lip, shade under every ledge, the shadow of the hill, clumps in the lawn, flowers near the camera | `relief.js` |
| The lower band of earth is a whole darker layer; the grass of the mound is light on one side and dark on the other | `hill.js` |
| A glow round the sun, clouds with a shaded underside | `kit.js`, `meadow.js` |

A recipe takes part with `relief: true` and `painted`. The other six places have neither and look as before.

## 2. How it was checked

| Line | How |
| --- | --- |
| Budgets | `places.test.js`, every shape of hill, all three qualities. Meadow: numbers below |
| Nothing in front of a tunnel, ledge, mushroom or the grass | `clear.test.js`; `relief.test.js` for the flowers near the camera, which are part of the lawn |
| Frame time | Headless Chromium with a software picture and no frame limit, old and new in turns, 375x667 and 1024x768 at twice the pixels: the same to within 3% on High and Balanced, 0 to 8% more on Battery saver |
| Loading | Processor slowed six times: longest step 40 ms, as before under 50 |
| Looks | Old beside new in the game: start screen and levels at 375x667, 1024x768, 667x375 and 320x568, and in grey: animals, arrows and signs still stand out most |

| A whole frame of level d45 with its animals | Before | After |
| --- | --- | --- |
| High: calls / triangles | 18 / 79,106 | 18 / 93,169 |
| Balanced | 16 / 49,038 | 16 / 57,735 |
| Battery saver | 11 / 12,582 | 11 / 15,171 |

| Most over all hills of the meadow, triangles | High | Balanced | Battery saver |
| --- | --- | --- | --- |
| Place (budget 40,000 / 20,000 / 8,000) | 24,600 | 17,400 | 5,800 |
| Hill (budget 30,000 / 15,000 / 6,000) | 27,800 | 14,900 | 5,900 |

## 3. Lessons

- **The hill has no room to grow:** it was within 2% of its budget on Balanced and Battery saver. So the shade on it is a few strips in colours, paid for with fewer stones.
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
