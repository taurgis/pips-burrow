/**
 * @file Pip on his way through the hill (contracts.js, `Pose`): this game's own
 * layer over the fox that all Pip games share. Each frame his mood moves him as
 * ever, and then what the pose asks (travel/gaits/pip.js) is laid over it: legs,
 * hips and back, arms where they are needed, ears and tail. A mood goes on in his
 * face, and in his arms when the pose leaves them free.
 *
 * Whatever a mood does, he stays within his room: nose and paws near his middle,
 * and in the hill nothing higher than the roof.
 */

import { Euler, Matrix4, Quaternion, Vector3 } from 'three';
import { duck, PIP_SIZE, PIP_UNIT, pipSheet } from '../travel/gaits/pip.js';
import { ease } from '../travel/gaits/ease.js';
import { moveExtras } from './extras.js';
import { BONES, SIZE } from './pipModel.js';

/** @typedef {import('../../contracts.js').Pose} Pose */

/** Seconds in which one pose turns into another. */
const BLEND = 0.34;
/** The lowest the middle of a paw may be. */
const PAW_FLOOR = 0.072;
/** How far from his middle a paw and the tip of his nose may come, in model units. */
const PAW_ROOM = 0.245;
/** On a ladder he has to get hold of it. */
const PAW_ROOM_CLIMB = 0.275;
const NOSE_ROOM = 0.31;
/** The highest he may be under a roof, standing and in a leap, in world units. */
const ROOF = 0.985;
const ROOF_LEAP = 0.87;
/** Sitting down further than this would put him into the floor. */
const HIPS_LOW = -0.018;
/**
 * A jump in what is asked of a foot between two frames: the walk started somewhere else. A push
 * played fast moves a foot further in one picture, so the ground covered in it is allowed for.
 */
const JUMP = 0.07;
const STRIDE_MOST = 0.25;
/** Turning, and for a moment after, his feet are off the floor: a quick little hop round, so that they never twist. */
const SPIN_LIFT = 0.03;
const SPIN_REST = 0.12;

/** His tail as joint to joint directions: curled close round him as he sits, and up behind him. */
const TAIL_SIT = [[0.8, -0.28, -0.53], [0.73, 0.15, 0.66], [0.08, 0.7, 0.71], [-0.42, 0.84, 0.34]];
const TAIL_UP = [[0.2, 0.72, -0.66], [0.04, 1, 0], [0, 0.85, 0.52], [0, 0.66, 0.75]];
/** Round his left side to his feet. */
const TAIL_WRAP = [[0.93, -0.32, 0.2], [0.24, 0, 0.97], [-0.7, 0.05, 0.71], [-0.97, 0.15, 0.18]];
/** The piece of tail past its last bone, at rest. */
const TAIL_TIP = [-0.03, 0.13, 0.04];
const TAIL_TIP_LONG = Math.hypot(...TAIL_TIP);
/** The lowest each joint of the tail may be while the walk holds it, in model units: it is thick. */
const TAIL_FLOOR = [0.097, 0.09, 0.08];
/** How far from his middle a joint of it may be then. */
const TAIL_ROOM = 0.22;
/** And the tip of an ear. */
const EAR_ROOM = 0.31;

const mix = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ k) => a + (b - a) * k;
const FEET = [['footL', 'fl'], ['footR', 'fr']];

const [target, line, bend, way, elbow] = Array.from({ length: 5 }, () => new Vector3());
const joint = new Vector3();
const [upper, lower, spare, acc] = Array.from({ length: 4 }, () => new Quaternion());
const chest = new Matrix4();
const skull = new Matrix4();
const inverse = new Matrix4();
const euler = new Euler();
const scale = new Vector3();

/**
 * The shared shape, fitted to this game's legs (extras.js). The stub of a hind
 * leg, stretched from hips to foot, is tucked away inside the haunch, and each
 * haunch hangs on a bone of its own. Sitting, he looks exactly as before.
 */
