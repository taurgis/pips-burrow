/**
 * @file How the bat holds itself at any moment, as numbers. bat.js draws them and
 * bat-balls.js follows them.
 *
 * It is built as an animal on four legs whose front paws are its wrists. Its
 * wings are two things: folded along its sides, or open, at `wingL` and `wingR`
 * from 0 to 1. Hanging, it is turned nose down with its belly to the viewer
 * (gaits/bat.js), its wings round its front, and it bends its head up to look.
 */

import {
  arch, blink, breathe, clamp01, ease, lookAbout, now, wingBeat,
} from './motion.js';
import { turned } from './balls.js';
import { neutralOf, walk } from './quad-pose.js';
import { gaitOf } from '../travel/gaits/index.js';
import { hangs } from '../travel/gaits/bat.js';

/** @typedef {import('./quad-pose.js').Triple} Triple */

/** @type {import('./quad-pose.js').Plan} */
export const plan = {
  body: [0, 0.22, -0.04],
  head: [0, 0.29, 0.1],
  earL: [0.075, 0.42, 0.11],
  earR: [-0.075, 0.42, 0.11],
  eyes: [0, 0.355, 0.24],
  nose: [0, 0.3, 0.275],
  tail: [0, 0.18, -0.19],
  hips: { fl: [0.11, 0.24, 0.04], fr: [-0.11, 0.24, 0.04], hl: [0.075, 0.17, -0.14], hr: [-0.075, 0.17, -0.14] },
  paws: { fl: [0.21, 0, 0.1], fr: [-0.21, 0, 0.1], hl: [0.12, 0, -0.17], hr: [-0.12, 0, -0.17] },
  toe: { front: 0.06, hind: 0.05 },
  ankle: 0.03,
};

/** Where a wing starts, on the left. */
export const SHOULDER = /** @type {Triple} */ ([0.095, 0.26, 0.02]);
/** An open wing from its shoulder, on the left: out along x, its front at +z. */
export const WING = Object.freeze({
  wrist: /** @type {Triple} */ ([0.17, 0, 0.09]),
  outline: /** @type {Triple[]} */ ([
    [0, 0, 0.055], [0.17, 0, 0.09], [0.32, 0, 0.02], [0.255, 0, -0.025], [0.27, 0, -0.105],
    [0.19, 0, -0.08], [0.17, 0, -0.155], [0.09, 0, -0.11], [0, 0, -0.15],
  ]),
  middle: /** @type {Triple} */ ([0.12, 0, -0.015]),
  tips: /** @type {Triple[]} */ ([[0.32, 0, 0.02], [0.27, 0, -0.105], [0.17, 0, -0.155]]),
});

/** How far it bends its head up while it hangs: its face is to the viewer. */
const UP = 1.2;

/** A number of each kind that a bat has beside those of any animal on four legs.
 *  @returns {import('./quad-pose.js').Shape} */
export const neutral = () => ({
  ...neutralOf(plan), hang: 0, hangPitch: UP, wingL: 0, wingR: 0, span: 1, chord: 1, flap: 0.25, sweep: 0, wingPitch: -0.55, cape: 0,
});

/**
 * The folded wing from its shoulder, on the left: the elbow up and back, the
 * long fingers along the side, their tip behind the rump.
 */
export const FOLD = Object.freeze({
  elbow: /** @type {Triple} */ ([0.17, 0.19, -0.11]),
  tip: /** @type {Triple} */ ([0.055, -0.21, -0.31]),
  rump: /** @type {Triple} */ ([0.02, -0.11, -0.21]),
  armpit: /** @type {Triple} */ ([0.015, -0.085, -0.01]),
});

/**
 * The wing wrapped round its front, as a cape, for hanging: from the shoulder
 * out to the side, up to the feet and to the middle of its belly (which is down
 * in this frame, the tail being towards -z). Places from the shoulder, on the left.
 */
export const CAPE = Object.freeze({
  outline: /** @type {Triple[]} */ ([
    [0.005, 0, 0.05], [0.085, -0.035, 0.01], [0.095, -0.085, -0.1], [0.02, -0.075, -0.24],
    [-0.035, -0.135, -0.17], [-0.06, -0.15, -0.04], [-0.04, -0.12, 0.05],
  ]),
  middle: /** @type {Triple} */ ([0.03, -0.11, -0.07]),
});

