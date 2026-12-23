/**
 * @file The gopher tortoise: a high dark shell with a yellow underside, front
 * legs flat like shovels and hind legs like an elephant's. Its burrow has a
 * mouth shaped like a half moon, with a fan of bare sand before it. It basks,
 * plods to a tuft and bites it, and at a tap pulls its head in, peeks, bobs its
 * head and digs. It arrives at its own pace and walks into its burrow. Sources:
 * docs/progress/K2.md.
 */

import { blob, soft, tube } from '../engine/geo.js';
import { bank, dome, tuft } from './burrow.js';
import { feetOf, leg, legParts, pawAt, pawsOf, setLeg } from './four-legs.js';
import { walker } from './gait.js';
import { eye } from './shapes.js';
import { blink, during, ease } from './tween.js';

const SHELL = '#5b4a3a';
const SCUTE = '#83694b';
const RIM = '#8d7558';
const PLASTRON = '#e6c35f';
const SKIN = '#8b8275';
const SANDY = '#e5cb8d';

const FRONT = [leg('FL', [0.14, 0.14, 0.14], [0.215, 0, 0.21], 0.2), leg('FR', [-0.14, 0.14, 0.14], [-0.215, 0, 0.21], 0.7)];
const HIND = [leg('HL', [0.14, 0.14, -0.14], [0.19, 0, -0.2], 0), leg('HR', [-0.14, 0.14, -0.14], [-0.19, 0, -0.2], 0.5)];
const LEGS = [...FRONT, ...HIND];

/** @type {import('./burrow.js').Earth} */
const HOME = {
  outline: dome(-0.34, 0.66, 0.6), hole: { x: -0.33, y: 0, wide: 0.4, high: 0.44 },
  front: -0.06, deep: 0.82, tunnel: 0.62, taper: 0.66,
};

const SPOT = [0.3, 0.56];
const FACE = 0.55;
const GRASS = [0.6, 0.62];
const DOOR = [-0.33, 0.58];
const INSIDE = 0;
const AWAY = Math.PI;

const walks = (list) => walker({ stride: 0.13, duty: 0.72, lift: 0.028, perRadian: 0.2, feet: feetOf(LEGS) }, list);
const place = ([x, z], turn) => ({ x, z, turn });

/** Its day, again every DAY seconds. */
const DAY = 19;
const stroll = walks([
  { from: 3, to: 6, way: [place(SPOT, FACE), place(GRASS, 1.1)] },
  { from: 10, to: 13, way: [place(GRASS, 1.1), place(SPOT, FACE)] },
]);

const FROM = [1.16, 0.74];
const enter = walks([
  { from: 0, to: 2.9, way: [place(FROM, -1.55), place([0.34, 0.68], -1.65), place(DOOR, -AWAY)] },
  { from: 2.95, to: 4.15, way: [place(DOOR, -AWAY), place([DOOR[0], INSIDE], -AWAY)] },
  { from: 4.25, to: 5.45, way: [place([DOOR[0], INSIDE], -AWAY), place(DOOR, -AWAY)] },
  { from: 5.5, to: 8, way: [place(DOOR, -AWAY), place([0, 0.68], -1.5 * AWAY), place(SPOT, FACE - 2 * AWAY)] },
]);

function standing() {
  return {
    x: SPOT[0], z: SPOT[1], turn: FACE, down: 0, neck: 0, tuck: 0, head: 0, look: 0, jaw: 0, puff: 0,
    eyes: 1, dig: 0, clock: 0, sway: 0, feet: null,
  };
}

function live(p, t, calm) {
  p.puff = Math.sin(t * 1.6) * 0.5;
  if (calm) return;
  const day = t % DAY;
  Object.assign(p, stroll(day));
  p.eyes = blink(t * 0.6, 0.5);
  p.clock = t;
  p.look = Math.sin(t * 0.55) * 0.35 * (1 - p.going);
  p.neck = Math.sin(t * 0.8) * 0.012;
  // It bites off the grass, chewing slowly.
  const graze = during(6.1, 9.8, day, 0.7);
  p.head = 0.45 * graze;
  p.neck += 0.02 * graze;
  p.jaw = graze * Math.max(0, Math.sin(day * 5.5)) * 0.7;
  // Then it lets its head sink in the sun and shuts its eyes.
  const doze = during(14, 18.2, day, 1.2);
  p.tuck = 0.55 * doze;
  p.down = 0.7 * doze;
  p.eyes *= 1 - 0.88 * ease(14.6, 15.6, day) * (1 - ease(17, 17.8, day));
}

function act(p, t) {
  // Head in, and down on its shell.
  const hide = during(0.05, 1.7, t, 0.4);
  p.tuck = hide;
  p.down = hide;
  p.eyes = blink(t, 0.5) * (1 - 0.8 * during(0.3, 1.3, t, 0.25));
  // It bobs its head at whoever tapped.
  p.head = 0.32 * Math.sin((t - 1.9) * 9) * during(1.9, 3.3, t, 0.3);
  // Its neck stretched out as far as it goes.
  p.neck = 0.085 * during(1.7, 3.4, t, 0.5);
  p.head -= 0.95 * during(1.7, 3.4, t, 0.5);
  // And digs: one shovel after the other.
  p.dig = during(3.5, 5.6, t, 0.35);
  p.head += 0.25 * p.dig;
  p.clock = t;
}

