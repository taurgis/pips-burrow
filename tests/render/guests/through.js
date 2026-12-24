/**
 * @file Does anything of a guest go through anything else of it? Every part is
 * made of closed lumps. Each lump of whoever is alive there is held against
 * every lump of a part that is not joined to it: the deepest that a corner of
 * the one gets into the other, over the whole of what the guest does.
 */
import { Box3, Matrix4, Triangle, Vector3 } from 'three';
import { one } from './drawn.js';

/** The corners of each closed lump and of each open one, and the faces to look into. */
function lumpsOf({ mesh, built, part, own }) {
  const index = mesh.geometry.index.array;
  const rest = built();
  const parent = rest.map((v, i) => i);
  const find = (i) => {
    let at = i;
    while (parent[at] !== at) {
      parent[at] = parent[parent[at]];
      at = parent[at];
    }
    return at;
  };
  // What shares a place is one corner, also where a geometry holds it twice.
  const place = new Map();
  const corner = rest.map((v, i) => {
    const key = `${part[i]} ${v.x.toFixed(5)} ${v.y.toFixed(5)} ${v.z.toFixed(5)}`;
    if (!place.has(key)) place.set(key, i);
    return place.get(key);
  });
  for (let k = 0; k < index.length; k += 3) {
    parent[find(corner[index[k + 1]])] = find(corner[index[k]]);
    parent[find(corner[index[k + 2]])] = find(corner[index[k]]);
  }
  const lumps = new Map();
  for (let k = 0; k < index.length; k += 3) {
    const [a, b, c] = [index[k], index[k + 1], index[k + 2]];
    if (!own[a]) continue;
    const key = find(corner[a]);
    if (!lumps.has(key)) lumps.set(key, { part: part[a], faces: [], corners: new Set(), edges: new Map(), box: new Box3() });
    const lump = lumps.get(key);
    const [p, q, r] = [corner[a], corner[b], corner[c]];
    // A face that has shrunk to a line closes nothing.
    if (p === q || q === r || r === p) continue;
    lump.faces.push(new Triangle(rest[a], rest[b], rest[c]));
    for (const i of [a, b, c]) {
      lump.corners.add(i);
      lump.box.expandByPoint(rest[i]);
    }
    for (const [i, j] of [[p, q], [q, r], [r, p]]) {
      const edge = i < j ? `${i} ${j}` : `${j} ${i}`;
      lump.edges.set(edge, (lump.edges.get(edge) ?? 0) + 1);
    }
  }
  return [...lumps.values()].map(({ edges, corners, ...lump }) => ({
    ...lump, corners: [...corners], closed: [...edges.values()].every((n) => n === 2),
  }));
}

// A slanted ray, so that it does not run along an edge.
const RAY = new Vector3(0.5236, 0.7071, 0.4763).normalize();
const hit = new Vector3();
const near = new Vector3();
const line = { origin: new Vector3(), dir: RAY };

function crosses(point, { a, b, c }) {
  const e1 = hit.subVectors(b, a);
  const e2 = near.subVectors(c, a);
  const pv = line.origin.crossVectors(line.dir, e2);
  const det = e1.dot(pv);
  if (Math.abs(det) < 1e-12) return false;
  const [tx, ty, tz] = [point.x - a.x, point.y - a.y, point.z - a.z];
  const u = (tx * pv.x + ty * pv.y + tz * pv.z) / det;
  if (u < 0 || u > 1) return false;
  const qx = ty * e1.z - tz * e1.y;
  const qy = tz * e1.x - tx * e1.z;
  const qz = tx * e1.y - ty * e1.x;
  const v = (RAY.x * qx + RAY.y * qy + RAY.z * qz) / det;
  if (v < 0 || u + v > 1) return false;
  return (e2.x * qx + e2.y * qy + e2.z * qz) / det > 0;
}

/** How deep a point is inside a closed lump; 0 outside it. */
function depth(point, { faces, box }) {
  if (!box.containsPoint(point)) return 0;
  let count = 0;
  for (const face of faces) if (crosses(point, face)) count += 1;
  if (count % 2 === 0) return 0;
  let least = Infinity;
  for (const face of faces) least = Math.min(least, face.closestPointToPoint(point, near).distanceToSquared(point));
  return Math.sqrt(least);
}

/**
 * @typedef {{ deep: number, built: number, what: string, at: number }} Meeting
 *   how deep, how deep it already is as built, and when
 */

/**
 * The deepest meeting of each pair of parts, keyed "one in other".
 * @param {string} name
 * @param {{ day: number, run: number }} every seconds between two pictures of its
 *   day, and of its tap and arrival
 */
export function meetings(name, every) {
  const drawn = one(name, 'balanced');
  const { guest, mesh, posed } = drawn;
  const bones = mesh.skeleton.bones;
  const bone = Object.fromEntries(bones.map((b) => [b.name, b]));
  const joined = (a, b) => a === b || bone[a].parent === bone[b] || bone[b].parent === bone[a];
  const lumps = lumpsOf(drawn);
  const rest = drawn.built();
  const pairs = lumps.flatMap((inner) => lumps.filter((outer) => outer.closed && !joined(inner.part, outer.part)).map((outer) => [inner, outer]));
  /** @type {Map<string, Meeting>} */
  const found = new Map();
  const built = new Map();
  for (const [inner, outer] of pairs) {
    const key = `${inner.part} in ${outer.part}`;
    if (!inner.box.intersectsBox(outer.box)) continue;
    for (const i of inner.corners) built.set(key, Math.max(built.get(key) ?? 0, depth(rest[i], outer)));
  }

  const at = new Float64Array(rest.length * 3);
  const boxes = lumps.map(() => new Box3());
  const order = new Map(lumps.map((lump, i) => [lump, i]));
  const inverse = new Matrix4();
  const point = new Vector3();
  for (const [what, long, step] of /** @type {const} */ ([['live', 30, every.day], ['act', guest.long, every.run], ['arrive', guest.arrive.long, every.run]])) {
    for (let t = 0; t <= long; t += step) {
      guest.pose(what, t);
      posed(at);
      lumps.forEach(({ corners }, k) => {
        const box = boxes[k].makeEmpty();
        for (const i of corners) if (!Number.isNaN(at[i * 3])) box.expandByPoint(point.fromArray(at, i * 3));
      });
      for (const [inner, outer] of pairs) {
        const [mine, its] = [boxes[order.get(inner)], boxes[order.get(outer)]];
        if (mine.isEmpty() || its.isEmpty() || !mine.intersectsBox(its)) continue;
        // Back to where the outer one was built.
        const b = bones.indexOf(bone[outer.part]);
        inverse.multiplyMatrices(bones[b].matrixWorld, mesh.skeleton.boneInverses[b]).invert();
        const key = `${inner.part} in ${outer.part}`;
        for (const i of inner.corners) {
          if (Number.isNaN(at[i * 3]) || !its.containsPoint(point.fromArray(at, i * 3))) continue;
          const deep = depth(point.applyMatrix4(inverse), outer);
          if (deep > (found.get(key)?.deep ?? 0)) found.set(key, { deep, built: built.get(key) ?? 0, what, at: t });
        }
      }
    }
  }
  return found;
}
