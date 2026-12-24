# Build plan

Each package below is one thread and can be built from this repository alone. While the game was made, nobody opened a pull request: every thread pushed to `develop`. Since the game is finished, changes go to `main` by pull request, as [`CLAUDE.md`](../CLAUDE.md) says; this plan is the record of the build.

`reference/prototype/`, the first sketch that some packages below name, was removed at the release check (Z1). It is in the history of the repository.

**The aim.** Levels 1 to 10 come online early, so that an owner can try them with a child while everybody builds on. All 200 levels follow without waiting for that test. What the test shows is worked in afterwards.

**What is different from Pip's Penguins.**
- There is no lost position, so everything about being stuck is gone. What takes its place is a child that is on its way and does not see it: lamps, sounds, help.
- Every animal walks on legs of its own through a narrow tunnel. So the movement is a package of its own, in numbers, with **the gap test from its first day,** and each animal package proves its shapes against it.
- The sketch was six times too heavy. **F1 and G1 measure first and draw second.**
- Four other goals come between the ideas, because "every family together" 173 times is too much of the same ([research/level-variety.md](research/level-variety.md)).

## 1. Order

```mermaid
flowchart LR
  A0[A0 Foundation] --> G1[G1 Hill, meadow] & F1[F1 First animals] & PW[PW Pip walks] & MV[MV Moving] & U1[U1 Play screen] & H1[H1 Start, map] & S1[S1 Save, settings]
  C1[C1 Rules] --> T1[T1 Level tools]
  C1 --> MV
  A0 --> T1
  G1 & F1 & PW & MV --> B1[B1 Board]
  T1 & U1 & B1 --> ON[ON First levels, coach]
  A2[A2 Sound] --> D1
  H1 & S1 & ON --> D1[D1 Playable 1-10]
  D1 --> Test{{Child test}}
  MV --> MW[MW Shaft, bend, two outside]
  F1 & MV --> F[F2-F4 More animals]
  B1 & ON & MW --> I1[I1 Sign, sizes, shaft]
  I1 & F --> I[I2-I6 Ideas, goals]
  G1 --> G[G2-G4 Places]
  F1 --> K[K1-K3 Guests]
  I & T1 --> L[L1-L7 Levels 11-200]
  D1 & K --> R1[R1 Pip's hill]
  D1 & L & G --> V[V1-V3 Go live]
  V & R1 --> OH[OH Own hill] --> TR[TR Languages] --> Z1[Z1 Release check]
```

A package can start when what it needs is done. "Done" means that `docs/progress/XX.md` on `develop` says `Status: done` and the checks on `develop` are green. The waves are only a way to read it; nobody waits for a whole wave.

| Wave | Packages that can run at the same time | Need |
| --- | --- | --- |
| **1** | **A0, C1, A2** | Nothing. C1 and A2 push after A0's first push (see A0) |
| 2 | G1, F1, PW, U1, H1, S1 | A0 |
| | MV | A0 and C1's first push |
| | T1 | A0, C1 |
| 3 | B1 | C1, G1, F1, PW, MV |
| | ON | C1, T1, U1, and B1's first push |
| | MW | MV |
| | F2, F3, F4 | F1, MV |
| | G2, G3, G4 | G1 |
| | K1, K2, K3 | F1 |
| 4 | D1 | A2, B1, H1, ON, S1 |
| | I1 | B1, ON, T1, MW |
| 5 | Child test (people) | D1 |
| | I2 to I6 | I1 and the animals they name |
| | L1 | I1 |
| | BR | D1 |
| | R1 | D1, K1 |
| 6 | L2 to L7 | T1, ON and the ideas of their parts (section 5). L7 last |
| 7 | V1, then V2, then V3 | V1: D1, G2, L1, L2. V2: V1, G2, G3, L3, L4. V3: V2, G3, G4, L5, L6, L7 |
| 8 | OH | R1, V3 |
| 9 | TR | OH, K2, K3 |
| 10 | Z1, then X1 and the move to `main` | Everything. X1 needs the owner |

**The shortest way to a playable game:** A0 and C1, then G1, F1, PW, MV, T1 and U1, then B1, then ON and D1. When threads are scarce, these go first, with A2, H1 and S1 beside them.

### Shared files
Most files have one owner for good: the package that lists them. These few change hands, one owner at a time and in this order. Anyone else writes the wish in the report, and the next owner reads all reports first.

| File | Owners, in order |
| --- | --- |
| `package.json`, lock file, `vite.config.js`, workflow, lint settings | A0, D1, BR, TR, Z1. MV may add the script `clip` and its job in the workflow |
| `src/main.js`, `index.html` | A0, D1, R1, BR, OH, Z1 |
| `src/contracts.js`, `src/contracts/` | A0, D1, R1, OH, Z1. Everybody may add an **optional** field or fill in the type of their own module, in a small commit of its own that names the packages it affects |
| `src/app/` | A0, D1, R1, V1, V2, V3, OH, Z1. `state.js`, `merge-saves.js`, `preferences.js`, `play-time.js`: S1 first, then D1 and R1 |
| `src/levels/index.js` | A0, ON (part 1 goes live), D1, V1, V2, V3, OH, Z1 |
| `tests/e2e/` | A0, D1, V1, V2, V3, OH, Z1 |
| `src/shared/hill.js` | C1. `src/shared/layout.js`: MV, then MW. A0 makes a first version of both |
| `src/render/travel/` | MV, then MW. `gaits/<animal>.js` and the balls of an animal in `body.js`: MV for rabbit, mole and hedgehog, PW for Pip, F2 to F4 for theirs |
| `src/shared/guests.js` | A0 with all names; K1 to K3 correct their own |
| Every `index.js` in a folder `ideas/`, `gaits/`, `render/figures/`, `render/places/` and `render/guests/` | Everybody adds only their own lines. After a rebase, keep all lines |
| `docs/` except `progress/` | Everybody corrects the lines that their change makes untrue |

