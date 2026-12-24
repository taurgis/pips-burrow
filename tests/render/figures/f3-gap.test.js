/**
 * @file The gap test (docs/architecture.md section 2) with the squirrel, the
 * otter and the shelduck among all the others: made-up hills in which each of
 * them starts in every part of the hill, walked with every push from the start,
 * random ways off it, a leaning finger, calm motion and steps back.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { checkLevel } from '../../../tools/clip/ways.mjs';
import { good } from '../../../tools/clip/measure.mjs';

/** Three tunnels of three and four of two: with these letters everybody meets everybody. */
const HILLS = [
  ['sod', 'rmh', 'tb*'],
  ['dso', 'h#r', 'omd'],
  ['ods', 'bts', 's*o'],
  ['so', 'ds', 'od', 'sd'],
  ['ooo', 'sss', 'ddd'],
];

test('nobody touches anybody, and nobody sinks in, with a squirrel, otters and shelducks', (t) => {
  for (const [i, rows] of HILLS.entries()) {
    const level = /** @type {import('../../../src/contracts.js').Level} */ ({
      id: 7300 + i, place: 'stream', rows, plan: [], role: 'easy', dots: 1,
    });
    const report = checkLevel(level, { quick: true });
    const [first] = report.closest;
    t.diagnostic(`${rows.join(' ')}: gap ${report.gap.toFixed(3)}, depth ${report.depth.toFixed(3)}`);
    assert.ok(good(report), `${rows.join(' ')}: gap ${report.gap.toFixed(3)}, depth ${report.depth.toFixed(3)}; ${first?.scenario} at ${first?.t.toFixed(2)} s: ${first?.who}`);
  }
});
