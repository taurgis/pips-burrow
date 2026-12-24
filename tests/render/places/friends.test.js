/**
 * The friends who look on at the party: others on other levels, whole on the
 * screen or not there, in front of nothing, on the ground all their day, and
 * within what the place may cost.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { PerspectiveCamera, Vector3 } from 'three';
import { clearings } from '../../../src/render/places/anchors.js';
import { FOOTPRINT, friendsAt, keepOut, onScreen, partyFriends } from '../../../src/render/places/feast-guests.js';
import { feast } from '../../../src/render/places/feast.js';
import { lookOf } from '../../../src/render/places/dress.js';
import { moundOf } from '../../../src/render/places/hill.js';
import { placeFor } from '../../../src/render/places/index.js';
import { createFit } from '../../../src/render/scene/fit.js';
import { ALL, BACK, PRESETS, SHAPES, cost, layoutFor, meshes } from './sample.js';

const PARTY = ALL.filter((level) => level.id > 170);

/** The screens of the check, with the room their buttons take. */
const SCREENS = {
  phone: [375, 667, { top: 76, right: 0, bottom: 96, left: 0 }],
  small: [320, 568, { top: 76, right: 0, bottom: 96, left: 0 }],
  tablet: [768, 1024, { top: 90, right: 0, bottom: 110, left: 0 }],
  wide: [1024, 768, { top: 26, right: 188, bottom: 4, left: 188 }],
  flat: [667, 375, { top: 8, right: 130, bottom: 4, left: 130 }],
};

function cameraFor(layout, [width, height, insets]) {
  const camera = new PerspectiveCamera(22, width / height, 1, 200);
  const canvas = /** @type {any} */ ({ getBoundingClientRect: () => ({ left: 0, top: 0, width, height }) });
  const fit = createFit(/** @type {any} */ ({ camera, canvas, width, height }));
  fit.setInsets(insets);
  fit.frame(layout);
  camera.updateMatrixWorld(true);
  return camera;
}

/** The friends of a level, all made. */
function made(level, preset = 'high') {
  const layout = layoutFor(level);
  const shape = moundOf(layout, lookOf(layout.hill.level, feast));
  const party = partyFriends({ layout, preset }, shape);
  for (let i = 0; i < 60; i += 1) party.update(1 / 30);
  return { layout, shape, party };
}

/** Where every corner of a friend is now, in the world. */
function corners(friend) {
  friend.stand.updateMatrixWorld(true);
  const body = friend.figure.object.getObjectByName('guest');
  const count = body.geometry.attributes.position.count;
  return Array.from({ length: count }, (_, i) => body.getVertexPosition(i, new Vector3()).applyMatrix4(body.matrixWorld));
}

test('two or three friends, another choice from level to level, and all of them come', () => {
  const come = new Set();
  for (const preset of PRESETS) {
    for (let id = 171; id <= 200; id += 1) {
      const who = friendsAt(id, preset);
      assert.ok(who.length >= 2 && who.length <= 3);
      assert.equal(new Set(who).size, who.length, `level ${id}: nobody twice`);
      assert.notDeepEqual(who, friendsAt(id + 1, preset), `level ${id}: the next is another choice`);
      for (const name of who) come.add(name);
    }
  }
  assert.deepEqual([...come].sort(), Object.keys(FOOTPRINT).sort());
});

for (const name of Object.keys(FOOTPRINT)) {
  test(`${name}: looks on without its home, on the grass and within its room all day`, () => {
    // a level on which this one comes first
    const id = Array.from({ length: 13 }, (_, i) => 171 + i).find((n) => friendsAt(n, 'saver')[0] === name);
    const { party } = made({ ...PARTY[0], id }, 'saver');
    const friend = party.friends[0];
    assert.equal(friend.name, name);
    assert.equal(friend.figure.object.getObjectByName('guest ink'), undefined, 'no line on Battery saver');
    friend.stand.visible = true;
    const [x0, x1, y0, y1, z0, z1] = FOOTPRINT[name];
    for (let t = 0; t < 60; t += 0.4) {
      friend.figure.pose('live', t, false);
      for (const v of corners(friend)) {
        const inside = v.x >= x0 && v.x <= x1 && v.y >= y0 && v.y <= y1 && v.z >= z0 && v.z <= z1;
        assert.ok(inside, `at ${t.toFixed(1)} s: ${v.toArray().map((n) => n.toFixed(2)).join(' ')}`);
      }
    }
    party.dispose();
  });
}

