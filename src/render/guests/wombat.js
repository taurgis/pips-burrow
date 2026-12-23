/**
 * @file The common wombat: a low, heavy animal with short legs, a broad head
 * with a flat nose and hardly a tail. It walks slowly on its whole soles and
 * rolls as it goes. It digs with one forefoot at a time and changes sides, and
 * when it wants no visitors it shuts its burrow with its own behind. Sources:
 * docs/progress/K3.md.
 */

import { blob, soft, surfaceZ } from '../engine/geo.js';
import { bank, dome, flower, tuft } from './burrow.js';
import { walker } from './gait.js';
import { crumbs, fourLegs, legParts, pawsOf, poseLegs, spray, turned } from './paws.js';
import { eye } from './shapes.js';
import { blink, during, ease } from './tween.js';

const FUR = '#8d7a6a';
const BELLY = '#b7a491';
const DARK = '#4b3d36';
const NOSE = '#3b302d';
const PAW = [0.05, 0.027, 0.062];

const LEGS = fourLegs({
  front: { hip: [0.11, 0.15, 0.14], paw: [0.125, 0.18] },
  back: { hip: [0.115, 0.15, -0.15], paw: [0.13, -0.16] },
});

/** @type {import('./burrow.js').Earth} */
const HOME = {
  outline: dome(-0.38, 0.6, 0.8), hole: { x: -0.38, y: 0, wide: 0.3, high: 0.52 },
  front: -0.05, deep: 0.85, tunnel: 0.6, taper: 0.66,
};

const SPOT = [0.36, 0.42];
/** Head in its door and its behind towards the child: no further, so that it can turn out again. */
const DOOR = [-0.3, 0.32];
const BEFORE = [-0.2, 0.55];
const FACE = -0.4;
const AWAY = -Math.PI;

const walks = (list) => walker({
  stride: 0.22, duty: 0.62, lift: 0.035, perRadian: 0.26,
  // One foot at a time: hind, fore of the same side, and then the other side.
  feet: {
    backL: { at: [0.13, -0.16], phase: 0 }, frontL: { at: [0.125, 0.18], phase: 0.14 },
    backR: { at: [-0.13, -0.16], phase: 0.48 }, frontR: { at: [-0.125, 0.18], phase: 0.6 },
  },
}, list);

const place = ([x, z], turn) => ({ x, z, turn });

/** Its day, again every DAY seconds: a little amble. */
const DAY = 18;
const stroll = walks([
  { from: 9, to: 11, way: [place(SPOT, FACE), place([0.62, 0.52], 0.9)] },
  { from: 13.2, to: 15.4, way: [place([0.62, 0.52], 0.9), place(SPOT, FACE)] },
]);
/** At a tap: to its door, where it crouches with its behind outward. */
const plug = walks([
  { from: 0.2, to: 2.5, way: [place(SPOT, FACE), place(BEFORE, -1.9), place(DOOR, AWAY)] },
  { from: 4.8, to: 7.9, way: [place(DOOR, AWAY), place(BEFORE, -1.9), place(SPOT, FACE)] },
]);
/** Coming home: ambles up, digs at its door, looks in and takes its place. */
const home = walks([
  { from: 0, to: 3, way: [place([1.22, 0.56], -Math.PI / 2), place([0.3, 0.6], -Math.PI / 2), place([DOOR[0], 0.44], AWAY)] },
  { from: 4.5, to: 5.2, way: [place([DOOR[0], 0.44], AWAY), place(DOOR, AWAY)] },
  { from: 5.8, to: 7.8, way: [place(DOOR, AWAY), place(BEFORE, -1.9), place(SPOT, FACE)] },
]);

/** Everything about how it holds itself, as it stands. */
function standing() {
  return {
    x: SPOT[0], z: SPOT[1], turn: FACE, roll: 0, pitch: 0, sink: 0, breath: 0,
    nod: 0, look: 0, ears: 0, sniff: 0, eyes: 1, wag: 0, going: 0,
    feet: {}, dust: 0, t: 0, from: [0, 0, 0], to: [0, 0, 0],
  };
}

/** Takes over a place from a walk, and rolls with it. */
function walk(p, at) {
  Object.assign(p, { x: at.x, z: at.z, turn: at.turn, going: at.going });
  Object.assign(p.feet, at.feet);
  const swing = Math.sin((at.gone / 0.22) * Math.PI * 2);
  p.roll = swing * 0.07 * at.going;
  p.sink += Math.abs(swing) * 0.008 * at.going;
  p.nod += Math.cos((at.gone / 0.22) * Math.PI * 4) * 0.04 * at.going;
}

