/**
 * @file The sand martin: brown above, white below with a brown band across its
 * breast, a tiny bill, long wings and a forked tail. It tunnels into a sandy
 * cliff where many of its kind live, and its two young look out of the hole. At
 * a tap it goes after a midge in quick, jerky flight and brings it to them.
 * Sources: docs/progress/K1.md.
 */

import { blob, cyl, soft } from '../engine/geo.js';
import { apply, limbs, standing, trunk, BILL_BASE } from './bird.js';
import { bank, tuft } from './burrow.js';
import { eye } from './shapes.js';
import { blink, during, ease, fidget, flight, mix, track } from './tween.js';

/** @type {import('./bird.js').Look} */
const look = {
  back: '#8c6e52', belly: '#fbf6ea', head: '#8c6e52', throat: '#fbf6ea', band: '#8c6e52',
  wing: '#6b5340', feet: '#a9785c',
  bill: { long: 0.05, thick: 0.022, colour: '#342e2b' }, wingLong: 0.21, tailLong: 0.085, fork: true,
};

const CLIFF = {
  outline: [[-0.79, 0], [-0.75, 0.5], [-0.71, 0.86], [-0.6, 0.97], [-0.34, 0.95], [-0.12, 1.0], [0.05, 0.9], [0.07, 0.45], [0.09, 0]],
  hole: { x: -0.37, y: 0.62, wide: 0.185, high: 0.15 },
  front: -0.1, deep: 0.6, tunnel: 0.45, taper: 0.82,
};
const { hole, front } = CLIFF;
/** A little larger than the numbers of bird.js, so that it reads on a small screen. */
const SIZE = 1.1;
/** The height of the ledge of sand under the hole. */
const LEDGE = 0.345;
/** Where it sits on the ledge, and where it stands to feed its young. */
const REST = [-0.05, LEDGE, 0.18];
const FEED = [hole.x + 0.26, LEDGE, 0.02];
const REST_TURN = 0.4;
/** Turned to the hole from the side, so that the child sees bill meet bill. */
const CLIFFWARD = -1.92;
/** Where each of the two young looks out. */
const CHICKS = [[hole.x - 0.066, hole.y - 0.025, front - 0.06], [hole.x + 0.07, hole.y - 0.015, front - 0.085]];

/** Seconds of its day. */
function live(p, t, calm) {
  p.dip = Math.sin(t * 2.7) * 0.05;
  if (calm) return;
  p.eyes = blink(t, 2.1);
  p.yaw = Math.sin(t * 0.8) * 0.4;
  const { what, much, t: into, side } = fidget(t, 2.1, [['preen', 0.3], ['watch', 0.32], ['flutter', 0.2]], 4.4);
  if (what === 'preen') {
    // It runs its bill through the feathers of its shoulder.
    p.yaw = mix(p.yaw, side * 1.5, much);
    p.nod = (0.55 + Math.sin(into * 14) * 0.12) * much;
  }
  if (what === 'watch') {
    p.nod = -0.5 * much;
    p.yaw += Math.sin(into * 5) * 0.35 * much;
  }
  if (what === 'flutter') {
    p.open = 0.45 * much;
    p.flap = Math.sin(into * 17) * 0.28 * much;
  }
}

/** Up after the midge, round, and down to the ledge in front of the hole. */
const HUNT = [
  [0, ...REST], [0.6, ...REST], [1.05, 0.2, 0.74, 0.34], [1.5, 0.36, 1.02, 0.5], [1.95, -0.02, 1.16, 0.6],
  [2.45, -0.46, 1.0, 0.56], [2.85, -0.72, 0.8, 0.47], [3.15, -0.6, 0.62, 0.42], [3.45, -0.28, 0.52, 0.3], [3.75, ...FEED], [4.7, ...FEED],
  [4.95, -0.21, 0.47, 0.25], [5.25, ...REST],
];
const HOME_IN = [
  [0, 1.7, 1.2, 0.9], [0.55, 0.9, 0.85, 0.72], [1.05, 0.34, 1.07, 0.55], [1.55, -0.2, 0.78, 0.46], [2.1, -0.66, 0.96, 0.5],
  [2.5, -0.6, 0.66, 0.42], [2.8, -0.28, 0.52, 0.3], [3.1, ...FEED], [4.55, ...FEED], [4.85, -0.21, 0.47, 0.25], [5.2, ...REST],
];

