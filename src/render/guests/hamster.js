/**
 * @file The golden hamster: golden above and white below, with round ears, big
 * dark eyes, a stub of a tail and pouches in its cheeks that reach back to its
 * shoulders. It washes its face and sits up to look about. At a tap it goes to
 * its seeds, packs its cheeks full, carries them home and comes out with flat
 * cheeks. Sources: docs/progress/K1.md.
 */

import { blob, soft } from '../engine/geo.js';
import { bank, dome, pool, tuft } from './burrow.js';
import { walker } from './gait.js';
import { placePaws } from './rodent.js';
import { limb } from './shapes.js';
import { blink, during, ease, fidget } from './tween.js';

const GOLD = '#dd9a45';
const DEEP = '#b97a2e';
const WHITE = '#fbf1e0';
const PINK = '#eaa592';

/** @type {import('./burrow.js').Earth} */
const HOME = {
  outline: dome(-0.38, 0.45, 0.64), hole: { x: -0.38, y: 0, wide: 0.25, high: 0.38 },
  front: -0.02, deep: 0.74, tunnel: 0.56, taper: 0.66,
};
/** The bare floor before its door, and its heap of seeds. */
const YARD = { x: 0.02, z: 0.38, rx: 0.5, rz: 0.34 };
const SEEDS = [[0.29, 0.56], [0.35, 0.53], [0.32, 0.61], [0.25, 0.62], [0.38, 0.6], [0.32, 0.55]];

const ARMS = [['L', 1], ['R', -1]].map(([side, s]) => ({ name: `arm${side}`, hip: [s * 0.062, 0.095, 0.072], foot: [s * 0.072, 0.012, 0.115] }));
const FEET = [['L', 1], ['R', -1]].map(([side, s]) => ({ name: `foot${side}`, at: [s * 0.09, 0.014, -0.07] }));
const HIP = [0, 0.08, -0.09];
const PAWS = { arms: ARMS, feet: FEET, hip: HIP, mouth: [0.022, 0.058, 0.176], face: [0.042, 0.09, 0.19] };

const SPOT = [-0.04, 0.36];
const HEAP = [0.15, 0.42];
const DOOR = [HOME.hole.x, 0.32];
const INSIDE = -0.06;
const OUT = [HOME.hole.x + 0.05, 0.46];
const FACE = 0.45;
/** Facing its seeds. */
const AT_SEEDS = 0.85;

const walks = (list) => walker({
  stride: 0.12, duty: 0.6, lift: 0.03, perRadian: 0.13,
  feet: {
    armL: { at: [0.072, 0.115], phase: 0 }, footR: { at: [-0.09, -0.07], phase: 0 },
    armR: { at: [-0.072, 0.115], phase: 0.5 }, footL: { at: [0.09, -0.07], phase: 0.5 },
  },
}, list);
const place = ([x, z], turn) => ({ x, z, turn });

/** To the seeds, home with them, out again and back to its spot. */
const carry = walks([
  { from: 0.35, to: 1.25, way: [place(SPOT, FACE), place(HEAP, AT_SEEDS)] },
  { from: 2.8, to: 4.05, way: [place(HEAP, AT_SEEDS), place([0.08, 0.34], -1.6), place(DOOR, -Math.PI)] },
  { from: 4.05, to: 4.65, way: [place(DOOR, -Math.PI), place([DOOR[0], INSIDE], -Math.PI)] },
  { from: 5.05, to: 5.85, way: [place([DOOR[0], INSIDE], Math.PI), place(OUT, Math.PI)] },
  { from: 5.85, to: 7, way: [place(OUT, Math.PI), place(SPOT, FACE)] },
]);
/** Arriving with full cheeks. */
const enter = walks([
  { from: 0, to: 2.3, way: [place([1.5, 0.5], -1.6), place([0.1, 0.46], -1.65), place(DOOR, -Math.PI)] },
  { from: 2.3, to: 3.1, way: [place(DOOR, -Math.PI), place([DOOR[0], INSIDE], -Math.PI)] },
  { from: 3.6, to: 4.5, way: [place([DOOR[0], INSIDE], Math.PI), place(OUT, Math.PI)] },
  { from: 4.7, to: 6.6, way: [place(OUT, Math.PI), place([0.06, 0.45], 1.4), place(SPOT, FACE)] },
]);

function standing() {
  return {
    x: SPOT[0], z: SPOT[1], turn: FACE, sit: 1, going: 0, gone: 0, feet: null, hold: 0, wash: 0, chew: 0,
    nod: 0, look: 0, full: 0, sniff: 0, eyes: 1, pump: 0, clock: 0, wet: 0, seeds: [1, 1, 1, 1, 1, 1],
  };
}

