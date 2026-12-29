/**
 * @file The finger on the board and what waits for it (docs/game-feel.md of the
 * engine, GF2 and GF3). Every touch is answered, also one that comes while
 * something still moves. Such a finger or button waits: the picture is not cut, the
 * rest of it goes by quicker, and then what was asked starts. In calm motion
 * nothing waits, and a finger cuts. Where a touch has no answer of its own a ring
 * shows under it, and where it has no sound of its own it is heard as a soft tick.
 */

import { createWaiting } from 'pips-engine/feel/hurry.js';
import { guard } from 'pips-engine/app/guard.js';

/**
 * @param {Object} deps
 * @param {import('../contracts.js').Board} deps.board
 * @param {{ down(x: number, y: number): void, move(x: number, y: number): void, up(x: number, y: number): void,
 *           cancel(byRing?: boolean): void }} deps.touch what a finger does once nothing moves
 * @param {{ ring(x: number, y: number): void, tick(): void }} deps.marks
 * @param {() => boolean} deps.shown a hill is on the screen
 * @param {() => boolean} deps.open a level is open and not yet solved
 * @param {() => boolean} deps.moving the picture of a push or a step back runs
 * @param {() => boolean} deps.fresh what moves is new: it is shown at its own pace
 * @param {() => boolean} deps.two two stand outside, so a tap on one of them is heard
 * @param {() => boolean} deps.skip brings the card of a solved level or ends its party
 * @param {() => void} deps.cut brings the picture to rest at once
 */
export function createAnswer({ board, touch, marks, shown, open, moving, fresh, two, skip, cut }) {
  /** A finger that the game takes. */
  function take(x, y) {
    guard(() => board.hand(null));
    touch.down(x, y);
  }
  const waiting = createWaiting({ down: take, move: (x, y) => touch.move(x, y), up: (x, y) => touch.up(x, y) });

  /** A finger or a button that comes now has to wait. */
  const waits = () => moving() && board.calm !== true;

  function hurry() {
    if (waits() && !fresh()) guard(() => board.hurry());
  }

  /** A finger that is answered at once. @param {boolean} poked something on the hill answered it */
  function felt(x, y, poked) {
    let target = null;
    guard(() => { target = board.at(x, y); });
    // A way in leans, and is heard when the finger lets go; Pip speaks.
    if (target && ('way' in target || 'pip' in target)) return;
    if (!target && !poked) marks.ring(x, y);
    if (!target || !two()) marks.tick();
  }

  return {
    waits,
    hurry,
    /** A finger comes down. @param {number} x @param {number} y */
    down(x, y) {
      let poked = false;
      if (shown()) guard(() => { poked = Boolean(board.poke(x, y)); });
      // A finger during the party brings the card, and does nothing else.
      if (skip() || !shown()) return;
      if (waits()) {
        waiting.down(x, y);
        marks.ring(x, y);
        marks.tick();
        hurry();
        return;
      }
      cut();
      felt(x, y, poked);
      if (open()) take(x, y);
    },
    move(x, y) {
      if (!waiting.move(x, y) && open()) touch.move(x, y);
    },
    up(x, y) {
      if (!waiting.up(x, y) && open()) touch.up(x, y);
    },
    /** The system took the finger away, or the ring of the keys let go (`byRing`). */
    cancel(byRing) {
      waiting.cancel();
      if (open()) touch.cancel(byRing);
    },
    /** A button that has to wait. @param {() => void} act */
    later(act) {
      waiting.later(act);
      hurry();
    },
    /** Does the oldest thing that waits. @returns {boolean} there was one */
    next: () => waiting.next(),
    /** The picture has come to rest: what waited is done, for as long as nothing moves again. */
    drain() {
      let did = true;
      while (did && open() && !moving()) did = waiting.next();
      if (waiting.size) hurry();
    },
    /** The level is solved or left. */
    clear: () => waiting.clear(),
  };
}
