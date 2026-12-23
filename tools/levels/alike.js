/**
 * @file Rules 6 and 7: whether two levels are too alike. The ten features are those of the research
 * (docs/research/level-variety.md section 3); the plan's way stands for "on the way".
 */
import { codeRight } from '../../src/core/homes.js';
import { codeOf } from '../../src/core/push.js';
import { start } from '../../src/core/rules.js';
import { familyOfLetter, lettersOf } from '../../src/shared/hill.js';
import { partOf } from '../../src/shared/campaign.js';
import { good } from './score.js';
import { goalOf, toolIdeasOf } from './ideas/index.js';

/** @typedef {import('../../src/contracts.js').Level} Level */
/** @typedef {import('../../src/contracts.js').Hill} Hill */
/** @typedef {import('../../src/contracts.js').Turn} Turn */

export const FEATURES = Object.freeze([
  'ideas', 'tunnels', 'places per tunnel', 'families', 'pushes', 'homes right at the start',
  'good first pushes', 'times it gets worse', 'ways used', 'longest run one way',
]);
/** How many of the ten two levels may share: far apart, and nearer than `NEAR` levels. */
export const MOST = 8;
export const MOST_NEAR = 7;
export const NEAR = 10;

/**
 * `card`: the ten features as text. `look`: shape, families, ideas and place. `picture`: the hill,
 * the same for its mirror image and for other families in the same places.
 * @typedef {{ id: number, card: string[], shape: string, families: number, look: string,
 *   picture: string, goal: string, moment: string, role: string }} Seen
 */

const shapeOf = (/** @type {Level} */ level) => level.rows.map((row) => row.replace(/[^.]/g, 'x')).join(' ');
const familySet = (/** @type {Level} */ level) => [...new Set([...lettersOf(level)].filter((l) => familyOfLetter(l)).map((l) => l.toLowerCase()))].sort().join('');

/** The level as a text, its families named in the order in which they are first met. */
function named(/** @type {any} */ level, /** @type {boolean} */ mirrored) {
  const flip = (/** @type {string} */ text) => (mirrored ? [...text].reverse().join('') : text);
  const names = new Map();
  const name = (/** @type {string} */ letter) => {
    if (!familyOfLetter(letter)) return letter;
    const low = letter.toLowerCase();
    if (!names.has(low)) names.set(low, 'abcdefg'[names.size]);
    return letter === low ? names.get(low) : names.get(low).toUpperCase();
  };
  const all = (/** @type {string} */ text) => [...text].map(name).join('');
  const width = level.rows[0].length;
  const column = (/** @type {number} */ x) => (mirrored ? width - 1 - x : x);
  const other = { '': '', '>': '<', '<': '>', right: 'left', left: 'right' };
  const turned = (/** @type {string} */ side) => (mirrored ? other[/** @type {keyof typeof other} */ (side)] : side);
  return JSON.stringify([
    level.rows.map((row) => all(flip(row))),
    all(level.out ?? 'p'),
    level.signs ? all(level.signs) : null,
    level.ends?.map(turned) ?? null,
    level.photos?.map((photo) => all(flip(photo))) ?? null,
    level.shafts?.map(column).sort() ?? null,
    level.bends?.map((side) => turned(side)) ?? null,
    level.bed ? [level.bed[0], column(level.bed[1])] : null,
    [!!level.mixed, !!level.nests, !!level.rooms, !!level.queue],
  ]);
}

/**
 * @param {Level} level @param {Hill} hill
 * @param {{ pushes: number, firsts: number, moment: string }} facts @param {Turn[]} plan its turns
 * @returns {Seen}
 */
export function seenOf(level, hill, facts, plan) {
  const ideas = toolIdeasOf(level).map((idea) => idea.name);
  const first = codeOf(hill, start(hill));
  const ready = hill.homes.filter((_, h) => (!level.photos || level.photos[h]) && codeRight(hill, first, h)).length;
  const scores = plan.map((turn) => good(hill, codeOf(hill, turn.state)));
  const worse = scores.filter((score, i) => score < (i ? scores[i - 1] : good(hill, first))).length;
  const used = plan.map((turn) => turn.push.way);
  let run = 1;
  let longest = 1;
  for (let i = 1; i < used.length; i += 1) {
    run = used[i] === used[i - 1] ? run + 1 : 1;
    longest = Math.max(longest, run);
  }
  const families = familySet(level);
  const places = level.rows.map((row) => row.replaceAll('.', '').length).join('');
  const picture = [named(level, false), named(level, true)].sort()[0];
  return {
    id: level.id,
    card: [ideas.join('+'), level.rows.length, places, families.length, facts.pushes, ready, Math.min(3, facts.firsts), worse, new Set(used).size, longest].map(String),
    shape: shapeOf(level),
    families: families.length,
    look: [shapeOf(level), families, ideas.join('+'), level.place].join('|'),
    picture,
    goal: goalOf(level),
    moment: facts.moment,
    role: level.role,
  };
}

/** How many of the ten features two levels have in common. */
export const common = (/** @type {Seen} */ a, /** @type {Seen} */ b) => a.card.filter((value, i) => value === b.card[i]).length;

/**
 * What is wrong between two levels. Part 1 keeps the approved levels, so two of them are not compared.
 * @returns {{ rule: 'alike'|'neighbour', text: string, miss: number }[]}
 */
export function pairFaults(/** @type {Seen} */ one, /** @type {Seen} */ other) {
  if (partOf(one.id) === 1 && partOf(other.id) === 1) return [];
  /** @type {{ rule: 'alike'|'neighbour', text: string, miss: number }[]} */
  const faults = [];
  const apart = Math.abs(one.id - other.id);
  const same = common(one, other);
  const most = apart < NEAR ? MOST_NEAR : MOST;
  if (same > most) faults.push({ rule: 'alike', text: `${same} of the ten features are those of level ${other.id}; at most ${most}`, miss: same - most });
  if (one.look === other.look) faults.push({ rule: 'alike', text: `the same shape, families, ideas and place as level ${other.id}`, miss: 2 });
  if (one.picture === other.picture) faults.push({ rule: 'alike', text: `the hill of level ${other.id}, mirrored or with other families`, miss: 3 });
  if (apart === 1) {
    // two rooms are always two tunnels of four with two families, so there the shape cannot differ
    const rooms = one.goal === 'rooms' && other.goal === 'rooms';
    if (!rooms && one.shape === other.shape && one.families === other.families) faults.push({ rule: 'neighbour', text: `the shape and the number of families of level ${other.id}, next to it`, miss: 1 });
    if (one.goal === other.goal && one.moment === other.moment && one.role === other.role) faults.push({ rule: 'neighbour', text: `the goal, moment and role of level ${other.id}, next to it`, miss: 1 });
  }
  return faults;
}