/**
 * Digging with one forefoot, from `from` to `to`: a few strokes with the left
 * and then with the right. The paw comes forward in the air and rakes back just
 * over the ground.
 */
function dig(p, t, from, to) {
  const much = during(from, to, t, 0.3);
  if (much <= 0) return;
  const half = (from + to) / 2;
  const name = t < half ? 'frontL' : 'frontR';
  const own = during(t < half ? from : half, t < half ? half : to, t, 0.25);
  const k = ((t - from) * 2.6) % 1;
  const reachOut = k < 0.5 ? ease(0, 0.5, k) : 1 - ease(0.5, 1, k);
  // Up first and only then forward, so that it does not scrape along as it starts.
  p.feet[name] = [0, Math.sqrt(own) * (0.022 + (k < 0.5 ? Math.sin(Math.PI * k * 2) * 0.05 : 0)), own * own * reachOut * 0.09];
  p.nod += 0.28 * much;
  p.pitch += 0.07 * much;
  p.sink += 0.02 * much;
  // The earth goes out behind it.
  p.dust = much;
  p.t = t;
  const [fx, fz] = [p.x + Math.sin(p.turn) * 0.24, p.z + Math.cos(p.turn) * 0.24];
  const [bx, bz] = [p.x - Math.sin(p.turn) * 0.36, p.z - Math.cos(p.turn) * 0.36];
  p.from = [fx, 0.05, fz];
  p.to = [bx, 0.02, bz];
}

/** Its day: it sits in the sun, snuffles, scrapes a bit and ambles off. */
function live(p, t, calm) {
  p.breath = Math.sin(t * 1.8);
  if (calm) return;
  const day = t % DAY;
  walk(p, stroll(day));
  p.eyes = blink(t, 1.3);
  p.look += Math.sin(t * 0.55) * 0.22 * (1 - p.going);
  p.sniff = during(1.4, 2.8, day, 0.2) + during(11.4, 12.8, day, 0.2);
  p.nod += p.sniff * (0.18 + Math.sin(t * 17) * 0.035);
  p.ears = during(8, 9, day, 0.15) * Math.sin(t * 22) * 0.35;
  dig(p, day, 3.6, 7.4);
}

/** At a tap it shuts its door: in head first, its behind fills the hole. */
function act(p, t) {
  walk(p, plug(t));
  p.eyes = blink(t, 1.3);
  const shut = during(2.6, 4.9, t, 0.35);
  p.wag = Math.sin(t * 13) * shut;
  // Down on its belly, its behind up and filling the door.
  p.sink += 0.035 * shut - 0.012 * shut * Math.abs(Math.sin(t * 6.5));
  p.pitch += 0.09 * shut;
}

function arrive(p, t) {
  walk(p, home(t));
  p.eyes = blink(t, 1.3);
  dig(p, t, 3, 4.5);
  const settle = during(7.1, wombat.arrive.long, t, 0.45);
  p.sink += 0.03 * settle;
  p.ears += settle * Math.sin(t * 20) * 0.3;
}

function apply(bone, p) {
  bone.root.position.set(p.x, 0, p.z);
  bone.root.rotation.y = p.turn;
  const move = [0, -p.sink + p.breath * 0.004, 0];
  const rot = [p.pitch, p.wag * 0.09, p.roll + p.wag * 0.05];
  const pivot = [0, 0.22, 0];
  bone.body.position.set(pivot[0], pivot[1] + move[1], pivot[2]);
  bone.body.rotation.set(...rot);
  bone.body.scale.set(1 + p.breath * 0.012, 1 + p.breath * 0.012, 1);
  bone.head.rotation.set(p.nod - p.pitch * 0.5, p.look, -p.roll);
  bone.snout.scale.set(1 + p.sniff * 0.05, 1 + p.sniff * 0.08, 1);
  bone.eyes.scale.y = Math.max(0.12, p.eyes);
  bone.earL.rotation.z = p.ears;
  bone.earR.rotation.z = -p.ears;
  poseLegs(bone, LEGS, p.feet, (hip) => turned(hip, pivot, rot, move), PAW[1]);
  spray(bone, 'dirt', 6, { from: p.from, to: p.to, high: 0.2, much: p.dust, t: p.t, out: 0.27 });
}

