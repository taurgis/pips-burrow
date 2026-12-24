/**
 * @file The badger: broad, long and low on short black legs, grey above, a white
 * wedge of a head with two black stripes from the nose over the eyes to behind
 * the ears, small ears with white tips and a short tail (docs/research/animals.md).
 * It rolls as it walks, snuffles, and yawns.
 */

import { BufferAttribute, BufferGeometry } from 'three';
import { blob, paint, soft } from '../engine/geo.js';
import {
  flat, limb, part, soft3,
} from './parts.js';
import { clamp01 } from './motion.js';
import { bendQuad, jointsOf, legLength } from './quad.js';
import { neutral, plan, shape } from './badger-pose.js';

const GREY = '#99a1b0';
const BACK = '#767d8e';
const BLACK = '#2e303b';
const WHITE = '#f8f5ee';
const PINK = '#ff8a98';
const CLAW = '#d9cdb8';

const SEG = {
  high: { body: [13, 9], head: [12, 9], stripe: [9, 4], nose: [7, 4], ear: [7, 4], tip: [5, 3], eye: [6, 4], glint: [4, 3], leg: [6, 3], paw: [6, 4], claws: 3, tail: [7, 4], jaw: [7, 4], mouth: [6, 3] },
  balanced: { body: [9, 7], head: [9, 7], stripe: [7, 3], nose: [5, 3], ear: [5, 3], tip: [4, 2], eye: [5, 3], glint: [3, 2], leg: [4, 2], paw: [5, 3], claws: 2, tail: [5, 3], jaw: [5, 3], mouth: [4, 2] },
  saver: { body: [7, 5], head: [7, 6], stripe: [5, 2], nose: [4, 3], ear: [4, 2], tip: null, eye: [4, 2], glint: null, leg: [3, 2], paw: [4, 2], claws: 0, tail: [4, 2], jaw: [4, 2], mouth: [4, 2] },
};

const HEAD = /** @type {[number, number, number]} */ ([0, 0.345, 0.21]);
const RADII = [0.162, 0.14, 0.165];
/** The front of the head runs out into a snout. */
function snout(v, u) {
  const f = Math.max(0, u.z);
  v.x *= 1 - 0.55 * f ** 1.6;
  v.y *= 1 - 0.5 * f ** 1.6;
  v.y -= 0.035 * f ** 2;
  v.z *= 1 + 0.3 * f;
}

/** A dark underside under the grey. */
const belly = [{ color: BLACK, w: (x, y) => clamp01((0.26 - y) * 14) }, { color: BACK, w: (x, y, z) => clamp01((y - 0.4) * 10) * clamp01((0.1 - z) * 8) }];

/**
 * One black stripe, lying just on the head: a band of its surface from the nose
 * back over the eye and the ear. `side` 1 is its left.
 */
function stripe(side, [along, across]) {
  const positions = [];
  const index = [];
  const v = { x: 0, y: 0, z: 0 };
  for (let i = 0; i <= along; i += 1) {
    // From close to the nose to the back of the head.
    const theta = 0.16 + (i / along) * 2.2;
    const [wideFrom, wideTo] = [0.55 - 0.2 * (i / along), 0.95 + 0.35 * clamp01((i / along) * 2)];
    for (let j = 0; j <= across; j += 1) {
      const phi = wideFrom + (j / across) * (wideTo - wideFrom);
      const u = { x: side * Math.sin(theta) * Math.sin(phi), y: Math.sin(theta) * Math.cos(phi), z: Math.cos(theta) };
      v.x = u.x * RADII[0] * 1.05;
      v.y = u.y * RADII[1] * 1.05;
      v.z = u.z * RADII[2] * 1.05;
      snout(v, u);
      positions.push(v.x + HEAD[0], v.y + HEAD[1], v.z + HEAD[2]);
    }
  }
  const step = across + 1;
  for (let i = 0; i < along; i += 1) {
    for (let j = 0; j < across; j += 1) {
      const [a, b, c, d] = [i * step + j, i * step + j + 1, (i + 1) * step + j, (i + 1) * step + j + 1];
      // Turned the other way round on the other side, so that both face outwards.
      if (side > 0) index.push(a, b, c, b, d, c);
      else index.push(a, c, b, b, c, d);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return paint(geometry, BLACK);
}

/** In three lists, a step of loading each (kinds.js).
 *  @param {'high'|'balanced'|'saver'} preset
 * @yields {import('./parts.js').Part[]} */
function* parts(preset) {
  const seg = SEG[preset];
  const list = [
    part('body', soft3([0, 0.3, -0.1], [0.28, 0.218, 0.29], seg.body, GREY, belly, [-0.06, 0, 0])),
    part('head', blob({ c: HEAD, r: RADII, seg: seg.head, shape: snout }, soft(WHITE))),
    part('nose', flat([0, 0.318, 0.415], [0.046, 0.036, 0.034], seg.nose, BLACK)),
    part('head', flat([0, 0.262, 0.31], [0.046, 0.016, 0.07], seg.mouth, PINK), false),
    part('jaw', flat([0, 0.243, 0.315], [0.064, 0.028, 0.085], seg.jaw, BLACK)),
    part('tail', flat([0, 0.33, -0.385], [0.058, 0.055, 0.056], seg.tail, WHITE)),
  ];
  yield list;
  const fine = [];
  for (const side of [-1, 1]) {
    fine.push(part('head', stripe(side, seg.stripe), false));
    const ear = side > 0 ? 'earL' : 'earR';
    fine.push(part(ear, flat([0.115 * side, 0.465, 0.15], [0.052, 0.052, 0.028], seg.ear, BLACK)));
    if (seg.tip) fine.push(part(ear, flat([0.12 * side, 0.492, 0.155], [0.032, 0.024, 0.022], seg.tip, WHITE), false));
    // A pale ring, so that a dark eye shows in a black stripe.
    fine.push(part('eyes', flat([0.092 * side, 0.392, 0.333], [0.033, 0.034, 0.016], seg.eye, WHITE), false));
    fine.push(part('eyes', flat([0.092 * side, 0.39, 0.345], [0.022, 0.025, 0.015], seg.eye, '#14151c'), false));
    if (seg.glint) fine.push(part('eyes', flat([0.086 * side, 0.4, 0.36], [0.008, 0.008, 0.006], seg.glint, '#ffffff'), false));
  }
  yield fine;
  const feet = [];
  for (const foot of ['fl', 'fr', 'hl', 'hr']) {
    const [x, , z] = plan.paws[foot];
    const front = foot[0] === 'f';
    feet.push(limb(`leg_${foot}`, plan.hips[foot], legLength(plan, foot), 0.072, seg.leg, BLACK, 0.3));
    feet.push(part(`paw_${foot}`, flat([x, 0.033, z + 0.014], [0.068, 0.033, 0.082], seg.paw, BLACK)));
    if (!front) continue;
    for (let i = 0; i < seg.claws; i += 1) {
      const across = (i - (seg.claws - 1) / 2) * 0.042;
      feet.push(part(`paw_${foot}`, flat([x + across, 0.02, z + 0.092], [0.012, 0.014, 0.026], [4, 2], CLAW), false));
    }
  }
  yield feet;
}

/** Everything of a four-legged animal, then the mouth. */
function bend(rig, s) {
  bendQuad(plan, rig, s);
  rig.jaw.bone.rotation.set(s.jaw, 0, 0);
}

/** @type {import('./kinds.js').Kind} */
export const badger = {
  name: 'badger',
  joints: [...jointsOf(plan), ['jaw', 'head', [0, 0.27, 0.25]]],
  neutral: neutral(),
  parts,
  shape,
  bend,
};
