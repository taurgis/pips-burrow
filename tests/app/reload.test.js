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

test('a page that is closed while the last push still moves has lost nothing', async () => {
  let stored = null;
  const halfway = { get: () => stored, set: (next) => { stored = next; } };
  const t = setUp({ solved: [1, 2], halfway });
  t.game.start(3);
  for (const push of THREE.plan.slice(0, -1)) {
    t.tap(push);
    await t.rest();
  }
  t.tap(THREE.plan.at(-1));
  assert.deepEqual(t.of('onSolved'), [], 'the picture still runs: not stored as solved yet');
  assert.equal(stored.moves.length, THREE.plan.length - 1);

  const later = setUp({ solved: [1, 2], halfway: { get: () => stored, set() {} } });
  later.game.start(3);
  assert.deepEqual(later.of('ui.start').at(-1).slice(1), [true, true], 'as a level that goes on');
  later.tap(THREE.plan.at(-1));
  await later.rest();
  assert.deepEqual(later.of('onSolved'), [[3]], 'one push from the end');

  await t.rest();
  assert.deepEqual(t.of('onSolved'), [[3]]);
  assert.equal(stored, null, 'solved and stored: nothing is left to keep');
});

test('a solved level that is left while the last push still moves starts fresh', async () => {
  let stored = null;
  const halfway = { get: () => stored, set: (next) => { stored = next; } };
  const t = setUp({ solved: [1, 2], halfway });
  t.game.start(3);
  for (const push of THREE.plan.slice(0, -1)) {
    t.tap(push);
    await t.rest();
  }
  t.tap(THREE.plan.at(-1));
  t.game.close();
  assert.deepEqual(t.of('onSolved'), [[3]]);
  assert.equal(stored, null);
  t.game.start(3);
  assert.equal(t.state().canUndo, false);
});
