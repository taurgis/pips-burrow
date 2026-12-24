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
import * as badgerPose from '../figures/badger-pose.js';
import { chainBalls } from '../figures/chain.js';
import { batBalls } from '../figures/bat-balls.js';
import { littleBalls } from '../figures/little-balls.js';
import { littleHedgehog, littleMole, littleRabbit, PACE } from '../figures/little-pose.js';
import * as hedgehogPose from '../figures/hedgehog-pose.js';
import * as molePose from '../figures/mole-pose.js';
import * as mousePose from '../figures/mouse-pose.js';
import * as otterPose from '../figures/otter-pose.js';
import * as rabbitPose from '../figures/rabbit-pose.js';
import { shelduckBalls } from '../figures/shelduck-balls.js';
import * as toadPose from '../figures/toad-pose.js';
import * as squirrelPose from '../figures/squirrel-pose.js';
import { gaitOf } from './gaits/index.js';
import { pipBalls } from './gaits/pip.js';

/** @typedef {import('../../contracts.js').Balls} Balls */
/** @typedef {import('../../contracts.js').How} How */
/** @typedef {import('./gaits/index.js').More} More */

/** For an animal whose package has not made its own yet: one round body. @type {Balls} */
const ROUND = [[0, 0.36, 0, 0.36]];

/* Rabbit, mole and hedgehog: balls around their shapes at rest, which follow
 * the figure's own numbers in every pose (render/figures/balls.js). */

/** @type {import('../figures/balls.js').Spec} */
const RABBIT = {
  body: [[0, 0.285, 0.07, 0.175]],
  rump: [[0, 0.285, -0.115, 0.22]],
  tail: [[0, 0.33, -0.335, 0.085]],
  head: [[0, 0.52, 0.165, 0.19], [0, 0.48, 0.3, 0.06]],
  ear: [[0.09, 0.7, 0.104, 0.08], [0.1, 0.79, 0.1, 0.082], [0.108, 0.88, 0.098, 0.067]],
  front: [[0, 0.052, 0.015, 0.072]],
  hind: [[0, 0.047, 0.005, 0.066], [0, 0.053, 0.095, 0.072]],
  leg: 0.07,
  looks: [-0.8, -0.4, 0, 0.4, 0.8].flatMap((headYaw) => [{ headYaw }, { headYaw, earL: 0.34, earR: 0.34 }]),
};
const rabbit = quadBalls('rabbit', rabbitPose, RABBIT);

/** @type {import('../figures/balls.js').Spec} */
const MOLE = {
  body: [[0, 0.275, -0.17, 0.235], [0, 0.275, 0, 0.24]],
  tail: [[0, 0.355, -0.37, 0.06]],
  head: [[0, 0.325, 0.15, 0.19], [0, 0.295, 0.3, 0.092], [0, 0.305, 0.385, 0.05], [0.09, 0.395, 0.29, 0.048], [-0.09, 0.395, 0.29, 0.048]],
  front: [[0.022, 0.066, 0.005, 0.09], [0.06, 0.046, 0.075, 0.064]],
  hind: [[0, 0.056, 0.015, 0.075]],
  leg: 0.075,
  looks: [-0.8, -0.4, 0, 0.4, 0.8].flatMap((headYaw) => [{ headYaw }, { headYaw, headPitch: -0.22 }]),
};
const mole = quadBalls('mole', molePose, MOLE);

/** @type {import('../figures/balls.js').Spec} */
const HEDGEHOG = {
  body: [[0, 0.36, -0.08, 0.345]],
  head: [[0, 0.29, 0.15, 0.165], [0, 0.275, 0.31, 0.09], [0, 0.28, 0.385, 0.056], [0.12, 0.405, 0.13, 0.055], [-0.12, 0.405, 0.13, 0.055]],
  front: [[0, 0.045, 0.018, 0.062]],
  hind: [[0, 0.045, 0.018, 0.062]],
  leg: 0.055,
  ball: 0.345,
  looks: [-0.8, -0.4, 0, 0.4, 0.8].flatMap((headYaw) => [{ headYaw }, { headYaw, headPitch: 0.34, headDrop: 0.035 }]),
};
const hedgehog = quadBalls('hedgehog', hedgehogPose, HEDGEHOG);

const LOOKS = [-0.8, -0.4, 0, 0.4, 0.8];

/* Toad, mouse and badger, in the same way. */

