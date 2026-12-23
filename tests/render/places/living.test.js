/** What moves on a hill: it stays on top, takes turns, rests in calm motion and answers a finger once. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { clearings } from '../../../src/render/places/anchors.js';
import { placeFor } from '../../../src/render/places/index.js';
import { SHAPES, layoutFor, meshes } from './sample.js';

function hill(level) {
  const layout = layoutFor(level);
  const front = placeFor('meadow').front(layout, 'high');
  const living = meshes(front.object).find((mesh) => mesh.name === 'living');
  const points = () => Array.from(living.geometry.attributes.position.array);
  return { layout, front, living, points };
}

/** Whether a corner of what moves lies over a tunnel. */
function inTheWay(layout, points) {
  const tunnels = clearings(layout).slice(0, -1);
  for (let i = 0; i < points.length; i += 3) {
    const [x, y, z] = [points[i], points[i + 1], points[i + 2]];
    if (tunnels.some((room) => x > room.x[0] && x < room.x[1] && y > room.y[0] && y < room.y[1] && z > -0.5)) return true;
  }
  return false;
}

test('a butterfly never flies in front of a tunnel', () => {
  for (const level of SHAPES.filter((_, i) => i % 3 === 0)) {
    const { layout, front, points } = hill(level);
    for (let i = 0; i < 60 * 30; i += 1) {
      front.update(1 / 30);
      if (i % 3 === 0) assert.equal(inTheWay(layout, points()), false, `level ${level.id} after ${(i / 30).toFixed(1)} s`);
    }
    front.dispose();
  }
});

test('something moves now and then, and never everything at once', () => {
  const { front, living, points } = hill(SHAPES[3]);
  let still = 0;
  let moving = 0;
  let before = points();
  for (let i = 0; i < 90 * 30; i += 1) {
    front.update(1 / 30);
    const now = points();
    if (now.some((v, n) => v !== before[n])) moving += 1;
    else still += 1;
    before = now;
  }
  assert.ok(moving > 300, `it moves: ${moving} pictures`);
  assert.ok(still > 300, `and rests: ${still} pictures`);
  assert.equal(living.visible, true);
  front.dispose();
});

test('in calm motion everything rests', () => {
  const { front, points } = hill(SHAPES[3]);
  for (let i = 0; i < 8 * 30; i += 1) front.update(1 / 30);
  front.update(1 / 30, true);
  const rest = points();
  for (let i = 0; i < 60 * 30; i += 1) front.update(1 / 30, true);
  assert.deepEqual(points(), rest);
  front.dispose();
});

test('a finger on the top is answered, and one on a tunnel is not', () => {
  const { layout, front, points } = hill(SHAPES[3]);
  front.update(0.01);
  const [spot] = Object.values(layout.spots);
  assert.equal(front.tap(() => [spot[0], spot[1] + 0.4]), false, 'a tunnel is for the game');
  const top = layout.spots[layout.hill.rows[0][0]][1] + 2;
  const before = points();
  assert.equal(front.tap(() => [0, top]), true);
  for (let i = 0; i < 30; i += 1) front.update(1 / 30);
  assert.notDeepEqual(points(), before);
  front.dispose();
});