const gait = gaitOf('bat');
const LIFT = { front: 0.055, hind: 0.035 };

/**
 * A look to the side. Hanging, "to the side" is about its own back to front
 * line, so the three angles of the head are worked out from the two turns.
 * @param {Record<string, number>} s @param {number} yaw radians to the viewer's right
 */
export function turnHead(s, yaw) {
  if (s.hang < 0.5) {
    s.headYaw = yaw;
    return;
  }
  const [sc, cc] = [Math.sin(-yaw), Math.cos(-yaw)];
  const [sp, cp] = [Math.sin(s.hangPitch), Math.cos(s.hangPitch)];
  s.headPitch = Math.asin(Math.max(-1, Math.min(1, cc * sp)));
  s.headYaw = Math.atan2(sc * sp, cp);
  s.headRoll = Math.atan2(sc, cc * cp);
}

/** Looks about, twitches an ear, lays its ears back a while, stretches a wing. */
function idle(s, m, hung) {
  lookAbout(s, m, 4.4, 0.45);
  const ear = now(m.t, m.seed + 9, 3.2, 0.6, 0.6);
  if (ear >= 0) {
    const out = arch(0, 1, ear);
    if (m.seed % 2 < 1) s.earL += 0.25 * out;
    else s.earR += 0.25 * out;
  }
  // A long-eared bat folds its ears back when it rests.
  const rest = now(m.t, m.seed + 13, 7.3, 3, 0.5);
  if (rest >= 0) s.earBack += (hung ? 0.5 : 0.9) * ease(0, 0.25, rest) * (1 - ease(0.75, 1, rest));
  // It folds and unfolds a wing.
  const stretch = now(m.t, m.seed + 5, 5.6, 1.5, 0.75);
  if (stretch >= 0) {
    const open = 0.6 * ease(0, 0.35, stretch) * (1 - ease(0.6, 1, stretch));
    if (m.seed % 2 < 1) s.wingL = open;
    else s.wingR = open;
  }
}

/** Hanging from the ceiling by its hind feet. */
function hang(s, how, k, m) {
  s.hang = 1;
  s.carry = 1;
  // Its wings are round it like a cape, and its head is bent well forward, out of them.
  s.cape = 1;
  s.headDrop += 0.075;
  s.headFwd += 0.05;
  // Its hind feet reach past its tail, which is up now; its wrists are tucked to its chest.
  for (const [foot, side] of /** @type {const} */ ([['hl', 1], ['hr', -1]])) {
    Object.assign(s, { [`${foot}x`]: side * 0.085, [`${foot}y`]: 0.18, [`${foot}z`]: -0.275 });
  }
  for (const [foot, side] of /** @type {const} */ ([['fl', 1], ['fr', -1]])) {
    Object.assign(s, { [`${foot}x`]: side * 0.08, [`${foot}y`]: 0.1, [`${foot}z`]: 0.08 });
  }
  let pitch = UP;
  let yaw = s.headYaw;
  s.headYaw = 0;
  if (how === 'stand') {
    if (m.calm || m.still) {
      s.hangPitch = pitch;
      turnHead(s, yaw);
      return;
    }
    // It swings a little, as it hangs: so little that its feet keep their hold.
    s.yaw += Math.sin(m.t * 1.4 + m.seed * 2) * 0.012;
    yaw = s.headYaw;
    idle(s, m, true);
    yaw += s.headYaw;
    s.headYaw = 0;
  } else if (how === 'peek') {
    // It cranes its neck round the corner, ears forward.
    pitch -= 0.25 * k;
    s.headFwd += 0.03 * k;
    s.earBack -= 0.2 * k;
    s.yaw += 0.12 * k;
  } else if (how === 'cheer') {
    // Bats sway, and it half opens its wings.
    const whole = arch(0, 1, k);
    s.yaw += Math.sin(k * Math.PI * 4) * (m.calm ? 0.06 : 0.16) * whole;
    if (!m.calm) {
      s.wingL = 0.6 * whole;
      s.wingR = 0.6 * whole;
      s.flap = 0.25 + Math.sin(k * Math.PI * 6) * 0.3 * whole;
    }
  }
  s.hangPitch = pitch;
  turnHead(s, yaw);
}

