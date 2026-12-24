/** @file Pip's words for the sleepover: everybody in a tunnel is different (docs/onboarding.md section 5). */

import { familyOfLetter, lettersOf, readLevel } from '../../../shared/hill.js';

/** How many pairs of the same family share a tunnel.
 * @param {import('../../../contracts.js').Level} level @param {number[]} state */
function pairs(level, state) {
  const letters = lettersOf(level);
  return readLevel(level).homes.reduce((sum, { spots }) => {
    /** @type {Map<string, number>} */
    const found = new Map();
    let same = 0;
    for (const spot of spots) {
      const family = familyOfLetter(letters[state[spot]]);
      if (!family) continue;
      same += found.get(family) ?? 0;
      found.set(family, (found.get(family) ?? 0) + 1);
    }
    return sum + same;
  }, 0);
}

/** @type {import('./index.js').CoachIdea} */
export const mixed = {
  name: 'mixed',
  uses: (level) => !!level.mixed,
  messages: {
    nl: {
      say: 'Logeerfeest! In elke tunnel allemaal anderen.',
      win: 'Iedereen logeert bij iedereen!',
      same: 'Die twee zien elkaar elke dag al.',
      together: 'Allemaal anderen! Gezellig.',
    },
    en: {
      say: 'Sleepover! Everyone in a tunnel is different.',
      win: 'Everybody stays with everybody!',
      same: 'Those two see each other every day.',
      together: 'All different! How cosy.',
    },
  },
  say: () => ({ key: 'say' }),
  win: () => ({ key: 'win' }),
  // a tunnel full of different ones is the news; else two of a family have just met
  turned(turn, level) {
    if (turn.closed.length) return { key: 'together' };
    return pairs(level, turn.state.spots) > pairs(level, turn.before.spots) ? { key: 'same' } : null;
  },
  waiting: () => ({ key: 'say' }),
};