test('a friend is whole on the screen or not there, and in front of nothing', () => {
  const found = Object.fromEntries(Object.keys(SCREENS).map((screen) => [screen, 0]));
  for (const level of PARTY) {
    const { layout, shape, party } = made(level);
    for (const [screen, size] of Object.entries(SCREENS)) {
      const camera = cameraFor(layout, size);
      // twice: they are only moved when the camera rests
      party.look(camera);
      party.look(camera);
      const taken = keepOut(camera, layout, shape);
      for (const friend of party.friends.filter((one) => one.stand.visible)) {
        found[screen] += 1;
        const [x0, x1, y0, y1, z0, z1] = FOOTPRINT[friend.name];
        const { position: at, scale: { x: s } } = friend.stand;
        const box = [[at.x + x0 * s, at.x + x1 * s], [at.y + y0 * s, at.y + y1 * s], [at.z + z0 * s, at.z + z1 * s]];
        const rect = onScreen(camera, box[0], box[1], box[2]);
        const where = `level ${level.id} ${screen} ${friend.name}`;
        assert.ok(rect[0] > -1 && rect[1] < 1 && rect[2] > -1 && rect[3] < 1, `${where} is cut`);
        for (const other of taken) {
          assert.ok(!(rect[0] < other[1] && other[0] < rect[1] && rect[2] < other[3] && other[2] < rect[3]), `${where} is over something`);
        }
        taken.push(rect);
        const walk = layout.springs[1][0] + 0.5;
        const rooms = [...clearings(layout), { x: [-walk, walk], y: [layout.lawn + 0.04, layout.lawn + 9], z: [0.47, 2.7] }];
        for (const room of rooms) {
          const meets = [room.x, room.y, room.z].every(([low, high], i) => box[i][0] < high && low < box[i][1]);
          assert.ok(!meets, `${where} stands where somebody goes`);
        }
      }
    }
    party.dispose();
  }
  // Not on every screen of every level, but they are not left out altogether.
  for (const [screen, count] of Object.entries(found)) {
    assert.ok(count >= PARTY.length / 2, `${screen}: ${count} friends over ${PARTY.length} levels`);
  }
});

test('with its friends the party stays within what a place may cost, and everything can be freed', () => {
  const most = { high: [14, 40_000], balanced: [10, 20_000], saver: [7, 8_000] };
  for (const preset of PRESETS) {
    for (const level of [...SHAPES.filter((_, i) => i % 4 === 0), ...PARTY]) {
      const front = placeFor('feast').front(layoutFor(level), preset);
      for (let i = 0; i < 60; i += 1) front.update(1 / 30);
      const back = meshes(front.object).filter((mesh) => BACK.has(mesh.name.replace(' ink', '')));
      const { calls, triangles } = cost(back, preset);
      assert.ok(back.some((mesh) => mesh.name === 'guest'), 'they are there to be counted');
      assert.ok(calls <= most[preset][0], `${preset} level ${level.id}: ${calls} calls`);
      assert.ok(triangles <= most[preset][1], `${preset} level ${level.id}: ${triangles} triangles`);
      let freed = 0;
      const guests = back.filter((mesh) => mesh.name.startsWith('guest'));
      for (const mesh of guests) mesh.geometry.addEventListener('dispose', () => { freed += 1; });
      front.dispose();
      assert.equal(freed, guests.length, `level ${level.id}: the friends are freed`);
    }
  }
});
