/**
 * @file The field cricket: shiny black with a big round head, a yellow band
 * where its wings begin and long jumping legs, red underneath. It lives in a
 * short tunnel under a tussock of grass and keeps the ground before its door
 * bare. At a tap it lifts its front wings and sings by rubbing one over the
 * other. Sources: docs/progress/K1.md.
 */

import { blob, soft } from '../engine/geo.js';
import { bank, dome, pool, tuft } from './burrow.js';
import { reach, walker } from './gait.js';
import { eye, limb } from './shapes.js';
import { blink, during, fidget } from './tween.js';

const BLACK = '#2e292f';
const WING = '#57443a';
const YELLOW = '#f3bb3a';
const RED = '#b9503a';

/** @type {import('./burrow.js').Earth} */
const HOME = {
  outline: dome(-0.34, 0.43, 0.56), hole: { x: -0.34, y: 0, wide: 0.28, high: 0.38 },
  front: -0.02, deep: 0.68, tunnel: 0.52, taper: 0.66,
};
/** The bare ground before its door. */
const YARD = { x: 0.06, z: 0.34, rx: 0.52, rz: 0.36 };

/** Hips, knees and feet of the left side (+x): front, middle, and the jumping leg. */
const LEGS_LEFT = [
  { hip: [0.06, 0.105, 0.05], knee: [0.14, 0.11, 0.13], foot: [0.16, 0, 0.18], thick: 0.014 },
  { hip: [0.07, 0.1, -0.015], knee: [0.17, 0.11, -0.01], foot: [0.2, 0, -0.01], thick: 0.014 },
  { hip: [0.075, 0.11, -0.065], knee: [0.165, 0.215, -0.17], foot: [0.19, 0, -0.2], thick: 0.02 },
];
const LEGS = LEGS_LEFT.flatMap((leg, i) => [['L', 1], ['R', -1]].map(([side, sign]) => {
  const [hip, knee, foot] = [leg.hip, leg.knee, leg.foot].map(([x, y, z]) => [sign * x, y, z]);
  return { name: `leg${side}${i + 1}`, hip, knee, foot, thick: leg.thick, phase: (i + (sign > 0 ? 0 : 1)) % 2 ? 0.5 : 0 };
}));

const SPOT = [0.14, 0.32];
const DOOR = [HOME.hole.x, 0.34];
const INSIDE = -0.04;
/** Far enough from the door to turn round, feelers and all. */
const OUT = [HOME.hole.x + 0.06, 0.52];
const FACE = 0.55;
/** Half from the side, so that its wings are seen. */
const SIDE = 1.15;

const walks = (list) => walker({
  stride: 0.13, duty: 0.6, lift: 0.04, perRadian: 0.14,
  feet: Object.fromEntries(LEGS.map((leg) => [leg.name, { at: [leg.foot[0], leg.foot[2]], phase: leg.phase }])),
}, list);
const place = ([x, z], turn) => ({ x, z, turn });

/** Its day, again every DAY seconds: a little way along and back. */
const DAY = 15;
const stroll = walks([
  { from: 3, to: 4.8, way: [place(SPOT, FACE), place([0.34, 0.42], -0.25)] },
  { from: 9.5, to: 11.6, way: [place([0.34, 0.42], -0.25), place(SPOT, FACE)] },
]);
const sing = walks([
  { from: 0.05, to: 0.75, way: [place(SPOT, FACE), place(SPOT, SIDE)] },
  { from: 4.75, to: 5.55, way: [place(SPOT, SIDE), place(SPOT, FACE)] },
]);
/** Coming: to the door, digging, in head first, out backwards and round. */
const enter = walks([
  { from: 0, to: 2.6, way: [place([1.5, 0.5], -1.7), place([0.2, 0.46], -1.75), place(DOOR, -Math.PI)] },
  { from: 3.7, to: 4.4, way: [place(DOOR, -Math.PI), place([DOOR[0], INSIDE], -Math.PI)] },
  { from: 4.6, to: 5.5, way: [place([DOOR[0], INSIDE], Math.PI), place(OUT, Math.PI)] },
  { from: 5.5, to: 6.95, way: [place(OUT, Math.PI), place(SPOT, FACE)] },
]);

