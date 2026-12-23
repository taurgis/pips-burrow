/**
 * @file The aardvark: a long arched back with higher hips than shoulders, a
 * heavy tail, ears like a hare's and a long nose that ends flat. It goes slowly
 * and crookedly with its nose to the ground, scrapes a termite mound open with
 * its front claws and licks them up with its long tongue. Sources:
 * docs/progress/K3.md.
 */

import { blob, soft, surfaceZ } from '../engine/geo.js';
import { bank, dome, tuft } from './burrow.js';
import { walker } from './gait.js';
import { crumbs, fourLegs, legParts, pawsOf, poseLegs, spray, turned } from './paws.js';
import { eye, limb } from './shapes.js';
import { blink, during } from './tween.js';

const HIDE = '#c49c8f';
const SHADE = '#9c786e';
const PINK = '#e8aa9d';
const DARK = '#4a3833';
const PAW = [0.045, 0.026, 0.058];

const LEGS = fourLegs({
  front: { hip: [0.085, 0.24, 0.14], paw: [0.11, 0.165] },
  back: { hip: [0.095, 0.28, -0.15], paw: [0.11, -0.165] },
});

/** @type {import('./burrow.js').Earth} */
const HOME = {
  outline: dome(-0.5, 0.49, 0.74), hole: { x: -0.5, y: 0, wide: 0.25, high: 0.55 },
  front: -0.12, deep: 0.74, tunnel: 0.5, taper: 0.66,
};

const SPOT = [0.36, 0.34];
const FACE = -1.05;
const ROUND = Math.PI * 2;
const DOOR = [-0.5, 0.38];
/** The termite mound, and where it stands to open it, facing it. */
const MOUND = [1.05, 0.22];
const AIM = 1.6;
const AT = [MOUND[0] - Math.sin(AIM) * 0.66, MOUND[1] - Math.cos(AIM) * 0.66];

const walks = (list) => walker({
  stride: 0.24, duty: 0.62, lift: 0.05, perRadian: 0.24,
  feet: {
    backL: { at: [0.11, -0.165], phase: 0 }, frontL: { at: [0.11, 0.165], phase: 0.14 },
    backR: { at: [-0.11, -0.165], phase: 0.48 }, frontR: { at: [-0.11, 0.165], phase: 0.6 },
  },
}, list);

const place = ([x, z], turn) => ({ x, z, turn });

/** Its day, again every DAY seconds: crookedly, one way and the other, and back. */
const DAY = 18;
const stroll = walks([
  { from: 3, to: 6, way: [place(SPOT, FACE), place([0.24, 0.52], -0.3), place([0.46, 0.62], 0.9)] },
  { from: 10, to: 13, way: [place([0.46, 0.62], 0.9), place([0.44, 0.46], -1.9), place(SPOT, FACE)] },
]);
/** At a tap: over to the mound and home again. */
const toMound = walks([
  { from: 0.2, to: 2, way: [place(SPOT, FACE), place([0.3, 0.52], 0.5), place(AT, AIM)] },
  { from: 5.5, to: 7.9, way: [place(AT, AIM), place([0.55, 0.55], 0.3), place(SPOT, FACE)] },
]);
/** Coming home: zigzag up, dig at the door, look in and take its place. */
const home = walks([
  { from: 0, to: 2.8, way: [place([1.5, 0.4], -1.7), place([0.95, 0.62], -1.1), place([0.4, 0.45], -2), place([DOOR[0] + 0.02, 0.52], -Math.PI + 0.25)] },
  { from: 4.4, to: 5, way: [place([DOOR[0] + 0.02, 0.52], -Math.PI + 0.25), place(DOOR, -Math.PI)] },
  { from: 5.6, to: 7.7, way: [place(DOOR, -Math.PI), place([-0.1, 0.62], -1.9), place(SPOT, FACE)] },
]);

/** Everything about how it holds itself, as it stands. */
function standing() {
  return {
    x: SPOT[0], z: SPOT[1], turn: FACE, pitch: 0, roll: 0, sink: 0, squat: 0, breath: 0,
    nod: 0.1, look: 0, earL: 0, earR: 0, earBack: 0, tongue: 0, eyes: 1, sway: 0,
    feet: {}, dust: 0, t: 0, from: [0, 0, 0], to: [0, 0, 0],
  };
}

