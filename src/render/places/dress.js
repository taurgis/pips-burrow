/**
 * @file How one level's hill differs from the next. `lookOf` follows from the
 * level's number alone, so a level always looks the same, and neighbours differ
 * in what a child sees first: the shape of the top of the mound, the colour of
 * the grass, the one big thing on top and the kind of flower. `dressParts` puts
 * them on the hill and beside it, outside the rooms that stay free
 * (`anchors.js`).
 *
 * A place (meadow.js) brings `tints` (colours), `landmarks` and `blooms`.
 */

import { PARTS, partOf } from '../../shared/campaign.js';
import { DETAIL } from '../engine/geo.js';
import { WALL_Z } from './anchors.js';
import { rowsOf, topAt } from './hill.js';
import { ball, between, blade, random } from './shapes.js';

/** @typedef {import('../../contracts.js').Layout} Layout */

const CROWN_SHAPES = /** @type {const} */ (['dome', 'peak', 'twin', 'flat', 'lean']);

/**
 * @typedef {object} Look
 * @property {typeof CROWN_SHAPES[number]} crown the shape of the top of the mound
 * @property {1|-1} flip which side the shape and the landmark lean to
 * @property {-1|0|1} hump a small hill behind the left or the right side, or none
 * @property {number} landmark which thing stands on top
 * @property {number} bloom which flower grows here
 * @property {number} tint which colours hill and grass have
 * @property {number} far which mark stands far off
 * @property {number} hour 0 at the first level of a place, 1 at its last
 * @property {(n: number) => () => number} random numbers of this level, the same every time
 * @property {any} colours the tint itself
 * @property {boolean} [relief] the place paints depth on the hill itself (`relief.js`)
 * @property {'flowers'|'berries'|'ferns'|'reeds'|'hips'|'foxgloves'|'roses'} [shrub] what grows behind a side of a hill with relief
 */

/** How far a level is on its way through its place, from 0 to 1. */
function hourOf(level) {
  const first = PARTS.indexOf(level.place) * 10 + 1;
  const count = PARTS.filter((place) => place === level.place).length * 10;
  if (first < 1 || count < 2) return 0;
  return Math.max(0, Math.min(1, (level.id - first) / (count - 1)));
}

/** @returns {Look} */
export function lookOf(level, place) {
  const n = level.id - 1;
  const part = partOf(level.id) - 1;
  const tint = (n + Math.floor(n / 3)) % place.tints.length;
  return {
    crown: CROWN_SHAPES[(n + Math.floor(n / CROWN_SHAPES.length)) % CROWN_SHAPES.length],
    flip: (n + Math.floor(n / 4)) % 2 ? -1 : 1,
    hump: /** @type {-1|0|1} */ (((n + 2 * part) % 3) - 1),
    landmark: (n + 3 * part) % place.landmarks.length,
    bloom: (n + part) % place.blooms.length,
    tint,
    far: (n + 2 * part) % place.farMarks.length,
    hour: hourOf(level),
    random: (step) => random(level.id * 31 + step),
    colours: place.tints[tint],
  };
}

/** The columns of the shafts, where nothing may grow that a ladder or a gate needs. */
function shafts(layout) {
  return layout.hill.ways.flatMap((way, i) => (way.kind === 'shaft' ? [layout.mouths[i][0][0]] : []));
}

const clearOf = (columns, x, room) => columns.every((column) => Math.abs(x - column) > room);

/** The first of some tries that stands free of the shafts, else the last. */
function free(columns, room, tries) {
  return tries.find((x) => clearOf(columns, x, room)) ?? tries[tries.length - 1];
}

/**
 * What grows on top: the landmark, flowers along the turf, and two buds that open
 * at a tap (`living.js` makes them).
 */
function crownParts(layout, place, look, line, shape, detail) {
  const rnd = look.random(11);
  const columns = shafts(layout);
  const parts = [];
  const solid = [];
  const { middle, half } = shape;
  const at = free(columns, 0.8, [0.42, -0.42, 0.62, -0.62, 0.2].map((share) => middle + share * look.flip * half));
  const landmark = place.landmarks[look.landmark];
  solid.push(...landmark.shapes([at, topAt(line, at) - 0.05, -0.7], rnd, detail, look.colours));
  const bloom = place.blooms[look.bloom];
  const spread = [-0.92, -0.7, -0.45, -0.2, 0.05, 0.3, 0.68, 0.9];
  // Nothing grows in front of the board of a goal.
  const behindBoard = layout.board ? layout.board[1][0] + 0.15 : -1;
  for (const share of spread) {
    const x = middle + share * half + between(rnd, -0.08, 0.08);
    if (Math.abs(x - at) < 0.45 || !clearOf(columns, x, 0.6) || Math.abs(x) < behindBoard) continue;
    const size = between(rnd, 0.65, 0.95);
    parts.push(...bloom.shapes([x, topAt(line, x) - 0.04, -0.56 + between(rnd, -0.08, 0.04)], size, rnd, detail));
  }
  const buds = [-0.58, 0.55].map((share) => {
    const x = free(columns, 0.6, [share, share * 0.5, share * 1.2].map((k) => middle + k * look.flip * half));
    // With a board in the way the bud sits on top of the board, its petals clear of it.
    if (layout.board && Math.abs(x) < behindBoard) {
      return /** @type {[number, number, number]} */ ([Math.sign(x || share) * (layout.board[1][0] - 0.2), layout.board[1][1] + 0.2, -0.55]);
    }
    return /** @type {[number, number, number]} */ ([x, topAt(line, x) + 0.16, -0.5]);
  });
  return { parts, solid, buds, landmarkX: at };
}