**Text to start a package with:**

> Build package **XX** of Pip's Burrow in the repository `taurgis/pips-burrow`. Check out the branch `develop`; `main` does not hold the plan. Read `CLAUDE.md` first, then package XX in `docs/plan.md`, the sections it names, the lines for XX in `docs/lessons.md`, and the reports in `docs/progress/` of the packages it needs. Work only in the files that package owns. Do not open a pull request: push to `develop` with the steps in `CLAUDE.md`. End your commit messages with the `Co-Authored-By:` line and nothing after it: no `Claude-Session:` line. When your change makes a line in `docs/` untrue, correct it in the same push. Finish with your report in `docs/progress/XX.md`, which goes through the "Done when" list.

**Every package that touches an animal** (F1 to F4, PW, MV, MW, B1, all I, all K, G2 to G4, R1, OH) also gets the owner's demand in so many words: animals that move correctly, and no clipping. Look up first, measure, and look at rows of pictures of the movement.

## 2. Foundation (wave 1)

Every package also owns the tests of its files, in `tests/<same folder>/`, and the messages and CSS of its screens. New texts are written in Dutch and English; TR adds the other fourteen languages. Copied texts keep the languages they have.

### A0 Foundation
**Goal.** Penguins' app without Penguins in it: it builds, tests, deploys and starts, three levels can be played, and every module exists, real or as a stub.
**Files.** Everything at the top of the repository, `.github/`, `.githooks/`, `tools/` (first version), `public/`, `src/main.js`, `src/contracts.js`, `src/contracts/`, `src/app/`, `src/i18n/`, `src/shared/` (except `hill.js` once C1 has pushed it), `src/ui/base/`, `src/render/engine/`, `src/render/pip/`, `tests/{tooling,helpers}/`, and a stub in every other folder.
**Read.** [architecture.md](architecture.md), all of it.
**Build.**
1. **First push, as soon as possible:** the settings, scripts, lint, hook, workflow and tests from Penguins, with the names changed and `src/` nearly empty, so that C1 and A2 can push. Say in the commit message `A0: first push, C1 and A2 can push`.
2. The copies of architecture.md section 6, then take out what belongs to Penguins: its core, levels, figures, water, swimming, island, coach texts, icons and colours. Save key, manifest, page title, base path, colours of the loading screen.
3. **Take out everything about a level that can be lost** (`hopeless`, `because`, `stuck`, the shaking head), in `app/`, `ui/`, the save and the texts. There is nothing to put in its place.
4. `src/shared/campaign.js`: the parts and places of [level-plan.md](level-plan.md) section 2, and the rule for open levels of design.md section 9 (eight of ten; levels 1 to 4 one at a time). `src/shared/guests.js`: every name and its part. `src/shared/layout.js`: the numbers of architecture.md section 2 for plain tunnels.
5. A stub for every module in the table of architecture.md section 2 that meets its interface. The stub board draws boxes with letters. **Levels 1, 2 and 3 can be played through it,** by tapping, and by holding and letting go; an idea has a plain stand-in.
6. **`src/app/game.js` wired for real:** hold, peek, slide on, let go, choose who goes in, play, finish on a new tap, refuse, help, step back, again, solved, next, another level, Home and back. With unit tests on stubs. What comes later only takes the place of a stub.
7. The tests for the import rules, the 400-line limit, buttons under 44 px, "only the store touches `localStorage`", and that no name of Penguins is left in `src/`, `public/` or `index.html`. Do not forbid words that this game uses itself.
8. README, licence and `THIRD_PARTY_NOTICES.txt` true at the first deploy.

**Done when.** `npm run verify` passes on a clean clone and on GitHub. The three stub levels can be won in a browser at 375x667, with a browser test, once by tapping and once by holding. The app starts without errors with the network off after one visit. `npm run deadcode` finds nothing of the old game. The page is live. The report names the commit that was copied, and lists what in it was still open.

### C1 Rules, thinking and help
**Goal.** The complete game without a picture, with all ideas and goals.
**Files.** `src/core/`, `src/shared/hill.js`.
**Read.** design.md sections 3 to 5 and 8, architecture.md section 2, [`reference/rules/`](reference/rules/README.md).
**Build.**
1. `hill.js`, `push.js`, `homes.js` and `rules.js` from the reference, split so that they can be read. The answer to a push is the `Turn` of the contract, with who is who. **First push: this,** so that MV and T1 can start. Say so in the commit message.
2. `peek`, for the finger that holds: who comes out, which homes close and open. `whyNot`.
3. `solver.js`: the search from both ends of `reference/rules/search.mjs`, cut into small pieces of time, with the limit and the way back of architecture.md ("Thinking"). With what the level tools ask of it: every position of a small hill, how far each is, and whether one is lost.
4. `session.js`: play, refuse, undo without limit, also of Again, `look`, `right`, `best`.
5. `help.js`: three steps, always from a shortest way, or a step back.
6. `feats.js`: the eight clever moments of design.md section 8.

