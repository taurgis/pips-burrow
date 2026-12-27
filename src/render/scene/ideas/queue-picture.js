/**
 * @file The picture of the queue's goal, on the board above the hill: the hill with a lit lamp in
 * each tunnel, and Pip and the squirrel outside on the grass, one behind the other with paw prints
 * between them. So it says what has to come true: everybody at home, and these two outside. The
 * faces are drawn flat, told apart in grey by their outline: the fox's wide cheeks and big ears, the
 * squirrel's tufts and curled tail.
 */

import { Group } from 'three';
import { DETAIL } from '../../engine/geo.js';
import { solidMesh } from '../../places/hill.js';
import { plate, roundRect } from '../../places/shapes.js';
import { PICTURE } from '../goal-board.js';
import { oval, paw } from './queue-shapes.js';

/** @typedef {typeof import('../../engine/geo.js').DETAIL.high} Detail */

const DARK = '#3a2214';
const GRASS = '#5fa73c';
const GRASS_RIM = '#2f5a24';
const HILL = '#8d5a34';
const HOLE = '#2a1710';
const LAMP = '#ffd23e';
const FOX = '#f08a24';
const PALE = '#fff6e4';
const SCARF = '#2f9fc4';
/** The squirrel's colours are those of its figure (figures/squirrel.js). */
const SQUIRREL = '#d9602a';
const SQUIRREL_RIM = '#a2421a';
const BUSH = '#e47b36';
const TUFT = '#5f2410';

/** The layers of the picture, from the board to the front, each a little thicker than the one behind. */
const LAYER = [0.003, 0.006, 0.009, 0.012, PICTURE.depth];

/** @param {[number, number][]} points @param {number} layer @param {string} colour @param {Detail} detail */
const flat = (points, layer, colour, detail) => plate(points, { z0: layer ? LAYER[layer - 1] : 0, z1: LAYER[layer], detail }, colour);

/** The hill with two tunnels, each with a lamp that is lit. */
function hill(x, floor, detail) {
  const hump = /** @type {[number, number][]} */ ([[-0.47, 0], [-0.42, 0.3], [-0.26, 0.47], [0, 0.53], [0.26, 0.47], [0.42, 0.3], [0.47, 0]]);
  const parts = [flat(hump.map(([dx, dy]) => [x + dx, floor + dy]), 0, HILL, detail)];
  for (const y of [floor + 0.08, floor + 0.28]) {
    parts.push(
      flat(roundRect(x - 0.3, y, x + 0.3, y + 0.14, 0.07, detail), 1, HOLE, detail),
      flat(oval(x, y + 0.07, 0.062, 0.062, detail), 2, DARK, detail),
      flat(oval(x, y + 0.07, 0.048, 0.048, detail), 3, LAMP, detail),
    );
  }
  return parts;
}

/** Eyes and a nose on a muzzle, the same way for both. */
function face(x, y, detail) {
  return [
    flat(oval(x - 0.07, y + 0.015, 0.024, 0.03, detail), 3, DARK, detail),
    flat(oval(x + 0.07, y + 0.015, 0.024, 0.03, detail), 3, DARK, detail),
    flat(oval(x, y - 0.065, 0.028, 0.022, detail), 4, DARK, detail),
  ];
}

/** Pip: a wide fox face with big pointed ears, white cheeks and his scarf. */
export function pip(x, y, detail) {
  const head = /** @type {[number, number][]} */ ([[-0.2, -0.04], [-0.14, 0.09], [-0.17, 0.27], [-0.05, 0.14],
    [0.05, 0.14], [0.17, 0.27], [0.14, 0.09], [0.2, -0.04], [0.09, -0.13], [0, -0.155], [-0.09, -0.13]]);
  const cheeks = /** @type {[number, number][]} */ ([[-0.19, -0.043], [-0.07, -0.005], [0, -0.04], [0.07, -0.005], [0.19, -0.043], [0.08, -0.125], [0, -0.148], [-0.08, -0.125]]);
  return [
    flat(roundRect(x - 0.11, y - 0.22, x + 0.11, y - 0.14, 0.035, detail), 0, SCARF, detail),
    flat(head.map(([dx, dy]) => [x + dx, y + dy]), 1, FOX, detail),
    flat(cheeks.map(([dx, dy]) => [x + dx, y + dy]), 2, PALE, detail),
    ...face(x, y, detail),
  ];
}

/** The squirrel: a round head, small ears with dark tufts and a big curled tail behind. */
export function squirrel(x, y, detail) {
  const rim = /** @type {[number, number][]} */ ([[0.05, -0.22], [0.24, -0.21], [0.355, -0.08], [0.37, 0.085], [0.33, 0.205],
    [0.23, 0.282], [0.11, 0.282], [0.045, 0.215], [0.09, 0.13], [0.15, 0.118], [0.158, 0.03], [0.1, -0.085]]);
  const tail = /** @type {[number, number][]} */ ([[0.07, -0.2], [0.23, -0.19], [0.33, -0.07], [0.345, 0.08], [0.31, 0.19],
    [0.22, 0.26], [0.12, 0.26], [0.07, 0.21], [0.11, 0.15], [0.175, 0.14], [0.183, 0.03], [0.12, -0.09]]);
  const place = (/** @type {[number, number][]} */ points) => points.map(([dx, dy]) => /** @type {[number, number]} */ ([x + dx, y + dy]));
  const ear = (/** @type {number} */ side) => [
    flat([[x + side * 0.14, y + 0.07], [x + side * 0.13, y + 0.2], [x + side * 0.03, y + 0.13]], 1, SQUIRREL, detail),
    flat([[x + side * 0.15, y + 0.17], [x + side * 0.15, y + 0.27], [x + side * 0.095, y + 0.185]], 2, TUFT, detail),
  ];
  return [
    flat(place(rim), 0, SQUIRREL_RIM, detail),
    // Proud of its rim, but still behind the head.
    plate(place(tail), { z0: LAYER[0], z1: (LAYER[0] + LAYER[1]) / 2, detail }, BUSH),
    flat(oval(x, y, 0.155, 0.145, detail), 1, SQUIRREL, detail),
    ...ear(-1), ...ear(1),
    flat(oval(x, y - 0.065, 0.1, 0.062, detail), 2, PALE, detail),
    ...face(x, y, detail),
  ];
}

/** @type {NonNullable<import('./index.js').BoardIdea['goal']>} */
export function queuePicture(level, preset) {
  const detail = DETAIL[preset];
  const floor = -PICTURE.height / 2;
  const grass = floor + 0.07;
  const parts = [
    flat(roundRect(-PICTURE.width / 2 + 0.02, floor, PICTURE.width / 2 - 0.02, grass, 0.035, detail), 1, GRASS_RIM, detail),
    flat(roundRect(-PICTURE.width / 2 + 0.035, floor + 0.012, PICTURE.width / 2 - 0.035, grass - 0.012, 0.024, detail), 2, GRASS, detail),
    ...hill(-0.6, grass, detail),
    ...pip(0.1, grass + 0.23, detail),
    ...paw(0.38, grass + 0.04, 0.06, DARK, LAYER[3], detail),
    ...paw(0.52, grass + 0.04, 0.06, DARK, LAYER[3], detail),
    ...squirrel(0.72, grass + 0.21, detail),
  ];
  const object = new Group();
  object.name = 'queue picture';
  object.add(solidMesh(parts, 'queue picture flats', false));
  return { object, dispose() {} };
}
