/**
 * @file Levels 111 to 120, in the autumn wood: the little one, whose nest is the middle place of a
 * tunnel (docs/level-plan.md section 2), with the mouse, name signs and one way back again. The comment
 * above a level is what there is to see in it.
 */

/** @type {import('../contracts.js').Level[]} */
export const LEVELS = [
  // Only rabbits, and each little one lies beside its nest. Pip is inside: from which side does the rabbit go in?
  { id: 111, place: 'autumn', rows: ['Rrr', 'Rrp'], out: 'r', nests: true, plan: [{ way: 0, side: 0 }, { way: 1, side: 0 }], role: 'show', dots: 1, lesson: { idea: 'nests' } },
  // A little duck waits outside. One little otter sleeps beside its nest, and an otter lodges with the ducks.
  { id: 112, place: 'autumn', rows: ['dod', 'Ooo', 'Oop'], out: 'D', nests: true, plan: [{ way: 0, side: 0 }, { way: 0, side: 0 }, { way: 1, side: 0 }, { way: 2, side: 0 }], role: 'easy', dots: 1 },
  // The moles on top are right. Below, a rabbit and an otter have each other's house, behind red signs.
  { id: 113, place: 'autumn', rows: ['mMm', 'rRo', 'roO'], ends: ['>', '>', '<'], nests: true, plan: [{ way: 1, side: 0 }, { way: 2, side: 1 }, { way: 1, side: 0 }, { way: 1, side: 0 }, { way: 1, side: 0 }], role: 'think', dots: 2 },
  // Every family is at home already, and the photo in the middle still asks for a duck beside a toad.
  { id: 114, place: 'autumn', rows: ['hh', 'tt', 'dd'], photos: ['', 'dt', ''], plan: [{ way: 1, side: 1 }, { way: 2, side: 0 }, { way: 1, side: 0 }], role: 'small', dots: 1 },
  // Two signs say where the ducks and the otters live, and the middle tunnel opens on one side only.
  { id: 115, place: 'autumn', rows: ['odd', 'dto', 'ott'], ends: ['', '>', ''], signs: 'do.', plan: [{ way: 0, side: 1 }, { way: 1, side: 0 }, { way: 1, side: 0 }, { way: 2, side: 1 }, { way: 1, side: 0 }, { way: 0, side: 0 }], role: 'think', dots: 2 },
  // A zigzag of three small tunnels: the two signs below leave only one family for the top.
  { id: 116, place: 'autumn', rows: ['rd.', '.od', 'or.'], signs: '.dr', plan: [{ way: 0, side: 0 }, { way: 1, side: 1 }, { way: 0, side: 0 }, { way: 2, side: 1 }, { way: 0, side: 0 }], role: 'easy', dots: 1 },
  // The little otter is in a nest already, but with a toad. Each tunnel opens on one side only.
  { id: 117, place: 'autumn', rows: ['otT', 'oOt'], ends: ['<', '>'], nests: true, plan: [{ way: 1, side: 0 }, { way: 0, side: 1 }, { way: 1, side: 0 }, { way: 1, side: 0 }, { way: 1, side: 0 }], role: 'think', dots: 2 },
  // A bay in the hill, with a short tunnel in the middle. Mouse may stay with anybody.
  { id: 118, place: 'autumn', rows: ['hh*o', 'oh..', 'hhhh'], plan: [{ way: 0, side: 0 }, { way: 1, side: 0 }, { way: 0, side: 1 }], role: 'easy', dots: 1 },
  // Both little moles are in the top tunnel, which looks right: one of them has to leave through it.
  { id: 119, place: 'autumn', rows: ['.MMm', 'mhm.', 'mhH.'], nests: true, plan: [{ way: 0, side: 1 }, { way: 1, side: 0 }, { way: 1, side: 0 }, { way: 2, side: 1 }, { way: 0, side: 0 }], role: 'peak', dots: 3 },
  // The wood has a party: the hedgehogs below are home, and each tunnel above has one stranger.
  { id: 120, place: 'autumn', rows: ['drdd', 'orrr', 'dooo', 'hhhh'], ends: ['', '<', '', ''], plan: [{ way: 2, side: 1 }, { way: 0, side: 1 }, { way: 0, side: 1 }, { way: 1, side: 1 }, { way: 2, side: 0 }], role: 'feast', dots: 1 },
];