**Done when.** For 5,000 random hills, with every idea and goal and every pair that goes together, every position gives the same answer as `reference/rules/rules.mjs`: which pushes are possible, who comes out, which homes are right, and whether it is solved. All plans in `levels.mjs` and in both files of drafts win and are shortest. Nobody is ever lost or on two spots, after every push. Undo returns to the exact earlier state in 1,000 random games. A step back is always possible, and from every position of 200 random small hills it can still be solved. `look(4)` never takes more than 8 ms on the build machine. Following help from any position reaches the end: in the drafts, after 0, 4, 10 and 40 pushes at random.

### A2 Sound
**Goal.** Everything you hear.
**Files.** `src/audio/`, `tools/sound-levels.mjs`, `tools/sounds.html`.
**Read.** design.md section 10, [`reference/music/`](reference/music/README.md), the lines on sound in lessons.md.
**Build.** The engine, Pip's voice, the reader and the watch over the context from Penguins. The eight approved tunes as they are, with a real `themeForScene`. An effect for every `SoundName` except those of ideas: going in scrapes softly, the row shuffles, `pop` has the weight and a small voice of who it is, the mushroom springs, a landing pats the grass, a rolling hedgehog rustles. **Each home that is right sounds one step of the scale higher** (`count`), in the key of the tune that plays; a home that opens again gives a small neutral breath. A finger that holds gives a soft creak, once. Seam `src/audio/ideas/`.
**Done when.** Every sound has a test for length and peak. `sound-levels.mjs` puts music between -21 and -25 LUFS (`stream` may be 0.1 above it: the tunes stay as approved) and every effect within its target. The song test passes for eight themes, and notes stay under 6 MB per theme. Five homes in a row in every theme never clash with the tune. No audio exists before the first tap, and none while muted. `tools/sounds.html` plays everything, so that **the owner can judge the effects by ear**.

## 3. Parts (wave 2)

### T1 Level tools
**Needs.** A0, C1. **Files.** `tools/levels.mjs`, `tools/levels/`, `tests/tools/`, `tests/levels/`.
**Read.** level-plan.md, [research/level-variety.md](research/level-variety.md), [`reference/level-variety/`](reference/level-variety/README.md).
**Build.** From the level tools of Penguins, over the rules of `src/core/`, with all ideas and goals from the start. `npm run levels check` with the rules of level-plan.md section 5 and the exceptions for part 1, for every `part-NN.js` in the folder, also when it is not live yet. `show 37` writes a picture (SVG, outside the repository) with each push of the plan. `show 31-40` puts a part on one sheet, with shape, families, idea, goal and kind of moment beside each level; `--draft` shows the drafts, `--bare` hides numbers and plan. `draft 37` prints a draft in the form of the contract. **`around <file>`**: takes a hill drawn by hand, with letters where somebody is decided and `?` where anybody may come, and deals out the others; it exchanges two of them at a time and keeps a change when the check has less to complain about. It says after a minute what it could not meet. `find 37 --count 20` searches from nothing in the same way. **`compare`**: the ten features and the kinds of moments over all levels that exist, with the pairs that are too alike and the longest run of one goal. What belongs to one idea in `tools/levels/ideas/<idea>.js`. Same seed, same answer.
**Done when.** `check` accepts levels 1 to 10 of the reference and refuses one made-up bad level for each rule, a badger with a one-way tunnel among them. The simulated player gets the numbers of [`reference/rules/check.mjs`](reference/rules/check.mjs) within five points. A check of 200 levels takes under a minute without the gap test. `around` and `find` fill a *show*, a *think* and a *peak* place for each idea and goal within a minute each, or the report says which are too rare and what a person has to do there. Places 3, 51, 54 and 151, which had no draft or only a poor one, have three candidates each.

### G1 Hill, place kit and flower meadow
**Needs.** A0. **Files.** `src/render/places/{kit,shapes,anchors,hill,dress,flora,lamps,living,butterfly,index,meadow}.js`, `tools/places.html`.
**Read.** design.md sections 2, 4, 6 and 10, architecture.md sections 2 and 5, `reference/prototype/{hill,stage,kit}.js`, [the hill](pictures/hill.jpg) and [the twelve hills](pictures/ideas.jpg).
**Build.** **First a hill of five tunnels within budget, with a test, then the looks.** The hill of one level in every shape: two to five tunnels, two to four places each, that jut out to either side (`rows`), its ledges, lamps, mushrooms and round top; walls that show how deep a tunnel is; room for a shaft, a bend and a post, which the ideas draw. All of it at the points of `layoutOf`. The kit: sky, land behind, grass, light. The dressing: from a set of its own a place puts other things on and around the hill for each level, always the same for the same level, and the light moves on over its levels. The seam for what answers a tap. The flower meadow, with all of that.
**Done when.** Hill and place stay within their calls and triangles in all three qualities for every shape, with a test. A test finds nothing of a place in front of a tunnel, a ledge, a mushroom or the grass between them. Ten levels of the meadow side by side do not look like the same hill ten times. In grey an empty place, a ledge and the grass can be told apart, and whether the lamps are on. Everything is freed after ten changes of place, with a test. No step of `steps` over 50 ms at six times slower. Screenshots at both sizes, and of the tallest hill at 320x568.

