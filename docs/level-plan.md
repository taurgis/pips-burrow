# Level plan

200 levels: twenty parts of ten, in seven places. The owner approved the ideas and their order on 2026-12-23. The other goals, the second shaft, the shapes and the three extra families came the same evening, when the owner asked for enough ways to vary. What returns where and the numbers for difficulty are ours, measured with a simulated player, and may still move. Why it is like this: [research/fun-and-difficulty.md](research/fun-and-difficulty.md) and [research/level-variety.md](research/level-variety.md).

## 1. What makes 200 levels different

Six things, and a child notices them in this order:

1. **What it sees.** Seven places, each hill dressed anew, light that moves on.
2. **The shape of the hill.** Two to five tunnels (level 1 has one), two to four places each, straight, stairs, a diamond, an hourglass, tunnels that jut out left and right. Shapes are only data, so use them from part 3 on; part 2 already lets a few tunnels jut out (12, 16, 18).
3. **Who lives there.** Seven families and four single animals. Never the same three families more than three levels in a row.
4. **What has to come true.** Five goals: together, sleepover, photo, bed, queue; and the two that change what a home is, nests and rooms.
5. **What the hill can do.** Shafts, one way, bend, badger, mouse, two outside.
6. **What there is to think about.** The kinds of moments of section 4. A program does not vary these by itself: in the drafts, two in three are `chain` or `park`, and six parts have fewer than three kinds in their thinking levels. **That is the work of whoever makes the levels.**

And two that keep it light:
- **Six of every ten levels stay easy, to the end.** Peaks have at most seven pushes.
- **Never raise two dials at once.** Dials: tunnels, pushes, families, ideas. A hill that is higher has an idea less.

## 2. Parts

A part is one file: `src/levels/part-01.js` to `part-20.js`.

| Part | Levels | Place | New | Returns | Other goals at |
| --- | --- | --- | --- | --- | --- |
| 1 | 1-10 | `meadow` | The game itself: mole 2, hedgehog and a third tunnel 4 | | |
| 2 | 11-20 | `meadow` | Name sign (11) | | |
| 3 | 21-30 | `patch` | Short and long (21) | Signs | |
| 4 | 31-40 | `patch` | Shaft (31) | Signs, short and long | |
| 5 | 41-50 | `patch` | A fourth tunnel and the toad (41), **sleepover (46)** | Shaft, short and long, signs | 46, 48 |
| 6 | 51-60 | `roots` | One way (51) | Shaft, signs | 54, 58 |
| 7 | 61-70 | `roots` | Mouse (61) | One way, shaft, short and long | 64, 68 |
| 8 | 71-80 | `roots` | **Photo (71)** | Mouse, one way, shaft | 71-73, 75, 77, 79; sleepover 74 |
| 9 | 81-90 | `stream` | Badger (81), the otter (86) | Mouse, shaft, short and long | 84, 88 |
| 10 | 91-100 | `stream` | Squirrel, two outside (91) | Badger, shaft, mouse | 94, 98 |
| 11 | 101-110 | `stream` | Two shafts (101), the shelduck (106) | Two outside, badger, one way | 104, 108 |
| 12 | 111-120 | `autumn` | Little one in the middle (111) | Mouse, signs, one way | 111-113, 117, 119; photo 114 |
| 13 | 121-130 | `autumn` | A fifth tunnel (121) | Shafts, short and long, signs, badger | 124, 128 |
| 14 | 131-140 | `autumn` | Bend (131) | Badger, mouse, two outside | 134, 138 |
| 15 | 141-150 | `evening` | **Pip goes to sleep (141)**, the bat (146) | Shaft, short and long, one way | 141-143, 145, 147, 149; sleepover 148 |
| 16 | 151-160 | `evening` | Two rooms (151) | Mouse, badger | 151, 152, 155, 157, 159; bed 154 |
| 17 | 161-170 | `evening` | **The queue (161)** | Shaft, one way, short and long | 161-163, 165, 167; photo 164, sleepover 168 |
| 18 | 171-180 | `feast` | | Everything, two at a time | five of the ten |
| 19 | 181-190 | `feast` | | The same | five of the ten |
| 20 | 191-200 | `feast` | | The same, and the big feast at 200 | five of the ten |

