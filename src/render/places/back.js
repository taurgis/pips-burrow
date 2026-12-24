/**
 * @file What stands behind the cut face of a hill: the grass back of the mound,
 * and a small hill behind one side of it. In a place with `relief` they are
 * round and leafy: the small hill is a bush, and the back gets a lit edge and
 * clumps of grass.
 */

import { BufferAttribute, BufferGeometry, Color, Shape, ShapeGeometry, Vector2 } from 'three';
import { paint } from '../engine/geo.js';
import { between, blend, plate, random, ribbon, smoothLine } from './shapes.js';

/** @typedef {[number, number][]} Line */

/** The grass of the mound as a rounded thing: light towards the sun, dark on the far side. */
function roundedGrass(grass, shape) {
  const lit = blend(grass.lip, '#ffffff', 0.04);
  const mid = blend(grass.mound, grass.lip, 0.1);
  const low = blend(grass.mound, '#1f4630', 0.55);
  return (x, y, z, nx, ny, nz, out) => {
    const side = Math.max(-1, Math.min(1, (x - shape.middle) / (shape.half + 0.3)));
    out.copy(mid).lerp(side < 0 ? lit : low, Math.abs(side));
    if (ny > 0.35) out.lerp(lit, (ny - 0.35) * 0.6);
  };
}

/** The outline of the grass behind the cut: a little wider and higher. @param {Line} line */
const grownFrom = (line, shape) => /** @type {Line} */ (line.map(([x, y], i) => (
  [x + (x - shape.middle >= 0 ? 0.26 : -0.26), i === 0 || i === line.length - 1 ? y : y + 0.24])));

/**
 * The grass back of the mound. With relief only High, which draws an ink line
 * round it, needs its thickness: from the front the rest is never seen.
 * @param {Line} line the outline of the cut
 */
export function backOf(line, shape, grass, relief, detail) {
  const grown = grownFrom(line, shape);
  if (!relief) {
    return plate(grown, { z0: -1.35, z1: -1.0, bevel: 0.08, detail }, { dark: blend(grass.mound, '#2f5a3a', 0.35), light: grass.mound });
  }
  if (detail.level > 1) return plate(grown, { z0: -1.35, z1: -1.0, bevel: 0.08, detail }, roundedGrass(grass, shape));
  const front = new ShapeGeometry(new Shape(grown.map(([x, y]) => new Vector2(x, y))));
  front.deleteAttribute('uv');
  front.translate(0, 0, -1.0);
  return paint(front, roundedGrass(grass, shape));
}

/**
 * What makes the strip of grass round the cut a slope: dark in the corner
 * against the earth, light on its shoulder, and clumps of leaves on it.
 * @param {Line} line
 */
export function backSlope(line, shape, grass, detail) {
  const grown = grownFrom(line, shape);
  const at = line.map((_, i) => i).filter((i) => detail.level > 1 || i % 2 === 0 || i === line.length - 1);
  const corner = blend(grass.mound, '#0f2f1c', 0.5);
  const shoulder = blend(grass.lip, '#fbffd0', 0.3);
  const bank = blend(grass.mound, '#1f4630', 0.45);
  // The right side is in shade, but never so much that it goes flat.
  const lit = (x) => Math.max(0.45, Math.min(1, 0.6 - (x - shape.middle) / (shape.half * 1.4)));
  const row = (share, wave, colourAt) => {
    const points = at.map((i, n) => {
      const k = share + (n % 2 ? wave : -wave);
      return [line[i][0] + (grown[i][0] - line[i][0]) * k, line[i][1] + (grown[i][1] - line[i][1]) * k, -0.985];
    });
    return { points, colours: points.map(([x], n) => colourAt(x, n)) };
  };
  const rows = [
    row(0, 0, () => corner),
    row(0.55, 0.16, (x, n) => bank.clone().lerp(shoulder, lit(x) * (n % 2 ? 1 : 0.6))),
  ];
  if (detail.level) rows.push(row(0.9, 0, (x) => bank.clone().lerp(shoulder, lit(x) * 0.45)));
  const parts = [ribbon(rows, [0, 0, 1])];
  // Battery saver keeps the strip alone: its hills have no corners to spare.
  if (!detail.level) return parts;
  const rnd = random(61);
  for (let n = 2; n < at.length - 2; n += 3) {
    const i = at[n];
    const share = between(rnd, 0.35, 0.6);
    const [x, y] = [0, 1].map((axis) => line[i][axis] + (grown[i][axis] - line[i][axis]) * share);
    // Its leaves lean away from the hill, the more the further down the side.
    const out = Math.max(-1, Math.min(1, (x - shape.middle) / shape.half));
    parts.push(clump(x, y, between(rnd, 0.17, 0.27), out * 0.6,
      [blend(bank, corner, 0.5), blend(bank, shoulder, 0.3 + lit(x) * 0.4), blend(bank, shoulder, 0.55 + lit(x) * 0.45)]));
  }
  return parts;
}

