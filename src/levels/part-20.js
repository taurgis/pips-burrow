/**
 * @file Levels 191 to 200, the party on the hill: one last time, the ideas seen again, and at 200 as many
 * guests as one hill holds (docs/level-plan.md section 2). The comment above a level is what there is to see in it.
 */

/** @type {import('../contracts.js').Level[]} */
export const LEVELS = [
  // The first idea once more: four floors and four names.
  { id: 191, place: 'feast', rows: ['.trr', 'mmm.', '.hhh', 'ttr.'], signs: 'rmht', plan: [{ way: 0, side: 1 }, { way: 3, side: 0 }, { way: 0, side: 0 }], role: 'show', dots: 1 },
  // Two ladders and a sleepover: nobody may stay with their own family.
  { id: 192, place: 'feast', rows: ['mdr', 'rhh', 'rmd'], shafts: [0, 2], mixed: true, plan: [{ way: 0, side: 0 }, { way: 4, side: 0 }, { way: 0, side: 1 }], role: 'easy', dots: 1 },
  // Pip’s bed again, and this time Mouse sits at the top with the otters.
  { id: 193, place: 'feast', rows: ['*oo.', '.rrr', 'orr.'], bed: [2, 0], plan: [{ way: 0, side: 0 }, { way: 2, side: 1 }, { way: 0, side: 1 }, { way: 2, side: 0 }], role: 'think', dots: 2 },
  // Three tiny tunnels and two photos of a mole, a hedgehog and rabbits.
  { id: 194, place: 'feast', rows: ['mh', 'rr', 'mh'], photos: ['mh', 'hr', ''], plan: [{ way: 1, side: 1 }, { way: 2, side: 0 }, { way: 1, side: 0 }], role: 'small', dots: 1 },
  // Two rooms once more, now with a red sign at the lower door.
  { id: 195, place: 'feast', rows: ['rrrm', 'rmmm'], ends: ['', '<'], rooms: true, plan: [{ way: 1, side: 1 }, { way: 1, side: 1 }, { way: 0, side: 1 }, { way: 1, side: 1 }, { way: 1, side: 1 }, { way: 1, side: 1 }], role: 'think', dots: 2 },
  // The badger again, in the middle of the otters’ party.
  { id: 196, place: 'feast', rows: ['ror.', '.ooo', '#oo.', '.oro'], plan: [{ way: 0, side: 0 }, { way: 0, side: 0 }, { way: 3, side: 0 }, { way: 3, side: 0 }, { way: 0, side: 0 }, { way: 0, side: 0 }], role: 'easy', dots: 1, excuse: 'one push more than an easy level has, but looking only one push ahead already wins nearly nine times in ten' },
  // A bat and a little otter wait outside: who goes in first?
  { id: 197, place: 'feast', rows: ['rRr.', '.obp', 'osB.'], out: 'bO', nests: true, moment: 'carrier', plan: [{ way: 1, side: 0, who: 0 }, { way: 2, side: 0, who: 1 }, { way: 1, side: 0, who: 1 }, { way: 1, side: 0, who: 1 }, { way: 2, side: 0, who: 1 }], role: 'think', dots: 2 },
  // In line again: the squirrel and Pip, with Mouse already inside.
  { id: 198, place: 'feast', rows: ['.hmm', 'ttm.', '.th*', 'mmm.'], out: 'sp', queue: true, plan: [{ way: 0, side: 1, who: 0 }, { way: 1, side: 0, who: 0 }, { way: 2, side: 1, who: 0 }, { way: 0, side: 0, who: 0 }, { way: 1, side: 1, who: 0 }], role: 'easy', dots: 1 },
  // The bend once more, with one name sign: the toads are nearly all in the wrong place.
  { id: 199, place: 'feast', rows: ['mtt.', '.tmm', '.ttt'], bends: ['', 'right', ''], signs: '.t.', plan: [{ way: 0, side: 0 }, { way: 0, side: 0 }, { way: 1, side: 1 }, { way: 1, side: 1 }, { way: 0, side: 1 }, { way: 1, side: 1 }, { way: 0, side: 1 }], role: 'peak', dots: 3 },
  // The last party on the highest hill: four families, Mouse, the squirrel and Pip.
  { id: 200, place: 'feast', rows: ['mhh', 'bbb', 'mrr', 'hrm', '*rr'], out: 'ps', plan: [{ way: 2, side: 1, who: 0 }, { way: 3, side: 1, who: 0 }, { way: 0, side: 1, who: 0 }, { way: 3, side: 1, who: 0 }, { way: 2, side: 0, who: 0 }], role: 'feast', dots: 1 },
];
