/**
 * @file A hill of one's own (docs/design.md section 9): how a child's hill is written down, what the
 * child can do with it, and how it becomes a `Level`. `own-shake.js` shakes it.
 *
 * A hill is one text of four columns for each tunnel: `.` earth, `_` a place where nobody lives yet,
 * a family letter, `*` the mouse or `#` the badger. A shaken hill keeps in `mix` who is where, in the
 * order of the spots, then who is outside.
 */

import { FAMILIES, EARTH, MOUSE, BADGER, PIP } from '../shared/hill.js';

/** @typedef {import('../contracts.js').Level} Level */
/** @typedef {import('../contracts.js').Push} Push */
/** @typedef {import('../contracts.js').PlaceName} PlaceName */
/** @typedef {import('../contracts.js').OwnHill} OwnHill */
/** @typedef {import('../contracts.js').Family} Family */
/** @typedef {'shaft'|'mouse'|'badger'} Extra */

/** How many hills a child can keep. */
export const HILLS = 6;
export const WIDTH = 4;
export const FEWEST_TUNNELS = 2;
export const MOST_TUNNELS = 4;
const SHORTEST = 2;
/** A place where nobody lives yet. */
export const EMPTY = '_';
/** The letter of each family, as in the level data. */
export const LETTERS = Object.freeze({ rabbit: 'r', mole: 'm', hedgehog: 'h', toad: 't', otter: 'o', shelduck: 'd', bat: 'b' });
const PLACES = ['meadow', 'patch', 'roots', 'stream', 'autumn', 'evening', 'feast'];
const EXTRAS = { mouse: MOUSE, badger: BADGER };

const isFamily = (/** @type {string} */ c) => FAMILIES.some((family) => LETTERS[family] === c);
/** The columns of a row that are places. */
export const columnsOf = (/** @type {string} */ row) => [...row].flatMap((c, x) => (c === EARTH ? [] : [x]));
/** The letter of the family that lives in a row, or `_`. */
export const familyIn = (/** @type {string} */ row) => [...row].find(isFamily) ?? EMPTY;
const put = (/** @type {string} */ row, /** @type {number} */ x, /** @type {string} */ c) => row.slice(0, x) + c + row.slice(x + 1);

/** @returns {OwnHill} two short empty tunnels */
export function emptyHill(/** @type {PlaceName} */ place) {
  return { rows: ['.__.', '.__.'], place, shakes: 0, changed: 0 };
}

/** The extra that the hill has, if any. @returns {Extra|null} */
export function extraOf(/** @type {OwnHill} */ hill) {
  if (hill.shaft !== undefined) return 'shaft';
  const all = hill.rows.join('');
  if (all.includes(MOUSE)) return 'mouse';
  return all.includes(BADGER) ? 'badger' : null;
}

/** The families that live in it, each once. */
export function familiesIn(/** @type {OwnHill} */ hill) {
  return FAMILIES.filter((family) => hill.rows.some((row) => row.includes(LETTERS[family])));
}

/** Every place is lived in, by at least two different families: it can be shaken. */
export function ready(/** @type {OwnHill} */ hill) {
  return !hill.rows.some((row) => row.includes(EMPTY)) && familiesIn(hill).length >= 2;
}

/** The columns in which a shaft would join two tunnels or more. */
const shaftColumns = (/** @type {string[]} */ rows) => Array.from({ length: WIDTH }, (_, x) => x)
  .filter((x) => rows.filter((row) => row[x] !== EARTH).length >= 2);

const nearest = (/** @type {number[]} */ columns, /** @type {number} */ x) => (
  [...columns].sort((a, b) => Math.abs(a - x) - Math.abs(b - x) || a - b)[0]);

/** Another arrangement: a mix of the old one is forgotten, and a shaft that lost its place moves. */
function changed(/** @type {OwnHill} */ hill, /** @type {string[]} */ rows, /** @type {number|null|undefined} */ shaft = hill.shaft) {
  /** @type {OwnHill} */
  const next = { rows, place: hill.place, shakes: 0, changed: hill.changed };
  if (shaft !== undefined && shaft !== null) {
    const columns = shaftColumns(rows);
    if (columns.length) next.shaft = nearest(columns, shaft);
  }
  return next;
}