/** Flowers, stones and grass at the foot of the cut face, behind the walkers. */
function footParts(layout, place, look, shape, detail) {
  const rnd = look.random(13);
  const columns = shafts(layout);
  const parts = [];
  const solid = [];
  /** x, z and radius of every stone. */
  const stones = /** @type {[number, number, number][]} */ ([]);
  const { lawn } = layout;
  const rows = rowsOf(layout);
  const low = rows[rows.length - 1];
  const bloom = place.blooms[look.bloom];
  const width = low.right - low.left;
  const count = Math.round(width * [0.9, 1.7, 2][detail.level]);
  for (let i = 0; i < count; i += 1) {
    const x = low.left + (width * (i + between(rnd, 0.15, 0.85))) / count;
    if (!clearOf(columns, x, 0.85)) continue;
    const z = between(rnd, WALL_Z + 0.2, 0.15);
    const what = rnd();
    if (what < 0.55) parts.push(...bloom.shapes([x, lawn, z], between(rnd, 1, 1.45), rnd, detail));
    else if (what < 0.8) parts.push(...tuft([x, lawn, z], between(rnd, 0.3, 0.55), rnd, look, detail));
    else {
      const radius = between(rnd, 0.14, 0.26);
      stones.push([x, z, radius]);
      solid.push(...stone([x, lawn, z], radius, rnd, look, detail));
    }
  }
  // Grass where the foot of the mound meets the lawn.
  for (const x of [shape.knots[0][0] - 0.1, shape.knots[shape.knots.length - 1][0] + 0.1]) {
    parts.push(...tuft([x, lawn, -0.4], 0.38, rnd, look, detail), ...tuft([x + 0.2, lawn, -0.55], 0.3, rnd, look, detail));
  }
  return { parts, solid, stones };
}

/** A clump of grass. */
function tuft([x, y, z], height, rnd, look, detail) {
  const count = detail.level ? 5 : 3;
  return Array.from({ length: count }, (_, i) => {
    const share = i / (count - 1) - 0.5;
    return blade([x + share * 0.14, y, z + between(rnd, -0.03, 0.03)], height * between(rnd, 0.7, 1.1),
      share * height * 0.55 + between(rnd, -0.04, 0.04), look.colours.grass.blade, detail);
  });
}

/** A smooth stone, half in the grass. */
function stone([x, y, z], radius, rnd, look, detail) {
  const { stone: spec } = look.colours;
  const parts = [ball([x, y + radius * 0.45, z], [radius, radius * 0.65, radius * 0.8], spec, detail, 'mid')];
  if (rnd() < 0.5) parts.push(ball([x + radius * 1.1, y + radius * 0.25, z + 0.04], [radius * 0.5, radius * 0.38, radius * 0.45], spec, detail));
  return parts;
}

/**
 * Beside the mushrooms and far in front, where nobody walks: a flower patch at
 * each side, and small things on the near grass.
 */
function lawnParts(layout, place, look, detail) {
  const rnd = look.random(17);
  const parts = [];
  const solid = [];
  const stones = /** @type {[number, number, number][]} */ ([]);
  const { lawn, springs } = layout;
  const bloom = place.blooms[look.bloom];
  const other = place.blooms[(look.bloom + 2) % place.blooms.length];
  const edge = springs[1][0] + 0.85;
  for (const side of [-1, 1]) {
    const count = [2, 5, 6][detail.level];
    for (let i = 0; i < count; i += 1) {
      const x = side * (edge + between(rnd, 0, 1.5));
      const z = between(rnd, -0.3, 1.9);
      const kind = i % 3 === 2 ? other : bloom;
      parts.push(...kind.shapes([x, lawn, z], between(rnd, 0.7, 1.1), rnd, detail));
    }
    parts.push(...tuft([side * (edge + between(rnd, 0.2, 1.3)), lawn, between(rnd, 0, 1.4)], 0.4, rnd, look, detail));
    const [x, z, radius] = [side * (edge + between(rnd, 0.1, 1.2)), between(rnd, 0.4, 2), between(rnd, 0.12, 0.22)];
    stones.push([x, z, radius]);
    solid.push(...stone([x, lawn, z], radius, rnd, look, detail));
  }
  // Low enough to hide no foot: see anchors.js.
  const front = springs[1][0] + 0.4;
  for (let i = 0; i < 9; i += 1) {
    const x = between(rnd, -front - 1, front + 1);
    const z = between(rnd, 3, 4.6);
    parts.push(ball([x, lawn + 0.02, z], [0.06, 0.035, 0.05], i % 2 ? look.colours.stone : look.colours.petal, detail, 'tiny'));
    if (i % 3 === 0) parts.push(blade([x + 0.2, lawn, z], 0.1, 0.03, look.colours.grass.blade, detail));
  }
  return { parts, solid, stones };
}

/**
 * All that this level adds to its hill.
 * @param {Layout} layout @param {any} place @param {Look} look
 * @param {{ line: [number, number][], shape: any }} hill from `hillParts`
 * @param {import('../../contracts.js').QualityPreset} preset
 */
export function dressParts(layout, place, look, { line, shape }, preset) {
  const detail = DETAIL[preset];
  const crown = crownParts(layout, place, look, line, shape, detail);
  const foot = footParts(layout, place, look, shape, detail);
  const lawn = lawnParts(layout, place, look, detail);
  return {
    /** Small things, without an ink line. */
    parts: [...crown.parts, ...foot.parts, ...lawn.parts],
    /** What is big enough for a line. */
    solid: [...crown.solid, ...foot.solid, ...lawn.solid],
    /** x, z and radius of the stones on the grass. */
    stones: [...foot.stones, ...lawn.stones],
    buds: crown.buds,
    landmarkX: crown.landmarkX,
  };
}
