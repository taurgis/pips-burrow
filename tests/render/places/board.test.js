/**
 * The board of a goal has to be seen whole: nothing of a place is drawn between
 * it and the camera, on a phone and on a tablet (scene/fit.js, scene/goal-board.js).
 * What moves is cut by its material on the graphics card (places/behind.js); here
 * it is cut the same way, so that what is left of it can be looked at.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Box3, Matrix4, Mesh, PerspectiveCamera, Triangle, Vector3 } from 'three';
import { behindBoard } from '../../../src/render/places/behind.js';
import { dressParts, lookOf } from '../../../src/render/places/dress.js';
import { hillParts } from '../../../src/render/places/hill.js';
import { freeScenery, placeFor } from '../../../src/render/places/index.js';
import { meadow } from '../../../src/render/places/meadow.js';
import { createFit } from '../../../src/render/scene/fit.js';
import { PARTS } from '../../../src/shared/campaign.js';
import { ALL, layoutFor, meshes } from './sample.js';
import { casesOf } from 'pips-engine/testing/part.mjs';

const NAMES = [...new Set(PARTS)];
const GOALS = ALL.filter((level) => level.id <= 200 && layoutFor(level).board);
const SCREENS = [[375, 667], [1024, 768]];

/** Where the camera stands for this hill on this screen. */
function eyeFor(layout, [width, height]) {
  const camera = new PerspectiveCamera(22, width / height, 1, 200);
  createFit(/** @type {any} */ ({ camera, canvas: {}, width, height })).frame(layout);
  return camera.position.clone();
}

/** The part of a flat shape on one side of depth `z` (`way` 1 the near side), as a list of corners. */
function cut(corners, z, way) {
  const kept = [];
  const on = (p) => (p.z - z) * way > 0;
  corners.forEach((a, i) => {
    const b = corners[(i + 1) % corners.length];
    if (on(a)) kept.push(a);
    if (on(a) !== on(b)) kept.push(a.clone().lerp(b, (z - a.z) / (b.z - a.z)));
  });
  return kept;
}

/** What the card draws of a mesh whose material keeps the board free. */
function drawnOf(mesh) {
  const room = mesh.material.userData.behind;
  if (!room) return mesh;
  const [geometry] = behindBoard([mesh.geometry.clone()], room);
  const drawn = new Mesh(geometry, mesh.material);
  drawn.name = mesh.name;
  drawn.matrixWorld.copy(mesh.matrixWorld);
  return drawn;
}

/** The first of these meshes that is seen in front of the board, or null. */
function covering(layout, eyes, list) {
  const [[x0, y0], [x1, y1, front]] = layout.board;
  // A whisker inside the rim.
  const board = new Box3(new Vector3(x0 + 0.02, y0 + 0.02, front - 1), new Vector3(x1 - 0.02, y1 - 0.02, front + 1));
  const triangle = new Triangle();
  const moved = new Matrix4();
  const local = new Matrix4();
  for (const each of list) {
    // An ink line is its shape once more.
    if (each.userData.ink) continue;
    const mesh = drawnOf(each);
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
        const corners = [0, 1, 2].map((n) => spots[index ? index.getX(t + n) : t + n]);
        if (corners.every((c) => c.z <= front + 0.001)) continue;
        for (const eye of eyes) {
          // Between the board and the eye; what is behind the eye is not seen.
          const part = cut(cut(corners, front + 0.001, 1), eye.z - 1, -1);
          // As the eye sees it, laid flat on the face of the board.
          const flat = part.map((p) => p.clone().sub(eye).multiplyScalar((front - eye.z) / (p.z - eye.z)).add(eye));
          for (let n = 1; n + 1 < flat.length; n += 1) {
            triangle.set(flat[0], flat[n], flat[n + 1]);
            if (triangle.getArea() > 1e-6 && board.intersectsTriangle(triangle)) {
              return `${mesh.name} at ${corners[0].toArray().map((v) => v.toFixed(2))}`;
            }
          }
        }
      }
    }
  }
  return null;
}

for (const name of NAMES) {
  test(`nothing of the ${name} is drawn in front of the board of a goal`, () => {
    const place = placeFor(name);
    for (const preset of /** @type {const} */ (['high', 'saver'])) {
      const scenery = place.build(preset);
      const found = [];
      for (const level of casesOf(import.meta.url, GOALS, 8)) {
        const layout = layoutFor(level);
        const eyes = SCREENS.map((screen) => eyeFor(layout, screen));
        const front = place.front(layout, preset);
        const say = (what) => found.push(`level ${level.id} (${level.rows.join(' ')}) ${preset}: ${what}`);
        const what = covering(layout, eyes, meshes(scenery, front.object));
        if (what) say(what);
        else if (preset === 'high' && level.id % 8 === 0) {
          // What moves, for a while, with a finger on the top of the hill now and then.
          const moving = meshes(front.object).filter((mesh) => mesh.name === 'living' || mesh.name === 'shine');
          const top = layout.board[0][1];
          for (let i = 0; i < 30 * 20; i += 1) {
            if (i % 60 === 30) front.tap(() => [((i / 60) % 7) * 0.4 - 1.2, top + ((i / 60) % 3) * 0.4]);
            front.update(1 / 30);
            if (i % 5) continue;
            const seen = covering(layout, eyes, moving);
            if (seen) {
              say(`after ${(i / 30).toFixed(1)} s, ${seen}`);
              break;
            }
          }
        }
        front.dispose();
      }
      freeScenery(scenery);
      assert.deepEqual(found.slice(0, 12), [], `${found.length} hills`);
    }
  });
}

test('a bud that sits on a board has its whole flower over it', () => {
  for (const level of casesOf(import.meta.url, GOALS, 8)) {
    const layout = layoutFor(level);
    const [, [x1, y1]] = layout.board;
    const look = lookOf(layout.hill.level, meadow);
    const hill = hillParts(layout, look, 'high');
    let made = hill.next();
    while (!made.done) made = hill.next();
    for (const [x, y] of dressParts(layout, meadow, look, made.value, 'high').buds) {
      // A flower is 0.155 long, however it is turned (living.js).
      if (Math.abs(x) < x1 + 0.155) assert.ok(y - 0.155 >= y1, `level ${level.id}: a bud at ${x.toFixed(2)}, ${(y - y1).toFixed(2)} above the board`);
    }
  }
});
