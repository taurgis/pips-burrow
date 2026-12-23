/**
 * @file Flowers and the one big thing that a hill has on top, as shapes of
 * `engine/geo.js`. A flower stands with its foot at the given point; each kind
 * has its own outline, so that they differ in grey too. A landmark is at most
 * 0.62 tall. Places share these and add their own.
 */

import { ball, between, blade, plate, stick } from './shapes.js';

/** @typedef {[number, number, number]} At */

const STEM = { dark: '#3f7f36', light: '#69ab46' };

/** A flower: how tall its stem is and what sits on it. */
function bloom(name, stem, head) {
  return {
    name,
    shapes(/** @type {At} */ [x, y, z], size, rnd, detail) {
      const lean = between(rnd, -0.06, 0.06);
      const top = /** @type {At} */ ([x + lean, y + stem * size, z]);
      return [
        stick([x, y, z], top, 0.016 * size, STEM, detail),
        ball([x + lean * 0.4 + 0.07 * size, y + stem * size * 0.4, z], [0.09 * size, 0.032 * size, 0.03 * size],
          STEM, detail, 'tiny', [0, 0, 0.5]),
        ...head(top, size, rnd, detail),
      ];
    },
  };
}

/** Petals round a middle, facing the child. */
function petals([x, y, z], { count, out, long, wide, spec, size, turn = 0 }, detail) {
  return Array.from({ length: detail.level ? count : Math.ceil(count * 0.7) }, (_, i) => {
    const angle = turn + (i / (detail.level ? count : Math.ceil(count * 0.7))) * Math.PI * 2;
    return ball([x + Math.cos(angle) * out * size, y + Math.sin(angle) * out * size, z],
      [long * size, wide * size, 0.026 * size], spec, detail, 'tiny', [0, 0, angle]);
  });
}

/** White daisy: many thin petals round a fat yellow button. */
const daisy = bloom('daisy', 0.34, (at, size, rnd, detail) => [
  ...petals(at, { count: 10, out: 0.11, long: 0.085, wide: 0.032, spec: { dark: '#dfe3f2', light: '#ffffff' }, size }, detail),
  ball([at[0], at[1], at[2] + 0.028 * size], [0.07 * size, 0.07 * size, 0.045 * size], { dark: '#e89a1c', light: '#ffd23e' }, detail),
]);

/** Buttercup: five round petals that make a cup. */
const buttercup = bloom('buttercup', 0.4, (at, size, rnd, detail) => [
  ...petals(at, { count: 5, out: 0.075, long: 0.075, wide: 0.068, spec: { dark: '#e8a800', light: '#ffe24a' }, size, turn: Math.PI / 2 }, detail),
  ball([at[0], at[1], at[2] + 0.03 * size], 0.035 * size, { dark: '#c98600', light: '#e9ad12' }, detail, 'tiny'),
]);

/** Poppy: four wide red petals and a dark heart. */
const poppy = bloom('poppy', 0.46, (at, size, rnd, detail) => [
  ...petals(at, { count: 4, out: 0.085, long: 0.11, wide: 0.1, spec: { dark: '#b8271f', light: '#f2503d' }, size, turn: Math.PI / 4 }, detail),
  ball([at[0], at[1], at[2] + 0.035 * size], 0.048 * size, { dark: '#1f1420', light: '#453049' }, detail),
]);

/** Cornflower: a ragged blue star on a thin stem. */
const cornflower = bloom('cornflower', 0.44, (at, size, rnd, detail) => [
  ...petals(at, { count: 8, out: 0.095, long: 0.09, wide: 0.018, spec: { dark: '#2b4fb8', light: '#5b8cff' }, size }, detail),
  ...petals(at, { count: 5, out: 0.04, long: 0.05, wide: 0.02, spec: { dark: '#4b2c9a', light: '#7a55d0' }, size, turn: 0.4 }, detail),
]);

