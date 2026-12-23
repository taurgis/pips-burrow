/**
 * @file The party on the hill, levels 171 to 200: a rose and violet evening sky,
 * two poles with garlands and paper lanterns, friends who look on, festive
 * things on top, scraps of paper on the grass, and far off a tent and lit
 * windows. A recipe for `kit.js`; the form of a recipe is written there. What
 * moves is in `feast-life.js`.
 *
 * From level to level the garland is one of three kinds (flags, little balls of
 * paper, a chain of flowers), and so the colours and the shape of the lanterns.
 */

import { BufferAttribute, BufferGeometry, ShapeUtils, Vector2 } from 'three';
import { DETAIL, paint } from '../engine/geo.js';
import { feastLife, frameOf, GARLAND, garlandAt } from './feast-life.js';
import { BLOOMS } from './flora.js';
import { ball, between, plate, smoothLine, stick } from './shapes.js';

const soft = (dark, light) => ({ dark, light });

const MUSHROOM = { cap: soft('#b8334f', '#ec5a74'), stem: soft('#dccabb', '#f6e8da'), spot: soft('#e6def2', '#ffffff') };
const STONE = soft('#8a7484', '#bfa9b6');

const earth = (face, band, pebble) => ({
  face, band, pebble, deep: '#482618', deepTop: '#28130b', frame: '#7a4336', floor: '#c4855a', top: soft('#e8ac68', '#ffdca4'),
});

const TINTS = [
  { grass: { mound: '#4f8f5a', lip: '#6cb070', blade: soft('#3a7048', '#77b678') }, leaf: soft('#2f6a45', '#57a064'),
    earth: earth('#a9604a', '#9c5642', soft('#8c4c3a', '#c98a6c')) },
  { grass: { mound: '#3f8a78', lip: '#58aa92', blade: soft('#2e6c5e', '#62b49a') }, leaf: soft('#286555', '#46987c'),
    earth: earth('#a86478', '#9b5a6e', soft('#784252', '#b87a8a')) },
  { grass: { mound: '#749446', lip: '#93b45a', blade: soft('#587434', '#9cbc62') }, leaf: soft('#4c7030', '#76a446'),
    earth: earth('#b0743f', '#a26937', soft('#8f5c30', '#cf9a62')) },
].map((tint) => ({ ...tint, stone: STONE, petal: soft('#e0c8e0', '#fff0fa'), mushroom: MUSHROOM }));

const HOURS = [
  { top: '#6c5ca6', low: '#ffc3a0', from: [-8, 7, 10], sun: '#ffd6b0', sky: '#fff0f4', ground: '#b9806a' },
  { top: '#453c7c', low: '#c772a0', from: [-2, 9, 12], sun: '#ffe0c4', sky: '#f0e4ff', ground: '#c08060' },
  { top: '#2f3763', low: '#8b6ea8', from: [6, 8, 11], sun: '#ffe6cc', sky: '#e4e0ff', ground: '#c88658' },
];

/* ------------------------------------------------------------ flowers */

/** A paper flower on a stick: flat, so that there can be a lot of them. */
const paper = (name, tall, corners, deep, colour) => ({
  name,
  shapes([x, y, z], size, rnd, detail) {
    const top = /** @type {[number, number, number]} */ ([x + between(rnd, -0.05, 0.05), y + tall * size, z]);
    return [
      stick([x, y, z], top, 0.013 * size, soft('#3c6e44', '#68a468'), detail),
      round([top[0], top[1]], 0.105 * size, z + 0.015, colour, corners, deep),
      round([top[0], top[1]], 0.036 * size, z + 0.03, '#fff0a8', 8),
    ];
  },
});

const [, buttercup, poppy, , clover] = BLOOMS;
/** Meadow flowers between the paper ones. */
const FLOWERS = [poppy, paper('rosette', 0.4, 16, 0.3, '#f787c0'), buttercup, paper('windflower', 0.45, 12, 0.55, '#5cc4ee'), clover];

/* ------------------------------------------------------------- far off */

function ridge(y, z, height, phase, spec, detail) {
  const knots = Array.from({ length: 9 }, (_, i) => /** @type {[number, number]} */ (
    [-24 + i * 6, y + Math.sin(i * 1.9 + phase) * height]));
  const line = smoothLine(knots, detail.level ? 48 : 16);
  return plate([[-24, -3], ...line, [24, -3]], { z0: z - 0.1, z1: z, detail }, spec);
}

const CROWN = soft('#553f6e', '#7a5a8a');

