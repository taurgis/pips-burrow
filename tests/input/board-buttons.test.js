/** What the buttons over the board ask of the keyboard's ring (input/HoldInput.js `tap`, `look`). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHoldInput } from '../../src/input/HoldInput.js';

const stops = [{ x: 10, y: 10 }, { x: 90, y: 10 }, { x: 10, y: 60 }];

function setup(t) {
  globalThis.window = /** @type {any} */ ({ cancelAnimationFrame() {}, requestAnimationFrame: () => 1 });
  t.after(() => { delete globalThis.window; });
  const mark = { style: {}, hidden: true, setAttribute() {}, remove() {} };
  const log = [];
  /** For every cancel: it was the ring that let go, not a finger. */
  const byRing = [];
  let keydown;
  let down;
  const canvas = {
    ownerDocument: {
      body: { appendChild() {} }, createElement: () => mark, removeEventListener() {},
      addEventListener: (name, heard) => { if (name === 'keydown') keydown = heard; },
    },
    addEventListener: (name, heard) => { if (name === 'pointerdown') down = heard; },
    removeEventListener() {},
  };
  const at = (name) => (x, y) => log.push(`${name} ${x},${y}`);
  const input = createHoldInput(/** @type {any} */ (canvas), /** @type {any} */ ({
    onDown: at('down'), onUp: at('up'), onMove() {}, onCancel: (ring) => { log.push('cancel'); byRing.push(ring === true); }, onBack: () => log.push('back'),
    stops: () => stops, grip: () => 0,
  }));
  input.setEnabled(true);
  /** A button over the board as a key's target. */
  const over = { blurred: 0, blur() { over.blurred += 1; input.look(null, false); }, matches: (s) => s === '.board-button', closest: () => null };
  const key = (name, target) => keydown({ key: name, target, preventDefault: () => log.push('taken') });
  const finger = () => down({ pointerId: 1, button: 0, clientX: 5, clientY: 5 });
  return { input, mark, log, byRing, over, key, finger };
}

test('a tap without a finger is a finger down and up on the same place', (t) => {
  const { input, log } = setup(t);
  input.tap({ x: 90, y: 10 });
  assert.deepEqual(log, ['down 90,10', 'up 90,10']);
  input.setEnabled(false);
  input.tap({ x: 90, y: 10 });
  assert.equal(log.length, 2);
});

test('a ring that is new there leans, one that comes back does not', (t) => {
  const { input, mark, log } = setup(t);
  input.look({ x: 90, y: 10 }, true);
  assert.deepEqual(log, ['down 90,10']);
  assert.equal(mark.hidden, false);
  input.look(null, false);
  assert.equal(mark.hidden, true);
  assert.deepEqual(log, ['down 90,10', 'cancel']);
  input.look({ x: 90, y: 12 }, false);
  assert.equal(mark.hidden, false);
  assert.equal(mark.style.top, '12px');
  assert.equal(log.length, 2);
});

test('the ring says that it is no finger: moving on, and letting go', (t) => {
  const { input, byRing, over, key, finger } = setup(t);
  input.look(stops[0], true);
  key('ArrowRight', over);
  input.look(stops[2], true);
  finger();
  assert.ok(byRing.length >= 3);
  assert.ok(byRing.every(Boolean));
});

test('a finger on the hill takes the ring away, and the ring does not stop that finger', (t) => {
  const { input, mark, log, finger } = setup(t);
  input.look({ x: 90, y: 10 }, true);
  finger();
  assert.equal(mark.hidden, true);
  assert.deepEqual(log.slice(1), ['cancel', 'down 5,5']);
  // The button loses the focus under the finger, and a press of a key comes in between.
  input.look(null, false);
  input.tap({ x: 10, y: 10 });
  input.look({ x: 10, y: 10 }, true);
  assert.equal(log.length, 3);
});

test('from a button over the board the arrows walk on, Escape steps back, Enter stays with the button', (t) => {
  const { input, mark, log, over, key } = setup(t);
  input.look(stops[0], true);
  key('ArrowRight', over);
  assert.equal(over.blurred, 1);
  assert.equal(mark.style.left, '90px', 'on to the neighbour');
  log.length = 0;
  key('Enter', over);
  key(' ', over);
  assert.deepEqual(log, []);
  key('Escape', over);
  assert.ok(log.includes('back'));
});
