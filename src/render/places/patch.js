/**
 * @file The vegetable garden, levels 21 to 50: yellow-green grass under a warm
 * sun, a path of sand through dark soil, carrots, cabbages, leeks, radishes and
 * strawberries, ten things for the top of the hill, tall sunflowers or maize
 * behind it, and far off fields, a fence and an orchard. A recipe for `kit.js`;
 * the form of a recipe is written there. What moves is in `patch-life.js`.
 */

import { Color } from 'three';
import { topAt } from './hill.js';
import { CROPS, sunflowerHead, THINGS } from './patch-flora.js';
import { PATCH_LAND } from './patch-land.js';
import { patchGrows, patchLife } from './patch-life.js';
import { ball, between, plate, stick } from './shapes.js';
import { DETAIL } from '../engine/geo.js';

const soft = (dark, light) => ({ dark, light });

const MUSHROOM = { cap: soft('#c5402c', '#f2604c'), stem: soft('#e8d9bd', '#fff3de'), spot: soft('#e9e3ef', '#ffffff') };
const STONE = soft('#9a8570', '#d5c2a8');

/** Three yellow-greens, each with its own garden soil. */
const TINTS = [
  { grass: { mound: '#a3b536', lip: '#c9d94c', blade: soft('#76892a', '#c9d94c') }, leaf: soft('#647f26', '#a8c43c'),
    earth: { face: '#a5663c', band: '#935833', pebble: soft('#875035', '#c7906a'), deep: '#2e1710', deepTop: '#1b0d08', frame: '#734226', floor: '#b27544', top: soft('#d69c66', '#f4c68d') } },
  { grass: { mound: '#c1ae3a', lip: '#e0cf54', blade: soft('#948228', '#e0cf54') }, leaf: soft('#7b7d24', '#bdb83a'),
    earth: { face: '#8f5f45', band: '#7f513b', pebble: soft('#754a37', '#b38a72'), deep: '#29170f', deepTop: '#180c07', frame: '#643e2c', floor: '#a06f50', top: soft('#c9956e', '#ecc199') } },
  { grass: { mound: '#85ae3c', lip: '#aad24e', blade: soft('#5f8a2c', '#aad24e') }, leaf: soft('#4c7a2e', '#86b844'),
    earth: { face: '#b47a3e', band: '#a06a34', pebble: soft('#946030', '#d2a062'), deep: '#341c0c', deepTop: '#1f1006', frame: '#7d5128', floor: '#c18845', top: soft('#e0ac68', '#f8d391') } },
].map((tint) => ({ ...tint, stone: STONE, petal: soft('#e8e0c0', '#fffdf0'), mushroom: MUSHROOM }));

/** A warm day, from the first level of the garden to its last. */
const HOURS = [
  { top: '#9ccbe0', low: '#fff0cf', from: [-9, 7, 10], sun: '#ffdfae', sky: '#fff2d8', ground: '#8a7a50' },
  { top: '#8cc8e6', low: '#fdf4c9', from: [-2, 10, 12], sun: '#fff0c2', sky: '#fff8dc', ground: '#86823f' },
  { top: '#c2bede', low: '#ffd999', from: [9, 6, 11], sun: '#ffbe70', sky: '#ffe7bd', ground: '#86694a' },
];

/* ------------------------------------------------------------- far off */

/** A round fruit tree with red apples. */
function appleTree([x, y, z], size, detail) {
  const leaf = soft('#5e8a2a', '#9ec23c');
  return [
    stick([x, y, z], [x, y + 0.9 * size, z], 0.13 * size, soft('#7a5236', '#a9774f'), detail, 0.09 * size),
    ball([x, y + 1.35 * size, z], [0.72 * size, 0.62 * size, 0.4 * size], leaf, detail, 'big'),
    ...[[-0.4, 1.2], [0.1, 1.6], [0.42, 1.25], [-0.15, 1.05]].map(([dx, dy]) => (
      ball([x + dx * size, y + dy * size, z + 0.42 * size], 0.09 * size, soft('#b32a2a', '#ee5048'), detail, 'tiny'))),
  ];
}

/** What stays behind every hill of the garden, each part built in a step of its own. */
const far = [
  (detail) => [
    // A picket fence across the whole garden.
    ...Array.from({ length: 46 }, (_, i) => {
      const x = -11.5 + i * 0.5;
      return plate([[x - 0.1, -1.45], [x + 0.1, -1.45], [x + 0.1, -0.38], [x, -0.22], [x - 0.1, -0.38]],
        { z0: -5.6, z1: -5.52, detail }, soft('#d8c49c', '#f6ead0'));
    }),
    ...[-1.1, -0.62].map((y) => plate([[-11.7, y], [11.7, y], [11.7, y + 0.11], [-11.7, y + 0.11]], { z0: -5.72, z1: -5.62, detail }, soft('#b59a6c', '#d9c294'))),
  ],
  (detail, rnd) => [[-6.2, -7, 1.15], [6.6, -7.4, 1.3], [-10, -7.6, 1.35], [10.4, -6.8, 1.1]]
    .flatMap(([x, z, size]) => appleTree([x + between(rnd, -0.4, 0.4), -1.45, z], size, detail)),
];

