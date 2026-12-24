/**
 * @file The land far off, painted for depth: rounded ridges one behind another,
 * each with its fields and trees, lit from the front left and paler the further
 * it is. All light and shade is in the colours of the corners, so it is one
 * unlit drawing that costs the graphics chip next to nothing for each pixel,
 * whatever the quality. It is glued near to far, so that what lies in front is
 * drawn first and nothing is worked out twice.
 */

import { BufferAttribute, BufferGeometry, Color, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import { random } from './shapes.js';

/** Where the light of a painted thing comes from: front, left and above. */
const SUN = new Vector3(-0.55, 0.7, 0.45).normalize();
const WHITE = new Color(1, 1, 1);

/** Columns and rows of a ridge per detail level (saver, balanced, high). */
const ACROSS = [44, 72, 100];
const UP = [3, 5, 6];
/** A ridge runs this far to each side. */
const WIDE = 24;

/** A soft step from 0 to 1. */
const step = (a, b, x) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * @typedef {object} Ridge
 * @property {number} z where its foot is
 * @property {number} deep how far its crest lies behind its foot
 * @property {(x: number) => number} crest the height of its top
 * @property {string[]} fields the greens of its fields
 * @property {number} haze how much of the air lies over it, 0 to 1
 * @property {number} mist how high up from its foot the valley's mist reaches
 * @property {number} [patch] the width of a field
 * @property {string} [meets] what its mist goes towards, when that is not the air
 * @property {[number, number]} [path] a path up its side, as (x at the foot, x at the crest)
 * @property {[number, number, number][]} [trees] as (x, share of the way up, size)
 * @property {{ dark: string, light: string }} [leaf] the colours of its trees
 */

/** A point of a ridge: `u` across, `v` from its foot (0) to its crest (1). */
function on(ridge, floor, x, v) {
  const top = ridge.crest(x);
  // The foot goes in and out, so that it meets the lawn in a waving line.
  const foot = ridge.z + Math.sin(x * 1.1 + ridge.z) * 0.45 + Math.sin(x * 0.47) * 0.3;
  return [x, floor + (top - floor) * Math.sin(v * Math.PI / 2), foot - ridge.deep * (1 - Math.cos(v * Math.PI / 2))];
}

/** Which way the skin of a ridge looks there. */
const across = new Vector3();
const along = new Vector3();
function normalAt(ridge, floor, x, v) {
  const a = on(ridge, floor, x - 0.3, v);
  const b = on(ridge, floor, x + 0.3, v);
  const c = on(ridge, floor, x, Math.max(0, v - 0.04));
  const d = on(ridge, floor, x, Math.min(1, v + 0.04));
  across.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  along.set(d[0] - c[0], d[1] - c[1], d[2] - c[2]);
  return across.cross(along).normalize();
}

/** A colour with the light on it and the air before it. */
function shade(colour, normal, haze, air, out) {
  const lit = step(-0.1, 0.95, normal.dot(SUN));
  out.copy(colour).multiplyScalar(0.72 + 0.42 * lit);
  if (lit > 0.6) out.lerp(WHITE, (lit - 0.6) * 0.16);
  return out.lerp(air, haze);
}

/** Triangles with a colour at every corner. */
function soup() {
  const position = [];
  const colour = [];
  return {
    add(point, c) {
      position.push(point[0], point[1], point[2]);
      colour.push(c.r, c.g, c.b);
    },
    build() {
      const geometry = new BufferGeometry();
      geometry.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
      geometry.setAttribute('color', new BufferAttribute(new Float32Array(colour), 3));
      return geometry;
    },
  };
}

/** The skin of one ridge, field by field. */
function skin(ridge, n, floor, air, detail) {
  const count = ACROSS[detail.level];
  const rows = UP[detail.level];
  const rnd = random(211 + n * 17);
  const fields = ridge.fields.map((c) => new Color(c));
  const patch = ridge.patch ?? 2.4;
  const shift = Array.from({ length: rows }, () => rnd() * patch);
  const picks = Array.from({ length: 64 }, () => Math.floor(rnd() * fields.length));
  const mix = new Color();
  const made = soup();
  // The fields lean, so that their edges do not stand in straight columns.
  const column = (i, j) => -WIDE + (2 * WIDE * i) / count + (j - rows / 2) * 0.35 * (n % 2 ? 1 : -1);
  /** How far up a row is at x: the edges of the fields wave a little. */
  const up = (j, x) => (j === 0 || j === rows ? j / rows : (j + Math.sin(x * 0.9 + j * 2.1 + n) * 0.22) / rows);
  for (let j = 0; j < rows; j += 1) {
    for (let i = 0; i < count; i += 1) {
      const middle = (column(i, j) + column(i + 1, j)) / 2;
      const field = picks[(Math.floor((middle + shift[j] + WIDE) / patch) + j * 11) % picks.length];
      const corners = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => {
        const x = column(a, b);
        const v = up(b, x);
        const point = on(ridge, floor, x, v);
        shade(fields[field], normalAt(ridge, floor, x, v), ridge.haze, air, mix);
        // Mist lies in the valley, and the crest catches the light: one ridge stands off the next.
        const low = 1 - step(floor, floor + ridge.mist, point[1]);
        mix.lerp(ridge.meets ? new Color(ridge.meets) : air, low * (ridge.meets ? 0.9 : 0.75));
        if (b === rows) mix.lerp(WHITE, 0.14);
        return { point, colour: mix.clone() };
      });
      for (const k of [0, 1, 2, 0, 2, 3]) made.add(corners[k].point, corners[k].colour);
    }
  }
  return made.build();
}

