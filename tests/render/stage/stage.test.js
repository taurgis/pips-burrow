/** The canvas of the start screen: what is made, what passes and what a finger finds (docs/plan.md, H1). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { BoxGeometry, Mesh, MeshBasicMaterial } from 'three';
import { act, start } from '../../../src/core/rules.js';
import { cornersOf, onCanvas, pointAt } from '../../../src/render/stage/camera.js';
import { LEVEL, WATCHER, WATCHER_REACH, SLOTS, sceneBox } from '../../../src/render/stage/layout.js';
import { createStageScene } from '../../../src/render/stage/stageScene.js';
import { FIRST_S, QUIET_S } from '../../../src/render/stage/visitors.js';
import { ballsOf } from '../../../src/render/travel/body.js';
import { planPush } from '../../../src/render/travel/index.js';
import { crewOf, readLevel } from '../../../src/shared/hill.js';
import { layoutOf } from '../../../src/shared/layout.js';
import { good } from '../../../tools/clip/measure.mjs';
import { checkLevel } from '../../../tools/clip/ways.mjs';

const STEP = 1 / 30;
const hill = readLevel(LEVEL);
const layout = layoutOf(hill);
const crew = crewOf(LEVEL);

/** A guest of a unit block, which writes down what it was asked. */
function fakeGuests() {
  const posed = [];
  const guest = (name) => {
    const object = new Mesh(new BoxGeometry(1, 1, 1), new MeshBasicMaterial());
    object.name = name;
    return { object, long: 0.5, sounds: [], pose: (what) => posed.push([name, what]), dispose() {} };
  };
  return { guest, posed };
}

/** Whether a mesh would be drawn now: it and everything it hangs in is visible. */
function drawn(node) {
  for (let at = node; at; at = at.parent) if (!at.visible) return false;
  return true;
}

function meshes(scene) {
  const found = [];
  scene.traverse((node) => { if (node.isMesh) found.push(node); });
  return found;
}

/** Updates until everybody has come in, and says how many it took. */
function settle(view, most = 2000) {
  for (let i = 0; i < most; i++) {
    if (view.settled) return i;
    view.update(STEP);
  }
  throw new Error('never settled');
}

function make(options = {}, size = [375, 667, { x: 16, y: 180, width: 343, height: 260 }]) {
  const view = createStageScene({ random: () => 0.5, ...options });
  view.resize(...size);
  view.showPip('meadow', options.beside ?? []);
  view.resize(...size);
  return view;
}

test('Pip is there first, then the hill and its animals, then the guests, one new mesh an update', () => {
  const { guest } = fakeGuests();
  const view = make({ guest, beside: ['marmot', 'puffin'] });
  const seen = new Set(meshes(view.scene).filter(drawn));
  const order = [];
  let steps = 0;
  while (!view.settled && steps++ < 2000) {
    view.update(STEP);
    const fresh = meshes(view.scene).filter((mesh) => !seen.has(mesh) && drawn(mesh) && !mesh.frustumCulled);
    assert.ok(fresh.length <= 1, `${fresh.length} meshes for the first time in one update`);
    for (const mesh of fresh) {
      seen.add(mesh);
      order.push(mesh);
    }
  }
  assert.equal(view.settled, true);
  assert.ok(order[0].isSkinnedMesh, 'the first mesh is Pip');
  const guests = order.map((mesh, i) => (mesh.name === 'marmot' || mesh.name === 'puffin' ? i : -1)).filter((i) => i >= 0);
  assert.equal(guests.length, 2);
  assert.ok(guests[0] >= order.length - 2, 'the guests come last');
});

test('now and then somebody goes through the hill, one at a time, with a quiet while between', () => {
  const view = make();
  settle(view);
  const { visitors } = view;
  assert.equal(visitors.moving, false);
  let time = 0;
  const starts = [];
  const ends = [];
  let moving = false;
  while (time < 40) {
    view.update(STEP);
    time += STEP;
    if (visitors.moving !== moving) {
      moving = visitors.moving;
      (moving ? starts : ends).push(time);
      if (moving) assert.equal(view.lively, true);
    }
  }
  assert.ok(starts.length >= 2);
  assert.ok(starts[0] >= FIRST_S - STEP && starts[0] < FIRST_S + 1);
  for (let i = 1; i < starts.length; i++) assert.ok(starts[i] - ends[i - 1] >= QUIET_S[0] - STEP);
});

test('what passes is a push of the game: somebody goes in and somebody else comes out', () => {
  const view = make();
  settle(view);
  const before = view.visitors.state;
  for (let t = 0; t < 12 && view.visitors.state === before; t += STEP) view.update(STEP);
  const after = view.visitors.state;
  assert.notDeepEqual(after.out, before.out);
  const possible = [0, 1].map((side) => act(hill, before, { way: 0, side: /** @type {0|1} */ (side) }).state);
  assert.ok(possible.some((state) => String(state.spots) === String(after.spots)));
});

