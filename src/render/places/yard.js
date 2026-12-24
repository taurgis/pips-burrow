/**
 * @file The grass of a place with `relief`, painted into the colours of the
 * corners: clumps in the lawn, the shadow of the hill and of what lies on it,
 * and tufts and small flowers close to the camera.
 */

import { BufferAttribute, BufferGeometry, Color } from 'three';
import { SPRING } from '../../shared/layout.js';
import { between, blade, random, ribbon } from './shapes.js';

/** Soft numbers over the ground, the same at the same spot: one value for each corner of a grid. */
function noise(x, z) {
  const at = (i, j) => {
    const n = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
    return n - Math.floor(n);
  };
  const [i, j] = [Math.floor(x), Math.floor(z)];
  const [u, v] = [x - i, z - j].map((t) => t * t * (3 - 2 * t));
  const top = at(i, j) + (at(i + 1, j) - at(i, j)) * u;
  const low = at(i, j + 1) + (at(i + 1, j + 1) - at(i, j + 1)) * u;
  return top + (low - top) * v;
}

/** The three colours of a lawn, read from their names once. */
const tones = new Map();
function toned(lawn) {
  let made = tones.get(lawn);
  if (!made) tones.set(lawn, made = { far: new Color(lawn.far), near: new Color(lawn.near), walk: new Color(lawn.walk) });
  return made;
}

/**
 * The colour of the grass at a spot: lighter far off, the worn strip where
 * everybody walks, clumps of darker and lighter grass, and darker close to the camera.
 */
export function lawnColour(lawn, x, z, out = new Color()) {
  const { far, near, walk } = toned(lawn);
  out.copy(near).lerp(far, Math.max(0, Math.min(1, -z / 7)));
  const strip = Math.max(0, 1 - Math.abs(z - 1.25) / 0.8) * Math.max(0, Math.min(1, (6 - Math.abs(x)) / 2));
  out.lerp(walk, strip * 0.85);
  const clump = noise(x * 0.75 + 3, z * 0.9) - 0.5 + (noise(x * 0.31, z * 0.42 + 9) - 0.5) * 0.8;
  out.multiplyScalar(1 + clump * 0.34 * (1 - strip * 0.8));
  return out.multiplyScalar(1 - Math.max(0, Math.min(1, (z - 3.5) / 7)) * 0.12);
}

/** The shadow of the hill on the grass, thrown away from the sun. */
export function footShadow(layout, shape, lawn, detail) {
  const { lawn: ground } = layout;
  const rows = shape.sides[shape.sides.length - 1];
  const middle = (rows.left + rows.right) / 2 + 0.55;
  const wide = (rows.right - rows.left) / 2 + 1.45;
  const sides = [10, 20, 28][detail.level];
  const ring = (share, strength) => {
    const points = Array.from({ length: sides + 1 }, (_, i) => {
      const turn = (i / sides) * Math.PI * 2;
      // It stays short of the strip where everybody walks.
      return [middle + Math.cos(turn) * wide * share, ground + 0.006, -0.3 + Math.sin(turn) * 1.3 * share];
    });
    return { points, colours: points.map(([x, , z]) => lawnColour(lawn, x, z).multiplyScalar(1 - strength)) };
  };
  return ribbon([ring(1, 0), ring(0.72, 0.36), ring(0.05, 0.42)], [0, 1, 0]);
}

/**
 * A dark spot on the grass under what stands or lies on it: the two mushrooms
 * and the stones, so that they do not float.
 * @param {[number, number, number][]} stones x, z and radius of each
 */
export function contactShadows(layout, stones, lawn, detail) {
  const sides = [5, 7, 10][detail.level];
  const under = [...layout.springs.map(([x, , z]) => [x, z, SPRING.halfX]), ...stones];
  return under.map(([x, z, r]) => {
    // Its rim has the colour of the grass there; its middle lies behind what stands on it.
    const ring = (share, strength) => {
      const points = Array.from({ length: sides + 1 }, (_, i) => {
        const turn = (i / sides) * Math.PI * 2;
        return [x + r * 0.15 + Math.cos(turn) * r * 1.7 * share, layout.lawn + 0.008, z + Math.sin(turn) * r * 1.25 * share];
      });
      return { points, colours: points.map(([px, , pz]) => lawnColour(lawn, px, pz).multiplyScalar(1 - strength)) };
    };
    // A fan: the middle once for every side, which leaves out the corners that would have no size.
    const fan = ribbon([ring(1, 0), ring(0.02, 0.5)], [0, 1, 0]);
    fan.setIndex([...fan.index.array].filter((_, i) => i % 6 < 3));
    return fan;
  });
}

/**
 * A small flower as a flat shape, leaning back a little: five petals of three
 * triangles each round a heart. So small, a ball for each petal is not seen.
 */
