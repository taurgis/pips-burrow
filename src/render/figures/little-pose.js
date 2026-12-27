/**
 * @file The little rabbit, mole and hedgehog, as numbers: their body plans and
 * what they do differently. little.js makes their shapes from the grown ones.
 *
 * A little one is not a small copy. Its head is larger and its snout shorter,
 * its legs are shorter and its feet rather large, and a rabbit has short ears.
 * It walks with the gait of its family, but its steps are as small as it is, so
 * it takes more of them, and it is a bit clumsy: it sways, tilts its head and
 * flops down after a leap (docs/research/animals.md).
 */

import { arch, clamp01, now } from './motion.js';
import { roundOf } from './quad-pose.js';
import { gaitOf } from '../travel/gaits/index.js';
import * as hedgehog from 'pips-engine/creatures/animals/hedgehog-pose.js';
import * as mole from './mole-pose.js';
import * as rabbit from './rabbit-pose.js';

/** @typedef {import('./quad-pose.js').Plan} Plan */
/** @typedef {import('./quad-pose.js').Triple} Triple */
/**
 * `size`: how large the little one is drawn beside a grown one. `head`: its head
 * and face, and `muzzle`: how far the snout sticks out, as a share. `ears`, `legs`,
 * `paws`: their size. `pale`: how much lighter its baby coat is.
 * @typedef {{ size: number, head: number, muzzle: number, ears: number, legs: number, paws: number, pale: number }} Make
 */

/** In the adult's head, what lies further forward than this is snout. */
export const SNOUT = 0.12;

/** A place of the grown animal's head, moved to where the little one has it. @returns {Triple} */
export function onHead([x, y, z], grown, young, make) {
  const [hx, hy, hz] = grown.head;
  const [lx, ly, lz] = young.head;
  const dz = z - hz;
  const short = dz > SNOUT ? SNOUT + (dz - SNOUT) * make.muzzle : dz;
  return [lx + (x - hx) * make.head, ly + (y - hy) * make.head, lz + short * make.head];
}

/** The body plan of the little one. @param {Plan} grown @param {Make} make @returns {Plan} */
export function littlePlan(grown, make) {
  const drop = grown.hips.fl[1] * (1 - make.legs);
  const lower = ([x, y, z]) => /** @type {Triple} */ ([x, y - drop, z]);
  /** @type {Plan} */
  const young = {
    ...grown,
    body: lower(grown.body),
    head: lower(grown.head),
    hips: {
      fl: lower(grown.hips.fl), fr: lower(grown.hips.fr), hl: lower(grown.hips.hl), hr: lower(grown.hips.hr),
    },
  };
  if (grown.tail) young.tail = lower(grown.tail);
  if (grown.rump) young.rump = lower(grown.rump);
  young.eyes = onHead(grown.eyes, grown, young, make);
  young.nose = onHead(grown.nose, grown, young, make);
  for (const ear of /** @type {const} */ (['earL', 'earR'])) if (grown[ear]) young[ear] = onHead(grown[ear], grown, young, make);
  if (grown.toe) young.toe = { front: grown.toe.front * make.paws, hind: grown.toe.hind * make.paws };
  return young;
}

/**
 * How much longer the stride of a little one is than its size alone would give,
 * with its feet down that much less of the time: so they still stay where they
 * are, and its legs do not whirr.
 */
export const PACE = 1.4;
/** And how high it picks its paws up, in its own frame: it is a high stepper. */
const HIGH = 0.075;

/** The paws of its own walk, in place of those of its family's. `far` is in its own frame. */
function steps(s, grown, gait, far, k) {
  for (const foot of /** @type {const} */ (['fl', 'fr', 'hl', 'hr'])) {
    const phase = gait.phase[foot.toUpperCase()];
    const [old] = roundOf(far / PACE, gait.stride, gait.duty, phase);
    const [along, up] = roundOf(far, gait.stride * PACE, gait.duty / PACE, phase);
    s[`${foot}z`] += (along - old) * k;
    s[`${foot}y`] = grown.paws[foot][1] + up * HIGH * k;
  }
}

