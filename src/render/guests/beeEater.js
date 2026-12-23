/**
 * @file The European bee-eater: chestnut, yellow throat, blue-green below, a
 * black stripe through the eyes, a long bill and two thin feathers past its
 * tail. It sits upright on a branch by its sandy bank, sallies out after a
 * flying insect, beats it on the branch and tosses it down. Here it catches a
 * dragonfly. Its burrow is a round hole in the bank. Sources:
 * docs/progress/K3.md.
 */

import { blob, soft, tube } from '../engine/geo.js';
import { bank, flower, tuft } from './burrow.js';
import { crumbs, spray } from './paws.js';
import { eye, limb } from './shapes.js';
import { arch, blink, during, ease, flight, mix, track } from './tween.js';

const CHESTNUT = '#a3522f';
const GOLD = '#e0a23c';
const YELLOW = '#f8d83a';
const TEAL = '#36a7a0';
const GREEN = '#5f9a52';
const BLACK = '#2a2224';

/** @type {import('./burrow.js').Earth} */
const HOME = {
  outline: [[-0.96, 0], [-0.93, 0.52], [-0.8, 0.8], [-0.5, 0.88], [-0.14, 0.82], [0.0, 0.55], [0.03, 0]],
  hole: { x: -0.48, y: 0.45, wide: 0.135, high: 0.135 }, front: -0.06, deep: 0.45, tunnel: 0.3, taper: 0.78,
};

/** It is drawn this much larger than built, to be seen among the others. */
const BIG = 1.25;
/** Where its feet hold the branch. */
const PERCH = [0.4, 0.44, 0.24];
const FACE = 0.85;
/** Clinging under its hole, and with its head in. */
const RIM = [HOME.hole.x, 0.34, 0.36];
// Only its bill goes in: so it can turn about at any moment.
const IN = [HOME.hole.x, 0.355, 0.24];
const AWAY = Math.PI;

/** The tip of the bill as it flies, away from where it is. */
const TIP = [0, 0.1 * BIG, 0.275 * BIG];
const tipAt = ([x, y, z], turn) => [x + Math.sin(turn) * TIP[2], y + TIP[1], z + Math.cos(turn) * TIP[2]];

/** A sally: up and out, a snap at the top, and back to the branch. `[t, x, y, z]` */
const SALLY = [
  [0, ...PERCH], [0.6, ...PERCH], [1.1, 0.62, 0.75, 0.34], [1.65, 0.5, 0.92, 0.45], [2.3, 0.12, 0.78, 0.45],
  [2.75, 0.18, 0.56, 0.36], [3.1, ...PERCH],
];
const CATCH = 1.65;
const CAUGHT = tipAt([0.5, 0.92, 0.45], -1.35);
/** The dragonfly: it comes by, hangs a moment and darts on, into the bill. */
const DRAGONFLY = [
  [0, 1.45, 1.05, 0.2], [0.55, 0.75, 1.12, 0.5], [0.95, 0.66, 1.08, 0.52], [1.25, 0.36, 1.12, 0.5], [CATCH, ...CAUGHT],
];
const ARRIVE = [
  [0, 1.75, 1.3, 0.55], [0.8, 0.85, 1.05, 0.62], [1.6, 0.1, 0.95, 0.66], [2.2, -0.55, 0.78, 0.55], [2.9, ...RIM],
];
const TO_PERCH = [[5.4, ...RIM], [6, -0.2, 0.62, 0.5], [6.55, 0.3, 0.66, 0.42], [7, ...PERCH]];

/** Everything about how it holds itself, as it sits. */
function standing() {
  return {
    x: PERCH[0], y: PERCH[1], z: PERCH[2], turn: FACE, up: 1, pitch: 0, bank: 0, open: 0, beat: 0, clock: 0,
    nod: 0, look: 0, crane: 0, tail: 0, wingL: 0, breath: 0, eyes: 1, fly: null, held: 0, dust: 0, t: 0,
  };
}

