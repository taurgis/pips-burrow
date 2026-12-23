/**
 * @file A vixen with her two cubs. She is red with a white bib, black stockings
 * and a white tip to her tail; they are small, woolly and dark, with blunt
 * noses. She sits by the earth while they play and pounce. At a tap she shows
 * them the mouse leap: she listens, goes up on her hind legs, jumps high and
 * comes down front paws first. Sources: docs/progress/K3.md.
 */

import { blob, DETAIL, soft, surfaceZ } from '../engine/geo.js';
import { bank, dome, flower, tuft } from './burrow.js';
import { walker } from './gait.js';
import { fourLegs, legParts, pawsOf, poseLegs, turned, unhurried } from './paws.js';
import { eye, limb } from './shapes.js';
import { arch, blink, clamp, during, ease, mix, track } from './tween.js';

const RED = '#e0762f';
const WHITE = '#fbf1e2';
const BLACK = '#3b2c27';
const WOOL = '#8b6f60';
const PAW = [0.033, 0.021, 0.044];
/** She is drawn this much larger than built. */
const BIG = 1.08;

const LEGS = fourLegs({
  front: { hip: [0.055, 0.25, 0.12], paw: [0.065, 0.14] },
  back: { hip: [0.065, 0.25, -0.13], paw: [0.078, -0.14] },
});

/** @type {import('./burrow.js').Earth} */
const HOME = {
  outline: dome(-0.55, 0.45, 0.68), hole: { x: -0.55, y: 0, wide: 0.22, high: 0.47 },
  front: -0.14, deep: 0.62, tunnel: 0.4, taper: 0.64,
};

const SPOT = [0.16, 0.3];
const FACE = 0.2;
const ROUND = Math.PI * 2;
/** Where her mouse leap comes down. */
const PREY = [SPOT[0] + Math.sin(FACE) * 0.42, SPOT[1] + Math.cos(FACE) * 0.42];
/** The cubs: where each has its place and which way it looks there. */
const CUBS = { a: { at: [0.9, 0.5], turn: -0.9 }, b: { at: [0.78, -0.02], turn: -0.55 } };

const walks = (list) => walker({
  stride: 0.22, duty: 0.55, lift: 0.055, perRadian: 0.18,
  feet: {
    frontL: { at: [0.065 * BIG, 0.14 * BIG], phase: 0 }, backR: { at: [-0.078 * BIG, -0.14 * BIG], phase: 0 },
    frontR: { at: [-0.065 * BIG, 0.14 * BIG], phase: 0.5 }, backL: { at: [0.078 * BIG, -0.14 * BIG], phase: 0.5 },
  },
}, list);

const place = ([x, z], turn) => ({ x, z, turn });

/** Back to her place after the leap. */
const back = walks([
  { from: 3.5, to: 5.9, way: [place(PREY, FACE), place([0.14, 0.74], -1.9), place([0.02, 0.56], -3.6), place(SPOT, FACE - ROUND)] },
]);
/** Coming home. */
const home = walks([
  { from: 0, to: 3.6, way: [place([1.6, 0.5], -Math.PI / 2), place([0.75, 0.66], -Math.PI / 2), place([0.2, 0.62], -1.7), place(SPOT, FACE)] },
]);

/** Everything about how the vixen holds herself, as she sits. */
function sitting() {
  return {
    x: SPOT[0], y: 0, z: SPOT[1], turn: FACE, sit: 1, pitch: 0, sink: 0, breath: 0,
    nod: 0, look: 0, tilt: 0, ears: 0, wag: 0, flick: 0, eyes: 1, feet: {},
  };
}

/** A cub at its place. */
function resting(who) {
  return { x: who.at[0], y: 0, z: who.at[1], turn: who.turn, pitch: 0, crouch: 0, nod: 0, look: 0, tilt: 0, reach: 0, wag: 0, eyes: 1, breath: 0 };
}

