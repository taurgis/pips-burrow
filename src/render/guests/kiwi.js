/**
 * @file The brown kiwi: a round shaggy bird without wings to see, on two stout
 * legs, with a long bill that has its nostrils at the very tip. It walks slowly,
 * tapping the ground and sniffing, snorts the earth out of its nose, pushes the
 * bill deep in and pulls out a worm. Sources: docs/progress/K3.md.
 */

import { blob, cyl, soft, surfaceZ, tube } from '../engine/geo.js';
import { bank, dome, pool } from './burrow.js';
import { walker } from './gait.js';
import { poseLegs, turned } from './paws.js';
import { eye, limb } from './shapes.js';
import { arch, blink, during, ease } from './tween.js';

const FEATHER = '#8a6a4f';
const STREAK = '#a5835f';
const BILL = '#efd9bd';
const SKIN = '#c9a48c';
const PAW = [0.032, 0.02, 0.04];

/** @type {import('./paws.js').Leg[]} */
const LEGS = [['L', 1], ['R', -1]].map(([side, s]) => ({
  name: `back${side}`, hip: [s * 0.072, 0.17, -0.01], paw: [s * 0.078, 0.015],
}));

/** @type {import('./burrow.js').Earth} */
const HOME = {
  outline: dome(-0.42, 0.52, 0.6), hole: { x: -0.42, y: 0, wide: 0.23, high: 0.45 },
  front: -0.08, deep: 0.72, tunnel: 0.48, taper: 0.64,
};

const SPOT = [0.3, 0.3];
const FACE = 0.75;
const ROUND = Math.PI * 2;
const DOOR = [-0.42, 0.36];
/** Where it probes: a patch of leaf litter ahead of where it stands to do so. */
const DIG = [0.55, 0.42];
const LITTER = { x: DIG[0] + Math.sin(1) * 0.25, z: DIG[1] + Math.cos(1) * 0.25, rx: 0.17, rz: 0.15 };

const walks = (list) => walker({
  stride: 0.19, duty: 0.6, lift: 0.075, perRadian: 0.11,
  feet: { backL: { at: [0.078, 0.015], phase: 0 }, backR: { at: [-0.078, 0.015], phase: 0.5 } },
}, list);

const place = ([x, z], turn) => ({ x, z, turn });

/** Its day, again every DAY seconds: a slow round, tapping as it goes. */
const DAY = 17;
const stroll = walks([
  { from: 2, to: 4.6, way: [place(SPOT, FACE), place([0.6, 0.45], 1)] },
  { from: 8, to: 10.6, way: [place([0.6, 0.45], 1), place([0.4, 0.58], -1.4), place(SPOT, FACE - ROUND)] },
]);
/** At a tap: to the litter, probe, and home again. */
const forage = walks([
  { from: 1, to: 2.3, way: [place(SPOT, FACE), place(DIG, 1)] },
  { from: 5.6, to: 7.7, way: [place(DIG, 1), place([0.4, 0.55], -1.4), place(SPOT, FACE - ROUND)] },
]);
/** Coming home: it walks up sniffing, looks into its burrow and takes its place. */
const home = walks([
  { from: 0, to: 2.9, way: [place([1.5, 0.4], -Math.PI / 2), place([0.3, 0.55], -Math.PI / 2), place([DOOR[0], 0.44], -Math.PI + 0.3)] },
  { from: 3.2, to: 3.9, way: [place([DOOR[0], 0.44], -Math.PI + 0.3), place(DOOR, -Math.PI)] },
  { from: 4.7, to: 6.6, way: [place(DOOR, -Math.PI), place([-0.1, 0.55], -1.7), place(SPOT, FACE - ROUND)] },
]);

/** Everything about how it holds itself, as it stands. */
function standing() {
  return {
    x: SPOT[0], z: SPOT[1], turn: FACE, pitch: 0, roll: 0, sink: 0, breath: 0,
    nod: 0, look: 0, eyes: 1, worm: 0, feet: {},
  };
}

