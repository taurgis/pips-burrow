/**
 * @file Two meerkats: slim, sandy with dark stripes, dark patches round the
 * eyes, small black ears and a thin tail with a dark tip. One stands up on its
 * hind legs, propped on its tail, and keeps watch while the other digs; then
 * they change. They carry their tails high when they run. Sources:
 * docs/progress/K3.md.
 */

import { blob, soft, surfaceZ } from '../engine/geo.js';
import { bank, dome } from './burrow.js';
import { walker } from './gait.js';
import { crumbs, fourLegs, legParts, pawsOf, poseLegs, spray, turned, unhurried } from './paws.js';
import { banded, eye, limb } from './shapes.js';
import { blink, during, ease, mix, track } from './tween.js';

const SAND = '#d8b88a';
const STRIPE = '#9c784f';
const PALE = '#f2e3c4';
const DARK = '#3d302a';
const PAW = [0.022, 0.014, 0.032];

const LEGS = fourLegs({
  front: { hip: [0.042, 0.135, 0.075], paw: [0.05, 0.095] },
  back: { hip: [0.05, 0.14, -0.08], paw: [0.06, -0.085] },
});

/** @type {import('./burrow.js').Earth} */
const HOME = {
  outline: dome(-0.45, 0.46, 0.45), hole: { x: -0.45, y: 0, wide: 0.17, high: 0.31 },
  front: -0.1, deep: 0.6, tunnel: 0.36, taper: 0.6,
};

/** They are drawn this much larger than built, to be seen among the others. */
const BIG = 1.18;

/** Where each of the two has its place, and how it faces there. */
const A = { at: [0.66, 0.24], turn: -0.55 };
const B = { at: [0.08, 0.38], turn: 0.2 };
const DOOR = [-0.45, 0.13];
const AWAY = -Math.PI;

const walks = (list) => walker({
  stride: 0.15, duty: 0.55, lift: 0.03, perRadian: 0.08,
  feet: {
    frontL: { at: [0.05 * BIG, 0.095 * BIG], phase: 0 }, backR: { at: [-0.06 * BIG, -0.085 * BIG], phase: 0 },
    frontR: { at: [-0.05 * BIG, 0.095 * BIG], phase: 0.5 }, backL: { at: [0.06 * BIG, -0.085 * BIG], phase: 0.5 },
  },
}, list);

const place = ([x, z], turn) => ({ x, z, turn });

/** At a tap, the second one dashes to the door and back. */
const dash = walks([
  { from: 2.2, to: 3.5, way: [place(B.at, B.turn), place([-0.22, 0.32], -1.9), place(DOOR, AWAY + 0.25)] },
  { from: 4.2, to: 6, way: [place(DOOR, AWAY + 0.25), place([-0.22, 0.4], -4.7), place(B.at, B.turn - Math.PI * 2)] },
]);
/** Coming home, one behind the other: the second to its place, the first on to the door. */
const first = walks([
  { from: 0.4, to: 2.8, way: [place([2.05, 0.45], -Math.PI / 2), place([1.2, 0.42], -Math.PI / 2), place(A.at, A.turn)] },
]);
const second = walks([
  { from: 0, to: 3, way: [place([1.4, 0.45], -Math.PI / 2), place([0.45, 0.55], -Math.PI / 2), place([-0.2, 0.34], -1.9), place(DOOR, AWAY + 0.25)] },
  { from: 4.8, to: 6.5, way: [place(DOOR, AWAY + 0.25), place([-0.22, 0.4], -4.7), place(B.at, B.turn - Math.PI * 2)] },
]);

/** One of the two, on all fours at its place. */
function standing(who) {
  return {
    x: who.at[0], z: who.at[1], turn: who.turn, up: 0, sink: 0, breath: 0, pitch: 0,
    nod: 0, look: 0, wag: 0, high: 0, eyes: 1, dig: 0, feet: {},
  };
}

