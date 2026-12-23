/**
 * @file Every position of a small hill, how far each is from solved, and whether one is lost. For the
 * level tools and the tests; the game itself never looks at a whole hill.
 */

import { isWon } from './homes.js';
import { keyOf, pushed, pushes } from './push.js';
import { start } from './rules.js';

/** @typedef {import('../contracts.js').Hill} Hill */
/** @typedef {import('../contracts.js').State} State */
/** @typedef {import('../contracts.js').Push} Push */

/**
 * @typedef {object} Graph
 * @property {State[]} positions the first is the one it starts from
 * @property {{ push: Push, to: number }[][]} edges for each position every possible push and where it leads
 * @property {Int32Array} dist for each position the fewest pushes to solved; -1: it cannot be solved
 * @property {number} lost how many positions cannot be solved
 * @property {(state: State) => number} find the number of a position, -1 when it cannot be reached
 */

/**
 * @param {Hill} hill @param {State} [from] the start of the level by default
 * @param {number} [cap] @returns {Graph | null} null when there are more than `cap` positions
 */
export function graph(hill, from = start(hill), cap = 200000) {
  const positions = [from];
  const index = new Map([[keyOf(hill, from), 0]]);
  /** @type {Graph['edges']} */
  const edges = [];
  /** @type {number[][]} */
  const into = [[]];
  for (let i = 0; i < positions.length; i += 1) {
    edges.push(pushes(hill, positions[i]).map((push) => {
      const next = /** @type {State} */ (pushed(hill, positions[i], push));
      const key = keyOf(hill, next);
      let to = index.get(key);
      if (to === undefined) {
        to = positions.length;
        index.set(key, to);
        positions.push(next);
        into.push([]);
      }
      into[to].push(i);
      return { push, to };
    }));
    if (positions.length > cap) return null;
  }
  const dist = new Int32Array(positions.length).fill(-1);
  const queue = [];
  positions.forEach((state, i) => {
    if (!isWon(hill, state)) return;
    dist[i] = 0;
    queue.push(i);
  });
  for (let h = 0; h < queue.length; h += 1) {
    for (const i of into[queue[h]]) {
      if (dist[i] >= 0) continue;
      dist[i] = dist[queue[h]] + 1;
      queue.push(i);
    }
  }
  return { positions, edges, dist, lost: positions.length - queue.length, find: (state) => index.get(keyOf(hill, state)) ?? -1 };
}
