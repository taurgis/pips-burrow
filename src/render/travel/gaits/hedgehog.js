/**
 * @file The hedgehog (docs/research/animals.md): a walk, one foot after the other,
 * and it curls up and comes down the hill as a ball.
 */

import { onLadder } from './ladder.js';

/** @type {import('./index.js').Gait} */
export default Object.freeze({
  stride: 0.36,
  duty: 0.62,
  phase: Object.freeze({ HL: 0, FL: 0.25, HR: 0.5, FR: 0.75 }),
  speed: 1.7,
  hop: 0.1,
  pivot: 0.36,
  rolls: true,
  root(how, k, { far = 0 } = {}) {
    if (how === 'climb') return onLadder(k, far, 0.36, 0.07);
    if (how === 'go') return { roll: 0.03 * Math.sin(2 * Math.PI * far / 0.36) * k };
    if (how === 'gather') return { sx: 1 + 0.02 * k, sy: 1 - 0.04 * k };
    return null;
  },
});
