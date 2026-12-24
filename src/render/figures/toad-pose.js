/**
 * @file How the toad holds itself at any moment, as numbers. toad.js draws them
 * and the balls of the gap test follow them (balls.js). Beyond the numbers of
 * every four-legged animal it has `stretch`, how far its folded thighs are
 * swung back, and `throat`, how far its throat stands out.
 */

import {
  arch, blink, breathe, clamp01, ease, lookAbout,
} from './motion.js';
import {
  moveWith, neutralOf, swingLeg, tipPaws, walk,
} from './quad-pose.js';
import { gaitOf } from '../travel/gaits/index.js';

/** @type {import('./quad-pose.js').Plan} */
export const plan = {
  body: [0, 0.21, -0.06],
  head: [0, 0.24, 0.09],
  eyes: [0, 0.39, 0.22],
  nose: [0, 0.3, 0.31],
  hips: { fl: [0.14, 0.17, 0.11], fr: [-0.14, 0.17, 0.11], hl: [0.17, 0.13, -0.19], hr: [-0.17, 0.13, -0.19] },
  paws: { fl: [0.2, 0, 0.18], fr: [-0.2, 0, 0.18], hl: [0.25, 0, -0.1], hr: [-0.25, 0, -0.1] },
  toe: { front: 0.075, hind: 0.13 },
  ankle: 0.035,
};

export const neutral = () => ({ ...neutralOf(plan), stretch: 0, throat: 0 });

const gait = gaitOf('toad');
/** How high a paw swings. */
const LIFT = { front: 0.045, hind: 0.045 };

/** Its throat goes in and out all the time: that is how it breathes (in calm motion only a little).
 *  @param {import('./quad-pose.js').Shape} s @param {import('./motion.js').Moment} m */
function pump(s, { t, seed, calm, still }) {
  if (still) return;
  s.throat += (calm ? 0.04 : 0.13) * Math.max(0, Math.sin(t * 7 + seed)) ** 2;
}

/**
 * @param {import('./quad-pose.js').Shape} s starts at rest
 * @param {import('../../contracts.js').Pose} pose
 * @param {import('./motion.js').Moment} m
 */
export function shape(s, pose, m) {
  const { how } = pose;
  const k = clamp01(pose.k ?? 0);
  breathe(s, m);
  moveWith(s, gait, pose, m.calm);
  if (how === 'stand') {
    pump(s, m);
    if (m.calm || m.still) return;
    // It sits very still and now and then turns its whole head, without a neck.
    lookAbout(s, m, 6.3, 0.34);
  } else if (how === 'go') {
    const far = pose.far ?? 0;
    walk(s, gait, LIFT, far, k);
    const turn = (far / gait.stride) * Math.PI * 2;
    // Its back bends to the side of the leg that reaches.
    s.yaw += Math.sin(turn) * 0.1 * k;
    s.headYaw -= Math.sin(turn) * 0.07 * k;
    s.bob += Math.abs(Math.cos(turn)) * 0.01 * k;
  } else if (how === 'leap') {
    // Both hind legs straighten out behind it as it goes, and it lifts off them; its arms reach ahead and
    // down and take the landing, and the hind legs fold in after (docs/research/animals.md).
    const off = ease(0, 0.16, k);
    const back = off * (1 - ease(0.55, 0.92, k));
    const reach = ease(0.32, 0.66, k);
    const settle = ease(0.86, 1, k);
    s.headPitch -= s.rpitch * 0.4;
    s.carry = off;
    s.stretch = back;
    s.bob += 0.12 * back;
    s.fwd += 0.095 * back;
    s.squash -= 0.07 * back;
    tipPaws(s, 'hindPitch', 2.5, back);
    for (const [foot, side] of /** @type {const} */ ([['hl', 1], ['hr', -1]])) {
      s[`${foot}x`] -= side * 0.015 * back;
      s[`${foot}y`] += 0.03 * reach * (1 - settle);
      swingLeg(plan, s, foot, -1.1, 1.18, back);
    }
    for (const foot of ['fl', 'fr']) {
      s[`${foot}y`] += 0.1 * off * (1 - reach);
      s[`${foot}z`] += -0.11 * off * (1 - reach) + 0.07 * reach * (1 - settle);
    }
  } else if (how === 'gather' || how === 'curl' || how === 'ball') {
    const much = how === 'gather' ? k : 1;
    s.bob -= (how === 'gather' ? 0.055 : 0.02) * much;
    s.headPitch += (how === 'gather' ? 0.2 : 0.1) * much;
    s.hlx += 0.012 * much;
    s.hrx -= 0.012 * much;
    if (how !== 'gather') s.squash += 0.1;
  } else if (how === 'peek') {
    s.pitch -= 0.14 * k;
    s.headPitch += 0.04 * k;
    s.headRoll += 0.3 * k;
    s.headFwd += 0.02 * k;
    s.fly += 0.05 * k;
    s.flz += 0.03 * k;
  } else if (how === 'turn') {
    // Small shuffles on the spot.
    const hop = arch(0, 1, k);
    const step = Math.sin(k * Math.PI * 4);
    for (const foot of ['fl', 'hr']) s[`${foot}y`] += 0.045 * Math.max(0, step);
    for (const foot of ['fr', 'hl']) s[`${foot}y`] += 0.045 * Math.max(0, -step);
    s.bob += 0.012 * hop;
    s.roll += 0.04 * step;
  } else if (how === 'climb') {
    // It goes up the ladder as it goes over the floor: the gait tips all of it, nose up, and its paws with it.
    s.carry = k;
    walk(s, gait, LIFT, pose.far ?? 0, k);
  } else if (how === 'nest') {
    s.bob -= 0.045 * k;
    s.squash += 0.1 * k;
    s.headPitch += 0.12 * k;
    s.eyes *= 1 - 0.85 * k;
  } else if (how === 'cheer') {
    // Puffs up: higher on its legs, fuller, the throat blown out, a happy rock.
    const whole = arch(0, 1, k);
    s.squash -= 0.14 * whole;
    s.bob += 0.05 * whole;
    s.headPitch -= 0.14 * whole;
    s.throat += 0.45 * whole;
    if (!m.calm) s.roll += Math.sin(k * Math.PI * 6) * 0.06 * whole;
  }
  if (how !== 'stand') pump(s, m);
  blink(s, m);
}
