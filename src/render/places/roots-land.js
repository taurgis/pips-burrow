/**
 * @file The land far off among the tree roots: a wood of tall trunks, one row
 * behind another, each paler in the mist than the one before, with ferns at
 * their feet and low mossy banks between. Its shape is upright, where the
 * fields of the other places lie flat.
 */

import { between, random } from './shapes.js';

const wave = (x, a, f, p) => a * Math.sin(x * f + p);

/** Trunks across the wood: one in every stretch, of its own width and lean. */
function wood(seed, { count, reach, wide, clear = 0 }) {
  const rnd = random(seed);
  return Array.from({ length: count }, (_, i) => {
    const x = -reach + ((i + between(rnd, 0.15, 0.85)) * 2 * reach) / count;
    return /** @type {[number, number, number]} */ ([x, between(rnd, ...wide), between(rnd, -1, 1)]);
  }).filter(([x]) => Math.abs(x) > clear);
}

/** Ferns along the foot of a row. */
function ferns(seed, { count, reach, size }) {
  const rnd = random(seed);
  return Array.from({ length: count }, (_, i) => {
    const x = -reach + ((i + between(rnd, 0.1, 0.9)) * 2 * reach) / count;
    return /** @type {[number, number, number]} */ ([x, between(rnd, 0, 0.5), size * between(rnd, 0.7, 1.2)]);
  });
}

export const ROOTS_LAND = {
  /** The green-gold light that falls between the leaves. */
  air: '#c4d794',
  ridges: [
    { // the wood floor close by, with two great trunks to each side
      z: -6.8, deep: 1.4, haze: 0.04, mist: 0.6, patch: 1.7,
      crest: (x) => -0.8 + wave(x, 0.14, 0.7, 1.2) + wave(x, 0.08, 1.6, 4) + Math.min(0.7, Math.max(0, Math.abs(x) - 4.6) * 0.22),
      fields: ['#4f7a30', '#66863a', '#3f6a30', '#7a6a3a'],
      trunks: [[-11.2, 0.6, -0.5], [-6.1, 0.5, -1], [6.4, 0.62, 0.8], [10.6, 0.45, 0.3]],
      bark: { dark: '#35231a', light: '#a2825c' },
      leaf: { dark: '#2c5a26', light: '#8cbb46' },
      ferns: ferns(41, { count: 16, reach: 12, size: 0.55 }),
    },
    {
      z: -9, deep: 1.5, haze: 0.22, mist: 1.6, patch: 2.2,
      crest: (x) => -0.1 + wave(x, 0.22, 0.52, 3) + wave(x, 0.1, 1.2, 0.7) + Math.min(0.8, Math.max(0, Math.abs(x) - 4) * 0.2),
      fields: ['#4b7338', '#5d8040', '#3f6638'],
      trunks: wood(47, { count: 9, reach: 15, wide: [0.22, 0.42] }),
      bark: { dark: '#3a3024', light: '#8f7c58' },
      leaf: { dark: '#35602c', light: '#8fb852' },
      ferns: ferns(43, { count: 12, reach: 13, size: 0.42 }),
    },
    {
      z: -11.4, deep: 1.6, haze: 0.48, mist: 2.6, patch: 2.6,
      crest: (x) => 0.7 + wave(x, 0.3, 0.45, 0.4) + wave(x, 0.14, 1.05, 2.6),
      fields: ['#5c8448', '#6b9052'],
      trunks: wood(53, { count: 15, reach: 17, wide: [0.13, 0.27] }),
      bark: { dark: '#3d3c2a', light: '#7d7a52' },
    },
    { // the last of the wood, hardly more than shapes in the light
      z: -14, deep: 1.2, haze: 0.72, mist: 3.6, patch: 6,
      crest: (x) => 1.3 + wave(x, 0.55, 0.36, 1.9) + wave(x, 0.25, 0.83, 5),
      fields: ['#55804a', '#628a50'],
      trunks: wood(59, { count: 24, reach: 19, wide: [0.07, 0.17] }),
      bark: { dark: '#41503a', light: '#6d7c4c' },
    },
  ],
};
