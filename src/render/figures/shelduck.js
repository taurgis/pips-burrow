/**
 * @file The shelduck: a white body with a chestnut band round the breast, a dark
 * green head, a red bill with a knob, and pink legs with webbed feet
 * (docs/research/animals.md). It waddles, flutters down with open wings and
 * shakes its tail.
 */

import { Quaternion, Vector3 } from 'three';
import { blob, ring } from '../engine/geo.js';
import {
  eyes, flat, part, soft3,
} from './parts.js';
import { clamp01 } from './motion.js';
import {
  frames, JOINTS, LEG, neutral, shape,
} from './shelduck-pose.js';

const WHITE = '#fbf8f0';
const CHESTNUT = '#b9602f';
const GREEN = '#1f6b50';
const BLACK = '#2b3336';
const RED = '#ef4a55';
const PINK = '#ff9aa6';

const SEG = {
  high: { body: [11, 8], breast: [9, 6], neck: [7, 6], head: [10, 7], bill: [7, 5], wing: [7, 6], stripe: [5, 3], patch: [4, 3], tail: [6, 4], leg: [5, 4], foot: [6, 4], toe: [4, 3], eye: [6, 4], glint: [4, 3], rim: [3, 8], dot: [5, 3] },
  balanced: { body: [10, 8], breast: [8, 5], neck: [5, 4], head: [8, 6], bill: [5, 4], wing: [5, 4], stripe: [4, 2], patch: null, tail: [4, 3], leg: [4, 2], foot: [5, 3], toe: null, eye: [4, 3], glint: [3, 2], rim: [3, 6], dot: [4, 2] },
  saver: { body: [8, 6], breast: null, neck: [4, 3], head: [7, 4], bill: [4, 3], wing: [5, 3], stripe: [3, 2], patch: null, tail: [4, 2], leg: [3, 2], foot: [4, 2], toe: null, eye: [4, 2], glint: null, rim: null, dot: null },
};

/** The chestnut band round the breast, the dark stripe down the belly and the dark of the back. */
const band = (x, y, z) => clamp01((z - 0.035) * 28) * clamp01((0.165 - z) * 28) * clamp01((0.47 - y) * 20);
const coat = [
  { color: CHESTNUT, w: band },
  { color: BLACK, w: (x, y, z) => clamp01((y - 0.415) * 24) * clamp01((Math.abs(x) - 0.055) * 26) * clamp01((0.02 - z) * 14) },
  { color: BLACK, w: (x, y) => clamp01((0.2 - y) * 30) * clamp01((0.055 - Math.abs(x)) * 40) },
];
const white = (c, r, seg, masks, rot = null) => blob({ c, r, seg, rot }, { dark: '#dcd9d2', light: WHITE, masks });

const restOf = (name) => JOINTS.find(([each]) => each === name)[2];

/** A thin piece of a leg, built straight down from its joint so that the joint can aim it. */
function shank(joint, long, wide, seg, colour) {
  const [x, y, z] = restOf(joint);
  return part(joint, flat([x, y - long / 2, z], [wide, long * 0.56, wide], seg, colour));
}

/** In three lists, a step of loading each (kinds.js).
 *  @param {'high'|'balanced'|'saver'} preset
 * @yields {import('./parts.js').Part[]} */
