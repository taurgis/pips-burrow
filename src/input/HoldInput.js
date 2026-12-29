/**
 * @file One finger on the hill, and the keyboard through the same calls
 * (contracts.js, `HoldHandlers`). `onDown` answers in the same frame, `onMove`
 * at most once a frame, a second finger changes nothing. One that lies on less
 * than the next one comes down on gives way to it: a palm on the grass does not
 * stop the game. The arrows walk along
 * the ways in and lean as a finger would, Enter or space pushes, Escape is a
 * step back. The buttons over the hill (app/board-stops.js) tap and show the
 * same ring through `tap` and `look`. A first version from package A0: B1 takes
 * it over.
 */

import 'pips-engine/input/ring.css';
import { ARROWS, createMark, nearest, nextStop as stepFrom, playButton, putMark } from 'pips-engine/input/ring.js';
import { keepStill } from 'pips-engine/input/still.js';

/** Pixels two stops may differ and still stand in one column or row: the camera looks a little from above. */
const LEVEL_WITH = 8;

/** @typedef {import('../contracts.js').ScreenPoint} ScreenPoint */

/** The stop an arrow goes to (pips-engine `input/ring.js`), on a hill seen a little from above.
 *  @param {ScreenPoint[]} stops @param {ScreenPoint} at @param {number[]} way */
export const nextStop = (stops, at, way) => stepFrom(stops, at, way, { level: LEVEL_WITH });

/**
 * @param {HTMLCanvasElement} canvas
 * @param {import('../contracts.js').HoldHandlers} handlers
 * @returns {import('../contracts.js').HoldInput}
 */
export function createHoldInput(canvas, handlers) {
  let enabled = true;
  /** The finger that plays: where it is now, and what it came down on (`grip`).
   * @type {{ id: number, at: PointerEvent, had: 0|1|2 }|null} */
  let finger = null;
  let frame = 0;
  /** Where the keyboard's ring stands. @type {ScreenPoint|null} */
  let ring = null;
  const mark = createMark(canvas.ownerDocument);

  function forget() {
    window.cancelAnimationFrame(frame);
    frame = 0;
    finger = null;
  }

  /** The keyboard lets go of what it leans on, without a push. */
  function unlean() {
    if (mark.hidden) return;
    mark.hidden = true;
    handlers.onCancel(true);
  }

  const gripOf = (/** @type {PointerEvent} */ event) => handlers.grip(event.clientX, event.clientY);

  canvas.addEventListener('pointerdown', (event) => {
    // Of a mouse only the first button.
    if (!enabled || event.button > 0) return;
    const had = gripOf(event);
    if (finger) {
      // Also by where it is now: a finger that slid from the grass to a tunnel has that tunnel.
      if (had <= Math.max(finger.had, gripOf(finger.at))) return;
      release();
      handlers.onCancel();
    }
    unlean();
    finger = { id: event.pointerId, at: event, had };
    canvas.setPointerCapture?.(event.pointerId);
    handlers.onDown(event.clientX, event.clientY);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (finger?.id !== event.pointerId) return;
    finger.at = event;
    if (frame) return;
    frame = window.requestAnimationFrame(() => {
      frame = 0;
      if (finger) handlers.onMove(finger.at.clientX, finger.at.clientY);
    });
  });
  canvas.addEventListener('pointerup', (event) => {
    if (finger?.id !== event.pointerId) return;
    forget();
    handlers.onUp(event.clientX, event.clientY);
  });
  const lost = (event) => {
    if (finger?.id !== event.pointerId) return;
    forget();
    handlers.onCancel();
  };
  canvas.addEventListener('pointercancel', lost);
  canvas.addEventListener('lostpointercapture', lost);
  // A finger that rests is the heart of this game: no menu comes up under it.
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  // A finger that swipes over the hill must not leave a browser gesture behind: after one, the
  // next tap on a button was lost. Pointer events come all the same.
  const loosen = keepStill(canvas);

  /** Stand the ring on a stop, and lean there. @param {ScreenPoint} stop */
  function place(stop) {
    ring = stop;
    // As if the finger were lifted and put down there: what it came down on is this stop.
    if (!mark.hidden) handlers.onCancel(true);
    handlers.onDown(stop.x, stop.y);
    putMark(mark, stop);
  }

  function onKey(event) {
    // Buttons and fields keep their own keys. Only an arrow also counts on a button of the play
    // screen or over the board, where Tab leaves the focus: it takes the focus back to the board.
    // Over the board Escape counts too.
    const free = event.target === canvas.ownerDocument.body || event.target === canvas;
    const over = event.target?.matches?.('.board-button') ? event.target : null;
    const left = event.key in ARROWS && !(event.altKey || event.ctrlKey || event.metaKey)
      ? over ?? playButton(event.target) : null;
    if (!enabled || finger || event.defaultPrevented || !(free || left || (over && event.key === 'Escape'))) return;
    const stops = event.key === 'Escape' ? [] : handlers.stops();
    if (event.key in ARROWS && stops.length) {
      // Where the ring goes on from, before leaving the button takes it away.
      const from = mark.hidden || !ring ? null : nearest(stops, ring);
      // So that Enter goes to the ring and not to the button.
      left?.blur();
      place(from ? nextStop(stops, from, ARROWS[event.key]) : nearest(stops, ring ?? stops[0]));
    } else if ((event.key === 'Enter' || event.key === ' ') && !mark.hidden && ring && stops.length) {
      const { x, y } = nearest(stops, ring);
      mark.hidden = true;
      handlers.onUp(x, y);
    } else if (event.key === 'Escape') {
      unlean();
      handlers.onBack();
    } else return;
    event.preventDefault();
  }
  canvas.ownerDocument.addEventListener('keydown', onKey);

  function release() {
    if (!finger) return;
    canvas.releasePointerCapture?.(finger.id);
    forget();
  }

  return {
    setEnabled(next) {
      enabled = next;
      if (next) return;
      release();
      mark.hidden = true;
    },
    release,
    /** A tap without a finger, on a place of the screen.
     *  @param {ScreenPoint} stop */
    tap(stop) {
      if (!enabled || finger) return;
      unlean();
      ring = { x: stop.x, y: stop.y };
      handlers.onDown(stop.x, stop.y);
      handlers.onUp(stop.x, stop.y);
    },
    /** Show the ring on a place, or take it away. When it is `fresh` there, everybody leans as
     *  under the arrows.
     *  @param {ScreenPoint|null} stop @param {boolean} fresh */
    look(stop, fresh) {
      if (!stop) unlean();
      else if (enabled && !finger) {
        if (fresh) place({ x: stop.x, y: stop.y });
        else {
          ring = { x: stop.x, y: stop.y };
          putMark(mark, stop);
        }
      }
    },
    dispose() {
      release();
      mark.remove();
      loosen();
      canvas.ownerDocument.removeEventListener('keydown', onKey);
    },
  };
}
