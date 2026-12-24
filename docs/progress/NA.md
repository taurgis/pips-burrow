# NA Natural movement

## 1. Status
Status: built, not on `develop` yet. It waits for the owner to see the films and say yes.

Every animal in the hill but Pip walks and jumps more like the real one: rabbit, squirrel, toad, mouse, otter, badger, hedgehog, mole, shelduck, bat and the little ones. What was looked up, and what we chose ourselves, is in [research/animals.md](../research/animals.md), "Moving naturally".

## 2. Done when

| Asked for | How it was checked |
| --- | --- |
| Walks and jumps of all animals compared with the real ones and made more natural | Films of old beside new, from the side, at real speed and slowed down, of every animal; pushes filmed in the game itself; picture rows through a jump |
| Nobody passes through anybody, nobody sinks into a floor | `npm run clip`: 1320 hills, smallest gap 0.022, deepest 0.019 (0.02 allowed), 0 bad. No limit changed |
| Planted feet do not slide, nothing jumps | `tests/render/travel/paws.test.js` and the bat's own tests, limits unchanged |
| Everything else still works | `npm run verify` green. `npm run e2e` passed (21 of 21) before the last change to wings; run it again before the push |

A push still takes at most 5 s (`LONGEST_S`).

## 3. Lessons
- **Animals that move correctly and never clip:** the two rows above, and the movement was looked up first.
- **A test with simple balls says nothing when a tail or ear sticks out:** the vertex tests caught a longer wing, a broader body and a reaching paw more than once. The balls follow the same numbers as the figure, so each new number went into both.
- **Outline tells the families apart:** each kind jumps in its own way (leap, scurry, trundle, shove, bound, flutter), and none got a new outline at rest.
- **Calm:** the calm version keeps wings folded and beats nothing.

### Learned for later animals
- **Never draw a leg out to reach.** Scaling a leg bone to put a paw somewhere looks like elastic, and was the first thing noticed. Swing the whole leg from hip or shoulder and let the paw end up where it ends up (`swingLeg`, `tipPaws`, `liftWith` in `figures/quad-pose.js`). At most about a quarter longer in a jump.
- A jump is read from a few things: a gather that takes time, a body drawn out on the way up (`long`), legs trailing, a tail that follows, and a landing that takes time (`crouch` and `land` of a gait). A small animal that only rises and falls looks like a thrown toy.
- Seen from the side, a wing held out flat is a line. It shows only when raised or lowered, so beat it high, make it longer and broader as it rises (`span`, `chord` of the bat; `size` of a duck's wing joint), and draw it back a little. Ears in the way lie back.
- The limit of 0.46 from the middle leaves more room upward than to the sides.
- A missing number in a figure's neutral pose turns into `NaN`, and the part silently disappears.
- `update(0, true)` on the animals is calm mode: a test page that uses it shows folded wings.
- A crouch on the hedgehog made its planted paws slide over the limit. It has none.

## 4. What was not checked
- No real phone or tablet, and no frame rate. The number of draw calls is the same; wings and rumps add no mesh.
- No child has seen it.
- The squirrel's tail cannot stream out flat behind it within the size limit; it flattens its curve.
- From the side the wings are thin in the middle of a stroke.

## 5. Changes needed in others' files
None. Pip's own figure and jump are not touched; `travel/grass.js` and `travel/legs.js` now let a gait set how long it crouches and lands, and Pip's gait does not.

## 6. For the other Pip games
Swing a leg from the hip and never stretch it, and give a jump a gather and a landing with their own time: both hold for any animal or toy that walks and jumps in another Pip game.
