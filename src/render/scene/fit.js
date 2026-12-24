/**
 * @file The camera. It looks almost straight, a little from above, fits the hill,
 * the mushrooms and the lawn into the room the buttons leave free, and turns a
 * finger into a point of a plane in front of it and back.
 *
 * Whoever walks on the grass comes towards the camera and is drawn lower than
 * the lawn under the hill. Where that would take their feet off the screen, as
 * it does on a screen on its side, the picture moves up into the room above the
 * top tunnel. Only when that is not enough does the hill get smaller. The camera
 * does not turn for it: from lower down a ledge would hide the feet behind it.
 */

import { Vector3 } from 'three';

/** @typedef {import('../../contracts.js').Layout} Layout */

const DOWN = (5 * Math.PI) / 180;
/** Room kept beside the mushrooms, so that no arrow comes near the edge. */
const MARGIN = 0.45;
/**
 * Room above the roof, for what grows on top of the hill, the most first. The
 * last is what is kept when the screen is low.
 */
const HEADROOM = [1.1, 0.75, 0.4, 0.2];
/** More headroom is taken only when the picture gets no smaller than this for it. */
const SMALLER = 1.005;
/** How far forward feet come: with one outside, and walking round another one. */
const FEET_Z = [1.65, 2.65];
/** Feet are a hair in the grass, and they stay this much of the screen inside it. */
const UNDER = 0.02;
const EDGE = 0.006;
/** The underside of the roof is this far above the top tunnel, at this depth: what is higher may go
 *  off the top of the screen for the feet (shared/layout.js). */
const ROOF = 1.1;
const ROOF_Z = 0.46;
/** A new level comes in from a little further off. */
const ARRIVE_S = 0.4;
const FAR_OFF = 0.1;

/** @param {import('../../contracts.js').Engine} engine */
export function createFit(engine) {
  const { camera, canvas } = engine;
  let insets = { top: 0, right: 0, bottom: 0, left: 0 };
  /** @type {Layout|null} */
  let layout = null;
  const middle = new Vector3();
  let distance = 20;
  let fitted = '';
  /** Seconds left of coming in. */
  let coming = 0;
  /** @type {(() => void)|null} */
  let arrived = null;
  const point = new Vector3();

  function place(far) {
    camera.position.set(middle.x, middle.y + Math.sin(DOWN) * far, middle.z + Math.cos(DOWN) * far);
    camera.lookAt(middle);
    camera.updateMatrixWorld(true);
  }

  /** Where on the screen a point is, from -1 at the foot to 1 at the top. */
  const height = (/** @type {Vector3} */ spot) => point.copy(spot).project(camera).y;

  /**
   * Moves the picture up, and steps back when it has to, so that feet on the grass
   * are on the screen with the top tunnel, a climber above it and a goal's board.
   */
  function lift() {
    const { width, height: tall } = engine;
    const { top, right, bottom, left } = insets;
    const { size, lawn, spots, outside, board, hatches } = /** @type {Layout} */ (layout);
    const sole = new Vector3(0, lawn - UNDER, FEET_Z[outside.length > 1 ? 1 : 0]);
    // With a shaft somebody climbs out on top, and `size` has their room in it.
    const roof = hatches?.length ? lawn + size[1] : Math.max(...spots.map(([, y]) => y)) + ROOF;
    const tops = [new Vector3(0, roof, ROOF_Z), ...board ? [new Vector3(0, board[1][1], board[1][2])] : []];
    const highest = () => Math.max(...tops.map(height));
    const lowest = -1 + 2 * EDGE;
    place(distance);
    for (let i = 0; i < 40 && highest() - height(sole) > 1 - lowest; i += 1) {
      distance *= 1.005;
      place(distance);
    }
    const short = Math.max(0, lowest - height(sole));
    camera.setViewOffset(width, tall, (right - left) / 2, (bottom - top) / 2 + (short * tall) / 2, width, tall);
  }

  /** The distance from which the hill fits with this much room above it. */
  function distanceFor(headroom) {
    const { size, springs, lawn, board } = /** @type {Layout} */ (layout);
    const wide = Math.max(size[0], springs[1][0]) + MARGIN;
    // The board of a goal hangs above the hill, and has to be seen whole.
    const [low, high] = [lawn - 0.1, Math.max(lawn + size[1] + headroom, board ? board[1][1] + 0.1 : -Infinity)];
    const corners = [-wide, wide].flatMap((x) => [low, high].map((y) => new Vector3(x, y, 0.6)));
    middle.set(0, (low + high) / 2, 0.4);
    const { width, height } = engine;
    const { top, right, bottom, left } = insets;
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
    for (let i = 0; i < 24; i += 1) {
      const half = (near + far) / 2;
      place(half);
      if (fits()) far = half;
      else near = half;
    }
    return far;
  }

  function stand() {
    const off = coming / ARRIVE_S;
    place(distance * (1 + FAR_OFF * off * off));
  }

  function fit() {
    fitted = `${engine.width}x${engine.height}`;
    if (!layout) return;
    const { width, height } = engine;
    const { top, right, bottom, left } = insets;
    // The middle of the picture goes to the middle of the free room.
    camera.setViewOffset(width, height, (right - left) / 2, (bottom - top) / 2, width, height);
    const least = distanceFor(HEADROOM[HEADROOM.length - 1]);
    const headroom = HEADROOM.find((room) => distanceFor(room) <= least * SMALLER) ?? HEADROOM[HEADROOM.length - 1];
    distance = distanceFor(headroom);
    lift();
    stand();
  }

  function land() {
    coming = 0;
    const done = arrived;
    arrived = null;
    done?.();
  }

  const box = () => canvas.getBoundingClientRect();

  return {
    /** @param {Layout} next */
    frame(next) {
      land();
      layout = next;
      fit();
    },
    /** @param {import('../../contracts.js').Insets} next */
    setInsets(next) {
      insets = { ...next };
      fit();
    },
    /** @param {boolean} calm @returns {Promise<void>} */
    arrive(calm) {
      land();
      if (calm || !layout) return Promise.resolve();
      coming = ARRIVE_S;
      stand();
      return new Promise((resolve) => { arrived = resolve; });
    },
    get moving() { return coming > 0; },
    /** Fits again after a resize, and moves what is coming in. @param {number} dt */
    step(dt) {
      if (fitted !== `${engine.width}x${engine.height}`) fit();
      if (coming <= 0) return;
      coming = Math.max(0, coming - dt);
      stand();
      if (coming === 0) land();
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
