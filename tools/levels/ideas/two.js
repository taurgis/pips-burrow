/**
 * @file The squirrel: two stand outside, and the child chooses who goes in.
 */
import { FRIEND, PIP } from '../../../src/shared/hill.js';

/**
 * The same hill with one outside. Where Pip or the squirrel is one of the two, that one only waits:
 * the other goes on alone, and whoever of the two is in the hill plays Pip. Where two animals stand
 * outside there is no such hill, so the idea counts by itself.
 */
function alone(/** @type {any} */ level) {
  const animals = [...(level.out ?? PIP)].filter((letter) => letter !== PIP && letter !== FRIEND);
  if (animals.length > 1) return [];
  const out = animals[0] ?? PIP;
  const rows = level.rows.map((row) => (animals.length ? row.replaceAll(FRIEND, PIP) : row));
  return [{ ...level, out, rows }];
}

/** @type {import('./kit.js').ToolIdea} */
export const two = {
  name: 'two',
  from: 91,
  uses: (level) => (level.out ?? PIP).length > 1 && !level.queue,
  without: alone,
  // in an easy place it is enough that the two are there and the child chooses
  easy: () => true,
  phase: 'home',
  put(bench) {
    bench.out = PIP + FRIEND;
    return true;
  },
};
