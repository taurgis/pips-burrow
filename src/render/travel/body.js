/**
 * @file Each animal as a string of balls for each way of standing and moving,
 * which the gap test measures (docs/architecture.md, "Nobody passes through
 * anybody"). `[x, y, z, radius]` in the figure's own frame: the feet at 0,
 * looking along +z. The user of them applies `turn` and `tilt` of the pose.
 *
 * **The figures stay inside:** no drawn vertex more than 0.03 outside, and the
 * balls no more than 0.46 from the middle (Pip 0.43). One entry for each animal
 * in `SHAPES`: a list, or a function of the pose. How the whole body moves within
 * a pose (a somersault, the pitch of a leap) is in gaits/ and is applied here.
 */

import { gaitOf } from './gaits/index.js';
import { earsBack } from './gaits/rabbit.js';

/** @typedef {import('../../contracts.js').Balls} Balls */
/** @typedef {import('../../contracts.js').How} How */
/** @typedef {import('./gaits/index.js').More} More */

/** For an animal whose package has not made its own yet: one round body. @type {Balls} */
const ROUND = [[0, 0.36, 0, 0.36]];

/** Both sides of a pair. */
const both = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ r) => (
  /** @type {Balls} */ ([[x, y, z, r], [-x, y, z, r]]));

/** @type {Balls} */
const RABBIT = [[0, 0.29, -0.15, 0.25], [0, 0.27, 0.06, 0.19], [0, 0.34, -0.37, 0.085], [0, 0.53, 0.19, 0.215],
  ...both(0.09, 0.07, 0.2, 0.07), ...both(0.17, 0.095, -0.13, 0.095)];
/** The ears stand on the head and tip back about their root. */
const EAR_ROOT = [0.67, 0.14];
const EARS = [[0.095, 0.07, -0.01], [0.12, 0.23, -0.03]];

/** @param {How} how @param {number} k @returns {Balls} */
function rabbit(how, k) {
  const back = earsBack(how, k);
  const sin = Math.sin(back);
  const cos = Math.cos(back);
  const ears = EARS.flatMap(([x, y, z]) => both(x, EAR_ROOT[0] + y * cos + z * sin, EAR_ROOT[1] - y * sin + z * cos, 0.09));
  return [...RABBIT, ...ears];
}

/** @type {Balls} */
const MOLE = [[0, 0.28, -0.2, 0.25], [0, 0.28, 0, 0.25], [0, 0.39, -0.42, 0.04], [0, 0.37, 0.17, 0.2],
  [0, 0.32, 0.31, 0.11], [0, 0.35, 0.4, 0.05], ...both(0.29, 0.1, 0.19, 0.1), ...both(0.31, 0.05, 0.27, 0.04),
  ...both(0.17, 0.09, -0.18, 0.09)];

/** @type {Balls} */
const HEDGEHOG = [[0, 0.36, -0.08, 0.35], [0, 0.34, 0.17, 0.19], [0, 0.33, 0.33, 0.1], [0, 0.32, 0.41, 0.04],
  ...both(0.12, 0.07, 0.14, 0.07), ...both(0.13, 0.07, -0.18, 0.07)];
/** Curled up, spines all round. @type {Balls} */
const ROLLED = [[0, 0.36, 0, 0.36]];

/** @param {How} how @param {number} k @returns {Balls} */
function hedgehog(how, k) {
  return how === 'ball' || (how === 'curl' && k >= 0.75) ? ROLLED : HEDGEHOG;
}

/** A first guess for the fox, until the package of his walk measures him. @type {Balls} */
const PIP = [[0, 0.3, 0, 0.26], [0, 0.7, 0.05, 0.27], [0, 0.25, -0.3, 0.13], ...both(0.1, 0.07, 0.08, 0.07)];

/** @type {Partial<Record<import('../../contracts.js').Animal, Balls | ((how: How, k: number, more: More) => Balls)>>} */
const SHAPES = { rabbit, mole: MOLE, hedgehog, pip: PIP };

/** The balls after the body has moved as a whole: squash about the feet, then turn about the pivot, then lift. */
function moved(/** @type {Balls} */ balls, /** @type {import('./gaits/index.js').Root} */ root, /** @type {number} */ pivot) {
  const { y = 0, z = 0, pitch = 0, roll = 0, sx = 1, sy = 1 } = root;
  const [sp, cp, sr, cr] = [Math.sin(pitch), Math.cos(pitch), Math.sin(roll), Math.cos(roll)];
  return /** @type {Balls} */ (balls.map(([bx, by, bz, r]) => {
    const px = bx * sx;
    const py = by * sy - pivot;
    const pz = bz * sx;
    const rx = px * cr - py * sr;
    const ry = px * sr + py * cr;
    return [rx, ry * cp - pz * sp + pivot + y, ry * sp + pz * cp + z, r];
  }));
}

/**
 * @param {import('../../contracts.js').Animal} animal
 * @param {How} [how]
 * @param {number} [k]
 * @param {More} [more] of the pose: `far`, `twist`, `calm`
 * @returns {Balls}
 */
export function ballsOf(animal, how = 'stand', k = 0, more = {}) {
  const shape = SHAPES[animal] ?? ROUND;
  const balls = typeof shape === 'function' ? shape(how, k, more) : shape;
  const gait = gaitOf(animal);
  const root = gait.root?.(how, k, more);
  return root ? moved(balls, root, gait.pivot) : balls;
}
