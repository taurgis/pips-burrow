/**
 * @file The fennec fox: the smallest fox, sand coloured, with ears as long as
 * its head again and a bushy tail with a black tip. It sits at its hole and
 * turns its ears, hears what moves under the sand, pounces on it and digs,
 * throwing the sand back between its spread hind legs. Sources:
 * docs/progress/K3.md.
 */

import { blob, soft, surfaceZ } from '../engine/geo.js';
import { bank, dome } from './burrow.js';
import { walker } from './gait.js';
import { crumbs, fourLegs, legParts, pawsOf, poseLegs, spray, turned } from './paws.js';
import { eye, limb } from './shapes.js';
import { arch, blink, during, ease, mix } from './tween.js';

const SAND = '#e7bd82';
const CREAM = '#fbebcd';
const PINK = '#eaa89a';
const BLACK = '#3a2f2b';
const PAW = [0.03, 0.019, 0.04];

const LEGS = fourLegs({
  front: { hip: [0.05, 0.19, 0.09], paw: [0.06, 0.11] },
  back: { hip: [0.06, 0.19, -0.1], paw: [0.072, -0.11] },
});

/** @type {import('./burrow.js').Earth} */
const HOME = {
  outline: dome(-0.4, 0.54, 0.64), hole: { x: -0.4, y: 0, wide: 0.24, high: 0.48 },
  front: -0.08, deep: 0.74, tunnel: 0.48, taper: 0.6,
};

const SPOT = [0.3, 0.3];
const FACE = 0.45;
const ROUND = Math.PI * 2;
/** Where it lands when it pounces. */
const PREY = [SPOT[0] + Math.sin(FACE) * 0.24, SPOT[1] + Math.cos(FACE) * 0.24];
const DOOR = [-0.4, 0.26];

const walks = (list) => walker({
  stride: 0.17, duty: 0.55, lift: 0.045, perRadian: 0.1,
  // A light trot: two feet at a time, corner to corner.
  feet: {
    frontL: { at: [0.06, 0.11], phase: 0 }, backR: { at: [-0.072, -0.11], phase: 0 },
    frontR: { at: [-0.06, 0.11], phase: 0.5 }, backL: { at: [0.072, -0.11], phase: 0.5 },
  },
}, list);

const place = ([x, z], turn) => ({ x, z, turn });

/** Its day, again every DAY seconds: it gets up, trots a small round and sits down. */
const DAY = 16;
const stroll = walks([
  { from: 6.6, to: 8.4, way: [place(SPOT, FACE), place([0.66, 0.36], 1.9), place([0.6, 0.55], -0.4)] },
  { from: 9.6, to: 11.4, way: [place([0.6, 0.55], -0.4), place(SPOT, -1.4), place(SPOT, FACE)] },
]);
/** After the pounce: round in a loop and back to its place. */
const back = walks([
  { from: 4.4, to: 6.4, way: [place(PREY, FACE), place([0.72, 0.4], 2.4), place([0.55, 0.16], 4), place(SPOT, FACE + ROUND)] },
]);
/** Coming home: it trots up, digs at its door, looks in and takes its place. */
const home = walks([
  { from: 0, to: 2.4, way: [place([1.5, 0.45], -Math.PI / 2), place([0.2, 0.55], -Math.PI / 2), place([DOOR[0], 0.34], -Math.PI + 0.2)] },
  { from: 4, to: 4.7, way: [place([DOOR[0], 0.34], -Math.PI + 0.2), place(DOOR, -Math.PI)] },
  { from: 5.2, to: 6.9, way: [place(DOOR, -Math.PI), place([-0.1, 0.52], -1.7), place(SPOT, FACE)] },
]);

/** Everything about how it holds itself, as it sits. */
function standing() {
  return {
    x: SPOT[0], y: 0, z: SPOT[1], turn: FACE, sit: 1, pitch: 0, sink: 0, breath: 0,
    nod: 0, look: 0, tilt: 0, earBack: 0, earL: 0, earR: 0, wag: 0, eyes: 1, going: 0,
    feet: {}, dust: 0, t: 0, from: [0, 0, 0], to: [0, 0, 0],
  };
}

