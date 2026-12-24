/**
 * @file Pip on four legs: the gait the travels read, and his balls for the gap
 * test. Both come from the sheets that draw him (render/pip/fox/poses.js), so
 * that what is checked and what is seen never disagree.
 */

import { pipBalls } from '../../pip/fox/balls.js';
import { DUTY, PHASE, PIP_SIZE, PIP_UNIT, STRIDE } from '../../pip/fox/poses.js';

export { pipBalls, PIP_SIZE, PIP_UNIT };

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
