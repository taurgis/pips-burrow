/**
 * @file Levels 101 to 110, at the stream: two shafts, and from 106 the shelducks
 * (docs/level-plan.md). The comment above a level is what there is to see in it.
 */

/** @type {import('../contracts.js').Level[]} */
export const LEVELS = [
  // Two ladders stick out of the hill; the moles in the middle are at home, the other two trade.
  { id: 101, place: 'stream', rows: ['mrm', 'mmm', 'rmr'], shafts: [0, 2], plan: [{ way: 3, side: 0 }, { way: 4, side: 0 }, { way: 0, side: 1 }], role: 'show', dots: 1, lesson: { idea: 'shafts' } },
  // Toads and hedgehogs sit like a chessboard, with two ladders side by side.
  { id: 102, place: 'stream', rows: ['tthh', 'hhtt'], shafts: [1, 2], plan: [{ way: 2, side: 0 }, { way: 0, side: 1 }, { way: 1, side: 1 }, { way: 0, side: 1 }], role: 'easy', dots: 1 },
  // One stranger in every tunnel, and at the foot the same arrow three times is the way.
  { id: 103, place: 'stream', rows: ['oom', 'mmr', 'rro'], ends: ['', '>', '<'], plan: [{ way: 0, side: 0 }, { way: 1, side: 0 }, { way: 2, side: 1 }, { way: 2, side: 1 }, { way: 2, side: 1 }, { way: 0, side: 1 }], role: 'think', dots: 2 },
  // A small sleepover with a red sign: the two toads upstairs have to part.
  { id: 104, place: 'stream', rows: ['tt', 'mt', 'mh'], ends: ['', '', '<'], mixed: true, plan: [{ way: 0, side: 0 }, { way: 2, side: 1 }, { way: 0, side: 1 }], role: 'small', dots: 1 },
  // Top and foot look finished. The foot is not: it becomes the otters’, by way of a ladder.
  { id: 105, place: 'stream', rows: ['.oo.', 'oohh', '.hh.'], shafts: [1, 2], plan: [{ way: 3, side: 1 }, { way: 2, side: 0 }, { way: 1, side: 1 }, { way: 2, side: 0 }], role: 'think', dots: 2 },
  // The shelducks arrive, one in every tunnel, and want the middle one.
  { id: 106, place: 'stream', rows: ['rrd', 'drm', 'dmm'], plan: [{ way: 0, side: 0 }, { way: 1, side: 0 }, { way: 2, side: 1 }, { way: 1, side: 0 }, { way: 0, side: 1 }], role: 'easy', dots: 1 },
  // A shelduck and a rabbit wait outside; Badger gets the rabbits for neighbours and the
  // shelducks gather at the foot.
  { id: 107, place: 'stream', rows: ['mmm', 'rmm', 'd#p', 'dsm'], out: 'dr', plan: [{ way: 2, side: 0, who: 0 }, { way: 2, side: 1, who: 1 }, { way: 3, side: 0, who: 1 }, { way: 1, side: 1, who: 1 }, { way: 2, side: 1, who: 1 }, { way: 3, side: 0, who: 1 }], role: 'think', dots: 2 },
  // A sleepover with two ladders: at the start there is a pair of the same kind in every tunnel.
  { id: 108, place: 'stream', rows: ['hhd', 'odd', 'ooh'], shafts: [0, 2], mixed: true, plan: [{ way: 0, side: 0 }, { way: 4, side: 0 }, { way: 3, side: 1 }], role: 'easy', dots: 1 },
  // An otter and a shelduck wait, a red sign closes one mouth at the foot, and the rabbits
  // need two tunnels.
  { id: 109, place: 'stream', rows: ['dpo', 'rrs', 'rdr', 'rro'], out: 'od', ends: ['', '', '', '<'], plan: [{ way: 3, side: 1, who: 0 }, { way: 1, side: 0, who: 0 }, { way: 0, side: 0, who: 1 }, { way: 3, side: 1, who: 1 }, { way: 2, side: 0, who: 1 }, { way: 2, side: 0, who: 1 }, { way: 0, side: 0, who: 1 }], role: 'peak', dots: 3 },
  // The big party: four long tunnels, four families and two ladders.
  { id: 110, place: 'stream', rows: ['hrdh', 'ddod', 'ooro', 'rhrh'], shafts: [1, 2], plan: [{ way: 3, side: 0 }, { way: 5, side: 0 }, { way: 0, side: 1 }, { way: 0, side: 1 }, { way: 3, side: 1 }], role: 'feast', dots: 1 },
];