function walk(p, at, run) {
  Object.assign(p, { x: at.x, z: at.z, turn: at.turn });
  for (const [name, out] of Object.entries(at.feet)) p.feet[name] = out.map((v) => v / BIG);
  const swing = (at.gone / 0.15) * Math.PI * 2;
  p.sink -= Math.abs(Math.sin(swing)) * 0.012 * at.going;
  // The tail goes up like a flag.
  p.high = at.going * run;
  p.wag += Math.sin(swing) * 0.1 * at.going;
}

/** Digging: front paws by turns, the sand thrown back. */
function dig(p, t, much) {
  if (much <= 0) return;
  for (const [name, half] of [['frontL', 0], ['frontR', 0.5]]) {
    const k = (t * 4 + half) % 1;
    p.feet[name] = [0, Math.sqrt(much) * (0.012 + Math.max(0, Math.sin(k * Math.PI * 2)) * 0.035), much * much * Math.cos(k * Math.PI * 2) * 0.032];
  }
  p.pitch += 0.28 * much;
  p.sink += 0.025 * much;
  p.nod += 0.2 * much;
  p.dig = much;
}

/** Looking out, its head turning in quick steps. */
const scan = (t) => track(t % 6, [[0, 0], [0.8, 0], [1, 0.75], [2.4, 0.75], [2.6, -0.7], [4.2, -0.7], [4.4, 0]]);

function live(a, b, t, calm) {
  a.breath = Math.sin(t * 3);
  b.breath = Math.sin(t * 3 + 1.7);
  a.up = 1;
  if (calm) {
    b.up = 1;
    return;
  }
  const day = t % 16;
  // They take turns: the first keeps watch, then the second.
  const swap = during(7, 15.8, day, 0.8);
  a.up = 1 - swap;
  b.up = swap;
  a.look = scan(t) * a.up;
  b.look = scan(t + 3) * b.up;
  a.eyes = blink(t, 1.9);
  b.eyes = blink(t, 6.4);
  dig(b, t, during(1, 3.2, day, 0.3) + during(4.2, 6.4, day, 0.3));
  dig(a, t, during(8.2, 10.4, day, 0.3) + during(11.6, 14, day, 0.3));
  a.wag += Math.sin(t * 2.3) * 0.12 * (1 - a.up);
  b.wag += Math.sin(t * 2.1) * 0.12 * (1 - b.up);
}

/** At a tap: a bark, both on their toes, and one dives for the door. */
function act(a, b, t) {
  a.up = 1;
  a.eyes = blink(t, 1.9);
  b.eyes = blink(t, 6.4);
  const bark = during(0.15, 1.3, t, 0.15);
  a.nod -= Math.max(0, Math.sin((t - 0.15) * 17)) * 0.35 * bark;
  a.sink -= Math.max(0, Math.sin((t - 0.15) * 17)) * 0.012 * bark;
  b.up = during(0.5, 2.5, t, 0.35);
  a.look = track(t, [[0, 0], [1.3, 0], [1.55, 0.8], [2.2, 0.8], [2.45, -0.8], [3.4, -0.8], [3.6, 0.4], [5, 0.4], [5.4, 0]]);
  b.look = track(t, [[0, 0], [1, 0], [1.25, -0.7], [1.8, -0.7], [2, 0.6], [2.4, 0]]);
  if (t >= 2.2) walk(b, dash(t), 1);
  // Head in, to see that all is well.
  b.nod += 0.2 * during(3.3, 4.4, t, 0.3);
}

function arrive(a, b, t) {
  a.eyes = blink(t, 1.9);
  b.eyes = blink(t, 6.4);
  walk(a, first(t), 1);
  a.up = ease(2.9, 3.6, t);
  a.look = scan(t - 2.6) * during(3.4, 7.3, t, 0.3);
  walk(b, second(t), t < 3.2 ? 1 : 0.6);
  dig(b, t, during(3, 4.3, t, 0.3));
  b.nod += 0.25 * during(4.2, 4.9, t, 0.25);
}

