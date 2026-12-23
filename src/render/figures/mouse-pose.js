/**
 * @file How the mouse holds itself at any moment, as numbers. mouse.js draws them
 * and the balls of the gap test follow them (balls.js). Beyond the numbers of
 * every four-legged animal it has `tipPitch` and `tipYaw`, the far half of its
 * long tail.
 */

import {
  arch, blink, breathe, clamp01, ease, lookAbout, now,
} from './motion.js';
import { moveWith, neutralOf, walk } from './quad-pose.js';
import { gaitOf } from '../travel/gaits/index.js';

/** @type {import('./quad-pose.js').Plan} */
export const plan = {
  body: [0, 0.18, -0.07],
  head: [0, 0.23, 0.07],
  earL: [0.075, 0.33, 0.09],
  earR: [-0.075, 0.33, 0.09],
  eyes: [0, 0.29, 0.21],
  nose: [0, 0.245, 0.295],
  tail: [0, 0.16, -0.23],
  hips: { fl: [0.075, 0.15, 0.07], fr: [-0.075, 0.15, 0.07], hl: [0.1, 0.13, -0.12], hr: [-0.1, 0.13, -0.12] },
  paws: { fl: [0.08, 0, 0.11], fr: [-0.08, 0, 0.11], hl: [0.115, 0, -0.1], hr: [-0.115, 0, -0.1] },
  toe: { front: 0.04, hind: 0.085 },
  ankle: 0.028,
};

export const neutral = () => ({ ...neutralOf(plan), tipPitch: 0, tipYaw: 0 });

const gait = gaitOf('mouse');
/** How high a paw swings. */
const LIFT = { front: 0.055, hind: 0.065 };

/** @param {number} y @param {number} z @param {number} a @returns {[number, number]} turned by a pitch */
const pitched = (y, z, a) => [y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)];

/** Where a point of the head at rest is now, with the body and head pitched as they are. */
function headPoint(s, [x, y, z]) {
  const [, head, at] = [plan.body, plan.head, [x, y, z]];
  const [hy, hz] = pitched(at[1] - head[1], at[2] - head[2], s.headPitch);
  const onBody = [at[0], head[1] - s.headDrop + hy, head[2] + s.headFwd + hz];
  const [by, bz] = pitched(onBody[1] - plan.body[1], onBody[2] - plan.body[2], s.pitch);
  return [x, plan.body[1] + s.bob + by, plan.body[2] + s.fwd + bz];
}

/** A front paw goes from where it rests to `to`, `much` of the way. */
function reach(s, foot, to, much) {
  for (const [i, axis] of /** @type {const} */ (['x', 'y', 'z']).entries()) s[`${foot}${axis}`] += (to[i] - s[`${foot}${axis}`]) * much;
}

/** Sitting up on its hind feet, `up` of the way. */
function sit(s, up) {
  s.pitch -= 0.72 * up;
  s.bob += 0.035 * up;
  s.headPitch += 0.62 * up;
  // The tail stays on the floor behind it instead of tipping into it.
  s.tailPitch += 0.74 * up;
}

/**
 * Washing its whiskers, `k` from start to end: it sits up, rubs its nose with
 * both paws in small rounds, then draws them in long strokes from behind its
 * ears down over its face (docs/research/animals.md).
 */
export function wash(s, k) {
  const up = ease(0, 0.14, k) * (1 - ease(0.86, 1, k));
  sit(s, up);
  const small = clamp01((k - 0.14) / 0.36);
  const long = clamp01((k - 0.5) / 0.36);
  const stroke = long > 0 ? 0.5 - 0.5 * Math.cos(long * Math.PI * 4) : 0;
  s.headPitch += 0.14 * stroke * up;
  const nose = headPoint(s, [0, 0.215, 0.29]);
  const behind = headPoint(s, [0, 0.33, 0.15]);
  for (const [foot, side] of /** @type {const} */ ([['fl', 1], ['fr', -1]])) {
    const round = small * Math.PI * 6 + (side > 0 ? 0 : 0.6);
    const wide = long > 0 ? 0.03 + 0.075 * stroke : 0.035;
    const to = [
      side * (wide + 0.008 * Math.cos(round) * (long > 0 ? 0 : 1)),
      nose[1] - 0.012 + (behind[1] - nose[1]) * stroke + 0.022 * Math.sin(round) * (long > 0 ? 0 : 1),
      nose[2] + (behind[2] - nose[2]) * stroke + 0.012,
    ];
    reach(s, foot, to, up);
  }
  s.frontPitch -= 1.1 * up;
  s.eyes *= 1 - 0.75 * ease(0.3, 1, stroke) * up;
}

/** What it does while it waits: washes, or looks about with a quick nose. */
function idle(s, m) {
  const washing = now(m.t, m.seed + 2, 6.4, 2.6, 0.8);
  if (washing >= 0) {
    wash(s, washing);
    return;
  }
  lookAbout(s, m, 3.3, 0.55);
  const sniff = now(m.t, m.seed + 5, 2.1, 0.9, 0.8);
  if (sniff >= 0) s.noseY += Math.sin(sniff * Math.PI * 16) * 0.007 * arch(0, 1, sniff);
}

