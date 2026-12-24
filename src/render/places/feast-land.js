/**
 * @file The land far off at the party: round hills in the rosy evening, each
 * with striped tents and strings of flags and lanterns, so that the whole
 * country is celebrating.
 */

import { between, random } from './shapes.js';

const wave = (x, a, f, p) => a * Math.sin(x * f + p);

/** Trees here and there. */
function copse(seed, { count, reach, from, to, size }) {
  const rnd = random(seed);
  return Array.from({ length: count }, (_, i) => /** @type {[number, number, number]} */ (
    [-reach + ((i + between(rnd, 0, 1)) * 2 * reach) / count, between(rnd, from, to), size * between(rnd, 0.7, 1.2)]));
}

export const FEAST_LAND = {
  /** The rose light of a party evening. */
  air: '#e0a8bc',
  ridges: [
    {
      z: -6.6, deep: 1.3, haze: 0.02, mist: 0.35, patch: 2.2,
      crest: (x) => -0.68 + wave(x, 0.12, 0.6, 1.7) + wave(x, 0.07, 1.35, 0.2) + Math.min(0.8, Math.max(0, Math.abs(x) - 4.8) * 0.24),
      fields: ['#4f8a62', '#5c9a68', '#447a5c'],
      garlands: [[-10.6, -6.4, 0.8], [-6.4, -3, 0.75], [3.2, 6.6, 0.75], [6.6, 11, 0.8]],
    },
    {
      z: -9, deep: 1.7, haze: 0.16, mist: 0.8, patch: 1.8,
      crest: (x) => 0.5 + wave(x, 0.3, 0.45, 0.6) + wave(x, 0.13, 1.08, 2.8) + Math.min(1, Math.max(0, Math.abs(x) - 4.2) * 0.22),
      fields: ['#5f7a8a', '#6c8a90', '#72769a'],
      tents: [[-9.4, 0.55, 0.62], [-6.3, 0.4, 0.8], [5.8, 0.45, 0.74], [9, 0.62, 0.56]],
      garlands: [[-8.2, -5.2, 0.85], [6.6, 9.6, 0.9]],
      leaf: { dark: '#4a3a66', light: '#9a72a4' },
      trees: copse(127, { count: 12, reach: 16, from: 0.7, to: 1, size: 0.24 }),
    },
    {
      z: -11.4, deep: 1.7, haze: 0.4, mist: 1.4, patch: 2.4,
      crest: (x) => 1.5 + wave(x, 0.36, 0.43, 3.6) + wave(x, 0.16, 1.03, 0.9),
      fields: ['#7a6a9c', '#86749e'],
      tents: [[-7.8, 0.75, 0.42], [3.6, 0.8, 0.38], [8.2, 0.7, 0.4]],
      lights: copse(131, { count: 22, reach: 16, from: 0.35, to: 0.9, size: 0.05 }),
    },
    {
      z: -14.2, deep: 1.2, haze: 0.45, mist: 2.4, patch: 7,
      crest: (x) => 2.5 + wave(x, 0.75, 0.29, 4.4) + wave(x, 0.3, 0.77, 1.2),
      fields: ['#76629a', '#806ca0'],
    },
  ],
};