### F1 The first animals and the signs
**Needs.** A0. **Files.** `src/render/figures/` except the animals of F2 to F4, `tools/gallery.html`.
**Read.** design.md sections 7 and 10, architecture.md sections 2 and 5, `Animals`, `Pose` and `Marks` in the contract, [research/animals.md](research/animals.md), `reference/prototype/{animals,gaits}.js`.
**Build.** **First 18 animals within budget with a test, then the poses.** One drawing for the whole crew of a level, whatever families are in it: bones for body, head, legs, tail and ears, three levels of detail. An animal is a file of its own that gives its shapes and how its parts move in each `how`. Rabbit, mole and hedgehog: standing, going (the legs follow from `far`), gathering, leaping, peeking round a corner, turning, cheering, and the hedgehog as a ball. What they do by themselves. Check what [research/animals.md](research/animals.md) found with a source before you use it, and write it in the report. The arrows, the ring, the hand that taps or rests, the signs of help.
**Done when.** A test counts calls and triangles for 18 animals and stays in budget in all three qualities, for a mixed crew and for 18 of each kind. Placing all of them takes under 1 ms on the build machine, with no new geometry. **While somebody goes, a foot that stands does not slide by more than 0.02, with a test,** and legs, head and tail all move. Every drawn vertex stays within 0.03 of the balls of `render/travel/body.js`, for every `how` and every `k`, with a test; the balls themselves within 0.46. In the gallery at the size of a 320 px wide phone the three can be told apart in grey, in every `how`. A pose goes into any other without a jump. In calm motion only a breath is left. Rows of pictures of each movement, looked at.

### PW Pip walks
**Needs.** A0. **Files.** `src/render/pip/walk.js` and what it needs beside it, `gaits/pip.js` and Pip's balls in `src/render/travel/`.
**Read.** design.md sections 7 and 8, architecture.md section 2, `PipFigure` and `Pose` in the contract, the reports about Pip's movement in Penguins (`docs/progress/`).
**Build.** Pip is the one a child looks at most, and in this game he goes everywhere. In the sketch he only hopped like a chess piece. He walks on two legs with bending knees, arms and tail going along, ducks at the mouth of a tunnel, squeezes up in his place and looks at the child from there, gathers, leaps with wide arms, lands, bounces on the mushroom, climbs a ladder, peeks round the corner, lies down in a bed, yawns and pulls up the blanket. His moods go on in a tunnel. The files that all Pip games share stay as they are; what is new stands beside them.
**Done when.** As for F1: no foot that slides, no jump between poses or between a pose and a mood, within his balls (0.43) for every `how` and with every mood he can have in a tunnel, in budget, calm. Rows of pictures of each movement, looked at, at the size he has in the game. The report says what other Pip games could take over.

### MV Moving without touching
**Goal.** Nobody ever passes through anybody or into a floor. The owner asked for it, and it is measured from the first day.
**Needs.** A0, C1's first push. **Files.** `src/shared/layout.js`, `src/render/travel/`, `tools/clip.mjs`, `tools/clip/`, `tests/render/travel/`.
**Read.** design.md section 7, architecture.md section 2 ("Nobody passes through anybody"), [research/animals.md](research/animals.md), `reference/prototype/`: the numbers in its README, `clip.mjs`, and `route`, `climb`, `down` and `go` in `place.js`; `src/render/swim/` and `tools/clip/` in Penguins for the method.
**Build.** All of it numbers, without Three.js, so that it runs without a screen.
1. `layout.js` for tunnels of every size and shape. Who jumps down from a narrow tunnel must not land on the ledge of the wide one below it.
2. A push from going in until the next one stands outside: across the grass, up by the mushroom, in, everybody up one place, out, down in the way of that animal, to the free place. The pace of design.md section 7. The gaits of rabbit, mole and hedgehog: how far a leg reaches, how high a leap goes.
3. A step back, brisker; Again; a finger that leans; a finger that ends everything at any moment. Calm motion.
4. **The gap test** of architecture.md, with the mushrooms, the ledges and pushes away from the plan. Balls from the drawn shapes of F1 when those are there, and until then from the sketch. Give it a list of what was closest, with the level, the moment and the two, because others will have to use it. Its job in the workflow.

**Done when.** Everything of the table in architecture.md holds for the reference levels without shaft, bend or second one outside, and for fifty drafts of every size, in all the ways it names. The test finds a mistake that was put in on purpose: a leap 0.1 too short, a neighbour that starts 0.2 s too early, a foot 0.05 in a floor. The run for one level takes under two seconds. The report says how a push feels in seconds, part by part, for each animal: four to five in all, a step back in about half.

### U1 Play screen
**Needs.** A0. Uses the stub board. **Files.** `src/ui/play/` except `coach*.js` and `ideas/`.
**Read.** design.md sections 5, 8 and 9, architecture.md section 5 ("Fingers", "Hill on the screen"), [onboarding.md](onboarding.md) sections 2 and 3.
**Build.** From the play screen of Penguins. A small Again, Step back and the help button with Pip's face in the bottom row, always at the same place. Home, the level, the bubble with read-aloud, the solved card with one large Next and a small second level, the tired card. The offer of another level after a long search. A button appears when it is first of use; a level that was solved before shows them all.
**Done when.** Tests for every state and button. Screenshots at 375x667, 320x568, 667x375 and 1024x768 in Dutch, with German-length text and in Arabic direction, without cut-off text or words broken in the middle, and with the hill at least at the size of architecture.md section 5, for a hill of two and one of five tunnels. In WebKit too when it is there. Left-handed too.