/** The grass of the lawn: what stands far off reaches down to here, behind the knolls (patch-land.js). */
const GROUND = -1.42;

/** One thing far off, another one for each level, at least `out` from the middle. */
const farMarks = [
  (side, out, detail) => { // a red shed
    const x = side * (out + 0.7);
    return [
      plate([[x - 0.8, GROUND], [x + 0.8, GROUND], [x + 0.8, 1.2], [x, 1.85], [x - 0.8, 1.2]], { z0: -8.5, z1: -8.3, detail }, sunlit('#cf6249', '#8a2f26', x, 1.6)),
      plate([[x - 1, 1.12], [x, 1.95], [x + 1, 1.12], [x + 0.86, 1], [x, 1.72], [x - 0.86, 1]], { z0: -8.32, z1: -8.2, detail }, soft('#4d4038', '#77665a')),
      plate([[x - 0.28, -0.6], [x + 0.28, -0.6], [x + 0.28, 0.5], [x - 0.28, 0.5]], { z0: -8.3, z1: -8.24, detail }, soft('#4a2c20', '#6c4532')),
      // A round window under the roof.
      ball([x, 1.12, -8.28], [0.2, 0.2, 0.04], '#f6ead0', detail, 'mid'),
      ball([x, 1.12, -8.25], [0.13, 0.13, 0.04], '#4a2c20', detail, 'mid'),
    ];
  },
  (side, out, detail) => { // a greenhouse
    const x = side * (out + 1);
    const glass = plate([[x - 1.2, GROUND], [x + 1.2, GROUND], [x + 1.2, 0.8], [x, 1.55], [x - 1.2, 0.8]], { z0: -8.6, z1: -8.45, detail }, sunlit('#e2fbf6', '#7fbcbc', x, 2.4));
    const bars = [-1.2, -0.6, 0, 0.6, 1.2].map((dx) => plate([[x + dx - 0.035, -0.6], [x + dx + 0.035, -0.6], [x + dx + 0.035, 1.55 - Math.abs(dx) * 0.6], [x + dx - 0.035, 1.55 - Math.abs(dx) * 0.6]],
      { z0: -8.44, z1: -8.4, detail }, soft('#cfd6d8', '#ffffff')));
    return [glass, ...bars, plate([[x - 1.22, 0.3], [x + 1.22, 0.3], [x + 1.22, 0.37], [x - 1.22, 0.37]], { z0: -8.42, z1: -8.38, detail }, soft('#cfd6d8', '#ffffff'))];
  },
  (side, out, detail) => Array.from({ length: 6 }, (_, i) => { // a stand of maize
    const x = side * (out + 0.1 + i * 0.3);
    const tall = 1.9 + (i % 3) * 0.3;
    return [
      stick([x, -1.45, -7.8], [x, tall - 1, -7.8], 0.05, soft('#6f8f2c', '#a7c44a'), detail),
      ...[0.35, 0.65].map((h, n) => ball([x + (n ? 0.2 : -0.2), -1.4 + (tall + 0.4) * h, -7.8], [0.26, 0.07, 0.03], soft('#7d9c30', '#b5ce52'), detail, 'tiny', [0, 0, n ? 0.5 : -0.5])),
      ball([x, tall - 0.9, -7.78], [0.07, 0.22, 0.04], soft('#c99a2e', '#f2d064'), detail, 'tiny'),
    ];
  }).flat(),
  (side, out, detail) => { // one great apple tree
    const x = side * (out + 0.8);
    return [stick([x, GROUND, -7.2], [x, -0.8, -7.2], 0.24, soft('#7a5236', '#a9774f'), detail), ...appleTree([x, -0.9, -7.2], 1.7, detail)];
  },
  (side, out, detail) => [[0, 2], [0.75, 1.5], [1.45, 2.3]].flatMap(([dx, tall]) => { // tall sunflowers
    const x = side * (out + 0.2 + dx);
    return [
      stick([x, -1.45, -7.4], [x, tall - 0.6, -7.4], 0.06, soft('#5d8a2a', '#92bc3e'), detail),
      ...sunflowerHead([x, tall - 0.55, -7.3], 3, detail),
    ];
  }),
];

/** A wall with the light on its left and shade on its right. */
const sunlit = (lit, shade, middle, wide) => {
  const [a, b, mixed] = [new Color(lit), new Color(shade), new Color()];
  return (x, y, z, nx, ny, nz, out) => out.copy(a).lerp(mixed.copy(b), Math.max(0, Math.min(1, (x - middle) / wide + 0.5 + nx * 0.3)));
};

/** Above this a cloud is the sun. */
const SUN_FROM = 8.6;

