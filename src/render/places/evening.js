/**
 * @file The evening, levels 141 to 170: a sky that goes from a warm dusk to a
 * deep blue night, a moon and stars, a hill in cool colours, and warm light in
 * every tunnel, so that everybody is lit from their own home. On top stand
 * things of the evening, along the turf the flowers that open at dusk, and far
 * off a window or two is lit. A recipe for `kit.js`; the form of a recipe is
 * written there. What is up in the evening is in `evening-life.js`.
 *
 * The lamps on the animals stay near white, so that each keeps its own colour
 * and reads against its tunnel; the dark is in the sky and in the colours of
 * the land.
 */

import { DETAIL } from '../engine/geo.js';
import { eveningLife, perchOfOwl } from './evening-life.js';
import { LANDMARKS } from './flora.js';
import { ball, between, blade, plate, smoothLine, stick } from './shapes.js';

const soft = (dark, light) => ({ dark, light });

const MUSHROOM = { cap: soft('#9c3550', '#cf5670'), stem: soft('#c9b8ae', '#e8dace'), spot: soft('#d8d0ea', '#f6f2ff') };
const STONE = soft('#6b6a86', '#a4a2bc');

/** The tunnels are warm and lit; three greens of the night round them. */
const earth = (face, band, pebble) => ({
  face, band, pebble, deep: '#4c2a19', deepTop: '#27130b', frame: '#6b3f45', floor: '#b4784e', top: soft('#e2a35c', '#ffd596'),
});

const TINTS = [
  { grass: { mound: '#3f7566', lip: '#57937a', blade: soft('#2f5e50', '#5f9c80') }, leaf: soft('#2b594c', '#4c866a'),
    earth: earth('#94626a', '#885862', soft('#8c5a48', '#c4907a')) },
  { grass: { mound: '#416a84', lip: '#59869a', blade: soft('#30536a', '#628fa4') }, leaf: soft('#2b4d66', '#48748c'),
    earth: earth('#83628a', '#775981', soft('#80546a', '#b8889c')) },
  { grass: { mound: '#587448', lip: '#71915a', blade: soft('#425c36', '#7a9c60') }, leaf: soft('#3b5832', '#5f824a'),
    earth: earth('#996a54', '#8d604c', soft('#8c5e3e', '#c49a72')) },
].map((tint) => ({ ...tint, stone: STONE, petal: soft('#b9b4d8', '#e8e6ff'), mushroom: MUSHROOM }));

const HOURS = [
  { top: '#4d5a8f', low: '#f4aa80', from: [-8, 6, 10], sun: '#ffd8b4', sky: '#efe2ff', ground: '#b9785c' },
  { top: '#333f79', low: '#a97fae', from: [-3, 9, 11], sun: '#ffe2c8', sky: '#dcd8ff', ground: '#c07a50' },
  { top: '#1d2450', low: '#58608f', from: [5, 9, 11], sun: '#fbe6d4', sky: '#d2d6ff', ground: '#c47c4a' },
];

/* ------------------------------------------------------------- far off */

/** A far ridge: a wavy band from below the lawn. */
function ridge(y, z, height, phase, spec, detail) {
  const knots = Array.from({ length: 9 }, (_, i) => /** @type {[number, number]} */ (
    [-24 + i * 6, y + Math.sin(i * 1.9 + phase) * height]));
  const line = smoothLine(knots, detail.level ? 48 : 16);
  return plate([[-24, -3], ...line, [24, -3]], { z0: z - 0.1, z1: z, detail }, spec);
}

/** A fir: three tiers. */
function fir([x, y, z], size, spec, detail) {
  return [0, 1, 2].map((i) => {
    const wide = (0.62 - i * 0.14) * size;
    const low = y + (0.2 + i * 0.5) * size;
    return plate([[x - wide, low], [x + wide, low], [x, low + 0.82 * size]], { z0: z - 0.05 + i * 0.02, z1: z + 0.05 + i * 0.02, detail }, spec);
  });
}

const WOODS = soft('#20344f', '#31506a');

const far = [
  (detail) => [ridge(1.35, -12, 0.55, 3.4, soft('#4a5c8a', '#62739c'), detail)],
  (detail) => [ridge(0.35, -9, 0.42, 0.9, soft('#365478', '#466a86'), detail)],
  (detail, rnd) => [[-5.2, -5, 1.25], [-6.3, -5.8, 0.95], [5.6, -5.4, 1.1], [-9, -6.4, 1.4], [8.4, -4.8, 1.3], [9.6, -5.6, 1.0], [-11.8, -5, 1.2], [12.2, -6, 1.3]]
    .flatMap(([x, z, size]) => fir([x + between(rnd, -0.3, 0.3), -1.45, z], size, WOODS, detail)),
];

