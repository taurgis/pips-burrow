/**
 * @file The water vole: round, glossy brown and blunt nosed, with ears that
 * hardly show and a furry tail. It burrows into a grassy bank by the water and
 * sits up to nibble a stem that it holds in its paws. At a tap it plops in,
 * paddles with its head and back showing, climbs out and shakes itself dry.
 * Sources: docs/progress/K1.md.
 */

import { blob, soft, tube } from '../engine/geo.js';
import { bank, dome, pool, tuft } from './burrow.js';
import { reach, walker } from './gait.js';
import { limb } from './shapes.js';
import { arch, blink, during, ease, fidget, flight, mix, track } from './tween.js';

const FUR = '#7a5238';
const PALE = '#b48a63';
const DARK = '#4a3224';
const PAW = '#c9967a';

/** @type {import('./burrow.js').Earth} */
const HOME = {
  outline: dome(-0.36, 0.42, 0.66), hole: { x: -0.36, y: 0, wide: 0.21, high: 0.36 },
  front: -0.02, deep: 0.72, tunnel: 0.55, taper: 0.66,
};
const POOL = { x: 0.53, z: 0.5, rx: 0.51, rz: 0.36 };

/** The front paws hang on the body, the hind feet stand by themselves. */
const ARMS = [['L', 1], ['R', -1]].map(([side, s]) => ({ name: `arm${side}`, hip: [s * 0.062, 0.1, 0.075], foot: [s * 0.075, 0.012, 0.125] }));
const FEET = [['L', 1], ['R', -1]].map(([side, s]) => ({ name: `foot${side}`, at: [s * 0.095, -0.075], x: s * 0.095 }));

const SIT = [-0.08, 0.36];
const EDGE = [0.09, 0.44];
const DOOR = [HOME.hole.x, 0.3];
const INSIDE = -0.05;
const OUT = [HOME.hole.x + 0.05, 0.45];
const FACE = 0.5;
const TURN = Math.PI * 2;

const walks = (list) => walker({
  stride: 0.14, duty: 0.6, lift: 0.04, perRadian: 0.14,
  feet: {
    armL: { at: [0.075, 0.125], phase: 0 }, footR: { at: [-0.095, -0.075], phase: 0 },
    armR: { at: [-0.075, 0.125], phase: 0.5 }, footL: { at: [0.095, -0.075], phase: 0.5 },
  },
}, list);
const place = ([x, z], turn) => ({ x, z, turn });

const down = walks([{ from: 0.45, to: 1.15, way: [place(SIT, FACE), place(EDGE, 1.15)] }]);
const back = walks([{ from: 5.05, to: 5.95, way: [place(EDGE, 4.6), place(SIT, FACE + TURN)] }]);
/** In the water and out: `[t, x, y, z]`. */
const PADDLE = [
  [1.15, EDGE[0], 0, EDGE[1]], [1.35, 0.2, 0.1, 0.43], [1.6, 0.33, -0.1, 0.47], [2.2, 0.62, -0.09, 0.58],
  [2.75, 0.7, -0.09, 0.5], [3.3, 0.55, -0.09, 0.45], [3.8, 0.36, -0.09, 0.45], [4.05, 0.2, 0.12, 0.44], [4.3, EDGE[0], 0, EDGE[1]],
];

const ashore = walks([{ from: 0, to: 0.95, way: [place([1.55, 0.55], -1.57), place([1.07, 0.52], -1.57)] }]);
const enter = walks([
  { from: 4.25, to: 5.8, way: [place(EDGE, -1.62), place(DOOR, -Math.PI), place([DOOR[0], INSIDE], -Math.PI)] },
  { from: 5.95, to: 6.75, way: [place([DOOR[0], INSIDE], Math.PI), place(OUT, Math.PI)] },
  { from: 6.75, to: 7.8, way: [place(OUT, Math.PI), place(SIT, FACE)] },
]);
const CROSS = [
  [0.95, 1.07, 0, 0.52], [1.2, 0.93, 0.1, 0.52], [1.45, 0.78, -0.1, 0.52], [2.1, 0.55, -0.09, 0.55],
  [2.9, 0.34, -0.09, 0.45], [3.6, 0.36, -0.09, 0.44], [3.85, 0.2, 0.12, 0.44], [4.1, EDGE[0], 0, EDGE[1]],
];

