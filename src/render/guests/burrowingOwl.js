/**
 * @file The burrowing owl: a small brown owl with white spots and a barred
 * breast, long grey legs, a round head with white brows and yellow eyes. It
 * lives in a burrow that somebody else dug. It stands tall, turns its head far
 * round, and runs on its long legs. At a tap it bobs up and down and shows its
 * white chin, as it does when something disturbs it. It flies in low, runs to
 * the door and bows to look in. Sources: docs/progress/K2.md.
 */

import { blob, soft, tube } from '../engine/geo.js';
import { bank, tuft } from './burrow.js';
import { reach, walker } from './gait.js';
import { eye, limb } from './shapes.js';
import { arch, blink, during, ease, flight, mix } from './tween.js';

const BROWN = '#8b6947';
const DEEP = '#6d5138';
const PALE = '#efe2c6';
const SPOTS = '#f8f1df';
const LEG = '#a9a79b';

const FEET = [['L', 1], ['R', -1]].map(([side, s]) => ({
  side, s, hip: [s * 0.05, 0.22, -0.005], foot: [s * 0.065, 0, 0.015], phase: s > 0 ? 0 : 0.5,
}));
const ANKLE = 0.024;

/** @type {import('./burrow.js').Earth} */
const HOME = {
  outline: [[-1, 0], [-0.86, 0.28], [-0.66, 0.54], [-0.42, 0.66], [-0.16, 0.6], [0.04, 0.4], [0.3, 0.18], [0.46, 0]],
  hole: { x: -0.36, y: 0, wide: 0.26, high: 0.5 },
  front: -0.06, deep: 0.78, tunnel: 0.52, taper: 0.62,
};

const SPOT = [0.2, 0.42];
const FACE = 0.3;
const HUNT = [0.66, 0.6];
const DOOR = [-0.36, 0.34];
const INSIDE = 0.02;
const AWAY = Math.PI;

const walks = (list) => walker({
  stride: 0.15, duty: 0.55, lift: 0.05, perRadian: 0.08,
  feet: Object.fromEntries(FEET.map((f) => [f.side, { at: [f.foot[0], f.foot[2]], phase: f.phase }])),
}, list);
const place = ([x, z], turn) => ({ x, z, turn });

const DAY = 15;
const stroll = walks([
  { from: 5.2, to: 6.5, way: [place(SPOT, FACE), place(HUNT, 1)] },
  { from: 8.6, to: 9.9, way: [place(HUNT, 1), place(SPOT, FACE)] },
]);

/** Where it comes down, after flying in. */
const LAND = [0.66, 0.6];
const ARRIVE = [[0, 1.55, 0.95, 0.86], [0.8, 1.14, 0.62, 0.74], [1.9, LAND[0], 0, LAND[1]]];
const enter = walks([
  { from: 2.2, to: 3.4, way: [place(LAND, -1.6), place([0, 0.55], -1.75), place(DOOR, -AWAY)] },
  { from: 3.5, to: 4.1, way: [place(DOOR, -AWAY), place([DOOR[0], INSIDE], -AWAY)] },
  { from: 5, to: 5.7, way: [place([DOOR[0], INSIDE], -AWAY), place(DOOR, -AWAY)] },
  { from: 5.7, to: 7.2, way: [place(DOOR, -AWAY), place([-0.1, 0.5], -1.5 * AWAY), place(SPOT, FACE - 2 * AWAY)] },
]);

function standing() {
  return {
    x: SPOT[0], y: 0, z: SPOT[1], turn: FACE, dip: 0, bow: 0, look: 0, tilt: 0, chin: 0, eyes: 1,
    open: 0, flap: 0, air: 0, puff: 0, bob: 0, feet: null,
  };
}