/** A lit window. */
const window_ = ([x, y, z], detail) => plate([[x - 0.14, y], [x + 0.14, y], [x + 0.14, y + 0.3], [x - 0.14, y + 0.3]],
  { z0: z, z1: z + 0.03, detail }, '#ffd46a');

const farMarks = [
  (side, out, detail) => { // a cottage with two lit windows
    const [x, y, z] = [side * (out + 0.7), 0.25, -8.4];
    return [
      plate([[x - 0.85, y - 0.5], [x + 0.85, y - 0.5], [x + 0.85, y + 0.6], [x - 0.85, y + 0.6]], { z0: z, z1: z + 0.2, detail }, soft('#4b4670', '#6b648e')),
      plate([[x - 1.08, y + 0.55], [x + 1.08, y + 0.55], [x, y + 1.45]], { z0: z - 0.05, z1: z + 0.28, detail }, soft('#452f55', '#69487a')),
      window_([x - 0.4, y + 0.02, z + 0.21], detail), window_([x + 0.36, y + 0.02, z + 0.21], detail),
    ];
  },
  (side, out, detail) => { // a windmill with a light in it
    const [x, y, z] = [side * (out + 0.5), 0.25, -8];
    const blade_ = (angle) => {
      const [c, s] = [Math.cos(angle), Math.sin(angle)];
      return plate([[0.05, -0.05], [1.15, -0.05], [1.15, 0.22], [0.3, 0.22]].map(([u, v]) => /** @type {[number, number]} */ (
        [x + u * c - v * s, y + 2.15 + u * s + v * c])), { z0: z + 0.55, z1: z + 0.6, detail }, soft('#7a76a4', '#a6a2cc'));
    };
    return [
      plate([[x - 0.62, y - 0.6], [x + 0.62, y - 0.6], [x + 0.38, y + 2], [x - 0.38, y + 2]], { z0: z - 0.3, z1: z + 0.4, detail }, soft('#3f3a60', '#59527e')),
      ball([x, y + 2.05, z + 0.1], [0.46, 0.34, 0.4], soft('#2e2746', '#463c66'), detail, 'mid'),
      ...[0.9, 2.47, 4.04, 5.61].map(blade_),
      window_([x, y + 0.5, z + 0.42], detail),
    ];
  },
  (side, out, detail) => [0, 1, 2, 3].map((i) => ball([side * (out + i * 0.62), 1.15 + (i % 2) * 0.2, -8.5],
    [0.24, 1 + (i % 2) * 0.22, 0.2], WOODS, detail, 'mid')), // poplars
  (side, out, detail) => [...fir([side * (out + 0.5), -0.4, -7.6], 2.1, WOODS, detail), ...fir([side * (out + 1.5), -0.4, -8], 1.5, WOODS, detail)],
  (side, out, detail) => { // a barn with a lantern at its door
    const [x, y, z] = [side * (out + 0.8), 0.25, -8.6];
    return [
      plate([[x - 1.05, y - 0.5], [x + 1.05, y - 0.5], [x + 1.05, y + 0.5], [x + 0.6, y + 1.2], [x - 0.6, y + 1.2], [x - 1.05, y + 0.5]],
        { z0: z, z1: z + 0.2, detail }, soft('#46304a', '#684a66')),
      plate([[x - 0.34, y - 0.5], [x + 0.34, y - 0.5], [x + 0.34, y + 0.35], [x - 0.34, y + 0.35]], { z0: z + 0.2, z1: z + 0.23, detail }, '#2a1d30'),
      ball([x + 0.55, y + 0.4, z + 0.3], 0.13, '#ffd46a', detail, 'small'),
    ];
  },
];

/** A thin streak of evening cloud. */
function cloud([x, y, z], size, detail) {
  return [[-0.8, 0, 1], [0.15, 0.1, 1.25], [1.1, -0.04, 0.8]].map(([dx, dy, r]) => (
    ball([x + dx * size, y + dy * size, z], [r * size, r * size * 0.2, 0.15], soft('#6a5a92', '#8c74a8'), detail, 'mid')));
}

/* ------------------------------------------------------------- flowers */

