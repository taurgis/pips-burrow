/**
 * @file The stream, levels 81 to 110: blue-green grass and grey river clay, a
 * brook that runs in front of the hill and behind it, willows and cattails, and
 * far off a footbridge, a water mill, a boat. A recipe for `kit.js`; the form
 * of a recipe is written there.
 */

import { BufferAttribute, BufferGeometry } from 'three';
import { paint, ring } from '../engine/geo.js';
import { BLOOMS, LANDMARKS } from './stream-flora.js';
import { BROOK, createStreamLiving } from './stream-living.js';
import { ball, between, blade, plate, random, stick, sunlit } from './shapes.js';
import { STREAM_LAND } from './stream-land.js';

const soft = (dark, light) => ({ dark, light });
/** The height of the lawn (shared/layout.js). */
const LAWN = -1.42;

const MUSHROOM = { cap: soft('#c5402c', '#f2604c'), stem: soft('#e8d9bd', '#fff3de'), spot: soft('#e9e3ef', '#ffffff') };
const STONE = soft('#6d7883', '#bcc8d2');
const FOAM = soft('#cfe6ee', '#ffffff');
const WOOD = soft('#6f5846', '#a58a70');

/** Three blue-greens with their own wet earth. */
const TINTS = [
  { grass: { mound: '#2f9f8a', lip: '#5bc4a6', blade: soft('#217a68', '#5bc4a6') }, leaf: soft('#1f7a62', '#46b08a'),
    earth: { face: '#94826f', band: '#85735f', pebble: soft('#6f7078', '#adb4bc'), deep: '#241d19', deepTop: '#150f0d', frame: '#665447', floor: '#9a8570', top: soft('#d9c49f', '#f2e2bd') } },
  { grass: { mound: '#4b98a4', lip: '#78c0c2', blade: soft('#2f7480', '#78c0c2') }, leaf: soft('#2d6f7c', '#57a8ae'),
    earth: { face: '#8a7a78', band: '#7d6c6c', pebble: soft('#63656f', '#a2a8b4'), deep: '#221b1d', deepTop: '#141012', frame: '#5f5054', floor: '#91807c', top: soft('#d3bfae', '#eedfce') } },
  { grass: { mound: '#2f8a55', lip: '#57b87a', blade: soft('#206840', '#57b87a') }, leaf: soft('#1b6446', '#3f9b6c'),
    earth: { face: '#8d8260', band: '#7e7453', pebble: soft('#66705c', '#a6b298'), deep: '#232015', deepTop: '#14120b', frame: '#5e5740', floor: '#948862', top: soft('#d6ca96', '#efe5b6') } },
].map((tint) => ({ ...tint, stone: STONE, petal: FOAM, mushroom: MUSHROOM }));

/** The light over the water, from a misty morning to a clear afternoon. */
const HOURS = [
  { top: '#a9d9e0', low: '#f1f7ea', from: [-9, 7, 10], sun: '#f4eede', sky: '#eef8f4', ground: '#5f7f8c' },
  { top: '#62c3e0', low: '#dcf6f2', from: [-2, 10, 12], sun: '#f2fbff', sky: '#effcff', ground: '#4f8478' },
  { top: '#7ab8de', low: '#e9f4d9', from: [8, 7, 11], sun: '#ffe9bc', sky: '#f2f6e6', ground: '#596f94' },
];

/* ------------------------------------------------------------- water */

/** A flat ribbon on the ground from `back(x)` to `front(x)`, for the water and its banks. */
function ribbon(back, front, y, spec, detail, from = -24, to = 24, steps = detail.level ? 96 : 48) {
  const at = [];
  const index = [];
  for (let i = 0; i <= steps; i += 1) {
    const x = from + ((to - from) * i) / steps;
    at.push(x, y, back(x), x, y, front(x));
    if (i < steps) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(at), 3));
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(at.map((_, i) => (i % 3 === 1 ? 1 : 0))), 3));
  geometry.setIndex(index);
  return paint(geometry, spec);
}