/** A round tree. */
function tree([x, y, z], size, detail) {
  return [
    stick([x, y, z], [x, y + 1.1 * size, z], 0.14 * size, soft('#4a3242', '#6f4a54'), detail, 0.1 * size),
    ball([x, y + 1.55 * size, z], [0.72 * size, 0.7 * size, 0.45 * size], CROWN, detail, 'big'),
    ball([x - 0.46 * size, y + 1.25 * size, z + 0.1], [0.45 * size, 0.42 * size, 0.34 * size], CROWN, detail, 'mid'),
    ball([x + 0.46 * size, y + 1.28 * size, z + 0.1], [0.45 * size, 0.42 * size, 0.34 * size], CROWN, detail, 'mid'),
  ];
}

const far = [
  (detail) => [ridge(1.35, -12, 0.55, 1.6, soft('#8a6a9c', '#a582ae'), detail)],
  (detail) => [ridge(0.35, -9, 0.42, 4.1, soft('#655488', '#7f6c9c'), detail)],
  (detail, rnd) => [[-5.4, -5, 1.2], [5.9, -5.7, 1.35], [-8.6, -6.4, 1.45], [9.1, -4.8, 1.15], [-11.6, -5, 1.1], [12.1, -6, 1.3]]
    .flatMap(([x, z, size]) => tree([x + between(rnd, -0.3, 0.3), -1.45, z], size, detail)),
];

const dot = ([x, y, z], r, colour, detail) => ball([x, y, z], r, colour, detail, 'tiny');
const flat = (points, z, depth, spec, detail) => plate(points, { z0: z, z1: z + depth, detail }, spec);
const PARTY = ['#ff5f6d', '#ffd23e', '#44b9ea', '#8ed25a', '#f787c0'];

const farMarks = [
  (side, out, detail) => { // a party tent with its door lit
    const [x, y, z] = [side * (out + 0.8), 0.25, -8.4];
    return [
      flat([[x - 1.1, y - 0.5], [x + 1.1, y - 0.5], [x + 0.95, y + 0.7], [x - 0.95, y + 0.7]], z, 0.2, soft('#a8455c', '#d2667c'), detail),
      flat([[x - 1.25, y + 0.65], [x + 1.25, y + 0.65], [x, y + 1.75]], z - 0.02, 0.28, soft('#c9a0b0', '#f0d0da'), detail),
      flat([[x - 0.34, y - 0.5], [x + 0.34, y - 0.5], [x, y + 0.5]], z + 0.2, 0.03, '#ffd46a', detail),
      dot([x, y + 1.85, z + 0.2], 0.09, '#ffd23e', detail),
    ];
  },
  (side, out, detail) => { // a tree hung with lanterns
    const [x, y, z] = [side * (out + 0.7), -0.2, -7.6];
    return [...tree([x, y, z], 1.3, detail), ...[[-0.6, 1.5], [-0.1, 1.2], [0.45, 1.55], [0.15, 2.15], [-0.35, 2.05]]
      .map(([dx, dy], i) => dot([x + dx, y + dy, z + 0.55], 0.11, PARTY[i], detail))];
  },
  (side, out, detail) => { // a cottage with every window lit
    const [x, y, z] = [side * (out + 0.7), 0.25, -8.6];
    return [
      flat([[x - 0.9, y - 0.5], [x + 0.9, y - 0.5], [x + 0.9, y + 0.6], [x - 0.9, y + 0.6]], z, 0.2, soft('#5c4a72', '#7e6890'), detail),
      flat([[x - 1.12, y + 0.55], [x + 1.12, y + 0.55], [x, y + 1.5]], z - 0.05, 0.3, soft('#7a3450', '#a84e68'), detail),
      ...[-0.5, 0, 0.5].map((dx) => flat([[x + dx - 0.13, y], [x + dx + 0.13, y], [x + dx + 0.13, y + 0.3], [x + dx - 0.13, y + 0.3]], z + 0.2, 0.03, '#ffd46a', detail)),
    ];
  },
  (side, out, detail) => { // a windmill with flags on its sails
    const [x, y, z] = [side * (out + 0.5), 0.25, -8];
    const sail = (angle, i) => {
      const [c, s] = [Math.cos(angle), Math.sin(angle)];
      return flat([[0.05, -0.05], [1.15, -0.05], [1.15, 0.24], [0.3, 0.24]].map(([u, v]) => /** @type {[number, number]} */ (
        [x + u * c - v * s, y + 2.15 + u * s + v * c])), z + 0.55, 0.05, PARTY[i], detail);
    };
    return [
      flat([[x - 0.62, y - 0.6], [x + 0.62, y - 0.6], [x + 0.38, y + 2], [x - 0.38, y + 2]], z - 0.3, 0.7, soft('#6c4a66', '#8e6680'), detail),
      ball([x, y + 2.05, z + 0.1], [0.46, 0.34, 0.4], soft('#46304e', '#64486c'), detail, 'mid'),
      ...[0.78, 2.35, 3.92, 5.49].map(sail),
    ];
  },
  (side, out, detail) => [0, 1, 2].flatMap((i) => { // lamps on posts in a row
    const [x, y, z] = [side * (out + 0.2 + i * 0.9), 0.1, -8.2 - i * 0.3];
    return [stick([x, y - 0.6, z], [x, y + 1.1, z], 0.045, soft('#3e2c40', '#5e4660'), detail), dot([x, y + 1.25, z + 0.05], 0.15, '#ffd46a', detail)];
  }),
];

