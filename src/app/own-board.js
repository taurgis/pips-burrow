/**
 * @file A hill of one's own on the real board: as a level with a number of its own, so that the
 * board makes it anew after every change, in a place whose look stays what it was.
 */

import { levelOf } from '../core/own-hill.js';
import { start } from '../core/rules.js';
import { PARTS } from '../shared/campaign.js';
import { readLevel } from '../shared/hill.js';
import { layoutOf } from '../shared/layout.js';

/** @typedef {import('../contracts.js').Place} Place */
/** @typedef {import('../contracts.js').OwnHill} OwnHill */

/** Numbers that no level has, this far apart: the board keeps what it made by them. The shape of a
 *  level's mound follows from its number (render/places/dress.js), and after this many it repeats:
 *  so the board's measures and the hill that is made with the number of `lookFor` agree. */
export const APART = 16632000;

/** The number of a level of this place, whose mound an own hill there borrows. */
export const lookFor = (/** @type {string} */ place) => Math.max(0, PARTS.indexOf(/** @type {any} */ (place))) * 10 + 5;

/** @param {(name: import('../contracts.js').PlaceName) => Place} placeFor */
export function createOwnLevels(placeFor) {
  let made = 0;
  /** @type {Map<string, Place>} */
  const places = new Map();

  /** A place whose hill looks the same however often the own hill in it changes. @returns {Place} */
  function placeOf(/** @type {import('../contracts.js').PlaceName} */ name) {
    let place = places.get(name);
    if (place) return place;
    const real = placeFor(name);
    const look = (/** @type {any} */ layout) => ({
      ...layout, hill: { ...layout.hill, level: { ...layout.hill.level, id: lookFor(name) } },
    });
    place = {
      ...real,
      *frontSteps(layout, preset) { yield* real.frontSteps?.(look(layout), preset) ?? []; },
      front(layout, preset) {
        const shown = look(layout);
        // Made here from the start, so that nothing made ahead for a real level stands in for it.
        for (const step of real.frontSteps?.(shown, preset) ?? []) step();
        return real.front(shown, preset);
      },
    };
    places.set(name, place);
    return place;
  }

  return {
    placeOf,
    /**
     * @param {OwnHill} hill
     * @param {{ code?: string, plan?: import('../contracts.js').Push[] }} [mix] shaken; left out as built
     */
    of(hill, mix) {
      made += 1;
      const level = levelOf(hill, lookFor(hill.place) + made * APART, mix);
      const read = readLevel(level);
      return { level, state: start(read), layout: layoutOf(read), place: placeOf(hill.place) };
    },
  };
}