- **From level 46 on never more than seven levels in a row with the goal "together",** and from part 6 on at least two levels in each part with another one.
- A part with a new idea holds nothing else that is new in its first five levels. A family that comes in the middle of a part is no news to the rules.
- The table says what returns; which level does what is up to the level package. A possible answer for every level is in [`reference/level-variety/data/levels200.json`](reference/level-variety/README.md), the recipes in `tools/places.mjs`.
- **Fourteen things may be too many for a child of 7.** If the child test says so, drop the queue first and then the two rooms. Their levels become levels with the other ideas of that part.

**The last three parts bring nothing new, so they need the best levels.** Each has a theme: 18 "everybody visits everybody" (sleepovers and photos), 19 "the old hill" (high and odd shapes), 20 "one last time" (the first level of each idea, seen again as a harder one). At 200 there is a last party on the highest hill, with as many as one hill holds (four families, Mouse, the squirrel and Pip), and everybody can do it.

## 3. Which ideas go together

At most two in a level, the goal counted. Measured on all pairs; both ways.

| Never | Why |
| --- | --- |
| **Badger with one way** | A tunnel can close for good. The check refuses it |
| Two goals; nests or rooms with another goal | Nobody can say what has to come true |
| Two outside with the queue or the bed | They say different things about who stands outside |
| Short and long with nests or rooms | No middle, no halves |
| Bend with nests, rooms, one way or a shaft | Too hard, or it does not fit |
| Shaft with nests or rooms | Hard to read |
| Signs with two outside, queue, sleepover, photo, bed or rooms | The sign says nothing there, or something else |
| Badger with bed or photo; mouse with photo | He may not get where he has to be, or it does not matter where |

- **Signs make a hard idea easy.** With a badger and three tunnels the simulated player went from 48% to 94%. Use them to bring something back softly.
- Think ideas: short and long, badger, nests, bend, rooms, photo. Rest ideas: signs, shaft, one way, mouse, two outside, sleepover. In the middle: bed, queue, two shafts.
- Hard with a second one, so only in *think* and *peak*: bend, nests, rooms, photo.

## 4. The ten levels of a part

Part 1 has its own order ([onboarding.md](onboarding.md) section 2).

**Wins 1** and **wins 2** are the share of tries that a simulated player wins who looks one or two pushes ahead and gets about twice the shortest way. They say which level is harder than another, not what a child does.

| | Role | What it is for | Pushes | Wins 1, wins 2 | Dots |
| --- | --- | --- | --- | --- | --- |
| 1 | Show | The new or returning idea, small and alone | 2-3 | 85% or 95% | 1 |
| 2 | Easy | The same idea, the other way round | 3-5 | 85% or 95% | 1 |
| 3 | Think | The idea has to be used to win | 4-6 | at most 80%, at least 50% | 2 |
| 4 | Small | A tiny hill, soon done, often with another goal | 3-4 | 80% or 90% | 1 |
| 5 | Think | Another kind of moment | 4-6 | as 3 | 2 |
| 6 | Easy | A rest from the new thing, or a new family | 3-5 | as 2 | 1 |
| 7 | Think | A third kind of moment | 4-6 | as 3 | 2 |
| 8 | Easy | Another goal, or a shape never seen | 3-5 | as 2 | 1 |
| 9 | Peak | The hardest of the ten | 5-7 | at most 60%, 20 to 75% | 3 |
| 10 | Feast | A full, high hill, and everybody can do it | 4-5 | 80% or 90% | 1 |

**Pip may start inside, as in level 1.** `out` then names who stands outside. It makes a hill two pushes long that would take four with Pip outside, because the last push is the one that brings him out. Three ideas change what has to come true so much that their first level needs this:

