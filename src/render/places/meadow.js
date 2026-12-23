/**
 * @file The flower meadow, levels 1 to 20: bright grass, a blue sky that goes
 * from morning to afternoon, five kinds of flowers, ten things for the top of
 * the hill, and far off a windmill, a farm roof or a row of poplars. A recipe
 * for `kit.js`; the form of a recipe is written there.
 */

import { BLOOMS, LANDMARKS } from './flora.js';
import { ball, between, plate, smoothLine, stick } from './shapes.js';

const soft = (dark, light) => ({ dark, light });

const MUSHROOM = { cap: soft('#c5402c', '#f2604c'), stem: soft('#e8d9bd', '#fff3de'), spot: soft('#e9e3ef', '#ffffff') };
const STONE = soft('#8f8a80', '#c9c4b8');

/** Three greens with their own earth, so that the hill itself changes its colour. */
const TINTS = [
  { grass: { mound: '#6fb94a', lip: '#8fd05a', blade: soft('#4f9a3a', '#8fd05a') }, leaf: soft('#3c8a3c', '#74c257'),
    earth: { face: '#c28650', band: '#b47945', pebble: soft('#a57148', '#d9a56e'), deep: '#3d2517', deepTop: '#24140c', frame: '#8c5832', floor: '#c98d57', top: soft('#d9a468', '#f0c98c') } },
  { grass: { mound: '#94b93e', lip: '#b5d152', blade: soft('#73942e', '#b5d152') }, leaf: soft('#5d8c2c', '#9cc43e'),
    earth: { face: '#b86f45', band: '#c68050', pebble: soft('#9a5c3c', '#d59a6c'), deep: '#421f14', deepTop: '#28110b', frame: '#8a4a2c', floor: '#c27d4e', top: soft('#d99a62', '#efc08a') } },
  { grass: { mound: '#55a866', lip: '#72c47a', blade: soft('#37804c', '#72c47a') }, leaf: soft('#2f7650', '#58ad6c'),
    earth: { face: '#a87a56', band: '#9a6f4c', pebble: soft('#8a6a50', '#c8a484'), deep: '#332218', deepTop: '#1e130c', frame: '#76533a', floor: '#b58a63', top: soft('#cda37a', '#e8cba2') } },
].map((tint) => ({ ...tint, stone: STONE, petal: soft('#d9d3e8', '#ffffff'), mushroom: MUSHROOM }));

/** The light of the day, from the first level of the meadow to its last. */
const HOURS = [
  { top: '#8fc9ee', low: '#fdeeda', from: [-9, 7, 10], sun: '#ffe0bd', sky: '#fff1e0', ground: '#7d70a8' },
  { top: '#74c2f3', low: '#e2f5fd', from: [-3, 10, 12], sun: '#fff5dc', sky: '#fffaea', ground: '#7a8a5e' },
  { top: '#87b7e8', low: '#ffe9bd', from: [8, 7, 11], sun: '#ffd394', sky: '#fff0cf', ground: '#7d6a9c' },
];

/* ------------------------------------------------------------- far off */

const HAZE = soft('#8cc5a0', '#b4dfb0');

/** A far ridge: a wavy band from below the lawn. */
function ridge(y, z, height, phase, spec, detail) {
  const knots = Array.from({ length: 9 }, (_, i) => /** @type {[number, number]} */ (
    [-24 + i * 6, y + Math.sin(i * 1.9 + phase) * height]));
  const line = smoothLine(knots, detail.level ? 48 : 16);
  return plate([[-24, -3], ...line, [24, -3]], { z0: z - 0.1, z1: z, detail }, spec);
}

/** A round tree. */
function tree([x, y, z], size, spec, detail) {
  return [
    stick([x, y, z], [x, y + 1.1 * size, z], 0.14 * size, soft('#7a5236', '#a9774f'), detail, 0.1 * size),
    ball([x, y + 1.55 * size, z], [0.72 * size, 0.7 * size, 0.45 * size], spec, detail, 'big'),
    ball([x - 0.46 * size, y + 1.25 * size, z + 0.1], [0.45 * size, 0.42 * size, 0.34 * size], spec, detail, 'mid'),
    ball([x + 0.46 * size, y + 1.28 * size, z + 0.1], [0.45 * size, 0.42 * size, 0.34 * size], spec, detail, 'mid'),
  ];
}

/** What stays behind every hill of the meadow, each part built in a step of its own. */
const far = [
  (detail) => [ridge(1.35, -12, 0.55, 0.4, soft('#a9d8c4', '#c4e8d0'), detail)],
  (detail) => [ridge(0.35, -9, 0.42, 2.7, HAZE, detail)],
  (detail, rnd) => [[-5.4, -5, 1.25], [5.8, -5.6, 1.4], [-8.4, -6.5, 1.5], [8.9, -4.8, 1.2], [-11.5, -5, 1.1], [12, -6, 1.3]]
    .flatMap(([x, z, size]) => tree([x + between(rnd, -0.3, 0.3), -1.45, z], size, soft('#4f9a52', '#86c965'), detail)),
];