/**
 * A bounce from one spot to another: it only goes over the ground while it is in
 * the air. Before `from` it waits at `a`.
 */
function hop(p, t, [from, to], a, b, high = 0.14) {
  const over = ease(0, 1, clamp((t - from) / (to - from)));
  p.x = mix(a[0], b[0], over);
  p.z = mix(a[1], b[1], over);
  // Crouch before, stretch out in the air.
  p.crouch += during(from - 0.22, from + 0.06, t, 0.1);
  if (t < from) return;
  const up = arch(from, to, t);
  p.y = high * up;
  p.reach = Math.max(p.reach, up);
  p.pitch = -0.35 * arch(from, from + (to - from) * 0.6, t) + 0.3 * arch(from + (to - from) * 0.45, to, t);
}

/** Which way its head has to turn to see her. */
function toward(who, mother) {
  let to = Math.atan2(mother.x - who.x, mother.z - who.z) - who.turn;
  to = Math.atan2(Math.sin(to), Math.cos(to));
  return Math.max(-1.1, Math.min(1.1, to));
}

/** Its day: she keeps watch; they wriggle, pounce and tumble. */
function live(v, a, b, t, calm) {
  v.breath = Math.sin(t * 2);
  a.breath = Math.sin(t * 3.4 + 1);
  b.breath = Math.sin(t * 3.1 + 2.5);
  if (calm) return;
  const day = t % 14;
  v.eyes = blink(t, 2.8);
  v.look = track(day, [[0, 0], [1, 0], [1.5, 0.75], [4, 0.75], [4.6, 0], [7, 0], [7.5, -0.6], [9, -0.6], [9.5, 0.55], [12.5, 0.55], [13, 0]]);
  v.ears = Math.sin(t * 1.4) * 0.12;
  // The tip of her tail twitches: something to pounce on.
  v.flick = Math.sin(t * 7) * (during(3.6, 6.4, day, 0.4) + during(10, 11.6, day, 0.4));
  // The one behind wiggles and pounces at her tail.
  b.crouch = during(3.8, 5, day, 0.3);
  b.wag = Math.sin(t * 15) * b.crouch;
  const tail = [0.62, 0.04];
  if (day < 7) hop(b, day, [5, 5.55], CUBS.b.at, tail);
  else hop(b, day, [7.4, 7.95], tail, CUBS.b.at);
  // The one in front bounces about, and rolls its head.
  const there = [0.74, 0.62];
  if (day < 11) hop(a, day, [8.6, 9.15], CUBS.a.at, there, 0.18);
  else hop(a, day, [12, 12.55], there, CUBS.a.at, 0.18);
  a.tilt = Math.sin(t * 2.2) * 0.4 * during(1, 5, day, 0.5);
  a.look = toward(a, v) * during(2, 7.5, day, 0.5);
  b.look = Math.sin(t * 1.3) * 0.5 * during(0.5, 3.4, day, 0.4);
  a.eyes = blink(t, 8.1);
  b.eyes = blink(t, 9.3);
  a.wag += Math.sin(t * 9) * 0.3 * during(8, 10, day, 0.4);
}

