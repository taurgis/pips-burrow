/** @file Where everybody stands, and how they lean under a finger. */

import { crewOf } from '../../shared/hill.js';
import { gaitOf } from './gaits/index.js';

/** @typedef {import('../../contracts.js').Layout} Layout */
/** @typedef {import('../../contracts.js').State} State */
/** @typedef {import('../../contracts.js').Pose} Pose */
/** @typedef {import('../../contracts.js').Point} Point */
/** @typedef {readonly import('../../contracts.js').Figure[]} Crew */

/** The roof over somebody (`Pose.low`): 1 in the hill, 0 in the open, and between on the way in. On top
 *  of the hill there is none. */
export function low(/** @type {Layout} */ layout, /** @type {number} */ y, /** @type {number} */ z) {
  const top = layout.mouths.find((_, i) => layout.hill.ways[i].kind === 'shaft')?.[0][1];
  return top !== undefined && y > top - 0.05 ? 0 : Math.min(1, Math.max(0, (1 - z) / 0.6));
}

/** @param {Layout} layout @param {Point} at @returns {Pose} */
const standAt = (layout, [x, y, z]) => ({ x, y, z, turn: 0, how: 'stand', k: 0, low: low(layout, y, z) });

/** Where everybody stands in a state. Pip in his own bed lies in it.
 *  @param {Layout} layout @param {State} state @param {{ crew?: Crew }} [options] */
export function restOf(layout, state, { crew = crewOf(layout.hill.level) } = {}) {
  /** @type {Map<number, Pose>} */
  const poses = new Map();
  state.spots.forEach((id, spot) => {
    const pose = standAt(layout, layout.spots[spot]);
    poses.set(id, spot === layout.hill.bed && crew[id]?.animal === 'pip' ? { ...pose, how: 'nest', k: 1 } : pose);
  });
  state.out.forEach((id, place) => poses.set(id, standAt(layout, layout.outside[place])));
  return poses;
}

/**
 * The poses under a finger that rests on a way in: everybody leans a little, and
 * the one who would come out looks round the corner. On a shaft they get ready
 * to climb, and the last one looks towards the way out.
 * @param {Layout} layout @param {import('../../contracts.js').Push} push @param {number} k 0 to 1
 * @param {{ crew?: Crew, state: State }} options
 */
export function leanOf(layout, push, k, { crew = crewOf(layout.hill.level), state }) {
  const poses = restOf(layout, state, { crew });
  const way = layout.hill.ways[push.way];
  const spots = [...way.spots];
  if (push.side) spots.reverse();
  const mouth = layout.mouths[push.way][1 - push.side];
  spots.forEach((spot, i) => {
    const id = state.spots[spot];
    const pose = /** @type {Pose} */ (poses.get(id));
    const last = i === spots.length - 1;
    if (pose.how === 'nest' && !last) return;
    if (way.kind === 'shaft') {
      poses.set(id, last ? { ...pose, how: 'peek', k, look: [...mouth] } : { ...pose, how: 'gather', k: 0.35 * k });
      return;
    }
    // towards the next place; at the end of a row of a bend, towards its turn
    const next = last ? mouth : layout.spots[spots[i + 1]];
    const turns = !last && Math.abs(next[1] - pose.y) > 0.1
      ? layout.bends?.find((bend) => bend.rows[0] === Math.min(layout.hill.at[spot][0], layout.hill.at[spots[i + 1]][0])) : null;
    const towards = turns ? turns.side : Math.sign(next[0] - pose.x);
    // Nobody comes nearer to the one ahead: the last goes furthest.
    const x = pose.x + towards * (last ? 0.3 : 0.08) * k;
    const turn = towards * (last ? 0.55 : 0.3) * k;
    const animal = crew[id]?.animal;
    const stride = animal ? gaitOf(animal).stride : 0;
    poses.set(id, last ? { ...pose, x, turn, how: 'peek', k } : { ...pose, how: 'stand', x, turn, far: stride * k * 0.1 });
  });
  return poses;
}
