/**
 * @file What Pip does on his way through the hill (contracts.js, `Pose`): he trots, gathers, leaps
 * into a tunnel, looks round the corner, climbs and goes to bed. The sheets that he shares with the
 * other Pip games are in poses.js. No Three.js here.
 */

import { ease } from '../../travel/gaits/ease.js';
import { crouched, grounded, sitting, standing } from './poses.js';
import { along, clamp, lerp, mix, pair, paw, PAWS, spine, tail } from './sheet.js';

/** @typedef {import('../../../contracts.js').How} How */
/** @typedef {{ far?: number, low?: number, turn?: number, y?: number, calm?: boolean }} PipMore */
/** @typedef {import('./sheet.js').Sheet} Sheet */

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

/** Up on his four paws his body stands this far forward of where the mesh is made, and his head
 *  not: so there is room behind him for his tail. */
const SHIFT = 0.045;

const { PI, abs, atan2, cos, max, pow, sin } = Math;
const frac = (/** @type {number} */ v) => v - Math.floor(v);
/** Up at `a`, held from `b` to `c`, down at `d`. */
const during = (/** @type {number} */ t, /** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ c, /** @type {number} */ d) => (
  ease((t - a) / (b - a)) * (1 - ease((t - c) / (d - c))));

/** In a leap it streams out behind him. */
const TAIL_OUT = [[0, 0.018, -0.04], [0, 0.02, -0.088], [0, -0.002, -0.122], [0, -0.055, -0.138], [0, -0.13, -0.142], [0, -0.208, -0.14]];
/** Where a paw is in the round `f`: how far ahead of its place, and how far up. Down, it goes back
 *  exactly as fast as he goes on. `last` grows from 0 to 1 at the end of that, when only his toes
 *  are left on the ground, and `fold` is how far the leg is folded: most as it comes through. */
function step(/** @type {number} */ f, /** @type {number} */ duty, /** @type {number} */ reach) {
  if (f < duty) return { along: reach - (f / duty) * 2 * reach, up: 0, fold: 0, last: ease((f / duty - 0.6) / 0.4), out: 0 };
  const u = (f - duty) / (1 - duty);
  return {
    // It trails a moment, and at the end it comes a little back to meet the ground.
    along: -reach + 2 * reach * ease(u) - sin(2 * PI * u) * 0.012,
    // Off the ground quickly, or a paw would be dragged along.
    up: pow(sin(PI * u), 0.6),
    fold: pow(sin(PI * pow(u, 0.75)), 1.2),
    last: 1 - ease(u / 0.35),
    out: ease((u - 0.6) / 0.25) * (1 - ease((u - 0.88) / 0.12)),
  };
}

/** A trot: diagonal paws together, and between two steps all four off the ground. His hips go up and
 *  down most, his chest less and a moment later, and his head stays level, on where he is going. */
