/**
 * @file The land far off behind the vegetable garden: a warm summer afternoon
 * of fields. Low soft hills in the haze, two rows of wheat, ploughed earth and
 * greens with hedges and orchards, and a yellow-green bank close by. The fence
 * and the apple trees of the garden stand before it (patch.js).
 */

import { between, random } from './shapes.js';

const wave = (x, a, f, p) => a * Math.sin(x * f + p);
/** A round hill. */
const swell = (x, at, high, wide) => high * Math.exp(-(((x - at) / wide) ** 2));

/** Trees in a row, as a hedge or an orchard has them: `count` rows of `long` trees. */
function rows(seed, { count, long, size, from, to, reach, apart }) {
  const rnd = random(seed);
  return Array.from({ length: count }, (_, i) => {
    const x = -reach + ((i + between(rnd, 0.2, 0.8)) * 2 * reach) / count;
    const v = between(rnd, from, to);
    const rise = between(rnd, -0.03, 0.03);
    return Array.from({ length: long }, (__, k) => /** @type {[number, number, number]} */ (
      [x + (k - long / 2) * size * apart, v + rise * k + between(rnd, -0.015, 0.015), size * between(rnd, 0.85, 1.1)]));
  }).flat();
}

export const PATCH_LAND = {
  /** The warm haze of a summer day. */
  air: '#f6edc4',
  ridges: [
    { // the next field, close by
      z: -6.6, deep: 1.5, haze: 0.02, mist: 0.45, patch: 2.6, meets: '#bcc456',
      path: [-5.4, -6.4],
      crest: (x) => -0.62 + wave(x, 0.12, 0.55, 3.1) + wave(x, 0.08, 1.29, 1.4) + Math.min(0.8, Math.max(0, Math.abs(x) - 4.8) * 0.24),
      fields: ['#9cb33c', '#b6c247', '#8aa436', '#cbc553'],
      leaf: { dark: '#4d6b22', light: '#a8c43c' },
      trees: rows(21, { count: 9, long: 3, size: 0.24, from: 0.55, to: 0.95, reach: 15, apart: 1.9 }),
    },
    { // wheat and ploughed earth
      z: -8.8, deep: 1.6, haze: 0.13, mist: 0.8, patch: 1.5,
      path: [-4.6, -6.6],
      crest: (x) => 0.55 + wave(x, 0.3, 0.41, 0.8) + wave(x, 0.14, 0.97, 4.2) + Math.min(1, Math.max(0, Math.abs(x) - 4.2) * 0.24),
      fields: ['#ecd25c', '#c29654', '#f3de78', '#9fb744', '#e3bd48'],
      leaf: { dark: '#4f7034', light: '#9dbb52' },
      trees: rows(27, { count: 8, long: 6, size: 0.17, from: 0.5, to: 0.98, reach: 16, apart: 2.1 }),
    },
    { // fields further off
      z: -11.2, deep: 1.8, haze: 0.36, mist: 1.3, patch: 1.9,
      crest: (x) => 1.55 + wave(x, 0.36, 0.48, 2.3) + wave(x, 0.16, 1.13, 0.4),
      fields: ['#d9c65e', '#b3bb5c', '#e8d584', '#c9a868'],
      leaf: { dark: '#5f7f56', light: '#a3b878' },
      trees: rows(33, { count: 10, long: 5, size: 0.2, from: 0.7, to: 1, reach: 17, apart: 1.3 }),
    },
    { // soft hills in the haze
      z: -14.2, deep: 1.2, haze: 0.42, mist: 2.4, patch: 7,
      crest: (x) => 2.1 + swell(x, -12, 1.5, 4) + swell(x, -5.5, 2.2, 3.2) + swell(x, 1, 1, 2.6) + swell(x, 6.5, 2.4, 3.4) + swell(x, 13, 1.6, 3),
      fields: ['#a9b887', '#b5c093'],
    },
  ],
};
