/**
 * @file The bumblebee: fat and furry, black with yellow bands and a white tail.
 * It lives in an old mouse hole. It walks on six legs, three at a time, shivers
 * to get warm, and at a tap makes a learning flight: it loops away from its
 * door and back, facing it, to learn where home is. Sources: docs/progress/K1.md.
 */

import { blob, soft } from '../engine/geo.js';
import { bank, dome, flower, tuft } from './burrow.js';
import { reach, walker } from './gait.js';
import { banded, eye, limb } from './shapes.js';
import { blink, during, ease, flight, mix } from './tween.js';

const BLACK = '#3b3436';
const YELLOW = '#ffc93c';
const WHITE = '#fbf6e9';
const WING = '#d9eef8';

/** Hips and feet of the three pairs of legs, for the left side (+x). */
const HIPS = [[0.07, 0.11, 0.06], [0.08, 0.11, -0.01], [0.07, 0.11, -0.08]];
const FEET = [[0.17, 0, 0.16], [0.2, 0, -0.01], [0.17, 0, -0.19]];
const LEGS = ['1', '2', '3'].flatMap((n, i) => [['L', 1], ['R', -1]].map(([side, sign]) => {
  const [hx, hy, hz] = HIPS[i];
  const [fx, fy, fz] = FEET[i];
  // Three at a time: a front, a back and the middle one of the other side.
  return { name: `leg${side}${n}`, hip: [sign * hx, hy, hz], foot: [sign * fx, fy, fz], phase: (i + (sign > 0 ? 0 : 1)) % 2 ? 0.5 : 0 };
}));

/** @type {import('./burrow.js').Earth} */
const HOME = {
  outline: dome(-0.3, 0.47, 0.72), hole: { x: -0.29, y: 0, wide: 0.27, high: 0.43 },
  front: -0.02, deep: 0.78, tunnel: 0.48, taper: 0.62,
};

const SPOT = [0.2, 0.38];
const DOOR = [-0.3, 0.34];
const INSIDE = -0.2;
/** How it stands at home: turned far enough to show its stripes. */
const FACE = 0.85;
const AWAY = Math.PI;

const walks = (list) => walker({
  stride: 0.14, duty: 0.6, lift: 0.045, perRadian: 0.14,
  feet: Object.fromEntries(LEGS.map((leg) => [leg.name, { at: [leg.foot[0], leg.foot[2]], phase: leg.phase }])),
}, list);

const place = ([x, z], turn) => ({ x, z, turn });

/** Its day, again every DAY seconds: a little way off and back. */
const DAY = 14;
const stroll = walks([
  { from: 6, to: 7.6, way: [place(SPOT, FACE), place([0.34, 0.45], -0.35)] },
  { from: 11, to: 12.8, way: [place([0.34, 0.45], -0.35), place(SPOT, FACE)] },
]);
/** Coming home: into the hole head first, out again backwards, and round. */
const enter = walks([
  { from: 2.7, to: 3.8, way: [place(DOOR, AWAY), place([DOOR[0], INSIDE], AWAY)] },
  { from: 4.5, to: 5.4, way: [place([DOOR[0], INSIDE], AWAY), place(DOOR, AWAY)] },
  { from: 5.4, to: 6.9, way: [place(DOOR, AWAY), place(SPOT, FACE)] },
]);

/** Facing the door from there, the short way round from where it faced. */
const toDoor = (x, z) => Math.atan2(HOME.hole.x - x, HOME.front - z);

/** The learning flight: `[t, x, y, z]`, loops that grow and come back. */
const LOOPS = [
  [0, SPOT[0], 0, SPOT[1]], [0.45, SPOT[0], 0, SPOT[1]], [1.05, 0.2, 0.44, 0.45], [1.7, 0.56, 0.62, 0.48],
  [2.4, 0.22, 0.8, 0.55], [3.1, -0.22, 0.66, 0.6], [3.75, 0.22, 0.42, 0.62], [4.5, 0.42, 0.34, 0.45], [5.2, SPOT[0], 0, SPOT[1]],
];
const ARRIVE = [
  [0, 1.45, 1.05, 0.75], [1, 0.6, 0.78, 0.7], [1.7, -0.1, 0.55, 0.66], [2.6, DOOR[0], 0, DOOR[1]],
];

/** Everything about how it holds itself, as it stands. */
function standing() {
  return {
    x: SPOT[0], y: 0, z: SPOT[1], turn: FACE, pitch: 0, air: 0, open: 0, beat: 0, clock: 0,
    pump: 0, shiver: 0, nod: 0, look: 0, feel: 0, wiggle: 0, eyes: 1, feet: null,
  };
}

