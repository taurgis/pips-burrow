/** Where the arrows take the ring (input/HoldInput.js); the finger itself is tried in the browser tests. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { nextStop } from '../../src/input/HoldInput.js';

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
