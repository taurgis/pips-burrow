import assert from 'node:assert/strict';
import { test } from 'node:test';
import { crewOf, familyOf, readLevel } from '../../src/shared/hill.js';

const level = (more) => ({ id: 1, place: 'meadow', rows: ['.rm.', 'hRp#'], plan: [], role: 'show', dots: 1, ...more });

test('spots are numbered from the top down and from left to right, earth left out', () => {
  const hill = readLevel(level({}));
  assert.deepEqual(hill.at, [[0, 1], [0, 2], [1, 0], [1, 1], [1, 2], [1, 3]]);
  assert.deepEqual(hill.rows, [[0, 1], [2, 3, 4, 5]]);
  assert.equal(hill.bed, null);
});

test('the crew is those in the hill in the order of the spots, then who is outside', () => {
  const crew = crewOf(level({ out: '*s' }));
  assert.deepEqual(crew.map((figure) => figure.animal), ['rabbit', 'mole', 'hedgehog', 'rabbit', 'pip', 'badger', 'mouse', 'squirrel']);
  assert.deepEqual(crew.filter((figure) => figure.little), [{ animal: 'rabbit', little: true }]);
  assert.equal(crewOf(level({})).at(-1).animal, 'pip');
  assert.equal(familyOf('mole'), 'mole');
  assert.equal(familyOf('mouse'), null);
});

test('tunnels from the top down, then the shafts from the left', () => {
  const { ways } = readLevel(level({ ends: ['>', ''], shafts: [2, 0] }));
  assert.deepEqual(ways.map((way) => [way.kind, way.column, way.spots, way.open]), [
    ['tunnel', undefined, [0, 1], [true, false]],
    ['tunnel', undefined, [2, 3, 4, 5], [true, true]],
    ['shaft', 0, [2], [true, true]],
    ['shaft', 2, [1, 4], [true, true]],
  ]);
});

test('a bend is one way, from the mouth of its upper row and back through the next', () => {
  const rows = ['rm', 'ht', 'od'];
  assert.deepEqual(readLevel(level({ rows, bends: ['right', ''] })).ways.map((way) => [way.kind, way.spots, way.rows]),
    [['bend', [0, 1, 3, 2], [0, 1]], ['tunnel', [4, 5], [2, 2]]]);
  assert.deepEqual(readLevel(level({ rows, bends: ['left', 'right'] })).ways.map((way) => way.spots), [[1, 0, 2, 3, 5, 4]]);
});

test('homes are tunnels with their signs, or with rooms the halves of two; the bed is a spot', () => {
  assert.deepEqual(readLevel(level({ signs: '.m' })).homes, [{ spots: [0, 1], sign: null }, { spots: [2, 3, 4, 5], sign: 'mole' }]);
  const rooms = readLevel(level({ rows: ['rrmm', 'hhtt'], rooms: true }));
  assert.deepEqual(rooms.homes.map((home) => home.spots), [[0, 1, 4, 5], [2, 3, 6, 7]]);
  assert.equal(readLevel(level({ bed: [1, 2] })).bed, 4);
});
