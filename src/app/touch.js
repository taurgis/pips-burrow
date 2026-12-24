/**
 * @file What one finger does on the hill (docs/design.md section 5). A finger on
 * half a tunnel makes everybody in it lean and shows who would come out; sliding
 * changes that, sliding away ends it, and letting go pushes. A tap on one of two
 * outside chooses who goes in, a tap on Pip asks for help. It never changes the
 * level itself: a push goes to the game. A finger that stays gives one soft
 * creak; a quick tap does not.
 */

import { guard } from './guard.js';

/** @typedef {import('../contracts.js').Target} Target */
/** @typedef {import('../contracts.js').Push} Push */

/** Seconds a finger leans before it counts as held, so that a tap stays quiet. */
const HOLD_S = 0.2;

const same = (a, b) => a?.way === b?.way && a?.side === b?.side && a?.who === b?.who;

/**
 * @param {Object} deps
 * @param {import('../contracts.js').Board} deps.board
 * @param {() => import('../contracts.js').Session} deps.session
 * @param {(way: number, side: import('../contracts.js').Side) => Push} deps.pushOf the push of a way in, with who of the two goes
 * @param {(push: Push) => void} deps.push one the rules allow
 * @param {(push: Push, why: import('../contracts.js').Why) => void} deps.refused
 * @param {(push: Push) => void} deps.looked a finger shows what would happen
 * @param {(peek: import('../contracts.js').Peek|null) => void} deps.held
 * @param {(who: 0|1) => void} deps.choose somebody on the grass was tapped
 * @param {() => void} deps.pip Pip was tapped where he cannot be chosen
 * @param {() => void} deps.creak a finger is holding
 */
export function createTouch({ board, session, pushOf, push, refused, looked, held, choose, pip, creak }) {
  /** The finger that is down: what it came down on, the way in that leans under it, and for how
   *  long it has leaned (null once it creaked). @type {{ target: Target|null, leaning: Push|null,
   *  time: number|null }|null} */
  let finger = null;

  /** What the board answers, or nothing when it fails: a finger never ends a level. */
  function ask(question) {
    let answer = null;
    guard(() => { answer = question(); });
    return answer;
  }

  const wayAt = (target) => (target && 'way' in target ? pushOf(target.way, target.side) : null);

  /** Everybody stands up again. */
  function standUp() {
    if (!finger?.leaning) return;
    finger.leaning = null;
    guard(() => board.lean(null));
    held(null);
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
      finger = null;
    },
    /** A button was pressed, or the level is left. */
    clear() {
      standUp();
      finger = null;
    },
    down(x, y) {
      const target = ask(() => board.at(x, y));
      finger = { target, leaning: null, time: 0 };
      lean(wayAt(target));
    },
    move(x, y) {
      if (finger) lean(wayAt(ask(() => board.at(x, y))));
    },
    up(x, y) {
      const was = finger;
      if (!was) return;
      const target = ask(() => board.at(x, y));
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
    /** The system took the finger away: nothing happens. */
    cancel() {
      standUp();
      finger = null;
    },
  };
}