function fly(p, t, way, from, to) {
  const [x, y, z] = flight(t, way);
  Object.assign(p, { x, y, z, clock: t });
  const up = during(from, to, t, 0.34);
  p.up = 1 - up;
  p.open = up;
  // It beats and glides by turns.
  p.beat = up * (0.45 + 0.55 * Math.max(0, Math.sin((t - from) * 5.2)));
}

/** Its day: upright on its branch, its head turning in little jerks. */
function live(p, t, calm) {
  p.breath = Math.sin(t * 2.7);
  if (calm) return;
  const day = t % 15;
  p.eyes = blink(t, 4.2);
  p.look = track(day, [[0, 0], [1.4, 0], [1.55, 0.7], [3, 0.7], [3.15, -0.5], [4.4, -0.5], [4.55, 0], [6, 0], [6.4, 2.05], [8, 2.05], [8.4, 0], [11, 0], [11.15, 0.9], [12.4, 0.9], [12.6, 0]]);
  // Preening: its bill goes through its back feathers.
  const preen = during(6.3, 8.1, day, 0.3);
  // It stretches its neck to reach over its shoulder.
  p.crane = preen * 0.022;
  p.nod = preen * (0.32 + Math.sin(t * 19) * 0.08) - 0.12 * Math.sin(t * 1.3);
  p.tail = Math.sin(t * 7) * 0.16 * during(2, 3, day, 0.2) + Math.sin(t * 1.1) * 0.05;
  // One wing stretched out and folded away.
  p.wingL = during(9.2, 10.8, day, 0.45);
}

function act(p, t) {
  p.eyes = blink(t, 4.2);
  p.look = -0.6 * during(0.1, 0.75, t, 0.2);
  if (t < 3.1) {
    fly(p, t, SALLY, 0.6, 3.1);
    p.turn = track(t, [[0, FACE], [0.55, FACE], [1, 1.35], [1.55, -1.35], [1.8, -1.35], [2.3, -0.5], [2.8, FACE]]);
    p.pitch = -0.35 * during(0.65, 1.6, t, 0.3) + 0.25 * during(1.9, 2.9, t, 0.3);
    p.bank = 0.4 * during(1.6, 2.7, t, 0.4);
  }
  if (t > 0.1 && t < CATCH + 0.12) p.fly = { at: flight(t, DRAGONFLY), much: ease(0.1, 0.35, t) * (1 - ease(CATCH, CATCH + 0.1, t)), t };
  p.held = ease(CATCH - 0.04, CATCH + 0.06, t) * (1 - ease(4.75, 4.9, t));
  // Whack, whack against the branch.
  for (const [at, side] of [[3.25, 1], [3.7, -1]]) {
    const hit = arch(at, at + 0.42, t);
    p.nod += 0.75 * hit;
    p.pitch += 0.55 * hit;
    p.look += side * 0.55 * hit;
  }
  // Up with it, and down it goes.
  const toss = during(4.3, 5.2, t, 0.35);
  p.nod -= 0.8 * toss;
  p.look += Math.sin(t * 23) * 0.45 * during(5.2, 5.8, t, 0.15);
}

function arrive(p, t) {
  p.eyes = blink(t, 4.2);
  if (t < 2.9) {
    fly(p, t, ARRIVE, -0.3, 2.9);
    p.turn = track(t, [[0, -1.75], [1.6, -1.6], [2.3, -2], [2.8, -AWAY]]);
    p.bank = 0.3 * during(1.6, 2.6, t, 0.4);
    p.up = ease(2.4, 2.9, t) * 0.6;
    return;
  }
  // At its hole: pecking the sand loose and kicking it out, then in for a look.
  if (t < 5.4) {
    const go = during(3.95, 5.4, t, 0.45);
    p.x = mix(RIM[0], IN[0], go);
    p.y = mix(RIM[1], IN[1], go);
    p.z = mix(RIM[2], IN[2], go);
    p.turn = -AWAY;
    p.up = mix(0.6, 0.05, go);
    const peck = during(3, 3.9, t, 0.2);
    p.nod = peck * Math.max(0, Math.sin((t - 3) * 14)) * 0.5;
    p.open = 0.25 * during(2.9, 3.9, t, 0.3);
    p.dust = during(3.05, 4.1, t, 0.2);
    p.t = t;
    return;
  }
  fly(p, t, TO_PERCH, 5.4, 7);
  p.turn = track(t, [[5.4, -AWAY], [5.9, -4.6], [6.5, FACE - 2 * AWAY], [7, FACE - 2 * AWAY]]);
  p.up = t < 6.6 ? mix(0.6, 0, ease(5.4, 5.7, t)) : ease(6.6, 7, t);
}

