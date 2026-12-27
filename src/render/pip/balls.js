/**
 * @file Pip's balls for the gap test, in world units: strung along the joints of
 * the very sheet that draws him, and round his head as it is turned. They are
 * fitted round every vertex of him (tests/render/pip/walk.test.js). No Three.js.
 */

import { TAIL_R } from 'pips-engine/fox/rig.js';
import { mix } from 'pips-engine/fox/sheet.js';
import { solve } from 'pips-engine/fox/solve.js';
import { duck, RUNG, STRIDE, TRAVEL_UNIT, travelSheet } from 'pips-engine/fox/travel.js';

/** @typedef {import('../../contracts.js').How} How */
/** @typedef {import('../../contracts.js').Balls} Balls */

const { cos, sin } = Math;

/** Round his head, in his model units from its middle: [x, y, z, r]; one beside the middle counts on both sides. */
const HEAD = [
  [0, 0.004, -0.004, 0.142], [0.035, -0.008, 0.012, 0.128], [0.125, -0.052, -0.018, 0.06], [0.155, -0.058, -0.03, 0.044], [0.12, -0.062, -0.068, 0.044],
  [0, 0.03, 0.098, 0.066],
];
/** His muzzle and nose, which also count where a mood turns them. */
const MUZZLE = [[0, -0.03, 0.12, 0.072], [0.07, 0.03, 0.11, 0.045], [-0.07, 0.03, 0.11, 0.045], [0, -0.036, 0.185, 0.05], [0, -0.022, 0.232, 0.034], [0, -0.064, 0.16, 0.055]];
/** [turned, nose down] */
const TURNS = [[0, 0], [-0.5, 0], [-0.25, 0], [0.25, 0], [0.5, 0], [0, -0.25], [0, 0.25], [-0.45, -0.22], [0.45, -0.22]];
/** Sitting, he may look further round. */
const FURTHER = [[-0.72, -0.12], [0.72, -0.12], [-0.95, -0.12], [0.95, -0.12]];
/** An ear from where it turns (head.js of pips-engine): [x, y, z, r] along it, for his left one. */
// The upper ones are wider than the ear, which leans and twitches.
const EAR = [[0.002, 0.03, 0.006, 0.06], [0.006, 0.074, -0.002, 0.068], [0.017, 0.118, -0.008, 0.076], [0.026, 0.152, -0.011, 0.038]];
const EAR_AT = [0.0816, 0.0765, -0.0255];

/** Points between two joints: `steps` pieces, from a ball of `r1` to one of `r2`. */
function string(/** @type {number[][]} */ out, a, b, r1, r2, steps) {
  for (let i = 0; i <= steps; i++) {
    const k = i / steps;
    out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, r1 + (r2 - r1) * k]);
  }
}

/** Where a place of the head is, after nose down `hp`, turned `hw` and rolled `hr` (order YXZ). */
function turned([x, y, z], head, hp, hw, hr) {
  const [a, b] = [x * cos(hr) - y * sin(hr), x * sin(hr) + y * cos(hr)];
  const [c, d] = [b * cos(hp) - z * sin(hp), b * sin(hp) + z * cos(hp)];
  return [head[0] + a * cos(hw) + d * sin(hw), head[1] + c, head[2] + d * cos(hw) - a * sin(hw)];
}

