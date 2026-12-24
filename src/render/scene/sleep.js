/**
 * @file While Pip lies asleep (`how` is 'nest'), whoever is outside keeps watch: it faces the child
 * and now and then looks left and right with its head, and does not cheer. In calm motion it keeps
 * still. Pip is left alone too: the board gives a sleeper no mood.
 */

/** @typedef {import('../../contracts.js').Pose} Pose */

/** Seconds before the first look, and of one round of looking and resting. */
const FIRST_S = 0.6;
const ROUND_S = 7;
/** One round: at which second the head is how far to a side, -1 to 1. */
const ROUND = [[0, 0], [0.9, -1], [1.9, -1], [3.1, 1], [4.1, 1], [5, 0], [ROUND_S, 0]];
/** How far to a side the point lies that it looks at, two ahead of it. */
const SIDE = 1.4;

/** Where the head is after `t` seconds of watching. */
function side(t) {
  if (t < FIRST_S) return 0;
  const at = (t - FIRST_S) % ROUND_S;
  const next = ROUND.findIndex(([when]) => when > at);
  const [[t0, a], [t1, b]] = [ROUND[next - 1], ROUND[next]];
  const k = (at - t0) / (t1 - t0);
  return a + (b - a) * k * k * (3 - 2 * k);
}

export function createSleep() {
  let asleep = false;
  let t = 0;

  return {
    /** Pip lies asleep in the last picture. */
    get asleep() { return asleep; },
    /** @param {number} dt */
    step(dt) {
      t = asleep ? t + dt : 0;
    },
    /**
     * @param {Map<number, Pose>} poses
     * @param {{ pipId: number, outside: readonly number[], calm: boolean }} about
     * @returns {boolean} Pip has just lain down
     */
    apply(poses, { pipId, outside, calm }) {
      const before = asleep;
      asleep = poses.get(pipId)?.how === 'nest';
      if (!asleep) return false;
      for (const id of outside) {
        const pose = poses.get(id);
        if (id === pipId || !pose || (pose.how !== 'stand' && pose.how !== 'cheer')) continue;
        const to = calm ? 0 : side(t) * SIDE;
        poses.set(id, { ...pose, how: 'stand', k: 0, look: [pose.x + to, pose.y + 0.45, pose.z + 2] });
      }
      return !before;
    },
  };
}