function walk(p, at) {
  Object.assign(p, { x: at.x, z: at.z, turn: at.turn, going: at.going });
  Object.assign(p.feet, at.feet);
  // A trot bounces, twice for each stride.
  p.sink -= Math.abs(Math.sin((at.gone / 0.17) * Math.PI * 2)) * 0.012 * at.going;
  p.wag += Math.sin((at.gone / 0.17) * Math.PI * 2) * 0.12 * at.going;
}

/** Front paws in turn, and the sand flies back between its hind legs, which stand wide. */
function dig(p, t, from, to) {
  const much = during(from, to, t, 0.3);
  if (much <= 0) return;
  for (const [name, half] of [['frontL', 0], ['frontR', 0.5]]) {
    const k = (t * 4 + half) % 1;
    p.feet[name] = [0, Math.sqrt(much) * (0.014 + Math.max(0, Math.sin(k * ROUND)) * 0.045), much * much * Math.cos(k * ROUND) * 0.045];
  }
  p.pitch += 0.3 * much;
  p.sink += 0.045 * much;
  p.nod += 0.12 * much;
  p.wag += Math.sin(t * 9) * 0.15 * much;
  p.dust = much;
  p.t = t;
  const [s, c] = [Math.sin(p.turn), Math.cos(p.turn)];
  p.from = [p.x + s * 0.16, 0.04, p.z + c * 0.16];
  p.to = [p.x - s * 0.38, 0.01, p.z - c * 0.38];
}

/** Its day: it sits and listens all round, each ear on its own. */
function live(p, t, calm) {
  p.breath = Math.sin(t * 2.6);
  if (calm) return;
  const day = t % DAY;
  if (day > 6.6 && day < 11.4) walk(p, stroll(day));
  p.sit = 1 - during(6, 12, day, 0.6);
  p.eyes = blink(t, 2.1);
  const sat = p.sit;
  p.earL = Math.sin(t * 1.3) * 0.5 * during(0.6, 5.8, day, 0.4) + Math.sin(t * 0.9) * 0.15;
  p.earR = Math.sin(t * 0.8) * -0.45 * during(2.2, 6, day, 0.4) - Math.sin(t * 1.1) * 0.15;
  p.look = Math.sin(t * 0.7) * 0.35 * sat;
  // It tilts its head at something it hears.
  p.tilt = (during(2.6, 4.2, day, 0.35) - during(13, 14.6, day, 0.35)) * 0.34;
  p.wag += Math.sin(t * 1.9) * 0.08 * sat;
}

/** At a tap it hears something under the sand, pounces and digs for it. */
function act(p, t) {
  p.eyes = t > 0.5 && t < 1.7 ? 1 : blink(t, 2.1);
  p.sit = 1 - during(0, 6.9, t, 0.5);
  const listen = during(0.3, 1.9, t, 0.4);
  p.nod += 0.5 * listen;
  p.pitch += 0.12 * listen;
  p.sink += 0.02 * listen;
  p.tilt = listen * 0.34 * Math.sin(ease(0.5, 1.6, t) * Math.PI * 2);
  p.earL = -0.25 * listen;
  p.earR = 0.25 * listen;
  if (t >= 1.8 && t < 4.4) {
    const k = ease(1.8, 2.35, t);
    p.x = mix(SPOT[0], PREY[0], k);
    p.z = mix(SPOT[1], PREY[1], k);
    const jump = arch(1.8, 2.35, t);
    p.y = 0.2 * jump;
    // Nose up as it takes off and down as it comes to land.
    p.pitch += -0.5 * arch(1.75, 2.1, t) + 0.45 * arch(2.05, 2.45, t);
    for (const name of ['frontL', 'frontR']) p.feet[name] = [0, 0.05 * jump, 0.06 * jump];
  }
  dig(p, t, 2.45, 3.9);
  p.nod -= 0.35 * during(3.8, 4.6, t, 0.25);
  if (t >= 4.4) walk(p, back(t));
}

