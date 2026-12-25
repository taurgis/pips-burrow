/**
 * Levels 1 to 10 played with the keyboard alone: the arrows walk to a way in,
 * where everybody leans, and Enter pushes. The real input, the real handling of
 * a finger (app/touch.js) and the real board, without a screen.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createTouch } from '../../src/app/touch.js';
import { createSession } from '../../src/core/session.js';
import { createHoldInput, nextStop } from '../../src/input/HoldInput.js';
import { LEVELS } from '../../docs/reference/rules/levels.mjs';
import { run, stage } from '../render/scene/stage.js';

/** As much of a page as the input asks for. */
function page() {
  const listeners = {};
  const body = { appendChild() {} };
  const document = {
    body,
    createElement: () => ({ style: {}, hidden: false, setAttribute() {}, remove() {} }),
    addEventListener: (name, listener) => { listeners[name] = listener; },
    removeEventListener() {},
  };
  const canvas = { ownerDocument: document, addEventListener() {} };
  const press = (key) => listeners.keydown({ key, target: body, defaultPrevented: false, preventDefault() {} });
  return { canvas, press };
}

const ARROWS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];
const STEP = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

/** The arrow keys that lead from one stop to another, by trying them as the input does. */
function keysTo(stops, from, to) {
  const seen = new Set([from]);
  let ahead = [[from, []]];
  while (ahead.length) {
    const next = [];
    for (const [at, keys] of ahead) {
      if (at === to) return keys;
      for (const key of ARROWS) {
        const stop = stops.indexOf(nextStop(stops, stops[at], STEP[key]));
        if (!seen.has(stop)) {
          seen.add(stop);
          next.push([stop, [...keys, key]]);
        }
      }
    }
    ahead = next;
  }
  return null;
}

test('levels 1 to 10 are solved with arrows and Enter alone', () => {
  for (const level of LEVELS) {
    const session = createSession(level);
    const { board, reports } = stage(level, session.state);
    const ways = session.hill.ways.flatMap((way, index) => /** @type {const} */ ([0, 1])
      .filter((side) => way.open[side]).map((side) => ({ way: index, side })));
    /** The way in that everybody leans at. */
    let leaning = null;
    const touch = createTouch({
      board,
      session: () => session,
      pushOf: (way, side) => ({ way, side }),
      push(push) {
        board.play(session.play(push));
        leaning = null;
      },
      refused: () => assert.fail('nothing here cannot be'),
      looked: (push) => { leaning = push; },
      held: (peek) => { if (!peek) leaning = null; },
      choose() {},
      pip() {},
    });
    const { canvas, press } = page();
    const stops = () => ways.map((way) => board.screenOf(way));
    createHoldInput(/** @type {any} */ (canvas), {
      onDown: touch.down, onMove: touch.move, onUp: touch.up, onCancel: touch.cancel, grip: () => 0, onBack() {}, stops,
    });

    /** Where the ring stands: the input starts at the first stop. */
    let at = 0;
    for (const [i, push] of level.plan.entries()) {
      const to = ways.findIndex((way) => way.way === push.way && way.side === push.side);
      // The first arrow shows the ring where it last was; from there it walks.
      press('ArrowLeft');
      const keys = keysTo(stops(), at, to);
      assert.ok(keys, `level ${level.id}: way ${push.way} side ${push.side} cannot be reached`);
      for (const key of keys) press(key);
      at = to;
      assert.deepEqual(leaning && { way: leaning.way, side: leaning.side }, { way: push.way, side: push.side }, `level ${level.id} push ${i + 1}: the ring leans there`);
      press('Enter');
      run(board, 5.2, 0.1);
    }
    assert.equal(session.solved, true, `level ${level.id}`);
    assert.deepEqual(reports, []);
    board.dispose();
  }
});