function* parts(preset) {
  const seg = SEG[preset];
  const list = [
    part('body', white([0, 0.31, -0.06], [0.165, 0.152, 0.21], seg.body, coat)),
    part('head', white([0, 0.48, 0.13], [0.068, 0.105, 0.07], seg.neck, [{ color: GREEN, w: (x, y) => clamp01((y - 0.47) * 30) }], [0.25, 0, 0])),
    part('head', soft3([0, 0.625, 0.175], [0.112, 0.108, 0.115], seg.head, GREEN)),
    part('nose', flat([0, 0.572, 0.305], [0.052, 0.027, 0.066], seg.bill, RED, [0.12, 0, 0])),
    part('tail', white([0, 0.338, -0.29], [0.052, 0.034, 0.078], seg.tail, [{ color: BLACK, w: (x, y, z) => clamp01((-0.32 - z) * 40) }])),
    ...eyes([0.076, 0.642, 0.254], [0.027, 0.031, 0.022], seg.eye, seg.glint),
  ];
  if (seg.breast) list.push(part('body', white([0, 0.32, 0.065], [0.14, 0.14, 0.115], seg.breast, coat)));
  if (seg.dot) list.push(part('nose', flat([0, 0.612, 0.282], [0.026, 0.028, 0.026], seg.dot, RED)));
  if (seg.rim) {
    // A pale ring round each eye, so that it shows on the dark head.
    for (const side of [-1, 1]) list.push(part('eyes', ring({ c: [0.076 * side, 0.642, 0.272], radius: 0.035, tube: 0.008, seg: seg.rim, rot: [0, 0.45 * side, 0] }, WHITE), false));
  }
  yield list;
  /** @type {import('./parts.js').Part[]} */
  const wings = [];
  // A wing: white, a black stripe along the shoulder, black flight feathers that reach to the tail, and a
  // chestnut patch before them.
  for (const [name, side] of [['wingL', 1], ['wingR', -1]]) {
    wings.push(part(name, white([0.148 * side, 0.36, -0.055], [0.042, 0.078, 0.145], seg.wing, [], [-0.06, 0, 0])));
    wings.push(part(name, flat([0.15 * side, 0.414, -0.085], [0.034, 0.026, 0.115], seg.stripe, BLACK, [-0.04, 0, 0])));
    wings.push(part(name, flat([0.138 * side, 0.36, -0.178], [0.03, 0.042, 0.082], seg.stripe, BLACK, [0.12, 0, 0])));
    if (seg.patch) wings.push(part(name, flat([0.172 * side, 0.338, -0.095], [0.024, 0.032, 0.062], seg.patch, CHESTNUT, [-0.06, 0, 0]), false));
  }
  yield wings;
  /** @type {import('./parts.js').Part[]} */
  const legs = [];
  for (const letter of ['l', 'r']) {
    const [x, , z] = restOf(`paw_${letter}`);
    legs.push(shank(`leg_${letter}`, LEG.thigh, 0.03, seg.leg, WHITE));
    legs.push(shank(`shin_${letter}`, LEG.shin, 0.022, seg.leg, PINK));
    // A webbed foot: a flat fan with three toes.
    legs.push(part(`paw_${letter}`, flat([x, 0.014, z + 0.04], [0.056, 0.014, 0.062], seg.foot, PINK)));
    if (seg.toe) {
      for (const turn of [-0.55, 0, 0.55]) {
        legs.push(part(`paw_${letter}`, flat([x + Math.sin(turn) * 0.058, 0.013, z + 0.04 + Math.cos(turn) * 0.052], [0.013, 0.013, 0.03], seg.toe, PINK, [0, turn, 0])));
      }
    }
  }
  yield legs;
}

const AXES = { x: new Vector3(1, 0, 0), y: new Vector3(0, 1, 0), z: new Vector3(0, 0, 1) };
const DOWN = new Vector3(0, -1, 0);
const one = new Quaternion();
const way = new Vector3();
/** @param {import('./quad.js').Rig} rig @param {Record<string, number>} s */
function bend(rig, s) {
  const all = frames(s);
  for (const [name] of JOINTS) {
    if (name === 'root') continue;
    const { bone, rest, parent } = rig[name];
    const { move = [0, 0, 0], turns = [], aim, size = [1, 1, 1] } = all[name] ?? {};
    bone.position.set(rest[0] - parent[0] + move[0], rest[1] - parent[1] + move[1], rest[2] - parent[2] + move[2]);
    bone.quaternion.identity();
    for (const [axis, angle] of turns) bone.quaternion.premultiply(one.setFromAxisAngle(AXES[axis], angle));
    // A piece of a leg is built pointing down: turn it from there to where it has to point.
    if (aim) bone.quaternion.setFromUnitVectors(DOWN, way.set(...aim).normalize());
    bone.scale.set(...size);
  }
  rig.body.bone.scale.set(1 + s.squash * 0.35, 1 - s.squash, 1 + s.squash * 0.25);
  rig.eyes.bone.scale.set(1, Math.max(0.08, s.eyes), 1);
}

/** @type {import('./kinds.js').Kind} */
export const shelduck = {
  name: 'shelduck',
  joints: JOINTS,
  neutral: { ...neutral, footL: 0, footR: 0 },
  parts,
  shape,
  bend,
};
