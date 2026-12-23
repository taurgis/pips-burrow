/**
 * @file The ways that are not made yet: a shaft, a bend, two outside and the
 * queue move in straight lines, through walls and each other. Package MW makes
 * them (docs/plan.md).
 */

import { restOf } from './rest.js';

/** @typedef {import('../../contracts.js').Layout} Layout */
/** @typedef {import('../../contracts.js').Turn} Turn */
/** @typedef {import('../../contracts.js').Pose} Pose */

/** Seconds for going in, moving up and coming out. */
const PARTS_S = [1.4, 1.2, 1.4];

/** @param {Pose} from @param {Pose} to @param {number} k */
function between(from, to, k) {
  const at = (/** @type {number} */ a, /** @type {number} */ b) => a + (b - a) * k;
  return { ...to, x: at(from.x, to.x), y: at(from.y, to.y), z: at(from.z, to.z), how: /** @type {const} */ ('go'), k: 1 };
}

/** @param {number} t @param {number} start @param {number} length */
const share = (t, start, length) => Math.min(1, Math.max(0, (t - start) / length));

/** @param {Layout} layout @param {Turn} turn */
export function roughPlan(layout, turn) {
  const from = restOf(layout, turn.before);
  const to = restOf(layout, turn.state);
  const [a, b, c] = PARTS_S;
  const end = a + b + c;
  const mouth = (/** @type {number} */ side) => {
    const [x, y, z] = layout.mouths[turn.push.way][side];
    return /** @type {Pose} */ ({ x, y, z, turn: 0, how: 'stand', k: 0 });
  };
  return {
    end,
    /** @param {number} t */
    sample(t) {
      /** @type {Map<number, Pose>} */
      const poses = new Map();
      for (const [id, target] of to) {
        const start = from.get(id) ?? target;
        if (id === turn.came) poses.set(id, t < a ? between(start, mouth(turn.push.side), share(t, 0, a)) : between(mouth(turn.push.side), target, share(t, a, b)));
        else if (id === turn.popped) {
          const out = mouth(1 - turn.push.side);
          poses.set(id, t < a + b ? between(start, out, share(t, a, b)) : between(out, target, share(t, a + b, c)));
        } else poses.set(id, between(start, target, share(t, a, b)));
      }
      return { poses, springs: /** @type {[number, number]} */ ([0, 0]) };
    },
    cues: [{ at: 0, cue: /** @type {const} */ ('in') }, { at: a + b, cue: /** @type {const} */ ('pop') }, { at: end, cue: /** @type {const} */ ('land') }],
  };
}
