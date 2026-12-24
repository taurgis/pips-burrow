/** Pip's words for the shaft. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { EXAMPLES } from '../../../docs/reference/rules/levels.mjs';
import { createWords } from '../../../src/ui/play/coach-words.js';
import { shaft, shafts } from '../../../src/ui/play/ideas/shaft.js';
import { readLevel } from '../../../src/shared/hill.js';
import { lines } from './words.js';

const one = EXAMPLES.find((level) => level.id === 31);
const two = EXAMPLES.find((level) => level.id === 101);

test('the words are short, in both languages', () => {
  lines(shaft);
  lines(shafts);
});

test('the first level with one shaft and the first with two have their own lines', () => {
  const words = createWords([shaft, shafts]);
  assert.equal(words.lesson(one, 'say')?.key, 'pip-shaft.say');
  assert.equal(words.lesson(two, 'say')?.key, 'pip-shafts.say');
  assert.equal(words.lesson(two, 'win')?.key, 'pip-shafts.win');
  assert.ok(!shafts.uses(one));
});

test('a child who waits sees a hand at the top of the ladder', () => {
  const line = /** @type {any} */ (shaft.waiting?.(one));
  assert.equal(readLevel(one).ways[line.hand.push.way].kind, 'shaft');
});

test('help that names a shaft says so, help that names a tunnel says nothing of it', () => {
  const ways = readLevel(one).ways;
  const ladder = ways.findIndex((way) => way.kind === 'shaft');
  assert.equal(shaft.help?.({ step: 1, way: ladder }, one)?.key, 'ladder');
  assert.equal(shaft.help?.({ step: 1, way: 0 }, one), null);
});
