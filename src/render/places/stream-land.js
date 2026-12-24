/**
 * @file The land far off behind the stream: a reed bank, a wide still lake that
 * holds the sky in level bands, a far shore of slim poplars in the morning
 * mist, and blue mountains with sharp tops. Water and upright things, where the
 * other places have fields.
 */

import { between, random } from './shapes.js';

const wave = (x, a, f, p) => a * Math.sin(x * f + p);
/** A mountain with a top that comes to a point. */
const peak = (x, at, high, wide) => high * Math.max(0, 1 - Math.abs(x - at) / wide) ** 1.3;

/** Things in groups along a bank: `groups` of one to `most`, as (x, share of the way up, size). */
function groups(seed, { count, most, reach, from, to, size, apart }) {
  const rnd = random(seed);
  return Array.from({ length: count }, (_, i) => {
    const x = -reach + ((i + between(rnd, 0.15, 0.85)) * 2 * reach) / count;
    const v = between(rnd, from, to);
    return Array.from({ length: 1 + Math.floor(rnd() * most) }, (__, k) => /** @type {[number, number, number]} */ (
      [x + k * apart + between(rnd, -0.05, 0.05), Math.min(1, v + between(rnd, -0.08, 0.08)), size * between(rnd, 0.7, 1.15)]));
  }).flat();
}

export const STREAM_LAND = {
  /** The pale blue-white of mist over water. */
  air: '#e2f3ee',
  ridges: [
    { // the bank across the water meadow, full of reeds
      z: -6.6, deep: 0.8, haze: 0.04, mist: 0.3, patch: 1.8,
      crest: (x) => -1.02 + wave(x, 0.07, 0.8, 0.6) + wave(x, 0.05, 1.7, 2.9) + Math.min(0.5, Math.max(0, Math.abs(x) - 5) * 0.18),
      fields: ['#4f9f74', '#66b082', '#3f8a68', '#8ab872'],
      reeds: groups(61, { count: 13, most: 3, reach: 13, from: 0.4, to: 1, size: 0.62, apart: 0.34 }),
    },
    { // the lake
      z: -8.2, deep: 3.6, haze: 0.06, mist: 0.2, water: true,
      crest: () => -0.12,
      fields: ['#3f93b4', '#6db9cc', '#4aa0bd', '#9ad3da', '#5cadc4', '#b4dfe0', '#87c6d3'],
    },
    { // the far shore, with poplars
      z: -11.9, deep: 0.8, haze: 0.3, mist: 0.9, patch: 3,
      crest: (x) => 0.32 + wave(x, 0.16, 0.5, 1.1) + wave(x, 0.1, 1.3, 3.8),
      fields: ['#5a9a86', '#6aa890', '#4c8c7c'],
      crown: [0.46, 1.75],
      leaf: { dark: '#2f6f62', light: '#8cc6a0' },
      trees: groups(67, { count: 9, most: 5, reach: 16, from: 0.75, to: 1, size: 0.4, apart: 0.34 }),
    },
    { // blue mountains
      z: -14.4, deep: 0.8, haze: 0.42, mist: 2, patch: 9,
      crest: (x) => 1 + wave(x, 0.12, 1.9, 0.5) + peak(x, -11, 2.3, 4.6) + peak(x, -5.6, 3.3, 4.2) + peak(x, 0.5, 1.6, 3.4)
        + peak(x, 6, 3.7, 4.8) + peak(x, 12.5, 2.5, 4),
      fields: ['#6f9bb4', '#7aa6bc'],
    },
  ],
};
