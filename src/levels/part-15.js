/**
 * @file Levels 141 to 150, in the evening: Pip goes to sleep, and from 146 the bats (docs/level-plan.md
 * section 2). The comment above a level is what there is to see in it.
 */

/** @type {import('../contracts.js').Level[]} */
export const LEVELS = [
  // Everybody is home for the night, only Pip is still up: two pushes to bed, among the hedgehogs.
  { id: 141, place: 'evening', rows: ['mmm', 'hhh'], bed: [1, 1], plan: [{ way: 1, side: 0 }, { way: 1, side: 0 }], role: 'show', dots: 1, lesson: { idea: 'bed' } },
  // Pip sleeps upstairs in the otters’ room; below, a toad and a shelduck have each other’s bed.
  { id: 142, place: 'evening', rows: ['oo.', '.td', 'dt.'], bed: [0, 1], plan: [{ way: 0, side: 1 }, { way: 1, side: 0 }, { way: 2, side: 0 }, { way: 1, side: 1 }], role: 'easy', dots: 1 },
  // The toads upstairs sleep already. Pip’s bed is under them, and somebody has to wait outside a while.
  { id: 143, place: 'evening', rows: ['tt.', 'hhr', '.rh'], bed: [1, 2], plan: [{ way: 1, side: 0 }, { way: 1, side: 0 }, { way: 2, side: 1 }, { way: 1, side: 0 }], role: 'think', dots: 2 },
  // A tiny hill at dusk: a shelduck and an otter upstairs, and an otter has strayed in with the shelducks
  // below.
  { id: 144, place: 'evening', rows: ['.do.', 'dddo'], plan: [{ way: 0, side: 1 }, { way: 1, side: 0 }, { way: 0, side: 0 }], role: 'small', dots: 1 },
  // Two long rooms with a red sign at opposite ends. To get to bed, Pip has to push on and on.
  { id: 145, place: 'evening', rows: ['mmom', 'oomo'], ends: ['>', '<'], bed: [0, 1], plan: [{ way: 0, side: 0 }, { way: 0, side: 0 }, { way: 1, side: 1 }, { way: 1, side: 1 }, { way: 1, side: 1 }], role: 'think', dots: 2 },
  // The first bats have come: one hangs among the rabbits, and the diamond has to be sorted out.
  { id: 146, place: 'evening', rows: ['.mb.', 'brrr', '.mr.'], plan: [{ way: 0, side: 1 }, { way: 2, side: 0 }, { way: 1, side: 1 }, { way: 0, side: 0 }], role: 'easy', dots: 1 },
  // Down the stairs to bed: Pip’s bed is on the very last step, and from two ends the same animal can come out.
  { id: 147, place: 'evening', rows: ['td..', 'bdd.', '.btb', '..dd'], bed: [3, 3], plan: [{ way: 3, side: 1 }, { way: 1, side: 1 }, { way: 2, side: 0 }, { way: 2, side: 0 }, { way: 0, side: 0 }], role: 'think', dots: 2 },
  // The first evening sleepover: three shelducks in a row upstairs, and none may share a tunnel.
  { id: 148, place: 'evening', rows: ['ddd', 'oor', 'rro'], mixed: true, plan: [{ way: 1, side: 1 }, { way: 0, side: 0 }, { way: 2, side: 1 }, { way: 0, side: 0 }, { way: 1, side: 0 }], role: 'easy', dots: 1 },
  // A full hill with red signs at the top and the foot. The rabbits sleep already, Pip is far from bed.
  { id: 149, place: 'evening', rows: ['hoo', 'hbo', 'rrr', 'bbh'], ends: ['>', '', '', '<'], bed: [0, 1], plan: [{ way: 0, side: 0 }, { way: 1, side: 1 }, { way: 0, side: 0 }, { way: 1, side: 1 }, { way: 3, side: 1 }, { way: 3, side: 1 }, { way: 3, side: 1 }], role: 'peak', dots: 3 },
  // The evening party: a stranger or two in every tunnel, and a ladder down the right.
  { id: 150, place: 'evening', rows: ['tddd', 'tbbb', 'tthd', 'bhhh'], shafts: [3], plan: [{ way: 3, side: 1 }, { way: 0, side: 1 }, { way: 1, side: 1 }, { way: 2, side: 0 }, { way: 4, side: 0 }], role: 'feast', dots: 1 },
];
