/**
 * @file The bat: a soft little body, long ears, a pink nose, and dark wings that
 * it folds along its sides, elbows up. On the ground it goes on its wrists, in
 * its tunnel it hangs head down from the ceiling, and on the way down it opens
 * its wings and flutters. How it holds itself: bat-pose.js.
 */

import {
  BufferAttribute, BufferGeometry, CylinderGeometry, Euler, Quaternion, Vector3,
} from 'three';
import { blob, paint, soft } from '../engine/geo.js';
import {
  eyes, flat, limb, part, soft3,
} from './parts.js';
import { clamp01, ease } from './motion.js';
import { bendQuad, jointsOf, legLength } from './quad.js';
import {
  CAPE, FOLD, folded, neutral, plan, reach, shape, SHOULDER, turnHead, WING,
} from './bat-pose.js';

const FUR = '#9c7896';
const PALE = '#ecdbe4';
const SKIN = '#5c3f66';
const BONE = '#8a648a';
const PINK = '#f7a6c0';
const CLAW = '#fff3ea';

/** How long it takes to flip up to the ceiling, or to let itself fall. */
const FLIP_S = 0.6;
/** How far through going up it is round; what is left of the way goes straight up. */
const ROUND_BY = 0.8;
/** The numbers that turn it over and place its feet. All but `ry`, which lifts it. */
const ROUND = ['rpitch', 'rroll', 'rz', 'pivot', 'carry', 'pitch', 'yaw', 'roll', 'fwd', 'bob', ...['fl', 'fr', 'hl', 'hr'].flatMap((foot) => [`${foot}x`, `${foot}y`, `${foot}z`])];

const SEG = {
  high: { body: [11, 8], chest: [9, 7], head: [11, 8], snout: [7, 5], ear: [7, 6], inner: [5, 4], nose: [5, 3], leg: [5, 3], paw: [5, 3], eye: [6, 4], glint: [4, 3], tail: [6, 3], sides: 5, extra: true },
  balanced: { body: [8, 6], chest: [7, 5], head: [8, 6], snout: [5, 4], ear: [5, 4], inner: [4, 3], nose: [4, 2], leg: [4, 2], paw: [4, 2], eye: [5, 3], glint: [3, 2], tail: [5, 2], sides: 3, extra: true },
  saver: { body: [6, 4], chest: null, head: [7, 4], snout: [4, 3], ear: [5, 3], inner: null, nose: null, leg: [4, 2], paw: [4, 2], eye: [4, 2], glint: null, tail: null, sides: 3, extra: false },
};

const belly = [{ color: PALE, w: (x, y, z) => clamp01((0.25 - y) * 9) * clamp01((z + 0.01) * 12) }];

/** A leaf of an ear: broad low down and drawn to a point at the top. */
const point = (v, u) => {
  v.x *= u.y > 0 ? 1 - 0.85 * u.y ** 1.5 : 1;
};