function arrive(p, t) {
  walk(p, home(t));
  p.sit = ease(6.9, 7.6, t);
  p.eyes = blink(t, 2.1);
  dig(p, t, 2.4, 3.9);
  // Ears back to put its head in.
  p.earBack = during(3.9, 5.4, t, 0.4);
  p.nod += 0.3 * p.earBack;
}

/** The pivot it sits down about: between its hips. */
const PIVOT = [0, 0.2, -0.06];

function apply(bone, p) {
  bone.root.position.set(p.x, p.y, p.z);
  bone.root.rotation.y = p.turn;
  const move = [0, -p.sink - p.sit * 0.07 + p.breath * 0.003, 0];
  const rot = [p.pitch - p.sit * 0.6, 0, 0];
  bone.body.position.set(PIVOT[0], PIVOT[1] + move[1], PIVOT[2]);
  bone.body.rotation.set(...rot);
  bone.body.scale.set(1 + p.breath * 0.015, 1 + p.breath * 0.015, 1);
  bone.head.rotation.set(p.nod + p.sit * 0.55 - p.pitch * 0.5, p.look, p.tilt);
  bone.eyes.scale.y = Math.max(0.12, p.eyes);
  for (const [side, s] of [['L', 1], ['R', -1]]) {
    const own = side === 'L' ? p.earL : p.earR;
    bone[`ear${side}`].rotation.set(-1.05 * p.earBack, own, s * 0.2 * p.earBack);
  }
  // Sitting, the tail lies round beside it.
  bone.tail.rotation.set(p.sit * 0.6, -p.sit * 1.25 + p.wag, 0);
  poseLegs(bone, LEGS, p.feet, (hip) => turned(hip, PIVOT, rot, move), PAW[1]);
  spray(bone, 'sand', 7, { from: p.from, to: p.to, high: 0.22, much: p.dust, t: p.t, rate: 2.8, out: 0.2 });
}

const SKULL = { c: [0, 0.335, 0.15], r: [0.095, 0.082, 0.085] };

function trunk(detail) {
  return [
    { name: 'root', pivot: [0, 0, 0] },
    {
      name: 'body', in: 'root', pivot: PIVOT,
      shapes: [blob({ c: [0, 0.22, -0.005], r: [0.085, 0.092, 0.15], seg: detail.big }, soft(SAND)),
        // The haunches it sits on.
        ...[-1, 1].map((s) => blob({ c: [s * 0.055, 0.195, -0.09], r: [0.045, 0.065, 0.07], seg: detail.small }, soft(SAND)))],
      details: [blob({ c: [0, 0.195, 0.085], r: [0.06, 0.066, 0.078], seg: detail.small }, soft(CREAM))],
    },
    {
      name: 'head', in: 'body', pivot: [0, 0.27, 0.11],
      shapes: [blob({ c: SKULL.c, r: SKULL.r, seg: detail.big }, soft(SAND)),
        blob({ c: [0, 0.305, 0.235], r: [0.042, 0.035, 0.065], seg: detail.mid, rot: [0.15, 0, 0] }, soft(CREAM))],
      details: [blob({ c: [0, 0.308, 0.298], r: [0.018, 0.015, 0.014], seg: detail.tiny }, soft(BLACK)),
        ...[-1, 1].map((s) => blob({ c: [s * 0.055, 0.31, 0.19], r: [0.035, 0.03, 0.035], seg: detail.small }, soft(CREAM)))],
    },
  ];
}

