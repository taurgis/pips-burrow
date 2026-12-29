/** The balloons on the poles of the party (`render/places/feast-life.js`). */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { clearings } from '../../../src/render/places/anchors.js';
import { placeFor } from '../../../src/render/places/index.js';
import { SHAPES, layoutFor, meshes } from './sample.js';

function party(level) {
  const layout = layoutFor(level);
  const front = placeFor('feast').front(layout, 'balanced');
  const mesh = meshes(front.object).find((one) => one.name === 'balloons');
  const points = () => Array.from(mesh.geometry.attributes.position.array);
  return { layout, front, mesh, points };
}

test('none on Battery saver', () => {
  const front = placeFor('feast').front(layoutFor(SHAPES[0]), 'saver');
  assert.equal(meshes(front.object).some((one) => one.name === 'balloons'), false);
  front.setExtraClear(true);
  front.update(1, false);
  front.dispose();
});

test('a bunch on each pole, never over a tunnel', () => {
  for (const level of SHAPES) {
    const { layout, front, points } = party(level);
    const tunnels = clearings(layout).slice(0, -1);
    for (let t = 0; t < 12; t += 1) {
      front.update(0.5, false);
      const all = points();
      for (let i = 0; i < all.length; i += 3) {
        const [x, y] = [all[i], all[i + 1]];
        assert.ok(!tunnels.some((room) => x > room.x[0] && x < room.x[1] && y > room.y[0] && y < room.y[1]), `${x} ${y}`);
      }
    }
    front.dispose();
  }
});

test('they sway, hang still in calm motion and "Extra clear" takes them away', () => {
  const { front, mesh, points } = party(SHAPES[0]);
  front.update(0.5, false);
  const before = points().join();
  front.update(0.5, false);
  assert.notEqual(points().join(), before);
  front.update(0.1, true);
  const still = points();
  front.update(5, true);
  assert.deepEqual(points(), still);
  front.setExtraClear(true);
  assert.equal(mesh.visible, false);
  front.setExtraClear(false);
  assert.equal(mesh.visible, true);
  front.dispose();
});
