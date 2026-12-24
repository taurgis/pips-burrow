# Lessons from the five earlier games

Every new Pip game took the repairs of the one before as requirements, and that worked. **The lists of [Penguins](https://github.com/taurgis/pips-penguins/blob/develop/docs/lessons.md), [Starfish](https://github.com/taurgis/pips-starfish/blob/main/docs/lessons.md) and [Fireflies](https://github.com/taurgis/pips-fireflies/blob/main/docs/lessons.md) still count here.** Most of it arrives with the copied code. Do not take it out while adapting.

Below is what counts most, what came to light later, and what this game asks for itself. The last column says which package of [plan.md](plan.md) has to meet it. A package reads the lines with its name before it starts, and its report says how it met them. "Ideas" are I1 to I6, "levels" L1 to L7, "animals" F1 to F4, PW and K1 to K3.

## Animals and movement

| Lesson | Packages |
| --- | --- |
| **The owner asked twice, in so many words, for animals that move correctly and never clip.** An animal that slides like a statue was turned down in Starfish, and swimmers that passed through each other in the sketch of Penguins | all that touch an animal |
| Plan every movement as numbers that the screen only draws, and measure them in Node. The same test then runs over every level, and finds what no screenshot shows | MV, MW, PW |
| A test that measures with simple balls says nothing when a brim, a tail or an ear sticks out. A second test holds every drawn vertex inside them, and names the worst one | animals |
| **The gap test does not see what an idea dresses the hill with:** mushrooms, the wall of a bend, a bed, a sign. Those get balls of their own in the same test | MV, MW, ideas |
| Measure every push that a child can do from the positions of a level, not only the plan. The sketch looked at first pushes and the shortest way, and that is not enough | MV, levels |
| **Too fast.** The owner found tipping, sliding and falling too fast in an earlier game: a child has to be able to see what happens and why. Four to five seconds a push, step back in half, and a tap finishes it | MV, MW, B1 |
| Hopping up floor by floor went through the ledges in the sketch. First to the front, then up by a springy mushroom, or down like a thrown ball | MV |
| Real movement is looked up first, and written down with its source: [research/animals.md](research/animals.md) | animals |
| An animal with a pose that follows from the time alone can be walked through picture by picture in a test, to find jumps | animals |
| `getVertexPosition` of a skinned mesh is only right after `updateMatrixWorld(true)` | animals, MV |
| Two animals of one family are the same to the rules and not to the picture. Mixing that up makes them change places in mid-air. `line` in a `Turn` says who is who | C1, B1, MV |
| Pip moved stiffly in two games. His figure and his way of moving were made once, for all games. Take them, do not remake them | A0, PW |

## Speed

| Lesson | Packages |
| --- | --- |
| **The sketch is far too heavy:** 183 calls at level 1, 408 at level 10, 529 with five tunnels, where the budget is 80. One or two draws an animal, and the scenery in a few. The number of calls stands in the report of the first package that draws, and in a test | G1, F1, B1, G2-G4 |
| **The first level of a visit stuttered on an old iPad.** Kinds of figures that nobody had drawn yet, and the reverb that was made whole at the first tap. Draw each kind once behind the start screen, and make the reverb in small steps | A0, A2, B1, D1 |
| On a slowed processor the longest steps were the first figure of a kind, the first step of a place, pictures of signs and shader programs: 80 to 126 ms. Split those from the start, and measure at six times slower | G1, F1, B1, K1-K3 |
| Search for help in pieces of 4 ms a frame, with a limit, and an answer for when nothing is found. On the drafts the longest search took 0.4 s on a fast machine | C1, B1 |
| One level ahead, no more. Keep the scenery of places that were seen | B1, D1, V1-V3 |
| Scenery that moves on the graphics chip costs one drawing and no time on the processor | G1-G4 |
| The start screen makes its figures one mesh per frame, Pip first. Heavy work waits until they are all in | H1, D1 |
| The build machine has no graphics chip. It counts calls and long steps, and says nothing about frames per second | all |

## Safari, iOS and text

| Lesson | Packages |
| --- | --- |
| **Safari before 26 squeezed buttons to nothing,** because a button there does not stretch what is in it. One line for all buttons, and a look in WebKit | A0, U1, H1, R1 |
| **A lookbehind in a regular expression breaks all of iOS 15.** `tools/compat-lint.mjs` refuses it. French line breaks were made that way once | A0, TR |
| Korean words were cut in half where a part of the page has a rule of its own for breaking. The general rule needs `!important` | A0, TR |
| A button of one word broke that word in a long language. It gets a smallest width from its text | U1, H1, TR |
| Words were cut off at 320 px wide and on a phone on its side. Look at both sizes with a long language, for every card | U1, H1, R1, TR |
| Tablets: buttons at the sides, and the size for tablets starts at 600 px high | U1, H1 |

## Fingers and screens

| Lesson | Packages |
| --- | --- |
| A finger that lands while a level loads or a card slides in did something nobody meant. Guard every call that a finger can cause | A0, B1, D1 |
| No touch is lost: a finger that lands while something moves is answered in that frame. A browser test that taps through every level without waiting is cheap, and finds what a patient test never sees | B1, D1 |
| What is shown while holding has to be what letting go does. Here too: letting go on the arrow pushes, sliding off it does not | B1 |
| The hand and the rings have to come back after a tap on nothing | B1, ON |
| A see-through yellow ring looks olive. A solid one does not | U1, ON |
| Playing by keyboard broke without anyone seeing. A test plays ten levels with it | B1, D1 |
| **`page.waitForFunction` does not wait for a promise:** the promise itself counts as true, so such a test passes at once without waiting. Ask `page.evaluate` in a loop with an end | all with a browser test |
| **A quick swipe over the board lost the next tap on a button,** though the board has `touch-action: none`. Its `touchmove` is stopped as well | Z1 |
| A card that covers the board asks the board for room | U1, D1 |
| The last card of the journey needs its own words. "Next" led nowhere. The text "more is coming" has to go when nothing more is coming | U1, V3, Z1 |
| One passer-by at a time on the start screen. More was a crowd | H1 |
| `storageWorks()` said "no" while there was a good save | A0, S1 |
| Without a voice on the device a switch for reading aloud may not promise one | S1, U1 |

## Levels

| Lesson | Packages |
| --- | --- |
| **Drafts by a program were nearly all thrown away,** in three games. Every rule was met, and they still looked like heaps. Shape and sentence first, search second | levels |
| Changing a near miss one step at a time and keeping what the check complains less about found boards where chance gave one in 200 | T1 |
| A drawing whose count cannot work is better repaired by the tool than refused | T1 |
| **A check that asks whether an idea matters does not ask whether it is seen.** Look at *when* in the plan it is used. Otherwise ten levels open the same way | T1, levels |
| Look at the start pictures of ten levels side by side. The eye finds twins that a comparison lets through | T1, levels |
| Play each level in the game before handing it in. A plan can look wrong when it moves | levels |
| In our own drafts three in four levels asked the same kind of thinking, whatever the ideas in them. A program does not vary that by itself | levels |

## What a child feels

| Lesson | Packages |
| --- | --- |
| Levels that teach open one at a time | A0 |
| Show first, then say. The picture of who pops out comes before Pip's words | B1, ON |
| Help a step at a time, never the solution unasked. A tap on the help button always gives the next step | C1, ON |
| Rewards only for a real achievement, and never "for the first time" on a level that was solved before | C1, R1 |
| What is lovely the first time stands in the way the twentieth time. A tap ends it | MV, B1 |
| A line for a child who waits, with a hand on what to touch, helps wherever something new can be tapped | ideas, ON |

## Own to this game

| Lesson | Packages |
| --- | --- |
| **There is no "stuck" here.** Every push can be taken back by pushes, so do not copy the warnings, words and pictures for a lost level. What a child can do is wander | C1, U1, ON |
| **Badger with one way is the one exception:** 98% of the positions of a small hill were lost. The check refuses it | T1, C1 |
| Pip outside and all families home are two things. A child sees the lamps and forgets Pip, or the other way round | ON, U1 |
| Four families in the same earth are four brown animals. Outline, ears, spines and size have to tell them apart in grey | animals, G1 |
| An animal in the front of a tunnel hides nobody, one that walks along the front does. The way is planned so that it is short there | MV, G1 |
| The five goals need a sign a child can tell apart at once: a lamp, a photo, a bed, a queue, a mixed row | F1, I1-I5 |

## Working side by side

| Lesson | Packages |
| --- | --- |
| Stubs that meet the contract let many packages work at once, when `app/` is wired from A0 on and every package looks at its part in the real game before it is done | A0, all |
| A function that nobody calls is not done. Sounds and hooks stayed without a caller until D1 | A2, B1, U1 |
| One package makes an idea completely: look, sound, words, help and its place in the level tools | ideas |
| What a file needs from another package belongs in the report at once, with the name of that package | all |
| **Links to conversations slipped into commits of a public repository.** The tools propose such a line. Look at `git log -1` before you push | all |
| Browser tests grew to over ten minutes on one runner. They run on three from the start. Tests with a time limit count only on a local machine | A0, D1 |

## Sound and signs

| Lesson | Packages |
| --- | --- |
| Measure loudness: music between -21 and -25 LUFS, effects against their targets. Every effect can be heard on a small speaker | A2 |
| A sound says which forms it has, and the tests and the meter try each of them, without a list of their own | A2 |
| Look at everything in grey. A glow that is only yellow is gone there: give it a dark edge | G1-G4, animals, ideas |
| Signs never cover a face | F1, B1 |

## Documents

- They fall behind unless the change that makes one wrong also corrects it, in the same push. In `docs/research/`, keep what was found and add what changed.
- Screenshots and measurements stay out of the repository, except the few sketches that the documents show.
- Say what was not checked. A phone-sized browser is not a phone, and a simulated child is not a child.
- What improves one Pip game may suit the others. Each report has a line about it.
