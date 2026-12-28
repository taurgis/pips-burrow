/**
 * @file The balls of the shelduck for the gap test, turned by the same joints as
 * its figure (shelduck-pose.js). No DOM and no Three.js here.
 */

import { loosened } from 'pips-engine/creatures/loose.js';
import { kept, thinned } from './balls.js';
import {
  frames, JOINTS, neutral, shape, turned,
} from './shelduck-pose.js';

/** @typedef {[number, number, number, number]} Ball */
/** @typedef {[number, number, number]} Triple */

/** Around what is drawn, at rest, by the joint that it moves with. */
const BALLS = /** @type {Record<string, Ball[]>} */ ({
  body: [[0, 0.31, -0.085, 0.175], [0, 0.318, 0.045, 0.162]],
  head: [[0, 0.485, 0.13, 0.082], [0, 0.63, 0.182, 0.127]],
  nose: [[0, 0.578, 0.3, 0.052], [0, 0.57, 0.345, 0.036]],
  wingL: [[0.158, 0.372, 0, 0.07], [0.162, 0.362, -0.08, 0.086], [0.156, 0.355, -0.165, 0.07], [0.146, 0.352, -0.21, 0.042], [0.146, 0.405, -0.2, 0.038]],
  wingR: [[-0.158, 0.372, 0, 0.07], [-0.162, 0.362, -0.08, 0.086], [-0.156, 0.355, -0.165, 0.07], [-0.146, 0.352, -0.21, 0.042], [-0.146, 0.405, -0.2, 0.038]],
  tail: [[0, 0.338, -0.285, 0.062], [0, 0.342, -0.335, 0.045]],
  paw_l: [[0.088, 0.024, 0.06, 0.043], [0.088, 0.024, 0.005, 0.04]],
  paw_r: [[-0.088, 0.024, 0.06, 0.043], [-0.088, 0.024, 0.005, 0.04]],
});

/** A point that moves with `joint`, in the animal's own frame. */
function placed(all, s, /** @type {string} */ joint, /** @type {Triple} */ point) {
  let p = point;
  let name = joint;
  while (name !== 'root') {
    const [, parent, at] = /** @type {[string, string, Triple]} */ (JOINTS.find(([each]) => each === name));
    const { move = [0, 0, 0], turns = [], size = [1, 1, 1] } = all[name] ?? {};
    let own = /** @type {Triple} */ ([(p[0] - at[0]) * size[0], (p[1] - at[1]) * size[1], (p[2] - at[2]) * size[2]]);
    if (name === 'body') {
      own = [own[0] * (1 + s.squash * 0.35), own[1] * (1 - s.squash), own[2] * (1 + s.squash * 0.25)];
    }
    for (const turn of turns) own = turned(own, turn);
    p = [at[0] + move[0] + own[0], at[1] + move[1] + own[1], at[2] + move[2] + own[2]];
    name = parent;
  }
  return p;
}

/** @param {Record<string, number>} s @returns {Ball[]} */
function ballsFor(s) {
  const all = frames(s);
  // A wing that has grown needs balls as much broader.
  const out = Object.entries(BALLS).flatMap(([joint, list]) => list.map(([x, y, z, r]) => (
    /** @type {Ball} */ ([...placed(all, s, joint, [x, y, z]), r * (1 + 0.7 * ((all[joint]?.size?.[2] ?? 1) - 1))]))));
  // The legs: at the joint that bends back and half way down the shin.
  for (const letter of ['l', 'r']) {
    const shin = `shin_${letter}`;
    const [, , at] = /** @type {[string, string, Triple]} */ (JOINTS.find(([each]) => each === shin));
    const { move = [0, 0, 0], aim = [0, -1, 0] } = all[shin];
    const knee = /** @type {Triple} */ ([at[0] + move[0], at[1] + move[1], at[2] + move[2]]);
    out.push([...knee, 0.036]);
    out.push([knee[0] + aim[0] * 0.55, knee[1] + aim[1] * 0.55, knee[2] + aim[2] * 0.55, 0.03]);
  }
  return out;
}

/** Whether one ball says hardly anything that another does not. */
const within = ([x, y, z, r], [ax, ay, az, ar]) => Math.hypot(x - ax, y - ay, z - az) + r <= ar + 0.015;

/** What it does by itself while it stands, as numbers added to the shape. */
const LOOKS = [
  ...[-0.8, -0.4, 0, 0.4, 0.8].map((headYaw) => ({ headYaw })),
  ...[-0.55, -0.28, 0.28, 0.55].map((tailYaw) => ({ tailYaw })),
  // Head down to the ground, also while it looks to one side.
  ...[0.5, 1].flatMap((u) => [-0.8, -0.4, 0, 0.4, 0.8].map((headYaw) => (
    { headYaw, pitch: 0.22 * u, headPitch: 0.3 * u, tailPitch: 0.3 * u }))),
];

/**
 * @param {import('../../contracts.js').How} how @param {number} k
 * @param {{ far?: number, twist?: number, calm?: boolean, loose?: number }} [more]
 * @returns {import('../../contracts.js').Balls}
 */
function ballsOfPose(how, k, {
  far = 0, twist = 0, calm = false, loose = 0,
} = {}) {
  const s = { ...neutral };
  shape(s, {
    x: 0, y: 0, z: 0, turn: 0, how, k: Math.min(1, Math.max(0, k)), far, twist,
  }, {
    t: 0, seed: 0, calm, still: true,
  });
  const out = ballsFor(s);
  if (loose > 0 && !calm) {
    for (const swung of loosened(s, loose)) for (const ball of ballsFor(swung)) if (!out.some((other) => within(ball, other))) out.push(ball);
  }
  if (how !== 'stand' && how !== 'peek') return out;
  for (const look of calm ? [] : LOOKS) {
    if (how === 'peek' && Object.keys(look).join() !== 'headYaw') continue;
    const also = { ...s };
    for (const [key, by] of Object.entries(look)) also[key] += by;
    for (const ball of ballsFor(also)) if (!out.some((other) => within(ball, other))) out.push(ball);
  }
  if (calm) {
    // In calm motion it still looks at the one outside.
    for (const headYaw of [-0.8, -0.4, 0.4, 0.8]) {
      for (const ball of ballsFor({ ...s, headYaw })) if (!out.some((other) => within(ball, other))) out.push(ball);
    }
  }
  return out;
}

export const shelduckBalls = kept((how, k, more) => thinned(ballsOfPose(how, k, more)));
