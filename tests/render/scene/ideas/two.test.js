/** Two outside on the board: a place for each of the two, flat in the lawn. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { two } from '../../../../src/render/scene/ideas/two.js';
import { readLevel } from '../../../../src/shared/hill.js';
import { layoutOf } from '../../../../src/shared/layout.js';
import { good, said } from '../drawn.js';
import { outside } from '../inside.js';
import { walk } from '../walk.js';
import { levelsOf, playThrough, trianglesOf } from './outside.js';

const levels = levelsOf((level) => two.uses(level));

test('it is used where two stand outside without a queue', () => {
  assert.equal(two.uses(/** @type {any} */ ({ out: 'ps' })), true);
  assert.equal(two.uses(/** @type {any} */ ({ out: 'ps', queue: true })), false);
  assert.equal(two.uses(/** @type {any} */ ({ out: 'p' })), false);
  assert.equal(two.uses(/** @type {any} */ ({})), false);
});

test('a patch under each of the two, no higher than the lawn allows, and within budget', () => {
  for (const level of levels) {
    for (const preset of /** @type {const} */ (['high', 'balanced', 'saver'])) {
      const layout = layoutOf(readLevel(level));
      const { object, dispose } = two.props(level, layout, preset, /** @type {any} */ ({}));
      assert.deepEqual(outside(object, layout.solids), [], `level ${level.id} ${preset}`);
      assert.ok(trianglesOf(object) <= 2000, `level ${level.id} ${preset}: ${trianglesOf(object)} triangles`);
      dispose();
    }
  }
});

test('the example and ten drafts play through the board, upright and on its side', async () => {
  for (const level of levels) {
    await playThrough(level, 375, 667);
    await playThrough(level, 667, 375);
  }
});

test('nobody drawn touches anybody or anything solid in the example', () => {
  const { report, reports } = walk(levels[0]);
  assert.deepEqual(reports, []);
  assert.ok(good(report), said(report));
});