/** The pivot it sits up about: over its feet. */
const HIPS = [0, 0.065, 0];

function apply(bone, p) {
  bone.root.position.set(p.x, p.y, p.z);
  bone.root.rotation.set(0, p.turn, 0);
  bone.root.scale.setScalar(BIG);
  const rot = [p.pitch - p.up * 0.72, 0, p.bank];
  bone.body.position.set(HIPS[0], HIPS[1] + p.breath * 0.002, HIPS[2]);
  bone.body.rotation.set(...rot);
  bone.body.scale.set(1 + p.breath * 0.02, 1 + p.breath * 0.02, 1);
  bone.head.rotation.set(p.nod + p.up * 0.68 - p.pitch * 0.25, p.look, 0);
  bone.head.position.y += p.crane;
  bone.eyes.scale.y = Math.max(0.15, p.eyes);
  bone.held.scale.setScalar(Math.max(0.001, p.held));
  bone.tail.rotation.set(p.tail + p.up * 0.1, 0, 0);
  for (const [side, s] of [['L', 1], ['R', -1]]) {
    const open = Math.max(p.open, side === 'L' ? p.wingL : 0);
    const flap = Math.sin(p.clock * Math.PI * 2 * 3) * 0.6 * p.beat;
    bone[`wing${side}`].rotation.set(0, -s * 1.42 * open, s * flap, 'ZYX');
  }
  // In the air it pulls its feet up under its belly.
  bone.legs.position.set(0, 0.03 * (1 - p.up), 0);
  bone.legs.scale.set(1, 0.45 + 0.55 * p.up, 1);
  const fly3 = p.fly;
  bone.dragonfly.scale.setScalar(Math.max(0.001, fly3?.much ?? 0));
  // Hidden it waits where it comes from, so that going over into a tap does not drag it about.
  const [ax, ay, az] = fly3?.at ?? DRAGONFLY[0].slice(1);
  bone.dragonfly.position.set(ax, ay, az);
  bone.dragonfly.rotation.set(0, -Math.PI / 2, 0);
  for (const [name, s] of [['flapL', 1], ['flapR', -1]]) {
    // Its wings go with it, also when it is gone.
    bone[name].scale.setScalar((fly3?.much ?? 0) > 0.05 ? 1 : 0.001);
    bone[name].rotation.x = s * Math.sin((fly3?.t ?? 0) * 60) * 0.35;
  }
  spray(bone, 'sand', 5, { from: [HOME.hole.x, HOME.hole.y - 0.1, HOME.front + 0.06], to: [HOME.hole.x, 0.02, HOME.front + 0.34], high: 0.06, much: p.dust, t: p.t, rate: 2.4 });
}

