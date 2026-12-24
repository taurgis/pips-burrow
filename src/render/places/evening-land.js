/**
 * @file The land far off in the evening: dark shapes against the last light,
 * firs on every ridge and mountains with sharp tops behind, and here and there
 * the warm windows of a village where the others went to bed.
 */

import { between, random } from './shapes.js';

const wave = (x, a, f, p) => a * Math.sin(x * f + p);
const peak = (x, at, high, wide) => high * Math.max(0, 1 - Math.abs(x - at) / wide) ** 1.2;

/** Firs in groups of one to five, as (x, share of the way up, size). */
function firs(seed, { count, reach, from, to, size, clear = 0 }) {
  const rnd = random(seed);
  return Array.from({ length: count }, (_, i) => {
    const x = -reach + ((i + between(rnd, 0.1, 0.9)) * 2 * reach) / count;
    const v = between(rnd, from, to);
    return Array.from({ length: 1 + Math.floor(rnd() * 5) }, (__, k) => /** @type {[number, number, number]} */ (
      [x + (k - 2) * size * 0.85, Math.max(0, Math.min(1, v + between(rnd, -0.06, 0.06))), size * between(rnd, 0.65, 1.2)]));
  }).flat().filter(([x]) => Math.abs(x) > clear);
}

/** The windows of a few houses close together. */
function village(seed, places) {
  const rnd = random(seed);
  return places.flatMap(([x, v]) => [0, 1].map((k) => /** @type {[number, number, number]} */ (
    [x + k * 0.22 + between(rnd, -0.04, 0.04), v + between(rnd, -0.02, 0.02), 0.06])));
}

export const EVENING_LAND = {
  /** The violet of the air after sunset. */
  air: '#8f7aa6',
  ridges: [
    {
      z: -6.6, deep: 1.3, haze: 0.02, mist: 0.3, patch: 2.4,
      crest: (x) => -0.7 + wave(x, 0.12, 0.66, 0.9) + wave(x, 0.07, 1.4, 3.3) + Math.min(0.8, Math.max(0, Math.abs(x) - 4.8) * 0.24),
      fields: ['#24405a', '#2b4a60', '#203850'],
      palette: [{ dark: '#142638', light: '#2e4c62' }],
      pines: firs(101, { count: 8, reach: 13, from: 0.5, to: 1, size: 0.52, clear: 3.6 }),
      lights: [[-3.4, 0.75, 0.045], [2.9, 0.55, 0.04], [4.6, 0.85, 0.045]],
    },
    {
      z: -9, deep: 1.7, haze: 0.2, mist: 0.9, patch: 2,
      crest: (x) => 0.45 + wave(x, 0.28, 0.47, 2.6) + wave(x, 0.13, 1.1, 0.8) + Math.min(0.9, Math.max(0, Math.abs(x) - 4.4) * 0.2),
      fields: ['#2c486a', '#35547a'],
      palette: [{ dark: '#1c3450', light: '#3a5a7c' }],
      pines: firs(103, { count: 12, reach: 16, from: 0.65, to: 1, size: 0.34 }),
      lights: village(107, [[-7.2, 0.35], [-6.5, 0.5], [-5.9, 0.28], [5.4, 0.45], [6.2, 0.3], [6.9, 0.55], [11, 0.4], [-11.4, 0.5], [2.2, 0.3], [-1.4, 0.45]]),
    },
    {
      z: -11.6, deep: 1.6, haze: 0.42, mist: 1.6, patch: 3,
      crest: (x) => 1.5 + wave(x, 0.34, 0.42, 5) + wave(x, 0.16, 1.01, 1.9),
      fields: ['#414a78', '#4a5482'],
      palette: [{ dark: '#323a66', light: '#4f5a8a' }],
      pines: firs(109, { count: 16, reach: 18, from: 0.85, to: 1, size: 0.22 }),
      lights: village(113, [[-8.4, 0.35], [8.8, 0.4]]),
    },
    { // the mountains against the last light
      z: -14.4, deep: 0.8, haze: 0.45, mist: 2, patch: 9,
      crest: (x) => 1.5 + wave(x, 0.14, 1.7, 2.5) + peak(x, -10.5, 2.8, 4.8) + peak(x, -4.4, 2.2, 3.6) + peak(x, 2.2, 3.4, 4.6)
        + peak(x, 8.4, 2.4, 3.8) + peak(x, 13.5, 2.8, 4),
      fields: ['#4d4a7e', '#56528a'],
    },
  ],
};
