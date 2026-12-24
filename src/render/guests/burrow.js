/**
 * @file The homes of the guests: a bank or a mound of earth with a hole that
 * really goes in, so that somebody can walk into it and be seen there. The same
 * numbers build it and tell the tests what is solid, so that nobody can be drawn
 * inside its earth.
 */

import { BufferAttribute, BufferGeometry } from 'three';
import { blob, paint, soft, tube } from '../engine/geo.js';

/**
 * @typedef {Object} Earth
 * @property {number[][]} outline the front face as `[x, y]`, from one foot on the
 *   ground over the top to the other; the ground closes it
 * @property {{ x: number, y: number, wide: number, high: number }} hole its middle;
 *   at `y` 0 an arch on the ground, else round. `wide` and `high` are halves.
 * @property {number} front z of the face @property {number} deep how far back it goes
 * @property {number} tunnel how far in the hole goes
 * @property {number} [taper] how much of the outline is left at the back
 * @property {{ x: number, z: number }} [at] where it all stands
 */

/** The mouth of the hole and the outline, sample for sample along the same rays. */
export function rings(earth, count) {
  const { hole, outline } = earth;
  const arch = hole.y <= 0;
  const inner = [];
  const outer = [];
  const all = [...outline, outline[0]];
  const turn = arch ? Math.PI : Math.PI * 2;
  const n = arch ? count : count * 2;
  for (let i = 0; i <= (arch ? n : n - 1); i += 1) {
    const a = (i / n) * turn;
    const dir = [Math.cos(a), Math.sin(a)];
    inner.push([hole.x + dir[0] * hole.wide, hole.y + dir[1] * hole.high]);
    // The furthest crossing of the ray with the outline and the ground.
    let far = 0;
    for (let j = 0; j + 1 < all.length; j += 1) {
      const [p, q] = [all[j], all[j + 1]];
      const [ex, ey] = [q[0] - p[0], q[1] - p[1]];
      const across = dir[0] * ey - dir[1] * ex;
      if (Math.abs(across) < 1e-9) continue;
      const along = ((p[0] - hole.x) * ey - (p[1] - hole.y) * ex) / across;
      const on = ((p[0] - hole.x) * dir[1] - (p[1] - hole.y) * dir[0]) / across;
      if (on >= -1e-6 && on <= 1 + 1e-6) far = Math.max(far, along);
    }
    outer.push([hole.x + dir[0] * far, Math.max(0, hole.y + dir[1] * far)]);
  }
  return { inner, outer, closed: !arch };
}

const RINGS = [0, 0.55, 1];
const scaleAt = (taper, k) => 1 - (1 - taper) * k * k;

function shape(positions, index, colour) {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return paint(geometry, colour);
}

/** A strip between two rows of points of the same length. */
function strip(a, b, closed, colour) {
  const n = a.length;
  const positions = [...a, ...b].flat();
  const index = [];
  for (let i = 0; i < (closed ? n : n - 1); i += 1) {
    const j = (i + 1) % n;
    index.push(i, n + i, n + j, i, n + j, j);
  }
  return shape(positions, index, colour);
}

/** A flat cap over a row of points, seen from the front or from behind. */
function cap(points, middle, closed, front, colour) {
  const positions = [...points, middle].flat();
  const index = [];
  const n = points.length;
  for (let i = 0; i < (closed ? n : n - 1); i += 1) {
    const j = (i + 1) % n;
    index.push(n, front ? i : j, front ? j : i);
  }
  return shape(positions, index, colour);
}

/**
 * The shapes of one home: `shapes` get the ink line, `details` do not.
 * @param {Earth} earth @param {any} detail
 * @param {{ face?: string, top?: string, within?: string, rim?: string | null }} [colours]
 */
export function bank(earth, detail, colours = {}) {
  const { face = '#b98a5e', top = '#86b462', within = '#4a362a', rim = '#d2a677' } = colours;
  const count = Math.max(8, detail.sides + 2);
  const { inner, outer, closed } = rings(earth, count);
  const { front, deep, tunnel, taper = 0.7, hole, at = { x: 0, z: 0 } } = earth;
  const middle = (Math.min(...earth.outline.map((p) => p[0])) + Math.max(...earth.outline.map((p) => p[0]))) / 2;
  const lift = (points, z, s = 1) => points.map(([x, y]) => [at.x + middle + (x - middle) * s, y * s, at.z + z]);

  const shapes = [strip(lift(inner, front), lift(outer, front), closed, soft(face))];
  for (let k = 0; k + 1 < RINGS.length; k += 1) {
    const [a, b] = [RINGS[k], RINGS[k + 1]];
    shapes.push(strip(
      lift(outer, front - deep * a, scaleAt(taper, a)), lift(outer, front - deep * b, scaleAt(taper, b)),
      closed, soft(top),
    ));
  }
  const s = scaleAt(taper, 1);
  shapes.push(cap(lift(outer, front - deep, s), [at.x + middle, 0, at.z + front - deep], closed, false, soft(top)));
  const end = front - tunnel;
  const details = [
    // Seen from within: the other way about.
    strip(lift(inner, end), lift(inner, front), closed, within),
    cap(lift(inner, end + 0.004), [at.x + hole.x, hole.y, at.z + end + 0.004], closed, true, within),
  ];
  if (!closed) {
    // A floor of earth inside, so that no grass shows through.
    const feet = [inner[0], inner[inner.length - 1]].map(([x]) => [x, 0]);
    const flat = (z) => lift(feet, z).map(([x, , d]) => [x, 0.006, d]);
    details.push(strip(flat(front), flat(end), false, within));
  }
  // Battery saver does without the edges.
  if (rim && detail.level) {
    const path = lift(inner, front + 0.004);
    details.push(tube({
      path: closed ? [...path, path[0]] : path, steps: count * (closed ? 2 : 1), sides: 4,
      radius: () => 0.022, color: (t, theta, out) => out.set(rim),
    }));
  }
  return { shapes, details };
}

