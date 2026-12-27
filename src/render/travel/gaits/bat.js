/**
 * @file The bat (docs/research/animals.md): on the ground it goes on its wrists
 * and hind feet with folded wings, one foot after the other, hind before front
 * on each side. In its tunnel it hangs head down from the ceiling, and on the
 * way down it opens its wings and flutters.
 */

import { ease } from './ease.js';
import { onLadder } from './ladder.js';

/** Where its middle hangs: turned nose down, its belly to the viewer, its feet at the ceiling. */
const HANG = Object.freeze({ y: 0.53, z: 0, pitch: Math.PI / 2, roll: Math.PI });

/**
 * Whether it hangs: under a roof (`low`, contracts.js) and at rest there.
 * @param {import('../../../contracts.js').How} how @param {number} [low]
 */
export const hangs = (how, low = 0) => low > 0.5 && (how === 'stand' || how === 'peek' || how === 'cheer');

/** @type {import('./index.js').Gait} */
export default Object.freeze({
  stride: 0.36,
  duty: 0.66,
  phase: Object.freeze({ HL: 0, FL: 0.25, HR: 0.5, FR: 0.75 }),
  speed: 1.6,
  hop: 0.14,
  pivot: 0.2,
  crouch: 0.2,
  land: 0.2,
  root(how, k, /** @type {import('./index.js').More & { low?: number }} */ { low, far = 0 } = {}) {
    if (hangs(how, low)) return HANG;
    // Up a ladder it hooks on with its thumbs and pushes with its feet, nose up.
    if (how === 'climb') return onLadder(k, far, 0.3, 0.17);
    if (how === 'leap') return { pitch: 0.3 * (-0.4 + 0.8 * ease(k)) * Math.sin(Math.PI * k) };
    return null;
  },
});
