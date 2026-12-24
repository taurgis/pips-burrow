import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readLevel } from '../../src/shared/hill.js';
import { PILLOW, layoutOf } from '../../src/shared/layout.js';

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

test('a sleepover has a pillow on the back wall of every place but those a ladder passes', () => {
  const plain = layoutOf(readLevel(level({})));
  const mixed = layoutOf(readLevel(level({ mixed: true })));
  const pillows = mixed.solids.filter(([from, to]) => Math.abs(to[2] - from[2] - PILLOW.deep) < 1e-9 && Math.abs(to[0] - from[0] - 2 * PILLOW.half) < 1e-9);
  assert.equal(pillows.length, mixed.spots.length);
  assert.ok(pillows.every(([from]) => from[2] === -0.62), 'on the wall');
  assert.equal(plain.solids.length + mixed.spots.length, mixed.solids.length - (mixed.board ? 3 : 0));
  const ladder = layoutOf(readLevel(level({ mixed: true, shafts: [1] })));
  const under = layoutOf(readLevel(level({ shafts: [1] })));
  assert.equal(ladder.solids.length - 3, under.solids.length + ladder.spots.length - 2, 'both places in the column of the ladder go without');
});

test('a photo has a frame on the front of the floor under its tunnel, and no other', () => {
  const layout = layoutOf(readLevel(level({ photos: ['', 'hmpr'] })));
  const spots = layout.hill.rows[1].map((spot) => layout.spots[spot]);
  const frames = layout.solids.filter(([from]) => from[2] === layout.floors[0][1][2]);
  assert.equal(frames.length, 1);
  const [[x0, y0], [x1, y1]] = frames[0];
  assert.ok(x0 < spots[0][0] && x1 > spots.at(-1)[0]);
  assert.ok(y1 < spots[0][1] && y0 >= spots[0][1] - 0.38 - 1e-9, 'within the floor, under the paws');
});
