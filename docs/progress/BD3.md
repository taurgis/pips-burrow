# BD3: who goes in, who comes out

Status: done. What to watch for in the child test is in [playtest.md](../playtest.md) (BD4).

## What a child sees
- While a finger rests on a way in: a yellow badge there with the face of who goes in, and an orange one at the other mouth with the face of who comes out, its point outwards. After a quick tap both stay 0.9 s. The arrow keys, the named buttons and Pip's resting hand show the same. Nothing got slower.
- Dragging the one outside takes their face along. They are the one who goes in; letting go outside a tunnel does nothing.
- Pip's sign on the grass, lit as soon as he is outside. Two faces where the squirrel has to be outside too. None where Pip has a bed.

## How it was made
- `render/scene/pins.js` (badges and the face under a finger), `spot.js` (the sign), `badge-face.js`; `app/touch.js` carries.
- The sign's place is `Layout.spot` and its board and post are solids, so the gap test holds everybody away from it.
- Where a shaft has its gate on both sides of the middle (five levels), the sign stands beyond one gate, behind the mushroom: in front of a gate, whoever goes in would walk through it.
- With two outside and a ladder to climb (level 165) the sign stands 0.2 further off: the gap test found Pip swinging his tail into it as he turns.
- The arrow that turned round is gone: the badges took its place. Its tests ask for the same moments and mouths of the badges.

## How it was checked
`npm run verify`, `npm run clip` over every level and `npm run e2e`; pictures at 375x667 and 1024x768. The badges add four draw calls: on the fullest levels 36 at most on High, 32 on Balanced, 29 on Battery saver, with 80, 60 and 40 allowed. The game pictures are taken anew. No limit of any test changed.

## Not checked
No child, no real device, no Safari, no phone on its side by eye, and the frame rate on a device.