/** Its four chirps at a tap. */
const CHIRPS = [1.15, 1.95, 2.75, 3.55];

function standing() {
  return { x: SPOT[0], z: SPOT[1], turn: FACE, going: 0, gone: 0, feet: null, lift: 0, shut: 1, nod: 0, look: 0, feel: 0, tuck: 0, pump: 0, dig: 0, eyes: 1, clock: 0 };
}

/** Its day. */
function live(p, t, calm) {
  p.pump = Math.sin(t * 2.5) * 0.5;
  if (calm) return;
  Object.assign(p, stroll(t % DAY));
  p.clock = t;
  p.feel = 1;
  p.eyes = blink(t, 1.3);
  const { what, much, t: into, side } = fidget(t, 1.3, [['look', 0.3], ['chirp', 0.25]], 3.6);
  if (what === 'look') p.look = side * 0.4 * much * (1 - p.going);
  if (what === 'chirp') {
    // A few quiet strokes of its wings.
    const still = much * (1 - p.going);
    p.lift = 0.5 * still;
    p.shut = 1 - 0.6 * still * Math.abs(Math.sin(into * 11));
  }
}

function act(p, t) {
  Object.assign(p, sing(t));
  p.clock = t;
  p.lift = during(0.7, 4.7, t, 0.4);
  p.shut = 1;
  for (const at of CHIRPS) {
    // Open, and shut with a chirp, three times.
    const on = during(at - 0.12, at + 0.55, t, 0.12);
    p.shut -= on * (0.5 - 0.5 * Math.cos((t - at) * Math.PI * 2 * 4.5));
    p.pump += on * Math.sin((t - at) * 30) * 0.6;
  }
  p.nod = 0.2 * p.lift;
  p.feel = 1 - 0.6 * p.lift;
  p.eyes = blink(t, 1.3);
}

function arrive(p, t) {
  Object.assign(p, enter(t));
  p.clock = t;
  p.dig = during(2.6, 3.7, t, 0.2);
  p.nod = (0.06 + 0.13 * Math.abs(Math.sin(t * 8))) * p.dig;
  // Feelers low while it is under the roof.
  p.tuck = during(1.2, 6.7, t, 0.6);
  p.feel = 0.6;
  p.eyes = blink(t, 1.3);
}

/** How high the body rides above the ground. */
const RIDE = 0.125;

function apply(bone, p) {
  bone.root.position.set(p.x, 0, p.z);
  bone.root.rotation.y = p.turn;
  bone.body.position.y += Math.abs(Math.sin(p.gone * 40)) * 0.006 * p.going + p.pump * 0.002;
  bone.abdomen.scale.set(1 + p.pump * 0.03, 1 + p.pump * 0.04, 1);
  bone.head.rotation.set(p.nod, p.look, 0);
  bone.eyes.scale.y = Math.max(0.12, p.eyes);
  for (const [side, sign] of [['L', 1], ['R', -1]]) {
    const feel = bone[`ant${side}`];
    feel.rotation.set(
      Math.sin(p.clock * 2.9 + sign * 2) * 0.14 * p.feel + p.tuck * 0.5,
      sign * (Math.sin(p.clock * 1.7 + sign) * 0.2 * p.feel - p.tuck * 0.45), 0,
    );
    // Lifted at the back, and apart or one over the other.
    bone[`wing${side}`].rotation.set(p.lift * 0.75, -sign * p.lift * (1 - p.shut) * 0.55, sign * p.lift * 0.12, 'YXZ');
  }
  for (const [i, { name, hip, foot }] of LEGS.entries()) {
    const out = p.feet?.[name] ?? [0, 0, 0];
    const to = [foot[0] + out[0], out[1], foot[2] + out[2]];
    // It digs with its front legs, one and then the other.
    if (i < 2 && p.dig) {
      const up = Math.max(0, Math.sin(p.clock * 12 + i * Math.PI)) * p.dig;
      to[1] += up * 0.075;
      to[2] += up * 0.04;
    }
    reach(bone[name], hip, foot, hip, to);
  }
}

