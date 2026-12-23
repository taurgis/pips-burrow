/**
 * @file A plain round animal for whoever has no file of its own yet, so that
 * every level can be shown: its colour, two eyes, four paws. Packages F2 to F4
 * take these away one by one (kinds.js).
 */

import {
  eyes, flat, limb, part, soft3,
} from './parts.js';
import { blink, breathe, clamp01 } from './motion.js';
import { bendQuad, jointsOf, legLength } from './quad.js';
import { moveWith, neutralOf, walk } from './quad-pose.js';
import { gaitOf } from '../travel/gaits/index.js';

/** @type {import('./quad-pose.js').Plan} */
const plan = {
  body: [0, 0.29, -0.04],
  head: [0, 0.42, 0.12],
  eyes: [0, 0.49, 0.28],
  nose: [0, 0.42, 0.3],
  hips: { fl: [0.12, 0.18, 0.1], fr: [-0.12, 0.18, 0.1], hl: [0.13, 0.18, -0.16], hr: [-0.13, 0.18, -0.16] },
  paws: { fl: [0.13, 0, 0.13], fr: [-0.13, 0, 0.13], hl: [0.14, 0, -0.14], hr: [-0.14, 0, -0.14] },
  ankle: 0.035,
};

const SEG = {
  high: { body: [12, 8], head: [10, 7], leg: [6, 4], paw: [6, 4], eye: [6, 4] },
  balanced: { body: [9, 6], head: [8, 6], leg: [5, 3], paw: [5, 3], eye: [5, 3] },
  saver: { body: [7, 5], head: [7, 4], leg: [4, 2], paw: [4, 2], eye: [4, 2] },
};

/** @param {string} name @param {string} colour @returns {import('./kinds.js').Kind} */
export function standIn(name, colour) {
  return {
    name,
    joints: jointsOf(plan),
    neutral: neutralOf(plan),
    parts(preset) {
      const seg = SEG[preset];
      const list = [
        part('body', soft3([0, 0.29, -0.07], [0.23, 0.22, 0.25], seg.body, colour)),
        part('head', soft3([0, 0.43, 0.13], [0.17, 0.16, 0.16], seg.head, colour)),
        ...eyes([0.07, 0.47, 0.27], [0.036, 0.042, 0.026], seg.eye, null),
      ];
      for (const foot of ['fl', 'fr', 'hl', 'hr']) {
        const [x, , z] = plan.paws[foot];
        list.push(limb(`leg_${foot}`, plan.hips[foot], legLength(plan, foot), 0.05, seg.leg, colour));
        list.push(part(`paw_${foot}`, flat([x, 0.03, z + 0.015], [0.055, 0.03, 0.075], seg.paw, colour)));
      }
      return list;
    },
    shape(s, pose, m) {
      const k = clamp01(pose.k ?? 0);
      const gait = gaitOf(/** @type {any} */ (name));
      breathe(s, m);
      moveWith(s, gait, pose, m.calm);
      if (pose.how === 'go') walk(s, gait, { front: 0.045, hind: 0.045 }, pose.far ?? 0, k);
      else if (pose.how === 'peek') s.headRoll += 0.3 * k;
      else if (pose.how === 'leap') s.carry = Math.min(1, Math.sin(Math.PI * k) * 2);
      blink(s, m);
    },
    bend: (rig, s) => bendQuad(plan, rig, s),
  };
}
