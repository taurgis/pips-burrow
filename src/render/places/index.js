/**
 * @file The seven places of the journey, one line each. A place is a recipe for
 * `kit.js`. Until package G2 to G4 makes its own, a place looks like the meadow
 * in other colours.
 */

import { Color } from 'three';
import { createPlace, freeScenery } from './kit.js';
import { meadow } from './meadow.js';

/** @typedef {import('../../contracts.js').Place} Place */
/** @typedef {import('../../contracts.js').PlaceName} PlaceName */

/** The meadow in other colours: sky above and below, and the lawn. */
function inColours(name, top, low, lawn) {
  return {
    ...meadow,
    name,
    sky: { top, low },
    hours: meadow.hours.map((hour) => ({ ...hour, top: new Color(top), low: new Color(low) })),
    lawn: { far: lawn, near: new Color(lawn).multiplyScalar(0.8), walk: new Color(lawn).multiplyScalar(1.1) },
  };
}

const RECIPES = {
  meadow,
  patch: inColours('patch', 0xa8d8ef, 0xfbeed2, '#8ab846'),
  roots: inColours('roots', 0x93c6d6, 0xdcefe4, '#5f9e52'),
  stream: inColours('stream', 0x8fd0ee, 0xd6f2f4, '#6bb76b'),
  autumn: inColours('autumn', 0xb9cfe0, 0xf7e2c4, '#b59a3e'),
  evening: inColours('evening', 0x4d5a8f, 0xf0a983, '#4f8350'),
  feast: inColours('feast', 0x2f3763, 0x8b6ea8, '#47774f'),
};

/** @type {Map<string, Place>} */
const places = new Map();

export { freeScenery };

/** @param {PlaceName} name @returns {Place} */
export function placeFor(name) {
  const known = RECIPES[name] ? name : 'meadow';
  let place = places.get(known);
  if (!place) places.set(known, place = createPlace(RECIPES[known]));
  return place;
}