function trunk(detail) {
  return [
    { name: 'root', pivot: [0, 0, 0] },
    {
      name: 'body', in: 'root', pivot: [0, RIDE, 0],
      shapes: [blob({ c: [0, RIDE + 0.01, 0.005], r: [0.088, 0.078, 0.078], seg: detail.mid }, soft(BLACK))],
    },
    {
      name: 'abdomen', in: 'body', pivot: [0, RIDE, -0.05],
      shapes: [blob({ c: [0, RIDE, -0.14], r: [0.082, 0.064, 0.125], seg: detail.big }, soft(BLACK)),
        ...[-1, 1].map((s) => limb([[s * 0.03, RIDE, -0.245], [s * 0.07, RIDE + 0.02, -0.33]], 0.012, BLACK, detail, 0.3))],
    },
    {
      name: 'head', in: 'body', pivot: [0, RIDE + 0.02, 0.07],
      shapes: [blob({ c: [0, RIDE + 0.035, 0.125], r: [0.098, 0.094, 0.082], seg: detail.big }, soft('#38323a'))],
      details: detail.level ? [-1, 1].map((s) => blob({ c: [s * 0.022, RIDE - 0.037, 0.19], r: [0.016, 0.028, 0.014], seg: detail.tiny }, soft('#7b5a44'))) : [],
    },
    {
      name: 'eyes', in: 'head', pivot: [0, RIDE + 0.055, 0.19],
      details: [-1, 1].flatMap((s) => eye({ at: [s * 0.048, RIDE + 0.056, 0.195], r: 0.032, look: [s * 0.4, 0.1, 1] }, detail)),
    },
  ];
}

function limbs(detail) {
  const feelers = [['L', 1], ['R', -1]].map(([side, s]) => ({
    name: `ant${side}`, in: 'head', pivot: [s * 0.035, RIDE + 0.11, 0.16],
    shapes: [limb([[s * 0.035, RIDE + 0.11, 0.16], [s * 0.09, RIDE + 0.21, 0.23], [s * 0.16, RIDE + 0.215, 0.33], [s * 0.22, RIDE + 0.17, 0.4]], 0.008, BLACK, detail, 0.55)],
  }));
  const wings = [['L', 1], ['R', -1]].map(([side, s]) => {
    // The right one lies over the left.
    const y = RIDE + 0.083 + (s < 0 ? 0.008 : 0);
    return {
      name: `wing${side}`, in: 'body', pivot: [s * 0.025, y, 0.02],
      shapes: [blob({ c: [s * 0.04, y, -0.115], r: [0.052, 0.01, 0.135], seg: detail.mid, rot: [-0.04, 0, 0] }, soft(WING))],
      details: [blob({ c: [s * 0.043, y + 0.009, -0.012], r: [0.038, 0.007, 0.026], seg: detail.small }, soft(YELLOW))],
    };
  });
  const legs = LEGS.map(({ name, hip, knee, foot, thick }, i) => {
    const hind = i >= 4;
    const thigh = hind ? [blob({
      c: hip.map((v, k) => (v + knee[k]) / 2), r: [0.024, 0.035, 0.085], seg: detail.small,
      rot: [Math.atan2(knee[1] - hip[1], hip[2] - knee[2]), Math.sign(hip[0]) * -0.65, 0],
    }, { dark: RED, light: BLACK })] : [];
    return {
      name, in: 'root', pivot: hip,
      shapes: [limb([hip, knee, [foot[0], 0.012, foot[2]]], thick, BLACK, detail, 0.6), ...thigh,
        blob({ c: [foot[0], 0.01, foot[2]], r: [0.017, 0.01, 0.024], seg: detail.tiny }, soft(BLACK))],
    };
  });
  return [...feelers, ...wings, ...legs];
}

