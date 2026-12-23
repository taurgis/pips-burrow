/**
 * @file What grows on and around a hill at the stream: five water-loving flowers
 * and ten things for the top of the hill. The same forms as flora.js: a flower
 * stands with its foot at the given point, each kind has its own outline, and a
 * landmark is at most 0.62 tall.
 */

import { ball, between, blade, plate, stick } from './shapes.js';

/** @typedef {[number, number, number]} At */

const soft = (dark, light) => ({ dark, light });
const STEM = soft('#2f7d63', '#55b48c');
const REED = soft('#4a8a5a', '#8cc98a');
const WOOD = soft('#6f5846', '#a58a70');
const PALE = soft('#b39a7a', '#dccaa8');

function bloom(name, stem, head) {
  return {
    name,
    shapes(/** @type {At} */ [x, y, z], size, rnd, detail) {
      const lean = between(rnd, -0.05, 0.05);
      const top = /** @type {At} */ ([x + lean, y + stem * size, z]);
      return [stick([x, y, z], top, 0.015 * size, STEM, detail), ...head(top, size, rnd, detail, [x, y, z])];
    },
  };
}

/** Flat petals round a middle, facing the child. */
function petals([x, y, z], { count, out, long, wide, spec, size, turn = 0 }, detail) {
  const n = detail.level ? count : Math.ceil(count * 0.7);
  return Array.from({ length: n }, (_, i) => {
    const angle = turn + (i / n) * Math.PI * 2;
    return ball([x + Math.cos(angle) * out * size, y + Math.sin(angle) * out * size, z],
      [long * size, wide * size, 0.024 * size], spec, detail, 'tiny', [0, 0, angle]);
  });
}

/** Marsh marigold: five fat glossy petals over a round leaf. */
const marigold = bloom('marsh marigold', 0.3, (at, size, rnd, detail, [x, y, z]) => [
  ball([x + 0.08 * size, y + 0.09 * size, z + 0.01], [0.11 * size, 0.075 * size, 0.02 * size], soft('#1f6b52', '#3da580'), detail, 'small'),
  ...petals(at, { count: 5, out: 0.07, long: 0.085, wide: 0.075, spec: soft('#e0a000', '#ffd21e'), size, turn: 0.3 }, detail),
  ball([at[0], at[1], at[2] + 0.035 * size], 0.04 * size, soft('#a86a00', '#e39a0a'), detail, 'tiny'),
]);

/** Forget-me-not: a cluster of tiny sky-blue flowers. */
const forgetMeNot = bloom('forget-me-not', 0.28, ([x, y, z], size, rnd, detail) => [[0, 0.03], [-0.085, -0.02], [0.08, -0.01], [0.02, -0.08]]
  .flatMap(([dx, dy]) => [
    ball([x + dx * size, y + dy * size, z + 0.02], [0.05 * size, 0.05 * size, 0.02 * size], soft('#4f86d6', '#8fc3ff'), detail, 'tiny'),
    ball([x + dx * size, y + dy * size, z + 0.04], 0.017 * size, '#fff2a8', detail, 'tiny'),
  ]));

/** Yellow flag iris: three falls that hang down from a tall stem, and blade leaves. */
const iris = bloom('yellow iris', 0.5, (at, size, rnd, detail, [x, y, z]) => [
  blade([x - 0.05, y, z], 0.42 * size, -0.09, REED, detail),
  blade([x + 0.05, y, z], 0.34 * size, 0.1, REED, detail),
  ...[[-0.085, -0.02, 1.0], [0.085, -0.02, -1.0], [0, 0.085, 0]].map(([dx, dy, turn]) => ball(
    [at[0] + dx * size, at[1] + dy * size, z + 0.02], [0.042 * size, 0.09 * size, 0.02 * size], soft('#d89b00', '#ffdd33'), detail, 'small', [0, 0, turn])),
  ball([at[0], at[1], z + 0.05], 0.035 * size, soft('#a35f08', '#d98d12'), detail, 'tiny'),
]);

/** Water mint: a lilac pompom above pairs of leaves. */
const mint = bloom('water mint', 0.34, ([x, y, z], size, rnd, detail, [fx, fy]) => [
  ball([x, y + 0.01, z], [0.08 * size, 0.075 * size, 0.06 * size], soft('#8a58b8', '#c79ae6'), detail, 'mid'),
  ball([x, y + 0.1 * size, z + 0.02], 0.035 * size, soft('#9a68c8', '#d8b2f0'), detail, 'tiny'),
  ...[0.4, 0.7].flatMap((up) => [-1, 1].map((side) => ball([fx + side * 0.055 * size, fy + 0.34 * size * up, z],
    [0.06 * size, 0.026 * size, 0.018 * size], soft('#2a7a55', '#4db183'), detail, 'tiny', [0, 0, side * 0.5]))),
]);

