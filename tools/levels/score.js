/**
 * @file How far a position is on its way, as far as a child can see it, the measure of the research
 * (docs/reference/rules/graph.mjs, `good`).
 */
import { BADGER, FRIEND, MOUSE, PIP, familyOfLetter } from '../../src/shared/hill.js';

/** @typedef {import('../../src/contracts.js').Hill} Hill */

/** How well the photo of a tunnel is met, also a place or two off. */
function photoScore(/** @type {string} */ code, /** @type {number[]} */ spots, /** @type {string} */ photo) {
  const long = photo.length;
  let best = 0;
  for (let shift = 1 - long; shift < long; shift += 1) {
    let same = 0;
    for (let j = 0; j < long; j += 1) if (photo[j + shift] && code[spots[j]] === photo[j + shift]) same += 1;
    best = Math.max(best, same - Math.abs(shift) * 0.4);
  }
  return best;
}

/** How right the homes are: in each, those who may stay together. Outside does not count. */
export function rightness(/** @type {Hill} */ hill, /** @type {string} */ code) {
  const { level, bed } = hill;
  let score = 0;
  hill.homes.forEach((home, h) => {
    if (level.photos) {
      if (level.photos[h]) score += photoScore(code, home.spots, level.photos[h]);
      return;
    }
    /** @type {Record<string, number>} */
    const count = {};
    let free = 0;
    for (const spot of home.spots) {
      const letter = code[spot];
      if (letter === MOUSE || letter === BADGER || (letter === PIP && spot === bed)) free += 1;
      else {
        const family = familyOfLetter(letter);
        if (family) count[family] = (count[family] ?? 0) + 1;
      }
    }
    if (level.mixed) score += free + Object.keys(count).length;
    else if (home.sign) score += free + (count[home.sign] ?? 0);
    else score += free + Math.max(0, ...Object.values(count));
  });
  return score;
}

/** `rightness`, and half a point for each of Pip and the squirrel outside. */
export function good(/** @type {Hill} */ hill, /** @type {string} */ code) {
  if (hill.bed !== null) return rightness(hill, code);
  let outside = 0;
  for (let i = hill.at.length; i < code.length; i += 1) if (code[i] === PIP || code[i] === FRIEND) outside += 1;
  return rightness(hill, code) + outside * 0.5;
}
