/**
 * Where somebody comes, nothing of a place stands: every push is walked for
 * every shape of hill, and every place is held to the rooms of `walkways`.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Box3, Triangle, Vector3, Matrix4 } from 'three';
import { walkways } from '../../../src/render/places/anchors.js';
import { freeScenery, placeFor } from '../../../src/render/places/index.js';
import { nearEdge } from '../../../src/render/places/stream.js';
import { BROOK } from '../../../src/render/places/stream-living.js';
import { planBack, planPush } from '../../../src/render/travel/index.js';
import { act, pushes, start } from '../../../src/core/rules.js';
import { PARTS } from '../../../src/shared/campaign.js';
import { crewOf, readLevel } from '../../../src/shared/hill.js';
import { layoutOf } from '../../../src/shared/layout.js';
import { worldBalls, RATE } from '../../../tools/clip/measure.mjs';
import { shaped } from '../../../tools/clip/boards.mjs';
import { SHAPES, layoutFor, meshes } from './sample.js';
import { casesOf } from 'pips-engine/testing/part.mjs';

const NAMES = [...new Set(PARTS)];

/** Whether two poses are the same in everything that a pose says. */
function same(a, b) {
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((key) => (
    Array.isArray(a[key]) ? a[key].every((value, i) => value === b[key]?.[i]) : a[key] === b[key]));
}

/** The first ball of a plan that reaches out of the rooms, or null. */
function outside(layout, crew, plan) {
  const [walk, lane] = walkways(layout);
  /** Who has not moved since the picture before takes up the same room, and that was in order. */
  const before = new Map();
  for (let i = 0; i <= Math.ceil(plan.end * RATE); i += 1) {
    for (const [id, pose] of plan.sample(Math.min(plan.end, i / RATE)).poses) {
      const was = before.get(id);
      before.set(id, pose);
      if (was && same(was, pose)) continue;
      const balls = worldBalls(crew[id]?.animal ?? 'pip', pose);
      for (let k = 0; k < balls.length; k += 4) {
        const x = balls[k];
        const y = balls[k + 1];
        const z = balls[k + 2];
        const r = balls[k + 3];
        const front = z + r;
        // Behind the front of the floors is the hill itself.
        if (front <= walk.z[0]) continue;
        const room = front > walk.z[1] ? lane : walk;
        if (front > lane.z[1] || Math.abs(x) + r > room.x[1] || y + r > room.y[1]) {
          return `${pose.how} at ${x.toFixed(2)}, ${(y - layout.lawn).toFixed(2)} above the grass, ${z.toFixed(2)}, size ${r.toFixed(2)}`;
        }
      }
    }
  }
  return null;
}

/** The same hill with three other families in it, and now and then a little one. */
function crewed(level, n) {
  const families = 'rmhtodb';
  const other = (letter) => {
    const at = 'rmh'.indexOf(letter.toLowerCase());
    if (at < 0) return letter;
    const family = families[(n + at) % families.length];
    return letter !== letter.toLowerCase() || (n + at) % 5 === 0 ? family.toUpperCase() : family;
  };
  const swap = (text) => [...text].map(other).join('');
  return { ...level, rows: level.rows.map(swap), plan: [], ...level.out && { out: swap(level.out) } };
}

test('every push of every shape stays in the rooms', () => {
  // The references, hills with a shaft, bends, two outside and a queue, and the latter with every animal.
  for (const level of casesOf(import.meta.url, [...SHAPES, ...shaped(1), ...shaped(1).map(crewed)], 10)) {
    const hill = readLevel(level);
    const layout = layoutOf(hill);
    const crew = crewOf(level);
    const check = (plan, what) => assert.equal(outside(layout, crew, plan), null, `level ${level.id} (${level.rows.join(' ')}), ${what}`);
    const first = start(hill);
    for (const push of pushes(hill, first)) {
      const turn = act(hill, first, push);
      check(planPush(layout, turn, { crew }), `way ${push.way} from ${push.side}`);
      check(planBack(layout, turn, { crew }), `way ${push.way} from ${push.side}, back`);
    }
    // Then a way on, so that somebody else is outside and others are in the tunnels.
    let state = first;
    for (let i = 0; i < 4; i += 1) {
      const list = pushes(hill, state);
      const turn = act(hill, state, list[(level.id + i * 7) % list.length]);
      check(planPush(layout, turn, { crew }), `push ${i + 2}`);
      state = turn.state;
    }
  }
});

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

/** What never moves is put into the world once, however many hills stand before it. */
const kept = new WeakMap();
function keptInWorld(mesh) {
  if (!kept.has(mesh)) kept.set(mesh, inWorld(mesh));
  return kept.get(mesh);
}

