/**
 * @file Where Pip looks. Outside and in the hill he is the same figure; he looks
 * at who is outside, at who comes out, at the tunnel he helps with, and at the
 * child when he speaks.
 */

/** @typedef {import('../../contracts.js').Pose} Pose */
/** @typedef {import('../../contracts.js').Point} Point */

/** How long he looks at the child when a line of his starts. */
const TALK_S = 2.6;
/** His middle is about this far above his feet. */
const CHEST = 0.4;
/** In these he has his eyes on his own feet. */
const BUSY = new Set(['go', 'gather', 'leap', 'climb', 'turn', 'ball', 'curl', 'nest']);

export function createHost() {
  let talk = 0;

  return {
    /** @param {import('../../contracts.js').PipMood|null} mood */
    mood(mood) {
      if (mood === 'talk' || mood === 'point') talk = TALK_S;
    },
    step(dt) {
      talk = Math.max(0, talk - dt);
    },
    get active() { return talk > 0; },
    /**
     * @param {Map<number, Pose>} poses
     * @param {{ pipId: number, popped?: number, pointed?: Point|null, outside: Point }} about
     */
    apply(poses, { pipId, popped, pointed, outside }) {
      const pose = poses.get(pipId);
      if (!pose || BUSY.has(pose.how)) return;
      const out = popped === undefined || popped === pipId ? null : poses.get(popped);
      /** @type {Point|null} */
      let look = null;
      if (out) look = [out.x, out.y + CHEST, out.z];
      else if (pointed) look = pointed;
      else if (talk > 0) look = [pose.x * 0.5, pose.y + 1, pose.z + 5];
      // In the hill he watches what goes on outside.
      else if ((pose.low ?? 0) > 0.5) look = [outside[0], outside[1] + CHEST, outside[2]];
      if (look) poses.set(pipId, { ...pose, look });
    },
  };
}
