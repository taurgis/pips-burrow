/**
 * @file Levels 41 to 50, in the vegetable garden: the toads and a fourth tunnel, and from 46 the
 * sleepover (docs/level-plan.md). The comment above a level is what there is to see in it.
 */

/** @type {import('../contracts.js').Level[]} */
export const LEVELS = [
  // The hill has grown: a fourth tunnel, and the toads live at the top.
  { id: 41, place: 'patch', rows: ['tt', 'mh', 'mh', 'rr'], lesson: { idea: 'toads', say: 'toads.say', win: 'toads.win' },
    plan: [{ way: 1, side: 0 }, { way: 2, side: 1 }, { way: 1, side: 1 }],
    role: 'show', dots: 1 },
  // Four tunnels, long and short in turn.
  { id: 42, place: 'patch', rows: ['mr.', 'rrm', 'mm.', 'rrr'],
    plan: [{ way: 0, side: 0 }, { way: 1, side: 0 }, { way: 0, side: 1 }],
    role: 'easy', dots: 1 },
  // The top juts out to the right, the foot to the left, and two toads wait at the top.
  { id: 43, place: 'patch', rows: ['.rtt', 'mhht', 'rhmm', 'mrh.'], shafts: [1],
    plan: [{ way: 4, side: 1 }, { way: 3, side: 0 }, { way: 1, side: 0 }, { way: 4, side: 0 }, { way: 2, side: 1 },
      { way: 3, side: 0 }],
    role: 'think', dots: 2 },
  // Three short tunnels like a little tower.
  { id: 44, place: 'patch', rows: ['ht.', 'hhh', 'th.'],
    plan: [{ way: 0, side: 0 }, { way: 2, side: 0 }, { way: 0, side: 1 }],
    role: 'small', dots: 1 },
  // Four tunnels, two signs, and somebody has to wait a while.
  { id: 45, place: 'patch', rows: ['hht', 'tht', 'mmm', 'rrr'], signs: '.h.r',
    plan: [{ way: 1, side: 0 }, { way: 0, side: 1 }, { way: 1, side: 0 }, { way: 1, side: 0 }, { way: 0, side: 1 },
      { way: 1, side: 0 }],
    role: 'think', dots: 2 },
  // The first sleepover: two moles share the upper tunnel, two rabbits the lower one.
  { id: 46, place: 'patch', rows: ['mmh', 'rrh'], mixed: true, lesson: { idea: 'mixed' },
    plan: [{ way: 0, side: 1 }, { way: 1, side: 1 }, { way: 0, side: 0 }],
    role: 'easy', dots: 1 },
  // The moles are all together in the middle, and the ladder runs through them.
  { id: 47, place: 'patch', rows: ['mrr', 'mmm', 'rmr', 'rmr'], shafts: [2],
    plan: [{ way: 0, side: 1 }, { way: 4, side: 1 }, { way: 3, side: 1 }, { way: 2, side: 0 }, { way: 4, side: 0 }],
    role: 'think', dots: 2 },
  // A sleepover in an hourglass: who has a double in their tunnel?
  { id: 48, place: 'patch', rows: ['rmhr', '.tr.', 'htmm'], mixed: true,
    plan: [{ way: 0, side: 0 }, { way: 2, side: 0 }, { way: 1, side: 1 }, { way: 0, side: 1 }],
    role: 'easy', dots: 1 },
  // The highest hill yet: a diamond of four tunnels with the ladder through all of them.
  { id: 49, place: 'patch', rows: ['.hr.', 'ttrt', 'mrtr', '.hm.'], shafts: [1],
    plan: [{ way: 1, side: 1 }, { way: 4, side: 0 }, { way: 0, side: 0 }, { way: 2, side: 1 }, { way: 4, side: 1 },
      { way: 0, side: 0 }, { way: 1, side: 0 }],
    role: 'peak', dots: 3 },
  // The party: four full tunnels and a ladder at the left.
  { id: 50, place: 'patch', rows: ['hht', 'rhh', 'hth', 'trr'], shafts: [0],
    plan: [{ way: 0, side: 0 }, { way: 4, side: 1 }, { way: 4, side: 1 }, { way: 2, side: 0 }, { way: 4, side: 0 }],
    role: 'feast', dots: 1 },
];
