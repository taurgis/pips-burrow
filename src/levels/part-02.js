/**
 * @file Levels 11 to 20, in the meadow: name signs (docs/level-plan.md section 2). A home with a
 * sign is only right for the family on it. The comment above a level says what there is to see.
 */

/** @type {import('../contracts.js').Level[]} */
export const LEVELS = [
  // The rabbits upstairs are ready. Below, a rabbit and a hedgehog share each tunnel, and the sign says
  // which of the two downstairs is the hedgehogs'.
  { id: 11, place: 'meadow', rows: ['rr', 'rh', 'rh'], signs: '..h',
    plan: [{ way: 1, side: 0 }, { way: 2, side: 1 }, { way: 1, side: 1 }],
    role: 'show', dots: 1, lesson: { idea: 'signs' } },
  // One hedgehog lodges with the moles in the middle, and the only sign, its own, hangs at the bottom.
  { id: 12, place: 'meadow', rows: ['rrm.', '.hmm', 'hrh.'], signs: '..h',
    plan: [{ way: 0, side: 0 }, { way: 1, side: 1 }, { way: 2, side: 0 }, { way: 2, side: 0 }, { way: 0, side: 1 }],
    role: 'easy', dots: 1 },
  // The rabbits are ready at the top, but the house with the moles' name has mostly hedgehogs in it.
  { id: 13, place: 'meadow', rows: ['rrr', 'hhm', 'mhm'], signs: 'rm.',
    plan: [{ way: 2, side: 0 }, { way: 1, side: 1 }, { way: 2, side: 0 }, { way: 2, side: 0 }, { way: 1, side: 1 },
      { way: 2, side: 0 }],
    role: 'think', dots: 2 },
  // The animals stand in two columns, the signs say that they live in two rows.
  { id: 14, place: 'meadow', rows: ['rm', 'rm'], signs: 'mr',
    plan: [{ way: 0, side: 1 }, { way: 1, side: 0 }, { way: 0, side: 0 }],
    role: 'small', dots: 1 },
  // It all looks tidy, but the moles sleep in a rabbit house: a tidy tunnel has to be opened again.
  { id: 15, place: 'meadow', rows: ['mm', 'rr', 'rr'], signs: 'r.r',
    plan: [{ way: 0, side: 0 }, { way: 1, side: 0 }, { way: 0, side: 0 }, { way: 1, side: 0 }, { way: 0, side: 0 }],
    role: 'think', dots: 2 },
  // A rest from signs: the hedgehogs sit tight in the middle, the rabbits and moles around them are mixed.
  { id: 16, place: 'meadow', rows: ['mrr.', '.hhh', 'mrm.'],
    plan: [{ way: 0, side: 1 }, { way: 2, side: 0 }, { way: 2, side: 0 }, { way: 0, side: 0 }],
    role: 'easy', dots: 1 },
  // Three long tunnels and only four moles: which tunnel becomes theirs, and from which end?
  { id: 17, place: 'meadow', rows: ['mrrr', 'mrmr', 'rrrm'],
    plan: [{ way: 0, side: 1 }, { way: 1, side: 0 }, { way: 2, side: 0 }, { way: 1, side: 0 }, { way: 1, side: 0 },
      { way: 0, side: 0 }],
    role: 'think', dots: 2 },
  // Stairs. The top and the bottom family have each other's house, the moles in between are fine.
  { id: 18, place: 'meadow', rows: ['hh..', '.mm.', '..rr'], signs: 'rmh',
    plan: [{ way: 0, side: 0 }, { way: 2, side: 0 }, { way: 0, side: 0 }, { way: 2, side: 0 }, { way: 0, side: 0 }],
    role: 'easy', dots: 1 },
  // The only name is the moles', in the middle, and that is just where three rabbits sit.
  { id: 19, place: 'meadow', rows: ['rmm', 'rrr', 'mrr'], signs: '.m.',
    plan: [{ way: 1, side: 0 }, { way: 0, side: 0 }, { way: 1, side: 0 }, { way: 0, side: 0 }, { way: 1, side: 0 },
      { way: 2, side: 1 }, { way: 1, side: 0 }],
    role: 'peak', dots: 3 },
  // The big feast: the rabbits have two guests over, and two rabbits are out visiting.
  { id: 20, place: 'meadow', rows: ['hmrr', 'rmmm', 'hhhr'], signs: 'rmh',
    plan: [{ way: 1, side: 1 }, { way: 0, side: 1 }, { way: 2, side: 0 }, { way: 0, side: 1 }, { way: 1, side: 0 }],
    role: 'feast', dots: 1 },
];
