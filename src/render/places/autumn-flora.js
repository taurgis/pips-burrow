/**
 * @file What grows on and around a hill in the autumn wood: five small things
 * instead of flowers and ten things for the top of the hill. The same forms as
 * flora.js: each stands with its foot at the given point, each kind has its own
 * outline, and a landmark is at most 0.62 tall.
 */

import { LEAVES } from './autumn-leaf.js';
import { ball, between, blade, plate, stick } from './shapes.js';

/** @typedef {[number, number, number]} At */

const soft = (dark, light) => ({ dark, light });
const STEM = soft('#7a5a22', '#b98d3a');
const WOOD = soft('#6b4028', '#a86c42');
const PALE = soft('#c2a070', '#efd9ae');
const CAP = soft('#8a4a22', '#c9803e');

/** A leaf as a thin slab, standing up and facing the child. */
export function leafSlab(kind, [x, y, z], size, turn, spec, detail) {
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  const points = LEAVES[kind].map(([u, v]) => /** @type {[number, number]} */ (
    [x + (u * c - v * s) * size, y + (u * s + v * c) * size]));
  return plate(points, { z0: z - 0.008, z1: z + 0.008, detail }, spec);
}

function thing(name, stem, head) {
  return {
    name,
    shapes(/** @type {At} */ [x, y, z], size, rnd, detail) {
      const lean = between(rnd, -0.05, 0.05);
      const top = /** @type {At} */ ([x + lean, y + stem * size, z]);
      return [stick([x, y, z], top, 0.016 * size, STEM, detail), ...head(top, size, rnd, detail, [x, y, z])];
    },
  };
}

/** Michaelmas daisy: many thin purple petals, late in the year. */
const aster = thing('aster', 0.36, ([x, y, z], size, rnd, detail) => [
  ...Array.from({ length: detail.level ? 11 : 7 }, (_, i) => {
    const angle = (i / (detail.level ? 11 : 7)) * Math.PI * 2;
    return ball([x + Math.cos(angle) * 0.085 * size, y + Math.sin(angle) * 0.085 * size, z],
      [0.066 * size, 0.017 * size, 0.018 * size], soft('#7a4fb0', '#b48ae6'), detail, 'tiny', [0, 0, angle]);
  }),
  ball([x, y, z + 0.03 * size], 0.045 * size, soft('#c98a10', '#ffd040'), detail, 'small'),
]);

/** A brown mushroom with a fat foot. */
const bolete = {
  name: 'bolete',
  shapes(/** @type {At} */ [x, y, z], size, rnd, detail) {
    const tall = between(rnd, 0.12, 0.17) * size;
    return [
      ball([x, y + tall * 0.55, z], [0.055 * size, tall * 0.65, 0.05 * size], PALE, detail, 'small'),
      ball([x, y + tall * 1.15, z], [0.13 * size, 0.075 * size, 0.1 * size], CAP, detail, 'mid'),
      ball([x + 0.14 * size, y + tall * 0.35, z + 0.03], [0.03 * size, tall * 0.4, 0.03 * size], PALE, detail, 'tiny'),
      ball([x + 0.14 * size, y + tall * 0.7, z + 0.03], [0.065 * size, 0.042 * size, 0.055 * size], CAP, detail, 'tiny'),
    ];
  },
};

/** A fallen leaf that has stuck upright in the grass. */
const leaf = {
  name: 'leaf',
  shapes(/** @type {At} */ [x, y, z], size, rnd, detail) {
    const spec = [soft('#b5321c', '#ee5a32'), soft('#c96a0a', '#ffa024'), soft('#c8950a', '#ffd23a')][Math.floor(rnd() * 3)];
    const turn = between(rnd, -0.5, 0.5);
    return [
      stick([x, y, z], [x - Math.sin(turn) * 0.09 * size, y + 0.09 * size, z], 0.011 * size, STEM, detail),
      leafSlab(Math.floor(rnd() * 3), [x - Math.sin(turn) * 0.2 * size, y + 0.19 * size, z], 1.3 * size, turn, spec, detail),
    ];
  },
};

/** Heather: thin spikes of tiny pink bells. */
const heather = {
  name: 'heather',
  shapes(/** @type {At} */ [x, y, z], size, rnd, detail) {
    return [[-0.08, 0.2, -0.25], [0, 0.3, 0], [0.08, 0.23, 0.25]].flatMap(([dx, tall, lean]) => [
      stick([x + dx, y, z], [x + dx + lean * tall, y + tall * size, z], 0.01 * size, soft('#5a5a30', '#8a8a48'), detail),
      ...[0.55, 0.75, 0.95].map((up) => ball([x + dx + lean * tall * up, y + tall * size * up, z + 0.02], [0.03 * size, 0.032 * size, 0.022 * size], soft('#b04a86', '#e884bc'), detail, 'tiny')),
    ]);
  },
};

