/**
 * @file The finger on a way in: whether it rests, so that it is looking and not tapping, and whether
 * it then slid away again. The play screen only says what is under it (`PlayUi.held`).
 */

/** A finger that stays this long is looking. */
const REST_S = 0.45;

/** @typedef {import('../../contracts.js').Peek} Peek */

export function createLook() {
  /** @type {{ peek: Peek, time: number, seen: boolean } | null} */
  let finger = null;
  /** The finger rested somewhere since it came down. */
  let rested = false;
  /** It slid away, unless the next call says that it was a push. */
  let slid = false;

  function clear() {
    finger = null;
    rested = false;
    slid = false;
  }

  return {
    clear,
    /** It is resting now. */
    get resting() { return Boolean(finger?.seen); },
    /** What is under the finger now, or null when it is gone. The ring of the keys and of the
     *  buttons lets go without a slide. @param {Peek|null} peek @param {boolean} [byRing] */
    held(peek, byRing = false) {
      if (peek) {
        finger = { peek, time: 0, seen: false };
        return;
      }
      if (rested && !byRing) slid = true;
      rested = false;
      finger = null;
    },
    /** It was a push or a button, or a push that cannot be. */
    taken() {
      slid = false;
      finger = null;
    },
    /**
     * @param {number} dt @returns {{ rests: Peek } | { slid: true } | null} what has just happened
     */
    update(dt) {
      if (finger && !finger.seen) {
        finger.time += dt;
        if (finger.time < REST_S) return null;
        finger.seen = true;
        rested = true;
        return { rests: finger.peek };
      }
      if (!slid) return null;
      slid = false;
      return { slid: true };
    },
  };
}
