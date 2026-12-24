/**
 * @file Pip's words for his bed (docs/design.md section 4, docs/onboarding.md section 5): the level
 * is solved when everybody is at home and Pip lies in his bed.
 */

import { BADGER, familyOfLetter, lettersOf, MOUSE, readLevel } from '../../../shared/hill.js';

/** @typedef {import('./index.js').CoachIdea} CoachIdea */

/** @type {CoachIdea} */
export const bed = {
  name: 'bed',
  uses: (level) => !!level.bed,
  messages: {
    nl: {
      say: 'Ik ben moe. Duw me naar bed!',
      win: 'Welterusten…',
      inBed: 'Lekker liggen! Nu de anderen.',
      awake: 'O, ik ben weer wakker.',
      bedtime: 'En nu ik nog naar bed!',
      pushIn: 'Duw me maar weer naar binnen.',
    },
    en: {
      say: 'I’m tired. Push me to bed!',
      win: 'Good night…',
      inBed: 'So cosy! Now the others.',
      awake: 'Oh, I’m awake again.',
      bedtime: 'And now me, into bed!',
      pushIn: 'Push me back inside.',
    },
  },
  say: () => ({ key: 'say' }),
  win: () => ({ key: 'win' }),

  turned(turn, level, crew) {
    const hill = readLevel(level);
    const spot = /** @type {number} */ (hill.bed);
    const pip = crew.findIndex(({ animal }) => animal === 'pip');
    const [was, is] = [turn.before.spots[spot] === pip, turn.state.spots[spot] === pip];
    if (is && !was) return { key: 'inBed' };
    if (was && !is) return { key: 'awake' };
    if (turn.popped !== pip) return null;
    // Pip stands outside: is everybody else at home? The mouse and the badger fit everywhere.
    const letters = lettersOf(level);
    const home = hill.homes.every(({ spots }) => new Set(spots.map((one) => letters[turn.state.spots[one]])
      .filter((letter) => letter !== MOUSE && letter !== BADGER).map(familyOfLetter)).size <= 1);
    return { key: home ? 'bedtime' : 'pushIn' };
  },
};
