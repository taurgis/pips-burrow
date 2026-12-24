/**
 * @file Levels 131 to 140, in the autumn wood: the bend, two tunnels that are one long way, with the
 * badger, the mouse and two outside back again (docs/level-plan.md section 2). The comment above a level
 * is what there is to see in it.
 */

/** @type {import('../contracts.js').Level[]} */
export const LEVELS = [
  // The first bend: the two top tunnels are one long way round. An otter and two ducks have to swap.
  { id: 131, place: 'autumn', rows: ['ddd', 'odd', 'ood'], bends: ['right', '', ''], plan: [{ way: 0, side: 0 }, { way: 1, side: 0 }, { way: 0, side: 1 }], role: 'show', dots: 1, lesson: { idea: 'bend' } },
  // A bend again, with a fourth tunnel that juts out: toads sit on top, hedgehogs below them.
  { id: 132, place: 'autumn', rows: ['.ttt', '.hht', '.hrr', 'trt.'], bends: ['right', '', '', ''], plan: [{ way: 1, side: 1 }, { way: 0, side: 1 }, { way: 2, side: 0 }, { way: 2, side: 0 }, { way: 1, side: 0 }], role: 'easy', dots: 1 },
  // The bend is at the left now. So many otters: from which end does each rabbit come?
  { id: 133, place: 'autumn', rows: ['rooo', 'oorr', 'ooor'], bends: ['', 'left', ''], plan: [{ way: 0, side: 1 }, { way: 1, side: 0 }, { way: 1, side: 0 }, { way: 0, side: 0 }], role: 'think', dots: 2 },
  // A sleepover on four little steps: the two rabbits on the second one know each other already.
  { id: 134, place: 'autumn', rows: ['dd..', '.rr.', '..or', '.od.'], mixed: true, plan: [{ way: 0, side: 0 }, { way: 1, side: 0 }, { way: 0, side: 1 }], role: 'small', dots: 1 },
  // A mole and an otter wait outside. It takes both of them: who goes in first?
  { id: 135, place: 'autumn', rows: ['rrs', 'mom', 'pro'], out: 'mo', moment: 'carrier', plan: [{ way: 1, side: 0, who: 0 }, { way: 1, side: 0, who: 0 }, { way: 2, side: 1, who: 0 }, { way: 2, side: 1, who: 1 }, { way: 0, side: 0, who: 1 }], role: 'think', dots: 2 },
  // Badger sits between a toad and a mole and stays there. The ducks below are home.
  { id: 136, place: 'autumn', rows: ['.mt.', '.t#m', 'dddd'], plan: [{ way: 0, side: 0 }, { way: 1, side: 0 }, { way: 0, side: 1 }], role: 'easy', dots: 1 },
  // A rabbit and Mouse wait outside. Mouse may stay anywhere, so choose who goes in.
  { id: 137, place: 'autumn', rows: ['mrrs', 'prmm'], out: 'r*', plan: [{ way: 0, side: 1, who: 0 }, { way: 1, side: 1, who: 0 }, { way: 1, side: 1, who: 1 }, { way: 0, side: 0, who: 1 }, { way: 0, side: 0, who: 1 }], role: 'think', dots: 2 },
  // Two photos under the two lower tunnels; the top one is free.
  { id: 138, place: 'autumn', rows: ['.tht', '.dhd', 'dth.'], photos: ['', 'hhd', 'ddt'], plan: [{ way: 1, side: 1 }, { way: 2, side: 0 }, { way: 1, side: 0 }], role: 'easy', dots: 1 },
  // Steps with a bend at the foot. The hedgehogs on the third step are home, and the way goes through them.
  { id: 139, place: 'autumn', rows: ['rm..', 'mhr.', '.hhh', '..rh'], bends: ['', '', 'right', ''], plan: [{ way: 2, side: 0 }, { way: 1, side: 1 }, { way: 0, side: 1 }, { way: 1, side: 1 }, { way: 2, side: 1 }], role: 'peak', dots: 3 },
  // The feast on five floors: the ducks on top are home, and their tunnel bends into the next one.
  { id: 140, place: 'autumn', rows: ['.ddd', '.rdd', '.hho', 'rrh.', 'ood.'], bends: ['right', '', '', '', ''], plan: [{ way: 0, side: 0 }, { way: 2, side: 0 }, { way: 1, side: 0 }, { way: 3, side: 0 }, { way: 0, side: 1 }], role: 'feast', dots: 1 },
];
