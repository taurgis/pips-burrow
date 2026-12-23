/**
 * @file Rules 10 and 11, which look at the levels in their order: the goals come often enough, and a
 * part asks for more than one kind of thinking.
 */
import { LEVELS_PER_PART, levelAt, partOf } from '../../src/shared/campaign.js';
import { NAMES } from './moments.js';
import { isThinking } from './roles.js';

/** @typedef {import('./alike.js').Seen} Seen */
/** @typedef {{ id: number, rule: 'goals'|'moment', text: string }} Fault */

/** From this level on the goal "together" never runs longer than `RUN` levels. */
export const GOALS_FROM = 46;
const RUN = 7;
/** From this part on each part has at least two levels with another goal. */
const OTHERS_FROM = 6;
const OTHERS = 2;
/** So many kinds do the thinking levels of a part have between them. */
export const KINDS = 3;

/** @param {Seen[]} sorted by number */
function goalFaults(sorted) {
  /** @type {Fault[]} */
  const faults = [];
  let run = 0;
  sorted.forEach((seen, i) => {
    const follows = i && sorted[i - 1].id === seen.id - 1;
    run = seen.goal === 'together' && seen.id >= GOALS_FROM ? (follows ? run : 0) + 1 : 0;
    if (run === RUN + 1) faults.push({ id: seen.id, rule: 'goals', text: `more than ${RUN} levels in a row with the goal "together"` });
  });
  return faults;
}

/**
 * The longest run of each goal, for the comparison. @param {Seen[]} sorted by number
 * @returns {{ goal: string, length: number, from: number }}
 */
export function longestGoalRun(sorted) {
  let best = { goal: '', length: 0, from: 0 };
  let length = 0;
  sorted.forEach((seen, i) => {
    const same = i && sorted[i - 1].goal === seen.goal && sorted[i - 1].id === seen.id - 1;
    length = same ? length + 1 : 1;
    if (length > best.length) best = { goal: seen.goal, length, from: sorted[i - length + 1].id };
  });
  return best;
}

/**
 * A part is judged once all its ten levels are there. Part 1 keeps the approved levels: it has one
 * kind of thinking more than once, and rule 11 does not count there.
 * @param {Seen[]} levels @returns {Fault[]}
 */
export function journeyFaults(levels) {
  const sorted = [...levels].sort((a, b) => a.id - b.id);
  const faults = goalFaults(sorted);
  const byId = new Map(sorted.map((seen) => [seen.id, seen]));
  /** @type {Seen | null} */
  let before = null;
  for (const part of [...new Set(sorted.map((seen) => partOf(seen.id)))]) {
    const ten = Array.from({ length: LEVELS_PER_PART }, (_, i) => byId.get(levelAt(part, i + 1))).filter((seen) => seen !== undefined);
    const whole = ten.length === LEVELS_PER_PART;
    const last = ten[ten.length - 1];
    if (whole && part >= OTHERS_FROM && ten.filter((seen) => seen.goal !== 'together').length < OTHERS) {
      faults.push({ id: last.id, rule: 'goals', text: `part ${part} needs ${OTHERS} levels with a goal other than "together"` });
    }
    if (part === 1) continue;
    const thinking = ten.filter((seen) => isThinking(/** @type {any} */ (seen.role)));
    for (const seen of thinking) {
      if (before && before.moment === seen.moment) {
        faults.push({ id: seen.id, rule: 'moment', text: `the kind "${NAMES[/** @type {keyof typeof NAMES} */ (seen.moment)]}" again, as the thinking level before (${before.id})` });
      }
      before = seen;
    }
    const kinds = new Set(thinking.map((seen) => seen.moment));
    if (whole && kinds.size < KINDS) {
      faults.push({ id: thinking[thinking.length - 1].id, rule: 'moment', text: `the thinking levels and the peak of part ${part} have ${kinds.size} kind(s) of moment; at least ${KINDS}` });
    }
  }
  return faults;
}
