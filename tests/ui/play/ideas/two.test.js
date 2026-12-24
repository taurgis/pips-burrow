/** Pip's words for two outside, with a real session. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { EXAMPLES } from '../../../../docs/reference/rules/levels.mjs';
import { two } from '../../../../src/ui/play/ideas/two.js';
import { visit } from '../coach-harness.js';
import { lines } from './words.js';

const level = /** @type {any} */ (EXAMPLES.find((one) => one.id === 91));

test('every line is short and never says that a push was not good', () => lines(two));

test('he asks who goes in at the start, and the hand shows the other one to a child that waits', () => {
  const at = visit(level);
  assert.equal(at.words(), 'Which of us goes in?');
  at.wait(9);
  assert.equal(at.words(), 'Tap whoever should go in.');
  assert.deepEqual(at.hand(), { who: 1 });
});

test('his card says that both are out', () => {
  const at = visit(level);
  assert.equal(at.solve().line?.key, 'pip-two.win');
});

test('when only the squirrel is still in the way he says so', () => {
  // the squirrel in the upper tunnel, the rabbit that belongs there outside
  const near = { ...level, rows: ['rrs', 'mmm'], out: 'pr' };
  const turned = (/** @type {number[]} */ spots) => two.turned?.(/** @type {any} */ ({ state: { spots } }), near, []);
  assert.deepEqual(turned([0, 1, 2, 3, 4, 5]), { key: 'squirrelInside' });
  // somebody else is wrong too: nothing
  assert.equal(turned([0, 3, 2, 1, 4, 5]), null);
  // nobody of his is inside: nothing
  assert.equal(turned([0, 1, 7, 3, 4, 5]), null);
});

test('with a first step of help he points at the one in the ring', () => {
  assert.deepEqual(two.help?.({ step: 1, way: 0, who: 1 }, level), { key: 'help' });
  assert.equal(two.help?.({ step: 2, push: { way: 0, side: 0 } }, level), null);
});

test('a child that chooses the other one is not told to go with the ring', () => {
  const at = visit(level);
  at.coach.askPip();
  assert.equal(at.words(), 'The one with the ring, this way!');
  at.coach.chosen();
  assert.equal(at.coach.line, null);
});