function daisy([x, y, z], petal, heart) {
  const position = [];
  const colour = [];
  const index = [];
  const corner = (turn, far, lift, spec) => {
    const c = new Color(spec);
    position.push(x + Math.cos(turn) * far, y + Math.sin(turn) * far * 0.62, z - Math.sin(turn) * far * 0.4 + lift);
    colour.push(c.r, c.g, c.b);
    return position.length / 3 - 1;
  };
  for (let n = 0; n < 5; n += 1) {
    const turn = (n / 5) * Math.PI * 2 + 0.3;
    const at = [corner(turn, 0.01, 0, petal.dark), corner(turn - 0.52, 0.08, 0, petal.light),
      corner(turn - 0.2, 0.115, 0, petal.light), corner(turn + 0.2, 0.115, 0, petal.light), corner(turn + 0.52, 0.08, 0, petal.light)];
    index.push(at[0], at[1], at[2], at[0], at[2], at[3], at[0], at[3], at[4]);
  }
  const middle = Array.from({ length: 6 }, (_, n) => corner((n / 6) * Math.PI * 2, 0.05, 0.01, heart.light));
  for (let n = 1; n < 5; n += 1) index.push(middle[0], middle[n], middle[n + 1]);
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(position.map((_, i) => (i % 3 === 2 ? 1 : 0))), 3));
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(colour), 3));
  geometry.setAttribute('tint', new BufferAttribute(new Float32Array(position.length / 3), 1));
  geometry.setIndex(index);
  return geometry;
}

/** A leaf of a water lily: flat on the water, round with a notch. */
function lilyPad([x, y, z], r, turn, dark, light) {
  const sides = 9;
  const position = [x, y, z];
  const colour = [light.r, light.g, light.b];
  for (let n = 0; n <= sides; n += 1) {
    // One wedge is left open.
    const at = turn + (n / sides) * Math.PI * 1.75;
    position.push(x + Math.cos(at) * r, y, z - Math.sin(at) * r * 0.75);
    colour.push(dark.r, dark.g, dark.b);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(position.map((_, i) => (i % 3 === 1 ? 1 : 0))), 3));
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(colour), 3));
  geometry.setAttribute('tint', new BufferAttribute(new Float32Array(position.length / 3), 1));
  geometry.setIndex(Array.from({ length: sides }, (_, n) => [0, n + 1, n + 2]).flat());
  return geometry;
}

/**
 * Where something may stand: on the grass where it is, or, when that is under
 * water, on the bank in front of it. In the water in front of the hill it
 * floats: `afloat`.
 */
function ashore(water, x, z) {
  const band = water?.(x).find(([back, front]) => z > back - 0.25 && z < front + 0.25);
  if (!band) return { z, afloat: false };
  if (z > 0 && z < band[1] - 0.25) return { z, afloat: true };
  return { z: band[1] + 0.3, afloat: false };
}

/**
 * Tufts and small flowers close to the camera, where a tall screen shows much
 * grass: the larger on the picture, the nearer. Low, and far in front of the
 * strip where anybody comes (anchors.js). Each place has its own spots (`seed`,
 * `shift`), and where it has water (`water`: the [back, front] of each band at
 * x) water lilies float there.
 */
export function frontYard({ floor, blade: greens, petals, heart, seed = 977, shift = 0, water }, detail) {
  const rnd = random(seed);
  const parts = [];
  const count = [18, 46, 64][detail.level];
  const [pad, shine] = [new Color(greens.dark), new Color(greens.light)];
  const lily = (x, z, n) => {
    const at = /** @type {[number, number, number]} */ ([x, floor + 0.018, z]);
    parts.push(lilyPad(at, 0.24 + (n % 3) * 0.05, n * 2.3, pad, shine));
    if (n % 3 === 0) parts.push(daisy([x + 0.03, floor + 0.07, z + 0.02], petals[0], heart));
  };
  for (let i = 0; i < count; i += 1) {
    const x = -7 + ((i * 5.6 + shift) % 14) + between(rnd, -0.5, 0.5);
    // The last third lies behind the hill: it gets small with the distance by itself.
    const drawn = i < count * 0.66 ? between(rnd, 5.4, 10) : between(rnd, -5.8, -1.8);
    const { z, afloat } = ashore(water, x, drawn);
    if (afloat) {
      lily(x, z, i);
    } else if (i % 3) {
      const blades = detail.level ? 7 : 4;
      for (let n = 0; n < blades; n += 1) {
        const share = n / (blades - 1) - 0.5 + between(rnd, -0.09, 0.09);
        parts.push(blade([x + share * 0.3, floor, z + between(rnd, -0.08, 0.08)], between(rnd, 0.16, 0.42) * (1 - Math.abs(share) * 0.7),
          share * 0.3 + between(rnd, -0.08, 0.08), greens, detail));
      }
    } else {
      const petal = petals[i % petals.length];
      for (let k = 0; k < (detail.level ? 3 : 1); k += 1) {
        const [px, jitter, high] = [x + (k - 1) * 0.3 + between(rnd, -0.22, 0.22), between(rnd, -0.6, 0.6), between(rnd, 0.09, 0.2)];
        // Behind the hill, never so near that it comes to the cut.
        const spread = z < 0 ? Math.min(-1.75, z + jitter) : z + jitter;
        const own = ashore(water, px, spread);
        if (own.afloat) lily(px, own.z, i + k);
        else parts.push(blade([px, floor, own.z], high, 0.01, greens, detail), daisy([px, floor + high, own.z + 0.02], petal, heart));
      }
    }
  }
  return parts;
}
