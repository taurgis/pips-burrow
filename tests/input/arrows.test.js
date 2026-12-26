/** The arrows also count while a button of the play screen has the focus (docs/design.md, keyboard). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHoldInput } from '../../src/input/HoldInput.js';

/** A button as a key's target: on the play screen, in a dialog, or elsewhere. */
function button({ play = true, dialog = false, role = null } = {}) {
  const node = {
    blurred: 0,
    blur() { node.blurred += 1; },
    getAttribute: () => role,
    closest: (selector) => {
      if (selector === '.play button') return play ? node : null;
      return dialog ? {} : null;
    },
  };
  return node;
}

test('an arrow takes the focus back from a button of the play screen, and nothing else does', (t) => {
  globalThis.window = /** @type {any} */ ({ cancelAnimationFrame() {}, requestAnimationFrame: () => 1 });
  t.after(() => { delete globalThis.window; });
  const mark = { style: {}, hidden: true, setAttribute() {}, remove() {} };
  let listener;
  const canvas = {
    ownerDocument: {
      body: { appendChild() {} }, createElement: () => mark, removeEventListener() {},
      addEventListener: (name, heard) => { if (name === 'keydown') listener = heard; },
    },
    addEventListener() {},
    removeEventListener() {},
  };
  const input = createHoldInput(/** @type {any} */ (canvas), /** @type {any} */ ({ onDown() {}, onMove() {}, onUp() {}, onCancel() {}, stops: () => [{ x: 10, y: 10 }, { x: 90, y: 10 }], onBack() {}, onWalk() {}, onMoon() {}, grip: () => 0 }));
  /** @returns whether the key was taken */
  const press = (key, target) => {
    let taken = false;
    listener({ key, target, preventDefault: () => { taken = true; } });
    return taken;
  };

  const home = button();
  assert.ok(press('ArrowRight', home), 'the key is taken');
  assert.equal(home.blurred, 1, 'so that Enter plays the board and not this button');
  assert.equal(mark.hidden, false, 'the ring shows');
  for (const other of [button({ dialog: true }), button({ play: false }), button({ role: 'radio' })]) {
    assert.ok(!press('ArrowRight', other), 'a card, a dialog and a setting keep their keys');
    assert.equal(other.blurred, 0);
  }
  const help = button();
  assert.ok(!press('Enter', help), 'Enter and space stay with the button');
  assert.ok(!press(' ', help));
  assert.equal(help.blurred, 0);
  input.dispose();
});
