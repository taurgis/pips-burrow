/**
 * @file The bird that the guests with feathers are made of: how it is built from
 * a few numbers and colours, and how its pose is put on its bones. It stands
 * with its feet on [0, 0, 0] and faces +z. The kingfisher and the sand martin
 * give their own look and say what they do.
 */

import { Matrix4, Quaternion, Vector3 } from 'three';
import { blob, cyl, soft, tube } from '../engine/geo.js';
import { eye } from './shapes.js';

/**
 * The colours and measures of one kind of bird.
 * @typedef {{ back: string, belly: string, head: string, throat: string, wing: string, feet: string,
 *   stripe?: string, band?: string, cheek?: string, patch?: string,
 *   bill: { long: number, thick: number, colour: string },
 *   wingLong: number, tailLong: number, fork?: boolean }} Look
 *   `stripe` runs down its back, `band` across its breast, `cheek` lies under its
 *   eye and `patch` behind the cheek.
 */

/** How it holds itself. Turns in radians; `pitch` tips the whole bird, nose down. */
export function standing(at = [0, 0, 0], turn = 0) {
  return {
    x: at[0], y: at[1], z: at[2], turn, pitch: 0, roll: 0, dip: 0, yaw: 0, nod: 0, tilt: 0,
    jaw: 0, eyes: 1, open: 0, flap: 0, tail: 0, bow: 0,
  };
}

const SHOULDER = [0.07, 0.18, 0.02];
const HEAD = [0, 0.255, 0.065];
export const BILL_BASE = [0, 0.25, 0.13];

/** The turn of a wing from folded along its side to spread out. */
function spreading(side) {
  const basis = (along, flat) => {
    const d = new Vector3(...along).normalize();
    const n = new Vector3(...flat).addScaledVector(d, -new Vector3(...flat).dot(d)).normalize();
    return new Matrix4().makeBasis(d, n, new Vector3().crossVectors(d, n));
  };
  const folded = basis([side * 0.06, -0.55, -0.83], [side, 0, 0]);
  const open = basis([side, 0.02, -0.22], [0, 1, 0.05]);
  return new Quaternion().setFromRotationMatrix(open.multiply(folded.transpose()));
}

const WIDE = { L: spreading(1), R: spreading(-1) };
const forward = new Vector3(0, 0, 1);
const rest = new Quaternion();
const beat = new Quaternion();

/** Put the pose on the bones of one bird. */
export function apply(bone, p) {
  bone.root.position.set(p.x, p.y, p.z);
  bone.root.rotation.set(p.pitch, p.turn, p.roll, 'YXZ');
  bone.body.position.y -= p.dip * 0.05;
  bone.body.rotation.x = p.dip * 0.25 + p.bow;
  bone.head.rotation.set(p.nod - p.dip * 0.25, p.yaw, p.tilt, 'YXZ');
  bone.eyes.scale.y = Math.max(0.12, p.eyes);
  bone.jaw.rotation.x = p.jaw * 0.42;
  bone.tail.rotation.x = p.tail - p.open * 0.35;
  for (const [side, sign] of [['L', 1], ['R', -1]]) {
    const wing = bone[`wing${side}`];
    wing.quaternion.copy(rest).slerp(WIDE[side], p.open);
    beat.setFromAxisAngle(forward, sign * p.flap);
    wing.quaternion.premultiply(beat);
    wing.scale.set(1, 1 + p.open * 0.5, 1 + p.open * 0.5);
  }
}