function live(p, t, calm) {
  p.puff = Math.sin(t * 2.8) * 0.5;
  if (calm) return;
  const day = t % DAY;
  Object.assign(p, stroll(day));
  p.bob = Math.abs(Math.sin(p.gone * 21)) * 0.014 * p.going;
  p.eyes = blink(t, 0.15);
  // It watches: to one side, far round, and to the other.
  const still = 1 - p.going;
  p.look = 1.5 * during(0.8, 3, day, 0.45) * still - 1.7 * during(2.8, 5, day, 0.55) * still
    + 0.9 * during(11, 13.4, day, 0.5);
  // Something in the grass: a head on one side, then it dips after it.
  p.tilt = 0.45 * during(6.8, 7.7, day, 0.3);
  p.bow = 0.55 * during(7.6, 8.4, day, 0.3);
  // One long slow blink in the sun.
  p.eyes *= 1 - 0.85 * during(13.3, 14.6, day, 0.35);
}

/** Four jerky bobs. */
const BOBS = [0.3, 0.95, 1.9, 2.55];

function act(p, t) {
  for (const at of BOBS) {
    // Down fast and straight up again, a little taller than before.
    p.dip += arch(at, at + 0.5, t) - 0.25 * arch(at + 0.42, at + 0.62, t);
    p.chin += arch(at - 0.02, at + 0.5, t);
    // It bows as it drops, so the whole bird goes down, not only its legs.
    p.bow += 0.55 * arch(at, at + 0.5, t);
  }
  // With the last two, its wings come a little away from its sides.
  p.open = 0.35 * during(1.95, 3.2, t, 0.25);
  p.eyes = 1;
}

function arrive(p, t) {
  if (t < 2.2) {
    const [x, y, z] = flight(t, ARRIVE);
    Object.assign(p, { x, y, z, turn: -1.6 });
    const up = 1 - ease(1.65, 2.05, t);
    p.open = up;
    p.air = ease(0.03, 0.2, y);
    // Wide, slow strokes, and a last one as it brakes.
    p.flap = Math.sin(t * Math.PI * 6) * 0.7 * up;
    p.bow = 0.35 * p.air - 0.25 * during(1.45, 1.95, t, 0.2);
    p.dip = 0.8 * arch(1.85, 2.2, t);
    return;
  }
  Object.assign(p, enter(t));
  p.bob = Math.abs(Math.sin(p.gone * 21)) * 0.014 * p.going;
  p.eyes = blink(t, 0.15);
  // It bows low at its new door, to look in.
  p.bow = 0.6 * during(3.2, 5.6, t, 0.45);
  p.dip = 0.55 * during(3.2, 5.6, t, 0.45);
  p.look = 0.4 * Math.sin((t - 4.1) * 5) * during(4.1, 5, t, 0.3);
}

/** How high the body rides. */
const RIDE = 0.2;

function apply(bone, p) {
  bone.root.position.set(p.x, p.y, p.z);
  bone.root.rotation.y = p.turn;
  const { body, head } = bone;
  const drop = 0.095 * p.dip - p.bob;
  body.position.y += p.puff * 0.005 - drop;
  body.rotation.x = p.bow;
  body.scale.set(1 + p.puff * 0.02, 1 + p.puff * 0.012, 1);
  head.rotation.set(-p.bow * 0.6, p.look, p.tilt, 'YXZ');
  bone.chin.scale.setScalar(1 + 0.45 * p.chin);
  bone.eyes.scale.y = Math.max(0.1, p.eyes);
  for (const [side, sign] of [['L', 1], ['R', -1]]) {
    const wing = bone[`wing${side}`];
    wing.rotation.set(0, 0, sign * (1.5 * p.open + p.flap), 'ZYX');
    wing.scale.set(1, 1 + 0.45 * p.open, 1 + 0.12 * p.open);
  }
  bone.tail.rotation.x = -0.25 * p.bow + 0.4 * p.open;
  for (const { side, hip, foot } of FEET) {
    const out = p.feet?.[side] ?? [0, 0, 0];
    // In the air its legs hang under it.
    const at = [mix(foot[0] + out[0], hip[0], p.air), mix(out[1], 0.04, p.air), mix(foot[2] + out[2], -0.05, p.air)];
    bone[`toes${side}`].position.set(at[0], at[1], at[2]);
    bone[`toes${side}`].rotation.x = 0.5 * p.air;
    reach(bone[`leg${side}`], hip, [foot[0], ANKLE, foot[2]], [hip[0], hip[1] - drop, hip[2]], [at[0], at[1] + ANKLE, at[2]]);
  }
}

