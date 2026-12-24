/**
 * @file How the otter holds itself at any moment, as numbers. otter.js draws
 * them and the balls of the gap test follow them (chain.js). It lopes with a
 * round back and its tail low, stands up to look round, and comes down the hill
 * on its belly (docs/research/animals.md).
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
  body: [0, 0.22, 0],
  head: [0, 0.29, 0.13],
  earL: [0.118, 0.49, 0.2],
  earR: [-0.118, 0.49, 0.2],
  eyes: [0, 0.462, 0.33],
  nose: [0, 0.42, 0.39],
  hips: { fl: [0.09, 0.18, 0.1], fr: [-0.09, 0.18, 0.1], hl: [0.11, 0.18, -0.13], hr: [-0.11, 0.18, -0.13] },
  paws: { fl: [0.108, 0, 0.14], fr: [-0.108, 0, 0.14], hl: [0.135, 0, -0.13], hr: [-0.135, 0, -0.13] },
  toe: { front: 0.07, hind: 0.085 },
  ankle: 0.03,
};

/**
 * A long back that can arch (`mid` lifts, `rump` comes in under it) and a thick
 * tail in three pieces.
 */
export const extras = {
  /** @type {[string, string, [number, number, number]][]} */
  joints: [
    ['mid', 'body', [0, 0.215, -0.03]], ['rump', 'body', [0, 0.21, -0.1]],
    ['tail', 'rump', [0, 0.19, -0.22]], ['tail2', 'tail', [0.03, 0.125, -0.32]], ['tail3', 'tail2', [0.085, 0.075, -0.36]],
  ],
  /** `arch`: how round the back is. `lean`, `bend`: the tail up (above 0) or down. `sway`: the tail to the side.
   *  @param {Record<string, number>} s
   *  @returns {Record<string, import('./chain.js').Frame>} */
  frames: (s) => ({
    mid: { move: [0, 0.062 * s.arch, 0.01 * s.arch] },
    rump: { move: [0, 0.012 * s.arch, 0.05 * s.arch], turns: [['x', -0.42 * s.arch]] },
    tail: { turns: [['x', s.lean + 0.42 * s.arch], ['y', s.sway]] },
    tail2: { turns: [['x', s.bend], ['y', s.sway * 0.8]] },
    tail3: { turns: [['y', s.sway * 1.2]] },
  }),
};

const gait = gaitOf('otter');
/** How high a paw swings. */
const LIFT = { front: 0.06, hind: 0.065 };

/**
 * Up on its hind legs to look round, its front paws hanging before its chest.
 * @param {Record<string, number>} s @param {number} u 0 to 1
 */
export function standUp(s, u) {
  s.pitch -= 1.08 * u;
  s.bob += 0.15 * u;
  s.headPitch += 0.92 * u;
  s.lean += 1.14 * u;
  s.bend += 0.08 * u;
  for (const [foot, side] of /** @type {const} */ ([['fl', 1], ['fr', -1]])) {
    s[`${foot}x`] += (side * 0.07 - s[`${foot}x`]) * u;
    s[`${foot}y`] += (0.34 - s[`${foot}y`]) * u;
    s[`${foot}z`] += (0.15 - s[`${foot}z`]) * u;
  }
  s.frontPitch += 0.8 * u;
}

/** Looks round, stands up for a better look, wags the tip of its tail. */
function idle(s, m) {
  lookAbout(s, m, 4.4, 0.6);
  const up = now(m.t, m.seed + 5, 6.1, 2.4, 0.75);
  if (up >= 0) {
    standUp(s, ease(0, 0.22, up) * (1 - ease(0.78, 1, up)));
    s.headYaw += Math.sin(up * Math.PI * 2) * 0.4 * arch(0.2, 0.8, up);
  }
  const wag = now(m.t, m.seed + 9, 3.9, 1.1, 0.6);
  if (wag >= 0) s.sway += Math.sin(wag * Math.PI * 4) * 0.2 * arch(0, 1, wag);
}

/**
 * Flat on its belly, legs laid back along its sides, chin low.
 * @param {Record<string, number>} s @param {number} k 0 standing, 1 flat
 */
function belly(s, k) {
  const down = ease(0, 0.8, k);
  s.bob -= 0.088 * down;
  s.headDrop += 0.085 * down;
  s.headFwd += 0.01 * down;
  s.headPitch -= 0.04 * down;
  // The tail lifts as the body sinks, so that it lies on the ground and not in it.
  s.lean += 0.52 * down;
  s.bend += 0.24 * down;
  for (const [foot, side] of /** @type {const} */ ([['fl', 1], ['fr', -1]])) {
    s[`${foot}x`] += side * 0.045 * down;
    s[`${foot}y`] += 0.02 * down;
    s[`${foot}z`] -= 0.1 * down;
  }
  for (const [foot, side] of /** @type {const} */ ([['hl', 1], ['hr', -1]])) {
    s[`${foot}x`] += side * 0.02 * down;
    s[`${foot}y`] += 0.025 * down;
    s[`${foot}z`] -= 0.09 * down;
  }
  s.frontPitch += 1.25 * down;
  s.hindPitch += 1.25 * down;
}

