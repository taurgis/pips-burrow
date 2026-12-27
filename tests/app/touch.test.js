/**
 * Which way in a finger means when it moves: a swipe is a push of where it came
 * down, a finger that rested first may slide to another half.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createTouch, REST_MS, ROLL } from '../../src/app/touch.js';

/** A board of two rows of 80 px with two halves of 100 px, and nothing from 160 px down. */
const at = (x, y) => (x < 0 || x >= 200 || y < 0 || y >= 160 ? null : { way: y < 80 ? 0 : 1, side: x < 100 ? 0 : 1 });

function setUp() {
  let clock = 0;
  const pushed = [];
  const leaned = [];
  const touch = createTouch({
    board: /** @type {any} */ ({ at, lean: (push) => leaned.push(push) }),
    session: () => /** @type {any} */ ({ peek: () => ({ ok: true }) }),
    pushOf: (way, side) => ({ way, side }),
    push: (way) => pushed.push(way),
    refused() {}, looked() {}, held() {}, choose() {}, pip() {}, creak() {},
    now: () => clock,
  });
  return { touch, pushed, leaned, wait: (ms) => { clock += ms; } };
}

test('a swipe pushes the way it came down on, down into the row below or past the middle', () => {
  for (const [x, y] of [[80, 120], [160, 40], [160, 120]]) {
    const { touch, pushed, leaned, wait } = setUp();
    touch.down(20, 40);
    wait(80);
    touch.move(x, y);
    wait(80);
    touch.up(x, y);
    assert.deepEqual(pushed, [{ way: 0, side: 0 }], `swiped to ${x},${y}`);
    assert.deepEqual(leaned.filter(Boolean), [{ way: 0, side: 0 }], 'and nothing else leaned');
  }
});

test('a finger that rolls a little over an edge still means where it came down', () => {
  const { touch, pushed, wait } = setUp();
  touch.down(50, 75);
  wait(REST_MS * 2);
  touch.up(50, 75 + ROLL - 1);
  assert.deepEqual(pushed, [{ way: 0, side: 0 }]);
});

test('a finger that rested may slide to another way, and lets go of that one', () => {
  const { touch, pushed, leaned, wait } = setUp();
  touch.down(20, 40);
  wait(REST_MS);
  touch.move(20, 120);
  assert.deepEqual(leaned.at(-1), { way: 1, side: 0 });
  wait(50);
  touch.up(20, 120);
  assert.deepEqual(pushed, [{ way: 1, side: 0 }]);
});

test('sliding away from the hill pushes nothing, rested or swiped', () => {
  for (const rest of [0, REST_MS]) {
    const { touch, pushed, wait } = setUp();
    touch.down(20, 40);
    wait(rest);
    touch.move(20, 300);
    touch.up(20, 300);
    assert.deepEqual(pushed, []);
  }
});

/** The same hill with two who stand below it, from 200 px down, left and right. */
function withTwo(queue = false) {
  const carried = [];
  const chosen = [];
  const pushed = [];
  const touch = createTouch({
    board: /** @type {any} */ ({
      at: (x, y) => (y >= 200 ? { who: x < 100 ? 0 : 1 } : at(x, y)),
      lean() {},
      carry: (who) => carried.push(who),
    }),
    session: () => /** @type {any} */ ({ peek: () => ({ ok: true }), level: { queue } }),
    pushOf: (way, side) => ({ way, side }),
    push: (way) => pushed.push(way),
    refused() {}, looked() {}, held() {}, pip() {}, creak() {},
    choose: (who) => chosen.push(who),
    now: () => 0,
  });
  return { touch, carried, chosen, pushed };
}

test('who is dragged goes along as a face, is chosen, and goes in where the finger lets go', () => {
  const { touch, carried, chosen, pushed } = withTwo();
  touch.down(150, 220);
  touch.move(150, 225);
  assert.deepEqual(carried.filter((who) => who !== null), [], 'a little roll is still a tap');
  touch.move(150, 120);
  touch.move(150, 40);
  assert.deepEqual(carried.filter((who) => who !== null), [1, 1]);
  assert.deepEqual(chosen, [1], 'chosen once');
  touch.up(150, 40);
  assert.equal(carried.at(-1), null);
  assert.deepEqual(pushed, [{ way: 0, side: 1 }]);
});

test('letting go of the dragged one outside a tunnel does nothing', () => {
  const { touch, carried, pushed, chosen } = withTwo();
  touch.down(50, 220);
  touch.move(50, 180);
  touch.up(50, 180);
  assert.equal(carried.at(-1), null);
  assert.deepEqual(pushed, []);
  assert.deepEqual(chosen, [0]);
});

test('in a queue only the front one can be dragged', () => {
  const { touch, carried, chosen } = withTwo(true);
  touch.down(150, 220);
  touch.move(150, 40);
  assert.deepEqual(carried.filter((who) => who !== null), []);
  assert.deepEqual(chosen, []);
});