function tussock(detail) {
  const { shapes, details } = bank(HOME, detail, { face: '#9d7a52', top: '#97b45c', within: '#43311f', rim: '#b99668' });
  const blades = [[-0.7, 0.22, -0.04, 0.12], [-0.62, 0.43, -0.04, 0.14], [-0.44, 0.55, -0.06, 0.15], [-0.23, 0.55, -0.05, 0.14],
    [-0.03, 0.4, -0.04, 0.13], [0.04, 0.2, -0.04, 0.11]];
  const some = detail.level ? [...blades, [-0.56, 0.45, -0.24, 0.13], [-0.14, 0.45, -0.24, 0.12]] : blades.filter((b, i) => i % 2 === 0);
  return [
    {
      name: 'home', pivot: [0, 0, 0],
      shapes: [...shapes, ...some.flatMap(([x, y, z, size], i) => tuft([x, y, z], size, detail, i % 2 ? '#7fa748' : '#a9bf5e'))],
      details: [...details, ...pool(YARD, detail, '#c9a873', null)],
    },
    ...[0, 1, 2].map((i) => ({ name: `crumb${i}`, pivot: [0, 0, 0], details: detail.level ? [blob({ c: [0, 0, 0], r: [0.024, 0.018, 0.024], seg: detail.tiny }, soft('#a87a4e'))] : [] })),
  ];
}

/** Earth kicked back while it digs. */
function crumbs(bone, t, digging) {
  for (let i = 0; i < 3; i += 1) {
    const crumb = bone[`crumb${i}`];
    crumb.scale.setScalar(0.001);
    const u = ((t - 2.7 - i * 0.13) % 0.42) / 0.4;
    if (!digging || t < 2.7 + i * 0.13 || t > 3.7 || u >= 1) continue;
    crumb.position.set(DOOR[0] + (i - 1) * (0.14 + 0.1 * u), 0.02 + 0.5 * u * (1 - u), DOOR[1] + 0.22 + 0.22 * u);
    crumb.scale.setScalar(Math.min(1, 4 * u, 4 * (1 - u)));
  }
}

/** @type {import('./rig.js').Kind} */
export const cricket = {
  long: 5.6,
  sounds: CHIRPS.map((at) => [at, 'chirp']),
  arrive: {
    long: 7,
    from: [1.5, 0, 0.5],
    sounds: [[0.3, 'step'], [1.4, 'step'], [2.7, 'dig'], [3.2, 'dig'], [3.9, 'step'], [5.7, 'step'], [6.6, 'chirp']],
  },
  build: (detail) => [() => trunk(detail), () => limbs(detail), () => tussock(detail)],
  moves: () => (bone, { what, t, calm }) => {
    const p = standing();
    const doing = (what === 'act' && t < cricket.long) || (what === 'arrive' && t < cricket.arrive.long) ? what : 'live';
    if (doing === 'act') act(p, t);
    else if (doing === 'arrive') arrive(p, t);
    // Done with a tap or with arriving, it simply stands.
    else if (what === 'live') live(p, t, calm);
    apply(bone, p);
    crumbs(bone, t, doing === 'arrive');
  },
  earth: [HOME],
  clear: [
    { parts: ['antL', 'antR'], of: 'head', c: [0, RIDE + 0.035, 0.125], r: [0.098, 0.094, 0.082], tip: 0.5 },
    { parts: LEGS.map((leg) => leg.name), of: 'abdomen', c: [0, RIDE, -0.14], r: [0.082, 0.064, 0.125], tip: 0.6 },
    { parts: ['wingL', 'wingR'], of: 'abdomen', c: [0, RIDE, -0.14], r: [0.082, 0.064, 0.125], slack: 0.012 },
  ],
  feet: LEGS.map((leg) => leg.name),
};