/** @param {import('pips-engine/fox/sheet.js').Sheet} s @returns {number[][]} in model units */
export function ballsOfSheet(s) {
  const J = solve(s);
  /** @type {number[][]} */
  const out = [];
  string(out, J.pelvis, J.mid, 0.108, 0.102, 2);
  string(out, J.mid, J.chest, 0.102, 0.12, 2);
  string(out, J.chest, J.neck, 0.115, 0.092, 1);
  string(out, J.neck, J.head, 0.092, 0.09, 2);
  // The collar of his scarf and its end.
  const collar = J.neck.map((v, i) => v + (J.head[i] - v) * 0.34);
  out.push([...collar, 0.106], [collar[0] + 0.05, collar[1] - 0.09, collar[2] + 0.07, 0.056]);
  for (const side of ['L', 'R']) {
    const [sh, el, ca, fp, ft] = ['sh', 'el', 'ca', 'fp', 'ft'].map((key) => J[`${key}${side}`]);
    string(out, sh, el, 0.058, 0.038, 2);
    string(out, el, ca, 0.036, 0.027, 2);
    string(out, ca, fp, 0.027, 0.03, 1);
    string(out, fp, ft, 0.034, 0.028, 1);
    const [hip, kn, hk, hp, ht] = ['hip', 'kn', 'hk', 'hp', 'ht'].map((key) => J[`${key}${side}`]);
    string(out, hip, kn, 0.074, 0.046, 3);
    string(out, kn, hk, 0.04, 0.027, 2);
    string(out, hk, hp, 0.027, 0.03, 1);
    string(out, hp, ht, 0.034, 0.028, 1);
  }
  for (let i = 0; i < 5; i++) {
    string(out, J.tail[i], J.tail[i + 1], TAIL_R[i] * s.tr + 0.012, TAIL_R[i + 1] * s.tr + 0.012, 3);
  }
  for (const [x, y, z, r] of HEAD) {
    for (const side of x ? [x, -x] : [0]) out.push([...turned([side, y, z], J.head, s.hp, s.hw, s.hr), r]);
  }
  for (const [by, down] of s.free > 0.5 ? [...TURNS, ...FURTHER] : TURNS) {
    for (const [x, y, z, r] of MUZZLE) out.push([...turned([x, y, z], J.head, s.hp + down, s.hw + by, s.hr), r]);
  }
  // His ears, flattened as far as the sheet has them, and a little forward and back of that, where
  // they twitch.
  for (const [side, twitch] of [[1, 0], [-1, 0], [1, 0.3], [-1, 0.3], [1, -0.3], [-1, -0.3]]) {
    const [fx, fz] = [-1.15 * s.ear + twitch, -0.5 * side * s.ear];
    for (const [x, y, z, r] of EAR) {
      const [a, b] = [x * side * cos(fz) - y * sin(fz), x * side * sin(fz) + y * cos(fz)];
      const [c, d] = [b * cos(fx) - z * sin(fx), b * sin(fx) + z * cos(fx)];
      // Their upper ends sway most as he leans his head.
      for (const roll of y > 0.1 ? [-0.22, 0, 0.22] : [0]) {
        out.push([...turned([EAR_AT[0] * side + a, EAR_AT[1] + c, EAR_AT[2] + d], J.head, s.hp, s.hw, s.hr + roll), r]);
      }
    }
  }
  // Sitting, his mood may wave a paw, point with it or put it to his head.
  if (s.free > 0.5) {
    for (const x of [1, -1]) out.push([0.13 * x, 0.36, 0.06, 0.075], [0.095 * x, 0.3, 0.02, 0.066]);
    out.push([0, 0.27, 0.11, 0.075], [0.11, 0.28, 0.125, 0.062], [-0.11, 0.28, 0.125, 0.062]);
    for (const x of [1, -1]) out.push([0.09 * x, 0.15, 0.06, 0.07], [0.1 * x, 0.055, 0.05, 0.052], [0.135 * x, 0.26, -0.055, 0.065], [0.15 * x, 0.35, -0.04, 0.065]);
  }
  return out;
}

/** Where his paws pass on the ground, front and hind. */
const STEPS = [-1, 0, 1].flatMap((at) => [-1, 1].flatMap((side) => [
  [0.062 * side, 0.04, 0.07 + 0.095 * at, 0.052], [0.064 * side, 0.04, -0.177 + 0.095 * at, 0.052],
  [0.064 * side, 0.09, -0.2 + 0.075 * at, 0.05],
  // Higher up as a paw is picked up to be put elsewhere.
  [0.062 * side, 0.13, 0.095 + 0.06 * at, 0.052],
  // His hock and shin as a hind leg trails.
  [0.066 * side, 0.16, -0.23 + 0.03 * at, 0.052],
  // A knee stuck out sideways for a moment as he gets up, and a hind paw coming under him.
  [0.126 * side, 0.11, -0.028, 0.045],
  [0.18 * side, 0.21, -0.18 + 0.03 * at, 0.06],
]));

/** His tail to either side of where the sheet has it, more the further out. */
function swayed(/** @type {import('pips-engine/fox/sheet.js').Sheet} */ s) {
  const { tail } = solve(s);
  return [1, 2, 3, 4, 5].flatMap((i) => [-1, 1].map((side) => (
    [tail[i][0] + 0.01 * i * side, tail[i][1], tail[i][2], TAIL_R[i] * s.tr + 0.012])));
}

