/**
 * @file What Pip does with his four legs, as numbers (docs/research/animals.md).
 * A **sheet** is one moment of him: where his spine, head, paws and tail are, in
 * his model units from the floor under his middle (x to his left, y up, z ahead).
 * solve.js turns a sheet into joints; figure.js draws them and balls.js takes the
 * gap test's balls from them, so that the three never disagree. Every value is a
 * number, so that one sheet can turn into another. No Three.js here.
 */

import { ease } from '../../travel/gaits/ease.js';
import { HIP, restJoints, SHOULDER, TAIL_R } from './rig.js';

/** @typedef {import('../../../contracts.js').How} How */
/** @typedef {{ far?: number, low?: number, turn?: number, y?: number, calm?: boolean }} PipMore */
/** @typedef {Record<string, number>} Sheet */

/** How large he is in the hill, of the figure that all Pip games share. */
export const PIP_SIZE = 0.56;
/** World units in one model unit: the shared figure is built at twice its numbers. */
export const PIP_UNIT = 2 * PIP_SIZE;

/** A trot: the two paws of a diagonal together, each down for less than half of a round. */
export const STRIDE = 0.54;
export const DUTY = 0.4;
/** The front paws; each hind paw goes with the front paw of the other side. */
export const PHASE = Object.freeze({ L: DUTY / 2, R: DUTY / 2 + 0.5 });
/** The ground covered by a paw on the ladder, and the share of the round that it holds. */
export const RUNG = 0.44;
const HOLD = 0.6;

/** Sitting he is drawn this much larger: folded up he fills less of his place. */
const SIT = 1.13;
/** Up on his four paws his body stands this far forward of where the mesh is made, and his head
 *  not: so there is room behind him for his tail. */
const SHIFT = 0.045;

export const PAWS = Object.freeze(['fL', 'fR', 'hL', 'hR']);
const SPINE = Object.freeze(['p', 'm', 'c', 'n', 'h']);

const { PI, abs, atan2, cos, max, min, pow, sin } = Math;
const clamp = (/** @type {number} */ v, a = 0, b = 1) => min(b, max(a, v));
const lerp = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ k) => a + (b - a) * k;
const frac = (/** @type {number} */ v) => v - Math.floor(v);
/** Up at `a`, held from `b` to `c`, down at `d`. */
const during = (/** @type {number} */ t, /** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ c, /** @type {number} */ d) => (
  ease((t - a) / (b - a)) * (1 - ease((t - c) / (d - c))));

/** @param {Sheet} a @param {Sheet} b @param {number} k @returns {Sheet} */
export function mix(a, b, k) {
  /** @type {Sheet} */
  const out = {};
  for (const key in a) out[key] = lerp(a[key], b[key], k);
  return out;
}

/** Set the spine: [y, z] for pelvis, middle, chest, neck and head, and `ahead` of that all but the head. */
function spine(/** @type {Sheet} */ s, /** @type {number[][]} */ list, ahead = 0) {
  list.forEach(([y, z], i) => Object.assign(s, { [`${SPINE[i]}y`]: y, [`${SPINE[i]}z`]: z + (i < 4 ? ahead : 0) }));
}

/** One paw: its place, how far the wrist or hock is folded back, and how the paw is tipped. */
function paw(/** @type {Sheet} */ s, /** @type {string} */ name, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, fold = 0, tip = 0) {
  Object.assign(s, { [`${name}x`]: x, [`${name}y`]: y, [`${name}z`]: z, [`${name}f`]: fold, [`${name}t`]: tip });
}

/** Both paws of a pair, mirrored. */
function pair(/** @type {Sheet} */ s, /** @type {'f'|'h'} */ end, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, fold = 0, tip = 0) {
  paw(s, `${end}L`, x, y, z, fold, tip);
  paw(s, `${end}R`, -x, y, z, fold, tip);
}

