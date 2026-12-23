/** @file Two rooms: the homes are the left and the right half of two tunnels. */
import { without } from './kit.js';

/** @type {import('./kit.js').ToolIdea} */
export const rooms = {
  name: 'rooms',
  from: 151,
  goal: true,
  uses: (level) => !!level.rooms,
  without: (level) => [without(level, 'rooms')],
  phase: 'home',
  put(bench) {
    bench.rooms = true;
    bench.shape = ['xxxx', 'xxxx'];
    return true;
  },
  draw: (hill, geo) => geo.post(),
};
