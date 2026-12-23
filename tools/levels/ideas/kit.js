/**
 * @file The form of an idea in the level tools (docs/architecture.md section 3) and what several of
 * them share.
 */
import { int, pick, shuffled } from '../rng.js';

/** @typedef {import('../../../src/contracts.js').Level} Level */
/** @typedef {import('../../../src/contracts.js').Hill} Hill */
/** @typedef {import('../../../src/contracts.js').Turn} Turn */
/** @typedef {import('../picture.js').Geo} Geo */

/**
 * A hill that the finder is making. `shape`: a text for each tunnel, `x` a place and `.` earth.
 * `homes`: who is in each home when it is solved, filled after the ways are there. `out`: who stands
 * outside when it is solved. The fields of a level (`shafts`, `ends`, `signs`, ...) stand beside them.
 *
 * @typedef {Record<string, any> & { id: number, shape: string[], out: string, homes: string[][],
 *   spots: string[] }} Bench  `spots`: the letters of the solved hill by spot
 */

/**
 * @typedef {object} ToolIdea
 * @property {string} name as `--ideas` takes it and the level plan calls it
 * @property {number} from the first level that may have it
 * @property {boolean} [goal] it says what has to come true, or what a home is
 * @property {(level: Level) => boolean} uses whether this level has the idea
 * @property {(level: Level) => Level[]} [without] the level without it, more than one when there are
 *   several ways to take it away; then it counts when every way changes the shortest way
 * @property {(hill: Hill, ways: Turn[][]) => boolean} [easy] in an easy place it is enough that this holds
 * @property {(hill: Hill, turn: Turn) => boolean} [touches] a push of the plan where the idea is seen
 * @property {'shape'|'way'|'home'|'crew'|'sign'} [phase] when the finder puts it on
 * @property {(bench: Bench, R: () => number) => boolean} [put] false when there is no room
 * @property {(hill: Hill, geo: Geo) => string} [draw] what a picture shows for it
 */

/** A level without some of its fields. */
export function without(/** @type {Level} */ level, /** @type {string[]} */ ...fields) {
  const bare = /** @type {any} */ ({ ...level });
  for (const field of fields) delete bare[field];
  return bare;
}

/** The columns in which two tunnels or more have a place. */
export function columns(/** @type {string[]} */ rows) {
  return [...rows[0]].map((_, x) => x).filter((x) => rows.filter((row) => row[x] !== '.').length > 1);
}

/** The first and last column of a tunnel. */
export const span = (/** @type {string} */ row) => [row.search(/[^.]/), row.replace(/\.+$/, '').length - 1];

/** Puts `letter` in the place of one animal of a family in a home; false when there is none. */
export function replaceOne(/** @type {Bench} */ bench, /** @type {string} */ letter, /** @type {() => number} */ R) {
  const spots = bench.spots.map((who, i) => ('rmhtodb'.includes(who) ? i : -1)).filter((i) => i >= 0);
  if (!spots.length) return false;
  bench.spots[pick(spots, R)] = letter;
  return true;
}

export { int, pick, shuffled };
