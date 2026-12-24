/** Short and long: the board needs nothing of its own, and has to cope with every shape. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { EXAMPLES } from '../../../docs/reference/rules/levels.mjs';
import { readLevel } from '../../../src/shared/hill.js';
import { layoutOf } from '../../../src/shared/layout.js';
import { uneven } from '../../../src/ui/play/ideas/uneven.js';
import { lines } from '../../ui/play/words.js';
import { boardPlays, draftsWith } from './drafts.js';

const example = EXAMPLES.find((one) => one.id === 21);

test('a shorter tunnel is drawn shorter', () => {
  const { floors } = layoutOf(readLevel(example));
  assert.ok(new Set(floors.map(([[x0], [x1]]) => (x1 - x0).toFixed(2))).size > 1);
});

test('the words are short, in both languages, and only for tunnels that differ', () => {
  lines(uneven);
  assert.ok(uneven.uses(example));
  assert.ok(!uneven.uses(EXAMPLES.find((one) => one.id === 11)));
});

test('the board plays the example and ten drafts with tunnels of different lengths', () => {
  for (const level of [example, ...draftsWith(uneven.uses)]) boardPlays(level);
});
