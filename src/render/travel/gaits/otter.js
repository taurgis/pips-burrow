/**
 * @file The otter (docs/research/animals.md): it lopes, the front feet one just
 * after the other, then the hind feet, which swing in under a rounded back. It
 * comes down the hill on its belly: `rolls` gives it the pose 'ball' for that,
 * which its figure draws lying flat.
 */

import { onLadder } from './ladder.js';

/** @type {import('./index.js').Gait} */
export default Object.freeze({
  stride: 0.5,
  duty: 0.4,
  phase: Object.freeze({ FL: 0, FR: 0.13, HL: 0.52, HR: 0.65 }),
  speed: 1.8,
  hop: 0.11,
  pivot: 0.22,
  crouch: 0.18,
  land: 0.18,
  rolls: true,
  root(how, k, { far = 0 } = {}) {
    if (how === 'climb') return onLadder(k, far, 0.5, 0.25);
    if (how === 'go') {
      const turn = (2 * Math.PI * far) / 0.5;
      return { y: 0.03 * Math.max(0, Math.sin(turn + 0.6)) * k, pitch: 0.07 * Math.sin(turn) * k };
    }
    if (how === 'gather') return { sx: 1 + 0.02 * k, sy: 1 - 0.08 * k };
    if (how === 'leap') {
      const air = Math.sin(Math.PI * Math.min(1, Math.max(0, k)));
      return { pitch: -0.3 * Math.sin(2 * Math.PI * Math.min(1, Math.max(0, k))) * air };
    }
    // Head first down the arc, level again where it lands.
    if (how === 'ball') return { pitch: 0.34 * Math.sin(Math.PI * Math.min(1, Math.max(0, k))) };
    return null;
  },
});