| Level | Hill | What a child sees | Left to do after a wrong push |
| --- | --- | --- | --- |
| 111 Little one | `Rrr` `Rrp`, a rabbit outside | Only rabbits, so nothing is out of place but the two little ones, each beside its nest. The rabbit goes in on their side and each slides into its nest. From below first, all rabbits are together and Pip is out, and yet the upper lamp stays dark: that is the lesson | 3 pushes |
| 151 Two rooms | `rrmm` `mmpr`, a rabbit outside | The upper row shows how it has to be: rabbits left, moles right. Below, two pushes from the left slide everybody over, and Pip is out | 1 to 3 |
| 161 The queue | `rrs` `mmp`, a mole and a rabbit in line | Each in turn goes home and lets a friend out | 1 to 4 |

All three pass the check as a show, without an exception; 151 and 161 are won every time also by a player who looks one push ahead. For 111 that number is low (12%) because that player sees families and no nests; looking two ahead it always wins. **They are a proposal:** a level package may choose other animals or a mirrored hill, but keeps them this small. An easy level after them, for example: 112 `Rrr` `Rrp` `Mmr`, a mole outside, three little ones and three nests; 152 `tptt` `thhh`, a hedgehog outside.

Later levels start with Pip outside again wherever that is easy enough, so that it stays plain where he has to be.

**Kinds of moment.** The three thinking levels and the peak of a part each have another one, and never the same as the thinking level before.

| Name | The child has to see |
| --- | --- |
| `park` | "I put this one here for a moment and fetch it later" |
| `reopen` | "This tunnel is right already, and yet I have to go through it" |
| `side` | "From the left it takes one push, from the right three" |
| `through` | "I push on in the same tunnel until the right one comes out" |
| `chain` | "Whoever comes out here is just the one that is needed there" |
| `who fits` | Which family goes with which tunnel: the longest, the one with the badger, the one that is nearly right |
| `carrier` | Which of the two outside, or which way of a shaft, does the work |

`levels check` reads the first five from **all** shortest ways, so that a kind is what a child cannot get round, and puts it on the sheet. A level has the first of these that every shortest way has:

1. `reopen`: a push opens a tunnel that was right.
2. `through`: three pushes or more in a row into the same end.
3. `side`: somewhere both ends of a way would give out the same kind of animal, and only one leads there.
4. `park`: somebody who did not start outside goes in, and that push brings nobody home.

With none of these, or when some way has none, it is `chain`; when every way has one but not all the same, the plan decides. `who fits` and `carrier` are for whoever makes the level to name, as `moment: 'fits'` or `'carrier'`; the check holds them to it. For `fits` every shortest way puts the families in the same tunnels, and not where the solved hill nearest to the start has them. For `carrier` every shortest way needs both of the two outside to go in, or a shaft.

## 5. When a level is good enough

`npm run levels check` refuses a level unless it meets rules 1 to 11 below. Rule 12 is measured by `npm run clip`. The check also refuses data that does not fit its place (place, role, dots) and an idea before the part that brings it. A part file exports its ten levels as `LEVELS`.

1. **It is not solved at the start,** and Pip or whoever `out` names stands outside.
2. **Its plan wins** and is a shortest way.
3. **No position is lost,** wherever a child pushes. Badger and one way are refused at once.
4. **Every idea in it counts.** Without it the shortest way is another: another number of pushes or other good first pushes. In easy places it is enough for signs that they say which of two families goes where, for a mouse that it stays where it first gets, and for two outside that they are there. Who goes in does not make a first push another one: Pip and the squirrel are the same to the rules.
5. **It is in the range of its role** (section 4).
6. **It is not too alike.** At most eight of the ten features of [research/level-variety.md](research/level-variety.md) section 3 in common with any other level, at most seven with one that is nearer than ten levels. Never the same shape, families, ideas and place together, nor the same hill mirrored or with other families in the same places.
7. **No two levels in a row** with the same shape of hill and the same number of families, or with the same goal and the same kind of moment and the same role. Two rooms always have the same shape and two families, so 152 may follow 151; after that 153 is about something else.
8. **It fits.** Two to five tunnels, two to four places each, on at most four columns; five tunnels on at most three places each. With nests an uneven number of places, with rooms four places and two tunnels. At most four families and 18 animals.
9. **At most two ideas,** the goal counted, and only pairs that section 3 allows.
10. **The goals come often enough** (section 2), looked at over all levels together.
11. **A moment of its own:** the three thinking levels and the peak of a part have at least three kinds between them, and none the kind of the thinking level before.
12. **Nobody passes through anybody:** the gap test of [architecture.md](architecture.md) section 2.

