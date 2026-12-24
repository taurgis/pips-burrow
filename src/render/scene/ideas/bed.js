/**
 * @file Pip goes to sleep (docs/design.md section 4): a small bed with a paw on the blanket.
 *
 * - A headboard and a pillow against the back wall, inside the block that `shared/layout.js` gives.
 * - The end of the blanket hangs over the face of the floor, with the paw on it.
 * - When Pip lies there, the blanket comes up over its lap with `pose.k`, and goes down with it.
 *   It stays in front of everything of Pip below its edge, which its test measures.
 *
 * The board above the hill shows Pip asleep in that bed under the moon.
 */

import { BufferAttribute, BufferGeometry, Group, Shape, ShapeGeometry, Vector2 } from 'three';
import { crewOf } from '../../../shared/hill.js';
import { DETAIL, paint } from '../../engine/geo.js';
import { solidMesh } from '../../places/hill.js';
import { roundRect } from '../../places/shapes.js';
import { WALL_Z } from '../../places/anchors.js';

/** @typedef {import('../../../contracts.js').Level} Level */
/** @typedef {import('../../../contracts.js').Layout} Layout */

/** Half the width of the bed; a place is 1.04 wide. */
const HALF = 0.44;
/** How high the headboard stands (its block is 0.45). */
const HEAD = 0.445;
/** How high the blanket comes, and how far to the front its foot and its edge are. */
export const UP = 0.4;
const FOOT_Z = 0.458;
const EDGE_Z = 0.36;
/** The face of a floor; a floor reaches to 0.46. */
const FACE = 0.4605;

const DARK = '#2a1a0d';
const WOOD = '#a86a34';
const PILLOW = '#fffaf0';
const BLANKET = '#4f74d9';
const FOLD = '#f4ecff';
const PAW = '#fff3cf';
const FUR = '#f08a3c';
const MUZZLE = '#fff6e6';
const SKY = '#2f3b73';
const MOON = '#ffe58a';

/** A circle as points. */
const circle = (cx, cy, r, count) => Array.from({ length: count }, (_, i) => /** @type {[number, number]} */ (
  [cx + Math.cos((i / count) * Math.PI * 2) * r, cy + Math.sin((i / count) * Math.PI * 2) * r]));

/** A flat shape that faces the front, in the plane `z`: nothing here is ever seen from the side. */
function face(points, z, colour) {
  const geometry = new ShapeGeometry(new Shape(points.map(([x, y]) => new Vector2(x, y))), 1);
  geometry.deleteAttribute('uv');
  geometry.translate(0, 0, z);
  return paint(geometry, colour);
}

/** A paw print: a pad with four toes, `size` high, its middle at [x, y] in the plane `z`. */
function paw(x, y, size, z, colour, detail) {
  const count = 7 + detail.level * 3;
  const pad = circle(x, y - size * 0.16, size * 0.27, count).map(([px, py]) => /** @type {[number, number]} */ (
    [x + (px - x) * 1.2, py]));
  const toes = [[-0.36, 0.1], [-0.13, 0.31], [0.13, 0.31], [0.36, 0.1]]
    .map(([u, v]) => face(circle(x + u * size, y + v * size, size * 0.125, count), z, colour));
  return [face(pad, z, colour), ...toes];
}

/** A plate with a dark rim round it, so that it also reads in grey. */
function rimmed([x0, y0, x1, y1], radius, z, colour, detail, rim = 0.022) {
  return [
    face(roundRect(x0 - rim, y0 - rim, x1 + rim, y1 + rim, radius + rim, detail), z - 0.0008, DARK),
    face(roundRect(x0, y0, x1, y1, radius, detail), z, colour),
  ];
}

/** The headboard and the pillow, against the back wall and no thicker than their block. */
function headboard(x, floor, thick, detail) {
  const z = (share) => WALL_Z + thick * share;
  const parts = [
    ...rimmed([x - HALF + 0.07, floor + 0.02, x + HALF - 0.07, floor + HEAD - 0.07], 0.13, z(0.5), WOOD, detail),
    ...rimmed([x - HALF + 0.12, floor + 0.05, x + HALF - 0.12, floor + 0.2], 0.07, z(0.75), PILLOW, detail),
    ...paw(x, floor + 0.28, 0.13, z(0.8), PAW, detail),
  ];
  for (const side of [-1, 1]) {
    const post = x + side * (HALF - 0.045);
    parts.push(...rimmed([post - 0.03, floor + 0.016, post + 0.03, floor + HEAD - 0.07], 0.02, z(0.95), WOOD, detail, 0.015));
    parts.push(face(circle(post, floor + HEAD - 0.052, 0.052, 8 + detail.level * 3), z(0.97), DARK),
      face(circle(post, floor + HEAD - 0.052, 0.036, 8 + detail.level * 3), z(1), WOOD));
  }
  return parts;
}

