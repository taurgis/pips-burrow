/**
 * @file Shared types and conventions (docs/architecture.md section 2).
 * One package at a time owns this file (docs/plan.md, "Shared files"). A change is a small
 * commit of its own, pushed before any code depends on it.
 *
 * The types are JSDoc only. Use them in a comment:
 * `@param {import("./contracts.js").Level} level`
 */

/* ---------------------------------------------------------------- level data */

/**
 * A spot is one place in the hill, numbered from the top row down and from left to right, earth left
 * out. World units, shared by the hill, the board and the travels: x runs to the right, y up, z towards
 * the viewer. Columns are 1.04 apart, tunnels 1.46 (shared/layout.js). The hill is cut open: everybody
 * in a tunnel stands at z = 0, everybody on the grass at z = 1.2.
 */
/** @typedef {number} Spot */
/** At which mouth of a way somebody goes in: 0 the first one, 1 the other. Of a tunnel 0 is left, of a
 *  shaft 0 is the top, of a bend 0 is the mouth of its upper row. */
/** @typedef {0|1} Side */

/** The seven places, in the order of the journey. Also the names of their tunes. */
/** @typedef {'meadow'|'patch'|'roots'|'stream'|'autumn'|'evening'|'feast'} PlaceName */
/** Names from shared/guests.js, which says which part brings each of them to Pip's hill. */
/** @typedef {string} GuestName */
/** The families that live in tunnels, in the order in which they come. To the rules they are all alike. */
/** @typedef {'rabbit'|'mole'|'hedgehog'|'toad'|'otter'|'shelduck'|'bat'} Family */
/** Everybody who can be in the hill. */
/** @typedef {Family|'squirrel'|'mouse'|'badger'|'pip'} Animal */

/** The child pushes whoever is outside into a way. `who`: which of the two outside, 0 or 1, in levels
 *  where two stand there. In a queue always 0. */
/** @typedef {{ way: number, side: Side, who?: 0|1 }} Push */

/** @typedef {'show'|'easy'|'think'|'small'|'peak'|'feast'} Role */

/**
 * What a level teaches (docs/onboarding.md). `idea`: what the save keeps the help for ('push', 'home',
 * 'peek', 'side', 'plan', 'party', then one for each later idea). `say` and `win`: message keys of Pip's
 * line at the start and when it is solved; without them the words of the idea count. `hand`: a hand
 * shows the first tap at once, and the child makes it.
 */
/** @typedef {{ idea: string, say?: string, win?: string, hand?: true }} Lesson */

/**
 * `rows`: who is where, one text for each tunnel, the top one first, all of the same length: one letter
 * for each column. `.` is earth, and the places of one tunnel are always beside each other. So the shape
 * of a hill (stairs, a diamond, tunnels that jut out) is only data.
 *   `r` rabbit · `m` mole · `h` hedgehog · `t` toad · `o` otter · `d` shelduck · `b` bat · a capital
 *   `R M H` the little one of that family · `p` Pip · `s` squirrel · `*` mouse · `#` badger
 * `out`: who stands on the grass, one letter or two; left out it is `p`.
 *
 * Ways in. `ends`: for each row `>` only from the left, `<` only from the right, `` both. `shafts`: the
 * columns with a shaft, straight through all tunnels that have a place there. `bends`: for each row
 * `right` or `left` when it is joined to the row below on that side, else ``.
 *
 * What has to come true (docs/design.md section 3). Without any of these: one family in each tunnel, Pip
 * outside. `signs`: a letter for each row, the family of the name sign, `.` none. `mixed`: everybody in
 * a tunnel is different. `photos`: for each row the letters it has to have, in that order, or `` when it
 * is free. `nests`: the middle place of each tunnel is for the little one. `rooms`: a room is half of
 * two tunnels, one above the other. `bed`: row and column of Pip's bed: he ends there, and somebody else
 * stays outside. `queue`: the two outside stand in line. The first goes in, who comes out joins the end.
 *
 * `plan`: a shortest way; the checker proves it. `role` is the place in the rhythm of ten, `dots` how
 * much thinking it asks (docs/level-plan.md). `excuse`: why the level may fall just outside the range of
 * its role. `moment`: the maker names the kind of thinking when it is one that cannot be read from the
 * shortest ways, who fits or carrier. The level check reads these two and the game does not.
 */
