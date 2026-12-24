/**
 * @file How the shelduck holds itself at any moment, as numbers, and where its
 * joints are with those numbers. It is built unlike the others: on two legs that
 * bend backwards, with a neck and two wings. shelduck.js draws the joints and
 * the balls of the gap test are turned by the same ones (shelduck-balls.js), so
 * the two never disagree. No Three.js here.
 *
 * It waddles: its body rolls over the foot that stands and its head goes along,
 * without the nodding of a pigeon, for ducks do not nod. It flutters up and
 * down with open wings (docs/research/animals.md).
 */

import {
  arch, blink, breathe, clamp01, ease, lookAbout, now, wingBeat,
} from './motion.js';
import { roundOf } from './quad-pose.js';
import { gaitOf } from '../travel/gaits/index.js';

/** @typedef {[number, number, number]} Triple */
/** A joint moved by `move` from where it is at rest, then turned about its own place, one turn after the other.
 *  `aim`: turned so that what points down at rest points this way instead. `size`: grown about the joint,
 *  along its own axes at rest.
 *  @typedef {{ move?: Triple, turns?: ['x'|'y'|'z', number][], aim?: Triple, size?: Triple }} Frame */

/** Each joint, its parent and its place at rest, parents first. The legs hang from the root, so that a foot
 *  that stands stays put whatever the body does. @type {[string, string|null, Triple][]} */
export const JOINTS = [
  ['root', null, [0, 0, 0]],
  ['body', 'root', [0, 0.3, -0.03]],
  ['head', 'body', [0, 0.42, 0.11]],
  ['eyes', 'head', [0, 0.632, 0.245]],
  ['nose', 'head', [0, 0.578, 0.27]],
  ['wingL', 'body', [0.138, 0.385, 0.06]],
  ['wingR', 'body', [-0.138, 0.385, 0.06]],
  ['tail', 'body', [0, 0.33, -0.25]],
  ['leg_l', 'root', [0.078, 0.23, -0.03]],
  ['shin_l', 'root', [0.084, 0.134, -0.1]],
  ['paw_l', 'root', [0.088, 0, 0.005]],
  ['leg_r', 'root', [-0.078, 0.23, -0.03]],
  ['shin_r', 'root', [-0.084, 0.134, -0.1]],
  ['paw_r', 'root', [-0.088, 0, 0.005]],
];