/** The end of the bed over the face of the floor: the sheet, the blanket with its scallops, the paw. */
function flap(x, floor, detail) {
  const hem = 6;
  const low = floor - 0.25;
  /** The lower edge, from left to right. */
  const scallops = Array.from({ length: hem * 4 + 1 }, (_, i) => {
    const u = i / (hem * 4);
    return /** @type {[number, number]} */ ([x - HALF + u * HALF * 2, low - Math.abs(Math.sin(u * hem * Math.PI)) * 0.03]);
  });
  const shape = /** @type {[number, number][]} */ ([...scallops, [x + HALF, floor - 0.04], [x - HALF, floor - 0.04]]);
  const rim = /** @type {[number, number][]} */ ([...scallops.map(([px, py]) => [px, py - 0.022]),
    [x + HALF + 0.022, floor - 0.04], [x - HALF - 0.022, floor - 0.04]]);
  return [
    face(rim, FACE + 0.001, DARK),
    face(shape, FACE + 0.002, BLANKET),
    ...rimmed([x - HALF, floor - 0.05, x + HALF, floor - 0.004], 0.015, FACE + 0.0036, FOLD, detail, 0.008),
    ...paw(x, floor - 0.155, 0.15, FACE + 0.004, PAW, detail),
  ];
}

/** How far to the front the blanket is at a height over the floor. */
export const blanketZ = (/** @type {number} */ y) => FOOT_Z - (FOOT_Z - EDGE_Z) * (Math.max(0, y) / UP) ** 1.5;