/** A clump of grass as four flat points: its shade, and three leaves, one before the other. */
function clump(x, y, size, lean, [shade, mid, light]) {
  const position = [];
  const colour = [];
  const leaf = (dx, wide, tip, high, z, { r, g, b }) => {
    position.push(x + dx - wide, y - 0.02, z, x + dx + wide, y - 0.02, z, x + dx + (tip + lean * high) * size, y + high * size, z);
    colour.push(r, g, b, r, g, b, r, g, b);
  };
  leaf(0.03, size * 0.55, 0.15, 0.6, -0.982, shade);
  leaf(-0.04, size * 0.22, -0.55, 0.8, -0.979, mid);
  leaf(0.05, size * 0.2, 0.55, 0.7, -0.978, mid);
  leaf(0, size * 0.24, 0.04, 1.1, -0.977, light);
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(position.map((_, i) => (i % 3 === 2 ? 1 : 0))), 3));
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(colour), 3));
  geometry.setAttribute('tint', new BufferAttribute(new Float32Array(position.length / 3), 1));
  geometry.setIndex([...Array(position.length / 3).keys()]);
  return geometry;
}

/** A small hill behind one side of the big one, as a flat shape. */
export function hump(shape, look, lawn, detail) {
  const way = look.hump;
  const edge = way > 0 ? shape.knots[0][0] : -shape.knots[shape.knots.length - 1][0];
  const x = (v) => way * (edge + v);
  const line = smoothLine([[x(1.9), lawn - 0.1], [x(1.6), lawn + 1.3], [x(0.9), lawn + 2.35], [x(0.2), lawn + 2.55], [x(-0.9), lawn + 1.7]],
    detail.level ? 20 : 10);
  return plate([...line, [x(-0.9), lawn - 0.1]], { z0: -1.9, z1: -1.55, bevel: 0.08, detail }, {
    dark: blend(look.colours.grass.mound, '#2f5a3a', 0.45), light: blend(look.colours.grass.mound, '#2f5a3a', 0.05),
  });
}

/**
 * Where the clumps of the meadow's bush are: how far out, how high above the
 * grass, how big. From the back to the front.
 */
const CLUMPS = [
  [0.25, 2.18, 0.36], [0.7, 2.14, 0.3],
  [-0.1, 1.72, 0.4], [0.5, 1.74, 0.45], [1.08, 1.62, 0.36],
  [-0.2, 1.14, 0.42], [0.4, 1.2, 0.44], [1.0, 1.08, 0.46], [1.5, 0.95, 0.34],
  [0.05, 0.56, 0.46], [0.68, 0.6, 0.44], [1.32, 0.5, 0.45], [1.78, 0.34, 0.3],
];

/**
 * A round clump of leaves seen from the front: a rim of points, and normals that
 * go round, so that each catches the light by itself.
 */
