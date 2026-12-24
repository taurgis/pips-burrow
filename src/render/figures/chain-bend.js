/**
 * @file The bones of the extra joints of chain.js, put where its numbers say.
 */

import { Quaternion, Vector3 } from 'three';

const AXES = { x: new Vector3(1, 0, 0), y: new Vector3(0, 1, 0), z: new Vector3(0, 0, 1) };
const one = new Quaternion();

/**
 * @param {import('./chain.js').Extras} extras @param {import('./quad.js').Rig} rig
 * @param {Record<string, number>} s
 */
export function bendChain(extras, rig, s) {
  const frames = extras.frames(s);
  for (const [name] of extras.joints) {
    const { bone, rest, parent } = rig[name];
    const { move = [0, 0, 0], turns = [], size = 1 } = frames[name] ?? {};
    bone.scale.setScalar(size);
    bone.position.set(rest[0] - parent[0] + move[0], rest[1] - parent[1] + move[1], rest[2] - parent[2] + move[2]);
    bone.quaternion.identity();
    for (const [axis, angle] of turns) bone.quaternion.premultiply(one.setFromAxisAngle(AXES[axis], angle));
  }
}