/** The mouse leap. */
function act(v, a, b, t) {
  v.eyes = t > 0.6 && t < 2.6 ? 1 : blink(t, 2.8);
  v.sit = 1 - during(0, 6.9, t, 0.5);
  const listen = during(0.35, 1.75, t, 0.35);
  v.nod += 0.45 * listen;
  v.sink += 0.035 * listen;
  v.pitch += 0.12 * listen;
  v.tilt = 0.3 * Math.sin(ease(0.6, 1.5, t) * ROUND) * listen;
  v.ears = -0.3 * listen;
  // Up on her hind legs, over in a high bow and down on her front paws.
  const rear = during(1.55, 2.15, t, 0.3);
  v.pitch -= 0.65 * rear;
  if (t >= 1.95 && t < 3.5) {
    const k = ease(1.95, 2.75, t);
    v.x = mix(SPOT[0], PREY[0], k);
    v.z = mix(SPOT[1], PREY[1], k);
    v.y = 0.34 * arch(1.95, 2.75, t);
    v.pitch += 0.7 * during(2.3, 2.95, t, 0.3);
  }
  for (const name of ['frontL', 'frontR']) v.feet[name] = [0, 0.11 * rear + 0.04 * arch(2.1, 2.75, t), 0.07 * rear];
  const snuff = during(2.75, 3.6, t, 0.25);
  v.nod += 0.6 * snuff + Math.sin(t * 19) * 0.07 * snuff;
  v.wag += Math.sin(t * 8) * 0.25 * snuff;
  if (t >= 3.5) walk(v, back(t));
  // The cubs watch, and then they try it themselves.
  a.look = toward(a, v) * during(0.2, 6.4, t, 0.3);
  b.look = toward(b, v) * during(0.3, 5.4, t, 0.3);
  a.eyes = blink(t, 8.1);
  b.eyes = blink(t, 9.3);
  const spot = [0.76, 0.6];
  if (t < 5) hop(a, t, [3.7, 4.25], CUBS.a.at, spot, 0.24);
  else hop(a, t, [5.4, 5.95], spot, CUBS.a.at, 0.12);
  const near = [0.76, 0.14];
  if (t < 5.4) hop(b, t, [4.5, 5.05], CUBS.b.at, near, 0.24);
  else hop(b, t, [6, 6.55], near, CUBS.b.at, 0.12);
}

function walk(v, at) {
  Object.assign(v, { x: at.x, z: at.z, turn: at.turn });
  for (const [name, out] of Object.entries(at.feet)) v.feet[name] = out.map((n) => n / BIG);
  const swing = (at.gone / 0.22) * ROUND;
  v.sink -= Math.abs(Math.sin(swing)) * 0.012 * at.going;
  v.wag += Math.sin(swing) * 0.12 * at.going;
}

function arrive(v, a, b, t) {
  walk(v, home(t));
  v.sit = ease(3.7, 4.4, t);
  v.eyes = blink(t, 2.8);
  // She looks back for them.
  v.look = -0.9 * during(4.3, 5.6, t, 0.4) + 0.8 * during(5.7, 7, t, 0.4);
  // They come bouncing after her.
  const ways = [
    [a, [[1.7, 0.7], [1.45, 0.66], [1.18, 0.56], [0.98, 0.5], CUBS.a.at], 2.2],
    [b, [[1.95, 0.3], [1.65, 0.2], [1.35, 0.1], [1.05, 0.02], CUBS.b.at], 2.6],
  ];
  for (const [one, way, from] of ways) {
    [one.x, one.z] = way[0];
    for (let i = 1; i < way.length; i += 1) {
      const at = from + (i - 1) * 0.85;
      if (t >= at) hop(one, t, [at, at + 0.5], way[i - 1], way[i], 0.13);
    }
    // Facing the way they go, and then the way they sit.
    one.turn = mix(-Math.PI / 2 - 0.2, one.turn, ease(from + 2.7, from + 3.3, t));
    one.wag = Math.sin(t * 13) * during(from + 3.2, from + 4.4, t, 0.3);
    one.look = toward(one, v) * during(from + 3.3, vixen.arrive.long, t, 0.4);
  }
}

const PIVOT = [0, 0.25, -0.08];

