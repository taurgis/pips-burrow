/**
 * @file Levels 161 to 170, in the evening: the queue, two in line at the door (docs/level-plan.md
 * section 2). The comment above a level is what there is to see in it.
 */

/** @type {import('../contracts.js').Level[]} */
export const LEVELS = [
  // The first queue: the mole goes home and lets the rabbit’s turn come.
  { id: 161, place: 'evening', rows: ['rrs', 'mmp'], out: 'mr', queue: true, plan: [{ way: 1, side: 0, who: 0 }, { way: 0, side: 0, who: 0 }], role: 'show', dots: 1, lesson: { idea: 'queue' } },
  // The bats upstairs are home; a rabbit and an otter have each other’s place below.
  { id: 162, place: 'evening', rows: ['bb.', '.or', 'or.'], out: 'sp', queue: true, plan: [{ way: 1, side: 0, who: 0 }, { way: 2, side: 1, who: 0 }, { way: 2, side: 0, who: 0 }, { way: 1, side: 1, who: 0 }], role: 'easy', dots: 1 },
  // Stairs, and two in line at the door: whoever comes out waits for a turn again.
  { id: 163, place: 'evening', rows: ['hd..', 'hmm.', '.dhh', '..hm'], out: 'sp', queue: true, plan: [{ way: 0, side: 1, who: 0 }, { way: 1, side: 1, who: 0 }, { way: 2, side: 1, who: 0 }, { way: 3, side: 0, who: 0 }, { way: 0, side: 0, who: 0 }, { way: 1, side: 0, who: 0 }], role: 'think', dots: 2 },
  // The evening photo wants the upper room with a shelduck between two otters.
  { id: 164, place: 'evening', rows: ['ooo', 'ddd'], photos: ['odo', ''], plan: [{ way: 1, side: 0 }, { way: 0, side: 0 }, { way: 0, side: 0 }, { way: 1, side: 1 }], role: 'small', dots: 1 },
  // Everybody in line for bed, and the ladder is the short way through.
  { id: 165, place: 'evening', rows: ['trb', 'tbt', 'brr'], out: 'sp', shafts: [1], queue: true, moment: 'carrier', plan: [{ way: 0, side: 0, who: 0 }, { way: 2, side: 0, who: 0 }, { way: 2, side: 0, who: 0 }, { way: 3, side: 0, who: 0 }, { way: 0, side: 1, who: 0 }], role: 'think', dots: 2 },
  // A ladder through three rooms of different sizes, and ducks and toads all muddled.
  { id: 166, place: 'evening', rows: ['.td.', 'otod', 'oodd'], shafts: [1], plan: [{ way: 3, side: 1 }, { way: 0, side: 0 }, { way: 2, side: 1 }, { way: 1, side: 0 }, { way: 2, side: 1 }], role: 'easy', dots: 1 },
  // The bats below sleep behind their red sign; above them a hedgehog and a mole have changed places.
  { id: 167, place: 'evening', rows: ['hhm', 'mmh', 'bbb'], out: 'ps', ends: ['>', '', '<'], queue: true, plan: [{ way: 1, side: 0, who: 0 }, { way: 1, side: 0, who: 0 }, { way: 0, side: 0, who: 0 }, { way: 1, side: 1, who: 0 }, { way: 1, side: 1, who: 0 }], role: 'think', dots: 2 },
  // A sleepover with a ladder: two toads and two bats have crept together in the middle.
  { id: 168, place: 'evening', rows: ['tbmh', 'ttbb', 'hmmh'], shafts: [2], mixed: true, plan: [{ way: 2, side: 1 }, { way: 1, side: 0 }, { way: 2, side: 1 }, { way: 3, side: 0 }], role: 'easy', dots: 1 },
  // Rabbits and bats are all tucked in, only the two hedgehogs upstairs are apart. The way goes through the
  // others.
  { id: 169, place: 'evening', rows: ['hbbh', '.bb.', 'rrrr'], shafts: [1], plan: [{ way: 3, side: 1 }, { way: 0, side: 0 }, { way: 1, side: 1 }, { way: 3, side: 1 }, { way: 1, side: 1 }], role: 'peak', dots: 3 },
  // Five little tunnels, one above the other, and a ladder down the middle: the biggest party of the evening.
  { id: 170, place: 'evening', rows: ['oro', 'ort', 'tor', 'dtd', 'odo'], shafts: [1], plan: [{ way: 0, side: 0 }, { way: 5, side: 1 }, { way: 1, side: 0 }, { way: 2, side: 0 }, { way: 0, side: 1 }], role: 'feast', dots: 1 },
];
