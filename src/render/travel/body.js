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

import { quadBalls } from '../figures/balls.js';
import * as hedgehogPose from '../figures/hedgehog-pose.js';
import * as molePose from '../figures/mole-pose.js';
import * as rabbitPose from '../figures/rabbit-pose.js';
import { gaitOf } from './gaits/index.js';
import { pipBalls } from './gaits/pip.js';

/** @typedef {import('../../contracts.js').Balls} Balls */
/** @typedef {import('../../contracts.js').How} How */
/** @typedef {import('./gaits/index.js').More} More */

/** For an animal whose package has not made its own yet: one round body. @type {Balls} */
const ROUND = [[0, 0.36, 0, 0.36]];

/* Rabbit, mole and hedgehog: balls around their shapes at rest, which follow
 * the figure's own numbers in every pose (render/figures/balls.js). */

const rabbit = quadBalls('rabbit', rabbitPose, {
  body: [[0, 0.285, -0.115, 0.22], [0, 0.285, 0.07, 0.175]],
  tail: [[0, 0.33, -0.335, 0.085]],
  head: [[0, 0.52, 0.165, 0.19], [0, 0.48, 0.3, 0.06]],
  ear: [[0.09, 0.7, 0.104, 0.08], [0.1, 0.79, 0.1, 0.082], [0.108, 0.88, 0.098, 0.067]],
  front: [[0, 0.052, 0.015, 0.072]],
  hind: [[0, 0.047, 0.005, 0.066], [0, 0.053, 0.095, 0.072]],
  leg: 0.07,
  looks: [-0.8, -0.4, 0, 0.4, 0.8].flatMap((headYaw) => [{ headYaw }, { headYaw, earL: 0.34, earR: 0.34 }]),
});

const mole = quadBalls('mole', molePose, {
  body: [[0, 0.275, -0.17, 0.235], [0, 0.275, 0, 0.24]],
  tail: [[0, 0.355, -0.37, 0.06]],
  head: [[0, 0.325, 0.15, 0.19], [0, 0.295, 0.3, 0.092], [0, 0.305, 0.385, 0.05], [0.09, 0.395, 0.29, 0.048], [-0.09, 0.395, 0.29, 0.048]],
  front: [[0.022, 0.066, 0.005, 0.09], [0.06, 0.046, 0.075, 0.064]],
  hind: [[0, 0.056, 0.015, 0.075]],
  leg: 0.075,
  looks: [-0.8, -0.4, 0, 0.4, 0.8].flatMap((headYaw) => [{ headYaw }, { headYaw, headPitch: -0.22 }]),
});

const hedgehog = quadBalls('hedgehog', hedgehogPose, {
  body: [[0, 0.36, -0.08, 0.345]],
  head: [[0, 0.29, 0.15, 0.165], [0, 0.275, 0.31, 0.09], [0, 0.28, 0.385, 0.056], [0.12, 0.405, 0.13, 0.055], [-0.12, 0.405, 0.13, 0.055]],
  front: [[0, 0.045, 0.018, 0.062]],
  hind: [[0, 0.045, 0.018, 0.062]],
  leg: 0.055,
  ball: 0.345,
  looks: [-0.8, -0.4, 0, 0.4, 0.8].flatMap((headYaw) => [{ headYaw }, { headYaw, headPitch: 0.34, headDrop: 0.035 }]),
});

/** @type {Partial<Record<import('../../contracts.js').Animal, Balls | ((how: How, k: number, more: More) => Balls)>>} */
const SHAPES = { rabbit, mole, hedgehog, pip: pipBalls };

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