const STEM = soft('#2c5a44', '#48805c');

/** A flower that stands with its foot at the point: a stem and what sits on it. */
function bloom(name, tall, head) {
  return {
    name,
    shapes([x, y, z], size, rnd, detail) {
      const lean = between(rnd, -0.06, 0.06);
      const top = /** @type {[number, number, number]} */ ([x + lean, y + tall * size, z]);
      return [stick([x, y, z], top, 0.015 * size, STEM, detail), ...head(top, size, detail)];
    },
  };
}

/** Petals round a middle, facing the child. */
const petals = ([x, y, z], [count, out, long, wide], spec, size, detail, turn = 0) => Array.from({ length: count }, (_, i) => {
  const angle = turn + (i / count) * Math.PI * 2;
  return ball([x + Math.cos(angle) * out * size, y + Math.sin(angle) * out * size, z],
    [long * size, wide * size, 0.024 * size], spec, detail, 'tiny', [0, 0, angle]);
});

const BLOOMS = [
  // evening primrose: four wide pale yellow petals, open at dusk
  bloom('primrose', 0.38, (at, size, detail) => [
    ...petals(at, [4, 0.072, 0.082, 0.078], soft('#e8d24a', '#fff39a'), size, detail, Math.PI / 4),
    ball([at[0], at[1], at[2] + 0.03 * size], 0.028 * size, '#d99a20', detail, 'tiny'),
  ]),
  // white campion: five notched petals, each seen as two
  bloom('campion', 0.42, (at, size, detail) => [
    ...petals(at, [10, 0.082, 0.068, 0.026], soft('#d6d8f4', '#ffffff'), size, detail, 0.18),
    ball([at[0], at[1], at[2] + 0.028 * size], 0.034 * size, '#b9c07a', detail, 'tiny'),
  ]),
  // harebell: two nodding bells
  bloom('harebell', 0.44, ([x, y, z], size, detail) => [[-0.065, 0], [0.07, -0.08]].flatMap(([dx, dy]) => [
    // from the bell to the stem: `stick` leans wrong when it goes down
    stick([x + dx * size, y + dy * size, z], [x, y + 0.02 * size, z], 0.009 * size, STEM, detail),
    ball([x + dx * size, y + (dy - 0.045) * size, z], [0.048 * size, 0.062 * size, 0.042 * size], soft('#6f74d8', '#a7aefc'), detail, 'small'),
    ball([x + dx * size, y + (dy - 0.095) * size, z], [0.058 * size, 0.02 * size, 0.046 * size], soft('#6f74d8', '#a7aefc'), detail, 'tiny'),
  ])),
  // foxglove: a spike of bells, smaller towards the top
  bloom('foxglove', 0.52, ([x, y, z], size, detail) => [0, 1, 2, 3].map((i) => ball(
    [x + (i % 2 ? 0.038 : -0.038) * size, y - (0.19 - i * 0.07) * size, z + 0.01], [(0.046 - i * 0.006) * size, (0.056 - i * 0.008) * size, 0.036 * size],
    soft('#b8569a', '#e890c8'), detail, 'tiny', [0, 0, i % 2 ? 0.45 : -0.45]))),
];

/* ------------------------------------------------------------ on top */

const WOOD = soft('#5c3a30', '#8a5e46');
const landmark = (name, shapes) => ({ name, shapes });
const shared = (name) => /** @type {typeof LANDMARKS[number]} */ (LANDMARKS.find((one) => one.name === name));

/** A young fir. */
const firling = landmark('firling', ([x, y, z], rnd, detail, colours) => [
  stick([x, y - 0.02, z], [x, y + 0.14, z], 0.035, WOOD, detail),
  ...fir([x, y, z], 0.34, colours.leaf, detail),
]);

/** A young birch, its white bark bright in the dusk. */
const birch = landmark('birch', ([x, y, z], rnd, detail, colours) => [
  stick([x, y, z], [x + 0.03, y + 0.42, z], 0.035, soft('#b9b6cc', '#f1eefa'), detail, 0.022),
  ...[0.12, 0.24].map((h) => ball([x + h * 0.07, y + h, z + 0.034], [0.028, 0.008, 0.008], '#3b2e40', detail, 'tiny')),
  ball([x + 0.03, y + 0.47, z], [0.16, 0.14, 0.12], colours.leaf, detail, 'big'),
  ball([x - 0.09, y + 0.38, z + 0.03], [0.09, 0.08, 0.07], colours.leaf, detail, 'mid'),
]);

