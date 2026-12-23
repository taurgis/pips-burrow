/** docs/onboarding.md section 6: what levels 1 to 10 have to be. The whole check of the level plan
 *  is in tests/levels/parts.test.js. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createSession } from '../../../src/core/session.js';
import { LEVELS } from '../../../src/levels/part-01.js';
import { readLevel } from '../../../src/shared/hill.js';
import { wins } from '../../../tools/levels/player.js';

test('level 1: any two pushes from the same side win', () => {
  for (const side of /** @type {const} */ ([0, 1])) {
    const session = createSession(LEVELS[0]);
    session.play({ way: 0, side });
    session.play({ way: 0, side });
    assert.ok(session.solved, `side ${side}`);
  }
});

test('levels 1 to 5, 8 and 10: a player who looks one push ahead always wins', () => {
  for (const id of [1, 2, 3, 4, 5, 8, 10]) {
    const level = LEVELS[id - 1];
    assert.equal(wins(readLevel(level), level.plan.length, { ahead: 1 }), 1, `level ${id}`);
  }
});

test('level 7: one of the four first pushes leads to the shortest way, and the same tunnel from the other side does not', () => {
  const level = LEVELS[6];
  /** Whether the level is still won in as few pushes as the plan has, after this first one. */
  const short = (first) => {
    const session = createSession(level);
    session.play(first);
    for (let more = 1; more < level.plan.length; more += 1) {
      session.look(1e9);
      const push = session.best();
      if (!push) return false;
      session.play(push);
    }
    return session.solved;
  };
  const good = [0, 1].flatMap((way) => [0, 1].map((side) => ({ way, side: /** @type {0|1} */ (side) }))).filter(short);
  assert.deepEqual(good, [level.plan[0]]);
});
