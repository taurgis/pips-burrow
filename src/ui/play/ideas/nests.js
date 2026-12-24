/**
 * @file Pip's words for the little ones (docs/design.md section 4, docs/onboarding.md section 5):
 * the middle place of a tunnel is a nest, and the little one of the family belongs in it.
 */

import { familyOfLetter, lettersOf, readLevel } from '../../../shared/hill.js';

/** @typedef {import('./index.js').CoachIdea} CoachIdea */

/** @type {CoachIdea} */
export const nests = {
  name: 'nests',
  uses: (level) => !!level.nests,
  messages: {
    nl: {
      say: 'Het kleintje slaapt in het nest.',
      win: 'Slaap lekker, kleintje.',
      peek: 'Dan komt het kleintje eruit.',
      inNest: 'Het kleintje zit in het nest!',
      middle: 'In het midden hoort het kleintje.',
    },
    en: {
      say: 'The little one sleeps in the nest.',
      win: 'Sleep well, little one.',
      peek: 'Then the little one comes out.',
      inNest: 'The little one is in the nest!',
      middle: 'The little one belongs in the middle.',
    },
  },
  say: () => ({ key: 'say' }),
  win: () => ({ key: 'win' }),
  held: (peek, level, crew) => (peek.ok && crew[peek.popped].little ? { key: 'peek' } : null),

  turned(turn, level, crew) {
    // A home that closes has the common words: everybody of that family is together.
    if (turn.closed.length) return null;
    const letters = lettersOf(level);
    const family = (/** @type {number} */ id) => familyOfLetter(letters[id]);
    let middle = false;
    for (const { spots } of readLevel(level).homes) {
      const [now, before] = [turn.state.spots, turn.before.spots];
      if (spots.every((spot) => now[spot] === before[spot])) continue;
      const at = spots[spots.length >> 1];
      const here = now[at];
      if (crew[here].little && now[at] !== before[at]
        && spots.some((spot) => spot !== at && family(now[spot]) === family(here))) return { key: 'inNest' };
      // One family, and a grown-up where its little one belongs.
      if (!crew[here].little && family(here) && spots.every((spot) => family(now[spot]) === family(here))) middle = true;
    }
    return middle ? { key: 'middle' } : null;
  },
};
