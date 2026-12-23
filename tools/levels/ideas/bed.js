/** @file Pip goes to sleep: at the end Pip is in their own bed, and somebody else stays outside. */
import { PIP } from '../../../src/shared/hill.js';
import { int, without } from './kit.js';

/** @type {import('./kit.js').ToolIdea} */
export const bed = {
  name: 'bed',
  from: 141,
  goal: true,
  uses: (level) => !!level.bed,
  without: (level) => [without(level, 'bed')],
  phase: 'crew',
  put(bench, R) {
    const spot = int(bench.spots.length, R);
    const length = bench.shape.map((row) => row.replaceAll('.', '').length);
    let row = 0;
    let index = spot;
    while (index >= length[row]) index -= length[row++];
    bench.bed = [row, bench.shape[row].indexOf('x') + index];
    // whoever Pip turns out of the bed stays outside
    bench.out = bench.spots[spot];
    bench.spots[spot] = PIP;
    return bench.out !== '#' && bench.out !== '*';
  },
  draw: (hill, geo) => geo.bed(hill.bed),
};