// The thighs swing back in a hop: their balls lie where they are folded and where they are stretched.
const toad = quadBalls('toad', toadPose, {
  body: [[0.07, 0.215, -0.08, 0.195], [-0.07, 0.215, -0.08, 0.195], [0, 0.21, -0.17, 0.18], [0.14, 0.32, 0.0, 0.09], [-0.14, 0.32, 0.0, 0.09],
    ...[1, -1].flatMap((side) => /** @type {[number, number, number, number][]} */ ([
      [0.21 * side, 0.15, -0.06, 0.092], [0.2 * side, 0.14, -0.16, 0.09], [0.19 * side, 0.11, -0.3, 0.075],
      [0.29 * side, 0.13, -0.18, 0.09], [0.242 * side, 0.175, -0.28, 0.072]]))],
  head: [[0.06, 0.265, 0.13, 0.15], [-0.06, 0.265, 0.13, 0.15], [0, 0.23, 0.2, 0.14],
    [0.11, 0.385, 0.195, 0.085], [-0.11, 0.385, 0.195, 0.085]],
  front: [[0, 0.045, 0.02, 0.07], [-0.03, 0.04, 0.06, 0.05]],
  hind: [[0, 0.045, 0, 0.066], [0.045, 0.04, 0.08, 0.058]],
  leg: 0.068,
  looks: LOOKS.map((headYaw) => ({ headYaw })),
});

/** @type {Parameters<typeof quadBalls>[2]} */
const mouseSpec = {
  body: [[0, 0.18, -0.11, 0.158], [0, 0.18, 0.02, 0.132], [0.09, 0.15, -0.11, 0.08], [-0.09, 0.15, -0.11, 0.08]],
  tail: [[0, 0.135, -0.27, 0.045], [0, 0.09, -0.33, 0.042], [0, 0.095, -0.385, 0.042], [0, 0.155, -0.4, 0.042], [0.01, 0.23, -0.395, 0.042]],
  head: [[0, 0.268, 0.13, 0.124], [0, 0.248, 0.23, 0.078], [0, 0.252, 0.29, 0.042],
    [0.09, 0.245, 0.25, 0.062], [-0.09, 0.245, 0.25, 0.062]],
  ear: [[0.11, 0.39, 0.09, 0.087]],
  front: [[0, 0.03, 0.012, 0.047]],
  hind: [[0, 0.028, 0.005, 0.045], [0, 0.028, 0.075, 0.045]],
  leg: 0.042,
  looks: LOOKS.map((headYaw) => ({ headYaw, tailYaw: headYaw * 0.15 })),
};
const mouseStill = quadBalls('mouse', mousePose, mouseSpec);
// Washing and waving it sits up: balls for moments of those, which a standing mouse also takes.
const mouseSits = quadBalls('mouse', {
  plan: mousePose.plan,
  shape: (s, pose) => mousePose.wash(s, pose.k ?? 0),
}, mouseSpec);
const WASHING = [0.05, 0.09, 0.14, 0.23, 0.32, 0.41, 0.5, 0.56, 0.62, 0.68, 0.75, 0.82, 0.88, 0.93, 0.97];
/** @type {Map<string, Balls>} */
const washed = new Map();
/** @param {How} how @param {number} k @param {More} [more] */
function mouse(how, k, more = {}) {
  const balls = mouseStill(how, k, more);
  if (how !== 'stand' || more.calm) return balls;
  if (!washed.has('all')) {
    washed.set('all', thinned(WASHING.flatMap((at) => mouseSits('stand', at)).map(([x, y, z, r]) => [x, y, z, Math.max(r, Math.min(r + 0.008, y + 0.019))])));
  }
  return thinned([...balls, ...(/** @type {Balls} */ (washed.get('all')))]);
}

const badger = quadBalls('badger', badgerPose, {
  body: [[0.07, 0.31, -0.1, 0.22], [-0.07, 0.31, -0.1, 0.22], [0, 0.3, -0.18, 0.21], [0, 0.31, 0.0, 0.21], [0, 0.265, -0.1, 0.19]],
  tail: [[0, 0.33, -0.385, 0.058]],
  head: [[0, 0.345, 0.19, 0.163], [0, 0.32, 0.32, 0.105], [0.092, 0.39, 0.33, 0.045], [-0.092, 0.39, 0.33, 0.045],
    [0, 0.305, 0.385, 0.064], [0, 0.243, 0.32, 0.075], [0, 0.22, 0.37, 0.045]],
  ear: [[0.117, 0.475, 0.15, 0.055]],
  front: [[0, 0.05, 0.01, 0.075], [0, 0.04, 0.07, 0.06]],
  hind: [[0, 0.05, 0.015, 0.078]],
  leg: 0.085,
  looks: LOOKS.flatMap((headYaw) => [{ headYaw }, { headYaw, headPitch: -0.3 }, { headYaw, headPitch: 0.3, headDrop: 0.02 }]),
});

/** Without those that another one holds nearly whole. @param {Balls} balls @returns {Balls} */
function thinned(balls) {
  /** @type {Balls} */
  const kept = [];
  for (const [x, y, z, r] of [...balls].sort((a, b) => b[3] - a[3])) {
    if (!kept.some(([ax, ay, az, ar]) => Math.hypot(x - ax, y - ay, z - az) + r <= ar + 0.02)) kept.push([x, y, z, r]);
  }
  return kept;
}