/** Everything about how it holds itself, sitting at home. */
function standing() {
  return {
    x: SIT[0], y: 0, z: SIT[1], turn: FACE, sit: 1, going: 0, gone: 0, feet: null, hold: 1, wash: 0,
    chew: 0, nod: 0, look: 0, sway: 0, shake: 0, eyes: 1, stem: 1, pump: 0, clock: 0, wet: 0,
  };
}

/** Seconds of one stem. */
const MEAL = 13;

/** Its day: nibbling, a sniff, a wash. */
function live(p, t, calm) {
  p.pump = Math.sin(t * 3) * 0.5;
  p.stem = 1;
  if (calm) return;
  p.clock = t;
  p.eyes = blink(t, 1.9);
  p.sway = Math.sin(t * 0.8) * 0.3;
  // The stem gets shorter, and there is a new one when it is gone.
  const meal = (t % MEAL) / MEAL;
  p.stem = mix(1, 0.3, ease(0.05, 0.82, meal)) * (1 - ease(0.84, 0.88, meal)) + ease(0.9, 0.96, meal);
  const { what, much, t: into, side } = fidget(t, 1.9, [['wash', 0.26], ['sniff', 0.3]], 4.2);
  const washing = what === 'wash' ? much : 0;
  const sniffing = what === 'sniff' ? much : 0;
  p.wash = washing;
  p.stem *= 1 - ease(0, 0.4, washing);
  p.hold = 1 - 0.55 * sniffing;
  p.chew = Math.sin(t * 21) * (1 - washing) * (1 - sniffing);
  p.nod = -0.25 * sniffing + Math.sin(into * 17) * 0.05 * sniffing;
  p.look = side * 0.45 * sniffing;
}

function paddle(p, t, way, inAt, outAt) {
  const [x, y, z] = flight(t, way);
  Object.assign(p, { x, y, z, clock: t });
  p.wet = during(inAt, outAt, t, 0.25);
  p.y += Math.sin(t * 9) * 0.006 * p.wet;
}

function act(p, t) {
  p.clock = t;
  p.sit = 1 - ease(0, 0.45, t) + ease(5.95, 6.4, t);
  p.hold = p.sit;
  p.stem = 1 - ease(0, 0.2, t) + ease(6.2, 6.4, t);
  if (t < 1.15) Object.assign(p, down(t));
  else if (t < 4.3) paddle(p, t, PADDLE, 1.3, 4.15);
  else Object.assign(p, back(t));
  if (t >= 1.15 && t < 5.05) p.turn = track(t, [[1.15, 1.15], [1.6, 1.2], [2.2, 1.5], [2.75, 3.1], [3.3, 4.5], [3.9, 4.7], [4.4, 4.6]]);
  p.shake = during(4.35, 5.05, t, 0.15);
  p.nod = -0.2 * p.wet;
  p.eyes = blink(t, 1.9) * (1 - 0.85 * p.shake);
}

function arrive(p, t) {
  p.clock = t;
  p.sit = ease(7.6, 7.99, t);
  p.hold = p.sit;
  p.stem = ease(7.8, 7.99, t);
  if (t < 0.95) Object.assign(p, ashore(t));
  else if (t < 4.1) {
    paddle(p, t, CROSS, 1.1, 3.95);
    p.turn = track(t, [[0.95, -1.57], [2.1, -1.4], [2.9, -2], [3.6, -1.75], [4.1, -1.62]]);
  } else Object.assign(p, enter(t));
  p.shake = during(3.95, 4.5, t, 0.12);
  p.nod = -0.2 * p.wet + 0.25 * during(5.3, 6.2, t, 0.25);
  p.eyes = blink(t, 1.9) * (1 - 0.85 * p.shake);
}

const HIP = [0, 0.085, -0.1];

