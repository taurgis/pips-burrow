/**
 * Nothing of a place stands in front of a tunnel, a ledge, a mushroom or the
 * grass between them: seen through the camera of the board, on a phone and on a
 * tablet, no triangle lies over a point of those and nearer than it.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { PerspectiveCamera, Vector3, Matrix4 } from 'three';
import { clearings } from '../../../src/render/places/anchors.js';
import { freeScenery, placeFor } from '../../../src/render/places/index.js';
import { createFit } from '../../../src/render/scene/fit.js';
import { SPRING } from '../../../src/shared/layout.js';
import { SHAPES, layoutFor, meshes } from './sample.js';

const SCREENS = [[375, 667], [1024, 768]];
const CELLS = 48;

function cameraFor(layout, width, height) {
  const camera = new PerspectiveCamera(22, width / height, 1, 200);
  const canvas = { getBoundingClientRect: () => ({ left: 0, top: 0, width, height }) };
  createFit(/** @type {any} */ ({ camera, canvas, width, height })).frame(layout);
  camera.updateMatrixWorld(true);
  return camera;
}

/** A point as the camera sees it: where on the screen, and how far. */
function seen(camera, point) {
  const depth = -point.clone().applyMatrix4(camera.matrixWorldInverse).z;
  const at = point.project(camera);
  return [at.x, at.y, depth];
}

/** The points that have to stay visible, with what may lie over them. */
function points(layout) {
  const list = [];
  const rooms = clearings(layout);
  const grass = rooms.pop();
  const add = (what, x, y, z, skip = []) => list.push({ what, at: new Vector3(x, y, z), skip });
  const fill = (from, to, step, each) => {
    for (let v = from; v <= to; v += step) each(v);
  };
  rooms.forEach((room, row) => fill(room.x[0] + 0.03, room.x[1] - 0.03, 0.09, (x) => (
    fill(room.y[0] + 0.05, room.y[1] - 0.08, 0.09, (y) => add(`tunnel ${row}`, x, y, 0)))));
  layout.floors.forEach(([low, high], i) => fill(low[0] + 0.1, high[0] - 0.1, 0.12, (x) => add(`ledge ${i}`, x, high[1] - 0.05, high[2] + 0.005)));
  fill(grass.x[0], grass.x[1], 0.12, (x) => fill(grass.y[0] + 0.03, grass.y[1], 0.12, (y) => (
    add('grass', x, y, 1.2, ['mushrooms', 'lawn']))));
  // Who walks round somebody comes forward to here (render/travel/), and is not to be hidden either.
  fill(grass.x[0], grass.x[1], 0.12, (x) => fill(grass.y[0] + 0.1, grass.y[1], 0.12, (y) => (
    add('way round', x, y, 2.2, ['mushrooms', 'lawn']))));
  layout.springs.forEach(([x, y, z], side) => fill(-0.3, 0.3, 0.1, (dx) => fill(0.1, SPRING.top - 0.03, 0.08, (dy) => (
    add(`mushroom ${side}`, x + dx, y + dy, z + SPRING.halfZ, ['mushrooms'])))));
  return list;
}

/** The first thing found lying over one of the points, or null. */
function covered(camera, list, meshList) {
  const marks = list.map((point) => ({ ...point, on: seen(camera, point.at.clone()) }));
  const grid = new Map();
  const cell = (v) => Math.floor((v + 1.5) * CELLS / 3);
  for (const mark of marks) {
    const key = cell(mark.on[0]) * 1000 + cell(mark.on[1]);
    if (!grid.has(key)) grid.set(key, []);
    grid.get(key).push(mark);
  }
  const corner = new Vector3();
  const moved = new Matrix4();
  for (const mesh of meshList) {
    // An ink line is the back of a shape, a hair wider than the shape itself.
    if (mesh.userData.ink) continue;
    const name = mesh.name;
    const at = mesh.geometry.attributes.position;
    const index = mesh.geometry.index;
    const count = index ? index.count : at.count;
    for (let copy = 0; copy < (mesh.isInstancedMesh ? mesh.count : 1); copy += 1) {
      moved.copy(mesh.matrixWorld);
      if (mesh.isInstancedMesh) {
        const local = new Matrix4();
        mesh.getMatrixAt(copy, local);
        moved.multiply(local);
      }
      const spots = Array.from({ length: at.count }, (_, i) => seen(camera, corner.fromBufferAttribute(at, i).applyMatrix4(moved)));
      for (let t = 0; t < count; t += 3) {
        const [a, b, c] = [0, 1, 2].map((n) => spots[index ? index.getX(t + n) : t + n]);
        // What lies behind the camera, such as the near end of the lawn, is not drawn.
        if (Math.min(a[2], b[2], c[2]) < camera.near) continue;
        const area = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
        if (Math.abs(area) < 1e-9) continue;
        for (let i = cell(Math.min(a[0], b[0], c[0])); i <= cell(Math.max(a[0], b[0], c[0])); i += 1) {
          for (let j = cell(Math.min(a[1], b[1], c[1])); j <= cell(Math.max(a[1], b[1], c[1])); j += 1) {
            for (const mark of grid.get(i * 1000 + j) ?? []) {
              if (mark.skip.includes(name)) continue;
              const [x, y, depth] = mark.on;
              const u = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / area;
              const v = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / area;
              if (u < 0 || v < 0 || u + v > 1) continue;
              const there = 1 / ((1 - u - v) / a[2] + u / b[2] + v / c[2]);
              if (there < depth - 0.04) return `${name} over ${mark.what} at ${mark.at.toArray().map((n) => n.toFixed(2))}`;
            }
          }
        }
      }
    }
  }
  return null;
}

