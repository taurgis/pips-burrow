/**
 * @file Pip on his way through the hill (contracts.js, `Pose`), and in his moods.
 * Each frame the pose gives a sheet (poses.js), one pose turns into the next, and
 * his mood (motion.js, shared by all Pip games) moves what the pose leaves free:
 * head, ears, eyes and mouth always, his front paws when he sits.
 *
 * Whatever a mood does, he stays within his room: nose and paws near his middle,
 * and under a roof nothing higher than it.
 */

import { Vector3 } from 'three';
import { ease } from '../../travel/gaits/ease.js';
import { duck, hopping, mix, PAWS, pawsApart, PIP_SIZE, pipSheet, TAIL_WRAP } from './poses.js';
import { TAIL_R } from './rig.js';

/** @typedef {import('../../../contracts.js').Pose} Pose */
/** @typedef {import('./poses.js').Sheet} Sheet */

/** Seconds in which one pose turns into another, and in which a paw is picked up. */
const BLEND = 0.37;
const QUICK = 0.06;
/**
 * A jump in where a paw is asked between two frames: the walk started somewhere else. A push played
 * fast moves a paw further in one picture, so the ground covered in it is allowed for.
 */
const JUMP = 0.07;
const STRIDE_MOST = 0.25;
/** Seconds he claps once he is down from a cheer: held up longer, his paws look like begging. */
const CLAP = 0.9;
/** Turning, and for a moment after, his paws are off the floor: a quick little hop round, so that they never twist. */
const SPIN_LIFT = 0.03;
const SPIN_REST = 0.12;
/** The lowest the middle of a paw may be. */
const PAW_FLOOR = 0.024;
/** Where motion.js has a paw at rest, of the figure that all Pip games share. */
const OLD_PAW = [0.072, 0.075, 0.108];
/** Everything that goes up and down with his body; his tail hangs from his pelvis. */
const BODY = ['py', 'my', 'cy', 'ny', 'hy'];
const UPPER = ['m', 'c', 'n', 'h'];

const { abs, atan2, cos, hypot, max, min, sin, sqrt } = Math;
const clamp = (/** @type {number} */ v, /** @type {number} */ a, /** @type {number} */ b) => min(b, max(a, v));
const lerp = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ k) => a + (b - a) * k;
const scale = new Vector3();

/** A front paw goes where the mood has it, as far as it is free. */
function reach(/** @type {Sheet} */ s, /** @type {Record<string, number>} */ at, /** @type {'L'|'R'} */ side, /** @type {number} */ low, hold = 1) {
  const sign = side === 'L' ? 1 : -1;
  const free = clamp(at[`paw${side}free`], 0, 1) * s.free * hold;
  if (free <= 0) return;
  const name = `f${side}`;
  const [ox, oy, oz] = [at[`paw${side}x`] - sign * OLD_PAW[0], at[`paw${side}y`] - OLD_PAW[1], at[`paw${side}z`] - OLD_PAW[2]];
  // Up in the air his two dark paws stay apart, or they would read as one spot on his chest.
  const spread = 0.04 * clamp(oy * 5, 0, 1);
  let x = s[`${name}x`] + ox * 1.1 + sign * spread;
  let y = s[`${name}y`] + max(0, oy) * 0.82;
  let z = s[`${name}z`] + oz * 0.7 + 0.03 * clamp(oy * 4, 0, 1);
  // In the hill there is less room beside him.
  x = clamp(x, -lerp(0.26, 0.15, low), lerp(0.26, 0.15, low));
  y = min(y, lerp(0.52, 0.42, low));
  z = min(z, lerp(0.26, 0.11, low));
  const up = clamp((y - 0.1) / 0.25, 0, 1);
  s[`${name}x`] = lerp(s[`${name}x`], x, free);
  s[`${name}y`] = max(PAW_FLOOR, lerp(s[`${name}y`], y, free));
  s[`${name}z`] = lerp(s[`${name}z`], z, free);
  // Lifted, the wrist goes under the paw.
  s[`${name}f`] = lerp(s[`${name}f`], -1.5 * up, free);
  s[`${name}t`] = lerp(s[`${name}t`], -1.0 * up, free);
}

/** His tail wags and lifts as his mood has it, about its root. */
function wag(/** @type {Sheet} */ s, /** @type {Float64Array} */ turn, /** @type {Float64Array} */ lift, /** @type {number} */ low) {
  for (let i = 1; i < 6; i++) {
    // Under a roof he stands among the others: he wags it less.
    const a = clamp(turn[min(3, i - 1)] * 0.3, -lerp(0.4, 0.02, low), lerp(0.4, 0.02, low));
    const [dx, dz] = [s[`t${i}x`] - s.t0x, s[`t${i}z`] - s.t0z];
    s[`t${i}x`] = s.t0x + dx * cos(a) + dz * sin(a);
    s[`t${i}z`] = s.t0z + dz * cos(a) - dx * sin(a);
    // Under a roof it is high enough as it is.
    s[`t${i}y`] += clamp(lift[min(3, i - 1)], -0.6, 0.6 * (1 - low)) * 0.025 * i;
    // Given from the pelvis: his fur never goes into the floor.
    s[`t${i}y`] = max(s[`t${i}y`], TAIL_R[i] + 0.008 - s.py);
  }
}

