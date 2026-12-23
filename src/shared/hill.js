/**
 * @file Pure facts of a level: its places, its ways and homes, and who is in it. The rules, the
 * travels and the picture all read a level here, so that they mean the same hill.
 */

/** @typedef {import('../contracts.js').Level} Level */
/** @typedef {import('../contracts.js').Hill} Hill */
/** @typedef {import('../contracts.js').Way} Way */
/** @typedef {import('../contracts.js').Home} Home */
/** @typedef {import('../contracts.js').Figure} Figure */
/** @typedef {import('../contracts.js').Family} Family */
/** @typedef {import('../contracts.js').Animal} Animal */
/** @typedef {import('../contracts.js').Spot} Spot */

/** The letters of the level data that are no family (contracts.js, `Level`). */
export const PIP = 'p';
export const FRIEND = 's';
export const MOUSE = '*';
export const BADGER = '#';
/** An earth column: no place there. */
export const EARTH = '.';

/** @type {Readonly<Record<string, Animal>>} */
const ANIMALS = Object.freeze({
  r: 'rabbit', m: 'mole', h: 'hedgehog', t: 'toad', o: 'otter', d: 'shelduck', b: 'bat',
  p: 'pip', s: 'squirrel', '*': 'mouse', '#': 'badger',
});
/** @type {readonly Family[]} */
export const FAMILIES = Object.freeze(['rabbit', 'mole', 'hedgehog', 'toad', 'otter', 'shelduck', 'bat']);

/** The family of an animal; null for Pip, the squirrel, the mouse and the badger. */
export function familyOf(/** @type {Animal} */ animal) {
  return FAMILIES.includes(/** @type {Family} */ (animal)) ? /** @type {Family} */ (animal) : null;
}

/** The family that a letter of the level data stands for, the little ones too; null for the others. */
export function familyOfLetter(/** @type {string} */ letter) {
  const animal = ANIMALS[letter.toLowerCase()];
  return animal ? familyOf(animal) : null;
}

/** Whether this letter is the little one of a family. */
export const isLittle = (/** @type {string} */ letter) => letter !== letter.toLowerCase();

/**
 * One letter for everybody in the level: first those in the hill in the order of the spots, then who
 * stands outside. The letter at place `i` is who figure `i` of `crewOf` is.
 */
export function lettersOf(/** @type {Level} */ level) {
  return level.rows.join('').split(EARTH).join('') + (level.out ?? PIP);
}

/** Everybody in the level; their place in this list is their number for the whole level.
 *  @returns {Figure[]} */
export function crewOf(/** @type {Level} */ level) {
  return [...lettersOf(level)].map((letter) => {
    const animal = ANIMALS[letter.toLowerCase()];
    return isLittle(letter) ? { animal, little: true } : { animal };
  });
}

/**
 * Tunnels from the top down, the rows that a bend joins taken as one way: from the mouth of the upper
 * row through it, and back through the row below.
 * @param {Level} level @param {Spot[][]} rows @returns {Way[]}
 */
function tunnels(level, rows) {
  /** @type {Way[]} */
  const ways = [];
  for (let r = 0; r < rows.length; r += 1) {
    const from = r;
    if (!level.bends?.[r]) {
      const ends = level.ends?.[r] ?? '';
      ways.push({ kind: 'tunnel', spots: rows[r].slice(), rows: [r, r], open: [ends !== '<', ends !== '>'] });
      continue;
    }
    // a bend at the right: the upper row runs to the right, the next one back
    let rightwards = level.bends[r] === 'right';
    const spots = [];
    for (;;) {
      spots.push(...(rightwards ? rows[r] : [...rows[r]].reverse()));
      if (!level.bends[r] || r + 1 >= rows.length) break;
      rightwards = !rightwards;
      r += 1;
    }
    ways.push({ kind: 'bend', spots, rows: [from, r], open: [true, true] });
  }
  return ways;
}

/** The homes: one for each tunnel, or with rooms the left and the right half of two tunnels.
 *  @param {Level} level @param {Spot[][]} rows @returns {Home[]} */
function homesOf(level, rows) {
  if (!level.rooms) return rows.map((spots, r) => ({ spots: spots.slice(), sign: familyOfLetter(level.signs?.[r] ?? EARTH) }));
  /** @type {Home[]} */
  const homes = [];
  for (let r = 0; r < rows.length; r += 2) {
    const half = rows[r].length / 2;
    const two = [rows[r], rows[r + 1] ?? []];
    for (const side of [0, 1]) homes.push({ spots: two.flatMap((row) => row.slice(side * half, (side + 1) * half)), sign: null });
  }
  return homes;
}

/** All that follows from the level alone. @returns {Hill} */
export function readLevel(/** @type {Level} */ level) {
  /** @type {[number, number][]} */
  const at = [];
  /** @type {Map<string, Spot>} */
  const spotAt = new Map();
  const rows = level.rows.map((text, r) => {
    /** @type {Spot[]} */
    const row = [];
    [...text].forEach((letter, column) => {
      if (letter === EARTH) return;
      spotAt.set(`${r},${column}`, at.length);
      row.push(at.length);
      at.push([r, column]);
    });
    return row;
  });
  const ways = tunnels(level, rows);
  for (const column of [...(level.shafts ?? [])].sort((a, b) => a - b)) {
    const spots = rows.map((_, r) => spotAt.get(`${r},${column}`)).filter((spot) => spot !== undefined);
    ways.push({ kind: 'shaft', spots, rows: [at[spots[0]][0], at[spots[spots.length - 1]][0]], column, open: [true, true] });
  }
  const bed = level.bed ? spotAt.get(`${level.bed[0]},${level.bed[1]}`) ?? null : null;
  return { level, at, rows, ways, homes: homesOf(level, rows), bed };
}