for (const preset of /** @type {const} */ (['high', 'saver'])) {
  test(`nothing of the place lies over a tunnel, a ledge, a mushroom or the grass (${preset})`, () => {
    for (const name of ['meadow', 'patch', 'roots', 'stream', 'autumn', 'evening', 'feast']) clearOf(name, preset);
  });
}

function clearOf(name, preset) {
  const place = placeFor(name);
  const scenery = place.build(preset);
  SHAPES.forEach((level, n) => {
    // Levels of the same shape look different: each shape is seen with three of them.
    for (const id of [level.id, level.id + 1 + (n % 7), level.id + 13]) {
      const layout = layoutFor({ ...level, id: ((id - 1) % 200) + 1 });
      const front = place.front(layout, preset);
      front.press(0, 0);
      const list = points(layout);
      for (const [width, height] of SCREENS) {
        assert.equal(covered(cameraFor(layout, width, height), list, meshes(scenery, front.object)), null,
          `${name} level ${id} (${level.rows.join(' ')}) at ${width}x${height}`);
      }
      front.dispose();
    }
  });
  freeScenery(scenery);
}

/** Taps all over the ground and the top, so that whatever answers a finger does. */
function tapAround(front, lawn, top) {
  for (let x = -2.5; x <= 2.5; x += 0.5) {
    front.tap((z) => [x, lawn + (4.2 - z) * 0.15]);
    front.tap(() => [x, lawn + 0.2]);
    front.tap(() => [x, top]);
  }
}

// The leaping trout, the dragonflies, the falling leaves, the heap and the chestnut, the snail, the
// drip, the woodlouse, the fern, the owl, the fireflies, the small birds and the lanterns, all the
// way through.
for (const name of ['patch', 'roots', 'stream', 'autumn', 'evening', 'feast']) {
  test(`nothing that moves at the ${name} ever lies over a tunnel, a ledge, a mushroom or the grass`, () => {
    // Every seventh shape of hill, fifteen seconds with a finger on everything, five pictures a second.
    for (const level of SHAPES.filter((_, i) => i % 7 === 0)) {
      const layout = layoutFor(level);
      const front = placeFor(name).front(layout, 'high');
      const living = meshes(front.object).find((mesh) => mesh.name === 'living');
      const list = points(layout);
      const cameras = SCREENS.map(([width, height]) => cameraFor(layout, width, height));
      for (let i = 0; i < 30 * 15; i += 1) {
        if (i % 90 === 0) tapAround(front, layout.lawn, layout.lawn + layout.size[1] + 0.3);
        front.update(1 / 30);
        if (i % 6) continue;
        for (const camera of cameras) {
          assert.equal(covered(camera, list, [living]), null, `level ${level.id} (${level.rows.join(' ')}) after ${(i / 30).toFixed(1)} s`);
        }
      }
      front.dispose();
    }
  });
}

test('the check sees a thing that is put in the way', () => {
  const layout = layoutFor(SHAPES[0]);
  const front = placeFor('meadow').front(layout, 'high');
  const flower = meshes(front.object).find((mesh) => mesh.name === 'growth');
  flower.position.set(0, 1, 1.5);
  flower.updateMatrixWorld(true);
  assert.notEqual(covered(cameraFor(layout, 375, 667), points(layout), [flower]), null);
  front.dispose();
});