function apply(bone, p) {
  const bob = Math.abs(Math.sin(p.gone * 38)) * 0.008 * p.going;
  bone.root.position.set(p.x, p.y, p.z);
  bone.root.rotation.y = p.turn;
  bone.body.rotation.x = -0.72 * p.sit;
  bone.body.rotation.z = Math.sin(p.clock * 34) * 0.22 * p.shake;
  bone.body.position.y += bob + p.pump * 0.002;
  bone.body.scale.set(1 + p.pump * 0.012, 1 + p.pump * 0.016, 1);
  bone.head.rotation.set(0.58 * p.sit + p.nod + 0.04 * Math.abs(p.chew) + 0.18 * p.wash, p.look, -Math.sin(p.clock * 34 + 0.6) * 0.3 * p.shake);
  bone.jaw.position.y -= Math.abs(p.chew) * 0.007;
  bone.nose.scale.setScalar(1 + 0.12 * Math.abs(p.chew));
  bone.eyes.scale.y = Math.max(0.12, p.eyes);
  bone.tail.rotation.y = p.sway * 0.4 + Math.sin(p.clock * 7) * 0.25 * (p.going + p.wet);
  // In the water it floats up behind it.
  bone.tail.rotation.x = 0.75 * ease(-0.02, 0.06, -p.y);
  bone.stem.scale.setScalar(Math.max(0.001, ease(0, 0.25, p.stem)));
  bone.stem.scale.y = Math.max(0.001, p.stem);
  // It hangs straight down, however it sits.
  bone.stem.rotation.x = 0.14 * p.sit;
  for (const [i, { name, hip, foot }] of ARMS.entries()) {
    const s = i ? -1 : 1;
    const out = p.feet?.[name] ?? [0, 0, 0];
    const stroke = Math.sin(p.clock * 13 + i * Math.PI) * p.wet;
    // Its paws stay where they are while the rest of it shakes: undo the shake.
    const [c, n] = [Math.cos(bone.body.rotation.z), Math.sin(bone.body.rotation.z)];
    const [rx, ry] = [foot[0] + out[0], foot[1] + out[1] - bob - HIP[1]];
    const to = [rx * c + ry * n, ry * c - rx * n + HIP[1], foot[2] + out[2] + stroke * 0.05];
    // Up to its mouth with the stem, or round and round over its nose.
    const up = [s * 0.022, 0.118 + p.chew * 0.004, 0.235];
    const rub = Math.sin(p.clock * 11);
    const face = [s * 0.05, 0.165 + 0.04 * rub, 0.245 - 0.012 * rub];
    for (let k = 0; k < 3; k += 1) to[k] = mix(mix(to[k], up[k], p.hold), face[k], p.wash);
    reach(bone[name], hip, foot, hip, to, HIP);
  }
  for (const { name, x } of FEET) {
    const out = p.feet?.[name] ?? [0, 0, 0];
    bone[name].position.set(x + out[0], 0.014 + out[1], -0.075 + out[2]);
  }
}

function trunk(detail) {
  const coat = { dark: DARK, light: FUR, masks: [{ color: PALE, w: (x, y) => (0.085 - y) * 25 }] };
  return [
    { name: 'root', pivot: [0, 0, 0] },
    {
      name: 'body', in: 'root', pivot: HIP,
      shapes: [blob({ c: [0, 0.128, -0.035], r: [0.115, 0.108, 0.165], seg: detail.big }, coat)],
    },
    {
      name: 'head', in: 'body', pivot: [0, 0.165, 0.08],
      shapes: [blob({ c: [0, 0.185, 0.14], r: [0.092, 0.086, 0.092], seg: detail.big }, coat)],
      details: [
        // A blunt nose.
        blob({ c: [0, 0.163, 0.21], r: [0.05, 0.036, 0.036], seg: detail.mid }, soft('#8a6244')),
        ...[-1, 1].flatMap((s) => [
          blob({ c: [s * 0.072, 0.247, 0.112], r: [0.025, 0.025, 0.012], seg: detail.tiny }, soft('#5d3f2c')),
          ...(detail.level ? [0, 1].map((i) => limb([[s * 0.03, 0.17 - i * 0.012, 0.243], [s * 0.115, 0.178 - i * 0.03, 0.238]], 0.0035, '#2f251f', detail, 0.6)) : []),
        ]),
      ],
    },
    {
      name: 'nose', in: 'head', pivot: [0, 0.185, 0.248],
      details: [blob({ c: [0, 0.185, 0.248], r: [0.02, 0.015, 0.012], seg: detail.tiny }, '#3a2b25')],
    },
    {
      name: 'jaw', in: 'head', pivot: [0, 0.14, 0.22],
      details: [
        blob({ c: [0, 0.129, 0.212], r: [0.032, 0.016, 0.03], seg: detail.tiny }, soft(PALE)),
        blob({ c: [0, 0.141, 0.239], r: [0.014, 0.014, 0.006], seg: detail.tiny }, '#e8913d'),
      ],
    },
    {
      name: 'eyes', in: 'head', pivot: [0, 0.215, 0.2],
      details: [-1, 1].flatMap((s) => [
        blob({ c: [s * 0.053, 0.214, 0.209], r: [0.019, 0.02, 0.016], seg: detail.small }, '#1d1714'),
        blob({ c: [s * 0.056, 0.222, 0.224], r: [0.006, 0.006, 0.005], seg: detail.tiny }, '#ffffff'),
      ]),
    },
  ];
}

