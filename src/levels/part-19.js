/**
 * @file Levels 181 to 190, the party on the hill: the old hill, with high and crooked shapes (docs/level-plan.md
 * section 2). The comment above a level is what there is to see in it.
 */

/** @type {import('../contracts.js').Level[]} */
export const LEVELS = [
  // An old squat hill: Pip’s bed is in the long tunnel downstairs, under three hedgehogs.
  { id: 181, place: 'feast', rows: ['.ht.', 'thhh'], bed: [1, 2], plan: [{ way: 1, side: 1 }, { way: 0, side: 1 }, { way: 1, side: 1 }], role: 'show', dots: 1 },
  // Stairs that turn back, a ladder down the middle of them, and two outside.
  { id: 182, place: 'feast', rows: ['rt..', '.dr.', '..dr', '.rt.'], out: 'ps', shafts: [1], plan: [{ way: 0, side: 0, who: 0 }, { way: 4, side: 1, who: 0 }, { way: 2, side: 1, who: 0 }, { way: 0, side: 1, who: 0 }], role: 'easy', dots: 1 },
  // Two stand in line, and the badger waits at the bottom door.
  { id: 183, place: 'feast', rows: ['.mmb', 'mmm.', '.#mb'], out: 'sp', queue: true, plan: [{ way: 0, side: 0, who: 0 }, { way: 0, side: 1, who: 0 }, { way: 2, side: 0, who: 0 }, { way: 2, side: 0, who: 0 }, { way: 2, side: 1, who: 0 }, { way: 0, side: 0, who: 0 }], role: 'think', dots: 2 },
  // A little mole waits outside, and Pip is asleep in the middle of the muddle.
  { id: 184, place: 'feast', rows: ['tTt.', '.mpm', 'Mmm.'], out: 'M', nests: true, plan: [{ way: 1, side: 0 }, { way: 2, side: 0 }, { way: 1, side: 0 }], role: 'small', dots: 1 },
  // Two rooms, one above the other: a mole and a hedgehog wait outside, and the squirrel is in already.
  { id: 185, place: 'feast', rows: ['msmh', 'hhmp'], out: 'mh', rooms: true, moment: 'carrier', plan: [{ way: 0, side: 0, who: 0 }, { way: 0, side: 0, who: 0 }, { way: 0, side: 0, who: 1 }, { way: 1, side: 0, who: 1 }, { way: 1, side: 1, who: 0 }], role: 'think', dots: 2 },
  // Two ladders in an old hill, and the badger at the top of one.
  { id: 186, place: 'feast', rows: ['.th#', '.hdt', 'too.', 'odd.'], shafts: [0, 3], plan: [{ way: 0, side: 1 }, { way: 1, side: 0 }, { way: 1, side: 0 }, { way: 4, side: 1 }, { way: 5, side: 1 }], role: 'easy', dots: 1 },
  // Badger has curled up at the door of the lowest nest.
  { id: 187, place: 'feast', rows: ['tot.', '.ToO', '#Oo.'], nests: true, plan: [{ way: 0, side: 0 }, { way: 0, side: 0 }, { way: 1, side: 1 }, { way: 0, side: 0 }, { way: 0, side: 0 }], role: 'think', dots: 2 },
  // A crooked hill with narrow and wide floors: two wait outside.
  { id: 188, place: 'feast', rows: ['.tm.', 'ommm', '.hh.', 'ttto'], out: 'ps', plan: [{ way: 0, side: 0, who: 0 }, { way: 1, side: 1, who: 0 }, { way: 0, side: 0, who: 0 }, { way: 3, side: 0, who: 0 }, { way: 0, side: 0, who: 0 }], role: 'easy', dots: 1 },
  // The long way round at the left, and the badger in the tunnel under it.
  { id: 189, place: 'feast', rows: ['.dmm', '.dmm', '#mm.', 'mdm.'], bends: ['left', '', '', ''], plan: [{ way: 1, side: 0 }, { way: 0, side: 0 }, { way: 0, side: 0 }, { way: 2, side: 0 }, { way: 2, side: 0 }, { way: 0, side: 1 }, { way: 1, side: 1 }], role: 'peak', dots: 3 },
  // The tall old tower: five little floors of two, one stepping over the other.
  { id: 190, place: 'feast', rows: ['hb..', '.dd.', '..dh', '.bb.', 'bd..'], out: 'ps', plan: [{ way: 0, side: 0, who: 0 }, { way: 4, side: 0, who: 0 }, { way: 2, side: 0, who: 0 }, { way: 0, side: 1, who: 0 }], role: 'feast', dots: 1 },
];
