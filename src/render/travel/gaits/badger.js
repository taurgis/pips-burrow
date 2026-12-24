/**
 * @file The badger (docs/research/animals.md): broad and slow on flat feet, one
 * foot after the other, and it rolls from side to side as it goes.
 */

import { ease } from './ease.js';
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
  crouch: 0.22,
  land: 0.24,
  root(how, k, { far = 0 } = {}) {
    if (how === 'climb') return onLadder(k, far, STRIDE, 0.14);
    // Over to the side whose legs carry it.
    if (how === 'go') return { roll: 0.1 * Math.sin(2 * Math.PI * far / STRIDE) * k };
    if (how === 'gather') return { sx: 1 + 0.03 * k, sy: 1 - 0.1 * k };
    if (how === 'leap') {
      const air = ease(k / 0.18) * (1 - ease((k - 0.85) / 0.15));
      return { pitch: (-0.2 + 0.38 * ease(k / 0.95)) * air };
    }
    return null;
  },
});
