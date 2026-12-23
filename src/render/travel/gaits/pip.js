/**
 * @file Pip on two legs, as numbers (docs/research/animals.md). The travels read
 * his gait, render/pip/walk.js draws him from `pipSheet`, and body.js takes his
 * balls from balls of the same shapes, so that the three never disagree.
 *
 * A **sheet** is what walk.js asks of his body in one pose. Lengths are in his
 * model units (before `PIP_SIZE`), measured from the floor between his feet: x to
 * his left, y up, z ahead. Turns are in radians: a positive pitch brings the head
 * forward, a positive roll leans to his right.
 */

import { ease } from './ease.js';

/** @typedef {import('../../../contracts.js').How} How */
/** @typedef {import('./index.js').More & { low?: number, turn?: number, y?: number }} PipMore */

/** How large he is in the hill, of the figure that all Pip games share. The board and the balls use it. */
export const PIP_SIZE = 0.66;
/** World units in one model unit: the shared figure is built at twice its numbers. */
export const PIP_UNIT = 2 * PIP_SIZE;

/** Two legs: each foot stands a little more than half of a round, so both are down for a moment. */
const STRIDE = 0.66;
const DUTY = 0.56;
const PHASE = Object.freeze({ L: DUTY / 2, R: DUTY / 2 + 0.5 });
/** The ground covered by a hand or a foot on the ladder, and the share of the round that it holds. */
const RUNG = 0.44;
const HOLD = 0.6;

/** @type {import('./index.js').Gait} */
export default Object.freeze({
  stride: STRIDE,
  duty: DUTY,
  phase: PHASE,
  // As quick as the others: a slower one would be caught up with in the row.
  speed: 1.9,
  hop: 0.08,
  pivot: 0.3,
});

const { PI, abs, max, min, sin } = Math;
const clamp = (/** @type {number} */ v, a = 0, b = 1) => min(b, max(a, v));
const mix = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ k) => a + (b - a) * k;
const frac = (/** @type {number} */ v) => v - Math.floor(v);
/** Up at `a`, held from `b` to `c`, down at `d`. */
const during = (/** @type {number} */ t, /** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ c, /** @type {number} */ d) => (
  ease((t - a) / (b - a)) * (1 - ease((t - c) / (d - c))));

/**
 * How far he ducks for a roof (`Pose.low`): all the way soon after he is under it, and in every leap,
 * which goes in at a mouth too fast to duck on the way. @param {How} how @param {number} [low]
 */
export const duck = (how, low = 0) => (how === 'leap' ? 1 : clamp(low * 3));

/**
 * Where a foot is in the round `f`: how far ahead of its place, how far up, and how much its toes hang.
 * Down, it goes back exactly as fast as he goes on. @param {number} f @param {number} duty @param {number} reach
 */
function step(f, duty, reach) {
  if (f < duty) return { along: reach - (f / duty) * 2 * reach, up: 0 };
  const u = (f - duty) / (1 - duty);
  return { along: -reach + 2 * reach * ease(u), up: sin(PI * u) };
}

/** Sitting as in every Pip game: everything that walk.js may ask, at rest. */
function blank() {
  return {
    /** How much of his legs, hips and back is as here, and not as his mood has it. */
    w: 0, hx: 0, hy: 0, hz: 0, hp: 0, hr: 0, hyaw: 0, cp: 0, cr: 0, cyaw: 0, sq: 1,
    /** Added to what his head does by itself. */
    headp: 0, headr: 0, heady: 0,
    /** 0 his ears as his mood has them, 1 flat back. */
    ear: 0,
    /** How much his arms are as here; his paws. */
    aw: 0, plx: 0.165, ply: 0.2, plz: 0.05, prx: -0.165, pry: 0.2, prz: 0.05,
    flx: 0.15, fly: 0.03, flz: 0.05, flp: 0, frx: -0.15, fry: 0.03, frz: 0.05, frp: 0,
    /** At least this far closed, and open. */
    lids: 0, mouth: 0,
    /** How far his elbows stick out. */
    out: 1,
    /** His tail: 0 curled round him as he sits, 1 up behind him; how far it leans to
     *  his left, how much it is wrapped round his feet, and how far it swings. */
    up: 0, side: 0, wrap: 0, wag: 0,
  };
}

