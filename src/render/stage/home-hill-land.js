/**
 * @file The ground of Pip's hill: a meadow, terraces with banks of earth
 * between them, a round crown, the brook at its foot and what grows there. It is
 * made to fit the terraces of home-hill-layout.js and is one drawing for the
 * ground and one for what stands on it. Nothing of it stands in front of
 * anybody: what grows in front of the brook is low, the rest is beside the
 * terraces, on the crown or far behind.
 */

import { BufferAttribute, BufferGeometry, Color, Group, Mesh } from 'three';
import { blob, merge, soft, tube } from '../engine/geo.js';
import { plainMaterial } from '../engine/materials.js';
import { BROOK, CROWN, NEAR, RUN, SHOULDER } from './home-hill-layout.js';

/** How far the meadow reaches to each side, and to the front. */
const WIDE = 26;
const FRONT = 9;
const GRASS = 0x82c255;
const LAWN = [0x8ac95a, 0x7ebd51];
const BANK = 0xc59868;
const BANK_LOW = 0xa87e52;
const LIP = 0x6aa843;
const WATER = 0x5fb2de;
const FOAM = 0xbfe4f2;

const smooth = (k) => {
  const x = Math.max(0, Math.min(1, k));
  return x * x * (3 - 2 * x);
};
/** The same numbers every time, so that a hill looks the same at every visit. */
const dice = (seed) => {
  let at = seed;
  return () => {
    at = (at * 16807) % 2147483647;
    return at / 2147483647;
  };
};

/** How high the ground is `x` from the middle on terrace `k`: never lower than the one in front. */
function heights(terraces) {
  return (k, x) => {
    let high = 0;
    for (let j = 0; j <= k; j += 1) {
      const { y, half } = terraces[j];
      high = Math.max(high, y * (1 - smooth((Math.abs(x) - half) / SHOULDER)));
    }
    return high;
  };
}

/** The lines across the ground, from the front to the far back: where, how high, and what follows. */
function lines(terraces, horizon) {
  const h = heights(terraces);
  const flat = () => 0;
  const found = [{ z: FRONT, high: flat, colour: GRASS }, { z: 0, high: flat, colour: null }];
  terraces.forEach(({ front, back }, k) => {
    const high = (x) => h(k, x);
    if (k > 0) {
      const below = (x) => h(k - 1, x);
      // The bank: from the back of the terrace below up to the front of this one.
      const middle = (x) => below(x) + (high(x) - below(x)) * 0.5;
      const lip = (x) => below(x) + (high(x) - below(x)) * 0.86;
      found.at(-1).colour = BANK_LOW;
      found.push({ z: terraces[k - 1].back - RUN * 0.5, high: middle, colour: BANK });
      found.push({ z: terraces[k - 1].back - RUN * 0.86, high: lip, colour: LIP });
      found.push({ z: front, high, colour: null });
    }
    found.at(-1).colour = LAWN[k % 2];
    found.push({ z: back, high, colour: null });
  });
  const last = terraces.length - 1;
  const top = terraces.at(-1);
  const crown = (x) => h(last, x) + CROWN.high * (1 - smooth(Math.abs(x) / (top.half + 0.4)));
  // Up over the crown and down behind it, to the meadow that goes on to the sky.
  found.at(-1).colour = LAWN[0];
  found.push({ z: top.back - CROWN.back * 0.45, high: (x) => (h(last, x) + crown(x)) / 2 + (crown(x) - h(last, x)) * 0.28, colour: LAWN[1] });
  found.push({ z: top.back - CROWN.back, high: crown, colour: LIP });
  found.push({ z: top.back - CROWN.back * 2, high: flat, colour: GRASS });
  found.push({ z: Math.min(horizon, top.back - CROWN.back * 2 - 0.5), high: flat, colour: null });
  return found;
}

function paintFlat(geometry, hex) {
  const { r, g, b } = new Color(hex);
  const count = geometry.attributes.position.count;
  const colours = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) colours.set([r, g, b], i * 3);
  geometry.setAttribute('color', new BufferAttribute(colours, 3));
  geometry.setAttribute('tint', new BufferAttribute(new Float32Array(count), 1));
  return geometry;
}

