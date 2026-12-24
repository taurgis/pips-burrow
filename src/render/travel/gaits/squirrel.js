/**
 * @file The red squirrel (docs/research/animals.md): a run of leaps. The hind
 * feet come down together and swing past the front ones, which land one a
 * little after the other. The body tips nose down as it lands and up as it
 * pushes off.
 */

import { ease } from './ease.js';
import { onLadder } from './ladder.js';

/** @type {import('./index.js').Gait} */
export default Object.freeze({
  stride: 0.5,
  duty: 0.34,
  phase: Object.freeze({ HL: 0, HR: 0, FL: 0.6, FR: 0.46 }),
  speed: 2.0,
  hop: 0.17,
  pivot: 0.25,
  crouch: 0.2,
  land: 0.18,
  root(how, k, { far = 0 } = {}) {
    if (how === 'climb') return onLadder(k, far, 0.5, 0.25);
    if (how === 'go') {
      const f = far / 0.5;
      const up = Math.max(0, Math.sin(2 * Math.PI * (f - Math.floor(f))));
      return { y: 0.065 * up * k, pitch: -0.11 * Math.sin(2 * Math.PI * f) * k };
    }
    if (how === 'gather') return { sx: 1 + 0.03 * k, sy: 1 - 0.12 * k };
    if (how === 'leap') {
      const along = -0.34 + 0.68 * ease(k / 0.95);
      const air = ease(k / 0.18) * (1 - ease((k - 0.85) / 0.15));
      return { pitch: along * air };
    }
    return null;
  },
});
