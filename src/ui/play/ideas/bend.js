/**
 * @file Pip's words for the bend (docs/onboarding.md section 5): two tunnels
 * that are one long way, so that somebody goes in above and comes out below.
 */
import { readLevel } from '../../../shared/hill.js';

/** @type {import('./index.js').CoachIdea} */
export const bend = {
  name: 'bend',
  uses: (level) => Boolean(level.bends?.some(Boolean)),
  messages: {
    nl: {
      say: 'Boven erin, onder eruit!',
      win: 'Mooi de bocht om!',
      waiting: 'Die twee zijn één lange tunnel.',
      help: 'Dit is één lange tunnel.',
    },
    en: {
      say: 'In at the top, out below!',
      win: 'Nicely round the bend!',
      waiting: 'These two are one long tunnel.',
      help: 'This is one long tunnel.',
    },
  },
  say: () => ({ key: 'say' }),
  win: () => ({ key: 'win' }),
  // The hand only shows a first push that goes round the bend: beside another one the words would be about the wrong tunnel.
  waiting: (level) => {
    const push = level.plan[0];
    return push && readLevel(level).ways[push.way].kind === 'bend' ? { key: 'waiting', hand: { push } } : { key: 'waiting' };
  },
  // The first step of help lights both tunnels of the way: say why.
  help: (help, level) => (
    'step' in help && help.step === 1 && readLevel(level).ways[help.way].kind === 'bend' ? { key: 'help' } : null),
};
