/**
 * @file Legs for the guests of parts 7 to 13 that stand on the ground: a leg
 * from the hip and a paw of its own under it, so that a paw lies flat where it
 * is put down while the leg reaches for it. The sole is lowest right under the
 * pivot of the paw, so that a body that turns does not move it.
 */

import { Vector3 } from 'three';
import { blob, soft } from '../engine/geo.js';
import { reach } from './gait.js';
import { limb } from './shapes.js';
import { ease, mix } from './tween.js';

/** @typedef {{ key: string, hip: number[], foot: number[], phase: number, ankle: number }} Leg */

/** @param {string} key @param {number[]} hip @param {number[]} foot under it, on the ground
 *  @param {number} phase of its steps @param {number} [ankle] height of the end of the leg */
export const leg = (key, hip, foot, phase, ankle = 0.045) => ({ key, hip, foot, phase, ankle });

/** What `walker` of gait.js needs to know of the legs. @param {Leg[]} legs */
export const feetOf = (legs) => Object.fromEntries(legs.map(({ key, foot, phase }) => [key, { at: [foot[0], foot[2]], phase }]));

/** The names of the paws: the bones that may not slide. @param {Leg[]} legs */
export const pawsOf = (legs) => legs.map(({ key }) => `paw${key}`);

/**
 * @param {Leg[]} legs @param {any} detail
 * @param {{ fur: string, paw?: string, thick: number, size: number[], claw?: string | null, end?: number }} look
 *   `size` is the paw as halves `[x, y, z]`
 */
export function legParts(legs, detail, { fur, paw = fur, thick, size: [sx, sy, sz], claw = null, end = 0.8 }) {
  return legs.flatMap(({ key, hip, foot, ankle }) => {
    const [fx, , fz] = foot;
    // Nearly straight: a bend would swing under the ground when the leg turns.
    const knee = [mix(hip[0], fx, 0.55), mix(hip[1], ankle, 0.5), mix(hip[2], fz, 0.45)];
    const claws = claw ? [-1, 0, 1].map((i) => blob({
      c: [fx + i * sx * 0.55, sy * 0.95, fz + sz * 0.95], r: [sx * 0.17, sy * 0.42, sz * 0.32], seg: detail.tiny,
    }, soft(claw))) : [];
    return [
      { name: `leg${key}`, in: 'root', pivot: hip, shapes: [limb([hip, knee, [fx, ankle, fz]], thick, fur, detail, end)] },
      { name: `paw${key}`, in: 'root', pivot: foot, shapes: [blob({ c: [fx, sy, fz], r: [sx, sy, sz], seg: detail.small }, soft(paw))], details: claws },
    ];
  });
}

const point = new Vector3();
const build = new Vector3();
const way = new Vector3();

/**
 * A leg that reaches far keeps its own thickness: `reach` grows it all round.
 * `thin` from 0, as `reach` left it, to 1, only longer. It is stretched up and
 * down, as it was built; its two ends stay where they are.
 */
function slim(bone, { hip, foot, ankle }, thin) {
  build.set(foot[0] - hip[0], ankle - hip[1], foot[2] - hip[2]);
  const long = build.length() * bone.scale.x;
  const round = mix(bone.scale.x, 1, thin);
  const x = build.x * round;
  const z = build.z * round;
  const down = Math.sqrt(Math.max(0, long * long - x * x - z * z)) / Math.abs(build.y);
  way.set(0, 0, 1).set(x, build.y * down, z).normalize();
  build.multiplyScalar(bone.scale.x).applyQuaternion(bone.quaternion).normalize();
  bone.quaternion.setFromUnitVectors(way, build);
  bone.scale.set(round, down, round);
}

/** Where a point of the body, as it was built, is now, in the frame of the root.
 *  @param {any} body its bone, already placed @param {number[]} pivot of the body @param {number[]} at */
export function onBody(body, pivot, at) {
  point.set(at[0] - pivot[0], at[1] - pivot[1], at[2] - pivot[2]).multiply(body.scale)
    .applyQuaternion(body.quaternion).add(body.position);
  return [point.x, point.y, point.z];
}

/**
 * Where a paw is: where the walk has it (`out`, away from its place), or as far
 * as `lifted` says on its way to `held`, a point of its own such as under the chin.
 * @param {Leg} spec @param {number[] | undefined} out @param {number} [lifted] 0 to 1
 * @param {number[]} [held]
 */
export function pawAt({ foot }, out = [0, 0, 0], lifted = 0, held = foot) {
  // Up first and then along, and the other way about down: no sliding over the ground.
  const up = ease(0, 0.7, lifted);
  const along = ease(0.2, 1, lifted);
  return [mix(foot[0] + out[0], held[0], along), mix(foot[1] + out[1], held[1], up), mix(foot[2] + out[2], held[2], along)];
}

/** Put a leg from its hip to its paw. @param {Record<string, any>} bone @param {Leg} spec
 *  @param {number[]} hip @param {number[]} at the sole @param {number} [tilt] toes down
 *  @param {number} [thin] 0 to 1, for a leg that reaches far (see `slim`) */
export function setLeg(bone, spec, hip, at, tilt = 0, thin = 0) {
  const paw = bone[`paw${spec.key}`];
  paw.position.set(at[0], at[1], at[2]);
  paw.rotation.x = tilt;
  const long = bone[`leg${spec.key}`];
  reach(long, spec.hip, [spec.foot[0], spec.ankle, spec.foot[2]], hip, [at[0], at[1] + spec.ankle, at[2]]);
  if (thin) slim(long, spec, thin);
}
