# OH A hill of one's own

Status: done.

**What is there.** `core/own-hill.js` (what a child can do with a hill, and the `Level` it becomes) and `core/own-shake.js` (shaking, in pieces). `app/make.js` with `app/own-board.js` (the maker on the real board), `ui/make/` (the six places, the tray and the buttons over the tunnels), `render/scene/doors.js`, `render/scene/leavers.js`, `render/travel/move-in.js` and `move-out.js`, and `app/own-walks.js`. The way in is a button on the map once level 10 is solved, and a third button on the card at the end of the journey for a child who has a hill. Playing it is the play screen with its own title and card. Texts in Dutch and English.

**How it works.**
- A family that is chosen and tapped into a tunnel walks in from beyond the mushrooms, on the way of a push: along the grass, up on the mushroom, a leap to the mouth, and along the tunnel. The buttons on the ends fade while somebody walks, so that the way in is seen.
- Who makes room (another family, a mouse or a badger on their place, a tunnel or a place taken away) hops out of the front of its tunnel and hurries off the picture on a strip of grass in front of those who come. Who stays does not move. One that is new between two who stay jumps off a mushroom straight into its place.
- The new hill is on the board at once and those leaving are drawn apart. When a tunnel is taken away, the others move down, so the board plays the hop first and shows the new hill when the leavers are on the grass.
- The first empty place in the list shows a sketched hill with the plus on it.
- A tap on an end of a tunnel makes it longer while there is room on that side, else shorter.
- A shake shuts the doors, shakes the hill behind them in 4 ms pieces a frame, and opens them on the shaken hill. The doors are one mesh, with a step along the bottom so that no paw shows under the round.
- The mix is kept with the hill until the hill is changed; the maker then has a Play button.
- Nothing of it counts: no level number, treasure, guest, or what Pip takes the child to know.

## Done when

| Line | How checked |
| --- | --- |
| 3,000 hills with two families can be shaken, are not solved, have Pip outside and can be solved | `tests/core/own-hill.test.js`: 3,000 made-up hills, each plan played to the end. Fewer than a quarter are nearer than asked: small hills have no position that far |
| The gap test runs over 200 of them, with every family and extra, moving in included | `tests/render/travel/own-clip.test.js` with `OWN_HILLS=200`: all 200 clean. `npm test` takes 24 of them (13 s instead of 2 minutes). `move-in.test.js`: more than 500 walks and 200 animals leaving from 60 sessions of a child building, those who come, stay and leave measured together, plus whole hills at once and tunnels taken away, with calm motion too, with the limits of `npm run clip` |
| An own hill leaves `solved`, `feats`, `help` and Pip's place in the journey as they were | `tests/app/game.test.js`, "a hill of one's own ... counts for nothing", and `tests/e2e/own.e2e.mjs` on the stored save |
| Made, shaken, played, changed, kept over a reload and emptied in a browser test | `tests/e2e/own.e2e.mjs`, by touch, and made, shaken and played by keyboard alone |
| The fullest hill is within budget | `own.e2e.mjs`, four tunnels of four on High: standing, behind the doors and shaken, within 80 calls and 200,000 triangles |
| Fits at 320x568 and 667x375 in German and Arabic | `own.e2e.mjs`: every button on the screen, none over another, no cut text, in Dutch and Arabic. The maker has no German or Arabic words yet (they show in English), so this has to be looked at again with TR |

Also: nobody reaches through a door (`tests/render/scene/doors.test.js`, every kind of animal), and saving, merging two tabs and starting again (`tests/platform/store.test.js`, `tests/app/merge-saves.test.js`).

Looked at: rows of pictures and films of rabbits and a mouse walking in, of a family making room for another, of a mouse jumping into the middle of a row, of a tunnel taken away, of the doors, and of a hill played to its card.

## Lessons

- **Judge movement in rows of pictures:** done for the walk in and the way out. A family that stayed used to vanish and come again when a mouse came between them; now it stays. It showed the buttons on the ends hiding whoever leaps in, so they fade now; and paws under the round doors, so the doors got their step.
- **Ages and budgets are measured, not assumed:** shaking takes 0.3 ms in the middle case and under 80 ms at most over 3,000 hills, never more than one piece a frame.
- **Words at 320 px and on a phone on its side:** see the table above.
- **Buttons in old Safari:** the new buttons use the base button style; no `:has()` and nothing else that Safari 15 lacks (`npm run lint:compat`). Not looked at in WebKit.

## Not checked

- No real phone or iPad, no WebKit, no frames per second, no child. Whether making a hill feels like play is the owner's and the child test's to say.
- German, French and the other languages: package TR.
- At the stream the strip on which animals leave runs along the water: a paw of a broad animal may touch it for a moment.
- The rabbit's new cheer lays its ears flat, so from the front they hardly show. That is in the figures, not here; its thread has been told.
- The movement of the animals is the movement that exists. If gaits or Pip's figure change, run `move-in.test.js`, `own-clip.test.js` with `OWN_HILLS=200`, `doors.test.js` and `npm run clip` again.

## Changes needed in files of others

- **TR:** the texts of `ui/make/messages.js`, the new ones in `ui/play/messages.js` and `ui/home/messages.js`, and the question before starting again (`ui/settings/messages.js`, now naming own hills in Dutch and English only). `tests/i18n/i18n.test.js` lists `ui/make/messages.js` under `COME_LATER`.
- Nothing else.

## For the other Pip games

Giving every change its own level number lets the real board be the editor, with no second renderer. And a shake behind small doors, with the pushes made from the solved hill, gives a child's own puzzle that can never be unsolvable.
