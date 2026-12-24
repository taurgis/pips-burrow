/** @file Pip's words for the mouse (docs/onboarding.md section 5): it is at home everywhere. */
import { readLevel } from '../../../shared/hill.js';

/** @type {import('./index.js').CoachIdea} */
export const mouse = {
  name: 'mouse',
  uses: (level) => level.rows.join('').includes('*') || Boolean(level.out?.includes('*')),
  messages: {
    nl: {
      say: 'Muis is met iedereen bevriend.',
      win: 'Muis woont overal graag.',
      waiting: 'Muis mag in elke tunnel.',
      fits: 'Muis mag er gewoon bij!',
    },
    en: {
      say: 'Mouse is friends with everyone.',
      win: 'Mouse is happy anywhere.',
      waiting: 'Mouse may be in any tunnel.',
      fits: 'Mouse fits right in!',
    },
  },
  say: () => ({ key: 'say' }),
  win: () => ({ key: 'win' }),
  waiting: () => ({ key: 'waiting' }),
  /** A tunnel is right with the mouse in it. */
  turned(turn, level, crew) {
    const { homes } = readLevel(level);
    const beside = turn.closed.some((home) => homes[home].spots.some((spot) => crew[turn.state.spots[spot]].animal === 'mouse'));
    return beside ? { key: 'fits' } : null;
  },
};