/** @typedef {ReturnType<typeof blank>} Sheet */

/** Walking: the legs follow the ground, the arms go against them, the hips sway over the foot that stands. */
function going(/** @type {Sheet} */ s, /** @type {number} */ k, /** @type {PipMore} */ more) {
  const { far = 0, low = 0, calm = false } = more;
  const f = far / STRIDE;
  const reach = (STRIDE * DUTY) / 2 / PIP_UNIT;
  for (const side of /** @type {const} */ (['L', 'R'])) {
    const { along, up } = step(frac(f + PHASE[side]), DUTY, reach);
    const sign = side === 'L' ? 1 : -1;
    const foot = side === 'L' ? 'fl' : 'fr';
    s[`${foot}x`] = sign * 0.1;
    s[`${foot}y`] = 0.03 + up * mix(0.05, 0.035, low) * k;
    s[`${foot}z`] = along;
    s[`${foot}p`] = up * 0.3 * k;
    // The arm on the same side swings the other way.
    const paw = side === 'L' ? 'pl' : 'pr';
    s[`${paw}x`] = sign * mix(0.17, 0.155, low);
    s[`${paw}y`] = mix(0.15, 0.13, low) + abs(along) * 0.3;
    s[`${paw}z`] = 0.035 - along * (calm ? 0.35 : 0.8) * k;
  }
  const live = calm ? 0 : k;
  // Highest over the standing foot, twice a round.
  const bob = -Math.cos(4 * PI * f) * 0.011 * live;
  s.w = 1;
  s.aw = 1;
  s.hy = mix(0.085, 0.012, low) + bob;
  s.hr = sin(2 * PI * f) * 0.05 * live;
  s.hyaw = sin(2 * PI * f) * 0.09 * live;
  s.cyaw = -s.hyaw * 1.4;
  s.hp = 0.04 * low * k;
  s.cp = mix(0.07, 0.16, low) * k;
  s.headp = -(s.cp + s.hp) * 0.8;
  s.sq = mix(1, 0.945, low);
  s.ear = max(low, 0.12 * k);
  s.up = 1;
  s.wag = 0.2 * live;
  s.mouth = calm ? 0 : 0.12 * k;
}

/** Knees bent, weight back, arms back: before a leap and after it. `k` is how deep. */
function gathering(/** @type {Sheet} */ s, /** @type {number} */ k, /** @type {PipMore} */ more) {
  const { low = 0 } = more;
  s.w = 1;
  s.aw = 1;
  s.hy = mix(mix(0.06, 0.0, low), -0.018, k);
  s.hz = -0.035 * k;
  s.hp = 0.12 * k;
  s.cp = 0.22 * k;
  s.headp = -0.27 * k;
  s.sq = mix(mix(1, 0.945, low), 0.89, k);
  s.ear = max(low, 0.55 * k);
  s.flx = 0.12;
  s.frx = -0.12;
  s.flz = s.frz = 0.02;
  s.plx = 0.18;
  s.prx = -0.18;
  s.ply = s.pry = mix(0.22, 0.17, k);
  s.plz = s.prz = mix(0.05, -0.09, k);
  s.up = 1;
}

/** Off the ground: legs trail, then reach ahead to land; arms wide. `k` from take-off to landing. */
function leaping(/** @type {Sheet} */ s, /** @type {number} */ k, /** @type {PipMore} */ more) {
  const { low = 0, calm = false } = more;
  const air = ease(k / 0.3) * (1 - ease((k - 0.7) / 0.3));
  const reach = ease((k - 0.25) / 0.6);
  const wide = calm ? 0.4 : 1;
  s.w = 1;
  s.aw = 1;
  s.hy = mix(0.05, 0.02, low);
  // Thrown forward at the push, upright again with his feet ahead to land.
  s.hp = mix(0.26, -0.12, ease(k)) * air;
  s.cp = mix(0.18, -0.1, ease(k)) * air;
  s.headp = -(s.cp + s.hp) * 0.75;
  s.sq = mix(1, 0.905, low);
  s.ear = max(low, 0.6 * air);
  s.flx = 0.1 + 0.045 * air;
  s.frx = -s.flx;
  s.fly = 0.03 + 0.08 * air;
  s.fry = 0.03 + 0.06 * air;
  s.flz = s.frz = mix(0.02, mix(-0.14, 0.15, reach), air);
  s.flp = s.frp = mix(0.5, -0.2, reach) * air;
  s.plx = 0.175 + 0.055 * air * wide;
  s.prx = -s.plx;
  // Up and ahead, so that a leap seen from the side is one too.
  s.ply = s.pry = mix(0.21, mix(0.5, 0.45, low), air * wide);
  s.plz = s.prz = mix(0.04, 0.15, air * wide);
  s.mouth = 0.55 * air * wide;
  s.up = 1;
}

