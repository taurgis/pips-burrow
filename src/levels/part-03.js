/**
 * @file Levels 21 to 30, in the vegetable garden: tunnels that are not all the same length, and name
 * signs again (docs/level-plan.md). The comment above a level is what there is to see in it.
 */

/** @type {import('../contracts.js').Level[]} */
export const LEVELS = [
  // The long tunnel is for the big family of moles, the short ones are for the hedgehogs.
  { id: 21, place: 'patch', rows: ['.hh.', 'mmmh', '.mh.'], lesson: { idea: 'uneven' },
    plan: [{ way: 1, side: 0 }, { way: 2, side: 1 }, { way: 1, side: 1 }],
    role: 'show', dots: 1 },
  // Long and short turned about: a long tunnel at the top and one at the foot.
  { id: 22, place: 'patch', rows: ['mrrr', '.rh.', 'hhhm'],
    plan: [{ way: 0, side: 1 }, { way: 1, side: 0 }, { way: 2, side: 0 }, { way: 1, side: 0 }, { way: 0, side: 0 }],
    role: 'easy', dots: 1 },
  // The short tunnel is just too small for those who seem to belong there.
  { id: 23, place: 'patch', rows: ['rmrr', '.mr.'],
    plan: [{ way: 1, side: 0 }, { way: 0, side: 1 }, { way: 0, side: 1 }, { way: 1, side: 1 }],
    role: 'think', dots: 2 },
  // Three little steps, and a sign beside each says who lives there.
  { id: 24, place: 'patch', rows: ['mr.', 'hr.', 'hmm'], signs: 'rhm',
    plan: [{ way: 0, side: 1 }, { way: 2, side: 1 }, { way: 1, side: 0 }, { way: 0, side: 0 }],
    role: 'small', dots: 1 },
  // Two moles stand at the two ends, and every other animal is a hedgehog.
  { id: 25, place: 'patch', rows: ['mhhm', '.hh.', 'hhhh'],
    plan: [{ way: 0, side: 0 }, { way: 1, side: 0 }, { way: 0, side: 1 }, { way: 0, side: 1 }, { way: 1, side: 0 },
      { way: 0, side: 0 }],
    role: 'think', dots: 2 },
  // Stairs: every tunnel is one place longer than the one above.
  { id: 26, place: 'patch', rows: ['hr..', 'rmr.', 'hmmm'],
    plan: [{ way: 0, side: 0 }, { way: 1, side: 0 }, { way: 1, side: 0 }, { way: 2, side: 1 }, { way: 0, side: 1 }],
    role: 'easy', dots: 1 },
  // A small tunnel in the middle, between two that stick out further.
  { id: 27, place: 'patch', rows: ['mmh.', 'hm..', 'mhm.'],
    plan: [{ way: 0, side: 0 }, { way: 2, side: 0 }, { way: 1, side: 1 }, { way: 2, side: 0 }, { way: 2, side: 0 },
      { way: 0, side: 1 }],
    role: 'think', dots: 2 },
  // A zigzag: two little tunnels stick out left and right, above a long one full of hedgehogs.
  { id: 28, place: 'patch', rows: ['rm..', '..rm', 'hhhh'],
    plan: [{ way: 0, side: 0 }, { way: 1, side: 1 }, { way: 0, side: 1 }],
    role: 'easy', dots: 1 },
  // Only one mole is in the wrong place, and the families have to change floors.
  { id: 29, place: 'patch', rows: ['hhh.', '.mm.', '.rmr'],
    plan: [{ way: 1, side: 0 }, { way: 2, side: 0 }, { way: 1, side: 0 }, { way: 2, side: 0 }, { way: 2, side: 0 },
      { way: 1, side: 0 }],
    role: 'peak', dots: 3 },
  // The party: in every tunnel one is a stranger, and two signs say who stays.
  { id: 30, place: 'patch', rows: ['.hr.', 'hhmr', 'hmmm'], signs: '.hm',
    plan: [{ way: 2, side: 1 }, { way: 1, side: 0 }, { way: 0, side: 1 }, { way: 1, side: 0 }, { way: 2, side: 0 }],
    role: 'feast', dots: 1 },
];
