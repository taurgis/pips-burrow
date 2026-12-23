/**
 * @file The simulated player of the research (docs/reference/rules/graph.mjs): it looks one or two
 * pushes ahead, takes what looks best, does not go back to where it was when it can help it, and
 * gets about twice the shortest way. It says which level is harder than another, not what a child does.
 */
import { codeWon } from '../../src/core/homes.js';
import { codeOf, codesAfter, keyOfCode } from '../../src/core/push.js';
import { start } from '../../src/core/rules.js';
import { good } from './score.js';
import { rng, seedOf } from './rng.js';

/** @typedef {import('../../src/contracts.js').Hill} Hill */

/** Tries for one number. With 1000, two runs differ by about two points. */
export const TRIES = 1000;

/** What the looks ahead find is remembered, so that a try costs little after the first. */
function looker(/** @type {Hill} */ hill) {
  /** @type {Map<string, { key: string, next: string[] }>} */
  const known = new Map();
  /** @type {Map<string, number>[]} */
  const values = [new Map(), new Map(), new Map()];
  const at = (/** @type {string} */ code) => {
    let found = known.get(code);
    if (!found) {
      found = { key: keyOfCode(hill, code), next: codesAfter(hill, code) };
      known.set(code, found);
    }
    return found;
  };
  /** How good a position looks to somebody who looks `depth` pushes on from it. */
  const value = (/** @type {string} */ code, /** @type {number} */ depth) => {
    const { key } = at(code);
    let v = values[depth].get(key);
    if (v !== undefined) return v;
    if (codeWon(hill, code)) v = 99;
    else {
      v = good(hill, code);
      if (depth) for (const next of at(code).next) v = Math.max(v, value(next, depth - 1) - 0.01);
    }
    values[depth].set(key, v);
    return v;
  };
  return { at, value };
}

/**
 * The share of tries that are won.
 * @param {Hill} hill
 * @param {number} pushes the fewest there are
 * @param {{ ahead: 1|2, tries?: number, R?: () => number }} how
 */
export function wins(hill, pushes, { ahead, tries = TRIES, R }) {
  const first = codeOf(hill, start(hill));
  const random = R ?? rng(seedOf(`${first}/${hill.level.rows.join()}/${ahead}`));
  const { at, value } = looker(hill);
  const most = Math.max(2 * pushes, pushes + 3);
  let won = 0;
  for (let t = 0; t < tries; t += 1) {
    const seen = new Set();
    let code = first;
    for (let n = 0; n <= most; n += 1) {
      if (codeWon(hill, code)) {
        won += 1;
        break;
      }
      const here = at(code);
      seen.add(here.key);
      let options = here.next.filter((next) => !seen.has(at(next).key));
      if (!options.length) options = here.next;
      if (!options.length) break;
      const looks = options.map((next) => value(next, ahead - 1));
      const best = Math.max(...looks);
      options = options.filter((_, i) => looks[i] >= best - 1e-9);
      code = options[Math.floor(random() * options.length)];
    }
  }
  return won / tries;
}
