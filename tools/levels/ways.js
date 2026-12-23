/**
 * @file The shortest ways of a level, all of them: how many pushes, which first pushes are good, and
 * every way there is. Searched from the start and from every solved hill at once, one whole layer at
 * a time, with the rules of src/core/. What a child has to see is read from all of these ways, so
 * that no choice of plan can dress a level up.
 */
import { createGoals } from '../../src/core/goals.js';
import { codeWon } from '../../src/core/homes.js';
import { codeOf, codesAfter, codesBefore, keyOfCode } from '../../src/core/push.js';
import { start } from '../../src/core/rules.js';

/** @typedef {import('../../src/contracts.js').Hill} Hill */
/** @typedef {import('../../src/contracts.js').Push} Push */

/** How many positions the two sides may keep together. */
const CAP = 1500000;
/** With more solved hills than this a level says nothing about where it has to go. */
const GOALS = 150000;
/** So many shortest ways are looked at; more do not change what a child has to see. */
const WAYS = 3000;

/**
 * Every solved hill of the level, by key. Null when there are too many.
 * @returns {Map<string, string> | null}
 */
export function solvedHills(/** @type {Hill} */ hill, cap = GOALS) {
  const goals = createGoals(hill);
  /** @type {Map<string, string>} */
  const found = new Map();
  const add = (/** @type {string} */ code) => found.set(keyOfCode(hill, code), code);
  while (!goals.run(5000, add)) if (found.size > cap) return null;
  return found.size > cap ? null : found;
}

/** One side of the search: its layers, each a map from key to code, and every key it has seen. */
function side(/** @type {Map<string, string>} */ first) {
  return { layers: [first], seen: new Set(first.keys()) };
}

/** Walks one side one push further; false when there is nowhere left to go. */
function grow(/** @type {Hill} */ hill, /** @type {ReturnType<typeof side>} */ from, /** @type {typeof codesAfter} */ step) {
  /** @type {Map<string, string>} */
  const next = new Map();
  for (const code of from.layers[from.layers.length - 1].values()) {
    for (const other of step(hill, code)) {
      const key = keyOfCode(hill, other);
      if (from.seen.has(key)) continue;
      from.seen.add(key);
      next.set(key, other);
    }
  }
  from.layers.push(next);
  return next.size > 0;
}

/**
 * @typedef {object} Ways
 * @property {number | null} pushes the fewest there are; null when it cannot be won, or too far
 * @property {boolean} far the search gave up
 * @property {Push[]} firsts every first push of a shortest way
 * @property {Push[][]} ways the shortest ways, at most 3000 of them
 * @property {Map<string, string>} solved every solved hill, by key
 */

/**
 * @param {Hill} hill
 * @param {{ deepest?: number, cap?: number }} [limits] `deepest`: a way longer than this is not looked for
 * @returns {Ways}
 */
export function shortestWays(hill, { deepest = 60, cap = CAP } = {}) {
  const first = codeOf(hill, start(hill));
  /** @type {Ways} */
  const none = { pushes: null, far: false, firsts: [], ways: [], solved: new Map() };
  if (codeWon(hill, first)) return { ...none, pushes: 0, ways: [[]] };
  const goals = solvedHills(hill);
  if (!goals) return { ...none, far: true };
  none.solved = goals;
  if (!goals.size) return none;
  const forward = side(new Map([[keyOfCode(hill, first), first]]));
  const back = side(goals);
  const meets = (/** @type {Map<string, string>} */ a, /** @type {Map<string, string>} */ b) => {
    for (const key of a.keys()) if (b.has(key)) return true;
    return false;
  };
  let met = meets(forward.layers[0], goals);
  while (!met) {
    const depth = forward.layers.length + back.layers.length - 2;
    if (depth >= deepest || forward.seen.size + back.seen.size > cap) return { ...none, far: true };
    const ahead = forward.layers[forward.layers.length - 1];
    const behind = back.layers[back.layers.length - 1];
    const [from, to, step] = ahead.size <= behind.size ? [forward, back, codesAfter] : [back, forward, codesBefore];
    if (!grow(hill, from, step)) return none;
    met = meets(from.layers[from.layers.length - 1], to.layers[to.layers.length - 1]);
  }
  return { ...waysBetween(hill, first, forward.layers, back.layers), solved: goals };
}

/**
 * The ways through the two sides. `ahead[i]`: the positions i pushes from the start; `behind[j]`:
 * those j pushes from a solved hill. The last layer of each touch.
 */
function waysBetween(/** @type {Hill} */ hill, /** @type {string} */ first, /** @type {Map<string,string>[]} */ ahead, /** @type {Map<string,string>[]} */ behind) {
  const middle = ahead.length - 1;
  const total = middle + behind.length - 1;
  /** For each depth up to the middle the keys that lie on a shortest way. @type {Set<string>[]} */
  const good = [];
  good[middle] = new Set([...ahead[middle].keys()].filter((key) => behind[behind.length - 1].has(key)));
  for (let i = middle - 1; i >= 0; i -= 1) {
    good[i] = new Set();
    for (const [key, code] of ahead[i]) {
      if (codesAfter(hill, code).some((next) => good[i + 1].has(keyOfCode(hill, next)))) good[i].add(key);
    }
  }
  const onward = (/** @type {number} */ depth, /** @type {string} */ key) => (depth <= middle ? good[depth].has(key) : behind[total - depth].has(key));
  /** @type {Push[]} */
  const firsts = [];
  /** @type {Push[][]} */
  const ways = [];
  /** @type {Push[]} */
  const line = [];
  const walk = (/** @type {string} */ code, /** @type {number} */ depth) => {
    if (depth === total) {
      ways.push(line.slice());
      return;
    }
    /** @type {Push[]} */
    const taken = [];
    const after = codesAfter(hill, code, taken);
    // past the limit only the first pushes are still gathered
    const enough = () => depth > 0 && ways.length >= WAYS;
    for (let i = 0; i < after.length && !enough(); i += 1) {
      if (!onward(depth + 1, keyOfCode(hill, after[i]))) continue;
      if (!depth) firsts.push(taken[i]);
      if (ways.length >= WAYS) continue;
      line.push(taken[i]);
      walk(after[i], depth + 1);
      line.pop();
    }
  };
  walk(first, 0);
  return { pushes: total, far: false, firsts, ways };
}