/** A thin skin: each triangle of `faces` seen from both sides. */
function skin(faces, thick) {
  const positions = [];
  const normals = [];
  const a = new Vector3();
  const b = new Vector3();
  const n = new Vector3();
  for (const [p, q, r] of faces) {
    a.set(...q).sub(n.set(...p));
    b.set(...r).sub(n.set(...p));
    n.crossVectors(a, b).normalize();
    for (const [order, way] of /** @type {const} */ ([[[p, q, r], 1], [[p, r, q], -1]])) {
      for (const [x, y, z] of order) {
        positions.push(x + n.x * way * thick, y + n.y * way * thick, z + n.z * way * thick);
        normals.push(n.x * way, n.y * way, n.z * way);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(normals), 3));
  return paint(geometry, SKIN);
}

const UP = new Vector3(0, 1, 0);

/** A thin bone from `from` to `to`, an open tube. */
function bone(from, to, wide, sides) {
  const along = new Vector3(...to).sub(new Vector3(...from));
  const tube = new CylinderGeometry(wide * 0.55, wide, along.length(), sides, 1, true);
  tube.deleteAttribute('uv');
  tube.translate(0, along.length() / 2, 0);
  tube.applyQuaternion(new Quaternion().setFromUnitVectors(UP, along.normalize()));
  tube.translate(...from);
  return paint(tube, BONE);
}

const onSide = (side, [x, y, z]) => /** @type {[number, number, number]} */ ([
  side * (SHOULDER[0] + x), SHOULDER[1] + y, SHOULDER[2] + z,
]);

/** The open and the folded wing of one side. */
function wing(side, seg) {
  const name = side > 0 ? 'L' : 'R';
  const rim = WING.outline.map((at) => onSide(side, at));
  const middle = onSide(side, WING.middle);
  const shoulder = onSide(side, [0, 0, 0]);
  const open = skin(rim.map((at, i) => [middle, at, rim[(i + 1) % rim.length]]), 0.006);
  const [elbow, tip, rump, armpit] = [FOLD.elbow, FOLD.tip, FOLD.rump, FOLD.armpit].map((at) => onSide(side, at));
  const shut = skin([[shoulder, elbow, tip], [shoulder, tip, rump], [shoulder, rump, armpit]], 0.009);
  const hem = CAPE.outline.map((at) => onSide(side, at));
  const cape = skin(hem.map((at, i) => [onSide(side, CAPE.middle), at, hem[(i + 1) % hem.length]]), 0.007);
  const list = [
    part(`cape${name}`, cape, false),
    part(`cape${name}`, bone(shoulder, hem[2], 0.018, seg.sides)),
    part(`cape${name}`, bone(hem[2], hem[3], 0.015, seg.sides)),
    part(`wing${name}`, open, false),
    part(`wing${name}`, bone(shoulder, onSide(side, WING.wrist), 0.022, seg.sides)),
    part(`fold${name}`, shut, false),
    part(`fold${name}`, bone(shoulder, elbow, 0.028, seg.sides)),
    part(`fold${name}`, bone(elbow, tip, 0.022, seg.sides)),
  ];
  if (seg.extra) {
    for (const at of WING.tips) list.push(part(`wing${name}`, bone(onSide(side, WING.wrist), onSide(side, at), 0.012, seg.sides)));
    list.push(part(`fold${name}`, bone(elbow, rump, 0.012, seg.sides)));
  }
  return list;
}

/** Its ears and wings, on one side. */
function sideParts(side, seg) {
  const ear = side > 0 ? 'earL' : 'earR';
  const lean = [0.05, 0, -0.42 * side];
  const list = [part(ear, blob({ c: [0.125 * side, 0.515, 0.1], r: [0.092, 0.15, 0.034], seg: seg.ear, rot: lean, shape: point }, soft(FUR)))];
  if (seg.inner) list.push(part(ear, blob({ c: [0.125 * side, 0.505, 0.125], r: [0.056, 0.11, 0.017], seg: seg.inner, rot: lean, shape: point }, PINK), false));
  return [...list, ...wing(side, seg)];
}

/** In three lists, each a step of its own when a level loads.
 *  @param {'high'|'balanced'|'saver'} preset
 *  @yields {import('./parts.js').Part[]} */
function* parts(preset) {
  const seg = SEG[preset];
  const list = [
    part('body', soft3([0, 0.22, -0.06], [0.135, 0.128, 0.168], seg.body, FUR, belly)),
    part('head', soft3([0, 0.34, 0.14], [0.138, 0.128, 0.122], seg.head, FUR)),
    part('head', soft3([0, 0.312, 0.245], [0.068, 0.052, 0.048], seg.snout, PALE)),
    ...eyes([0.064, 0.364, 0.252], [0.03, 0.036, 0.022], seg.eye, seg.glint),
  ];
  if (seg.chest) list.push(part('body', soft3([0, 0.235, 0.045], [0.118, 0.115, 0.115], seg.chest, FUR, belly)));
  if (seg.nose) list.push(part('nose', flat([0, 0.33, 0.293], [0.027, 0.02, 0.016], seg.nose, PINK), false));
  if (seg.tail) list.push(part('tail', flat([0, 0.165, -0.23], [0.072, 0.016, 0.072], seg.tail, SKIN, [-0.35, 0, 0]), false));
  yield list;
  yield [-1, 1].flatMap((side) => sideParts(side, seg));
  const legs = [];
  for (const foot of ['fl', 'fr', 'hl', 'hr']) {
    const front = foot[0] === 'f';
    const [x, , z] = plan.paws[foot];
    legs.push(limb(`leg_${foot}`, plan.hips[foot], legLength(plan, foot), front ? 0.03 : 0.036, seg.leg, front ? BONE : FUR));
    legs.push(part(`paw_${foot}`, flat([x, 0.022, z + 0.014], [0.032, 0.022, 0.048], seg.paw, PINK)));
    // The thumb, with which it grips and climbs.
    if (front && seg.extra) legs.push(part(`paw_${foot}`, flat([x, 0.02, z + 0.064], [0.011, 0.014, 0.022], seg.paw, CLAW), false));
  }
  yield legs;
}

const euler = new Euler();

/** @param {import('./quad.js').Rig} rig @param {Record<string, number>} s */
function bend(rig, s) {
  bendQuad(plan, rig, s);
  for (const [name, side, open] of /** @type {const} */ ([['L', 1, s.wingL], ['R', -1, s.wingR]])) {
    const spread = rig[`wing${name}`].bone;
    spread.quaternion.setFromEuler(euler.set(s.wingPitch, -side * s.sweep, side * s.flap, 'YXZ'));
    const much = clamp01(open) * s.span;
    spread.scale.set(much, much, much * s.chord);
    rig[`fold${name}`].bone.scale.setScalar(folded(open) * (1 - s.cape));
    rig[`cape${name}`].bone.scale.setScalar(folded(open) * s.cape);
  }
}

/**
 * On the way to or from the ceiling it beats its wings once, so that it does not
 * just turn over. It folds its ears along its back and draws its head in, which
 * keeps them in its own column while it goes round.
 */
function between(s, mix, from, target, calm) {
  const turns = Math.abs(target.hang - from.hang);
  if (turns < 0.5) return false;
  // On the way up it is round, and its wings are in again, before it is there: its
  // feet and its wrists come to their hold from below and then stay.
  const up = target.hang > from.hang;
  const done = up ? clamp01(mix / ROUND_BY) : mix;
  if (up) for (const key of ROUND) s[key] = from[key] + (target[key] - from[key]) * ease(0, 1, done);
  const over = Math.sin(Math.PI * done);
  s.earBack += 1.3 * over;
  s.headDrop += 0.05 * over;
  s.headFwd -= 0.04 * over;
  if (calm) return up;
  const open = 0.55 * over;
  s.wingL = Math.max(s.wingL, open);
  s.wingR = Math.max(s.wingR, open);
  s.flap = 0.35 + Math.sin(done * Math.PI * 2) * 0.6 * over;
  reach(s);
  // A paw lifted to step would swing sideways once it hangs.
  return up;
}

/** @type {import('./kinds.js').Kind} */
export const bat = {
  name: 'bat',
  joints: [...jointsOf(plan), ...['L', 'R'].flatMap((name) => {
    const x = name === 'L' ? SHOULDER[0] : -SHOULDER[0];
    const at = /** @type {[number, number, number]} */ ([x, SHOULDER[1], SHOULDER[2]]);
    return /** @type {[string, string, [number, number, number]][]} */ (['wing', 'fold', 'cape'].map((kind) => [`${kind}${name}`, 'body', at]));
  })],
  neutral: neutral(),
  parts,
  shape,
  bend,
  look: turnHead,
  blend: (from, target) => (Math.abs(target.hang - from.hang) < 0.5 ? undefined : FLIP_S),
  between,
};
