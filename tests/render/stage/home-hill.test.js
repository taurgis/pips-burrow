/**
 * Pip's hill as a picture (docs/design.md section 8, docs/architecture.md
 * section 5): who is on it, what it costs, how a guest moves in, and what a tap
 * does. The clipping of the figures is in home-hill-room.test.js.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { FEATS } from '../../../src/core/feats.js';
import { KINDS } from '../../../src/render/guests/index.js';
import { createHomeHill } from '../../../src/render/stage/home-hill.js';
import { GUESTS } from '../../../src/shared/guests.js';

const STEP = 1 / 30;
const ALL = GUESTS.map(({ name }) => name);
/** docs/architecture.md section 5: calls and triangles of one picture. */
const BUDGET = { high: [80, 200_000], balanced: [60, 100_000], saver: [40, 40_000] };

/** A hill with a clock that lets every step of the making take a whole frame. */
function hill({ aspect = 375 / 420, preset = 'balanced', calm = false } = {}) {
  let ms = 0;
  const view = createHomeHill({ now: () => (ms += 20) });
  view.setQuality(preset);
  view.setCalm(calm);
  view.resize(Math.round(420 * aspect), 420);
  return view;
}

/** Updates until everybody is there, and returns how long that took. */
function settle(view, most = 2000) {
  for (let i = 0; i < most; i++) {
    view.update(STEP);
    if (view.settled) return i * STEP;
  }
  throw new Error('the hill never settles');
}

function wait(view, seconds) {
  for (let at = 0; at < seconds; at += STEP) view.update(STEP);
}

/** What one picture costs: every mesh that is visible is a call. */
function cost(view) {
  let calls = 0;
  let triangles = 0;
  const walk = (node) => {
    if (!node.visible) return;
    if (node.isMesh) {
      const count = node.isInstancedMesh ? node.count : 1;
      if (count) {
        calls += 1;
        triangles += ((node.geometry.index ?? node.geometry.attributes.position).count / 3) * count;
      }
    }
    node.children.forEach(walk);
  };
  walk(view.scene);
  return { calls, triangles };
}

const names = (view, kind) => view.placed.filter((item) => item.kind === kind).map((item) => item.name);

/** Where an item is on the canvas, in the middle of its box. */
function screenOf(view, item, width, height) {
  const unit = width / view.view.width;
  const [u0, u1, v0, v1] = item.box;
  const u = item.spot.x + (u0 + u1) / 2;
  const v = item.spot.y * Math.cos(0.45) - item.spot.z * Math.sin(0.45) + (v0 + v1) / 2;
  return [width / 2 + (u - view.middle.u) * unit, height / 2 - (v - view.middle.v) * unit];
}

test('the full hill, every guest and every treasure, is within the budget on all three qualities', () => {
  for (const preset of /** @type {const} */ (['high', 'balanced', 'saver'])) {
    const view = hill({ preset });
    view.show({ guests: ALL, treasures: [...FEATS] });
    settle(view);
    wait(view, 1);
    assert.equal(names(view, 'treasure').length, FEATS.length);
    assert.deepEqual(names(view, 'guest').sort(), ALL.filter((name) => name in KINDS).sort());
    const { calls, triangles } = cost(view);
    // A guest whose package is not done yet costs at most two calls and as much as the largest.
    const missing = ALL.filter((name) => !(name in KINDS)).length;
    const largest = { high: 5600, balanced: 3600, saver: 1300 }[preset];
    const [mostCalls, mostTriangles] = BUDGET[preset];
    console.log(`  ${preset}: ${calls} calls, ${Math.round(triangles)} triangles, ${missing} guests not made`);
    assert.ok(calls + 2 * missing <= mostCalls, `${preset}: ${calls} calls`);
    assert.ok(triangles + largest * missing <= mostTriangles, `${preset}: ${triangles} triangles`);
    view.dispose();
  }
});

test('a hill with three guests holds them and Pip, and nothing that stands for what is missing', () => {
  const view = hill();
  view.show({ guests: ['bumblebee', 'kingfisher', 'cricket'], treasures: [] });
  settle(view);
  assert.deepEqual(view.placed.map((item) => item.key).sort(), ['bumblebee', 'cricket', 'kingfisher', 'pip']);
  // The ground, what grows on it, the shades, Pip, and the three.
  assert.ok(cost(view).calls <= 20);
  view.dispose();
});

