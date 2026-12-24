/**
 * @file How the hedgehog holds itself at any moment, as numbers. hedgehog.js draws them and
 * the balls of the gap test follow them (balls.js).
 */

import {
  arch, blink, breathe, clamp01, ease, lookAbout, now,
} from './motion.js';
import {
  moveWith, swingLeg, tipPaws, walk,
} from './quad-pose.js';
import { gaitOf } from '../travel/gaits/index.js';

/** How far the ball reaches from its middle, spines and all. */
export const BALL = 0.34;

/** @type {import('./quad-pose.js').Plan} */
export const plan = {
  body: [0, 0.27, -0.06],
  head: [0, 0.27, 0.14],
  eyes: [0, 0.34, 0.27],
  nose: [0, 0.28, 0.39],
  hips: { fl: [0.11, 0.14, 0.1], fr: [-0.11, 0.14, 0.1], hl: [0.12, 0.14, -0.17], hr: [-0.12, 0.14, -0.17] },
  paws: { fl: [0.125, 0, 0.12], fr: [-0.125, 0, 0.12], hl: [0.135, 0, -0.16], hr: [-0.135, 0, -0.16] },
  toe: { front: 0.07, hind: 0.07 },
  ankle: 0.03,
  ball: { y: BALL - 0.012 },
};

const gait = gaitOf('hedgehog');
/** How high a paw swings. */
const LIFT = { front: 0.04, hind: 0.04 };

/** Its nose goes down to the ground and works, and it looks up again. */
function idle(s, m) {
  lookAbout(s, m, 5.7, 0.4);
  const sniff = now(m.t, m.seed + 5, 3.3, 1.7, 0.8);
  if (sniff >= 0) {
    const down = ease(0, 0.22, sniff) * (1 - ease(0.78, 1, sniff));
    s.headPitch += 0.34 * down;
    s.headDrop += 0.035 * down;
    s.noseY += Math.sin(sniff * Math.PI * 18) * 0.008 * down;
    s.headYaw += Math.sin(sniff * Math.PI * 3) * 0.18 * down;
  }
}

/** Tucked in and round, `k` from standing to the ball. */
function curl(s, k) {
  const tuck = ease(0, 0.6, k);
  s.headPitch += 1.1 * tuck;
  s.headDrop += 0.03 * tuck;
  s.headFwd -= 0.11 * tuck;
  s.pitch += 0.2 * tuck;
  s.bob += 0.04 * tuck;
  for (const foot of ['fl', 'fr', 'hl', 'hr']) {
    s[`${foot}y`] += 0.07 * tuck;
    s[`${foot}z`] += (foot[0] === 'f' ? -0.05 : 0.07) * tuck;
    s[`${foot}x`] *= 1 - 0.3 * tuck;
  }
  // The ball is round first and only then does the rest go into it, so it is never small.
  s.ball = ease(0.42, 0.72, k);
  s.shrink = ease(0.64, 0.86, k);
}

/**
 * Up on its hind legs, nose to the sky and paws in the air, and two little bounces
 * with a shaking coat: seen at once on a small screen. In calm motion it only rears up.
 */
function stretchUp(s, k, calm) {
  const up = ease(0, 0.22, k) * (1 - ease(0.8, 1, k));
  s.pitch -= 0.95 * up;
  // Its face stays towards who is looking, not up at the roof.
  s.headPitch += 0.8 * up;
  s.bob += 0.05 * up;
  s.fwd += 0.045 * up;
  for (const [foot, side] of /** @type {const} */ ([['fl', 1], ['fr', -1]])) {
    s[`${foot}x`] += side * 0.05 * up;
    s[`${foot}y`] += 0.27 * up;
    s[`${foot}z`] += 0.05 * up;
  }
  s.frontPitch -= 0.8 * up;
  if (calm) return;
  const bounce = Math.abs(Math.sin(Math.PI * 2 * clamp01((k - 0.22) / 0.58)));
  s.bob += 0.1 * bounce;
  for (const foot of ['fl', 'fr', 'hl', 'hr']) s[`${foot}y`] += 0.1 * bounce;
  s.roll += Math.sin(k * Math.PI * 10) * 0.09 * up;
}

/**
 * @param {import('./quad-pose.js').Shape} s starts at rest
 * @param {import('../../contracts.js').Pose} pose
 * @param {import('./motion.js').Moment} m
 */
export function shape(s, pose, m) {
  const { how } = pose;
  const k = clamp01(pose.k ?? 0);
  if (how !== 'ball') breathe(s, m);
  moveWith(s, gait, pose, m.calm);
  if (how === 'stand') {
    if (m.calm || m.still) return;
    idle(s, m);
  } else if (how === 'go') {
    const far = pose.far ?? 0;
    walk(s, gait, LIFT, far, k);
    const turn = (far / gait.stride) * Math.PI * 2;
    // A stiff leg carries the body up and over it, twice a round.
    s.bob += Math.abs(Math.cos(turn)) * 0.016 * k;
    s.headRoll -= Math.sin(turn) * 0.03 * k;
    s.headPitch += 0.14 * k;
    s.noseY += Math.sin(turn * 3) * 0.004 * k;
  } else if (how === 'leap') {
    const off = ease(0, 0.18, k);
    const land = ease(0.6, 0.95, k);
    const pitch = (-0.2 + 0.36 * ease(0.2, 0.85, k)) * off;
    s.pitch += pitch;
    s.headPitch -= pitch * 0.5;
    s.carry = off;
    // Hedgehogs hardly jump: a shove with the little hind legs, and down onto the front feet.
    const push = off * (1 - ease(0.36, 0.62, k));
    const reach = ease(0.45, 0.7, k) * (1 - ease(0.86, 1, k));
    tipPaws(s, 'hindPitch', 1.2, push * ease(0.08, 0.3, k));
    for (const foot of ['hl', 'hr']) {
      swingLeg(plan, s, foot, -0.7, 1.2, push);
      s[`${foot}y`] += 0.035 * arch(0, 0.8, k);
    }
    for (const foot of ['fl', 'fr']) {
      s[`${foot}y`] += 0.045 * off * (1 - land);
      swingLeg(plan, s, foot, 0.65, 1.15, reach);
    }
  } else if (how === 'gather') {
    s.headPitch += 0.2 * k;
  } else if (how === 'curl') {
    curl(s, k);
  } else if (how === 'ball') {
    curl(s, 1);
    // It turns as far as it rolls.
    s.spin = (pose.far ?? 0) / BALL;
  } else if (how === 'peek') {
    s.pitch += 0.05 * k;
    s.headFwd += 0.015 * k;
    s.headRoll += 0.3 * k;
    s.headPitch -= 0.16 * k;
    s.noseY += 0.012 * k;
    s.fly += 0.045 * k;
    s.flz += 0.035 * k;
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
    s.bob -= 0.06 * k;
    s.squash += 0.1 * k;
    s.headPitch += 0.28 * k;
    s.headDrop += 0.04 * k;
    s.eyes *= 1 - 0.8 * k;
  } else if (how === 'cheer') {
    stretchUp(s, k, m.calm);
  }
  if (s.ball < 0.5) blink(s, m);
}
