/** @file Pip's words for short and long: tunnels that are not all as long (docs/onboarding.md section 5).
 *  The board needs nothing of its own for it: a shorter tunnel is simply drawn shorter. */

/** @type {import('./index.js').CoachIdea} */
export const uneven = {
  name: 'uneven',
  uses: (level) => new Set(level.rows.map((row) => row.replaceAll('.', '').length)).size > 1,
  messages: {
    nl: { say: 'De ene familie is groter.', win: 'Past precies!' },
    en: { say: 'Some families are bigger.', win: 'A perfect fit!' },
  },
  say: () => ({ key: 'say' }),
  win: () => ({ key: 'win' }),
};
