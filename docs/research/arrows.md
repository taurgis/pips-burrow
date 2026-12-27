# The arrows: where somebody goes in, or where somebody comes out

Written on 2026-12-24, and built the same day: **the owner chose C.** The question: would a child understand the hill better if the arrow at a mouth showed who **comes out** there, to make room, instead of where the one outside **goes in**? **No child has tried any of the three.**

## Three ways

| | The arrow | A tap on the right half of a tunnel |
| --- | --- | --- |
| A, the game as it is | Points in | The one outside goes in on the right, the one at the left end comes out |
| B | Points out | The one at the right end comes out, the one outside goes in on the left |
| C | As A. While a finger rests, the arrow at the far mouth turns round, points out and lights up | As A |

B cannot be only a new drawing. A child taps where the arrow is, so an arrow that points out at the right mouth has to bring out the one on the right.

All three were tried in the built game (levels 7 and 51 pictured at 375x667, level 7 also at 1024x768), at first with a throwaway change. Since the choice the game does C (`exitOf` in `src/render/scene/targets.js`).

## What research says

Nothing was found on this exact choice. The closest:

- **Answering on the other side is harder for children than for adults.** When the right answer lies on the side opposite to what one looks at, children of 4 to 13 are slower and make more mistakes, more so the younger they are ([Davidson and others, 2006](https://pmc.ncbi.nlm.nih.gov/articles/PMC1513793); [hearts and flowers task, ages 6 to 10](https://pmc.ncbi.nlm.nih.gov/articles/PMC3954128)). These are speed tests with a button for each side, not puzzles without a clock.
- **An arrow alone does not have one fixed meaning for a young child.** 146 children of 5 to 7 who had to carry out arrow cards read the same arrow in different ways ([coding tasks on a grid](https://par.nsf.gov/servlets/purl/10438348)). That was about steering a figure, not about a mouth of a tunnel.
- **A known game for ages 7 and up uses A.** In the Labyrinth board game, arrows at the edge mark where a tile is pushed in, and another drops out at the other side ([rules](https://www.buffalolib.org/sites/default/files/gaming-unplugged/inst/Labyrinth%20Instructions.pdf)). That it is sold for that age is no proof that every child gets it.

## What we saw and think (our judgement, not measured)

- **For B.** A child that wants a certain animal out can touch that animal. In A, touching the animal at one end brings out the one at the other end. That is the strongest point for B.
- **B does not take the crossing over away, it moves it.** There are always two ends. In A the finger is where your one goes in and the other comes out far away. In B the finger is where one comes out, and yours walks to the far side.
- **B turns the one-way sign round.** The sign then stands at the mouth where the one outside does go in, so "no entry" says the opposite of what happens. Level 51 shows this at once. B needs a new sign, and new words for one way.
- **B also touches** the first ten levels and what Pip says ("push"), the hand, two waiting outside and the queue (the child chooses who goes in, and then taps the other side from where that one goes).
- **The look of today is quiet.** On a phone, the one who would come out only turns its head. That the arrows feel unclear may come from this: what will happen at the far end is hard to see.
- **C shows both ends** and changes no tap, no level, no sign and no words. A child that held the wrong side sees it and can slide across. A quick tap still does what it did, and Step back is there.

## Advice

**C.** Then watch in the child test ([playtest.md](../playtest.md)), without explaining anything:

1. Does the child tap the animal it wants out, and look surprised when the other one comes?
2. Does it still do so after level 7?
3. Does it rest a finger before pushing, and slide across?

If it keeps tapping the animal it wants out after level 7, B is worth building, with a new one-way sign first.

## As built

- The arrow out stands where the arrow of the far mouth stood, a size larger, orange, with a halo. Its direction says it without the colour.
- At a closed mouth, where coming out is allowed, the one-way sign makes way for it while the finger holds.
- A push that cannot be done, because the badger would have to come out, shows no arrow out.
- The hand that rests, in level 3 and when help comes, shows it too, and so does the keyboard.

## Not checked

- No child, and no real device with a real finger.

## Later: badges with the faces

On 2026-12-26 the owner chose, from a trial, to show the faces too: while a finger rests, a yellow badge at the way in with who goes in, and an orange one at the far mouth with who comes out. They took the place of the arrow that turned round. C still holds: the arrow points in, and a tap on a half means what it meant. The orange badge keeps the point outwards, so colour is not the only sign. No child has tried this either.