/** Leaning round the corner: forward and to one side, a paw on the edge, his face to the child. */
function peeking(/** @type {Sheet} */ s, /** @type {number} */ k, /** @type {PipMore} */ more) {
  const { low = 0, turn = 0 } = more;
  const face = Math.atan2(sin(turn), Math.cos(turn));
  s.w = max(k, low);
  s.aw = k;
  s.hy = mix(0.03, -0.008, low);
  s.hz = -0.055 * k;
  s.cp = 0.26 * k;
  s.headp = -0.2 * k;
  s.headr = 0.24 * k;
  s.heady = clamp(-face, -0.8, 0.8) * k;
  s.sq = mix(1, 0.945, low);
  s.ear = 0.75 * low;
  s.flx = 0.11;
  s.frx = -0.11;
  s.flz = 0.09 * k;
  s.frz = -0.06 * k;
  s.plx = 0.11;
  s.ply = 0.23;
  s.plz = 0.19;
  s.prx = -0.17;
  s.pry = 0.19;
  s.prz = 0.02;
  s.up = k;
}

/** Up or down a ladder. The rungs stay where they are, so hands and feet follow from how high he is. */
function climbing(/** @type {Sheet} */ s, /** @type {PipMore} */ more) {
  const { low = 0, y = 0 } = more;
  const reach = (RUNG * HOLD) / 2 / PIP_UNIT;
  const f = y / RUNG;
  const one = step(frac(f + HOLD / 2), HOLD, reach);
  const two = step(frac(f + HOLD / 2 + 0.5), HOLD, reach);
  s.w = 1;
  s.aw = 1;
  s.hy = 0.035;
  s.cp = 0.05;
  s.hr = (one.up - two.up) * 0.05;
  s.sq = mix(1, 0.945, low);
  s.ear = max(low, 0.3);
  // A foot and the other hand move together.
  s.flx = 0.15;
  s.frx = -0.15;
  s.fly = 0.115 + one.along;
  s.fry = 0.115 + two.along;
  s.flz = 0.16 - one.up * 0.05;
  s.frz = 0.16 - two.up * 0.05;
  // Wide apart, so that they show beside him from behind.
  s.plx = 0.2;
  s.prx = -0.2;
  s.ply = 0.46 + two.along;
  s.pry = 0.46 + one.along;
  // As far ahead as his room lets him: the ladder is behind the mouths.
  s.plz = 0.2 - two.up * 0.06;
  s.prz = 0.2 - one.up * 0.06;
  // Low and aside, so that the ladder, his hands and his feet show.
  s.up = 0.5;
  s.side = 0.9;
}

/** To bed: he sits, yawns, pulls the blanket up to his chin and sleeps, head to one side. `k` 0 to 1. */
function lying(/** @type {Sheet} */ s, /** @type {number} */ k, /** @type {PipMore} */ more) {
  const { low = 0 } = more;
  const down = ease(k / 0.35);
  const over = ease((k - 0.55) / 0.35);
  const yawn = during(k, 0.16, 0.28, 0.38, 0.5);
  const pull = ease((k - 0.45) / 0.3);
  s.w = 1;
  s.aw = down;
  s.hy = -0.014 * down;
  s.cp = 0.12 * down;
  s.cr = 0.1 * over;
  s.headr = 0.42 * over;
  s.headp = 0.12 * over - 0.3 * yawn;
  s.sq = mix(mix(1, 0.945, low), 0.91, over);
  s.ear = max(0.75 * low, 0.45 * over);
  s.flx = 0.17;
  s.frx = -0.17;
  s.flz = s.frz = 0.05 + 0.06 * down;
  s.plx = mix(0.12, 0.075, pull);
  s.prx = -s.plx;
  s.ply = s.pry = mix(0.14, 0.3, pull);
  s.plz = s.prz = mix(0.12, 0.18, pull);
  s.out = 1 - down * 0.85;
  // Asleep as a fox sleeps, its tail round its feet.
  s.wrap = ease((k - 0.2) / 0.5);
  s.mouth = yawn * 1.25;
  s.lids = max(yawn * 0.95, ease((k - 0.7) / 0.25));
}

