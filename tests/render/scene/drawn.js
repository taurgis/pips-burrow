/**
 * The gap test on what the board draws: every vertex of every figure on the
 * scene, against what is solid and against everybody else. render/travel/ is
 * measured with balls (`npm run clip`); this catches what the board lays over a
 * plan: a lean, a shake of the head, a cheer, Pip's own figure.
 */
import { Matrix4, Vector3 } from 'three';
import { SPRING } from '../../../src/shared/layout.js';
import { DEPTH } from '../../../tools/clip/measure.mjs';

export { DEPTH };
/** Inside somebody else by less than this is two surfaces touching. */
export const INTO = 0.01;

const point = new Vector3();

/**
 * The vertices of a skinned mesh where they are drawn now.
 * @param {any} mesh @param {Float64Array} out three numbers a vertex
 */
function skin(mesh, out) {
  const { position, skinIndex, skinWeight } = mesh.geometry.attributes;
  const { bones, boneInverses } = mesh.skeleton;
  // As SkinnedMesh.applyBoneTransform does it, but with one matrix for each bone a picture.
  const matrices = bones.map((bone, i) => new Matrix4().multiplyMatrices(mesh.bindMatrixInverse, bone.matrixWorld)
    .multiply(boneInverses[i]).multiply(mesh.bindMatrix).elements);
  for (let i = 0; i < position.count; i += 1) {
    const x = position.getX(i);
    const y = position.getY(i);
    const z = position.getZ(i);
    let [px, py, pz] = [0, 0, 0];
    for (let j = 0; j < 4; j += 1) {
      const weight = skinWeight.getComponent(i, j);
      if (!weight) continue;
      const m = matrices[skinIndex.getComponent(i, j)];
      px += weight * (m[0] * x + m[4] * y + m[8] * z + m[12]);
      py += weight * (m[1] * x + m[5] * y + m[9] * z + m[13]);
      pz += weight * (m[2] * x + m[6] * y + m[10] * z + m[14]);
    }
    point.set(px, py, pz).applyMatrix4(mesh.matrixWorld);
    out[i * 3] = point.x;
    out[i * 3 + 1] = point.y;
    out[i * 3 + 2] = point.z;
  }
}

/**
 * Which vertices and triangles of the drawing of all animals belong to whom: by
 * the root bone over the bone of each vertex.
 * @param {any} mesh
 */
function shares(mesh) {
  const { skinIndex, position } = mesh.geometry.attributes;
  const roots = mesh.skeleton.bones.map((bone) => {
    let at = bone;
    while (at.parent?.isBone) at = at.parent;
    return at;
  });
  const all = [...new Set(roots)];
  const owner = Array.from({ length: position.count }, (_, i) => all.indexOf(roots[skinIndex.getX(i)]));
  return all.map((_, who) => ({
    vertices: owner.flatMap((of, i) => (of === who ? [i] : [])),
    triangles: [...mesh.geometry.index.array].filter((_, i, list) => owner[list[i - (i % 3)]] === who),
  }));
}

/**
 * A reader of the figures on a scene: each with its vertices and triangles now.
 * @param {any} scene
 * @param {readonly import('../../../src/contracts.js').Figure[]} crew
 */
export function reader(scene, crew) {
  const animals = scene.getObjectByName('animals').children.find((child) => child.name === 'animals');
  const pip = scene.getObjectByName('pip holder').getObjectByName('pip');
  const names = crew.flatMap((figure, id) => (figure.animal === 'pip' ? [] : [`${figure.animal} ${id}`]));
  const parts = [
    ...(animals ? shares(animals).map((share, i) => ({ name: names[i], mesh: animals, ...share })) : []),
    ...(crew.some((figure) => figure.animal === 'pip') ? [{
      name: 'pip', mesh: pip, vertices: [...Array(pip.geometry.attributes.position.count).keys()],
      triangles: [...pip.geometry.index.array],
    }] : []),
  ];
  const buffers = new Map([animals, pip].filter(Boolean)
    .map((mesh) => [mesh, new Float64Array(mesh.geometry.attributes.position.count * 3)]));

  return function read() {
    scene.updateMatrixWorld(true);
    for (const [mesh, out] of buffers) skin(mesh, out);
    return parts.map((part) => {
      const at = /** @type {Float64Array} */ (buffers.get(part.mesh));
      const box = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
      for (const i of part.vertices) {
        for (let k = 0; k < 3; k += 1) {
          const v = at[i * 3 + k];
          if (v < box[k]) box[k] = v;
          if (v > box[k + 3]) box[k + 3] = v;
        }
      }
      return { name: part.name, at, box, vertices: part.vertices, triangles: part.triangles };
    });
  };
}

