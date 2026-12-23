/** @file `levels check`: every rule of docs/level-plan.md section 5 over a list of levels. */
import { analyse, RULES } from './analyse.js';
import { pairFaults } from './alike.js';
import { journeyFaults } from './journey.js';
import { JUST_WHY } from './roles.js';

/** @typedef {import('../../src/contracts.js').Level} Level */
/** @typedef {import('./analyse.js').Result} Result */

/** @param {Level[]} levels @returns {Result[]} in the order of the list */
export function check(levels) {
  const results = levels.map((level) => analyse(level));
  for (const result of results) {
    if (result.level.excuse === JUST_WHY) result.failures.push({ rule: 'role', text: '`excuse` still has the words of the finder: write why', miss: 1 });
  }
  const ids = new Set();
  for (const [i, result] of results.entries()) {
    if (ids.has(result.id)) result.failures.push({ rule: 'data', text: `there are two levels ${result.id}`, miss: 1 });
    ids.add(result.id);
    if (!result.seen) continue;
    for (let j = 0; j < i; j += 1) {
      const earlier = results[j].seen;
      // the later of the two is the one that has to be another
      if (earlier) result.failures.push(...pairFaults(result.seen, earlier));
    }
  }
  const byId = new Map(results.map((result) => [result.id, result]));
  for (const { id, rule, text } of journeyFaults(results.flatMap((result) => result.seen ?? []))) {
    byId.get(id)?.failures.push({ rule, text, miss: 1 });
  }
  return results;
}

/** A line or a few about one level, for the terminal. */
export function report(/** @type {Result} */ result) {
  const lines = result.failures.map((fault) => `level ${result.id}: rule ${RULES[fault.rule]}: ${fault.text}`);
  return [...lines, ...result.notes.map((note) => `level ${result.id}: note: ${note}`)];
}

export const failed = (/** @type {Result[]} */ results) => results.filter((result) => result.failures.length);
