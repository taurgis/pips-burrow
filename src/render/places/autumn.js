/**
 * @file The autumn wood, levels 111 to 140: orange and gold, a ground strewn
 * with leaves, trees in red and yellow with dark pines between them, and far off
 * a cabin, a wood pile, birches. A recipe for `kit.js`; the form of a recipe is
 * written there.
 */

import { BufferAttribute, BufferGeometry, Color, ShapeUtils, Vector2 } from 'three';
import { paint } from '../engine/geo.js';
import { BLOOMS, LANDMARKS } from './autumn-flora.js';
import { LEAVES } from './autumn-leaf.js';
import { createAutumnLiving } from './autumn-living.js';
import { ball, between, plate, smoothLine, stick } from './shapes.js';

const soft = (dark, light) => ({ dark, light });
/** The height of the lawn (shared/layout.js). */
const LAWN = -1.42;

const MUSHROOM = { cap: soft('#b8321f', '#ee5638'), stem: soft('#e8d9bd', '#fff3de'), spot: soft('#efe4d0', '#fff8ea') };
const STONE = soft('#8a5f3c', '#c99a68');
const FALLEN = soft('#d07414', '#ffc238');
const WOOD = soft('#5f3a26', '#98643f');

/** Gold, orange and olive, each with its own red-brown earth. */
const TINTS = [
  { grass: { mound: '#d9962a', lip: '#f4bc3c', blade: soft('#a86a16', '#f4bc3c') }, leaf: soft('#b04c16', '#ee8a28'),
    earth: { face: '#8e543e', band: '#804936', pebble: soft('#764a3a', '#b5866a'), deep: '#2a140d', deepTop: '#190b07', frame: '#5e3321', floor: '#875540', top: soft('#e8c58c', '#ffe3ae') } },
  { grass: { mound: '#c25a24', lip: '#e88034', blade: soft('#94401a', '#e88034') }, leaf: soft('#9e2a1a', '#dd5630'),
    earth: { face: '#89524a', band: '#7b4942', pebble: soft('#66484a', '#a8848a'), deep: '#241212', deepTop: '#150909', frame: '#52302c', floor: '#835048', top: soft('#e3bf9a', '#fbdfbd') } },
  { grass: { mound: '#8f8a2c', lip: '#bcb23e', blade: soft('#69661c', '#bcb23e') }, leaf: soft('#8a5c14', '#d09e28'),
    earth: { face: '#8f5f40', band: '#805438', pebble: soft('#6c5440', '#ac9270'), deep: '#261a0f', deepTop: '#160e07', frame: '#563924', floor: '#8c5e40', top: soft('#ddc58e', '#f6e4b4') } },
].map((tint) => ({ ...tint, stone: STONE, petal: FALLEN, mushroom: MUSHROOM }));

/** The light of an autumn day: a golden morning, a bright noon, a low red sun. */
const HOURS = [
  { top: '#b4c2d8', low: '#ffddb4', from: [-9, 6, 10], sun: '#ffe2bc', sky: '#ffeeda', ground: '#77604e' },
  { top: '#92bfe2', low: '#fff0c8', from: [-2, 9, 12], sun: '#fff5de', sky: '#fff6e2', ground: '#776a48' },
  { top: '#a596c4', low: '#ffc58c', from: [8, 5, 11], sun: '#ffcb90', sky: '#ffe4c4', ground: '#70508a' },
];

/* ------------------------------------------------------------- the ground */

/** Leaves that lie flat on the grass, in one geometry: colours from the list in turn. */
function litter(rnd, count, [x0, x1], [z0, z1]) {
  const positions = [];
  const colours = [];
  const index = [];
  const palette = ['#d8401c', '#f28a14', '#ffc51e', '#a84a18', '#e8641a'].map((hex) => new Color(hex));
  for (let i = 0; i < count; i += 1) {
    const outline = LEAVES[i % 3];
    const [cx, cz] = [between(rnd, x0, x1), between(rnd, z0, z1)];
    const turn = between(rnd, 0, Math.PI * 2);
    const size = between(rnd, 0.85, 1.35);
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    const colour = palette[(i * 3) % palette.length];
    const start = positions.length / 3;
    for (const [u, v] of outline) {
      positions.push(cx + (u * c - v * s) * size, LAWN + 0.012 + (i % 5) * 0.001, cz + (u * s + v * c) * size);
      colours.push(colour.r, colour.g, colour.b);
    }
    // Wound so that it faces up.
    for (const [a, b, d] of ShapeUtils.triangulateShape(outline.map(([u, v]) => new Vector2(u, v)), [])) index.push(start + a, start + d, start + b);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(positions.map((_, i) => (i % 3 === 1 ? 1 : 0))), 3));
  geometry.setIndex(index);
  paint(geometry, '#ffffff');
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(colours), 3));
  return geometry;
}

