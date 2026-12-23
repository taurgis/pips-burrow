/**
 * @file Among the tree roots, levels 51 to 80: dark green, light that falls
 * between the leaves, the great trunk of a tree behind the hill with its roots
 * down over it, ferns, brown toadstools and moss, ten things for the top of the
 * hill, and far off the other trunks of the wood. A recipe for `kit.js`; the
 * form of a recipe is written there. What moves is in `roots-life.js`.
 */

import { DETAIL, tube } from '../engine/geo.js';
import { HEADROOM, WALL_Z } from './anchors.js';
import { rowsOf, topAt } from './hill.js';
import { BARK, GROWTH, MOSS, WOODLAND } from './roots-flora.js';
import { rootsLife } from './roots-life.js';
import { ball, between, blend, plate, smoothLine, stick } from './shapes.js';

const soft = (dark, light) => ({ dark, light });

const MUSHROOM = { cap: soft('#c5402c', '#f2604c'), stem: soft('#e8d9bd', '#fff3de'), spot: soft('#e9e3ef', '#ffffff') };
const STONE = soft('#6f7468', '#a7ab9a');

/** Three mossy greens, each with its own dark soil. */
const TINTS = [
  { grass: { mound: '#3f7a3a', lip: '#6aa23f', blade: soft('#2e5f2e', '#6aa23f') }, leaf: soft('#2f6630', '#5f9c42'),
    earth: { face: '#87664a', band: '#775840', pebble: soft('#6b503a', '#a98b6c'), deep: '#1f130c', deepTop: '#120a06', frame: '#5c4230', floor: '#94704f', top: soft('#c4a074', '#e6c796') } },
  { grass: { mound: '#2f6b4e', lip: '#4f9466', blade: soft('#22523c', '#4f9466') }, leaf: soft('#245a44', '#47875c'),
    earth: { face: '#7a6152', band: '#6b5346', pebble: soft('#5f4a3e', '#9d8473'), deep: '#1c120f', deepTop: '#100907', frame: '#523f34', floor: '#866b58', top: soft('#b99c84', '#dfc4a6') } },
  { grass: { mound: '#557a2c', lip: '#86a836', blade: soft('#3f5f20', '#86a836') }, leaf: soft('#47701f', '#7ca634'),
    earth: { face: '#8d5f3d', band: '#7c5234', pebble: soft('#70482e', '#ad825c'), deep: '#231208', deepTop: '#140a04', frame: '#603e26', floor: '#9a6a44', top: soft('#c99a66', '#eac48c') } },
].map((tint) => ({ ...tint, stone: STONE, petal: soft('#c9a040', '#f0ce68'), mushroom: MUSHROOM }));

/** Light through the leaves, from the first level among the roots to the last. */
const HOURS = [
  { top: '#1d4a3c', low: '#b4d6a0', from: [-8, 9, 10], sun: '#efffd0', sky: '#e2f4d8', ground: '#4f6044' },
  { top: '#244f30', low: '#d3e39a', from: [-2, 12, 11], sun: '#fff6c4', sky: '#eef8d4', ground: '#56663c' },
  { top: '#163c42', low: '#e8cf8c', from: [8, 8, 11], sun: '#ffdc9a', sky: '#f4e8c6', ground: '#554c48' },
];

/* ------------------------------------------------------------- far off */

/** A trunk far off: it goes from below the lawn out of the picture, with buttresses at its foot. */
function trunk(x, z, wide, spec, detail, lean = 0) {
  return plate([[x - wide * 2.5, -1.45], [x - wide * 0.7, -1.3], [x, -1.45], [x + wide * 2.3, -1.45], [x + wide * 1.15, -0.55], [x + wide * 0.95 + lean * 0.1, 1.4],
    [x + wide * 0.82 + lean, 16], [x - wide * 0.82 + lean, 16], [x - wide * 0.9 + lean * 0.1, 1.4], [x - wide * 1.2, -0.55]], { z0: z - 0.2, z1: z, detail }, spec);
}

/** A bare branch that leaves a trunk far off. */
const branch = ([x, y, z], side, long, wide, spec, detail) => [
  stick([x, y, z], [x + side * long * 0.6, y + long * 0.55, z], wide, spec, detail, wide * 0.55),
  stick([x + side * long * 0.6, y + long * 0.55, z], [x + side * long, y + long * 1.25, z], wide * 0.55, spec, detail, wide * 0.2),
];