/** The tail: six points from its root, given from the pelvis joint. */
function tail(/** @type {Sheet} */ s, /** @type {number[][]} */ points) {
  points.forEach(([x, y, z], i) => Object.assign(s, { [`t${i}x`]: x, [`t${i}y`]: y, [`t${i}z`]: z }));
}

/** Carried low, as a trotting fox has it, curled short behind his hocks: held out level it would be
 *  longer than his place in a tunnel. */
const TAIL_LOW = [[0, 0.015, -0.04], [0, 0.0, -0.088], [0, -0.05, -0.116], [0, -0.128, -0.119], [0, -0.205, -0.112], [0, -0.255, -0.068]];
/** In a leap it streams out behind him. */
const TAIL_OUT = [[0, 0.018, -0.04], [0, 0.02, -0.088], [0, -0.002, -0.122], [0, -0.055, -0.138], [0, -0.13, -0.142], [0, -0.208, -0.14]];
/** Sitting with both front paws up it comes round in front of his hind feet, or his underside
 *  would show there as a bare band. */
export const TAIL_WRAP = Object.freeze([[0, -0.023, -0.052], [-0.08, -0.046, -0.078], [-0.16, -0.04, -0.01], [-0.165, -0.044, 0.095], [-0.05, -0.048, 0.182], [0.095, -0.056, 0.175]]);
/** Round his side to his front paws, as a fox sits. */
const TAIL_SIT = [[0, -0.023, -0.052], [-0.075, -0.046, -0.085], [-0.155, -0.036, -0.035], [-0.182, -0.028, 0.055], [-0.155, -0.046, 0.14], [-0.085, -0.06, 0.195]];

/** On his four paws, at rest: how the mesh is made, but for the tail. @returns {Sheet} */
function standing() {
  const J = restJoints();
  /** @type {Sheet} */
  const s = {};
  for (const [key, name] of /** @type {const} */ ([['p', 'pelvis'], ['m', 'mid'], ['c', 'chest'], ['n', 'neck'], ['h', 'head']])) {
    Object.assign(s, { [`${key}x`]: 0, [`${key}y`]: J[name][1], [`${key}z`]: J[name][2] + (key === 'h' ? 0 : SHIFT) });
  }
  Object.assign(s, {
    // the head's turn: nose down, to his left, rolled to his right
    hp: 0, hw: 0, hr: 0,
    // where shoulders and hips sit from chest and pelvis
    shy: SHOULDER[1], shz: SHOULDER[2], hpy: HIP[1], hpz: HIP[2],
    // how far knees and elbows stick out
    knee: 0.15, elbow: 0.1,
    ear: 0, lids: 0, mouth: 0,
    // 1: his front paws are his mood's to move
    free: 0,
    // how large he is drawn, how thick his tail, and 1 where he may not blink
    size: 1, tr: 1, awake: 0,
  });
  pair(s, 'f', J.fpL[0], J.fpL[1], J.fpL[2] + SHIFT);
  pair(s, 'h', J.hpL[0], J.hpL[1], J.hpL[2] + SHIFT);
  tail(s, TAIL_LOW);
  s.tr = 0.75;
  return s;
}

/** On his haunches, front legs straight, tail round to one side. @returns {Sheet} */
function sitting() {
  const s = standing();
  spine(s, [[0.115, -0.14], [0.19, -0.088], [0.28, -0.029], [0.344, -0.003], [0.505, 0.033]]);
  Object.assign(s, { shy: 0, shz: 0.038, hpy: 0, hpz: 0, knee: 0.9, free: 1, size: SIT, tr: 1 });
  pair(s, 'f', 0.06, 0.024, 0.045);
  pair(s, 'h', 0.105, 0.024, -0.007, -1.25);
  tail(s, TAIL_SIT);
  return s;
}

/** Up off the floor for joy, seen mostly from the front: as he sits, haunches at both sides and his
 *  tail round one of them, with both front paws up and apart. @returns {Sheet} */