/** Takes over a place from a walk: a rolling, bobbing walk. */
function walk(p, at) {
  Object.assign(p, { x: at.x, z: at.z, turn: at.turn });
  Object.assign(p.feet, at.feet);
  const swing = (at.gone / 0.19) * ROUND;
  p.roll = Math.sin(swing) * 0.07 * at.going;
  p.sink -= (Math.abs(Math.sin(swing)) * 0.012) * at.going;
  p.nod += Math.sin(swing * 2) * 0.05 * at.going;
}

/** Touching the ground with the tip of its bill, and listening with it. */
function tap(p, much) {
  p.pitch += 0.2 * much;
  p.nod += 0.6 * much;
}

function live(p, t, calm) {
  p.breath = Math.sin(t * 2.1);
  if (calm) return;
  const day = t % DAY;
  if (day > 2 && day < 10.6) walk(p, stroll(day));
  p.eyes = blink(t, 3.7);
  // Tap, tap: as it walks and where it stops.
  for (const at of [0.6, 1.3, 2.7, 3.7, 5, 5.55, 6.1, 9, 11.4, 14.2, 14.75]) tap(p, arch(at, at + 0.55, day));
  // It snorts the earth out of the nostrils at the tip.
  const snort = during(6.7, 7.5, day, 0.15) + during(12, 12.7, day, 0.15);
  p.look += Math.sin(t * 31) * 0.16 * snort;
  p.nod -= 0.2 * snort;
  p.look += Math.sin(t * 0.8) * 0.25 * during(12.9, 14, day, 0.3);
}

function act(p, t) {
  if (t < 2.4 || t >= 5.6) walk(p, forage(t));
  else Object.assign(p, { x: DIG[0], z: DIG[1], turn: 1 });
  p.eyes = blink(t, 3.7);
  // First it stands and sniffs, the tip of its bill in the air.
  p.nod -= (0.3 + Math.sin(t * 19) * 0.04) * during(0.15, 1.1, t, 0.3);
  // In it goes: deep, rocking it to widen the hole.
  const deep = during(2.2, 4.4, t, 0.5);
  p.pitch += 0.38 * deep;
  p.nod += 0.72 * deep + Math.sin(t * 9) * 0.05 * during(2.7, 3.8, t, 0.3);
  p.roll += Math.sin(t * 6.5) * 0.09 * during(2.7, 3.8, t, 0.3);
  p.sink += 0.02 * deep;
  // Out comes a worm, and down it goes.
  p.worm = ease(3.9, 4.3, t) * (1 - ease(4.9, 5.25, t));
  const toss = during(4.45, 5.35, t, 0.35);
  p.nod -= 0.75 * toss;
  p.pitch -= 0.12 * toss;
  p.look += Math.sin(t * 31) * 0.16 * during(5.2, 5.65, t, 0.12);
}

function arrive(p, t) {
  walk(p, home(t));
  p.eyes = blink(t, 3.7);
  for (const at of [0.7, 1.7]) tap(p, arch(at, at + 0.55, t));
  // Its head in at the door, sniffing.
  p.nod += 0.35 * during(3.7, 4.9, t, 0.35) + Math.sin(t * 15) * 0.05 * during(3.9, 4.6, t, 0.2);
  // Home: it calls with its bill in the air.
  const call = during(6.7, 8, t, 0.35);
  p.nod -= 0.85 * call;
  p.pitch -= 0.22 * call;
  p.breath += Math.sin(t * 25) * call;
}

const PIVOT = [0, 0.2, -0.02];
const NECK = [0, 0.32, 0.11];

