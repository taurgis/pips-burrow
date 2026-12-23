/**
 * @file `levels compare`: whether the levels that exist are really different. The ten features, the
 * kinds of moments, what is too alike, how long one goal goes on, and the order in which the plan
 * uses the tunnels: two hills can look different and still be solved by the same moves.
 */
import { LEVELS_PER_PART, partOf } from '../../src/shared/campaign.js';
import { FEATURES, common, pairFaults } from './alike.js';
import { KINDS, journeyFaults, longestGoalRun } from './journey.js';
import { MOMENTS, NAMES } from './moments.js';
import { isThinking } from './roles.js';

/** @typedef {import('./analyse.js').Result} Result */
/** @typedef {import('./alike.js').Seen} Seen */
/** @typedef {import('../../src/contracts.js').Push} Push */

/**
 * The plan without the names of the tunnels: the first one used is A, `=` is the side from which it
 * was first used and `x` the other one.
 */
export function solutionShape(/** @type {Push[]} */ plan) {
  /** @type {Map<number, { name: string, side: number }>} */
  const known = new Map();
  return plan.map((push) => {
    let way = known.get(push.way);
    if (!way) {
      way = { name: 'ABCDEFGH'[known.size], side: push.side };
      known.set(push.way, way);
    }
    return way.name + (way.side === push.side ? '=' : 'x');
  }).join(' ');
}

const tally = (/** @type {string[]} */ values) => {
  /** @type {Map<string, number>} */
  const counts = new Map();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
};
const listed = (/** @type {[string, number][]} */ counts, most = 6) => counts.slice(0, most).map(([value, n]) => `${value || 'none'} ${n}`).join(', ')
  + (counts.length > most ? `, and ${counts.length - most} more` : '');
const kindName = (/** @type {string} */ kind) => NAMES[/** @type {keyof typeof NAMES} */ (kind)] ?? kind;

function moments(/** @type {Seen[]} */ seen) {
  const thinking = seen.filter((one) => isThinking(/** @type {any} */ (one.role)));
  const count = (/** @type {Seen[]} */ list) => MOMENTS.map((kind) => [kind, list.filter((one) => one.moment === kind).length])
    .filter(([, n]) => n).map(([kind, n]) => `${kindName(String(kind))} ${n}`).join(', ');
  const twice = thinking.filter((one, i) => i && one.moment === thinking[i - 1].moment);
  const parts = [...new Set(thinking.map((one) => partOf(one.id)))].filter((part) => part > 1);
  const narrow = parts.filter((part) => {
    const of = thinking.filter((one) => partOf(one.id) === part);
    const whole = seen.filter((one) => partOf(one.id) === part).length === LEVELS_PER_PART;
    return whole && new Set(of.map((one) => one.moment)).size < KINDS;
  });
  return [
    `kinds of moment, all levels: ${count(seen)}`,
    `kinds of moment, thinking levels and peaks: ${count(thinking) || 'none'}`,
    `the same kind as the thinking level before: ${twice.length}${twice.length ? ` (${twice.slice(0, 20).map((one) => one.id).join(', ')}${twice.length > 20 ? ', ...' : ''})` : ''}`,
    `parts with fewer than ${KINDS} kinds in their thinking levels: ${narrow.length ? narrow.join(', ') : 'none'}`,
  ];
}

function alike(/** @type {Seen[]} */ seen, /** @type {number} */ most) {
  /** @type {string[]} */
  const pairs = [];
  const nearest = seen.map((one) => Math.max(0, ...seen.filter((other) => other !== one).map((other) => common(one, other))));
  seen.forEach((one, i) => {
    for (const other of seen.slice(0, i)) {
      for (const fault of pairFaults(one, other)) pairs.push(`  level ${one.id}: ${fault.text}`);
    }
  });
  return [
    `features in common with the most alike level: ${listed(tally(nearest.map(String)).sort((a, b) => Number(b[0]) - Number(a[0])), 11)}`,
    `pairs that are too alike or too alike side by side (rules 6 and 7): ${pairs.length}`,
    ...pairs.slice(0, most),
    ...(pairs.length > most ? [`  ... and ${pairs.length - most} more (--all shows them)`] : []),
  ];
}

/** When the plan first shows an idea: ten levels that all show theirs at once open the same way. */
function openings(/** @type {Result[]} */ results) {
  const touched = results.flatMap((result) => result.facts?.touched ?? []);
  if (!touched.length) return 'no level has an idea that a push shows';
  const words = touched.map((push) => (push ? `push ${push}` : 'never'));
  return `the push of the plan that first shows the idea (shaft, one way, mouse, badger, bend): ${listed(tally(words), 8)}`;
}

/**
 * @param {Result[]} results what the check or the analysis said, in the order of the numbers
 * @param {{ all?: boolean }} [options] @returns {string[]} lines
 */
export function compare(results, { all = false } = {}) {
  const sorted = results.filter((result) => result.seen).sort((a, b) => a.id - b.id);
  const seen = sorted.map((result) => /** @type {Seen} */ (result.seen));
  if (!seen.length) return ['no levels to compare'];
  const run = longestGoalRun(seen);
  const unseen = results.length - seen.length;
  return [
    `${seen.length} levels${unseen ? `, ${unseen} more that could not be read or won (see check)` : ''}`,
    '',
    'the ten features:',
    ...FEATURES.map((name, i) => `  ${name}: ${listed(tally(seen.map((one) => one.card[i])))}`),
    '',
    ...alike(seen, all ? Infinity : 20),
    '',
    ...moments(seen),
    '',
    `goals: ${listed(tally(seen.map((one) => one.goal)), 10)}`,
    `longest run of one goal: ${run.length} times "${run.goal}" from level ${run.from}`,
    ...journeyFaults(seen).filter((fault) => fault.rule === 'goals').map((fault) => `  level ${fault.id}: ${fault.text}`),
    '',
    `the same moves (tunnels named in the order of use): ${listed(tally(sorted.map((result) => solutionShape(result.level.plan))), 8)}`,
    openings(sorted),
  ];
}
