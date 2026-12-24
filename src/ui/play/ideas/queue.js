/**
 * @file Pip's words for the queue (docs/onboarding.md section 5): take turns, the front one goes in,
 * and whoever comes out joins the back. "One at a time!" for the second in line is the play screen's
 * own line (`play.queue`).
 */

/** @type {import('./index.js').CoachIdea} */
export const queue = {
  name: 'queue',
  uses: (level) => Boolean(level.queue),
  messages: {
    nl: {
      say: 'Netjes op je beurt!',
      win: 'Iedereen is aan de beurt geweest!',
      front: 'De voorste gaat erin.',
      back: 'Wie eruit komt, sluit achteraan aan.',
      help: 'De voorste, in deze tunnel.',
    },
    en: {
      say: 'Take turns, please!',
      win: 'Everybody had a turn!',
      front: 'The front one goes in.',
      back: 'Whoever comes out joins the back.',
      help: 'The front one, into this tunnel.',
    },
  },
  say: () => ({ key: 'say' }),
  win: () => ({ key: 'win' }),
  // Once, after the first push of the level: the rule of the queue has just been seen.
  turned: (turn) => (turn.closed.length === 0 && turn.before.spots.every((id, spot) => id === spot) ? { key: 'back' } : null),
  help: (help) => ('step' in help && help.step === 1 ? { key: 'help' } : null),
  waiting: () => ({ key: 'front' }),
};
