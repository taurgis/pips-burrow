/**
 * @file What the board shows for the ideas of later parts: one file here for
 * each, and one line in the list below (docs/architecture.md section 3). A level
 * without the field behaves as if the idea were not there.
 *
 * What moves an animal belongs in render/travel/, where the gap test sees it,
 * and what an idea puts where animals come gives its blocks to `Layout.solids`.
 */

/** @typedef {import('../../../contracts.js').Level} Level */
/** @typedef {import('../../../contracts.js').Layout} Layout */
/** @typedef {import('../../../contracts.js').Turn} Turn */
/** @typedef {import('../../../contracts.js').State} State */
/** @typedef {import('../../../contracts.js').QualityPreset} QualityPreset */
/** @typedef {import('../../../contracts.js').Cue} Cue */
/** @typedef {import('../../../contracts.js').Pose} Pose */

/**
 * The picture of this frame, to look at and not to change. `hatches`: how far each lid of
 * `Layout.hatches` is open, 0 to 1; the idea of the shaft draws the lids.
 * @typedef {{ poses: ReadonlyMap<number, Pose>, springs: readonly [number, number], hatches: readonly number[] }} Picture
 */

/**
 * A push or a step back as it is about to play. `end` in seconds. `cue` adds a
 * moment that is heard, `at` one that is done.
 * @typedef {{ backwards: boolean, end: number, cue(at: number, cue: Cue): void, at(at: number, run: () => void): void }} Story
 */

/**
 * Things of its own on one hill. `update` once a frame; `refuse` when a push
 * cannot be.
 * @typedef {{ object: any, update?(picture: Picture, state: State, dt: number, calm: boolean): void,
 *             refuse?(push: import('../../../contracts.js').Push): void, dispose(): void }} IdeaProps
 */

/**
 * One idea on the board. `steps`: what can be made before a level needs it, in
 * small steps; `compile(object)` gives a step that makes its shaders ready.
 * `goal`: for a goal, its picture above the hill.
 * @typedef {{ name: string, uses(level: Level): boolean,
 *             steps?(preset: QualityPreset, compile: (object: any) => () => unknown): Iterable<() => unknown>,
 *             props?(level: Level, layout: Layout, preset: QualityPreset): IdeaProps,
 *             turn?(turn: Turn, story: Story, level: Level): void,
 *             goal?(level: Level): any }} BoardIdea
 */

/** @type {readonly BoardIdea[]} */
export const BOARD_IDEAS = [];