/** The long tail sways slowly by itself.
 *  @param {import('./quad-pose.js').Shape} s @param {import('./motion.js').Moment} m */
function sway(s, { t, seed, calm, still }) {
  if (calm || still) return;
  s.tipYaw += Math.sin(t * 1.7 + seed) * 0.22;
  s.tailYaw += Math.sin(t * 1.1 + seed * 2) * 0.1;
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
    sway(s, m);
    idle(s, m);
  } else if (how === 'go') {
    const far = pose.far ?? 0;
    walk(s, gait, LIFT, far, k);
    const turn = (far / gait.stride) * Math.PI * 2;
    s.headPitch -= s.rpitch * 0.7;
    s.earBack += 0.3 * k;
    // The tail lifts against the body in every bound.
    s.tailPitch += (0.14 + 0.16 * Math.sin(turn + 1.2)) * k;
    s.tipPitch += 0.2 * Math.sin(turn) * k;
  } else if (how === 'leap') {
    const off = ease(0, 0.18, k);
    const land = ease(0.6, 0.96, k);
    s.headPitch -= s.rpitch * 0.6;
    s.carry = off;
    const push = off * (1 - ease(0.3, 0.62, k));
    for (const foot of ['hl', 'hr']) {
      s[`${foot}z`] += -0.08 * push + 0.045 * land * (1 - ease(0.9, 1, k));
      s[`${foot}y`] += 0.045 * off * (1 - land);
    }
    for (const foot of ['fl', 'fr']) {
      s[`${foot}y`] += 0.065 * off * (1 - land);
      s[`${foot}z`] += 0.045 * land * (1 - ease(0.9, 1, k));
    }
    s.hindPitch += 0.8 * push - 0.25 * land * (1 - ease(0.9, 1, k));
    s.earBack += 0.5 * push;
    s.tailPitch += 0.45 * off * (1 - ease(0.7, 1, k));
    s.tipPitch += 0.2 * arch(0.1, 0.9, k);
  } else if (how === 'gather' || how === 'curl' || how === 'ball') {
    const much = how === 'gather' ? k : 1;
    s.headPitch += 0.1 * much;
    s.earBack += 0.5 * much;
    s.hlx += 0.01 * much;
    s.hrx -= 0.01 * much;
    if (how !== 'gather') {
      s.squash += 0.12;
      s.tailYaw += 0.6;
      s.tipYaw += 0.45;
    }
  } else if (how === 'peek') {
    s.pitch += 0.1 * k;
    s.headFwd += 0.02 * k;
    s.headRoll += 0.32 * k;
    s.headPitch -= 0.12 * k;
    s.earL += 0.22 * k;
    s.fly += 0.045 * k;
    s.flz += 0.03 * k;
  } else if (how === 'turn') {
    const hop = arch(0, 1, k);
    s.bob += 0.04 * hop;
    for (const foot of ['fl', 'fr', 'hl', 'hr']) s[`${foot}y`] += 0.05 * hop;
    s.tailPitch += 0.35 * hop;
    s.earBack += 0.3 * hop;
  } else if (how === 'climb') {
    // It goes up the ladder as it goes over the floor: the gait tips all of it, nose up, and its paws with it.
    s.carry = k;
    walk(s, gait, LIFT, pose.far ?? 0, k);
    // The long tail hangs to one side, curled, clear of the floor under the ladder.
    s.tailPitch += 0.5 * k;
    s.tailYaw += 1.1 * k;
    s.tipYaw += 0.9 * k;
  } else if (how === 'nest') {
    s.bob -= 0.05 * k;
    s.squash += 0.1 * k;
    s.headPitch += 0.14 * k;
    s.earBack += 0.8 * k;
    s.tailYaw += 0.65 * k;
    s.tipYaw += 0.45 * k;
    s.tailPitch -= 0.1 * k;
    s.eyes *= 1 - 0.8 * k;
  } else if (how === 'cheer') {
    // It waves at everybody: sits up, one paw high beside its ear.
    const up = arch(0, 1, k);
    const whole = ease(0, 0.25, k) * (1 - ease(0.75, 1, k));
    sit(s, whole * 0.85);
    const wag = m.calm ? 0 : Math.sin(k * Math.PI * 8) * whole;
    const beside = headPoint(s, [0.155, 0.28, 0.2]);
    reach(s, 'fl', [beside[0] + 0.035 * wag, beside[1] + 0.015 * up, beside[2]], whole);
    reach(s, 'fr', [-0.06, 0.2, 0.09], whole * 0.7);
    s.frontPitch -= 0.8 * whole;
    s.headRoll -= 0.14 * whole;
    s.tipYaw += 0.4 * wag;
  }
  blink(s, m);
}