function tuftOfLeaves([cx, cy, cz], r, colourOf, points, turn, [inner, outer] = [0.9, 1.08]) {
  const position = [cx - r * 0.12, cy + r * 0.12, cz + r * 0.3];
  const normal = [0, 0, 1];
  const colour = [];
  const paintOf = (nx, ny) => {
    const { r: red, g, b } = colourOf(cy + ny * r, -nx * 0.3 + ny * 0.55);
    colour.push(red, g, b);
  };
  paintOf(-0.2, 0.35);
  for (let i = 0; i < points; i += 1) {
    const at = (i / points) * Math.PI * 2 + turn;
    const out = i % 2 ? inner : outer;
    const [c, q] = [Math.cos(at), Math.sin(at)];
    position.push(cx + c * r * out, cy + q * r * out * 0.9, cz);
    normal.push(c * 0.75, q * 0.75, 0.66);
    paintOf(c, q);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(normal), 3));
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(colour), 3));
  geometry.setAttribute('tint', new BufferAttribute(new Float32Array(position.length / 3), 1));
  geometry.setIndex(Array.from({ length: points }, (_, i) => [0, 1 + i, 1 + ((i + 1) % points)]).flat());
  return geometry;
}

/** Small clumps in the rows of a clipped berry hedge: the garden's. */
const HEDGE = [
  ...[-0.15, 0.25, 0.65, 1.05, 1.45].map((out, i) => [out, 1.78 + (i % 2) * 0.1, 0.26]),
  ...[-0.25, 0.1, 0.45, 0.82, 1.18, 1.55].map((out, i) => [out, 1.34 + (i % 2) * 0.09, 0.27]),
  ...[-0.15, 0.22, 0.6, 0.97, 1.34, 1.72].map((out, i) => [out, 0.86 + (i % 2) * 0.09, 0.28]),
  ...[-0.2, 0.18, 0.57, 0.94, 1.3, 1.68].map((out, i) => [out, 0.36 + (i % 2) * 0.08, 0.29]),
];

/** What grows behind a hill where `hump` would stand, per place. */
const SHRUBS = {
  flowers: {
    clumps: CLUMPS, rim: [0.9, 1.08], points: [8, 12, 16],
    dots: [[0.15, 1.98], [0.95, 1.4], [0.35, 0.9], [1.45, 0.72], [1.05, 1.9], [0.7, 0.35]],
  },
  berries: {
    clumps: HEDGE, leaves: [3, 6, 7], stakes: [0.05, 0.8, 1.55],
    dots: [[0.05, 1.55], [0.5, 1.12], [0.9, 1.55], [1.3, 1.1], [0.3, 0.62], [1.1, 0.66], [1.6, 0.6], [0.75, 0.2], [0.1, 1.05], [1.45, 1.62]],
  },
};

/** A sprig of pointed leaves round a middle, `count` of them, each two triangles. */
function sprig([cx, cy, cz], r, colourOf, count, turn) {
  const position = [];
  const normal = [];
  const colour = [];
  for (let i = 0; i < count; i += 1) {
    const at = (i / count) * Math.PI * 2 + turn;
    const [c, q] = [Math.cos(at), Math.sin(at)];
    // Along the leaf and across it, from the middle.
    for (const [along, aside] of [[0, 0], [0.7, -0.46], [1.4, 0], [0.7, 0.46]]) {
      const [x, y] = [(c * along - q * aside) * r, (q * along + c * aside) * r];
      position.push(cx + x, cy + y, cz + (i % 2) * 0.01);
      normal.push(c * 0.45, q * 0.45, 0.77);
      // Dark at the stalk, light at the tip, and every other leaf a little darker.
      const { r: red, g, b } = colourOf(cy + y - (along ? 0 : 0.25) - (i % 2) * 0.2, -c * 0.3 + q * 0.55);
      colour.push(red, g, b);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(normal), 3));
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(colour), 3));
  geometry.setAttribute('tint', new BufferAttribute(new Float32Array(position.length / 3), 1));
  geometry.setIndex(Array.from({ length: count }, (_, i) => [0, 1, 2, 0, 2, 3].map((k) => i * 4 + k)).flat());
  return geometry;
}