/** A round back over the ground: the outline of a mound, `wide` and `high` halves. */
export function dome(x, wide, high, n = 12) {
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = Math.PI - (i / n) * Math.PI;
    return [x + Math.cos(a) * wide, i === 0 || i === n ? 0 : Math.sin(a) ** 0.8 * high];
  });
}

/** A few blades of grass. @param {number[]} at */
export function tuft([x, y, z], size, detail, colour = '#6fa352') {
  return [-1, 0, 1].map((i) => blob({
    c: [x + i * 0.3 * size, y + size * (i ? 0.75 : 1), z], r: [size * 0.16, size * (i ? 0.8 : 1.05), size * 0.14],
    seg: detail.tiny, rot: [0, 0, -i * 0.42],
  }, soft(colour)));
}

/** A small flower on a stalk. @param {number[]} at */
export function flower([x, y, z], size, detail, petals, heart = '#f4b72f') {
  const top = y + size * 2.4;
  return [
    tube({ path: [[x, y, z], [x + size * 0.15, (y + top) / 2, z], [x, top, z]], steps: 3, sides: 4, radius: () => size * 0.09, color: (t, theta, out) => out.set('#5f9446') }),
    blob({ c: [x, top, z], r: [size * 0.7, size * 0.45, size * 0.7], seg: detail.small }, soft(petals)),
    blob({ c: [x, top + size * 0.34, z + size * 0.14], r: [size * 0.28, size * 0.24, size * 0.28], seg: detail.tiny }, soft(heart)),
  ];
}

/**
 * A flat ellipse on the ground: a pool, or with other colours and no `edge` a
 * cleared patch of earth. @param {{ x: number, z: number, rx: number, rz: number }} pool
 */
export function pool({ x, z, rx, rz }, detail, colour = '#5fa9d6', edge = '#a9d7ee') {
  const n = detail.sides + 8;
  const rim = (k) => Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return [x + Math.cos(a) * rx * k, 0.012, z - Math.sin(a) * rz * k];
  });
  const water = cap(rim(1), [x, 0.012, z], true, true, colour);
  if (!detail.level || !edge) return [water];
  return [water, tube({ path: [...rim(1.02), rim(1.02)[0]], steps: n, sides: 4, radius: () => 0.022, color: (t, theta, out) => out.set(edge) })];
}

/** How far the point lies from the edges of a polyline. */
function toEdges([x, y], points, closed) {
  let near = Infinity;
  for (let i = 0; i < (closed ? points.length : points.length - 1); i += 1) {
    const [a, b] = [points[i], points[(i + 1) % points.length]];
    const [ex, ey] = [b[0] - a[0], b[1] - a[1]];
    const k = Math.max(0, Math.min(1, ((x - a[0]) * ex + (y - a[1]) * ey) / (ex * ex + ey * ey || 1)));
    near = Math.min(near, Math.hypot(x - a[0] - ex * k, y - a[1] - ey * k));
  }
  return near;
}

function enclosed([x, y], points) {
  let odd = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i, i += 1) {
    const [a, b] = [points[i], points[j]];
    if ((a[1] > y) !== (b[1] > y) && x < a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1])) odd = !odd;
  }
  return odd;
}

/** The rings of each home, which the measuring asks for over and over. */
const measured = new WeakMap();

/**
 * How deep a point lies in the earth of a home; 0 outside it.
 * @param {Earth} earth @param {number[]} point
 */
export function depthIn(earth, [px, py, pz]) {
  const { front, deep, tunnel, taper = 0.7, at = { x: 0, z: 0 } } = earth;
  const [x, y, z] = [px - at.x, py, pz - at.z];
  const k = (front - z) / deep;
  if (k <= 0 || k >= 1 || y <= 0) return 0;
  if (!measured.has(earth)) measured.set(earth, rings(earth, 14));
  const { inner, outer, closed } = measured.get(earth);
  const middle = (Math.min(...earth.outline.map((p) => p[0])) + Math.max(...earth.outline.map((p) => p[0]))) / 2;
  // The rings in between are straight, so the scale is too.
  const [a, b] = k < RINGS[1] ? [RINGS[0], RINGS[1]] : [RINGS[1], RINGS[2]];
  const s = scaleAt(taper, a) + ((scaleAt(taper, b) - scaleAt(taper, a)) * (k - a)) / (b - a);
  const flat = [middle + (x - middle) / s, y / s];
  if (!enclosed(flat, outer)) return 0;
  // The ground under it is not a side of it.
  let depth = Math.min(front - z, z - (front - deep), toEdges(flat, outer, closed) * s);
  const hollow = enclosed([x, y], inner);
  const mouth = hollow ? 0 : toEdges([x, y], inner, closed);
  depth = Math.min(depth, Math.hypot(mouth, Math.max(0, front - tunnel - z)));
  return Math.max(0, depth);
}
