/**
 * @file The land far off, painted for depth: rounded ridges one behind another,
 * each with its fields and trees, lit from the front left and paler the further
 * it is. All light and shade is in the colours of the corners, so it is one
 * unlit drawing that costs the graphics chip next to nothing for each pixel,
 * whatever the quality. It is glued near to far, so that what lies in front is
 * drawn first and nothing is worked out twice.
 */

import { BufferAttribute, BufferGeometry, Color, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import { withMist } from '../engine/materials.js';
import { random } from './shapes.js';
import { on, step, SUN, WHITE, WIDE } from './vista-ground.js';
import { bole, crown, fern, garland, glints, lamp, pine, reed, shadow, tent, tree } from './vista-things.js';

/** Columns and rows of a ridge per detail level (saver, balanced, high). */
const ACROSS = [44, 72, 100];
const UP = [3, 5, 6];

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
 * @property {{ dark: string, light: string }} [leaf] the colours of its trees and ferns
 * @property {[number, number, number][]} [trunks] tall trunks that leave the picture, as (x, half width, lean)
 * @property {{ dark: string, light: string }} [bark] the colours of its trunks
 * @property {[number, number, number][]} [ferns] as (x, share of the way up, size)
 * @property {[number, number, number][]} [reeds] as (x, share of the way up, size)
 * @property {[number, number]} [crown] the width and height of its trees, for slim or pointed ones
 * @property {boolean} [water] still water: its colours lie in level bands, with glints on it
 * @property {[number, number, number][]} [crowns] flat round crowns close together, a wood seen from far, as (x, share, size)
 * @property {[number, number, number][]} [pines] pointed trees, as (x, share of the way up, size)
 * @property {{ dark: string, light: string }[]} [palette] the colours of crowns and pines, one after another
 * @property {[number, number, number][]} [lights] lit windows and lanterns, as (x, share of the way up, size)
 * @property {[number, number, number][]} [tents] striped tents, as (x, share of the way up, size)
 * @property {[number, number, number][]} [garlands] strings of flags, as (x from, x to, share of the way up)
 */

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
        // Water lies flat: it takes the sky in bands, not the light on a slope.
        if (ridge.water) mix.copy(fields[b % fields.length]).lerp(air, ridge.haze);
        else shade(fields[field], normalAt(ridge, floor, x, v), ridge.haze, air, mix);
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

/** What stands on a ridge besides its round trees: trunks and ferns. */
function stand(made, ridge, floor, air, detail) {
  for (const [x, wide, lean] of ridge.trunks ?? []) {
    bole(made, /** @type {[number, number, number]} */ (on(ridge, floor, x, 0)), [wide, lean], ridge, air, detail);
  }
  /** Battery saver draws every second one. @returns {[[number, number, number], number][]} */
  const some = (list = []) => list.filter((_, i) => detail.level || i % 2 === 0)
    .map(([x, v, size]) => [/** @type {[number, number, number]} */ (on(ridge, floor, x, v)), size]);
  for (const [at, size] of some(ridge.ferns)) fern(made, at, size, ridge.leaf, ridge.haze, air, detail);
  for (const [at, size] of some(ridge.reeds)) reed(made, at, size, ridge.haze, air, detail);
  const palette = (ridge.palette ?? []).map(({ dark, light }) => [new Color(dark), new Color(light)]);
  // The nearest first. A wood keeps all its crowns on Battery saver: they are its ground.
  const grow = (list, shape) => {
    [...list ?? []].sort((a, b) => a[1] - b[1]).forEach(([x, v, size], i) => shape(made,
      /** @type {[number, number, number]} */ (on(ridge, floor, x, v)), size, palette[(i * 7) % palette.length], ridge.haze, air));
  };
  grow(ridge.pines, pine);
  grow(ridge.crowns, crown);
  for (const [at, size] of some(ridge.lights)) lamp(made, at, size, new Color(ridge.fields[0]), ridge.haze, air);
  (ridge.tents ?? []).forEach(([x, v, size], i) => tent(made,
    /** @type {[number, number, number]} */ (on(ridge, floor, x, v)), size, i, ridge.haze, air));
  for (const [from, to, v] of ridge.garlands ?? []) garland(made, on(ridge, floor, from, v), on(ridge, floor, to, v), ridge.haze, air);
  if (ridge.water) glints(made, ridge, floor, air, detail);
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
  // What stands up lies in front of the skin, so it is drawn first.
  const standing = ['trunks', 'ferns', 'reeds', 'crowns', 'pines', 'lights', 'tents', 'garlands', 'water'];
  if (standing.some((key) => ridge[key])) {
    const made = soup();
    stand(made, ridge, floor, haze, detail);
    parts.unshift(made.build());
  }
  if (ridge.trees?.length) {
    const made = soup();
    // The nearest trees first here too.
    const list = [...ridge.trees].sort((a, b) => a[1] - b[1]);
    // Battery saver draws every second tree.
    for (const [x, v, size] of list.filter((_, i) => detail.level || i % 2 === 0)) {
      const point = on(ridge, floor, x, v);
      tree(made, /** @type {[number, number, number]} */ (point), size, ridge.crown ?? [0.82, 0.95], ridge.leaf, ridge.haze, haze, detail);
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
  const material = withMist(new MeshBasicMaterial({ vertexColors: true, toneMapped: false }));
  const mesh = new Mesh(geometry, material);
  mesh.name = 'far';
  mesh.onBeforeRender = (_renderer, scene) => {
    if (scene.userData.hourTint) material.color.copy(scene.userData.hourTint);
  };
  return mesh;
}