/** Quick, shallow beats with short glides between them. */
const beats = (t) => Math.sin(t * Math.PI * 2 * 3.7) * 0.34 * (0.35 + 0.65 * ease(-0.3, 0.3, Math.sin(t * 6.3)));

function act(p, t) {
  [p.x, p.y, p.z] = flight(t, HUNT);
  p.turn = track(t, [[0.4, REST_TURN], [0.95, 0.85], [1.35, 0.7], [2.15, -1.55], [3.0, -4.1], [3.95, CLIFFWARD], [4.5, CLIFFWARD], [5.3, REST_TURN]]);
  const flying = during(0.6, 3.7, t, 0.45);
  p.open = during(0.4, 3.7, t, 0.55);
  p.flap = beats(t) * flying;
  p.pitch = 0.3 * flying - 0.3 * during(3.25, 3.85, t, 0.25);
  p.roll = 0.35 * during(1.6, 3.2, t, 0.45);
  // It watches the midge before it goes, and snaps at it.
  p.nod = -0.45 * during(0.05, 0.75, t, 0.2);
  p.jaw = 0.85 * during(2.12, 2.45, t, 0.14);
  // Up to the young one, and back.
  const give = during(3.8, 4.5, t, 0.28);
  p.nod = mix(p.nod, 0.16, give);
  p.eyes = blink(t, 2.1);
}

function come(p, t) {
  [p.x, p.y, p.z] = flight(t, HOME_IN);
  p.turn = track(t, [[0.3, -2], [1, -1.75], [1.9, -1.55], [2.35, -2.4], [3.05, CLIFFWARD], [4.45, CLIFFWARD], [5.2, REST_TURN]]);
  const flying = 1 - ease(2.85, 3.15, t);
  p.open = 1 - ease(2.55, 3.0, t);
  p.flap = beats(t) * flying;
  p.pitch = 0.3 * flying - 0.25 * during(2.6, 3.2, t, 0.25);
  p.roll = -0.3 * during(1.2, 2.6, t, 0.45);
  // It scratches the sand loose with its bill.
  const dig = during(3.15, 4.35, t, 0.25);
  p.nod = (-0.25 + Math.abs(Math.sin(t * 9)) * 0.3) * dig;
  p.yaw = Math.sin(t * 4.5) * 0.25 * dig;
  p.eyes = blink(t, 2.1);
}

/** The two young: they look out, gape when food comes, and are not there before the hole is dug. */
function young(bone, doing, t, calm) {
  CHICKS.forEach((at, i) => {
    const little = bone[`chick${i}`];
    const gape = bone[`gape${i}`];
    const out = doing === 'arrive' ? ease(3.9 + i * 0.25, 4.9 + i * 0.25, t) : 1;
    little.position.z -= 0.34 * (1 - out);
    little.scale.setScalar(Math.max(0.001, ease(0, 0.3, out)));
    if (calm) return;
    const clock = doing === 'live' ? t : 0;
    little.position.y += Math.sin(clock * 2.6 + i * 2) * 0.006;
    little.rotation.y = Math.sin(clock * 0.7 + i * 2.5) * 0.3;
    const { what, much, t: into } = fidget(clock + i * 1.7, 4 + i, [['beg', 0.3]], 3.5);
    let open = what === 'beg' ? much * (0.5 + 0.5 * Math.sin(into * 8)) : 0;
    if (doing === 'act') {
      // Both beg; the one that is fed shuts its bill on the midge.
      open = during(3.0, i ? 4.35 : 5.0, t, 0.25) * (0.8 + 0.2 * Math.sin(t * 16 + i * 3));
      little.position.y += 0.012 * during(3.2, 4.6, t, 0.3) * Math.abs(Math.sin(t * 7 + i));
      little.rotation.y *= 1 - during(2.8, 5.2, t, 0.3);
      // The one that is fed leans out for it.
      if (i) little.position.z += 0.07 * during(3.3, 4.7, t, 0.4);
    }
    gape.rotation.x = open * 0.75;
  });
}