function limbs(detail) {
  const arms = ARMS.map(({ name, hip, foot }) => ({
    name, in: 'body', pivot: hip,
    // No ink: the line would be wider than the arm and cross its face.
    details: [limb([hip, [hip[0] * 1.1, 0.055, 0.095], foot], 0.024, FUR, detail, 0.55),
      blob({ c: foot, r: [0.022, 0.013, 0.027], seg: detail.tiny }, soft(PAW))],
  }));
  const feet = FEET.map(({ name, x }) => ({
    name, in: 'root', pivot: [x, 0.014, -0.075],
    shapes: [blob({ c: [x, 0.015, -0.055], r: [0.03, 0.016, 0.062], seg: detail.tiny }, soft(PAW)),
      blob({ c: [x * 0.95, 0.055, -0.095], r: [0.042, 0.05, 0.062], seg: detail.small }, soft(FUR))],
  }));
  const tail = {
    name: 'tail', in: 'root', pivot: [0, 0.09, -0.17],
    shapes: [tube({
      path: [[0, 0.1, -0.17], [0, 0.04, -0.24], [0.015, 0.02, -0.31], [0.055, 0.018, -0.36]], steps: detail.level ? 6 : 3, sides: detail.level ? 5 : 3,
      radius: (t) => 0.026 - 0.014 * t, color: (t, theta, out) => out.set(DARK),
    })],
  };
  const stem = {
    name: 'stem', in: 'head', pivot: [0, 0.14, 0.25],
    details: [
      limb([[0, 0.147, 0.255], [0.006, 0.07, 0.268], [0.012, -0.01, 0.262]], 0.009, '#86b64b', detail, 0.8),
      blob({ c: [0.03, 0.02, 0.263], r: [0.028, 0.008, 0.008], seg: detail.tiny, rot: [0, 0, 0.6] }, soft('#9cc85c')),
    ],
  };
  return [...arms, ...feet, tail, stem];
}

/** The bank, the water with its reeds, and the stems it has nibbled. */
function riverside(detail) {
  const { shapes, details } = bank(HOME, detail, { face: '#9a7350', top: '#79ad55', within: '#3f2d1f', rim: '#b08a62' });
  const reed = (x, z, high) => [
    tube({ path: [[x, 0, z], [x + 0.02, high * 0.55, z], [x + 0.05, high, z]], steps: 3, sides: 4, radius: () => 0.012, color: (t, theta, out) => out.set('#5f8f3f') }),
    blob({ c: [x + 0.055, high + 0.04, z], r: [0.022, 0.065, 0.022], seg: detail.tiny }, soft('#8a5a36')),
  ];
  const lawn = [[-0.7, 0.2], [-0.72, 0.34], [-0.62, 0.3], [-0.1, 0.06]].map(([x, z]) => (
    limb([[x, 0, z], [x + 0.012, 0.055, z]], 0.012, '#a9cc66', detail, 0.9)
  ));
  const drop = (name) => ({ name, pivot: [0, 0, 0], details: detail.level ? [blob({ c: [0, 0, 0], r: [0.022, 0.028, 0.022], seg: detail.tiny }, soft('#bfe4f7'))] : [] });
  const n = 14;
  const ring = Array.from({ length: n + 1 }, (_, i) => [Math.cos((i / n) * Math.PI * 2) * 0.17, 0.016, Math.sin((i / n) * Math.PI * 2) * 0.17]);
  return [
    {
      name: 'home', pivot: [0, 0, 0],
      shapes: [...shapes, ...tuft([-0.6, 0.47, -0.05], 0.1, detail), ...tuft([-0.36, 0.64, -0.08], 0.11, detail), ...tuft([-0.1, 0.46, -0.05], 0.1, detail),
        ...reed(0.9, 0.32, 0.46), ...reed(0.99, 0.5, 0.3)],
      details: [...details, ...pool(POOL, detail), ...(detail.level ? lawn : [])],
    },
    {
      name: 'ripple', pivot: [0, 0, 0],
      details: detail.level ? [tube({ path: ring, steps: n, sides: 3, radius: () => 0.009, color: (t, theta, out) => out.set('#d8eefb') })] : [],
    },
    ...[0, 1, 2, 3, 4].map((i) => drop(`drop${i}`)),
  ];
}

