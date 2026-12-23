/**
 * The levels that the gap test walks besides those of the game: the reference,
 * the drafts that have no shaft, bend or second one outside, and made-up hills
 * of every size and shape.
 */

import { readFileSync } from 'node:fs';
import { EXAMPLES, LEVELS as REFERENCE_LEVELS } from '../../docs/reference/rules/levels.mjs';
import { plain } from './ways.mjs';

const DATA = new URL('../../docs/reference/level-variety/data/', import.meta.url);

export const REFERENCE = [...REFERENCE_LEVELS, ...EXAMPLES].filter(plain);

/** The drafts of both files, numbered on so that no two share a number. */
export function drafts() {
  return ['levels200.json', 'families200.json'].flatMap((file, f) => JSON.parse(readFileSync(new URL(file, DATA), 'utf8'))
    .filter(plain).map((level) => ({ ...level, id: level.id + 1000 * (f + 1), plan: [] })));
}

/** Hills of two to five tunnels, two to four places, also jutting out, with whoever may live in them. */
export function sized(each = 5) {
  const letters = 'rmh';
  const list = [];
  let seed = 1;
  const next = (n) => {
    seed = (seed * 48271) % 2147483647;
    return seed % n;
  };
  for (let rows = 2; rows <= 5; rows += 1) {
    for (let width = 2; width <= 4; width += 1) {
      for (let i = 0; i < each; i += 1) {
        const hill = Array.from({ length: rows }, () => {
          const length = i === 0 ? width : 2 + next(width - 1);
          const left = i === 1 ? 0 : i === 2 ? width - length : next(width - length + 1);
          return Array.from({ length: width }, (_, c) => (c >= left && c < left + length ? letters[next(3)] : '.')).join('');
        });
        list.push({ id: 5000 + list.length, place: 'meadow', rows: hill, plan: [], role: 'easy', dots: 1, size: `${rows} of ${width}` });
      }
    }
  }
  return list;
}