export function fitShape(geometry) {
  const { position, skinIndex, skinWeight } = geometry.attributes;
  const bone = (name) => BONES.findIndex((entry) => entry.name === name);
  const hips = bone('hips');
  const feet = [bone('footL'), bone('footR')];
  const haunches = [bone('haunchL'), bone('haunchR')];
  for (let i = 0; i < position.count; i++) {
    if (skinIndex.getX(i) !== hips) continue;
    const other = skinIndex.getY(i);
    if (feet.includes(other)) {
      const side = other === feet[0] ? 1 : -1;
      position.setXYZ(i, side * 0.11 * SIZE, 0.11 * SIZE, -0.02 * SIZE);
      skinWeight.setXY(i, 1, 0);
    } else if (other === hips) {
      // Only the haunches hang on the hips alone.
      const haunch = haunches[position.getX(i) > 0 ? 0 : 1];
      skinIndex.setXY(i, haunch, haunch);
    }
  }
  return geometry;
}

/** Where his chest and head are now, in the space of his skin. */
function measure(bones) {
  bones.hips.updateMatrix();
  bones.chest.updateMatrix();
  bones.head.updateMatrix();
  chest.multiplyMatrices(bones.hips.matrix, bones.chest.matrix);
  skull.multiplyMatrices(chest, bones.head.matrix);
}

/**
 * Bring a paw towards a place (`share` 0 to 1 of the way there from where his
 * mood has it), but never further from his middle than there is room.
 */
function reach(bones, side, at, { share, high, out, was, rate, most }) {
  const s = side === 'L' ? 1 : -1;
  const arm = bones[`arm${side}`];
  const fore = bones[`fore${side}`];
  const paw = bones[`paw${side}`];
  // Where his mood has the paw.
  target.copy(paw.position).applyQuaternion(fore.quaternion).add(fore.position);
  target.applyQuaternion(arm.quaternion).add(arm.position).applyMatrix4(chest);
  if (share > 0) target.lerp(way.set(...at).multiplyScalar(SIZE), share);
  const far = Math.hypot(target.x, target.z);
  const room = most * SIZE;
  const tooFar = far > room || target.y > high * SIZE || target.y < PAW_FLOOR * SIZE;
  if (share <= 0 && !tooFar) {
    was.set(0, 0, 0);
    return;
  }
  if (far > room) {
    target.x *= room / far;
    target.z *= room / far;
  }
  target.y = Math.min(Math.max(target.y, PAW_FLOOR * SIZE), high * SIZE);

  target.applyMatrix4(inverse.copy(chest).invert());
  const upperRest = fore.userData.home;
  const lowerRest = paw.userData.home;
  const [long1, long2] = [upperRest.length(), lowerRest.length()];
  line.copy(target).sub(arm.position);
  const length = Math.max(0.09 * SIZE, line.length());
  const grow = Math.min(1.14, Math.max(1, length / (long1 + long2 - 1e-4)));
  const [a, b] = [long1 * grow, long2 * grow];
  const span = Math.min(length, (a + b) * 0.9999);
  way.copy(line).normalize();
  // The elbow lies on a circle round the line from shoulder to paw: out and back.
  const along = (a * a - b * b + span * span) / (2 * span);
  bend.set(s * 0.8 * out, out * 0.5 - 1, -0.8);
  bend.addScaledVector(way, -bend.dot(way));
  // From where it was, so that it never swings over at once.
  was.addScaledVector(way, -was.dot(way));
  if (was.lengthSq() > 0.01) bend.normalize().multiplyScalar(rate).add(was.normalize().multiplyScalar(1 - rate));
  was.copy(bend.normalize());
  elbow.copy(way).multiplyScalar(along).addScaledVector(bend, Math.sqrt(Math.max(0, a * a - along * along)));
  upper.setFromUnitVectors(line.copy(upperRest).normalize(), bend.copy(elbow).normalize());
  arm.quaternion.copy(upper);
  fore.position.copy(upperRest).multiplyScalar(grow);
  elbow.multiplyScalar(-1).addScaledVector(way, span).normalize().applyQuaternion(spare.copy(upper).invert());
  lower.setFromUnitVectors(line.copy(lowerRest).normalize(), elbow);
  fore.quaternion.copy(lower);
  paw.position.copy(lowerRest).multiplyScalar(grow);
  paw.quaternion.identity();
}