/** A wooden stake that holds a hedge up: a flat post with a point. */
function stake(x, lawn, high, { r, g, b }) {
  const [w, z] = [0.045, -1.62];
  const position = [x - w, lawn, z, x + w, lawn, z, x + w, lawn + high, z, x - w, lawn + high, z, x, lawn + high + 0.09, z];
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(position.map((_, i) => (i % 3 === 2 ? 1 : 0))), 3));
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(Array.from({ length: 5 }, () => [r, g, b]).flat()), 3));
  geometry.setAttribute('tint', new BufferAttribute(new Float32Array(5), 1));
  geometry.setIndex([0, 1, 2, 0, 2, 3, 3, 2, 4]);
  return geometry;
}

/** A bunch of three red berries. */
const berries = (x, y, detail, colour) => [[0, 0], [0.085, -0.02], [0.04, -0.09]].slice(0, detail.level > 1 ? 3 : 2)
  .map(([dx, dy]) => tuftOfLeaves([x + dx, y + dy, -1.43], 0.052, () => colour, detail.level > 1 ? 6 : 4, 0.8, [1, 1]));

/**
 * A bush where `hump` would stand: clumps of leaves over one another, dark
 * underneath, with a few blossoms or berries, as the place has them
 * (`look.shrub`). It has its own light and shade (`lit`).
 */
export function bush(shape, look, lawn, detail) {
  const way = look.hump;
  const edge = way > 0 ? shape.knots[0][0] : -shape.knots[shape.knots.length - 1][0];
  const { grass, petal } = look.colours;
  const dark = blend(grass.mound, '#0f2e22', 0.68);
  const light = blend(grass.lip, grass.mound, 0.25);
  const mixed = new Color();
  const colourOf = (y, facing) => mixed.copy(dark).lerp(light, Math.max(0, Math.min(1, (y - lawn) / 2.5 * 0.75 + facing * 0.75 - 0.02)));
  const rnd = random(83);
  const kind = SHRUBS[look.shrub ?? 'flowers'];
  // Battery saver takes every second clump, a size bigger.
  const list = detail.level ? kind.clumps : kind.clumps.filter((_, i) => i % 2 === 0);
  const parts = list.map(([out, up, r], i) => {
    /** @type {[number, number, number]} */
    const at = [way * (edge + out + between(rnd, -0.07, 0.07)), lawn + up + between(rnd, -0.07, 0.07), -1.95 + (i / list.length) * 0.4];
    const size = r * (detail.level ? 1.2 : 1.55);
    return kind.leaves ? sprig(at, size * 0.85, colourOf, kind.leaves[detail.level], rnd() * 6)
      : tuftOfLeaves(at, size, colourOf, kind.points[detail.level], rnd() * 6, kind.rim);
  });
  // Dark leaves close the gaps of a hedge.
  if (kind.leaves && detail.level) {
    for (const [out, up] of [[0.3, 0.55], [1.1, 0.55], [0.3, 1.25], [1.1, 1.25]]) {
      parts.unshift(tuftOfLeaves([way * (edge + out), lawn + up, -2], 0.55, () => dark, 6, 0.5, [1, 1]));
    }
  }
  // Battery saver keeps to the leaves.
  if (kind.stakes && detail.level) {
    const wood = new Color('#b98a58');
    parts.push(...kind.stakes.map((out) => stake(way * (edge + out), lawn, 2.3, wood)));
  }
  if (detail.level && look.shrub === 'berries') {
    const red = new Color('#d8392c');
    for (const [out, up] of kind.dots) parts.push(...berries(way * (edge + out), lawn + up, detail, red));
  } else if (detail.level) {
    const [white, heart] = [new Color(petal.light), new Color('#ffc93d')];
    for (const [out, up] of kind.dots) {
      const [x, y] = [way * (edge + out), lawn + up];
      parts.push(tuftOfLeaves([x, y, -1.45], 0.082, () => white, 10, out * 3, [0.68, 1.18]),
        tuftOfLeaves([x, y, -1.42], 0.032, () => heart, 6, 0));
    }
  }
  for (const part of parts) part.userData.lit = true;
  return parts;
}
