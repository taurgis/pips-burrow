/**
 * @file How the badger holds itself at any moment, as numbers. badger.js draws
 * them and the balls of the gap test follow them (balls.js). Beyond the numbers
 * of every four-legged animal it has `jaw`, how far its mouth is open.
 *
 * It turns its head to `look` while it stands or peeks, as everybody does: a
 * head that looks left and right in turns is how it says no.
 */

import {
  arch, blink, breathe, clamp01, ease, lookAbout, now,
} from './motion.js';
import {
  moveWith, neutralOf, swingLeg, tipPaws, walk,
} from './quad-pose.js';
import { gaitOf } from '../travel/gaits/index.js';

/** @type {import('./quad-pose.js').Plan} */
export const plan = {
  body: [0, 0.3, -0.07],
  head: [0, 0.33, 0.15],
  earL: [0.105, 0.44, 0.15],
  earR: [-0.105, 0.44, 0.15],
  eyes: [0, 0.375, 0.31],
  nose: [0, 0.3, 0.415],
  tail: [0, 0.32, -0.34],
  hips: { fl: [0.15, 0.2, 0.09], fr: [-0.15, 0.2, 0.09], hl: [0.16, 0.2, -0.2], hr: [-0.16, 0.2, -0.2] },
  paws: { fl: [0.175, 0, 0.12], fr: [-0.175, 0, 0.12], hl: [0.175, 0, -0.19], hr: [-0.175, 0, -0.19] },
  toe: { front: 0.085, hind: 0.075 },
  ankle: 0.04,
};

export const neutral = () => ({ ...neutralOf(plan), jaw: 0 });

const gait = gaitOf('badger');
/** How high a paw swings: little, it shambles. */
const LIFT = { front: 0.045, hind: 0.04 };

/** A great yawn: head up, mouth wide, eyes shut. */
export function yawn(s, k) {
  const open = ease(0.08, 0.38, k) * (1 - ease(0.66, 0.92, k));
  s.jaw += 0.75 * open;
  s.headPitch -= 0.3 * open;
  s.headDrop -= 0.008 * open;
  s.eyes *= 1 - 0.9 * open;
  s.squash -= 0.035 * open;
  s.earBack += 0.3 * open;
}

/** What it does while it waits: yawns, or snuffles at the floor, or looks about. */
function idle(s, m) {
  const tired = now(m.t, m.seed + 2, 7.6, 2.4, 0.8);
  if (tired >= 0) {
    yawn(s, tired);
    return;
  }
  lookAbout(s, m, 6.1, 0.4);
  const sniff = now(m.t, m.seed + 5, 3.9, 1.7, 0.7);
  if (sniff >= 0) {
    const down = ease(0, 0.22, sniff) * (1 - ease(0.78, 1, sniff));
    s.headPitch += 0.3 * down;
    s.headDrop += 0.02 * down;
    s.noseY += Math.sin(sniff * Math.PI * 14) * 0.008 * down;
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
    const turn = (far / gait.stride) * Math.PI * 2;
    // Snout low, swinging a little, the whole heavy body rolling under it.
    s.headPitch += 0.22 * k;
    s.headDrop += 0.015 * k;
    s.headYaw += Math.sin(turn) * 0.09 * k;
    s.headRoll -= s.rroll * 0.6;
    s.yaw += Math.sin(turn) * 0.035 * k;
    s.bob += Math.abs(Math.cos(turn)) * 0.012 * k;
    s.tailYaw -= Math.sin(turn) * 0.35 * k;
    s.noseY += Math.sin(turn * 2) * 0.004 * k;
  } else if (how === 'leap') {
    // A heavy little hop, as of one who seldom jumps: a shove of the hind legs, and down onto its front paws.
    const off = ease(0, 0.2, k);
    const push = off * (1 - ease(0.36, 0.62, k));
    const reach = ease(0.45, 0.7, k) * (1 - ease(0.86, 1, k));
    s.carry = off;
    tipPaws(s, 'hindPitch', 1.3, push * ease(0.08, 0.3, k));
    tipPaws(s, 'frontPitch', -0.1, reach);
    for (const foot of ['hl', 'hr']) {
      swingLeg(plan, s, foot, -0.6, 1.15, push);
      s[`${foot}y`] += 0.035 * arch(0, 0.8, k);
    }
    for (const foot of ['fl', 'fr']) {
      s[`${foot}y`] += 0.05 * off * (1 - ease(0.4, 0.62, k));
      swingLeg(plan, s, foot, 0.65, 1.12, reach);
      s[`${foot}y`] += 0.02 * arch(0.72, 1.01, k);
    }
    s.headPitch -= s.rpitch * 0.5 + 0.1 * push;
  } else if (how === 'gather' || how === 'curl' || how === 'ball') {
    const much = how === 'gather' ? k : 1;
    s.headPitch += 0.14 * much;
    s.flx += 0.01 * much;
    s.frx -= 0.01 * much;
    if (how !== 'gather') s.squash += 0.1;
  } else if (how === 'peek') {
    // Pushed up against the way out: snout forward, one paw lifted.
    s.pitch += 0.04 * k;
    s.headRoll += 0.22 * k;
    s.headPitch -= 0.08 * k;
    s.earBack += 0.3 * k;
    s.fly += 0.05 * k;
    s.flz += 0.02 * k;
  } else if (how === 'turn') {
    const hop = arch(0, 1, k);
    const step = Math.sin(k * Math.PI * 4);
    for (const foot of ['fl', 'hr']) s[`${foot}y`] += 0.045 * Math.max(0, step);
    for (const foot of ['fr', 'hl']) s[`${foot}y`] += 0.045 * Math.max(0, -step);
    s.bob += 0.01 * hop;
    s.roll += 0.06 * step;
  } else if (how === 'climb') {
    // It goes up the ladder as it goes over the floor: the gait tips all of it, nose up, and its paws with it.
    s.carry = k;
    walk(s, gait, LIFT, pose.far ?? 0, k);
  } else if (how === 'nest') {
    s.bob -= 0.08 * k;
    s.squash += 0.1 * k;
    s.headPitch += 0.2 * k;
    s.headDrop += 0.03 * k;
    s.earBack += 0.5 * k;
    s.eyes *= 1 - 0.85 * k;
  } else if (how === 'cheer') {
    // It rears up, comes down with a heavy thud and nods: seen at one glance.
    const up = ease(0, 0.32, k) * (1 - ease(0.52, 0.66, k));
    s.pitch -= 0.36 * up;
    s.bob += 0.04 * up;
    s.headPitch -= 0.12 * up;
    s.fly += 0.12 * up;
    s.fry += 0.12 * up;
    s.tailPitch += 0.3 * up;
    s.headPitch += 0.32 * arch(0.7, 1, k);
    if (!m.calm) {
      s.squash -= 0.06 * arch(0.63, 0.82, k);
      // The paws paddle while it stands up.
      const beat = Math.sin(k * Math.PI * 12) * 0.035 * up;
      s.fly += beat;
      s.fry -= beat;
      s.earBack += 0.3 * arch(0.63, 0.82, k);
    }
  }
  blink(s, m);
}