/** Its day: it sniffs, looks about, washes its face. */
function live(p, t, calm) {
  p.pump = Math.sin(t * 3.4) * 0.5;
  if (calm) return;
  p.clock = t;
  p.eyes = blink(t, 2.7);
  p.sniff = Math.abs(Math.sin(t * 9)) * ease(0.1, 0.4, Math.sin(t * 1.3));
  const { what, much, t: into, side } = fidget(t, 2.7, [['wash', 0.32], ['look', 0.3], ['drop', 0.18]], 4.4);
  if (what === 'wash') p.wash = much;
  if (what === 'look') {
    p.look = side * 0.6 * much;
    p.nod = -0.15 * much;
  }
  // Down on all fours for a moment, nose to the ground.
  if (what === 'drop') {
    p.sit = 1 - much;
    p.nod = (0.35 + Math.sin(into * 8) * 0.08) * much;
  }
}

/** Heading and legs of a walk. */
function steps(p, walk, t) {
  Object.assign(p, walk(t));
  p.clock = t;
}

/** Cheeks, seed by seed. */
function act(p, t) {
  steps(p, carry, t);
  p.sit = 1 - ease(0, 0.4, t) + ease(7.05, 7.45, t);
  // Head down to the heap, again and again; each time a seed is gone.
  const busy = during(1.25, 2.85, t, 0.2);
  p.nod = 0.55 * busy + 0.2 * Math.sin((t - 1.3) * Math.PI * 8) * busy;
  p.chew = Math.sin(t * 26) * busy;
  p.seeds = p.seeds.map((_, i) => 1 - ease(1.4 + i * 0.22, 1.55 + i * 0.22, t) + ease(5.6 + i * 0.12, 6.3 + i * 0.12, t));
  // Full up to the door; empty when it comes out.
  p.full = SEEDS.reduce((sum, _, i) => sum + ease(1.45 + i * 0.22, 1.65 + i * 0.22, t), 0) / SEEDS.length - ease(4.65, 4.95, t);
  p.eyes = blink(t, 2.7);
}

function arrive(p, t) {
  steps(p, enter, t);
  p.sit = ease(7.05, 7.5, t);
  p.full = 1 - ease(3.1, 3.45, t);
  p.sniff = Math.abs(Math.sin(t * 9)) * during(4.5, 5.4, t, 0.2);
  p.nod = 0.3 * during(5.1, 6.1, t, 0.25);
  p.eyes = blink(t, 2.7);
}

function apply(bone, p) {
  const bob = Math.abs(Math.sin(p.gone * 44)) * 0.008 * p.going;
  bone.root.position.set(p.x, 0, p.z);
  bone.root.rotation.y = p.turn;
  bone.body.rotation.x = -0.72 * p.sit;
  // Heavy cheeks make it waddle.
  bone.body.rotation.z = Math.sin(p.gone * 26) * 0.09 * p.going * (0.4 + p.full);
  bone.body.position.y += bob + p.pump * 0.002;
  bone.body.scale.set(1 + p.pump * 0.014, 1 + p.pump * 0.018, 1);
  bone.head.rotation.set(0.6 * p.sit + p.nod + 0.16 * p.wash, p.look, 0);
  bone.nose.scale.setScalar(1 + 0.22 * p.sniff + 0.1 * Math.abs(p.chew));
  bone.nose.position.y += p.sniff * 0.004;
  bone.eyes.scale.y = Math.max(0.12, p.eyes);
  for (const side of ['L', 'R']) bone[`cheek${side}`].scale.set(1 + p.full * 0.85, 1 + p.full * 0.55, 1 + p.full * 0.55);
  p.seeds.forEach((size, i) => bone[`seed${i}`].scale.setScalar(Math.max(0.001, size)));
  // The front paws are on the ground, or up at its face.
  p.hold = p.sit * (1 - p.wash);
  placePaws(bone, p, PAWS, bob);
}

function trunk(detail) {
  const coat = { dark: DEEP, light: GOLD, masks: [{ color: WHITE, w: (x, y, z) => (0.095 - y) * 30 + Math.max(0, z - 0.09) * 6 }] };
  const face = { dark: GOLD, light: GOLD, masks: [{ color: WHITE, w: (x, y) => (0.15 - y) * 30 }] };
  return [
    { name: 'root', pivot: [0, 0, 0] },
    {
      name: 'body', in: 'root', pivot: HIP,
      shapes: [blob({ c: [0, 0.122, -0.035], r: [0.12, 0.11, 0.15], seg: detail.big }, coat)],
      // A stub of a tail.
      details: [blob({ c: [0, 0.105, -0.19], r: [0.022, 0.022, 0.032], seg: detail.tiny }, soft(PINK))],
    },
    {
      name: 'head', in: 'body', pivot: [0, 0.155, 0.072],
      shapes: [blob({ c: [0, 0.172, 0.125], r: [0.095, 0.088, 0.088], seg: detail.big }, face)],
      details: [
        blob({ c: [0, 0.15, 0.198], r: [0.05, 0.036, 0.032], seg: detail.small }, soft(WHITE)),
        ...[-1, 1].flatMap((s) => [
          blob({ c: [s * 0.07, 0.248, 0.095], r: [0.034, 0.038, 0.012], seg: detail.small, rot: [0, s * 0.25, s * -0.3] }, soft(DEEP)),
          blob({ c: [s * 0.069, 0.246, 0.107], r: [0.02, 0.023, 0.004], seg: detail.tiny, rot: [0, s * 0.25, s * -0.3] }, soft(PINK)),
          ...(detail.level ? [0, 1].map((i) => limb([[s * 0.03, 0.155 - i * 0.01, 0.222], [s * 0.12, 0.165 - i * 0.028, 0.215]], 0.003, '#8d7458', detail, 0.6)) : []),
        ]),
      ],
    },
    {
      name: 'nose', in: 'head', pivot: [0, 0.165, 0.228],
      details: [blob({ c: [0, 0.165, 0.228], r: [0.017, 0.012, 0.01], seg: detail.tiny }, '#d9766a')],
    },
    {
      name: 'eyes', in: 'head', pivot: [0, 0.195, 0.198],
      details: [-1, 1].flatMap((s) => [
        blob({ c: [s * 0.05, 0.196, 0.2], r: [0.023, 0.026, 0.018], seg: detail.small }, '#1d1714'),
        blob({ c: [s * 0.054, 0.206, 0.217], r: [0.0075, 0.0075, 0.005], seg: detail.tiny }, '#ffffff'),
      ]),
    },
    ...[['L', 1], ['R', -1]].map(([side, s]) => ({
      name: `cheek${side}`, in: 'head', pivot: [s * 0.055, 0.14, 0.12],
      shapes: [blob({ c: [s * 0.07, 0.134, 0.115], r: [0.038, 0.042, 0.055], seg: detail.mid }, soft('#f6dcb4'))],
    })),
  ];
}