function arrive(p, t) {
  Object.assign(p, enter(t));
  p.eyes = blink(t, 0.5);
  p.clock = t;
  p.neck = 0.01;
}

function apply(bone, p) {
  bone.root.position.set(p.x, 0, p.z);
  bone.root.rotation.y = p.turn;
  const { body } = bone;
  // It rocks from side to side over the foot that is down.
  const lift = (key) => p.feet?.[key]?.[1] ?? 0;
  const roll = (lift('FL') + lift('HL') - lift('FR') - lift('HR')) * 0.9;
  body.position.y += -0.035 * p.down + p.puff * 0.005;
  body.rotation.z = roll;
  body.scale.set(1 + p.puff * 0.012, 1 + p.puff * 0.014, 1);
  bone.neck.position.z += p.neck - 0.135 * p.tuck;
  bone.neck.position.y += p.neck * 0.5;
  bone.neck.rotation.set(p.head * 0.55, p.look * 0.6 * (1 - p.tuck), 0, 'YXZ');
  bone.head.rotation.set(p.head * 0.45, p.look * 0.4 * (1 - p.tuck), 0, 'YXZ');
  bone.jaw.rotation.x = p.jaw * 0.5;
  bone.eyes.scale.y = Math.max(0.12, p.eyes);
  for (const spec of LEGS) {
    const front = spec.key[0] === 'F';
    const sign = spec.hip[0] > 0 ? 1 : -1;
    let at = pawAt(spec, p.feet?.[spec.key]);
    let tilt = 0;
    if (front && p.dig) {
      // Forward and up, then back through the sand.
      const phase = p.clock * 8 + (sign > 0 ? 0 : Math.PI);
      const up = p.dig * Math.max(0, Math.sin(phase));
      at = [at[0] + sign * 0.035 * up, at[1] + 0.09 * up, at[2] + 0.08 * up];
      tilt = -0.5 * up;
    }
    setLeg(bone, spec, [spec.hip[0], spec.hip[1] - 0.035 * p.down, spec.hip[2]], at, tilt);
  }
  // Sand flies where a shovel comes down.
  for (const [side, sign] of [['L', 1], ['R', -1]]) {
    const phase = p.clock * 8 + (sign > 0 ? 0 : Math.PI);
    const fly = Math.max(0, -Math.sin(phase));
    const much = p.dig * fly;
    const sand = bone[`sand${side}`];
    sand.scale.setScalar(Math.max(0.001, much));
    sand.position.x += sign * 0.06 * fly;
    sand.position.y += 0.07 * fly;
    sand.position.z -= 0.08 * (1 - Math.cos(phase)) * 0.5;
  }
}

/** A dome that is flat underneath. */
const dish = (v) => { if (v.y < 0) v.y *= 0.3; };

const BODY = { c: [0, 0.17, -0.02], r: [0.22, 0.16, 0.27] };
const HEAD = { c: [0, 0.2, 0.37], r: [0.062, 0.055, 0.075] };

/** A scute on the dome, at `a` around and `b` up from the side. */
function scute(a, b, size, detail) {
  const [x, y, z] = [Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)];
  const c = [BODY.c[0] + x * BODY.r[0] * 0.98, BODY.c[1] + y * BODY.r[1] * 0.98, BODY.c[2] + z * BODY.r[2] * 0.98];
  const tip = Math.atan2(z / BODY.r[2], y / BODY.r[1]);
  const lean = Math.atan2(-x / BODY.r[0], Math.hypot(y / BODY.r[1], z / BODY.r[2]));
  return blob({ c, r: [size, size * 0.2, size * 1.05], seg: detail.small, rot: [tip, 0, lean] }, soft(SCUTE));
}

function shell(detail) {
  const around = (y, k, n) => Array.from({ length: n + 1 }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return [Math.sin(a) * BODY.r[0] * k, y, BODY.c[2] + Math.cos(a) * BODY.r[2] * k];
  });
  const scutes = [
    ...[-1.15, -0.4, 0.4, 1.15].map((lean) => scute(lean < 0 ? Math.PI : 0, Math.PI / 2 - Math.abs(lean) * 0.75, 0.062, detail)),
    scute(0, Math.PI / 2, 0.065, detail),
    ...[-1, 1].flatMap((s) => [0.8, 2.25].map((a) => scute(s * a, 0.42, 0.064, detail))),
  ];
  return [
    blob({ c: BODY.c, r: BODY.r, seg: detail.big, shape: dish }, soft(SHELL)),
    ...(detail.level ? scutes : scutes.filter((_, i) => i < 5)),
    tube({ path: around(0.135, 0.99, 12), steps: detail.level ? 24 : 10, sides: detail.level ? 5 : 3, radius: () => 0.024, color: (t, theta, out) => out.set(RIM) }),
  ];
}