test('a guest that is not made, or a name nobody knows, holds nothing up', () => {
  const view = hill();
  const unmade = ALL.find((name) => !(name in KINDS)) ?? 'nobody';
  view.show({ guests: ['bumblebee', unmade, 'nobody'], treasures: ['own', 'nothing'] });
  settle(view);
  assert.deepEqual(view.placed.map((item) => item.key).sort(), ['bumblebee', 'pip', 'treasure:own']);
  view.show({ guests: [unmade], treasures: [], arriving: unmade });
  settle(view);
  assert.deepEqual(view.placed.map((item) => item.key), ['pip']);
  view.dispose();
});

test('a guest moves in, and then the picture comes nearer to it', () => {
  const view = hill();
  const heard = [];
  view.show({ guests: ['marmot'], treasures: [], arriving: 'marmot' }, (name) => heard.push(name));
  view.update(STEP);
  for (let i = 0; i < 200 && !view.placed.every((item) => item.since !== null); i++) view.update(STEP);
  assert.equal(view.settled, false, 'it is on its way');
  assert.equal(view.lively, true);
  const far = view.view.width;
  const took = settle(view);
  assert.ok(took > 2 && took < 9, `moving in takes ${took.toFixed(1)} s`);
  wait(view, 1.5);
  assert.ok(view.view.width < far * 0.95, `the picture came nearer: ${far} to ${view.view.width}`);
  assert.ok(heard.length > 0, 'it is heard');
  view.dispose();
});

test('with calm motion it is there at once, close by', () => {
  const calm = hill({ calm: true });
  calm.show({ guests: ['marmot'], treasures: [], arriving: 'marmot' });
  const took = settle(calm);
  assert.ok(took < 1.5);
  const near = calm.view.width;
  wait(calm, 2);
  assert.equal(calm.view.width, near);
  assert.equal(calm.lively, false);
  calm.dispose();
});

test('a tap makes one guest do its own thing, and then it stops', () => {
  const view = hill();
  const heard = [];
  view.show({ guests: ['cricket', 'marmot'], treasures: ['shortest'] }, (name) => heard.push(name));
  settle(view);
  wait(view, 1);
  assert.equal(view.lively, false);
  view.act('cricket');
  assert.equal(view.lively, true);
  wait(view, 8);
  assert.equal(view.lively, false);
  assert.ok(heard.length > 0);
  view.act('treasure:shortest');
  assert.equal(view.lively, true);
  wait(view, 6);
  assert.equal(view.lively, false);
  view.setCalm(true);
  const before = heard.length;
  view.act('cricket');
  assert.equal(view.lively, false, 'calm: nothing moves');
  assert.equal(heard.length, before + 1, 'and it is still heard');
  view.dispose();
});

test('a tap comes closer to a small guest on a phone, and goes back when it is done', () => {
  const view = hill({ aspect: 343 / 485 });
  view.show({ guests: ALL, treasures: [...FEATS] });
  view.resize(343, 485);
  settle(view);
  wait(view, 1);
  const whole = view.view.width;
  view.act('cricket');
  wait(view, 1);
  assert.ok(view.view.width < whole / 2, `closer: ${whole} to ${view.view.width}`);
  const cricket = view.placed.find((item) => item.key === 'cricket');
  assert.equal(view.at(...screenOf(view, cricket, 343, 485)), 'cricket', 'a finger still finds it');
  wait(view, 10);
  assert.equal(view.view.width, whole);
  assert.equal(view.lively, false);
  view.setCalm(true);
  view.act('cricket');
  assert.equal(view.view.width, whole, 'calm: the picture stays still');
  view.dispose();
});

test('on a large screen a tap leaves the picture as it is', () => {
  const view = hill();
  view.resize(976, 560);
  view.show({ guests: ['cricket', 'marmot'], treasures: [] });
  settle(view);
  wait(view, 1);
  const whole = view.view.width;
  view.act('cricket');
  wait(view, 1);
  assert.equal(view.view.width, whole);
  view.dispose();
});

test('a finger finds who it is on, at every size of the canvas', () => {
  const view = hill();
  view.show({ guests: ['bumblebee', 'kingfisher', 'cricket', 'marmot', 'vixen'], treasures: ['own', 'look'] });
  settle(view);
  wait(view, 1);
  for (const [width, height] of [[375, 420], [320, 300], [1024, 560], [667, 250]]) {
    view.resize(width, height);
    view.update(STEP);
    for (const item of view.placed) {
      assert.equal(view.at(...screenOf(view, item, width, height)), item.key, `${item.key} at ${width}x${height}`);
    }
    assert.equal(view.at(2, 2), null);
  }
  view.dispose();
});
