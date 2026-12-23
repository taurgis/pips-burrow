/**
 * @file The kingfisher: bright blue and orange, with a long dagger of a bill. It
 * digs its tunnel in a steep bank over the water and sits on a branch beside it,
 * bobbing its head to judge how deep the fish are. At a tap it plunges in, comes
 * back with a fish, beats it on the branch and swallows it head first.
 * Sources: docs/progress/K1.md.
 */

import { blob, soft, tube } from '../engine/geo.js';
import { apply, limbs, standing, trunk, BILL_BASE } from './bird.js';
import { bank, pool, tuft } from './burrow.js';
import { arch, blink, during, ease, fidget, flight, mix, track } from './tween.js';

/** @type {import('./bird.js').Look} */
const look = {
  back: '#1784c4', belly: '#f4913a', head: '#1d93c8', throat: '#fdf6ea', stripe: '#4be0ea',
  cheek: '#f4913a', patch: '#fdf6ea', wing: '#146ea8', feet: '#e8553d',
  bill: { long: 0.17, thick: 0.026, colour: '#2f333b' }, wingLong: 0.17, tailLong: 0.06,
};

const BANK = {
  outline: [[-0.72, 0], [-0.65, 0.4], [-0.68, 0.7], [-0.57, 0.97], [-0.36, 1.07], [-0.18, 1.02], [-0.04, 1.09], [0.06, 0.9], [0.04, 0.55], [0.11, 0]],
  hole: { x: -0.29, y: 0.69, wide: 0.175, high: 0.175 },
  front: -0.1, deep: 0.62, tunnel: 0.45, taper: 0.8,
};
const POOL = { x: 0.48, z: 0.61, rx: 0.46, rz: 0.42 };
/** Its feet on the branch. */
const PERCH = [0.32, 0.505, 0.14];
/** Its feet on the lip of its hole. */
const LIP = [-0.29, 0.52, -0.065];
/** A little larger than the numbers of bird.js, so that it reads on a small screen. */
const SIZE = 1.25;
const REST_TURN = 0.5;
/** Facing along the branch, to beat a fish on it. */
const ALONG = 1;

/** Seconds of its day. */
function live(p, t, calm) {
  p.dip = Math.sin(t * 2.4) * 0.05;
  if (calm) return;
  p.eyes = blink(t, 0.7);
  p.yaw = Math.sin(t * 0.63) * 0.5;
  p.nod = Math.sin(t * 0.41) * 0.1;
  const { what, much, t: into, side } = fidget(t, 0.7, [['bob', 0.34], ['peer', 0.3], ['flick', 0.2]], 4);
  if (what === 'bob') p.dip += Math.abs(Math.sin(into * 7)) * 0.55 * much;
  if (what === 'peer') {
    p.nod = mix(p.nod, 0.62, much);
    p.yaw = mix(p.yaw, side * 0.25, much);
    p.bow = 0.22 * much;
  }
  if (what === 'flick') p.tail = Math.sin(into * 13) * 0.45 * much;
}

/** Perch, above the water, in and under, out and back to the perch. */
const DIVE = [
  [0, ...PERCH], [0.85, ...PERCH], [1.25, 0.4, 0.88, 0.4], [1.55, 0.46, 0.55, 0.56], [1.9, 0.43, -0.32, 0.6],
  [2.45, 0.43, -0.32, 0.6], [2.82, 0.45, 0.42, 0.58], [3.25, 0.4, 0.76, 0.36], [3.85, ...PERCH],
];
const ARRIVE = [[0, 1.75, 1.3, 0.95], [0.75, 0.55, 0.82, 0.75], [1.35, -0.25, 0.62, 0.42], [1.85, ...LIP], [3.05, ...LIP], [3.5, -0.29, 0.62, 0.3], [4, 0.02, 0.9, 0.34], [4.65, ...PERCH]];

/** Seconds at which the fish is beaten on the branch. */
const WHACKS = [4.4, 4.75];

