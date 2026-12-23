/**
 * @file Levels 1 to 10, in the meadow: the game itself (docs/onboarding.md section 2). One new thing
 * in each. They are the ten that the owner approved with the game plan, in the order of the plan.
 */

/** @type {import('../contracts.js').Level[]} */
export const LEVELS = [
  // Push a rabbit in, and another one: Pip pops out.
  { id: 1, place: 'meadow', rows: ['rpr'], out: 'r', plan: [{ way: 0, side: 0 }, { way: 0, side: 0 }],
    role: 'show', dots: 1, lesson: { idea: 'push', say: 'level1.say', win: 'level1.win', hand: true } },
  // Rabbits with rabbits, moles with moles.
  { id: 2, place: 'meadow', rows: ['rm', 'mr'], plan: [{ way: 0, side: 0 }, { way: 1, side: 0 }, { way: 0, side: 1 }],
    role: 'easy', dots: 1, lesson: { idea: 'home', say: 'level2.say', win: 'level2.win' } },
  // Rest a finger and see who would come out: here the hand rests.
  { id: 3, place: 'meadow', rows: ['mmr', 'rrm'], plan: [{ way: 0, side: 0 }, { way: 1, side: 0 }, { way: 0, side: 1 }],
    role: 'easy', dots: 1, lesson: { idea: 'peek', say: 'level3.say', win: 'level3.win', hand: true } },
  // Three families, three tunnels.
  { id: 4, place: 'meadow', rows: ['rm', 'rh', 'hm'],
    plan: [{ way: 0, side: 0 }, { way: 2, side: 1 }, { way: 1, side: 1 }, { way: 0, side: 1 }],
    role: 'small', dots: 1, lesson: { idea: 'home', say: 'level4.say', win: 'level4.win' } },
  // The moles are home already: a tunnel that is right can stay as it is.
  { id: 5, place: 'meadow', rows: ['hhr', 'mmm', 'rrh'],
    plan: [{ way: 0, side: 0 }, { way: 2, side: 0 }, { way: 0, side: 1 }],
    role: 'easy', dots: 1, lesson: { idea: 'home', say: 'level5.say', win: 'level5.win' } },
  // Twice in the same tunnel, then twice in the other: push on until the right one comes.
  { id: 6, place: 'meadow', rows: ['rmr', 'mrm'],
    plan: [{ way: 0, side: 0 }, { way: 0, side: 0 }, { way: 1, side: 0 }, { way: 1, side: 0 }, { way: 0, side: 0 },
      { way: 0, side: 0 }],
    role: 'think', dots: 2, lesson: { idea: 'side', say: 'level6.say', win: 'level6.win' } },
  // Of the four first pushes only one is good: from which side matters.
  { id: 7, place: 'meadow', rows: ['rrmr', 'rmmm'],
    plan: [{ way: 1, side: 1 }, { way: 0, side: 0 }, { way: 0, side: 0 }, { way: 1, side: 0 }],
    role: 'think', dots: 2, lesson: { idea: 'side', say: 'level7.say', win: 'level7.win' } },
  // One stranger in every tunnel.
  { id: 8, place: 'meadow', rows: ['rhh', 'mrr', 'hmm'],
    plan: [{ way: 0, side: 1 }, { way: 1, side: 1 }, { way: 2, side: 1 }, { way: 0, side: 0 }],
    role: 'easy', dots: 1, lesson: { idea: 'home', say: 'level8.say', win: 'level8.win' } },
  // The hardest of the ten: somebody has to be parked for a moment.
  { id: 9, place: 'meadow', rows: ['mrh', 'mhm', 'rrh'],
    plan: [{ way: 2, side: 0 }, { way: 0, side: 1 }, { way: 1, side: 0 }, { way: 1, side: 0 }, { way: 0, side: 1 },
      { way: 2, side: 1 }],
    role: 'peak', dots: 3, lesson: { idea: 'plan', say: 'level9.say', win: 'level9.win' } },
  // A feast: twelve animals.
  { id: 10, place: 'meadow', rows: ['mrrr', 'hmmm', 'rhhh'],
    plan: [{ way: 0, side: 1 }, { way: 1, side: 1 }, { way: 2, side: 1 }, { way: 0, side: 0 }],
    role: 'feast', dots: 1, lesson: { idea: 'party', say: 'level10.say', win: 'level10.win' } },
];