/** Where it rises from: over its hind paws. */
const PIVOT = [0, 0.12, -0.085];

/** Puts one of the two where `p` says. `tag` is 'a' or 'b'. */
function set(bone, tag, p) {
  const own = bone[tag];
  own.position.set(p.x, 0, p.z);
  own.rotation.y = p.turn;
  own.scale.setScalar(BIG);
  const up = p.up;
  const move = [0, -p.sink + p.breath * 0.003 + up * 0.02, 0];
  const rot = [p.pitch - up * 1.42, 0, 0];
  const body = bone[`${tag}body`];
  body.position.set(PIVOT[0], PIVOT[1] + move[1], PIVOT[2]);
  body.rotation.set(...rot);
  body.scale.set(1 + p.breath * 0.02, 1 + p.breath * 0.02, 1);
  bone[`${tag}head`].rotation.set(p.nod + up * 1.4 - p.pitch * 0.5, p.look, 0);
  bone[`${tag}eyes`].scale.y = Math.max(0.15, p.eyes);
  // Its tail props it up, or flies high as it runs.
  bone[`${tag}tail`].rotation.set(up * 1.24 + p.high * 0.95 - p.pitch * 0.6, p.wag, 0);
  const hipAt = (hip) => turned(hip, PIVOT, rot, move);
  const feet = { ...p.feet };
  if (up > 0) {
    // The front paws come off the ground and hang before its chest.
    for (const leg of LEGS.filter((l) => l.name.startsWith('front'))) {
      const [hx, hy, hz] = hipAt(leg.hip);
      const rest = feet[leg.name] ?? [0, 0, 0];
      feet[leg.name] = [
        mix(rest[0], hx * 0.75 - leg.paw[0], up), mix(rest[1], hy - 0.085, up), mix(rest[2], hz + 0.045 - leg.paw[1], up),
      ];
    }
  }
  poseLegs(bone, LEGS, feet, hipAt, PAW[1], tag);
}

const SKULL = { c: [0, 0.215, 0.14], r: [0.058, 0.053, 0.063] };

/** The parts of one of the two. */
function trunk(tag, detail) {
  return [
    { name: tag, in: 'root', pivot: [0, 0, 0] },
    {
      name: `${tag}body`, in: tag, pivot: PIVOT,
      shapes: banded({
        c: [0, 0.152, -0.005], r: [0.064, 0.066, 0.125], sides: detail.sides, rows: detail.level ? 10 : 5,
        bands: [[0.4, SAND], [0.52, STRIPE], [0.63, SAND], [0.75, STRIPE], [0.86, SAND], [1, STRIPE]],
      }),
      details: [blob({ c: [0, 0.128, 0.04], r: [0.047, 0.045, 0.08], seg: detail.small }, soft(PALE))],
    },
    {
      name: `${tag}head`, in: `${tag}body`, pivot: [0, 0.185, 0.095],
      shapes: [blob({ c: SKULL.c, r: SKULL.r, seg: detail.mid }, soft(PALE)),
        blob({ c: [0, 0.2, 0.2], r: [0.028, 0.025, 0.048], seg: detail.small }, soft(PALE))],
      details: [blob({ c: [0, 0.204, 0.246], r: [0.013, 0.011, 0.01], seg: detail.tiny }, soft(DARK)),
        ...[-1, 1].map((s) => blob({ c: [s * 0.053, 0.245, 0.122], r: [0.012, 0.022, 0.017], seg: detail.tiny, rot: [0, 0, -s * 0.5] }, soft(DARK))),
        // The dark patches round its eyes.
        ...[-1, 1].map((s) => blob({ c: [s * 0.029, 0.226, 0.188], r: [0.021, 0.017, 0.012], seg: detail.small, rot: [0, s * 0.45, s * 0.3] }, soft(DARK)))],
    },
    {
      name: `${tag}eyes`, in: `${tag}head`, pivot: [0, 0.228, 0.2],
      details: [-1, 1].flatMap((s) => eye({
        at: [s * 0.027, 0.229, surfaceZ(SKULL, s * 0.027, 0.229, -0.006)], r: 0.012, look: [s * 0.35, 0.1, 1], white: null, dark: '#120d0b',
      }, detail)),
    },
  ];
}

