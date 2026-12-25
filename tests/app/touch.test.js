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