/** @typedef {{ id: number, place: PlaceName, rows: string[], out?: string,
 *              ends?: ('>'|'<'|'')[], shafts?: number[], bends?: ('right'|'left'|'')[],
 *              signs?: string, mixed?: true, photos?: string[], nests?: true, rooms?: true,
 *              bed?: [number, number], queue?: true,
 *              plan: Push[], role: Role, dots: 1|2|3, lesson?: Lesson, excuse?: string,
 *              moment?: 'fits'|'carrier' }} Level */

/**
 * A hill of one's own (design.md section 9; `core/own-hill.js` makes a `Level` of it). `rows`: as a
 * level's, always four columns, `_` a place where nobody lives yet. `shaft`: its column. `mix`: after a
 * shake who is where, in the order of the spots, then Pip. `shakes`: how often it was shaken, 0 not.
 * `changed`: when (milliseconds), so that of two tabs the later one stands.
 */
/** @typedef {{ rows: string[], shaft?: number, place: PlaceName, mix?: string, shakes: number, changed: number }} OwnHill */

/* ---------------------------------------------------------------- the rules */

/** One way through the hill: a tunnel, two or more tunnels joined by bends, or a shaft. `spots` from the
 *  mouth of side 0 to the other. `rows`: the first and the last row of it. `open`: which mouths let
 *  somebody in. Tunnels and bends come first, from the top down, then the shafts from the left. */
/** @typedef {{ kind: 'tunnel'|'bend'|'shaft', spots: Spot[], rows: [number, number], column?: number,
 *              open: [boolean, boolean] }} Way */
/** Where a family (or whoever the level asks for) has to come together: a tunnel, or a room. */
/** @typedef {{ spots: Spot[], sign: Family|null }} Home */
/** All that follows from the level alone (`readLevel` in `shared/hill.js`). `at`: row and column of a spot. */
/** @typedef {{ level: Level, at: [number, number][], rows: Spot[][], ways: Way[], homes: Home[], bed: Spot|null }} Hill */

/** Everybody in the level, in the order of the spots and then who is outside (`crewOf(level)`). Their
 *  number is their name for the whole level, so that the picture knows who is who. */
/** @typedef {{ animal: Animal, little?: true }} Figure */

/** One position. Never changed in place. `spots[i]`: the number of the figure there; no spot is ever
 *  empty. `out`: who stands outside, one or two, each at a place of its own, in a queue the first in
 *  front. Two rabbits are the same to the rules: `keyOf` looks at who is what and not at numbers. */
/** @typedef {{ spots: number[], out: number[] }} State */

/**
 * Everything one push does (`core/rules.js`). `line`: the spots of the way in the order of this push,
 * the mouth first. `came`: who went in, `popped`: who came out. `closed`: homes that are right now and
 * were not, `opened`: the other way round, both as numbers in `Hill.homes`. The board plays it, the help,
 * the coach, the clever moments and the level tools read it, so they can never disagree.
 *
 * `moveIn` is no push: the maker of an own hill lets these walk in from the grass to their places, in
 * the order given (`render/travel/move-in.js`), one with `front` straight into its place from the
 * grass. Then `line` is empty and nobody `popped`. `moveOut` is
 * its other half: these make room, hop out to the grass and walk away (`render/travel/move-out.js`).
 */
/** @typedef {{ push: Push, before: State, state: State, line: Spot[], came: number, popped: number,
 *              closed: number[], opened: number[], won: boolean,
 *              moveIn?: { id: number, side: Side, front?: true }[], moveOut?: number[] }} Turn */

/** Why a push is not possible: the badger would have to come out, nobody may go in at that end, or
 *  somebody is still in front in the queue. */
/** @typedef {'badger'|'closed'|'queue'} Why */

/** What a push would do, for the finger that holds: who would come out, and which homes would be right
 *  or no longer right. Only this one push: the rest is for the child to find. */
/** @typedef {{ ok: true, popped: number, closed: number[], opened: number[] } | { ok: false, why: Why }} Peek */

/**
 * Pip's help, one step further each time. 1: this tunnel is where something can be done (`who`: with
 * that one, when two stand outside). 2: from this side. 3: the push itself, which the board then plays.
 * `back`: the child is so far from home that a step back is the best help.
 */