/** Cuckoo flower: four pale pink petals, loosely open. */
const cuckoo = bloom('cuckoo flower', 0.42, (at, size, rnd, detail) => [
  ...petals(at, { count: 4, out: 0.07, long: 0.075, wide: 0.05, spec: soft('#d58fc0', '#ffd9ef'), size, turn: 0.8 }, detail),
  ball([at[0], at[1], at[2] + 0.028 * size], 0.028 * size, '#e9d24a', detail, 'tiny'),
]);

export const BLOOMS = [marigold, forgetMeNot, iris, mint, cuckoo];

/* ------------------------------------------------------------------ landmarks */

const landmark = (name, shapes) => ({ name, shapes });

/** A head of a cattail: a brown sausage with a spike. */
const cattail = (x, y, z, tall, lean, detail) => [
  stick([x, y, z], [x + lean, y + tall, z], 0.012, REED, detail),
  ball([x + lean, y + tall - 0.02, z], [0.032, 0.085, 0.03], soft('#6b3f22', '#a2663a'), detail, 'small'),
  stick([x + lean, y + tall + 0.05, z], [x + lean * 1.05, y + tall + 0.12, z], 0.006, PALE, detail),
];

const cattails = landmark('cattails', ([x, y, z], rnd, detail) => [
  ...[[-0.22, 0.34, -0.05], [-0.06, 0.46, -0.01], [0.1, 0.38, 0.03], [0.24, 0.28, 0.07]].flatMap(([dx, tall, lean]) => cattail(x + dx, y, z, tall, lean, detail)),
  ...[-0.14, 0.02, 0.18].map((dx) => blade([x + dx, y, z + 0.05], 0.26, dx * 0.6, REED, detail)),
]);

/** A young willow: a short trunk and long curtains of leaves that hang. */
const willow = landmark('willow', ([x, y, z], rnd, detail) => [
  stick([x, y, z], [x - 0.03, y + 0.3, z], 0.05, WOOD, detail, 0.03),
  ball([x - 0.02, y + 0.43, z], [0.22, 0.14, 0.14], soft('#3f8a66', '#86c79a'), detail, 'big'),
  ...[-0.24, -0.13, 0.1, 0.22].flatMap((dx, i) => [0.36, 0.28, 0.2].slice(0, 2 + (i % 2)).map((high) => ball(
    [x + dx, y + high, z + 0.06], [0.035, 0.07, 0.02], soft('#4f9a72', '#9bd3a8'), detail, 'tiny', [0, 0, dx * 0.6]))),
]);

/** Three river stones stacked. */
const cairn = landmark('cairn', ([x, y, z], rnd, detail, colours) => [
  ball([x, y + 0.1, z], [0.28, 0.13, 0.2], colours.stone, detail, 'big'),
  ball([x + 0.02, y + 0.28, z], [0.19, 0.095, 0.15], colours.stone, detail, 'mid'),
  ball([x - 0.02, y + 0.42, z], [0.11, 0.065, 0.1], colours.stone, detail, 'mid'),
  ball([x + 0.28, y + 0.05, z + 0.05], [0.09, 0.065, 0.08], colours.stone, detail, 'small'),
]);

/** A piece of driftwood with a forked branch. */
const driftwood = landmark('driftwood', ([x, y, z], rnd, detail) => [
  stick([x - 0.36, y + 0.06, z], [x + 0.34, y + 0.16, z], 0.07, PALE, detail, 0.05),
  stick([x + 0.02, y + 0.12, z], [x + 0.18, y + 0.45, z], 0.04, PALE, detail, 0.015),
  stick([x + 0.11, y + 0.31, z], [x + 0.32, y + 0.37, z], 0.022, PALE, detail, 0.01),
  ball([x - 0.36, y + 0.06, z + 0.04], [0.045, 0.06, 0.04], '#7c634c', detail, 'tiny'),
]);