export function hopping() {
  const s = sitting();
  spine(s, [[0.125, -0.125], [0.2, -0.078], [0.29, -0.025], [0.354, 0], [0.515, 0.033]]);
  Object.assign(s, { free: 0 });
  pair(s, 'f', 0.105, 0.31, 0.15, 0.4, -0.4);
  pair(s, 'h', 0.115, 0.018, -0.012, -1.1);
  return s;
}

/** Where a paw is in the round `f`: how far ahead of its place, and how far up. Down, it goes back
 *  exactly as fast as he goes on. */
function step(/** @type {number} */ f, /** @type {number} */ duty, /** @type {number} */ reach) {
  if (f < duty) return { along: reach - (f / duty) * 2 * reach, up: 0, part: f / duty };
  const u = (f - duty) / (1 - duty);
  // Off the ground quickly, or a paw would be dragged along.
  return { along: -reach + 2 * reach * ease(u), up: pow(sin(PI * u), 0.6), part: u };
}

/** A trot: diagonal paws together, the wrist folding as a paw comes through, the body lowest on each step. */
function trotting(/** @type {number} */ k, /** @type {PipMore} */ more) {
  const { far = 0, calm = false } = more;
  const s = standing();
  const f = far / STRIDE;
  const reach = (STRIDE * DUTY) / 2 / PIP_UNIT;
  const live = calm ? 0 : k;
  const bob = -0.03 * k - cos(4 * PI * f) * 0.007 * live;
  for (const key of SPINE) s[`${key}y`] += bob;
  s.hy -= 0.018 * k;
  s.hz += 0.002 * k;
  s.hp = 0.06 * k + sin(4 * PI * f) * 0.025 * live;
  for (const [side, x] of /** @type {const} */ ([['L', 1], ['R', -1]])) {
    const front = step(frac(f + PHASE[side]), DUTY, reach);
    const hind = step(frac(f + PHASE[side === 'L' ? 'R' : 'L']), DUTY, reach);
    paw(s, `f${side}`, 0.06 * x, 0.024 + front.up * lerp(0.03, 0.05, calm ? 0 : 1) * k, s[`f${side}z`] + front.along,
      front.up * 0.9 * k, front.up * 0.7 * k);
    // His hind paws a little forward of where they stand, or his hocks would stick out behind him.
    paw(s, `h${side}`, 0.064 * x, 0.024 + hind.up * lerp(0.025, 0.038, calm ? 0 : 1) * k, s[`h${side}z`] + 0.03 + hind.along,
      hind.up * 0.35 * k, hind.up * 0.5 * k);
  }
  // The tail sways against the steps.
  for (let i = 1; i < 6; i++) s[`t${i}x`] += sin(2 * PI * f - i * 0.6) * 0.008 * i * live;
  s.mouth = calm ? 0 : 0.1 * k;
  return s;
}

/** Gathered for a leap: haunches down, chest low, all four paws under him. */
function crouched() {
  const s = standing();
  spine(s, [[0.19, -0.23], [0.205, -0.13], [0.215, -0.027], [0.262, 0.02], [0.4, 0.108]], SHIFT);
  Object.assign(s, { knee: 0.35, elbow: 0.35, ear: 0.45, hp: -0.04, awake: 1 });
  // His paws stay about where he stood on them.
  pair(s, 'f', 0.064, 0.024, 0.067);
  pair(s, 'h', 0.068, 0.024, -0.182, -0.35);
  return s;
}