/** An acorn in its cup, on a twig. */
const acorn = thing('acorn', 0.22, ([x, y, z], size) => [
  ball([x, y - 0.015 * size, z + 0.01], [0.055 * size, 0.08 * size, 0.05 * size], soft('#b8801c', '#eab44a'), { small: [7, 5] }, 'small'),
  ball([x, y + 0.04 * size, z + 0.01], [0.066 * size, 0.04 * size, 0.058 * size], soft('#5a3a1e', '#96683a'), { small: [7, 5] }, 'small'),
]);

export const BLOOMS = [aster, bolete, leaf, heather, acorn];

/* ------------------------------------------------------------------ landmarks */

const landmark = (name, shapes) => ({ name, shapes });

/** A young tree with a red and orange head. */
const maple = landmark('red maple', ([x, y, z], rnd, detail) => [
  stick([x, y, z], [x + 0.02, y + 0.3, z], 0.045, WOOD, detail, 0.03),
  ball([x, y + 0.42, z], [0.22, 0.19, 0.16], soft('#a8261a', '#e8492a'), detail, 'big'),
  ball([x - 0.16, y + 0.33, z + 0.04], [0.12, 0.11, 0.1], soft('#c4600a', '#f5901c'), detail, 'mid'),
  ball([x + 0.16, y + 0.37, z + 0.03], [0.13, 0.12, 0.1], soft('#c4600a', '#f5901c'), detail, 'mid'),
  leafSlab(0, [x + 0.3, y + 0.16, z + 0.02], 1.1, 0.8, soft('#b5321c', '#ee5a32'), detail),
]);

/** A family of brown toadstools. */
const toadstools = landmark('toadstools', ([x, y, z], rnd, detail) => [[-0.2, 0.2, 0.12], [0.04, 0.38, 0.17], [0.24, 0.14, 0.09]].flatMap(([dx, tall, wide]) => [
  stick([x + dx, y - 0.02, z], [x + dx, y + tall, z], wide * 0.3, PALE, detail, wide * 0.22),
  ball([x + dx, y + tall, z], [wide, wide * 0.62, wide * 0.8], CAP, detail, 'mid'),
]));

/** Two great acorns under an oak leaf. */
const acorns = landmark('acorns', ([x, y, z], rnd, detail) => [
  leafSlab(1, [x - 0.04, y + 0.26, z - 0.1], 2.4, -0.35, soft('#8a5a12', '#c98d24'), detail),
  ...[[-0.11, 0.0], [0.15, -0.02]].flatMap(([dx, dy]) => [
    ball([x + dx, y + 0.12 + dy, z], [0.11, 0.15, 0.1], soft('#a8701a', '#e3ac44'), detail, 'big'),
    ball([x + dx, y + 0.22 + dy, z], [0.125, 0.07, 0.115], soft('#4f3218', '#8a5e34'), detail, 'mid'),
    stick([x + dx, y + 0.27 + dy, z], [x + dx + 0.03, y + 0.35 + dy, z], 0.014, WOOD, detail),
  ]),
]);

/** A small heap of conkers. */
const conkers = landmark('conkers', ([x, y, z], rnd, detail) => [[-0.2, 0.09, 0], [0.0, 0.1, 0.03], [0.2, 0.085, 0], [-0.09, 0.24, -0.02], [0.11, 0.235, -0.01], [0.01, 0.37, -0.03]]
  .flatMap(([dx, dy, dz]) => [
    ball([x + dx, y + dy, z + dz], [0.11, 0.1, 0.095], soft('#4a1d0c', '#9a4520'), detail, 'mid'),
    ball([x + dx - 0.02, y + dy - 0.03, z + dz + 0.085], [0.045, 0.03, 0.015], '#e8d2a8', detail, 'tiny'),
  ]));

/** A round orange pumpkin with a curly stalk. */
const pumpkin = landmark('pumpkin', ([x, y, z], rnd, detail) => [
  ...[-0.17, 0.17, -0.08, 0.08, 0].map((dx, i) => ball([x + dx, y + 0.2, z + (i === 4 ? 0.07 : i > 1 ? 0.035 : 0)], [0.14, 0.2 + (i === 4 ? 0.02 : 0), 0.14], soft('#c4560a', '#ff8c1e'), detail, 'mid')),
  stick([x, y + 0.39, z + 0.05], [x + 0.05, y + 0.52, z + 0.05], 0.035, soft('#4f6a20', '#86a83a'), detail, 0.02),
  ball([x + 0.15, y + 0.45, z + 0.06], [0.11, 0.05, 0.02], soft('#4f7a24', '#8ab83e'), detail, 'small', [0, 0, 0.4]),
]);

