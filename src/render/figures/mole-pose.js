/**
 * @file How the mole holds itself at any moment, as numbers. mole.js draws them and
 * the balls of the gap test follow them (balls.js).
 */

import {
  arch, blink, breathe, clamp01, ease, lookAbout, now,
} from './motion.js';
import {
  moveWith, swingLeg, tipPaws, walk,
} from './quad-pose.js';
import { gaitOf } from '../travel/gaits/index.js';

/** @type {import('./quad-pose.js').Plan} */
export const plan = {
  body: [0, 0.27, -0.07],
  head: [0, 0.32, 0.14],
  eyes: [0, 0.39, 0.29],
  nose: [0, 0.29, 0.36],
  tail: [0, 0.33, -0.33],
  hips: { fl: [0.15, 0.2, 0.09], fr: [-0.15, 0.2, 0.09], hl: [0.14, 0.16, -0.2], hr: [-0.14, 0.16, -0.2] },
  paws: { fl: [0.2, 0, 0.11], fr: [-0.2, 0, 0.11], hl: [0.165, 0, -0.2], hr: [-0.165, 0, -0.2] },
  toe: { front: 0.09, hind: 0.08 },
  ankle: 0.035,
};

const gait = gaitOf('mole');
/** How high a paw swings. */
const LIFT = { front: 0.05, hind: 0.04 };

/** Sniffs with its nose up, looks about a little. */
function idle(s, m) {
  lookAbout(s, m, 5.1, 0.35);
  const sniff = now(m.t, m.seed + 5, 2.9, 1.4, 0.8);
  if (sniff >= 0) {
    const up = ease(0, 0.2, sniff) * (1 - ease(0.8, 1, sniff));
    s.headPitch -= 0.22 * up;
    s.noseY += Math.sin(sniff * Math.PI * 16) * 0.009 * up;
  }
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
    if (m.calm || m.still) return;
    idle(s, m);
  } else if (how === 'go') {
    const far = pose.far ?? 0;
    walk(s, gait, LIFT, far, k);
    // Little bending from side to side: the body stays quiet and the hands do the work.
    const turn = (far / gait.stride) * Math.PI * 2;
    s.yaw += Math.sin(turn) * 0.035 * k;
    s.headYaw -= Math.sin(turn) * 0.035 * k;
    s.bob += Math.abs(Math.sin(turn)) * 0.008 * k;
    // The hands row: out to the side as they swing forward.
    s.flx += s.fly * 0.2;
    s.frx -= s.fry * 0.2;
    s.headPitch += 0.06 * k;
  } else if (how === 'leap') {
    const off = ease(0, 0.18, k);
    const land = ease(0.6, 0.95, k);
    s.headPitch -= s.rpitch * 0.5;
    s.carry = off;
    // It heaves itself off with its hind feet, its great hands spread wide, and catches itself on them.
    const push = off * (1 - ease(0.36, 0.62, k));
    const reach = ease(0.42, 0.66, k) * (1 - ease(0.86, 1, k));
    tipPaws(s, 'hindPitch', 1.5, push * ease(0.08, 0.3, k));
    for (const [foot, side] of /** @type {const} */ ([['fl', 1], ['fr', -1]])) {
      s[`${foot}y`] += 0.08 * off * (1 - ease(0.4, 0.66, k));
      swingLeg(plan, s, foot, 0.7, 0.95, reach);
      s[`${foot}x`] += side * 0.035 * off * (1 - land);
      s[`${foot}y`] += 0.02 * arch(0.72, 1.01, k);
    }
    for (const foot of ['hl', 'hr']) {
      swingLeg(plan, s, foot, -0.8, 1.2, push);
      s[`${foot}y`] += 0.035 * arch(0, 0.8, k);
    }
    s.tailPitch -= 0.4 * off;
  } else if (how === 'gather' || how === 'curl' || how === 'ball') {
    const much = how === 'gather' ? k : 1;
    s.headPitch += 0.12 * much;
    s.flx += 0.01 * much;
    s.frx -= 0.01 * much;
    if (how !== 'gather') s.squash += 0.12;
  } else if (how === 'peek') {
    s.pitch -= 0.06 * k;
    s.headFwd += 0.02 * k;
    s.headRoll += 0.3 * k;
    s.headPitch -= 0.14 * k;
    s.noseY += 0.012 * k;
    s.fly += 0.06 * k;
    s.flz += 0.04 * k;
  } else if (how === 'turn') {
    // Head over heels (the gait turns it): chin in, hands and feet along.
    const hop = arch(0, 1, k);
    s.carry = ease(0, 0.14, k) * (1 - ease(0.86, 1, k));
    s.headPitch += 0.75 * hop;
    s.headFwd -= 0.06 * hop;
    for (const [foot, side] of /** @type {const} */ ([['fl', 1], ['fr', -1]])) {
      s[`${foot}x`] -= side * 0.08 * hop;
      s[`${foot}y`] += 0.09 * hop;
      s[`${foot}z`] -= 0.09 * hop;
    }
    for (const foot of ['hl', 'hr']) s[`${foot}y`] += 0.07 * hop;
  } else if (how === 'climb') {
    // It goes up the ladder as it goes over the floor: the gait tips all of it, nose up, and its paws with it.
    s.carry = k;
    walk(s, gait, LIFT, pose.far ?? 0, k);
  } else if (how === 'nest') {
    s.bob -= 0.07 * k;
    s.squash += 0.1 * k;
    s.headPitch += 0.16 * k;
    s.headDrop += 0.04 * k;
    for (const foot of ['fl', 'fr']) s[`${foot}z`] += 0.02 * k;
    s.eyes *= 1 - 0.8 * k;
  } else if (how === 'cheer') {
    // Sits up and waves both big hands.
    const whole = arch(0, 1, k);
    s.pitch -= 0.32 * whole;
    s.bob += 0.03 * whole;
    s.headPitch += 0.12 * whole;
    const wag = m.calm ? 0 : Math.sin(k * Math.PI * 8) * whole;
    for (const [foot, side] of /** @type {const} */ ([['fl', 1], ['fr', -1]])) {
      s[`${foot}y`] += (m.calm ? 0.1 : 0.2) * whole;
      s[`${foot}x`] += side * (0.02 * whole) + 0.04 * wag;
      s[`${foot}z`] += 0.02 * whole;
    }
    s.frontPitch -= 0.7 * whole;
  }
  blink(s, m);
}