function limbs(detail) {
  const arms = ARMS.map(({ name, hip, foot }) => ({
    name, in: 'body', pivot: hip,
    // No ink: the line would be wider than the arm and cross its face.
    details: [limb([hip, [hip[0] * 1.1, 0.05, 0.092], foot], 0.022, GOLD, detail, 0.55),
      blob({ c: foot, r: [0.022, 0.013, 0.028], seg: detail.tiny }, soft(PINK))],
  }));
  const feet = FEET.map(({ name, at: [x, y, z] }) => ({
    name, in: 'root', pivot: [x, y, z],
    shapes: [blob({ c: [x, 0.015, -0.048], r: [0.028, 0.016, 0.06], seg: detail.tiny }, soft(PINK)),
      blob({ c: [x * 0.95, 0.055, -0.088], r: [0.042, 0.05, 0.062], seg: detail.small }, soft(GOLD))],
  }));
  return [...arms, ...feet];
}

function larder(detail) {
  const { shapes, details } = bank(HOME, detail, { face: '#b8895a', top: '#bfae5c', within: '#443020', rim: '#d6ab78' });
  return [
    {
      name: 'home', pivot: [0, 0, 0],
      shapes: [...shapes, ...tuft([-0.68, 0.42, -0.05], 0.1, detail, '#c7b35a'), ...tuft([-0.38, 0.62, -0.08], 0.12, detail, '#d9c46a'),
        ...tuft([-0.1, 0.44, -0.05], 0.1, detail, '#c7b35a')],
      details: [...details, ...pool(YARD, detail, '#d8b77e', null)],
    },
    ...SEEDS.map(([x, z], i) => {
      const y = 0.022 + (i === 5 ? 0.03 : 0);
      return {
        name: `seed${i}`, pivot: [x, y, z],
        details: [blob({ c: [x, y, z], r: [0.024, 0.018, 0.034], seg: detail.tiny, rot: [0, i * 1.7, 0] }, soft(i % 2 ? '#f0cf6e' : '#c99545'))],
      };
    }),
  ];
}

/** @type {import('./rig.js').Kind} */
export const hamster = {
  long: 7.5,
  sounds: [[0.4, 'step'], [1.45, 'chirp'], [2.35, 'chirp'], [3, 'step'], [4.1, 'step'], [4.8, 'dig'], [5.4, 'step'], [7.2, 'chirp']],
  arrive: {
    long: 7.7,
    from: [1.5, 0, 0.5],
    sounds: [[0.3, 'step'], [1.3, 'step'], [2.5, 'step'], [3.2, 'dig'], [4, 'step'], [5.1, 'step'], [7.4, 'chirp']],
  },
  build: (detail) => [() => trunk(detail), () => limbs(detail), () => larder(detail)],
  moves: () => (bone, { what, t, calm }) => {
    const p = standing();
    const doing = (what === 'act' && t < hamster.long) || (what === 'arrive' && t < hamster.arrive.long) ? what : 'live';
    if (doing === 'act') act(p, t);
    else if (doing === 'arrive') arrive(p, t);
    // Done with a tap or with arriving, it simply sits.
    else if (what === 'live') live(p, t, calm);
    apply(bone, p);
  },
  earth: [HOME],
  clear: [
    { parts: ['armL', 'armR'], of: 'head', c: [0, 0.172, 0.125], r: [0.095, 0.088, 0.088], tip: 0.5, slack: 0.03 },
    { parts: ['footL', 'footR'], of: 'head', c: [0, 0.172, 0.125], r: [0.095, 0.088, 0.088] },
  ],
  feet: ['armL', 'armR', 'footL', 'footR'],
};
