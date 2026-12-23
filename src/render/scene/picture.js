/**
 * @file One picture of a state: which lamps are on. No memory of its own, so a
 * push that is cut off and one that played out look the same afterwards. Where
 * everybody stands in a state is `restOf` in render/travel/.
 */

import { rightHomes } from '../../core/rules.js';

/** @typedef {import('../../contracts.js').Hill} Hill */
/** @typedef {import('../../contracts.js').State} State */

/** A home that a finger would make right is half lit. */
const HALF = 0.5;

/**
 * How bright each home is.
 * @param {Hill} hill
 * @param {State} state
 * @param {readonly number[]} [closing] homes the finger that holds would make right
 */
export function lampsOf(hill, state, closing = []) {
  const right = rightHomes(hill, state);
  return hill.homes.map((_, i) => (right.includes(i) ? 1 : closing.includes(i) ? HALF : 0));
}

/**
 * The lamps while a push plays: a home that stops being right goes out when the
 * row moves, a new one lights when everybody stands still.
 * @param {Hill} hill
 * @param {State} from
 * @param {State} to
 * @param {boolean} shoved the row has moved
 */
export function lampsBetween(hill, from, to, shoved) {
  const before = lampsOf(hill, from);
  if (!shoved) return before;
  const after = lampsOf(hill, to);
  return before.map((on, i) => Math.min(on, after[i]));
}
