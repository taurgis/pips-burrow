/** Levels 1 to 10 as they were played in the sketch, in the form of src/contracts.js. */
/** @type {import('../../../src/contracts.js').Level[]} */
export const LEVELS = [
  { id: 1, place: 'meadow', rows: ['rpr'], out: 'r', plan: [{ way: 0, side: 0 }, { way: 0, side: 0 }], role: 'show', dots: 1, lesson: { idea: 'push', say: 'level1.say', win: 'level1.win', hand: true } },
  { id: 2, place: 'meadow', rows: ['rm', 'mr'], plan: [{ way: 0, side: 0 }, { way: 1, side: 0 }, { way: 0, side: 1 }], role: 'easy', dots: 1, lesson: { idea: 'home', say: 'level2.say', win: 'level2.win' } },
  { id: 3, place: 'meadow', rows: ['mmr', 'rrm'], plan: [{ way: 0, side: 0 }, { way: 1, side: 0 }, { way: 0, side: 1 }], role: 'easy', dots: 1, lesson: { idea: 'peek', say: 'level3.say', win: 'level3.win' } },
  { id: 4, place: 'meadow', rows: ['rm', 'rh', 'hm'], plan: [{ way: 0, side: 0 }, { way: 2, side: 1 }, { way: 1, side: 1 }, { way: 0, side: 1 }], role: 'small', dots: 1, lesson: { idea: 'home', say: 'level4.say', win: 'level4.win' } },
  { id: 5, place: 'meadow', rows: ['hhr', 'mmm', 'rrh'], plan: [{ way: 0, side: 0 }, { way: 2, side: 0 }, { way: 0, side: 1 }], role: 'easy', dots: 1, lesson: { idea: 'home', say: 'level5.say', win: 'level5.win' } },
  { id: 6, place: 'meadow', rows: ['rmr', 'mrm'], plan: [{ way: 0, side: 0 }, { way: 0, side: 0 }, { way: 1, side: 0 }, { way: 1, side: 0 }, { way: 0, side: 0 }, { way: 0, side: 0 }], role: 'think', dots: 2, lesson: { idea: 'side', say: 'level6.say', win: 'level6.win' } },
  { id: 7, place: 'meadow', rows: ['rrmr', 'rmmm'], plan: [{ way: 1, side: 1 }, { way: 0, side: 0 }, { way: 0, side: 0 }, { way: 1, side: 0 }], role: 'think', dots: 2, lesson: { idea: 'side', say: 'level7.say', win: 'level7.win' } },
  { id: 8, place: 'meadow', rows: ['rhh', 'mrr', 'hmm'], plan: [{ way: 0, side: 1 }, { way: 1, side: 1 }, { way: 2, side: 1 }, { way: 0, side: 0 }], role: 'easy', dots: 1, lesson: { idea: 'home', say: 'level8.say', win: 'level8.win' } },
  { id: 9, place: 'meadow', rows: ['mrh', 'mhm', 'rrh'], plan: [{ way: 2, side: 0 }, { way: 0, side: 1 }, { way: 1, side: 0 }, { way: 1, side: 0 }, { way: 0, side: 1 }, { way: 2, side: 1 }], role: 'peak', dots: 3, lesson: { idea: 'plan', say: 'level9.say', win: 'level9.win' } },
  { id: 10, place: 'meadow', rows: ['mrrr', 'hmmm', 'rhhh'], plan: [{ way: 0, side: 1 }, { way: 1, side: 1 }, { way: 2, side: 1 }, { way: 0, side: 0 }], role: 'feast', dots: 1, lesson: { idea: 'party', say: 'level10.say', win: 'level10.win' } },
];
/** One small example of every later thing, with the number of the level that brings it. Examples, not the levels themselves. */
/** @type {import('../../../src/contracts.js').Level[]} */
export const EXAMPLES = [
  { id: 11, place: 'meadow', rows: ['rrm', 'mmr'], signs: 'mr', plan: [{ way: 0, side: 1 }, { way: 1, side: 1 }, { way: 0, side: 1 }, { way: 1, side: 1 }, { way: 0, side: 0 }, { way: 0, side: 0 }], role: 'show', dots: 1, lesson: { idea: 'signs' } },
  { id: 21, place: 'patch', rows: ['.rh.', 'hmm.', 'mrhh'], plan: [{ way: 0, side: 0 }, { way: 2, side: 1 }, { way: 1, side: 1 }, { way: 2, side: 1 }, { way: 0, side: 1 }], role: 'show', dots: 1, lesson: { idea: 'uneven' } },
  { id: 31, place: 'patch', rows: ['mrm', 'hrh', 'mhr'], shafts: [1], plan: [{ way: 1, side: 1 }, { way: 2, side: 1 }, { way: 3, side: 0 }, { way: 1, side: 0 }], role: 'show', dots: 1, lesson: { idea: 'shaft' } },
  { id: 46, place: 'patch', rows: ['rmm', 'hhr'], mixed: true, plan: [{ way: 0, side: 0 }, { way: 1, side: 1 }, { way: 0, side: 1 }], role: 'show', dots: 1, lesson: { idea: 'mixed' } },
  { id: 51, place: 'roots', rows: ['rmr', 'rmm'], ends: ['>', '<'], plan: [{ way: 0, side: 0 }, { way: 0, side: 0 }, { way: 1, side: 1 }, { way: 0, side: 0 }, { way: 0, side: 0 }], role: 'show', dots: 1, lesson: { idea: 'ends' } },
  { id: 61, place: 'roots', rows: ['*hr', 'hmr', 'rmm'], plan: [{ way: 2, side: 1 }, { way: 1, side: 1 }, { way: 0, side: 0 }, { way: 1, side: 1 }, { way: 2, side: 0 }], role: 'show', dots: 1, lesson: { idea: 'mouse' } },
  { id: 71, place: 'roots', rows: ['mhr', 'mrr'], photos: ['rmh', ''], plan: [{ way: 1, side: 0 }, { way: 0, side: 0 }, { way: 1, side: 1 }], role: 'show', dots: 1, lesson: { idea: 'photos' } },
  { id: 81, place: 'stream', rows: ['#rmm', 'mrrr'], plan: [{ way: 1, side: 1 }, { way: 0, side: 0 }, { way: 0, side: 0 }, { way: 0, side: 0 }, { way: 1, side: 0 }], role: 'show', dots: 1, lesson: { idea: 'badger' } },
  { id: 91, place: 'stream', rows: ['rmm', 'rmr'], out: 'ps', plan: [{ way: 0, side: 1, who: 0 }, { way: 1, side: 0, who: 0 }, { way: 1, side: 0, who: 0 }, { way: 0, side: 0, who: 0 }], role: 'show', dots: 1, lesson: { idea: 'two' } },
  { id: 101, place: 'stream', rows: ['hhm', 'rrm', 'rmh'], shafts: [0, 2], plan: [{ way: 4, side: 0 }, { way: 1, side: 0 }, { way: 3, side: 1 }, { way: 0, side: 0 }], role: 'show', dots: 1, lesson: { idea: 'shafts' } },
  { id: 111, place: 'autumn', rows: ['RmM', 'rmr'], nests: true, plan: [{ way: 1, side: 0 }, { way: 1, side: 0 }, { way: 0, side: 1 }, { way: 1, side: 0 }, { way: 1, side: 0 }], role: 'show', dots: 1, lesson: { idea: 'nests' } },
  { id: 121, place: 'autumn', rows: ['tth', 'rhh', 'mmr', 'mrr', 'trr'], plan: [{ way: 0, side: 0 }, { way: 1, side: 1 }, { way: 3, side: 1 }, { way: 2, side: 0 }, { way: 4, side: 1 }, { way: 0, side: 1 }], role: 'show', dots: 1, lesson: { idea: 'five' } },
  { id: 131, place: 'autumn', rows: ['hhr', 'mrr', 'mhm'], bends: ['right', ''], plan: [{ way: 1, side: 0 }, { way: 1, side: 0 }, { way: 0, side: 0 }, { way: 1, side: 0 }, { way: 1, side: 0 }], role: 'show', dots: 1, lesson: { idea: 'bend' } },
  { id: 141, place: 'evening', rows: ['rrm', 'rmm'], bed: [1, 1], plan: [{ way: 1, side: 1 }, { way: 0, side: 0 }, { way: 1, side: 1 }], role: 'show', dots: 1, lesson: { idea: 'bed' } },
  { id: 151, place: 'evening', rows: ['mrmm', 'mrrr'], rooms: true, plan: [{ way: 0, side: 1 }, { way: 1, side: 1 }, { way: 1, side: 1 }, { way: 0, side: 0 }], role: 'show', dots: 1, lesson: { idea: 'rooms' } },
  { id: 161, place: 'evening', rows: ['rrm', 'mmr'], out: 'ps', queue: true, plan: [{ way: 0, side: 0, who: 0 }, { way: 1, side: 0, who: 0 }, { way: 1, side: 1, who: 0 }, { way: 0, side: 1, who: 0 }], role: 'show', dots: 1, lesson: { idea: 'queue' } },
];
