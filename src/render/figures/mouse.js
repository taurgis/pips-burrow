/**
 * @file The wood mouse: small, sandy brown over white, very big round ears with
 * pink inside, big black eyes, whiskers, pink hands and a tail as long as its
 * body (docs/research/animals.md). It bounds, washes its whiskers and waves.
 */

import { tube } from '../engine/geo.js';
import {
  eyes, flat, INK, limb, part, soft3,
} from './parts.js';
import { clamp01 } from './motion.js';
import { bendQuad, jointsOf, legLength } from './quad.js';
import { neutral, plan, shape } from './mouse-pose.js';

const FUR = '#d99548';
const PINK = '#ff93a8';
const SKIN = '#ffb9b4';
const WHITE = '#fff6e8';

const SEG = {
  high: { rump: [11, 8], chest: [9, 6], head: [11, 8], snout: [8, 5], ear: [9, 5], inner: [7, 4], nose: [6, 3], eye: [6, 4], glint: [4, 3], leg: [5, 3], paw: [5, 3], whiskers: 2, tail: [5, 4], thigh: [7, 5] },
  balanced: { rump: [8, 6], chest: [7, 4], head: [8, 6], snout: [6, 4], ear: [8, 3], inner: [6, 2], nose: [4, 2], eye: [5, 3], glint: [3, 2], leg: [4, 2], paw: [4, 2], whiskers: 2, tail: [4, 3], thigh: [5, 3] },
  saver: { rump: [7, 4], chest: [5, 3], head: [7, 4], snout: [5, 3], ear: [7, 3], inner: [5, 2], nose: [4, 2], eye: [4, 2], glint: null, leg: [3, 2], paw: [4, 2], whiskers: 0, tail: [3, 3], thigh: null },
};

const belly = [{ color: WHITE, w: (x, y, z) => clamp01((0.15 - y) * 14) * clamp01((z + 0.14) * 8) }];
const muzzle = [{ color: WHITE, w: (x, y, z) => clamp01((0.235 - y) * 24) * clamp01((z - 0.14) * 14) }];

/** A piece of the tail, thinner towards its end. */
const length = (path, from, to, [steps, sides]) => tube({
  path, steps, sides, radius: (t) => from + (to - from) * t, color: (t, a, out) => out.set(SKIN),
});

/** In three lists, a step of loading each (kinds.js).
 *  @param {'high'|'balanced'|'saver'} preset
 * @yields {import('./parts.js').Part[]} */
function* parts(preset) {
  const seg = SEG[preset];
  const list = [
    part('body', soft3([0, 0.18, -0.11], [0.15, 0.148, 0.152], seg.rump, FUR, belly)),
    part('body', soft3([0, 0.18, 0.02], [0.12, 0.128, 0.13], seg.chest, FUR, belly)),
    part('head', soft3([0, 0.268, 0.13], [0.124, 0.112, 0.118], seg.head, FUR, muzzle)),
    part('head', soft3([0, 0.246, 0.228], [0.068, 0.056, 0.074], seg.snout, WHITE)),
    part('nose', flat([0, 0.252, 0.3], [0.028, 0.024, 0.02], seg.nose, PINK)),
    ...eyes([0.064, 0.298, 0.218], [0.032, 0.038, 0.025], seg.eye, seg.glint),
  ];
  yield list;
  const fine = [
    part('tail', length([[0, 0.17, -0.22], [0, 0.1, -0.31], [0, 0.085, -0.355]], 0.021, 0.017, seg.tail)),
    part('tail2', length([[0, 0.085, -0.355], [0, 0.11, -0.405], [0, 0.19, -0.415], [0.015, 0.25, -0.39]], 0.017, 0.01, seg.tail)),
  ];
  for (const side of [-1, 1]) {
    const ear = side > 0 ? 'earL' : 'earR';
    fine.push(part(ear, soft3([0.11 * side, 0.392, 0.085], [0.084, 0.086, 0.022], seg.ear, FUR, null, [0, 0.22 * side, -0.1 * side])));
    fine.push(part(ear, flat([0.11 * side, 0.388, 0.106], [0.06, 0.062, 0.01], seg.inner, PINK, [0, 0.22 * side, -0.1 * side]), false));
    for (let i = 0; i < seg.whiskers; i += 1) {
      const tip = [0.15 * side, 0.262 - i * 0.027, 0.235];
      fine.push(part('nose', tube({
        path: [[0.03 * side, 0.245 - i * 0.008, 0.28], [0.095 * side, 0.258 - i * 0.02, 0.27], tip],
        steps: 3, sides: 3, radius: () => 0.0035, color: (t, a, out) => out.set(INK),
      }), false));
    }
  }
  yield fine;
  const feet = [];
  for (const foot of ['fl', 'fr', 'hl', 'hr']) {
    const hind = foot[0] === 'h';
    const [x, , z] = plan.paws[foot];
    feet.push(limb(`leg_${foot}`, plan.hips[foot], legLength(plan, foot), hind ? 0.04 : 0.032, seg.leg, FUR, 0.3));
    feet.push(part(`paw_${foot}`, flat([x, 0.022, z + (hind ? 0.035 : 0.01)], hind ? [0.035, 0.022, 0.082] : [0.032, 0.024, 0.042], seg.paw, SKIN)));
    if (hind && seg.thigh) feet.push(part('body', soft3([x * 0.95, 0.15, -0.11], [0.062, 0.085, 0.092], seg.thigh, FUR), false));
  }
  yield feet;
}

/** Everything of a four-legged animal, then the far half of the tail. */
function bend(rig, s) {
  bendQuad(plan, rig, s);
  rig.tail2.bone.rotation.set(s.tipPitch, s.tipYaw, 0, 'YXZ');
}

/** @type {import('./kinds.js').Kind} */
export const mouse = {
  name: 'mouse',
  joints: [...jointsOf(plan), ['tail2', 'tail', [0, 0.085, -0.355]]],
  neutral: neutral(),
  parts,
  shape,
  bend,
};
