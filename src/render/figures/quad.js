/**
 * @file The body plan of an animal on four legs: its joints, its legs that walk,
 * and how a set of plain numbers (`Shape`) becomes the joints. Rabbit, mole and
 * hedgehog use it; an animal that is built another way (a shelduck, a bat) gives
 * a `bend` of its own (kinds.js).
 *
 * Joints are in the animal's own frame at rest: +z is where it looks, +x its
 * left, y 0 the floor. How the body moves as a whole (a bound, a somersault)
 * comes from `render/travel/gaits/`, so that the balls of the gap test move with
 * it (`moveWith`, quad-pose.js). A paw is a joint of its own that is put exactly where the
 * numbers say, and its leg is turned and stretched from the hip to it: a paw
 * that stands stays where it stands, whatever the body does above it.
 */

import { Euler, Matrix4, Quaternion, Vector3 } from 'three';
import { FEET, pawFloor } from './quad-pose.js';

/** @typedef {import('./quad-pose.js').Triple} Triple */
/** @typedef {import('./quad-pose.js').Plan} Plan */
/** @typedef {import('./quad-pose.js').Shape} Shape */

/** @param {Plan} plan @returns {[string, string|null, Triple][]} each joint, its parent and its place */
export function jointsOf(plan) {
  /** @type {[string, string|null, Triple][]} */
  const joints = [['root', null, [0, 0, 0]], ['move', 'root', [0, 0, 0]], ['body', 'move', plan.body], ['head', 'body', plan.head]];
  if (plan.rump) joints.push(['rump', 'body', plan.rump]);
  for (const ear of /** @type {const} */ (['earL', 'earR'])) if (plan[ear]) joints.push([ear, 'head', plan[ear]]);
  joints.push(['eyes', 'head', plan.eyes], ['nose', 'head', plan.nose]);
  if (plan.tail) joints.push(['tail', plan.rump ? 'rump' : 'body', plan.tail]);
  for (const foot of FEET) {
    joints.push([`leg_${foot}`, 'root', plan.hips[foot]], [`paw_${foot}`, 'root', plan.paws[foot]]);
  }
  if (plan.ball) joints.push(['ball', 'root', [0, plan.ball.y, 0]]);
  return joints;
}

/* ---------------------------------------------------------------- joints */

const DOWN = new Vector3(0, -1, 0);
const RIGHT = new Vector3(1, 0, 0);
const euler = new Euler();
const turn = new Quaternion();
const whole = new Quaternion();
const still = new Quaternion();
const moveMatrix = new Matrix4();
const bodyMatrix = new Matrix4();
const pivot = new Vector3();
const hip = new Vector3();
const paw = new Vector3();
const spot = new Vector3();

/** The joints of one animal by name, with where each stands at rest. */
/** @typedef {Record<string, { bone: import('three').Bone, rest: Triple, parent: Triple }>} Rig */

function place(joint, x = 0, y = 0, z = 0) {
  const { bone, rest, parent } = joint;
  bone.position.set(rest[0] - parent[0] + x, rest[1] - parent[1] + y, rest[2] - parent[2] + z);
}

function aim(joint, x, y, z) {
  joint.bone.quaternion.setFromEuler(euler.set(x, y, z, 'YXZ'));
}

/** The whole animal: squashed about the feet, turned about its middle, lifted (as body.js moves its balls). */
function moveAll(move, s) {
  move.quaternion.setFromEuler(euler.set(s.rpitch, 0, s.rroll, 'XYZ'));
  pivot.set(0, s.pivot, 0).applyQuaternion(move.quaternion);
  move.position.set(-pivot.x, s.pivot + s.ry - pivot.y, s.rz - pivot.z);
  move.scale.set(s.rsx, s.rsy, s.rsx);
  moveMatrix.compose(move.position, move.quaternion, move.scale);
}

/** Head, ears, eyes, nose and tail. */
function bendHead(rig, s) {
  place(rig.head, 0, -s.headDrop, s.headFwd);
  aim(rig.head, s.headPitch, s.headYaw, s.headRoll);
  if (rig.earL) {
    place(rig.earL);
    place(rig.earR);
    aim(rig.earL, -s.earBack, 0, -s.earL);
    aim(rig.earR, -s.earBack, 0, s.earR);
  }
  place(rig.eyes);
  rig.eyes.bone.scale.set(1, Math.max(0.08, s.eyes), 1);
  place(rig.nose, 0, s.noseY, 0);
  if (rig.tail) {
    place(rig.tail);
    aim(rig.tail, s.tailPitch, s.tailYaw, 0);
  }
}