/** @typedef {{ step: 1, way: number, who?: 0|1 } | { step: 2, push: Push } | { step: 3, push: Push }
 *            | { back: true }} Help */

/**
 * One level being played (`core/session.js`). `peek` asks and changes nothing. `play` answers null when
 * the push is not possible. `undo` takes back one push, without limit, and answers that Turn, for
 * `board.back`; it answers null when there was nothing to take back, and also when what it took back
 * was Again: then `state` is to be shown. `again` puts everything back to the start and can itself be
 * undone. **No position is ever lost,** so nothing here can be hopeless. `look(ms)` works on the
 * shortest way from here for at most that long and says whether it has finished looking; until then
 * `best` and `help` answer null. When nothing short was found, `help` answers `{ back: true }`.
 * `right`: the homes that are right, for the lamps. `moves`: the pushes that led here, null for Again.
 */
/** @typedef {{ level: Level, hill: Hill, crew: readonly Figure[], readonly state: State, readonly solved: boolean,
 *              readonly right: number[], peek(push: Push): Peek, play(push: Push): Turn | null,
 *              undo(): Turn | null, again(): boolean, look(ms: number): boolean,
 *              best(): Push | null, help(): Help | null, readonly helped: number, readonly turns: number,
 *              readonly backs: number, readonly canUndo: boolean, readonly moves: readonly (Push | null)[] }} Session */

/** What a visit has seen that its moves cannot tell (`core/feats.js`). */
/** @typedef {{ turns: number, returned: boolean, step: number, looks: string[] }} Seen */

/** A half-played level as saved (`app/kept-level.js`). `at`: where `moves` lead, to know it still fits. */
/** @typedef {{ level: number, moves: number[], at: string, who: 0|1, seen: Seen }} Halfway */

/* ---------------------------------------------------------------- the picture */

/** @typedef {'high'|'balanced'|'saver'} QualityPreset */

/** Made by `render/engine/Engine.js`: `createEngine(canvas, { quality })`. `nextLevel` is the one
 *  moment at which automatic quality may go up. `render(false)` is a picture at the resting rate.
 *  `warm(part)` draws one mesh into a single pixel, so that the first real picture finds it ready.
 *  `compile()` makes the programs of everything in the scene, hidden things too. `setPlace`: the place's look. */
/** @typedef {{ canvas: HTMLCanvasElement, renderer: any, scene: any, camera: any,
 *   readonly preset: QualityPreset, readonly beat: number, readonly width: number, readonly height: number,
 *   resize(): void, setQuality(preset: QualityPreset): void, nextLevel(): void,
 *   setBackground(color: number): void, warm(part: any): void, compile?(): Promise<unknown>, setPlace?(place: any): void, setExtraClear?(on: boolean): void,
 *   render(lively?: boolean): void, dispose(): void }} Engine */

/** @typedef {[number, number, number]} Point a point of the world: x, y, z */
/** @typedef {[Point, Point]} Block a block of the world that is solid: from, to */

/**
 * Where everything of a level is (`layoutOf(hill)` in `shared/layout.js`), so that the place, the
 * travels, the board and the gap test agree. `spots`: the feet of who stands there. `mouths`: for each
 * way the ledge outside its two ends. `outside`: the places on the grass. `springs`: the two mushrooms,
 * their foot on the grass (the cap: `SPRING`). `floors`: the slab of each tunnel, walked on at its top,
* which the place draws as given; two where a shaft goes through. `solids`: the floors, the roof, the back
* wall, the grass and the front of a bend, for the gap test.
 * `size`: half of the width of the hill and its height above the grass. `lawn`: the height of the grass.
 * `board`: the board above the hill that shows a goal, in a level that has one. `signs`: the name signs
 * on the fronts of the floors, from the top down, one for each row that has a letter in `level.signs`.
 * `shafts`: what each shaft puts up, from the left: its ladder, the posts and the beam of the gate at its
 * foot, and the cut edges of the roof and the floors.
 */