/** @param {any[]} dome the shell, made in a step of its own */
function trunk(detail, dome) {
  return [
    { name: 'root', pivot: [0, 0, 0] },
    {
      name: 'body', in: 'root', pivot: [0, 0.13, 0],
      shapes: [
        ...dome,
        blob({ c: [0, 0.11, -0.01], r: [0.18, 0.045, 0.235], seg: detail.mid }, soft(PLASTRON)),
        // The point of its underside, below its neck.
        blob({ c: [0, 0.095, 0.235], r: [0.05, 0.022, 0.05], seg: detail.tiny }, soft(PLASTRON)),
      ],
    },
  ];
}

function skull(detail) {
  return [
    {
      name: 'neck', in: 'body', pivot: [0, 0.155, 0.2],
      shapes: [tube({
        path: [[0, 0.145, 0.17], [0, 0.17, 0.27], [0, 0.2, 0.34]], steps: detail.level ? 3 : 2, sides: detail.level ? 7 : 4,
        radius: (t) => 0.052 - 0.008 * t, color: (t, theta, out) => out.set(SKIN),
      })],
    },
    { name: 'head', in: 'neck', pivot: [0, 0.2, 0.33], shapes: [blob({ c: HEAD.c, r: HEAD.r, seg: detail.mid }, soft(SKIN))] },
    {
      name: 'jaw', in: 'head', pivot: [0, 0.175, 0.36],
      shapes: [blob({ c: [0, 0.16, 0.39], r: [0.042, 0.018, 0.045], seg: detail.tiny }, soft('#a89c8a'))],
    },
    {
      name: 'eyes', in: 'head', pivot: [0, 0.22, 0.405],
      details: [-1, 1].flatMap((s) => eye({ at: [s * 0.042, 0.22, 0.418], r: 0.019, look: [s * 0.65, 0.12, 1], white: null }, detail)),
    },
  ];
}

function limbs(detail) {
  const claw = detail.level > 1 ? '#efe4c6' : null;
  const sand = [['L', 1], ['R', -1]].map(([side, s]) => ({
    name: `sand${side}`, in: 'root', pivot: [s * 0.24, 0.03, 0.3],
    details: [[0, 0, 0], [s * 0.05, 0.03, -0.02], [-s * 0.01, 0.055, -0.05]].map(([x, y, z], i) => blob({
      c: [s * 0.24 + x, 0.035 + y, 0.3 + z], r: [0.03 - i * 0.005, 0.024 - i * 0.004, 0.028 - i * 0.004], seg: detail.tiny,
    }, soft(SANDY))),
  }));
  return [
    ...legParts(FRONT, detail, { fur: SKIN, paw: '#7b7266', thick: 0.058, size: [0.065, 0.022, 0.045], claw, end: 0.85 }),
    ...legParts(HIND, detail, { fur: SKIN, paw: '#7b7266', thick: 0.062, size: [0.052, 0.03, 0.052], claw, end: 0.9 }),
    ...sand,
  ];
}

function burrow(detail) {
  const { shapes, details } = bank(HOME, detail, { face: '#d2ab6c', top: '#c8b274', within: '#5d442f', rim: '#efd9a4' });
  // Wiregrass, thin and pale, and the apron of sand that it has dug out.
  const wire = (x, z, size) => tuft([x, 0, z], size, detail, '#a9b05a');
  return [{
    name: 'home', pivot: [0, 0, 0], shapes,
    details: [...details,
      blob({ c: [-0.33, 0.002, 0.04], r: [0.5, 0.008, 0.28], seg: detail.big }, soft(SANDY)),
      ...wire(-1.06, 0.06, 0.1), ...wire(0.4, -0.08, 0.11), ...wire(0.98, 0.56, 0.07), ...wire(0.9, 0.46, 0.085)],
  }];
}

/** @type {import('./rig.js').Kind} */
export const gopherTortoise = {
  long: 5.8,
  sounds: [[0.2, 'step'], [1.9, 'chirp'], [3.8, 'dig'], [4.6, 'dig']],
  arrive: {
    long: 8,
    from: [FROM[0], 0, FROM[1]],
    sounds: [[0.4, 'step'], [1.4, 'step'], [2.4, 'step'], [3.8, 'step'], [5.6, 'step'], [7, 'step']],
  },
  build: (detail) => {
    // The shell is the dearest piece: it has a step to itself.
    let dome;
    return [() => { dome = shell(detail); return []; }, () => trunk(detail, dome), () => skull(detail), () => limbs(detail), () => burrow(detail)];
  },
  moves: () => (bone, { what, t, calm }) => {
    const p = standing();
    if (what === 'act' && t < gopherTortoise.long) act(p, t);
    else if (what === 'arrive' && t < gopherTortoise.arrive.long) arrive(p, t);
    else live(p, what === 'live' ? t : 0, calm);
    apply(bone, p);
  },
  earth: [HOME],
  clear: [
    { parts: ['pawFL', 'pawFR', 'pawHL', 'pawHR'], of: 'body', ...BODY, slack: 0.03 },
    { parts: ['pawFL', 'pawFR'], of: 'head', ...HEAD, slack: 0.015 },
  ],
  feet: pawsOf(LEGS),
};