/** A family moves into a tunnel; a mouse or a badger that sits there stays. */
export function moveIn(/** @type {OwnHill} */ hill, /** @type {number} */ r, /** @type {Family} */ family) {
  const row = [...hill.rows[r]].map((c) => (c === EARTH || c === MOUSE || c === BADGER ? c : LETTERS[family])).join('');
  return row === hill.rows[r] ? hill : changed(hill, hill.rows.map((old, i) => (i === r ? row : old)));
}

/**
 * What a tap on an end of a tunnel does: it grows by a place there while it can, else it shrinks.
 * @param {OwnHill} hill @param {number} r @param {0|1} side @returns {'grow'|'shrink'|null}
 */
export function endOf(hill, r, side) {
  const columns = columnsOf(hill.rows[r]);
  const beyond = side ? columns[columns.length - 1] + 1 : columns[0] - 1;
  if (beyond >= 0 && beyond < WIDTH) return 'grow';
  return columns.length > SHORTEST ? 'shrink' : null;
}

/** @param {OwnHill} hill @param {number} r @param {0|1} side */
export function resize(hill, r, side) {
  const how = endOf(hill, r, side);
  if (!how) return hill;
  const columns = columnsOf(hill.rows[r]);
  const end = side ? columns[columns.length - 1] : columns[0];
  const row = how === 'grow' ? put(hill.rows[r], end + (side ? 1 : -1), familyIn(hill.rows[r])) : put(hill.rows[r], end, EARTH);
  return changed(hill, hill.rows.map((old, i) => (i === r ? row : old)));
}

/** A tunnel more, under the others, or the lowest one away. @param {OwnHill} hill @param {1|-1} by */
export function tunnels(hill, by) {
  if (by > 0) return hill.rows.length < MOST_TUNNELS ? changed(hill, [...hill.rows, '.__.']) : hill;
  return hill.rows.length > FEWEST_TUNNELS ? changed(hill, hill.rows.slice(0, -1)) : hill;
}

