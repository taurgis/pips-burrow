/**
 * @file Pip's words for two rooms (docs/onboarding.md section 5): a home is the
 * left or the right half of two tunnels, not a tunnel.
 */

/** @type {import('./index.js').CoachIdea} */
export const rooms = {
  name: 'rooms',
  uses: (level) => Boolean(level.rooms),
  messages: {
    nl: {
      say: 'Hier wonen ze links en rechts.',
      win: 'Elke kamer vol!',
      waiting: 'Links één familie, rechts een andere.',
    },
    en: {
      say: 'Here they live left and right.',
      win: 'Each room is full!',
      waiting: 'One family left, another right.',
    },
  },
  say: () => ({ key: 'say' }),
  win: () => ({ key: 'win' }),
  waiting: (level) => ({ key: 'waiting', hand: { push: level.plan[0] } }),
};