/** A band of water between two wandering edges, with wet sand along both and short lines of light on it. */
function brook(back, front, detail, rnd, { banks = true, lines = 40, reach = 9 } = {}) {
  const water = (x, y, z, nx, ny, nz, out) => {
    const share = Math.max(0, Math.min(1, (z - back(x)) / (front(x) - back(x))));
    out.set('#2f9ec2').lerp(out.clone().set('#13678f'), Math.sin(share * Math.PI));
  };
  const parts = [ribbon(back, front, LAWN + 0.008, water, detail)];
  if (banks) {
    parts.push(
      ribbon((x) => back(x) - 0.16, (x) => back(x) + 0.03, LAWN + 0.009, '#cbbd92', detail),
      ribbon((x) => front(x) - 0.03, (x) => front(x) + 0.2, LAWN + 0.009, '#cbbd92', detail),
      ribbon((x) => back(x) + 0.03, (x) => back(x) + 0.09, LAWN + 0.01, '#e8fbfb', detail),
    );
  }
  for (let i = 0; i < (detail.level ? lines : lines / 2); i += 1) {
    const x = between(rnd, -reach, reach);
    const long = between(rnd, 0.18, 0.55);
    const z = back(x) + between(rnd, 0.15, 0.9) * (front(x) - back(x));
    const bright = i % 3 === 0 ? '#d9f7ff' : '#6cc4da';
    // Straight, so two triangles are enough.
    parts.push(ribbon(() => z - 0.03, () => z + 0.03, LAWN + 0.012, bright, detail, x, x + long, 1));
  }
  return parts;
}

export const nearEdge = (x) => BROOK.near + Math.sin(x * 1.3) * 0.1 + Math.sin(x * 2.9) * 0.06;
const farEdge = (x) => BROOK.far + Math.sin(x * 0.8 + 1) * 0.3;
/** The brook behind the hill. */
const behindBack = (x) => -5.2 + Math.sin(x * 0.55) * 0.5;
const behindFront = (x) => -3.4 + Math.sin(x * 0.7 + 2) * 0.45;
/** The water at x, each band as [back, front]: nothing grows there. */
export const waterAt = (x) => [[behindBack(x), behindFront(x)], [nearEdge(x), farEdge(x)]];

/** The brook in front of the hill, with stones along it, all too low to hide a foot. */
function frontBrook(detail, rnd) {
  const parts = brook(nearEdge, farEdge, detail, rnd, { reach: 6 });
  for (let i = 0; i < (detail.level ? 22 : 10); i += 1) {
    const x = between(rnd, -6.5, 6.5);
    const r = between(rnd, 0.06, 0.13);
    const z = i % 3 === 0 ? farEdge(x) - 0.1 : nearEdge(x) - 0.02 + between(rnd, -0.06, 0.08);
    parts.push(ball([x, LAWN + r * 0.2, z], [r, r * 0.45, r * 0.8], STONE, detail, 'small'));
  }
  return parts;
}

/* ------------------------------------------------------------- far off */

/** A willow: a short trunk, a round head and strands that hang down to the grass. */
function willow([x, y, z], size, rnd, detail) {
  const parts = [
    stick([x, y, z], [x + 0.08 * size, y + 1.15 * size, z], 0.17 * size, WOOD, detail, 0.11 * size),
    ball([x + 0.05 * size, y + 1.55 * size, z], [0.95 * size, 0.55 * size, 0.45 * size], soft('#4c9678', '#8ec9a6'), detail, 'big'),
  ];
  const strands = detail.level ? 15 : 7;
  for (let i = 0; i < strands; i += 1) {
    const share = i / (strands - 1) - 0.5;
    const long = between(rnd, 0.38, 0.62) * size * (1 - Math.abs(share) * 0.2);
    parts.push(ball([x + share * 1.85 * size, y + (1.5 - Math.abs(share) * 0.4) * size - long * 0.8, z + 0.2],
      [0.09 * size, long, 0.05], soft('#5aa582', '#a6dab4'), detail, 'tiny', [0, 0, share * 0.35]));
  }
  return parts;
}

