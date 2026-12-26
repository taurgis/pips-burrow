# BD2: bigger animals on a phone

Status: done. Asked for after the game was finished: on a phone the animals were small, with room left unused at the sides of the hill.

## What changed
- The mushrooms stand closer to the hill and the floors stick out less (`shared/layout.js`), and the camera keeps less room beside them (`scene/fit.js`). The ledges are as they were: any shorter and two animals pass through each other.
- With less room beside the hill a paw of Pip slid while he turned at a mushroom. Who leaps from a mushroom to a mouth now lands looking into the hill, and looks out before jumping down (`travel/grass.js`). No push takes longer.
- With two outside, a mushroom stays further out where one of them stands near it, or who walks past the other would clip its cap. That is so in narrow hills with a shaft, none of them among the 200 levels.
- The room kept beside the mushrooms for who walks there is a little wider (`places/anchors.js`).
- On a phone the camera steps back by a hair where the rope of a queue would come under the buttons.
- The letters on Again, Step back and Help are 16 px. In the column of a phone on its side the French word for Again is wider than the column, and stays 14 px there.

## How big
Height of a tunnel on screen against before, over all 200 levels: on an upright phone 7 to 9% more in the middle level and 14% at most, on a phone on its side and a tablet up to 11% where the width was the limit. A few levels with a queue are 1% smaller, for the rope.

## How it was checked
- `npm run clip` over every level, the drafts and the made-up hills is green with the limits as they were.
- The tests of paws, of the room beside the mushrooms and of everything being in view hold as they were.
- The three buttons were measured in all 16 languages at 320x568, 320x454, 568x320 and 568x232: no word sticks out or breaks within itself.
- Looked at before and after at 320x568 and 375x667.

## Not checked
No child, no real device, no Safari. A finger never has to hit a mushroom; on screen they are a little larger than before, as the whole hill is.

## For the other Pip games
Measure what limits the size of the figures on a phone, the width or the height, before shrinking anything.
