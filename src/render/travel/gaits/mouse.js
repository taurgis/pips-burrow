/**
 * @file The wood mouse (docs/research/animals.md): small quick bounds, both hind
 * feet together and the front ones one just after the other.
 */

import { ease } from './ease.js';
import { onLadder } from './ladder.js';

const STRIDE = 0.42;

/** @type {import('./index.js').Gait} */
export default Object.freeze({
  stride: STRIDE,
  duty: 0.36,
  phase: Object.freeze({ HL: 0, HR: 0, FL: 0.55, FR: 0.45 }),
  speed: 1.9,
  hop: 0.13,
  pivot: 0.17,
  crouch: 0.18,
  land: 0.16,
  root(how, k, { far = 0 } = {}) {
    if (how === 'climb') return onLadder(k, far, STRIDE, 0.165);
    if (how === 'go') {
      const f = far / STRIDE;
      const up = Math.max(0, Math.sin(2 * Math.PI * (f - Math.floor(f))));
      return { y: 0.05 * up * k, pitch: -0.09 * Math.sin(2 * Math.PI * f) * k };
    }
    if (how === 'gather') return { sx: 1 + 0.03 * k, sy: 1 - 0.12 * k };
    if (how === 'leap') {
      const air = ease(k / 0.18) * (1 - ease((k - 0.85) / 0.15));
      return { pitch: (-0.55 + 1.0 * ease(k / 0.95)) * air };
    }
    return null;
  },
});