/** @typedef {{ hill: Hill, spots: Point[], mouths: [Point, Point][], outside: Point[], springs: [Point, Point],
 *              floors: Block[], solids: Block[], size: [number, number], lawn: number, hatches?: Block[], board?: Block,
 *              signs?: Block[], shafts?: { ladder: Block, gate: Block, edges: Block[] }[], bends?: { rows: [number, number], side: 1|-1, x: number, wall: number }[], spot?: { x: number, y: number, z: number, half: number, friends: ('pip'|'squirrel')[] } }} Layout */

/**
 * One place of the journey (`render/places/<name>.js`). `build` gives everything that stays from level to
 * level. `front` gives what belongs to one level: the hill with its tunnels, ledges and mushrooms.
 * `lamps`: how bright each home is, 0 to 1. `press`: how far a mushroom is pressed down. `steps`:
 * `build`, in pieces. Nothing of a place ever stands in front of a tunnel or in the way of a traveller.
 * `update`: what moves on the hill, per picture; at rest in calm motion. `tap`: a finger that is on nothing of
 * the game; `plane(z)` is the point under it at that depth, and the answer says whether something answers.
 * `frontSteps`: the `front` of a level made ahead, in pieces; the next `front` of that level takes it.
 */
/** @typedef {{ name: PlaceName, build(preset: QualityPreset): any,
 *              front(layout: Layout, preset: QualityPreset): { object: any, lamps(on: number[]): void,
 *                press(side: Side, k: number): void, dispose(): void,
 *                update?(dt: number, calm?: boolean): void, tap?(plane: (z: number) => [number, number]): boolean, mist?: any, setExtraClear?(on: boolean): void },
 *              frontSteps?(layout: Layout, preset: QualityPreset): Iterable<() => unknown>,
 *              sky: { top: number, low: number }, light: { sky: number, ground: number, sun: number },
 *              earth: { front: string, deep: string, grass: string }, lawn: { far: string, near: string, walk: string },
 *              yard: { blade: { light: string, dark: string }, water?(x: number): number[][] }, steps?(preset: QualityPreset): Iterable<() => unknown> }} Place */

/** A figure as a string of balls `[x, y, z, radius]`, the feet at 0, looking along +z. */
/** @typedef {[number, number, number, number][]} Balls */

/**
 * How somebody stands or moves at one moment. The point between the feet is at `x, y, z`; `turn` is about
 * the upright (0 looks at the viewer, a quarter to the right is `Math.PI / 2`), `tilt` = [pitch, roll] in
 * its own axes, with `rotation.order = 'YXZ'`; a positive pitch brings the head forward.
 *
 * `how` and `k` move the parts of the body. Each animal does it in its own way (docs/design.md section 7):
 *   'stand' quiet, small things by itself · 'go' on its feet: `far` is the ground covered, so that a foot
 *   stays where it stands, `k` how much it is going · 'gather' knees bent · 'leap' off the ground, k from
 *   take-off to landing · 'peek' leaning round the corner · 'curl' tucking in, `k` 1 is a ball · 'ball'
 *   rolling, `far` as for 'go' · 'turn' its own way to turn round, such as a mole's somersault ·
 *   'climb' up or down a shaft · 'nest' lying down · 'cheer'
 * `twist`: -1 to 1, the joy of a rabbit that is free. `look`: the point it turns its head to.
 * `low`: 0 to 1, how much of a roof there is over it: 1 inside the hill, 0 or left out in the open. Pip
 * ducks by it, folds his ears back and keeps his paws in; MV sets it for him, B1 passes it on. `loose`: render/travel/room.js.
 * Nothing sticks out of the balls of `render/travel/body.js` (give or take 0.03): the gap test measures those.
 */
/** @typedef {'stand'|'go'|'gather'|'leap'|'peek'|'curl'|'ball'|'turn'|'climb'|'nest'|'cheer'} How */
/** @typedef {{ x: number, y: number, z: number, turn: number, how: How, k: number, far?: number,
 *              tilt?: [number, number], twist?: number, look?: Point, low?: number, loose?: number }} Pose */

/**
 * A push as numbers (`render/travel/index.js`): `planPush(layout, turn, { crew, t0, calm, from, brisk })`. `end`:
 * when everything rests. `cues`: what can be heard, and when. `sample(t)`: the pose of everybody who
 * moves at that moment, by the number of the figure, how far each mushroom is pressed, and how far each
 * lid of `Layout.hatches` is slid open (0 shut, 1 open; left out: all shut). The board only draws it, and
 * the gap test measures it without a screen.
 */