/** The rows without the mouse and the badger: their places are the family's again. */
const without = (/** @type {string[]} */ rows) => rows.map((row) => row.replace(/[*#]/, familyIn(row)));

/**
 * The one extra, at (or as near as it goes to) a column of a tunnel; null takes it away.
 * @param {OwnHill} hill @param {Extra|null} extra @param {number} [r] @param {number} [column]
 */
export function putExtra(hill, extra, r = 0, column = 1.5) {
  const rows = without(hill.rows);
  if (extra === null) return changed(hill, rows, null);
  const here = columnsOf(rows[r]);
  if (extra === 'shaft') {
    const all = shaftColumns(rows);
    const columns = all.filter((x) => here.includes(x));
    if (!all.length) return hill;
    return { ...changed(hill, rows, null), shaft: nearest(columns.length ? columns : all, column) };
  }
  const x = nearest(here, column);
  return changed(hill, rows.map((row, i) => (i === r ? put(row, x, EXTRAS[extra]) : row)), null);
}

/** Who lives where when the hill is as the child made it: the letters of the spots, then Pip outside. */
export const builtCode = (/** @type {OwnHill} */ hill) => hill.rows.join('').split(EARTH).join('') + PIP;

/** The rows of a hill with the letters of a code in its places. */
function laid(/** @type {string[]} */ rows, /** @type {string} */ code) {
  let n = 0;
  return rows.map((row) => [...row].map((c) => (c === EARTH ? c : code[n++])).join(''));
}

/**
 * The hill as a level: shaken when `code` is given, else as it was built.
 * @param {OwnHill} hill @param {number} id no two hills on the board at once may share one
 * @param {{ code?: string, plan?: Push[] }} [mix]
 * @returns {Level}
 */
export function levelOf(hill, id, { code = builtCode(hill), plan = [] } = {}) {
  /** @type {Level} */
  const level = { id, place: hill.place, rows: laid(hill.rows, code), plan, role: 'easy', dots: 1 };
  const out = code.slice(builtCode(hill).length - 1);
  if (out !== PIP) level.out = out;
  if (hill.shaft !== undefined) level.shafts = [hill.shaft];
  return level;
}

/**
 * Who makes room when a hill becomes another: the spots of the old one whose animal is not there any
 * more. @param {OwnHill} old @param {OwnHill} next @returns {number[]}
 */
export function departures(old, next) {
  /** @type {number[]} */
  const list = [];
  let spot = 0;
  old.rows.forEach((row, r) => {
    for (const x of columnsOf(row)) {
      if (row[x] !== EMPTY && next.rows[r]?.[x] !== row[x]) list.push(spot);
      spot += 1;
    }
  });
  return list;
}

/**
 * Who comes walking in when a hill becomes another: by spot of the new one, only for places that have
 * somebody new, so that who stays does not move. A new one walks in from the end of its tunnel when
 * nobody who stays sits in between; else it comes `front`, off a mushroom straight into its place.
 * Each side sends them in the order given: whoever goes furthest first.
 * @param {OwnHill|null} old @param {OwnHill} next
 * @returns {{ spot: number, side: 0|1, front?: true }[]}
 */
export function arrivals(old, next) {
  /** @type {{ spot: number, side: 0|1, front?: true }[]} */
  const list = [];
  let spot = 0;
  next.rows.forEach((row, r) => {
    const columns = columnsOf(row);
    const first = spot;
    spot += columns.length;
    const before = old?.rows[r] ?? '....';
    const fresh = columns.filter((x) => row[x] !== EMPTY && row[x] !== before[x]);
    if (!fresh.length) return;
    const stays = columns.filter((x) => row[x] !== EMPTY && !fresh.includes(x));
    let left;
    let right;
    if (stays.length) {
      left = fresh.filter((x) => x < stays[0]);
      right = fresh.filter((x) => x > stays[stays.length - 1]);
    } else {
      // the mouse or the badger goes furthest on its side, so that the others stop before it
      const extra = fresh.findIndex((x) => row[x] === MOUSE || row[x] === BADGER);
      const half = Math.ceil(fresh.length / 2);
      let cut = half;
      if (extra >= 0) cut = Math.abs(extra + 1 - half) <= Math.abs(extra - half) ? extra + 1 : extra;
      [left, right] = [fresh.slice(0, cut), fresh.slice(cut)];
    }
    const at = (/** @type {number} */ x) => first + columns.indexOf(x);
    list.push(...[...left].reverse().map((x) => ({ spot: at(x), side: /** @type {0} */ (0) })));
    list.push(...right.map((x) => ({ spot: at(x), side: /** @type {1} */ (1) })));
    list.push(...fresh.filter((x) => !left.includes(x) && !right.includes(x))
      .map((x) => ({ spot: at(x), side: /** @type {0|1} */ (x < WIDTH / 2 ? 0 : 1), front: /** @type {true} */ (true) })));
  });
  return list;
}

/* -------------------------------------------------------------- the save */

const rowFits = (/** @type {unknown} */ row) => typeof row === 'string' && row.length === WIDTH
  && /^\.*[_rmhtodb*#]{2,4}\.*$/.test(row) && new Set([...row].filter((c) => isFamily(c) || c === EMPTY)).size === 1;

const sorted = (/** @type {string} */ text) => [...text].sort().join('');

/** Any value in, a sound hill or null out. @returns {OwnHill|null} */
export function sanitizeHill(/** @type {any} */ raw) {
  const rows = raw?.rows;
  if (!Array.isArray(rows) || rows.length < FEWEST_TUNNELS || rows.length > MOST_TUNNELS || !rows.every(rowFits)) return null;
  const extras = (rows.join('').match(/[*#]/g) ?? []).length + (raw.shaft === undefined ? 0 : 1);
  if (extras > 1 || (raw.shaft !== undefined && !shaftColumns(rows).includes(raw.shaft))) return null;
  /** @type {OwnHill} */
  const hill = {
    rows: [...rows],
    place: PLACES.includes(raw.place) ? raw.place : 'meadow',
    shakes: 0,
    changed: Number.isSafeInteger(raw.changed) && raw.changed > 0 ? raw.changed : 0,
  };
  if (raw.shaft !== undefined) hill.shaft = raw.shaft;
  const built = builtCode(hill);
  const fits = typeof raw.mix === 'string' && ready(hill) && raw.mix !== built && raw.mix.endsWith(PIP)
    && sorted(raw.mix) === sorted(built);
  if (fits) {
    hill.mix = raw.mix;
    hill.shakes = [1, 2, 3].includes(raw.shakes) ? raw.shakes : 1;
  }
  return hill;
}

/** Six places, each a hill or empty. @returns {(OwnHill|null)[]} */
export function sanitizeHills(/** @type {unknown} */ raw) {
  const list = Array.isArray(raw) ? raw : [];
  return Array.from({ length: HILLS }, (_, i) => sanitizeHill(list[i]));
}
