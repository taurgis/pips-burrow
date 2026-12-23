/** @file Where everybody stands, and how they lean under a finger. */

import { gaitOf } from './gaits/index.js';

/** @typedef {import('../../contracts.js').Layout} Layout */
/** @typedef {import('../../contracts.js').State} State */
/** @typedef {import('../../contracts.js').Pose} Pose */
/** @typedef {import('../../contracts.js').Point} Point */

/** The roof over somebody (`Pose.low`): 1 in the hill, 0 on the grass, and between on the way in. */
export const low = (/** @type {number} */ z) => Math.min(1, Math.max(0, (1 - z) / 0.6));

/** @param {Point} at @returns {Pose} */
export const standAt = ([x, y, z]) => ({ x, y, z, turn: 0, how: 'stand', k: 0, low: low(z) });

/** Where everybody stands in a state. @param {Layout} layout @param {State} state
 *  @param {{ crew?: readonly import('../../contracts.js').Figure[] }} [_options] */
export function restOf(layout, state, _options) {
  /** @type {Map<number, Pose>} */
  const poses = new Map();
  state.spots.forEach((id, spot) => poses.set(id, standAt(layout.spots[spot])));
  state.out.forEach((id, place) => poses.set(id, standAt(layout.outside[place])));
  return poses;
}

/**
 * The poses under a finger that rests on a way in: everybody leans a little, and
 * the one who would come out looks round the corner.
 * @param {Layout} layout @param {import('../../contracts.js').Push} push @param {number} k 0 to 1
 * @param {{ crew?: readonly import('../../contracts.js').Figure[], state: State }} options
 */
export function leanOf(layout, push, k, { crew = [], state }) {
  const poses = restOf(layout, state);
  const spots = [...layout.hill.ways[push.way].spots];
  if (push.side) spots.reverse();
  const mouth = layout.mouths[push.way][1 - push.side];
  spots.forEach((spot, i) => {
    const id = state.spots[spot];
    const pose = /** @type {Pose} */ (poses.get(id));
    const toward = Math.sign(mouth[0] - pose.x);
    const last = i === spots.length - 1;
    // Nobody comes nearer to the one ahead: the last goes furthest.
    const x = pose.x + toward * (last ? 0.3 : 0.08) * k;
    const turn = toward * (last ? 0.55 : 0.3) * k;
    const animal = crew[id]?.animal;
    const stride = animal ? gaitOf(animal).stride : 0;
    poses.set(id, last ? { ...pose, x, turn, how: 'peek', k } : { ...pose, x, turn, far: stride * k * 0.1 });
  });
  return poses;
}