function limbs(tag, detail) {
  // Thin legs and small paws need few faces.
  const lean = { ...detail, level: 0, small: detail.tiny };
  return [
    {
      name: `${tag}tail`, in: `${tag}body`, pivot: [0, 0.155, -0.115],
      shapes: [limb([[0, 0.155, -0.115], [0, 0.14, -0.21], [0, 0.11, -0.3]], 0.02, SAND, detail, 0.6),
        blob({ c: [0, 0.103, -0.322], r: [0.015, 0.015, 0.036], seg: detail.tiny, rot: [-0.35, 0, 0] }, soft(DARK))],
    },
    ...legParts(LEGS, { thick: 0.021, colour: SAND, paw: PAW, pawColour: '#b89568', end: 0.65 }, lean, tag, tag),
  ];
}

function mound(detail) {
  const { shapes, details } = bank(HOME, detail, { face: '#d3a66c', top: '#e4c183', within: '#714c30', rim: '#efd29a' });
  const heap = [[-0.9, 0.035, 0.05, 0.11], [-0.79, 0.022, 0.13, 0.075]].map(([x, y, z, r]) => blob({ c: [x, y, z], r: [r, r * 0.55, r * 0.8], seg: detail.small }, soft('#e4c183')));
  const sand = (tag) => crumbs(`${tag}sand`, 3, 0.017, '#e4c183', detail);
  return [{ name: 'home', pivot: [0, 0, 0], shapes: [...shapes, ...heap], details }, ...sand('a'), ...sand('b')];
}

/** @type {import('./rig.js').Kind} */
export const meerkats = {
  long: 6,
  sounds: [[0.2, 'call'], [0.6, 'call'], [1.1, 'chirp'], [2.4, 'step'], [3, 'step'], [4.5, 'step'], [5.3, 'step']],
  arrive: {
    long: 7.4,
    from: [1.6, 0, 0.38],
    sounds: [[0.2, 'step'], [0.9, 'step'], [1.7, 'step'], [3.2, 'dig'], [3.8, 'dig'], [5.2, 'step'], [6.6, 'call']],
  },
  build: (detail) => [
    () => [{ name: 'root', pivot: [0, 0, 0] }, ...trunk('a', detail)],
    () => limbs('a', detail), () => trunk('b', detail), () => limbs('b', detail), () => mound(detail),
  ],
  moves: () => (bone, { what, t, calm }) => {
    const a = standing(A);
    const b = standing(B);
    if (what === 'act' && t < meerkats.long) act(a, b, t);
    else if (what === 'arrive' && t < meerkats.arrive.long) arrive(a, b, t);
    else live(a, b, what === 'live' ? t : 0, calm);
    set(bone, 'a', a);
    set(bone, 'b', b);
    unhurried(bone, [['a', a, A], ['b', b, B]]);
    // Sand flies behind whoever digs.
    for (const [tag, p] of [['a', a], ['b', b]]) {
      const [s, c] = [Math.sin(p.turn), Math.cos(p.turn)];
      spray(bone, `${tag}sand`, 3, {
        from: [p.x + s * 0.13, 0.03, p.z + c * 0.13], to: [p.x - s * 0.3, 0.01, p.z - c * 0.3],
        high: 0.15, much: p.dig, t, rate: 2.8, out: 0.16,
      });
    }
  },
  earth: [HOME],
  clear: ['a', 'b'].map((tag) => ({ parts: pawsOf(LEGS, tag), of: `${tag}head`, c: SKULL.c, r: SKULL.r })),
  feet: ['a', 'b'].flatMap((tag) => pawsOf(LEGS, tag)),
};