/** @typedef {{ end: number, cues: { at: number, cue: Cue, detail?: CueDetail }[],
 *              sample(t: number): { poses: Map<number, Pose>, springs: [number, number], hatches?: number[] } }} TravelPlan */

/**
 * All animals of a level in one drawing (`render/figures/index.js`): `createAnimals(crew, { preset })`.
 * Pip is not one of them: he is a `PipFigure`, and takes the same poses. `set` places one for this picture.
 * Call `update` once a frame: who stands does small things by itself, and a change of `how` is blended.
 */
/** @typedef {{ object: any, set(id: number, pose: Pose): void, update(dt: number, calm: boolean): void,
 *              dispose(): void }} Animals */

/**
 * The signs on the hill (`render/figures/marks.js`), in world units: `createMarks({ preset })`. `set` shows
 * exactly what it is given. `arrows`: the ways in, 'on' under a finger, 'help' pointed at, 'soft' when
 * nothing asks for them; 'out' at the other mouth of the way a finger holds, where one will come out. `ring`: under who has been chosen outside. `hand` shows a tap, or a finger that
 * rests there. Call `update` once a frame.
 */
/** @typedef {{ arrows?: { at: Point, way: 'left'|'right'|'up'|'down', kind: 'soft'|'on'|'help'|'out' }[],
 *              ring?: Point | null, hand?: { at: Point, rest?: boolean } | null }} Marks */

/** @typedef {'step'|'hop'|'call'|'splash'|'buzz'|'flutter'|'dig'|'chirp'} GuestSound */
/**
 * Somebody who lives in Pip's hill (`render/guests/<name>.js`): `createGuest(name, { preset })`. `pose`
 * sets everything from the time alone, so it can be stopped, skipped and replayed. 'live': about its day.
 * 'act': what it does at a tap, ready at `long`. 'arrive': it digs or flies in and takes its burrow,
 * ready at `arrive.long`. 'pass': by the start screen; not every kind has it. With `calm` it does not
 * travel: it is simply there.
 */
/** @typedef {{ object: any, long: number, sounds: [number, GuestSound][],
 *              arrive?: { long: number, from: number[], sounds: [number, GuestSound][] },
 *              pose(what: 'live'|'act'|'arrive'|'pass', t: number, calm?: boolean, dir?: number): void,
 *              dispose(): void }} Guest */

/** Space in CSS pixels that the buttons take, which the camera keeps free. */
/** @typedef {{ top: number, right: number, bottom: number, left: number }} Insets */
/** A point in viewport CSS pixels, like `event.clientX` and `clientY`. */
/** @typedef {{ x: number, y: number }} ScreenPoint */

/** What a finger can land on: an end of a way, somebody who stands outside (by place), or Pip in a
 *  level where he cannot be chosen, which is the help button. A tunnel is two halves: the left half is
 *  the left way in. When that end is closed, the half counts for the other end. */
/** @typedef {{ way: number, side: Side } | { who: 0|1 } | { pip: true }} Target */

/** Moments the board reports while a push plays, so that sound stays in step with the picture. 'lean' a
 *  finger holds, 'in' somebody goes in, 'shove' the row moves up, 'pop' one comes out, 'bounce' on a
 *  mushroom, 'land' on the grass, 'roll' a hedgehog rolls, 'home' a home is right: `count` homes are right
 *  now, and each sounds a step higher, 'open' one is not right any more. */
/** @typedef {'lean'|'choose'|'in'|'shove'|'pop'|'bounce'|'land'|'roll'|'turn'|'home'|'open'|'shaft'|'bend'|'badger'|'mouse'|'nest'|'photo'|'bed'|'queue'} Cue */
/** @typedef {{ animal?: Animal, home?: number, count?: number, side?: Side }} CueDetail */

/** @typedef {'talk'|'cheer'|'point'|'oops'|'tired'|'wave'|'shake'} PipMood */

