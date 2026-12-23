/** @file The bend: two tunnels joined at one side are one long way. */
import { pick, span, without } from './kit.js';

/** @type {import('./kit.js').ToolIdea} */
export const bend = {
  name: 'bend',
  from: 131,
  uses: (level) => !!level.bends?.some(Boolean),
  without: (level) => [without(level, 'bends')],
  touches: (hill, turn) => hill.ways[turn.push.way].kind === 'bend',
  phase: 'way',
  put(bench, R) {
    const rows = bench.shape;
    const fits = [];
    for (let r = 0; r + 1 < rows.length; r += 1) {
      if (span(rows[r])[1] === span(rows[r + 1])[1]) fits.push([r, 'right']);
      if (span(rows[r])[0] === span(rows[r + 1])[0]) fits.push([r, 'left']);
    }
    if (!fits.length) return false;
    const [at, side] = pick(fits, R);
    bench.bends = rows.map((_, r) => (r === at ? side : ''));
    return true;
  },
  draw: (hill, geo) => hill.ways.filter((way) => way.kind === 'bend').map((way) => geo.bend(way)).join(''),
};
