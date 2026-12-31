/** The lamps: a home lights only when everybody in it can stay there (core/lamps.js). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS } from '../../src/levels/index.js';
import { createGoals } from '../../src/core/goals.js';
import { litHomes } from '../../src/core/lamps.js';
import { codeOf } from '../../src/core/push.js';
import { act, pushes, rightHomes, start } from '../../src/core/rules.js';
import { createSession } from '../../src/core/session.js';
import { BADGER, readLevel } from '../../src/shared/hill.js';

/** A position of the hill with these letters, written as `lettersOf` writes a level. */
function at(level, rows, out = 'p') {
  const hill = readLevel({ ...level, rows, out });
  return { hill, state: start(hill) };
}

const lit = ({ hill, state }) => litHomes(hill, state);
const tidy = ({ hill, state }) => rightHomes(hill, state);
const level = (id) => LEVELS.find((one) => one.id === id);

test('a family without a sign stays dark when its sign hangs elsewhere', () => {
  // Level 15: the signs keep two tunnels for the rabbits, so those in the middle cannot stay.
  const first = at(level(15), level(15).rows);
  assert.deepEqual(tidy(first), [1, 2]);
  assert.deepEqual(lit(first), [2]);
  // the moles in the middle can
  assert.deepEqual(lit(at(level(15), ['rr', 'mm', 'rr'])), [0, 1, 2]);
});

test('a family stays dark in a tunnel that is too short or too long for it', () => {
  // Level 35: two places upstairs, and four hedgehogs have to stay together.
  const first = at(level(35), level(35).rows);
  assert.deepEqual(tidy(first), [0]);
  assert.deepEqual(lit(first), []);
});

test('the group of a photo stays dark in a free tunnel, and a free tunnel says nothing until the end', () => {
  // Level 71: the photo hangs under the lower tunnel.
  const one = level(71);
  assert.deepEqual(one.photos, ['', 'rrm']);
  assert.deepEqual(lit(at(one, one.rows)), []);
  assert.deepEqual(lit(at(one, ['rrm', 'mrm'])), []);
  assert.deepEqual(lit(at(one, ['mmr', 'rrm'])), [0, 1]);
  // the photo is right, but Pip is still in the hill
  assert.deepEqual(lit(at(one, ['pmr', 'rrm'], 'm')), [1]);
});

test('the lamp of a home that is half lit under a finger is one that will really light', () => {
  const session = createSession(level(15));
  for (const push of pushes(session.hill, session.state)) {
    const peek = session.peek(push);
    assert.ok(peek.ok);
    const turn = session.play(push);
    assert.deepEqual([turn.closed, turn.opened], [peek.closed, peek.opened]);
    for (const home of turn.closed) assert.ok(session.right.includes(home));
    session.undo();
  }
});

test('every level ends with all its lamps on', () => {
  for (const one of LEVELS) {
    const session = createSession(one);
    for (const push of one.plan) assert.ok(session.play(push), `level ${one.id}`);
    assert.equal(session.right.length, session.hill.homes.length, `level ${one.id}`);
  }
});

/** What every solved hill has in each home, as one text. */
function solved(hill) {
  const found = hill.homes.map(() => new Set());
  const goals = createGoals(hill);
  let n = 0;
  const add = (code) => {
    n += 1;
    hill.homes.forEach(({ spots }, h) => found[h].add(spots.map((spot) => code[spot]).sort().join('')));
  };
  while (!goals.run(1000, add)) if (n > 100000) return null;
  return found;
}

test('a lamp is on just when the home is tidy and some solved hill has these animals there', () => {
  // The badger never leaves the hill, which the list of solved hills does not know: not him here.
  let asked = 0;
  for (const one of LEVELS.filter((l) => !l.rows.join('').includes(BADGER))) {
    const hill = readLevel(one);
    const found = solved(hill);
    if (!found) continue;
    let state = start(hill);
    let seed = one.id;
    for (let i = 0; i < 30; i += 1) {
      const code = codeOf(hill, state);
      const expected = tidy({ hill, state }).filter((h) => (!one.photos || one.photos[h])
        && found[h].has(hill.homes[h].spots.map((spot) => code[spot]).sort().join('')));
      const shown = lit({ hill, state }).filter((h) => !one.photos || one.photos[h]);
      assert.deepEqual(shown, expected, `level ${one.id}, ${code}`);
      asked += expected.length;
      const possible = pushes(hill, state);
      seed = (seed * 16807) % 2147483647;
      state = act(hill, state, possible[seed % possible.length]).state;
    }
  }
  assert.ok(asked > 500, `only ${asked} lit homes were seen`);
});

test('the badger stays where he can still get to', () => {
  // Level 81: he cannot leave the upper tunnel, so the one mole has to join him there.
  const one = level(81);
  assert.deepEqual(one.rows, ['#r', 'mr']);
  const first = at(one, one.rows);
  assert.deepEqual(tidy(first), [0]);
  assert.deepEqual(lit(first), []);
  assert.deepEqual(lit(at(one, ['#m', 'rr'])), [0, 1]);
});
