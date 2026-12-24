/** Pip's words for the photo. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { EXAMPLES } from '../../../docs/reference/rules/levels.mjs';
import { act, start } from '../../../src/core/rules.js';
import { createWords } from '../../../src/ui/play/coach-words.js';
import { photos } from '../../../src/ui/play/ideas/photos.js';
import { readLevel } from '../../../src/shared/hill.js';
import { lines } from './words.js';

const level = EXAMPLES.find((one) => one.id === 71);

/** The turns of the plan of the level. */
function turns() {
  const hill = readLevel(level);
  let state = start(hill);
  return level.plan.map((push) => {
    const turn = act(hill, state, push);
    state = turn.state;
    return turn;
  });
}

test('the words are short, in both languages', () => lines(photos));

test('the level that brings the photo says what it asks, at its start and on its card', () => {
  const words = createWords([photos]);
  assert.equal(words.lesson(level, 'say')?.key, 'pip-photos.say');
  assert.equal(words.lesson(level, 'win')?.key, 'pip-photos.win');
  assert.ok(photos.uses(level));
  assert.ok(!photos.uses(EXAMPLES.find((one) => one.id === 46)));
});

test('the push that makes a tunnel look like its photo says so', () => {
  const matched = turns().find((turn) => turn.closed.length);
  assert.ok(matched);
  assert.equal(createWords([photos]).remark(level, matched, () => true)?.key, 'pip-photos.done');
});

test('one more in the right place is said, and nothing when nobody new is', () => {
  const [first, second] = turns();
  assert.equal(photos.turned?.({ ...second, closed: [] }, level, [])?.key, 'right');
  assert.equal(photos.turned?.(first, level, []), null, 'nobody is in place yet');
  assert.equal(photos.turned?.({ ...second, closed: [], before: second.state }, level, []), null, 'only when it is new');
});
