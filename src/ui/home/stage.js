/**
 * @file The one canvas for Pip and his hill. It is made once and moves between
 * the screens, and it is drawn only while one of them is up with nothing over it:
 * every frame while something is made, comes in or goes through the little hill,
 * 30 times a second otherwise, and only when the picture changed.
 */

import { createPace } from '../../shared/pace.js';
import { isCalm } from '../base/calm.js';
import { isDialogOpen } from '../base/dialog.js';
import { el } from '../base/dom.js';

/**
 * @param {(canvas: HTMLCanvasElement) => import('../../contracts.js').StageView} createView
 * @param {() => void} [onSettled] called once, when the figures have all come in
 */
export function createStageHost(createView, onSettled) {
  let canvas = null;
  /** @type {import('../../contracts.js').StageView|null} */
  let view = null;
  let failed = false;
  let frame = 0;
  let size = '';
  /** @type {HTMLElement|null} Pip's part of a canvas that is larger than it */
  let room = null;
  let told = false;
  const pace = createPace();

  /** Nothing more to wait for: whoever held heavy work back may go on. */
  function settle() {
    if (told) return;
    told = true;
    onSettled?.();
  }

  function fit() {
    // The canvas and the room share the screen's corner to count from.
    const own = room && { x: room.offsetLeft, y: room.offsetTop, width: room.offsetWidth, height: room.offsetHeight };
    const next = `${canvas.clientWidth}x${canvas.clientHeight} ${own ? Object.values(own) : ''}`;
    if (next === size) return;
    size = next;
    view.resize(own);
  }

  function tick(now) {
    frame = window.requestAnimationFrame(tick);
    // A dialog covers it: nothing to draw.
    if (isDialogOpen()) {
      pace.reset(now);
      return;
    }
    fit();
    const dt = pace.frame(now, { lively: view.lively });
    if (dt !== null) view.update(dt);
    if (view.settled) settle();
  }

  function create() {
    if (view || failed) return;
    canvas = /** @type {HTMLCanvasElement} */ (el('canvas', { class: 'home-canvas', 'aria-hidden': 'true' }));
    try {
      view = createView(canvas);
    } catch (error) {
      // Without a second canvas the screens still work, only without the pictures.
      failed = true;
      console.warn('No pictures on these screens on this device', error);
    }
  }

  function stop() {
    window.cancelAnimationFrame(frame);
    frame = 0;
    canvas?.remove();
  }

  return {
    /**
     * Put the canvas in `parent` and draw it from now on.
     * @param {HTMLElement} parent already on the page
     * @param {(view: import('../../contracts.js').StageView) => void} setup says what to show
     * @param {'auto'|import('../../contracts.js').QualityPreset} [quality] the chosen picture quality
     * @param {HTMLElement|null} [pipRoom] where Pip stays when `parent` is the whole screen
     * @returns {HTMLCanvasElement | null}
     */
    mount(parent, setup, quality = 'auto', pipRoom = null) {
      stop();
      room = pipRoom;
      create();
      if (!view) {
        settle();
        return null;
      }
      parent.append(canvas);
      view.setCalm(isCalm());
      view.setQuality?.(quality);
      setup(view);
      size = '';
      fit();
      pace.reset(window.performance.now());
      frame = window.requestAnimationFrame(tick);
      return canvas;
    },
    /** A level is up: the canvas, off the page, gives its buffers back. */
    rest: () => view?.rest?.(),
    /** A screen without figures is up: nothing will come in here. */
    none: settle,
    /** The guest or treasure under a finger. @param {number} x @param {number} y in the viewport */
    at: (x, y) => view?.at(x, y) ?? null,
    /** @param {string} [key] a guest or a treasure; without it, Pip */
    act: (key) => view?.act(key),
    stop,
  };
}