/* The squirrel's tail is three joints of its own (chain.js). It also sits up while it waits. */
const squirrel = chainBalls('squirrel', squirrelPose, {
  body: [[0, 0.275, 0.042, 0.135]],
  rump: [[0, 0.235, -0.085, 0.163]],
  head: [[0, 0.452, 0.152, 0.148], [0, 0.425, 0.265, 0.066]],
  ear: [[0.102, 0.597, 0.116, 0.064], [0.13, 0.678, 0.112, 0.056]],
  front: [[0, 0.03, 0.012, 0.052]],
  hind: [[0, 0.032, 0.005, 0.055], [0, 0.032, 0.085, 0.055]],
  leg: 0.07,
  looks: [-0.8, -0.4, 0, 0.4, 0.8].map((headYaw) => ({ headYaw })),
}, {
  tail: [[0, 0.285, -0.255, 0.09], [0, 0.355, -0.28, 0.1]],
  tail2: [[0, 0.47, -0.318, 0.122], [0, 0.575, -0.312, 0.128]],
  tail3: [[0, 0.678, -0.262, 0.118], [0, 0.722, -0.172, 0.092]],
}, [0.5, 1].map((u) => (s) => squirrelPose.sitUp(s, u)));

/* The otter has a back that arches and a tail of three joints. It also stands up while it waits. */
const otter = chainBalls('otter', otterPose, {
  body: [[0, 0.232, 0.07, 0.148]],
  head: [[0, 0.34, 0.165, 0.12], [0, 0.44, 0.232, 0.142], [0, 0.41, 0.335, 0.09], [0.098, 0.4, 0.36, 0.056], [-0.098, 0.4, 0.36, 0.056]],
  ear: [[0.124, 0.515, 0.2, 0.046]],
  front: [[0, 0.03, 0.02, 0.064]],
  hind: [[0, 0.03, 0.02, 0.075]],
  leg: 0.06,
  looks: [-0.8, -0.4, 0, 0.4, 0.8].map((headYaw) => ({ headYaw })),
}, {
  mid: [[0, 0.218, -0.035, 0.14]],
  rump: [[0, 0.212, -0.135, 0.145]],
  tail: [[0.005, 0.175, -0.24, 0.09], [0.025, 0.15, -0.286, 0.085]],
  tail2: [[0.035, 0.122, -0.305, 0.07], [0.068, 0.095, -0.34, 0.065]],
  tail3: [[0.095, 0.068, -0.338, 0.05], [0.142, 0.058, -0.328, 0.044]],
}, [
  ...[0.4, 0.7, 1].map((u) => (/** @type {Record<string, number>} */ s) => otterPose.standUp(s, u)),
  // The wag of its tail.
  ...[-0.2, 0.2].map((by) => (/** @type {Record<string, number>} */ s) => { s.sway += by; }),
]);

/** @type {Partial<Record<import('../../contracts.js').Animal, Balls | ((how: How, k: number, more: More) => Balls)>>} */
const SHAPES = {
  rabbit, mole, hedgehog, toad, mouse, badger, bat: batBalls, pip: pipBalls, squirrel, otter, shelduck: shelduckBalls,
};

/** The little ones: balls in their own size of one, and how small they are. */
const LITTLE = {
  rabbit: littleBalls(littleRabbit, RABBIT),
  mole: littleBalls(littleMole, MOLE),
  hedgehog: littleBalls(littleHedgehog, HEDGEHOG),
};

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

/** The balls of a little one: its family moves it, over more rounds of its legs, and it is made small. */
function littleOnes(/** @type {typeof LITTLE.rabbit} */ { animal, size, balls }, /** @type {How} */ how, /** @type {number} */ k, /** @type {More} */ more) {
  const gait = gaitOf(animal);
  const root = gait.root?.(how, k, { ...more, far: (more.far ?? 0) / size / PACE });
  const own = balls(how, k, more);
  return /** @type {Balls} */ ((root ? moved(own, root, gait.pivot) : own).map(([x, y, z, r]) => [x * size, y * size, z * size, r * size]));
}

/**
 * @param {import('../../contracts.js').Animal | 'little rabbit' | 'little mole' | 'little hedgehog'} animal
 * @param {How} [how]
 * @param {number} [k]
 * @param {More & { little?: boolean, low?: number }} [more] of the pose: `far`, `twist`, `calm`, `low`; `little` for a little one
 * @returns {Balls}
 */
export function ballsOf(animal, how = 'stand', k = 0, more = {}) {
  const small = animal.startsWith('little ') ? animal.slice(7) : more.little && animal;
  if (small && LITTLE[small]) return littleOnes(LITTLE[small], how, k, more);
  const name = /** @type {import('../../contracts.js').Animal} */ (animal);
  const shape = SHAPES[name] ?? ROUND;
  const balls = typeof shape === 'function' ? shape(how, k, more) : shape;
  const gait = gaitOf(name);
  const root = gait.root?.(how, k, more);
  return root ? moved(balls, root, gait.pivot) : balls;
}