/** How much of the folded wing is left while it is open. */
export const folded = (open) => 1 - 0.85 * clamp01(open);

/** A place of the cape (as in `CAPE`) on the side `side`, in the animal's frame at rest of the whole body. */
export function capePoint(s, side, [x, y, z]) {
  const much = folded(side > 0 ? s.wingL : s.wingR) * s.cape;
  return /** @type {Triple} */ ([side * (SHOULDER[0] + x * much), SHOULDER[1] + y * much + s.bob, SHOULDER[2] + z * much + s.fwd]);
}

/**
 * A place of the folded wing (as in `FOLD`) on the side `side`, in the animal's
 * frame at rest of the whole body. As a cape takes its place, it is gone.
 * @param {Record<string, number>} s @param {1|-1} side @param {Triple} at
 */
export function foldPoint(s, side, [x, y, z]) {
  const much = folded(side > 0 ? s.wingL : s.wingR) * (1 - s.cape);
  return /** @type {Triple} */ ([side * (SHOULDER[0] + x * much), SHOULDER[1] + y * much + s.bob, SHOULDER[2] + z * much + s.fwd]);
}

/** The open wings take the wrists along, so that the arm lies along the front of the wing. */
export function reach(s) {
  for (const [foot, side, open] of /** @type {const} */ ([['fl', 1, s.wingL], ['fr', -1, s.wingR]])) {
    if (open <= 0) continue;
    const at = wingPoint(s, side, WING.wrist);
    // The wrist is given at rest of the body, which carries it along.
    const to = [at[0], at[1] - s.bob, at[2] - s.fwd];
    for (const [i, axis] of ['x', 'y', 'z'].entries()) s[`${foot}${axis}`] += (to[i] - s[`${foot}${axis}`]) * open;
  }
}

/**
 * A place of the open wing (as in `WING`, on the left) on the side `side` (1 left,
 * -1 right), in the animal's frame at rest of the whole body.
 * @param {Record<string, number>} s @param {1|-1} side @param {Triple} at
 */
export function wingPoint(s, side, [x, y, z]) {
  const open = side > 0 ? s.wingL : s.wingR;
  const much = open * s.span;
  const flat = turned([side * x * much, y * much, z * much * s.chord], s.wingPitch, -side * s.sweep, side * s.flap);
  return /** @type {Triple} */ ([side * SHOULDER[0] + flat[0], SHOULDER[1] + flat[1] + s.bob, SHOULDER[2] + flat[2] + s.fwd]);
}

/**
 * The shape of one moment.
 * @param {import('./quad-pose.js').Shape} s starts at rest (`neutral`)
 * @param {import('../../contracts.js').Pose} pose
 * @param {import('./motion.js').Moment} m
 */
