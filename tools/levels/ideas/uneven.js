/** @file Short and long: tunnels that are not all the same length. It has nothing to take away. */
import { pick } from './kit.js';

/** Shapes by the number of tunnels, as in the research (docs/reference/level-variety). */
const SHAPES = {
  2: ['.xx. xxxx', 'xxx. xxxx', 'xx.. xxxx', 'xxxx .xx.', '.xxx xx..'],
  3: ['.xx. xxxx .xx.', '..xx .xxx xxxx', 'xx.. xxx. xxxx', '.xx. .xxx xxxx', 'xxxx .xx. xxxx', 'xxx. .xx. .xxx', 'x.. xxx xxx'],
  4: ['.xx. xxxx xxxx .xx.', 'xx.. xxx. .xxx ..xx', '..xx .xxx .xxx xxxx', 'xxx. .xx. .xx. .xxx'],
  5: ['.xx. .xx. xxx. .xxx .xx.', 'xx.. xxx. .xx. .xxx ..xx', '.xx. xxx. .xxx xxx. .xx.'],
};

/** @type {import('./kit.js').ToolIdea} */
export const uneven = {
  name: 'uneven',
  from: 21,
  uses: (level) => new Set(level.rows.map((row) => row.replaceAll('.', '').length)).size > 1,
  phase: 'shape',
  put(bench, R) {
    const shapes = SHAPES[/** @type {2|3|4|5} */ (bench.shape.length)];
    if (!shapes) return false;
    bench.shape = pick(shapes, R).split(' ');
    return true;
  },
};
