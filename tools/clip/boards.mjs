/**
 * The levels that the gap test walks besides those of the game: the reference,
 * the drafts, and made-up hills of every size and shape, with and without the
 * other ways.
 */

import { readFileSync } from 'node:fs';
import { EXAMPLES, LEVELS as REFERENCE_LEVELS } from '../../docs/reference/rules/levels.mjs';

const DATA = new URL('../../docs/reference/level-variety/data/', import.meta.url);

export const REFERENCE = [...REFERENCE_LEVELS, ...EXAMPLES];

/** The drafts of both files, numbered on so that no two share a number. */
export function drafts() {
  return ['levels200.json', 'families200.json'].flatMap((file, f) => JSON.parse(readFileSync(new URL(file, DATA), 'utf8'))
    .map((level) => ({ ...level, id: level.id + 1000 * (f + 1), plan: [] })));
}

/** The same numbers every time. */
function numbers() {
  let seed = 1;
  return (n) => {
    seed = (seed * 48271) % 2147483647;
    return seed % n;
  };
}

/** Fifty hills of every size: two to five tunnels, two to four places, also jutting out. */
export function sized(each = 50) {
  const letters = 'rmhb';
  const list = [];
  const next = numbers();
  for (let rows = 2; rows <= 5; rows += 1) {
    for (let width = 2; width <= 4; width += 1) {
      for (let i = 0; i < each; i += 1) {
        const hill = Array.from({ length: rows }, () => {
          const length = i === 0 ? width : 2 + next(width - 1);
          const left = i === 1 ? 0 : i === 2 ? width - length : next(width - length + 1);
          return Array.from({ length: width }, (_, c) => (c >= left && c < left + length ? letters[next(letters.length)] : '.')).join('');
        });
        list.push({ id: 5000 + list.length, place: 'meadow', rows: hill, plan: [], role: 'easy', dots: 1, size: `${rows} of ${width}` });
      }
    }
  }
  return list;
}

/** Lengthen a tunnel until it has a place in `column`. */
function reach(row, column, letter) {
  const first = row.findIndex((c) => c !== '.');
  const last = row.findLastIndex((c) => c !== '.');
  for (let c = Math.min(first, column); c <= Math.max(last, column); c += 1) if (row[c] === '.') row[c] = letter();
}

/** What a made-up hill of `shaped` brings. */
const KINDS = ['shaft', 'gap', 'two shafts', 'bends', 'two outside', 'queue', 'bed', 'all'];

/**
 * Hills of every size with the other ways: a shaft, also one that some tunnels
 * have no place in, two shafts, bends to both sides, two outside, a queue, Pip's
 * bed, and all of it at once. Some have little ones.
 */
export function shaped(each = 2) {
  const next = numbers();
  const list = [];
  for (let rows = 2; rows <= 5; rows += 1) {
    for (let width = 2; width <= 4; width += 1) {
      for (let i = 0; i < KINDS.length * each; i += 1) {
        const kind = KINDS[i % KINDS.length];
        const letters = i % 5 === 4 ? 'RmHrMhb' : 'rmhb';
        const hill = Array.from({ length: rows }, () => {
          const length = 2 + next(width - 1);
          const left = next(width - length + 1);
          return Array.from({ length: width }, (_, c) => (c >= left && c < left + length ? letters[next(letters.length)] : '.'));
        });
        const has = (kinds) => kinds.includes(kind);
        const side = () => next(2) * (width - 1);
        const shafts = has(['shaft', 'all']) ? [next(width)] : kind === 'gap' ? [side()] : kind === 'two shafts' ? [0, width - 1] : [];
        // a shaft goes through two tunnels at least, and a tunnel has no holes in it
        for (const column of shafts) for (const row of [hill[rows - 1], hill[rows - 2]]) reach(row, column, () => letters[next(letters.length)]);
        // with 'gap' the shaft is at the side, and a tunnel above or between stops short of it
        if (kind === 'gap' && width > 2) {
          const row = hill[rows > 3 ? 1 : 0];
          const length = 2 + next(width - 2);
          row.forEach((_, c) => {
            row[c] = (shafts[0] ? c < length : c >= width - length) ? letters[next(letters.length)] : '.';
          });
          if (rows > 3) reach(hill[0], shafts[0], () => letters[next(letters.length)]);
        }
        const level = { id: 7000 + list.length, place: 'meadow', rows: hill.map((row) => row.join('')), plan: [], role: 'easy', dots: 1, kind };
        if (shafts.length) level.shafts = shafts;
        // bends join the tunnels two by two
        if (has(['bends', 'all'])) level.bends = Array.from({ length: rows - 1 }, (_, r) => (r % 2 ? '' : ['right', 'left'][(i + r / 2) % 2]));
        if (has(['two outside', 'queue', 'all'])) level.out = 'ps';
        if (kind === 'queue') level.queue = true;
        if (has(['bed', 'all'])) {
          const r = next(rows);
          level.bed = [r, [...level.rows[r]].findIndex((c) => c !== '.')];
        }
        list.push(level);
      }
    }
  }
  return list;
}
