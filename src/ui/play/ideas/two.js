/**
 * @file Pip's words for two outside (docs/onboarding.md section 5): who of the two goes in, and
 * what to do when only the squirrel is still in the hill.
 */

import { familyOfLetter, FRIEND, MOUSE, BADGER, lettersOf, PIP, readLevel } from '../../../shared/hill.js';

/**
 * Whether only the squirrel is in the way: every home is full of one family but its own, and that
 * one would be without it. Where the level asks something else of a home, nothing is said.
 * @param {import('../../../contracts.js').Level} level @param {number[]} spots who stands where
 */
function onlyFriend(level, spots) {
  if (level.mixed || level.photos || level.nests || level.bed) return false;
  const letters = lettersOf(level);
  const oneFamily = (/** @type {string[]} */ row) => {
    const families = new Set(row.filter((letter) => letter !== MOUSE && letter !== BADGER).map(familyOfLetter));
    return families.size <= 1 && !families.has(null);
  };
  let found = false;
  return readLevel(level).homes.every(({ spots: home }) => {
    const row = home.map((spot) => letters[spots[spot]]);
    if (oneFamily(row)) return true;
    if (found || !row.includes(FRIEND)) return false;
    found = true;
    return oneFamily(row.filter((letter) => letter !== FRIEND));
  }) && found;
}

/** @type {import('./index.js').CoachIdea} */
export const two = {
  name: 'two',
  uses: (level) => (level.out ?? PIP).length > 1 && !level.queue,
  messages: {
    nl: {
      say: 'Wie van ons gaat erin?',
      win: 'Allebei weer buiten!',
      tap: 'Tik op wie erin gaat.',
      squirrelInside: 'De eekhoorn zit nog binnen!',
      help: 'Die met de ring, hierheen!',
    },
    en: {
      say: 'Which of us goes in?',
      win: 'Both of us out again!',
      tap: 'Tap whoever should go in.',
      squirrelInside: 'The squirrel is still inside!',
      help: 'The one with the ring, this way!',
    },
  },
  say: () => ({ key: 'say' }),
  win: () => ({ key: 'win' }),
  turned: (turn, level) => (onlyFriend(level, turn.state.spots) ? { key: 'squirrelInside' } : null),
  help: (help) => ('step' in help && help.step === 1 ? { key: 'help' } : null),
  // The hand shows that the other one can be tapped too.
  waiting: () => ({ key: 'tap', hand: { who: 1 } }),
};
