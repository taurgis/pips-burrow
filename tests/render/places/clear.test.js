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
import { casesOf } from 'pips-engine/testing/part.mjs';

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

/** The corners of a mesh in the world, one list for each copy of it. */
function inWorld(mesh) {
  const at = mesh.geometry.attributes.position;
  return Array.from({ length: mesh.isInstancedMesh ? mesh.count : 1 }, (_, copy) => {
    const moved = mesh.matrixWorld.clone();
    if (mesh.isInstancedMesh) {
      const local = new Matrix4();
      mesh.getMatrixAt(copy, local);
      moved.multiply(local);
    }
    const corner = new Vector3();
    const list = new Float64Array(at.count * 3);
    for (let i = 0; i < at.count; i += 1) corner.fromBufferAttribute(at, i).applyMatrix4(moved).toArray(list, i * 3);
    return list;
  });
}

/** What never moves is put into the world once, however many screens look at it. */
const kept = new WeakMap();
function keptInWorld(mesh) {
  if (!kept.has(mesh)) kept.set(mesh, inWorld(mesh));
  return kept.get(mesh);
}

/** The corners as the camera sees them: where on the screen, and how far. */
function onScreen(camera, list) {
  const view = camera.matrixWorldInverse.elements;
  const m = new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).elements;
  const out = new Float64Array(list.length);
  for (let i = 0; i < list.length; i += 3) {
    const x = list[i];
    const y = list[i + 1];
    const z = list[i + 2];
    const w = m[3] * x + m[7] * y + m[11] * z + m[15];
    out[i] = (m[0] * x + m[4] * y + m[8] * z + m[12]) / w;
    out[i + 1] = (m[1] * x + m[5] * y + m[9] * z + m[13]) / w;
    out[i + 2] = -(view[2] * x + view[6] * y + view[10] * z + view[14]);
  }
  return out;
}

const cell = (v) => Math.floor((v + 1.5) * CELLS / 3);

/** The points as one camera sees them, sorted into cells of the screen. */
function marksOf(camera, list) {
  const marks = list.map((point) => ({ ...point, on: seen(camera, point.at.clone()) }));
  const is = marks.map((mark) => cell(mark.on[0]));
  const js = marks.map((mark) => cell(mark.on[1]));
  const [left, right] = [Math.min(...is), Math.max(...is)];
  const [low, high] = [Math.min(...js), Math.max(...js)];
  const grid = Array.from({ length: (right - left + 1) * (high - low + 1) }, () => []);
  marks.forEach((mark, n) => grid[(is[n] - left) * (high - low + 1) + js[n] - low].push(mark));
  // Nothing that is wholly farther than the farthest point can lie over any of them.
  const farthest = Math.max(...marks.map((mark) => mark.on[2]));
  return { camera, grid, left, right, low, high, farthest };
}

/** The first thing found lying over one of the points, or null. `corners` puts a mesh into the world. */
function covered({ camera, grid, left, right, low, high, farthest }, meshList, corners = inWorld) {
  for (const mesh of meshList) {
    // An ink line is the back of a shape, a hair wider than the shape itself.
    if (mesh.userData.ink) continue;
    const name = mesh.name;
    const index = mesh.geometry.index;
    const count = index ? index.count : mesh.geometry.attributes.position.count;
    const corner = index ? (n) => index.array[n] * 3 : (n) => n * 3;
    for (const copy of corners(mesh)) {
      const on = onScreen(camera, copy);
      for (let t = 0; t < count; t += 3) {
        const a = corner(t);
        const b = corner(t + 1);
        const c = corner(t + 2);
        const da = on[a + 2];
        const db = on[b + 2];
        const dc = on[c + 2];
        // What lies behind the camera, such as the near end of the lawn, is not drawn.
        const nearest = Math.min(da, db, dc);
        if (nearest < camera.near || nearest >= farthest - 0.04) continue;
        const ax = on[a];
        const ay = on[a + 1];
        const bx = on[b] - ax;
        const by = on[b + 1] - ay;
        const cx = on[c] - ax;
        const cy = on[c + 1] - ay;
        const area = bx * cy - cx * by;
        if (Math.abs(area) < 1e-9) continue;
        const i1 = Math.min(right, cell(Math.max(ax, ax + bx, ax + cx)));
        const j0 = Math.max(low, cell(Math.min(ay, ay + by, ay + cy)));
        const j1 = Math.min(high, cell(Math.max(ay, ay + by, ay + cy)));
        for (let i = Math.max(left, cell(Math.min(ax, ax + bx, ax + cx))); i <= i1; i += 1) {
          for (let j = j0; j <= j1; j += 1) {
            for (const mark of grid[(i - left) * (high - low + 1) + j - low]) {
              if (mark.skip.includes(name)) continue;
              const [x, y, depth] = mark.on;
              const u = ((x - ax) * cy - cx * (y - ay)) / area;
              const v = (bx * (y - ay) - (x - ax) * by) / area;
              if (u < 0 || v < 0 || u + v > 1) continue;
              const there = 1 / ((1 - u - v) / da + u / db + v / dc);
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
  const behind = meshes(scenery);
  casesOf(import.meta.url, SHAPES).forEach((level, n) => {
    /** The same camera on the same points sees the same of what stands behind: that is asked once. */
    const asked = [];
    // Levels of the same shape look different: each shape is seen with three of them.
    for (const id of [level.id, level.id + 1 + (n % 7), level.id + 13]) {
      const layout = layoutFor({ ...level, id: ((id - 1) % 200) + 1 });
      const front = place.front(layout, preset);
      front.press(0, 0);
      const list = points(layout);
      for (const [width, height] of SCREENS) {
        const camera = cameraFor(layout, width, height);
        const what = `${name} level ${id} (${level.rows.join(' ')}) at ${width}x${height}`;
        const marks = marksOf(camera, list);
        const view = [...camera.projectionMatrix.elements, ...camera.matrixWorldInverse.elements,
          ...list.flatMap((point) => [point.what, point.at.x, point.at.y, point.at.z])];
        if (!asked.some((one) => one.length === view.length && one.every((value, i) => value === view[i]))) {
          assert.equal(covered(marks, behind, keptInWorld), null, what);
          asked.push(view);
        }
        assert.equal(covered(marks, meshes(front.object)), null, what);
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
    for (const level of casesOf(import.meta.url, SHAPES.filter((_, i) => i % 7 === 0), 5)) {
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
          assert.equal(covered(marksOf(camera, list), [living]), null, `level ${level.id} (${level.rows.join(' ')}) after ${(i / 30).toFixed(1)} s`);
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
  assert.notEqual(covered(marksOf(cameraFor(layout, 375, 667), points(layout)), [flower]), null);
  front.dispose();
});
