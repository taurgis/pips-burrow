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
 * What the drawing does for every kind (drawing.js): the pose places the root,
 * the head turns to `pose.look`, a change of `how` goes over softly and lifts
 * the feet that have to move.
 */

import { badger } from './badger.js';
import { hedgehog } from './hedgehog.js';
import { mole } from './mole.js';
import { mouse } from './mouse.js';
import { otter } from './otter.js';
import { rabbit } from './rabbit.js';
import { shelduck } from './shelduck.js';
import { standIn } from './stand-in.js';
import { toad } from './toad.js';

/** @typedef {import('../../contracts.js').Animal} Animal */
/**
 * @typedef {{
 *   name: string,
 *   joints: [string, string|null, [number, number, number]][],
 *   neutral: Record<string, number>,
 *   parts(preset: 'high'|'balanced'|'saver'): import('./parts.js').Part[] | Iterable<import('./parts.js').Part[]>,
 *   shape(s: Record<string, number>, pose: import('../../contracts.js').Pose,
 *     moment: import('./motion.js').Moment): void,
 *   bend(rig: import('./quad.js').Rig, s: Record<string, number>): void,
 * }} Kind
 */

/** @type {Readonly<Partial<Record<Animal, Kind>>>} */
export const KINDS = Object.freeze({
  rabbit,
  mole,
  hedgehog,
  toad,
  otter,
  shelduck,
  bat: standIn('bat', '#7d8ab5'),
  squirrel: standIn('squirrel', '#e8763a'),
  mouse,
  badger,
});

/** How much smaller the little one of a family is until it has a figure of its own (package F4). */
export const LITTLE = 0.72;
