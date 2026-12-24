/**
 * @file The rabbit (docs/research/animals.md): it bounds, both hind feet together,
 * the front feet one just after the other, ears back. A leap of joy has a twist.
 */

import { ease } from './ease.js';
import { onLadder } from './ladder.js';

/** How far the ears lie back, 0 upright to 1.25 flat. */
export function earsBack(/** @type {import('../../../contracts.js').How} */ how, k = 0) {
  if (how === 'go') return 0.9 * k;
  if (how === 'gather') return 1.2 * k;
  if (how === 'leap') return 1.15;
  if (how === 'climb') return 1.2 * k;
  if (how === 'cheer') return 0.6 * k;
  return 0;
}

/** @type {import('./index.js').Gait} */
export default Object.freeze({
  stride: 0.52,
  duty: 0.36,
  phase: Object.freeze({ HL: 0, HR: 0, FL: 0.55, FR: 0.45 }),
  speed: 2.0,
  hop: 0.14,
  pivot: 0.26,
  crouch: 0.24,
  land: 0.22,
  root(how, k, { far = 0, twist = 0 } = {}) {
    if (how === 'climb') return onLadder(k, far, 0.52, 0.195);
    if (how === 'go') {
      const f = far / 0.52;
      const up = Math.max(0, Math.sin(2 * Math.PI * (f - Math.floor(f))));
      return { y: 0.085 * up * k, pitch: -0.16 * Math.sin(2 * Math.PI * f) * k };
    }
    if (how === 'gather') return { sx: 1 + 0.03 * k, sy: 1 - 0.14 * k };
    if (how === 'leap') {
      const along = -0.55 + 1.02 * ease(k / 0.95);
      const air = ease(k / 0.18) * (1 - ease((k - 0.85) / 0.15));
      return { pitch: along * air, roll: 0.45 * twist * Math.sin(Math.PI * Math.min(1, Math.max(0, (k - 0.15) / 0.6))) };
    }
    return null;
  },
});
