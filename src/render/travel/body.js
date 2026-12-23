/**
 * @file Each animal as a string of balls for each way of standing and moving,
 * which the gap test measures (docs/architecture.md, "Nobody passes through
 * anybody"). A stand-in from package A0: one round body for everybody. MV makes
 * rabbit, mole and hedgehog, PW Pip and F2 to F4 theirs.
 */

/** @typedef {import('../../contracts.js').Balls} Balls */

/** @type {Balls} */
const ROUND = [[0, 0.36, 0, 0.36]];

/**
 * @param {import('../../contracts.js').Animal} _animal
 * @param {import('../../contracts.js').How} [_how]
 * @param {number} [_k]
 * @returns {Balls}
 */
export function ballsOf(_animal, _how, _k) {
  return ROUND;
}