### H1 Start screen, map and stage
**Needs.** A0. **Files.** `src/ui/home/` and `src/render/stage/`, except Pip's hill.
**Read.** design.md sections 8 and 9, the lines on start screen and stage in lessons.md.
**Build.** From Penguins: start, and the map as one winding path past the hills that shows only parts that are live. One canvas for Pip before a small hill, with up to three guests, where now and then an animal goes in at one side and comes out at the other, one at a time. The name as text until BR draws it. The button for Pip's hill appears with the first guest or treasure; until R1 it is not there.
**Done when.** A child who cannot read gets from the start to the next level with one tap. A skipped level can be found again on the map. The device's back button works. Nothing, half and everything solved each have a test. Nothing on the map shows what is missing. Pip is there first, then the others, one mesh a frame, and `onSettled` fires. Screenshots at four sizes.

### S1 Save, settings and grown-ups corner
**Needs.** A0. A small one: nearly all of it comes with the copy. **Files.** `src/platform/`, `src/app/{state,merge-saves,preferences,play-time}.js`, `src/ui/settings/`, `src/ui/prompts/`, `tests/e2e/update.e2e.mjs`.
**Read.** architecture.md section 2 ("The save") and section 7.
**Build.** From Penguins, texts included, with the fields of this save. Texts that speak of penguins, ice or the island become texts of this game, in all languages they have.
**Done when.** Damaged, half-written and missing saves load without losing the backup. `storageWorks()` tells the truth with and without a save. Two tabs keep both their progress. A save of the five other Pip games is never read, changed or removed, with a test. No request leaves the app before consent, and without an address the switch for crash reports is hidden. A browser test plays through a real update. Every setting works at once and survives a reload.

## 4. The first ten levels (waves 3 and 4)

### B1 Board and fingers
**Needs.** C1, G1, F1, PW, MV. **Files.** `src/render/scene/` except `teach.js` and `ideas/` (B1 makes both as empty seams), `src/input/`.
**Read.** design.md sections 2, 3, 5, 7 and 10, architecture.md sections 2, 3 and 5, `reference/prototype/{game,place}.js` for the feel and the numbers.
**Build.**
1. **First push: a board that loads, leans under a finger and plays a Turn,** with the seams `teach.js` and `ideas/`, so that ON can start. Say so in the commit message.
2. The parts of the table in architecture.md. Every place and time comes from `render/travel/`: the board only draws it.
3. **Holding:** a finger that lands on a half makes everybody lean in the same frame, the one who would come out looks round the corner, the lamps of a home that would be right glow. Sliding to another half changes it, sliding away ends it. Letting go pushes.
4. **A finger is answered in the same frame,** also while something moves: `finish`, then the touch. A second finger ignored, a cancelled touch. The keyboard: arrows walk along the ways in and lean, Enter pushes, Escape a step back, with a visible marker.
5. Pip outside and in the hill, through `PipFigure` only. He looks at who is outside, at who comes out, and at the child when he speaks.
6. Help in three steps, the shake of what cannot be done, arriving, a step back, lamps, a family that celebrates, everybody at the end, each in their own way and never two families in one beat.
7. `prepare`, `ahead` and `rehearse` in steps of at most 50 ms, with `Engine.warm`. `lively` and `stir`.
8. Write the form of an idea on the board (`BoardIdea`) in architecture.md section 3.

**Done when.** A test plays the plans of all reference levels through the board without a screen and compares where everybody is with the state after every push. The same with a finger that lands at a random moment, and with ten random ways. **The gap test also runs on what this board draws, vertices and all, for levels 1 to 10,** and its limits hold. A broken animation still ends in the right state. In calm motion nothing sways. At six times slower, no step over 50 ms in a touch, a push or `ahead`. Within budget in all three qualities with 18 animals in four tunnels, measured and written in the report. The size of the hill on the four screens of architecture.md section 5. Screenshots of a hold, of somebody going in, coming out and landing, and of a home that is right.

### ON First levels and the coach
**Goal.** A child understands without reading that pushing in at one side brings somebody out at the other, and that every family wants a tunnel of its own.
**Needs.** C1, T1, U1, and B1's first push. One package, never split over two threads at the same time.
**Files.** `src/levels/part-01.js`, `src/ui/play/coach*.js`, `src/ui/play/ideas/index.js`, `src/render/scene/teach.js`.
**Read.** [onboarding.md](onboarding.md), all of it. It leads where it differs from design.md or level-plan.md.
**Build.** Levels 1 to 10 from `reference/rules/levels.mjs`. The hand of level 1, and the finger that rests in level 3. The coach of section 4, starting from that of Penguins. Pip's lines of section 2. The form in which a later idea adds its words.
**Done when.** `npm run levels check` passes for part 1. Every line of onboarding.md section 6 has a test, and every row of section 4. A child that succeeds hears less, a child that wanders gets the next step, and step 3 never comes unasked. With sound off and nothing read, levels 1 to 4 can still be understood from the picture; the report shows the pictures and says why.

