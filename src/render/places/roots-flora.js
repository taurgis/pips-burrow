/**
 * @file What grows among the tree roots: five small things that stand in for
 * the flowers of the meadow and ten for the top of the hill, as shapes of
 * `engine/geo.js`. Each has its own outline, so that they differ in grey too. A
 * small one stands with its foot at the given point; a thing on top is at most
 * 0.62 tall. No toadstool here is red with white spots: those are the two that
 * everybody bounces on.
 */

import { ball, between, blade, plate, stick } from './shapes.js';

/** @typedef {[number, number, number]} At */

export const FERN = { dark: '#3f7d2e', light: '#86c447' };
const DEEP = { dark: '#2b5a33', light: '#56944a' };
export const MOSS = { dark: '#56762a', light: '#9dbc43' };
export const BARK = { dark: '#5e4330', light: '#9a7454' };
const PALE = { dark: '#b9936a', light: '#e8cc9e' };
const CAP = { dark: '#a9702f', light: '#e0aa58' };
const CAP_GREY = { dark: '#8a7a72', light: '#c3b3a6' };
const STEM = { dark: '#d8caae', light: '#fbf0d8' };
const WHITE = { dark: '#d5d8e4', light: '#ffffff' };

const small = (name, shapes) => ({ name, shapes });

/** A toadstool with a brown cap. */
function toadstool([x, y, z], tall, wide, cap, detail) {
  return [
    stick([x, y, z], [x, y + tall, z], wide * 0.28, STEM, detail, wide * 0.22),
    ball([x, y + tall, z], [wide, wide * 0.62, wide * 0.8], cap, detail),
  ];
}

/** A little fern: three arched fronds with leaflets along them. */
const fern = small('fern', (/** @type {At} */ [x, y, z], size, rnd, detail) => [-1, 0.15, 1].flatMap((way) => {
  const lean = way * 0.2 * size + between(rnd, -0.02, 0.02);
  const tall = (0.34 - Math.abs(way) * 0.07) * size;
  return [
    blade([x, y, z], tall, lean, FERN, detail),
    ...(detail.level ? [0.45, 0.72] : [0.6]).flatMap((k) => [-1, 1].map((side) => ball(
      [x + lean * k + side * 0.035 * size, y + tall * k, z + 0.004], [0.045 * size * (1.15 - k), 0.018 * size, 0.012], FERN, detail, 'tiny', [0, 0, side * 0.5 - way * 0.3]))),
  ];
}));

const toadstools = small('toadstools', ([x, y, z], size, rnd, detail) => [
  ...toadstool([x - 0.05 * size, y, z], (0.19 + between(rnd, 0, 0.05)) * size, 0.085 * size, CAP, detail),
  ...toadstool([x + 0.08 * size, y, z + 0.03], 0.11 * size, 0.06 * size, CAP, detail),
]);

const cushion = small('moss', ([x, y, z], size, rnd, detail) => [
  ball([x, y + 0.04 * size, z], [0.13 * size, 0.085 * size, 0.08 * size], MOSS, detail, 'mid'),
  ...[-0.06, 0.01, 0.07].flatMap((dx) => {
    const tall = (0.17 + between(rnd, -0.03, 0.04)) * size;
    return [
      blade([x + dx * size, y + 0.08 * size, z + 0.02], tall - 0.08 * size, dx * 0.4, { dark: '#8a5a2a', light: '#b8803c' }, detail),
      ball([x + dx * size * 1.4, y + tall, z + 0.02], [0.018 * size, 0.026 * size, 0.012], '#c88a3a', detail, 'tiny'),
    ];
  }),
]);

/** Wood sorrel: three heart leaves on thin stalks and a white flower. */
const sorrel = small('sorrel', ([x, y, z], size, rnd, detail) => [
  ...[[-0.09, 0.13], [0.08, 0.1], [0.01, 0.2]].flatMap(([dx, dy]) => [
    blade([x, y, z], dy * size, dx * size, DEEP, detail),
    ...[0.3, 2.4, 4.5].map((a) => ball([x + dx * size + Math.cos(a) * 0.032 * size, y + dy * size + Math.sin(a) * 0.022 * size, z + 0.006],
      [0.038 * size, 0.026 * size, 0.012], FERN, detail, 'tiny', [0, 0, a])),
  ]),
  blade([x + 0.04 * size, y, z + 0.02], 0.27 * size, 0.09 * size, DEEP, detail),
  ball([x + 0.13 * size, y + 0.27 * size, z + 0.03], [0.04 * size, 0.035 * size, 0.025], WHITE, detail, 'tiny'),
]);