/** A clump of rushes with brown tufts. */
const rushes = landmark('rushes', ([x, y, z], rnd, detail) => Array.from({ length: 9 }, (_, i) => {
  const share = i / 8 - 0.5;
  const tall = 0.32 + ((i * 5) % 4) * 0.07;
  return [
    blade([x + share * 0.46, y, z + (i % 2) * 0.03], tall, share * 0.35, REED, detail),
    ...(i % 3 === 0 ? [ball([x + share * 0.81, y + tall * 0.82, z + 0.04], [0.026, 0.04, 0.02], soft('#8a5a2a', '#c08a50'), detail, 'tiny')] : []),
  ];
}).flat());

/** A mooring post with a coil of rope round it. */
const mooring = landmark('mooring post', ([x, y, z], rnd, detail) => [
  stick([x, y - 0.04, z], [x, y + 0.46, z], 0.085, WOOD, detail, 0.075),
  ball([x, y + 0.46, z], [0.075, 0.025, 0.075], PALE, detail, 'mid'),
  ...[0.22, 0.29].map((h) => ball([x, y + h, z + 0.01], [0.1, 0.032, 0.1], soft('#b8934a', '#e8c878'), detail, 'mid')),
  stick([x + 0.28, y + 0.02, z + 0.07], [x + 0.09, y + 0.22, z + 0.07], 0.02, soft('#b8934a', '#e8c878'), detail),
  ball([x + 0.3, y + 0.03, z + 0.08], [0.07, 0.025, 0.06], soft('#b8934a', '#e8c878'), detail, 'small'),
]);

/** A nest of dry rush with three speckled eggs. */
const nest = landmark('duck nest', ([x, y, z], rnd, detail) => [
  ball([x, y + 0.07, z], [0.27, 0.09, 0.18], soft('#8c6a34', '#c9a461'), detail, 'big'),
  ...[-0.1, 0.02, 0.13].map((dx, i) => ball([x + dx, y + 0.17 - Math.abs(dx) * 0.15, z + 0.05 - (i % 2) * 0.06], [0.075, 0.095, 0.07], soft('#a8bda0', '#e6f0d8'), detail, 'mid')),
  ...[-0.24, 0.25].map((dx) => blade([x + dx, y + 0.06, z + 0.1], 0.2, dx * 0.5, PALE, detail)),
]);

/** Freshwater mussel shells, two open halves. */
const shells = landmark('shells', ([x, y, z], rnd, detail) => [
  ball([x - 0.12, y + 0.08, z], [0.18, 0.12, 0.08], soft('#34343f', '#66707c'), detail, 'big', [0, 0, 0.35]),
  ball([x - 0.1, y + 0.1, z + 0.04], [0.12, 0.08, 0.05], soft('#b9c6d8', '#eef4fb'), detail, 'mid', [0, 0, 0.35]),
  ball([x + 0.17, y + 0.14, z + 0.02], [0.11, 0.17, 0.07], soft('#46505c', '#8a97a6'), detail, 'big', [0, 0, -0.5]),
  ...[0.3, 0.38].map((dx) => ball([x + dx - 0.02, y + 0.04, z + 0.07], [0.055, 0.042, 0.05], soft('#8a8490', '#c9c4d4'), detail, 'small')),
]);

/** A little bridge-like plank on two stumps. */
const plank = landmark('plank', ([x, y, z], rnd, detail) => [
  ...[-0.26, 0.26].map((dx) => stick([x + dx, y - 0.04, z], [x + dx, y + 0.18, z], 0.07, WOOD, detail, 0.06)),
  plate([[x - 0.4, y + 0.18], [x + 0.4, y + 0.18], [x + 0.4, y + 0.27], [x - 0.4, y + 0.27]], { z0: z - 0.11, z1: z + 0.11, bevel: 0.02, detail }, PALE),
  ...[-0.2, 0.02, 0.21].map((dx) => plate([[x + dx - 0.006, y + 0.18], [x + dx + 0.006, y + 0.18], [x + dx + 0.006, y + 0.27], [x + dx - 0.006, y + 0.27]], { z0: z + 0.11, z1: z + 0.115, detail }, '#6f5846')),
]);

/** A tall clump of yellow flag iris. */
const irises = landmark('iris clump', ([x, y, z], rnd, detail) => [
  ...iris.shapes([x - 0.16, y, z], 0.95, rnd, detail),
  ...iris.shapes([x + 0.05, y, z + 0.03], 1.1, rnd, detail),
  ...iris.shapes([x + 0.24, y, z - 0.02], 0.82, rnd, detail),
]);

export const LANDMARKS = [cattails, willow, cairn, driftwood, rushes, mooring, nest, shells, plank, irises];
