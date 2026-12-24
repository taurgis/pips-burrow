/**
 * @file Levels 61 to 70, among the tree roots: the mouse, who is at home everywhere, with the things
 * a child knows by now (docs/level-plan.md). The comment above a level is what there is to see in it.
 */

/** @type {import('../contracts.js').Level[]} */
export const LEVELS = [
  // A mouse sits on top beside a toad, and may stay.
  { id: 61, place: 'roots', rows: ['t*', 'th'], plan: [{ way: 0, side: 0 }, { way: 1, side: 1 }, { way: 0, side: 1 }], role: 'show', dots: 1, lesson: { idea: 'mouse' } },
  // Three steps, and the mouse sits on the middle one.
  { id: 62, place: 'roots', rows: ['mt..', '.*t.', '..rm'], plan: [{ way: 0, side: 0 }, { way: 1, side: 1 }, { way: 2, side: 0 }, { way: 0, side: 1 }], role: 'easy', dots: 1 },
  // The mouse shares the small tunnel with a rabbit, between a long one and one of three.
  { id: 63, place: 'roots', rows: ['mmrr', 'r*..', 'rmr.'], plan: [{ way: 1, side: 0 }, { way: 0, side: 0 }, { way: 2, side: 0 }, { way: 2, side: 0 }, { way: 0, side: 0 }, { way: 1, side: 1 }], role: 'think', dots: 2 },
  // A sleepover in two tunnels, where the mouse may join anybody.
  { id: 64, place: 'roots', rows: ['mt*', 'hth'], mixed: true, plan: [{ way: 0, side: 0 }, { way: 1, side: 0 }, { way: 0, side: 1 }], role: 'small', dots: 1 },
  // Rabbits and toads, all mixed in two long tunnels, and a ladder through both.
  { id: 65, place: 'roots', rows: ['ttrr', 'trtr'], ends: ['>', '>'], shafts: [2], plan: [{ way: 0, side: 0 }, { way: 0, side: 0 }, { way: 2, side: 0 }, { way: 1, side: 0 }, { way: 0, side: 0 }, { way: 2, side: 1 }], role: 'think', dots: 2 },
  // A short tunnel on top and one at the foot, a long one between, and the ladder joins them.
  { id: 66, place: 'roots', rows: ['.mt.', 'htmt', '.ht.'], shafts: [2], plan: [{ way: 3, side: 1 }, { way: 1, side: 1 }, { way: 2, side: 0 }], role: 'easy', dots: 1 },
  // The toads in the middle are at home already, and yet the way goes through them.
  { id: 67, place: 'roots', rows: ['rrr.', '..tt', 'thth'], ends: ['>', '<', ''], plan: [{ way: 1, side: 1 }, { way: 2, side: 0 }, { way: 1, side: 1 }, { way: 2, side: 0 }, { way: 2, side: 0 }, { way: 1, side: 1 }], role: 'think', dots: 2 },
  // A sleepover with a ladder: at first every tunnel has two of a family.
  { id: 68, place: 'roots', rows: ['tth', 'mmh', 'mrr'], shafts: [0], mixed: true, plan: [{ way: 2, side: 1 }, { way: 3, side: 1 }, { way: 2, side: 0 }], role: 'easy', dots: 1 },
  // Four tunnels that lean this way and that, with the mouse in the second.
  { id: 69, place: 'roots', rows: ['ht..', 'tm*.', '.mmt', 'thtt'], plan: [{ way: 0, side: 0 }, { way: 1, side: 0 }, { way: 1, side: 0 }, { way: 2, side: 0 }, { way: 3, side: 1 }, { way: 3, side: 1 }, { way: 0, side: 1 }], role: 'peak', dots: 3 },
  // Four tunnels of hedgehogs and rabbits, a mouse, and a ladder at the right.
  { id: 70, place: 'roots', rows: ['rhh.', 'hr*.', 'hrr.', 'hhr.'], shafts: [2], plan: [{ way: 0, side: 1 }, { way: 2, side: 1 }, { way: 1, side: 1 }, { way: 4, side: 1 }], role: 'feast', dots: 1 },
];
