/**
 * @file What being right looks like on the hill: leaves burst from a home that a
 * push makes right, and at the end from every home, the last one made right
 * first, while the camera leans in. When the card needs its room the camera goes
 * over to it in place of jumping. None of it in calm motion, and no leaves in
 * "Extra clear". The parts come from the engine (pips-engine/feel/).
 */

import { createBurst } from 'pips-engine/feel/burst.js';
import { createCameraMoves } from 'pips-engine/feel/camera.js';

/** @typedef {import('../../contracts.js').Point} Point */
/** @typedef {{ hill: import('../../contracts.js').Hill, layout: import('../../contracts.js').Layout }} Made */

const COLOURS = ['#ffc93c', '#ff8a3d', '#8cc152', '#fff3d6'];
/** How much nearer the camera comes for the party. */
const LEAN = 1.06;
/** How far above the floor of a home the leaves start, and how far in front of it. */
const OVER = 0.45;
const AHEAD = 0.9;

/**
 * @param {any} root
 * @param {import('../../contracts.js').Engine} engine
 */
export function createPartyShow(root, engine) {
  const burst = createBurst({ parent: root, camera: engine.camera, shape: 'leaf', colours: COLOURS, pull: 4, most: 128 });
  const camera = createCameraMoves(engine.camera, () => engine);
  /** The homes that the last push made right. @type {number[]} */
  let latest = [];
  let clear = false;

  /** The middle of a home, in front of it. @returns {Point} */
  function homeAt({ hill, layout }, home) {
    const spots = hill.homes[home].spots.map((spot) => layout.spots[spot]);
    const x = spots.reduce((sum, [at]) => sum + at, 0) / spots.length;
    return [x, spots[0][1] + OVER, AHEAD];
  }

  return {
    /** @param {boolean} on */
    setExtraClear(on) {
      clear = on;
      if (on) burst.clear();
    },
    /** A push has made these homes right. @param {Made} made @param {number[]} homes @param {boolean} calm */
    closed(made, homes, calm) {
      latest = homes;
      if (calm || clear) return;
      burst.burst(homes.map((home) => homeAt(made, home)), { count: 14, size: 0.26, speed: 3.2, long: 0.9 });
    },
    /** The level is solved. @param {Made} made @param {boolean} calm */
    party(made, calm) {
      burst.clear();
      if (calm) return;
      const rest = made.hill.homes.map((_, home) => home).filter((home) => !latest.includes(home));
      if (!clear) burst.burst([...latest, ...rest].map((home) => homeAt(made, home)), { count: 16, size: 0.3, speed: 4, late: 0.16, long: 1.2 });
      camera.lean(LEAN);
    },
    /** `fit` puts the camera somewhere else: at once, or going there. @param {() => void} fit @param {boolean} glide */
    move(fit, glide) {
      if (glide) {
        camera.glide(fit);
        return;
      }
      camera.stop();
      fit();
    },
    /** Another picture: nothing flies, and the camera is where the fit put it. */
    clear() {
      burst.clear();
      camera.stop();
      latest = [];
    },
    get active() { return burst.active || camera.moving; },
    /** @param {number} dt */
    update(dt) {
      camera.update(dt);
      burst.update(dt);
    },
    dispose() {
      camera.stop();
      burst.dispose();
    },
  };
}
