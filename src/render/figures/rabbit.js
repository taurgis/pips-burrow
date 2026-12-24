/**
 * @file The rabbit: long ears, a round rump with big hind feet and a white
 * scut. It bounds: the front paws come down one just after the other, then the
 * hind paws swing past them and come down together, ahead of where the front
 * ones stood (docs/research/animals.md). By itself it twitches its nose, turns
 * an ear and looks round. A family of rabbits that is together thumps.
 */

import { slab, ring } from '../engine/geo.js';
import {
  eyes, flat, INK, limb, part, soft3,
} from './parts.js';
import { clamp01 } from './motion.js';
import { bendQuad, jointsOf, legLength } from './quad.js';
import { neutralOf } from './quad-pose.js';
import { plan, shape } from './rabbit-pose.js';

const FUR = '#ffd9e4';
const PINK = '#ff8fb0';
const WHITE = '#fffaf2';

const SEG = {
  high: { rump: [12, 8], chest: [10, 7], head: [12, 8], ear: [7, 6], inner: [5, 4], tail: [7, 5], leg: [6, 4], paw: [6, 4], thigh: [6, 4], eye: [6, 4], glint: [4, 3], dot: [5, 3], extra: true },
  balanced: { rump: [9, 6], chest: [8, 5], head: [9, 7], ear: [6, 5], inner: [4, 3], tail: [5, 3], leg: [5, 3], paw: [5, 3], thigh: [5, 3], eye: [5, 3], glint: [3, 2], dot: [4, 2], extra: false },
  saver: { rump: [7, 5], chest: [6, 4], head: [8, 5], ear: [5, 4], inner: null, tail: [4, 3], leg: [4, 2], paw: [4, 3], thigh: null, eye: [4, 2], glint: null, dot: [4, 2], extra: false },
};

/** The pale front of the belly. */
const belly = [{ color: WHITE, w: (x, y, z) => clamp01((z - 0.13) * 14) * clamp01((0.34 - y) * 8) }];
const muzzle = [{ color: WHITE, w: (x, y, z) => clamp01((z - 0.28) * 20) * clamp01((0.54 - y) * 18) }];

/** In two lists, a step of loading each (kinds.js).
 *  @param {'high'|'balanced'|'saver'} preset
 * @yields {import('./parts.js').Part[]} */
function* parts(preset) {
  const seg = SEG[preset];
  const list = [
    part('rump', soft3([0, 0.285, -0.115], [0.215, 0.225, 0.215], seg.rump, FUR)),
    part('body', soft3([0, 0.285, 0.07], [0.165, 0.18, 0.165], seg.chest, FUR, belly)),
    part('head', soft3([0, 0.52, 0.165], [0.197, 0.175, 0.17], seg.head, FUR, muzzle)),
    part('tail', flat([0, 0.33, -0.335], [0.085, 0.085, 0.07], seg.tail, WHITE)),
    ...eyes([0.082, 0.552, 0.305], [0.045, 0.054, 0.033], seg.eye, seg.glint),
    part('nose', flat([0, 0.497, 0.343], [0.03, 0.022, 0.018], seg.dot, PINK), false),
  ];
  yield list.splice(0);
  for (const side of [-1, 1]) {
    const ear = side > 0 ? 'earL' : 'earR';
    const lean = [0, 0, -0.15 * side];
    list.push(part(ear, soft3([0.1 * side, 0.79, 0.1], [0.062, 0.165, 0.042], seg.ear, FUR, null, lean)));
    if (seg.inner) list.push(part(ear, flat([0.1 * side, 0.79, 0.13], [0.032, 0.12, 0.02], seg.inner, PINK, lean), false));
  }
  for (const foot of ['fl', 'fr', 'hl', 'hr']) {
    const hind = foot[0] === 'h';
    const [x, , z] = plan.paws[foot];
    list.push(limb(`leg_${foot}`, plan.hips[foot], legLength(plan, foot), hind ? 0.055 : 0.046, seg.leg, FUR, 0.3));
    list.push(part(`paw_${foot}`, flat([x, 0.036, z + (hind ? 0.045 : 0.012)], hind ? [0.065, 0.036, 0.12] : [0.055, 0.036, 0.072], seg.paw, WHITE)));
    if (hind && seg.thigh) list.push(part('rump', soft3([x * 0.86, 0.23, -0.12], [0.085, 0.12, 0.13], seg.thigh, FUR), false));
  }
  if (seg.extra) {
    // Cheeks, a front tooth and a mouth.
    for (const side of [-1, 1]) list.push(part('head', flat([0.12 * side, 0.478, 0.29], [0.042, 0.026, 0.022], seg.dot, PINK), false));
    list.push(part('nose', slab({ c: [0, 0.445, 0.327], size: [0.042, 0.042, 0.016] }, WHITE), false));
  } else if (preset === 'balanced') {
    list.push(part('nose', ring({ c: [0, 0.466, 0.335], radius: 0.022, tube: 0.006, seg: [3, 5], arc: Math.PI, rot: [0, 0, Math.PI] }, INK), false));
  }
  yield list;
}
/** @type {import('./kinds.js').Kind} */
export const rabbit = {
  name: 'rabbit',
  joints: jointsOf(plan),
  neutral: neutralOf(plan),
  parts,
  shape,
  bend: (rig, s) => bendQuad(plan, rig, s),
};
