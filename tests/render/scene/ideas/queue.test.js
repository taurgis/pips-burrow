/** The queue on the board: a rope in front of the line, and its goal above the hill. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Box3, Group } from 'three';
import { pushes, pushed, start, act } from '../../../../src/core/rules.js';
import { createFit } from '../../../../src/render/scene/fit.js';
import { queue, ROPE_Z } from '../../../../src/render/scene/ideas/queue.js';
import { createThings } from '../../../../src/render/scene/things.js';
import { PICTURE } from '../../../../src/render/scene/goal-board.js';
import { planPush } from '../../../../src/render/travel/index.js';
import { crewOf, readLevel } from '../../../../src/shared/hill.js';
import { layoutOf } from '../../../../src/shared/layout.js';
import { worldBalls } from '../../../../tools/clip/measure.mjs';
import { good, said } from '../drawn.js';
import { outside } from '../inside.js';
import { engine } from '../stage.js';
import { walk } from '../walk.js';
import { levelsOf, playThrough, trianglesOf } from './outside.js';
import { casesOf } from 'pips-engine/testing/part.mjs';

const levels = levelsOf((level) => queue.uses(level));

test('nobody ever comes as far to the front as the rope', () => {
  for (const level of casesOf(import.meta.url, levels, 6)) {
    const hill = readLevel(level);
    const layout = layoutOf(hill);
    const crew = crewOf(level);
    const rope = new Box3().setFromObject(queue.props(level, layout, 'high', /** @type {any} */ ({})).object).min.z;
    assert.ok(rope > ROPE_Z - 0.05, 'the rope hangs where it says');
    let furthest = 0;
    // every push from the start and from every position one push further
    let states = [start(hill)];
    for (let depth = 0; depth < 2; depth += 1) {
      const next = [];
      for (const state of states) {
        for (const push of pushes(hill, state)) {
          const plan = planPush(layout, act(hill, state, push), { crew });
          for (let t = 0; t <= plan.end; t += 0.08) {
            for (const [id, pose] of plan.sample(t).poses) {
              const balls = worldBalls(crew[id].animal, pose);
              for (let i = 0; i < balls.length; i += 4) furthest = Math.max(furthest, balls[i + 2] + balls[i + 3]);
            }
          }
          next.push(pushed(hill, state, push));
        }
      }
      states = next;
    }
    assert.ok(furthest < rope - 0.05, `level ${level.id}: somebody reaches ${furthest.toFixed(3)}, the rope is at ${rope.toFixed(3)}`);
  }
});

test('the rope is drawn where there is room below the line, and nowhere half', () => {
  const layout = layoutOf(readLevel(levels[0]));
  const drawn = (/** @type {number} */ width, /** @type {number} */ height, lower = 0) => {
    const screen = engine(width, height, 'balanced');
    createFit(/** @type {any} */ (screen)).frame(layout);
    if (lower) screen.camera.setViewOffset(width, height, 0, lower, width, height);
    const { object } = queue.props(levels[0], layout, 'balanced', /** @type {any} */ ({}));
    const [rope] = /** @type {any[]} */ (object.children);
    rope.onBeforeRender(null, null, screen.camera);
    return rope.geometry.drawRange.count > 0;
  };
  assert.equal(drawn(375, 667), true, 'upright');
  assert.equal(drawn(320, 568), true, 'a small phone');
  assert.equal(drawn(667, 375), true, 'on its side: the camera keeps the feet of who walks on it, with the rope under them');
  assert.equal(drawn(667, 375, -20), false, 'a picture that ends at their feet');
});

test('the goal hangs above the hill: the picture within its room and the board within its blocks', () => {
  for (const level of casesOf(import.meta.url, levels, 6)) {
    for (const preset of /** @type {const} */ (['high', 'balanced', 'saver'])) {
      const layout = layoutOf(readLevel(level));
      assert.ok(layout.board, `level ${level.id}`);
      const picture = queue.goal(level, preset);
      const room = new Box3().setFromObject(picture.object);
      assert.ok(room.min.x >= -PICTURE.width / 2 && room.max.x <= PICTURE.width / 2, `level ${level.id} ${preset}: ${room.min.x} ${room.max.x}`);
      assert.ok(room.min.y >= -PICTURE.height / 2 - 1e-6 && room.max.y <= PICTURE.height / 2 + 1e-6, `level ${level.id} ${preset}: ${room.min.y} ${room.max.y}`);
      assert.ok(room.min.z >= -1e-6 && room.max.z <= PICTURE.depth + 1e-6, `level ${level.id} ${preset}: ${room.min.z} ${room.max.z}`);
      assert.ok(trianglesOf(picture.object) <= 2000, `${trianglesOf(picture.object)} triangles`);
      picture.dispose();

      const root = new Group();
      const things = createThings(/** @type {any} */ (engine(375, 667, preset)), root, /** @type {any} */ ({}), [queue]);
      things.load(level, layout);
      assert.deepEqual(outside(root.getObjectByName('goal board'), layout.solids), [], `level ${level.id} ${preset}`);
      assert.ok(trianglesOf(root.getObjectByName('queue rope')) <= 2500, `${trianglesOf(root.getObjectByName('queue rope'))} triangles`);
      things.dispose();
      assert.equal(root.getObjectByName('queue rope'), undefined);
    }
  }
});

test('the example and ten drafts play through the board, upright and on its side', async () => {
  for (const level of casesOf(import.meta.url, levels, 6)) {
    await playThrough(level, 375, 667);
    await playThrough(level, 667, 375);
  }
});

test('nobody drawn touches anybody or anything solid in the example', () => {
  const { report, reports } = walk(levels[0]);
  assert.deepEqual(reports, []);
  assert.ok(good(report), said(report));
});