/** Both front paws up while he sits: his tail comes round in front, `k` of the way. */
function wrap(/** @type {Sheet} */ s, /** @type {number} */ k) {
  if (k <= 0) return;
  TAIL_WRAP.forEach((point, i) => ['x', 'y', 'z'].forEach((axis, a) => {
    s[`t${i}${axis}`] = lerp(s[`t${i}${axis}`], point[a], k);
  }));
  for (let i = 1; i < 6; i++) s[`t${i}y`] = max(s[`t${i}y`], TAIL_R[i] + 0.008 - s.py);
}

/**
 * His mood laid over a sheet, and what it asks of his face.
 * @param {Sheet} s changed in place @param {any} motion of motion.js @param {number} low under a roof, 0 to 1
 * @param {number} air how much he is off the ground, 0 to 1
 * @param {number} hold how far his mood has his front paws: 0 while they stay down
 * @param {boolean} washes they stay down because he would wash one
 * @returns {{ sheet: Sheet, face: import('./figure.js').Face, stretch: number }}
 */
function mood(s, motion, low, air, hold, washes) {
  const { at, out } = motion;
  // A hop or a leap of his mood: all four paws leave the floor.
  const sheet = air > 0 ? mix(s, hopping(), air) : { ...s };
  reach(sheet, at, 'L', low, hold);
  reach(sheet, at, 'R', low, hold);
  const washing = washes ? (1 - hold) * clamp(at.pawRfree * 2, 0, 1) : 0;
  const hop = out.hop * lerp(0.45, 0.08, low);
  const bob = clamp(at.hipsY, -0.06, 0.02) * lerp(1, 0.4, low);
  for (const key of BODY) sheet[key] += hop + bob;
  for (const name of PAWS) sheet[`${name}y`] += hop;
  for (const key of ['p', ...UPPER]) {
    sheet[`${key}x`] += at.hipsX;
    sheet[`${key}z`] += at.hipsZ * 0.5;
  }
  // Leaning to one side, more the higher up.
  const lean = at.hipsLean + at.chestLean;
  sheet.cx -= lean * 0.08;
  sheet.nx -= lean * 0.12;
  sheet.hx -= lean * 0.18;
  // Tipped forward or back.
  const tip = clamp(at.chestX, -0.3, 0.7) * lerp(1, 0.2, low);
  sheet.cy -= tip * 0.03;
  sheet.ny -= tip * 0.06;
  sheet.hy -= tip * 0.09;
  sheet.nz += tip * 0.02;
  sheet.hz += tip * 0.03;
  wag(sheet, out.tail, out.lift, low);
  wrap(sheet, s.free * (1 - low) * (1 - air) * clamp((min(sheet.fLy, sheet.fRy) - 0.08) / 0.1, 0, 1));
  const most = lerp(0.5, 0.95, s.free);
  const ears = 1 - low * 0.85;
  return {
    sheet,
    face: {
      pitch: clamp(at.headX - 0.2 * washing - at.chestX * 0.3 + 0.012 * out.breathe, -lerp(0.6, 0.25, low), lerp(0.6, 0.25, low)),
      // On his paws he does not crane his neck: his nose stays in his room.
      yaw: clamp(at.headY + at.headTwist + at.chestY * 0.5, -most, most),
      roll: clamp(at.headZ + at.headTwist * 0.4, -lerp(0.5, 0.25, low), lerp(0.5, 0.25, low)),
      twist: at.chestTwist + at.tailTwist * 0.1,
      breathe: out.breathe,
      // Under a roof his ears stay close.
      earLx: at.earLx * ears, earLz: at.earLz * ears, earRx: at.earRx * ears, earRz: at.earRz * ears,
      gazeX: at.gazeX, gazeY: at.gazeY, lids: at.lids * (1 - s.awake) * (1 - washing), mouth: at.mouth,
      scarfX: at.scarfX * ears, scarfZ: at.scarfZ * ears,
    },
    stretch: lerp(out.stretch, 1, low * 0.8),
  };
}

/**
 * @param {ReturnType<typeof import('./figure.js').createFigure>} figure
 * @param {any} motion of motion.js
 * @param {import('three').Object3D} group what is placed and turned: the figure is inside it
 */