/**
 * One piece of his tail, `long` from `from` along `way`: turned up where it would
 * reach too far out or lie in the floor. Moves `from` on to its far end.
 */
function hold(dir, from, long, floor) {
  const x = from.x + dir.x * long;
  const z = from.z + dir.z * long;
  const far = Math.hypot(x, z) / (TAIL_ROOM * SIZE);
  if (far > 1) {
    dir.x = (x / far - from.x) / long;
    dir.z = (z / far - from.z) / long;
    dir.y = Math.sqrt(Math.max(0, 1 - dir.x * dir.x - dir.z * dir.z));
    dir.normalize();
  }
  const least = floor === undefined ? -1 : Math.min(0.95, (floor * SIZE - from.y) / long);
  if (dir.y < least) {
    const flat = Math.sqrt((1 - least * least) / Math.max(1e-6, dir.x * dir.x + dir.z * dir.z));
    dir.set(dir.x * flat, least, dir.z * flat);
  }
  from.addScaledVector(dir, long);
}

/** His tail, curled close, held up or wrapped round him, with what is left of its wag. */
function tail(bones, { up, side, wrap, wag }, beat, share) {
  const list = [bones.tail1, bones.tail2, bones.tail3, bones.tail4];
  const { hips } = bones;
  list[0].position.lerp(list[0].userData.home, share);
  acc.copy(hips.quaternion);
  hips.updateMatrix();
  joint.copy(list[0].position).applyMatrix4(hips.matrix);
  list.forEach((bone, i) => {
    way.set(...TAIL_SIT[i]).normalize().lerp(line.set(...TAIL_UP[i]).normalize(), up).normalize();
    way.lerp(line.set(...TAIL_WRAP[i]).normalize(), wrap);
    way.x += side;
    way.normalize();
    way.applyEuler(euler.set(0, wag * Math.sin(beat - i * 0.6), 0));
    const rest = list[i + 1]?.userData.home;
    hold(way, joint, rest ? rest.length() : TAIL_TIP_LONG * SIZE, TAIL_FLOOR[i]);
    way.applyQuaternion(spare.copy(acc).invert());
    if (rest) line.copy(rest).normalize();
    else line.set(...TAIL_TIP).normalize();
    bone.quaternion.slerp(upper.setFromUnitVectors(line, way), share);
    acc.multiply(bone.quaternion);
  });
}

/** Move his hips so that a point of his head comes within `room` of his middle. */
function keepIn(bones, point, room) {
  const far = Math.hypot(point.x, point.z);
  if (far <= room * SIZE) return;
  const back = 1 - (room * SIZE) / far;
  bones.hips.position.x -= point.x * back;
  bones.hips.position.z -= point.z * back;
  measure(bones);
}

/**
 * Nose and crown stay where there is room: the upper body moves back, sits lower
 * and at last squeezes.
 */
function fit(bones, cap) {
  const { hips } = bones;
  measure(bones);
  keepIn(bones, target.set(0, 0.12 * SIZE, 0.284 * SIZE).applyMatrix4(skull), NOSE_ROOM);
  for (const ear of [bones.earL, bones.earR]) {
    ear.updateMatrix();
    keepIn(bones, target.set(0, 0.19 * SIZE, 0).applyMatrix4(ear.matrix).applyMatrix4(skull), EAR_ROOM);
  }
  if (cap === Infinity) return;
  let top = target.set(0, 0.292 * SIZE, 0).applyMatrix4(skull).y;
  for (const ear of [bones.earL, bones.earR]) {
    top = Math.max(top, target.set(0, 0.19 * SIZE, 0).applyMatrix4(ear.matrix).applyMatrix4(skull).y);
  }
  let over = top - cap * SIZE;
  if (over <= 0) return;
  const drop = Math.min(over, Math.max(0, hips.position.y - hips.userData.home.y - HIPS_LOW * SIZE));
  hips.position.y -= drop;
  over -= drop;
  if (over > 0) hips.scale.y *= 1 - over / Math.max(0.1, top - drop - hips.position.y);
}

