/**
 * @file The camera of the stand-in board: it looks from a little above, fits the
 * hill and the lawn into the room the buttons leave free, and turns a finger into
 * a point of a plane in front of it and back. Package B1 replaces it
 * (docs/plan.md).
 */

import { Vector3 } from 'three';

const DOWN = (5 * Math.PI) / 180;
/** Room kept round the mushrooms. */
const MARGIN = 0.45;

/** @param {import('../../contracts.js').Engine} engine */
export function createView(engine) {
  const { camera, canvas } = engine;
  let insets = { top: 0, right: 0, bottom: 0, left: 0 };
  /** The corners of what has to be seen. @type {Vector3[]} */
  let corners = [];
  const middle = new Vector3();
  let fitted = '';
  const point = new Vector3();

  function place(distance) {
    camera.position.set(middle.x, middle.y + Math.sin(DOWN) * distance, middle.z + Math.cos(DOWN) * distance);
    camera.lookAt(middle);
    camera.updateMatrixWorld(true);
  }

  function fit() {
    fitted = `${engine.width}x${engine.height}`;
    if (!corners.length) return;
    const { width, height } = engine;
    const { top, right, bottom, left } = insets;
    // The middle of the picture goes to the middle of the free room.
    camera.setViewOffset(width, height, (right - left) / 2, (bottom - top) / 2, width, height);
    const roomX = Math.max(0.2, (width - left - right) / width);
    const roomY = Math.max(0.2, (height - top - bottom) / height);
    const shiftX = (left - right) / width;
    const shiftY = (bottom - top) / height;
    const fits = () => corners.every((corner) => {
      point.copy(corner).project(camera);
      return Math.abs(point.x - shiftX) <= roomX && Math.abs(point.y - shiftY) <= roomY;
    });
    let near = 4;
    let far = 190;
    for (let i = 0; i < 30; i += 1) {
      const half = (near + far) / 2;
      place(half);
      if (fits()) far = half;
      else near = half;
    }
    place(far);
  }

  const box = () => canvas.getBoundingClientRect();

  return {
    /** @param {import('../../contracts.js').Layout} layout */
    frame(layout) {
      const wide = Math.max(layout.size[0], layout.springs[1][0]) + MARGIN;
      const [low, high] = [layout.lawn - 0.15, layout.lawn + layout.size[1] + 0.1];
      corners = [-wide, wide].flatMap((x) => [low, high].map((y) => new Vector3(x, y, 0.6)));
      middle.set(0, (low + high) / 2, 0.4);
      fit();
    },
    /** @param {import('../../contracts.js').Insets} next */
    setInsets(next) {
      insets = { ...next };
      fit();
    },
    /** Fit again after a resize. */
    check() {
      if (fitted !== `${engine.width}x${engine.height}`) fit();
    },
    /** The point under a finger in the upright plane at depth `z`. @returns {[number, number]} x and y */
    toPlane(x, y, z) {
      const rect = box();
      point.set(((x - rect.left) / engine.width) * 2 - 1, 1 - ((y - rect.top) / engine.height) * 2, 0.5)
        .unproject(camera).sub(camera.position);
      const reach = (z - camera.position.z) / point.z;
      return [camera.position.x + point.x * reach, camera.position.y + point.y * reach];
    },
    /** @returns {import('../../contracts.js').ScreenPoint} */
    toScreen(x, y, z) {
      const rect = box();
      point.set(x, y, z).project(camera);
      return { x: rect.left + ((point.x + 1) / 2) * engine.width, y: rect.top + ((1 - point.y) / 2) * engine.height };
    },
  };
}
