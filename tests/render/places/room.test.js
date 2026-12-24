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

const NAMES = [...new Set(PARTS)];

/** The first ball of a plan that reaches out of the rooms, or null. */
function outside(layout, crew, plan) {
  const [walk, lane] = walkways(layout);
  for (let i = 0; i <= Math.ceil(plan.end * RATE); i += 1) {
    for (const [id, pose] of plan.sample(Math.min(plan.end, i / RATE)).poses) {
      const balls = worldBalls(crew[id]?.animal ?? 'pip', pose);
      for (let k = 0; k < balls.length; k += 4) {
        const [x, y, z, r] = balls.slice(k, k + 4);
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
  for (const level of [...SHAPES, ...shaped(1), ...shaped(1).map(crewed)]) {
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

/** The first triangle of these meshes in one of the rooms, or null. */
function inside(rooms, list) {
  const boxes = rooms.map((room) => new Box3(new Vector3(room.x[0], room.y[0], room.z[0]), new Vector3(room.x[1], room.y[1], room.z[1])));
  const triangle = new Triangle();
  const moved = new Matrix4();
  const local = new Matrix4();
  for (const mesh of list) {
    // Everybody bounces on the mushrooms, and an ink line is its shape once more.
    if (mesh.userData.ink || mesh.name === 'mushrooms') continue;
    const at = mesh.geometry.attributes.position;
    const index = mesh.geometry.index;
    const count = index ? index.count : at.count;
    for (let copy = 0; copy < (mesh.isInstancedMesh ? mesh.count : 1); copy += 1) {
      moved.copy(mesh.matrixWorld);
      if (mesh.isInstancedMesh) {
        mesh.getMatrixAt(copy, local);
        moved.multiply(local);
      }
      const spots = Array.from({ length: at.count }, (_, i) => new Vector3().fromBufferAttribute(at, i).applyMatrix4(moved));
      for (let t = 0; t < count; t += 3) {
        const [a, b, c] = [0, 1, 2].map((n) => spots[index ? index.getX(t + n) : t + n]);
        triangle.set(a, b, c);
        // A triangle of no size is something that is not there.
        if (triangle.getArea() < 1e-8) continue;
        if (boxes.some((box) => box.intersectsTriangle(triangle))) {
          return `${mesh.name} at ${a.toArray().map((n) => n.toFixed(2))}`;
        }
      }
    }
  }
  return null;
}

for (const preset of /** @type {const} */ (['high', 'saver'])) {
  test(`nothing of a place stands where somebody comes (${preset})`, () => {
    for (const name of NAMES) {
      const place = placeFor(name);
      const scenery = place.build(preset);
      SHAPES.forEach((level, n) => {
        for (const id of [level.id, level.id + 1 + (n % 7), level.id + 13]) {
          const layout = layoutFor({ ...level, id: ((id - 1) % 200) + 1 });
          const front = place.front(layout, preset);
          assert.equal(inside(walkways(layout), meshes(scenery, front.object)), null, `${name} level ${id} (${level.rows.join(' ')})`);
          front.dispose();
        }
      });
      freeScenery(scenery);
    }
  });
}

test('nothing that moves at a place ever comes where somebody does', () => {
  for (const name of NAMES) {
    for (const level of SHAPES.filter((_, i) => i % 7 === 0)) {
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
