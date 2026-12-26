/**
 * @file What the board shows for the ideas of later parts: one file here for
 * each, and one line in the list below (docs/architecture.md section 3). A level
 * without the field behaves as if the idea were not there.
 *
 * What moves an animal belongs in render/travel/, where the gap test sees it,
 * and what an idea puts where animals come gives its blocks to `Layout.solids`.
 */

import { bed } from './bed.js';
import { bend } from './bend.js';
import { mixed } from './mixed.js';
import { nests } from './nests.js';
import { photos } from './photos.js';
import { rooms } from './rooms.js';
import { shaft } from './shaft.js';
import { signs } from './signs.js';
import { badger } from './badger.js';
import { ends } from './ends.js';
import { mouse } from './mouse.js';
import { queue } from './queue.js';
import { two } from './two.js';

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
 * @typedef {{ backwards: boolean, end: number, shoveAt: number, cue(at: number, cue: Cue): void, at(at: number, run: () => void): void }} Story
 */

/**
 * Things of its own on one hill. `update` once a frame; `turn` when a push or a
 * step back is about to play, before the idea's own `turn`; `refuse` when a push
 * cannot be; `exit` with the mouth that shows the way out under a finger, or null:
 * what stands there makes way for that arrow. The board frees the geometry and the materials of `object`
 * afterwards; `dispose` is for what is kept beside it.
 * @typedef {{ object: any, update?(picture: Picture, state: State, dt: number, calm: boolean): void,
 *             turn?(turn: Turn, story: Story): void,
 *             refuse?(push: import('../../../contracts.js').Push): void,
 *             exit?(mouth: { way: number, side: number }|null): void, dispose(): void }} IdeaProps
 */

/**
 * What an idea may ask of those who live in the hill, without moving them from
 * their place: `wave` and `shake` the head of an animal or of Pip (`id` is their
 * number in the level, `out` -1 or 1 looks out at that side first), `face` two of
 * them who look at each other and shrug, and a mood of Pip. One at a time: a new
 * one takes the place of the one before. What moves an animal from its place
 * belongs in render/travel/.
 * @typedef {{ wave(id: number): void, shake(id: number, out?: number): void,
 *             face(id: number, other: number): void,
 *             pip(mood: import('../../../contracts.js').PipMood): void }} Acts
 */

/**
 * The picture of a goal, for the board above the hill: an object drawn round
 * [0, 0, 0], facing +z, within `PICTURE` of `goal-board.js`.
 * @typedef {{ object: any, update?(picture: Picture, state: State, dt: number, calm: boolean): void,
 *             dispose(): void }} GoalPicture
 */

/**
 * One idea on the board. `steps`: what can be made before a level needs it, in
 * small steps; `compile(object)` gives a step that makes its shaders ready.
 * `goal`: for a goal, its picture on the board above the hill (`layout.board`).
 * `keep`: the lowest points of what it puts in front of the hill, which the
 * camera keeps above the buttons.
 * @typedef {{ name: string, uses(level: Level): boolean,
 *             steps?(preset: QualityPreset, compile: (object: any) => () => unknown): Iterable<() => unknown>,
 *             props?(level: Level, layout: Layout, preset: QualityPreset, acts: Acts): IdeaProps,
 *             turn?(turn: Turn, story: Story, level: Level): void,
 *             goal?(level: Level, preset: QualityPreset): GoalPicture,
 *             keep?(level: Level, layout: Layout): import('../../../contracts.js').Point[] }} BoardIdea
 */

/** @type {readonly BoardIdea[]} */
export const BOARD_IDEAS = [signs, shaft, mixed, ends, mouse, photos, badger, two, nests, bend, bed, rooms, queue];
