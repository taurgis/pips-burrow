/**
 * @file The balls of an animal on four legs, from the same numbers that its
 * figure is drawn with (quad-pose.js), so that they follow every bend of it.
 * For render/travel/body.js: no DOM and no Three.js here.
 *
 * A `Spec` gives balls `[x, y, z, r]` around what is drawn, at rest and in the
 * animal's frame, sorted by the joint that they move with. The places are in the
 * frame before the body moves as a whole (body.js does that), so a paw that
 * stands on the floor is moved back first and ends up where it stands.
 */

import { gaitOf } from '../travel/gaits/index.js';
import { clamp01 } from './motion.js';
import {
  FEET, neutralOf, pawFloor, pawPitch,
} from './quad-pose.js';

/** @typedef {import('../../contracts.js').Balls} Balls */
/** @typedef {[number, number, number, number]} Ball */
/** @typedef {[number, number, number]} Triple */

/** How far under its feet a ball may reach. */
const SUNK = 0.019;
/**
 * `head`: with the head. `ear`: with the left ear, the right one is its mirror.
 * `front`, `hind`: around a paw, from its place on the floor, for the left one.
 * `leg`: the radius of a ball half way up a leg. `ball`: its radius curled up.
 * `looks`: what it does by itself while it stands, as numbers added to the shape.
 * @typedef {{ body: Ball[], rump?: Ball[], head: Ball[], tail?: Ball[], ear?: Ball[], front: Ball[], hind: Ball[],
 *   leg: number, ball?: number, looks?: Record<string, number>[] }} Spec
 */
/**
 * @typedef {{ plan: import('./quad-pose.js').Plan, shape(s: Record<string, number>,
 *   pose: import('../../contracts.js').Pose, m: import('./motion.js').Moment): void }} Posed
 */

/** A turn about z, then x, then y, as three.js does for the order 'YXZ'. */
export function turned([x, y, z], ax, ay, az) {
  const x1 = x * Math.cos(az) - y * Math.sin(az);
  const y1 = x * Math.sin(az) + y * Math.cos(az);
  const y2 = y1 * Math.cos(ax) - z * Math.sin(ax);
  const z2 = y1 * Math.sin(ax) + z * Math.cos(ax);
  return /** @type {Triple} */ ([x1 * Math.cos(ay) + z2 * Math.sin(ay), y2, -x1 * Math.sin(ay) + z2 * Math.cos(ay)]);
}

const plus = (a, b) => /** @type {Triple} */ ([a[0] + b[0], a[1] + b[1], a[2] + b[2]]);
const minus = (a, b) => /** @type {Triple} */ ([a[0] - b[0], a[1] - b[1], a[2] - b[2]]);
const mix = (a, b, t) => /** @type {Triple} */ ([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]);

/** A place of the body as it stands, as the whole body's move would put it. */
export function moved([x, y, z], s) {
  const py = y * s.rsy - s.pivot;
  const rx = x * s.rsx * Math.cos(s.rroll) - py * Math.sin(s.rroll);
  const ry = x * s.rsx * Math.sin(s.rroll) + py * Math.cos(s.rroll);
  const pz = z * s.rsx;
  return /** @type {Triple} */ ([
    rx, ry * Math.cos(s.rpitch) - pz * Math.sin(s.rpitch) + s.pivot + s.ry,
    ry * Math.sin(s.rpitch) + pz * Math.cos(s.rpitch) + s.rz,
  ]);
}

/** A place on the floor's frame, moved back by how the whole body moves. */
export function unmoved([x, y, z], s) {
  const py = y - s.pivot - s.ry;
  const pz = z - s.rz;
  const ry = py * Math.cos(s.rpitch) + pz * Math.sin(s.rpitch);
  const sz = -py * Math.sin(s.rpitch) + pz * Math.cos(s.rpitch);
  const sx = x * Math.cos(s.rroll) + ry * Math.sin(s.rroll);
  const sy = -x * Math.sin(s.rroll) + ry * Math.cos(s.rroll);
  return /** @type {Triple} */ ([sx / s.rsx, (sy + s.pivot) / s.rsy, sz / s.rsx]);
}