/** A family that is together: in the hill he claps and bobs; in the open his own cheer does it. */
function cheering(/** @type {Sheet} */ s, /** @type {number} */ k, /** @type {PipMore} */ more) {
  const { low = 0, calm = false } = more;
  s.w = low;
  s.aw = low;
  s.hy = -0.014 + (calm ? 0 : 0.02 * k);
  s.sq = mix(1, 0.95, low);
  s.ear = 0.7 * low;
  s.plx = 0.06 + 0.07 * (1 - k);
  s.prx = -s.plx;
  s.ply = s.pry = 0.35 + 0.03 * k;
  s.plz = s.prz = 0.17;
  s.mouth = 0.6 * low;
  s.up = low;
}

/**
 * What his body is asked in a pose. `more` is the pose itself: `far`, `low`,
 * `turn`, `y`, `calm`.
 * @param {How} how @param {number} [k] @param {PipMore} [more] @returns {Sheet}
 */
export function pipSheet(how, k = 0, more = {}) {
  const s = blank();
  const low = duck(how, more.low);
  more = { ...more, low };
  const t = clamp(k);
  if (how === 'go' || how === 'turn') going(s, how === 'go' ? t : 0, more);
  else if (how === 'gather' || how === 'curl' || how === 'ball') gathering(s, t, more);
  else if (how === 'leap') leaping(s, t, more);
  else if (how === 'peek') peeking(s, t, more);
  else if (how === 'climb') climbing(s, more);
  else if (how === 'nest') lying(s, t, more);
  else if (how === 'cheer') cheering(s, t, more);
  else {
    // In his place in the hill he squeezes up; in the open he sits as he does in every Pip game.
    s.w = low;
    s.hy = -0.014 * low;
    s.sq = mix(1, 0.95, low);
    s.ear = low;
  }
  return s;
}

/**
 * His balls, in world units: fitted round every vertex the walk draws
 * (tests/render/pip/walk.test.js). A ball beside his middle counts on both sides.
 * In the hill (nothing above 1), in a leap under the roof (0.92), and where there is none.
 */
const IN_HILL = [[0.125, 0.79, 0.047, 0.215], [0.15, 0.165, 0.02, 0.178], [0.125, 0.54, 0.195, 0.198],
  [0.1, 0.44, -0.205, 0.202], [0.225, 0.865, -0.155, 0.14], [0.05, 0.765, 0.32, 0.106],
  [0.075, 0.115, -0.255, 0.128], [0.125, 0.165, 0.245, 0.155], [0.3, 0.39, 0.045, 0.127], [0.075, 0.74, -0.28, 0.14],
  [0.175, 0.765, -0.08, 0.238], [0.125, 0.215, 0.17, 0.219], [0.2, 0.715, 0.245, 0.114], [0.05, 0.315, -0.33, 0.096],
  [0.075, 0.615, 0.32, 0.101], [0.2, 0.19, -0.13, 0.191], [0.025, 0.94, 0.27, 0.065], [0.025, 0.49, -0.33, 0.099],
  [0.025, 0.94, -0.255, 0.065], [0.225, 0.54, -0.005, 0.205], [0.05, 0.315, 0.32, 0.106], [0.2, 0.065, 0.295, 0.074],
  [0.275, 0.34, -0.105, 0.136], [0.3, 0.69, 0.195, 0.072], [0.3, 0.115, 0.07, 0.122], [0.125, 0.29, -0.305, 0.1],
  [0.175, 0.24, -0.08, 0.238], [0.2, 0.64, 0.245, 0.114], [0.225, 0.04, 0.195, 0.053], [0.075, 0.74, -0.255, 0.164],
  [0.075, 0.19, 0.32, 0.101], [0.2, 0.765, 0.32, 0.053], [0.225, 0.54, 0.245, 0.097], [0.3, 0.79, -0.055, 0.125],
  [0.025, 0.565, 0.295, 0.134], [0, 0.94, -0.13, 0.065], [0.3, 0.24, 0.145, 0.097], [0.075, 0.415, -0.18, 0.235]];