function apply(bone, p) {
  bone.root.position.set(p.x, 0, p.z);
  bone.root.rotation.y = p.turn;
  const move = [0, -p.sink + p.breath * 0.003, 0];
  const rot = [p.pitch, 0, p.roll];
  bone.body.position.set(PIVOT[0], PIVOT[1] + move[1], PIVOT[2]);
  bone.body.rotation.set(...rot);
  bone.body.scale.set(1 + p.breath * 0.014, 1 + p.breath * 0.014, 1);
  bone.head.rotation.set(p.nod, p.look, -p.roll * 0.5);
  bone.eyes.scale.y = Math.max(0.15, p.eyes);
  bone.worm.scale.setScalar(Math.max(0.001, p.worm));
  bone.worm.rotation.z = Math.sin(p.worm * 9) * 0.5;
  poseLegs(bone, LEGS, p.feet, (hip) => turned(hip, PIVOT, rot, move), PAW[1]);
}

const SKULL = { c: [0, 0.37, 0.16], r: [0.072, 0.07, 0.072] };

function trunk(detail) {
  const pear = (v, u) => {
    // Full and round behind, narrowing to the neck.
    const front = Math.max(0, u.z);
    v.x *= 1 - front * 0.3;
    v.y *= 1 - front * 0.18;
    v.y += front * 0.028;
    if (u.z < -0.6) v.y -= (-u.z - 0.6) * 0.06;
  };
  // Loose feathers that hang like hair.
  const tufts = [[0.11, 0.2, -0.13, 0.5], [-0.11, 0.2, -0.13, -0.5], [0.07, 0.19, -0.18, 0.3], [-0.07, 0.19, -0.18, -0.3],
    [0, 0.21, -0.2, 0], [0.135, 0.22, -0.03, 0.6], [-0.135, 0.22, -0.03, -0.6]];
  return [
    { name: 'root', pivot: [0, 0, 0] },
    {
      name: 'body', in: 'root', pivot: PIVOT,
      shapes: [blob({ c: [0, 0.265, -0.035], r: [0.15, 0.152, 0.185], seg: detail.big, shape: pear }, soft(FEATHER))],
      details: tufts.map(([x, y, z, turn]) => blob({ c: [x, y, z], r: [0.018, 0.058, 0.02], seg: detail.tiny, rot: [0.5, 0, turn * 0.5] }, soft(STREAK))),
    },
    {
      name: 'head', in: 'body', pivot: NECK,
      shapes: [
        blob({ c: [0, 0.335, 0.115], r: [0.066, 0.072, 0.066], seg: detail.mid }, soft(FEATHER)),
        blob({ c: SKULL.c, r: SKULL.r, seg: detail.big }, soft(FEATHER)),
        limb([[0, 0.362, 0.215], [0, 0.335, 0.32], [0, 0.275, 0.415], [0, 0.245, 0.45]], 0.019, BILL, detail, 0.45),
      ],
      details: [blob({ c: [0, 0.243, 0.453], r: [0.011, 0.01, 0.012], seg: detail.tiny }, soft(SKIN))],
    },
  ];
}

function face(detail) {
  return [
    {
      name: 'eyes', in: 'head', pivot: [0, 0.385, 0.22],
      details: [-1, 1].flatMap((s) => eye({
        at: [s * 0.04, 0.385, surfaceZ(SKULL, s * 0.04, 0.385, 0.002)], r: 0.014, look: [s * 0.55, 0.15, 1], white: null, dark: '#1c1512',
      }, detail)),
    },
    {
      name: 'worm', in: 'head', pivot: [0, 0.245, 0.452],
      details: [tube({
        path: [[0, 0.25, 0.452], [0.012, 0.215, 0.458], [-0.012, 0.19, 0.45], [0.006, 0.165, 0.455]],
        steps: detail.level ? 8 : 4, sides: 4, radius: () => 0.01, color: (t, theta, out) => out.set('#e8908a'),
      })],
    },
  ];
}

