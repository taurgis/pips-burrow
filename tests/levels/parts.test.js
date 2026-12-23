/** @file Every part that there is, live or not: it passes the check, and its plan plays in the game. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createSession } from '../../src/core/session.js';
import { LEVELS } from '../../src/levels/index.js';
import { check, failed, report } from '../../tools/levels/check.js';
import { loadParts } from '../../tools/levels/load.js';

const { levels, faults } = await loadParts();

test('every part file holds its ten levels, and they pass the check', () => {
  assert.deepEqual(faults, []);
  assert.deepEqual(failed(check(levels)).flatMap(report), []);
});

test('the plan of every level wins in the session of the game', () => {
  for (const level of [...levels, ...LEVELS]) {
    const session = createSession(level);
    for (const push of level.plan) assert.ok(session.play(push), `level ${level.id}`);
    assert.ok(session.solved, `level ${level.id}`);
  }
});

test('a level that is live is the one of its part', () => {
  const made = new Map(levels.map((level) => [level.id, level]));
  for (const level of LEVELS) if (made.has(level.id)) assert.deepEqual(level, made.get(level.id), `level ${level.id}`);
});
