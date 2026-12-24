/**
 * @file The balls of a little one, made from those of its grown-up and its own
 * body plan (little-pose.js), for render/travel/body.js. No DOM and no
 * Three.js here.
 */

import { quadBalls } from './balls.js';
import { onHead } from './little-pose.js';

/** @typedef {import('./balls.js').Spec} Spec */
/** @typedef {import('./balls.js').Ball} Ball */

/** A grown animal's balls, fitted onto the little one. @returns {Spec} */
function littleSpec(/** @type {Spec} */ spec, /** @type {typeof import('./little-pose.js').littleRabbit} */ posed) {
  const { grown, plan, make } = posed;
  const drop = grown.body[1] - plan.body[1];
  const lower = ([x, y, z, r]) => /** @type {Ball} */ ([x, y - drop, z, r]);
  const head = ([x, y, z, r]) => /** @type {Ball} */ ([...onHead([x, y, z], grown, plan, make), r * make.head]);
  /** An ear is scaled about its root on top of the head. */
  const ear = (ball) => {
    const [x, y, z, r] = head(ball);
    if (!plan.earL) return /** @type {Ball} */ ([x, y, z, r]);
    const [ex, ey, ez] = plan.earL;
    const wide = make.ears ** 0.5;
    return /** @type {Ball} */ ([ex + (x - ex) * wide, ey + (y - ey) * make.ears, ez + (z - ez) * wide, r * wide]);
  };
  const paw = ([x, y, z, r]) => /** @type {Ball} */ ([x * make.paws, y * make.paws, z * make.paws, r * make.paws]);
  const [, top, front] = plan.head;
  return {
    body: spec.body.map(lower),
    rump: (spec.rump ?? []).map(lower),
    tail: (spec.tail ?? []).map(lower),
    // and the down on its crown
    head: [...spec.head.map(head), [0, top + 0.2 * make.head, front, 0.07]],
    ear: (spec.ear ?? []).map(ear),
    front: spec.front.map(paw),
    hind: spec.hind.map(paw),
    leg: spec.leg * 1.12,
    ball: spec.ball,
    // It also tilts its head, curious.
    looks: [...spec.looks ?? [], { headRoll: 0.2 }, { headRoll: -0.2 }],
  };
}

/**
 * The balls of a little one in its own size of one, before it is moved as a
 * whole and made small (body.js does both).
 * @param {typeof import('./little-pose.js').littleRabbit} posed @param {Spec} grownSpec
 */
export function littleBalls(posed, grownSpec) {
  const { animal, make } = posed;
  return {
    animal: /** @type {import('../../contracts.js').Animal} */ (animal),
    size: make.size,
    balls: quadBalls(/** @type {any} */ (animal), posed, littleSpec(grownSpec, posed)),
  };
}