function limbs(detail) {
  return LEGS.flatMap((leg) => {
    const [px, pz] = leg.paw;
    const toe = (turn) => limb([[px, 0.017, pz], [px + Math.sin(turn) * 0.035, 0.015, pz + Math.cos(turn) * 0.045], [px + Math.sin(turn) * 0.062, 0.013, pz + Math.cos(turn) * 0.08]], 0.011, SKIN, detail, 0.7);
    return [
      { name: leg.name, in: 'root', pivot: leg.hip, shapes: [limb([leg.hip, [leg.hip[0], 0.09, -0.02], [leg.hip[0], PAW[1] * 1.3, pz - 0.02]], 0.033, SKIN, detail, 0.55)] },
      {
        name: `${leg.name}Paw`, in: 'root', pivot: [px, 0, pz],
        shapes: [blob({ c: [px, PAW[1], pz], r: PAW, seg: detail.small }, soft(SKIN)), toe(-0.6), toe(0), toe(0.6)],
      },
    ];
  });
}

function log(detail) {
  const { shapes, details } = bank(HOME, detail, { face: '#8a6c50', top: '#6f9a5c', within: '#3f2f24', rim: '#ab8a67' });
  const wood = soft('#9b7552');
  const along = (x, y, z, r, len, lean) => [
    cyl({ c: [x, y, z], r, len, axis: 'x', sides: detail.sides, rot: [0, 0, lean] }, wood),
    ...[-1, 1].map((s) => cyl({ c: [x + s * len * 0.5 * Math.cos(lean), y + s * len * 0.5 * Math.sin(lean), z], r: r * 0.72, len: 0.012, axis: 'x', sides: detail.sides, rot: [0, 0, lean] }, soft('#d9bd92'))),
  ];
  // Ferns: a few leaves that fan out.
  const fern = (x, y, z, size) => [-2, -1, 0, 1, 2].map((i) => blob({
    c: [x + i * size * 0.42, y + size * (0.75 - Math.abs(i) * 0.17), z], r: [size * 0.16, size * 0.75, size * 0.07],
    seg: detail.tiny, rot: [0, 0, -i * 0.5],
  }, soft('#4f8a52')));
  const leaves = [[-0.1, 0.02, 0.5], [0.09, -0.06, 2.2], [0.02, 0.09, 4], [-0.08, -0.08, 5.2], [0.12, 0.05, 1.3]]
    .map(([x, z, turn]) => blob({ c: [LITTER.x + x, 0.017, LITTER.z + z], r: [0.04, 0.006, 0.022], seg: detail.tiny, rot: [0, turn, 0] }, soft('#c99a52')));
  return [{
    name: 'home', pivot: [0, 0, 0],
    shapes: [...shapes, ...along(-0.42, 0.63, -0.17, 0.075, 0.82, 0.07), ...fern(-0.93, 0.0, 0.0, 0.2), ...fern(0.0, 0.34, -0.24, 0.19)],
    details: [...details, ...pool(LITTER, detail, '#7a5a3e').slice(0, 1), ...leaves],
  }];
}

/** @type {import('./rig.js').Kind} */
export const kiwi = {
  long: 7.8,
  sounds: [[1.2, 'step'], [1.8, 'step'], [2.7, 'dig'], [3.9, 'hop'], [5.3, 'call'], [6.4, 'step']],
  arrive: {
    long: 8,
    from: [1.5, 0, 0.4],
    sounds: [[0.3, 'step'], [0.9, 'step'], [1.6, 'step'], [2.3, 'step'], [5.2, 'step'], [6.9, 'call']],
  },
  build: (detail) => [() => trunk(detail), () => face(detail), () => limbs(detail), () => log(detail)],
  moves: () => (bone, { what, t, calm }) => {
    const p = standing();
    if (what === 'act' && t < kiwi.long) act(p, t);
    else if (what === 'arrive' && t < kiwi.arrive.long) arrive(p, t);
    else live(p, what === 'live' ? t : 0, calm);
    apply(bone, p);
  },
  earth: [HOME],
  water: [LITTER],
  clear: [{ parts: ['backLPaw', 'backRPaw'], of: 'head', c: SKULL.c, r: SKULL.r }],
  feet: ['backLPaw', 'backRPaw'],
};
