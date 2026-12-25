/** A card that comes by itself does not take the tap of a finger that is still tapping. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSettle, LATEST_MS, QUIET_MS } from '../../../src/ui/play/settle.js';

/** A finger, a card and a clock: `tap` at a moment says whether a tap on the card counts. */
function setUp() {
  let now = 0;
  let down = () => {};
  let click = () => {};
  const settle = createSettle({ addEventListener: (_, listener) => { down = listener; } }, () => now);
  const card = /** @type {any} */ ({ addEventListener: (_, listener) => { click = listener; } });
  const tap = (at, detail = 1) => {
    now = at;
    if (detail) down({ timeStamp: at });
    let counts = true;
    click({ detail, preventDefault() {}, stopImmediatePropagation() { counts = false; } });
    return counts;
  };
  return { tap, come: (at) => { now = at; settle.come(card); }, before: (at) => { now = at; down({ timeStamp: at }); } };
}

test('a child who keeps on tapping does not skip the card', () => {
  const { tap, come, before } = setUp();
  before(0);
  come(100);
  for (let at = 230; at < 100 + LATEST_MS; at += 230) assert.equal(tap(at), false, `a tap at ${at} ms`);
});

test('after a moment without taps, and after a while anyway, a tap counts; a key at once', () => {
  const quiet = setUp();
  quiet.before(1000);
  quiet.come(1100);
  assert.equal(quiet.tap(1100, 0), true, 'a key');
  assert.equal(quiet.tap(1000 + QUIET_MS), true);
  assert.equal(quiet.tap(1000 + QUIET_MS + 50), true, 'and stays counting');

  const long = setUp();
  long.before(0);
  long.come(0);
  for (let at = 200; at < LATEST_MS; at += 200) long.tap(at);
  assert.equal(long.tap(LATEST_MS), true);
});

test('a slow device hears late of a tap from before the card: it does not count', () => {
  let now = 5000;
  let down = () => {};
  let click = () => {};
  const settle = createSettle({ addEventListener: (_, listener) => { down = listener; } }, () => now);
  settle.come(/** @type {any} */ ({ addEventListener: (_, listener) => { click = listener; } }));
  const tap = (at, landed) => {
    now = at;
    down({ timeStamp: landed });
    let counts = true;
    click({ detail: 1, preventDefault() {}, stopImmediatePropagation() { counts = false; } });
    return counts;
  };
  assert.equal(tap(5200, 4900), false);
  assert.equal(tap(6000, 5990), true);
});
