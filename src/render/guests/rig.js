/**
 * @file How a guest of Pip's hill is made. Its parts are glued into one skinned
 * mesh, so that it costs one picture and one ink line however many parts move;
 * each part is a bone, and no geometry changes while it moves. The method comes
 * from the guests of an earlier Pip game (THIRD_PARTY_NOTICES.txt), made here for animals
 * that live in the ground.
 *
 * A guest stands with the ground at y = 0 and faces +z, with its home beside it
 * or behind it. A tap that finds it elsewhere goes over from how it stood:
 * straight out of its hole first, then round (the way it began, so that it never
 * flips) and over to where the tap wants it.
 *
 * A kind of guest is:
 * - `long`, `sounds`: what it does at a tap.
 * - `arrive`: `{ long, from, sounds }`, how it comes and takes its home. `from`
 *   is where it is at first, away from where it lives.
 * - `build(detail, preset)`: a few functions that each make some of the parts,
 *   so that no picture has to make them all. A part is
 *   `{ name, in?, pivot, shapes?, details?, blend? }`. Shapes and pivots are in
 *   the guest's own coordinates. `in` is the part it sits on, listed before it.
 *   `shapes` get the ink line, `details` do not. `blend: [other, from, to]`:
 *   between these heights the vertices go over to the bone `other`, so that a
 *   neck bends. The animal hangs from a part named `root`; its home does not.
 * - `moves(rig)`: gives `(bone, moment)`, which places the bones, at rest each
 *   time, from the moment alone. `moment.what` is 'live', 'act' or 'arrive'.
 * What the tests hold it to: `earth` (its home, see burrow.js), `water` (where
 * it may be under the ground), `clear` (what of it stays out of what), `feet`
 * (the bones that may not slide) and `living` (who else is alive there, not
 * under `root`: young ones in a hole).
 */

import {
  Bone, BufferAttribute, Group, Matrix4, Quaternion, Skeleton, SkinnedMesh, Vector3,
} from 'three';
import { merge } from '../engine/geo.js';
import { actorInk, plainMaterial } from '../engine/materials.js';

/** @typedef {import('../../contracts.js').Guest} Guest */
/** @typedef {import('../../contracts.js').QualityPreset} QualityPreset */
/** @typedef {{ name: string, in?: string, pivot: number[], shapes?: any[], details?: any[],
 *              blend?: [string, number, number] }} Part */
/** @typedef {{ what: 'live'|'act'|'arrive', t: number, calm: boolean }} Moment */
/** @typedef {(bone: Record<string, any>, moment: Moment) => void} Move */
/** @typedef {{ long: number, sounds: Guest['sounds'], arrive: NonNullable<Guest['arrive']>,
 *              build(detail: any, preset: QualityPreset): (() => Part[])[],
 *              moves(): Move,
 *              earth?: import('./burrow.js').Earth[],
 *              water?: { x: number, z: number, rx: number, rz: number }[],
 *              clear?: { parts: string[], of: string, c: number[], r: number[], slack?: number }[],
 *              feet?: string[], living?: string[] }} Kind */

/** Seconds in which the last pose goes over into the next thing a guest does, at least. */
export const BLEND_S = 0.3;
/** Ground a second at which it hops back, when a tap finds it somewhere else. */
const HOP_SPEED = 2.2;
/** How far before the face of its home somebody can turn and go where it likes. */
const CLEAR = 0.5;
/**
 * The ink line of the figures keeps above the ground for whoever stands on it. A
 * guest goes into water and into its home, so its line rests far below, where
 * nothing is held.
 */
const INK_REST = 100;

function skin(geometry, pick) {
  const at = geometry.attributes.position;
  const index = new Uint16Array(at.count * 4);
  const weight = new Float32Array(at.count * 4);
  for (let i = 0; i < at.count; i += 1) {
    const [a, b, k] = pick(at.getY(i));
    index.set([a, b], i * 4);
    weight.set([1 - k, k], i * 4);
  }
  geometry.setAttribute('skinIndex', new BufferAttribute(index, 4));
  geometry.setAttribute('skinWeight', new BufferAttribute(weight, 4));
  return geometry;
}

/** Which bones each vertex of a part follows. */
function follower(part, self, names) {
  if (!part.blend) return () => [self, self, 0];
  const [other, from, to] = part.blend;
  const bone = names.indexOf(other);
  return (y) => [self, bone, Math.max(0, Math.min(1, (y - from) / (to - from)))];
}

