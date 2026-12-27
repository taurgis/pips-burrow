/**
 * @file Pip on four legs: the gait the travels read, and his balls for the gap
 * test. Both come from the sheets that draw him (pips-engine, fox/travel.js), so
 * that what is checked and what is seen never disagree.
 */

import { DUTY, PHASE, STRIDE, TRAVEL_SIZE, TRAVEL_UNIT } from 'pips-engine/fox/travel.js';
import { pipBalls } from '../../pip/balls.js';

export { pipBalls };
/** How large he is in the hill, and the world units in one of his model units there. */
export const PIP_SIZE = TRAVEL_SIZE;
export const PIP_UNIT = TRAVEL_UNIT;

/** @type {import('./index.js').Gait} */
export default Object.freeze({
  stride: STRIDE,
  duty: DUTY,
  phase: PHASE,
  // As quick as the others: a slower one would be caught up with in the row.
  speed: 1.9,
  hop: 0.08,
  pivot: 0.3,
});
