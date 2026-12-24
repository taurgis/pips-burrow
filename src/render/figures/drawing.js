/**
 * @file All animals of a level in one mesh: one picture, one ink line and one
 * shadow, however many there are and of whatever families. Each has bones of its
 * own, so that moving it is setting a few numbers; no geometry changes while
 * they move.
 *
 * As in the other Pip games the geometry is stored `AWAY` under where it
 * belongs, and the bones put it back: the ink line of the figures keeps what
 * starts above 0 from going under it.
 */

import {
  Bone, Group, Matrix4, Skeleton, SkinnedMesh,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { merge } from '../engine/geo.js';
import { actorInk, plainMaterial } from '../engine/materials.js';
import { KINDS, LITTLE, LITTLE_KINDS } from './kinds.js';
import { ease } from './motion.js';
import { toJoint } from './parts.js';
import { FEET, WRAPS } from './quad-pose.js';

/** @typedef {import('../../contracts.js').Figure} Figure */
/** @typedef {import('../../contracts.js').Pose} Pose */
/** @typedef {import('../../contracts.js').QualityPreset} QualityPreset */
/** @typedef {import('./kinds.js').Kind} Kind */

const AWAY = 50;
/** Seconds in which one way of holding itself goes over into another. */
const BLEND_S = 0.22;
/** Turning faster than this (radians a second) on the spot is done by treading. */
const TREADS = 1.2;
/** How far a head turns to look at somebody; further, it would reach into the neighbour. */
const LOOK = 0.8;

/** One animal of each kind at each quality, made once for the whole visit. */
const shapes = new Map();

/** The shapes in two lots with about as many corners each, in their order. */
function halves(/** @type {import('three').BufferGeometry[]} */ list) {
  const corners = (/** @type {import('three').BufferGeometry} */ shape) => shape.attributes.position.count;
  const all = list.reduce((sum, shape) => sum + corners(shape), 0);
  let [n, sum] = [0, 0];
  while (n < list.length - 1 && sum < all / 2) sum += corners(list[n++]);
  return [list.slice(0, n), list.slice(n)];
}

/**
 * Both shapes of a kind: everything, and what gets an ink line. Their vertices
 * name the joints of one animal. Made a piece at a time (each list of its parts,
 * the one shape in two halves, the other), so that no step of loading a level is
 * long.
 * @param {Kind} kind @param {QualityPreset} preset
 */
function* making(kind, preset) {
  const names = kind.joints.map(([name]) => name);
  const own = ({ joint, shape, line }) => {
    const index = names.indexOf(joint);
    if (index < 0) throw new Error(`${kind.name} has no joint ${joint}`);
    return { shape: toJoint(shape.index ? shape : shape.setIndex([...Array(shape.attributes.position.count).keys()]), index), line };
  };
  const made = kind.parts(preset);
  const list = [];
  for (const some of Array.isArray(made) ? [made] : made) {
    list.push(...some.map(own));
    yield;
  }
  const lined = list.filter((each) => each.line).map((each) => each.shape.clone());
  const [some, rest] = halves(list.map((each) => each.shape));
  const first = merge(some);
  yield;
  const second = merge(rest);
  // Their ink lines are worked out already: joining the two halves is quick.
  const solid = mergeGeometries([first, second]);
  first.dispose();
  second.dispose();
  yield;
  shapes.set(`${preset} ${kind.name}`, { solid, line: merge(lined) });
}

/** What is half made. @type {Map<string, Generator>} */
const begun = new Map();

/** The next piece of a kind's shapes, if they are not there yet. */
function further(/** @type {Kind} */ kind, /** @type {QualityPreset} */ preset) {
  const key = `${preset} ${kind.name}`;
  if (shapes.has(key)) return;
  const work = begun.get(key) ?? making(kind, preset);
  begun.set(key, work);
  work.next();
  if (shapes.has(key)) begun.delete(key);
}

/** @param {Kind} kind @param {QualityPreset} preset */
function shapesOf(kind, preset) {
  const key = `${preset} ${kind.name}`;
  while (!shapes.has(key)) further(kind, preset);
  return shapes.get(key);
}

/** Steps a kind: up to three lists of parts, two halves of one shape, and the other. One that is not
 *  needed does nothing. */
const PIECES = 6;

/** What draws a figure: its animal, or the little one of it. */
const kindOf = (/** @type {Figure} */ { animal, little }) => (little && LITTLE_KINDS[animal]) || KINDS[animal];

/** The shapes of the level's families, made ahead. An entry may be a `Figure`, so that a little one is
 *  made ahead too.
 *  @param {QualityPreset} preset @param {readonly (import('../../contracts.js').Animal | Figure)[]} [animals] */
export const figureSteps = (preset, animals = ['rabbit', 'mole', 'hedgehog']) => animals
  .map((each) => kindOf(typeof each === 'string' ? { animal: each } : each))
  .filter(Boolean)
  .flatMap((kind) => Array.from({ length: PIECES }, () => () => { further(/** @type {Kind} */ (kind), preset); }));

/** A copy of one animal's shape whose vertices follow the bones from `first` on, `AWAY` under. */
function copy(geometry, first) {
  const own = geometry.clone();
  const joints = own.getAttribute('skinIndex').array;
  for (let i = 0; i < joints.length; i += 4) joints[i] += first;
  return own.translate(0, -AWAY, 0);
}

/** The bones of one animal, each at its place at rest. @param {Kind} kind */
function bonesOf(kind) {
  /** @type {import('./quad.js').Rig} */
  const rig = {};
  const bones = kind.joints.map(([name, parent, rest]) => {
    const bone = new Bone();
    bone.name = name;
    const under = parent ? rig[parent] : null;
    rig[name] = { bone, rest, parent: under ? under.rest : [0, 0, 0] };
    if (under) {
      bone.position.set(rest[0] - under.rest[0], rest[1] - under.rest[1], rest[2] - under.rest[2]);
      under.bone.add(bone);
    }
    return bone;
  });
  return { rig, bones };
}

/** @param {number} a the shorter way round */
const round = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/**
 * @param {readonly Figure[]} crew everybody of the level; Pip is not drawn here
 * @param {{ preset?: QualityPreset }} [options]
 */
export function createDrawing(crew, { preset = 'balanced' } = {}) {
  const object = new Group();
  object.name = 'animals';
  const who = crew.map((figure, id) => ({ figure, id, kind: kindOf(figure) }))
    .filter((each) => each.kind);
  /** @type {Bone[]} */
  const bones = [];
  const inverses = [];
  const byId = new Map();
  const parts = { solid: [], line: [] };

  for (const { figure, id, kind } of who) {
    const own = bonesOf(/** @type {Kind} */ (kind));
    const first = bones.length;
    bones.push(...own.bones);
    for (const [, , rest] of kind.joints) inverses.push(new Matrix4().makeTranslation(-rest[0], AWAY - rest[1], -rest[2]));
    const made = shapesOf(/** @type {Kind} */ (kind), preset);
    parts.solid.push(copy(made.solid, first));
    parts.line.push(copy(made.line, first));
    object.add(own.bones[0]);
    // Nobody is seen before it has a place.
    own.bones[0].scale.setScalar(0);
    byId.set(id, {
      kind,
      rig: own.rig,
      size: /** @type {Kind} */ (kind).size ?? (figure.little ? LITTLE : 1),
      seed: id * 2.39 + 0.7,
      /** @type {Pose|null} */
      pose: null,
      shown: { ...kind.neutral },
      from: { ...kind.neutral },
      target: { ...kind.neutral },
      blend: 1,
      tread: 0,
      step: 0,
      turned: 0,
    });
  }

  const geometries = [];
  let skeleton = null;
  if (who.length) {
    skeleton = new Skeleton(bones, inverses);
    for (const [which, material] of /** @type {const} */ ([['solid', plainMaterial], ['line', actorInk]])) {
      const geometry = mergeGeometries(parts[which], false);
      for (const each of parts[which]) each.dispose();
      geometries.push(geometry);
      const mesh = new SkinnedMesh(geometry, material);
      mesh.name = which === 'solid' ? 'animals' : 'animals ink';
      mesh.frustumCulled = false;
      if (which === 'solid') mesh.castShadow = true;
      else mesh.userData.ink = true;
      mesh.bind(skeleton, new Matrix4());
      object.add(mesh);
    }
  }

  let time = 0;
  let calm = false;
  /** Without `update` there is no clock to blend by. */
  let ticking = false;

  /** The numbers of this moment, and from them the joints. */
  function apply(p) {
    const { pose, shown, from, target, kind } = p;
    Object.assign(target, kind.neutral);
    kind.shape(target, pose, { t: time + p.seed, seed: p.seed, calm });
    if (pose.look && (pose.how === 'stand' || pose.how === 'peek')) {
      const yaw = round(Math.atan2(pose.look[0] - pose.x, pose.look[2] - pose.z) - pose.turn);
      const to = Math.max(-LOOK, Math.min(LOOK, yaw));
      if (kind.look) kind.look(target, to);
      else target.headYaw = to;
    }
    const mix = ease(0, 1, p.blend);
    for (const key in target) shown[key] = from[key] + (target[key] - from[key]) * mix;
    const ownFeet = mix < 1 && kind.between?.(shown, mix, from, target, calm);
    if (mix < 1 && !ownFeet && shown.flx !== undefined) {
      // A paw that has to move to its new place steps there, it does not slide.
      const bump = Math.sin(Math.PI * mix);
      for (const foot of FEET) {
        const far = Math.hypot(target[`${foot}x`] - from[`${foot}x`], target[`${foot}z`] - from[`${foot}z`]);
        shown[`${foot}y`] += Math.min(0.05, far * 0.6) * bump;
      }
    }
    if (p.tread > 0.01 && shown.flx !== undefined) {
      const wave = Math.sin(p.step);
      for (const [i, foot] of FEET.entries()) shown[`${foot}y`] += Math.max(0, i === 0 || i === 3 ? wave : -wave) * 0.045 * p.tread;
    }
    kind.bend(p.rig, shown);
    const root = p.rig.root.bone;
    root.position.set(pose.x, pose.y, pose.z);
    root.rotation.set(pose.tilt?.[0] ?? 0, pose.turn, pose.tilt?.[1] ?? 0, 'YXZ');
    root.scale.setScalar(p.size);
  }

  /** Start going over from what is shown now to what the next pose asks. */
  function begin(p) {
    Object.assign(p.from, p.shown);
    for (const key of WRAPS) if (p.from[key]) p.from[key] = round(p.from[key]);
    p.blend = 0;
  }

  return {
    object,
    /** @param {number} id @param {Pose} pose */
    set(id, pose) {
      const p = byId.get(id);
      if (!p) return;
      if (ticking && p.pose && p.pose.how !== pose.how) begin(p);
      p.pose = { ...pose };
      apply(p);
    },
    /** @param {number} dt seconds @param {boolean} still calm motion */
    update(dt, still) {
      ticking = true;
      calm = still;
      time += dt;
      for (const p of byId.values()) {
        const { pose } = p;
        if (!pose) continue;
        p.blend = Math.min(1, p.blend + dt / (p.kind.blend?.(p.from, p.target) ?? BLEND_S));
        const turned = dt > 0 ? Math.abs(round(pose.turn - p.turned)) / dt : 0;
        p.turned = pose.turn;
        const treads = pose.how === 'stand' && turned > TREADS;
        p.tread += ((treads ? 1 : 0) - p.tread) * Math.min(1, dt * 12);
        p.step += dt * 16;
        apply(p);
      }
    },
    dispose() {
      for (const geometry of geometries) geometry.dispose();
      skeleton?.dispose();
      object.clear();
    },
  };
}
