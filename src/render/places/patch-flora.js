/**
 * @file What grows in the vegetable garden: five crops that stand in for the
 * flowers of the meadow and ten things for the top of the hill, as shapes of
 * `engine/geo.js`. Each has its own outline, so that they differ in grey too. A
 * crop stands with its foot at the given point; a thing on top is at most 0.62
 * tall.
 */

import { ball, between, blade, plate, stick } from './shapes.js';

/** @typedef {[number, number, number]} At */

const LEAF = { dark: '#4f8a2c', light: '#8dc43e' };
const PALE_LEAF = { dark: '#86ab48', light: '#cfe278' };
const BLUE_LEAF = { dark: '#5f8a66', light: '#a9d09a' };
const ORANGE = { dark: '#d25c12', light: '#ff9a2e' };
const RED = { dark: '#ab1f2c', light: '#f0525a' };
const WHITE = { dark: '#d9d6c4', light: '#fffdf0' };
const YELLOW = { dark: '#e29d00', light: '#ffd93a' };
const WOOD = { dark: '#7a4c2b', light: '#b67a44' };
const PALE = { dark: '#b98a58', light: '#e4bb85' };
const CLAY = { dark: '#a04f2c', light: '#d98256' };
const TIN = { dark: '#4a6f86', light: '#8fb8cc' };
const STRAW = { dark: '#bd8f34', light: '#f0cf72' };

const crop = (name, shapes) => ({ name, shapes });

/** A carrot: its orange shoulder out of the soil and feathery green above it. */
const carrot = crop('carrot', (/** @type {At} */ [x, y, z], size, rnd, detail) => [
  ball([x, y + 0.04 * size, z], [0.07 * size, 0.09 * size, 0.06 * size], ORANGE, detail),
  ...[-0.16, -0.08, 0, 0.08, 0.16].flatMap((dx, i) => {
    const tall = (0.2 + (i % 2) * 0.07 + between(rnd, 0, 0.05)) * size;
    return [
      blade([x + dx * 0.2 * size, y + 0.1 * size, z + 0.01], tall, dx * 0.9 * size, LEAF, detail),
      ...(detail.level ? [ball([x + dx * 1.1 * size, y + 0.1 * size + tall, z + 0.01], [0.04 * size, 0.026 * size, 0.02], PALE_LEAF, detail, 'tiny', [0, 0, -dx * 3])] : []),
    ];
  }),
]);

/** A cabbage: a round head in a collar of wide leaves. */
const cabbage = crop('cabbage', ([x, y, z], size, rnd, detail) => [
  ball([x, y + 0.12 * size, z], [0.11 * size, 0.11 * size, 0.09 * size], PALE_LEAF, detail),
  ...[[-0.12, 0.07, 0.8], [0.12, 0.07, -0.8], [-0.07, 0.04, 0.25], [0.07, 0.04, -0.25]].map(([dx, dy, turn], i) => ball(
    [x + dx * size, y + dy * size, z + (i > 1 ? 0.07 : -0.04) * size], [0.1 * size, 0.055 * size, 0.035 * size], BLUE_LEAF, detail, 'tiny', [0, 0, turn])),
]);

/** A leek: a white foot and long flat leaves. */
const leek = crop('leek', ([x, y, z], size, rnd, detail) => [
  stick([x, y, z], [x, y + 0.2 * size, z], 0.045 * size, WHITE, detail, 0.032 * size),
  ...[-0.2, -0.06, 0.07, 0.19].map((lean, i) => blade([x, y + 0.17 * size, z + i * 0.004],
    (0.34 - Math.abs(lean) * 0.6) * size, (lean + between(rnd, -0.02, 0.02)) * size, BLUE_LEAF, detail)),
  ball([x, y + 0.19 * size, z + 0.01], [0.04 * size, 0.05 * size, 0.035], PALE_LEAF, detail, 'tiny'),
]);

/** A radish: a red ball with a white tip and three upright leaves. */
const radish = crop('radish', ([x, y, z], size, rnd, detail) => [
  ball([x, y + 0.075 * size, z], [0.085 * size, 0.08 * size, 0.07 * size], RED, detail),
  ball([x, y + 0.02 * size, z + 0.05], [0.025 * size, 0.03 * size, 0.02], WHITE, detail, 'tiny'),
  ...[-0.55, 0.05, 0.6].map((turn) => ball([x - Math.sin(turn) * 0.11 * size, y + (0.15 + Math.cos(turn) * 0.09) * size, z],
    [0.045 * size, 0.1 * size, 0.02], LEAF, detail, 'tiny', [0, 0, turn + between(rnd, -0.1, 0.1)])),
]);