/** Its day. */
function live(p, t, calm) {
  p.pump = Math.sin(t * 2.3) * 0.5;
  if (calm) return;
  const day = t % DAY;
  Object.assign(p, stroll(day));
  p.y = Math.abs(Math.sin(p.gone * 45)) * 0.008 * p.going;
  p.eyes = blink(t, 0.3);
  p.feel = t;
  // It looks about.
  p.look = Math.sin(t * 0.9) * 0.3 * (1 - p.going);
  p.nod = Math.sin(t * 1.7) * 0.07;
  // Shivering warms the muscles it flies with.
  p.shiver = during(2.6, 4.8, day, 0.3);
  p.pump += Math.sin(t * 17) * 0.9 * p.shiver;
  // Now and then it airs its wings.
  const air = during(8.6, 10.4, day, 0.3);
  p.open = air * 0.55;
  p.beat = air * 0.7;
  p.clock = t;
}

/** Up and round its door, looking at it, and down again. */
function fly(p, t, way, landing) {
  const [x, y, z] = flight(t, way);
  Object.assign(p, { x, y, z, clock: t });
  p.air = ease(0.05, 0.14, y);
  const up = during(way[0][0] + 0.15, landing, t, 0.35);
  p.open = up;
  p.beat = up;
}

function act(p, t) {
  fly(p, t, LOOPS, 5.2);
  const facing = during(0.6, 5.2, t, 0.75);
  p.turn = mix(FACE, toDoor(p.x, p.z), facing);
  // Nose down to look at the door from above.
  p.pitch = 0.25 * during(0.9, 4.8, t, 0.4);
  p.nod = 0.2 * p.air;
  p.eyes = blink(t, 0.3);
  // Its feelers come to rest with it.
  p.feel = t * during(0, bumblebee.long, t, 0.4);
}

function arrive(p, t) {
  if (t < ARRIVE[ARRIVE.length - 1][0]) {
    fly(p, t, ARRIVE, 2.6);
    p.feel = t * ease(0, 0.4, t);
    // It faces the way it goes, and the door when it comes down.
    p.turn = mix(-Math.PI * 0.55, -Math.PI, ease(1.4, 2.5, t));
    p.pitch = 0.2 * p.air;
    return;
  }
  Object.assign(p, enter(t));
  p.y = Math.abs(Math.sin(p.gone * 45)) * 0.008 * p.going;
  p.feel = t * during(0, bumblebee.arrive.long, t, 0.4);
  p.eyes = blink(t, 0.3);
  // Its furry behind wiggles at the door.
  const home = during(3.8, 4.6, t, 0.2);
  p.wiggle = Math.sin(t * 19) * home;
}

/** How high the body rides above the root. */
const RIDE = 0.18;

function apply(bone, p) {
  bone.root.position.set(p.x, p.y, p.z);
  bone.root.rotation.y = p.turn;
  const tremble = p.shiver * 0.004 * Math.sin(p.clock * 41);
  bone.body.position.x += tremble;
  bone.body.position.y += p.pump * 0.003;
  bone.body.rotation.x = p.pitch;
  bone.abdomen.scale.set(1 + p.pump * 0.035, 1 + p.pump * 0.045, 1);
  // In the air its tail hangs a little.
  bone.abdomen.rotation.set(-p.air * 0.2, p.wiggle * 0.16, 0);
  bone.head.rotation.set(p.nod, p.look, 0);
  bone.eyes.scale.y = Math.max(0.12, p.eyes);
  for (const [side, sign] of [['L', 1], ['R', -1]]) {
    bone[`ant${side}`].rotation.set(Math.sin(p.feel * 3.1 + sign) * 0.16, 0, sign * Math.sin(p.feel * 2.3) * 0.12);
    // Folded back over its tail; open and beating when it flies.
    const flap = Math.sin(p.clock * Math.PI * 2 * 6) * 0.32 * p.beat;
    bone[`wing${side}`].rotation.set(0, -sign * 1.25 * p.open, sign * (0.46 * p.open + flap), 'ZYX');
  }
  for (const { name, hip, foot } of LEGS) {
    const out = p.feet?.[name] ?? [0, 0, 0];
    const lifted = p.pitch * hip[2];
    const top = [hip[0] + tremble, hip[1] - lifted, hip[2]];
    // In the air they hang close under it.
    const down = [mix(foot[0] + out[0], hip[0] * 1.55, p.air), mix(out[1], 0.03, p.air), mix(foot[2] + out[2], hip[2] * 1.2 - 0.04, p.air)];
    reach(bone[name], hip, foot, top, down);
  }
}

