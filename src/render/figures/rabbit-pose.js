/**
 * @file How the rabbit holds itself at any moment, as numbers. rabbit.js draws them and
 * the balls of the gap test follow them (balls.js).
 */

import {
  arch, blink, breathe, clamp01, ease, lookAbout, now,
} from './motion.js';
import {
  liftWith, moveWith, swingLeg, tipPaws, walk,
} from './quad-pose.js';
import { gaitOf } from '../travel/gaits/index.js';
import { earsBack } from '../travel/gaits/rabbit.js';

/** @type {import('./quad-pose.js').Plan} */
export const plan = {
  body: [0, 0.27, -0.04],
  rump: [0, 0.285, -0.115],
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

/**
 * A bound is a back that stretches and bunches (docs/research/animals.md): longest just after the hind feet
 * push off, most bunched just before they come down again, swinging past the front paws on either side.
 */
function flex(s, far, k) {
  const e = Math.cos(2 * Math.PI * (far / gait.stride - 0.38));
  const long = Math.max(0, e);
  const bunch = Math.max(0, -e);
  s.rumpZ += (-0.05 * long + 0.05 * bunch) * k;
  s.rumpY += 0.05 * bunch * k;
  s.fwd += 0.015 * long * k;
  // Up on its legs as it pushes off, so that they show at full length.
  s.bob += 0.008 * long * k;
  s.squash += (0.04 * bunch - 0.04 * long) * k;
  for (const [foot, side] of /** @type {const} */ ([['hl', 1], ['hr', -1]])) {
    const g = (far / gait.stride + gait.phase[foot === 'hl' ? 'HL' : 'HR']) % 1;
    if (g < gait.duty) continue;
    const swing = Math.sin((Math.PI * (g - gait.duty)) / (1 - gait.duty)) * k;
    s[`${foot}z`] += 0.05 * swing;
    s[`${foot}x`] += side * 0.035 * swing;
    s[`${foot}y`] += 0.02 * swing;
  }
}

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

/** Up on its haunches, front paws to its chest, ears high: the quiet way to be glad. */
function sitUp(s, up) {
  s.pitch -= 0.46 * up;
  s.headPitch += 0.3 * up;
  s.bob += 0.008 * up;
  s.earBack += 0.12 * up;
  for (const [foot, side] of /** @type {const} */ ([['fl', 1], ['fr', -1]])) {
    s[`${foot}y`] += 0.19 * up;
    s[`${foot}x`] -= side * 0.03 * up;
  }
  s.frontPitch += 0.6 * up;
}

/**
 * A binky (docs/research/animals.md): a crouch, up with a twist of the body, the head
 * flicked the other way and the hind feet kicked out, and down with the ears flying up.
 * At the top the ears fan out to the sides: that keeps them under the roof of the tunnel, and a rabbit is
 * still a rabbit from the front.
 */
function binky(s, k) {
  const crouch = arch(0, 0.26, k);
  const air = arch(0.18, 0.82, k);
  const twist = arch(0.24, 0.76, k);
  s.carry = ease(0.18, 0.28, k) * (1 - ease(0.72, 0.82, k));
  s.bob += 0.1 * air - 0.045 * crouch;
  s.squash += 0.12 * crouch + 0.1 * arch(0.8, 1, k) - 0.05 * air;
  s.yaw += 0.7 * twist;
  s.roll += 0.22 * twist;
  s.headYaw -= 0.8 * twist;
  s.headRoll -= 0.3 * twist;
  for (const foot of ['hl', 'hr']) {
    s[`${foot}x`] += 0.07 * twist;
    s[`${foot}y`] += 0.07 * twist;
    s[`${foot}z`] -= 0.06 * twist;
  }
  s.hindPitch += 0.8 * twist;
  for (const foot of ['fl', 'fr']) s[`${foot}y`] += 0.05 * twist;
  const top = ease(0.16, 0.32, k) * (1 - ease(0.66, 0.84, k));
  s.earBack += 0.5 * crouch + 0.35 * top - 0.2 * arch(0.78, 1, k);
  s.earL += 0.85 * top + 0.25 * arch(0.7, 1, k);
  s.earR += 0.85 * top + 0.25 * arch(0.7, 1, k);
}

/**
 * A jump (docs/research/animals.md): the hind legs drive off and unfold, long haunch and long foot trailing
 * behind, the front paws tucked to the chest; over the top it gathers and draws its legs under; the front
 * paws reach down and take the ground first, and the hind feet swing in after them. A rabbit that is free
 * twists and kicks in the middle of it.
 */
function leap(s, k, free) {
  const off = ease(0, 0.12, k);
  const push = off * (1 - ease(0.46, 0.68, k));
  const tuck = arch(0.46, 0.8, k);
  // Coming down, the hind end is still up: the hind feet hang behind, then swing in past.
  const trail = ease(0.66, 0.76, k) * (1 - ease(0.82, 0.9, k));
  const under = arch(0.8, 1, k);
  const reach = ease(0.5, 0.7, k) * (1 - ease(0.86, 1, k));
  const fold = off * (1 - ease(0.45, 0.66, k));
  s.headPitch -= s.rpitch * 0.55;
  s.carry = off;
  s.long += 0.09 * push;
  s.rumpZ += -0.055 * push * (1 - Math.abs(free)) + 0.045 * tuck;
  s.rumpY += 0.04 * tuck;
  s.fwd += (0.09 - 0.045 * Math.abs(free)) * push;
  s.squash += 0.07 * tuck;
  // The body rides up off the legs as they drive and as the front paws reach.
  s.bob += 0.075 * push + 0.03 * reach;
  // The heel comes up first, the toes leave last.
  tipPaws(s, 'hindPitch', 2.5, push * ease(0.08, 0.3, k));
  tipPaws(s, 'hindPitch', 0.2, tuck);
  tipPaws(s, 'hindPitch', 0.9, trail);
  tipPaws(s, 'frontPitch', 0.9, fold);
  tipPaws(s, 'frontPitch', -0.15, reach);
  for (const foot of ['hl', 'hr']) {
    // A kick to the side takes some of the room behind.
    swingLeg(plan, s, foot, -0.96, 1.05, push * (1 - 0.5 * Math.abs(free)));
    // Clear of the floor while its long foot points down.
    s[`${foot}y`] += 0.077 * arch(0, 0.76, k);
    swingLeg(plan, s, foot, 0.45, 0.8, tuck);
    swingLeg(plan, s, foot, -0.55, 1.05, trail);
    swingLeg(plan, s, foot, 0.65, 0.9, under);
  }
  for (const foot of ['fl', 'fr']) {
    swingLeg(plan, s, foot, 1.0, 0.7, fold);
    swingLeg(plan, s, foot, 0.8, 1.2, reach);
  }
  s.earBack += 0.15 * push - 0.5 * reach;
  // The paws hang clear until it is there, so that none drags over the last bit of the way.
  for (const foot of ['fl', 'fr', 'hl', 'hr']) s[`${foot}y`] += 0.025 * arch(0.72, 1.01, k);
  const twist = free * arch(0.15, 0.75, k);
  s.headYaw -= 0.5 * twist;
  s.hlx += 0.02 * twist;
  s.hrx += 0.02 * twist;
  s.hly += 0.03 * Math.abs(twist);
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
    flex(s, pose.far ?? 0, k);
    liftWith(s, gait, pose.far ?? 0, k);
    s.headPitch -= s.rpitch * 0.75;
    s.tailPitch += -0.2 * k - s.rpitch;
  } else if (how === 'leap') {
    leap(s, k, m.calm ? 0 : (pose.twist ?? 0));
  } else if (how === 'gather' || how === 'curl' || how === 'ball') {
    const much = how === 'gather' ? k : 1;
    s.headPitch += 0.08 * much;
    s.hlx += 0.012 * much;
    s.hrx -= 0.012 * much;
    if (how === 'gather') {
      // Bunched: the rump down over its hind feet, which come forward under it.
      s.rumpZ += 0.035 * much;
      s.bob -= 0.025 * much;
      s.hlz += 0.006 * much;
      s.hrz += 0.006 * much;
      s.earBack += 0.25 * much;
    } else {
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
    if (m.calm) sitUp(s, ease(0, 0.3, k) * (1 - ease(0.75, 1, k)));
    else binky(s, k);
  }
  blink(s, m);
}