/** Pip as a figure (`render/pip/Pip.js`): `createPip({ preset })`, the same in every Pip game.
 *  `look`: he turns his head to this point of the world, and `point` points there; null lets him look
 *  round by himself. `hop`: one hop on top of any mood. `say`: his mouth moves for so many seconds.
 *  `pose` moves him on his way (the engine's `fox/travel-moves.js`): he trots, ducks and leaps through the hill
 *  like the others; null gives him back to his moods. `busy`: he needs every frame now; waiting does not. */
/** @typedef {{ group: any, setPose(mood: PipMood|null): void, perk(): void, setCalm(calm: boolean): void,
 *              look?(at: Point|null): void, hop?(height: number): void, pose?(pose: Pose|null): void,
 *              say?(seconds: number): void, readonly busy?: boolean, update(dt: number): void, dispose(): void }} PipFigure */

/**
 * Made by `render/scene/BoardScene.js`: `createBoard(engine)`.
 * `load` shows a level in a state. `show` goes to another state at once, without a story.
 * `play` plays a push and resolves when everybody stands still; `back` plays one the other way round,
 * brisker, for a step back. `finish` puts everybody where the state says, at once, and the promise of
 * `play` resolves. `hurry` ends it within half a second without a jump. `poke`: true when a finger beside
 * the game was answered by the hill. `lean`: a finger rests on a way in; everybody there leans, and who
 * would come out looks round the corner; null lets them stand up again. `refuse`: the badger shakes his
 * head, or a closed end does. `choose`: who of the two outside goes in. `at`: what is under the finger,
 * the nearest within reach. `help` points until null. `hand` shows a finger that taps there, or rests
 * there, until null. `party`: everybody cheers. `arrive` brings a new level in, within 0.45 s. `rest`
 * ends a part. `prepare` does ahead what the first level needs, in steps of at most 50 ms; `ahead` the
 * same for a place or a level to come, without showing it. `rehearse`, only under a cover: draw it once.
 * `lively`: every frame is drawn, else 30 a second, none when `calm`; unseen movement asks with `stir`.
 */
/** @typedef {{
 *   load(level: Level, state: State, place: Place): void, show(state: State): void,
 *   play(turn: Turn, onCue?: (cue: Cue, detail?: CueDetail) => void): Promise<void>,
 *   back(turn: Turn, onCue?: (cue: Cue, detail?: CueDetail) => void): Promise<void>,
 *   finish(): void, hurry(): void, readonly hurrying: boolean, poke(x: number, y: number): boolean,
 *   lean(push: Push|null, peek?: Peek): void, refuse(push: Push, why: Why): void, choose(who: 0|1): void, carry(who: 0|1|null, x?: number, y?: number): void,
 *   at(x: number, y: number): Target | null, help(help: Help | null): void,
 *   hand(at: { push: Push, rest?: boolean } | { who: 0|1 } | null): void, party(): void,
 *   arrive(newPlace?: boolean): Promise<void>, rest(): Promise<void>,
 *   screenOf(what: Target): ScreenPoint, readonly step: number,
 *   prepare(level: Level, place: Place): Iterable<() => unknown>,
 *   ahead(place: Place, level?: Level): Iterable<() => unknown>,
 *   rehearse(level: Level, state: State, place: Place): Iterable<() => unknown>,
 *   setCalm(calm: boolean): void, setExtraClear(on: boolean): void, setQuality(preset: QualityPreset): void, setInsets(insets: Insets, glide?: boolean): void,
 *   pipMood(mood: PipMood): void, update(dt: number): void,
 *   readonly lively: boolean, readonly calm: boolean, stir(seconds?: number): void, dispose(): void
 * }} Board */

/** Made by `input/HoldInput.js`: `createHoldInput(canvas, handlers)`. One finger plays, others are ignored.
 *  `grip` says what a finger at a place would have hold of: 2 a way in, 1 somebody, 0 nothing. A finger
 *  that has less hold than one that comes down after it gives way: a palm may rest on the grass.
 *  `onDown` answers in the same frame, `onMove` at most once a frame, `onUp` lets go: over a way in that
 *  is a push, elsewhere nothing. `onCancel`: the system took the finger, and nothing happens; `byRing` below.
 *  The keyboard uses the same calls: arrows walk along `stops`, which leans as a finger would, Enter or
 *  space pushes, Escape is a step back. `byRing`: that ring let go, no finger. `tap`, `look`: buttons. */