/** The bones of the parts, and what is drawn of them and what gets a line. @param {Part[]} parts */
function sorted(parts) {
  const names = parts.map((part) => part.name);
  const bones = parts.map((part) => {
    const parent = part.in ? names.indexOf(part.in) : -1;
    const under = parent < 0 ? [0, 0, 0] : parts[parent].pivot;
    return { name: part.name, parent, at: part.pivot.map((v, i) => v - under[i]) };
  });
  const solid = [];
  const line = [];
  parts.forEach((part, self) => {
    const pick = follower(part, self, names);
    for (const geometry of part.shapes ?? []) {
      skin(geometry, pick);
      solid.push(geometry);
      line.push(geometry.clone());
    }
    for (const geometry of part.details ?? []) solid.push(skin(geometry, pick));
  });
  return { bones, solid, line };
}

/** @typedef {{ solid: any, line: any, bones: { name: string, parent: number, at: number[] }[] }} Shape */

/**
 * The making of one shape in small steps: its parts, then the solid glued, then
 * the ink line. `done` gets it when the last step has run.
 * @param {Kind} kind @param {any} detail @param {QualityPreset} preset
 * @param {(shape: Shape) => void} done
 * @returns {(() => void)[]}
 */
export function shaping(kind, detail, preset, done) {
  /** @type {Part[]} */
  const parts = [];
  let half;
  let solid;
  return [
    ...kind.build(detail, preset).map((make) => () => { parts.push(...make()); }),
    () => {
      half = sorted(parts);
      solid = merge(half.solid);
    },
    () => done({ solid, line: merge(half.line).translate(0, -INK_REST, 0), bones: half.bones }),
  ];
}

const smooth = (k) => {
  const x = Math.max(0, Math.min(1, k));
  return x * x * (3 - 2 * x);
};

/**
 * How far out somebody has to back, as a z, who is in or right before the hole
 * of a home; null when there is no hole about. Going straight to its place from
 * there, it would cut through the earth beside the door.
 * @param {Kind} kind @param {Vector3} at
 */
function doorway(kind, at) {
  for (const { hole, front, at: home = { x: 0, z: 0 } } of kind.earth ?? []) {
    if (Math.abs(at.x - home.x - hole.x) < hole.wide && at.z - home.z < front + CLEAR) return home.z + front + CLEAR;
  }
  return null;
}

/**
 * @param {Kind} kind @param {Shape} shape
 * @returns {Guest}
 */
