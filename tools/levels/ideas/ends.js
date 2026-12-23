/** @file One way: at the closed end of a tunnel nobody goes in. */
import { shuffled, pick, without } from './kit.js';

/** @type {import('./kit.js').ToolIdea} */
export const ends = {
  name: 'ends',
  from: 51,
  uses: (level) => !!level.ends?.some(Boolean),
  without: (level) => [without(level, 'ends')],
  touches: (hill, turn) => !hill.ways[turn.push.way].open.every(Boolean),
  phase: 'way',
  put(bench, R) {
    const rows = bench.shape.map((_, r) => r);
    const closed = new Set(shuffled(rows, R).slice(0, pick([1, 1, 2, rows.length], R)));
    bench.ends = rows.map((r) => (closed.has(r) ? pick(['>', '<'], R) : ''));
    return true;
  },
  draw: (hill, geo) => hill.ways.map((way) => (way.open[0] && way.open[1] ? '' : geo.closed(way, way.open[0] ? 1 : 0))).join(''),
};
