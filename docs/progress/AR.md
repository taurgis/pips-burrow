# AR: where somebody comes out

Status: done. Asked for by the owner on 2026-12-24: would the arrows be clearer if they showed where an animal comes out? Three ways were tried and the owner chose the third ([research/arrows.md](../research/arrows.md)).

## What changed
- While a finger rests on a way in, the arrow at the other mouth points out, orange, with a halo. No tap, level, text or rule changed.
- At a closed mouth the one-way sign makes way for that arrow.
- `contracts.js`: a kind `out` for an arrow. A `BoardIdea` may have `exit(mouth)`, for what stands where that arrow comes.
- Help on and a finger down can light three arrows, so there are three halos.

## How it was checked
There is no package text with "Done when" lines. What was asked, and where it is held:

| Asked | Checked by |
| --- | --- |
| The far arrow points out while held, and only then | `tests/render/scene/exit.test.js`: rows, a shaft, a bend, two rooms, and the hand that rests |
| Also where nobody may go in | the same file, level 51 |
| Never an arrow out for a push that cannot be done | the same file, the badger |
| It covers nobody | every push of two positions of all 170 levels was measured once, in the plane of the picture: the arrow's disc came over an animal in 1 of 2245, level 165, where the arrow under the finger does the same |
| It looks right | pictures at 375x667 and 1024x768 of levels 7, 31, 51 and 165, held |

## Lessons
What a finger that holds shows is what letting go does (docs/lessons.md): the arrow out stands at the mouth the peek uses, and a refused push shows none.

## Not checked
No child, no real device, no film of the flip. The arrow changes in one frame, without a turning movement.

## Changes needed in files of others
None.

## For the other Pip games
Where a finger can hold to look first, mark the place of the effect as well as the place of the finger.