/** Rings on the water round it, and drops where it goes in, comes out and shakes. */
function water(bone, p, doing, t) {
  bone.ripple.position.set(p.x, 0, p.z);
  const beat = (t * 1.6) % 1;
  bone.ripple.scale.setScalar(p.wet > 0.02 ? Math.max(0.001, p.wet * (0.75 + 0.55 * beat) * (1 - ease(0.8, 1, beat))) : 0.001);
  const splashes = doing === 'act' ? [1.55, 4.05] : doing === 'arrive' ? [1.4, 3.85] : [];
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * TURN + 0.5;
    const drop = bone[`drop${i}`];
    drop.scale.setScalar(0.001);
    for (const at of splashes) {
      const u = (t - at) / 0.5;
      if (u <= 0 || u >= 1) continue;
      drop.position.set(p.x + Math.cos(a) * (0.1 + 0.2 * u), 0.03 + 0.9 * u * (1 - u), p.z + Math.sin(a) * (0.1 + 0.14 * u));
      drop.scale.setScalar(arch(0, 1, u));
    }
    const u = ((t * 2.6 + i * 0.37) % 1);
    if (p.shake > 0.5) {
      drop.position.set(p.x + Math.cos(a) * (0.13 + 0.14 * u), 0.14 + 0.3 * u * (0.8 - u), p.z + Math.sin(a) * (0.13 + 0.14 * u));
      drop.scale.setScalar(arch(0, 1, u) * 0.7);
    }
  }
}

/** @type {import('./rig.js').Kind} */
export const waterVole = {
  long: 6.5,
  sounds: [[0.5, 'step'], [1.55, 'splash'], [4.05, 'splash'], [4.45, 'flutter'], [5.3, 'step'], [6.3, 'chirp']],
  arrive: {
    long: 8,
    from: [1.55, 0, 0.55],
    sounds: [[0.2, 'step'], [1.4, 'splash'], [3.85, 'splash'], [4, 'flutter'], [5, 'step'], [7, 'step'], [7.8, 'chirp']],
  },
  build: (detail) => [() => trunk(detail), () => limbs(detail), () => riverside(detail)],
  moves: () => (bone, { what, t, calm }) => {
    const p = standing();
    const doing = (what === 'act' && t < waterVole.long) || (what === 'arrive' && t < waterVole.arrive.long) ? what : 'live';
    if (doing === 'act') act(p, t);
    else if (doing === 'arrive') arrive(p, t);
    // Done with a tap or with arriving, it simply sits.
    else if (what === 'live') live(p, t, calm);
    apply(bone, p);
    water(bone, p, doing, t);
  },
  earth: [HOME],
  water: [POOL],
  clear: [
    { parts: ['armL', 'armR'], of: 'head', c: [0, 0.185, 0.14], r: [0.092, 0.086, 0.092], tip: 0.5, slack: 0.03 },
    { parts: ['footL', 'footR'], of: 'head', c: [0, 0.185, 0.14], r: [0.092, 0.086, 0.092] },
  ],
  feet: ['armL', 'armR', 'footL', 'footR'],
};
