/** @file Pip's words for the badger (docs/onboarding.md section 5): he moves along and never comes out. */

/** @type {import('./index.js').CoachIdea} */
export const badger = {
  name: 'badger',
  uses: (level) => level.rows.join('').includes('#'),
  messages: {
    nl: {
      say: 'Das past niet door het gat.',
      win: 'Das zit lekker.',
      waiting: 'Das blijft binnen. Schuiven kan hij wel.',
      held: 'Das past niet door het gat.',
      along: 'Schuiven kan Das wel.',
    },
    en: {
      say: 'Badger doesn’t fit through the hole.',
      win: 'Badger is comfy.',
      waiting: 'Badger stays in. He can shuffle along.',
      held: 'Badger doesn’t fit through the hole.',
      along: 'Badger can still shuffle along.',
    },
  },
  say: () => ({ key: 'say' }),
  win: () => ({ key: 'win' }),
  waiting: () => ({ key: 'waiting' }),
  /** A finger rests where he would have to come out. */
  held: (peek) => (!peek.ok && peek.why === 'badger' ? { key: 'held' } : null),
  /** The row has taken him one place on. */
  turned(turn, level, crew) {
    const along = turn.line.some((spot) => crew[turn.before.spots[spot]].animal === 'badger');
    return along ? { key: 'along' } : null;
  },
};
