/**
 * @file The back of every tunnel: warm light clay, a little of each place's own
 * earth in it. It was nearly black, and the darkest animal hardly showed
 * against it. `tests/render/places/wall.test.js` holds it at 3:1 to the mole.
 */

import { blend } from './shapes.js';

/** The clay, and what darkens it towards the roof. */
const CLAY = '#eac193';
const DUSK = '#4a2a1a';
/** How much of the place's earth goes into the clay, and how much dusk hangs under the roof. */
const EARTH = 0.22;
const SHADE = 0.28;

/**
 * @param {string} face the colour of the place's cut earth
 * @returns {{ deep: string, deepTop: string }} the back of a tunnel at its floor and under its roof
 */
export function wallOf(face) {
  const deep = `#${blend(CLAY, face, EARTH).getHexString()}`;
  return { deep, deepTop: `#${blend(deep, DUSK, SHADE).getHexString()}` };
}

/**
 * The tints of a place, each with the back of its tunnels.
 * @template {{ earth: { face: string } }} T @param {T[]} tints
 * @returns {(T & { earth: T['earth'] & { deep: string, deepTop: string } })[]}
 */
export const walled = (tints) => tints.map((tint) => ({ ...tint, earth: { ...tint.earth, ...wallOf(tint.earth.face) } }));