const BODY = { c: [0, 0.3, -0.005], r: [0.115, 0.13, 0.108] };
const HEAD = { c: [0, 0.47, 0.02], r: [0.122, 0.102, 0.105] };

/** A flat spot of one colour on the outside of an ellipsoid, at `a` around and `b` up. */
function dot({ c, r }, a, b, size, colour, detail) {
  const [x, y, z] = [Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)];
  return blob({
    c: [c[0] + x * r[0] * 0.99, c[1] + y * r[1] * 0.99, c[2] + z * r[2] * 0.99], r: [size, size * 1.1, size * 0.3], seg: detail.tiny,
    rot: [-b, a, 0],
  }, soft(colour));
}

function trunk(detail) {
  // A pale breast with brown bars.
  const breast = [{
    color: PALE, w: (x, y, z, nx, ny, nz) => ease(0.1, 0.5, nz),
  }, {
    color: BROWN, w: (x, y, z, nx, ny, nz) => (nz > 0.45 && Math.sin(y * 150) > 0.45 ? 0.75 : 0),
  }];
  const spots = [[2.3, 0.55], [-2.3, 0.55], [2.75, 0.2], [-2.75, 0.2], [3.14, 0.5], [2.35, -0.05], [-2.35, -0.05], [3.14, 0.02]];
  return [
    { name: 'root', pivot: [0, 0, 0] },
    {
      name: 'body', in: 'root', pivot: [0, RIDE, 0],
      shapes: [blob({ c: BODY.c, r: BODY.r, seg: detail.big }, { dark: BROWN, light: BROWN, masks: breast })],
      details: spots.slice(0, detail.level ? 8 : 4).map(([a, b]) => dot(BODY, a, b, 0.017, SPOTS, detail)),
    },
    {
      name: 'tail', in: 'body', pivot: [0, 0.22, -0.08],
      shapes: [blob({ c: [0, 0.19, -0.115], r: [0.05, 0.018, 0.07], seg: detail.small, rot: [-0.7, 0, 0] }, soft(DEEP))],
    },
  ];
}

function skull(detail) {
  const face = [-1, 1].flatMap((s) => [
    // The white brows that give it its stern look.
    blob({ c: [s * 0.052, 0.522, 0.108], r: [0.047, 0.013, 0.016], seg: detail.small, rot: [0, s * 0.35, s * 0.3] }, soft(SPOTS)),
  ]);
  const crown = [[0.5, 0.95], [-0.5, 0.95], [2.6, 0.5], [-2.6, 0.5], [1.9, 0.3], [-1.9, 0.3]];
  return [
    {
      name: 'head', in: 'body', pivot: [0, 0.4, 0.005],
      shapes: [blob({ c: HEAD.c, r: HEAD.r, seg: detail.big }, soft(BROWN))],
      details: [...face,
        ...[-1, 1].map((s) => blob({ c: [s * 0.05, 0.478, 0.096], r: [0.05, 0.047, 0.022], seg: detail.small, rot: [0, s * 0.35, 0] }, soft('#c9b08a'))),
        ...crown.slice(0, detail.level ? 6 : 2).map(([a, b]) => dot(HEAD, a, b, 0.012, SPOTS, detail))],
    },
    {
      name: 'chin', in: 'head', pivot: [0, 0.42, 0.1],
      details: [blob({ c: [0, 0.417, 0.094], r: [0.055, 0.025, 0.025], seg: detail.small }, soft('#ffffff'))],
    },
    {
      name: 'bill', in: 'head', pivot: [0, 0.46, 0.12],
      shapes: [tube({ path: [[0, 0.47, 0.11], [0, 0.458, 0.136], [0, 0.437, 0.137]], steps: 3, sides: detail.level ? 5 : 3, radius: (t) => 0.018 * (1 - 0.8 * t), color: (t, theta, out) => out.set('#cdbf7a') })],
    },
    {
      name: 'eyes', in: 'head', pivot: [0, 0.485, 0.115],
      details: [-1, 1].flatMap((s) => eye({ at: [s * 0.052, 0.484, 0.116], r: 0.031, look: [s * 0.32, 0.02, 1], white: '#ffd13a' }, detail)),
    },
  ];
}