/** @typedef {{ onDown(x: number, y: number): void, onMove(x: number, y: number): void,
 *              onUp(x: number, y: number): void, onCancel(byRing?: boolean): void,
 *              grip(x: number, y: number): 0|1|2, stops(): ScreenPoint[], onBack(): void }} HoldHandlers */
/** @typedef {{ setEnabled(enabled: boolean): void, release(): void, dispose(): void, tap(stop: ScreenPoint): void, look(stop: ScreenPoint|null, fresh: boolean): void }} HoldInput */

/** The start screen's Pip and his own hill, in one canvas (`render/stage/StageView.js`).
 *  `showPip`: Pip before a small hill in the light of `place`, with up to three guests. `showHill`: his
 *  hill with all of them and the treasures (names of core/feats.js); `arriving` moves in.
 *  `at`: the guest or `treasure:name` under a finger. `act`: that one does something of its own.
 *  `sound` hears what the guests are heard doing, as they do it.
 *  `resize(room)`: with `room`, in CSS pixels of the canvas, the canvas is the whole start screen: Pip
 *  keeps to `room` and animals pass behind him, one at a time. `update` makes what a screen needs, one
 *  small step at a time, before anything moves; `settled`: everything has come in. `rest`: a level is
 *  up and the canvas is off the page; it gives its picture buffers back until the next `resize`. */
/** @typedef {{ showPip(place: PlaceName, guests?: GuestName[]): void,
 *              showHill(home: { guests: GuestName[], treasures: string[], arriving?: GuestName },
 *                       sound?: (name: GuestSound) => void): void,
 *              at(x: number, y: number): string | null, act(key?: string): void, setQuality?(choice: 'auto'|QualityPreset): void,
 *              setCalm(calm: boolean): void, update(dt: number): void, dispose(): void, rest?(): void,
 *              resize(room?: { x: number, y: number, width: number, height: number } | null): void,
 *              readonly lively: boolean, readonly settled: boolean }} StageView */

/* ---------------------------------------------------------------- the screens */

/* Written in contracts/screens.js. Each name is imported from here. */
/** @typedef {import('./contracts/screens.js').Earned} Earned */
/** @typedef {import('./contracts/screens.js').Rest} Rest */
/** @typedef {import('./contracts/screens.js').PlayCallbacks} PlayCallbacks */
/** @typedef {import('./contracts/screens.js').PlayUi} PlayUi */
/** @typedef {import('./contracts/screens.js').HomeCallbacks} HomeCallbacks */
/** @typedef {import('./contracts/screens.js').SettingsCallbacks} SettingsCallbacks */
/** @typedef {import('./contracts/screens.js').PromptCallbacks} PromptCallbacks */
/** @typedef {import('./contracts/screens.js').Prompts} Prompts */
/** @typedef {import('./contracts/screens.js').Screen} Screen */
/** @typedef {import('./contracts/screens.js').InstallWay} InstallWay */

/* ---------------------------------------------------------------- sound */

/** @typedef {{ canSpeak(): boolean, silenced(): boolean, hasVoice(): boolean, onVoices(listener: () => void): void,
 *              speak(text: string): void, stop(): void }} Reader */

/** @typedef {Cue|'no'|'solved'|'hill'|'treasure'|'undo'|'button'|'tick'|'nudge'|`guest-${GuestSound}`} SoundName */

/**
 * Made by `audio/index.js`: `createAudio()`. `keep`: play it when a sleeping context wakes, within a second.
 * `then`: what Pip says after the effect. Pip never talks over 'home', 'solved', 'hill' and 'treasure'.
 * `count` lifts 'home' a step of the scale of the theme that plays, `animal` gives 'pop' and 'land' its
 * weight and voice. 'tick' answers a silent touch, 'nudge' a push at once.
 */
/** @typedef {{
 *   unlock(): void, setMuted(muted: boolean): void,
 *   setVolumes(volumes: { master: number, music: number, sfx: number }): void,
 *   scene(name: 'menu'|PlaceName): void,
 *   sfx(name: SoundName, detail?: { count?: number, animal?: Animal, keep?: boolean,
 *       then?: { text: string, mood?: PipMood } }): void,
 *   pipSay(text: string, mood?: PipMood): void, suspend(): void, resume(): void
 * }} Audio */

export {};
