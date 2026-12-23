/**
 * @file One frame: the state painted or the plan sampled, then what the finger,
 * the party and Pip add to it. It changes nothing.
 */

import { restOf } from '../travel/index.js';

/** @typedef {import('../../contracts.js').Pose} Pose */

/**
 * @param {{ layout: import('../../contracts.js').Layout, crew: readonly import('../../contracts.js').Figure[],
 *           state: import('../../contracts.js').State }} now
 * @param {{ lean: ReturnType<typeof import('./lean.js').createLean>,
 *           move: import('./moves.js').Move|null,
 *           guard: ReturnType<typeof import('./guard.js').createGuard> }} parts
 * @returns {{ poses: Map<number, Pose>, springs: [number, number], hatches: number[] }}
 *   `hatches`: how far each lid of `Layout.hatches` is open, for the idea that draws them
 */
export function frameOf({ layout, crew, state }, { lean, move, guard }) {
  const shut = (layout.hatches ?? []).map(() => 0);
  if (!move) return { poses: lean.poses(layout, state, crew), springs: [0, 0], hatches: shut };
  // Who the plan does not move stands where the push found them.
  const poses = restOf(layout, move.from, { crew });
  const picture = guard.safely('plan', () => move.plan.sample(move.t));
  if (!picture) return { poses: restOf(layout, move.to, { crew }), springs: [0, 0], hatches: shut };
  for (const [id, pose] of picture.poses) poses.set(id, pose);
  return { poses, springs: picture.springs, hatches: picture.hatches ?? shut };
}
