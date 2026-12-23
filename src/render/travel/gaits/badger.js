/**
 * @file The badger (docs/research/animals.md): broad and slow on flat feet, one
 * foot after the other, and it rolls from side to side as it goes.
 */

import { onLadder } from './ladder.js';

const STRIDE = 0.42;

/** @type {import('./index.js').Gait} */
export default Object.freeze({
  stride: STRIDE,
  duty: 0.68,
  // Left hind, left fore, right hind, right fore.
  phase: Object.freeze({ HL: 0, FL: 0.75, HR: 0.5, FR: 0.25 }),
  speed: 1.6,
  hop: 0.08,
  pivot: 0.3,
  root(how, k, { far = 0 } = {}) {
    if (how === 'climb') return onLadder(k, far, STRIDE, 0.14);
    // Over to the side whose legs carry it.
    if (how === 'go') return { roll: 0.1 * Math.sin(2 * Math.PI * far / STRIDE) * k };
    if (how === 'gather') return { sx: 1 + 0.02 * k, sy: 1 - 0.07 * k };
    return null;
  },
});