function applyHer(bone, p) {
  bone.her.position.set(p.x, p.y, p.z);
  bone.her.rotation.y = p.turn;
  bone.her.scale.setScalar(BIG);
  const move = [0, -p.sink - p.sit * 0.09 + p.breath * 0.003, 0];
  const rot = [p.pitch - p.sit * 0.62, 0, 0];
  bone.body.position.set(PIVOT[0], PIVOT[1] + move[1], PIVOT[2]);
  bone.body.rotation.set(...rot);
  bone.body.scale.set(1 + p.breath * 0.012, 1 + p.breath * 0.012, 1);
  bone.head.rotation.set(p.nod + p.sit * 0.57 - p.pitch * 0.55, p.look, p.tilt);
  bone.eyes.scale.y = Math.max(0.12, p.eyes);
  bone.earL.rotation.y = p.ears;
  bone.earR.rotation.y = -p.ears;
  bone.tail.rotation.set(p.sit * 0.62 - p.pitch * 0.35, -p.sit * 1.25 + p.wag, 0);
  bone.tip.rotation.set(0, p.flick * 0.45, 0);
  poseLegs(bone, LEGS, p.feet, (hip) => turned(hip, PIVOT, rot, move), PAW[1]);
}

/** The hips of a cub's legs, front and back. */
const CUB_FRONT = [0, 0.075, 0.05];
const CUB_BACK = [0, 0.075, -0.055];

function applyCub(bone, tag, p) {
  const own = bone[tag];
  own.position.set(p.x, p.y, p.z);
  own.rotation.y = p.turn;
  // It tips about the middle of its body; on the ground it only dips its front half.
  const low = p.crouch * 0.018;
  bone[`${tag}body`].position.set(0, 0.1 - low * 0.6 + p.breath * 0.002, 0);
  bone[`${tag}body`].rotation.set(p.pitch + p.crouch * 0.18, p.wag * 0.12, 0);
  bone[`${tag}head`].rotation.set(p.nod - p.pitch * 0.6 - p.crouch * 0.1, p.look, p.tilt);
  bone[`${tag}eyes`].scale.y = Math.max(0.15, p.eyes);
  bone[`${tag}tail`].rotation.set(p.crouch * 0.5 + p.reach * 0.2, p.wag * 0.8, 0);
  // Front legs reach out ahead, hind legs kick back.
  bone[`${tag}fore`].rotation.x = -p.reach * 0.9;
  bone[`${tag}hind`].rotation.x = p.reach * 0.9;
}

const SKULL = { c: [0, 0.405, 0.2], r: [0.088, 0.08, 0.084] };

/** Her body and head; with two cubs beside her there is no room for more below High. */
const round = (detail) => (detail.level === 1 ? [9, 6] : detail.big);

function her(detail) {
  return [
    { name: 'root', pivot: [0, 0, 0] },
    { name: 'her', in: 'root', pivot: [0, 0, 0] },
    {
      name: 'body', in: 'her', pivot: PIVOT,
      shapes: [blob({ c: [0, 0.27, -0.005], r: [0.09, 0.102, 0.2], seg: round(detail) }, soft(RED)),
        ...(detail.level > 1 ? [-1, 1].map((s) => blob({ c: [s * 0.058, 0.245, -0.12], r: [0.048, 0.072, 0.082], seg: detail.small }, soft(RED))) : [])],
      details: [blob({ c: [0, 0.255, 0.13], r: [0.062, 0.078, 0.08], seg: detail.small }, soft(WHITE))],
    },
    {
      name: 'head', in: 'body', pivot: [0, 0.33, 0.15],
      shapes: [blob({ c: SKULL.c, r: SKULL.r, seg: round(detail) }, soft(RED)),
        limb([[0, 0.39, 0.25], [0, 0.375, 0.31], [0, 0.37, 0.35]], 0.042, RED, detail, 0.4)],
      details: [blob({ c: [0, 0.373, 0.358], r: [0.018, 0.016, 0.016], seg: detail.tiny }, soft(BLACK)),
        blob({ c: [0, 0.362, 0.275], r: [0.05, 0.03, 0.07], seg: detail.small }, soft(WHITE))],
    },
  ];
}

