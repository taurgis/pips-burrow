/**
 * The board without a screen, for its tests: an engine with a camera and a scene
 * and no renderer, a clock that is stepped by hand, and where the figures on the
 * scene stand.
 */
import { PerspectiveCamera, Scene } from 'three';
import { createBoard } from '../../../src/render/scene/BoardScene.js';
import { PIP_LIFT } from '../../../src/render/scene/cast.js';
import { placeFor } from '../../../src/render/places/index.js';
import { PIP_SIZE } from '../../../src/render/travel/gaits/pip.js';

/** Seconds of one picture. */
export const FRAME = 1 / 30;

/** @param {number} [width] @param {number} [height] @param {'high'|'balanced'|'saver'} [preset] */
export function engine(width = 375, height = 667, preset = 'balanced') {
  const camera = new PerspectiveCamera(22, width / height, 1, 200);
  return {
    scene: new Scene(), camera, preset, width, height,
    canvas: { getBoundingClientRect: () => ({ left: 0, top: 0, width, height }) },
    setBackground() {}, setQuality() {},
  };
}

export const resolved = async (promise) => {
  let done = false;
  promise.then(() => { done = true; });
  await new Promise((resolve) => { setImmediate(resolve); });
  return done;
};

/** A board with a level on it; what goes wrong in it is kept and not thrown. */
export function stage(level, state, stageEngine = engine()) {
  const reports = [];
  const board = createBoard(/** @type {any} */ (stageEngine), { report: (error) => reports.push(error) });
  board.load(level, state, placeFor(level.place));
  return { board, reports, scene: stageEngine.scene };
}

/** Pictures until `seconds` are over. */
export function run(board, seconds, frame = FRAME) {
  for (let t = 0; t < seconds; t += frame) board.update(frame);
}

/** Where everybody on the scene stands, by their number: `[x, y, z, turn]`. */
export function standing(scene, crew) {
  const bones = scene.getObjectByName('animals').children.filter((child) => child.isBone);
  const holder = scene.getObjectByName('pip holder');
  const places = new Map();
  let next = 0;
  crew.forEach((figure, id) => {
    if (figure.animal === 'pip') {
      const { position, rotation } = holder.children[0];
      places.set(id, [position.x * PIP_SIZE, position.y * PIP_SIZE, position.z * PIP_SIZE, rotation.y]);
    } else {
      const { position, rotation } = bones[next];
      next += 1;
      places.set(id, [position.x, position.y, position.z, rotation.y]);
    }
  });
  return places;
}

/** The same numbers as a state says they should be. Pip in the open stands a hair higher (cast.js). */
export function meant(layout, state, crew) {
  const places = new Map();
  state.spots.forEach((id, spot) => places.set(id, [...layout.spots[spot], 0]));
  state.out.forEach((id, place) => {
    const [x, y, z] = layout.outside[place];
    places.set(id, [x, crew[id].animal === 'pip' ? y + PIP_LIFT : y, z, 0]);
  });
  return places;
}

/** A small seeded chance, so that a failure can be played again. */
export function chance(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