### D1 First playable version
**Goal.** Levels 1 to 10 from start to finish, online, on a real device.
**Needs.** A2, B1, H1, ON, S1. **Files.** `src/main.js`, `src/app/`, `src/levels/index.js`, `index.html`, `package.json`, `tests/e2e/`, `docs/playtest.md`.
**Build.** Take out the last stubs. Read all reports in `docs/progress/` and handle the wishes in them. Prepare and rehearse the first level behind the start screen after `onSettled`, and the one next level while the card is up. A browser test that solves all ten levels by tapping and one by holding and sliding on, wanders and steps back, starts again, leaves through Home, reloads and goes on. The same ten with the keyboard. `docs/playtest.md`: one page for an adult in Dutch and English, from section 7 of [onboarding.md](onboarding.md).
**Done when.** The browser test passes upright and on its side. The page is live, and works in flight mode after one visit. Tapping as fast as a program can never gives a wrong picture or a lost tap. **The first level that is opened takes no longer than the second,** measured with sound on. A step that throws in the board or the sound never ends a level. Calls and triangles are measured for level 10. **The report says in its first line that the child test can start.**

### Child test (people, not a thread)
An adult plays on a real phone or tablet and then lets a child play, following `docs/playtest.md`. Building goes on meanwhile. What it shows becomes a package of its own, **CT**, which may touch `part-01.js`, the coach and `teach.js` once ON is done.

## 5. The rest of the journey

### MW The other ways
**Needs.** MV. Can run beside B1. **Files.** As MV, handed over.
**Build.** One shaft and two, up and down, in every shape of hill, with tunnels that have no place in that column; the gate at the foot and the way from the top. The bend, left and right, over two rows, with its front solid. Two outside: who walks goes round the other one. The queue: who comes out walks to the end of the line, and everybody moves up. Pip's bed, and nests in the middle. The gap test for all of it.
**Done when.** As for MV, for all levels of the reference and for all 392 drafts, `npm run clip` in under ten minutes on four processors.

### F2, F3, F4 More animals
**Need.** F1, MV. May run side by side. **Files.** `src/render/figures/<animal>.js`, `src/render/travel/gaits/<animal>.js`, their balls in `body.js`.

| Package | Animals | Needed at level |
| --- | --- | --- |
| F2 | Toad, mouse, badger | 41, 61, 81 |
| F3 | Squirrel, otter, shelduck | 91, 86, 106 |
| F4 | The little rabbit, mole and hedgehog, the bat | 111, 146 |

**Read.** As for F1, and its report.
**Build.** **First look up, with a source, how the real one goes, turns and comes down,** and add it to [research/animals.md](research/animals.md). Is design.md section 7 wrong, then correct it there. Then make it: every `how`, what it does by itself, how it comes out of the tunnel and lands, how it celebrates. A little one is not a small copy: a larger head, shorter legs, quicker and a bit clumsy. The bat hangs head down in its place and is as tall as the others allow. The badger never comes out, but he is pushed against the edge and shakes his head.
**Done when.** As for F1, for each animal. The gap test holds with each of them in every place among all the others. Side by side in grey at the size of a small phone all ten can be told apart, the toad from the mole and the otter from the badger above all.

### I1 to I6 The ideas and goals
**Need.** I1: B1, ON, T1, MW. The others: I1, for the form, and the animals named. They may run side by side.

| Package | Ideas | First level | Needs also |
| --- | --- | --- | --- |
| I1 | `signs`, `uneven`, `shaft` | 11, 21, 31 and 101 | |
| I2 | `mixed`, `photos` | 46, 71 | F2 for the toad |
| I3 | `ends`, `mouse`, `badger` | 51, 61, 81 | F2 |
| I4 | `two`, `queue` | 91, 161 | F3 |
| I5 | `nests`, `bed` | 111, 141 | F4, PW |
| I6 | `bend`, `rooms` | 131, 151 | |

**Files.** The files with the idea's name in the folders of architecture.md section 3, and one line in each `index.js`. For I1 also the board above the hill that shows a goal, as an empty seam in `src/render/scene/things.js`.
**Read.** design.md sections 4 and 7, architecture.md section 3, [onboarding.md](onboarding.md) section 5, [the picture of the ideas](pictures/ideas.jpg), the idea's lines in `reference/prototype/hill.js`.
**Build.** The look, the sound, Pip's words and help, for one idea after the other. The rule is in `core/` already: if it is wrong, say so to the owner of `src/core/` through your report, and correct it only with a test beside the reference.
- `signs`: a face, never a word, and never in front of a foot.
- `shaft`: ladder, hole and gate; a finger above the hill or at the gate finds it. With two shafts it is plain which is which.
- `mixed`: **the goal turned round has to be seen before the first push.** The board above the hill shows a row of different faces, pillows lie in the tunnels, and two of the same family in one tunnel look at each other and shrug when Pip explains it.
- `photos`: faces in order, and a small light at each place that is right.
- `two`, `queue`: who may go in is plain without words. In a queue the others really stand in line.
- `nests`: the little one waves when it is in the nest.
- `bed`: Pip yawns when he is near his bed and sleeps when he is in it. Who stays outside keeps watch.
- `bend`: nobody is seen in the turn, but you hear them and the earth bulges a little where they are.
- `rooms`: colour and pattern of the wall differ, and the lamps light the room and not the tunnel.

**Done when.** The board plays the example of the idea and ten drafts with it, upright and on its side, and with every idea that goes with it. The gap test holds with it, with everything it puts on the hill. The idea reads in grey and without words, shown in a picture. **For a goal: somebody who only sees the first picture can say what has to come true;** the report argues it. `check` and `around` know it. The fullest draft with it is within budget. A search for the idea's name finds it only in its own files, the lists, the contract, `core/`, `shared/hill.js`, `render/travel/`, `campaign.js` and levels.

