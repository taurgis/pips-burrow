/** The seam for the board above the hill that shows a goal. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Group, Mesh, MeshBasicMaterial, PlaneGeometry } from 'three';
import { EXAMPLES, LEVELS } from '../../../docs/reference/rules/levels.mjs';
import { createFit } from '../../../src/render/scene/fit.js';
import { PICTURE } from '../../../src/render/scene/goal-board.js';
import { createThings } from '../../../src/render/scene/things.js';
import { readLevel } from '../../../src/shared/hill.js';
import { BOARD, layoutOf } from '../../../src/shared/layout.js';
import { outside } from './inside.js';
import { engine } from './stage.js';

const goals = EXAMPLES.filter((level) => level.mixed || level.photos || level.bed || level.queue);

/** A goal of a later idea, as a plain card. */
function card(disposed) {
  return {
    name: 'card',
    uses: () => true,
    goal: () => {
      const object = new Group();
      object.add(new Mesh(new PlaneGeometry(PICTURE.width, PICTURE.height), new MeshBasicMaterial()));
      return { object, dispose: () => disposed.push('picture') };
    },
  };
}

test('a level with a goal has a board above the roof, a level without one does not', () => {
  assert.equal(goals.length, 4, 'the sleepover, the photo, the bed and the queue');
  for (const level of goals) {
    const layout = layoutOf(readLevel(level));
    const [[, low], [, high]] = /** @type {any} */ (layout.board);
    assert.ok(low > Math.max(...layout.spots.map(([, y]) => y)) + 1.1, `level ${level.id}: above the top tunnel`);
    assert.ok(high > layout.lawn, `level ${level.id}`);
    assert.ok(layout.solids.includes(/** @type {any} */ (layout.board)), 'the gap test knows it');
  }
  for (const level of [...LEVELS, ...EXAMPLES]) {
    if (!goals.includes(level)) assert.equal(layoutOf(readLevel(level)).board, undefined, `level ${level.id}`);
  }
});

test('the camera shows the board whole, on every screen', () => {
  for (const [width, height] of [[320, 568], [375, 667], [667, 375], [1024, 768]]) {
    for (const level of goals) {
      const layout = layoutOf(readLevel(level));
      const fit = createFit(/** @type {any} */ (engine(width, height)));
      fit.setInsets({ top: 60, right: 0, bottom: 80, left: 0 });
      fit.frame(layout);
      const [[x0, y0], [x1, y1]] = /** @type {any} */ (layout.board);
      for (const [x, y] of [[x0, y0], [x1, y1]]) {
        const at = fit.toScreen(x, y, -0.4);
        assert.ok(at.x >= 0 && at.x <= width && at.y >= 59 && at.y <= height - 79, `level ${level.id} at ${width}x${height}: ${at.x.toFixed(0)} ${at.y.toFixed(0)}`);
      }
    }
  }
});

test('with a shaft the board hangs above whoever climbs out on top', () => {
  const level = { ...goals[0], shafts: [1] };
  const layout = layoutOf(readLevel(level));
  const roofTop = layout.mouths[layout.hill.ways.length - 1][0][1];
  assert.ok(/** @type {any} */ (layout.board)[0][1] >= roofTop + BOARD.aboveShaft - 1e-9);
});

test('the board hangs the picture of the goal inside its blocks, and frees it with the level', () => {
  const root = new Group();
  const disposed = [];
  const things = createThings(/** @type {any} */ (engine()), root, /** @type {any} */ ({}), [card(disposed)]);
  for (const level of goals) {
    for (const preset of /** @type {const} */ (['high', 'saver'])) {
      things.dispose();
      const layout = layoutOf(readLevel(level));
      const at = createThings(/** @type {any} */ (engine(375, 667, preset)), root, /** @type {any} */ ({}), [card(disposed)]);
      at.load(level, layout);
      const board = root.getObjectByName('goal board');
      assert.ok(board, `level ${level.id}`);
      assert.deepEqual(outside(board, layout.solids), [], `level ${level.id}`);
      at.dispose();
      assert.equal(root.getObjectByName('goal board'), undefined);
    }
  }
  assert.equal(disposed.length, goals.length * 2);
});
