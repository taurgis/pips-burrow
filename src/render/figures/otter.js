/**
 * @file The otter: long and sleek, a broad flat head with small ears, a pale
 * throat, whiskers, webbed feet and a thick tail that tapers to the ground. It
 * lopes with a round back, stands up to look round and slides down the hill on
 * its belly (docs/research/animals.md).
 */

import { blob, slab } from '../engine/geo.js';
import { bendChain } from './chain-bend.js';
import {
  eyes, flat, INK, limb, part, soft3,
} from './parts.js';
import { clamp01 } from './motion.js';
import { bendQuad, jointsOf, legLength } from './quad.js';
import { neutralOf } from './quad-pose.js';
import { extras, plan, shape } from './otter-pose.js';

const FUR = '#8a5a38';
/** The fur of the long body, between the lit and the shaded side of the head. */
const BACK = '#7f5233';
const DARK = '#5e3a24';
const PALE = '#f3ddba';
const NOSE = '#3a2a2a';

const SEG = {
  high: { body: [10, 7], head: [11, 8], muzzle: [8, 5], ear: [5, 3], tail: [7, 5], leg: [5, 3], paw: [5, 3], eye: [6, 4], glint: [4, 3], dot: [5, 3], whiskers: 3 },
  balanced: { body: [8, 5], head: [8, 5], muzzle: [5, 3], ear: [4, 2], tail: [5, 3], leg: [4, 2], paw: [4, 2], eye: [4, 3], glint: [3, 2], dot: [4, 2], whiskers: 2 },
  saver: { body: [6, 4], head: [7, 4], muzzle: [4, 2], ear: null, tail: [4, 3], leg: [3, 2], paw: [4, 2], eye: [4, 2], glint: null, dot: [3, 2], whiskers: 0 },
};

/** The pale throat and chest. */
const chest = [{ color: PALE, w: (x, y, z) => clamp01((z - 0.11) * 14) * clamp01((0.34 - y) * 12) }];
const throat = [{ color: PALE, w: (x, y, z) => clamp01((z - 0.17) * 14) * clamp01((0.4 - y) * 16) }];
const chin = [{ color: PALE, w: (x, y, z) => clamp01((z - 0.22) * 9) * clamp01((0.415 - y) * 24) }];

/** A piece of the long body: the fur, with its pale patch. */
const coat = (c, r, seg, masks) => blob({ c, r, seg }, { dark: BACK, light: BACK, masks });

/** @param {'high'|'balanced'|'saver'} preset @returns {import('./parts.js').Part[]} */
function parts(preset) {
  const seg = SEG[preset];
  const list = [
    // One colour from end to end: a shade of its own per piece would ring the long body.
    part('body', coat([0, 0.232, 0.07], [0.132, 0.14, 0.15], seg.body, chest)),
    // No line of its own: it only fills the back between the two, and its line would ring the body.
    part('mid', flat([0, 0.218, -0.035], [0.133, 0.135, 0.13], seg.body, BACK), false),
    part('rump', flat([0, 0.212, -0.135], [0.14, 0.135, 0.135], seg.body, BACK)),
    part('head', coat([0, 0.34, 0.165], [0.105, 0.122, 0.11], seg.body, throat)),
    part('head', soft3([0, 0.44, 0.232], [0.148, 0.112, 0.132], seg.head, FUR, chin)),
    part('head', soft3([0, 0.405, 0.335], [0.1, 0.058, 0.066], seg.muzzle, PALE)),
    part('nose', flat([0, 0.43, 0.398], [0.038, 0.027, 0.024], seg.dot, NOSE)),
    ...eyes([0.074, 0.475, 0.327], [0.028, 0.032, 0.022], seg.eye, seg.glint),
    part('tail', flat([0.012, 0.165, -0.26], [0.078, 0.068, 0.105], seg.tail, BACK, [-0.55, -0.2, 0])),
    part('tail2', flat([0.052, 0.108, -0.322], [0.062, 0.052, 0.09], seg.tail, BACK, [-0.4, -0.8, 0])),
    part('tail3', flat([0.11, 0.07, -0.333], [0.072, 0.036, 0.044], seg.tail, DARK, [0, 0.2, -0.2])),
  ];
  for (const side of [-1, 1]) {
    if (seg.ear) list.push(part(side > 0 ? 'earL' : 'earR', soft3([0.124 * side, 0.515, 0.2], [0.04, 0.042, 0.026], seg.ear, DARK)));
    for (let i = 0; i < seg.whiskers; i += 1) {
      const rise = (i - (seg.whiskers - 1) / 2) * 0.3;
      list.push(part('nose', slab({ c: [0.108 * side, 0.4 + rise * 0.06, 0.362], size: [0.064, 0.006, 0.006], rot: [0, -0.25 * side, rise * side] }, INK), false));
    }
  }
  for (const foot of ['fl', 'fr', 'hl', 'hr']) {
    const hind = foot[0] === 'h';
    const [x, , z] = plan.paws[foot];
    list.push(limb(`leg_${foot}`, plan.hips[foot], legLength(plan, foot), hind ? 0.052 : 0.044, seg.leg, FUR, 0.3));
    // Broad webbed feet.
    list.push(part(`paw_${foot}`, flat([x, 0.024, z + 0.018], hind ? [0.066, 0.024, 0.072] : [0.056, 0.024, 0.058], seg.paw, DARK)));
  }
  return list;
}

/** @type {import('./kinds.js').Kind} */
export const otter = {
  name: 'otter',
  joints: [...jointsOf(plan), ...extras.joints],
  neutral: {
    ...neutralOf(plan), arch: 0.12, lean: 0, bend: 0, sway: 0,
  },
  parts,
  shape,
  bend: (rig, s) => {
    bendQuad(plan, rig, s);
    bendChain(extras, rig, s);
  },
};