/** Lily of the valley: a bent stalk hung with bells between two broad leaves. */
const lily = small('lily', ([x, y, z], size, rnd, detail) => [
  ...[-1, 1].map((side) => ball([x + side * 0.07 * size, y + 0.13 * size, z - 0.01], [0.042 * size, 0.15 * size, 0.014], DEEP, detail, 'tiny', [0, 0, -side * 0.35])),
  blade([x, y, z + 0.01], 0.34 * size, 0.07 * size, FERN, detail),
  ...[[0.04, 0.22], [0.07, 0.28], [0.11, 0.33]].map(([dx, dy]) => ball([x + (dx + 0.03) * size, y + dy * size, z + 0.02],
    [0.028 * size, 0.032 * size, 0.022], WHITE, detail, 'tiny')),
]);

export const GROWTH = [fern, toadstools, cushion, sorrel, lily];

/* --------------------------------------------------------- things on top */

const thing = (name, shapes) => ({ name, shapes });

/** A stump with shelf fungus on its side. */
const shelfStump = thing('shelfstump', ([x, y, z], rnd, detail) => [
  stick([x, y - 0.04, z], [x, y + 0.36, z], 0.18, BARK, detail, 0.15),
  ball([x, y + 0.36, z], [0.145, 0.028, 0.14], PALE, detail, 'mid'),
  ...[[0.16, 0.12], [0.17, 0.23], [-0.17, 0.17]].map(([dx, dy]) => ball([x + dx, y + dy, z + 0.08], [0.11, 0.03, 0.08], CAP, detail)),
]);

const log = thing('log', ([x, y, z], rnd, detail, colours) => [
  stick([x - 0.36, y + 0.13, z], [x + 0.32, y + 0.14, z], 0.13, BARK, detail, 0.115),
  ball([x + 0.32, y + 0.14, z], [0.03, 0.11, 0.11], PALE, detail, 'mid'),
  ball([x + 0.335, y + 0.14, z + 0.005], [0.02, 0.05, 0.05], BARK, detail),
  ball([x - 0.12, y + 0.26, z], [0.15, 0.05, 0.09], colours.leaf, detail),
  stick([x - 0.05, y + 0.2, z], [x + 0.04, y + 0.42, z], 0.035, BARK, detail, 0.015),
]);

/** A heap of acorns, each with its cap. */
const acorns = thing('acorns', ([x, y, z], rnd, detail) => [[-0.17, 0.11, 0], [0.16, 0.11, 0], [0, 0.11, 0.06], [-0.07, 0.29, 0.02], [0.1, 0.28, 0]]
  .flatMap(([dx, dy, dz]) => [
    ball([x + dx, y + dy, z + dz], [0.085, 0.11, 0.085], CAP, detail),
    ball([x + dx, y + dy + 0.08, z + dz], [0.095, 0.052, 0.095], BARK, detail),
    stick([x + dx, y + dy + 0.11, z + dz], [x + dx + 0.015, y + dy + 0.17, z + dz], 0.012, BARK, detail),
  ]));

const cone = thing('pinecone', ([x, y, z], rnd, detail) => [
  ball([x, y + 0.24, z], [0.13, 0.25, 0.11], BARK, detail, 'mid'),
  ...Array.from({ length: 13 }, (_, i) => {
    const k = i / 12;
    return ball([x + (i % 2 ? 1 : -1) * 0.12 * Math.sin(Math.PI * (0.15 + 0.75 * k)) * (0.45 + (i % 3) * 0.28), y + 0.06 + k * 0.4, z + 0.09],
      [0.055, 0.028, 0.045], PALE, detail, 'tiny', [0.4, 0, (i % 2 ? -0.35 : 0.35)]);
  }),
]);

