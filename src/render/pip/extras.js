/**
 * @file What only this game's Pip has: legs with knees. The shared fox sits, and
 * his hind legs are a stub under each haunch. Here he walks, so each leg is a
 * thigh and a shin that always join his haunch to his foot, the knee forward,
 * and each haunch has a bone of its own, to draw it in when he stands up.
 * (In Pip's Wind-Ups this file holds his key.)
 */

import { Vector3 } from 'three';
import { blob } from '../engine/geo.js';

/** Where the legs hang while he sits, in model units: hip, knee. */
const HIP = [0.11, 0.09, 0];
const KNEE = [0.114, 0.085, 0.057];
/** Both pieces of a leg are made this long, hanging straight down, and stretched to fit. */
const LONG = 0.08;
/** The leg as long as it is when he stands, and how far a knee may stick out. */
const LEG = 0.17;
const BEND = 0.045;
const FUR = '#f07f2c';
const SOCK = '#3b2417';

const SIDES = /** @type {const} */ ([['L', 1], ['R', -1]]);

/** The middle of a haunch, as the shared fox has it. */
const HAUNCH = [0.125, 0.12, -0.02];

export const extraBones = SIDES.flatMap(([side, s]) => [
  { name: `haunch${side}`, parent: 'hips', at: [s * HAUNCH[0], HAUNCH[1], HAUNCH[2]] },
  { name: `thigh${side}`, parent: null, at: [s * HIP[0], HIP[1], HIP[2]] },
  { name: `shin${side}`, parent: null, at: [s * KNEE[0], KNEE[1], KNEE[2]] },
]);

/** A smooth piece from a joint downwards: its ends overlap the next one. */
const piece = (d, [x, y, z], thick, colour) => blob({
  c: [x, y - LONG / 2, z], r: [thick, LONG * 0.66, thick], seg: d.small,
}, colour);

/** @param {any} d the detail of Pip */
export function extraParts(d) {
  return SIDES.flatMap(([side, s]) => {
    const hip = [s * HIP[0], HIP[1], HIP[2]];
    const knee = [s * KNEE[0], KNEE[1], KNEE[2]];
    return [
      [`thigh${side}`, [piece(d, hip, 0.044, FUR)]],
      [`shin${side}`, [piece(d, knee, 0.034, SOCK)]],
    ];
  });
}

const down = new Vector3(0, -1, 0);
const [hip, ankle, knee, out, way] = Array.from({ length: 5 }, () => new Vector3());

/** Put one piece from `from` to `to`, in the space of the bones. */
function span(bone, from, to, size) {
  way.copy(to).sub(from);
  const length = way.length();
  bone.position.copy(from);
  bone.quaternion.setFromUnitVectors(down, way.divideScalar(length || 1));
  bone.scale.set(1, length / (LONG * size), 1);
}

/**
 * Join haunch and foot. The fox calls it for its moods, and the walk again after
 * it has moved him.
 * @param {Record<string, any>} bones
 */
export function moveExtras(bones, _out, _size) {
  const { hips } = bones;
  if (!bones.thighL) return;
  // The fox is built at a size of its own: read it from where the hips belong.
  const size = hips.userData.home.y / 0.1;
  hips.updateMatrix();
  for (const [side, s] of SIDES) {
    hip.set(s * HIP[0] * size, (HIP[1] - 0.1) * size, (HIP[2] + 0.02) * size).applyMatrix4(hips.matrix);
    const foot = bones[`foot${side}`];
    ankle.set(0, 0.014 * size, -0.012 * size).add(foot.position);
    knee.copy(hip).add(ankle).multiplyScalar(0.5);
    // Forward, square to the line of the leg.
    way.copy(ankle).sub(hip);
    const length = way.length();
    out.set(0, 0, 1);
    if (length > 1e-6) out.addScaledVector(way, -out.dot(way) / (length * length)).normalize();
    const half = (LEG * size) / 2;
    knee.addScaledVector(out, Math.min(BEND * size, Math.sqrt(Math.max(0, half * half - (length / 2) ** 2))));
    span(bones[`thigh${side}`], hip, knee, size);
    span(bones[`shin${side}`], knee, ankle, size);
  }
}