/** How often the surface of a figure winds round a point: above a half, the point is in it. */
function winding([px, py, pz], { at, triangles }) {
  let turns = 0;
  for (let t = 0; t < triangles.length; t += 3) {
    const a = triangles[t] * 3;
    const b = triangles[t + 1] * 3;
    const c = triangles[t + 2] * 3;
    const ax = at[a] - px;
    const ay = at[a + 1] - py;
    const az = at[a + 2] - pz;
    const bx = at[b] - px;
    const by = at[b + 1] - py;
    const bz = at[b + 2] - pz;
    const cx = at[c] - px;
    const cy = at[c + 1] - py;
    const cz = at[c + 2] - pz;
    const la = Math.hypot(ax, ay, az);
    const lb = Math.hypot(bx, by, bz);
    const lc = Math.hypot(cx, cy, cz);
    const det = ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx);
    const under = la * lb * lc + (ax * bx + ay * by + az * bz) * lc
      + (bx * cx + by * cy + bz * cz) * la + (cx * ax + cy * ay + cz * az) * lb;
    turns += Math.atan2(det, under);
  }
  return turns / (2 * Math.PI);
}

/** How far a point is from the nearest point of a triangle (Ericson, Real-Time Collision Detection 5.1.5). */
function fromTriangle(p, a, b, c) {
  const ab = b.clone().sub(a);
  const ac = c.clone().sub(a);
  const ap = p.clone().sub(a);
  const d1 = ab.dot(ap);
  const d2 = ac.dot(ap);
  if (d1 <= 0 && d2 <= 0) return ap.length();
  const bp = p.clone().sub(b);
  const d3 = ab.dot(bp);
  const d4 = ac.dot(bp);
  if (d3 >= 0 && d4 <= d3) return bp.length();
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) return ap.addScaledVector(ab, -d1 / (d1 - d3)).length();
  const cp = p.clone().sub(c);
  const d5 = ab.dot(cp);
  const d6 = ac.dot(cp);
  if (d6 >= 0 && d5 <= d6) return cp.length();
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) return ap.addScaledVector(ac, -d2 / (d2 - d6)).length();
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) return bp.addScaledVector(c.clone().sub(b), -(d4 - d3) / (d4 - d3 + d5 - d6)).length();
  const all = 1 / (va + vb + vc);
  return ap.addScaledVector(ab, -vb * all).addScaledVector(ac, -vc * all).length();
}

/** How deep a point is under the surface of a figure. */
function under(p, { at, triangles }) {
  const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()];
  let least = Infinity;
  for (let t = 0; t < triangles.length; t += 3) {
    a.fromArray(at, triangles[t] * 3);
    b.fromArray(at, triangles[t + 1] * 3);
    c.fromArray(at, triangles[t + 2] * 3);
    // Only a triangle that can be nearer than the nearest so far.
    if (p.distanceTo(a) - 0.5 < least) least = Math.min(least, fromTriangle(p, a, b, c));
  }
  return least;
}

export const createReport = () => ({ frames: 0, into: 0, depth: 0, worst: /** @type {string[]} */ ([]) });

function note(report, what, much, said) {
  if (much <= report[what]) return;
  report[what] = much;
  if (much > (what === 'into' ? INTO : DEPTH)) report.worst.push(`${what} ${much.toFixed(3)} ${said}`);
  report.worst.splice(0, report.worst.length - 8);
}

/**
 * One picture.
 * @param {ReturnType<typeof createReport>} report
 * @param {ReturnType<ReturnType<typeof reader>>} figures
 * @param {import('../../../src/contracts.js').Layout} layout
 * @param {number[]} springs how far each mushroom is pressed
 * @param {string} scenario
 */
export function measure(report, figures, layout, springs, scenario) {
  report.frames += 1;
  const caps = layout.springs.map(([x, y, z], side) => [[x - SPRING.halfX, y, z - SPRING.halfZ],
    [x + SPRING.halfX, y + SPRING.top - SPRING.press * springs[side], z + SPRING.halfZ]]);
  const solids = [...layout.solids, ...caps];
  for (const figure of figures) {
    for (const [from, to] of solids) {
      if ([0, 1, 2].some((k) => figure.box[k] > to[k] || figure.box[k + 3] < from[k])) continue;
      for (const i of figure.vertices) {
        let depth = Infinity;
        for (let k = 0; k < 3 && depth > 0; k += 1) {
          depth = Math.min(depth, figure.at[i * 3 + k] - from[k], to[k] - figure.at[i * 3 + k]);
        }
        if (depth > report.depth) note(report, 'depth', depth, `${scenario}: ${figure.name} in ${JSON.stringify([from, to].map((p) => p.map((v) => +v.toFixed(2))))}`);
      }
    }
    for (const other of figures) {
      if (other === figure) continue;
      if ([0, 1, 2].some((k) => figure.box[k] > other.box[k + 3] || figure.box[k + 3] < other.box[k])) continue;
      for (const i of figure.vertices) {
        const p = [figure.at[i * 3], figure.at[i * 3 + 1], figure.at[i * 3 + 2]];
        if (p.some((v, k) => v <= other.box[k] || v >= other.box[k + 3])) continue;
        if (Math.abs(winding(p, other)) < 0.5) continue;
        const depth = under(new Vector3(...p), other);
        if (depth > report.into) note(report, 'into', depth, `${scenario}: ${figure.name} in ${other.name}`);
      }
    }
  }
  return report;
}

export const good = (report) => report.into <= INTO && report.depth <= DEPTH;
export const said = (report) => `${report.frames} pictures, into ${report.into.toFixed(3)}, depth ${report.depth.toFixed(3)}\n${report.worst.join('\n')}`;
