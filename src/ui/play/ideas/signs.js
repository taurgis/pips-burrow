/** @file Pip's words for the name signs (docs/onboarding.md section 5). */

import { familyOfLetter, lettersOf, readLevel } from '../../../shared/hill.js';

/** The family of everybody in these spots when they are all of one, else null. The mouse fits in any.
 * @param {string} letters @param {number[]} spots @param {number[]} state */
function familyIn(letters, spots, state) {
  const found = new Set(spots.map((spot) => letters[state[spot]]).filter((letter) => letter !== '*')
    .map((letter) => familyOfLetter(letter)));
  return found.size === 1 ? [...found][0] : null;
}

/** @type {import('./index.js').CoachIdea} */
export const signs = {
  name: 'signs',
  uses: (level) => !!level.signs && /[^.]/.test(level.signs),
  messages: {
    nl: {
      say: 'Op het bordje staat wie er woont.',
      win: 'Net als op het bordje!',
      other: 'Kijk, het bordje zegt een ander.',
    },
    en: {
      say: 'The sign shows who lives there.',
      win: 'Just like on the sign!',
      other: 'Look, the sign shows somebody else.',
    },
  },
  say: () => ({ key: 'say' }),
  win: () => ({ key: 'win' }),
  // a family has come together where the sign shows another one
  turned(turn, level) {
    const letters = lettersOf(level);
    const elsewhere = readLevel(level).homes.some(({ spots, sign }) => {
      if (!sign) return false;
      const now = familyIn(letters, spots, turn.state.spots);
      return !!now && now !== sign && familyIn(letters, spots, turn.before.spots) !== now;
    });
    return elsewhere ? { key: 'other' } : null;
  },
  waiting: () => ({ key: 'say' }),
};
