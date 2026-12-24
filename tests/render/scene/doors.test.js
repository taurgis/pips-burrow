/**
 * The little doors of an own hill: one before every place, gone again after, and nobody reaches
 * through one, whoever stands behind it.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Matrix4, Vector3 } from 'three';
import { LETTERS } from '../../../src/core/own-hill.js';
import { start } from '../../../src/core/rules.js';
import { createDoors } from '../../../src/render/scene/doors.js';
import { restOf } from '../../../src/render/travel/index.js';
import { crewOf, FAMILIES, readLevel } from '../../../src/shared/hill.js';
import { layoutOf } from '../../../src/shared/layout.js';
import { worldBalls } from '../../../tools/clip/measure.mjs';

/** A hill with one kind of animal in every place of its upper tunnel. */
function hillOf(letter) {
  const row = '*#p'.includes(letter) ? `rr${letter}r` : letter.repeat(4);
  const level = { id: 1, place: 'meadow', rows: [row, 'mmmm'], out: 'r', plan: [] };
  const hill = readLevel(level);
  return { hill, layout: layoutOf(hill), crew: crewOf(level) };
}

/** The doors as they hang now: where each is and how large. */
function hung(doors) {
  const [solid] = doors.object.children;
  return Array.from({ length: solid.count }, (_, i) => {
    const matrix = new Matrix4();
    solid.getMatrixAt(i, matrix);
    return { at: new Vector3().setFromMatrixPosition(matrix), size: new Vector3().setFromMatrixScale(matrix).x };
  });
}

const run = (doors, seconds) => {
  for (let t = 0; t < seconds; t += 1 / 60) doors.update(1 / 60);
};

test('the doors close over every place, rumble and are gone after opening', () => {
  const { layout } = hillOf('r');
  const doors = createDoors('balanced');
  doors.hang(layout);
  assert.equal(doors.object.visible, false);
  for (const calm of [false, true]) {
    doors.close(calm);
    run(doors, 0.6);
    assert.equal(doors.object.visible, true);
    assert.equal(hung(doors).length, layout.spots.length);
    for (const door of hung(doors)) assert.ok(Math.abs(door.size - 1) < 0.01, `${door.size}`);
    doors.shake(true);
    run(doors, 0.3);
    assert.equal(doors.moving, true);
    doors.open(calm);
    run(doors, 0.6);
    assert.equal(doors.object.visible, false, 'gone');
    assert.equal(doors.moving, false);
  }
  doors.dispose();
});

test('nobody reaches through a door', () => {
  for (const letter of [...FAMILIES.map((family) => LETTERS[family]), '*', '#', 'p']) {
    const { hill, layout, crew } = hillOf(letter);
    const doors = createDoors('high');
    doors.hang(layout);
    doors.close(true);
    const [solid] = doors.object.children;
    solid.geometry.computeBoundingBox();
    const back = solid.geometry.boundingBox.min.z;
    const poses = restOf(layout, start(hill));
    layout.spots.forEach((spot, i) => {
      const balls = worldBalls(crew[i].animal, poses.get(i));
      let front = -Infinity;
      for (let n = 0; n < balls.length; n += 4) front = Math.max(front, balls[n + 2] + balls[n + 3]);
      const door = hung(doors)[i].at.z + back;
      assert.ok(front < door, `${letter} reaches ${(front - spot[2]).toFixed(3)}, the door is at ${(door - spot[2]).toFixed(3)}`);
    });
    doors.dispose();
  }
});