/* ------------------------------------------------------------- far off */

/** A far ridge: a wavy band from below the lawn. */
function ridge(y, z, height, phase, spec, detail) {
  const knots = Array.from({ length: 13 }, (_, i) => /** @type {[number, number]} */ (
    [-24 + i * 4, y + Math.sin(i * 2.3 + phase) * height]));
  const line = smoothLine(knots, detail.level ? 64 : 24);
  return plate([[-24, -3], ...line, [24, -3]], { z0: z - 0.1, z1: z, detail }, spec);
}

const CROWNS = [soft('#a82a1a', '#e2482a'), soft('#c4620c', '#f79420'), soft('#c89408', '#ffcc2e'), soft('#8a3a14', '#c0601e')];

/** A tree in its autumn colour: a trunk that forks and three round heads. */
function tree([x, y, z], size, spec, detail) {
  return [
    stick([x, y, z], [x, y + 1.05 * size, z], 0.14 * size, WOOD, detail, 0.09 * size),
    stick([x, y + 0.7 * size, z + 0.05], [x - 0.42 * size, y + 1.3 * size, z + 0.05], 0.055 * size, WOOD, detail, 0.03 * size),
    ball([x + 0.05 * size, y + 1.65 * size, z], [0.68 * size, 0.72 * size, 0.45 * size], spec, detail, 'big'),
    ball([x - 0.5 * size, y + 1.35 * size, z + 0.1], [0.46 * size, 0.44 * size, 0.34 * size], spec, detail, 'mid'),
    ball([x + 0.48 * size, y + 1.3 * size, z + 0.1], [0.42 * size, 0.4 * size, 0.34 * size], spec, detail, 'mid'),
  ];
}

/** A dark pine of three tiers. */
function pine([x, y, z], size, detail) {
  const green = soft('#24503c', '#46785a');
  return [
    stick([x, y, z], [x, y + 0.5 * size, z], 0.1 * size, WOOD, detail),
    ...[[0.35, 0.62], [0.85, 0.5], [1.35, 0.36]].map(([up, wide]) => plate(
      [[x - wide * size, y + up * size], [x + wide * size, y + up * size], [x, y + (up + 0.85) * size]],
      { z0: z - 0.1 + up * 0.04, z1: z + 0.1 + up * 0.04, bevel: 0.04, detail }, green)),
  ];
}

/** What stays behind and before every hill of the wood, each part built in a step of its own. */
const far = [
  (detail, rnd) => [litter(rnd, detail.level ? 90 : 45, [-6.5, 6.5], [2.3, 7.5]), litter(rnd, detail.level ? 60 : 24, [-9, 9], [-5, -0.5])],
  (detail) => [ridge(1.35, -12, 0.45, 0.9, soft('#c98a62', '#e2ac84'), detail)],
  (detail) => [ridge(0.3, -9, 0.34, 3.1, soft('#b0662e', '#d89048'), detail)],
  (detail, rnd) => [
    ...[[-4.7, -5.4, 1.2, 0], [5.0, -5, 1.3, 1], [-7.6, -6.5, 1.5, 2], [8.2, -6, 1.35, 3], [-11, -5.5, 1.2, 1], [11.6, -5.4, 1.25, 0]]
      .flatMap(([x, z, size, kind]) => tree([x + between(rnd, -0.3, 0.3), LAWN - 0.02, z], size, CROWNS[kind], detail)),
    ...[[-6.1, -7.6, 1.3], [6.7, -7.9, 1.5], [9.8, -7.4, 1.1]].flatMap(([x, z, size]) => pine([x, LAWN, z], size, detail)),
  ],
];

/** Where a far mark stands: `side` -1 or 1, and how high the ground there is. */
const at = (side, x, z) => /** @type {[number, number, number]} */ ([side * x, 0.25, z]);