/** The midge in the air, and in the bill. */
function midge(bone, doing, t) {
  const free = doing === 'act' ? ease(0, 0.3, t) * (1 - ease(2.18, 2.3, t)) : 0;
  const caught = doing === 'act' ? ease(2.2, 2.32, t) * (1 - ease(4.14, 4.3, t)) : 0;
  bone.midge.scale.setScalar(Math.max(0.001, free));
  // It dances where the martin will be at 2.25 seconds.
  const near = 1 - ease(1.7, 2.25, t);
  bone.midge.position.set(-0.36 + Math.sin(t * 9) * 0.07 * near - 0.1 * ease(1.7, 2.3, t), 1.27 + Math.sin(t * 13) * 0.05 * near, 0.55);
  bone.catch.scale.setScalar(Math.max(0.001, caught));
}

function gnat([x, y, z], detail) {
  return [
    blob({ c: [x, y, z], r: [0.02, 0.016, 0.022], seg: detail.tiny }, '#2b2a28'),
    ...[-1, 1].map((s) => blob({ c: [x + s * 0.02, y + 0.016, z - 0.004], r: [0.02, 0.004, 0.012], seg: detail.tiny }, soft('#e3eef5'))),
  ];
}

/** One young one: a round head with a wide yellow mouth. */
function chick([x, y, z], i, detail) {
  const beak = (dy, r, colour) => cyl({ c: [x, y + dy, z + 0.064], r, top: 0.004, len: 0.032, sides: detail.level ? 6 : 4, axis: 'z' }, soft(colour));
  return [
    {
      name: `chick${i}`, pivot: [x, y - 0.02, z - 0.02],
      shapes: [blob({ c: [x, y, z], r: [0.058, 0.054, 0.052], seg: detail.mid }, soft('#a3866a'))],
      details: [
        blob({ c: [x, y - 0.022, z + 0.026], r: [0.042, 0.028, 0.032], seg: detail.small }, soft('#fbf6ea')),
        ...[-1, 1].flatMap((s) => eye({ at: [x + s * 0.028, y + 0.016, z + 0.047], r: 0.013, look: [s * 0.4, 0.1, 1], white: null }, detail)),
        beak(-0.004, 0.022, '#f6c945'),
      ],
    },
    { name: `gape${i}`, in: `chick${i}`, pivot: [x, y - 0.014, z + 0.045], details: [beak(-0.018, 0.018, '#ee9f3c')] },
  ];
}

function cliff(detail) {
  const { shapes, details } = bank(CLIFF, detail, { face: '#e3c48b', top: '#a4c56e', within: '#5e472f', rim: '#c29c63' });
  const face = front - 0.004;
  const flat = (x, y, rx, ry, colour) => blob({ c: [x, y, face], r: [rx, ry, 0.012], seg: detail.tiny }, soft(colour));
  return {
    name: 'home', pivot: [0, 0, 0],
    shapes: [
      ...shapes,
      blob({ c: [-0.22, LEDGE - 0.038, 0], r: [0.34, 0.038, 0.21], seg: detail.mid }, soft('#d6b275')),
      ...tuft([-0.62, 0.95, -0.11], 0.09, detail), ...tuft([-0.04, 0.97, -0.11], 0.1, detail),
      ...(detail.level ? tuft([-0.3, 0.95, -0.11], 0.07, detail) : []),
    ],
    details: [
      ...details,
      // The holes of the neighbours, and the layers of the sand.
      ...(detail.level ? [[-0.65, 0.76], [-0.1, 0.8], [-0.6, 0.2]] : [[-0.65, 0.76], [-0.1, 0.8]]).map(([x, y]) => flat(x, y, 0.07, 0.05, '#4f3b26')),
      ...(detail.level ? [[-0.4, 0.86, 0.2], [-0.22, 0.18, 0.24], [-0.56, 0.42, 0.12]].map(([x, y, r]) => flat(x, y, r, 0.014, '#cda86d')) : []),
    ],
  };
}