function herFace(detail) {
  const point = (v, u) => { v.x *= 1 - Math.max(0, u.y) * 0.75; };
  return [
    {
      name: 'eyes', in: 'head', pivot: [0, 0.42, 0.28],
      details: [-1, 1].flatMap((s) => eye({
        at: [s * 0.04, 0.422, surfaceZ(SKULL, s * 0.04, 0.422, 0.001)], r: 0.018, look: [s * 0.35, 0.1, 1], white: null, dark: '#2b1a10',
      }, detail).slice(0, detail.level > 1 ? 2 : 1)),
    },
    ...[['L', 1], ['R', -1]].map(([side, s]) => ({
      name: `ear${side}`, in: 'head', pivot: [s * 0.052, 0.465, 0.185],
      shapes: [blob({ c: [s * 0.068, 0.515, 0.18], r: [0.038, 0.072, 0.018], seg: detail.small, rot: [0, 0, -s * 0.3], shape: point }, soft(RED))],
      details: [blob({ c: [s * 0.078, 0.55, 0.181], r: [0.018, 0.03, 0.02], seg: detail.tiny, rot: [0, 0, -s * 0.3], shape: point }, soft(BLACK))],
    })),
  ];
}

function herLimbs(detail) {
  return [
    {
      name: 'tail', in: 'body', pivot: [0, 0.28, -0.18],
      shapes: [limb([[0, 0.28, -0.18], [0, 0.265, -0.25], [0, 0.25, -0.3]], 0.04, RED, detail, 1),
        blob({ c: [0, 0.245, -0.33], r: [0.066, 0.064, 0.13], seg: detail.mid, rot: [0.18, 0, 0] }, soft(RED))],
    },
    {
      name: 'tip', in: 'tail', pivot: [0, 0.23, -0.42],
      shapes: [blob({ c: [0, 0.222, -0.47], r: [0.038, 0.038, 0.07], seg: detail.small, rot: [0.18, 0, 0] }, soft(WHITE))],
    },
    ...legParts(LEGS, { thick: 0.03, colour: detail.level ? RED : BLACK, paw: PAW, pawColour: BLACK, end: 0.6 }, detail, 'her'),
    // Black stockings.
    ...(detail.level ? LEGS.map((leg) => ({
      name: `${leg.name}Sock`, in: leg.name, pivot: leg.hip,
      details: [limb([[leg.hip[0], 0.13, leg.hip[2]], [leg.hip[0], 0.08, leg.hip[2]], [leg.hip[0], 0.03, leg.hip[2]]], 0.025, BLACK, detail, 0.9)],
    })) : []),
  ];
}

/** One cub: built around its own feet, facing +z. */
function cub(tag, detail) {
  const paws = (z) => [-1, 1].map((s) => limb([[s * 0.04, 0.08, z], [s * 0.044, 0.04, z + 0.008], [s * 0.046, 0.016, z + 0.014]], 0.022, BLACK, detail, 0.8));
  return [
    { name: tag, in: 'root', pivot: [0, 0, 0] },
    {
      name: `${tag}body`, in: tag, pivot: [0, 0.1, 0],
      shapes: [blob({ c: [0, 0.105, -0.005], r: [0.062, 0.062, 0.096], seg: detail.mid }, soft(WOOL))],
    },
    { name: `${tag}fore`, in: `${tag}body`, pivot: CUB_FRONT, shapes: paws(CUB_FRONT[2]) },
    { name: `${tag}hind`, in: `${tag}body`, pivot: CUB_BACK, shapes: paws(CUB_BACK[2]) },
    {
      name: `${tag}head`, in: `${tag}body`, pivot: [0, 0.14, 0.06],
      shapes: [blob({ c: [0, 0.182, 0.1], r: [0.063, 0.058, 0.058], seg: detail.mid }, soft(WOOL)),
        blob({ c: [0, 0.165, 0.155], r: [0.028, 0.024, 0.032], seg: detail.tiny }, soft('#c49a78')),
        ...[-1, 1].map((s) => blob({ c: [s * 0.042, 0.24, 0.085], r: [0.02, 0.032, 0.012], seg: detail.tiny, rot: [0, 0, -s * 0.35] }, soft(WOOL)))],
      details: [blob({ c: [0, 0.172, 0.187], r: [0.01, 0.009, 0.008], seg: detail.tiny }, soft(BLACK))],
    },
    {
      name: `${tag}eyes`, in: `${tag}head`, pivot: [0, 0.195, 0.155],
      details: [-1, 1].map((s) => blob({ c: [s * 0.027, 0.196, 0.152], r: [0.012, 0.013, 0.008], seg: detail.tiny }, soft('#1d1614'))),
    },
    {
      name: `${tag}tail`, in: `${tag}body`, pivot: [0, 0.12, -0.09],
      shapes: [limb([[0, 0.12, -0.088], [0, 0.135, -0.145], [0, 0.155, -0.19]], 0.026, WOOL, detail, 0.55)],
    },
  ];
}

