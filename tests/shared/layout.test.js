import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readLevel } from '../../src/shared/hill.js';
import { layoutOf } from '../../src/shared/layout.js';

const level = (more) => ({ id: 1, place: 'meadow', rows: ['.rm.', 'hmpr'], plan: [], role: 'show', dots: 1, ...more });

test('every tunnel has a floor that is walked on at the height of its places', () => {
  const layout = layoutOf(readLevel(level({})));
  assert.equal(layout.floors.length, 2);
  layout.hill.rows.forEach((row, r) => {
    const [from, to] = layout.floors[r];
    assert.equal(to[1], layout.spots[row[0]][1]);
    for (const spot of row) assert.ok(layout.spots[spot][0] > from[0] && layout.spots[spot][0] < to[0]);
    for (const [x] of layout.mouths[r]) assert.ok(x > from[0] && x < to[0], 'the ledge holds who stands at a mouth');
  });
});

test('a shaft leaves a hole in every floor that it goes through, and in the roof', () => {
  const layout = layoutOf(readLevel(level({ shafts: [1] })));
  const x = layout.spots[layout.hill.rows[0][0]][0];
  assert.equal(layout.floors.length, 4);
  for (const [from, to] of layout.floors) assert.ok(to[0] < x - 0.4 || from[0] > x + 0.4);
  assert.ok(layout.floors.every((block) => layout.solids.includes(block)));
});
