/**
 * @file The common toad (docs/research/animals.md): a slow walk low over the
 * ground, one leg after the other, each foot down longer than it is up. From
 * above the ground it hops: nose up as it leaves, nose down as it comes, so
 * that its hands land first.
 */

import { ease } from './ease.js';
import { onLadder } from './ladder.js';

const STRIDE = 0.34;

/** @type {import('./index.js').Gait} */
export default Object.freeze({
  stride: STRIDE,
  duty: 0.68,
  // Left hind, left fore, right hind, right fore; a diagonal pair only just apart.
  phase: Object.freeze({ HL: 0, FL: 0.62, HR: 0.5, FR: 0.12 }),
  speed: 1.6,
  hop: 0.09,
  pivot: 0.22,
  crouch: 0.3,
  land: 0.26,
  root(how, k, { far = 0 } = {}) {
    if (how === 'climb') return onLadder(k, far, STRIDE, 0.13);
    if (how === 'go') return { roll: 0.035 * Math.sin(2 * Math.PI * far / STRIDE) * k };
    if (how === 'gather') return { sx: 1 + 0.02 * k, sy: 1 - 0.08 * k };
    if (how === 'leap') {
      const along = -0.32 + 0.58 * ease(k / 0.9);
      const air = ease(k / 0.18) * (1 - ease((k - 0.82) / 0.18));
      return { pitch: along * air };
    }
    return null;
  },
});