function act(p, t) {
  [p.x, p.y, p.z] = flight(t, DIVE);
  // It comes back the way it has to face, and turns round on the branch.
  p.turn = track(t, [[0.85, REST_TURN], [1.25, 0.85], [1.95, 0.85], [2.55, 3.4], [3.6, 3.4], [4.15, ALONG], [5.2, ALONG], [5.75, REST_TURN]]);
  // Nose down to dive, nose up to come out.
  p.pitch = track(t, [[0.85, 0], [1.2, 0.5], [1.55, 1.55], [1.9, 1.55], [2.5, -0.75], [2.95, -0.55], [3.35, 0.25], [3.75, 0]]);
  p.open = track(t, [[0.6, 0], [1.12, 1], [1.4, 1], [1.66, 0], [2.48, 0], [2.95, 1], [3.45, 1], [3.95, 0]]);
  p.flap = Math.sin(t * Math.PI * 2 * 3.2) * 0.38 * (during(0.85, 1.45, t, 0.3) + during(2.65, 3.75, t, 0.3));
  // It looks and bobs before it goes.
  p.nod = 0.6 * during(0.05, 0.95, t, 0.25);
  p.dip = Math.abs(Math.sin(t * 8)) * 0.6 * during(0.1, 0.85, t, 0.15);
  // Two good knocks on the branch.
  for (const at of WHACKS) {
    const k = arch(at - 0.26, at + 0.13, t);
    p.bow += 0.9 * k;
    p.nod += 0.4 * k;
  }
  p.yaw = 0.35 * Math.sin(t * 18) * during(4.2, 4.9, t, 0.1);
  // Head up, and down it goes.
  const gulp = during(4.9, 5.7, t, 0.25);
  p.nod = mix(p.nod, -0.95, gulp);
  p.jaw = 0.8 * during(4.95, 5.5, t, 0.15) + 0.14 * during(2.3, 4.95, t, 0.1);
  p.eyes = blink(t, 0.7) * (1 - 0.8 * arch(5.35, 5.65, t));
}

/** Arriving: down to the hole, a look in and some digging, then over to the branch. */
function come(p, t) {
  [p.x, p.y, p.z] = flight(t, ARRIVE);
  // Out backwards first: there is no room to turn at the hole.
  p.turn = track(t, [[0.5, -1.75], [1.35, -Math.PI], [3.5, -Math.PI], [4.15, -Math.PI * 2 + 0.9], [4.7, -Math.PI * 2 + REST_TURN]]);
  p.open = track(t, [[0, 1], [1.5, 1], [1.85, 0], [3.15, 0], [3.5, 1], [4.2, 1], [4.65, 0]]);
  p.flap = Math.sin(t * Math.PI * 2 * 3.2) * 0.38 * (during(-0.3, 1.75, t, 0.25) + during(3.2, 4.4, t, 0.25));
  const dig = during(1.75, 3.05, t, 0.25);
  // Nose down before it reaches the bank, or its head would not fit the hole.
  p.pitch = 0.58 * during(0.85, 3.8, t, 0.5);
  p.nod = (0.05 + Math.abs(Math.sin(t * 11)) * 0.22) * dig;
  p.eyes = blink(t, 0.7);
}

/** Water thrown up where it goes in and out, and earth from the digging. */
function bits(bone, p, what, t) {
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2 + 0.4;
    const drop = bone[`drop${i}`];
    drop.scale.setScalar(0.001);
    for (const at of [1.68, 2.62]) {
      const u = (t - at) / 0.55;
      if (what !== 'act' || u <= 0 || u >= 1) continue;
      drop.position.set(0.5 + Math.cos(a) * 0.26 * u, -0.02 + 1.3 * u * (1 - u), 0.64 + Math.sin(a) * 0.2 * u);
      drop.scale.setScalar(Math.sin(Math.PI * u));
    }
  }
  for (let i = 0; i < 3; i += 1) {
    const crumb = bone[`crumb${i}`];
    crumb.scale.setScalar(0.001);
    const u = ((t - 2.05 - i * 0.13) % 0.42) / 0.4;
    if (what !== 'arrive' || t < 2.05 + i * 0.13 || t > 3 || u >= 1) continue;
    crumb.position.set(LIP[0] + (i - 1) * 0.07 * (1 + u), 0.54 - 0.45 * u * u + 0.12 * u, LIP[2] + 0.05 + 0.2 * u);
    crumb.scale.setScalar(1);
  }
}

function fish(detail) {
  const [x, y, z] = [0, BILL_BASE[1] - 0.012, BILL_BASE[2] + 0.13];
  return {
    name: 'fish', in: 'head', pivot: [x, y, z],
    details: [
      blob({ c: [x, y, z], r: [0.065, 0.024, 0.017], seg: detail.small }, soft('#cfdde6')),
      blob({ c: [x - 0.075, y, z], r: [0.022, 0.03, 0.007], seg: detail.tiny }, soft('#8fa9bd')),
      blob({ c: [x + 0.04, y + 0.008, z + 0.014], r: [0.008, 0.008, 0.005], seg: detail.tiny }, '#1d2226'),
    ],
  };
}

/** The turf that hangs over the edge of the bank. */
function turf(detail) {
  return (detail.level ? [[-0.56, 0.95, 0.1], [-0.4, 1.02, 0.14], [-0.21, 1.01, 0.13], [-0.05, 1.03, 0.11]] : []).map(([x, y, r]) => (
    blob({ c: [x, y, -0.108], r: [r, r * 0.42, 0.035], seg: detail.tiny }, soft('#8db562'))
  ));
}