/** The moments of a leap: the push off the hind legs, the flight, the reach for the ground. */
function leapFrames(/** @type {boolean} */ calm) {
  const push = standing();
  spine(push, [[0.225, -0.165], [0.285, -0.072], [0.34, 0.022], [0.395, 0.07], [0.53, 0.118]]);
  Object.assign(push, { ear: 0.6, hp: -0.16, elbow: 0.3, knee: 0.1, mouth: calm ? 0 : 0.3 });
  pair(push, 'f', 0.068, 0.27, 0.17, 1.3, 0.8);
  pair(push, 'h', 0.075, 0.03, -0.235, -0.35, 0.8);
  // Stretched out: his front paws reach ahead under his chin, his hind legs trail.
  const flight = standing();
  spine(flight, [[0.3, -0.17], [0.32, -0.072], [0.325, 0.022], [0.37, 0.068], [0.5, 0.118]]);
  Object.assign(flight, { ear: 0.75, hp: -0.1, knee: 0.1, elbow: 0.05, mouth: calm ? 0 : 0.45 });
  pair(flight, 'f', 0.075, 0.245, 0.235, 0.15, 0.15);
  pair(flight, 'h', 0.085, 0.135, -0.27, -0.45, 0.9);
  const reach = standing();
  spine(reach, [[0.345, -0.165], [0.325, -0.07], [0.27, 0.022], [0.295, 0.07], [0.41, 0.118]]);
  Object.assign(reach, { ear: 0.55, hp: 0.1, knee: 0.45, mouth: calm ? 0 : 0.25 });
  pair(reach, 'f', 0.07, 0.05, 0.2, -0.15);
  pair(reach, 'h', 0.1, 0.17, -0.2, -0.5, 0.3);
  for (const s of [push, flight, reach]) {
    tail(s, TAIL_OUT);
    s.awake = 1;
  }
  const land = mix(crouched(), standing(), 0.4);
  return [[0, crouched()], [0.22, push], [0.5, flight], [0.8, reach], [1, land]];
}

function leaping(/** @type {number} */ k, /** @type {PipMore} */ more) {
  const frames = /** @type {[number, Sheet][]} */ (leapFrames(Boolean(more.calm)));
  const next = max(1, frames.findIndex(([at]) => at >= k));
  const [[from, a], [to, b]] = [frames[next - 1], frames[next]];
  return mix(a, b, ease((k - from) / (to - from)));
}

/** Leaning round the corner: low in front, one paw on the edge, his face to the child. */
function peeking(/** @type {number} */ k, /** @type {PipMore} */ more) {
  const face = atan2(sin(more.turn ?? 0), cos(more.turn ?? 0));
  const s = standing();
  spine(s, [[0.255, -0.232], [0.24, -0.13], [0.225, -0.03], [0.275, 0.02], [0.425, 0.098]], SHIFT);
  Object.assign(s, { hw: clamp(-face, -0.85, 0.85), hr: 0.24, hp: 0.04 });
  paw(s, 'fL', 0.075, 0.024, 0.13);
  paw(s, 'fR', -0.064, 0.024, 0.005);
  return mix(sitting(), s, k);
}

/** Up or down a ladder, his body upright. The rungs stay where they are, so his paws follow from how
 *  high he is. */
function climbing(/** @type {PipMore} */ more) {
  const reach = (RUNG * HOLD) / 2 / PIP_UNIT;
  const f = (more.y ?? 0) / RUNG;
  const one = step(frac(f + HOLD / 2), HOLD, reach);
  const two = step(frac(f + HOLD / 2 + 0.5), HOLD, reach);
  const s = standing();
  spine(s, [[0.205, -0.075], [0.295, -0.062], [0.385, -0.048], [0.45, -0.035], [0.585, 0.0]]);
  Object.assign(s, { shy: 0.02, shz: 0.028, hpy: 0, hpz: 0.012, knee: 1.4, elbow: 1.3, ear: 0.3 });
  s.px = (one.up - two.up) * 0.012;
  // A front paw and the other hind paw move together.
  paw(s, 'fL', 0.105, 0.485 + one.along, 0.13 - one.up * 0.045, -2.2, -1.3);
  paw(s, 'fR', -0.105, 0.485 + two.along, 0.13 - two.up * 0.045, -2.2, -1.3);
  paw(s, 'hL', 0.125, 0.135 + two.along, 0.115 - two.up * 0.045, -1.1, -1.0);
  paw(s, 'hR', -0.125, 0.135 + one.along, 0.115 - one.up * 0.045, -1.1, -1.0);
  // Low and aside, so that the ladder and his paws show.
  tail(s, [[0, -0.045, -0.035], [0.085, -0.09, -0.052], [0.17, -0.085, -0.04], [0.22, -0.035, -0.02], [0.23, 0.045, 0], [0.215, 0.125, 0.012]]);
  return s;
}

