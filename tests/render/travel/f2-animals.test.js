/**
 * @file The gap test with the toad, the mouse and the badger in every place among
 * all the others: in the middle of a row, at either end, above and below.
 * `npm run clip` walks every level; this is for animals that no level has yet.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { good } from '../../../tools/clip/measure.mjs';
import { checkLevel } from '../../../tools/clip/ways.mjs';

/** Who they are tried among: the three of package F1, and each other. */
const HILLS = [
  ['t*#', 'rtm', '*h#'],
  ['#rt', 'h#*', 'mt#'],
  ['**t', 'tt*', '#m#'],
  ['r#*h', 't*#m'],
  ['##', 't*', '*t'],
];

test('nobody goes through anybody with a toad, a mouse and a badger in the hill', (t) => {
  for (const [i, rows] of HILLS.entries()) {
    const level = /** @type {import('../../../src/contracts.js').Level} */ ({
      id: 9200 + i, place: 'meadow', rows, plan: [], role: 'easy', dots: 1,
    });
    const report = checkLevel(level, { quick: true });
    t.diagnostic(`${rows.join(' ')}: gap ${report.gap.toFixed(3)}, depth ${report.depth.toFixed(3)}`);
    assert.ok(good(report), `${rows.join(' ')}: gap ${report.gap.toFixed(3)}, depth ${report.depth.toFixed(3)}, ${JSON.stringify(report.closest[0])}`);
  }
});