/** Three pale toadstools that grow together. */
const toadstools = landmark('toadstools', ([x, y, z], rnd, detail) => [[-0.17, 0.15, 0.09], [0.02, 0.27, 0.13], [0.19, 0.11, 0.075]].flatMap(([dx, tall, r]) => [
  stick([x + dx, y, z], [x + dx, y + tall, z], r * 0.3, soft('#c9bfd6', '#f2ecf8'), detail),
  ball([x + dx, y + tall, z], [r, r * 0.62, r * 0.85], soft('#c8a878', '#f4dcae'), detail, 'mid'),
]));

/** A small bench to look at the sky from. */
const bench = landmark('bench', ([x, y, z], rnd, detail) => [
  ...[-0.26, 0.26].map((dx) => stick([x + dx, y - 0.02, z], [x + dx, y + 0.34, z - 0.02], 0.025, WOOD, detail)),
  ...[[0.13, 0.03], [0.25, -0.02], [0.33, -0.02]].map(([h, out]) => plate([[x - 0.34, y + h], [x + 0.34, y + h], [x + 0.34, y + h + 0.045], [x - 0.34, y + h + 0.045]],
    { z0: z - 0.02 + out, z1: z + 0.03 + out, detail }, soft('#7a5040', '#b07c58'))),
]);

/** A heap of flat stones. */
const cairn = landmark('cairn', ([x, y, z], rnd, detail, colours) => [[0, 0.07, 0.24], [0.02, 0.19, 0.18], [-0.01, 0.29, 0.13], [0.01, 0.37, 0.08]].map(([dx, h, r]) => (
  ball([x + dx, y + h, z], [r, r * 0.34 + 0.02, r * 0.75], colours.stone, detail, 'mid'))));

/** Thistles with purple heads. */
const thistles = landmark('thistles', ([x, y, z], rnd, detail, colours) => [[-0.15, 0.32], [0.03, 0.46], [0.17, 0.27]].flatMap(([dx, tall]) => [
  stick([x + dx, y, z], [x + dx * 1.2, y + tall, z], 0.015, STEM, detail),
  ball([x + dx * 1.2, y + tall, z], [0.055, 0.06, 0.05], colours.leaf, detail, 'small'),
  ...[-0.035, 0, 0.035].map((k) => blade([x + dx * 1.2 + k * 0.6, y + tall + 0.035, z], 0.075, k, { dark: '#7d3f9c', light: '#c583e0' }, detail)),
  blade([x + dx + 0.02, y + tall * 0.3, z], 0.1, 0.08, colours.grass.blade, detail),
]));

const LAND = [firling, birch, toadstools, bench, cairn, thistles, shared('stump'), shared('boulder'), shared('seedgrass'), shared('fence')];

/** The owl's branch, out of the side of the hill, with a leaf or two at its end. */
function grows(info) {
  const detail = DETAIL[info.preset];
  const { colours } = info.look;
  const { side, from, feet } = perchOfOwl(info);
  // The branch keeps to one depth: `stick` leans wrong when it goes aslant and back at once.
  const end = /** @type {[number, number, number]} */ ([feet[0] + side * 0.24, feet[1] - 0.035, from[2]]);
  const under = /** @type {[number, number, number]} */ ([feet[0], feet[1] - 0.055, from[2]]);
  return {
    solid: [stick(from, under, 0.062, WOOD, detail, 0.05), stick(under, end, 0.048, WOOD, detail, 0.028)],
    parts: [[0.06, 0.05, 0.4], [0.12, -0.03, -0.5]].map(([dx, dy, turn]) => (
      ball([end[0] + side * dx, end[1] + dy, -0.72], [0.085, 0.038, 0.02], colours.leaf, detail, 'tiny', [0, 0, side * turn]))),
  };
}

export const evening = {
  name: /** @type {const} */ ('evening'),
  sky: { top: 0x4d5a8f, low: 0xf4aa80 },
  light: { sky: 0xdcd8ff, ground: 0xc07a50, sun: 0xffe2c8 },
  earth: { front: '#94626a', deep: '#4c2a19', grass: '#3f7566' },
  hours: HOURS,
  tints: TINTS,
  blooms: BLOOMS,
  landmarks: LAND,
  far,
  farMarks,
  cloud,
  lawn: { far: '#4f7a78', near: '#37604f', walk: '#5a7d63' },
  grows,
  living: eveningLife,
};
