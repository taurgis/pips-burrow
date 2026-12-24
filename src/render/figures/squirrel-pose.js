/**
 * @file How the red squirrel holds itself at any moment, as numbers. squirrel.js
 * draws them and the balls of the gap test follow them (chain.js). Its tail is
 * three joints long: it streams back and waves as it bounds, stretches before a
 * leap, pumps in the air and stands up behind it when it sits up
 * (docs/research/animals.md).
 */

import {
  arch, blink, breathe, clamp01, ease, lookAbout, now,
} from './motion.js';
import {
  liftWith, moveWith, swingLeg, tipPaws, walk,
} from './quad-pose.js';
import { gaitOf } from '../travel/gaits/index.js';

/** @type {import('./quad-pose.js').Plan} */
export const plan = {
  body: [0, 0.25, -0.04],
  rump: [0, 0.235, -0.085],
  head: [0, 0.38, 0.1],
  earL: [0.075, 0.56, 0.12],
  earR: [-0.075, 0.56, 0.12],
  eyes: [0, 0.48, 0.26],
  nose: [0, 0.445, 0.31],
  hips: { fl: [0.08, 0.2, 0.09], fr: [-0.08, 0.2, 0.09], hl: [0.11, 0.18, -0.1], hr: [-0.11, 0.18, -0.1] },
  paws: { fl: [0.085, 0, 0.13], fr: [-0.085, 0, 0.13], hl: [0.125, 0, -0.07], hr: [-0.125, 0, -0.07] },
  toe: { front: 0.065, hind: 0.11 },
  ankle: 0.03,
};

/** The tail, from its root. `lean`, `bend`, `curl`: each piece turned about x, forward when above 0. */
export const extras = {
  /** @type {[string, string, [number, number, number]][]} */
  joints: [['tail', 'body', [0, 0.22, -0.2]], ['tail2', 'tail', [0, 0.4, -0.31]], ['tail3', 'tail2', [0, 0.62, -0.3]]],
  /** @param {Record<string, number>} s
   *  @returns {Record<string, import('./chain.js').Frame>} */
  frames: (s) => ({
    tail: { move: [0, s.rumpY, s.rumpZ], turns: [['x', s.lean], ['y', s.tailYaw]], size: 1 - s.sleek },
    tail2: { turns: [['x', s.bend], ['z', s.sway]] },
    tail3: { turns: [['x', s.curl], ['z', s.sway]] },
  }),
};

const gait = gaitOf('squirrel');
/** How high a paw swings in a bound. */
const LIFT = { front: 0.065, hind: 0.08 };

/**
 * Sits up on its haunches with its paws together before its chest, its tail up its back.
 * @param {Record<string, number>} s @param {number} u 0 to 1
 */
export function sitUp(s, u) {
  s.pitch -= 0.72 * u;
  s.bob += 0.03 * u;
  s.headPitch += 0.66 * u;
  s.lean += 0.78 * u;
  s.bend -= 0.1 * u;
  s.curl -= 0.06 * u;
  for (const [foot, side] of /** @type {const} */ ([['fl', 1], ['fr', -1]])) {
    s[`${foot}x`] += (side * 0.028 - s[`${foot}x`]) * u;
    s[`${foot}y`] += (0.255 - s[`${foot}y`]) * u;
    s[`${foot}z`] += (0.175 - s[`${foot}z`]) * u;
  }
  s.frontPitch -= 0.9 * u;
}

/** How far the tail leans to one side while it stands. */
const SIDEWAYS = 0.3;