/** A rosy evening cloud. */
function cloud([x, y, z], size, detail) {
  return [[-0.7, 0, 0.6], [0.05, 0.12, 0.8], [0.8, -0.02, 0.55]].map(([dx, dy, r]) => (
    ball([x + dx * size, y + dy * size, z], [r * size, r * size * 0.45, 0.2], soft('#a76c9a', '#d493ae'), detail, 'mid')));
}

/* ------------------------------------------------------------ on top */

const WOOD = soft('#6e4434', '#a06c4a');
const PALE = soft('#c99a68', '#f0caa0');
const CREAM = soft('#e8cfc0', '#fff4e8');
const landmark = (name, shapes) => ({ name, shapes });

const balloons = landmark('balloons', ([x, y, z], rnd, detail) => [[-0.17, 0.4, 0], [0.02, 0.5, 1], [0.19, 0.37, 2]].flatMap(([dx, h, i]) => [
  stick([x, y, z], [x + dx, y + h - 0.08, z], 0.007, '#f4e8ee', detail),
  ball([x + dx, y + h, z], [0.095, 0.115, 0.085], PARTY[i], detail, 'mid'),
]));

const maypole = landmark('maypole', ([x, y, z], rnd, detail) => [
  stick([x, y - 0.02, z], [x, y + 0.56, z], 0.025, PALE, detail),
  dot([x, y + 0.58, z], 0.04, '#ffd23e', detail),
  ...[-0.24, -0.12, 0.13, 0.25].map((dx, i) => slant([x, y + 0.54, z + 0.02], [x + dx, y + 0.03, z + 0.02], 0.012, PARTY[i], detail)),
]);

const cake = landmark('cake', ([x, y, z], rnd, detail) => [
  stick([x, y - 0.02, z], [x, y + 0.14, z], 0.045, WOOD, detail),
  stick([x, y + 0.14, z], [x, y + 0.18, z], 0.26, CREAM, detail),
  stick([x, y + 0.18, z], [x, y + 0.3, z], 0.17, soft('#d9648a', '#f79ab8'), detail),
  stick([x, y + 0.3, z], [x, y + 0.34, z], 0.175, CREAM, detail),
  ...[-0.08, 0, 0.08].flatMap((dx) => [
    stick([x + dx, y + 0.33, z + 0.03], [x + dx, y + 0.43, z + 0.03], 0.012, '#44b9ea', detail),
    dot([x + dx, y + 0.455, z + 0.03], 0.022, '#ffd23e', detail),
  ]),
]);

const drum = landmark('drum', ([x, y, z], rnd, detail) => [
  stick([x, y, z], [x, y + 0.26, z], 0.17, soft('#c43c50', '#ee6274'), detail),
  stick([x, y + 0.26, z], [x, y + 0.29, z], 0.18, CREAM, detail),
  ...[0.03, 0.23].map((h) => stick([x, y + h, z], [x, y + h + 0.025, z], 0.178, soft('#d9a020', '#ffd23e'), detail)),
  ...[-1, 1].flatMap((side) => [stick([x + side * 0.05, y + 0.31, z], [x + side * 0.24, y + 0.46, z], 0.014, PALE, detail),
    dot([x + side * 0.25, y + 0.47, z], 0.03, '#fff4e8', detail)]),
]);

const flag = landmark('flag', ([x, y, z], rnd, detail) => [
  stick([x, y - 0.02, z], [x, y + 0.58, z], 0.018, WOOD, detail),
  flat([[x + 0.01, y + 0.32], [x + 0.36, y + 0.45], [x + 0.01, y + 0.57]], z - 0.01, 0.02, soft('#d9a020', '#ffd23e'), detail),
  dot([x + 0.1, y + 0.45, z + 0.02], 0.038, '#ff5f6d', detail),
]);

