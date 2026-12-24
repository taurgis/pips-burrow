/**
 * @file The red squirrel: small and light, big eyes, ears with tufts, long hind
 * feet and a bushy tail as big as itself that curls up over its back. It runs in
 * leaps with that tail behind it and sits up with its paws together
 * (docs/research/animals.md).
 */

import { bendChain } from './chain-bend.js';
import {
  eyes, flat, limb, part, soft3,
} from './parts.js';
import { clamp01 } from './motion.js';
import { bendQuad, jointsOf, legLength } from './quad.js';
import { neutralOf } from './quad-pose.js';
import { extras, plan, shape } from './squirrel-pose.js';

const FUR = '#d9602a';
const DARK = '#a2421a';
/** The tufts of its ears, dark so that they show against the tail. */
const TUFT = '#5f2410';
const BUSH = '#e47b36';
const TIP = '#f29a54';
const CREAM = '#fff0d8';
const PINK = '#c8556a';

const SEG = {
  high: { rump: [10, 7], chest: [8, 6], head: [11, 8], muzzle: [6, 4], ear: [5, 4], tuft: [4, 3], tail: [9, 6], thigh: [6, 4], leg: [5, 3], paw: [5, 3], eye: [6, 4], glint: [4, 3], dot: [5, 3] },
  balanced: { rump: [8, 5], chest: [6, 4], head: [8, 6], muzzle: [5, 3], ear: [4, 3], tuft: [3, 2], tail: [7, 5], thigh: [4, 3], leg: [4, 2], paw: [4, 2], eye: [4, 3], glint: [3, 2], dot: [4, 2] },
  saver: { rump: [6, 4], chest: [5, 3], head: [7, 5], muzzle: [4, 2], ear: [4, 2], tuft: null, tail: [5, 4], thigh: null, leg: [3, 2], paw: [4, 2], eye: [4, 2], glint: null, dot: [3, 2] },
};

const belly = [{ color: CREAM, w: (x, y, z) => clamp01((z - 0.085) * 16) * clamp01((0.34 - y) * 10) }];
const muzzle = [{ color: CREAM, w: (x, y, z) => clamp01((z - 0.22) * 18) * clamp01((0.455 - y) * 20) }];

/** The pieces of the bushy tail: joint, middle, half sizes, colour and lean. */
const TAIL = [
  ['tail', [0, 0.315, -0.265], [0.082, 0.13, 0.08], BUSH, [-0.42, 0, 0]],
  ['tail2', [0, 0.475, -0.318], [0.112, 0.135, 0.104], BUSH, [-0.06, 0, 0]],
  ['tail2', [0, 0.578, -0.312], [0.122, 0.105, 0.112], BUSH, null],
  ['tail3', [0, 0.678, -0.262], [0.112, 0.1, 0.11], BUSH, [0.45, 0, 0]],
  ['tail3', [0, 0.722, -0.172], [0.078, 0.072, 0.09], TIP, [1.1, 0, 0]],
];

/** In two lists, a step of loading each (kinds.js).
 *  @param {'high'|'balanced'|'saver'} preset
 * @yields {import('./parts.js').Part[]} */
function* parts(preset) {
  const seg = SEG[preset];
  const list = [
    part('rump', soft3([0, 0.235, -0.085], [0.148, 0.155, 0.158], seg.rump, FUR)),
    part('body', soft3([0, 0.275, 0.04], [0.118, 0.142, 0.118], seg.chest, FUR, belly)),
    part('head', soft3([0, 0.452, 0.152], [0.145, 0.134, 0.132], seg.head, FUR, muzzle)),
    part('head', flat([0, 0.422, 0.262], [0.068, 0.052, 0.052], seg.muzzle, CREAM)),
    ...eyes([0.074, 0.482, 0.257], [0.036, 0.043, 0.028], seg.eye, seg.glint),
    part('nose', flat([0, 0.447, 0.312], [0.027, 0.02, 0.018], seg.dot, PINK), false),
  ];
  for (const side of [-1, 1]) {
    const ear = side > 0 ? 'earL' : 'earR';
    const lean = [0, 0, -0.34 * side];
    list.push(part(ear, soft3([0.102 * side, 0.597, 0.116], [0.038, 0.078, 0.028], seg.ear, FUR, null, lean)));
    if (seg.tuft) list.push(part(ear, flat([0.13 * side, 0.674, 0.112], [0.02, 0.054, 0.018], seg.tuft, TUFT, lean)));
  }
  // One flat colour: a shade of its own per piece would stripe the tail.
  for (const [joint, at, size, colour, rot] of TAIL) list.push(part(joint, flat(at, size, seg.tail, colour, rot)));
  yield list;
  /** @type {import('./parts.js').Part[]} */
  const legs = [];
  for (const foot of ['fl', 'fr', 'hl', 'hr']) {
    const hind = foot[0] === 'h';
    const [x, , z] = plan.paws[foot];
    legs.push(limb(`leg_${foot}`, plan.hips[foot], legLength(plan, foot), hind ? 0.045 : 0.034, seg.leg, FUR, 0.3));
    legs.push(part(`paw_${foot}`, flat([x, 0.027, z + (hind ? 0.042 : 0.012)], hind ? [0.048, 0.027, 0.095] : [0.038, 0.027, 0.052], seg.paw, hind ? FUR : DARK)));
    if (hind && seg.thigh) legs.push(part('rump', soft3([x * 0.84, 0.19, -0.09], [0.064, 0.09, 0.105], seg.thigh, FUR), false));
  }
  yield legs;
}

/** @type {import('./kinds.js').Kind} */
export const squirrel = {
  name: 'squirrel',
  joints: [...jointsOf(plan), ...extras.joints],
  neutral: {
    ...neutralOf(plan), lean: 0, bend: 0, curl: 0, sway: 0, sleek: 0,
  },
  parts,
  shape,
  bend: (rig, s) => {
    bendQuad(plan, rig, s);
    bendChain(extras, rig, s);
  },
};
