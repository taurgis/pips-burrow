/**
 * @file How the rabbit holds itself at any moment, as numbers. rabbit.js draws them and
 * the balls of the gap test follow them (balls.js).
 */

import {
  arch, blink, breathe, clamp01, ease, lookAbout, now,
} from './motion.js';
import { moveWith, walk } from './quad-pose.js';
import { gaitOf } from '../travel/gaits/index.js';
import { earsBack } from '../travel/gaits/rabbit.js';

/** @type {import('./quad-pose.js').Plan} */
export const plan = {
  body: [0, 0.27, -0.04],
  head: [0, 0.46, 0.13],
  earL: [0.072, 0.66, 0.11],
  earR: [-0.072, 0.66, 0.11],
  eyes: [0, 0.55, 0.31],
  nose: [0, 0.49, 0.345],
  tail: [0, 0.32, -0.3],
  hips: { fl: [0.09, 0.2, 0.11], fr: [-0.09, 0.2, 0.11], hl: [0.15, 0.2, -0.13], hr: [-0.15, 0.2, -0.13] },
  paws: { fl: [0.09, 0, 0.15], fr: [-0.09, 0, 0.15], hl: [0.165, 0, -0.1], hr: [-0.165, 0, -0.1] },
  toe: { front: 0.075, hind: 0.12 },
  ankle: 0.045,
};

const gait = gaitOf('rabbit');
/** How high a paw swings in a bound. */
const LIFT = { front: 0.07, hind: 0.085 };

/** Sniffs, turns one ear, looks round: what a rabbit does while it waits. */
function idle(s, m) {
  lookAbout(s, m, 4.1, 0.55);
  const sniff = now(m.t, m.seed + 5, 2.6, 1.1, 0.75);
  if (sniff >= 0) {
    s.noseY += Math.sin(sniff * Math.PI * 14) * 0.008 * arch(0, 1, sniff);
    s.headPitch -= 0.05 * arch(0, 1, sniff);
  }
  const ear = now(m.t, m.seed + 9, 3.7, 1.3, 0.7);
  if (ear >= 0) {
    const out = arch(0, 1, ear);
    if (m.seed % 2 < 1) s.earL += 0.34 * out;
    else s.earR += 0.34 * out;
  }
}

/**
 * The shape of one moment.
 * @param {import('./quad-pose.js').Shape} s starts at rest
 * @param {import('../../contracts.js').Pose} pose
 * @param {import('./motion.js').Moment} m
 */
export function shape(s, pose, m) {
  const { how } = pose;
  const k = clamp01(pose.k ?? 0);
  breathe(s, m);
  moveWith(s, gait, pose, m.calm);
  if (how === 'go' || how === 'gather' || how === 'leap' || how === 'climb') s.earBack += earsBack(how, k);
  if (how === 'stand') {
    if (m.calm || m.still) return;
    idle(s, m);
  } else if (how === 'go') {
    walk(s, gait, LIFT, pose.far ?? 0, k);
    s.headPitch -= s.rpitch * 0.75;
    s.tailPitch += -0.2 * k - s.rpitch;
  } else if (how === 'leap') {
    const off = ease(0, 0.18, k);
    const land = ease(0.6, 0.96, k);
    s.headPitch -= s.rpitch * 0.65;
    s.carry = off;
    s.squash += 0.1 * (1 - off);
    // Hind legs stretch behind, then come forward; front paws tuck, then reach for the ground.
    const push = off * (1 - ease(0.3, 0.62, k));
    for (const foot of ['hl', 'hr']) {
      s[`${foot}z`] += -0.11 * push + 0.07 * land;
      s[`${foot}y`] += 0.04 * off * (1 - land);
    }
    for (const foot of ['fl', 'fr']) {
      s[`${foot}y`] += 0.085 * off * (1 - land);
      s[`${foot}z`] += -0.03 * off * (1 - land) + 0.08 * land;
    }
    s.hindPitch += 0.9 * push - 0.3 * land;
    s.frontPitch += 0.5 * off * (1 - land);
    s.earBack -= 0.6 * land;
    // The twist and kick of a rabbit that is free.
    const twist = m.calm ? 0 : (pose.twist ?? 0) * arch(0.15, 0.75, k);
    s.headYaw -= 0.5 * twist;
    s.hlx += 0.05 * twist;
    s.hrx += 0.05 * twist;
    s.hly += 0.03 * Math.abs(twist);
  } else if (how === 'gather' || how === 'curl' || how === 'ball') {
    const much = how === 'gather' ? k : 1;
    s.headPitch += 0.08 * much;
    s.hlx += 0.012 * much;
    s.hrx -= 0.012 * much;
    if (how !== 'gather') {
      s.squash += 0.14;
      s.earBack += 1.1;
    }
  } else if (how === 'peek') {
    s.pitch += 0.12 * k;
    s.fwd += 0.02 * k;
    s.headFwd += 0.03 * k;
    s.headDrop += 0.02 * k;
    s.headRoll += 0.32 * k;
    s.headPitch -= 0.1 * k;
    s.earBack += 0.62 * k;
    s.earL += 0.2 * k;
    s.fly += 0.05 * k;
    s.flz += 0.03 * k;
  } else if (how === 'turn') {
    const hop = arch(0, 1, k);
    s.bob += 0.04 * hop;
    for (const foot of ['fl', 'fr', 'hl', 'hr']) s[`${foot}y`] += 0.06 * hop;
    s.earBack += 0.5 * hop;
    s.squash -= 0.05 * hop;
  } else if (how === 'climb') {
    // It goes up the ladder as it goes over the floor: the gait tips all of it, nose up, and its paws with it.
    s.carry = k;
    walk(s, gait, LIFT, pose.far ?? 0, k);
  } else if (how === 'nest') {
    s.bob -= 0.085 * k;
    s.squash += 0.08 * k;
    for (const foot of ['fl', 'fr']) s[`${foot}z`] += 0.055 * k;
    for (const foot of ['hl', 'hr']) s[`${foot}z`] += 0.04 * k;
    s.earBack += 1.35 * k;
    s.headDrop += 0.06 * k;
    s.eyes *= 1 - 0.75 * k;
  } else if (how === 'cheer') {
    // Two thumps with the hind feet, ears up.
    const whole = arch(0, 1, k);
    s.earBack -= 0.22 * whole;
    s.headPitch -= 0.14 * whole;
    if (!m.calm) {
      const beat = (k * 2) % 1;
      const thump = arch(0, 0.55, beat) * (k < 1 ? 1 : 0);
      s.hly += 0.085 * thump;
      s.hry += 0.085 * thump;
      s.bob += 0.035 * thump;
      s.pitch += 0.08 * thump;
    }
  }
  blink(s, m);
}
