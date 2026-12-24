/**
 * @file Joints beyond those of the body plan of quad.js: a tail in pieces, a back
 * that arches. A pose file says where each one is as plain numbers (`Extras`);
 * the figure bends its bones with them (chain-bend.js) and the balls of the gap
 * test are turned the very same way, so the two never disagree. No Three.js here.
 */

import { kept, quadBalls, thinned } from './balls.js';
import { neutralOf } from './quad-pose.js';

/** @typedef {[number, number, number]} Triple */
/** @typedef {[number, number, number, number]} Ball */
/** A joint moved by `move`, then turned about its own place, one turn after the other; `size` draws it and
 *  what hangs on it smaller or larger, about its place.
 *  @typedef {{ move?: Triple, turns?: ['x'|'y'|'z', number][], size?: number }} Frame */
/** `joints`: `[name, parent, place at rest]`, parents first; `body` is the one they start from.
 *  @typedef {{ joints: [string, string, Triple][], frames(s: Record<string, number>): Record<string, Frame> }} Extras */
/** @typedef {import('./balls.js').Posed & { extras: Extras }} Posed */

/** One turn of a point about the origin. */
function turned([x, y, z], [axis, a]) {
  const c = Math.cos(a);
  const s = Math.sin(a);
  if (axis === 'x') return /** @type {Triple} */ ([x, y * c - z * s, y * s + z * c]);
  if (axis === 'y') return /** @type {Triple} */ ([x * c + z * s, y, -x * s + z * c]);
  return /** @type {Triple} */ ([x * c - y * s, x * s + y * c, z]);
}

/** Where a point that moves with `joint` is, as the body at rest sees it. */
function onChain(/** @type {Extras} */ extras, frames, joint, /** @type {Triple} */ point) {
  let p = point;
  let name = joint;
  while (name !== 'body') {
    const found = extras.joints.find(([each]) => each === name);
    if (!found) throw new Error(`no joint ${name}`);
    const [, parent, at] = found;
    const { move = [0, 0, 0], turns = [], size = 1 } = frames[name] ?? {};
    let own = /** @type {Triple} */ ([(p[0] - at[0]) * size, (p[1] - at[1]) * size, (p[2] - at[2]) * size]);
    for (const turn of turns) own = turned(own, turn);
    p = [at[0] + move[0] + own[0], at[1] + move[1] + own[1], at[2] + move[2] + own[2]];
    name = parent;
  }
  return p;
}

/** How large a joint is drawn, with all that it hangs on. */
function sizeOf(/** @type {Extras} */ extras, frames, joint) {
  let size = 1;
  for (let name = joint; name !== 'body';) {
    size *= frames[name]?.size ?? 1;
    name = extras.joints.find(([each]) => each === name)?.[1] ?? 'body';
  }
  return size;
}

/** Whether one ball says hardly anything that another does not. */
const within = ([x, y, z, r], [ax, ay, az, ar]) => Math.hypot(x - ax, y - ay, z - az) + r <= ar + 0.015;

/**
 * The balls of an animal with extra joints, in any pose, as body.js asks for them.
 * `stages`: what it also does by itself while it stands, each as a change to the
 * shape; the balls cover all of them.
 * @param {import('../../contracts.js').Animal} animal @param {Posed} posed
 * @param {import('./balls.js').Spec} spec @param {Record<string, Ball[]>} chain balls on the extra joints
 * @param {((s: Record<string, number>) => void)[]} [stages]
 */
export function chainBalls(animal, posed, spec, chain, stages = []) {
  const rest = neutralOf(posed.plan);
  const variants = [posed, ...stages.map((stage) => ({
    ...posed,
    shape(s, pose, m) {
      posed.shape(s, pose, m);
      stage(s);
    },
  }))].map((variant) => ({
    variant,
    base: quadBalls(animal, variant, spec),
  }));
  /**
   * @param {import('../../contracts.js').How} how @param {number} k
   * @param {{ far?: number, twist?: number, calm?: boolean }} [more]
   */
  return kept((how, k, more = {}) => {
    const { far = 0, twist = 0, calm = false } = more;
    /** @type {Ball[]} */
    const out = [];
    const add = (balls) => {
      for (const ball of balls) if (!out.some((other) => within(ball, other))) out.push(ball);
    };
    for (const [i, { variant, base }] of variants.entries()) {
      // The stages are things of standing about; in calm motion there are none.
      if (i && (how !== 'stand' || calm)) break;
      add(base(how, k, more));
      const s = { ...rest };
      variant.shape(s, {
        x: 0, y: 0, z: 0, turn: 0, how, k: Math.min(1, Math.max(0, k)), far, twist,
      }, {
        t: 0, seed: 0, calm, still: true,
      });
      const frames = posed.extras.frames(s);
      const points = Object.entries(chain).flatMap(([joint, list]) => list.map(([x, y, z, r]) => (
        /** @type {Ball} */ ([...onChain(posed.extras, frames, joint, [x, y, z]), r * sizeOf(posed.extras, frames, joint)]))));
      // The same body moves them, so they are only one more part of it.
      add(quadBalls(animal, variant, {
        body: points, head: [], front: [], hind: [], leg: 0,
      })(how, k, more));
    }
    return thinned(/** @type {import('../../contracts.js').Balls} */ (out));
  });
}
