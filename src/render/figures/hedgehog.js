/**
 * @file The hedgehog: a coat of spines over a cream face and belly, a pointed
 * snout with a black nose, short legs. It walks one foot after the other and
 * swings like a pendulum (docs/research/animals.md). To go down it pulls its
 * spines over its nose, tucks its feet in and is a ball that rolls. By itself it
 * sniffs at the ground.
 */

import { cyl, soft } from '../engine/geo.js';
import {
  around, eyes, flat, INK, limb, part, soft3, spine,
} from './parts.js';
import { bendQuad, jointsOf, legLength } from './quad.js';
import { neutralOf } from './quad-pose.js';
import { BALL, plan, shape } from './hedgehog-pose.js';

const COAT = '#8a4f28';
const SPINE = '#b9713a';
const TIP = '#e0a05c';
const CREAM = '#ffe6c4';
const SKIN = '#e8c79c';
const CHEEK = '#ff9d8a';

const SEG = {
  high: { back: [11, 8], belly: [9, 6], head: [10, 7], snout: 8, nose: [6, 4], ear: [5, 3], leg: [5, 3], paw: [5, 3], eye: [6, 4], glint: [4, 3], spines: 54, sides: 4, core: [9, 7], ball: 44 },
  balanced: { back: [8, 6], belly: [7, 5], head: [8, 6], snout: 6, nose: [5, 3], ear: [4, 2], leg: [4, 2], paw: [4, 2], eye: [4, 3], glint: [3, 2], spines: 30, sides: 3, core: [7, 5], ball: 24 },
  saver: { back: [7, 4], belly: [6, 3], head: [6, 4], snout: 5, nose: [4, 2], ear: null, leg: [4, 2], paw: [4, 2], eye: [4, 2], glint: null, spines: 16, sides: 3, core: [6, 4], ball: 14 },
};

const BACK = [0, 0.3, -0.08];
const ROUND = [0.235, 0.22, 0.262];

/** Spines over the back, none over the face or under the belly. */
function coat(seg) {
  const list = [];
  const long = seg.spines > 40 ? 0.115 : 0.13;
  const wide = seg.spines > 40 ? 0.042 : 0.058;
  const points = around(Math.round(seg.spines * 1.45), 1, -0.3);
  for (const [i, d] of points.entries()) {
    if (d[2] > 0.66 || (d[2] > 0.25 && d[1] < 0.2)) continue;
    const at = [0, 1, 2].map((n) => BACK[n] + d[n] * ROUND[n] * 0.95);
    const dir = [d[0], d[1] + 0.1, d[2] - 0.5];
    const length = Math.hypot(...dir);
    list.push(part('body', spine(
      /** @type {[number, number, number]} */ (at),
      /** @type {[number, number, number]} */ (dir.map((v) => v / length)),
      long, wide, seg.sides, i % 2 ? SPINE : TIP,
    )));
  }
  return list;
}

/** The ball, spines all round, hidden inside the body until it curls. */
function ball(seg) {
  const [cx, cy, cz] = [0, plan.ball.y, 0];
  const core = 0.25;
  const long = seg.ball > 30 ? 0.11 : 0.125;
  const reach = BALL - long * 0.8;
  return [
    part('ball', soft3([cx, cy, cz], [core, core, core], seg.core, COAT)),
    ...around(seg.ball).map((d, i) => part('ball', spine(
      [cx + d[0] * reach, cy + d[1] * reach, cz + d[2] * reach], d, long, seg.ball > 30 ? 0.05 : 0.07, seg.sides, i % 2 ? SPINE : TIP,
    ))),
  ];
}

/** In three lists, a step of loading each (kinds.js).
 *  @param {'high'|'balanced'|'saver'} preset
 * @yields {import('./parts.js').Part[]} */
function* parts(preset) {
  const seg = SEG[preset];
  const list = [
    part('body', soft3(/** @type {[number, number, number]} */ (BACK), /** @type {[number, number, number]} */ (ROUND), seg.back, COAT)),
    part('body', soft3([0, 0.228, -0.02], [0.2, 0.152, 0.228], seg.belly, CREAM)),
    ...coat(seg),
  ];
  yield list;
  const rest = [
    part('head', soft3([0, 0.285, 0.15], [0.155, 0.145, 0.14], seg.head, CREAM)),
    part('head', cyl({ c: [0, 0.272, 0.315], r: 0.085, top: 0.028, len: 0.14, sides: seg.snout, axis: 'z' }, soft(CREAM))),
    part('nose', flat([0, 0.28, 0.39], [0.043, 0.038, 0.032], seg.nose, INK)),
    ...eyes([0.068, 0.342, 0.268], [0.032, 0.038, 0.025], seg.eye, seg.glint),
  ];
  for (const side of [-1, 1]) {
    if (seg.ear) {
      rest.push(part('head', soft3([0.12 * side, 0.405, 0.13], [0.048, 0.05, 0.028], seg.ear, '#d99a63')));
      rest.push(part('head', flat([0.11 * side, 0.27, 0.262], [0.034, 0.022, 0.02], seg.ear, CHEEK), false));
    }
  }
  for (const foot of ['fl', 'fr', 'hl', 'hr']) {
    const [x, , z] = plan.paws[foot];
    rest.push(limb(`leg_${foot}`, plan.hips[foot], legLength(plan, foot), 0.045, seg.leg, SKIN, 0.3));
    rest.push(part(`paw_${foot}`, flat([x, 0.027, z + 0.018], [0.047, 0.027, 0.068], seg.paw, SKIN)));
  }
  yield rest;
  yield ball(seg);
}
/** @type {import('./kinds.js').Kind} */
export const hedgehog = {
  name: 'hedgehog',
  joints: jointsOf(plan),
  neutral: neutralOf(plan),
  parts,
  shape,
  bend: (rig, s) => bendQuad(plan, rig, s),
};