export function shape(s, pose, m) {
  const { how } = pose;
  const k = clamp01(pose.k ?? 0);
  breathe(s, m);
  // Its root goes by the roof too (gaits/bat.js), so it is set here and not by `moveWith`.
  s.pivot = gait.pivot;
  const root = gait.root?.(how, k, /** @type {any} */ ({ low: pose.low, far: pose.far ?? 0 }));
  if (root) Object.assign(s, { ry: root.y ?? 0, rz: root.z ?? 0, rpitch: root.pitch ?? 0, rroll: root.roll ?? 0 });
  if (hangs(how, pose.low)) {
    hang(s, how, k, m);
  } else if (how === 'stand') {
    if (m.calm || m.still) return;
    idle(s, m, false);
    reach(s);
  } else if (how === 'go' || how === 'climb' || how === 'turn') {
    const far = pose.far ?? 0;
    const much = how === 'turn' ? arch(0, 1, k) : k;
    if (how === 'climb') s.carry = k;
    walk(s, gait, LIFT, how === 'turn' ? k * gait.stride * 2 : far, much);
    const turn = (how === 'turn' ? k * 2 : far / gait.stride) * Math.PI * 2;
    // Sprawled, it sways from one folded wing to the other.
    s.yaw += Math.sin(turn) * 0.11 * much;
    s.headYaw -= Math.sin(turn) * 0.11 * much;
    s.roll += Math.cos(turn) * 0.06 * much;
    s.headRoll -= Math.cos(turn) * 0.06 * much;
    s.bob += Math.abs(Math.cos(turn)) * 0.014 * much;
    s.earBack += 0.2 * much;
    // In a shaft its long ears lie along its back.
    if (how === 'climb') s.earBack += 1.0 * k;
  } else if (how === 'leap') {
    // It lets itself fall, opens its wings wide and takes two beats. In calm motion they stay folded.
    const off = ease(0, 0.18, k);
    const land = ease(0.65, 0.96, k);
    s.carry = off;
    if (!m.calm) {
      const open = ease(0.02, 0.17, k) * (1 - ease(0.82, 0.98, k));
      s.wingL = open;
      s.wingR = open;
      // In the air a bat is mostly wing: swept back, high above its back and then down hard, so that they
      // show from the side. Raised or lowered they are longer than flat: there is more room upward than out
      // to the sides, towards its neighbours.
      const beat = wingBeat(2 * clamp01((k - 0.06) / 0.86));
      s.flap = 0.3 + 0.95 * beat * open;
      s.sweep = (-0.6 - 0.18 * beat) * open;
      s.span = 1 + 0.7 * open * ease(0.22, 1.2, s.flap);
      // A bat's wing is broad: its skin reaches back along the body to its feet.
      s.chord = 1 + 0.5 * open;
      // Its long ears lie back in the air, out of the way of its wings.
      s.earBack += 0.9 * open;
    }
    for (const foot of ['hl', 'hr']) {
      s[`${foot}y`] += 0.06 * off * (1 - land);
      s[`${foot}z`] -= 0.05 * off * (1 - land);
    }
    // It vaults off its wrists, which stay down as the body goes up (vampire bats launch so), and brakes
    // upright with its hind feet forward to land.
    const vault = arch(0, 0.34, k);
    const brake = arch(0.58, 0.98, k);
    s.bob += 0.05 * vault;
    s.pitch -= 0.2 * vault + 0.12 * brake;
    s.bob += 0.02 * brake;
    for (const foot of ['fl', 'fr']) {
      s[`${foot}y`] += 0.06 * off * (1 - land) - 0.05 * vault;
      s[`${foot}z`] -= 0.04 * vault;
    }
    for (const foot of ['hl', 'hr']) s[`${foot}z`] += 0.06 * brake;
    s.headPitch += 0.16 * brake - 0.1 * off * (1 - land);
    reach(s);
  } else if (how === 'gather') {
    s.squash += 0.12 * k;
    s.bob -= 0.035 * k;
    s.headPitch += 0.05 * k;
    s.earBack += 0.5 * k;
  } else if (how === 'peek') {
    s.pitch += 0.04 * k;
    s.headFwd += 0.03 * k;
    s.headRoll += 0.3 * k;
    s.headPitch -= 0.12 * k;
    s.fly += 0.05 * k;
    s.flz += 0.03 * k;
  } else if (how === 'curl' || how === 'ball') {
    s.squash += 0.16;
    s.bob -= 0.04;
    s.earBack += 1.3;
    s.headPitch += 0.4;
  } else if (how === 'nest') {
    s.bob -= 0.05 * k;
    s.squash += 0.1 * k;
    s.earBack += 1.3 * k;
    s.headPitch += 0.15 * k;
    s.eyes *= 1 - 0.8 * k;
  } else if (how === 'cheer') {
    // Up on its hind feet, wings out, and a flap.
    const whole = arch(0, 1, k);
    s.pitch -= 0.35 * whole;
    s.bob += 0.04 * whole;
    s.headPitch += 0.2 * whole;
    const open = (m.calm ? 0.45 : 0.85) * whole;
    s.wingL = open;
    s.wingR = open;
    s.flap = 0.35 + (m.calm ? 0 : Math.sin(k * Math.PI * 6) * 0.45 * whole);
    s.wingPitch = -0.55 - 0.45 * whole;
    reach(s);
  }
  blink(s, m);
}