function place(detail) {
  const { shapes, details } = bank(BANK, detail, { face: '#b5825a', top: '#8db562', within: '#4b3527', rim: '#a9744c' });
  return [{
    name: 'home', pivot: [0, 0, 0],
    shapes: [...shapes, ...tuft([-0.5, 1.0, -0.11], 0.1, detail), ...tuft([-0.3, 1.06, -0.11], 0.08, detail), ...tuft([-0.06, 1.07, -0.11], 0.09, detail), ...turf(detail)],
    details: [
      ...details,
      // A darker layer of earth and a few stones, so that it is a bank.
      ...(detail.level ? [[-0.5, 0.33, 0.1], [-0.2, 0.3, 0.19], [-0.45, 0.93, 0.06], [-0.05, 0.86, 0.045]] : []).map(([x, y, r]) => blob({ c: [x, y, -0.102], r: [r, r * 0.3, 0.008], seg: detail.tiny }, soft('#9a6a46'))),
    ],
  }];
}

/** Its branch, the water with its reeds, and what flies about. */
function waterside(detail) {
  const branch = tube({
    path: [[-0.02, 0.4, -0.1], [0.18, 0.46, 0.04], [0.34, 0.478, 0.15], [0.54, 0.5, 0.27]], steps: detail.level ? 7 : 4, sides: 5,
    radius: (t) => 0.03 - 0.012 * t, color: (t, theta, out) => out.set('#7c5a3a'),
  });
  const reed = (x, z, high) => [
    tube({ path: [[x, 0, z], [x + 0.02, high * 0.55, z], [x + 0.06, high, z]], steps: 3, sides: 4, radius: () => 0.012, color: (t, theta, out) => out.set('#6f9a48') }),
    blob({ c: [x + 0.065, high + 0.04, z], r: [0.022, 0.065, 0.022], seg: detail.tiny }, soft('#8a5a36')),
  ];
  const drop = (name) => ({ name, pivot: [0, 0, 0], details: [blob({ c: [0, 0, 0], r: [0.025, 0.032, 0.025], seg: detail.tiny }, soft('#bfe4f7'))] });
  const crumb = (name) => ({ name, pivot: [0, 0, 0], details: [blob({ c: [0, 0, 0], r: [0.022, 0.018, 0.022], seg: detail.tiny }, soft('#a87a52'))] });
  return [
    { name: 'water', pivot: [0, 0, 0], shapes: [branch, ...reed(0.85, 0.34, 0.44), ...reed(0.93, 0.52, 0.3)], details: pool(POOL, detail) },
    ...[0, 1, 2, 3, 4, 5].map((i) => drop(`drop${i}`)),
    ...[0, 1, 2].map((i) => crumb(`crumb${i}`)),
  ];
}

/** @type {import('./rig.js').Kind} */
export const kingfisher = {
  long: 6.4,
  sounds: [[0.3, 'chirp'], [1.0, 'flutter'], [1.68, 'splash'], [2.62, 'splash'], [2.9, 'flutter'], [4.4, 'step'], [4.75, 'step'], [5.55, 'chirp']],
  arrive: {
    long: 5.3,
    from: [ARRIVE[0][1], ARRIVE[0][2], ARRIVE[0][3]],
    sounds: [[0.2, 'flutter'], [1.5, 'chirp'], [2.1, 'dig'], [3.2, 'flutter'], [4.2, 'chirp']],
  },
  build: (detail) => [() => trunk(look, detail), () => [...limbs(look, detail), fish(detail)], () => place(detail), () => waterside(detail)],
  moves: () => (bone, { what, t, calm }) => {
    const p = standing(PERCH, REST_TURN);
    const doing = (what === 'act' && t < kingfisher.long) || (what === 'arrive' && t < kingfisher.arrive.long) ? what : 'live';
    if (doing === 'act') act(p, t);
    else if (doing === 'arrive') come(p, t);
    // Done with a tap or with arriving, it simply sits.
    else if (what === 'live') live(p, t, calm);
    apply(bone, p);
    bone.root.scale.setScalar(SIZE);
    // The fish: from the water to its throat, turned head first on the way.
    const caught = doing === 'act' ? ease(2.25, 2.35, t) * (1 - ease(5.25, 5.55, t)) : 0;
    const down = doing === 'act' ? ease(4.9, 5.3, t) : 0;
    bone.fish.scale.setScalar(Math.max(0.001, caught));
    // It wriggles until it has had its knocks.
    bone.fish.rotation.y = down * Math.PI * 0.5 + (doing === 'act' ? Math.sin(t * 22) * 0.2 * during(2.4, 4.35, t, 0.2) : 0);
    bone.fish.position.z -= doing === 'act' ? ease(5.15, 5.55, t) * 0.11 : 0;
    bits(bone, p, doing, t);
  },
  earth: [BANK],
  water: [POOL],
  clear: [
    { parts: ['wingL', 'wingR'], of: 'head', c: [0, 0.255, 0.065], r: [0.079, 0.074, 0.08], tip: 0.4 },
  ],
};