### L1 to L7 The levels
**Need.** T1, ON, and their ideas. An animal that is late is no reason to wait: another family stands in, and the letter changes later without changing the puzzle.

| Package | Place | Parts | Levels | Needs |
| --- | --- | --- | --- | --- |
| L1 | Flower meadow | 2 | 11-20 | I1 |
| L2 | Vegetable garden | 3-5 | 21-50 | I1, I2 |
| L3 | Tree roots | 6-8 | 51-80 | I2, I3 |
| L4 | Stream | 9-11 | 81-110 | I3, I4 |
| L5 | Autumn wood | 12-14 | 111-140 | I2 to I6 |
| L6 | Evening | 15-17 | 141-170 | I2 to I6 |
| L7 | Party on the hill | 18-20 | 171-200 | I2 to I6, L6 |

**Files.** `src/levels/part-NN.js` of its parts. Not `index.js`.
**Read.** [level-plan.md](level-plan.md), all of it, [onboarding.md](onboarding.md) section 5 for the first level of a part with something new, [research/level-variety.md](research/level-variety.md).
**Build.** **Draw first, search second.** For each level: a shape of hill, a small story ("the moles have been put to bed among the toads", "only the lowest tunnel is still quiet") and one sentence that says what is special to think about. Then `levels around` for who is where. The drafts show what a place can ask. Compare with the levels that other packages have pushed, before and after.
**Done when.** `npm run levels check` passes for all parts together, after a rebase, `levels compare` finds nothing too alike, and `npm run clip` holds for its own. Every hill has been looked at, on the sheet and played once in the game. The ten start pictures of a part lie side by side in the report's conversation, and nobody would call two of them the same. The report has a table with number, sentence, shape, families, ideas, goal, kind of moment, pushes, simulated player and dots.

### G2, G3, G4 The other six places
**Need.** G1. **Files.** G2: `patch.js`, `roots.js`. G3: `stream.js`, `autumn.js`. G4: `evening.js`, `feast.js`, all in `src/render/places/`. May run side by side.
**Build.** As in design.md section 6, with the kit and its dressing. Each place must feel different at first sight, by its light and by what grows on the hill. What answers a tap: at least two things a place, looked up when it is an animal, small, quiet, never needed. In the evening the light comes out of the holes, so that the animals are lit from their own home.
**Done when.** As for G1, per place, plus one picture of all places side by side, in colour and in grey. All animals read in each of them in grey, also in the dark ones. No leaf, mist or light in front of a tunnel.

### K1, K2, K3 Guests of Pip's hill
**Need.** F1. **Files.** `src/render/guests/<name>.js`; K1 also `index.js`, `rig` and `tools/guests.html`. K1: the guests of parts 1 to 6. K2: 7 to 13. K3: 14 to 20. May run side by side once K1 has pushed the form and its first guest.
**Read.** design.md section 8, `Guest` in the contract, architecture.md section 2 ("A guest"), `src/render/guests/` in Penguins.
**Build.** **First look up, with a source, how the real one looks, stands and moves, what its burrow is like, and one thing that this species does,** and write that in the report in two or three sentences. Is the list in design.md wrong, then correct it there. Then make it: living its day at the mouth of its burrow, what it does at a tap, arriving and taking its burrow. Colours alone are not enough: size, posture and gait differ too.
**Done when.** Nothing jumps between two pictures, with a test over the whole time, and nothing goes through itself, the ground or the wall of its burrow. Within budget in all three qualities, and for the whole hill together. In calm motion it is simply there and breathes. Side by side in grey a child could tell them apart. The report shows four moments of each.

### R1 Pip's hill and treasures
**Needs.** D1, K1. **Files.** `src/app/` for this part, `src/ui/home/hill*.js`, `src/ui/play/part-end.js`, `src/render/stage/home-hill*.js`.
**Read.** design.md section 8, `core/feats.js`.
**Build.** The hill with grass, a bank with water at its foot, and a burrow for each of twenty guests that only exists once its guest has come, and a place for eight treasures; nobody in front of anybody. The end of a part, in which its guest moves in. The treasures, on the card and on the hill. At most one after a level.
**Done when.** An ordinary level gives nothing, with a test. Each clever moment can be earned in a test and is given once, never on a level that was solved before. No count, outline or empty hole anywhere: a hill with three guests looks finished. The full hill is within budget. Two tabs keep both their treasures. A guest whose package is not done yet does not hold anything up.

### V1, V2, V3 Going live
**Needs.** See the table in section 1. V1: parts 2 to 5 (meadow, garden). V2: 6 to 11 (roots, stream). V3: 12 to 20. One after the other. **Files.** `src/levels/index.js`, `src/app/`, `tests/e2e/`.
**Build.** Put the parts in `index.js`, load places, animals, ideas and guests when they are needed, and keep the first download small. Look at every *show* level in the game.
**Done when.** All levels of these parts are solved in a browser by tapping, by a run started by hand, and `npm run clip` holds for all of them. A save from the version before goes on at the right level. The first download stays under 1.5 MB. No step longer than 50 ms at a change of level or place, at four times slower. Screenshots of one level per part at both sizes.