function walk(p, at) {
  Object.assign(p, { x: at.x, z: at.z, turn: at.turn });
  Object.assign(p.feet, at.feet);
  const swing = (at.gone / 0.24) * ROUND;
  p.roll = Math.sin(swing) * 0.035 * at.going;
  p.sink += Math.abs(Math.cos(swing)) * 0.007 * at.going;
  // Nose to the ground as it goes, swinging from side to side.
  p.nod += (0.42 + Math.sin(swing * 2) * 0.05) * at.going;
  p.pitch += 0.08 * at.going;
  p.look += Math.sin(swing) * 0.2 * at.going;
  p.sway += Math.sin(swing) * 0.1 * at.going;
}

/** Fast, with one front claw and the other: the earth flies out between its legs. */
function dig(p, t, from, to) {
  const much = during(from, to, t, 0.3);
  if (much <= 0) return;
  for (const [name, half] of [['frontL', 0], ['frontR', 0.5]]) {
    const k = (t * 3.6 + half) % 1;
    p.feet[name] = [0, Math.sqrt(much) * (0.016 + Math.max(0, Math.sin(k * ROUND)) * 0.085), much * much * (0.02 + Math.cos(k * ROUND) * 0.07)];
  }
  p.nod += 0.2 * much;
  p.dust = much;
  p.t = t;
  const [s, c] = [Math.sin(p.turn), Math.cos(p.turn)];
  p.from = [p.x + s * 0.24, 0.05, p.z + c * 0.24];
  p.to = [p.x - s * 0.48, 0.02, p.z - c * 0.48];
}

/** Its day: it sniffs along the ground and pricks its ears. */
function live(p, t, calm) {
  p.breath = Math.sin(t * 1.9);
  if (calm) return;
  const day = t % DAY;
  if (day > 3 && day < 13) walk(p, stroll(day));
  p.eyes = blink(t, 5.3);
  const nose = during(0.8, 2.8, day, 0.5) + during(6.3, 8, day, 0.5) + during(14, 15.8, day, 0.5);
  p.nod += nose * (0.45 + Math.sin(t * 13) * 0.035);
  p.pitch += nose * 0.1;
  // Then up, ears pricked, and it turns its head to listen.
  const listen = during(8.2, 9.8, day, 0.4) + during(16, 17.6, day, 0.4);
  p.nod -= 0.3 * listen;
  p.look += Math.sin(t * 2.4) * 0.45 * listen;
  p.earL = Math.sin(t * 3.1) * 0.35 * listen + Math.sin(t * 0.7) * 0.1;
  p.earR = -Math.sin(t * 2.3) * 0.35 * listen;
  p.sway += Math.sin(t * 0.9) * 0.08;
}

function act(p, t) {
  if (t < 2.1 || t >= 5.5) walk(p, toMound(t));
  else Object.assign(p, { x: AT[0], z: AT[1], turn: AIM });
  p.eyes = blink(t, 5.3);
  // It squats before the mound.
  const squat = during(1.9, 5.5, t, 0.4);
  p.squat = squat;
  p.nod += 0.12 * squat;
  dig(p, t, 2.1, 3.7);
  // Its long tongue goes into the mound, again and again.
  const lick = during(3.7, 5.3, t, 0.25);
  p.tongue = lick * Math.max(0, Math.sin((t - 3.7) * 9.5)) ** 0.6;
  p.nod += 0.12 * lick;
  p.earL += Math.sin(t * 4) * 0.2 * squat;
  p.earR -= Math.sin(t * 5) * 0.2 * squat;
}

function arrive(p, t) {
  walk(p, home(t));
  p.eyes = blink(t, 5.3);
  // It stops to sniff and listen before it digs.
  p.look += Math.sin(t * 9) * 0.3 * during(2.6, 3.2, t, 0.2);
  p.nod -= 0.3 * during(2.7, 3.2, t, 0.2);
  dig(p, t, 3, 4.5);
  p.earBack = during(4.3, 6, t, 0.4);
  const settle = during(7.4, aardvark.arrive.long, t, 0.3);
  p.sink += 0.02 * settle;
  p.earL += settle * Math.sin(t * 20) * 0.3;
}

