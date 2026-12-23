/** @file The sleepover: everybody in a tunnel is different. */
import { without } from './kit.js';

/** @type {import('./kit.js').ToolIdea} */
export const mixed = {
  name: 'mixed',
  from: 46,
  goal: true,
  uses: (level) => !!level.mixed,
  without: (level) => [without(level, 'mixed')],
  phase: 'home',
  put(bench) {
    bench.mixed = true;
    return bench.shape.every((row) => row.replaceAll('.', '').length <= 4);
  },
};
