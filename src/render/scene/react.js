/**
 * @file What somebody does where they stand, when a finger or an idea asks for
 * something: shake the head at what cannot be done, wave when tapped, or two who
 * look at each other and shrug. The head turns; the body stays where it is, so
 * that nobody comes nearer to anybody.
 */

/** @typedef {import('../../contracts.js').Pose} Pose */

/** Seconds of a shake of the head and of a wave. */
const NO_S = 0.8;
const WAVE_S = 0.8;
/** Seconds of two who look at each other and shrug. */
export const FACE_S = 1.6;
/** How far the one at the mouth steps forward to look out before it says no. */
const OUT = 0.14;
/** A head looks up this far to the eyes of somebody beside it. */
const EYES = 0.45;

export function createReactions() {
  /** @type {{ id: number, kind: 'no'|'wave'|'face', t: number, out: number, other?: number }|null} */
  let act = null;

  /** The heads of two turn to each other, shake once and turn back.
   *  @param {Map<number, Pose>} poses @param {number} k @param {boolean} calm */
  function facing(poses, k, calm) {
    const [a, b] = [poses.get(act?.id ?? -1), poses.get(act?.other ?? -1)];
    if (!a || !b) return;
    // To each other and back, then in the middle of it a shake: "you again?"
    const turned = Math.min(1, k / 0.2, (1 - k) / 0.2);
    const shrug = calm || k < 0.45 || k > 0.8 ? 0 : Math.sin(((k - 0.45) / 0.35) * Math.PI * 4);
    for (const [id, me, you] of /** @type {const} */ ([[act?.id, a, b], [act?.other, b, a]])) {
      // Straight ahead is two ahead of the nose; turned all the way it is the eyes of the other.
      const x = me.x + (you.x - me.x) * turned + shrug * 0.6;
      const y = me.y + EYES + (you.y - me.y) * turned;
      poses.set(/** @type {number} */ (id), { ...me, look: [x, y, me.z + 2 - 1.8 * turned] });
    }
  }

  return {
    /** @param {number} id @param {number} [out] -1 or 1: it first looks out at that side */
    no(id, out = 0) {
      act = { id, kind: 'no', t: 0, out };
    },
    /** @param {number} id */
    wave(id) {
      act = { id, kind: 'wave', t: 0, out: 0 };
    },
    /** Two look at each other and shrug. @param {number} id @param {number} other */
    face(id, other) {
      act = { id, other, kind: 'face', t: 0, out: 0 };
    },
    clear() {
      act = null;
    },
    get active() { return act !== null; },
    /** @param {number} dt */
    step(dt) {
      if (!act) return;
      act.t += dt;
      if (act.t >= { no: NO_S, wave: WAVE_S, face: FACE_S }[act.kind]) act = null;
    },
    /** @param {Map<number, Pose>} poses @param {boolean} calm */
    apply(poses, calm) {
      const pose = act && poses.get(act.id);
      if (!act || !pose) return;
      if (act.kind === 'face') {
        facing(poses, act.t / FACE_S, calm);
        return;
      }
      if (act.kind === 'wave') {
        poses.set(act.id, { ...pose, how: 'cheer', k: act.t / WAVE_S });
        return;
      }
      const k = act.t / NO_S;
      const arch = Math.sin(Math.PI * k);
      // Calm: one look to the side and back, no shaking.
      const side = calm ? arch : Math.sin(k * Math.PI * 4) * arch;
      poses.set(act.id, {
        ...pose,
        x: pose.x + act.out * OUT * arch,
        look: [pose.x + side * 1.4, pose.y + 0.45, pose.z + 2],
      });
    },
  };
}