/** A fallen log with fungus like little shelves. */
const log = landmark('log', ([x, y, z], rnd, detail) => [
  stick([x - 0.34, y + 0.13, z], [x + 0.3, y + 0.13, z], 0.14, WOOD, detail),
  ball([x + 0.3, y + 0.13, z], [0.035, 0.135, 0.135], PALE, detail, 'big'),
  ball([x + 0.315, y + 0.13, z + 0.01], [0.02, 0.07, 0.07], '#9a6a40', detail, 'small'),
  ...[[-0.18, 0.2], [-0.04, 0.12], [-0.1, 0.3]].map(([dx, dy]) => ball([x + dx, y + dy, z + 0.14], [0.09, 0.028, 0.06], soft('#c47a14', '#ffc24a'), detail, 'small')),
]);

/** A bush with orange rose hips. */
const rosehips = landmark('rose hips', ([x, y, z], rnd, detail) => [
  ...[[-0.2, 0.16, 0.16], [0.02, 0.28, 0.21], [0.22, 0.14, 0.15]].map(([dx, dy, r]) => ball([x + dx, y + dy, z], [r, r * 0.82, r * 0.6], soft('#6a4a12', '#b08424'), detail, 'mid')),
  ...[[-0.28, 0.2], [-0.12, 0.12], [-0.04, 0.34], [0.08, 0.22], [0.16, 0.38], [0.28, 0.17], [-0.2, 0.3], [0.03, 0.44]].map(([dx, dy]) => (
    ball([x + dx, y + dy, z + 0.17], [0.032, 0.046, 0.03], soft('#b3200f', '#ff5a2a'), detail, 'tiny'))),
]);

/** A pine cone standing on its stalk end. */
const pinecone = landmark('pine cone', ([x, y, z], rnd, detail) => [
  ...[0, 1, 2, 3, 4].flatMap((row) => {
    const wide = 0.19 - row * 0.032;
    const count = 4 - Math.floor(row / 2);
    return Array.from({ length: count }, (_, i) => ball([x + (i - (count - 1) / 2) * wide * 0.62, y + 0.06 + row * 0.085, z + (i % 2) * 0.03],
      [wide * 0.45, 0.06, 0.07], soft('#4a2c16', '#96623a'), detail, 'small', [0, 0, ((i - (count - 1) / 2) / count) * -0.8]));
  }),
  ball([x, y + 0.5, z], [0.035, 0.055, 0.035], '#96623a', detail, 'tiny'),
  blade([x + 0.22, y, z], 0.2, 0.08, STEM, detail),
]);

/** A fern that has turned gold. */
const fern = landmark('golden fern', ([x, y, z], rnd, detail) => [[-0.27, 0.34], [-0.13, 0.5], [0.02, 0.58], [0.16, 0.48], [0.29, 0.3]].flatMap(([dx, tall]) => [
  stick([x, y, z], [x + dx, y + tall, z], 0.011, STEM, detail),
  ...[0.45, 0.62, 0.79, 0.96].flatMap((up) => [-1, 1].map((side) => ball(
    [x + dx * up + side * 0.045, y + tall * up, z + 0.01], [0.055 * (1.2 - up * 0.6), 0.02, 0.012], soft('#b9700c', '#f4b52c'), detail, 'tiny', [0, 0, side * 0.6]))),
]));

/** Sheaves of corn stalks tied together. */
const shock = landmark('corn sheaf', ([x, y, z], rnd, detail) => [
  ...[-0.24, -0.14, -0.05, 0.05, 0.14, 0.24].map((dx) => stick([x + dx, y, z], [x - dx * 0.35, y + 0.52, z], 0.024, soft('#b98a2a', '#f2cf6a'), detail)),
  ball([x, y + 0.36, z + 0.02], [0.09, 0.035, 0.07], soft('#8a3a1a', '#c4602e'), detail, 'small'),
  ...[-0.12, 0.02, 0.13].map((dx, i) => blade([x + dx * 0.3, y + 0.45, z + 0.03], 0.17 - i * 0.02, dx, soft('#c9a040', '#ffe08a'), detail)),
]);

export const LANDMARKS = [maple, toadstools, acorns, conkers, pumpkin, log, rosehips, pinecone, fern, shock];
