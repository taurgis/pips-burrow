/**
 * @file Whether a finger or a key is at work, for the coach: the game tells the play screen what a
 * touch did, but not that a finger is on the glass. It only listens, and takes nothing away from
 * anybody.
 */

/**
 * @param {{ onTouch(): void, onLift(): void }} on `onTouch` at every finger or key that comes down,
 *   `onLift` when the last finger is gone
 */
export function watchFingers({ onTouch, onLift }) {
  const fingers = new Set();
  const page = typeof window === 'undefined' ? null : window;

  const down = (event) => {
    fingers.add(event.pointerId ?? 0);
    onTouch();
  };
  const up = (event) => {
    if (fingers.delete(event.pointerId ?? 0) && !fingers.size) onLift();
  };
  // A finger that the page never hears of again, after a call or another app.
  const lost = () => {
    if (!fingers.size) return;
    fingers.clear();
    onLift();
  };
  const listeners = [['pointerdown', down], ['pointerup', up], ['pointercancel', up], ['keydown', onTouch], ['blur', lost]];
  // Heard on the way down, so that nothing on the page can keep them from here.
  for (const [type, listener] of listeners) page?.addEventListener(type, listener, true);

  return {
    /** A finger is on the glass. */
    get down() { return fingers.size > 0; },
    stop() {
      for (const [type, listener] of listeners) page?.removeEventListener(type, listener, true);
      fingers.clear();
    },
  };
}