const IN_LEAP = [[0.15, 0.59, 0.195, 0.184], [0.15, 0.115, -0.03, 0.128], [0.15, 0.74, -0.105, 0.155],
  [0.175, 0.39, -0.105, 0.226], [0.075, 0.715, 0.27, 0.15], [0.175, 0.24, 0.195, 0.168], [0.05, 0.19, -0.28, 0.146],
  [0.075, 0.79, 0.045, 0.105], [0.05, 0.515, -0.28, 0.146], [0.175, 0.515, 0.145, 0.203],
  [0.125, 0.09, 0.095, 0.103], [0.3, 0.815, -0.23, 0.052], [0.05, 0.365, -0.33, 0.096],
  [0.025, 0.065, -0.105, 0.078], [0, 0.74, -0.155, 0.155], [0.075, 0.565, 0.32, 0.101], [0.125, 0.24, -0.255, 0.146],
  [0, 0.715, -0.105, 0.18]];
const IN_OPEN = [[0.15, 0.84, 0.145, 0.221], [0.15, 0.165, 0.02, 0.178], [0.125, 1.165, -0.005, 0.14],
  [0.2, 0.49, 0.145, 0.183], [0.125, 0.665, -0.205, 0.19], [0.15, 0.315, -0.205, 0.176], [0.175, 0.14, 0.22, 0.149],
  [0.025, 0.79, 0.32, 0.109], [0.2, 0.94, -0.13, 0.191], [0.075, 0.09, -0.18, 0.103], [0.125, 0.515, 0.17, 0.219],
  [0.05, 0.49, -0.305, 0.121], [0.125, 1.115, 0.07, 0.19], [0.275, 0.415, -0.08, 0.144], [0.05, 0.965, 0.32, 0.106],
  [0.2, 0.74, -0.08, 0.215], [0.125, 0.24, 0.295, 0.11], [0.075, 0.665, 0.32, 0.101], [0.275, 0.115, -0.105, 0.128],
  [0.05, 0.29, -0.305, 0.121], [0.225, 0.665, 0.27, 0.079], [0.275, 0.165, 0.07, 0.146], [0, 0.715, -0.28, 0.15],
  [0.175, 0.065, 0.32, 0.065], [0, 0.14, 0.145, 0.153], [0.2, 0.415, -0.03, 0.228], [0.15, 1.215, -0.13, 0.09],
  [0.225, 0.74, 0.295, 0.059], [0.2, 0.915, -0.08, 0.215], [0.225, 0.165, -0.18, 0.142], [0.2, 0.59, 0.22, 0.133],
  [0.125, 0.415, -0.28, 0.123], [0.275, 0.265, 0.02, 0.154], [0.225, 0.49, -0.305, 0.051], [0.2, 0.24, 0.32, 0.053],
  [0.3, 0.64, 0.22, 0.058], [0.225, 1.24, -0.055, 0.065], [0.075, 0.565, -0.33, 0.092], [0, 0.09, -0.155, 0.103]];

const sides = (/** @type {number[][]} */ list) => /** @type {import('../../../contracts.js').Balls} */ (
  list.flatMap(([x, y, z, r]) => (x ? [[x, y, z, r], [-x, y, z, r]] : [[x, y, z, r]])));
const HILL = sides(IN_HILL);
const LEAP = sides(IN_LEAP);
const OPEN = sides(IN_OPEN);

/** @param {How} how @param {number} _k @param {PipMore} [more] */
export function pipBalls(how, _k, more = {}) {
  if (how === 'leap') return LEAP;
  return duck(how, more.low) < 1 ? OPEN : HILL;
}
