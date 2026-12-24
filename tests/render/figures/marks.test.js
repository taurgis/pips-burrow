/**
 * @file The signs on the hill: within their share of the budget, showing
 * exactly what they are given, the finger on the spot, and quiet in calm motion.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { createMarks } from '../../../src/render/figures/index.js';
import { QUALITY } from '../../../src/render/engine/quality.js';

/** @typedef {import('../../../src/contracts.js').Marks} Marks */

const PRESETS = /** @type {const} */ (['high', 'balanced', 'saver']);
const arrowsOf = (many, kind) => Array.from({ length: many }, (_, i) => ({
  at: /** @type {[number, number, number]} */ ([i, 1, 0]),
  way: /** @type {const} */ (i % 2 ? 'left' : 'right'),
  kind,
}));
/** Everything at once: both ends of five tunnels and of two shafts, help, the ring and the hand. */
const FULL = /** @type {Marks} */ ({
  arrows: arrowsOf(14, 'help'), ring: [0, 0, 0], hand: { at: [2, 1, 0.4] },
});

/** The meshes that are drawn; a hidden parent hides its children. */
function drawn(object, ink = true, into = []) {
  for (const child of object.children) {
    if (!child.visible || (child.userData.ink && !ink)) continue;
    if (child.isMesh) into.push(child);
    drawn(child, ink, into);
  }
  return into;
}

test('the signs leave room in their share for puffs and confetti', () => {
  // docs/architecture.md: arrows, ring, hand, puffs and confetti together 8 calls, 6,000 triangles.
  for (const preset of PRESETS) {
    const marks = createMarks({ preset });
    marks.set(FULL);
    const meshes = drawn(marks.object, QUALITY[preset].actorInk);
    const triangles = meshes.reduce((sum, mesh) => {
      const { index, attributes } = mesh.geometry;
      return sum + ((index ? index.count : attributes.position.count) / 3) * (mesh.count ?? 1);
    }, 0);
    assert.ok(meshes.length <= 5, `${preset}: ${meshes.length} calls`);
    assert.ok(triangles <= 5000, `${preset}: ${triangles} triangles`);
    marks.dispose();
  }
});

test('a finger with help on lights three arrows, each with its halo', () => {
  const marks = createMarks();
  marks.set({ arrows: [...arrowsOf(1, 'on'), ...arrowsOf(1, 'help'), ...arrowsOf(1, 'out'), ...arrowsOf(1, 'soft')] });
  assert.deepEqual(drawn(marks.object).map((mesh) => [mesh.name, mesh.count]), [['mark arrows', 4], ['mark halos', 3]]);
  marks.dispose();
});

test('they show exactly what they are given', () => {
  const marks = createMarks();
  assert.deepEqual(drawn(marks.object), []);
  marks.set({ arrows: arrowsOf(3, 'soft'), ring: null, hand: null });
  assert.deepEqual(drawn(marks.object).map((mesh) => [mesh.name, mesh.count]), [['mark arrows', 3]]);
  marks.set({ arrows: [...arrowsOf(2, 'soft'), ...arrowsOf(1, 'on')], ring: [1, 0, 0] });
  assert.deepEqual(drawn(marks.object).map((mesh) => mesh.name), ['mark arrows', 'mark halos', 'mark ring']);
  marks.set({});
  assert.deepEqual(drawn(marks.object), []);
});

/** How near the hand comes to a spot. */
function reach(marks, spot) {
  const hand = marks.object.children.find((child) => child.name === 'mark hand');
  marks.object.updateMatrixWorld(true);
  const at = new Vector3();
  const goal = new Vector3(...spot);
  let near = Infinity;
  const places = hand.geometry.attributes.position;
  for (let i = 0; i < places.count; i += 1) near = Math.min(near, at.fromBufferAttribute(places, i).applyMatrix4(hand.matrixWorld).distanceTo(goal));
  return near;
}

test('the finger of the hand comes to the spot when it taps, and stays when it rests', () => {
  const marks = createMarks({ preset: 'high' });
  marks.set({ hand: { at: [2, 1, 0.4] } });
  let near = Infinity;
  let far = 0;
  for (let i = 0; i < 90; i += 1) {
    marks.update(1 / 60);
    const now = reach(marks, [2, 1, 0.4]);
    near = Math.min(near, now);
    far = Math.max(far, now);
  }
  assert.ok(near < 0.05, `it stops ${near.toFixed(3)} short`);
  assert.ok(far > 0.12, 'it does not move');
  marks.set({ hand: { at: [2, 1, 0.4], rest: true } });
  for (let i = 0; i < 90; i += 1) {
    marks.update(1 / 60);
    assert.ok(reach(marks, [2, 1, 0.4]) < 0.08);
  }
  marks.dispose();
});

test('in calm motion no sign moves', () => {
  const marks = createMarks();
  marks.set(FULL);
  const picture = () => {
    marks.object.updateMatrixWorld(true);
    return drawn(marks.object).map((mesh) => [...mesh.matrixWorld.elements, ...(mesh.instanceMatrix?.array ?? [])]);
  };
  marks.update(0.1, true);
  const first = picture();
  for (let i = 0; i < 20; i += 1) marks.update(0.13, true);
  assert.deepEqual(picture(), first);
  marks.dispose();
});