/** Where a far mark stands: `side` -1 or 1, and how high the ridge there is. */
const at = (side, x, z) => /** @type {[number, number, number]} */ ([side * x, 0.25, z]);

/** One thing far off, another one for each level, at least `out` from the middle. */
const farMarks = [
  (side, out, detail) => { // a windmill
    const [x, y, z] = at(side, out + 0.5, -8);
    const blade = (angle) => {
      const [c, s] = [Math.cos(angle), Math.sin(angle)];
      const turn = ([u, v]) => /** @type {[number, number]} */ ([x + u * c - v * s, y + 2.15 + u * s + v * c]);
      return plate([[0.05, -0.05], [1.15, -0.05], [1.15, 0.25], [0.3, 0.25]].map((p) => turn(/** @type {[number, number]} */ (p))),
        { z0: z + 0.55, z1: z + 0.6, detail }, soft('#d9d3e8', '#f7f4ff'));
    };
    return [
      plate([[x - 0.65, y - 0.6], [x + 0.65, y - 0.6], [x + 0.4, y + 2], [x - 0.4, y + 2]], { z0: z - 0.3, z1: z + 0.4, bevel: 0.06, detail }, soft('#a85f4a', '#c98064')),
      ball([x, y + 2.05, z + 0.1], [0.46, 0.34, 0.4], soft('#5a4a5c', '#8a7690'), detail, 'mid'),
      ...[0.5, 2.07, 3.64, 5.21].map(blade),
      ball([x, y + 2.15, z + 0.66], 0.09, '#5a4a5c', detail, 'tiny'),
    ];
  },
  (side, out, detail) => [0, 1, 2, 3].map((i) => { // poplars
    const [x, y, z] = at(side, out + i * 0.62, -8.5);
    return ball([x, y + 0.9 + (i % 2) * 0.2, z], [0.24, 1 + (i % 2) * 0.22, 0.2], soft('#4d9368', '#79bd80'), detail, 'mid');
  }),
  (side, out, detail) => { // a farm roof
    const [x, y, z] = at(side, out + 0.7, -8.6);
    return [
      plate([[x - 0.9, y - 0.5], [x + 0.9, y - 0.5], [x + 0.9, y + 0.55], [x - 0.9, y + 0.55]], { z0: z, z1: z + 0.2, detail }, soft('#d9c3a5', '#f4e2c6')),
      plate([[x - 1.15, y + 0.5], [x + 1.15, y + 0.5], [x + 0.62, y + 1.5], [x - 0.62, y + 1.5]], { z0: z - 0.05, z1: z + 0.28, bevel: 0.05, detail }, soft('#a9493a', '#d5705a')),
      ...[-0.45, 0.35].map((dx) => plate([[x + dx - 0.18, y - 0.1], [x + dx + 0.18, y - 0.1], [x + dx + 0.18, y + 0.28], [x + dx - 0.18, y + 0.28]], { z0: z + 0.18, z1: z + 0.22, detail }, '#6c5a78')),
    ];
  },
  (side, out, detail) => [[0, 1], [1.3, 0.75]].flatMap(([dx, size]) => { // haycocks
    const [x, y, z] = at(side, out + 0.2 + dx, -8);
    const straw = soft('#c59c46', '#efd58a');
    return [ball([x, y + 0.3 * size, z], [0.75 * size, 0.55 * size, 0.4], straw, detail, 'big'), ball([x, y + 0.82 * size, z], [0.36 * size, 0.34 * size, 0.28], straw, detail, 'mid')];
  }),
  (side, out, detail) => tree(at(side, out + 0.6, -7.5), 1.25, soft('#5a8f5a', '#a8cd6a'), detail), // one tall tree
];

/** A soft cloud of five puffs. */
function cloud([x, y, z], size, detail) {
  return [[-0.9, 0, 0.5], [-0.35, 0.14, 0.72], [0.42, 0.08, 0.66], [1, -0.05, 0.45], [0, -0.12, 0.62]].map(([dx, dy, r]) => (
    ball([x + dx * size, y + dy * size, z], [r * size, r * size * 0.8, 0.2], soft('#dceafa', '#ffffff'), detail, 'mid')));
}

export const meadow = {
  name: /** @type {const} */ ('meadow'),
  sky: { top: 0x74c2f3, low: 0xe2f5fd },
  light: { sky: 0xfffaea, ground: 0x7a8a5e, sun: 0xfff5dc },
  earth: { front: '#c28650', deep: '#3d2517', grass: '#74bb4a' },
  hours: HOURS,
  tints: TINTS,
  blooms: BLOOMS,
  landmarks: LANDMARKS,
  far,
  farMarks,
  cloud,
  /** The lawn: far off, near the hill, the worn strip where everybody walks. */
  lawn: { far: '#93cc6c', near: '#66a843', walk: '#86bd50' },
};
