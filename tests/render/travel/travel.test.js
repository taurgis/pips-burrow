/** The stand-in ways: they start where everybody stands and end where the rules say. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSession } from '../../../src/core/session.js';
import { LEVELS } from '../../../src/levels/index.js';
import { layoutOf } from '../../../src/shared/layout.js';
import { leanOf, planBack, planPush, restOf } from '../../../src/render/travel/index.js';

const places = (poses) => [...poses].map(([id, { x, y, z }]) => [id, x, y, z].map((v) => Math.round(v * 1000) / 1000 + 0))
  .sort((a, b) => a[0] - b[0]);

test('every push of the plans ends where the state says, and a step back where it began', () => {
  for (const level of LEVELS) {
    const session = createSession(level);
    const layout = layoutOf(session.hill);
    for (const push of level.plan) {
      const turn = session.play(push);
      const plan = planPush(layout, turn, { crew: session.crew });
      assert.deepEqual(places(plan.sample(0).poses), places(restOf(layout, turn.before)), `level ${level.id} start`);
      assert.deepEqual(places(plan.sample(plan.end).poses), places(restOf(layout, turn.state)), `level ${level.id} end`);
      const back = planBack(layout, turn, { crew: session.crew });
      assert.ok(back.end < plan.end, 'a step back is brisker');
      assert.deepEqual(places(back.sample(back.end).poses), places(restOf(layout, turn.before)));
    }
  }
});

test('a push of the plans takes about 4.2 seconds: the way over the grass is brisk, and so little else', () => {
  const ends = [];
  for (const level of LEVELS) {
    const session = createSession(level);
    const layout = layoutOf(session.hill);
    for (const push of level.plan) ends.push(planPush(layout, session.play(push), { crew: session.crew }).end);
  }
  const mean = ends.reduce((sum, end) => sum + end, 0) / ends.length;
  assert.ok(mean > 4 && mean < 4.3, `mean ${mean.toFixed(2)} s`);
  // Never so quick that the row cannot be followed, never as long as before.
  assert.ok(Math.min(...ends) > 3.8 && Math.max(...ends) < 4.6, `${Math.min(...ends).toFixed(2)} to ${Math.max(...ends).toFixed(2)} s`);
});

test('under a finger the one who would come out peeks round the corner', () => {
  const session = createSession(LEVELS[1]);
  const layout = layoutOf(session.hill);
  const push = { way: 0, side: /** @type {0|1} */ (0) };
  const { popped } = session.peek(push);
  const poses = leanOf(layout, push, 1, { crew: session.crew, state: session.state });
  assert.equal(poses.get(popped).how, 'peek');
  assert.equal([...poses.values()].filter((pose) => pose.how === 'peek').length, 1);
});
