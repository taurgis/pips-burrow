/**
 * @file What has to come true (docs/design.md sections 3 and 4): when a home is right, which lights
 * its lamps, and when the level is solved.
 */

import { BADGER, FRIEND, MOUSE, PIP, familyOfLetter, isLittle } from '../shared/hill.js';
import { codeOf } from './push.js';

/** @typedef {import('../contracts.js').Hill} Hill */
/** @typedef {import('../contracts.js').State} State */

/**
 * Whether home `h` is right in a position given as a code (core/push.js).
 *
 * - A photo: exactly those animals in that order; a home without a photo is free and always right.
 * - A nest: the one in the middle is a little one.
 * - A sleepover: everybody is different. Else: one family at most, and that of the sign.
 * The mouse and the badger fit everywhere, and Pip in his own bed.
 */
export function codeRight(/** @type {Hill} */ hill, /** @type {string} */ code, /** @type {number} */ h) {
  const { level, bed } = hill;
  const { spots, sign } = hill.homes[h];
  if (level.photos) {
    const photo = level.photos[h];
    return !photo || spots.every((spot, i) => code[spot] === photo[i]);
  }
  if (level.nests && !isLittle(code[spots[spots.length >> 1]])) return false;
  const families = new Set();
  let members = 0;
  for (const spot of spots) {
    const letter = code[spot];
    if (letter === MOUSE || letter === BADGER || (letter === PIP && spot === bed)) continue;
    const family = familyOfLetter(letter);
    if (!family) return false;
    families.add(family);
    members += 1;
  }
  if (level.mixed) return families.size === members;
  return families.size <= 1 && (!sign || !families.size || families.has(sign));
}

/** Solved: Pip is in his bed, or else whoever is outside is Pip or his friend, and all homes are right. */
export function codeWon(/** @type {Hill} */ hill, /** @type {string} */ code) {
  if (hill.bed !== null) {
    if (code[hill.bed] !== PIP) return false;
  } else {
    for (let i = hill.at.length; i < code.length; i += 1) if (code[i] !== PIP && code[i] !== FRIEND) return false;
  }
  return hill.homes.every((_, h) => codeRight(hill, code, h));
}

/** @param {Hill} hill @param {State} state @param {number} home its number in `hill.homes` */
export const isRight = (hill, state, home) => codeRight(hill, codeOf(hill, state), home);

/** The homes that are right, by their numbers. */
export function rightHomes(/** @type {Hill} */ hill, /** @type {State} */ state) {
  const code = codeOf(hill, state);
  return hill.homes.map((_, h) => h).filter((h) => codeRight(hill, code, h));
}

/** @param {Hill} hill @param {State} state */
export const isWon = (hill, state) => codeWon(hill, codeOf(hill, state));
