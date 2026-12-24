/**
 * @file The mole (docs/research/animals.md): diagonal legs together, rowing with
 * its big hands, and it turns round with a somersault.
 */

import { ease } from './ease.js';
import { onLadder } from './ladder.js';

/** @type {import('./index.js').Gait} */
export default Object.freeze({
  stride: 0.4,
  duty: 0.55,
  phase: Object.freeze({ HL: 0, FR: 0, HR: 0.5, FL: 0.5 }),
  speed: 1.7,
  hop: 0.14,
  pivot: 0.3,
  crouch: 0.2,
  land: 0.2,
  tumbles: true,
  root(how, k, { far = 0 } = {}) {
    if (how === 'climb') return onLadder(k, far, 0.4, 0.16);
    if (how === 'go') return { roll: 0.05 * Math.sin(2 * Math.PI * far / 0.4) * k };
    if (how === 'gather') return { sx: 1 + 0.03 * k, sy: 1 - 0.14 * k };
    if (how === 'leap') return { pitch: 0.2 * (-0.5 + 0.92 * ease(k)) * Math.sin(Math.PI * k) };
    // head over heels, once
    if (how === 'turn') return { pitch: 2 * Math.PI * ease(k), y: 0.31 * Math.sin(Math.PI * ease(k)) };
    return null;
  },
});