export function createMoves(figure, motion, group) {
  /** The pose he is in, or null: only his moods. */
  let pose = null;
  let calm = false;
  /** What is asked of him, what was asked a frame ago, and what is left of the pose before. */
  let shown = pipSheet('stand');
  let asked = shown;
  /** @type {Sheet|null} */
  let rest = null;
  let since = 0;
  let how = /** @type {import('../../../contracts.js').How} */ ('stand');
  /** The ground covered and the way he faced a frame ago, and how much of the hop round is on. */
  let farWas = 0;
  let turnWas = 0;
  let spin = 0;
  /** How high each paw is lifted over the floor on its way to where a new pose wants it. */
  const hop = [0, 0, 0, 0];
  /** How much of a roof is over him. */
  let low = 0;
  /** How much he is off the ground in a hop of his mood: never all at once. */
  let air = 0;
  // By himself he washes a paw. A fox's leg does not get to his mouth that way, and it read as
  // stuck: once his paws are down and he is idle, they stay down and his eyes open.
  let washes = false;
  let hold = 1;
  /** Seconds since he was last off the ground in a cheer. */
  let down = 0;
  /** Not posed yet: the first pose is simply there. */
  let fresh = true;

  /** The sheet of this moment, with the last one fading out of it. */
  function sheet(dt) {
    // `far` is ground in the world: in a board that draws him larger, a step covers more of it.
    const stretch = PIP_SIZE / group.getWorldScale(scale).x;
    const far = (pose?.far ?? 0) * stretch;
    const next = pipSheet(pose?.how ?? 'stand', pose?.k ?? 0, {
      far, y: pose ? (pose.y * PIP_SIZE) / stretch : 0, low: pose?.low ?? 0, turn: pose?.turn ?? 0, calm,
    });
    const name = pose?.how ?? 'stand';
    const covered = abs(far - farWas);
    farWas = far;
    const most = JUMP + (covered < STRIDE_MOST ? covered * 2 : 0);
    if (name !== how || pawsApart(next, asked) > most) {
      rest = {};
      for (const key in next) rest[key] = shown[key] - next[key];
      since = 0;
      how = name;
    }
    asked = next;
    for (let i = 0; i < 4; i++) hop[i] = max(0, hop[i] - dt * 0.4);
    if (!rest) {
      shown = next;
      return;
    }
    since += dt;
    const b = ease(since / BLEND);
    shown = { ...next };
    for (const key in next) shown[key] += rest[key] * (1 - b);
    // A paw that the new pose has higher is up at once: swinging forward along the floor, it would
    // be dragged. And none goes into the floor on the way.
    for (const end of PAWS) {
      const y = `${end}y`;
      // Only steps: on a ladder a paw goes further up, and takes its time.
      if (rest[y] < 0 && next[y] < 0.1) shown[y] = next[y] + rest[y] * (1 - min(1, since / QUICK));
      shown[y] = max(shown[y], min(next[y], PAW_FLOOR));
    }
    // A paw that has to move elsewhere is picked up at once, not dragged.
    PAWS.forEach((end, i) => {
      // Up quickly, down as the paw arrives.
      const up = sin(Math.PI * (b < 0.5 ? min(0.5, sqrt(b)) : b));
      const off = hypot(rest[`${end}x`], rest[`${end}z`]);
      if (off > 0.008) hop[i] = max(hop[i], min(0.045, 0.014 + off * 0.5) * up);
    });
    if (b >= 1) rest = null;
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
    /** After his mood has moved in this frame. @param {number} dt */
    update(dt) {
      if (fresh && pose) {
        fresh = false;
        how = pose.how;
        turnWas = pose.turn;
        shown = asked = pipSheet(how, pose.k, pose);
        low = duck(how, pose.low);
      }
      sheet(dt);
      const turned = pose ? abs(atan2(sin(pose.turn - turnWas), cos(pose.turn - turnWas))) : 0;
      turnWas = pose?.turn ?? turnWas;
      // Faster than a slow look round: on his paws he would screw them into the floor.
      spin = turned > dt ? 1 : max(0, spin - dt / SPIN_REST);
      const roof = pose ? duck(pose.how, pose.low) : 0;
      low = calm || dt <= 0 ? roof : low + clamp(roof - low, -dt * 4, dt * 4);
      const lifted = { ...shown };
      PAWS.forEach((end, i) => { lifted[`${end}y`] += spin * SPIN_LIFT + hop[i]; });
      const off = clamp(motion.out.hop / 0.07, 0, 1) * (1 - low);
      air = dt <= 0 ? off : air + clamp(off - air, -dt * 6, dt * 6);
      washes = motion.pose === 'idle' && (washes || motion.at.pawRfree < 0.02);
      down = motion.pose !== 'jump' || motion.out.hop > 0 || calm ? 0 : down + dt;
      const up = Number(!washes && down < CLAP);
      hold = dt <= 0 ? up : hold + clamp(up - hold, -dt * 4, dt * 4);
      const now = mood(lifted, motion, low, air, hold, washes);
      figure.apply(now.sheet, now.face);
      const thin = 1 / sqrt(now.stretch);
      const { size } = now.sheet;
      figure.group.scale.set(thin * size, now.stretch * size, thin * size);
    },
  };
}
