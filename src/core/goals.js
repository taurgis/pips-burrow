/**
 * @file Every solved hill that can be made of the animals of a level, one code at a time. The search
 * walks back from these (core/solver.js). Laid out place by place without a call that goes deep, so
 * that it can stop anywhere and go on in the next picture.
 */

import { BADGER, FRIEND, MOUSE, PIP, familyOfLetter, isLittle, lettersOf } from '../shared/hill.js';
import { codeWon } from './homes.js';

/** @typedef {import('../contracts.js').Hill} Hill */

/** The ways to stand outside at the end, when Pip has no bed to be in. */
function outsides(/** @type {Hill} */ hill, /** @type {number} */ count) {
  if (hill.bed !== null) return null;
  if (count < 2) return [PIP];
  return hill.level.queue ? [PIP + FRIEND, FRIEND + PIP] : [PIP + FRIEND];
}

/**
 * @param {Hill} hill
 * @returns {{ run(steps: number, found: (code: string) => void): boolean }} `run` lays at most `steps`
 *   animals, gives every solved hill it completes to `found`, and answers true when there are no more
 */
export function createGoals(hill) {
  const { level, bed } = hill;
  const letters = lettersOf(level);
  const spots = hill.at.length;
  const outs = outsides(hill, letters.length - spots);
  /** How many of each kind are still to be placed. */
  const left = {};
  for (const letter of letters) left[letter] = (left[letter] ?? 0) + 1;
  for (const letter of outs?.[0] ?? '') left[letter] = (left[letter] ?? 0) - 1;
  const kinds = Object.keys(left);
  // somebody who should be outside is not in this level: there is no solved hill
  let done = kinds.some((kind) => left[kind] < 0);

  /** The places in the order they are filled: home by home. */
  const places = hill.homes.flatMap((home, h) => home.spots.map((spot, j) => ({ spot, h, j })));
  /** A nest is the middle place of a home. */
  const middle = hill.homes.map((home) => home.spots.length >> 1);
  let littles = level.nests ? [...letters].filter((letter) => kinds.includes(letter) && isLittle(letter)).length : 0;
  let nests = level.nests ? hill.homes.length : 0;

  const code = Array(spots).fill('');
  const choice = Array(places.length).fill(-1);
  let n = 0;

  /** May this kind go on this place, given what lies in its home already? */
  function fits(/** @type {string} */ kind, /** @type {number} */ index) {
    const { spot, h, j } = places[index];
    const home = hill.homes[h];
    if (level.photos) return !level.photos[h] || level.photos[h][j] === kind;
    if (spot === bed) return kind === PIP;
    if (kind === PIP || kind === FRIEND) return false;
    if (level.nests) {
      if (j === middle[h]) {
        if (!isLittle(kind)) return false;
      } else if (isLittle(kind) && littles <= nests) return false;
    }
    if (kind === MOUSE || kind === BADGER) return true;
    const family = familyOfLetter(kind);
    if (!family) return false;
    if (home.sign && home.sign !== family && !level.mixed) return false;
    for (let q = index - j; q < index; q += 1) {
      const other = familyOfLetter(code[places[q].spot]);
      if (!other) continue;
      if (level.mixed ? other === family : other !== family) return false;
    }
    return true;
  }

  function take(/** @type {number} */ index, /** @type {string} */ kind, /** @type {1|-1} */ sign) {
    left[kind] -= sign;
    if (!level.nests) return;
    if (isLittle(kind)) littles -= sign;
    if (places[index].j === middle[places[index].h]) nests -= sign;
  }

  function finish(/** @type {(code: string) => void} */ found) {
    const inside = code.join('');
    for (const out of outs ?? [kinds.map((kind) => kind.repeat(left[kind])).join('')]) {
      if (codeWon(hill, inside + out)) found(inside + out);
    }
  }

  return {
    run(steps, found) {
      for (let i = 0; i < steps && !done; i += 1) {
        if (n === places.length) {
          finish(found);
          n -= 1;
        }
        // take back what lies here, and try the next kind
        if (choice[n] >= 0) take(n, kinds[choice[n]], -1);
        let next = choice[n] + 1;
        while (next < kinds.length && !(left[kinds[next]] > 0 && fits(kinds[next], n))) next += 1;
        if (next < kinds.length) {
          choice[n] = next;
          code[places[n].spot] = kinds[next];
          take(n, kinds[next], 1);
          n += 1;
        } else {
          choice[n] = -1;
          code[places[n].spot] = '';
          n -= 1;
          done = n < 0;
        }
      }
      return done;
    },
  };
}