/** One thing far off, another one for each level, at least `out` from the middle. */
const farMarks = [
  (side, out, detail) => tree(at(side, out + 0.8, -7.4), 1.5, CROWNS[0], detail), // one great red tree
  (side, out, detail) => [0, 0.55, 1.15].flatMap((dx, i) => { // birches with yellow heads
    const [x, y, z] = at(side, out + 0.4 + dx, -7.8 - (i % 2) * 0.3);
    const tall = 2.1 - (i % 2) * 0.35;
    return [
      stick([x, y - 0.5, z], [x + 0.05, y + tall - 0.4, z], 0.085, soft('#c9c4bc', '#ffffff'), detail, 0.055),
      ...[0.35, 0.8, 1.25].map((h) => ball([x + 0.02, y - 0.3 + h, z + 0.085], [0.085, 0.028, 0.02], '#4a4038', detail, 'tiny')),
      ball([x + 0.05, y + tall - 0.3, z], [0.4, 0.55, 0.28], CROWNS[2], detail, 'mid'),
    ];
  }),
  (side, out, detail) => { // a wooden cabin with a little smoke
    const [x, y, z] = at(side, out + 1, -8.4);
    return [
      plate([[x - 0.85, y - 0.5], [x + 0.85, y - 0.5], [x + 0.85, y + 0.6], [x - 0.85, y + 0.6]], { z0: z, z1: z + 0.3, detail }, WOOD),
      ...[-0.15, 0.1, 0.35].map((h) => plate([[x - 0.85, y + h], [x + 0.85, y + h], [x + 0.85, y + h + 0.04], [x - 0.85, y + h + 0.04]], { z0: z + 0.3, z1: z + 0.32, detail }, '#4a2c1c')),
      plate([[x - 1.1, y + 0.55], [x + 1.1, y + 0.55], [x, y + 1.45]], { z0: z - 0.05, z1: z + 0.36, detail }, soft('#8a3a24', '#c05a38')),
      plate([[x + 0.4, y + 0.9], [x + 0.62, y + 0.9], [x + 0.62, y + 1.5], [x + 0.4, y + 1.5]], { z0: z + 0.1, z1: z + 0.22, detail }, soft('#8a8078', '#b9aea4')),
      plate([[x - 0.45, y - 0.5], [x - 0.08, y - 0.5], [x - 0.08, y + 0.2], [x - 0.45, y + 0.2]], { z0: z + 0.3, z1: z + 0.34, detail }, '#3a2216'),
      plate([[x + 0.25, y - 0.05], [x + 0.6, y - 0.05], [x + 0.6, y + 0.28], [x + 0.25, y + 0.28]], { z0: z + 0.3, z1: z + 0.34, detail }, soft('#f0b84a', '#ffe08a')),
      ...[[0.55, 1.75, 0.16], [0.72, 2.0, 0.21], [0.95, 2.25, 0.27]].map(([dx, dy, r]) => ball([x + dx, y + dy, z + 0.16], [r, r * 0.8, 0.12], soft('#d9cfd2', '#f6f0ee'), detail, 'small')),
    ];
  },
  (side, out, detail) => { // a stack of logs
    const [x, y, z] = at(side, out + 0.8, -7.6);
    return [[-0.66, 0], [-0.22, 0], [0.22, 0], [0.66, 0], [-0.44, 0.38], [0, 0.38], [0.44, 0.38], [-0.22, 0.76], [0.22, 0.76]].flatMap(([dx, dy]) => [
      ball([x + dx, y + dy - 0.1, z], [0.22, 0.22, 0.14], WOOD, detail, 'mid'),
      ball([x + dx, y + dy - 0.1, z + 0.13], [0.14, 0.14, 0.03], soft('#c2945c', '#ecc88c'), detail, 'small'),
    ]);
  },
  (side, out, detail) => [[0.3, 1.4], [1.0, 1.0], [1.55, 0.75]].flatMap(([dx, size]) => pine(at(side, out + dx, -7.7), size, detail)), // dark pines
];

/** A long, low evening cloud. */
function cloud([x, y, z], size, detail) {
  return [[-1.6, 0, 0.5], [-0.7, 0.05, 0.75], [0.3, -0.04, 0.8], [1.3, 0.04, 0.6], [2.0, -0.02, 0.35]].map(([dx, dy, r]) => (
    ball([x + dx * size, y + dy * size, z], [r * size * 1.25, r * size * 0.36, 0.2], soft('#f4c9a0', '#fff0d8'), detail, 'mid')));
}

export const autumn = {
  name: /** @type {const} */ ('autumn'),
  sky: { top: 0x92bfe2, low: 0xfff0c8 },
  light: { sky: 0xfff6e2, ground: 0x7a6a48, sun: 0xfff5de },
  earth: { front: '#8a4c34', deep: '#2a140d', grass: '#d9962a' },
  hours: HOURS,
  tints: TINTS,
  blooms: BLOOMS,
  landmarks: LANDMARKS,
  far,
  farMarks,
  cloud,
  lawn: { far: '#cfae62', near: '#7d6a30', walk: '#9c8440' },
  /** Falling leaves, a heap of leaves and a chestnut instead of the meadow's butterflies. */
  living: createAutumnLiving,
};
