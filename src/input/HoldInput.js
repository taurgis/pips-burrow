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

import { isZoomed } from 'pips-engine/platform/zoom.js';
import './input.css';

const ARROWS = { ArrowLeft: [-1, 0], ArrowUp: [0, -1], ArrowRight: [1, 0], ArrowDown: [0, 1] };
/** How much a step sideways of the arrow counts against one along it. */
const ASIDE = 2;
/** Pixels two stops may differ and still stand in one column or row: the camera looks a little from above. */
const LEVEL_WITH = 8;

/** @typedef {import('../contracts.js').ScreenPoint} ScreenPoint */

/**
 * The stop the ring goes to: the nearest one the arrow points at, else the one farthest back, so
 * that pressing on goes round.
 * @param {ScreenPoint[]} stops @param {ScreenPoint} at @param {number[]} way
 */
export function nextStop(stops, at, [dx, dy]) {
  let best = null;
  let cost = Infinity;
  let back = null;
  let far = -0.5;
  for (const stop of stops) {
    const along = (stop.x - at.x) * dx + (stop.y - at.y) * dy;
    const aside = Math.abs((stop.x - at.x) * dy - (stop.y - at.y) * dx);
    if (along > LEVEL_WITH && along + aside * ASIDE < cost) {
      best = stop;
      cost = along + aside * ASIDE;
    }
    if (-along - aside / 1000 > far) {
      back = stop;
      far = -along - aside / 1000;
    }
  }
  return best ?? back ?? at;
}

/** The stop the ring stands on, or the nearest: a camera may have moved. @param {ScreenPoint[]} stops @param {ScreenPoint} at */
function nearest(stops, at) {
  const off = (/** @type {ScreenPoint} */ stop) => Math.hypot(stop.x - at.x, stop.y - at.y);
  return stops.reduce((best, stop) => (off(stop) < off(best) ? stop : best));
}

/** A plain button of the play screen, not one of a card or a dialog: the arrows may leave it. */
function playButton(target) {
  const button = target?.closest?.('.play button');
  return button && !button.getAttribute('role') && !button.closest('[role="dialog"]') ? button : null;
}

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
  const mark = canvas.ownerDocument.createElement('div');
  mark.className = 'tap-mark';
  mark.hidden = true;
  mark.setAttribute('aria-hidden', 'true');
  canvas.ownerDocument.body.appendChild(mark);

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
  // next tap on a button was lost. Pointer events come all the same. A zoomed page keeps its
  // gestures, or two fingers on the board could not put it back.
  const still = (/** @type {Event} */ event) => {
    // Not cancelable: the browser is busy zooming back, and asking would only be noted as an error.
    if (event.cancelable === false || isZoomed(canvas.ownerDocument.defaultView)) return;
    event.preventDefault();
  };
  canvas.addEventListener('touchmove', still, { passive: false });

  /** Stand the ring on a stop, and lean there. @param {ScreenPoint} stop */
  function place(stop) {
    ring = stop;
    mark.style.left = `${stop.x}px`;
    mark.style.top = `${stop.y}px`;
    // As if the finger were lifted and put down there: what it came down on is this stop.
    if (!mark.hidden) handlers.onCancel(true);
    handlers.onDown(stop.x, stop.y);
    mark.hidden = false;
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
          mark.style.left = `${stop.x}px`;
          mark.style.top = `${stop.y}px`;
          mark.hidden = false;
        }
      }
    },
    dispose() {
      release();
      mark.remove();
      canvas.removeEventListener('touchmove', still);
      canvas.ownerDocument.removeEventListener('keydown', onKey);
    },
  };
}