/** What every little one does its own way, on top of what its family does. */
function clumsy(s, pose, m, far, stride) {
  const { how } = pose;
  const k = clamp01(pose.k ?? 0);
  if (m.calm) return;
  if (how === 'go') {
    const sway = Math.sin((far / stride) * Math.PI * 2) * k;
    s.roll += sway * 0.08;
    s.headRoll -= sway * 0.12;
    s.earBack += Math.abs(sway) * 0.2;
  } else if (how === 'leap') {
    // It lands a bit flat, with its paws out.
    const flop = arch(0.78, 1, k);
    s.squash += 0.09 * flop;
    s.flx += 0.025 * flop;
    s.frx -= 0.025 * flop;
  } else if (how === 'stand' && !m.still) {
    // Curious: the head to one side, and now and then a small hop on the spot.
    const tilt = now(m.t, m.seed + 21, 3.4, 1.5, 0.6);
    if (tilt >= 0) s.headRoll += (m.seed % 2 < 1 ? 0.2 : -0.2) * arch(0, 1, tilt);
    const hop = now(m.t, m.seed + 27, 4.6, 0.55, 0.45);
    if (hop >= 0) {
      const up = arch(0, 1, hop);
      s.bob += 0.03 * up;
      for (const foot of ['fl', 'fr', 'hl', 'hr']) s[`${foot}y`] += 0.035 * up;
    }
  } else if (how === 'cheer') {
    // It waves a front paw.
    const whole = arch(0, 1, k);
    s.fly += 0.09 * whole;
    s.flx += (0.03 + 0.03 * Math.sin(k * Math.PI * 8)) * whole;
    s.headRoll -= 0.15 * whole;
  }
}

/** The pose of the little one of a grown animal. @param {{ plan: Plan, shape: Function }} grown */
function little(grown, animal, make) {
  const gait = gaitOf(animal);
  const { stride } = gait;
  /** How much lower its body is, on its shorter legs. */
  const drop = grown.plan.hips.fl[1] * (1 - make.legs);
  return {
    animal,
    make,
    grown: grown.plan,
    plan: littlePlan(grown.plan, make),
    /**
     * @param {import('./quad-pose.js').Shape} s starts at its own rest
     * @param {import('../../contracts.js').Pose} pose `far` is ground in the world: its legs are small, so it goes more rounds
     * @param {import('./motion.js').Moment} m
     */
    shape(s, pose, m) {
      const far = (pose.far ?? 0) / make.size;
      grown.shape(s, { ...pose, far: far / PACE }, m);
      // Low on its legs already, it does not sink as far as a grown one.
      const k = clamp01(pose.k ?? 0);
      if (pose.how === 'nest') s.bob += drop * k;
      else if (pose.how === 'leap') s.bob += 0.02 * arch(0, 0.5, k);
      // On a ladder a paw stays on its rung, so only its place along the body changes.
      if (pose.how === 'go') steps(s, grown.plan, gait, far, k);
      else if (pose.how === 'climb') {
        const high = ['fl', 'fr', 'hl', 'hr'].map((foot) => s[`${foot}y`]);
        steps(s, grown.plan, gait, far, k);
        ['fl', 'fr', 'hl', 'hr'].forEach((foot, i) => { s[`${foot}y`] = high[i]; });
      }
      clumsy(s, pose, m, far / PACE, stride);
    },
  };
}

export const littleRabbit = little(rabbit, 'rabbit', {
  size: 0.62, head: 1.22, muzzle: 0.6, ears: 0.62, legs: 0.72, paws: 1.12, pale: 0.25,
});
export const littleMole = little(mole, 'mole', {
  size: 0.62, head: 1.22, muzzle: 0.45, ears: 1, legs: 0.75, paws: 1.1, pale: 0.16,
});
export const littleHedgehog = little(hedgehog, 'hedgehog', {
  size: 0.62, head: 1.2, muzzle: 0.45, ears: 1, legs: 0.8, paws: 1.12, pale: 0.12,
});
