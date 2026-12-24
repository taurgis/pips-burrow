/**
 * @file The land far off behind the flower meadow: blue mountains, two rows of
 * fields with hedges and woods, and green knolls close by. Heights are world
 * units; the lawn lies at -1.42. The far marks of the meadow stand between the
 * first and the second ridge, so the first ridge stays low under them.
 */

import { between, random } from './shapes.js';

const wave = (x, a, f, p) => a * Math.sin(x * f + p);
/** A round peak. */
const peak = (x, at, high, wide) => high * Math.exp(-(((x - at) / wide) ** 2));

/** Groups of trees on a ridge: `count` groups, of up to `most` trees. */
function woods(seed, { count, most, size, from, to, reach }) {
  const rnd = random(seed);
  return Array.from({ length: count }, (_, i) => {
    const x = -reach + ((i + between(rnd, 0.15, 0.85)) * 2 * reach) / count;
    const v = between(rnd, from, to);
    const trees = 1 + Math.floor(rnd() * most);
    return Array.from({ length: trees }, (__, k) => /** @type {[number, number, number]} */ (
      [x + k * size * 1.25 - trees * size * 0.6, v + between(rnd, -0.04, 0.04), size * between(rnd, 0.75, 1.15)]));
  }).flat();
}

export const MEADOW_LAND = {
  /** The colour of far air: what is far goes towards it. */
  air: '#cfe9f4',
  ridges: [
    { // green knolls close by
      z: -6.6, deep: 1.5, haze: 0.02, mist: 0.5, patch: 3.4, meets: '#a9d27f',
      path: [6.2, 5],
      crest: (x) => -0.62 + wave(x, 0.14, 0.62, 1.1) + wave(x, 0.09, 1.37, 0.3) + Math.min(0.9, Math.max(0, Math.abs(x) - 4.6) * 0.3),
      fields: ['#6fb847', '#80c64d', '#69ad4a', '#8ccd55'],
      leaf: { dark: '#2f6e3c', light: '#86c455' },
      trees: woods(5, { count: 12, most: 3, size: 0.3, from: 0.5, to: 0.95, reach: 15 }),
    },
    { // fields
      z: -8.8, deep: 1.6, haze: 0.14, mist: 0.9, patch: 2.1,
      path: [4.9, 6.8],
      crest: (x) => 0.55 + wave(x, 0.34, 0.47, 2.6) + wave(x, 0.16, 1.05, 0.9) + Math.min(1.1, Math.max(0, Math.abs(x) - 4) * 0.26),
      fields: ['#8dcb60', '#b9d868', '#77bd63', '#e7d675', '#a3d36a'],
      leaf: { dark: '#357253', light: '#7cbc6a' },
      trees: woods(8, { count: 15, most: 4, size: 0.22, from: 0.55, to: 1, reach: 16 }),
    },
    { // woods further off
      z: -11.2, deep: 1.8, haze: 0.36, mist: 1.4, patch: 2.8,
      crest: (x) => 1.55 + wave(x, 0.42, 0.55, 4.4) + wave(x, 0.2, 1.21, 2.2),
      fields: ['#6fb58a', '#86c48b', '#5ea887', '#9acd8d'],
      leaf: { dark: '#3d7a70', light: '#7cb79a' },
      trees: woods(13, { count: 16, most: 5, size: 0.24, from: 0.72, to: 1, reach: 17 }),
    },
    { // mountains
      z: -14.2, deep: 1.2, haze: 0.3, mist: 2.6, patch: 9,
      crest: (x) => 1.5 + peak(x, -13, 2.2, 2.6) + peak(x, -8.4, 2.6, 2.1) + peak(x, -4.7, 3.7, 1.7)
        + peak(x, -1, 1.4, 2) + peak(x, 2.3, 2, 1.8) + peak(x, 5, 4, 1.6) + peak(x, 8.8, 2.7, 2.2) + peak(x, 13, 3, 2.4),
      fields: ['#7ea6d8', '#86add9'],
    },
  ],
};