/** A paw where the numbers say, and its leg from the hip to it. */
function bendLeg(plan, rig, s, foot, left) {
  const leg = rig[`leg_${foot}`].bone;
  const sole = rig[`paw_${foot}`].bone;
  const [bx, by, bz] = plan.body;
  const from = plan.hips[foot];
  const rest = plan.paws[foot];
  const hind = foot[0] === 'h' ? 1 : 0;
  hip.set(from[0] - bx, from[1] - by + hind * s.rumpY, from[2] - bz + hind * s.rumpZ).applyMatrix4(bodyMatrix);
  paw.set(s[`${foot}x`], s[`${foot}y`], s[`${foot}z`]);
  // Off the floor the paws go where the body goes.
  if (s.carry > 0) paw.lerp(spot.set(paw.x - bx, paw.y - by, paw.z - bz).applyMatrix4(bodyMatrix), s.carry);
  paw.y = Math.max(paw.y, pawFloor(plan, s, foot));
  // Curled up, they are inside the ball.
  if (s.shrink > 0) paw.lerp(spot.set(0, plan.ball.y, 0), s.shrink);
  sole.position.copy(paw);
  sole.quaternion.copy(still).slerp(whole, s.carry);
  sole.quaternion.multiply(turn.setFromAxisAngle(RIGHT, foot[0] === 'f' ? s.frontPitch : s.hindPitch));
  sole.scale.setScalar(left);

  // From the hip to the ankle above the paw.
  spot.set(0, plan.ankle, 0).applyQuaternion(sole.quaternion).multiplyScalar(left).add(paw).sub(hip);
  const long = spot.length();
  const rested = Math.hypot(rest[0] - from[0], rest[1] + plan.ankle - from[1], rest[2] - from[2]);
  leg.position.copy(hip);
  if (long > 1e-5) leg.quaternion.setFromUnitVectors(DOWN, spot.divideScalar(long));
  leg.scale.set(left, Math.min(1.9, Math.max(0.35, long / rested)) * left, left);
}

/**
 * Every joint from the numbers. The root is left alone: the pose places that.
 * @param {Plan} plan @param {Rig} rig @param {Shape} s
 */
export function bendQuad(plan, rig, s) {
  const left = 1 - s.shrink;
  const [bx, by, bz] = plan.body;
  const body = rig.body.bone;
  moveAll(rig.move.bone, s);
  body.position.set(bx, by + s.bob, bz + s.fwd);
  aim(rig.body, s.pitch, s.yaw, s.roll);
  body.scale.set((1 + s.squash * 0.35 - s.long * 0.3) * left, (1 - s.squash - s.long * 0.4) * left, (1 + s.squash * 0.25 + s.long) * left);
  whole.copy(rig.move.bone.quaternion).multiply(body.quaternion);
  bodyMatrix.compose(body.position, body.quaternion, body.scale).premultiply(moveMatrix);
  bendHead(rig, s);
  // Only the back is drawn out: the head stays the shape it is.
  rig.head.bone.scale.set(1 / (1 - s.long * 0.3), 1 / (1 - s.long * 0.4), 1 / (1 + s.long));
  if (rig.rump) place(rig.rump, 0, s.rumpY, s.rumpZ);
  for (const foot of FEET) bendLeg(plan, rig, s, foot, left);
  if (rig.ball) {
    rig.ball.bone.position.set(0, plan.ball.y + s.bob, 0);
    aim(rig.ball, s.spin, 0, 0);
    rig.ball.bone.scale.setScalar(s.ball);
  }
}

/** A leg is built straight down from its hip, this long at rest. @param {Plan} plan @param {string} foot */
export const legLength = (plan, foot) => {
  const [a, b] = [plan.hips[foot], plan.paws[foot]];
  return Math.hypot(b[0] - a[0], b[1] + plan.ankle - a[1], b[2] - a[2]);
};
