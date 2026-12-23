/**
 * @file The camera of the start screen: it looks a little from above at a box of
 * the world, as large as fits in Pip's part of the canvas, and shows round it
 * whatever else there is to the edges of the canvas. Behind the start screen the
 * canvas is the whole screen, so Pip's part lies somewhere inside it.
 */

import { Vector3 } from 'three';
import { TILT } from './layout.js';

/** How much of the room the box may fill, so that nothing touches its edge. */
const FILL = 0.97;

const point = new Vector3();

/** The eight corners of the box. @param {{ x: number, low: number, high: number, front: number }} box */
export const cornersOf = ({ x, low, high, front }) => [-x, x].flatMap((cx) => [low, high]
  .flatMap((y) => [0, front].map((z) => new Vector3(cx, y, z))));

/**
 * @param {import('three').PerspectiveCamera} camera
 * @param {{ x: number, low: number, high: number, front: number }} box
 * @param {{ x: number, y: number, width: number, height: number }} room Pip's part, in CSS pixels of the canvas
 * @param {{ width: number, height: number }} canvas
 */
export function fitCamera(camera, box, room, canvas) {
  const corners = cornersOf(box);
  const middle = new Vector3(0, (box.low + box.high) / 2, box.front / 2);
  camera.aspect = room.width / room.height;
  camera.clearViewOffset();

  const place = (distance) => {
    camera.position.set(0, middle.y + Math.sin(TILT) * distance, middle.z + Math.cos(TILT) * distance);
    camera.lookAt(middle);
    camera.updateMatrixWorld(true);
    camera.updateProjectionMatrix();
  };
  /** How high up and how low the box comes, and whether it all fits, from -1 to 1. */
  const measure = () => {
    let [top, bottom, side] = [-Infinity, Infinity, 0];
    for (const corner of corners) {
      point.copy(corner).project(camera);
      top = Math.max(top, point.y);
      bottom = Math.min(bottom, point.y);
      side = Math.max(side, Math.abs(point.x));
    }
    return { top, bottom, fits: side <= FILL && top <= FILL && bottom >= -FILL };
  };

  let far = 0;
  // Twice: what is seen is set in the middle of the room, and then fitted again.
  for (let round = 0; round < 3; round++) {
    let near = 2;
    far = 190;
    for (let i = 0; i < 30; i++) {
      const half = (near + far) / 2;
      place(half);
      if (measure().fits) far = half;
      else near = half;
    }
    place(far);
    const { top, bottom } = measure();
    const half = Math.tan((camera.fov * Math.PI) / 360) * far;
    middle.y += ((top + bottom) / 2) * half / Math.cos(TILT);
  }
  place(far);

  // The canvas is a window on the same picture, as large as the screen.
  camera.setViewOffset(room.width, room.height, -room.x, -room.y, canvas.width, canvas.height);
  camera.updateProjectionMatrix();
}

/**
 * Where a point of the world shows in the canvas, in CSS pixels.
 * @param {import('three').PerspectiveCamera} camera
 * @param {{ width: number, height: number }} canvas
 */
export function onCanvas(camera, canvas, x, y, z) {
  point.set(x, y, z).project(camera);
  return { x: ((point.x + 1) / 2) * canvas.width, y: ((1 - point.y) / 2) * canvas.height };
}

/**
 * The other way round: the point of the world under a finger, at a given depth.
 * @param {import('three').PerspectiveCamera} camera
 * @param {{ width: number, height: number }} canvas
 * @param {number} x @param {number} y in CSS pixels of the canvas
 * @returns {(z: number) => [number, number]}
 */
export function pointAt(camera, canvas, x, y) {
  return (z) => {
    point.set((x / canvas.width) * 2 - 1, 1 - (y / canvas.height) * 2, 0.5).unproject(camera).sub(camera.position);
    const far = (z - camera.position.z) / point.z;
    return [camera.position.x + point.x * far, camera.position.y + point.y * far];
  };
}