/** To bed: he sits, yawns, pulls the blanket up to his chin and sleeps, head to one side. `k` 0 to 1. */
function lying(/** @type {number} */ k) {
  const down = ease(k / 0.35);
  const over = ease((k - 0.55) / 0.35);
  const yawn = during(k, 0.16, 0.28, 0.38, 0.5);
  const pull = ease((k - 0.45) / 0.3);
  const s = sitting();
  spine(s, [[0.11, -0.14], [0.182, -0.093], [0.262, -0.041], [0.325, -0.013], [0.49, 0.027]]);
  s.hx = -0.035 * over;
  s.hr = 0.42 * over;
  s.hp = 0.14 * over - 0.34 * yawn;
  s.ear = 0.45 * over;
  pair(s, 'f', lerp(0.066, 0.075, pull), lerp(0.024, 0.3, pull), lerp(0.077, 0.155, pull), -0.9 * pull, -0.9 * pull);
  s.free = 1 - down;
  s.mouth = yawn * 1.25;
  s.lids = max(yawn * 0.95, ease((k - 0.7) / 0.25));
  return mix(sitting(), s, down);
}

/** A family that is together: under a roof he sits up and claps; in the open his own cheer does it. */
function cheering(/** @type {number} */ k, /** @type {PipMore} */ more) {
  const { low = 0, calm = false } = more;
  const s = sitting();
  const up = sitting();
  const lift = calm ? 0 : 0.02 * k;
  for (const key of ['cy', 'ny', 'hy']) up[key] += lift;
  pair(up, 'f', 0.105 + 0.035 * (1 - k), 0.32 + 0.025 * k, 0.16, 0.4, -0.4);
  Object.assign(up, { free: 0, ear: 0.3, mouth: 0.6 });
  return mix(s, up, low);
}

/**
 * How far a roof is over him (`Pose.low`): all the way soon after he is under it, and in every leap,
 * which goes in at a mouth too fast to duck on the way. @param {How} how @param {number} [low]
 */
export const duck = (how, low = 0) => (how === 'leap' ? 1 : clamp(low * 3));

/** His tail lies on the floor where he is low, and never goes into it. */
function grounded(/** @type {Sheet} */ s) {
  for (let i = 1; i < 6; i++) s[`t${i}y`] = max(s[`t${i}y`], TAIL_R[min(i, 4)] * s.tr + 0.008 - s.py);
  return s;
}

/**
 * What his body does in a pose. `more` is the pose itself: `far`, `low`, `turn`, `y`, `calm`.
 * @param {How} how @param {number} [k] @param {PipMore} [more] @returns {Sheet}
 */
export function pipSheet(how, k = 0, more = {}) {
  const t = clamp(k);
  const asked = { ...more, low: duck(how, more.low) };
  return grounded(shape(how, t, asked));
}

function shape(/** @type {How} */ how, /** @type {number} */ t, /** @type {PipMore} */ asked) {
  if (how === 'go' || how === 'turn') return trotting(how === 'go' ? t : 0, asked);
  if (how === 'gather' || how === 'curl' || how === 'ball') return mix(standing(), crouched(), t);
  if (how === 'leap') return leaping(t, asked);
  if (how === 'peek') return peeking(t, asked);
  if (how === 'climb') return climbing(asked);
  if (how === 'nest') return lying(t);
  if (how === 'cheer') return cheering(t, asked);
  return sitting();
}

/** How far the largest paw moves between two sheets, ahead or aside. */
export const pawsApart = (/** @type {Sheet} */ a, /** @type {Sheet} */ b) => (
  max(...PAWS.map((name) => abs(a[`${name}z`] - b[`${name}z`]))));