function trunk(detail) {
  const heavy = (v, u) => {
    // Broad behind, and a flat back.
    if (u.z < 0) v.x *= 1 - u.z * 0.06;
    if (u.y > 0.6) v.y *= 0.95;
  };
  return [
    { name: 'root', pivot: [0, 0, 0] },
    {
      name: 'body', in: 'root', pivot: [0, 0.22, 0],
      shapes: [blob({ c: [0, 0.225, -0.015], r: [0.175, 0.16, 0.255], seg: detail.big, shape: heavy }, soft(FUR))],
      details: [blob({ c: [0, 0.175, 0.01], r: [0.13, 0.1, 0.2], seg: detail.small }, soft(BELLY))],
    },
    {
      name: 'head', in: 'body', pivot: [0, 0.25, 0.19],
      shapes: [blob({ c: [0, 0.27, 0.27], r: [0.135, 0.115, 0.11], seg: detail.big }, soft(FUR))],
    },
  ];
}

function face(detail) {
  const skull = { c: [0, 0.27, 0.27], r: [0.135, 0.115, 0.11] };
  const ears = [['L', 1], ['R', -1]].map(([side, s]) => ({
    name: `ear${side}`, in: 'head', pivot: [s * 0.08, 0.355, 0.25],
    shapes: [blob({ c: [s * 0.09, 0.385, 0.25], r: [0.042, 0.048, 0.022], seg: detail.small, rot: [0, 0, -s * 0.35] }, soft(FUR))],
    details: [blob({ c: [s * 0.09, 0.382, 0.268], r: [0.022, 0.028, 0.01], seg: detail.tiny, rot: [0, 0, -s * 0.35] }, soft(DARK))],
  }));
  return [
    {
      name: 'snout', in: 'head', pivot: [0, 0.245, 0.35],
      shapes: [blob({ c: [0, 0.238, 0.355], r: [0.085, 0.062, 0.05], seg: detail.mid }, soft(BELLY))],
      // The broad flat nose.
      details: [blob({ c: [0, 0.255, 0.398], r: [0.05, 0.033, 0.018], seg: detail.small }, soft(NOSE)),
        blob({ c: [0, 0.208, 0.39], r: [0.03, 0.006, 0.01], seg: detail.tiny }, soft(NOSE))],
    },
    {
      name: 'eyes', in: 'head', pivot: [0, 0.3, 0.36],
      details: [-1, 1].flatMap((s) => eye({
        at: [s * 0.07, 0.3, surfaceZ(skull, s * 0.07, 0.3, 0.004)], r: 0.022, look: [s * 0.4, 0.1, 1], white: null,
      }, detail)),
    },
    ...ears,
  ];
}

function limbs(detail) {
  return [
    ...legParts(LEGS, { thick: 0.062, colour: FUR, paw: PAW, pawColour: DARK, end: 0.75 }, detail),
    ...crumbs('dirt', 6, 0.022, '#8a6244', detail),
  ];
}

function mound(detail) {
  const { shapes, details } = bank(HOME, detail, { face: '#b5825a', top: '#8db566' });
  return [{
    name: 'home', pivot: [0, 0, 0],
    shapes: [...shapes, ...tuft([-0.78, 0.55, -0.12], 0.08, detail), ...tuft([-0.02, 0.6, -0.14], 0.09, detail),
      ...flower([-0.98, 0, 0.1], 0.06, detail, '#f4a6d0')],
    details,
  }];
}

/** @type {import('./rig.js').Kind} */
export const wombat = {
  long: 8,
  sounds: [[0.5, 'step'], [1.4, 'step'], [2.8, 'dig'], [5.4, 'step'], [6.6, 'step']],
  arrive: {
    long: 7.9,
    from: [1.22, 0, 0.56],
    sounds: [[0.3, 'step'], [1.3, 'step'], [3.2, 'dig'], [3.9, 'dig'], [4.7, 'step'], [6.2, 'step'], [7.2, 'step']],
  },
  build: (detail) => [() => trunk(detail), () => face(detail), () => limbs(detail), () => mound(detail)],
  moves: () => (bone, { what, t, calm }) => {
    const p = standing();
    if (what === 'act' && t < wombat.long) act(p, t);
    else if (what === 'arrive' && t < wombat.arrive.long) arrive(p, t);
    else live(p, what === 'live' ? t : 0, calm);
    apply(bone, p);
  },
  earth: [HOME],
  clear: [
    { parts: ['earL', 'earR'], of: 'head', c: [0, 0.27, 0.27], r: [0.135, 0.115, 0.11], tip: 0.5 },
    { parts: pawsOf(LEGS), of: 'head', c: [0, 0.27, 0.27], r: [0.135, 0.115, 0.11] },
  ],
  feet: pawsOf(LEGS),
};
