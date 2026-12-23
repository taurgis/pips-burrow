/**
 * @file One numbered try of the finder: a hill is dealt, then two who are not the same change places,
 * and the change is kept when the check has no more to complain about than before. Same ask, same
 * seed and same number: same hill.
 */
import { analyse } from './analyse.js';
import { pairFaults } from './alike.js';
import { journeyFaults } from './journey.js';
import { deal, swapped } from './make.js';
import { JUST_WHY } from './roles.js';
import { rng, seedOf } from './rng.js';

/** @typedef {import('./make.js').Ask} Ask */
/** @typedef {import('./alike.js').Seen} Seen */
/** @typedef {import('./analyse.js').Result} Result */
/** @typedef {{ k: number, score: number, result: Result | null }} Tried  `score` 0: it passes */

/** Changes in one try, and how many in a row may bring nothing. */
const STEPS = 400;
const PATIENCE = 70;
/** Times the dice are thrown for a hill that fits what is asked. */
const DEALS = 60;
/** The player looks fewer times while searching; what passes is measured again in full. */
const ROUGH = 250;

/** Everything the check says about this level among the others. */
function judged(/** @type {Ask} */ ask, /** @type {Seen[]} */ others, /** @type {import('../../src/contracts.js').Level} */ level, /** @type {boolean} */ full) {
  // a hill that may stay just outside the range of its role: the maker writes why
  if (ask.just) level.excuse ??= JUST_WHY;
  const result = analyse(level, full ? {} : { search: true, tries: ROUGH });
  const { seen } = result;
  if (seen) {
    for (const other of others) result.failures.push(...pairFaults(seen, other));
    for (const fault of journeyFaults([...others, seen])) if (fault.id === seen.id) result.failures.push({ ...fault, miss: 1 });
    if (ask.moment && seen.moment !== ask.moment) result.failures.push({ rule: 'moment', text: `the kind is "${seen.moment}", not "${ask.moment}"`, miss: 1 });
  }
  return result;
}

/** A hill that passes keeps `excuse` only when it needs it. */
function passed(/** @type {number} */ k, /** @type {Result} */ result) {
  if (!result.notes.some((note) => note.startsWith('just outside'))) {
    if (result.level.excuse === JUST_WHY) delete result.level.excuse;
    result.notes.length = 0;
  }
  return { k, score: 0, result };
}

const scoreOf = (/** @type {Result} */ result) => result.failures.reduce((sum, fault) => sum + fault.miss, 0);

/**
 * @param {Ask} ask @param {number} seed @param {number} k the number of the try
 * @param {Seen[]} others the levels that exist, without the one that is asked for
 * @param {() => boolean} [late] true when there is no more time
 * @returns {Tried}
 */
export function climb(ask, seed, k, others, late = () => false) {
  const R = rng(seedOf(`${seed}/${ask.id}/${k}`));
  let dealt = null;
  for (let i = 0; i < DEALS && !dealt; i += 1) dealt = deal(ask, R);
  if (!dealt) return { k, score: Infinity, result: null };
  let { free } = dealt;
  let result = judged(ask, others, dealt.level(free), false);
  let score = scoreOf(result);
  let stale = 0;
  for (let step = 0; step < STEPS && stale < PATIENCE && !late(); step += 1) {
    if (!score) {
      // the plan is written; now the full check decides
      const full = judged(ask, others, result.level, true);
      if (!full.failures.length) return passed(k, full);
      score = scoreOf(full);
      result = full;
    }
    const next = swapped(free, R);
    if (!next) break;
    const tried = judged(ask, others, dealt.level(next), false);
    const value = scoreOf(tried);
    stale = value < score ? 0 : stale + 1;
    if (value <= score) [free, result, score] = [next, tried, value];
  }
  if (!score) {
    const full = judged(ask, others, result.level, true);
    return full.failures.length ? { k, score: scoreOf(full), result: full } : passed(k, full);
  }
  return { k, score, result };
}