/** How far a ball may grow to take in a neighbour, and where it may not: into the floor, past his
 *  room, or through a roof. In world units, as the gap test measures. */
const GROW = 0.045;
const FLOOR = -0.019;
const ROOM = 0.43;
const ROOF = 1;

/** The same ground with fewer balls, or the gap test would take all day: each ball lies wholly
 *  inside one that is kept, which grows a little for it where it may. */
function gathered(/** @type {number[][]} */ list, /** @type {number[][]} */ kept = []) {
  const sorted = [...list].sort((a, b) => b[3] - a[3]);
  for (const [x, y, z, r] of sorted) {
    let best = null;
    let grown = 0;
    let least = GROW;
    for (const ball of kept) {
      const [dx, dy, dz] = [x - ball[0], y - ball[1], z - ball[2]];
      // Math.hypot is many times slower.
      const need = Math.sqrt(dx * dx + dy * dy + dz * dz) + r;
      const more = need - ball[3];
      if (more <= 0) {
        best = ball;
        grown = ball[3];
        break;
      }
      if (more <= least && ball[1] - need >= FLOOR && ball[1] + need <= ROOF
        && Math.sqrt(ball[0] * ball[0] + ball[2] * ball[2]) + need <= ROOM) [best, grown, least] = [ball, need, more];
    }
    if (best) best[3] = grown;
    else kept.push([x, y, z, r]);
  }
  return kept;
}

/** A sheet's balls in world units. */
const world = (/** @type {number[][]} */ list, /** @type {number} */ size) => (
  list.map((ball) => ball.map((v) => v * TRAVEL_UNIT * size)));

/** Where he sat, which is the same every time. */
let seat = null;
function sitBalls() {
  if (!seat) {
    const sat = travelSheet('stand');
    seat = { sheet: sat, balls: gathered(world(ballsOfSheet(sat), sat.size)) };
  }
  return seat;
}

/** @param {How} how @param {number} k @param {import('pips-engine/fox/travel.js').PipMore} more @returns {Balls} */
function ballsAt(how, k, more) {
  const sheet = travelSheet(how, k, more);
  const list = ballsOfSheet(sheet);
  if (how !== 'go' && how !== 'turn') return /** @type {Balls} */ (gathered(world(list, sheet.size)));
  // Walking, his paws are anywhere in their stride and his tail anywhere in its sway. And he gets up
  // from where he sat as he sets off: that room is his for the first steps.
  list.push(...STEPS, ...swayed(sheet));
  const sat = sitBalls();
  const rising = mix(sat.sheet, sheet, 0.5);
  return /** @type {Balls} */ (gathered([...world(list, sheet.size), ...world(ballsOfSheet(rising), rising.size)],
    sat.balls.map((ball) => [...ball])));
}

const nearest = (/** @type {number} */ v, /** @type {number} */ steps) => Math.round(v * steps) / steps;
/** Where in its round a thing is that comes again every `length`, in `steps` of it. */
const round = (/** @type {number} */ v, /** @type {number} */ length, /** @type {number} */ steps) => (
  (nearest(v / length - Math.floor(v / length), steps) % 1) * length);
const made = new Map();

/**
 * The gap test asks tens of thousands of times a board, mostly for nearly the
 * same moment again. So a pose is taken to the nearest of a few steps and made
 * once; the walk test holds the drawn fox against the balls as they come out.
 * @param {How} how @param {number} k @param {import('pips-engine/fox/travel.js').PipMore} [more] @returns {Balls}
 */
export function pipBalls(how, k, more = {}) {
  const at = {
    // All the way down from a third under a roof on (`duck`).
    low: nearest(duck(how, more.low), 8) / 3,
    far: how === 'go' ? round(more.far ?? 0, STRIDE, 24) : 0,
    turn: how === 'peek' ? nearest(more.turn ?? 0, 8) : 0,
    y: how === 'climb' ? round(more.y ?? 0, RUNG, 16) : 0,
    calm: Boolean(more.calm),
  };
  const step = nearest(Math.min(1, Math.max(0, k)), 24);
  const key = `${how} ${step} ${at.low} ${at.far} ${at.turn} ${at.y} ${at.calm}`;
  let balls = made.get(key);
  if (!balls) {
    balls = ballsAt(how, step, at);
    made.set(key, balls);
  }
  return balls;
}
