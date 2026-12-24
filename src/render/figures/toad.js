/**
 * @file The common toad: wide and low, olive with warts, two gold eyes that
 * stand on top of its head, a broad mouth, a pale throat that goes in and out,
 * short arms whose hands turn in, and big thighs folded against its sides
 * (docs/research/animals.md). It walks, hops down and lands on its hands.
 */

import { Quaternion, Vector3 } from 'three';
import { tube } from '../engine/geo.js';
import {
  flat, limb, part, soft3,
} from './parts.js';
import { bendQuad, jointsOf, legLength } from './quad.js';
import { neutral, plan, shape } from './toad-pose.js';

const SKIN = '#86a63a';
const DARK = '#64802c';
const LEG = '#74943a';
const WART = '#a9bd52';
const BELLY = '#f3e3ae';
const IRIS = '#ffb72b';
const PUPIL = '#26353f';

const SEG = {
  high: { body: [12, 8], head: [11, 8], throat: [8, 5], bump: [8, 5], iris: [7, 4], pupil: [5, 3], glint: [4, 2], gland: [6, 3], warts: 10, thigh: [8, 5], leg: [6, 3], paw: [6, 3], toes: 3, toe: [4, 2], mouth: [8, 4], dot: [4, 2] },
  balanced: { body: [9, 6], head: [9, 6], throat: [6, 4], bump: [6, 4], iris: [5, 3], pupil: [4, 2], glint: [3, 2], gland: [5, 3], warts: 6, thigh: [6, 4], leg: [4, 2], paw: [5, 2], toes: 2, toe: [4, 2], mouth: [6, 3], dot: null },
  saver: { body: [8, 5], head: [7, 4], throat: [5, 3], bump: [4, 3], iris: [4, 2], pupil: [3, 2], glint: null, gland: null, warts: 3, thigh: [5, 3], leg: [3, 2], paw: [4, 2], toes: 0, toe: null, mouth: [5, 3], dot: null },
};

/** Where the warts sit on the back, as x, y, z. */
const WARTS = [
  [0.11, 0.37, -0.09], [-0.13, 0.355, -0.14], [0.0, 0.372, -0.17], [-0.06, 0.385, -0.05],
  [0.17, 0.3, -0.2], [-0.2, 0.3, -0.06], [0.07, 0.34, -0.24], [-0.07, 0.33, -0.25],
  [0.22, 0.27, -0.09], [-0.23, 0.25, -0.17], [0.04, 0.39, -0.01], [0.14, 0.33, -0.01],
];
/** Where the thighs turn from, for the left side. */
const THIGH = /** @type {[number, number, number]} */ ([0.155, 0.13, -0.17]);
const FOLDED = new Vector3(0.36, 0.28, 0.89).normalize();
const STRETCHED = new Vector3(0.45, 0.04, -0.89).normalize();

const pale = [{ color: BELLY, w: (x, y, z) => Math.min(1, Math.max(0, (0.19 - y) * 12) + Math.max(0, z - 0.02) * Math.max(0, 0.23 - y) * 40) }];
const chin = [{ color: BELLY, w: (x, y, z) => Math.min(1, Math.max(0, (0.235 - y) * 20) * Math.max(0, (z - 0.14) * 10)) }];

/** In three lists, a step of loading each (kinds.js).
 *  @param {'high'|'balanced'|'saver'} preset
 * @yields {import('./parts.js').Part[]} */
