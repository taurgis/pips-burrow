/**
 * @file The hand: it shows the first tap of level 1 and the finger that rests of level 3, and once,
 * as a reminder, a finger that rests. The game takes it off the hill under every finger, so it comes
 * back a moment after a tap that did nothing. The coach says when there is something to show; the
 * board draws it (`render/scene/teach.js`).
 */

/** Seconds after a finger before the hand is back. */
const AGAIN = 1.5;

/** @typedef {Parameters<import('../../contracts.js').PlayCallbacks['onHand']>[0]} Shown */

/**
 * @param {Pick<import('../../contracts.js').PlayCallbacks, 'onHand'>} callbacks
 * @param {() => Shown} teaching what a lesson wants to show now, or null
 */
export function createHand(callbacks, teaching) {
  let up = false;
  let waited = 0;
  /** A level had the hand, so that it can be taken away again. */
  let had = false;
  /** A hand that stays for a while, over anything the lesson shows. @type {{ at: Shown, left: number }|null} */
  let once = null;

  function show() {
    const at = once?.at ?? teaching();
    waited = 0;
    up = Boolean(at);
    if (!at && !had) return;
    had = up;
    callbacks.onHand(at);
  }

  return {
    show,
    /** For so many seconds, or until a finger; `show` puts it there. @param {Shown} at @param {number} seconds */
    remind(at, seconds) {
      once = { at, left: seconds };
    },
    /** A finger or a key: the game has taken the hand away. */
    taken() {
      up = false;
      waited = 0;
      once = null;
    },
    /** @param {number} dt seconds of silence */
    update(dt) {
      if (once) {
        once.left -= dt;
        if (once.left > 0) return;
        once = null;
        show();
        return;
      }
      if (up || !teaching()) return;
      waited += dt;
      if (waited >= AGAIN) show();
    },
  };
}