function trotting(/** @type {number} */ k, /** @type {PipMore} */ more) {
  const { far = 0, calm = false } = more;
  const s = standing();
  const f = far / STRIDE;
  const reach = (STRIDE * DUTY) / 2 / PIP_UNIT;
  const live = calm ? 0 : k;
  // Where a paw tips up on its toes, its middle comes off the floor. The body is lowest in the middle of each step.
  const bob = (/** @type {number} */ late, /** @type {number} */ much) => -cos(4 * PI * (f - late)) * much * live;
  s.py += -0.028 * k + bob(0, 0.0095);
  s.my += -0.028 * k + bob(0.02, 0.008);
  s.cy += -0.03 * k + bob(0.045, 0.0065);
  s.ny += -0.036 * k + bob(0.05, 0.005);
  s.hy += -0.048 * k + bob(0.06, 0.0025);
  s.hz += 0.002 * k;
  s.hp = 0.06 * k + bob(0.03, 0.012);
  // Over the paws that stand: his hips to one side, his chest to the other.
  const side = cos(2 * PI * f) * live;
  s.px -= 0.009 * side;
  s.cx += 0.008 * side;
  s.nx += 0.004 * side;
  for (const [name, x] of /** @type {const} */ ([['L', 1], ['R', -1]])) {
    const front = step(frac(f + PHASE[name]), DUTY, reach);
    const hind = step(frac(f + PHASE[name === 'L' ? 'R' : 'L']), DUTY, reach);
    // Fast, his paws come down nearly in one line.
    paw(s, `f${name}`, 0.05 * x, 0.024 + max(front.up * lerp(0.028, 0.05, calm ? 0 : 1), front.last * 0.009) * k, s[`f${name}z`] + front.along,
      (front.fold * 1.35 - 0.12 * front.out) * k, (front.fold * 0.95 + 0.25 * front.last - 0.25 * front.out) * k);
    // His hind paws a little forward of where they stand, or his hocks would stick out behind him.
    paw(s, `h${name}`, 0.056 * x, 0.024 + max(hind.up * lerp(0.022, 0.034, calm ? 0 : 1), hind.last * 0.014) * k, s[`h${name}z`] + 0.03 + hind.along,
      (hind.fold * 0.5 + 0.12 * hind.last) * k, (hind.fold * 0.55 + 0.4 * hind.last - 0.15 * hind.out) * k);
  }
  // The tail sways against the steps and floats up and down after his hips.
  for (let i = 1; i < 6; i++) {
    s[`t${i}x`] += sin(2 * PI * f - i * 0.6) * 0.008 * i * live;
    s[`t${i}y`] += bob(0.03 + 0.035 * i, 0.0022 * i);
  }
  s.mouth = calm ? 0 : 0.1 * k;
  return s;
}

/** The moments of a leap into a tunnel: the push off the hind legs, the flight, his back round at
 *  the top, the reach for the ground, and giving with it. */
function leapFrames(/** @type {boolean} */ calm) {
  const push = standing();
  spine(push, [[0.245, -0.16], [0.31, -0.072], [0.36, 0.018], [0.41, 0.064], [0.535, 0.118]]);
  Object.assign(push, { ear: 0.45, hp: -0.16, elbow: 0.2, knee: 0.05, mouth: calm ? 0 : 0.3 });
  paw(push, 'fL', 0.064, 0.275, 0.165, 1.35, 0.9);
  paw(push, 'fR', -0.064, 0.25, 0.14, 1.4, 0.9);
  pair(push, 'h', 0.075, 0.03, -0.235, 0.1, 0.8);
  // Drawn out: his hind legs trail as they left the ground, his front paws come up under his chin.
  const flight = standing();
  spine(flight, [[0.29, -0.17], [0.32, -0.074], [0.335, 0.02], [0.38, 0.068], [0.505, 0.118]]);
  Object.assign(flight, { ear: 0.7, hp: -0.05, knee: 0.1, elbow: 0.1, mouth: calm ? 0 : 0.45 });
  paw(flight, 'fL', 0.068, 0.24, 0.205, 0.8, 0.6);
  paw(flight, 'fR', -0.068, 0.225, 0.175, 0.95, 0.7);
  paw(flight, 'hL', 0.08, 0.13, -0.265, -0.35, 1.1);
  paw(flight, 'hR', -0.08, 0.145, -0.25, -0.45, 1.1);
  const top = standing();
  spine(top, [[0.315, -0.155], [0.348, -0.066], [0.33, 0.025], [0.36, 0.07], [0.468, 0.118]]);
  Object.assign(top, { ear: 0.6, hp: 0.08, elbow: 0.15, knee: 0.15, mouth: calm ? 0 : 0.4 });
  paw(top, 'fL', 0.066, 0.17, 0.215, 0.3, 0.25);
  paw(top, 'fR', -0.066, 0.175, 0.185, 0.5, 0.35);
  paw(top, 'hL', 0.082, 0.155, -0.215, -0.6, 0.8);
  paw(top, 'hR', -0.082, 0.165, -0.225, -0.6, 0.8);
  const reach = standing();
  spine(reach, [[0.35, -0.16], [0.335, -0.066], [0.27, 0.022], [0.292, 0.07], [0.4, 0.118]]);
  Object.assign(reach, { ear: 0.45, hp: 0.14, knee: 0.25, mouth: calm ? 0 : 0.25 });
  paw(reach, 'fL', 0.068, 0.04, 0.19, -0.1, 0);
  paw(reach, 'fR', -0.068, 0.062, 0.16, 0.05, 0.05);
  paw(reach, 'hL', 0.085, 0.165, -0.19, -0.5, 0.6);
  paw(reach, 'hR', -0.085, 0.15, -0.175, -0.5, 0.6);
  for (const s of [push, flight, top, reach]) {
    tail(s, TAIL_OUT);
    s.awake = 1;
  }
  const land = mix(crouched(), standing(), 0.4);
  return /** @type {[number, Sheet][]} */ ([[0, crouched()], [0.2, push], [0.42, flight], [0.62, top], [0.84, reach], [1, land]]);
}
const leaps = { calm: leapFrames(true), lively: leapFrames(false) };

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
  paw(s, 'hL', 0.125, 0.138 + two.along, 0.115 - two.up * 0.045, -1.1, -1.0);
  paw(s, 'hR', -0.125, 0.138 + one.along, 0.115 - one.up * 0.045, -1.1, -1.0);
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

