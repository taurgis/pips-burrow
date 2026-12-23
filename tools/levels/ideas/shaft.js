/** @file The shaft: a way straight down through all tunnels with a place in its column. Two from level 101. */
import { columns, pick, shuffled, without } from './kit.js';

export const TWO_SHAFTS = 101;

/** @type {import('./kit.js').ToolIdea} */
export const shaft = {
  name: 'shaft',
  from: 31,
  uses: (level) => !!level.shafts?.length,
  // with two, each has to do something
  without: (level) => level.shafts.map((column) => (level.shafts.length > 1
    ? { ...level, shafts: level.shafts.filter((other) => other !== column) }
    : without(level, 'shafts'))),
  touches: (hill, turn) => hill.ways[turn.push.way].kind === 'shaft',
  phase: 'way',
  put(bench, R) {
    const free = columns(bench.shape);
    if (!free.length) return false;
    const two = free.length > 1 && (bench.id === TWO_SHAFTS || (bench.id > TWO_SHAFTS && R() < 0.3));
    bench.shafts = two ? shuffled(free, R).slice(0, 2).sort((a, b) => a - b) : [pick(free, R)];
    return true;
  },
  draw: (hill, geo) => hill.ways.filter((way) => way.kind === 'shaft').map((way) => geo.shaft(way)).join(''),
};
