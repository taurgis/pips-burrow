/**
 * @file The seven places of the journey, one line each. A place is a recipe for
 * `kit.js`.
 */

import { autumn } from './autumn.js';
import { evening } from './evening.js';
import { feast } from './feast.js';
import { createPlace, freeScenery } from './kit.js';
import { meadow } from './meadow.js';
import { patch } from './patch.js';
import { roots } from './roots.js';
import { stream } from './stream.js';

/** @typedef {import('../../contracts.js').Place} Place */
/** @typedef {import('../../contracts.js').PlaceName} PlaceName */

const RECIPES = {
  meadow,
  patch,
  roots,
  stream,
  autumn,
  evening,
  feast,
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