test('in the small hill nobody passes through anybody or into anything: the gap test of the levels', () => {
  const report = checkLevel(LEVEL);
  assert.ok(good(report), `gap ${report.gap.toFixed(3)}, depth ${report.depth.toFixed(3)}: ${report.closest[0]?.who}`);
});

test('whoever passes stays behind the places where Pip and the guests stand', () => {
  // The furthest a watcher reaches back: Pip at his size (his tail in the leap for joy), and the
  // guests in their places.
  const front = Math.min(WATCHER.z - 0.96 * WATCHER.size, ...SLOTS.map((slot) => slot.z - slot.wide / 2));
  let states = [start(hill)];
  for (let depth = 0; depth < 4; depth++) {
    const next = [];
    for (const state of states) {
      for (const side of [0, 1]) {
        const turn = act(hill, state, { way: 0, side: /** @type {0|1} */ (side) });
        next.push(turn.state);
        const plan = planPush(layout, turn, { crew });
        for (let t = 0; t <= plan.end; t += 1 / 60) {
          for (const [id, pose] of plan.sample(t).poses) {
            const [sin, cos] = [Math.sin(pose.turn), Math.cos(pose.turn)];
            for (const [x, , z, r] of ballsOf(crew[id].animal, pose.how, pose.k, pose)) {
              const reach = pose.z - x * sin + z * cos + r;
              assert.ok(reach < front, `${crew[id].animal} reaches ${reach.toFixed(2)} at ${t.toFixed(2)} s`);
            }
          }
        }
      }
    }
    states = next;
  }
});

test('with calm motion everybody is simply there and nobody passes', () => {
  const view = createStageScene({ random: () => 0.5 });
  view.setCalm(true);
  view.resize(375, 667);
  view.showPip('meadow');
  settle(view);
  for (let t = 0; t < 30; t += STEP) view.update(STEP);
  assert.equal(view.visitors.moving, false);
  assert.equal(view.lively, false);
  assert.equal(view.update(STEP), false, 'nothing changes, so nothing is drawn');
});

test('turning calm on in the middle of a push puts everybody where the push would', () => {
  const view = make();
  settle(view);
  for (let t = 0; t < 10 && !view.visitors.moving; t += STEP) view.update(STEP);
  const before = view.visitors.state;
  view.setCalm(true);
  assert.equal(view.visitors.moving, false);
  assert.notEqual(view.visitors.state, before);
});

test('the hill, Pip and the guests fit in the room of every screen', () => {
  const screens = [
    [375, 667, { x: 16, y: 200, width: 343, height: 240 }],
    [320, 568, { x: 8, y: 170, width: 304, height: 180 }],
    [667, 375, { x: 8, y: 70, width: 340, height: 300 }],
    [1024, 768, { x: 16, y: 90, width: 540, height: 660 }],
  ];
  const { guest } = fakeGuests();
  for (const [width, height, room] of screens) {
    const view = createStageScene({ guest });
    view.resize(width, height, room);
    view.showPip('evening', ['marmot', 'puffin', 'vixen']);
    view.resize(width, height, room);
    view.camera.updateMatrixWorld(true);
    for (const corner of cornersOf(sceneBox(layout, 3))) {
      const at = onCanvas(view.camera, { width, height }, corner.x, corner.y, corner.z);
      assert.ok(at.x >= room.x - 2 && at.x <= room.x + room.width + 2, `x ${at.x} in ${width}x${height}`);
      assert.ok(at.y >= room.y - 2 && at.y <= room.y + room.height + 2, `y ${at.y} in ${width}x${height}`);
    }
    view.dispose();
  }
  assert.ok(WATCHER_REACH.high * WATCHER.size < layout.size[1], 'Pip is lower than his hill');
});

test('a tap finds a guest, who then does its own thing; a tap elsewhere is for Pip', () => {
  const { guest, posed } = fakeGuests();
  const room = { x: 16, y: 180, width: 343, height: 260 };
  const view = make({ guest, beside: ['marmot'] }, [375, 667, room]);
  settle(view);
  view.camera.updateMatrixWorld(true);
  const slot = SLOTS[0];
  const at = onCanvas(view.camera, { width: 375, height: 667 }, slot.x, layout.lawn + slot.tall / 2, slot.z);
  assert.equal(view.at(at.x, at.y), 'marmot');
  assert.equal(view.at(20, 20), null);
  // The finger is found again in the world, for what answers on the hill.
  const [x, y] = pointAt(view.camera, { width: 375, height: 667 }, at.x, at.y)(slot.z);
  assert.ok(Math.abs(x - slot.x) < 0.01 && Math.abs(y - (layout.lawn + slot.tall / 2)) < 0.01);
  view.act('marmot');
  posed.length = 0;
  view.update(STEP);
  assert.deepEqual(posed.at(-1), ['marmot', 'act']);
  for (let t = 0; t < 1; t += STEP) view.update(STEP);
  assert.deepEqual(posed.at(-1), ['marmot', 'live']);
  view.act();
  assert.equal(view.lively, true, 'Pip jumps');
});
