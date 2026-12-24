/**
 * @file The land far off behind the autumn wood: hills covered all over with
 * the crowns of trees in red, orange and gold, dark pines among them, and a
 * last high ridge in a golden haze. A wood seen from above, where the meadow
 * has fields with a tree here and there.
 */

import { between, random } from './shapes.js';

const wave = (x, a, f, p) => a * Math.sin(x * f + p);

/** `count` trees over a slope: as (x, share of the way up, size), evenly spread and never in line. */
function wood(seed, { count, reach, from, to, size, clear = 0 }) {
  const rnd = random(seed);
  return Array.from({ length: count }, (_, i) => {
    const x = -reach + ((i + between(rnd, 0, 1)) * 2 * reach) / count;
    // By the golden share, so that neighbours stand at different heights.
    const v = from + ((i * 0.618) % 1) * (to - from) + between(rnd, -0.04, 0.04);
    return /** @type {[number, number, number]} */ ([x, v, size * between(rnd, 0.75, 1.25)]);
  }).filter(([x]) => Math.abs(x) > clear);
}

const LEAVES = [
  { dark: '#8e2616', light: '#f0603a' }, { dark: '#a85408', light: '#ffa832' }, { dark: '#a87808', light: '#ffd83c' },
  { dark: '#7a3012', light: '#d8702a' }, { dark: '#6e6a14', light: '#c8c23a' },
];
const PINES = [{ dark: '#1f4438', light: '#4f7e5a' }];

export const AUTUMN_LAND = {
  /** The golden haze of an autumn morning. */
  air: '#fbe2b8',
  ridges: [
    { // the edge of the wood
      z: -6.8, deep: 1.4, haze: 0.03, mist: 0.4, patch: 1.6,
      crest: (x) => -0.66 + wave(x, 0.14, 0.62, 2.2) + wave(x, 0.08, 1.5, 0.3) + Math.min(0.9, Math.max(0, Math.abs(x) - 4.8) * 0.26),
      fields: ['#b8862a', '#c96a24', '#9a8a2c', '#d9a232'],
      palette: LEAVES,
      crowns: wood(71, { count: 30, reach: 14, from: 0.55, to: 1, size: 0.34, clear: 1 }),
    },
    {
      z: -9, deep: 1.8, haze: 0.14, mist: 0.6, patch: 1.8,
      crest: (x) => 0.5 + wave(x, 0.3, 0.44, 4) + wave(x, 0.14, 1.02, 1.5) + Math.min(1, Math.max(0, Math.abs(x) - 4.2) * 0.22),
      fields: ['#a86a20', '#b8501e', '#8a701c'],
      palette: LEAVES,
      crowns: wood(73, { count: 64, reach: 16, from: 0.2, to: 1, size: 0.34 }),
      pines: wood(79, { count: 11, reach: 15, from: 0.4, to: 0.95, size: 0.36 }),
    },
    {
      z: -11.4, deep: 1.8, haze: 0.38, mist: 1.1, patch: 2,
      crest: (x) => 1.45 + wave(x, 0.38, 0.4, 0.7) + wave(x, 0.18, 0.93, 3.2),
      fields: ['#b0702c', '#c08028'],
      palette: LEAVES,
      crowns: wood(83, { count: 80, reach: 18, from: 0.45, to: 1, size: 0.27 }),
      pines: wood(89, { count: 14, reach: 18, from: 0.6, to: 1, size: 0.28 }),
    },
    { // the far hills, blue in the haze
      z: -14.2, deep: 1.2, haze: 0.5, mist: 2.6, patch: 6,
      crest: (x) => 2.6 + wave(x, 0.8, 0.27, 2.4) + wave(x, 0.35, 0.71, 0.2),
      fields: ['#8a6a8c', '#9a7490'],
      palette: PINES,
      pines: wood(97, { count: 30, reach: 20, from: 0.9, to: 1, size: 0.2 }),
    },
  ],
};