const apples = landmark('apples', ([x, y, z], rnd, detail) => [
  flat([[x - 0.24, y + 0.18], [x + 0.24, y + 0.18], [x + 0.17, y], [x - 0.17, y]], z - 0.08, 0.16, WOOD, detail),
  ...[[-0.14, 0.2], [0.02, 0.22], [0.16, 0.2], [-0.06, 0.29], [0.09, 0.29]].map(([dx, dy], i) => (
    ball([x + dx, y + dy, z + 0.02], 0.072, i % 3 === 1 ? soft('#a8b82c', '#d8e45a') : soft('#b8283a', '#ee4e5c'), detail, 'small'))),
]);

const pinwheel = landmark('pinwheel', ([x, y, z], rnd, detail) => [
  stick([x, y - 0.02, z], [x, y + 0.36, z], 0.016, PALE, detail),
  ...[0, 1, 2, 3].map((i) => {
    const a = (i / 4) * Math.PI * 2;
    const at = (r, t) => /** @type {[number, number]} */ ([x + Math.cos(a + t) * r, y + 0.4 + Math.sin(a + t) * r]);
    return flat([at(0, 0), at(0.2, 0), at(0.15, 1.1)], z + 0.02, 0.015, PARTY[i], detail);
  }),
  dot([x, y + 0.4, z + 0.05], 0.03, '#fff4e8', detail),
]);

const jug = landmark('jug', ([x, y, z], rnd, detail) => [
  ball([x - 0.08, y + 0.14, z], [0.14, 0.15, 0.12], soft('#2f88b8', '#5cc4ee'), detail, 'mid'),
  stick([x - 0.08, y + 0.24, z], [x - 0.08, y + 0.38, z], 0.06, soft('#2f88b8', '#5cc4ee'), detail, 0.075),
  slant([x - 0.22, y + 0.3, z], [x - 0.2, y + 0.16, z], 0.02, soft('#2f88b8', '#5cc4ee'), detail),
  ...[0.14, 0.27].map((dx, i) => stick([x + dx, y, z + 0.02], [x + dx, y + 0.13, z + 0.02], 0.045, PARTY[i * 3], detail, 0.055)),
]);

const tent = landmark('tent', ([x, y, z], rnd, detail) => [
  flat([[x - 0.3, y], [x + 0.3, y], [x, y + 0.46]], z - 0.06, 0.12, soft('#3a86c0', '#62b8ee'), detail),
  flat([[x - 0.09, y], [x + 0.09, y], [x, y + 0.27]], z + 0.06, 0.02, '#ffd46a', detail),
  stick([x, y + 0.45, z], [x, y + 0.58, z], 0.01, WOOD, detail),
  flat([[x, y + 0.5], [x + 0.13, y + 0.545], [x, y + 0.59]], z, 0.012, '#ff5f6d', detail),
]);

const arch = landmark('arch', ([x, y, z], rnd, detail, colours) => Array.from({ length: 9 }, (_, i) => {
  const a = (i / 8) * Math.PI;
  const at = /** @type {[number, number, number]} */ ([x - Math.cos(a) * 0.3, y + 0.04 + Math.sin(a) * 0.46, z]);
  return [ball(at, [0.085, 0.085, 0.06], colours.leaf, detail, 'small'), dot([at[0], at[1], z + 0.07], 0.035, PARTY[i % 5], detail)];
}).flat());

const LAND = [balloons, maypole, cake, drum, flag, apples, pinwheel, jug, tent, arch];

/* ----------------------------------------------------- what the hill gets */

/** A stick that may also go down: `stick` leans wrong then, so it is made from its lower end. */
const slant = (a, b, radius, spec, detail) => (a[1] <= b[1] ? stick(a, b, radius, spec, detail) : stick(b, a, radius, spec, detail));

/** A flat piece of paper that faces the child: two triangles or a few, so there can be many. */
function card(outline, z, spec) {
  const points = outline.map(([x, y]) => new Vector2(x, y));
  if (ShapeUtils.isClockWise(points)) points.reverse();
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(points.flatMap((p) => [p.x, p.y, z])), 3));
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(points.flatMap(() => [0, 0, 1])), 3));
  geometry.setIndex(ShapeUtils.triangulateShape(points, []).flat());
  return paint(geometry, spec);
}

