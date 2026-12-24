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
 * The front half of a leafy ball, with a ragged rim. Its normals are those of a
 * ball, so the light goes round it; its colours are light on top and to the left.
 */
function dome([cx, cy, cz], [rx, ry, rz], { dark, light }, { sides, rings }, turn) {
  const position = [cx, cy, cz + rz];
  const normal = [0, 0, 1];
  const colour = [];
  const mixed = new Color();
  const paintOf = (nx, ny) => {
    mixed.copy(dark).lerp(light, Math.max(0, Math.min(1, 0.45 - nx * 0.45 + ny * 0.65)));
    colour.push(mixed.r, mixed.g, mixed.b);
  };
  paintOf(0, 0);
  for (let ring = 1; ring <= rings; ring += 1) {
    const out = Math.sin((ring / rings) * (Math.PI / 2));
    const depth = Math.cos((ring / rings) * (Math.PI / 2));
    for (let s = 0; s < sides; s += 1) {
      const at = (s / sides) * Math.PI * 2 + turn;
      const ragged = ring === rings ? 1 + (s % 2 ? 0.11 : -0.03) : 1;
      position.push(cx + Math.cos(at) * out * rx * ragged, cy + Math.sin(at) * out * ry * ragged, cz + depth * rz);
      const [nx, ny, nz] = [Math.cos(at) * out, Math.sin(at) * out, depth];
      normal.push(nx, ny, nz);
      paintOf(nx, ny);
    }
  }
  const index = [];
  const corner = (ring, s) => 1 + (ring - 1) * sides + (s % sides);
  for (let s = 0; s < sides; s += 1) {
    index.push(0, corner(1, s), corner(1, s + 1));
    for (let ring = 1; ring < rings; ring += 1) {
      index.push(corner(ring, s), corner(ring + 1, s), corner(ring + 1, s + 1), corner(ring, s), corner(ring + 1, s + 1), corner(ring, s + 1));
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(normal), 3));
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(colour), 3));
  geometry.setAttribute('tint', new BufferAttribute(new Float32Array(position.length / 3), 1));
  geometry.setIndex(index);
  return geometry;
}

/** A bush of a few leafy balls where `hump` would stand. */
export function bush(shape, look, lawn, detail) {
  const way = look.hump;
  const edge = way > 0 ? shape.knots[0][0] : -shape.knots[shape.knots.length - 1][0];
  const x = (v) => way * (edge + v);
  const { grass } = look.colours;
  const leaf = { dark: blend(grass.mound, '#173d2a', 0.6), light: blend(grass.lip, '#ffffff', 0.04) };
  const further = { dark: leaf.dark, light: blend(grass.mound, grass.lip, 0.3) };
  const round = { sides: [8, 11, 16][detail.level], rings: [2, 3, 4][detail.level] };
  return [
    dome([x(0.15), lawn + 1.55, -1.95], [0.95, 1, 0.45], further, round, 0.4),
    dome([x(0.75), lawn + 0.8, -1.75], [0.95, 0.95, 0.5], leaf, round, 1.3),
    ...(detail.level ? [dome([x(1.5), lawn + 0.42, -1.6], [0.6, 0.58, 0.35], leaf, round, 2.2)] : []),
  ];
}
