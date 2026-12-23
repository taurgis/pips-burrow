/** @file The ten places of a part and what each asks for (docs/level-plan.md section 4), rule 5. */
import { partOf } from '../../src/shared/campaign.js';

/** @typedef {import('../../src/contracts.js').Role} Role */
/** @typedef {[number, number]} Range */

const USUAL = 'show easy think small think easy think easy peak feast';
/** Part 1 has its own order (docs/onboarding.md section 2). */
const FIRST = 'show easy easy small easy think think easy peak feast';

/** @returns {Role} */
export const roleOf = (/** @type {number} */ id) => /** @type {Role} */ ((partOf(id) === 1 ? FIRST : USUAL).split(' ')[(id - 1) % 10]);

/**
 * `wins1`, `wins2`: the share that the simulated player wins looking one and two pushes ahead. For
 * the easy places one of the two is enough (`either`), for think and peak both count.
 * @type {Readonly<Record<Role, { pushes: Range, wins1: Range, wins2: Range, either?: true, dots: 1|2|3 }>>}
 */
export const ROLES = Object.freeze({
  show: { pushes: [2, 3], wins1: [0.85, 1], wins2: [0.95, 1], either: true, dots: 1 },
  easy: { pushes: [3, 5], wins1: [0.85, 1], wins2: [0.95, 1], either: true, dots: 1 },
  think: { pushes: [4, 6], wins1: [0, 0.8], wins2: [0.5, 1], dots: 2 },
  small: { pushes: [3, 4], wins1: [0.8, 1], wins2: [0.9, 1], either: true, dots: 1 },
  peak: { pushes: [5, 7], wins1: [0, 0.6], wins2: [0.2, 0.75], dots: 3 },
  feast: { pushes: [4, 5], wins1: [0.8, 1], wins2: [0.9, 1], either: true, dots: 1 },
});

export const dotsOf = (/** @type {number} */ id) => ROLES[roleOf(id)].dots;

/** How far outside its range a level may fall and stay, when it says why (`Level.excuse`). */
export const JUST = Object.freeze({ pushes: 1, wins: 0.05 });
/** What the finder writes in `excuse`; the check refuses it, so that somebody writes the reason. */
export const JUST_WHY = 'why it may be just outside';

const EPS = 1e-9;
const percent = (/** @type {number} */ share) => `${Math.round(share * 100)}%`;
const short = (/** @type {number} */ value, /** @type {Range} */ [low, high]) => Math.max(0, low - value, value - high);

/**
 * `miss`: how far from the range, for the finder. `just`: near enough that the level may stay when
 * it says why.
 * @param {Role} role @param {{ pushes: number, wins1: number, wins2: number }} facts
 * @returns {{ text: string, miss: number, just: boolean }[]}
 */
export function roleFaults(role, { pushes, wins1, wins2 }) {
  const range = ROLES[role];
  const faults = [];
  const off = short(pushes, range.pushes);
  if (off) faults.push({ text: `${pushes} pushes; a ${role} has ${range.pushes[0]} to ${range.pushes[1]}`, miss: off, just: off <= JUST.pushes + EPS });
  const one = short(wins1, range.wins1);
  const two = short(wins2, range.wins2);
  const low = (/** @type {Range} */ [a, b]) => (a > 0 && b < 1 ? `${percent(a)} to ${percent(b)}` : a > 0 ? `at least ${percent(a)}` : `at most ${percent(b)}`);
  if (range.either) {
    const miss = Math.min(one, two);
    if (miss > EPS) faults.push({ text: `wins ${percent(wins1)} looking one ahead and ${percent(wins2)} two ahead; a ${role} has ${low(range.wins1)} or ${low(range.wins2)}`, miss: miss * 4, just: miss <= JUST.wins + EPS });
  } else {
    if (one > EPS) faults.push({ text: `wins ${percent(wins1)} looking one ahead; a ${role} has ${low(range.wins1)}`, miss: one * 4, just: one <= JUST.wins + EPS });
    if (two > EPS) faults.push({ text: `wins ${percent(wins2)} looking two ahead; a ${role} has ${low(range.wins2)}`, miss: two * 4, just: two <= JUST.wins + EPS });
  }
  return faults;
}

/** The places that are meant to be easy. */
export const isEasy = (/** @type {Role} */ role) => !!ROLES[role].either;

/** The places where a child has to think: they each have a kind of moment of their own. */
export const isThinking = (/** @type {Role} */ role) => role === 'think' || role === 'peak';
