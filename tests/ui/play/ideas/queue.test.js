/** Pip's words for the queue, with a real session. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { EXAMPLES } from '../../../../docs/reference/rules/levels.mjs';
import { queue } from '../../../../src/ui/play/ideas/queue.js';
import { visit } from '../coach-harness.js';
import { lines } from './words.js';

const level = /** @type {any} */ (EXAMPLES.find((one) => one.id === 161));

test('every line is short and never says that a push was not good', () => lines(queue));

test('take turns at the start, and who waits hears who goes in', () => {
  const at = visit(level);
  assert.equal(at.words(), 'Take turns, please!');
  at.wait(9);
  assert.equal(at.words(), 'The front one goes in.');
});

test('after the first push he says where the one who came out goes, and only then', () => {
  const at = visit(level);
  at.push({ way: 0, side: 0 });
  assert.equal(at.words(), 'Whoever comes out joins the back.');
  at.push({ way: 1, side: 0 });
  assert.notEqual(at.words(), 'Whoever comes out joins the back.');
});

test('the second in line is told to wait, and his card says that everybody had a turn', () => {
  const at = visit(level);
  at.coach.refused('queue');
  // the play screen's own line
  assert.equal(at.coach.line?.key, 'play.queue');
  assert.equal(visit(level).solve().line?.key, 'pip-queue.win');
});