**Part 1** keeps the approved levels as they are: rules 5, 6, 7 and 11 do not count there. (What `find` and `around` give for part 1 does meet its role.)

**Just outside its range** a level may stay when it says why in `excuse`: one push too many or too few, or five points of wins.

**Somebody looks at every level,** in the picture of `npm run levels show 37` and in the game:
- Is there a shape or a small story, or only a heap of animals?
- Can you say in one sentence what there is to see? That sentence is the comment above the level. If a level nearby has the same one, make another.
- Lay the start pictures of ten levels side by side. Would a child see ten different ones?

**Draw first, search second.** [`reference/level-variety/`](reference/level-variety/README.md) holds 196 drafts for these places. A program chose them, and in the earlier games nearly every such draft was made again, because it looked like a loose heap. What works: think of a hill and one sentence, draw it, then let the program deal out who is not decided yet: `npm run levels around drawings.mjs`. The file is kept outside the repository and exports `DRAWINGS`, for example `[{ id: 27, rows: ['.rh.', '?mm?', '?r??'], ideas: ['uneven'] }]`: the rows of a level, with `?` where anybody may come. `npm run levels find 27` searches from nothing in the same way. Options go after `--`, as in `npm run levels find 27 -- --count 20 --ideas uneven`; the head of `tools/levels.mjs` lists them. `npm run levels compare` shows what is alike in all the levels together: features, kinds, goals and the order in which the plans use the tunnels.

**What the tools found**, and a level package has to know:
- **The mouse** counts in a think or peak place only where it could stand for one of two families, so give it uneven tunnels or a sleepover. With tunnels of one length it always is the animal that is missing.
- **Two outside** hardly ever make the way shorter when one of them is Pip or the squirrel. In a think or peak place, let two animals stand outside and put Pip and the squirrel in the hill. `find` does that by itself.
- **With the little ones, two rooms and the queue, easy means that Pip starts inside** (section 4). With Pip outside at the start no hill of two families in two rooms is easy up to five pushes, so in no easy place, and a first level with little ones (111) or a queue (161) needs four pushes or more. With Pip inside there are shows of two pushes for all three. `find` lets Pip start inside there by itself; a drawing says it with `out`.
- **A thinking level with little ones is rare:** two tunnels, five or six pushes, just over half of the tries won looking two ahead. Name signs help. Give `find` its whole minute and a few seeds. That is why part 12 has three of them and not four. The five levels with rooms of part 16 were found together within a minute; with a badger or a mouse they stay different.

Starts that read at once: one stranger in every tunnel; everybody mirrored; all moles in the middle column; two families that have changed homes; a tunnel that is right already and lies in the way; the smallest tunnel full of the largest family; one lonely toad at the top; a chessboard.

**An example is not a first level.** The examples of [`reference/rules/levels.mjs`](reference/rules/levels.mjs) show an idea; several take too many pushes for a *show*, and a few are hard.

## 6. Going live

- **In order, without a gap.** `src/levels/index.js` holds only parts that are complete and whose ideas are in the game. The map shows only those parts.
- **A level number never changes its level** once it is online. The family in it may still change when a late animal arrives.
- After the last part that is live, the card says that more is coming, and offers the map. Since all twenty parts are live it says instead that the whole journey is done, and nothing about more.

## 7. Tests that grow with the levels

- **Every level, on every push, without a browser:** section 5, and the plan played through the real board without a screen.
- **In the browser, on every push:** levels 1 to 10, and from every other part *show*, *peak* and *feast*, by tapping the plan with a real pointer. One file per place, shared out over the runners.
- **In the browser, all of them:** by hand, and before a new place goes live.
