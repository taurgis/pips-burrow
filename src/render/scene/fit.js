/**
 * @file The camera. It looks almost straight, a little from above, fits the hill,
 * the mushrooms and the lawn into the room the buttons leave free, and turns a
 * finger into a point of a plane in front of it and back.
 *
 * Whoever walks on the grass comes towards the camera and is drawn lower than
 * the lawn under the hill. Where that would take their feet off the screen, as
 * it does on a screen on its side, the picture moves up into the room above the
 * top tunnel. What an idea hangs in front of them (`Extent.low`) is also kept
 * above the buttons. Only when that is not enough does the hill get smaller, on
 * a phone by a hair for a rope. The
 * camera does not turn for it: from lower down a ledge would hide the feet
 * behind it.
 *
 * The crest of the mound (`Extent.crest`) is kept on the screen too. A tablet
 * has large animals, and steps back for it as far as it needs. An upright phone
 * has room over the hill. A phone on its side has none: there a hill of up to
 * three tunnels, whose animals are large, steps back for its crest by at most
 * 15%, and a taller one, whose animals are small already, loses some of it.
 */

import { Vector3 } from 'three';

/** @typedef {import('../../contracts.js').Layout} Layout */
/** @typedef {import('../../contracts.js').Point} Point */
/**
 * What has to be in view beyond the layout: the highest point of the mound, and
 * the lowest points of what stands in front of the hill.
 * @typedef {{ crest?: number, low?: Point[] }} Extent
 */

const DOWN = (5 * Math.PI) / 180;
/** Room kept beside the mushrooms, so that no arrow comes near the edge. */
const MARGIN = 0.34;
/**
 * Room above the roof, for what grows on top of the hill, the most first. The
 * last is what is kept when the screen is low.
 */
const HEADROOM = [1.1, 0.75, 0.4, 0.2];
/** More headroom is taken only when the picture gets no smaller than this for it. */
const SMALLER = 1.005;
/** How far forward feet come: with one outside, and walking round another one. */
const FEET_Z = [1.65, 2.65];
/** Those outside stand at this depth (shared/layout.js). */
const STAND_Z = 1.2;
/** Feet are a hair in the grass, and they stay this much of the screen inside it. */
const UNDER = 0.02;
const EDGE = 0.006;
/** The underside of the roof is this far above the top tunnel, at this depth: what is higher may go
 *  off the top of the screen for the feet (shared/layout.js). */
const ROOF = 1.1;
const ROOF_Z = 0.46;
/** The turf of the crest is at this depth; the darker grass behind it stands this much higher and
 *  further back (places/hill.js). */
const TURF_Z = -0.6;
const BEHIND = 0.24;
const BEHIND_Z = -1.35;
/** Step back, the button in the middle, stands this much lower than the room kept for the bar. */
const BAR_SLACK = 12;
/** What a phone on its side gives up of the size of its animals for the crest, on a hill of at most
 *  this many tunnels. */
const GIVE = { share: 0.15, tunnels: 3 };
/** A screen this large, in CSS px, is a tablet (ui/play/play.css). */
const TABLET = { width: 700, height: 600 };
/** A new level comes in from a little further off. */
const ARRIVE_S = 0.4;
const FAR_OFF = 0.1;

/** @param {import('../../contracts.js').Engine} engine */
export function createFit(engine) {
  const { camera, canvas } = engine;
  let insets = { top: 0, right: 0, bottom: 0, left: 0 };
  /** @type {Layout|null} */
  let layout = null;
  /** @type {Extent} */
  let extent = {};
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
   * Moves the picture up or down, and steps back when it has to, so that feet on
   * the grass are on the screen with the top tunnel, a climber above it, a goal's
   * board and, where there is room, the crest of the mound.
   */
  function lift() {
    const { width, height: tall } = engine;
    const { top, right, bottom, left } = insets;
    const { size, lawn, spots, outside, board, hatches } = /** @type {Layout} */ (layout);
    const { crest, low = [] } = extent;
    // With a shaft somebody climbs out on top, and `size` has their room in it.
    const roof = hatches?.length ? lawn + size[1] : Math.max(...spots.map(([, y]) => y)) + ROOF;
    const tops = [new Vector3(0, roof, ROOF_Z), ...board ? [new Vector3(0, board[1][1], board[1][2])] : []];
    const crown = crest === undefined ? []
      : [new Vector3(0, crest, TURF_Z), new Vector3(0, crest + BEHIND, BEHIND_Z)];
    const edge = -1 + 2 * EDGE;
    // Each with the lowest it may come: feet to the edge of the screen, the rest above the buttons.
    const feet = /** @type {[Vector3, number]} */ ([new Vector3(0, lawn - UNDER, FEET_Z[outside.length > 1 ? 1 : 0]), edge]);
    // Buttons at the sides leave the foot of the screen free; else they are a bar along it.
    const sides = Boolean(left || right);
    const bar = sides ? edge : edge + (2 * Math.max(0, bottom - BAR_SLACK)) / tall;
    const roomy = width >= TABLET.width && tall >= TABLET.height;
    const spot = (/** @type {Point} */ at) => /** @type {[Vector3, number]} */ ([new Vector3(...at), bar]);
    // A tablet that moves down for the crest does not take those outside under the buttons.
    const hung = [...low.map(spot), ...roomy && crown.length ? [spot([0, lawn, STAND_Z])] : []];
    /** How much of the screen, from -1 to 1, is missing below, and above. */
    const under = (/** @type {[Vector3, number][]} */ list) => Math.max(...list.map(([at, limit]) => limit - height(at)));
    const over = (/** @type {Vector3[]} */ list, /** @type {number} */ limit) => Math.max(...list.map(height)) - limit;
    // Pip's words stand over an upright screen, and nothing of the hill is moved up under them.
    const ceiling = sides ? 1 : 1 - (2 * top) / tall;
    // A tablet steps back for what hangs low and for the crest. A phone on its side does a little for the
    // crest of a low hill. Else a phone moves the picture, and steps back only for what hangs low and does
    // not come above the buttons that way.
    const must = roomy ? [feet, ...hung] : [feet];
    const gives = !roomy && width > tall && /** @type {Layout} */ (layout).hill.rows.length <= GIVE.tunnels;
    const far = distance / (1 - GIVE.share);
    const forCrown = () => crown.length > 0 && (roomy || (gives && distance * 1.005 <= far));
    const short = () => under(must) + Math.max(over(tops, roomy && low.length ? ceiling : 1),
      forCrown() ? over(crown, -edge) : -Infinity) > 0 || (!roomy && hung.length > 0 && under(hung) + over(tops, ceiling) > 0);
    place(distance);
    for (let i = 0; i < 60 && short(); i += 1) {
      distance *= 1.005;
      place(distance);
    }
    let shift = Math.max(0, under([feet]));
    // What hangs low comes up above the buttons, but never pushes the hill into the room for Pip's words.
    const room = -over(tops, ceiling);
    if (hung.length) shift = Math.max(shift, Math.min(under(hung), room));
    // What is cut off at the top comes down into whatever room is left below.
    const cut = over([...tops, ...crown], -edge);
    if (cut + shift > 0) shift = Math.max(under([feet]), hung.length ? Math.min(under(hung), shift) : -Infinity, -cut);
    camera.setViewOffset(width, tall, (right - left) / 2, (bottom - top) / 2 + (shift * tall) / 2, width, tall);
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
    /** @param {Layout} next @param {Extent} [seen] */
    frame(next, seen = {}) {
      land();
      layout = next;
      extent = seen;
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