const PIVOT = [0, 0.27, -0.14];

function apply(bone, p) {
  bone.root.position.set(p.x, 0, p.z);
  bone.root.rotation.y = p.turn;
  const move = [0, -p.sink - p.squat * 0.045 + p.breath * 0.004, 0];
  const rot = [p.pitch - p.squat * 0.22, 0, p.roll];
  bone.body.position.set(PIVOT[0], PIVOT[1] + move[1], PIVOT[2]);
  bone.body.rotation.set(...rot);
  bone.body.scale.set(1 + p.breath * 0.012, 1 + p.breath * 0.012, 1);
  bone.head.rotation.set(p.nod - p.pitch * 0.4 + p.squat * 0.22, p.look, 0);
  bone.eyes.scale.y = Math.max(0.15, p.eyes);
  for (const [side, s] of [['L', 1], ['R', -1]]) {
    const own = side === 'L' ? p.earL : p.earR;
    bone[`ear${side}`].rotation.set(-1.15 * p.earBack, own, s * 0.2 * p.earBack);
  }
  bone.tongue.scale.setScalar(Math.max(0.001, p.tongue));
  bone.tail.rotation.set(p.squat * 0.3 - p.pitch * 0.5, p.sway, 0);
  poseLegs(bone, LEGS, p.feet, (hip) => turned(hip, PIVOT, rot, move), PAW[1]);
  spray(bone, 'soil', 8, { from: p.from, to: p.to, high: 0.34, much: p.dust, t: p.t, rate: 2.6, out: 0.27 });
}

const SKULL = { c: [0, 0.335, 0.3], r: [0.076, 0.072, 0.095] };

function trunk(detail) {
  const arched = (v, u) => {
    const along = 1 - u.z * u.z;
    if (u.y > 0) v.y += 0.045 * along;
    // Heavier behind than before.
    v.x *= 1 - u.z * 0.1;
    v.y *= 1 - u.z * 0.08;
  };
  return [
    { name: 'root', pivot: [0, 0, 0] },
    {
      name: 'body', in: 'root', pivot: PIVOT,
      shapes: [blob({ c: [0, 0.305, -0.015], r: [0.13, 0.13, 0.25], seg: detail.big, shape: arched }, soft(HIDE)),
        ...[-1, 1].map((s) => blob({ c: [s * 0.075, 0.27, -0.14], r: [0.055, 0.09, 0.085], seg: detail.small }, soft(HIDE)))],
    },
    {
      name: 'head', in: 'body', pivot: [0, 0.32, 0.2],
      shapes: [blob({ c: SKULL.c, r: SKULL.r, seg: detail.big }, soft(HIDE)),
        limb([[0, 0.325, 0.36], [0, 0.295, 0.45], [0, 0.272, 0.515]], 0.047, HIDE, detail, 0.72)],
      details: [blob({ c: [0, 0.27, 0.522], r: [0.037, 0.035, 0.018], seg: detail.small }, soft(PINK)),
        ...[-1, 1].map((s) => blob({ c: [s * 0.014, 0.272, 0.538], r: [0.008, 0.012, 0.005], seg: detail.tiny }, soft(DARK)))],
    },
  ];
}

function face(detail) {
  const ears = [['L', 1], ['R', -1]].map(([side, s]) => {
    const lean = { rot: [-0.15, 0, -s * 0.28] };
    const point = (v, u) => { v.x *= 1 - Math.max(0, u.y) * 0.5; };
    return {
      name: `ear${side}`, in: 'head', pivot: [s * 0.045, 0.39, 0.27],
      shapes: [blob({ c: [s * 0.074, 0.49, 0.252], r: [0.037, 0.115, 0.018], seg: detail.mid, ...lean, shape: point }, soft(HIDE))],
      details: [blob({ c: [s * 0.073, 0.488, 0.267], r: [0.022, 0.088, 0.008], seg: detail.small, ...lean, shape: point }, soft(PINK))],
    };
  });
  return [
    {
      name: 'eyes', in: 'head', pivot: [0, 0.355, 0.37],
      details: [-1, 1].flatMap((s) => eye({
        at: [s * 0.043, 0.358, surfaceZ(SKULL, s * 0.043, 0.358, 0.003)], r: 0.015, look: [s * 0.6, 0.15, 1], white: null, dark: '#231815',
      }, detail)),
    },
    {
      name: 'tongue', in: 'head', pivot: [0, 0.25, 0.52],
      details: [limb([[0, 0.25, 0.52], [0, 0.22, 0.62], [0, 0.17, 0.72]], 0.01, '#e8707c', detail, 0.6)],
    },
    ...ears,
  ];
}