function face(detail) {
  const ears = [['L', 1], ['R', -1]].map(([side, s]) => {
    const lean = { rot: [0, 0, -s * 0.42] };
    return {
      name: `ear${side}`, in: 'head', pivot: [s * 0.055, 0.39, 0.13],
      shapes: [blob({ c: [s * 0.105, 0.495, 0.12], r: [0.058, 0.13, 0.022], seg: detail.mid, ...lean, shape: (v, u) => { v.x *= 1 - Math.max(0, u.y) * 0.55; } }, soft(SAND))],
      details: [blob({ c: [s * 0.103, 0.49, 0.138], r: [0.036, 0.098, 0.01], seg: detail.small, ...lean, shape: (v, u) => { v.x *= 1 - Math.max(0, u.y) * 0.55; } }, soft(PINK))],
    };
  });
  return [
    {
      name: 'eyes', in: 'head', pivot: [0, 0.35, 0.23],
      details: [-1, 1].flatMap((s) => eye({
        at: [s * 0.043, 0.35, surfaceZ(SKULL, s * 0.043, 0.35, 0.002)], r: 0.022, look: [s * 0.35, 0.1, 1], white: null, dark: '#241a17',
      }, detail)),
    },
    ...ears,
  ];
}

function limbs(detail) {
  const fluff = [[0, 0.22, -0.13], [0, 0.205, -0.22], [0, 0.185, -0.3]];
  return [
    {
      name: 'tail', in: 'body', pivot: [0, 0.22, -0.13],
      shapes: [
        limb(fluff, 0.032, SAND, detail, 1),
        blob({ c: [0, 0.2, -0.25], r: [0.052, 0.052, 0.11], seg: detail.mid, rot: [0.2, 0, 0] }, soft(SAND)),
        blob({ c: [0, 0.182, -0.355], r: [0.032, 0.032, 0.05], seg: detail.small, rot: [0.2, 0, 0] }, soft(BLACK)),
      ],
    },
    ...legParts(LEGS, { thick: 0.027, colour: SAND, paw: PAW, pawColour: CREAM, end: 0.65 }, detail),
    ...crumbs('sand', 7, 0.018, '#e8c88f', detail),
  ];
}

function dune(detail) {
  const { shapes, details } = bank(HOME, detail, { face: '#e3bf83', top: '#efd59f', within: '#7a5637', rim: '#f4dfb0' });
  const dry = (x, y, z) => [-1, 0, 1].map((i) => limb([[x, y, z], [x + i * 0.03, y + 0.07, z], [x + i * 0.085, y + 0.11 - Math.abs(i) * 0.02, z]], 0.011, '#9a8a4e', detail, 0.3));
  return [{
    name: 'home', pivot: [0, 0, 0],
    shapes: [...shapes, ...dry(-0.82, 0.38, -0.16), ...dry(-0.1, 0.56, -0.22), ...dry(0.82, 0, -0.2)],
    details,
  }];
}

/** @type {import('./rig.js').Kind} */
export const fennec = {
  long: 6.9,
  sounds: [[1.8, 'hop'], [2.5, 'dig'], [3.2, 'dig'], [4.6, 'step'], [5.4, 'step']],
  arrive: {
    long: 7.7,
    from: [1.5, 0, 0.45],
    sounds: [[0.2, 'step'], [0.9, 'step'], [1.6, 'step'], [2.6, 'dig'], [3.3, 'dig'], [5.4, 'step'], [6.2, 'step']],
  },
  build: (detail) => [() => trunk(detail), () => face(detail), () => limbs(detail), () => dune(detail)],
  moves: () => (bone, { what, t, calm }) => {
    const p = standing();
    if (what === 'act' && t < fennec.long) act(p, t);
    else if (what === 'arrive' && t < fennec.arrive.long) arrive(p, t);
    else live(p, what === 'live' ? t : 0, calm);
    apply(bone, p);
  },
  earth: [HOME],
  clear: [
    { parts: ['earL', 'earR'], of: 'head', c: SKULL.c, r: SKULL.r, tip: 0.55 },
    { parts: pawsOf(LEGS), of: 'head', c: SKULL.c, r: SKULL.r },
  ],
  feet: pawsOf(LEGS),
};