/** A round tree with its shadow on the ridge: light on the left, dark below on the right. */
function tree(made, [x, y, z], size, leaf, haze, air, detail) {
  const sides = [5, 6, 8][detail.level];
  const rings = [2, 3, 4][detail.level];
  const dark = new Color(leaf.dark);
  const light = new Color(leaf.light);
  const trunk = new Color('#7a5638').lerp(air, haze);
  const mix = new Color();
  const spot = new Vector3();
  const at = (ring, side) => {
    const tip = (ring / rings) * Math.PI;
    const turn = (side / sides) * Math.PI * 2;
    spot.set(Math.sin(tip) * Math.cos(turn), Math.cos(tip), Math.sin(tip) * Math.sin(turn));
    const lit = step(-0.35, 0.85, spot.dot(SUN));
    mix.copy(dark).lerp(light, lit);
    if (lit > 0.85) mix.lerp(WHITE, (lit - 0.85) * 0.9);
    return { point: [x + spot.x * size * 0.82, y + size * 1.22 + spot.y * size * 0.95, z + spot.z * size * 0.6], colour: mix.lerp(air, haze).clone() };
  };
  for (let r = 0; r < rings; r += 1) {
    for (let s = 0; s < sides; s += 1) {
      const quad = [at(r, s), at(r, s + 1), at(r + 1, s + 1), at(r + 1, s)];
      // At the two tips two corners are one.
      const faces = r === 0 ? [0, 2, 3] : r === rings - 1 ? [0, 1, 3] : [0, 1, 2, 0, 2, 3];
      for (const k of faces) made.add(quad[k].point, quad[k].colour);
    }
  }
  const w = size * 0.11;
  const stem = [[x - w, y - size * 0.1, z], [x + w, y - size * 0.1, z], [x + w, y + size * 0.6, z], [x - w, y + size * 0.6, z]];
  for (const k of [0, 1, 2, 0, 2, 3]) made.add(stem[k], trunk);
}

/** The shadow of a tree: a flat oval that lies on the slope, a little to the right. */
function shadow(made, ridge, floor, x, v, size, air, colour) {
  const sides = 6;
  const dim = new Color(colour).multiplyScalar(0.62).lerp(air, ridge.haze);
  const lift = (px, pv) => {
    const [a, b, c] = on(ridge, floor, px, Math.max(0, Math.min(1, pv)));
    return [a, b + 0.015, c + 0.03];
  };
  // How far a step of size is in shares of the way up.
  const rise = (size * 0.3) / Math.max(0.4, ridge.crest(x) - floor);
  const centre = lift(x + size * 0.45, v);
  for (let s = 0; s < sides; s += 1) {
    const [a, b] = [(s / sides) * Math.PI * 2, ((s + 1) / sides) * Math.PI * 2];
    made.add(centre, dim);
    made.add(lift(x + size * (0.45 + Math.cos(a) * 1.05), v + Math.sin(a) * rise), dim);
    made.add(lift(x + size * (0.45 + Math.cos(b) * 1.05), v + Math.sin(b) * rise), dim);
  }
}

/** A pale path that winds up a ridge and gets narrow with the distance. */
function path(ridge, floor, [from, to], air) {
  const made = soup();
  const sand = new Color('#efdcab').lerp(air, ridge.haze);
  const steps = 14;
  const edges = Array.from({ length: steps + 1 }, (_, i) => {
    const v = 0.02 + (i / steps) * 0.96;
    const x = from + (to - from) * v + Math.sin(v * 7.5) * 0.45 * (1 - v * 0.6);
    const half = 0.3 - v * 0.23;
    return [x - half, x + half].map((px) => {
      const [a, b, c] = on(ridge, floor, px, v);
      return [a, b + 0.012, c + 0.035];
    });
  });
  for (let i = 0; i < steps; i += 1) {
    const [[a, b], [c, d]] = [edges[i], edges[i + 1]];
    for (const point of [a, b, d, a, d, c]) made.add(point, sand);
  }
  return made.build();
}

/**
 * Ridge `n` with what stands on it, as shapes: trees first, since they lie in
 * front. Each ridge is made on its own, so that no step takes long on a slow
 * device; glued in their order, nearest first, they are the land.
 * @param {Ridge} ridge @param {number} n
 * @param {{ floor: number, air: string, detail: import('../engine/geo.js').Detail }} how
 */
export function ridgeParts(ridge, n, { floor, air, detail }) {
  const haze = new Color(air);
  const parts = ridge.path ? [path(ridge, floor, ridge.path, haze)] : [];
  if (ridge.trees?.length) {
    const made = soup();
    // The nearest trees first here too.
    const list = [...ridge.trees].sort((a, b) => a[1] - b[1]);
    // Battery saver draws every second tree.
    for (const [x, v, size] of list.filter((_, i) => detail.level || i % 2 === 0)) {
      const point = on(ridge, floor, x, v);
      tree(made, /** @type {[number, number, number]} */ (point), size, ridge.leaf, ridge.haze, haze, detail);
      if (detail.level) shadow(made, ridge, floor, x, v, size, haze, ridge.fields[0]);
    }
    parts.push(made.build());
  }
  parts.push(skin(ridge, n, floor, haze, detail));
  return parts;
}

/**
 * The mesh of the painted land. The light of the hour comes over it from
 * `scene.userData.hourTint`, which the kit sets with the lights.
 */
export function paintedMesh(geometry) {
  const material = new MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  const mesh = new Mesh(geometry, material);
  mesh.name = 'far';
  mesh.onBeforeRender = (_renderer, scene) => {
    if (scene.userData.hourTint) material.color.copy(scene.userData.hourTint);
  };
  return mesh;
}
