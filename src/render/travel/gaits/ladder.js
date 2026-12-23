/**
 * @file How a body hangs on the ladder of a shaft (docs/research/animals.md): it
 * faces the rungs, nose up, and sways a little from paw to paw.
 */

import { ease } from './ease.js';

/** @param {number} k how far onto the ladder, 0 to 1 @param {number} far the height climbed
 *  @param {number} stride @param {number} lift so that its lowest point stays at its feet
 *  @returns {import('./index.js').Root} */
export function onLadder(k, far, stride, lift) {
  const on = ease(k);
  // half way over the hind end swings lowest, so it goes up a little further meanwhile
  return { pitch: -(Math.PI / 2) * on, y: lift * on + 0.05 * Math.sin(Math.PI * on), roll: 0.05 * Math.sin((2 * Math.PI * far) / stride) * on };
}