/**
 * @param {any} fox the fox of Fox.js
 * @param {import('three').Object3D} group what is placed and turned: the fox is inside it
 */
export function createWalk(fox, group) {
  const { bones } = fox;
  /** The pose he is in, or null: only his moods. */
  let pose = null;
  /** How much he is on the board at all, 0 to 1. */
  let posed = 0;
  let calm = false;
  let beat = 0;
  /** Where each elbow was, for `reach`. */
  const elbows = [new Vector3(), new Vector3()];
  /** What is asked of him, what was asked a frame ago, and what is left of the pose before. */
  let shown = pipSheet('stand');
  let asked = shown;
  /** @type {Partial<import('../travel/gaits/pip.js').Sheet>|null} */
  let rest = null;
  let since = 0;
  let how = 'stand';
  /** The ground covered and the way he faced a frame ago, and how much of the hop round is on. */
  let farWas = 0;
  let turnWas = 0;
  let spin = 0;
  /** Not posed yet: the first pose is simply there. */
  let fresh = true;

  /** The sheet of this moment, with the last one fading out of it. */
  function sheet(dt) {
    // `far` is ground in the world: in a board that draws him larger, a step covers more of it.
    const stretch = PIP_SIZE / group.getWorldScale(scale).x;
    const far = (pose?.far ?? 0) * stretch;
    const next = pipSheet(pose?.how ?? 'stand', pose?.k ?? 0, {
      far, y: pose ? (pose.y * PIP_SIZE) / stretch : 0,
      low: pose?.low ?? 0, turn: pose?.turn ?? 0, calm,
    });
    const name = pose?.how ?? 'stand';
    const covered = Math.abs(far - farWas);
    farWas = far;
    const most = JUMP + (covered < STRIDE_MOST ? covered * 2 : 0);
    const jumped = FEET.some(([, f]) => Math.abs(next[`${f}z`] - asked[`${f}z`]) > most);
    if (name !== how || jumped) {
      rest = {};
      for (const key of Object.keys(next)) rest[key] = shown[key] - next[key];
      since = 0;
      how = name;
    }
    asked = next;
    if (!rest) {
      shown = next;
      return;
    }
    since += dt;
    const b = ease(since / BLEND);
    shown = { ...next };
    for (const key of Object.keys(next)) shown[key] += rest[key] * (1 - b);
    // A foot that has to move elsewhere is picked up, not dragged.
    for (const [, f] of FEET) shown[`${f}y`] += Math.min(0.04, Math.hypot(rest[`${f}x`], rest[`${f}z`]) * 0.5) * Math.sin(Math.PI * b);
    if (b >= 1) rest = null;
  }

  /** Standing up, his haunches are drawn in and up, so that the legs under them show. */
  function haunches(w) {
    for (const name of ['haunchL', 'haunchR']) {
      const side = name === 'haunchL' ? 1 : -1;
      const bone = bones[name];
      bone.scale.set(mix(1, 0.72, w), mix(1, 0.8, w), mix(1, 0.72, w));
      bone.position.copy(bone.userData.home);
      bone.position.x -= side * 0.028 * SIZE * w;
      bone.position.y += 0.012 * SIZE * w;
    }
  }

  function lay(rate) {
    const s = shown;
    const { hips, head, earL, earR, lids, mouth } = bones;
    const w = s.w;
    const { home } = hips.userData;
    hips.position.set(
      mix(hips.position.x, home.x + s.hx * SIZE, w),
      mix(hips.position.y, home.y + s.hy * SIZE, w),
      mix(hips.position.z, home.z + s.hz * SIZE, w),
    );
    hips.rotation.set(mix(hips.rotation.x, s.hp, w), mix(hips.rotation.y, s.hyaw, w), mix(hips.rotation.z, s.hr, w));
    hips.scale.set(mix(hips.scale.x, 1, w), mix(hips.scale.y, s.sq, w), mix(hips.scale.z, 1, w));
    const trunk = bones.chest.rotation;
    trunk.set(mix(trunk.x, s.cp, w), mix(trunk.y, s.cyaw, w), mix(trunk.z, s.cr, w));
    head.rotation.x += s.headp;
    head.rotation.y += s.heady - s.cyaw * w;
    head.rotation.z += s.headr;
    // Flattened: back, and out to the sides.
    for (const [ear, side] of [[earL, 1], [earR, -1]]) {
      ear.rotation.x = mix(ear.rotation.x, -1.15, s.ear);
      ear.rotation.z = mix(ear.rotation.z, -0.5 * side, s.ear);
    }
    haunches(s.w);
    if (s.lids >= 0.3) lids.scale.set(1, Math.max(lids.scale.x > 0.5 ? lids.scale.y : 0, Math.min(1, s.lids)), 1);
    const open = Math.min(1.35, Math.max(mouth.scale.x > 0.5 ? mouth.scale.y : 0, s.mouth));
    if (open >= 0.04) mouth.scale.set(0.75 + 0.25 * open, open, 1);
    for (const [name, f] of FEET) {
      const foot = bones[name];
      foot.position.set(
        mix(foot.position.x, s[`${f}x`] * SIZE, w),
        mix(foot.position.y, s[`${f}y`] * SIZE, w) + spin * SPIN_LIFT * SIZE,
        mix(foot.position.z, s[`${f}z`] * SIZE, w),
      );
      foot.rotation.x = mix(foot.rotation.x, s[`${f}p`], w);
    }
    const low = duck(pose?.how ?? 'stand', pose?.low);
    const roof = (pose?.how === 'leap' ? ROOF_LEAP : ROOF) / PIP_UNIT;
    fit(bones, low > 0 ? roof + (1 - low) * 0.6 : Infinity);
    // After his hips are where they stay. Sitting in the open, his tail stays his mood's own.
    tail(bones, s, beat, posed * Math.max(s.w, s.up, s.wrap));
    measure(bones);
    const high = 0.62 + (1 - low) * 0.6;
    const room = pose?.how === 'climb' ? PAW_ROOM_CLIMB : PAW_ROOM;
    const arms = { share: s.aw, high, out: s.out, rate, most: room };
    reach(bones, 'L', [s.plx, s.ply, s.plz], { ...arms, was: elbows[0] });
    reach(bones, 'R', [s.prx, s.pry, s.prz], { ...arms, was: elbows[1] });
    moveExtras(bones);
  }

  return {
    /** @param {Pose|null} at */
    set(at) {
      pose = at;
      if (!at) return;
      group.position.set(at.x, at.y, at.z);
      group.rotation.order = 'YXZ';
      group.rotation.set(at.tilt?.[0] ?? 0, at.turn, at.tilt?.[1] ?? 0);
    },
    /** A finger or a level change needs him at once: no blend from what he did before. */
    get moving() { return Boolean(rest) || (pose !== null && pose.how !== 'stand'); },
    setCalm(next) { calm = Boolean(next); },
    /** After the fox has moved in this frame. */
    update(dt) {
      if (fresh && pose) {
        fresh = false;
        how = pose.how;
        turnWas = pose.turn;
        posed = 1;
      }
      const goal = pose ? 1 : 0;
      posed = calm ? goal : posed + Math.sign(goal - posed) * Math.min(Math.abs(goal - posed), dt / BLEND);
      sheet(dt);
      const turned = pose ? Math.abs(Math.atan2(Math.sin(pose.turn - turnWas), Math.cos(pose.turn - turnWas))) : 0;
      turnWas = pose?.turn ?? turnWas;
      // Faster than a slow look round: on his feet he would screw them into the floor.
      spin = turned > dt ? 1 : Math.max(0, spin - dt / SPIN_REST);
      if (posed <= 0 && !rest) return;
      if (!calm) beat = (beat + dt * (how === 'go' ? 9 : 2.2)) % (2 * Math.PI);
      lay(Math.min(1, dt * 14));
    },
  };
}