function trunk(detail) {
  return [
    { name: 'root', pivot: [0, 0, 0] },
    {
      name: 'body', in: 'root', pivot: HIPS,
      shapes: [blob({ c: [0, 0.102, -0.006], r: [0.064, 0.064, 0.102], seg: detail.big }, soft(TEAL))],
      details: [
        blob({ c: [0, 0.13, -0.02], r: [0.058, 0.043, 0.09], seg: detail.mid }, soft(CHESTNUT)),
        blob({ c: [0, 0.128, -0.07], r: [0.046, 0.038, 0.052], seg: detail.small }, soft(GOLD)),
      ],
    },
    {
      name: 'head', in: 'body', pivot: [0, 0.12, 0.062],
      shapes: [blob({ c: [0, 0.132, 0.1], r: [0.052, 0.052, 0.058], seg: detail.big }, soft(CHESTNUT)),
        limb([[0, 0.128, 0.145], [0, 0.121, 0.21], [0, 0.1, 0.272]], 0.0125, BLACK, detail, 0.3)],
      details: [
        blob({ c: [0, 0.106, 0.118], r: [0.042, 0.03, 0.042], seg: detail.mid }, soft(YELLOW)),
        // The black stripe through its eyes.
        ...[-1, 1].map((s) => blob({ c: [s * 0.044, 0.134, 0.107], r: [0.013, 0.016, 0.052], seg: detail.small }, soft(BLACK))),
      ],
    },
  ];
}

function face(detail) {
  return [
    {
      name: 'eyes', in: 'head', pivot: [0, 0.137, 0.122],
      details: [-1, 1].flatMap((s) => eye({ at: [s * 0.053, 0.138, 0.122], r: 0.016, look: [s, 0.1, 0.35], white: '#b8332c', dark: '#1c1414' }, detail)),
    },
    {
      name: 'held', in: 'head', pivot: [0, 0.1, 0.268],
      details: [
        limb([[-0.055, 0.1, 0.262], [0, 0.102, 0.27], [0.05, 0.096, 0.268]], 0.012, '#3f7fd0', detail, 0.5),
        ...[-1, 1].map((s) => blob({ c: [-0.012, 0.102 + s * 0.028, 0.27], r: [0.014, 0.028, 0.004], seg: detail.tiny }, soft('#d9eef8'))),
      ],
    },
  ];
}

function wings(detail) {
  const point = (v, u) => { v.x *= 1 - Math.max(0, -u.z) * 0.7; };
  return [
    ...[['L', 1], ['R', -1]].map(([side, s]) => ({
      name: `wing${side}`, in: 'body', pivot: [s * 0.045, 0.135, 0.035],
      shapes: [blob({ c: [s * 0.062, 0.125, -0.08], r: [0.031, 0.009, 0.135], seg: detail.mid, rot: [-0.06, s * -0.08, s * -0.75], shape: point }, soft(GREEN))],
      details: [blob({ c: [s * 0.07, 0.13, -0.035], r: [0.025, 0.01, 0.06], seg: detail.tiny, rot: [-0.06, s * -0.08, s * -0.75] }, soft(GOLD))],
    })),
    {
      name: 'tail', in: 'body', pivot: [0, 0.1, -0.09],
      shapes: [blob({ c: [0, 0.098, -0.16], r: [0.031, 0.009, 0.085], seg: detail.small }, soft(GREEN)),
        ...[-1, 1].map((s) => limb([[s * 0.008, 0.096, -0.2], [s * 0.012, 0.092, -0.265], [s * 0.014, 0.088, -0.33]], 0.0065, BLACK, detail, 0.55))],
    },
    {
      name: 'legs', in: 'root', pivot: [0, 0, 0],
      shapes: [-1, 1].map((s) => limb([[s * 0.022, 0.06, -0.005], [s * 0.025, 0.012, 0.004], [s * 0.025, 0.008, 0.03]], 0.009, '#7a5f55', detail, 0.8)),
    },
  ];
}

function insect(detail) {
  const wing = (s) => [0.022, -0.02].map((x) => blob({ c: [x, 0.008, s * 0.052], r: [0.016, 0.004, 0.05], seg: detail.tiny }, soft('#e3f2fb')));
  return [
    {
      name: 'dragonfly', pivot: [0, 0, 0],
      // Built along x, its head forward.
      details: [limb([[0.045, 0, 0], [-0.01, 0, 0], [-0.085, 0, 0]], 0.013, '#3f7fd0', detail, 0.4),
        blob({ c: [0.05, 0.004, 0], r: [0.018, 0.018, 0.02], seg: detail.tiny }, soft('#2f5ea8'))],
    },
    { name: 'flapL', in: 'dragonfly', pivot: [0, 0, 0], details: wing(1) },
    { name: 'flapR', in: 'dragonfly', pivot: [0, 0, 0], details: wing(-1) },
    ...crumbs('sand', 5, 0.017, '#e2b978', detail),
  ];
}

