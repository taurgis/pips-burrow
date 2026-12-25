/** Where the arrows take the ring (input/HoldInput.js); the finger itself is tried in the browser tests. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHoldInput, nextStop } from '../../src/input/HoldInput.js';

const stops = [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 0, y: 50 }, { x: 100, y: 50 }];

test('an arrow goes to the nearest stop that way, and goes round at the end', () => {
  assert.deepEqual(nextStop(stops, stops[0], [1, 0]), stops[1]);
  assert.deepEqual(nextStop(stops, stops[0], [0, 1]), stops[2]);
  assert.deepEqual(nextStop(stops, stops[1], [1, 0]), stops[0]);
  assert.deepEqual(nextStop(stops, stops[2], [0, -1]), stops[0]);
});

test('a stop a hair to the side, on another height, is not "that way"', () => {
  // As on a small phone: the camera looks a little from above, so a column is not quite straight.
  const phone = [{ x: 54.6, y: 259 }, { x: 320.4, y: 259 }, { x: 55.4, y: 375 }, { x: 319.6, y: 375 }];
  assert.deepEqual(nextStop(phone, phone[0], [1, 0]), phone[1]);
  assert.deepEqual(nextStop(phone, phone[3], [-1, 0]), phone[2]);
  assert.deepEqual(nextStop(phone, phone[0], [0, 1]), phone[2]);
});

test('a finger that moves over the hill starts no gesture of the browser', () => {
  const listeners = new Map();
  const mark = { style: {}, hidden: false, setAttribute() {}, remove() {} };
  const canvas = {
    ownerDocument: {
      body: { appendChild() {} }, createElement: () => mark, addEventListener() {}, removeEventListener() {},
    },
    addEventListener: (name, listener, options) => listeners.set(name, { listener, options }),
    removeEventListener: (name, listener) => { if (listeners.get(name)?.listener === listener) listeners.delete(name); },
  };
  const input = createHoldInput(/** @type {any} */ (canvas), /** @type {any} */ ({}));
  const move = listeners.get('touchmove');
  assert.equal(move.options.passive, false, 'a passive listener may not stop anything');
  let prevented = false;
  move.listener({ cancelable: true, preventDefault: () => { prevented = true; } });
  assert.ok(prevented);
  // A zoomed page keeps its gestures: two fingers on the board have to be able to put it back.
  prevented = false;
  canvas.ownerDocument.defaultView = { visualViewport: { scale: 2 } };
  move.listener({ cancelable: true, preventDefault: () => { prevented = true; } });
  assert.ok(!prevented);
  input.dispose();
  assert.ok(!listeners.has('touchmove'));
});

/** A canvas and its handlers: what lies under a finger is said by `x`, 0 grass, 1 somebody, 2 a way in. */
function held() {
  const listeners = new Map();
  const mark = { style: {}, hidden: true, setAttribute() {}, remove() {} };
  const canvas = {
    ownerDocument: {
      body: { appendChild() {} }, createElement: () => mark, addEventListener() {}, removeEventListener() {},
    },
    addEventListener: (name, listener) => listeners.set(name, listener),
    removeEventListener() {},
  };
  const said = [];
  const note = (what) => (x) => said.push(x === undefined ? what : `${what} ${x}`);
  createHoldInput(/** @type {any} */ (canvas), {
    grip: (x) => /** @type {0|1|2} */ (x), onDown: note('down'), onMove: note('move'), onUp: note('up'), onCancel: note('cancel'),
    stops: () => [], onBack() {},
  });
  const send = (type, id, x = 0) => listeners.get(type)({ pointerId: id, button: 0, clientX: x, clientY: 0 });
  return { said, send };
}

test('a palm on the grass gives way to a finger on a way in', (t) => {
  globalThis.window = /** @type {any} */ ({ cancelAnimationFrame() {}, requestAnimationFrame: () => 1 });
  t.after(() => { delete globalThis.window; });
  const { said, send } = held();
  send('pointerdown', 1, 0);
  // A second finger on nothing changes nothing.
  send('pointerdown', 2, 0);
  send('pointerdown', 3, 2);
  send('pointerup', 1, 0);
  send('pointerup', 3, 2);
  assert.deepEqual(said, ['down 0', 'cancel', 'down 2', 'up 2']);
});

test('a finger that holds a way in keeps it, also one that slid there from the grass', (t) => {
  globalThis.window = /** @type {any} */ ({ cancelAnimationFrame() {}, requestAnimationFrame: () => 1 });
  t.after(() => { delete globalThis.window; });
  const { said, send } = held();
  send('pointerdown', 1, 2);
  send('pointerdown', 2, 2);
  send('pointerup', 1, 2);
  send('pointerdown', 3, 0);
  send('pointermove', 3, 2);
  send('pointerdown', 4, 2);
  send('pointerup', 3, 2);
  assert.deepEqual(said, ['down 2', 'up 2', 'down 0', 'up 2']);
});
