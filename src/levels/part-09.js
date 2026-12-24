/**
 * @file Levels 81 to 90, at the stream: the badger, who moves along and never comes out, and from 86
 * the otters (docs/level-plan.md). The comment above a level is what there is to see in it.
 */

/** @type {import('../contracts.js').Level[]} */
export const LEVELS = [
  // Badger lies upstairs beside the rabbit. He only shuffles along, so the rabbit has to leave
  // and a mole goes up to him.
  { id: 81, place: 'stream', rows: ['#r', 'mr'], plan: [{ way: 0, side: 0 }, { way: 1, side: 1 }, { way: 0, side: 1 }], role: 'show', dots: 1, lesson: { idea: 'badger' } },
  // Three steps with Badger at the foot: his hedgehog goes all the way up, and a rabbit comes
  // down to keep him company.
  { id: 82, place: 'stream', rows: ['mr.', 'mmh', '.#h'], plan: [{ way: 0, side: 0 }, { way: 2, side: 0 }, { way: 0, side: 0 }, { way: 1, side: 0 }, { way: 0, side: 0 }], role: 'easy', dots: 1 },
  // Badger and the rabbit look fine together, and yet the rabbit is needed below.
  { id: 83, place: 'stream', rows: ['hh', '#r', 'rm', 'tm'], plan: [{ way: 1, side: 0 }, { way: 2, side: 0 }, { way: 3, side: 1 }, { way: 1, side: 1 }], role: 'think', dots: 2 },
  // A sleepover: the two hedgehogs have to part, and one of them stays with Badger.
  { id: 84, place: 'stream', rows: ['r#', 'tr', 'hh'], mixed: true, plan: [{ way: 0, side: 1 }, { way: 2, side: 0 }, { way: 0, side: 0 }], role: 'small', dots: 1 },
  // The ladder at the left is the way past Badger: the moles gather at the foot.
  { id: 85, place: 'stream', rows: ['mrr', 'm#r', 'rrm'], shafts: [0], plan: [{ way: 0, side: 1 }, { way: 2, side: 1 }, { way: 3, side: 0 }, { way: 0, side: 0 }], role: 'think', dots: 2 },
  // The otters arrive, on two different steps of the stairs, and want to be together.
  { id: 86, place: 'stream', rows: ['..rr', '.ro.', 'ro..'], plan: [{ way: 1, side: 0 }, { way: 2, side: 1 }, { way: 1, side: 1 }], role: 'easy', dots: 1 },
  // A long staircase: Mouse ends between two moles, and the otters get the top and the foot.
  { id: 87, place: 'stream', rows: ['m*..', 'hom.', '.ohh', '..oo'], plan: [{ way: 0, side: 0 }, { way: 1, side: 1 }, { way: 2, side: 1 }, { way: 0, side: 0 }, { way: 1, side: 1 }, { way: 0, side: 0 }], role: 'think', dots: 2 },
  // The upper tunnel is free; the lower one has to look like the photo: two otters, then a rabbit.
  { id: 88, place: 'stream', rows: ['ror', 'oro'], photos: ['', 'oor'], plan: [{ way: 0, side: 0 }, { way: 0, side: 0 }, { way: 1, side: 0 }, { way: 0, side: 0 }, { way: 0, side: 0 }], role: 'easy', dots: 1 },
  // An hourglass: Badger walks to the end of his long tunnel while the rabbits move in behind him.
  { id: 89, place: 'stream', rows: ['.ro.', 'rm#o', 'rmmm', '.oo.'], plan: [{ way: 1, side: 0 }, { way: 0, side: 1 }, { way: 1, side: 1 }, { way: 2, side: 1 }, { way: 1, side: 1 }, { way: 1, side: 1 }, { way: 2, side: 0 }], role: 'peak', dots: 3 },
  // A full hill with a ladder, where the last push, down the ladder, puts every home right.
  { id: 90, place: 'stream', rows: ['hoh', 'omo', 'mhr', 'rm#'], shafts: [1], plan: [{ way: 3, side: 1 }, { way: 2, side: 0 }, { way: 3, side: 1 }, { way: 2, side: 0 }, { way: 4, side: 0 }], role: 'feast', dots: 1 },
];
