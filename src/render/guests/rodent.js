/**
 * @file What the small gnawing guests share: how their front paws hang on the
 * body, walk, hold something to the mouth and wash the face, while their hind
 * feet stay where they stand. The water vole and the hamster use it.
 */

import { reach } from './gait.js';
import { mix } from './tween.js';

/** The longest an arm gets, as a share of how it was built. */
const LONGEST = 1.25;

/**
 * @typedef {Object} Paws
 * @property {{ name: string, hip: number[], foot: number[] }[]} arms left then
 *   right, built on the body
 * @property {{ name: string, at: number[] }[]} feet the hind feet, on the root
 * @property {number[]} hip the pivot of the body
 * @property {number[]} mouth where the left paw holds something, the right one mirrored
 * @property {number[]} face where the left paw washes, the right one mirrored
 */

/**
 * Put the four paws where the pose says, after the body has been placed.
 * `p.feet` are the steps of a walk (gait.js), `p.hold` and `p.wash` say how far
 * the front paws are up, `bob` is how far the body has risen.
 * @param {Record<string, any>} bone @param {any} p @param {Paws} paws @param {number} bob
 */
export function placePaws(bone, p, { arms, feet, hip, mouth, face }, bob) {
  const [c, n] = [Math.cos(bone.body.rotation.z), Math.sin(bone.body.rotation.z)];
  arms.forEach((arm, i) => {
    const s = i ? -1 : 1;
    const out = p.feet?.[arm.name] ?? [0, 0, 0];
    const stroke = Math.sin(p.clock * 13 + i * Math.PI) * p.wet;
    // A paw on the ground stays there while the rest of it shakes: undo the shake.
    const [rx, ry] = [arm.foot[0] + out[0], arm.foot[1] + out[1] - bob - hip[1]];
    const to = [rx * c + ry * n, ry * c - rx * n + hip[1], arm.foot[2] + out[2] + stroke * 0.05];
    // Up to its mouth, or round and round over its nose.
    const up = [s * mouth[0], mouth[1] + p.chew * 0.004, mouth[2]];
    const rub = Math.sin(p.clock * 11);
    const over = [s * face[0], face[1] + 0.04 * rub, face[2] - 0.012 * rub];
    for (let k = 0; k < 3; k += 1) to[k] = mix(mix(to[k], up[k], p.hold), over[k], p.wash);
    // An arm only stretches so far, or its paw would grow with it.
    const long = Math.hypot(to[0] - arm.hip[0], to[1] - arm.hip[1], to[2] - arm.hip[2]);
    const most = LONGEST * Math.hypot(arm.foot[0] - arm.hip[0], arm.foot[1] - arm.hip[1], arm.foot[2] - arm.hip[2]);
    if (long > most) for (let k = 0; k < 3; k += 1) to[k] = arm.hip[k] + ((to[k] - arm.hip[k]) * most) / long;
    reach(bone[arm.name], arm.hip, arm.foot, arm.hip, to, hip);
  });
  for (const { name, at } of feet) {
    const out = p.feet?.[name] ?? [0, 0, 0];
    bone[name].position.set(at[0] + out[0], at[1] + out[1], at[2] + out[2]);
  }
}
