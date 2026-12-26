/**
 * @file The mole: a long velvet body close to the ground, a big pink nose, and
 * huge pink digging hands turned out to the sides. It walks with its diagonal
 * legs together, on the thumb side of its hands (docs/research/animals.md), and
 * turns round with a somersault. By itself it sniffs with its nose up.
 */

import { ring } from '../engine/geo.js';
import {
  eyes, flat, INK, limb, part, soft3,
} from './parts.js';
import { clamp01 } from './motion.js';
import { bendQuad, jointsOf, legLength } from './quad.js';
import { neutralOf } from './quad-pose.js';
import { plan, shape } from './mole-pose.js';

const FUR = '#444a9e';
const PALE = '#9aa0dd';
const PINK = '#ffa7b5';
const NOSE = '#ff6f91';
const CLAW = '#fff3ea';

const SEG = {
  high: { body: [12, 9], head: [12, 8], snout: [8, 6], nose: [8, 5], leg: [6, 4], hand: [8, 5], claw: [5, 3], claws: 3, paw: [6, 4], eye: [6, 4], glint: [4, 3], rim: [4, 10], tail: [5, 3] },
  balanced: { body: [9, 7], head: [9, 7], snout: [6, 4], nose: [6, 4], leg: [5, 3], hand: [6, 4], claw: [4, 2], claws: 3, paw: [5, 3], eye: [5, 3], glint: [3, 2], rim: [3, 6], tail: [4, 2] },
  saver: { body: [8, 5], head: [8, 5], snout: [5, 3], nose: [5, 3], leg: [4, 2], hand: [6, 3], claw: [4, 2], claws: 2, paw: [4, 2], eye: [4, 2], glint: null, rim: null, tail: null },
};

const pale = [{ color: PALE, w: (x, y, z) => clamp01((0.22 - y) * 10) * clamp01((z + 0.22) * 6) }];
const chin = [{ color: PALE, w: (x, y, z) => clamp01((z - 0.2) * 12) * clamp01((0.34 - y) * 14) }];

/** In two lists, a step of loading each (kinds.js).
 *  @param {'high'|'balanced'|'saver'} preset
 * @yields {import('./parts.js').Part[]} */
function* parts(preset) {
  const seg = SEG[preset];
  const list = [
    part('body', soft3([0, 0.275, -0.08], [0.245, 0.235, 0.3], seg.body, FUR, pale)),
    part('head', soft3([0, 0.325, 0.15], [0.18, 0.168, 0.17], seg.head, FUR, chin)),
    part('head', soft3([0, 0.29, 0.29], [0.095, 0.075, 0.09], seg.snout, PALE)),
    part('nose', flat([0, 0.305, 0.375], [0.058, 0.046, 0.042], seg.nose, NOSE)),
    ...eyes([0.078, 0.392, 0.288], [0.031, 0.036, 0.024], seg.eye, seg.glint),
  ];
  if (seg.tail) list.push(part('tail', flat([0, 0.355, -0.37], [0.028, 0.07, 0.028], seg.tail, PINK, [-0.45, 0, 0])));
  if (seg.rim) {
    // Round rims about the little eyes.
    for (const side of [-1, 1]) {
      list.push(part('eyes', ring({ c: [0.078 * side, 0.392, 0.305], radius: 0.05, tube: 0.01, seg: seg.rim }, INK), false));
    }
  }
  yield list.splice(0);
  for (const foot of ['fl', 'fr', 'hl', 'hr']) {
    const front = foot[0] === 'f';
    const [x, , z] = plan.paws[foot];
    const side = Math.sign(x);
    list.push(limb(`leg_${foot}`, plan.hips[foot], legLength(plan, foot), front ? 0.07 : 0.055, seg.leg, FUR, 0.3));
    if (!front) {
      list.push(part(`paw_${foot}`, flat([x, 0.032, z + 0.015], [0.055, 0.032, 0.08], seg.paw, PINK)));
      continue;
    }
    // A broad hand, its palm turned out, with claws along its front edge.
    const turned = 0.6 * side;
    list.push(part(`paw_${foot}`, flat([x + 0.01 * side, 0.036, z + 0.005], [0.1, 0.036, 0.082], seg.hand, PINK, [0, turned, 0])));
    for (let i = 0; i < seg.claws; i += 1) {
      const a = turned + ((i - (seg.claws - 1) / 2) * 0.55);
      list.push(part(`paw_${foot}`, flat([x + 0.01 * side + Math.sin(a) * 0.095, 0.028, z + 0.005 + Math.cos(a) * 0.078], [0.019, 0.022, 0.04], seg.claw, CLAW, [0, a, 0]), preset !== 'saver'));
    }
  }
  yield list;
}
/** @type {import('./kinds.js').Kind} */
export const mole = {
  name: 'mole',
  joints: jointsOf(plan),
  neutral: neutralOf(plan),
  parts,
  shape,
  bend: (rig, s) => bendQuad(plan, rig, s),
};