function* parts(preset) {
  const seg = SEG[preset];
  const mouth = tube({
    path: [[-0.175, 0.265, 0.205], [-0.1, 0.238, 0.29], [0, 0.232, 0.32], [0.1, 0.238, 0.29], [0.175, 0.265, 0.205]],
    steps: seg.mouth[0], sides: seg.mouth[1], radius: () => 0.009, color: (t, a, out) => out.set(PUPIL),
  });
  const list = [
    part('body', soft3([0, 0.215, -0.08], [0.265, 0.17, 0.27], seg.body, SKIN, pale, [-0.16, 0, 0])),
    part('head', soft3([0, 0.265, 0.13], [0.205, 0.13, 0.18], seg.head, SKIN, chin)),
    part('throat', flat([0, 0.195, 0.19], [0.135, 0.075, 0.11], seg.throat, BELLY), false),
    part('head', mouth, false),
  ];
  yield list;
  const fine = [];
  for (const side of [-1, 1]) {
    fine.push(part('head', soft3([0.11 * side, 0.373, 0.175], [0.078, 0.066, 0.075], seg.bump, SKIN)));
    fine.push(part('eyes', flat([0.115 * side, 0.39, 0.228], [0.048, 0.05, 0.034], seg.iris, IRIS)));
    // A toad's pupil lies flat.
    fine.push(part('eyes', flat([0.117 * side, 0.388, 0.26], [0.032, 0.022, 0.012], seg.pupil, PUPIL), false));
    if (seg.glint) fine.push(part('eyes', flat([0.105 * side, 0.403, 0.269], [0.011, 0.01, 0.008], seg.glint, '#ffffff'), false));
    // The long swelling behind each eye.
    if (seg.gland) fine.push(part('body', flat([0.15 * side, 0.335, 0.01], [0.058, 0.045, 0.1], seg.gland, DARK, [-0.25, 0.25 * side, 0]), false));
    if (seg.dot) fine.push(part('nose', flat([0.035 * side, 0.305, 0.3], [0.01, 0.009, 0.008], seg.dot, PUPIL), false));
    const thigh = side > 0 ? 'thigh_l' : 'thigh_r';
    fine.push(part(thigh, soft3([0.19 * side, 0.142, -0.095], [0.078, 0.076, 0.118], seg.thigh, LEG, null, [-0.2, 0.36 * side, 0])));
  }
  for (const [i, at] of WARTS.slice(0, seg.warts).entries()) {
    fine.push(part('body', flat(/** @type {[number, number, number]} */ (at), [0.026, 0.017, 0.026], [4, 2], i % 3 ? WART : DARK), false));
  }
  yield fine;
  const feet = [];
  for (const foot of ['fl', 'fr', 'hl', 'hr']) {
    const front = foot[0] === 'f';
    const [x, , z] = plan.paws[foot];
    const side = Math.sign(x);
    feet.push(limb(`leg_${foot}`, plan.hips[foot], legLength(plan, foot), front ? 0.05 : 0.048, seg.leg, front ? SKIN : LEG));
    // A toad stands with its hands turned in and its long hind feet turned out.
    const turned = (front ? -0.55 : 0.45) * side;
    const [sx, cz] = [Math.sin(turned), Math.cos(turned)];
    const long = front ? 0.052 : 0.09;
    feet.push(part(`paw_${foot}`, flat([x + sx * 0.012, 0.024, z + cz * 0.012], [front ? 0.05 : 0.042, 0.024, long], seg.paw, front ? SKIN : LEG, [0, turned, 0])));
    for (let i = 0; i < seg.toes; i += 1) {
      const a = turned + ((i - (seg.toes - 1) / 2) * 0.6);
      feet.push(part(`paw_${foot}`, flat([x + sx * 0.012 + Math.sin(a) * long, 0.018, z + cz * 0.012 + Math.cos(a) * long], [0.016, 0.017, 0.032], seg.toe, WART, [0, a, 0]), false));
    }
  }
  yield feet;
}

const from = new Vector3();
const to = new Vector3();
const swing = new Quaternion();
const still = new Quaternion();

/** Everything of a four-legged animal, then the thighs that unfold and the throat. */
function bend(rig, s) {
  bendQuad(plan, rig, s);
  for (const [name, side] of /** @type {const} */ ([['thigh_l', 1], ['thigh_r', -1]])) {
    // The shortest turn from folded to stretched, and as much of it as asked: at an even pace.
    swing.setFromUnitVectors(from.set(FOLDED.x * side, FOLDED.y, FOLDED.z), to.set(STRETCHED.x * side, STRETCHED.y, STRETCHED.z));
    rig[name].bone.quaternion.copy(still).slerp(swing, s.stretch);
  }
  rig.throat.bone.scale.set(1 + s.throat * 0.3, 1 + s.throat * 0.55, 1 + s.throat * 0.3);
}

/** @type {import('./kinds.js').Kind} */
export const toad = {
  name: 'toad',
  joints: [
    ...jointsOf(plan),
    ['thigh_l', 'body', THIGH],
    ['thigh_r', 'body', [-THIGH[0], THIGH[1], THIGH[2]]],
    ['throat', 'head', [0, 0.23, 0.13]],
  ],
  neutral: neutral(),
  parts,
  shape,
  bend,
};