/** The first triangle of these meshes in one of the rooms, or null. `corners` puts a mesh into the world. */
function inside(rooms, list, corners = inWorld) {
  const boxes = rooms.map((room) => new Box3(new Vector3(room.x[0], room.y[0], room.z[0]), new Vector3(room.x[1], room.y[1], room.z[1])));
  const triangle = new Triangle();
  for (const mesh of list) {
    // Everybody bounces on the mushrooms, and an ink line is its shape once more.
    if (mesh.userData.ink || mesh.name === 'mushrooms') continue;
    const index = mesh.geometry.index;
    const count = index ? index.count : mesh.geometry.attributes.position.count;
    const corner = index ? (n) => index.array[n] * 3 : (n) => n * 3;
    for (const spots of corners(mesh)) {
      for (let t = 0; t < count; t += 3) {
        const a = corner(t);
        const b = corner(t + 1);
        const c = corner(t + 2);
        for (const box of boxes) {
          // Most triangles are nowhere near: the box round one tells that at once.
          if (apart(spots, a, b, c, box, 'x', 0) || apart(spots, a, b, c, box, 'y', 1) || apart(spots, a, b, c, box, 'z', 2)) continue;
          triangle.a.fromArray(spots, a);
          triangle.b.fromArray(spots, b);
          triangle.c.fromArray(spots, c);
          // A triangle of no size is something that is not there.
          if (triangle.getArea() >= 1e-8 && box.intersectsTriangle(triangle)) return `${mesh.name} at ${triangle.a.toArray().map((n) => n.toFixed(2))}`;
        }
      }
    }
  }
  return null;
}

/** Whether all three corners are on one side of a box, along one axis. */
function apart(spots, a, b, c, box, axis, n) {
  const p = spots[a + n];
  const q = spots[b + n];
  const r = spots[c + n];
  return (p < box.min[axis] && q < box.min[axis] && r < box.min[axis]) || (p > box.max[axis] && q > box.max[axis] && r > box.max[axis]);
}

for (const preset of /** @type {const} */ (['high', 'saver'])) {
  test(`nothing of a place stands where somebody comes (${preset})`, () => {
    for (const name of NAMES) {
      const place = placeFor(name);
      const scenery = place.build(preset);
      const behind = meshes(scenery);
      /** The same rooms hold the same of what stands behind: that is asked once. */
      const asked = new Set();
      casesOf(import.meta.url, SHAPES).forEach((level, n) => {
        for (const id of [level.id, level.id + 1 + (n % 7), level.id + 13]) {
          const layout = layoutFor({ ...level, id: ((id - 1) % 200) + 1 });
          const front = place.front(layout, preset);
          const rooms = walkways(layout);
          const what = `${name} level ${id} (${level.rows.join(' ')})`;
          if (!asked.has(JSON.stringify(rooms))) assert.equal(inside(rooms, behind, keptInWorld), null, what);
          asked.add(JSON.stringify(rooms));
          assert.equal(inside(rooms, meshes(front.object)), null, what);
          front.dispose();
        }
      });
      freeScenery(scenery);
    }
  });
}

test('nothing that moves at a place ever comes where somebody does', () => {
  for (const name of NAMES) {
    for (const level of casesOf(import.meta.url, SHAPES.filter((_, i) => i % 7 === 0), 5)) {
      const layout = layoutFor(level);
      const front = placeFor(name).front(layout, 'high');
      const living = meshes(front.object).filter((mesh) => mesh.name === 'living');
      const top = layout.lawn + layout.size[1] + 0.3;
      for (let i = 0; i < 30 * 15; i += 1) {
        if (i % 90 === 0) {
          for (let x = -2.5; x <= 2.5; x += 0.5) {
            front.tap((z) => [x, layout.lawn + (4.2 - z) * 0.15]);
            front.tap(() => [x, top]);
          }
        }
        front.update(1 / 30);
        if (i % 6) continue;
        assert.equal(inside(walkways(layout), living), null, `${name} level ${level.id} after ${(i / 30).toFixed(1)} s`);
      }
      front.dispose();
    }
  }
});

test('the brook starts beyond where anybody puts a paw', () => {
  const layout = layoutFor(SHAPES[0]);
  const reach = walkways(layout)[1].z[1];
  for (let x = -9; x <= 9; x += 0.02) assert.ok(nearEdge(x) >= reach, `${nearEdge(x).toFixed(2)} at x ${x.toFixed(2)}`);
  assert.ok(BROOK.far > BROOK.near + 3, 'and it is as wide as it was');
});
