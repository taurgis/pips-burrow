/**
 * @file What one finger does on the hill (docs/design.md section 5). A finger on
 * half a tunnel makes everybody in it lean and shows who would come out; letting
 * go pushes. A finger that rested there first may slide, and then another half
 * leans; sliding away ends it. A finger that moves off at once is pushing: a
 * child swipes an arrow, so it means what it came down on. A tap on one of two
 * outside chooses who goes in, a tap on Pip asks for help. Whoever outside is
 * dragged takes their face along and is chosen. It never changes the
 * level itself: a push goes to the game. A finger that stays gives one soft
 * creak; a quick tap does not.
 */

import { guard } from 'pips-engine/app/guard.js';

/** @typedef {import('../contracts.js').Target} Target */
/** @typedef {import('../contracts.js').Push} Push */

/** Seconds a finger leans before it counts as held, so that a tap stays quiet. */
const HOLD_S = 0.2;
/** Pixels a finger may roll and still mean what it came down on. */
export const ROLL = 20;
/** A finger that goes further sooner than this after it came down is swiping, not choosing. */
export const REST_MS = 350;

const same = (a, b) => a?.way === b?.way && a?.side === b?.side && a?.who === b?.who;

/** What a finger there would have hold of (contracts.js, `HoldHandlers`): 2 a way in, 1 somebody,
 *  0 nothing. A board that fails has nothing. @param {import('../contracts.js').Board} board */
export function gripAt(board, x, y) {
  let grip = /** @type {0|1|2} */ (0);
  guard(() => {
    const target = board.at(x, y);
    if (target) grip = 'way' in target ? 2 : 1;
  });
  return grip;
}

/**
 * @param {Object} deps
 * @param {import('../contracts.js').Board} deps.board
 * @param {() => import('../contracts.js').Session} deps.session
 * @param {(way: number, side: import('../contracts.js').Side) => Push} deps.pushOf the push of a way in, with who of the two goes
 * @param {(push: Push) => void} deps.push one the rules allow
 * @param {(push: Push, why: import('../contracts.js').Why) => void} deps.refused
 * @param {(push: Push) => void} deps.looked a finger shows what would happen
 * @param {(peek: import('../contracts.js').Peek|null, byRing?: boolean) => void} deps.held
 * @param {(who: 0|1) => void} deps.choose somebody on the grass was tapped
 * @param {() => void} deps.pip Pip was tapped where he cannot be chosen
 * @param {() => void} deps.creak a finger is holding
 * @param {() => number} [deps.now] milliseconds; a test passes its own clock
 */
export function createTouch({ board, session, pushOf, push, refused, looked, held, choose, pip, creak, now = () => performance.now() }) {
  /** The finger that is down: what it came down on, where and when; whether it rested there before it
   *  moved off (null until it moves); the way in that leans under it, and for how long it has leaned
   *  (null once it creaked). @type {{ target: Target|null, x: number, y: number, since: number,
   *  rested: boolean|null, leaning: Push|null, time: number|null, carries: boolean }|null} */
  let finger = null;

  /** What the board answers, or nothing when it fails: a finger never ends a level. */
  function ask(question) {
    let answer = null;
    guard(() => { answer = question(); });
    return answer;
  }

  const wayAt = (target) => (target && 'way' in target ? pushOf(target.way, target.side) : null);

  /** Nothing goes along with the finger any more. */
  function drop() {
    if (!finger?.carries) return;
    finger.carries = false;
    guard(() => board.carry(null));
  }

  /** A finger that drags the one outside takes their face along, and they are the one who goes in.
   *  @param {number} x @param {number} y */
  function carry(x, y) {
    const from = finger.target;
    if (!from || wayAt(from) || (!finger.carries && Math.hypot(x - finger.x, y - finger.y) <= ROLL)) return;
    const who = 'who' in from ? from.who : 0;
    // In a queue only the front one goes in.
    if (who && session().level.queue) return;
    if (!finger.carries && 'who' in from) choose(who);
    finger.carries = true;
    guard(() => board.carry(who, x, y));
  }

  /** Everybody stands up again. */
  function standUp(byRing = false) {
    if (!finger?.leaning) return;
    finger.leaning = null;
    guard(() => board.lean(null));
    held(null, byRing);
  }

  /** What the finger means where it is now. @returns {Target|null} */
  function meant(x, y) {
    const under = ask(() => board.at(x, y));
    const first = finger.target;
    if (Math.hypot(x - finger.x, y - finger.y) <= ROLL) return wayAt(first) ? first : under;
    finger.rested ??= now() - finger.since >= REST_MS;
    // A swipe that ends on another way in was a push of the first one. One that leaves the hill is nothing.
    return !finger.rested && wayAt(first) && wayAt(under) ? first : under;
  }

  /** Lean as the finger says, when that is another way in than before. @param {Push|null} next */
  function lean(next) {
    if (same(next, finger.leaning)) return;
    if (!next) {
      standUp();
      return;
    }
    const peek = session().peek(next);
    finger.leaning = next;
    guard(() => board.lean(next, peek));
    looked(next);
    held(peek);
  }

  return {
    /** Nothing is held any more, and the board shows it: the position is another one now. */
    reset() {
      drop();
      finger = null;
    },
    /** A button was pressed, or the level is left. */
    clear() {
      drop();
      standUp();
      finger = null;
    },
    down(x, y) {
      drop();
      const target = ask(() => board.at(x, y));
      finger = { target, x, y, since: now(), rested: null, leaning: null, time: 0, carries: false };
      lean(wayAt(target));
    },
    move(x, y) {
      if (!finger) return;
      carry(x, y);
      lean(wayAt(meant(x, y)));
    },
    up(x, y) {
      const was = finger;
      if (!was) return;
      drop();
      const target = meant(x, y);
      const way = wayAt(target);
      if (way) {
        lean(way);
        standUp();
        finger = null;
        const peek = session().peek(way);
        if (peek.ok) push(way);
        else refused(way, /** @type {{ why: import('../contracts.js').Why }} */ (peek).why);
        return;
      }
      standUp();
      finger = null;
      // A tap: it came down on the same as it left.
      if (!target || !was.target) return;
      if ('who' in target && 'who' in was.target && target.who === was.target.who) choose(target.who);
      else if ('pip' in target && 'pip' in was.target) pip();
    },
    /** Time goes by under a finger. */
    update(dt) {
      if (!finger?.leaning || finger.time === null) return;
      finger.time += dt;
      if (finger.time < HOLD_S) return;
      finger.time = null;
      creak();
    },
    /** The system took the finger away, or the ring of the keys let go (`byRing`): nothing happens. */
    cancel(byRing = false) {
      drop();
      standUp(byRing);
      finger = null;
    },
  };
}
