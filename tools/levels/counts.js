/** @file Rule 4: every idea counts. Without it the shortest way is another. */
import { readLevel } from '../../src/shared/hill.js';
import { shortestWays } from './ways.js';
import { toolIdeasOf } from './ideas/index.js';
import { isEasy } from './roles.js';

/** @typedef {import('../../src/contracts.js').Level} Level */
/** @typedef {import('../../src/contracts.js').Hill} Hill */
/** @typedef {import('../../src/contracts.js').Push} Push */

/**
 * A first push as a finger would tell it: which tunnel or shaft, at which mouth. It stays the same
 * when a bend or a shaft is taken away, so that two hills can be compared. Who goes in is left out:
 * Pip and the squirrel are the same to the rules, and counting it would make the squirrel count in
 * every hill.
 */
export function mouthOf(/** @type {Hill} */ hill, /** @type {Push} */ push) {
  const way = hill.ways[push.way];
  if (way.kind === 'shaft') return `shaft ${way.column} ${push.side ? 'foot' : 'top'}`;
  if (way.kind === 'tunnel') return `tunnel ${way.rows[0]} ${push.side ? 'right' : 'left'}`;
  // a bend has both mouths on the side that is not bent, the upper row first
  return `tunnel ${way.rows[push.side ? 1 : 0]} ${hill.level.bends?.[way.rows[0]] === 'right' ? 'left' : 'right'}`;
}

const mouths = (/** @type {Hill} */ hill, /** @type {Push[]} */ pushes) => [...new Set(pushes.map((push) => mouthOf(hill, push)))].sort().join();

/** Whether the level without an idea goes another way. */
function goesElsewhere(/** @type {Level} */ bare, /** @type {number} */ pushes, /** @type {string} */ firsts) {
  const hill = readLevel(bare);
  const other = shortestWays(hill, { deepest: pushes });
  if (other.pushes !== pushes) return true;
  return mouths(hill, other.firsts) !== firsts;
}

/**
 * The names of the ideas without which the level goes the same way.
 * @param {Level} level @param {Hill} hill @param {import('./ways.js').Ways} ways
 * @param {import('../../src/contracts.js').Turn[][]} turns the turns of every shortest way
 */
export function idleIdeas(level, hill, ways, turns) {
  const firsts = mouths(hill, ways.firsts);
  return toolIdeasOf(level).filter((idea) => {
    if (!idea.without) return false;
    if (isEasy(level.role) && idea.easy?.(hill, turns)) return false;
    // no level without it: the hill cannot be played at all without the idea
    return !idea.without(level).every((bare) => goesElsewhere(bare, /** @type {number} */ (ways.pushes), firsts));
  }).map((idea) => idea.name);
}
