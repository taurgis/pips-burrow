/** @file Pip's words for one way (docs/onboarding.md section 5): a tunnel with one end closed. */
import { readLevel } from '../../../shared/hill.js';

/** @type {import('./index.js').CoachIdea} */
export const ends = {
  name: 'ends',
  uses: (level) => Boolean(level.ends?.some(Boolean)),
  messages: {
    nl: {
      say: 'Hier kan je maar aan één kant in.',
      win: 'Rondje gemaakt!',
      waiting: 'Bij rood kan je er niet in.',
      out: 'Eruit mag daar wel!',
    },
    en: {
      say: 'Only one way in here.',
      win: 'Round we went!',
      waiting: 'No way in at the red sign.',
      out: 'Coming out there is fine!',
    },
  },
  say: () => ({ key: 'say' }),
  win: () => ({ key: 'win' }),
  waiting: () => ({ key: 'waiting' }),
  /** Somebody has just come out at a closed end: that is allowed, and worth seeing. */
  turned(turn, level) {
    const { open } = readLevel(level).ways[turn.push.way];
    return open[1 - turn.push.side] ? null : { key: 'out' };
  },
};