### BR Name, icon and first picture
**Needs.** D1. **Files.** `tools/brand/`, `public/icons/`, `public/splash/`, the name on the start screen and the loading screen.
**Build.** The name as a drawing with a hole and somebody looking out of it, in the style of the other games. Icon: Pip's face from the front, looking out of a round hole, on one flat colour that no other Pip game uses. These are taken: `#173f45`, `#8fd0c2`, `#353c82`, `#1d6f91`, `#c6e9fb`. **Show the owner two or three icons and wait for the choice.**
**Done when.** The icon is clear at 48 px and in a round cut, and cannot be mistaken for that of another Pip game. Launch pictures for iOS. All pictures come out of one command.

### OH A hill of one's own
**Needs.** V3, R1. The owner chose this as the last thing to be built, after the 200 levels. **Files.** `src/core/own-hill.js`, `src/app/make*.js`, `src/ui/make/`, `src/render/scene/doors.js`; of `src/app/`, `src/ui/{home,play}/` and `src/render/travel/` only what an own hill needs.
**Read.** design.md section 9 ("A hill of one's own"), `docs/progress/F6b.md` in Pip's Wind-Ups and its `src/ui/make/` and `src/app/make.js`, for the tray, the six places and the lessons. [`tools/own.mjs`](reference/level-variety/README.md) for the shaking.
**Build.**
1. `core/own-hill.js`: a made hill becomes a `Level`, and `shake(hill, times, seed)` makes pushes from the solved position until it is as far away as asked, with Pip outside. In pieces of 4 ms, because one in a thousand takes longer than 0.1 s. When nothing fits, the nearest that was found.
2. The screens: My hills with six places, the maker on the real board, and the ordinary play screen with its own title and card. All of it by touch and by keyboard, with a button over each tunnel for a screen reader.
3. A family that moves in walks in, one after the other, by the movement that exists. The doors are one mesh, and nobody moves behind them: when they open, everybody stands where they belong.
4. The save field, with its lines in `sanitize()`, `merge-saves.js` and `resetProgress()`, and in the question before starting again.

**Done when.** 3,000 hills made at random: each with two families can be shaken, is not solved, has Pip outside and can be solved. **The gap test runs over 200 of them,** with every family and every extra, moving in included. An own hill leaves `solved`, `feats`, `help` and Pip's place in the journey as they were, with a test. Made, shaken, played, changed, kept over a reload and emptied in a browser test. The fullest hill (four tunnels of four) is within budget. Everything fits at 320x568 and 667x375 in German and Arabic.

### TR Sixteen languages
**Needs.** OH, K2, K3, so that texts no longer move. **Files.** All `messages*.js` and the texts in `ui/play/ideas/`.
**Read.** `docs/research/languages.md` in Pip's Pocket Forts, sections 5 to 7, and the report TR of Penguins or Starfish.
**Build.** The languages that are missing for every text, from the situation and not word for word, with a short word list (hill, tunnel, push, family, at home, sleepover, photo, shaft, Pip, and the names of all animals and guests, which have a common name in most languages: look those up). French and German keep a child's tone.
**Done when.** From now on a test refuses a missing or extra key in any language. Screenshots of play, solved and settings in German, Arabic, Hindi, Korean and Japanese at 320x568 and 375x667 without cut-off text or broken words. The report says which languages no native speaker has read.

### Z1 Release check
**Needs.** Everything above, and CT if the child test has been done.
**Build.** Read all reports and handle what is open. All 200 levels in a browser, offline, keyboard only, calm motion, 16 languages, colour-blind view, save and restore, an update over an open level, the gap test for everything. Play the first two parts as a child would and take out what jars. Lay a picture of every tenth level side by side: does the journey change? Remove leftover stubs, and from `docs/reference/` what nothing needs any more. README with pictures.
**Done when.** The report lists what was checked, on what, and what is still unproven.

### X1 Privacy page and `main` (later, with the owner)
The page is built like that of Wind-Ups, from what the build really does. It needs to say who is responsible for the site, and only the owner can give and approve that. Nothing about it is written anywhere before then. After that, and when the owner says that the game is finished, everything goes to `main`. In the same step the workflow and `CLAUDE.md` change to `main` and pull requests, and the `github-pages` environment must allow `main`.

## 6. What only the owner can do

| When | What |
| --- | --- |
| Done on 2026-12-23 | GitHub Pages is on and `develop` may publish to it. The game plan with 200 levels and the music have been approved |
| After A2 | Listen to the effects on `tools/sounds.html` |
| After D1 | Play levels 1 to 10 on a real phone or tablet, then the child test |
| During BR | Choose the icon |
| After Z1 | X1: the privacy page, and only then, if wanted, an address for crash reports as repository variable `VITE_SENTRY_DSN`. Then when `main` takes over |

## 7. If something slips

- The child test needs only A0, C1, A2, G1, F1, PW, MV, T1, U1, H1, S1, B1, ON and D1.
- OH may be left out without anything else changing. Then TR follows R1 and V3.
- BR, R1, the guests and the languages can come later without holding up a level.
- **If the gap test does not get green in MV or MW,** the way gets longer, the pace slower or the animal smaller, not the test weaker. A push that walks a longer way is fine; one that goes through somebody is not.
- If an animal is late, another family stands in. If a guest is late, the end of its part is shown with Pip alone, and the guest is there at the next visit.
- If an idea is late, the parts before it still go live. If an idea or a goal fails with children, its levels become ordinary ones: level-plan.md section 2.
- If the child test changes how pushing is taught, only CT follows. If it changes a rule, C1's files, T1's check and all levels are affected, so say so at once in this file.