export function createRigged(kind, shape) {
  const object = new Group();
  const mesh = new SkinnedMesh(shape.solid, plainMaterial);
  mesh.name = 'guest';
  const bones = shape.bones.map(({ name, at }) => {
    const bone = new Bone();
    bone.name = name;
    bone.position.fromArray(at);
    return bone;
  });
  shape.bones.forEach(({ parent }, i) => (parent < 0 ? mesh : bones[parent]).add(bones[i]));
  mesh.updateMatrixWorld(true);
  const skeleton = new Skeleton(bones);
  mesh.bind(skeleton);
  const ink = new SkinnedMesh(shape.line, actorInk);
  ink.name = 'guest ink';
  ink.userData.ink = true;
  ink.bind(skeleton, new Matrix4().makeTranslation(0, INK_REST, 0));
  object.add(mesh, ink);
  // It reaches outside where it rests: it may fly, go into the water and into its home.
  mesh.frustumCulled = false;
  ink.frustumCulled = false;

  const bone = Object.fromEntries(bones.map((b) => [b.name, b]));
  const move = kind.moves();
  const root = bones.findIndex((b) => b.name === 'root');

  const from = bones.map(() => ({ at: new Vector3(), turn: new Quaternion(), size: new Vector3() }));
  let last = { what: '', t: 0 };
  /** @type {number|null} when the going over began, on the clock of what is done now */
  let since = null;
  let over = BLEND_S;
  /** Seconds of backing out of its hole before that, and where that ends. */
  let out = 0;
  let outTo = 0;
  /** For each bone, the turn from what it does now back to how it stood, and which way round. */
  const round = bones.map(() => new Vector3());
  const back = new Quaternion();
  const axis = new Vector3();

  /**
   * That turn, as an axis times an angle. It is the shorter way when the going
   * over begins, and stays the same way round while the new pose moves on:
   * chosen afresh each picture, a guest would flip when the two pass opposite.
   */
  function wayBack(i, to, begins) {
    back.copy(to).invert().premultiply(from[i].turn);
    const sin = Math.hypot(back.x, back.y, back.z);
    if (sin < 1e-9) return round[i].set(0, 0, 0);
    const side = back.w < 0 ? -1 : 1;
    const angle = 2 * Math.atan2(sin, side * back.w);
    axis.set(back.x, back.y, back.z).multiplyScalar(side / sin);
    // The same turn the other way round is the angle less a whole circle.
    const other = angle - Math.PI * 2;
    const before = round[i];
    const nearer = !begins && Math.abs(before.dot(axis) - other) < Math.abs(before.dot(axis) - angle);
    return round[i].copy(axis).multiplyScalar(nearer ? other : angle);
  }

  /** Remember how it stands, when something else begins and may not jump. */
  function note(what, t) {
    const begins = what !== last.what || (what === 'act' && t < last.t);
    if (begins) {
      // Arriving and calm motion begin at once; the rest goes over.
      const soft = (what === 'live' || what === 'act') && last.what !== '' && last.what !== 'calm';
      // A tap starts its own clock, so what it does is timed from there.
      since = soft ? (what === 'act' ? 0 : t) : null;
      over = 0;
      if (soft) {
        bones.forEach((b, i) => {
          from[i].at.copy(b.position);
          from[i].turn.copy(b.quaternion);
          from[i].size.copy(b.scale);
        });
      }
    }
    last = { what, t };
  }

  function blend(t) {
    if (since === null) return;
    const home = bones[root];
    const begins = !over;
    if (begins) {
      const door = doorway(kind, from[root].at);
      outTo = door === null ? from[root].at.z : Math.max(door, home.position.z, from[root].at.z);
      out = outTo > from[root].at.z + 0.01 ? Math.max(BLEND_S, (outTo - from[root].at.z) / HOP_SPEED * 1.5) : 0;
      const start = axis.copy(from[root].at).setZ(outTo);
      // Somebody who is far off, or faces another way, takes longer.
      over = Math.max(BLEND_S, start.distanceTo(home.position) / HOP_SPEED * 1.5, from[root].turn.angleTo(home.quaternion) * 0.3);
    }
    const k = smooth((t - since - out) / over);
    if (t < since || k >= 1) {
      since = null;
      return;
    }
    // First straight back out, as it stands, and only then round and over there.
    const backed = out ? smooth((t - since) / out) : 0;
    const goes = from[root].at.z + (outTo - from[root].at.z) * backed;
    const far = Math.hypot(home.position.x - from[root].at.x, home.position.y - from[root].at.y, home.position.z - outTo);
    bones.forEach((b, i) => {
      b.position.lerpVectors(from[i].at, b.position, k);
      if (i === root) b.position.z += (goes - from[i].at.z) * (1 - k);
      const turn = wayBack(i, b.quaternion, begins);
      const angle = turn.length();
      if (angle > 1e-9) b.quaternion.premultiply(back.setFromAxisAngle(axis.copy(turn).divideScalar(angle), angle * (1 - k)));
      b.scale.lerpVectors(from[i].size, b.scale, k);
    });
    // It hops over there; it does not slide.
    home.position.y += Math.min(0.14, far * 0.4) * Math.sin(Math.PI * k);
  }

  /** @type {Guest} */
  const guest = {
    object,
    long: kind.long,
    sounds: kind.sounds,
    arrive: kind.arrive,
    pose(what, t, calm = false) {
      const doing = what === 'act' || what === 'arrive' ? what : 'live';
      note(calm ? 'calm' : doing, t);
      bones.forEach((b, i) => {
        b.position.fromArray(shape.bones[i].at);
        b.quaternion.identity();
        b.scale.set(1, 1, 1);
      });
      // In calm motion it does not travel: it is simply there, and breathes.
      move(bone, { what: calm ? 'live' : doing, t: Math.max(0, t), calm });
      blend(t);
    },
    dispose() {
      shape.solid.dispose();
      shape.line.dispose();
      skeleton.dispose();
      object.clear();
    },
  };
  guest.pose('live', 0);
  return guest;
}