/** A bank of the wood floor: a wavy band from below the lawn. */
function bank(y, z, height, phase, spec, detail) {
  const knots = Array.from({ length: 9 }, (_, i) => /** @type {[number, number]} */ (
    [-24 + i * 6, y + Math.sin(i * 2.3 + phase) * height]));
  const line = smoothLine(knots, detail.level ? 40 : 16);
  return plate([[-24, -3], ...line, [24, -3]], { z0: z - 0.1, z1: z, detail }, spec);
}

/** A clump of leaves. */
const leaves = ([x, y, z], size, spec, detail) => [[0, 0, 1], [-0.75, -0.25, 0.7], [0.78, -0.18, 0.75], [0.2, 0.45, 0.65]].map(([dx, dy, r]) => (
  ball([x + dx * size, y + dy * size, z], [r * size, r * size * 0.66, 0.3], spec, detail, 'mid')));

/** What stays behind every hill among the roots, each part built in a step of its own. */
const far = [
  (detail) => [
    bank(1.05, -12, 0.4, 0.6, soft('#5f8c62', '#7aa772'), detail),
    ...[-8.6, -5.1, -2.2, 0.9, 4.4, 7.3, 10.8].flatMap((x, i) => {
      const spec = soft('#4d7058', '#678a6a');
      const lean = (i % 2 ? 0.7 : -0.5) * (1 + (i % 3) * 0.4);
      const wide = [0.3, 0.17, 0.46][i % 3];
      return [trunk(x, -11.4, wide, spec, detail, lean), ...branch([x + lean * 0.2, 1.6 + (i % 4) * 0.9, -11.4], i % 3 ? 1 : -1, 1.1, wide * 0.3, spec, detail)];
    }),
  ],
  (detail) => [bank(0.1, -9, 0.3, 2.2, soft('#3d6a3e', '#568a4a'), detail)],
  (detail) => [[-6.3, -7.4, 0.55, -1.3], [6.7, -7, 0.68, 1], [-10.6, -8, 0.6, 0.6], [11, -8.4, 0.5, -0.7]].flatMap(([x, z, wide, lean]) => {
    const spec = soft('#5a4332', '#7f644a');
    return [
      trunk(x, z, wide, spec, detail, lean),
      ...branch([x + lean * 0.2, 2.2 + wide, z], -Math.sign(x), 1.3, wide * 0.3, spec, detail),
      // Bark: two long furrows.
      ...[-0.3, 0.35].map((k) => plate([[x + k * wide - 0.03, -0.3], [x + k * wide + 0.03, -0.3], [x + k * wide * 0.8 + lean * 0.35 + 0.02, 5.5], [x + k * wide * 0.8 + lean * 0.35 - 0.02, 5.5]],
        { z0: z, z1: z + 0.02, detail }, soft('#433023', '#57402e'))),
    ];
  }),
  (detail, rnd) => [-9.5, -6.4, -3.6, 3.9, 7, 10].flatMap((x) => [-1, 0, 1].map((way) => ball(
    [x + way * 0.45 + between(rnd, -0.2, 0.2), -1.05 + (way ? 0 : 0.3), -7.8], [0.2, 0.75, 0.1], soft('#356b34', '#62a246'), detail, 'mid', [0, 0, -way * 0.7]))),
];

/** One thing far off, another one for each level, at least `out` from the middle. */
const farMarks = [
  (side, out, detail) => { // a great hollow tree
    const x = side * (out + 1);
    return [
      trunk(x, -7.6, 0.85, soft('#4d3728', '#715238'), detail),
      ball([x, 0.5, -7.5], [0.45, 0.75, 0.08], '#20140c', detail, 'big'),
      ball([x, 0.1, -7.45], [0.24, 0.2, 0.06], '#c9a040', detail, 'mid'),
    ];
  },
  (side, out, detail) => { // a fallen giant
    const x = side * (out + 1.2);
    return [
      stick([x - 1.5, -0.75, -7.4], [x + 1.4, -0.05, -7.4], 0.55, soft('#5a4432', '#8a6c4e'), detail, 0.45),
      ball([x + 1.4, -0.05, -7.3], [0.14, 0.45, 0.45], soft('#a98a62', '#d4b684'), detail, 'big'),
      ...leaves([x - 0.3, 0.1, -7], 0.55, soft('#4f7a2a', '#8ab040'), detail),
    ];
  },
  (side, out, detail) => [[0, 2.1], [0.75, 1.5], [1.35, 2.5]].flatMap(([dx, tall]) => { // birches
    const x = side * (out + 0.2 + dx);
    return [
      stick([x, -1.45, -7.6], [x + side * 0.1, tall + 1, -7.6], 0.13, soft('#c3c9c0', '#f4f6ee'), detail, 0.09),
      ...[0.1, 0.9, 1.7].map((y) => ball([x + 0.05, y * tall * 0.55, -7.46], [0.1, 0.035, 0.03], '#333a34', detail, 'tiny')),
    ];
  }),
  (side, out, detail) => [[0.3, 1.8, 0.8], [1.35, 0.9, 0.5]].flatMap(([dx, tall, wide]) => { // tall toadstools
    const x = side * (out + dx);
    return [
      stick([x, -1.45, -7.5], [x, tall - 0.8, -7.5], wide * 0.25, soft('#c9bda4', '#eee2c8'), detail, wide * 0.18),
      ball([x, tall - 0.75, -7.5], [wide, wide * 0.55, 0.3], soft('#a4702e', '#d8a654'), detail, 'big'),
    ];
  }),
  (side, out, detail) => { // a mossy rock with a birch of ferns
    const x = side * (out + 1);
    return [
      ball([x, -0.7, -7.6], [1.3, 1.1, 0.5], soft('#5f6a5a', '#8f998a'), detail, 'big'),
      ball([x - 0.2, 0.2, -7.3], [0.9, 0.4, 0.3], soft('#4f7230', '#8cae44'), detail, 'big'),
      ...[-1, 0, 1].map((way) => ball([x + 0.5 + way * 0.4, 0.55, -7.2], [0.14, 0.6, 0.06], soft('#3f7a30', '#70b04a'), detail, 'mid', [0, 0, -way * 0.8])),
    ];
  },
];