function sandBank(detail) {
  const { shapes, details } = bank(HOME, detail, { face: '#dfae6c', top: '#90b765', within: '#76502f', rim: '#eeca92' });
  const bark = soft('#8d6a4c');
  const stick = (path, thick) => tube({ path, steps: path.length * (detail.level ? 2 : 1), sides: detail.level ? 6 : 4, radius: (t) => thick * (1 - 0.35 * t), color: (t, theta, out) => out.set(bark.light).multiplyScalar(0.86) });
  const [x, y, z] = PERCH;
  // The doors of its neighbours.
  const doors = [[-0.74, 0.64], [-0.23, 0.66], [-0.22, 0.2]].slice(0, detail.level ? 3 : 2).flatMap(([dx, dy]) => [
    blob({ c: [dx, dy, HOME.front + 0.004], r: [0.066, 0.058, 0.006], seg: detail.tiny }, soft('#eeca92')),
    blob({ c: [dx, dy, HOME.front + 0.009], r: [0.05, 0.043, 0.006], seg: detail.tiny }, soft('#76502f')),
  ]);
  return [{
    name: 'home', pivot: [0, 0, 0],
    shapes: [...shapes,
      // A dead branch to sit and watch from.
      stick([[0.68, 0, 0.14], [0.66, 0.22, 0.17], [0.6, y - 0.028, z - 0.005], [0.4, y - 0.025, z], [0.16, y - 0.015, z + 0.01]], 0.038),
      // Where there is room to draw it: a side twig, grass and a flower.
      ...(detail.level ? [
        stick([[0.65, 0.3, 0.17], [0.78, 0.44, 0.14], [0.86, 0.55, 0.14]], 0.02),
        ...tuft([-0.72, 0.8, -0.14], 0.08, detail), ...flower([x + 0.42, 0, 0.1], 0.055, detail, '#c57fd6'),
      ] : []),
      ...(detail.level ? tuft([-0.26, 0.84, -0.14], 0.09, detail) : [])],
    details: [...details, ...doors],
  }];
}

/** @type {import('./rig.js').Kind} */
export const beeEater = {
  long: 6,
  sounds: [[0.2, 'chirp'], [0.65, 'flutter'], [1.65, 'hop'], [2.5, 'flutter'], [3.45, 'step'], [3.9, 'step'], [5.2, 'chirp']],
  arrive: {
    long: 7.4,
    from: [ARRIVE[0][1], ARRIVE[0][2], ARRIVE[0][3]],
    sounds: [[0.2, 'flutter'], [1.4, 'flutter'], [3.1, 'dig'], [5.6, 'flutter'], [7.1, 'chirp']],
  },
  build: (detail) => [() => trunk(detail), () => face(detail), () => wings(detail), () => insect(detail), () => sandBank(detail)],
  moves: () => (bone, { what, t, calm }) => {
    const p = standing();
    if (what === 'act' && t < beeEater.long) act(p, t);
    else if (what === 'arrive' && t < beeEater.arrive.long) arrive(p, t);
    else live(p, what === 'live' ? t : 0, calm);
    apply(bone, p);
  },
  earth: [HOME],
  clear: [
    { parts: ['wingL', 'wingR'], of: 'body', c: [0, 0.102, -0.006], r: [0.064, 0.064, 0.102], tip: 0.45, slack: 0.03 },
    // Not through the branch it sits on.
    { parts: ['body', 'tail', 'head'], c: [PERCH[0], PERCH[1] - 0.025, PERCH[2]], r: [0.1, 0.03, 0.03], slack: 0.012 },
  ],
};