/**
 * The balls of one set of numbers; with `headOnly` those that a look of the head moves.
 * @param {Posed['plan']} plan @param {Spec} spec @param {Record<string, number>} s
 */
export function ballsFor(plan, spec, s, headOnly = false) {
  const left = 1 - s.shrink;
  const scale = [(1 + s.squash * 0.35 - (s.long ?? 0) * 0.3) * left, (1 - s.squash - (s.long ?? 0) * 0.4) * left, (1 + s.squash * 0.25 + (s.long ?? 0)) * left];
  const bodyAt = plus(plan.body, [0, s.bob, s.fwd]);
  /** A place that moves with the body. */
  const onBody = (p) => {
    const d = minus(p, plan.body);
    return plus(bodyAt, turned([d[0] * scale[0], d[1] * scale[1], d[2] * scale[2]], s.pitch, s.yaw, s.roll));
  };
  const headAt = plus(plan.head, [0, -s.headDrop, s.headFwd]);
  // Only the back is drawn out: the head keeps its shape (quad.js).
  const long = s.long ?? 0;
  const round = ([x, y, z]) => /** @type {Triple} */ ([x / (1 - long * 0.3), y / (1 - long * 0.4), z / (1 + long)]);
  const onHead = (p) => onBody(plus(headAt, turned(round(minus(p, plan.head)), s.headPitch, s.headYaw, s.headRoll)));

  /** @type {Ball[]} */
  const out = [];
  const add = (at, r) => {
    if (r <= 0.005) return;
    // No ball reaches under the floor, where the whole body has moved it.
    const real = moved(at, s);
    const low = r - SUNK;
    const [x, y, z] = real[1] < low ? unmoved([real[0], low, real[2]], s) : at;
    out.push([x, y, z, r]);
  };
  /** A place of the hind end, which moves along the back. */
  const onRump = (p) => onBody(plus(p, [0, s.rumpY, s.rumpZ]));
  for (const [x, y, z, r] of headOnly ? [] : spec.body) add(onBody([x, y, z]), r * left);
  for (const [x, y, z, r] of headOnly ? [] : spec.rump ?? []) add(onRump([x, y, z]), r * left);
  for (const [x, y, z, r] of headOnly ? [] : spec.tail ?? []) {
    const at = plus(plan.tail, turned(minus([x, y, z], plan.tail), s.tailPitch, s.tailYaw, 0));
    add(onRump(at), r * left);
  }
  for (const [x, y, z, r] of spec.head) add(onHead([x, y, z]), r * left);
  for (const [x, y, z, r] of spec.ear ?? []) {
    for (const [side, root, spread] of /** @type {const} */ ([[1, plan.earL, -s.earL], [-1, plan.earR, s.earR]])) {
      add(onHead(plus(root, turned(minus([x * side, y, z], root), -s.earBack, 0, spread))), r * left);
    }
  }
  for (const foot of headOnly ? [] : FEET) {
    const front = foot[0] === 'f';
    const side = foot[1] === 'l' ? 1 : -1;
    const at = /** @type {Triple} */ ([s[`${foot}x`], s[`${foot}y`], s[`${foot}z`]]);
    // Where quad.js puts the paw: planted, or carried along; never into the floor.
    const real = mix(at, moved(onBody(at), s), s.carry);
    real[1] = Math.max(real[1], pawFloor(plan, s, foot));
    let paw = unmoved(real, s);
    if (s.shrink > 0) paw = mix(paw, unmoved([0, plan.ball.y, 0], s), s.shrink);
    // Its own pitch, then as much of the body's turns as it is carried. body.js turns
    // everything by the whole body's move, so that part is taken off here.
    const own = front ? s.frontPitch : s.hindPitch;
    const along = pawPitch(s, foot) - own - s.rpitch;
    const about = s.carry * s.yaw;
    const over = s.carry * s.roll - s.rroll * (1 - s.carry);
    const shaped = (p) => plus(paw, turned(turned(p, own, 0, 0), along, about, over));
    for (const [x, y, z, r] of front ? spec.front : spec.hind) {
      add(shaped([x * side * left, y * left, z * left]), r * left);
    }
    const ankle = shaped([0, plan.ankle * left, 0]);
    add(mix((front ? onBody : onRump)(plan.hips[foot]), ankle, 0.5), spec.leg * left);
  }
  if (spec.ball && !headOnly) add(unmoved([0, plan.ball.y + s.bob, 0], s), spec.ball * s.ball);
  return /** @type {Balls} */ (out);
}

