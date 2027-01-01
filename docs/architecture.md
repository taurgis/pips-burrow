# Architecture

A Vite app without a backend: Three.js (WebGL2), plain ES modules, installable and offline through `vite-plugin-pwa`. Hosted on GitHub Pages at `/pips-burrow/`, built from the `main` branch. It starts as a copy of [Pip's Penguins](https://github.com/taurgis/pips-penguins) (section 6).

## 1. How the parts fit

```mermaid
flowchart LR
  Finger["input/"] --> Game["app/game.js"]
  Levels["levels/ (data)"] --> Session["core/session"]
  Game -- Push --> Session
  Session -- Turn --> Game
  Game --> Board["render/scene (plays the Turn)"]
  Travel["render/travel (numbers)"] --> Board
  Game --> Play["ui/play (buttons, coach, card)"]
  Game --> Audio["audio/"]
  Game --> State["app/state (the save)"]
```

A push goes into `core/`, and out comes a **Turn**: everything that this push does, as data. Who goes in, who moves up, who comes out, which homes are right now and which are not any more. The board plays that Turn; the help, the coach, the clever moments and the level tools read it. The picture never decides a rule, and the rules never wait for an animation.

Because the rules are ahead of the picture, a finger is never lost. While something moves it waits, `board.hurry()` lets the rest go by within half a second, and then it acts (`app/answer.js`). With calm motion, and when a level is left, `board.finish()` puts everybody where the state already says they are.

**How everybody moves is worked out as numbers first** (`render/travel/`), and only then drawn. So the test that nobody passes through anybody runs without a screen, over every level and every way of playing.

## 2. Contracts

[`src/contracts.js`](../src/contracts.js) holds the types and what each call means (those of the screens are in [`src/contracts/screens.js`](../src/contracts/screens.js) and named again in `contracts.js`). It was there before any code, and the levels in `reference/rules/levels.mjs` already have its form. `npm run typecheck` checks it and every file in `src/` that names it. Changing it is a small commit of its own by the package that owns it at that moment ([plan.md](plan.md), "Shared files"), and the message names the packages it affects.

| Module | Interface |
| --- | --- |
| `shared/hill.js` | `readLevel(level)` → `Hill`: spots, ways, homes, bed; `crewOf(level)` → `Figure[]`; `familyOf`. Pure facts, so that the rules and the picture read a level the same way |
| `shared/layout.js` | `layoutOf(hill)` → `Layout`: where every spot, ledge, mushroom and floor is |
| `shared/campaign.js` | `LEVELS_PER_PART` (10), `PARTS` (place of each part), `partOf(id)`, `placeOf(id)`, `levelAt(part, n)`, `isOpen(id, solved)`, `nextLevel(solved, count)`, `otherLevel(solved, count)`, `completedPart(solved, id)`, `finishedParts(solved)`. The rules are pips-engine's (`shared/journey.js`, `partByPart`) |
| `shared/guests.js` | `GUESTS`: name, and the part that brings it to Pip's hill |
| `shared/{play-time,settings}.js` | The files of pips-engine at the paths they had: the sums of the play limits, the choices of the settings |
| `core/push.js` | `pushed(hill, state, push)` → the next `State` or null; `whyNot`; `pushes(hill, state)`; `keyOf(hill, state)` |
| `core/homes.js` | `isRight(hill, state, home)`: every goal of design.md section 4; `rightHomes`, `isWon` |
| `core/rules.js` | `start(hill)` → `State`, `peek`, `act(hill, state, push)` → `Turn` (the push has to be possible), and the names above again |
| `core/lamps.js` | What the child is shown: `litHomes(hill, state)`, `lampChanges(hill, before, after)`, `peekLamps`. A home that is right lights only when its animals can stay there (design.md section 3). The session and the board ask here; the rules and the level tools ask `core/homes.js` |
| `core/solver.js` | `createStudy(hill)` → `{ from(state), run(ms): boolean, plan(): Push[]\|null, far: boolean }`. Searches from both ends, goes on where it stopped, and gives up at a fixed number of positions (`far`) |
| `core/graph.js` | `graph(hill, from?, cap?)` → every position of a small hill, how far each is, how many are lost; null when there are too many. For the level tools and tests |
| `core/session.js` | `createSession(level)` → `Session` |
| `core/help.js` | `nextHelp(hill, state, plan, step)` → `Help` |
| `core/feats.js` | `FEATS`, `createVisit(level, { replay })`, `earn({ part, moments, feats })` → `Earned \| null` |
| `levels/index.js` | `LEVELS`, in order and without a gap |
| `render/engine/Engine.js` | `createEngine(canvas, { quality })` → `Engine`. The engine itself is pips-engine's (`look/Engine.js`); this file gives it the colours, the sun, the ink lines and the qualities of this game, and asks for `fresh` colours and lines |
| pips-engine `look/watch-shaders.js` | A chip that refuses a shader: `paintfailed` on the canvas, and `app/recovery.js` (pips-engine's, with Pip above the words) asks for a grown-up (`draw.failed`), with the fault and the chip in small letters. No shader builds an array with a constructor, which Mali chips refuse (`tests/render/shader-rules.test.js`) |
| `render/travel/index.js` | `planPush(layout, turn, { crew, t0, calm, from, brisk })` → `TravelPlan`; `planBack`: a step back as a push from the other side; `leanOf(layout, push, k, { crew, state })` → the poses under a finger; `restOf(layout, state, { crew })` → where everybody stands. `pushSteps` and `backSteps` are the same in small steps. `body.js`: the balls of each animal in each `how`. No Three.js |
| `render/figures/index.js` | `createAnimals(crew, { preset })` → `Animals`, `createMarks` (arrows, ring, the hand, the signs of help). No board logic |
| pips-engine `creatures/` | What an animal is made of and how it moves on four legs, and the drawing of all of them in one mesh (`animals.js`). The hedgehog is the one of the Pip games, from `creatures/animals/`: drawing, poses, gait and balls. The other animals and the little ones are this game's own, in `render/figures/`. `motion.js`, `quad.js`, `quad-pose.js`, `parts.js`, `balls.js` there and `travel/gaits/ladder.js` pass the engine's on, and `drawing.js` tells it who is which kind and how large, and how far its ears and tail may swing on (`travel/room.js`: less under the roof) |
| `render/figures/shaped.js`, `skins/` | The animals as they are stacked from shapes, and their skins of one piece, made from those by `npm run skins` (pips-engine `skin/make.js`; a test says when one is old). `kinds.js` draws them of one piece; the badger, and everybody on Battery saver, keeps the stack. The hedgehog's skin comes with the engine |
| `render/places/index.js` | `placeFor(name)` → `Place`. A place is a recipe for `kit.js`, its light included; the steps of making it, giving it back, setting its light and gluing shapes come from pips-engine `world/`. `wall.js` gives each of its tints the back of its tunnels. `mist.js`: what the surroundings of a level go towards so that the hill stands out, set with the floor and the line by `scene/scenery.js` (`engine.setPlace`). Only what is behind and round the hill takes it (`sceneryMaterial`, `withMist`), never a figure. In "Extra clear" (`Board.setExtraClear`) the engine makes it stronger and the lines thicker, and `scene/party.js` lets no leaves burst. At the party a bunch of balloons (pips-engine `world/life/`) is tied to each pole (not on Battery saver); they hang still in calm motion and "Extra clear" takes them away (`setExtraClear` of a front) |
| `render/guests/index.js` | `createGuest(name, { preset })` → `Guest`, `guestSteps(name, preset)` |
| `render/pip/Pip.js` | `createPip({ preset })` → `PipFigure`, `pipSteps(preset)`. Pip is the fox of all Pip games, from `pips-engine/fox/`; on his way through the hill he takes the sheets of `fox/travel.js` and `fox/travel-moves.js`. This file is what this game adds: it gives them to him, and lets him point sitting, because what he points at lies behind him. It asks for a steady Pip (`steady: true`): he moves in steps of 1/120 s, so he moves the same at any picture rate. `balls.js` is the string of balls of him for the gap test |
| `render/scene/BoardScene.js` | `createBoard(engine)` → `Board` |
| `render/stage/StageView.js` | `createStage(canvas)` → `StageView`. On the start screen its canvas is the whole screen, behind the buttons. While a level is up its canvas gives the picture buffers back (`rest`). Who passes there is a push of a small level of its own (`LEVEL` in `render/stage/layout.js`), played by `core/` and moved by `render/travel/` |
| `render/stage/dressing.js` | What the start screen adds to a place: tufts of grass in the colour of the ground they stand on, none on the worn path or in the water, and a few specks of dust in the light (pips-engine `look/motes.js`), still in calm motion. About a third less grass on Balanced, none on Battery saver or an old tablet. The soft shades under Pip and the guests are pips-engine's contact shade, everywhere |
| `render/stage/home-hill.js` | Pip's own hill, or one guest moving in, shown with `StageView.showHill`. Beside it: `-layout` (who stands where, plain numbers), `-rooms` (the box of everybody, measured), `-land`, `-treasures`, `-arrival`, `-company` and `-camera` |
| `ui/home/hill.js`, `ui/play/part-end.js` | The screen of Pip's hill; the cards of a finished part and of a treasure |
| `ui/home/map.js` | `createMap` → the map. The way with its stops, the levels of a part, the way back and what is reached are those of all Pip games, from `pips-engine/ui/walk/` (`map.js`, `map.css`, `progress.js`); this file and `map.css` beside it give them this game's parts, drawings, words and colours |
| `ui/home/places/` | The pictures of the map: each place without its sky, Pip, and `places.css`. Made by `npm run map -- <this checkout>` in pips-engine from `tools/map-scenes.js`; `walk.css` of pips-engine lays them on the walk. Make them again when a place or Pip changes. Loaded with the map, 242 KB, kept offline |
| `input/HoldInput.js` | `createHoldInput(canvas, handlers)` → `HoldInput` |
| `ui/play/index.js`, `ui/home/index.js`, `ui/settings/index.js` | `createPlayUi`, `createHome`, `createSettings` |
| pips-engine `ui/play/`, `input/` | What the screen of a level and the keys have in all Pip games: the card after a level and the two lasting rewards, what a card says about resting, the offer of sound, the wait before a button answers, the watch for a finger, the words that are the same, and the ring of the keys (`ring.js`, `ring.css`, `still.js`). `ui/play/{card,part-end}.js` hand it this game's pictures, words and classes; `card.css` there keeps what differs |
| `ui/home/start.js` | What is this game's on the start screen. The one canvas, the parts of the screen, the screens and the way back and the words that are the same are pips-engine's (`ui/home/`) |
| `ui/play/coach.js` | `createCoach(callbacks)`: what Pip says and when he points |
| pips-engine `ui/play/words.css` | No word is to be cut in two on the card, in the bubble or about a break. Japanese breaks at its spaces; a short Chinese line at a mark or at an unseen space (`\u200b`) in the message |
| `audio/index.js`, `pips-engine/audio/read-aloud.js` | `createAudio()` → `Audio`, `createReader(...)` → `Reader`. The music engine, the mixer, the effects player, Pip's voice and reading aloud are `audio/` of [pips-engine](https://github.com/taurgis/pips-engine); `src/audio/` holds this game's themes, tunes and effects |
| `app/board-stops.js`, `ui/play/board-names.js` | The buttons over the hill for a switch, a screen reader and Tab: the part itself is `ui/board-buttons` of [pips-engine](https://github.com/taurgis/pips-engine), pinned by commit in `package.json`. The names are the game's (design.md section 5). A press goes through `HoldInput.tap`, the ring through `HoldInput.look` |
| `app/answer.js`, `app/ending.js`, `app/level-buttons.js` | The finger and what waits for it, the party and then the card, and Step back, Again and Help |
| pips-engine `feel/` | The parts that answer a child: the party's wait, the hurry, the ring and tick of a touch, the passage between levels, the burst and the camera's lean and glide. The picture of the passage, a tunnel through the earth, is in `render/passage.js`, the leaves in `render/scene/party.js` |
| pips-engine `platform/`, `app/` | What all Pip games do alike: the loop, the guard against throwing parts, a lost or refused picture, preferences, making places ahead, play time and its limits, the button sounds, installing, updates, the back button, crash reports and the test hook. `pips-engine/platform/shell.js` is the seam: the web's version, or with the export condition `app` the one for an app, which has no installing, no updates and no crash reports |
| `app/state.js`, `merge-saves.js`, `menus.js` | The save as it is now, two tabs, a level solved and the screens around a level are pips-engine's (`app/state.js`, `levels.js`, `merge.js`, `around.js`, `menus.js`). Here: the moments a level brings, the fields two tabs may both add to, the hills of one’s own and the picture at the end of a part |
| `platform/`, `app/state.js`, `i18n/index.js` | `platform/store.js`: what the save holds and its key; the storage, with the backup copy, export and restore, is pips-engine's (`platform/store.js`, `save-fields.js`). `platform/{pwa,crash-reports}.js` and `app/{crash,recovery,startup-error,button-sound,preferences}.js` hand the engine what is this game's: the service worker, the DSN and the SDK, the name and the drawing above a notice, its own sounding buttons, what the page says the game is. `i18n/` is pips-engine's |
| `i18n/`, `ui/base/`, `ui/prompts/`, `ui/settings/` | Most of it is pips-engine's: the languages, the dialog, the sum, the notice, the turn screen, the guards for taps, the cards, the settings and the grown-ups corner, with their words. A file here passes it on or hands it what is this game's: `own-messages.js`, the emblem of a notice and the look (of the style sheets, what the games share is pips-engine's, which these files import, as `ui/home/home.css` does). A change to a shared screen is made there and reaches this game with a newer commit in `package.json` |

### Who is who
To the rules two rabbits are the same: `keyOf` looks at who is what, so the study stays small. To the picture they are not. `crewOf(level)` numbers everybody at the start, first those in the hill in the order of the spots, then who is outside. `State.spots` and `State.out` hold those numbers. No spot is ever empty and nobody is ever lost.

A `Push` names a way and a side, never an animal. Ways are numbered: tunnels and bends from the top down, then the shafts from the left. A bend is one way, so the row below it has no number of its own.

### Thinking
A hill with four full tunnels has far more positions than can be looked at. So the study searches from the child's position and from all solved hills at the same time, and they meet in the middle. Measured on the 392 drafts with the game's own search, on the build machine: 1 ms on average and 60 ms at most from the start of a level; after forty pushes at random a level took up to 0.14 s, and in about one in seventeen Pip had to say "step back" on the way (the search keeps at most 60,000 positions). The solved hills are made by `core/goals.js`; with more than 20,000 of them the search only walks forward.

- `Session.look(ms)` is called with 4 ms a frame and works on the shortest way from where the child is. The start of the level needs no search: its plan is in the data.
- On the plan, or on a way that was found, the next push needs no search. A push off it starts a new search; Step back returns to what was known there.
- **When nothing short is found within the limit, `help()` is `{ back: true }`.** A step back is always possible and always right.
- There is no "hopeless" in this game, and no code for it. The level check proves it for each level.

### The board
`render/scene/BoardScene.js` only connects. Each of these is a part of its own:

| File | |
| --- | --- |
| `picture.js` | One picture of a state: where everybody is, which lamps are on. No memory of its own |
| `frame.js` | One frame: the state is painted, or the plan that plays is sampled, then what a finger holds is laid over it |
| `moves.js` | A push, a step back, Again. The plan comes from `render/travel/`, worked out a little each frame; the clock does not run past it |
| `lean.js` | What a finger on a way in shows, and what `peek` says about it |
| `targets.js` | Which half of which tunnel, shaft, or who outside is under a finger |
| `fit.js` | The camera with the space of the buttons kept free, and finger to board and back. Where whoever walks on the grass would come below the screen, or the queue's rope under the buttons, the picture moves up; the camera does not turn for it. A tablet steps back for the rope as far as it needs, and a phone too where moving cannot bring it above the buttons. The crest of the mound stays on the screen on tablets and upright phones; on a phone on its side only hills of up to three tunnels step back for it, by at most 15% (`extent.js` says what has to be seen) |
| `cast.js`, `scenery.js`, `things.js` | What a level is made of on the screen; `things.js` for what the ideas add |
| `host.js` | Pip as the guide: his moods outside and from inside a tunnel, looking at who comes out |
| `help.js`, `teach.js` | The three steps of help; the hand that shows a tap or a finger that rests |
| `goal-board.js` | The board above the hill that hangs up the picture of a goal |
| `faces.js` | Small flat faces of the families, the mouse and the badger, for a name sign or a picture |
| `pins.js`, `spot.js`, `badge-face.js` | The faces at the way in and the way out, and the one under a dragging finger; Pip's sign on the grass, whose place is `Layout.spot` and whose board and post are in `Layout.solids` |
| `effects.js`, `prepare.js` | Puffs of earth; work done ahead, and the first level drawn once behind the start screen |
| `party.js` | Leaves that burst from a home made right and from all of them at the end, and the camera's lean and glide |
| `react.js` | A head that shakes or a wave |
| `cheer.js` | A family that is together, and everybody at the end, each in their own way |
| `ideas/` | One file for each idea, section 3 |
| `guard.js` | A part that throws is left out and reported: the guard of pips-engine `world/guard.js`, which here throws it again by default |

The picture is built once a frame, in `update`, from the state. So ending a movement early is only dropping what lies over it.

### Nobody passes through anybody
The demand of the owner, solved in numbers before it is drawn.

**World.** x to the right, y up, z towards the viewer. Columns 1.04 apart, tunnels 1.46. Everybody in a tunnel is at z 0, everybody on the grass at z 1.2, the grass 1.42 under the middle of the lowest wall. A ledge sticks out 0.62 beyond the last place. The mushrooms stand 0.5 beyond the last places of the widest tunnel, just short of its mouths, their caps 0.42 high (`SPRING`); with two outside they stand at least 0.85 beyond where those stand, so a narrow hill with a shaft has them a little further out. `Layout.floors` is the slab of each tunnel, walked on at its top, 0.38 thick, with a hole where a shaft goes through; the place draws it as given. The back wall is at z -0.62, the roof of the top tunnel 1.1 above its floor. `Layout.signs` are the name signs on the fronts of the floors and `Layout.shafts` what each shaft puts up: its ladder, the frame of its gate, flat against the back wall, and the cut edges of the floors. `shared/layout.js` is the only place that has these numbers.

- **In.** Across the grass to a mushroom, up on it, a bounce, a leap to the front and then up on to the ledge, and in.
- **Along.** The one at the far end goes first, the next 0.11 s later. A step or a bound for each piece of ground: `Pose.far` is the ground that was covered, and the feet follow from it, so that a foot that stands stays where it stands.
- **Out.** A leap to the front, then down on the mushroom, a bounce, to the free place on the grass.
- **On a mushroom** there is little room to turn. Who leaps from it to a mouth lands looking into the hill, and who leaps down to it looks out before it jumps (`grass.js`).
- **A shaft** is climbed up or down on the ladder at the back; at its foot there is a gate to the grass, at its top the way to a mushroom. Whoever is in it takes hold first, so that all climb in step. Every hole in a floor or in the roof has a lid (`Layout.hatches`) that slides open while somebody climbs through (`sample(t).hatches`, 0 shut to 1 open), so nobody stands over an open hole. Where somebody stands before the gate, the way goes under the lowest floor first and along behind them.
- **A bend** goes behind a round of earth (`Layout.bends`): walk to the edge, hop down or up a row, walk on.
- **Moving in** (a hill of one's own, `travel/move-in.js`) is the way in of a push: those who are new come one after the other along the front of the grass from beyond a mushroom, hop on it from the front, leap to their mouth and walk to their place, or leap straight into it when somebody who stays sits at each side. Who makes room (`travel/move-out.js`) hops out of the front of its tunnel and hurries off along a strip of grass further out. The board shows the new hill at once and those leaving are drawn apart (`render/scene/leavers.js`, timed by `app/own-walks.js`); only when a tunnel is taken away does the board play the hop first.
- **With two outside** whoever walks takes a bow to the front round the other one. Their places keep clear of a gate and of the mushrooms. **In a queue** the other one moves up as soon as the front one has gone.
- **A step back** is the same push from the other side, played in half the time, and it does not mind a closed end. It starts from rest: a push that still moves is finished first. `from` is only for poses near to where somebody stands, such as a lean.
- **Time.** A push is told in at most 5 seconds; one that would take longer is told a little quicker. Then `index.js` plays the way to the hill (until the goer is at its way in) and the way back (once the one who came out has landed) 1.4 times as fast, so that a push takes about 4.2 seconds. What happens in between keeps its pace, and only the clock changes, no position. A step back and moving in or out of an own hill are played as they are told.
- **A push** is told in `travel/push.js`, with the ways on the grass in `grass.js` and one place on in `legs.js`, built from pieces (`track.js`). Walking goes at one pace with a short start and stop, so that whoever has far to go is not walked into. A turn on the spot is a little hop and nobody turns while standing on a mushroom, so that no paw is dragged round; `tests/render/travel/paws.test.js` follows the feet through pushes.
- **Gaits** (`travel/gaits/<animal>.js`): stride, feet, speed, hop, how long it crouches before a jump and gives after it (`crouch`, `land`), and how the whole body moves in a pose. The figures draw with these numbers and `body.js` moves the balls with them.
- **Legs that are off the floor** are swung from shoulder or hip and keep their length (`swingLeg` in pips-engine `creatures/quad-pose.js`, at most 1.25 times as long as at rest): a leg that is drawn out looks like elastic.

**The gap test** (`tests/render/travel/`, `tools/clip.mjs`). Each animal is a string of balls for each `how`, taken from the drawn shape, and F1's own test keeps every drawn vertex within 0.03 of them. Measured 25 times a second:

| | Has to stay |
| --- | --- |
| Two that can be seen, Pip too, going, leaping, leaning, cheering | above 0 |
| Somebody and a floor, the roof, the back wall, the front of a bend, a post, a mushroom (also pressed down), the grass | not deeper than 0.02, a foot that rolls |

It runs over: the plan of every level; **every push that is possible at the start of a level; ten random ways of eight pushes that leave the plan**; a finger that leans, and a push from there; a step back; calm motion. A finger that ends a movement, a step back in the middle of one and Again all go to rest first (`Board.finish`), so they are pushes from rest. A finger that slides from one lean to another is blended by the board, which measures that itself (B1). The sketch reached 0.010 between animals and 0.020 in a floor, and did not look at mushrooms, at the front of a bend, or at pushes away from the shortest way. This test does.

`npm test` runs it for part 1 and one level of every other part. `npm run clip` runs all levels, the reference, the drafts and made-up hills of every size, in parallel processes, also with every kind of way. It runs in the checks on GitHub, in three shares on a runner each, and nothing is published without it. **Its limits are never loosened.** When it finds something, the way or the shape changes. Hills of one's own are no levels: `npm test` also walks a few of them, shaken and played (`OWN_HILLS=200` for more), and hundreds of walks of those who move in.

Scenery keeps out of the way, with a test for each place: nothing that a place makes comes in front of a tunnel, a ledge, a mushroom or the grass between them.

### The save
Key `pip-burrow.v1`, with `pip-burrow.v1.backup`.

| Field | |
| --- | --- |
| `solved: number[]` | Level numbers. The map, the next level and the guests follow from it and are not stored |
| `feats: string[]` | Clever moments, in the order they were earned |
| `newest: Earned \| null` | What was earned last |
| `help: { [idea]: number }` | How often an idea went well without help, 0 to 9 ([onboarding.md](onboarding.md) section 4) |
| `hills: (OwnHill \| null)[]` | Six places for hills of the child's own (package OH): the solved rows, one extra, the place, and the last mix. Two tabs: for each place the hill that was changed here, and of two changes the later one |
| `halfway: Halfway \| null` | The level that was left half played, as the pushes made in it (-1 is Again) and the position they lead to, with who of two goes in next and what the visit had seen (`app/kept-level.js`). Written at every push and step back, but not at the push that solves it: it is cleared once the solving is stored. Moves that no longer lead there are not used |
| `playLog: { [day]: [seconds, levels] }` | The days before today, the last 28 with play, for "How it is going" in the grown-ups corner. pips-engine files and merges them (`platform/play-log.js`); `app/progress.js` says what the page shows of this game |
| `muted: true`, `soundChosen`, `mix`, `locale`, `localeChosen`, `quality`, `calm`, `extraClear`, `readAloud`, `leftHanded`, `parental`, `playToday`, `crashReports: false`, `crashPromptDismissed` | As in the other games |

- **Who keeps what.** `platform/store.js` says which fields there are, in which order, and checks the half-played level. pips-engine reads and writes: `createStore` for the key, the backup, export and restore, `createFields` for the fields that every Pip game has. The order of the fields is part of the checksum: never sort them.
- **One writer.** Only `app/state.js` calls `saveStore`; a reset and an import are written by the store itself. Nobody changes the save object in place.
- **Two tabs.** What this tab added is laid on top of what the other tab stored (`app/merge-saves.js`).
- **Only its own copy.** The text that is stored or copied names the game, and the name is part of its checksum.
- **Never raise `VERSION` on its own.** Code that is still open in another tab reads another version as no save, and writes over it. A new field needs no new version.
- A new field gets a line in `sanitize()`, in `merge-saves.js` and in `resetProgress()`, with a test each.

### Only what moves is drawn
While something moves or has just changed, the board is drawn on every frame. Otherwise 30 times a second, because somebody always sniffs or looks about, and in calm motion only when something changed (pips-engine `look/pace.js`). Any movement the board cannot see for itself calls `board.stir(seconds)`. Shadows are redrawn with full-rate pictures and otherwise at most ten times a second.

### A guest
Somebody who lives in Pip's hill is a kind in `render/guests/`: a file of its own and one line in `KINDS` in `index.js`. `rig.js` glues its parts into one skinned mesh and its ink line, so a guest costs two calls and casts no shadow. That rig, the movement over time, the walk, the legs and the shapes are those of `pips-engine/creatures/`; what is Burrow's own, such as the way out of a hole, stays here. With its ink line at most 5,600 triangles on High, 3,600 on Balanced and 1,300 on Battery saver. `guestSteps` makes it in small steps. Its pose follows from the time alone. A guest brings its home with it (`burrow.js`: a bank or a mound with a hole that really goes in) and walks on feet that stay where they stand (`gait.js`). `tests/render/guests/` holds every kind to the same rules: the budget, no jump from one picture to the next, also when a tap comes at any moment, nothing into the ground (but its own water) or into its home, no part through another beyond what `through.test.js` names as meant, no foot that slides, still in calm motion. In Pip's hill each guest has a box: the most it covers standing, acting and moving in. On the screen no two boxes overlap, with a test on the meshes.

## 3. An idea

**The rules of all ideas and goals are in `core/` from the first version,** and so are the ways of everybody through a shaft, a bend and past a second one outside in `render/travel/` once MV and MW are done. A level without the field behaves as if they were not there.

**Everything else of one idea is in files with its name, and one line in each `index.js`:**

| Folder | What goes there |
| --- | --- |
| `src/render/scene/ideas/<idea>.js` | What the board shows for it: a `BoardIdea` |
| `src/ui/play/ideas/<idea>.js` | Pip's words and help: a `CoachIdea` |
| `src/audio/ideas/<idea>.js` | Its sounds |
| `tools/levels/ideas/<idea>.js` | How the finder puts it on a hill, how the check plays without it, how a picture draws it |

The names: `signs`, `uneven`, `shaft`, `mixed`, `ends`, `mouse`, `photos`, `badger`, `two`, `nests`, `bend`, `bed`, `rooms`, `queue`. `uneven` has only words. An animal is not an idea: it is a file with its name in `src/render/figures/` (its pose numbers beside it in `<animal>-pose.js`, from which `balls.js` makes its balls, or for the bat `bat-balls.js`) and its moves in `src/render/travel/gaits/<animal>.js`, and that is where the mouse, the badger, the squirrel and the little ones get their shape. The hedgehog is the exception: it is pips-engine's (`creatures/animals/hedgehog*.js`), and a change to it is made there. A little one is made from its grown-up (`figures/little*.js`); `body.js` knows it by `little` or by the name `little rabbit`. A new animal, or a change of its shapes, asks for its skin anew (`npm run skins`), and its balls take in what the skin adds where a leg meets the body.

The forms are those of Penguins, adapted. What stays the same for every idea: `name` and `uses(level)`.

**The idea on the board** (`BoardIdea`). `steps(preset, compile)`: what can be made before a level needs it, in small steps. `props(level, layout, preset)`: things of its own for one level, `{ object, update?(picture, state, dt, calm), refuse?(push), dispose() }`. `turn(turn, story, level)`: its own moments when a push plays; `story` has `backwards`, `end` in seconds, `cue(at, cue)` for what is heard and `at(at, run)` for what is done. `picture` is this frame, to read only: `poses`, `springs`, and `hatches` (how far each lid of `Layout.hatches` is open). `compile(object)` gives a step that makes its shaders ready. `props` gets `acts` too, to make somebody wave or shake their head where they are, or two who look at each other and shrug (`face`); one at a time. The exact types stand in `render/scene/ideas/index.js`. **What a movement leaves behind has to come from the state.** What moves an animal belongs in `render/travel/`, where the gap test sees it. What an idea puts where animals come (a post, a nest, a sign, a bed) gives its blocks to `Layout.solids`.

**The idea in the level tools** (`ToolIdea`, `tools/levels/ideas/kit.js`). `from` is the first level that may have it. `uses(level)`. `without(level)`: the level without it, for the rule that every idea counts. `easy(hill, ways)`: what is enough in an easy place. `touches(hill, turn)`: a push where it is seen. `put(bench, R)`: puts it on a hill that the finder is making. `draw(hill, geo)`: what a picture shows for it.

**Pip's words for an idea** (`CoachIdea`). `name` is the same as a level's `lesson.idea`. `messages` holds its own texts. `say` and `win` for the level that brings it, `held` for what a finger sees (only while the idea is fresh), `turned` for after a push, `refused` for what cannot be done, `help` for the words with a step of help, `waiting` for a child that waits. Each gives `{ key }` from its own messages, or null to leave it to the common words.

**A goal** is an idea that also gives the board above the hill its picture (`goal(level, preset)` in `BoardIdea`), and tells in its own words what is still to be done. The board is there for `mixed`, `photos`, `bed` and `queue`: `layout.board` says where (`shared/layout.js`), `goal-board.js` hangs up the picture, which fits in `PICTURE` and is drawn round [0, 0, 0]. What an idea draws where animals come lies inside its blocks in `Layout.solids`, and its test asks `tests/render/scene/inside.js`.

## 4. Folders and import rules

Which package owns which file is in [plan.md](plan.md). Tests live in `tests/<same folder>/` and belong to the same owner.

What the Pip games share to test and to build a page comes from pips-engine, not from here: the fakes, the rules about the code, the browser tests of updating, turning, a refused save, the worker, programs and the privacy page (`testing/`), the script for old browsers and the manifest (`page/`), the icons and pictures (`brand/`) and the sound board (`sound/`). Here stands what this game says about itself. `tools/sound-levels.mjs` is this game's own.

```text
src/contracts.js        the types, with contracts/screens.js
src/main.js             under 200 lines: makes the parts and connects them
src/app/                game, touch, answer, ending, level-buttons, choice, kept-level, level-stage, state, menus, warm-up, make, and what passes this game's own to pips-engine
src/core/               push, homes, rules, solver, goals, graph, session, help, feats, own-hill, own-shake
src/levels/             part-01.js to part-20.js, ten levels each, and index.js
src/shared/             facts that more than one part needs: hill, layout, campaign, guests
src/render/{engine,pip,figures,travel,guests,places,scene,stage}/
src/input/  src/audio/  src/platform/  src/i18n/
src/ui/{base,play,home,settings,prompts,make}/
tools/                  levels, clip, brand, licences, the privacy page, lint rules, meters, screens
docs/reference/         tested rules, the tunes, level drafts
```

Checked by a test from A0:
- `core/` and `levels/` import only themselves and `shared/`. `shared/` and `i18n/` import only themselves. `core/`, `levels/`, `shared/` and `render/travel/` use no DOM, no Three.js and no `Math.random()`.
- `render/`, `audio/`, `platform/` and `input/` may use those four and `contracts.js`, not each other. `input/` gets the board as an argument. `platform/` also uses the shared engine's `platform/`, and `input/` its `platform/zoom.js`.
- A folder in `ui/` may use itself, `ui/base/`, `i18n/`, `shared/` and `contracts.js`, and of pips-engine what is in its `ui/`: the shared screens, the Pip on a button and the walk of the map. Screens do not read each other's classes or texts, and nobody watches the page with a `MutationObserver`.
- Only `main.js` and `app/` import everything.
- Only the save that `platform/store.js` sets up touches `localStorage` (through pips-engine's `platform/store.js`), and nobody clears it.
- No file in `src/` is longer than 400 lines.

**Messages.** Each feature has one `messages.js` with one block per language. Where that would pass 400 lines, `messages.js` holds Dutch and English and `messages-{west,middle,asia}.js` the others. In `ui/base/`, `ui/prompts/` and `ui/settings/` the words are pips-engine's; what this game says its own way stands in `own-messages.js`. The words of the play screen that are the same in all games are pips-engine's too (`ui/play/messages.js`); `ui/play/messages.js` here holds what is this game's and merges the two.

**A hill of one's own** (design.md section 9) is a level that is made up on the spot. `core/own-hill.js` holds what a child can do with it and makes a `Level` of it; `core/own-shake.js` shakes it, in pieces. `app/make.js` shows it on the real board through `app/own-board.js`, which gives every change a level number of its own (no number of the journey), so that the board's caches never hand back an older hill, while the mound keeps its shape. The screens are in `ui/make/`, the little doors in `render/scene/doors.js`. It is played on the play screen with `game.playOwn`, which stores nothing.

**Styles.** Each feature has its own CSS file. The shared variables are in `ui/base/`; the style sheets of buttons, dialogs, the sum, focus and the turn screen are pips-engine's, imported there.

**Browser tests** find buttons through `data-key`, never through text or class names.

## 5. Budgets

The floor is Safari/iOS 15 on an iPad Air 2.

| Quality | Draw calls | Triangles per frame | Pixel ratio | Shadows, ink lines |
| --- | --- | --- | --- | --- |
| High | 80 | 200,000 | up to 2 | both |
| Balanced | 60 | 100,000 | up to 2 (1.5 on an old device), at most 1.2 million pixels | shadows; ink on animals and Pip only |
| Battery saver | 40 | 40,000 | up to 1, at most 0.8 million pixels | no shadows; ink on animals and Pip only |

The counts include the shadow and ink passes, for the fullest moment: 18 animals, two ideas, Pip and the place's own scenery. How to share them:

| Part | Calls at most (High) | Triangles at most (High) |
| --- | --- | --- |
| Place: sky, land behind, scenery | 14 | 40,000 |
| The hill: walls, tunnels, ledges, lamps, mushrooms, dressing | 12 | 30,000 |
| Animals, all of them | 12 | 75,000 |
| Arrows, ring, hand, puffs, leaves | 8 | 6,000 |
| Ideas, both together | 12 | 12,000 |
| Pip | 8 | 42,000 |
| Kept free | 14 | 0 |

Half of the triangles on Balanced, a fifth on Battery saver.

The rounder Pip with a painted face takes more than the share he had. The parts above are at most; together the fullest levels draw far less: 149,000 triangles on High and 83,000 on Balanced, 35 and 31 calls (levels 100 and 200, counted in the browser).

- **The sketch is more than six times too heavy:** 529 calls and 556,000 triangles with five tunnels, because each animal is a dozen meshes and each ledge three. So this is measured first, not last: F1 shows 18 animals within budget before it draws a second pose, and G1 a hill of five tunnels.
- **One drawing for all animals of a level,** as Penguins does it for its penguins: one skinned mesh that is put together from the crew when the level is made, with a handful of bones for each animal, one ink line and one shadow. At most 1,300 triangles an animal on High, 700 on Balanced, 400 on Battery saver. No geometry changes while they move. A skin takes the room the balls of a shape had, so these did not rise when the animals became of one piece.
- **The hill is one drawing** with its colours in the vertices, lamps and arrows apart because they change.
- **Leaves, light and mist** are painted behind the hill. No layer over the whole screen. At most one see-through sheet as large as the screen on High and Balanced, none on Battery saver.
- **One guest acts at a time** in Pip's hill; the others go about their day.

**Quality "Auto"** starts at Balanced on phones and tablets. A device that cannot keep the pace of its screen first gets 30 even pictures a second at full sharpness, then ×0.89, ×0.79 and ×0.63 of the pixels, and only then Battery saver (pips-engine `look/steady.js`, asked for with `pace: 'auto'`; the loop holds to `engine.beat`). A screen of 120 Hz is drawn at 60. A device that is not old and holds the pace of its screen draws Balanced 1.25 times as sharp before it tries High, where the screen has the pixels, and gives that up first when pictures get slow (pips-engine 0.20.0). It climbs only at a level load.

**No step blocks for more than 50 ms.** The first level is prepared behind the start screen, one small step per frame, and then drawn there once (`Engine.warm`, `Board.rehearse`): the first drawing of each kind of mesh and the shader programs of the shadows are what made the first level of the earlier games stutter. What Next will open is made ahead while the level before it is played and while its card is up (`Board.ahead`): **that one level only**. A level tapped on the start screen or the map that is not ready yet is made and drawn once in the same way while that screen is still there, and opens then (`level-stage.js`, `ready`). Meanwhile the figures of the start screen wait (`menus.js`): their longest steps came on top of the level's own when Play was tapped at once. The scenery of every place seen is kept. As a level is loaded, the programs of everything on the board are made (`Engine.compile`), hidden things too, so that none is made in mid-play (`tests/e2e/programs.e2e.mjs`).

**First download** at most 1.5 MB compressed, without the crash-report code. **Notes of the music** at most 6 MB of memory per theme, made a note at a time; the reverb in small steps after the first tap. How the notes sound (bodies, three tones for each seat, the playing rules of `express.js`, the room and the mix) is in `research/sound.md`.

**Fingers.** Every half of a tunnel is at least 50 px high and 85 px wide on 320x568, also with five tunnels. A shaft's arrow is a target of 44 px high (`render/scene/targets.js`, `reach`). Home and the buttons at the bottom are at least 52 px, nothing under 44.

**No gesture of the browser.** A finger that moves over the board is stopped from becoming a swipe of the page (`touchmove` in `input/HoldInput.js`): after a quick one, the next tap on a button was lost. A zoomed page keeps its gestures, so that it can be pinched back (pips-engine `ui/base/zoom.js`).

**Hill on the screen.** An animal is at least 34 px wide on 320x568 with five tunnels, and 48 px on 390x844 with three. On its side the buttons are at the sides, so that the hill gets the height; on a tablet too.

## 6. Where code comes from

**A0 copies Penguins** at the newest commit of its branch `develop`, or of `main` once that game is finished, with everything in it, and then takes out what belongs to that game. The list below was made at `42a3ca0` (2026-12-23). **Write the commit in the report.** `npm run deadcode` finds what is left over. Read that repository, never push to it.

| From Penguins | Use |
| --- | --- |
| `package.json`, lock file, settings of all tools, `.githooks/`, `.github/workflows/`, `tools/{lint-rules,license}/`, `tools/{compat-lint,check-licenses,typecheck}.mjs`, `public/`, `src/polyfills.js`, `tests/{tooling,helpers}/` | As it is, with the names changed. The browser tests are shared out over three runners, and the gap test over its own. Since 2026-12-28 the jobs of the workflow are pips-engine's (`.github/workflows/game.yml`), and `deploy.yml` calls them. Since 2026-12-28 the workflow's jobs and the checks in `tools/` are pips-engine's (`.github/workflows/game.yml`, `tools/check/`): what stays here names them |
| `src/{i18n,platform}/`, `src/ui/{base,settings,prompts}/`, `src/shared/{campaign,guests,pace,play-time,settings}.js`, `src/render/engine/` | As it is. Names, save key, manifest and colours change |
| `src/app/` | All of it, without what has to do with a level that can be lost and with Pip walking round a floe |
| `src/audio/` | The engine as it is; other tunes, themes and effects. The engine has since moved into `pips-engine` |
| `src/render/pip/` | Taken from the engine since: Pip is `pips-engine/fox/`, and what this game adds is in `Pip.js` |
| `src/ui/play/`, `src/ui/home/`, `src/render/stage/` | The shape: bubble, card, coach, ideas, map, one canvas, passers-by; the island as an example for Pip's hill |
| `src/render/scene/` | The method: picture, frame, timeline, guard, fit, prepare, rehearse, ideas |
| `src/render/figures/{penguins,skeleton,motion,surface,marks}.js` | The method: many figures in one skinned drawing, with bones for each and three levels of detail |
| `src/render/swim/`, `tools/clip.mjs`, `tools/clip/` | The method: a plan with `sample(t)`, balls, the closest pairs, parallel runs. Nothing of the swimming itself |
| `src/render/guests/{rig,shapes,index}.js`, `src/render/places/{kit,shapes,anchors}.js`, `tools/{gallery,places,guests,sounds}.html`, `tools/levels*`, `tools/sound-levels.mjs`, `tools/brand/`, `tests/e2e/` | The method |
| `src/core/`, `src/levels/`, `src/render/water/`, the penguins themselves | Not. `src/core/feats.js` shows the form of the clever moments, `src/core/solver.js` how to think in small pieces of time |

Everything that was repaired late in the other games is in that copy already: the first level that opens without a hitch, buttons in Safari before 26, whole Korean words, French spaces without a lookbehind, `storageWorks()`. Do not take it out while adapting.

The first sketch of this game's own look and movement was in `reference/prototype/` until the release check; it is in the history of the repository.

## 7. Traps already found

- **Shared origin.** All Pip games run on `taurgis.github.io` and share `localStorage`. Never call `clear()`. Clearing the site's data erases all of them; the privacy text has to say so.
- **Manifest.** `id: '/pips-burrow/'`, `start_url` and `scope` relative. A relative `id` is resolved against the origin, and a browser would take two games for one.
- **Updates.** Applied only while the app is hidden with no level and no dialog open, or when someone taps Update on the start screen. The message with that button floats at the bottom of the start screen (`pips-engine/ui/update`), so nothing there moves for it.
- **The first visit.** The first worker takes the page that brought it (`clientsClaim`). Without it, what that page had not loaded yet failed without a network until the game was opened again.
- **Safari storage.** A site that is not on the home screen can lose its data after seven days of Safari use without a visit. Keep the backup, and explain installing in the grown-ups corner.
- **Buttons in Safari before 26** do not stretch what is in them. Look at every button with a picture in WebKit.
- **iOS 15 does not know a lookbehind in a regular expression.** One in a text helper breaks every text. `compat-lint` refuses it.
- **Speech on iOS** must start inside the tap itself. Only voices with `localService` are used. Without a voice the switch says something else.
- **Sound on iOS.** The context can be interrupted or hang. `createSound` of `pips-engine/audio/sound.js` handles both; do not work round it.
- **Crash reports.** Sentry's own defaults send more than we want. The code stays out of a build without `VITE_SENTRY_DSN`, and that address is not set before the privacy page is there.
- **Ink line.** A shape with an ink line has to come out of `merge()` in `render/engine/geo.js`, which adds `inkNormal`, and may not be turned afterwards.
- **Skinned meshes lie to a test** until `updateMatrixWorld(true)` has run: `getVertexPosition` is wrong before that.
- **Hopping up floor by floor** went through the ledges in the sketch. That is what the mushrooms are for.
- **A spring in a turned model.** Squash and stretch scale the root: do it after the pose, or a foot leaves the floor.
- **Touch on iOS.** `touch-action: none` on the canvas, `setPointerCapture`, and no long-press menu: a finger that holds still is the heart of this game. Test it on a real iPhone as soon as there is one.
- **A swipe from the edge** of an iPhone is the browser's own "back". Keep the arrows at least 16 px from the sides.
- **The hook is weaker than the checks.** `npm run verify` has to end with exit code 0 by itself.
- **CI.** Node 22 there and here. Time limits in tests run only on a local machine.
- **Words taken from another game.** A test looks for names of Penguins that were left over: floe, hat, swim, colony. It may not forbid words that this game uses itself.
