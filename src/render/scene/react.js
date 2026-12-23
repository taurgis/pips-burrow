/**
 * @file What somebody does where they stand, when a finger asks for something:
 * shake the head at what cannot be done, or wave when tapped. The head turns;
 * the body stays where it is, so that nobody comes nearer to anybody.
 */

/** @typedef {import('../../contracts.js').Pose} Pose */

/** Seconds of a shake of the head and of a wave. */
const NO_S = 0.8;
const WAVE_S = 0.8;
/** How far the one at the mouth steps forward to look out before it says no. */
const OUT = 0.14;

export function createReactions() {
  /** @type {{ id: number, kind: 'no'|'wave', t: number, out: number }|null} */
  let act = null;

  return {
    /** @param {number} id @param {number} [out] -1 or 1: it first looks out at that side */
    no(id, out = 0) {
      act = { id, kind: 'no', t: 0, out };
    },
    /** @param {number} id */
    wave(id) {
      act = { id, kind: 'wave', t: 0, out: 0 };
    },
    clear() {
      act = null;
    },
    get active() { return act !== null; },
    /** @param {number} dt */
    step(dt) {
      if (!act) return;
      act.t += dt;
      if (act.t >= (act.kind === 'no' ? NO_S : WAVE_S)) act = null;
    },
    /** @param {Map<number, Pose>} poses @param {boolean} calm */
    apply(poses, calm) {
      const pose = act && poses.get(act.id);
      if (!act || !pose) return;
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
