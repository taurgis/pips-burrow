/**
 * @file Levels 71 to 80, among the tree roots: the photo, with tunnels that have to look exactly like
 * it (docs/level-plan.md). The comment above a level is what there is to see in it.
 */

/** @type {import('../contracts.js').Level[]} */
export const LEVELS = [
  // One photo under the lower tunnel; the upper one is free.
  { id: 71, place: 'roots', rows: ['rmm', 'mrr'], photos: ['', 'rrm'], plan: [{ way: 0, side: 0 }, { way: 1, side: 1 }, { way: 0, side: 1 }], role: 'show', dots: 1, lesson: { idea: 'photos' } },
  // One photo at the middle tunnel, in a hill of toads and rabbits: a breather.
  { id: 72, place: 'roots', rows: ['trr', 'ttr', 'rrr'], photos: ['', 'trr', ''], plan: [{ way: 0, side: 0 }, { way: 1, side: 1 }, { way: 0, side: 1 }], role: 'easy', dots: 1 },
  // The same photo hangs twice, and the moles sit where one of them belongs.
  { id: 73, place: 'roots', rows: ['tht.', 'hht.', 'mmm.'], shafts: [1], photos: ['tmh', '', 'tmh'], moment: 'carrier', plan: [{ way: 0, side: 0 }, { way: 3, side: 1 }, { way: 0, side: 0 }, { way: 2, side: 1 }, { way: 3, side: 1 }], role: 'think', dots: 2 },
  // Four tiny tunnels for a sleepover, and only the two rabbits share a bed.
  { id: 74, place: 'roots', rows: ['tm', 'rr', 'mh', 'tm'], mixed: true, plan: [{ way: 0, side: 0 }, { way: 1, side: 0 }, { way: 0, side: 1 }], role: 'small', dots: 1 },
  // Everything looks tidy, and yet the photo at the foot wants something else.
  { id: 75, place: 'roots', rows: ['hhh', 'mmm', 'hhh'], ends: ['>', '<', '>'], photos: ['', '', 'mhh'], plan: [{ way: 1, side: 1 }, { way: 1, side: 1 }, { way: 1, side: 1 }, { way: 2, side: 0 }, { way: 1, side: 1 }], role: 'think', dots: 2 },
  // Three steps with a mouse on top, and one rabbit among the hedgehogs.
  { id: 76, place: 'roots', rows: ['*r..', 'rhhh', '..hm'], plan: [{ way: 0, side: 1 }, { way: 2, side: 1 }, { way: 1, side: 1 }, { way: 0, side: 0 }], role: 'easy', dots: 1 },
  // Rabbits nearly everywhere, and the photo at the foot wants a hedgehog at the end.
  { id: 77, place: 'roots', rows: ['rh..', 'rrr.', 'rhrr'], photos: ['', '', 'rrrh'], plan: [{ way: 0, side: 1 }, { way: 2, side: 0 }, { way: 2, side: 0 }, { way: 0, side: 0 }], role: 'think', dots: 2 },
  // The moles below are at home, and the top tunnel only lets you in from the right.
  { id: 78, place: 'roots', rows: ['thhh', '.th.', 'mmmm'], ends: ['<', '', ''], plan: [{ way: 1, side: 0 }, { way: 0, side: 1 }, { way: 1, side: 1 }], role: 'easy', dots: 1 },
  // Two photos in the middle of a high hill, and hardly anybody is where they should be.
  { id: 79, place: 'roots', rows: ['mt..', 'mtt.', 'mrrt', '.tmr'], photos: ['', 'trr', 'mtmm', ''], plan: [{ way: 0, side: 1 }, { way: 2, side: 0 }, { way: 2, side: 0 }, { way: 1, side: 1 }, { way: 2, side: 0 }, { way: 1, side: 1 }, { way: 0, side: 0 }], role: 'peak', dots: 3 },
  // A full hill with a ladder and two red signs, and moles everywhere at the bottom.
  { id: 80, place: 'roots', rows: ['mhhr', 'rrmr', 'mmmh', 'mmmh'], ends: ['<', '<', '', ''], shafts: [2], plan: [{ way: 2, side: 0 }, { way: 0, side: 1 }, { way: 3, side: 0 }, { way: 4, side: 0 }, { way: 2, side: 1 }], role: 'feast', dots: 1 },
];