/** A strip between two lines across, at these `x`. */
function strip(xs, near, far, colour) {
  const positions = [];
  const index = [];
  for (const x of xs) positions.push(x, near.high(x), near.z(x), x, far.high(x), far.z(x));
  for (let i = 0; i + 1 < xs.length; i += 1) {
    const a = i * 2;
    index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return paintFlat(geometry, colour);
}

/** Where the ground is sampled across: finely where it slopes. */
function across(half, step) {
  const reach = half + SHOULDER + 0.3;
  const n = Math.ceil((reach * 2) / step);
  return [-WIDE, ...Array.from({ length: n + 1 }, (_, i) => -reach + (i / n) * reach * 2), WIDE];
}

function ground(terraces, horizon, detail) {
  const xs = across(terraces[0].half, [0.6, 0.4, 0.3][detail.level]);
  const all = lines(terraces, horizon).map(({ z, high, colour }) => ({ z: () => z, high, colour }));
  const parts = all.slice(0, -1).map((line, i) => strip(xs, line, all[i + 1], line.colour));
  // The brook: a band of water with a pale edge at each side.
  const bend = (x) => Math.sin(x * 1.1) * 0.07;
  const water = (from, to, colour, high) => strip(
    across(12, 0.35), { z: (x) => to + bend(x), high: () => high }, { z: (x) => from + bend(x), high: () => high }, colour,
  );
  parts.push(water(BROOK.from, BROOK.to, WATER, 0.014));
  if (detail.level) parts.push(water(BROOK.from - 0.05, BROOK.from + 0.02, FOAM, 0.018), water(BROOK.to - 0.02, BROOK.to + 0.05, FOAM, 0.018));
  return merge(parts);
}

const flower = (x, y, z, colour, detail) => [
  tube({ path: [[x, y, z], [x, y + 0.11, z]], steps: 2, sides: 3, radius: () => 0.008, color: (t, a, out) => out.set('#5f9446') }),
  blob({ c: [x, y + 0.13, z], r: [0.05, 0.03, 0.05], seg: detail.tiny }, soft(colour)),
  blob({ c: [x, y + 0.155, z + 0.01], r: [0.02, 0.018, 0.02], seg: detail.tiny }, soft('#f4b72f')),
];
const tuft = (x, y, z, size, detail) => [-1, 0, 1].map((i) => blob({
  c: [x + i * 0.3 * size, y + size * (i ? 0.7 : 0.95), z], r: [size * 0.16, size * (i ? 0.75 : 1), size * 0.14],
  seg: detail.tiny, rot: [0, 0, -i * 0.42],
}, soft('#63a043')));
const stone = (x, y, z, size, detail) => blob({ c: [x, y + size * 0.4, z], r: [size, size * 0.62, size * 0.8], seg: detail.small }, soft('#b7b9b6'));
const bush = (x, y, z, size, detail) => [[0, 0.6, 0], [-0.7, 0.4, 0.2], [0.7, 0.42, -0.1]].map(([dx, dy, dz]) => blob({
  c: [x + dx * size, y + dy * size, z + dz * size], r: [size * 0.75, size * 0.7, size * 0.7], seg: detail.mid,
}, soft('#57963f')));

const PETALS = ['#ffffff', '#f4a6d0', '#ffd75e', '#9db8ff'];

function decor(terraces, horizon, halfView, detail) {
  const rand = dice(1234);
  const h = heights(terraces);
  const parts = [];
  const many = [0.4, 0.7, 1][detail.level];
  // Low along the brook, in front of everybody.
  const reach = Math.max(halfView, terraces[0].half + 1);
  for (let i = 0; i < Math.round(reach * 5 * many); i += 1) {
    const x = (rand() * 2 - 1) * reach;
    const z = BROOK.to + 0.18 + rand() * (NEAR - BROOK.to - 0.1) + Math.sin(x * 1.1) * 0.07;
    const what = rand();
    if (what < 0.45) parts.push(...flower(x, 0, z, PETALS[i % PETALS.length], detail));
    else if (what < 0.75) parts.push(...tuft(x, 0, z, 0.07, detail));
    else parts.push(stone(x, 0, z, 0.06 + rand() * 0.05, detail));
  }
  // On the shoulders of the hill, past what stands on each terrace.
  terraces.forEach(({ front, back, half }, k) => {
    for (const side of [-1, 1]) {
      const x = side * (half + 0.45 + rand() * 0.5);
      const z = front - (front - back) * (0.3 + rand() * 0.5);
      parts.push(...(k % 2 === (side > 0 ? 0 : 1) && detail.level ? bush(x, h(k, x) - 0.05, z, 0.22 + rand() * 0.1, detail)
        : [...tuft(x, h(k, x), z, 0.11, detail), ...flower(x + 0.2 * side, h(k, x + 0.2 * side), z, PETALS[k % PETALS.length], detail)]));
    }
  });
  // The crown: a few flowers on the round top.
  const top = terraces.at(-1);
  const crownZ = top.back - CROWN.back;
  for (let i = 0; i < Math.round(9 * many); i += 1) {
    const x = (rand() * 2 - 1) * (top.half + 0.2);
    const y = h(terraces.length - 1, x) + CROWN.high * (1 - smooth(Math.abs(x) / (top.half + 0.4)));
    parts.push(...(i % 3 ? flower(x, y - 0.02, crownZ + 0.03, PETALS[i % PETALS.length], detail) : tuft(x, y - 0.02, crownZ + 0.03, 0.09, detail)));
  }
  // Far hills where the meadow meets the sky.
  const far = horizon - 0.5;
  for (const [at, wide, high, colour] of [[-0.75, 0.55, 0.16, '#8fc489'], [0.1, 0.75, 0.11, '#a3cf9b'], [0.85, 0.5, 0.19, '#86bd83']]) {
    parts.push(blob({ c: [at * halfView, 0, far], r: [wide * halfView, high * halfView, 0.6], seg: detail.big }, soft(colour)));
  }
  return merge(parts);
}

/**
 * @param {Object} deps
 * @param {import('./home-hill-layout.js').Terrace[]} deps.terraces from the foot up
 * @param {number} deps.horizon the z where the meadow ends
 * @param {number} deps.halfView half the width of the picture
 * @param {any} deps.detail of engine/geo.js
 */
export function createLand({ terraces, horizon, halfView, detail }) {
  const group = new Group();
  const earth = new Mesh(ground(terraces, horizon, detail), plainMaterial);
  earth.name = 'hill ground';
  const growth = new Mesh(decor(terraces, horizon, halfView, detail), plainMaterial);
  growth.name = 'hill growth';
  group.add(earth, growth);
  return {
    group,
    dispose() {
      group.removeFromParent();
      earth.geometry.dispose();
      growth.geometry.dispose();
    },
  };
}