const mossStone = thing('mossstone', ([x, y, z], rnd, detail, colours) => [
  ball([x, y + 0.15, z], [0.34, 0.2, 0.2], colours.stone, detail, 'big'),
  ball([x - 0.08, y + 0.3, z + 0.02], [0.23, 0.09, 0.17], colours.leaf, detail, 'mid'),
  ball([x + 0.2, y + 0.23, z + 0.08], [0.12, 0.07, 0.1], colours.leaf, detail),
  ...fern.shapes([x + 0.3, y, z + 0.06], 1.2, rnd, detail),
]);

const bigFern = thing('bigfern', ([x, y, z], rnd, detail) => [
  ...fern.shapes([x, y, z], 1.75, rnd, detail),
  ...fern.shapes([x + 0.12, y, z - 0.04], 1.25, rnd, detail),
]);

const ring = thing('mushroomring', ([x, y, z], rnd, detail) => [
  ...toadstool([x - 0.22, y, z], 0.22, 0.12, CAP_GREY, detail),
  ...toadstool([x + 0.01, y, z - 0.02], 0.42, 0.18, CAP, detail),
  ...toadstool([x + 0.25, y, z + 0.04], 0.16, 0.1, CAP_GREY, detail),
]);

/** A hollow stump with a dark hole and two twigs. */
const hollow = thing('hollowstump', ([x, y, z], rnd, detail) => [
  stick([x, y - 0.04, z], [x, y + 0.44, z], 0.2, BARK, detail, 0.17),
  ball([x, y + 0.22, z + 0.19], [0.075, 0.12, 0.02], '#2a1a10', detail, 'mid'),
  ...[[-0.13, 0.56], [0.1, 0.5]].map(([dx, dy]) => stick([x + dx * 0.8, y + 0.4, z], [x + dx * 1.3, y + dy + 0.04, z], 0.045, BARK, detail, 0.008)),
]);

const nest = thing('nest', ([x, y, z], rnd, detail) => [
  ball([x, y + 0.12, z], [0.29, 0.12, 0.19], BARK, detail, 'mid'),
  ...[[-0.11, 0.24], [0.02, 0.26], [0.13, 0.23]].map(([dx, dy]) => ball([x + dx, y + dy, z + 0.04], [0.062, 0.085, 0.06], { dark: '#8fc0c8', light: '#d8f4f4' }, detail)),
  ball([x, y + 0.15, z + 0.08], [0.3, 0.07, 0.14], PALE, detail, 'mid'),
  ...[-0.26, 0.2].map((dx, i) => stick([x + dx, y + 0.13, z + 0.12], [x + dx + (i ? 0.18 : -0.14), y + 0.21, z + 0.12], 0.012, BARK, detail)),
]);

/** A holly sprig with red berries. */
const holly = thing('holly', ([x, y, z], rnd, detail) => [
  stick([x, y, z], [x, y + 0.24, z], 0.03, BARK, detail),
  ...[[-0.19, 0.22, 0.5], [0.19, 0.24, -0.5], [-0.11, 0.42, 1], [0.12, 0.43, -1], [0, 0.5, 1.57]].map(([dx, dy, turn]) => (
    plate([[-0.14, 0], [-0.07, 0.03], [-0.04, 0.08], [0.03, 0.045], [0.08, 0.07], [0.15, 0], [0.08, -0.07], [0.03, -0.045], [-0.04, -0.08], [-0.07, -0.03]]
      .map(([u, v]) => /** @type {[number, number]} */ ([x + dx + u * Math.cos(turn) - v * Math.sin(turn), y + dy + u * Math.sin(turn) + v * Math.cos(turn)])),
    { z0: z, z1: z + 0.03, detail }, DEEP))),
  ...[[-0.04, 0.27], [0.05, 0.3], [0.01, 0.22]].map(([dx, dy]) => ball([x + dx, y + dy, z + 0.07], 0.045, { dark: '#a81f34', light: '#ef4a58' }, detail)),
]);

export const WOODLAND = [shelfStump, log, acorns, cone, mossStone, bigFern, ring, hollow, nest, holly];