function limbs(detail) {
  const wings = [['L', 1], ['R', -1]].map(([side, s]) => ({
    name: `wing${side}`, in: 'body', pivot: [s * 0.095, 0.37, -0.02],
    shapes: [blob({ c: [s * 0.117, 0.275, -0.03], r: [0.022, 0.11, 0.07], seg: detail.mid, rot: [0.25, 0, s * 0.06] }, soft(DEEP))],
    details: [[0.3, 0.3], [0.26, -0.01], [0.22, -0.06]].slice(0, detail.level ? 3 : 1).map(([y, z]) => blob({
      c: [s * 0.14, y, z], r: [0.006, 0.014, 0.013], seg: detail.tiny,
    }, soft(SPOTS))),
  }));
  const legs = FEET.flatMap(({ side, s, hip, foot }) => [
    { name: `leg${side}`, in: 'root', pivot: hip, shapes: [limb([hip, [s * 0.06, 0.11, 0.008], [foot[0], ANKLE, foot[2]]], 0.02, LEG, detail, 0.65)] },
    {
      name: `toes${side}`, in: 'root', pivot: foot,
      // Three toes forward and one back.
      shapes: [blob({ c: [foot[0], 0.014, foot[2]], r: [0.019, 0.014, 0.022], seg: detail.tiny }, soft(LEG))],
      details: [[-0.035, 0.05], [0, 0.062], [0.035, 0.05], [0, -0.038]].slice(0, detail.level ? 4 : 3).map(([x, z]) => tube({
        path: [[foot[0], 0.016, foot[2]], [foot[0] + x * 0.6, 0.014, foot[2] + z * 0.6], [foot[0] + x, 0.011, foot[2] + z]],
        steps: 2, sides: 3, radius: () => 0.008, color: (t, theta, out) => out.set(LEG),
      })),
    },
  ]);
  return [...wings, ...legs];
}

function burrow(detail) {
  const { shapes, details } = bank(HOME, detail, { face: '#b7895d', top: '#c7ab74', within: '#533a2b', rim: '#dcb684' });
  const stone = (c, size) => blob({ c, r: [size, size * 0.6, size * 0.85], seg: detail.tiny }, soft('#a59a8c'));
  const dry = (x, y, z, size) => tuft([x, y, z], size, detail, '#c2a852');
  return [{
    name: 'home', pivot: [0, 0, 0],
    shapes: [...shapes, stone([-0.93, 0.04, 0.05], 0.08), stone([0.36, 0.03, 0.02], 0.06), stone([-0.82, 0.015, 0.18], 0.04)],
    details: [...details, ...dry(-0.62, 0.55, -0.1, 0.07), ...dry(0.02, 0.45, -0.12, 0.08), ...dry(0.56, 0, -0.04, 0.09),
      ...dry(-1.05, 0, 0.1, 0.07)],
  }];
}

/** @type {import('./rig.js').Kind} */
export const burrowingOwl = {
  long: 3.6,
  sounds: [[0.35, 'chirp'], [1, 'chirp'], [1.95, 'chirp'], [2.6, 'chirp']],
  arrive: {
    long: 7.4,
    from: [ARRIVE[0][1], ARRIVE[0][2], ARRIVE[0][3]],
    sounds: [[0.1, 'flutter'], [1, 'flutter'], [2.4, 'step'], [4.2, 'chirp'], [6, 'step']],
  },
  build: (detail) => [() => trunk(detail), () => skull(detail), () => limbs(detail), () => burrow(detail)],
  moves: () => (bone, { what, t, calm }) => {
    const p = standing();
    if (what === 'act' && t < burrowingOwl.long) act(p, t);
    else if (what === 'arrive' && t < burrowingOwl.arrive.long) arrive(p, t);
    else live(p, what === 'live' ? t : 0, calm);
    apply(bone, p);
  },
  earth: [HOME],
  clear: [
    { parts: ['wingL', 'wingR'], of: 'body', ...BODY, slack: 0.03, tip: 0.5 },
    { parts: ['toesL', 'toesR'], of: 'body', ...BODY, slack: 0.015 },
  ],
  feet: ['toesL', 'toesR'],
};
