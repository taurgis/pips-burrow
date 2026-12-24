/** What the tests of the guests share: one guest, where its vertices are, and where a point of it went. */
import { Matrix4, Vector3 } from 'three';
import { createGuest, KINDS } from '../../../src/render/guests/index.js';

export const MADE = Object.keys(KINDS);
export const FRAME = 1 / 60;

export function one(name, preset = 'saver') {
  const guest = createGuest(/** @type {any} */ (name), { preset });
  const mesh = /** @type {any} */ (guest.object.getObjectByName('guest'));
  const { skeleton } = mesh;
  const index = mesh.geometry.getAttribute('skinIndex');
  const count = mesh.geometry.getAttribute('position').count;
  /** For each vertex, the part it hangs on. */
  const part = Array.from({ length: count }, (_, i) => skeleton.bones[index.getX(i)].name);
  const living = ['root', ...(KINDS[name].living ?? [])];
  /** For each vertex, whether it is somebody alive and not the home. */
  const own = Array.from({ length: count }, (_, i) => {
    let at = skeleton.bones[index.getX(i)];
    while (at && !living.includes(at.name)) at = at.parent;
    return Boolean(at);
  });
  const places = mesh.geometry.getAttribute('position').array;
  const weights = mesh.geometry.getAttribute('skinWeight').array;
  const matrices = skeleton.bones.map(() => new Matrix4());
  /**
   * The same places as `vertices`, without a new point for each, for tests that
   * look at very many pictures: three numbers a vertex, NaN where shrunk away.
   * @param {Float64Array} [into]
   */
  function posed(into = new Float64Array(count * 3)) {
    guest.object.updateMatrixWorld(true);
    skeleton.bones.forEach((b, i) => matrices[i].multiplyMatrices(b.matrixWorld, skeleton.boneInverses[i]));
    for (let i = 0; i < count; i += 1) {
      const a = index.getX(i);
      if (skeleton.bones[a].scale.x < 0.05) {
        into.fill(Number.NaN, i * 3, i * 3 + 3);
        continue;
      }
      const x = places[i * 3];
      const y = places[i * 3 + 1];
      const z = places[i * 3 + 2];
      const m = matrices[a].elements;
      const k = weights[i * 4 + 1];
      const n = k ? matrices[index.getY(i)].elements : m;
      for (let r = 0; r < 3; r += 1) {
        const one_ = m[r] * x + m[4 + r] * y + m[8 + r] * z + m[12 + r];
        into[i * 3 + r] = k ? one_ * (1 - k) + (n[r] * x + n[4 + r] * y + n[8 + r] * z + n[12 + r]) * k : one_;
      }
    }
    return into;
  }
  const buffer = new Float64Array(count * 3);
  /** Every vertex, or null where its bone has shrunk it to nothing. */
  function vertices() {
    posed(buffer);
    const list = new Array(count);
    for (let i = 0; i < count; i += 1) {
      list[i] = Number.isNaN(buffer[i * 3]) ? null : new Vector3(buffer[i * 3], buffer[i * 3 + 1], buffer[i * 3 + 2]);
    }
    return list;
  }
  const at = (name_) => skeleton.bones.findIndex((b) => b.name === name_);
  const bone = (name_) => skeleton.bones[at(name_)];
  /** Where the pivot of a part is now. */
  function pivot(name_) {
    guest.object.updateMatrixWorld(true);
    return new Vector3().setFromMatrixPosition(bone(name_).matrixWorld);
  }
  /** Takes a point of the world to where it was when `name_` stood at rest. Call after `vertices`. */
  function toRest(name_) {
    const b = bone(name_);
    return new Matrix4().multiplyMatrices(b.matrixWorld, skeleton.boneInverses[at(name_)]).invert();
  }
  /** Where the vertices of each part were built, by part. */
  const built = () => {
    const position = mesh.geometry.getAttribute('position');
    return Array.from({ length: count }, (_, i) => new Vector3().fromBufferAttribute(position, i));
  };
  return { guest, mesh, vertices, posed, pivot, toRest, bone, part, own, built };
}

/** The furthest any vertex went from one picture to the next, of those seen in both. */
export const furthest = (a, b) => a.reduce((most, v, i) => (v && b[i] ? Math.max(most, v.distanceTo(b[i])) : most), 0);

/** `furthest` for two pictures of `posed`. */
export function farthest(a, b) {
  let most = 0;
  for (let i = 0; i < a.length; i += 3) {
    const d = (a[i] - b[i]) ** 2 + (a[i + 1] - b[i + 1]) ** 2 + (a[i + 2] - b[i + 2]) ** 2;
    if (d > most) most = d;
  }
  return Math.sqrt(most);
}

/** Every picture of one thing, at 60 a second. */
export function film(name, what, seconds, look, step = FRAME) {
  const drawn = one(name);
  drawn.guest.pose(what, 0);
  let before = drawn.vertices();
  for (let i = 1; i * step <= seconds + 1e-6; i += 1) {
    drawn.guest.pose(what, i * step);
    const now = drawn.vertices();
    look(before, now, i * step, drawn);
    before = now;
  }
}

/** Each thing a guest does, and for how long it is watched. */
export function whole(name) {
  const { guest } = one(name);
  return /** @type {['live'|'act'|'arrive', number][]} */ ([['live', 45], ['act', guest.long + 0.2], ['arrive', guest.arrive.long + 0.2]]);
}
