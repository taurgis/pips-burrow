/**
 * @file Levels 31 to 40, in the vegetable garden: the shaft, with signs and tunnels of different
 * lengths again (docs/level-plan.md). The comment above a level is what there is to see in it.
 */

/** @type {import('../contracts.js').Level[]} */
export const LEVELS = [
  // A ladder down the middle: in from above, and out at the gate.
  { id: 31, place: 'patch', rows: ['rh', 'hm', 'mr'], shafts: [1], lesson: { idea: 'shaft' },
    plan: [{ way: 3, side: 0 }, { way: 0, side: 0 }],
    role: 'show', dots: 1 },
  // Mirrored: each long tunnel has the other family's half, and a ladder stands at the side.
  { id: 32, place: 'patch', rows: ['mmrr', 'rrmm'], shafts: [0],
    plan: [{ way: 0, side: 1 }, { way: 1, side: 1 }, { way: 2, side: 0 }, { way: 0, side: 0 }],
    role: 'easy', dots: 1 },
  // Three moles one below the other, right where the ladder is.
  { id: 33, place: 'patch', rows: ['rmr', 'hmh', 'rmh'], shafts: [1],
    plan: [{ way: 2, side: 0 }, { way: 3, side: 0 }, { way: 3, side: 0 }, { way: 2, side: 1 }],
    role: 'think', dots: 2 },
  // Two tunnels, and a ladder at the right that joins them.
  { id: 34, place: 'patch', rows: ['hmm', 'hmh'], shafts: [2],
    plan: [{ way: 0, side: 1 }, { way: 1, side: 0 }, { way: 2, side: 1 }],
    role: 'small', dots: 1 },
  // Two hedgehogs are at home on top, and the ladder starts in their tunnel.
  { id: 35, place: 'patch', rows: ['.hh.', 'hhrm', 'rrrm'], shafts: [2],
    plan: [{ way: 3, side: 0 }, { way: 2, side: 0 }, { way: 0, side: 1 }, { way: 1, side: 0 }, { way: 0, side: 1 }],
    role: 'think', dots: 2 },
  // A rest from the ladder: two signs say who lives where.
  { id: 36, place: 'patch', rows: ['hhr', 'rhh', 'rhh'], signs: 'hr.',
    plan: [{ way: 0, side: 0 }, { way: 1, side: 0 }, { way: 2, side: 1 }, { way: 1, side: 0 }, { way: 0, side: 1 }],
    role: 'easy', dots: 1 },
  // Long tunnels with a ladder down them: by which way will the hedgehog come?
  { id: 37, place: 'patch', rows: ['rrhr', 'hmrm', 'hmhm'], shafts: [1], moment: 'carrier',
    plan: [{ way: 1, side: 1 }, { way: 3, side: 1 }, { way: 0, side: 0 }, { way: 0, side: 0 }, { way: 2, side: 0 },
      { way: 1, side: 0 }],
    role: 'think', dots: 2 },
  // Stairs, with the ladder down the side where all three begin.
  { id: 38, place: 'patch', rows: ['rh..', 'mhh.', 'rrrm'], shafts: [0],
    plan: [{ way: 2, side: 0 }, { way: 0, side: 1 }, { way: 3, side: 1 }, { way: 1, side: 1 }],
    role: 'easy', dots: 1 },
  // Three hedgehogs below and a short tunnel between: the ladder runs through all three.
  { id: 39, place: 'patch', rows: ['mrmr', '.rh.', 'hhhr'], shafts: [1],
    plan: [{ way: 0, side: 1 }, { way: 1, side: 1 }, { way: 3, side: 0 }, { way: 2, side: 0 }, { way: 0, side: 0 }],
    role: 'peak', dots: 3 },
  // The party: a full hill, a ladder at the right and two signs.
  { id: 40, place: 'patch', rows: ['hhhm', 'rmmr', 'mrrh'], signs: 'hm.', shafts: [3],
    plan: [{ way: 3, side: 0 }, { way: 0, side: 0 }, { way: 1, side: 1 }, { way: 2, side: 1 }, { way: 1, side: 0 }],
    role: 'feast', dots: 1 },
];