/** A strawberry plant: three leaves, two berries and a white flower. */
const strawberry = crop('strawberry', ([x, y, z], size, rnd, detail) => [
  ...[[-0.11, 0.1, 0.5], [0.1, 0.11, -0.5], [0, 0.17, 0]].map(([dx, dy, turn]) => ball(
    [x + dx * size, y + dy * size, z - 0.02], [0.085 * size, 0.06 * size, 0.025], LEAF, detail, 'tiny', [0, 0, turn])),
  ...[[-0.09, 0.05], [0.08, 0.04]].map(([dx, dy]) => ball([x + dx * size, y + dy * size, z + 0.05],
    [0.042 * size, 0.055 * size, 0.035 * size], RED, detail)),
  ...[0, 1.26, 2.51, 3.77, 5.03].map((a) => ball([x + 0.02 * size + Math.cos(a) * 0.035 * size, y + 0.21 * size + Math.sin(a) * 0.035 * size, z + 0.04],
    0.025 * size, WHITE, detail, 'tiny')),
  ball([x + 0.02 * size, y + 0.21 * size, z + 0.06], 0.022 * size, YELLOW, detail, 'tiny'),
]);

export const CROPS = [carrot, cabbage, leek, radish, strawberry];

/* --------------------------------------------------------- things on top */

const thing = (name, shapes) => ({ name, shapes });

const pumpkin = thing('pumpkin', ([x, y, z], rnd, detail) => [
  ...[-0.17, 0, 0.17].map((dx) => ball([x + dx, y + 0.19, z + (dx ? 0 : 0.03)], [0.17, 0.2, 0.15], ORANGE, detail, 'mid')),
  stick([x, y + 0.37, z], [x + 0.05, y + 0.47, z], 0.035, LEAF, detail, 0.025),
  ball([x - 0.14, y + 0.42, z], [0.11, 0.05, 0.05], LEAF, detail, 'tiny', [0, 0, 0.4]),
]);

/** A sunflower head facing the child: a ring of petals round a dark round heart. */
export function sunflowerHead([x, y, z], size, detail) {
  const count = detail.level ? 9 : 7;
  return [
    ...Array.from({ length: count }, (_, i) => {
      const a = (i / count) * Math.PI * 2;
      return ball([x + Math.cos(a) * 0.1 * size, y + Math.sin(a) * 0.1 * size, z], [0.065 * size, 0.032 * size, 0.018], YELLOW, detail, 'tiny', [0, 0, a]);
    }),
    ball([x, y, z + 0.02], [0.075 * size, 0.075 * size, 0.035], { dark: '#3d2410', light: '#7a4a22' }, detail),
  ];
}

const sunflowers = thing('sunflowers', ([x, y, z], rnd, detail) => [[-0.14, 0.44, 1], [0.17, 0.3, 0.8]].flatMap(([dx, tall, size]) => [
  stick([x + dx, y, z], [x + dx, y + tall, z], 0.022, LEAF, detail),
  ball([x + dx + 0.08 * size, y + tall * 0.45, z], [0.1 * size, 0.045 * size, 0.03], LEAF, detail, 'tiny', [0, 0, 0.5]),
  ...sunflowerHead([x + dx, y + tall, z + 0.04], size, detail),
]));

const beanpoles = thing('beanpoles', ([x, y, z], rnd, detail) => [
  ...[-0.26, -0.09, 0.09, 0.26].map((dx) => stick([x + dx, y, z], [x + dx * 0.12, y + 0.6, z], 0.016, PALE, detail)),
  ...[[-0.16, 0.16], [0.13, 0.12], [-0.09, 0.3], [0.1, 0.34], [0, 0.46], [0.03, 0.2]].map(([dx, dy], i) => ball(
    [x + dx, y + dy, z + 0.04], [0.065, 0.045, 0.03], LEAF, detail, 'tiny', [0, 0, i % 2 ? 0.6 : -0.6])),
]);

const scarecrow = thing('scarecrow', ([x, y, z], rnd, detail) => [
  stick([x, y, z], [x, y + 0.34, z], 0.026, WOOD, detail),
  stick([x - 0.26, y + 0.3, z - 0.01], [x + 0.26, y + 0.3, z - 0.01], 0.022, WOOD, detail),
  plate([[x - 0.15, y + 0.12], [x + 0.15, y + 0.12], [x + 0.2, y + 0.33], [x - 0.2, y + 0.33]], { z0: z, z1: z + 0.05, bevel: 0.012, detail }, RED),
  ball([x, y + 0.42, z + 0.02], [0.09, 0.09, 0.08], PALE, detail, 'mid'),
  ball([x, y + 0.48, z + 0.02], [0.17, 0.025, 0.12], STRAW, detail, 'mid'),
  ball([x, y + 0.52, z + 0.02], [0.08, 0.06, 0.07], STRAW, detail),
]);

