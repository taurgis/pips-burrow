/** @file The queue: two stand in line, the front one goes in and whoever comes out joins the end. */
import { FRIEND, PIP } from '../../../src/shared/hill.js';
import { pick, without } from './kit.js';

/** @type {import('./kit.js').ToolIdea} */
export const queue = {
  name: 'queue',
  from: 161,
  goal: true,
  uses: (level) => !!level.queue,
  without: (level) => [without(level, 'queue')],
  phase: 'home',
  put(bench, R) {
    bench.queue = true;
    bench.out = pick([PIP + FRIEND, FRIEND + PIP], R);
    return true;
  },
};