/** Clover: a pink ball of little petals above three round leaves. */
const clover = bloom('clover', 0.26, ([x, y, z], size, rnd, detail) => [
  ball([x, y + 0.03 * size, z], [0.085 * size, 0.1 * size, 0.075 * size], { dark: '#c0508f', light: '#f59ac4' }, detail, 'mid'),
  ...[[-0.04, 0.09], [0.05, 0.07], [0, 0.12]].map(([dx, dy]) => ball([x + dx * size, y + dy * size, z + 0.05 * size],
    0.025 * size, '#ffc4de', detail, 'tiny')),
  ...[-1, 0, 1].map((k) => ball([x + k * 0.085 * size, y - 0.17 * size - Math.abs(k) * 0.02, z + 0.02],
    [0.06 * size, 0.045 * size, 0.016 * size], { dark: '#2f7a3a', light: '#54a651' }, detail, 'tiny')),
]);

export const BLOOMS = [daisy, buttercup, poppy, cornflower, clover];

/* ------------------------------------------------------------------ landmarks */

const WOOD = { dark: '#7a4c2b', light: '#b67a44' };
const PALE = { dark: '#b98a58', light: '#e4bb85' };

const landmark = (name, shapes) => ({ name, shapes });

/** A round bush of a young tree. */
const sapling = landmark('sapling', ([x, y, z], rnd, detail, colours) => [
  stick([x, y, z], [x + 0.02, y + 0.3, z], 0.045, WOOD, detail, 0.03),
  ball([x, y + 0.42, z], [0.2, 0.19, 0.16], colours.leaf, detail, 'big'),
  ball([x - 0.14, y + 0.34, z + 0.04], [0.11, 0.1, 0.09], colours.leaf, detail, 'mid'),
  ball([x + 0.15, y + 0.36, z + 0.03], [0.12, 0.11, 0.09], colours.leaf, detail, 'mid'),
]);

/** Three dandelion clocks. */
const clocks = landmark('clocks', ([x, y, z], rnd, detail) => [[-0.2, 0.34], [0.02, 0.5], [0.22, 0.4]].flatMap(([dx, tall]) => [
  stick([x + dx, y, z], [x + dx * 1.15, y + tall, z], 0.014, STEM, detail),
  ball([x + dx * 1.15, y + tall, z], 0.095, { dark: '#c6cde0', light: '#ffffff' }, detail, 'mid'),
  ball([x + dx * 1.15, y + tall, z + 0.09], 0.02, '#a89a72', detail, 'tiny'),
]));

/** A rock with moss. */
const boulder = landmark('boulder', ([x, y, z], rnd, detail, colours) => [
  ball([x, y + 0.17, z], [0.3, 0.24, 0.2], colours.stone, detail, 'big'),
  ball([x + 0.24, y + 0.08, z + 0.05], [0.14, 0.11, 0.12], colours.stone, detail, 'mid'),
  ball([x - 0.05, y + 0.35, z], [0.2, 0.08, 0.15], colours.leaf, detail, 'mid'),
]);

/** A short wooden fence. */
const fence = landmark('fence', ([x, y, z], rnd, detail) => [
  ...[-0.34, -0.11, 0.12, 0.35].map((dx) => plate([[x + dx - 0.05, y], [x + dx + 0.05, y], [x + dx + 0.05, y + 0.34],
    [x + dx, y + 0.42], [x + dx - 0.05, y + 0.34]], { z0: z - 0.03, z1: z + 0.03, bevel: 0.015, detail }, PALE)),
  ...[0.12, 0.26].map((h) => plate([[x - 0.44, y + h], [x + 0.45, y + h], [x + 0.45, y + h + 0.05], [x - 0.44, y + h + 0.05]],
    { z0: z - 0.07, z1: z - 0.035, detail }, WOOD)),
]);

/** Tall grass with seed heads. */
const reeds = landmark('seedgrass', ([x, y, z], rnd, detail, colours) => [-0.2, -0.09, 0.02, 0.13, 0.22].flatMap((dx, i) => {
  const tall = 0.34 + ((i * 7) % 3) * 0.09;
  const lean = dx * 0.55;
  return [
    blade([x + dx, y, z], tall, lean, colours.grass.blade, detail),
    ball([x + dx + lean, y + tall + 0.03, z], [0.028, 0.075, 0.025], { dark: '#b78a3a', light: '#e8c56a' }, detail, 'tiny', [0, 0, -lean]),
  ];
}));

