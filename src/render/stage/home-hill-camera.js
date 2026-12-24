/**
 * @file The camera of Pip's hill. It shows the picture as home-hill-layout.js
 * made it, and comes closer to the one that was tapped while it does its own
 * thing, when that one is small on the screen: on a phone a full hill has guests
 * of a few millimetres.
 */

import { Vector3 } from 'three';
import { between, closeFrame, LOOK_DOWN } from './home-hill-layout.js';

/** Under this many pixels a unit of the hill, a tap comes closer. */
const SMALL = 90;
/** How long it takes to get there, and how long it stays when the thing is done. */
export const GLIDE_S = 0.7;
const STAY_S = 0.5;

/** @typedef {{ view: { width: number, height: number }, middle: { u: number, v: number } }} Frame */

const clamp = (x, low, high) => Math.min(high, Math.max(low, x));

/** A frame that shows nothing outside the whole picture. @param {Frame} frame @param {Frame} whole */
function inside(frame, whole) {
  const along = (at, middle, part, all) => clamp(at, middle - Math.max(0, all - part) / 2, middle + Math.max(0, all - part) / 2);
  return {
    view: frame.view,
    middle: {
      u: along(frame.middle.u, whole.middle.u, frame.view.width, whole.view.width),
      v: along(frame.middle.v, whole.middle.v, frame.view.height, whole.view.height),
    },
  };
}

/** @param {import('three').OrthographicCamera} camera */
export function createHillCamera(camera) {
  /** What it shows now. */
  let shown = /** @type {Frame} */ ({ view: { width: 4, height: 4 }, middle: { u: 0, v: 0 } });
  /** The picture it comes back to. */
  let whole = shown;
  /** On its way to one that was tapped, there, or on its way back. */
  let closer = /** @type {{ from: Frame, to: Frame, k: number, back: boolean, stay: number }|null} */ (null);

  /** @param {Frame} frame */
  function aim(frame) {
    shown = frame;
    const { view, middle } = frame;
    Object.assign(camera, { left: -view.width / 2, right: view.width / 2, top: view.height / 2, bottom: -view.height / 2 });
    const at = new Vector3(middle.u, middle.v * Math.cos(LOOK_DOWN), -middle.v * Math.sin(LOOK_DOWN));
    camera.position.set(at.x, at.y + Math.sin(LOOK_DOWN) * 60, at.z + Math.cos(LOOK_DOWN) * 60);
    camera.lookAt(at);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }

  return {
    get view() { return shown.view; },
    get middle() { return shown.middle; },
    /** Whether it is not on the whole picture. */
    get away() { return closer !== null; },
    /** @param {Frame} frame the whole picture, as laid out */
    set(frame) {
      whole = frame;
      closer = null;
      aim(frame);
    },
    /** To the whole picture at once: with calm motion nothing glides. */
    back() {
      if (!closer) return;
      closer = null;
      aim(whole);
    },
    /**
     * Comes closer to one, if it is small.
     * @param {{ box: import('./home-hill-layout.js').Box, spot: import('./home-hill-layout.js').Spot }} one
     * @param {{ width: number, height: number }} size of the canvas, in pixels
     */
    lookAt(one, size) {
      if (size.width / whole.view.width >= SMALL) return;
      const to = inside(closeFrame([one], size.width / size.height), whole);
      closer = { from: shown, to, k: 0, back: false, stay: STAY_S };
    },
    /** @param {number} dt @param {boolean} busy whether the tapped one still does its thing */
    update(dt, busy) {
      if (!closer) return;
      if (closer.k < 1) {
        closer.k = Math.min(1, closer.k + dt / GLIDE_S);
        aim(between(closer.from, closer.to, closer.k));
        if (closer.k === 1 && closer.back) closer = null;
      } else if (!busy) {
        closer.stay -= dt;
        if (closer.stay <= 0) closer = { from: shown, to: whole, k: 0, back: true, stay: 0 };
      }
    },
  };
}
