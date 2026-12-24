/**
 * @file The shape of a ridge of the painted land and the light on it, for
 * `vista.js` and what stands on it (`vista-things.js`).
 */

import { Color, Vector3 } from 'three';

/** Where the light of a painted thing comes from: front, left and above. */
export const SUN = new Vector3(-0.55, 0.7, 0.45).normalize();
export const WHITE = new Color(1, 1, 1);

/** A ridge runs this far to each side. */
export const WIDE = 24;

/** A soft step from 0 to 1. */
export const step = (a, b, x) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** A point of a ridge: `u` across, `v` from its foot (0) to its crest (1). */
export function on(ridge, floor, x, v) {
  const top = ridge.crest(x);
  // The foot goes in and out, so that it meets the lawn in a waving line.
  const foot = ridge.z + Math.sin(x * 1.1 + ridge.z) * 0.45 + Math.sin(x * 0.47) * 0.3;
  return [x, floor + (top - floor) * Math.sin(v * Math.PI / 2), foot - ridge.deep * (1 - Math.cos(v * Math.PI / 2))];
}