/** One band of the blanket, from `low` to `high`, `half` wide, `lift` in front of its cloth. */
function band(low, high, half, lift, colour, steps) {
  const at = [];
  const index = [];
  for (let i = 0; i <= steps; i += 1) {
    const y = low + ((high - low) * i) / steps;
    // the edge of the cloth is rounded at its two corners
    const in_ = y > UP - 0.08 ? (1 - Math.sqrt(Math.max(0, 1 - ((y - UP + 0.08) / 0.08) ** 2))) * 0.08 : 0;
    at.push(-half + in_, y, blanketZ(y) + lift, half - in_, y, blanketZ(y) + lift);
    if (i < steps) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(at), 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return paint(geometry, colour);
}

/** The blanket pulled up, drawn round [0, 0, 0]: its foot on the floor under the middle of the place. */
function blanket(detail) {
  const steps = 2 + detail.level * 2;
  const paws = [-0.0008, 0].map((z) => z + blanketZ(0.15) + 0.003);
  return solidMesh([
    band(0, UP, HALF, -0.0016, DARK, steps * 2),
    band(0.012, UP - 0.09, HALF - 0.022, 0, BLANKET, steps),
    band(UP - 0.09, UP - 0.022, HALF - 0.026, 0.0004, FOLD, steps),
    ...paw(0, 0.15, 0.17, paws[1], PAW, detail),
  ], 'bed blanket', false);
}

/** The board above the hill: Pip asleep on the pillow, a paw on the blanket, and the moon. */
function picture(preset) {
  const detail = DETAIL[preset];
  const count = 10 + detail.level * 6;
  const oval = (cx, cy, rx, ry, z, colour) => face(circle(0, 0, 1, count).map(([px, py]) => [cx + px * rx, cy + py * ry]), z, colour);
  const parts = [
    face(roundRect(-1.02, -0.28, 1.02, 0.28, 0.1, detail), 0.002, SKY),
    // the bed: its head and foot, the mattress
    ...rimmed([-0.82, -0.2, -0.7, 0.17], 0.05, 0.005, WOOD, detail),
    ...rimmed([0.28, -0.2, 0.37, 0.02], 0.04, 0.005, WOOD, detail),
    ...rimmed([-0.72, -0.16, 0.3, -0.08], 0.03, 0.006, WOOD, detail),
    ...rimmed([-0.69, -0.085, -0.3, 0.02], 0.05, 0.007, PILLOW, detail),
    // Pip's head on the pillow, ears up and eyes closed
    face([[-0.64, 0.08], [-0.66, 0.24], [-0.52, 0.16]], 0.0086, DARK),
    face([[-0.6, 0.11], [-0.635, 0.21], [-0.545, 0.155]], 0.0092, FUR),
    face([[-0.45, 0.16], [-0.33, 0.25], [-0.33, 0.09]], 0.0086, DARK),
    face([[-0.425, 0.16], [-0.35, 0.215], [-0.35, 0.12]], 0.0092, FUR),
    oval(-0.48, 0.055, 0.175, 0.15, 0.0095, DARK),
    oval(-0.48, 0.055, 0.155, 0.13, 0.01, FUR),
    oval(-0.45, 0.01, 0.105, 0.072, 0.0105, MUZZLE),
    oval(-0.43, 0.03, 0.028, 0.022, 0.011, DARK),
    // the blanket over it, with the paw
    ...rimmed([-0.34, -0.12, 0.29, 0.05], 0.075, 0.0125, BLANKET, detail),
    ...rimmed([-0.34, -0.12, -0.27, 0.06], 0.03, 0.0135, FOLD, detail, 0.01),
    ...paw(0.03, -0.035, 0.15, 0.0145, PAW, detail),
    // the moon and two stars
    oval(0.68, 0.06, 0.16, 0.16, 0.006, MOON),
    oval(0.755, 0.105, 0.135, 0.135, 0.007, SKY),
    oval(0.9, -0.13, 0.028, 0.028, 0.008, MOON),
    oval(0.46, 0.17, 0.022, 0.022, 0.008, MOON),
  ];
  // closed eyes: two little arcs that hang down
  for (const eye of [-0.535, -0.4]) {
    const arc = Array.from({ length: 7 }, (_, i) => /** @type {[number, number]} */ (
      [eye - 0.034 + (i * 0.068) / 6, 0.088 - Math.sin((i / 6) * Math.PI) * 0.026]));
    parts.push(face([...arc, ...arc.map(([x, y]) => /** @type {[number, number]} */ ([x, y - 0.016])).reverse()], 0.0115, DARK));
  }
  const object = solidMesh(parts, 'bed picture', false);
  return { object, dispose() {} };
}

/** @type {import('./index.js').BoardIdea} */
export const bed = {
  name: 'bed',
  uses: (/** @type {Level} */ level) => !!level.bed,
  goal: (level, preset) => picture(preset),
  props(level, layout, preset, acts) {
    const detail = DETAIL[preset];
    const spot = /** @type {number} */ (layout.hill.bed);
    const [x, floor] = layout.spots[spot];
    const pip = crewOf(level).findIndex((figure) => figure.animal === 'pip');
    const row = layout.hill.at[spot][0];
    const shaft = (level.shafts ?? []).includes(layout.hill.at[spot][1]);

    const object = new Group();
    object.name = 'bed';
    // With a ladder behind it the headboard is as thin as the ladder, and there is a lid where the floor was.
    const parts = headboard(x, floor, shaft ? 0.02 : 0.06, detail);
    if (!shaft) parts.push(...flap(x, floor, detail));
    object.add(solidMesh(parts, 'bed wood', false));
    const cover = blanket(detail);
    cover.position.set(x, floor, 0);
    cover.visible = false;
    object.add(cover);
    /** Pip is nodding off beside the bed. */
    let sleepy = false;

    return {
      object,
      update(now) {
        const pose = now.poses.get(pip);
        const there = pose?.how === 'nest' && Math.abs(pose.x - x) < 0.05 && Math.abs(pose.y - floor) < 0.05;
        const up = there ? Math.min(1, Math.max(0, pose.k)) : 0;
        const k = up * up * (3 - 2 * up);
        cover.visible = k > 0.001;
        cover.scale.y = Math.max(0.001, k);
      },
      turn(turn, story) {
        const [from, to] = story.backwards ? [turn.state, turn.before] : [turn.before, turn.state];
        if (sleepy) acts.pip(/** @type {any} */ (null));
        sleepy = false;
        // Near its bed, and not in it: it yawns.
        const near = to.spots.indexOf(pip);
        if (near < 0 || near === spot || layout.hill.at[near][0] !== row || from.spots[near] === pip) return;
        story.at(Math.max(0, story.end - 0.05), () => {
          sleepy = true;
          acts.pip('tired');
        });
      },
      dispose() {},
    };
  },
};
