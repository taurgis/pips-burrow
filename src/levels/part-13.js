/**
 * @file Levels 121 to 130, in the autumn wood: a fifth tunnel, with the shafts, short and long, signs and
 * the badger back again (docs/level-plan.md section 2). The comment above a level is what there is to see
 * in it.
 */

/** @type {import('../contracts.js').Level[]} */
export const LEVELS = [
  // Five tunnels now, and the moles have two of them. A rabbit and a hedgehog have swapped houses.
  { id: 121, place: 'autumn', rows: ['mm.', 'hrr', 'ttt', 'hhr', 'mm.'], plan: [{ way: 1, side: 1 }, { way: 3, side: 0 }, { way: 1, side: 0 }], role: 'show', dots: 1, lesson: { idea: 'fifth', say: 'fifth.say', win: 'fifth.win' } },
  // Five short tunnels in a zigzag, and only one pair is together.
  { id: 122, place: 'autumn', rows: ['.tm', 'dm.', '.tm', 'tt.', '.dm'], plan: [{ way: 0, side: 0 }, { way: 1, side: 1 }, { way: 4, side: 0 }, { way: 2, side: 1 }, { way: 0, side: 1 }], role: 'easy', dots: 1 },
  // Two ladders, left and right: the animals in the middle can only move along their tunnel.
  { id: 123, place: 'autumn', rows: ['hdh', 'ood', 'hod'], shafts: [0, 2], moment: 'carrier', plan: [{ way: 3, side: 0 }, { way: 1, side: 0 }, { way: 4, side: 0 }, { way: 0, side: 1 }], role: 'think', dots: 2 },
  // A sleepover: the short tunnel is right already, and yet one mole has to move in there.
  { id: 124, place: 'autumn', rows: ['.do.', 'mtdm'], mixed: true, plan: [{ way: 0, side: 0 }, { way: 1, side: 0 }, { way: 0, side: 1 }], role: 'small', dots: 1 },
  // Badger sits at the end of the low tunnel and cannot come out: ducks and rabbits go round him.
  { id: 125, place: 'autumn', rows: ['rrdd', 'ddr#'], plan: [{ way: 0, side: 1 }, { way: 0, side: 1 }, { way: 1, side: 1 }, { way: 0, side: 0 }, { way: 1, side: 1 }, { way: 0, side: 0 }], role: 'think', dots: 2 },
  // The sign on top says ducks, but two otters live there. There are only two ducks in the whole hill.
  { id: 126, place: 'autumn', rows: ['.oo.', 'oood', '.od.'], signs: 'd..', plan: [{ way: 0, side: 0 }, { way: 1, side: 0 }, { way: 0, side: 0 }, { way: 2, side: 0 }, { way: 0, side: 0 }], role: 'easy', dots: 1 },
  // Steps that hang to the right. The top one is home, and two toads want to be together.
  { id: 127, place: 'autumn', rows: ['..hh', '.tth', 'hhth'], plan: [{ way: 1, side: 0 }, { way: 2, side: 0 }, { way: 2, side: 0 }, { way: 1, side: 1 }], role: 'think', dots: 2 },
  // Moles and hedgehogs like a chessboard, and each photo shows its tunnel back to front.
  { id: 128, place: 'autumn', rows: ['hmm', 'mhh', 'mhh', 'hmm'], photos: ['', 'hhm', '', 'mmh'], plan: [{ way: 0, side: 0 }, { way: 1, side: 1 }, { way: 2, side: 0 }, { way: 3, side: 1 }, { way: 0, side: 1 }], role: 'easy', dots: 1 },
  // The sign in the second tunnel says rabbits, and no rabbit lives there yet.
  { id: 129, place: 'autumn', rows: ['ttt', 'tmm', 'rrm', 'mmm', 'ttr'], signs: '.r..t', plan: [{ way: 1, side: 0 }, { way: 2, side: 1 }, { way: 1, side: 0 }, { way: 2, side: 1 }, { way: 1, side: 0 }, { way: 4, side: 0 }, { way: 1, side: 0 }], role: 'peak', dots: 3 },
  // The feast under a pointed roof, with a ladder at the left: every tunnel has a stranger.
  { id: 130, place: 'autumn', rows: ['.hr.', 'rddd', 'ohhh', 'oood'], shafts: [0], plan: [{ way: 0, side: 1 }, { way: 2, side: 1 }, { way: 3, side: 0 }, { way: 1, side: 1 }, { way: 0, side: 0 }], role: 'feast', dots: 1 },
];
