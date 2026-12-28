/**
 * @file Who has a figure, and how an animal is added.
 *
 * **An animal is one file here, and one line in `KINDS`.** The file gives a
 * `Kind`:
 * - `joints`: `[name, parent, place at rest]`, parents first, the first one
 *   `root`. In the animal's own frame: +z is where it looks, +x its left, y 0
 *   the floor.
 * - `neutral`: every number that says how it holds itself, at rest.
 * - `parts(preset)`: the shapes, in the same frame as the joints, each with the
 *   joint it moves with and whether it gets an ink line (parts.js). A generator
 *   may give them in two or three lists (`yield`): each is a step of its own when
 *   a level loads, and no step may take 50 ms on a machine six times slower.
 * - `shape(s, pose, moment)`: from `how`, `k`, `far`, `twist` and the time, what
 *   the numbers are now. `s` starts as a copy of `neutral`. Nothing is kept from
 *   one call to the next, so any moment can be drawn, and any `k` in any order.
 * - `bend(rig, s)`: the numbers to the joints.
 *
 * On four legs, `quad.js` gives `joints`, `neutral` and `bend` from a small plan
 * of the body. Keep the plan and `shape` in a file of their own without Three.js
 * (`<animal>-pose.js`, with the walking of `quad-pose.js`), and give
 * render/travel/body.js the balls with `quadBalls` (balls.js): a few around
 * each joint's shapes at rest. They then follow every pose by themselves.
 * Something built another way writes its own, and only has to keep the joints
 * `root` and `head` with the number `headYaw` and, for transitions, `flx`,
 * `fly`, `flz` and so on for what has feet.
 *
 * Add the animal to the lists in tests/render/figures/, which hold it to the
 * budget, the balls, the planted feet and the soft change of pose.
 *
 * A kind may also turn its head its own way (`look`), take longer over a change
 * of pose (`blend`, seconds) and do something on the way (`between`, which
 * returns true when it sees to the feet itself), and be drawn at a `size` of its
 * own.
 *
 * What the drawing does for every kind (drawing.js): the pose places the root,
 * the head turns to `pose.look`, a change of `how` goes over softly and lifts
 * the feet that have to move.
 */

import { hedgehog } from 'pips-engine/creatures/animals/hedgehog.js';
import hedgehogSkin from 'pips-engine/creatures/animals/hedgehog-skin.js';
import { skinned } from 'pips-engine/creatures/skin.js';
import { badger } from './badger.js';
import { SHAPED } from './shaped.js';
import bat from './skins/bat.js';
import littleHedgehog from './skins/little-hedgehog.js';
import littleMole from './skins/little-mole.js';
import littleRabbit from './skins/little-rabbit.js';
import mole from './skins/mole.js';
import mouse from './skins/mouse.js';
import otter from './skins/otter.js';
import rabbit from './skins/rabbit.js';
import shelduck from './skins/shelduck.js';
import squirrel from './skins/squirrel.js';
import toad from './skins/toad.js';

/** @typedef {import('../../contracts.js').Animal} Animal */
/**
 * @typedef {{
 *   name: string,
 *   size?: number,
 *   joints: [string, string|null, [number, number, number]][],
 *   neutral: Record<string, number>,
 *   parts(preset: 'high'|'balanced'|'saver'): import('./parts.js').Part[] | Iterable<import('./parts.js').Part[]>,
 *   shape(s: Record<string, number>, pose: import('../../contracts.js').Pose,
 *     moment: import('./motion.js').Moment): void,
 *   bend(rig: import('./quad.js').Rig, s: Record<string, number>): void,
 *   look?(s: Record<string, number>, yaw: number): void,
 *   blend?(from: Record<string, number>, target: Record<string, number>): number|undefined,
 *   between?(s: Record<string, number>, mix: number, from: Record<string, number>,
 *     target: Record<string, number>, calm: boolean): boolean|void,
 * }} Kind
 */

/** An animal of one piece. @param {keyof typeof SHAPED} name @param {Parameters<typeof skinned>[1]} skin */
const whole = (name, skin) => /** @type {Kind} */ (skinned(/** @type {any} */ (SHAPED[name]), skin));

/** @type {Readonly<Partial<Record<Animal, Kind>>>} */
export const KINDS = Object.freeze({
  rabbit: whole('rabbit', rabbit),
  mole: whole('mole', mole),
  hedgehog: /** @type {Kind} */ (skinned(/** @type {any} */ (hedgehog), hedgehogSkin)),
  toad: whole('toad', toad),
  otter: whole('otter', otter),
  shelduck: whole('shelduck', shelduck),
  bat: whole('bat', bat),
  squirrel: whole('squirrel', squirrel),
  mouse: whole('mouse', mouse),
  badger,
});

/**
 * The little one of a family has a figure of its own, with its `size` beside a grown one.
 * @type {Readonly<Partial<Record<Animal, Kind>>>}
 */
export const LITTLE_KINDS = Object.freeze({
  rabbit: whole('little-rabbit', littleRabbit),
  mole: whole('little-mole', littleMole),
  hedgehog: whole('little-hedgehog', littleHedgehog),
});

/** How much smaller the little one of a family without a figure of its own is drawn. */
export const LITTLE = 0.72;
