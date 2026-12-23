/**
 * @file Levels 1 to 3 of docs/reference/rules/levels.mjs, so that the game can be
 * played before the levels are there. Package D1 takes this file away and puts
 * the real levels in its place.
 */

/** @type {import('../contracts.js').Level[]} */
export const STUB = [
  { id: 1, place: 'meadow', rows: ['rpr'], out: 'r', plan: [{ way: 0, side: 0 }, { way: 0, side: 0 }], role: 'show', dots: 1,
    lesson: { idea: 'push', hand: true } },
  { id: 2, place: 'meadow', rows: ['rm', 'mr'], plan: [{ way: 0, side: 0 }, { way: 1, side: 0 }, { way: 0, side: 1 }], role: 'easy',
    dots: 1, lesson: { idea: 'home' } },
  { id: 3, place: 'meadow', rows: ['mmr', 'rrm'], plan: [{ way: 0, side: 0 }, { way: 1, side: 0 }, { way: 0, side: 1 }],
    role: 'easy', dots: 1, lesson: { idea: 'peek' } },
];
