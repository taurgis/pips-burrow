/**
 * @file What the guests of parts 14 to 20 share: legs that end in a paw of its
 * own, so that a planted paw stays flat and cannot slide (gait.js), a body that
 * takes its hips along when it tips, and crumbs of earth that fly.
 */

import { Euler, Vector3 } from 'three';
import { blob, soft } from '../engine/geo.js';
import { limb } from './shapes.js';

/**
 * @typedef {Object} Leg
 * @property {string} name its end and side, as `frontL`
 * @property {number[]} hip where the leg hangs from
 * @property {number[]} paw where it stands, as `[x, z]`
 */

/** Four legs from the hips and paws of the left side (+x). @returns {Leg[]} */
export function fourLegs({ front, back }) {
  return [['front', front], ['back', back]].flatMap(([end, at]) => [['L', 1], ['R', -1]].map(([side, s]) => ({
    name: `${end}${side}`,
    hip: [s * at.hip[0], at.hip[1], at.hip[2]],
    paw: [s * at.paw[0], at.paw[1]],
  })));
}

/** The names of the paws, for `feet` of a kind. @param {Leg[]} legs */
export const pawsOf = (legs, tag = '') => legs.map((leg) => `${tag}${leg.name}Paw`);

/**
 * @param {Leg[]} legs
 * @param {{ thick: number, colour: string, paw: number[], pawColour?: string, end?: number }} look
 *   `paw`: half width, half height and half length
 */
export function legParts(legs, { thick, colour, paw, pawColour = colour, end = 0.7, bend = 0 }, detail, under = 'root', tag = '') {
  return legs.flatMap((leg) => {
    const [px, pz] = leg.paw;
    const [hx, hy, hz] = leg.hip;
    const low = paw[1] * ANKLE;
    // Built straight down from the hip, so that stretching it never changes how thick it is.
    const knee = [hx, (hy + low) / 2, hz + (leg.name.startsWith('back') ? -bend : bend)];
    return [
      { name: `${tag}${leg.name}`, in: under, pivot: leg.hip, shapes: [limb([leg.hip, knee, [hx, low, hz]], thick, colour, detail, end)] },
      {
        name: `${tag}${leg.name}Paw`, in: under, pivot: [px, 0, pz],
        shapes: [blob({ c: [px, paw[1], pz + paw[2] * 0.25], r: paw, seg: detail.small }, soft(pawColour))],
      },
    ];
  });
}

const DOWN = new Vector3(0, -1, 0);
const aim = new Vector3();

/**
 * Sets each paw down where `feet` says (away from where it rests, in the
 * animal's own frame) and turns and stretches the leg to it from where the hip
 * is now.
 * @param {Leg[]} legs @param {Record<string, number[]>|null} feet
 * @param {(hip: number[], leg: Leg) => number[]} hipAt @param {number} high the half height of a paw
 */
export function poseLegs(bone, legs, feet, hipAt, high, tag = '') {
  for (const leg of legs) {
    const [px, pz] = leg.paw;
    const out = feet?.[leg.name] ?? [0, 0, 0];
    const at = [px + out[0], out[1], pz + out[2]];
    bone[`${tag}${leg.name}Paw`].position.set(at[0], at[1], at[2]);
    const hip = hipAt(leg.hip, leg);
    const thigh = bone[`${tag}${leg.name}`];
    aim.set(at[0] - hip[0], at[1] + high * ANKLE - hip[1], at[2] - hip[2]);
    const long = aim.length();
    thigh.position.set(hip[0], hip[1], hip[2]);
    thigh.quaternion.setFromUnitVectors(DOWN, aim.normalize());
    thigh.scale.set(1, long / (leg.hip[1] - high * ANKLE), 1);
  }
}

/** The ankle, in half heights of a paw above the ground. */
const ANKLE = 1.3;

const v = new Vector3();
const euler = new Euler();

/** A point of a part, after it has turned about `pivot` and moved by `move`. */
export function turned(point, pivot, [x, y, z], move = [0, 0, 0]) {
  v.set(point[0] - pivot[0], point[1] - pivot[1], point[2] - pivot[2]).applyEuler(euler.set(x, y, z));
  return [v.x + pivot[0] + move[0], v.y + pivot[1] + move[1], v.z + pivot[2] + move[2]];
}

/**
 * For a guest of several, each a bone under the root. The rig gives a tap's going
 * over more time the further the root has to go, so the root stands for whoever
 * is furthest from its place or turned furthest from it, and everybody is set
 * back by as much. Nobody is moved, and nobody hurries. Call it last.
 * @param {[string, { x: number, y?: number, z: number, turn: number }, { at: number[], turn: number }][]} all
 */
export function unhurried(bone, all) {
  const far = Math.max(...all.map(([, p, { at, turn }]) => {
    const off = Math.atan2(Math.sin(p.turn - turn), Math.cos(p.turn - turn));
    return Math.hypot(p.x - at[0], p.y ?? 0, p.z - at[1]) + Math.abs(off) * 0.3;
  }));
  bone.root.position.x = far;
  for (const [name] of all) bone[name].position.x -= far;
}

/** A few crumbs of earth. They belong to nobody, so they may fall where they like. */
export function crumbs(name, count, size, colour, detail) {
  return Array.from({ length: count }, (_, i) => ({
    name: `${name}${i}`, pivot: [0, 0, 0],
    details: [blob({ c: [0, 0, 0], r: [size, size * 0.8, size], seg: detail.tiny }, soft(colour))],
  }));
}

/**
 * Throws the crumbs from `from` over to `to`, one after the other, `high` in the
 * middle. They fly out `out` to either side on the way, so that none goes
 * through whoever digs. At `much` 0 there are none.
 */
export function spray(bone, name, count, { from, to, high, much, t, rate = 2.2, out = 0 }) {
  const far = Math.hypot(to[0] - from[0], to[2] - from[2]) || 1;
  for (let i = 0; i < count; i += 1) {
    const part = bone[`${name}${i}`];
    const at = t * rate + i / count;
    // With none to see they lie still, so that going over into a tap fades them where they are.
    const k = much > 0 ? at - Math.floor(at) : 0;
    const size = much * Math.max(0, Math.sin(Math.PI * k) - 0.25) * 1.4;
    const aside = ((i * 0.618) % 1) - 0.5;
    // Out quickly, before the body begins.
    const wide = (i % 2 ? 1 : -1) * out * Math.min(1, k * 4) * (1 + aside * 0.25);
    part.scale.setScalar(Math.max(0.001, size));
    part.position.set(
      from[0] + (to[0] - from[0]) * k + (wide * (to[2] - from[2])) / far + aside * 0.1 * k,
      from[1] + (to[1] - from[1]) * k + high * Math.sin(Math.PI * k),
      from[2] + (to[2] - from[2]) * k - (wide * (to[0] - from[0])) / far + aside * 0.06,
    );
  }
}
