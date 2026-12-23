/** @file The little one: the middle place of every tunnel is for the little one of its family. */
import { without } from './kit.js';

/** @type {import('./kit.js').ToolIdea} */
export const nests = {
  name: 'nests',
  from: 111,
  goal: true,
  uses: (level) => !!level.nests,
  without: (level) => [{ ...without(level, 'nests'), rows: level.rows.map((row) => row.toLowerCase()) }],
  phase: 'home',
  put(bench) {
    bench.nests = true;
    return bench.shape.every((row) => row.replaceAll('.', '').length === 3);
  },
  draw: (hill, geo) => hill.homes.map((home) => geo.nest(home.spots[home.spots.length >> 1])).join(''),
};