/** A warm cloud of four puffs; the highest of a level is the sun. */
function cloud([x, y, z], size, detail) {
  if (y > SUN_FROM) {
    return [
      ball([x * 1.5, y - 2.6, z - 0.4], [1.05, 1.05, 0.2], soft('#ffe9a0', '#ffe9a0'), detail, 'big'),
      ball([x * 1.5, y - 2.6, z - 0.1], [0.74, 0.74, 0.2], soft('#ffcf3e', '#ffd84e'), detail, 'big'),
    ];
  }
  return [[-0.7, 0, 0.52], [0, 0.18, 0.74], [0.75, 0.02, 0.56], [0.05, -0.14, 0.6]].map(([dx, dy, r]) => (
    ball([x + dx * size, y + dy * size, z], [r * size, r * size * 0.7, 0.2], soft('#fbeccb', '#fffbee'), detail, 'mid')));
}

/** What rises behind the mound, another stand for each level: sunflowers, maize or bean tepees. */
function behind({ look, shape, line, preset }) {
  const detail = DETAIL[preset];
  const rnd = look.random(31);
  const kind = (look.hour * 9 + look.far + look.crown.length) % 3 | 0;
  const way = look.landmark % 2 ? 1 : -1;
  const parts = [];
  const count = detail.level ? 2 + (look.landmark % 3) : 2;
  // The mound has a top only between its two ends.
  const ends = [line[0][0], line[line.length - 1][0]];
  const [first, last] = [Math.min(...ends) + 0.05, Math.max(...ends) - 0.05];
  for (let i = 0; i < count; i += 1) {
    const at = shape.middle + way * (0.25 + i * 0.27) * shape.half + between(rnd, -0.08, 0.08);
    const x = Math.max(first, Math.min(last, at));
    const foot = topAt(line, x) - 0.2;
    const tall = between(rnd, 0.65, 1.15) - (i % 2) * 0.2;
    const z = -1.5;
    if (kind === 0) {
      parts.push(stick([x, foot, z], [x + 0.03, foot + tall, z], 0.03, soft('#5d8a2a', '#92bc3e'), detail),
        ball([x + 0.14, foot + tall * 0.55, z], [0.17, 0.07, 0.03], soft('#5d8a2a', '#92bc3e'), detail, 'tiny', [0, 0, 0.5]),
        ...sunflowerHead([x + 0.03, foot + tall, z + 0.06], 1.6, detail));
    } else if (kind === 1) {
      parts.push(stick([x, foot, z], [x, foot + tall, z], 0.034, soft('#6f8f2c', '#a7c44a'), detail),
        ...[0.35, 0.6, 0.8].map((h, n) => ball([x + (n % 2 ? 0.16 : -0.16), foot + tall * h, z], [0.2, 0.05, 0.025], soft('#7d9c30', '#b5ce52'), detail, 'tiny', [0, 0, n % 2 ? 0.55 : -0.55])),
        ball([x, foot + tall + 0.1, z + 0.02], [0.06, 0.17, 0.04], soft('#c99a2e', '#f2d064'), detail, 'tiny'));
    } else {
      parts.push(...[-0.16, 0.16].map((dx) => stick([x + dx, foot, z], [x - dx * 0.25, foot + tall + 0.15, z], 0.018, soft('#b98a58', '#e4bb85'), detail)),
        ...[0.25, 0.45, 0.65, 0.85].map((h, n) => ball([x + (n % 2 ? 0.07 : -0.07), foot + tall * h, z + 0.03], [0.09, 0.06, 0.03], soft('#3f7f34', '#74b648'), detail, 'tiny', [0, 0, n % 2 ? 0.7 : -0.7])));
    }
  }
  return parts;
}

export const patch = {
  name: /** @type {const} */ ('patch'),
  sky: { top: 0x8cc8e6, low: 0xfdf4c9 },
  light: { sky: 0xfff8dc, ground: 0x86823f, sun: 0xfff0c2 },
  earth: { front: '#a5663c', deep: '#2e1710', grass: '#a3b536' },
  hours: HOURS,
  tints: TINTS,
  blooms: CROPS,
  landmarks: THINGS,
  far,
  farMarks,
  cloud,
  sunFrom: SUN_FROM,
  shrub: /** @type {const} */ ('berries'),
  /** Depth painted in: the fields far off, and light and shade close by. */
  relief: true,
  painted: PATCH_LAND,
  yard: {
    blade: soft('#6f8a2a', '#c8da52'),
    petals: [soft('#e8e0c0', '#fffdf0'), soft('#e39a2c', '#ffc34a'), soft('#c5402c', '#f2604c')],
    heart: soft('#d99422', '#ffd23d'),
  },
  lawn: { far: '#cfce66', near: '#8ea932', walk: '#bd945c' },
  grows(info) {
    const own = patchGrows({ ...info, detail: DETAIL[info.preset] });
    return { parts: [...own.parts, ...behind(info)], solid: own.solid };
  },
  living: patchLife,
};