function earth(detail, fine) {
  const { shapes, details } = bank(HOME, detail, { face: '#b5794f', top: '#7fa85c', within: '#44291c', rim: '#d09a6a' });
  return [{
    name: 'home', pivot: [0, 0, 0],
    shapes: [...shapes,
      // A root of the tree above, over the door.
      limb([[-1.0, 0.3, -0.12], [-0.77, 0.56, -0.1], [-0.51, 0.6, -0.1], [-0.25, 0.52, -0.1], [-0.11, 0.3, -0.12]], 0.04, '#7a5438', detail, 0.6),
      // Grass and a flower where there is room to draw them.
      ...(detail.level ? tuft([-0.79, 0.6, -0.22], 0.09, detail) : []),
      ...(fine ? [...tuft([-0.29, 0.62, -0.22], 0.08, detail), ...flower([-1.02, 0, 0.06], 0.055, detail, '#8fb4f0')] : [])],
    details,
  }];
}

/** @type {import('./rig.js').Kind} */
export const vixen = {
  long: 6.9,
  sounds: [[0.3, 'step'], [2, 'hop'], [2.75, 'dig'], [3.8, 'hop'], [4.6, 'hop'], [6, 'chirp']],
  arrive: {
    long: 7.9,
    from: [1.6, 0, 0.5],
    sounds: [[0.3, 'step'], [1.2, 'step'], [2.2, 'hop'], [3.1, 'hop'], [3.9, 'hop'], [4.8, 'chirp'], [6.4, 'chirp']],
  },
  build: (detail) => {
    // Three of them: on High they are built like on Balanced, but for her body and head.
    const small = detail.level > 1 ? DETAIL.balanced : detail;
    return [() => her(detail), () => herFace(small), () => herLimbs(small), () => [...cub('a', small), ...cub('b', small)], () => earth(small, detail.level > 1)];
  },
  moves: () => (bone, { what, t, calm }) => {
    const v = sitting();
    const a = resting(CUBS.a);
    const b = resting(CUBS.b);
    if (what === 'act' && t < vixen.long) act(v, a, b, t);
    else if (what === 'arrive' && t < vixen.arrive.long) arrive(v, a, b, t);
    else live(v, a, b, what === 'live' ? t : 0, calm);
    applyHer(bone, v);
    applyCub(bone, 'a', a);
    applyCub(bone, 'b', b);
    unhurried(bone, [['her', v, { at: SPOT, turn: FACE }], ['a', a, CUBS.a], ['b', b, CUBS.b]]);
  },
  earth: [HOME],
  clear: [
    { parts: ['earL', 'earR'], of: 'head', c: SKULL.c, r: SKULL.r, tip: 0.55 },
    { parts: pawsOf(LEGS), of: 'head', c: SKULL.c, r: SKULL.r },
  ],
  feet: [...pawsOf(LEGS), 'afore', 'ahind', 'bfore', 'bhind'],
};