/** The sand that falls while it digs. */
function crumbs(bone, doing, t) {
  for (let i = 0; i < 3; i += 1) {
    const crumb = bone[`crumb${i}`];
    crumb.scale.setScalar(0.001);
    const u = ((t - 3.3 - i * 0.14) % 0.45) / 0.42;
    if (doing !== 'arrive' || t < 3.3 + i * 0.14 || t > 4.3 || u >= 1) continue;
    crumb.position.set(hole.x + (i - 1) * 0.08, hole.y - hole.high - 0.2 * u * u, 0.11 + 0.14 * u);
    crumb.scale.setScalar(Math.min(1, 3 * (1 - u)));
  }
}

/** @type {import('./rig.js').Kind} */
export const sandMartin = {
  long: 6,
  sounds: [[0.1, 'chirp'], [0.65, 'flutter'], [2.25, 'chirp'], [2.6, 'flutter'], [3.5, 'chirp'], [4.25, 'chirp'], [4.8, 'flutter']],
  arrive: {
    long: 5.8,
    from: [HOME_IN[0][1], HOME_IN[0][2], HOME_IN[0][3]],
    sounds: [[0.2, 'flutter'], [1.2, 'chirp'], [2.2, 'flutter'], [3.3, 'dig'], [4.1, 'chirp'], [4.9, 'chirp']],
  },
  build: (detail) => [
    () => trunk(look, detail),
    () => [...limbs(look, detail), { name: 'catch', in: 'head', pivot: BILL_BASE, details: gnat([0, BILL_BASE[1] - 0.004, BILL_BASE[2] + 0.06], detail) }],
    () => [cliff(detail)],
    () => [...chick(CHICKS[0], 0, detail), ...chick(CHICKS[1], 1, detail),
      { name: 'midge', pivot: [0, 0, 0], details: gnat([0, 0, 0], detail) },
      // Battery saver does without the falling sand.
      ...[0, 1, 2].map((i) => ({ name: `crumb${i}`, pivot: [0, 0, 0], details: detail.level ? [blob({ c: [0, 0, 0], r: [0.022, 0.018, 0.022], seg: detail.tiny }, soft('#e3c48b'))] : [] })),
    ],
  ],
  moves: () => (bone, { what, t, calm }) => {
    const p = standing(REST, REST_TURN);
    const doing = (what === 'act' && t < sandMartin.long) || (what === 'arrive' && t < sandMartin.arrive.long) ? what : 'live';
    if (doing === 'act') act(p, t);
    else if (doing === 'arrive') come(p, t);
    // Done with a tap or with arriving, it simply sits.
    else if (what === 'live') live(p, t, calm);
    apply(bone, p);
    bone.root.scale.setScalar(SIZE);
    young(bone, doing, what === 'live' || doing !== 'live' ? t : 0, calm);
    midge(bone, doing, t);
    crumbs(bone, doing, t);
  },
  earth: [CLIFF],
  living: ['chick0', 'chick1'],
  clear: [
    { parts: ['wingL', 'wingR'], of: 'head', c: [0, 0.255, 0.065], r: [0.079, 0.074, 0.08], tip: 0.4 },
    { parts: ['head', 'bill', 'jaw'], of: 'chick0', c: CHICKS[0], r: [0.058, 0.054, 0.052] },
    { parts: ['head', 'bill', 'jaw'], of: 'chick1', c: CHICKS[1], r: [0.058, 0.054, 0.052] },
  ],
};