/** Its body and its head. @param {Look} look */
export function trunk(look, detail) {
  const front = (x, y, z) => z - (y - 0.13) * 0.75;
  const masks = [
    { color: look.belly, w: (x, y, z) => (front(x, y, z) - 0.015) * 40 },
    ...(look.band ? [{ color: look.band, w: (x, y, z) => (front(x, y, z) > 0.01 && y > 0.13 && y < 0.175 ? 1 : 0) }] : []),
    ...(look.stripe ? [{ color: look.stripe, w: (x, y, z) => (Math.abs(x) < 0.04 && front(x, y, z) < -0.05 ? 1 : 0) }] : []),
  ];
  const { patch } = look;
  return [
    { name: 'root', pivot: [0, 0, 0] },
    {
      name: 'body', in: 'root', pivot: [0, 0.11, 0],
      shapes: [blob({ c: [0, 0.135, -0.005], r: [0.088, 0.093, 0.128], seg: detail.big, rot: [-0.62, 0, 0] }, { dark: look.back, light: look.back, masks })],
    },
    {
      name: 'head', in: 'body', pivot: [0, 0.205, 0.035],
      shapes: [blob({ c: HEAD, r: [0.079, 0.074, 0.08], seg: detail.big }, soft(look.head))],
      details: [
        blob({ c: [0, 0.215, 0.105], r: [0.046, 0.03, 0.042], seg: detail.small }, soft(look.throat)),
        ...(look.cheek ? [-1, 1].map((i) => blob({ c: [i * 0.063, 0.248, 0.095], r: [0.017, 0.015, 0.03], seg: detail.tiny }, soft(look.cheek))) : []),
        ...(patch ? [-1, 1].map((i) => blob({ c: [i * 0.068, 0.245, 0.042], r: [0.014, 0.021, 0.026], seg: detail.tiny }, soft(patch))) : []),
      ],
    },
    {
      name: 'eyes', in: 'head', pivot: [0, 0.275, 0.11],
      details: [-1, 1].flatMap((i) => eye({ at: [i * 0.05, 0.275, 0.122], r: 0.022, look: [i * 0.55, 0.05, 0.85], white: null }, detail)),
    },
  ];
}

/** Its bill, wings, tail and feet. @param {Look} look */
export function limbs(look, detail) {
  const { long, thick, colour } = look.bill;
  const [bx, by, bz] = BILL_BASE;
  const cone = (y, r, len, shade) => cyl({ c: [bx, y, bz + len / 2], r, top: 0.004, len, sides: detail.level ? 6 : 4, axis: 'z' }, soft(shade));
  const bill = [
    { name: 'bill', in: 'head', pivot: BILL_BASE, shapes: [cone(by + thick * 0.3, thick, long, colour)] },
    { name: 'jaw', in: 'head', pivot: BILL_BASE, shapes: [cone(by - thick * 0.45, thick * 0.6, long * 0.9, colour)] },
  ];
  const wing = look.wingLong;
  const wings = [['L', 1], ['R', -1]].map(([side, s]) => {
    const along = (k) => [s * (SHOULDER[0] + 0.02 + 0.012 * k), SHOULDER[1] - 0.55 * wing * k, SHOULDER[2] - 0.83 * wing * k];
    return {
      name: `wing${side}`, in: 'body', pivot: [s * SHOULDER[0], SHOULDER[1], SHOULDER[2]],
      shapes: [
        blob({ c: along(0.42), r: [0.016, 0.052, wing * 0.52], seg: detail.mid, rot: [-0.58, 0, 0] }, soft(look.wing)),
        blob({ c: along(0.9), r: [0.01, 0.022, wing * 0.3], seg: detail.small, rot: [-0.56, 0, 0] }, soft(look.wing)),
      ],
    };
  });
  const t = look.tailLong;
  const feather = (x, turn) => blob({ c: [x, 0.065 - t * 0.2, -0.11 - t * 0.45], r: [0.026, 0.01, t * 0.6], seg: detail.small, rot: [-0.45, turn, 0] }, soft(look.wing));
  const tail = {
    name: 'tail', in: 'body', pivot: [0, 0.085, -0.09],
    shapes: look.fork ? [feather(0.022, -0.22), feather(-0.022, 0.22)] : [blob({ c: [0, 0.065, -0.135], r: [0.042, 0.013, t], seg: detail.mid, rot: [-0.45, 0, 0] }, soft(look.wing))],
  };
  const feet = [['L', 1], ['R', -1]].map(([side, s]) => ({
    name: `foot${side}`, in: 'root', pivot: [s * 0.036, 0.055, 0],
    shapes: [tube({ path: [[s * 0.036, 0.075, -0.005], [s * 0.038, 0.03, 0.012], [s * 0.038, 0.012, 0.008]], steps: 3, sides: 4, radius: () => 0.011, color: (a, b, out) => out.set(look.feet) })],
    details: [blob({ c: [s * 0.038, 0.009, 0.026], r: [0.02, 0.009, 0.03], seg: detail.tiny }, soft(look.feet))],
  }));
  return [...bill, ...wings, tail, ...feet];
}
