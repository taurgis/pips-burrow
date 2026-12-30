/** A half-played level comes back after the page was closed (docs/design.md section 5). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createKept, newPlay } from '../../src/app/kept-level.js';

const LEVEL = { id: 6, place: 'meadow', rows: ['mmr', 'rrm'], plan: [{ way: 0, side: 0 }, { way: 1, side: 0 }, { way: 0, side: 1 }], role: 'easy', dots: 2 };
/** Two stand outside. */
const PAIR = { id: 9, place: 'meadow', rows: ['rm', 'mr'], out: 'ps', plan: [], role: 'easy', dots: 1 };

function box() {
  const store = { kept: null, get: () => store.kept, set: (next) => { store.kept = next; } };
  return store;
}

/** As the game does it: the session, then the visit, then the note. */
function push(kept, play, where) {
  const turn = play.session.play(where);
  play.visit.turned(turn);
  kept.note(play);
}

const read = (stored) => JSON.parse(JSON.stringify(stored));

test('a reload finds the level as it was left, and Step back and Again work as before', () => {
  const store = box();
  const before = createKept(store);
  const { play } = before.open(LEVEL, false);
  push(before, play, { way: 1, side: 1 });
  play.session.again();
  play.visit.again();
  before.note(play);
  push(before, play, { way: 0, side: 1 });

  const after = createKept({ ...box(), get: () => read(store.kept) });
  const back = after.open(LEVEL, false);
  assert.equal(back.resumed, true);
  assert.deepEqual(back.play.session.state, play.session.state);
  assert.deepEqual(back.play.session.moves, play.session.moves);
  assert.deepEqual(back.play.visit.seen(), play.visit.seen());
  // The start and the two positions after it.
  assert.equal(back.play.seen.size, 3);
  // All the way back to the start.
  while (back.play.session.canUndo) back.play.session.undo();
  assert.deepEqual(back.play.session.state, newPlay(LEVEL, false).session.state);
});

test('what the child did before the reload still counts, or does not', () => {
  const store = box();
  const before = createKept(store);
  const { play } = before.open(LEVEL, false);
  play.visit.looked({ way: 0, side: 0 });
  play.visit.helped(1);
  push(before, play, LEVEL.plan[0]);

  const { play: back } = createKept(store).open(LEVEL, false);
  for (const where of LEVEL.plan.slice(1)) {
    back.session.play(where);
  }
  assert.deepEqual(back.visit.seen(), { turns: 1, returned: false, step: 1, looks: ['0:0'] });
});

test('with two outside, who went in and who is chosen come back', () => {
  const store = box();
  const before = createKept(store);
  const { play } = before.open(PAIR, false);
  play.who = 1;
  push(before, play, { way: 0, side: 0, who: 1 });
  const { play: back, resumed } = createKept(store).open(PAIR, false);
  assert.equal(resumed, true);
  assert.deepEqual(back.session.state, play.session.state);
  assert.equal(back.who, 1);
});

test('a kept level that no longer fits starts fresh', () => {
  const store = box();
  const before = createKept(store);
  push(before, before.open(LEVEL, false).play, LEVEL.plan[0]);
  const sound = store.kept;
  for (const [why, halfway, level] of [
    ['another level', sound, { ...LEVEL, id: 7 }],
    ['the level has changed', sound, { ...LEVEL, rows: ['rmm', 'mrr'] }],
    ['a way that is not there', { ...sound, moves: [40] }, LEVEL],
    ['a second one outside who is not there', { ...sound, moves: [1] }, LEVEL],
    ['Again at the start', { ...sound, moves: [-1] }, LEVEL],
    ['another position than stored', { ...sound, at: 'mmrrrmp' }, LEVEL],
    ['solved already', { ...sound, moves: [0, 4, 2] }, LEVEL],
  ]) {
    store.kept = halfway;
    const opened = createKept(store).open(level, false);
    assert.equal(opened.resumed, false, why);
    assert.equal(opened.play.session.canUndo, false, why);
  }
});

test('nothing is kept of a level that is solved or back at nothing to take back; another one stays', () => {
  const store = box();
  const kept = createKept(store);
  const { play } = kept.open(LEVEL, false);
  push(kept, play, LEVEL.plan[0]);
  play.session.undo();
  play.visit.back();
  kept.note(play);
  assert.equal(store.kept, null);

  push(kept, play, LEVEL.plan[0]);
  const other = kept.open(PAIR, false).play;
  kept.note(other);
  assert.equal(store.kept.level, LEVEL.id, 'a level that was only looked at takes nothing away');
  for (const where of LEVEL.plan.slice(1)) push(kept, play, where);
  assert.equal(play.session.solved, true);
  assert.equal(store.kept.moves.length, LEVEL.plan.length - 1, 'kept until the solving is stored');
  kept.done(LEVEL.id);
  assert.equal(store.kept, null);
});