/**
 * @param {import('./quad-pose.js').Shape} s starts at rest
 * @param {import('../../contracts.js').Pose} pose
 * @param {import('./motion.js').Moment} m
 */
export function shape(s, pose, m) {
  const { how } = pose;
  const k = clamp01(pose.k ?? 0);
  Object.assign(s, {
    arch: 0.12, lean: 0, bend: 0, sway: 0,
  });
  if (how !== 'ball') breathe(s, m);
  moveWith(s, gait, pose, m.calm);
  if (how === 'stand') {
    if (m.calm || m.still) return;
    idle(s, m);
  } else if (how === 'go' || how === 'climb') {
    const far = pose.far ?? 0;
    walk(s, gait, LIFT, far, k);
    const turn = (far / gait.stride) * Math.PI * 2;
    // A lope: the back rounds up as the hind feet come in under it, and stretches as they push.
    const up = Math.max(0, Math.sin(turn + Math.PI));
    s.arch += (0.22 + 0.66 * up) * k;
    s.headDrop += 0.035 * up * k;
    s.headPitch -= s.rpitch * 0.7;
    s.lean += (0.24 + 0.2 * Math.sin(turn - 1)) * k;
    s.sway += 0.08 * Math.sin(turn) * k;
    if (how === 'climb') s.carry = k;
  } else if (how === 'leap') {
    // It pours over: long off its hind feet, round in the air, down onto its hands, its hind feet after.
    const off = ease(0, 0.16, k);
    const push = off * (1 - ease(0.4, 0.64, k));
    const over = arch(0.36, 0.86, k);
    const reach = ease(0.46, 0.68, k) * (1 - ease(0.86, 1, k));
    const fold = off * (1 - ease(0.44, 0.64, k));
    s.headPitch -= s.rpitch * 0.6;
    s.carry = off;
    s.arch += -0.12 * push + 0.7 * over;
    tipPaws(s, 'hindPitch', 2.3, push * ease(0.08, 0.3, k));
    tipPaws(s, 'frontPitch', 0.8, fold);
    tipPaws(s, 'frontPitch', -0.15, reach);
    for (const foot of ['hl', 'hr']) {
      swingLeg(plan, s, foot, -0.85, 1.18, push);
      swingLeg(plan, s, foot, 0.5, 0.9, arch(0.6, 1, k));
      s[`${foot}y`] += 0.04 * arch(0, 0.76, k);
    }
    for (const foot of ['fl', 'fr']) {
      swingLeg(plan, s, foot, 0.9, 0.7, fold);
      swingLeg(plan, s, foot, 0.75, 1.2, reach);
      s[`${foot}y`] += 0.02 * arch(0.72, 1.01, k);
    }
    s.lean += 0.34 * push - 0.3 * s.rpitch * off * (1 - ease(0.7, 1, k));
  } else if (how === 'gather') {
    s.arch += 0.75 * k;
    s.headDrop += 0.04 * k;
    s.headPitch -= 0.05 * k;
    s.lean += 0.1 * k;
  } else if (how === 'curl') {
    belly(s, k);
  } else if (how === 'ball') {
    // Sliding: flat, the tail steering behind it.
    belly(s, 1);
    s.sway += Math.sin((pose.far ?? 0) * 7) * 0.14 - 0.14;
    s.headPitch -= 0.12;
  } else if (how === 'peek') {
    s.pitch -= 0.08 * k;
    s.headFwd += 0.03 * k;
    s.headRoll += 0.3 * k;
    s.headPitch -= 0.06 * k;
    s.fly += 0.06 * k;
    s.flz += 0.03 * k;
  } else if (how === 'turn') {
    const hop = arch(0, 1, k);
    s.arch += 0.6 * hop;
    s.bob += 0.035 * hop;
    for (const foot of ['fl', 'fr', 'hl', 'hr']) s[`${foot}y`] += 0.055 * hop;
    s.sway += 0.25 * Math.sin(k * Math.PI * 2);
  } else if (how === 'nest') {
    belly(s, k);
    s.headPitch += 0.1 * k;
    s.sway -= 0.25 * k;
    s.eyes *= 1 - 0.8 * k;
  } else if (how === 'cheer') {
    // Up on its hind legs, its paws held out to the otters on either side.
    const whole = arch(0, 1, k);
    standUp(s, 0.85 * whole);
    s.lean += 0.14 * whole;
    for (const [foot, side] of /** @type {const} */ ([['fl', 1], ['fr', -1]])) {
      s[`${foot}x`] += side * 0.2 * whole;
      s[`${foot}y`] += 0.04 * whole + (m.calm ? 0 : Math.sin(k * Math.PI * 6) * 0.025 * whole);
      s[`${foot}z`] -= 0.02 * whole;
    }
    if (!m.calm) s.sway += Math.sin(k * Math.PI * 6) * 0.3 * whole;
  }
  blink(s, m);
}
