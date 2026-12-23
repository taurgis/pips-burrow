/**
 * Nobody passes through anybody and nobody sinks into a floor, in what the board
 * draws, vertex by vertex: levels 1 to 10. The limits are those of `npm run
 * clip`; `tests/render/scene/drawn.js` says how they are measured here.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS } from '../../../docs/reference/rules/levels.mjs';
import { good, said } from './drawn.js';
import { walk } from './walk.js';

for (const level of LEVELS) {
  test(`level ${level.id}: nobody drawn touches anybody or anything solid`, () => {
    const { report, reports } = walk(level);
    assert.deepEqual(reports, []);
    assert.ok(good(report), said(report));
  });
}
