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
  /** Every vertex, or null where its bone has shrunk it to nothing. */
  function vertices() {
    guest.object.updateMatrixWorld(true);
    return Array.from({ length: count }, (_, i) => (skeleton.bones[index.getX(i)].scale.x < 0.05
      ? null : mesh.getVertexPosition(i, new Vector3())));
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
  return { guest, mesh, vertices, pivot, toRest, bone, part, own, built };
}

/** The furthest any vertex went from one picture to the next, of those seen in both. */
export const furthest = (a, b) => a.reduce((most, v, i) => (v && b[i] ? Math.max(most, v.distanceTo(b[i])) : most), 0);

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