/** A sawn stump with two little toadstools. */
const stump = landmark('stump', ([x, y, z], rnd, detail) => [
  stick([x, y - 0.04, z], [x, y + 0.24, z], 0.19, WOOD, detail, 0.17),
  ball([x, y + 0.24, z], [0.165, 0.03, 0.165], PALE, detail, 'mid'),
  ...[[0.24, 0.13], [0.34, 0.08]].flatMap(([dx, tall]) => [
    stick([x + dx, y, z + 0.08], [x + dx, y + tall, z + 0.08], 0.025, PALE, detail),
    ball([x + dx, y + tall, z + 0.08], [0.075, 0.048, 0.06], { dark: '#b04a2f', light: '#e8714c' }, detail),
  ]),
]);

/** A bird box on a post. */
const birdbox = landmark('birdbox', ([x, y, z], rnd, detail) => [
  stick([x, y, z], [x, y + 0.26, z], 0.035, WOOD, detail),
  plate([[x - 0.13, y + 0.24], [x + 0.13, y + 0.24], [x + 0.13, y + 0.47], [x, y + 0.57], [x - 0.13, y + 0.47]],
    { z0: z - 0.09, z1: z + 0.09, bevel: 0.02, detail }, PALE),
  plate([[x - 0.18, y + 0.45], [x, y + 0.6], [x + 0.18, y + 0.45], [x + 0.14, y + 0.43], [x, y + 0.545], [x - 0.14, y + 0.43]],
    { z0: z - 0.11, z1: z + 0.12, bevel: 0.015, detail }, { dark: '#b2402f', light: '#e0664a' }),
  ball([x, y + 0.38, z + 0.09], [0.045, 0.045, 0.012], '#3a2416', detail, 'small'),
]);

/** A small heap of hay. */
const hay = landmark('haycock', ([x, y, z], rnd, detail) => {
  const straw = { dark: '#bd8f34', light: '#f0cf72' };
  return [
    ball([x, y + 0.08, z], [0.34, 0.17, 0.22], straw, detail, 'big'),
    ball([x + 0.01, y + 0.24, z], [0.23, 0.17, 0.17], straw, detail, 'mid'),
    ball([x + 0.02, y + 0.39, z], [0.11, 0.11, 0.09], straw, detail, 'mid'),
    ...[-0.3, -0.12, 0.1, 0.27].map((dx) => blade([x + dx, y + 0.04, z + 0.21], 0.14, dx * 0.4, straw.light, detail)),
  ];
});

/** A bush full of red berries. */
const berries = landmark('berrybush', ([x, y, z], rnd, detail, colours) => {
  const leaf = colours.leaf;
  return [
    ball([x, y + 0.2, z], [0.27, 0.23, 0.18], leaf, detail, 'big'),
    ball([x - 0.24, y + 0.12, z + 0.03], [0.17, 0.15, 0.13], leaf, detail, 'mid'),
    ball([x + 0.24, y + 0.12, z + 0.02], [0.18, 0.15, 0.13], leaf, detail, 'mid'),
    ...[[-0.26, 0.16], [-0.12, 0.28], [0.06, 0.16], [0.13, 0.32], [0.27, 0.15], [0.01, 0.38]].map(([dx, dy]) => (
      ball([x + dx, y + dy, z + 0.18], 0.035, { dark: '#a81f34', light: '#ef4a58' }, detail, 'tiny'))),
  ];
});

/** Two very tall daisies. */
const giants = landmark('giantdaisy', ([x, y, z], rnd, detail) => [
  ...daisy.shapes([x - 0.14, y, z], 1.5, rnd, detail),
  ...daisy.shapes([x + 0.18, y, z + 0.04], 1.15, rnd, detail),
]);

export const LANDMARKS = [sapling, clocks, boulder, fence, reeds, stump, birdbox, hay, berries, giants];