/** Looks round, sits up to nibble, flicks its tail: what a squirrel does while it waits. */
function idle(s, m) {
  lookAbout(s, m, 3.7, 0.5);
  const up = now(m.t, m.seed + 5, 5.2, 2.6, 0.75);
  if (up >= 0) {
    const u = ease(0, 0.18, up) * (1 - ease(0.82, 1, up));
    sitUp(s, u);
    s.noseY += Math.sin(up * Math.PI * 22) * 0.007 * u;
  }
  const flick = now(m.t, m.seed + 9, 4.1, 0.6, 0.6);
  if (flick >= 0) s.curl += Math.sin(flick * Math.PI * 4) * 0.22 * arch(0, 1, flick);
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
    lean: 0, bend: 0, curl: 0, sway: 0, sleek: 0,
  });
  breathe(s, m);
  moveWith(s, gait, pose, m.calm);
  // Standing and looking, the bush of its tail leans to one side, where it shows beside its head.
  if (how === 'stand' || how === 'peek') s.sway += SIDEWAYS * (how === 'peek' ? k : 1);
  if (how === 'stand') {
    if (m.calm || m.still) return;
    idle(s, m);
  } else if (how === 'go' || how === 'climb') {
    const far = pose.far ?? 0;
    walk(s, gait, LIFT, far, k);
    // In the air the hind feet swing wide and past the front ones, as a squirrel's do.
    for (const [foot, side] of /** @type {const} */ ([['hl', 1], ['hr', -1]])) {
      const g = (far / gait.stride + gait.phase[foot === 'hl' ? 'HL' : 'HR']) % 1;
      if (g < gait.duty) continue;
      const swing = Math.sin((Math.PI * (g - gait.duty)) / (1 - gait.duty)) * k;
      s[`${foot}z`] += 0.075 * swing;
      s[`${foot}x`] += side * 0.035 * swing;
    }
    if (how === 'go') liftWith(s, gait, far, k);
    const turn = (far / gait.stride) * Math.PI * 2;
    // Its back stretches just after the hind feet push off and bunches before they come down again.
    const e = Math.cos(turn - 2 * Math.PI * 0.36);
    const run = how === 'climb' ? 0 : k;
    s.rumpZ += (-0.05 * Math.max(0, e) + 0.035 * Math.max(0, -e)) * run;
    s.rumpY += 0.04 * Math.max(0, -e) * run;
    s.squash += 0.05 * -e * run;
    s.bob += 0.035 * Math.max(0, e) * run;
    // The tail streams out behind and waves one piece after the other, against the bounds.
    s.lean -= (0.25 - 0.09 * Math.sin(turn)) * k + s.rpitch * 0.8;
    s.bend += (0.14 + 0.14 * Math.sin(turn - 1.2)) * k;
    s.curl += 0.2 * Math.sin(turn - 2.4) * k;
    // It sits forward on its legs while it runs, so that its tail has the room behind it.
    s.fwd += 0.085 * k;
    // Its head drawn in a little, clear of the tail of whoever runs before it.
    s.headFwd -= 0.04 * k;
    s.headPitch -= s.rpitch * 0.75;
    if (how === 'climb') s.carry = k;
  } else if (how === 'leap') {
    const off = ease(0, 0.15, k);
    const land = ease(0.6, 0.96, k);
    s.headPitch -= s.rpitch * 0.6;
    s.carry = off;
    s.fwd += 0.09 * off * (1 - 0.8 * land);
    // The hind legs drive off and unfold behind, the front paws tucked; in the air it bunches; the front
    // paws reach down and take the ground first, and the hind feet swing in after them.
    const push = off * (1 - ease(0.34, 0.6, k));
    const tuck = arch(0.36, 0.76, k);
    // Coming down, the hind end is still up: the hind feet hang behind, then swing in past.
    const trail = ease(0.62, 0.74, k) * (1 - ease(0.8, 0.9, k));
    const under = arch(0.8, 1, k);
    const reach = ease(0.5, 0.7, k) * (1 - ease(0.86, 1, k));
    const fold = off * (1 - ease(0.45, 0.66, k));
    s.long += 0.1 * push;
    s.rumpZ += -0.035 * push + 0.035 * tuck;
    s.fwd += 0.045 * push;
    s.rumpY += 0.035 * tuck;
    s.squash += 0.05 * tuck;
    // The body rides up off its legs as they drive and as the front paws reach.
    s.bob += 0.07 * push + 0.03 * reach;
    // The heel comes up first, the toes leave last.
    tipPaws(s, 'hindPitch', 1.9, push * ease(0.08, 0.3, k));
    tipPaws(s, 'hindPitch', 0.2, tuck);
    tipPaws(s, 'hindPitch', 0.9, trail);
    tipPaws(s, 'frontPitch', 0.9, fold);
    tipPaws(s, 'frontPitch', -0.15, reach);
    for (const foot of ['hl', 'hr']) {
      swingLeg(plan, s, foot, -0.65, 1.25, push);
      // Clear of the floor while its long foot points down.
      s[`${foot}y`] += 0.07 * arch(0, 0.52, k);
      swingLeg(plan, s, foot, 0.45, 0.8, tuck);
      swingLeg(plan, s, foot, -0.55, 1.05, trail);
      swingLeg(plan, s, foot, 0.65, 0.9, under);
    }
    for (const foot of ['fl', 'fr']) {
      swingLeg(plan, s, foot, 1.0, 0.7, fold);
      swingLeg(plan, s, foot, 0.8, 1.2, reach);
      s[`${foot}y`] += 0.02 * arch(0.72, 1.01, k);
    }
    for (const foot of ['hl', 'hr']) s[`${foot}y`] += 0.02 * arch(0.72, 1.01, k);
    // The tail goes out straight behind, is pumped in the air, and comes up to brake.
    const pump = m.calm ? 0 : Math.sin(k * Math.PI * 4) * off * (1 - land);
    s.lean += -0.2 * off + 0.3 * land + 0.08 * pump - s.rpitch * 0.9;
    s.bend += 0.14 * off + 0.12 * pump;
    s.curl += -0.1 * off + 0.15 * pump;
    s.tailYaw += (m.calm ? 0 : 0.1 * pump);
    // The tail streams out behind to steer, sleek and low at its root and turned up at the tip, where it
    // has no room to go further; it curls up over the back again after the landing.
    const stream = ease(0.05, 0.3, k) * (1 - ease(0.66, 0.92, k));
    s.lean -= 0.85 * stream;
    s.bend += 0.85 * stream;
    s.fwd += 0.03 * stream;
    s.headFwd -= 0.05 * stream;
    s.sleek = 0.12 * stream;
  } else if (how === 'gather') {
    s.rumpZ += 0.03 * k;
    s.bob -= 0.02 * k;
    s.headPitch += 0.08 * k;
    s.fwd += 0.03 * k;
    s.lean -= 0.16 * k;
    s.bend += 0.28 * k;
    s.curl += 0.12 * k;
  } else if (how === 'curl' || how === 'ball' || how === 'nest') {
    // Squats down and draws its tail over its back, as a squirrel sleeps.
    const much = how === 'nest' ? k : how === 'ball' ? 1 : k;
    s.bob -= 0.06 * much;
    s.squash += 0.08 * much;
    s.headDrop += 0.05 * much;
    s.headPitch += 0.14 * much;
    s.lean += 0.5 * much;
    s.bend += 0.5 * much;
    s.curl += 0.45 * much;
    for (const foot of ['fl', 'fr']) s[`${foot}z`] += 0.03 * much;
    if (how === 'nest') s.eyes *= 1 - 0.8 * k;
  } else if (how === 'peek') {
    // Freezes and looks: head out and to one side, ears up, tail up.
    s.pitch += 0.1 * k;
    s.headFwd += 0.035 * k;
    s.headRoll += 0.32 * k;
    s.headPitch -= 0.1 * k;
    s.lean += 0.1 * k;
    s.fly += 0.06 * k;
    s.flz += 0.03 * k;
  } else if (how === 'turn') {
    const hop = arch(0, 1, k);
    s.bob += 0.04 * hop;
    for (const foot of ['fl', 'fr', 'hl', 'hr']) s[`${foot}y`] += 0.06 * hop;
    // Its tail goes over to one side as it comes round, so that the tip does not stand between its ears.
    s.sway += SIDEWAYS * ease(0, 0.5, k) + 0.18 * Math.sin(k * Math.PI * 2);
    s.fwd += 0.04 * hop;
    s.lean -= 0.1 * hop;
  } else if (how === 'cheer') {
    // Up on its haunches, claps its paws and waves its tail.
    const whole = arch(0, 1, k);
    sitUp(s, whole);
    // Its tail comes out beside it, where it shows from the front: behind its head it is only a knob.
    s.sway += 0.75 * whole;
    if (!m.calm) {
      const beat = Math.sin(k * Math.PI * 8) * whole;
      s.flx += 0.035 * beat;
      s.frx -= 0.035 * beat;
      s.sway += 0.2 * Math.sin(k * Math.PI * 6) * whole;
      s.curl += 0.18 * beat;
    }
  }
  blink(s, m);
}