/** Whether one ball says hardly anything that another does not. */
const within = ([x, y, z, r], [ax, ay, az, ar]) => Math.hypot(x - ax, y - ay, z - az) + r <= ar + 0.015;

/**
 * The list without the balls that stick out of a larger one by less than
 * `slack`: fewer of them to measure, in the gap test. What that leaves uncovered
 * is held by the test of the drawn vertices, as everything is.
 * @param {Balls} balls @returns {Balls}
 */
export function thinned(balls, slack = 0.015) {
  /** @type {[number, number, number, number][]} */
  const out = [];
  for (const ball of [...balls].sort((a, b) => b[3] - a[3])) {
    const [x, y, z, r] = ball;
    if (!out.some(([ax, ay, az, ar]) => Math.hypot(x - ax, y - ay, z - az) + r <= ar + slack)) out.push(ball);
  }
  return /** @type {Balls} */ (out);
}

/** @typedef {(how: import('../../contracts.js').How, k: number,
 *             more?: { far?: number, twist?: number, calm?: boolean }) => Balls} BallsOfPose */

/** How many answers are kept: the gap test asks for the same one again and again. */
const KEPT = 2000;

/**
 * The same answers as `make` gives, each one made only once. The list may be the
 * same one as last time: read it, do not change it.
 * @param {BallsOfPose} make
 * @returns {BallsOfPose}
 */
export function kept(make) {
  /** @type {Map<string, Balls>} */
  const made = new Map();
  return (how, k, more = {}) => {
    const key = `${how} ${k} ${more.far ?? 0} ${more.twist ?? 0} ${Boolean(more.calm)}`;
    let balls = made.get(key);
    if (!balls) {
      balls = make(how, k, more);
      if (made.size >= KEPT) made.clear();
      made.set(key, balls);
    }
    return balls;
  };
}

/**
 * The balls of an animal in any pose, as body.js asks for them.
 * @param {import('../../contracts.js').Animal} animal @param {Posed} posed @param {Spec} spec
 */
export function quadBalls(animal, posed, spec) {
  const rest = neutralOf(posed.plan);
  /**
   * @param {import('../../contracts.js').How} how @param {number} k
   * @param {{ far?: number, twist?: number, calm?: boolean }} [more]
   */
  return kept((how, k, { far = 0, twist = 0, calm = false } = {}) => {
    const s = { ...rest };
    const pose = {
      x: 0, y: 0, z: 0, turn: 0, how, k: clamp01(k), far, twist,
    };
    posed.shape(s, pose, {
      t: 0, seed: 0, calm, still: true,
    });
    s.pivot = gaitOf(animal).pivot;
    const balls = ballsFor(posed.plan, spec, s);
    // Standing, it also turns its head and ears, and looks at the one outside.
    if (how !== 'stand' && how !== 'peek') return balls;
    for (const look of spec.looks ?? []) {
      const also = { ...s };
      // Peeking it only looks; the rest it does while it stands and waits.
      const does = how === 'peek' ? { headYaw: look.headYaw ?? 0 } : look;
      for (const [key, by] of Object.entries(does)) also[key] += by;
      for (const ball of ballsFor(posed.plan, spec, also, true)) {
        if (!balls.some((other) => within(ball, other))) balls.push(ball);
      }
    }
    return balls;
  });
}
