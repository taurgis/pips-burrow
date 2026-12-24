/** The first level of a visit must not stutter: what is warmed is really drawn (docs/lessons.md). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { BufferGeometry, BoxGeometry, Group, InstancedMesh, Mesh, MeshBasicMaterial, Scene } from 'three';
import { warmDraw } from '../../../src/render/engine/warm.js';

test('one part is drawn into one pixel, hidden and empty ones too, and then all is as it was', () => {
  const scene = new Scene();
  const look = new MeshBasicMaterial();
  const other = new Mesh(new BoxGeometry(), look);
  const hidden = new Group();
  hidden.visible = false;
  const nobody = new InstancedMesh(new BoxGeometry(), look, 4);
  nobody.count = 0;
  nobody.visible = false;
  const line = new Mesh(new BufferGeometry(), look);
  line.geometry.setDrawRange(0, 0);
  hidden.add(nobody, line);
  scene.add(other, hidden);

  const seen = [];
  const calls = [];
  const renderer = {
    shadowMap: {},
    setScissorTest: (on) => calls.push(on),
    setScissor: (...box) => calls.push(box),
    render() {
      seen.push({ other: other.visible, part: hidden.visible, count: nobody.count, range: line.geometry.drawRange.count });
    },
  };
  warmDraw(renderer, scene, null, nobody);
  warmDraw(renderer, scene, null, line);

  assert.deepEqual(seen[0], { other: false, part: true, count: 1, range: 0 });
  assert.deepEqual(seen[1], { other: false, part: true, count: 0, range: 3 });
  assert.deepEqual(calls.slice(0, 3), [true, [0, 0, 1, 1], false]);
  assert.deepEqual([other.visible, hidden.visible, nobody.visible, nobody.count, line.geometry.drawRange.count],
    [true, false, false, 0, 0]);
  assert.equal(nobody.frustumCulled, true);
});

test('a mesh that holds the warmed part, such as a mill round its wheel, is shown again after', () => {
  const scene = new Scene();
  const look = new MeshBasicMaterial();
  const mill = new Mesh(new BoxGeometry(), look);
  const wheel = new Mesh(new BoxGeometry(), look);
  mill.add(wheel);
  scene.add(mill);
  const renderer = { shadowMap: {}, setScissorTest() {}, setScissor() {}, render() {} };

  warmDraw(renderer, scene, null, wheel);

  assert.deepEqual([mill.visible, wheel.visible], [true, true]);
});
