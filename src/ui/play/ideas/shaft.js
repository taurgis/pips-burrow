/** @file Pip's words for the shaft, and for two of them (docs/onboarding.md section 5). */

import { readLevel } from '../../../shared/hill.js';

/** The number of the first shaft among the ways: its top is where the hand goes. */
const firstShaft = (level) => readLevel(level).ways.findIndex((way) => way.kind === 'shaft');

/** A child who waits sees a hand on the top of the ladder. */
const waiting = (level) => ({ key: 'say', hand: { push: { way: firstShaft(level), side: /** @type {const} */ (0) }, rest: true } });

/** @type {import('./index.js').CoachIdea} */
export const shaft = {
  name: 'shaft',
  uses: (level) => !!level.shafts?.length,
  messages: {
    nl: { say: 'Nu kan het ook van boven!', win: 'Van boven naar beneden, plop!', ladder: 'Kijk eens naar de ladder.' },
    en: { say: 'Now from above as well!', win: 'From top to bottom, pop!', ladder: 'Have a look at the ladder.' },
  },
  say: () => ({ key: 'say' }),
  win: () => ({ key: 'win' }),
  // the first step of help names a tunnel or a ladder
  help: (help, level) => ('step' in help && help.step === 1 && readLevel(level).ways[help.way].kind === 'shaft'
    ? { key: 'ladder' } : null),
  waiting,
};

/** @type {import('./index.js').CoachIdea} */
export const shafts = {
  name: 'shafts',
  uses: (level) => (level.shafts?.length ?? 0) > 1,
  messages: {
    nl: { say: 'Twee schachten! Welke neem je?', win: 'Op en neer, dat ging goed!' },
    en: { say: 'Two shafts! Which one?', win: 'Up and down, well done!' },
  },
  say: () => ({ key: 'say' }),
  win: () => ({ key: 'win' }),
};
