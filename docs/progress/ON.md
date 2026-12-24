# ON: first levels and the coach

## 1. Status

Status: done. No child has played these levels.

Levels 1 to 10 are in `src/levels/part-01.js`, and `src/levels/index.js` takes them from there, so they are in the game before D1. The coach is `src/ui/play/coach*.js`; the form for the words of a later idea is `CoachIdea` in `src/ui/play/ideas/index.js`. `render/scene/teach.js` needed no change: B1 made the board lean under a resting hand.

The levels are the ten of `reference/rules/levels.mjs`, unchanged.

## 2. "Done when"

| Line | How it was checked |
| --- | --- |
| `npm run levels check` passes for part 1 | It does. `npm run clip 1-10`: 0 bad, smallest gap 0.114, deepest 0.019 |
| Every line of onboarding.md section 6 has a test | `tests/ui/play/coach-levels.test.js` (level 1 from either side, one push ahead, level 7), `tests/levels/parts.test.js` (the whole check), the last test of `coach.test.js` (length and words in nl and en) |
| Every row of section 4 has a test | `tests/ui/play/coach.test.js`, on real levels and a real session |
| A child that succeeds hears less, one that wanders gets the next step, step 3 never comes unasked | Same file. Also in the browser: idle gave step 1 and step 2, three taps on Help gave steps 1 to 3 |
| With sound off and nothing read, levels 1 to 4 can be understood from the picture | Judged from screenshots at 375x667 and 1024x768, see below. **Only my own judgment** |

All ten levels were played in the built game at both sizes by following their plans.

**Why levels 1 to 4 can be followed without reading.**
- Level 1: a hand taps the arrow. One rabbit goes in, the row moves up, one pops out and stands on the grass. Twice, and Pip is out with both lamps lit.
- Level 2: Pip stands outside, the two families are mixed. When a tunnel is right its lamps go on, with confetti at the end. **Before the first tunnel is right, nothing in the picture says that families belong together.** Only the end of the level before hints at it.
- Level 3: the hand rests on an arrow and the one at the far end looks round the corner.
- Level 4: nothing new, one more tunnel.

The child test has to tell whether the second point is enough.

## 3. Lessons

- **Show first, then say:** remarks come when the picture of a push has come to rest.
- **Help a step at a time:** by itself never further than step 2.
- **A line for a child who waits:** a `CoachIdea` gives `waiting`, with a hand. In part 1 the steps of help do this.
- **The hand comes back after a tap on nothing:** after 1.5 s.
- **Yellow ring:** the signs are F1's and solid.
- **No "stuck":** no word for it; far from home Pip offers a step back.
- **Pip outside and all homes right are two things:** "Ik zit nog binnen!" when only Pip is in the way. In level 1 he says it after the first push.

## 4. Not checked

- A child. A real phone or tablet, iOS 15, a real Safari, sound and reading aloud by ear.
- The look reminder, the offer of another level and "to and fro" were tested in Node only.
- Lines of later animals (toad to badger) have never been on a screen.

## 5. Changes in, or needed in, files of others

Changed, each a few lines:
- **D1:** `src/levels/index.js` points at `part-01.js`, `stub.js` is gone, and the table of shared files says so.
- **U1:** `tests/ui/play/` gives the screen a whole `Turn` (`harness.js`, `card.test.js`), because the coach reads it.
- **A0:** `coach-messages.js` is in the list of Dutch and English files of `tests/i18n/i18n.test.js`.

Needed:
- **R1 or D1:** the card after level 10 has an empty space where the guest should move into the hill. Pip's hill does not exist yet.
- **D1:** the card after level 10 has no `replay` button; a test through all ten has to expect the part card there.
- **TR:** `coach-messages.js` is Dutch and English.

## Later: the bubble off the hill

On an upright phone Pip's words lay over the top tunnel of a hill of three tunnels (level 4, and level 11 with its name signs), and on an upright tablet also in levels 5, 8 and 9. Measured with the camera of the game over the 200 draft hills, it happened on every upright size but 390x844. Only hills of four or five tunnels had the words beside Home.

Now every upright screen has them there, and the camera keeps 96 px free for them on a phone (it was 76) and 92 px on a tablet, as before. Where a hill is as high as the screen lets it be, it is up to 5% smaller on a phone for this; of levels 1 to 10 only level 4. The play screen no longer counts the tunnels. While Pip speaks, his words cover the level number and "Another level", as they did already on a tall hill.

The goal board of a sleepover (level 46) was under the words too at 320x568; it is clear now.

`tests/e2e/words.e2e.mjs` puts every line in every language into the bubble on seven sizes, 320x568 to 1024x768. Upright it also puts under the camera every level of the game, and for each goal with a board (sleepover, photo, Pip's bed, queue) a hill of five tunnels, with and without a shaft. **TR:** a line of more than four rows on a phone (at 320x568 about 60 letters) makes it fail; shorten the line.

## Later: the words for a higher hill

No package had the two rows of onboarding.md section 5 that bring no new idea. A level asks for them in its `lesson`:

- Level 41, the toads and the fourth tunnel: `{ idea: 'toads', say: 'toads.say', win: 'toads.win' }`.
- Level 121, the fifth tunnel: `{ idea: 'fifth', say: 'fifth.say', win: 'fifth.win' }`.

The table has no other first meeting with a new animal that belongs to no idea: the otter, the shelduck and the bat come without words.

## Later: a closed end is never asked for

`targetAt` (`render/scene/targets.js`) gives a half with a closed end to the other end, and the keyboard only walks to open ones (`app/game.js`, `stops`), so no child gets the refusal `closed`. onboarding.md still listed words for it and is corrected; design.md was already put right on develop. Still there, in files of others, and never used: the message `play.closed` (**TR** need not translate it; it can go) and the closed end in the comment on `refuse` in `src/contracts.js`.

## 6. For the other Pip games

Counting a finger as looking only after half a second keeps a tap from setting off the words for looking.