/** The leaves overhead, and between some of them a beam of light. */
function cloud([x, y, z], size, detail) {
  const dark = soft('#1f4a30', '#356b3a');
  const mid = soft('#2f6236', '#4f8a40');
  const parts = [
    ...leaves([x * 1.3, y + 0.9, z - 0.2], size * 2.2, dark, detail),
    ...leaves([x * 1.3 + 1.9, y + 1.7, z - 0.1], size * 1.6, mid, detail),
    ...leaves([x * 1.3 - 1.7, y + 1.9, z], size * 1.4, mid, detail),
  ];
  // Only the lower clumps let a beam through: the highest is out of most pictures.
  if (y < 8.4) {
    const from = x * 1.3 + 0.8;
    const slant = -Math.sign(x || 1) * 2.6;
    parts.push(plate([[from - 0.16, y + 0.6], [from + 0.3, y + 0.6], [from + slant + 0.9, -1], [from + slant - 0.1, -1]],
      { z0: z - 0.6, z1: z - 0.55, detail }, soft('#8fb878', '#c4dc9a')));
  }
  return parts;
}

/* ------------------------------------------------- the tree on this hill */

/** A tunnel's frame and lanterns reach this far beyond its places. */
const FRAME = 0.36;

/** A root: a thick tube along points, thinner at its end. */
function root(path, from, to, detail) {
  const [steps, sides] = detail.level > 1 ? [14, 6] : detail.level ? [10, 5] : [8, 3];
  const dark = blend(BARK.dark, '#a8876a', 0.55);
  const light = blend(BARK.light, '#f4e0bc', 0.7);
  return tube({
    path,
    steps,
    sides,
    radius: (t) => from + (to - from) * t,
    color: (t, theta, out) => out.copy(dark).lerp(light, 0.5 + 0.5 * Math.cos(theta - 0.6)),
  });
}

/**
 * The tree whose roots hold this hill: its trunk behind the top, a root down
 * each side and one or two across the foot. Which side, how thick and where
 * differ from level to level.
 */
