/**
 * @file Levels 51 to 60, among the tree roots: tunnels with only one way in, with signs, the shaft and
 * the sleepover again (docs/level-plan.md). The comment above a level is what there is to see in it.
 */

/** @type {import('../contracts.js').Level[]} */
export const LEVELS = [
  // Two little tunnels with a red sign on opposite sides: the toad goes round, and Pip is inside.
  { id: 51, place: 'roots', rows: ['rt', 'pr'], out: 't', ends: ['>', '<'], plan: [{ way: 0, side: 0 }, { way: 0, side: 0 }, { way: 1, side: 1 }], role: 'show', dots: 1, lesson: { idea: 'ends' } },
  // Three steps down to the right, and every red sign is at the right.
  { id: 52, place: 'roots', rows: ['th..', '.tr.', '..rh'], ends: ['>', '>', '>'], plan: [{ way: 0, side: 0 }, { way: 0, side: 0 }, { way: 1, side: 0 }, { way: 2, side: 0 }, { way: 0, side: 0 }], role: 'easy', dots: 1 },
  // The hedgehogs on top are at home already. Below them, push on until the right one comes out.
  { id: 53, place: 'roots', rows: ['hhh', 'hhm', 'mmh'], ends: ['>', '', '<'], plan: [{ way: 1, side: 0 }, { way: 2, side: 1 }, { way: 2, side: 1 }, { way: 2, side: 1 }, { way: 1, side: 1 }], role: 'think', dots: 2 },
  // A tiny sleepover: two toads share a bed, and two moles share another.
  { id: 54, place: 'roots', rows: ['hm', 'tt', 'mm'], ends: ['>', '<', '>'], mixed: true, plan: [{ way: 1, side: 1 }, { way: 1, side: 1 }, { way: 2, side: 0 }, { way: 1, side: 1 }], role: 'small', dots: 1 },
  // A zigzag with a sign beside each tunnel: the toads are home, the moles and rabbits are muddled.
  { id: 55, place: 'roots', rows: ['ttt.', '.mmr', 'rrm.'], ends: ['', '<', '>'], signs: 'trm', plan: [{ way: 2, side: 0 }, { way: 2, side: 0 }, { way: 1, side: 1 }, { way: 2, side: 0 }, { way: 1, side: 1 }, { way: 2, side: 0 }], role: 'think', dots: 2 },
  // An hourglass with a root ladder through its narrow waist.
  { id: 56, place: 'roots', rows: ['rmtm', '.mt.', 'rmrr'], shafts: [1], plan: [{ way: 0, side: 1 }, { way: 3, side: 1 }, { way: 1, side: 1 }, { way: 0, side: 0 }], role: 'easy', dots: 1 },
  // Every red sign is at the right: the ladder is the only way back.
  { id: 57, place: 'roots', rows: ['mht', 'hht', 'tmm'], ends: ['>', '>', '>'], shafts: [2], moment: 'carrier', plan: [{ way: 0, side: 0 }, { way: 2, side: 0 }, { way: 0, side: 0 }, { way: 3, side: 1 }, { way: 0, side: 0 }, { way: 3, side: 1 }], role: 'think', dots: 2 },
  // Stairs for a sleepover: the hedgehogs at the top have each other all day.
  { id: 58, place: 'roots', rows: ['hh..', 'mht.', 'tmrt'], mixed: true, plan: [{ way: 0, side: 0 }, { way: 2, side: 0 }, { way: 0, side: 1 }], role: 'easy', dots: 1 },
  // Four crooked tunnels, red signs left and right in turn, and three toads on top.
  { id: 59, place: 'roots', rows: ['tttm', '.hr.', 'htm.', '.hrr'], ends: ['>', '<', '>', '<'], plan: [{ way: 1, side: 1 }, { way: 2, side: 0 }, { way: 1, side: 1 }, { way: 3, side: 1 }, { way: 2, side: 0 }, { way: 0, side: 0 }, { way: 1, side: 1 }], role: 'peak', dots: 3 },
  // A full hill: the hedgehogs at the foot are home, and the ladder runs through their tunnel too.
  { id: 60, place: 'roots', rows: ['mrm.', 'mtt.', '.trr', '.hhh'], ends: ['>', '', '<', ''], shafts: [1], plan: [{ way: 1, side: 0 }, { way: 3, side: 0 }, { way: 4, side: 1 }, { way: 2, side: 1 }, { way: 1, side: 1 }], role: 'feast', dots: 1 },
];