/** A round of paper, or with `deep` one with that many petals. */
const round = ([x, y], r, z, spec, corners, deep = 0) => card(Array.from({ length: corners }, (_, i) => {
  const a = (i / corners) * Math.PI * 2;
  const out = r * (i % 2 ? 1 - deep : 1);
  return /** @type {[number, number]} */ ([x + Math.cos(a) * out, y + Math.sin(a) * out]);
}), z, spec);

/** A piece of string, at one depth. */
function string([ax, ay], [bx, by], z) {
  const length = Math.hypot(bx - ax, by - ay) || 1;
  const [u, v] = [(-(by - ay) / length) * 0.011, ((bx - ax) / length) * 0.011];
  return card([[ax - u, ay - v], [bx - u, by - v], [bx + u, by + v], [ax + u, ay + v]], z, '#3b2a2f');
}

/** What hangs from a string at one point. */
function hanging(kind, [x, y], z, i) {
  const colour = PARTY[i % PARTY.length];
  if (kind === 0) return [card([[x - 0.075, y], [x + 0.075, y], [x, y - 0.16]], z, colour)];
  if (kind === 1) return [round([x, y - 0.055], 0.062, z, colour, 10), round([x - 0.018, y - 0.037], 0.018, z + 0.01, '#fff4e8', 6)];
  return [round([x, y - 0.02], 0.082, z, colour, 10, 0.45), round([x, y - 0.02], 0.026, z + 0.01, '#ffe27a', 6)];
}

function grows(info) {
  const detail = DETAIL[info.preset];
  const { shape, lawn, layout, rnd } = info;
  const frame = frameOf(shape);
  const kind = layout.hill.level.id % 3;
  const solid = [];
  const parts = [];
  frame.poles.forEach((x, i) => {
    const side = i ? 1 : -1;
    solid.push(
      stick([x, lawn, -0.72], [x, frame.top + 0.04, -0.72], 0.05, WOOD, detail, 0.038),
      stick([x, frame.arm, -0.52], [x + side * (frame.out + 0.03), frame.arm, -0.52], 0.026, WOOD, detail),
      stick([x, frame.arm, -0.66], [x, frame.arm, -0.52], 0.026, WOOD, detail),
      ball([x, frame.top + 0.09, -0.72], 0.075, soft('#d9a020', '#ffd23e'), detail, 'small'),
    );
    // A string of little flags from the top of the pole down to the grass.
    const to = [x + side * 1.1, lawn + 0.12];
    const from = [x, frame.top];
    const on = (k) => [from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k - Math.sin(k * Math.PI) * 0.22];
    for (let n = 0; n < 8; n += 1) parts.push(string(on(n / 8), on((n + 1) / 8), -0.74));
    for (let n = 1; n < 8; n += 1) parts.push(...hanging(kind, on(n / 8), -0.73, n + i));
  });
  const steps = detail.level ? 16 : 8;
  for (let n = 0; n < steps; n += 1) parts.push(string(garlandAt(frame, n / steps), garlandAt(frame, (n + 1) / steps), -0.43));
  const flags = Math.round((frame.poles[1] - frame.poles[0]) * 2.6);
  for (let n = 1; n < flags; n += 1) {
    const k = n / flags;
    // where a lantern hangs, nothing else does
    if (GARLAND.some((hook) => Math.abs(k - hook) < 0.6 / flags)) continue;
    parts.push(...hanging(kind, garlandAt(frame, k), -0.42, n));
  }
  // Scraps of coloured paper on the grass in front, far from where anybody walks.
  const wide = layout.springs[1][0] + 1;
  const scraps = [10, 26, 34][detail.level];
  for (let i = 0; i < scraps; i += 1) {
    const scrap = card([[-0.05, -0.028], [0.05, -0.028], [0.05, 0.028], [-0.05, 0.028]], 0, PARTY[i % PARTY.length]);
    scrap.rotateX(-Math.PI / 2).rotateY(between(rnd, 0, 3));
    parts.push(scrap.translate(between(rnd, -wide, wide), lawn + 0.012, between(rnd, 2.4, 4.6)));
  }
  return { parts, solid };
}

export const feast = {
  name: /** @type {const} */ ('feast'),
  sky: { top: 0x2f3763, low: 0x8b6ea8 },
  light: { sky: 0xf0e4ff, ground: 0xc08060, sun: 0xffe0c4 },
  earth: { front: '#a9604a', deep: '#482618', grass: '#4f8f5a' },
  hours: HOURS,
  tints: TINTS,
  blooms: FLOWERS,
  landmarks: LAND,
  far,
  farMarks,
  cloud,
  lawn: { far: '#5f8c64', near: '#44704a', walk: '#6e8c58' },
  grows,
  living: feastLife,
};
