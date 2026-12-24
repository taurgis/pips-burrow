/**
 * @file Levels 151 to 160, in the evening: two rooms, the left and the right half of the hill
 * (docs/level-plan.md section 2). The comment above a level is what there is to see in it.
 */

/** @type {import('../contracts.js').Level[]} */
export const LEVELS = [
  // The first two rooms: upstairs shows how, toads left and bats right. Downstairs has to slide over.
  { id: 151, place: 'evening', rows: ['ttbb', 'bptt'], out: 'b', rooms: true, plan: [{ way: 1, side: 1 }, { way: 1, side: 1 }], role: 'show', dots: 1, lesson: { idea: 'rooms' } },
  // Pip sits among the toads on the right, and one toad has strayed to the hedgehogs’ side.
  { id: 152, place: 'evening', rows: ['hhtp', 'thtt'], out: 'h', rooms: true, plan: [{ way: 0, side: 0 }, { way: 1, side: 1 }, { way: 0, side: 1 }, { way: 1, side: 0 }], role: 'easy', dots: 1 },
  // Badger lies where the last rabbit wants to be. The shelducks in the middle are home already.
  { id: 153, place: 'evening', rows: ['rrm#', '.dd.', 'rrmm'], plan: [{ way: 0, side: 1 }, { way: 0, side: 1 }, { way: 2, side: 0 }, { way: 0, side: 0 }, { way: 2, side: 0 }, { way: 0, side: 0 }], role: 'think', dots: 2 },
  // Three little tunnels, the top and the foot like mirror pictures, and Pip’s bed in the middle one.
  { id: 154, place: 'evening', rows: ['ro', 'rr', 'or'], bed: [1, 1], plan: [{ way: 1, side: 1 }, { way: 0, side: 0 }, { way: 2, side: 0 }], role: 'small', dots: 1 },
  // Badger snores upstairs on the right. The shelducks sleep on top of the bats, but rooms go left and right.
  { id: 155, place: 'evening', rows: ['ddp#', 'bbbd'], out: 'd', rooms: true, plan: [{ way: 1, side: 1 }, { way: 0, side: 1 }, { way: 0, side: 1 }, { way: 0, side: 1 }], role: 'think', dots: 2 },
  // Stairs, with the mouse on the middle step: she may stay wherever she likes.
  { id: 156, place: 'evening', rows: ['..tm', '.o*m', 'ooot'], plan: [{ way: 0, side: 0 }, { way: 1, side: 1 }, { way: 2, side: 0 }, { way: 0, side: 1 }], role: 'easy', dots: 1 },
  // The mouse waits outside. Which room has a place for her when the others have changed over?
  { id: 157, place: 'evening', rows: ['hhpm', 'hhmm'], out: '*', rooms: true, plan: [{ way: 0, side: 0 }, { way: 1, side: 0 }, { way: 1, side: 0 }, { way: 0, side: 0 }], role: 'think', dots: 2 },
  // Bats hang in a row in the middle, and Badger sleeps at the very bottom.
  { id: 158, place: 'evening', rows: ['rb.', 'bbb', 'dbb', '.#d'], plan: [{ way: 3, side: 0 }, { way: 0, side: 0 }, { way: 2, side: 1 }, { way: 0, side: 0 }, { way: 3, side: 1 }], role: 'easy', dots: 1 },
  // Each floor is one family already, but rooms go left and right, and red signs close the right side.
  { id: 159, place: 'evening', rows: ['rrrr', 'oooo'], ends: ['>', '>'], rooms: true, plan: [{ way: 0, side: 0 }, { way: 1, side: 0 }, { way: 0, side: 0 }, { way: 1, side: 0 }, { way: 0, side: 0 }, { way: 0, side: 0 }, { way: 0, side: 0 }], role: 'peak', dots: 3 },
  // The evening party in a diamond: four families, and the mouse tucked in at the side.
  { id: 160, place: 'evening', rows: ['.mo.', 'mmmb', 'ohh*', '.hb.'], plan: [{ way: 0, side: 1 }, { way: 1, side: 0 }, { way: 3, side: 1 }, { way: 2, side: 1 }, { way: 0, side: 0 }], role: 'feast', dots: 1 },
];