const barrow = thing('barrow', ([x, y, z], rnd, detail) => [
  plate([[x - 0.2, y + 0.14], [x + 0.18, y + 0.14], [x + 0.28, y + 0.34], [x - 0.3, y + 0.34]], { z0: z - 0.09, z1: z + 0.09, bevel: 0.02, detail }, TIN),
  ball([x + 0.2, y + 0.09, z + 0.11], [0.09, 0.09, 0.03], '#3b2a2f', detail, 'mid'),
  stick([x - 0.22, y + 0.3, z + 0.1], [x - 0.42, y + 0.38, z + 0.1], 0.018, WOOD, detail),
  stick([x - 0.18, y, z + 0.1], [x - 0.14, y + 0.16, z + 0.1], 0.02, WOOD, detail),
  ...[-0.14, 0.03, 0.17].map((dx, i) => ball([x + dx, y + 0.37, z], [0.09, 0.08, 0.08], i % 2 ? LEAF : ORANGE, detail)),
]);

const pots = thing('pots', ([x, y, z], rnd, detail) => [[-0.14, 0, 1], [0.15, 0, 1], [0, 0.2, 0.9]].flatMap(([dx, dy, s]) => [
  stick([x + dx, y + dy, z], [x + dx, y + dy + 0.17 * s, z], 0.085 * s, CLAY, detail, 0.115 * s),
  stick([x + dx, y + dy + 0.17 * s, z], [x + dx, y + dy + 0.215 * s, z], 0.13 * s, CLAY, detail),
]).concat(blade([x, y + 0.4, z], 0.16, 0.06, LEAF, detail), blade([x, y + 0.4, z], 0.14, -0.07, LEAF, detail)));

/** A board on a stake with a carrot drawn on it. */
const sign = thing('sign', ([x, y, z], rnd, detail) => [
  stick([x, y, z], [x, y + 0.3, z], 0.028, WOOD, detail),
  plate([[x - 0.2, y + 0.26], [x + 0.2, y + 0.26], [x + 0.2, y + 0.56], [x - 0.2, y + 0.56]], { z0: z + 0.01, z1: z + 0.06, bevel: 0.015, detail }, PALE),
  plate([[x - 0.12, y + 0.42], [x + 0.06, y + 0.47], [x + 0.06, y + 0.36]], { z0: z + 0.06, z1: z + 0.07, detail }, ORANGE),
  ...[0.02, -0.04].map((h) => plate([[x + 0.06, y + 0.415 + h], [x + 0.15, y + 0.44 + h * 2], [x + 0.14, y + 0.4 + h * 2]],
    { z0: z + 0.06, z1: z + 0.07, detail }, LEAF)),
]);

const tomatoes = thing('tomatoes', ([x, y, z], rnd, detail) => [
  stick([x, y, z], [x, y + 0.6, z], 0.018, PALE, detail),
  ...[[-0.13, 0.2], [0.14, 0.26], [-0.1, 0.4], [0.1, 0.46], [0, 0.56]].map(([dx, dy], i) => ball(
    [x + dx, y + dy, z + 0.02], [0.11, 0.06, 0.04], LEAF, detail, 'tiny', [0, 0, i % 2 ? -0.5 : 0.5])),
  ...[[-0.09, 0.13], [0.09, 0.17], [0.03, 0.33], [-0.12, 0.32]].map(([dx, dy]) => ball([x + dx, y + dy, z + 0.07], 0.055, RED, detail)),
]);

const rhubarb = thing('rhubarb', ([x, y, z], rnd, detail) => [[-0.27, 0.27, 0.7], [0.27, 0.3, -0.7], [-0.05, 0.43, 0.1]].flatMap(([dx, dy, turn]) => [
  stick([x, y, z], [x + dx * 0.8, y + dy * 0.85, z], 0.026, RED, detail, 0.018),
  ball([x + dx, y + dy, z + 0.02], [0.19, 0.13, 0.04], LEAF, detail, 'mid', [0, 0, turn]),
]));

/** A spade and a fork stuck in the soil. */
const tools = thing('tools', ([x, y, z], rnd, detail) => [
  stick([x - 0.14, y + 0.12, z], [x - 0.22, y + 0.56, z], 0.022, WOOD, detail),
  stick([x - 0.28, y + 0.55, z], [x - 0.16, y + 0.575, z], 0.022, WOOD, detail),
  plate([[x - 0.21, y - 0.02], [x - 0.07, y - 0.02], [x - 0.08, y + 0.16], [x - 0.2, y + 0.16]], { z0: z - 0.02, z1: z + 0.02, detail }, TIN),
  stick([x + 0.14, y + 0.15, z], [x + 0.22, y + 0.56, z], 0.022, WOOD, detail),
  stick([x + 0.06, y + 0.14, z], [x + 0.23, y + 0.14, z], 0.018, TIN, detail),
  ...[0.07, 0.145, 0.22].map((dx) => stick([x + dx - 0.01, y - 0.03, z], [x + dx, y + 0.14, z], 0.012, TIN, detail)),
]);

export const THINGS = [pumpkin, sunflowers, beanpoles, scarecrow, barrow, pots, sign, tomatoes, rhubarb, tools];