/** Cattails on the far bank. */
function cattails(x, z, detail, rnd) {
  return Array.from({ length: 5 }, (_, i) => {
    const at = x + (i - 2) * 0.22;
    const tall = between(rnd, 0.7, 1.15);
    return [
      blade([at - 0.1, LAWN, z], tall * 0.8, -0.14, soft('#3f8a5c', '#79bd8c'), detail),
      stick([at, LAWN, z], [at + 0.03, LAWN + tall, z], 0.025, soft('#4a8a5a', '#8cc98a'), detail),
      ball([at + 0.03, LAWN + tall - 0.02, z], [0.075, 0.2, 0.07], soft('#6b3f22', '#a2663a'), detail, 'small'),
    ];
  }).flat();
}

/** What stays behind and before every hill at the stream, each part built in a step of its own. */
const far = [
  (detail, rnd) => frontBrook(detail, rnd),
  (detail, rnd) => [
    ...brook(behindBack, behindFront, detail, rnd, { lines: 26, reach: 14 }),
    ...[-7.6, -4.4, 4.7, 7.9].flatMap((x) => cattails(x, -5.5, detail, rnd)),
  ],
  (detail, rnd) => [[-5.9, -6.4, 1.15], [6.3, -6.2, 1.25], [-10, -7, 1.35], [10.4, -6.8, 1.15]]
    .flatMap(([x, z, size]) => willow([x + between(rnd, -0.3, 0.3), LAWN, z], size, rnd, detail)),
];

/** Where a far mark stands: `side` -1 or 1, on the bank before the reeds, its middle `up` over the grass. */
const at = (side, x, z, up) => /** @type {[number, number, number]} */ ([side * x, LAWN + up, z + 1.7]);

/** One thing far off, another one for each level, at least `out` from the middle. */
const farMarks = [
  (side, out, detail) => { // a wooden footbridge
    const [x, y, z] = at(side, out + 0.9, -8, 0.38);
    const arch = Array.from({ length: 9 }, (_, i) => /** @type {[number, number]} */ ([x - 1.2 + i * 0.3, y - 0.2 + Math.sin((i / 8) * Math.PI) * 0.6]));
    return [
      plate([...arch, ...arch.slice().reverse().map(([u, v]) => /** @type {[number, number]} */ ([u, v - 0.18]))], { z0: z, z1: z + 0.3, detail }, WOOD),
      ...[1, 3, 5, 7].map((i) => stick([arch[i][0], arch[i][1], z + 0.3], [arch[i][0], arch[i][1] + 0.55, z + 0.3], 0.045, WOOD, detail)),
      // Each rail from its lower end, as a stick wants.
      ...[[1, 3], [3, 5], [7, 5]].map(([a, b]) => stick([arch[a][0], arch[a][1] + 0.55, z + 0.3], [arch[b][0], arch[b][1] + 0.55, z + 0.3], 0.04, soft('#8a6f58', '#c2a688'), detail)),
    ];
  },
  (side, out, detail) => { // a water mill
    // On the bank of the brook behind the hill, its wheel in the water.
    const x = side * (out + 1);
    const z = behindBack(x - side * 0.85) - 0.35;
    const y = LAWN + 1.35;
    const wall = sunlit('#efe6d6', '#9a93a0', x, 1.5);
    const still = [
      plate([[x - 0.75, LAWN], [x + 0.75, LAWN], [x + 0.75, y + 0.95], [x - 0.75, y + 0.95]], { z0: z, z1: z + 0.3, detail }, wall),
      plate([[x - 0.95, y + 0.9], [x + 0.95, y + 0.9], [x, y + 1.8]], { z0: z - 0.05, z1: z + 0.36, detail }, sunlit('#6fa8bc', '#33586c', x, 1.9)),
      plate([[x - 0.14, y + 0.3], [x + 0.14, y + 0.3], [x + 0.14, y + 0.66], [x - 0.14, y + 0.66]], { z0: z + 0.3, z1: z + 0.33, detail }, '#4a4458'),
    ];
    // The wheel goes round its own middle.
    const parts = [
      ring({ c: [0, 0, 0], radius: 0.62, tube: 0.07, seg: detail.ring }, WOOD),
      ...[0, 1, 2, 3].map((i) => stick(
        [-Math.cos(i * 0.785) * 0.62, -Math.sin(i * 0.785) * 0.62, 0],
        [Math.cos(i * 0.785) * 0.62, Math.sin(i * 0.785) * 0.62, 0], 0.035, WOOD, detail)),
    ];
    return { still, turning: { at: /** @type {[number, number, number]} */ ([x - side * 0.85, LAWN + 0.52, z + 0.55]), parts } };
  },
  (side, out, detail) => { // a rowing boat drawn up, with its oar
    const [x, y, z] = at(side, out + 0.7, -7.6, 0.15);
    return [
      plate([[x - 1.1, y + 0.3], [x - 0.7, y - 0.15], [x + 0.6, y - 0.15], [x + 1.15, y + 0.4]], { z0: z, z1: z + 0.4, bevel: 0.08, detail }, soft('#a8483a', '#d9705a')),
      plate([[x - 1.1, y + 0.26], [x + 1.13, y + 0.36], [x + 1.15, y + 0.44], [x - 1.12, y + 0.34]], { z0: z + 0.38, z1: z + 0.44, detail }, soft('#d9cbb0', '#f7ead0')),
      stick([x - 0.6, y + 0.3, z + 0.4], [x + 0.5, y + 1.0, z + 0.4], 0.035, WOOD, detail),
      ball([x + 0.6, y + 1.06, z + 0.4], [0.2, 0.08, 0.04], WOOD, detail, 'small', [0, 0, 0.56]),
    ];
  },
  (side, out, detail) => { // a stone bridge with one arch
    const [x, y, z] = at(side, out + 1.1, -8.2, 0.45);
    const arch = Array.from({ length: 9 }, (_, i) => /** @type {[number, number]} */ ([x + Math.cos(Math.PI * (1 - i / 8)) * 0.7, y - 0.3 + Math.sin((i / 8) * Math.PI) * 0.65]));
    return [
      plate([[x - 1.45, y - 0.45], ...arch, [x + 1.45, y - 0.45], [x + 1.3, y + 0.55], [x, y + 0.85], [x - 1.3, y + 0.55]], { z0: z, z1: z + 0.3, detail }, soft('#9ba3ac', '#d2d8de')),
      ...[-1, -0.35, 0.35, 1].map((dx) => ball([x + dx, y + 0.82 - Math.abs(dx) * 0.2, z + 0.15], [0.16, 0.11, 0.14], STONE, detail, 'small')),
    ];
  },
  (side, out, detail) => willow(at(side, out + 0.8, -7.4, 0), 1.3, random(61), detail), // one great willow
];

