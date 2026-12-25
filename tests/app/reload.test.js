/** The game keeps a level as it goes, so that a page that is dropped loses nothing. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { setUp, THREE } from './game-harness.js';

test('a level is kept at every push and step back, and a new page finds it', async () => {
  let stored = null;
  const halfway = { get: () => stored, set: (next) => { stored = next; } };
  const t = setUp({ solved: [1, 2], halfway });
  t.game.start(3);
  t.tap(THREE.plan[0]);
  assert.equal(stored.moves.length, 1, 'kept before the picture has ended');
  await t.rest();
  t.tap(THREE.plan[1]);
  await t.rest();
  t.game.undo();
  assert.equal(stored.moves.length, 1);

  const later = setUp({ solved: [1, 2], halfway });
  later.game.start(3);
  assert.deepEqual(later.of('ui.start').at(-1).slice(1), [true, true], 'as a level that goes on');
  assert.equal(later.state().canUndo, true);
  for (const push of THREE.plan.slice(1)) {
    later.tap(push);
    await later.rest();
  }
  assert.equal(stored, null, 'solved: nothing is left to keep');
});