function limbs(detail) {
  return [
    {
      name: 'tail', in: 'body', pivot: [0, 0.31, -0.23],
      shapes: [limb([[0, 0.31, -0.23], [0, 0.23, -0.37], [0, 0.13, -0.46], [0, 0.08, -0.54]], 0.062, HIDE, detail, 0.25)],
    },
    ...legParts(LEGS, { thick: 0.052, colour: SHADE, paw: PAW, pawColour: SHADE, end: 0.6 }, detail),
    ...crumbs('soil', 8, 0.02, '#a5714a', detail),
  ];
}

function mounds(detail) {
  const { shapes, details } = bank(HOME, detail, { face: '#c08a5c', top: '#c9a866' });
  const clay = soft('#b9714a');
  const [x, z] = MOUND;
  // A termite mound: lumpy turrets of red clay.
  const heap = [[0, 0.07, 0, 0.14, 0.11], [0.01, 0.17, 0, 0.09, 0.11], [0, 0.29, -0.01, 0.05, 0.1], [0.09, 0.14, 0.02, 0.04, 0.09], [-0.07, 0.13, -0.05, 0.045, 0.085]]
    .map(([dx, y, dz, r, h]) => blob({ c: [x + dx, y, z + dz], r: [r, h, r * 0.9], seg: detail.small }, clay));
  const holes = [[-0.11, 0.09, 0.08], [-0.07, 0.17, 0.065], [-0.13, 0.04, 0.02]]
    .map(([dx, y, dz]) => blob({ c: [x + dx, y, z + dz], r: [0.014, 0.012, 0.014], seg: detail.tiny }, soft('#5d3320')));
  return [{
    name: 'home', pivot: [0, 0, 0],
    shapes: [...shapes, ...tuft([-0.82, 0.48, -0.2], 0.085, detail, '#a89248'), ...tuft([-0.08, 0.6, -0.26], 0.09, detail, '#a89248'), ...heap],
    details: [...details, ...holes],
  }];
}

/** @type {import('./rig.js').Kind} */
export const aardvark = {
  long: 8,
  sounds: [[0.5, 'step'], [1.4, 'step'], [2.3, 'dig'], [3, 'dig'], [4.2, 'chirp'], [6.2, 'step'], [7.1, 'step']],
  arrive: {
    long: 8,
    from: [1.5, 0, 0.4],
    sounds: [[0.3, 'step'], [1.2, 'step'], [2.1, 'step'], [3.2, 'dig'], [3.9, 'dig'], [6, 'step'], [7, 'step']],
  },
  build: (detail) => [() => trunk(detail), () => face(detail), () => limbs(detail), () => mounds(detail)],
  moves: () => (bone, { what, t, calm }) => {
    const p = standing();
    if (what === 'act' && t < aardvark.long) act(p, t);
    else if (what === 'arrive' && t < aardvark.arrive.long) arrive(p, t);
    else live(p, what === 'live' ? t : 0, calm);
    apply(bone, p);
  },
  earth: [HOME],
  clear: [
    { parts: ['earL', 'earR'], of: 'head', c: SKULL.c, r: SKULL.r, tip: 0.55 },
    { parts: pawsOf(LEGS), of: 'head', c: SKULL.c, r: SKULL.r },
    { parts: ['tongue', 'earL', 'earR'], c: [MOUND[0], 0.08, MOUND[1]], r: [0.08, 0.09, 0.08], slack: 0.03 },
  ],
  feet: pawsOf(LEGS),
};