/** A long flat cloud. */
function cloud([x, y, z], size, detail) {
  return [[-1.2, -0.02, 0.45], [-0.55, 0.08, 0.62], [0.2, 0.02, 0.7], [0.95, 0.04, 0.55], [1.55, -0.05, 0.35]].map(([dx, dy, r]) => (
    ball([x + dx * size, y + dy * size, z], [r * size * 1.1, r * size * 0.55, 0.2], soft('#d6ecee', '#ffffff'), detail, 'mid')));
}

export const stream = {
  name: /** @type {const} */ ('stream'),
  sky: { top: 0x62c3e0, low: 0xdcf6f2 },
  light: { sky: 0xeffcff, ground: 0x4f8478, sun: 0xf2fbff },
  earth: { front: '#94826f', deep: '#241d19', grass: '#3fa48c' },
  hours: HOURS,
  tints: TINTS,
  blooms: BLOOMS,
  landmarks: LANDMARKS,
  far,
  farMarks,
  cloud,
  shrub: /** @type {const} */ ('reeds'),
  /** Depth painted in: the lake and the mountains far off, and light and shade close by. */
  relief: true,
  painted: STREAM_LAND,
  yard: {
    seed: 1019,
    shift: 5.3,
    water: waterAt,
    blade: soft('#217a68', '#7ccfa8'),
    petals: [soft('#cfe6ee', '#ffffff'), soft('#4f7fd0', '#8ab4ff'), soft('#d9a92a', '#ffd84e')],
    heart: soft('#d99422', '#ffd23d'),
  },
  lawn: { far: '#8fcdb6', near: '#3f9a79', walk: '#6cbb96' },
  /** Dragonflies, a trout and glints instead of the meadow's butterflies. */
  living: createStreamLiving,
};