function trunk(detail) {
  const fur = (z, r, colour) => blob({ c: [0, RIDE, z], r, seg: detail.big }, soft(colour));
  return [
    { name: 'root', pivot: [0, 0, 0] },
    {
      name: 'body', in: 'root', pivot: [0, RIDE, 0],
      // The collar of yellow fur, and the black of its back.
      shapes: banded({
        c: [0, RIDE + 0.005, 0.0], r: [0.12, 0.115, 0.11], sides: detail.sides, rows: detail.level ? 8 : 4,
        bands: [[0.42, YELLOW], [1, BLACK]],
      }),
    },
    {
      name: 'abdomen', in: 'body', pivot: [0, RIDE, -0.08],
      shapes: banded({
        c: [0, RIDE, -0.2], r: [0.135, 0.128, 0.16], sides: detail.sides, rows: detail.level ? 12 : 7,
        bands: [[0.2, BLACK], [0.45, YELLOW], [0.72, BLACK], [1, WHITE]],
      }),
    },
    {
      name: 'head', in: 'body', pivot: [0, RIDE, 0.09],
      shapes: [fur(0.145, [0.092, 0.088, 0.072], '#4a4244')],
    },
    {
      name: 'eyes', in: 'head', pivot: [0, RIDE + 0.015, 0.2],
      details: [-1, 1].flatMap((s) => eye({ at: [s * 0.044, RIDE + 0.016, 0.207], r: 0.037, look: [s * 0.3, 0.05, 1] }, detail)),
    },
  ];
}

function limbs(detail) {
  const feelers = [['L', 1], ['R', -1]].map(([side, s]) => ({
    name: `ant${side}`, in: 'head', pivot: [s * 0.035, RIDE + 0.07, 0.17],
    shapes: [limb([[s * 0.035, RIDE + 0.06, 0.17], [s * 0.065, RIDE + 0.15, 0.2], [s * 0.1, RIDE + 0.155, 0.27]], 0.011, BLACK, detail, 0.9),
      blob({ c: [s * 0.1, RIDE + 0.155, 0.27], r: [0.017, 0.017, 0.017], seg: detail.tiny }, soft(BLACK))],
  }));
  const wings = [['L', 1], ['R', -1]].map(([side, s]) => ({
    name: `wing${side}`, in: 'body', pivot: [s * 0.045, RIDE + 0.1, 0.0],
    shapes: [
      blob({ c: [s * 0.085, RIDE + 0.135, -0.135], r: [0.055, 0.008, 0.15], seg: detail.mid, rot: [-0.06, s * -0.3, 0] }, soft(WING)),
      blob({ c: [s * 0.09, RIDE + 0.115, -0.075], r: [0.042, 0.007, 0.095], seg: detail.small, rot: [-0.03, s * -0.75, 0] }, soft(WING)),
    ],
  }));
  const legs = LEGS.map(({ name, hip, foot }) => {
    const knee = [hip[0] * 0.3 + foot[0] * 0.75, hip[1] * 0.9, (hip[2] + foot[2]) / 2];
    return {
      name, in: 'root', pivot: hip,
      shapes: [limb([hip, knee, [foot[0], 0.014, foot[2]]], 0.017, BLACK, detail, 0.7),
        blob({ c: [foot[0], 0.012, foot[2]], r: [0.019, 0.012, 0.022], seg: detail.tiny }, soft(BLACK))],
    };
  });
  return [...feelers, ...wings, ...legs];
}

function mouseHole(detail) {
  const { shapes, details } = bank(HOME, detail, { face: '#b98a5e', top: '#86b462' });
  return [{
    name: 'home', pivot: [0, 0, 0],
    shapes: [...shapes, ...tuft([-0.6, 0.52, -0.05], 0.09, detail), ...tuft([0.02, 0.5, -0.06], 0.08, detail),
      ...tuft([-0.32, 0.71, -0.1], 0.09, detail), ...flower([0.34, 0, -0.04], 0.085, detail, '#e98ac0'),
      ...flower([0.5, 0, 0.14], 0.06, detail, '#f4a6d0')],
    details,
  }];
}

/** @type {import('./rig.js').Kind} */
export const bumblebee = {
  long: 5.6,
  sounds: [[0.3, 'buzz'], [1.5, 'buzz'], [2.9, 'buzz'], [4.2, 'buzz']],
  arrive: {
    long: 7.1,
    from: [ARRIVE[0][1], ARRIVE[0][2], ARRIVE[0][3]],
    sounds: [[0.2, 'buzz'], [1.4, 'buzz'], [2.9, 'step'], [4, 'buzz'], [4.8, 'step']],
  },
  build: (detail) => [() => trunk(detail), () => limbs(detail), () => mouseHole(detail)],
  moves: () => (bone, { what, t, calm }) => {
    const p = standing();
    if (what === 'act' && t < bumblebee.long) act(p, t);
    else if (what === 'arrive' && t < bumblebee.arrive.long) arrive(p, t);
    else live(p, what === 'live' ? t : 0, calm);
    apply(bone, p);
  },
  earth: [HOME],
  clear: [
    { parts: ['wingL', 'wingR'], of: 'abdomen', c: [0, RIDE, -0.2], r: [0.135, 0.128, 0.16], slack: 0.012 },
    { parts: ['antL', 'antR'], of: 'head', c: [0, RIDE, 0.145], r: [0.092, 0.088, 0.072], tip: 0.5 },
    { parts: LEGS.map((leg) => leg.name), of: 'abdomen', c: [0, RIDE, -0.2], r: [0.135, 0.128, 0.16], tip: 0.6 },
  ],
  feet: LEGS.map((leg) => leg.name),
};