/** The end of a shin above its foot. */
const ANKLE = 0.024;
const between = (/** @type {Triple} */ a, /** @type {Triple} */ b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const restOf = (/** @type {string} */ name) => /** @type {[string, string|null, Triple]} */ (JOINTS.find(([each]) => each === name))[2];
/** How long the two pieces of a leg are at rest. */
export const LEG = Object.freeze({
  thigh: between(restOf('leg_l'), restOf('shin_l')),
  shin: between(restOf('shin_l'), [0.088, ANKLE, 0.005]),
});

/** Every number of how it holds itself, at rest. `spread`: the wings open, 0 to 1. `flap`: and beating. */
export const neutral = Object.freeze({
  bx: 0, by: 0, bz: 0, pitch: 0, yaw: 0, roll: 0, squash: 0,
  headPitch: 0, headYaw: 0, headRoll: 0, headFwd: 0, headDrop: 0, eyes: 1,
  spread: 0, flap: 0, tailYaw: 0, tailPitch: 0,
  // Its two feet go by the names of a front pair (left, right), so that the drawing steps them from one pose
  // into the next (drawing.js). It has no hind pair; those numbers stay 0.
  flx: 0.088, fly: 0, flz: 0.005, frx: -0.088, fry: 0, frz: 0.005,
  hlx: 0, hly: 0, hlz: 0, hrx: 0, hry: 0, hrz: 0,
});

/** One turn of a point about the origin. */
export function turned(/** @type {Triple} */ [x, y, z], /** @type {['x'|'y'|'z', number]} */ [axis, a]) {
  const c = Math.cos(a);
  const s = Math.sin(a);
  if (axis === 'x') return /** @type {Triple} */ ([x, y * c - z * s, y * s + z * c]);
  if (axis === 'y') return /** @type {Triple} */ ([x * c + z * s, y, -x * s + z * c]);
  return /** @type {Triple} */ ([x * c - y * s, x * s + y * c, z]);
}

/** Where a point of the body, at rest, is now. */
function onBody(/** @type {Record<string, number>} */ s, /** @type {Triple} */ [x, y, z]) {
  const at = restOf('body');
  let own = /** @type {Triple} */ ([(x - at[0]) * (1 + s.squash * 0.35), (y - at[1]) * (1 - s.squash), (z - at[2]) * (1 + s.squash * 0.25)]);
  for (const turn of bodyTurns(s)) own = turned(own, turn);
  return /** @type {Triple} */ ([at[0] + s.bx + own[0], at[1] + s.by + own[1], at[2] + s.bz + own[2]]);
}

const bodyTurns = (s) => /** @type {['x'|'y'|'z', number][]} */ ([['z', s.roll], ['x', s.pitch], ['y', s.yaw]]);

/**
 * The knee of a leg: what a duck shows as one is its ankle, which bends back.
 * @param {Triple} hip @param {Triple} end @returns {Triple}
 */
function knee(hip, end) {
  const { thigh, shin } = LEG;
  const way = /** @type {Triple} */ ([end[0] - hip[0], end[1] - hip[1], end[2] - hip[2]]);
  const far = Math.max(1e-5, Math.hypot(...way));
  const dir = way.map((v) => v / far);
  const reach = Math.min(far, thigh + shin);
  const along = (thigh * thigh - shin * shin + reach * reach) / (2 * reach);
  const out = Math.sqrt(Math.max(0, thigh * thigh - along * along));
  // Backwards, square to the line from hip to foot.
  const back = [dir[2] * dir[0], dir[2] * dir[1], dir[2] * dir[2] - 1];
  const long = Math.hypot(...back) || 1;
  const stretch = Math.max(1, far / (thigh + shin));
  return /** @type {Triple} */ ([0, 1, 2].map((i) => hip[i] + (dir[i] * along + (back[i] / long) * out) * stretch));
}

const minus = (/** @type {Triple} */ a, /** @type {Triple} */ b) => /** @type {Triple} */ ([a[0] - b[0], a[1] - b[1], a[2] - b[2]]);

/**
 * Where every joint is with these numbers: its place in the animal's own frame
 * and, for the figure, its frame.
 * @param {Record<string, number>} s @returns {Record<string, Frame>}
 */
export function frames(s) {
  /** @type {Record<string, Frame>} */
  const out = {
    body: { move: [s.bx, s.by, s.bz], turns: bodyTurns(s) },
    head: {
      move: [0, -s.headDrop, s.headFwd],
      turns: [['z', s.headRoll], ['x', s.headPitch], ['y', s.headYaw]],
    },
    eyes: {},
    nose: {},
    tail: { turns: [['x', s.tailPitch], ['y', s.tailYaw]] },
  };
  // A folded wing lies back along the side; open, it sticks out sideways and beats.
  for (const [name, side] of /** @type {const} */ ([['wingL', 1], ['wingR', -1]])) {
    out[name] = {
      move: [side * 0.012 * s.spread, 0.01 * s.spread, 0],
      // Open, it also turns about its own length, so that it lies flat in the air.
      turns: [['z', -side * 1.05 * s.spread], ['y', -side * 1.22 * s.spread], ['z', side * s.flap]],
      // A duck's wing is far longer than it looks folded: raised, where there is room, it shows its length.
      size: [1, 1 + 0.3 * s.spread * ease(0.7, 1.2, s.flap), 1 + 0.5 * s.spread * ease(0.7, 1.2, s.flap)],
    };
  }
  for (const [letter, side, foot] of /** @type {const} */ ([['l', 'L', [s.flx, s.fly, s.flz]], ['r', 'R', [s.frx, s.fry, s.frz]]])) {
    const hipRest = restOf(`leg_${letter}`);
    const hip = onBody(s, hipRest);
    const end = /** @type {Triple} */ ([foot[0], foot[1] + ANKLE, foot[2]]);
    const bend = knee(hip, end);
    const shinRest = restOf(`shin_${letter}`);
    out[`leg_${letter}`] = { move: minus(hip, hipRest), aim: minus(bend, hip) };
    out[`shin_${letter}`] = { move: minus(bend, shinRest), aim: minus(end, bend) };
    out[`paw_${letter}`] = {
      move: minus(/** @type {Triple} */ (foot), restOf(`paw_${letter}`)),
      turns: [['x', side === 'L' ? s.footL ?? 0 : s.footR ?? 0]],
    };
  }
  return out;
}

const gait = gaitOf('shelduck');
/** How high a foot lifts. */
const LIFT = 0.05;

/** Shakes its tail, looks about, stretches up to see. */
function idle(s, m) {
  lookAbout(s, m, 4.6, 0.6);
  const shake = now(m.t, m.seed + 5, 3.4, 0.9, 0.75);
  if (shake >= 0) {
    const much = arch(0, 1, shake);
    s.tailYaw += Math.sin(shake * Math.PI * 12) * 0.55 * much;
    s.roll += Math.sin(shake * Math.PI * 12) * 0.035 * much;
  }
  const dip = now(m.t, m.seed + 9, 5.3, 1.6, 0.6);
  if (dip >= 0) {
    const down = ease(0, 0.3, dip) * (1 - ease(0.7, 1, dip));
    s.pitch += 0.22 * down;
    s.headPitch += 0.3 * down;
    s.tailPitch += 0.3 * down;
  }
}

/** Sat down on the ground, its legs folded under it, `k` from standing. */
function sit(s, k) {
  s.by -= 0.142 * k;
  s.flz += 0.02 * k;
  s.frz += 0.02 * k;
}

/** One foot of a walk: ahead or behind, and lifted. */
function step(s, key, far, phase, much) {
  const [along, up] = roundOf(far, gait.stride, gait.duty, phase);
  s[`${key}z`] += along * much;
  s[`${key}y`] += up * LIFT * much;
}

/**
 * The shape of one moment.
 * @param {Record<string, number>} s starts at rest
 * @param {import('../../contracts.js').Pose} pose
 * @param {import('./motion.js').Moment} m
 */
export function shape(s, pose, m) {
  const { how } = pose;
  const k = clamp01(pose.k ?? 0);
  Object.assign(s, { footL: 0, footR: 0 });
  breathe(s, m);
  if (how === 'stand') {
    if (m.calm || m.still) return;
    idle(s, m);
  } else if (how === 'go') {
    const far = pose.far ?? 0;
    step(s, 'fl', far, gait.phase.L, k);
    step(s, 'fr', far, gait.phase.R, k);
    // Over the foot that stands: 1 when the left one carries it, -1 the right one.
    const over = Math.cos(2 * Math.PI * (far / gait.stride - gait.duty / 2));
    s.roll -= 0.15 * over * k;
    s.bx += 0.03 * over * k;
    s.by += (0.02 * Math.abs(over) - 0.008) * k;
    s.yaw += 0.11 * over * k;
    s.headRoll += 0.07 * over * k;
    s.headYaw -= 0.08 * over * k;
    s.tailYaw -= 0.22 * over * k;
  } else if (how === 'leap' || how === 'climb') {
    // It flutters: wings out wide, three quick beats, feet hanging, and feet forward to land.
    const off = how === 'climb' ? k : ease(0, 0.14, k);
    const land = how === 'climb' ? 0 : ease(0.62, 0.94, k);
    const fold = how === 'climb' ? 0 : ease(0.86, 1, k);
    const open = off * (1 - fold);
    const beat = how === 'climb' ? (pose.far ?? 0) * 3 : k * 3;
    // Off the floor it shoves with its legs, which trail behind it, nose up, its neck stretched ahead.
    const push = how === 'climb' ? 0 : off * (1 - ease(0.24, 0.52, k));
    if (m.calm) s.spread += 0.3 * open;
    else {
      s.spread += open;
      // The wings go up high first and beat down hard; the body rises with each stroke down.
      s.flap += (0.34 + 0.84 * wingBeat(beat)) * open;
      s.by += 0.016 * Math.sin(beat * Math.PI * 2) * open;
    }
    // Upright to brake before it lands.
    s.pitch += (0.1 * off - 0.3 * push - 0.48 * land) * (1 - fold);
    s.headPitch += 0.26 * land * (1 - fold) - 0.05 * off + 0.24 * push;
    s.headFwd += 0.025 * push;
    const air = off * (1 - ease(0.8, 1, how === 'climb' ? 0 : k));
    for (const foot of ['fl', 'fr']) {
      s[`${foot}y`] += 0.06 * air;
      s[`${foot}z`] += -0.05 * off * (1 - land) * air - 0.06 * push + 0.065 * land * air;
    }
    s.footL = 0.55 * air * (1 - land) - 0.25 * land * air;
    s.footR = s.footL;
    s.tailPitch += 0.35 * land * (1 - fold);
  } else if (how === 'gather') {
    s.by -= 0.05 * k;
    s.pitch += 0.08 * k;
    s.headDrop += 0.05 * k;
    s.spread += 0.24 * k;
    s.flap += 0.22 * k;
  } else if (how === 'curl' || how === 'ball') {
    const much = how === 'ball' ? 1 : k;
    sit(s, much);
    s.headDrop += 0.07 * much;
    s.headFwd -= 0.04 * much;
  } else if (how === 'peek') {
    s.pitch += 0.12 * k;
    s.headFwd += 0.035 * k;
    s.headRoll += 0.34 * k;
    s.headPitch -= 0.14 * k;
    s.fly += 0.05 * k;
    s.flz += 0.02 * k;
  } else if (how === 'turn') {
    // Small waddling steps on the spot.
    const hop = arch(0, 1, k);
    const wave = Math.sin(k * Math.PI * 4);
    s.fly += 0.045 * Math.max(0, wave);
    s.fry += 0.045 * Math.max(0, -wave);
    s.roll -= 0.1 * wave * hop;
    s.tailYaw += 0.3 * wave * hop;
  } else if (how === 'nest') {
    sit(s, k);
    s.headDrop += 0.1 * k;
    s.headFwd -= 0.06 * k;
    s.headPitch += 0.2 * k;
    s.eyes *= 1 - 0.8 * k;
  } else if (how === 'cheer') {
    // Stands tall, beats its wings and wags its tail.
    const whole = arch(0, 1, k);
    s.pitch -= 0.36 * whole;
    s.headPitch += 0.2 * whole;
    s.headDrop -= 0.02 * whole;
    s.spread += 0.85 * whole;
    s.flap += (m.calm ? 0.25 : 0.2 + 0.5 * Math.sin(k * Math.PI * 7)) * whole;
    if (!m.calm) s.tailYaw += Math.sin(k * Math.PI * 14) * 0.6 * whole;
  }
  blink(s, m);
}