function tree({ layout, look, shape, line, preset }) {
  const detail = DETAIL[preset];
  const rnd = look.random(31);
  const { middle, half, knots, sides } = shape;
  const { lawn } = layout;
  const way = look.landmark % 2 ? 1 : -1;
  const at = middle + way * half * between(rnd, 0.1, 0.55);
  const wide = between(rnd, 0.34, 0.66);
  const crest = topAt(line, at);
  const trunks = (where, girth, lean, z) => [
    tube({
      path: [[where - lean, crest - 1.6, z], [where, crest + 0.2, z], [where + lean * 0.4, crest + 2.5, z], [where + lean, crest + 9, z]],
      steps: detail.level ? 8 : 5,
      sides: detail.level > 1 ? 9 : detail.level ? 7 : 5,
      radius: (t) => girth * (1 + 0.55 * Math.max(0, 0.3 - t) * 3),
      color: (t, theta, out) => out.set(BARK.dark).lerp(out.clone().set(BARK.light), 0.5 + 0.5 * Math.cos(theta + 0.4)),
    }),
  ];
  const solid = [...trunks(at, wide, -way * between(rnd, 0.2, 0.9), -1.85)];
  // A second, thinner trunk on the other side, on some levels.
  if (look.far % 2) solid.push(...trunks(middle - way * half * between(rnd, 0.35, 0.75), wide * 0.55, way * between(rnd, 0.3, 1), -2.1));
  const z = WALL_Z + 0.04;
  const rows = rowsOf(layout);
  const thick = 0.1 + wide * 0.22;
  /**
   * Down one side, from under the trunk over the turf and onto the grass. It
   * keeps outside every tunnel's frame and its lanterns, by its own thickness.
   */
  const down = (side, girth) => {
    const knotsOfSide = side > 0 ? knots.slice(0, sides.length + 1).reverse() : knots.slice(knots.length - sides.length - 1);
    const out = (x, edge) => (side > 0 ? Math.max(x, edge) : Math.min(x, edge));
    const edgeOf = (row) => (side > 0 ? row.right : row.left) + side * (FRAME + girth);
    const corner = edgeOf(rows[0]);
    const over = shape.roof + girth + 0.06;
    const path = [
      [at, crest - 0.05, -1.1],
      [(at + corner) / 2, Math.max(over + 0.1, topAt(line, (at + corner) / 2) - 0.02), z - 0.02],
      [corner, over - 0.12, z],
    ];
    rows.forEach((row, r) => {
      const edge = edgeOf(row);
      const x = out(knotsOfSide[r][0] - side * 0.06, edge);
      path.push([out(x, edge), row.floor + HEADROOM - 0.1, z], [x, row.floor + 0.2, z]);
    });
    const [fx] = knotsOfSide[knotsOfSide.length - 1];
    const foot = out(fx - side * 0.06, edgeOf(rows[rows.length - 1]));
    path.push([foot, lawn + 0.3, z], [foot + side * between(rnd, 0.2, 0.45), lawn + 0.03, -0.15]);
    return { path, foot };
  };
  const main = down(way, thick + 0.04);
  const other = down(-way, thick * (look.tint ? 0.95 : 0.75));
  solid.push(root(main.path, thick + 0.04, 0.11, detail));
  solid.push(root(other.path, thick * (look.tint ? 0.95 : 0.75), 0.08, detail));
  // Across the earth under the lowest tunnel, an arch or two that leave a side root.
  const count = detail.level ? 1 + (look.bloom % 2) : 1;
  for (let i = 0; i < count; i += 1) {
    const side = i ? -way : way;
    const start = (i ? other : main).foot - side * 0.04;
    const end = middle + side * between(rnd, -0.3, 0.35) * half;
    const high = between(rnd, 0.55, 0.85) - i * 0.2;
    solid.push(root([[start, lawn + high + 0.1, z], [(start * 2 + end) / 3, lawn + high + 0.04, z + 0.02], [(start + end * 2) / 3, lawn + high * 0.6, z + 0.02], [end, lawn - 0.06, -0.42]],
      0.14 - i * 0.03, 0.02, detail));
  }
  // Fine rootlets that hang under the turf, and moss where the trunk stands.
  const parts = (detail.level ? [-0.8, 0, 0.75] : [0]).map((k) => ball([at + k * wide, topAt(line, at + k * wide) + 0.02, -0.68], [0.17 - Math.abs(k) * 0.05, 0.11 - Math.abs(k) * 0.03, 0.14], MOSS, detail, 'mid'));
  for (let i = 0; i < (detail.level ? 6 : 0); i += 1) {
    const x = middle + between(rnd, -0.75, 0.75) * half;
    const y = topAt(line, x) - 0.2;
    if (y - 0.22 < shape.roof + 0.04) continue;
    // From its tip up: a stick is only right when it goes up.
    parts.push(stick([x + between(rnd, -0.08, 0.08), y - between(rnd, 0.14, 0.22), WALL_Z + 0.02], [x, y, WALL_Z + 0.02], 0.006, BARK, detail, 0.016));
  }
  return { parts, solid };
}

export const roots = {
  name: /** @type {const} */ ('roots'),
  sky: { top: 0x244f30, low: 0xd3e39a },
  light: { sky: 0xeef8d4, ground: 0x56663c, sun: 0xfff6c4 },
  earth: { front: '#87664a', deep: '#1f130c', grass: '#3f7a3a' },
  hours: HOURS,
  tints: TINTS,
  blooms: GROWTH,
  landmarks: WOODLAND,
  far,
  farMarks,
  cloud,
  lawn: { far: '#4f7a48', near: '#3f6a30', walk: '#a39260' },
  grows: tree,
  living: rootsLife,
};