/** His tail swept `by` round its root, and `up` at its end: turned, no piece of it grows or shrinks. */
function sweep(/** @type {Sheet} */ s, /** @type {number} */ by, /** @type {number} */ up) {
  for (let i = 1; i < 6; i++) {
    const [x, z] = [s[`t${i}x`] - s.t0x, s[`t${i}z`] - s.t0z];
    s[`t${i}x`] = s.t0x + x * cos(by) + z * sin(by);
    s[`t${i}z`] = s.t0z + z * cos(by) - x * sin(by);
    s[`t${i}y`] += up * pow(i / 5, 1.5);
  }
}

/** A family that is together: under a roof, where there is no room to leap, he bounces on his haunches
 *  and tramples with his front paws, his head thrown from side to side, his ears spread and his tail
 *  sweeping, as a fox that cannot wait; in the open his own cheer does it. */
function cheering(/** @type {number} */ k, /** @type {PipMore} */ more) {
  const { low = 0, calm = false } = more;
  const s = sitting();
  const up = sitting();
  const on = during(k, 0, 0.14, 0.82, 1);
  const live = calm ? 0 : on;
  // Two and a half times from one paw to the other in his second.
  const beat = sin(k * 5 * PI) * live;
  const late = sin(k * 5 * PI - 0.7) * live;
  const bounce = abs(beat);
  for (const [key, much] of /** @type {const} */ ([['px', 0.01], ['mx', -0.004], ['cx', -0.022]])) up[key] += beat * much;
  for (const [key, much] of /** @type {const} */ ([['nx', 0.03], ['hx', 0.042]])) up[key] -= late * much;
  for (const [key, much] of /** @type {const} */ ([['my', 0.012], ['cy', 0.026], ['ny', 0.03], ['hy', 0.034]])) up[key] += (bounce - live) * much;
  up.hr = 0.2 * late;
  up.hp = -0.13 * on;
  for (const [name, x] of /** @type {const} */ ([['fL', 1], ['fR', -1]])) {
    const lift = max(0, beat * x);
    paw(up, name, 0.06 * x, 0.024 + 0.17 * lift, 0.045 + 0.085 * lift, 1.2 * lift, 0.8 * lift);
  }
  sweep(up, 0.03 * live - 0.28 * late, 0.1 * live - 0.08 * late);
  Object.assign(up, { free: 0, ear: 0.55 * on, mouth: 0.95 * on });
  return mix(s, up, low);
}

/**
 * How far a roof is over him (`Pose.low`): all the way soon after he is under it, and in every leap,
 * which goes in at a mouth too fast to duck on the way. @param {How} how @param {number} [low]
 */
export const duck = (how, low = 0) => (how === 'leap' ? 1 : clamp(low * 3));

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
  if (how === 'leap') return along(asked.calm ? leaps.calm : leaps.lively, t);
  if (how === 'peek') return peeking(t, asked);
  if (how === 'climb') return climbing(asked);
  if (how === 'nest') return lying(t);
  if (how === 'cheer') return cheering(t, asked);
  return sitting();
}

/** How far the largest paw moves between two sheets, ahead or aside. */
export const pawsApart = (/** @type {Sheet} */ a, /** @type {Sheet} */ b) => (
  max(...PAWS.map((name) => abs(a[`${name}z`] - b[`${name}z`]))));
