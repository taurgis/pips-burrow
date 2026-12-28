/**
 * @file The balls of the bat, from the same numbers that its figure is drawn
 * with (bat-pose.js): its body and head as those of any animal on four legs,
 * and its wings, folded or open. For render/travel/body.js: no DOM and no
 * Three.js here.
 */

import { loosened } from 'pips-engine/creatures/loose.js';
import { gaitOf } from '../travel/gaits/index.js';
import { ballsFor, moved, unmoved } from './balls.js';
import {
  CAPE, capePoint, FOLD, foldPoint, neutral, plan, reach, shape, turnHead, WING, wingPoint,
} from './bat-pose.js';
import { clamp01 } from './motion.js';

/** @typedef {import('./balls.js').Ball} Ball */
/** @typedef {import('../../contracts.js').Balls} Balls */

/** @type {import('./balls.js').Spec} */
const SPEC = {
  body: [[0, 0.22, -0.06, 0.15], [0, 0.235, 0.045, 0.134]],
  tail: [[0, 0.165, -0.23, 0.075]],
  head: [[0, 0.34, 0.14, 0.145], [0, 0.31, 0.26, 0.068]],
  ear: [[0.092, 0.45, 0.1, 0.095], [0.13, 0.52, 0.1, 0.095], [0.165, 0.61, 0.1, 0.06]],
  front: [[0, 0.028, 0.02, 0.055]],
  hind: [[0, 0.025, 0.015, 0.05]],
  leg: 0.057,
};

/** Balls along the open wing, as places in `WING`, and their size when it is fully open. */
const OPEN = [[0.03, 0, -0.02], [0.07, 0, -0.05], [0.09, 0, 0.035], [0.18, 0, 0.045], [0.27, 0, 0.005], [0.22, 0, -0.07], [0.15, 0, -0.1]];
const BROAD = 0.065;
/** And along the folded wing, as places in `FOLD`, with their sizes. */
const SHUT = /** @type {[[number, number, number], number][]} */ ([[FOLD.elbow, 0.057], [[0.09, 0.09, -0.08], 0.07], [[0.08, -0.04, -0.17], 0.08], [FOLD.tip, 0.05], [FOLD.rump, 0.06]]);

/** And around the cape, as places in `CAPE`. */
const ROUND_IT = [[0.075, -0.05, -0.02], [0.05, -0.09, -0.14], [0.015, -0.08, -0.21], [-0.03, -0.12, -0.05], CAPE.middle];

/** A ball in the body's frame, held above the floor where the whole body has moved it. */
function put(out, at, r, s) {
  if (r <= 0.008) return;
  const real = moved(at, s);
  const low = r - 0.019;
  const [x, y, z] = real[1] < low ? unmoved([real[0], low, real[2]], s) : at;
  out.push([x, y, z, r]);
}

/** Both wings. */
function wings(out, s) {
  for (const [side, open] of /** @type {const} */ ([[1, s.wingL], [-1, s.wingR]])) {
    for (const [at, r] of SHUT) put(out, foldPoint(s, side, at), r * (1 - 0.6 * clamp01(open)) * (1 - s.cape), s);
    if (s.cape > 0) for (const at of ROUND_IT) put(out, capePoint(s, side, /** @type {[number, number, number]} */ (at)), 0.055 * s.cape * (1 - 0.6 * clamp01(open)), s);
    if (open > 0) for (const at of OPEN) put(out, wingPoint(s, side, /** @type {[number, number, number]} */ (at)), BROAD * open * s.span * (0.5 + 0.5 * s.chord), s);
    if (open > 0) put(out, wingPoint(s, side, WING.wrist), 0.06, s);
    if (open > 0) for (const at of WING.tips) put(out, wingPoint(s, side, at), 0.025 * open, s);
  }
}

/** What it does by itself while it waits, as far as it shows outside its own balls. */
const LOOKS = [-0.8, -0.4, 0, 0.4, 0.8];

/** Answers kept, as balls.js keeps them: the gap test asks for the same one again and again. */
const KEPT = 2000;
/** @type {Map<string, Balls>} */
const kept = new Map();

/**
 * The balls in any pose, before the body moves as a whole. The list may be the
 * same one as last time: read it, do not change it.
 * @param {import('../../contracts.js').How} how @param {number} k
 * @param {{ far?: number, twist?: number, calm?: boolean, low?: number, loose?: number }} [more]
 */
export function batBalls(how, k, more = {}) {
  const key = `${how} ${k} ${more.far ?? 0} ${more.twist ?? 0} ${Boolean(more.calm)} ${more.low ?? 0} ${more.loose ?? 0}`;
  let balls = kept.get(key);
  if (!balls) {
    balls = make(how, k, more);
    if (kept.size >= KEPT) kept.clear();
    kept.set(key, balls);
  }
  return balls;
}

/** @param {import('../../contracts.js').How} how @param {number} k
 *  @param {{ far?: number, twist?: number, calm?: boolean, low?: number, loose?: number }} more */
function make(how, k, {
  far = 0, twist = 0, calm = false, low = 0, loose = 0,
}) {
  const s = neutral();
  shape(s, {
    x: 0, y: 0, z: 0, turn: 0, how, k: clamp01(k), far, twist, low,
  }, {
    t: 0, seed: 0, calm, still: true,
  });
  s.pivot = gaitOf('bat').pivot;
  const balls = ballsFor(plan, SPEC, s);
  wings(balls, s);
  const add = (list) => {
    for (const ball of list) if (!balls.some((other) => covers(other, ball))) balls.push(ball);
  };
  // Its ears and tail as far out as they may swing.
  if (loose > 0 && !calm) for (const swung of loosened(s, loose)) add(ballsFor(plan, SPEC, swung));
  if (how !== 'stand' && how !== 'peek') return /** @type {Balls} */ (balls);
  for (const yaw of LOOKS) {
    // Ears up, out to a side, and folded back.
    for (const [earL, earR, earBack] of [[0, 0, 0], [0.25, 0.25, 0], [0, 0, 0.9], [0.25, 0.25, 0.5]]) {
      const also = { ...s };
      turnHead(also, yaw);
      also.earL += earL;
      also.earR += earR;
      also.earBack += earBack;
      add(ballsFor(plan, SPEC, also, true));
    }
  }
  // A wing that it stretches.
  if (how === 'stand') {
    for (const open of [0.3, 0.6]) {
      /** @type {Record<string, number>} */
      const also = { ...s, wingL: open, wingR: open };
      if (!also.hang) reach(also);
      const out = ballsFor(plan, SPEC, also);
      wings(out, also);
      add(out);
    }
  }
  return /** @type {Balls} */ (balls);
}

/** Whether one ball says hardly anything that another does not. */
const covers = ([ax, ay, az, ar], [x, y, z, r]) => Math.hypot(x - ax, y - ay, z - az) + r <= ar + 0.015;
