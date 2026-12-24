/** @file Pip's words for the photo: a tunnel has to look like it, in the same order (docs/onboarding.md section 5). */

import { lettersOf, readLevel } from '../../../shared/hill.js';

/** How many places hold who the photo shows there.
 * @param {import('../../../contracts.js').Level} level @param {number[]} state */
function inPlace(level, state) {
  const letters = lettersOf(level);
  return readLevel(level).homes.reduce((sum, { spots }, h) => {
    const photo = level.photos?.[h];
    return sum + (photo ? spots.filter((spot, i) => letters[state[spot]] === photo[i]).length : 0);
  }, 0);
}

/** @type {import('./index.js').CoachIdea} */
export const photos = {
  name: 'photos',
  uses: (level) => !!level.photos,
  messages: {
    nl: {
      say: 'Maak de tunnel zoals op de foto.',
      win: 'Klik! Precies de foto.',
      right: 'Die zit al goed.',
      done: 'Klik! Die tunnel klopt.',
    },
    en: {
      say: 'Make the tunnel look like the photo.',
      win: 'Click! Just like the photo.',
      right: 'That one is right already.',
      done: 'Click! That tunnel matches.',
    },
  },
  say: () => ({ key: 'say' }),
  win: () => ({ key: 'win' }),
  // a whole photo is the news; else one more stands where the photo shows them
  turned(turn, level) {
    if (turn.closed.length) return { key: 'done' };
    return inPlace(level, turn.state.spots) > inPlace(level, turn.before.spots) ? { key: 'right' } : null;
  },
  waiting: () => ({ key: 'say' }),
};
