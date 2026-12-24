/**
 * @file Shaking a hill of one's own (docs/design.md section 9). Shaking only makes pushes from the
 * solved hill, so it can always be solved: a push is taken back by a push from the other side.
 */

import { PIP, readLevel } from '../shared/hill.js';
import { codeWon } from './homes.js';
import { levelOf } from './own-hill.js';
import { codeOf, codesAfter, keyOfCode } from './push.js';
import { start } from './rules.js';
import { createStudy } from './solver.js';

/** @typedef {import('../contracts.js').Push} Push */
/** @typedef {import('../contracts.js').OwnHill} OwnHill */

/** The fewest pushes asked after one, two and three shakes. */
export const AIM = Object.freeze([[3, 4], [4, 5], [5, 7]]);

/** How many goes, and pushes in one. */
const GOES = 60;
const LENGTH = 40;
/** A search for the fewest pushes keeps at most this many positions. */
const CAP = 20000;
/** What a mix that no search could measure counts as. */
const FAR = 99;

/** A small seeded chance (mulberry32), so that a shake can be made again. */
function chance(/** @type {number} */ seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** @typedef {{ code: string, plan: Push[], far: number }} Mix `far`: the fewest pushes back */

/**
 * Shakes a hill that is `ready`: pushes at random from the solved hill until a position with Pip
 * outside is as many pushes from solved as `times` shakes ask; when none fits, the nearest that was
 * found. Never a solved one. In pieces, so that nothing stutters.
 * @param {OwnHill} hill @param {number} times 1, 2 or 3 and more @param {number} seed
 * @param {{ now?: () => number }} [options]
 * @returns {{ run(ms: number): boolean, readonly result: Mix|null }} `run` works for about `ms` and
 *   says whether it is done
 */
export function createShake(hill, times, seed, { now = () => performance.now() } = {}) {
  const solved = readLevel(levelOf(hill, 0));
  const study = createStudy(solved, { cap: CAP, now });
  const first = codeOf(solved, start(solved));
  const spots = solved.at.length;
  const [low, high] = AIM[Math.min(Math.max(times, 1), AIM.length) - 1];
  const random = chance(seed);
  /** The position as the search wants it: who is where by number, numbered by the letters. */
  const stateOf = (/** @type {string} */ code) => {
    const free = [...first];
    const ids = [...code].map((letter) => {
      const id = free.indexOf(letter);
      free[id] = '';
      return id;
    });
    return { spots: ids.slice(0, spots), out: ids.slice(spots) };
  };

  let go = 0;
  let step = 0;
  let code = first;
  let last = '';
  /** A position that is being measured. @type {string|null} */
  let asked = null;
  /** @type {Mix|null} */
  let best = null;
  /** The first position that is not solved, in case no search gets anywhere. @type {string|null} */
  let spare = null;
  /** @type {Mix|null} */
  let result = null;

  const short = (/** @type {number} */ far) => Math.abs(far - low);

  function again() {
    go += 1;
    step = 0;
    code = first;
    last = '';
  }

  function measured(/** @type {Push[]|null} */ plan) {
    const far = plan ? plan.length : FAR;
    const mix = { code: /** @type {string} */ (asked), plan: plan ?? [], far };
    asked = null;
    if (far >= low && far <= high) result = mix;
    else if (far > 0 && (!best || short(far) < short(best.far))) best = mix;
  }

  /** One push further, never straight back. */
  function walk() {
    const before = keyOfCode(solved, code);
    const open = codesAfter(solved, code).filter((next) => keyOfCode(solved, next) !== last);
    if (!open.length || step >= LENGTH || step > high * 2) {
      again();
      return;
    }
    last = before;
    code = open[Math.floor(random() * open.length)];
    step += 1;
    if (code.slice(spots) !== PIP || codeWon(solved, code)) return;
    spare ??= code;
    if (step >= low) {
      asked = code;
      study.from(stateOf(code));
    }
  }

  return {
    run(ms) {
      const end = now() + ms;
      while (!result) {
        if (asked) {
          if (!study.run(Math.max(1, end - now()))) return false;
          measured(study.plan());
        } else if (go < GOES) walk();
        else {
          result = best ?? { code: /** @type {string} */ (spare), plan: [], far: FAR };
          break;
        }
        if (now() >= end) return Boolean(result);
      }
      return true;
    },
    get result() { return result; },
  };
}

/** The fewest pushes from the start of a shaken hill, for one that was shaken before this visit.
 *  @param {import('../contracts.js').Level} level @returns {Push[]} empty when none short is found */
export function planFor(level) {
  const hill = readLevel(level);
  const study = createStudy(hill, { cap: CAP });
  study.from(start(hill));
  while (!study.run(50)) { /* at most a moment: the search gives up at its cap */ }
  return study.plan() ?? [];
}
