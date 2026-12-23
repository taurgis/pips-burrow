/**
 * @file Who passes on the start screen: now and then whoever stands outside
 * goes into the small hill at one side, and somebody else comes out at the
 * other, one at a time. It is a push of the game, decided by the rules
 * (core/rules.js) and moved by the travels (render/travel/), so these animals
 * walk, leap and keep out of each other's way exactly as they do in a level.
 * With calm motion nobody passes.
 */

import { act, start } from '../../core/rules.js';
import { planPush, restOf } from '../travel/index.js';

/** Seconds of quiet before the first one goes, and the shortest and longest between two. */
export const FIRST_S = 3;
export const QUIET_S = Object.freeze([6, 12]);
/** Mostly the same side again: the other one would only take the last push back. */
const SAME_SIDE = 0.7;
/** How high above its feet Pip looks at somebody. */
const FACE = 0.4;

/**
 * @param {Object} deps
 * @param {import('../../contracts.js').Hill} deps.hill of the small level
 * @param {import('../../contracts.js').Layout} deps.layout
 * @param {readonly import('../../contracts.js').Figure[]} deps.crew
 * @param {import('../../contracts.js').Animals} deps.animals
 * @param {(side: 0|1, k: number) => void} deps.press a mushroom is pressed down
 * @param {() => number} [deps.random] a test passes its own dice
 */
export function createVisitors({ hill, layout, crew, animals, press, random = Math.random }) {
  let state = start(hill);
  let wait = FIRST_S;
  /** @type {0|1} */
  let side = random() < 0.5 ? 0 : 1;
  /** @type {{ plan: import('../../contracts.js').TravelPlan, turn: import('../../contracts.js').Turn, t: number }|null} */
  let move = null;
  /** @type {[number, number, number]|null} where Pip looks */
  let seen = null;

  function show(poses, springs = [0, 0]) {
    for (const [id, pose] of poses) animals.set(id, pose);
    press(0, springs[0]);
    press(1, springs[1]);
  }

  const rest = () => show(restOf(layout, state, { crew }));

  function begin() {
    if (random() >= SAME_SIDE) side = side ? 0 : 1;
    const turn = act(hill, state, { way: 0, side });
    move = { turn, plan: planPush(layout, turn, { crew }), t: 0 };
  }

  function finish() {
    state = move.turn.state;
    move = null;
    seen = null;
    wait = QUIET_S[0] + random() * (QUIET_S[1] - QUIET_S[0]);
    rest();
  }

  rest();

  return {
    /** Somebody is on the way: every frame counts. */
    get moving() { return move !== null; },
    /** Whoever Pip may watch: first the one who goes in, then the one who came out. */
    get watched() { return seen; },
    get state() { return state; },
    /** @param {number} dt in seconds */
    update(dt) {
      if (!move) {
        wait -= dt;
        if (wait <= 0) begin();
        return;
      }
      move.t += dt;
      if (move.t >= move.plan.end) {
        finish();
        return;
      }
      const { poses, springs } = move.plan.sample(move.t);
      show(poses, springs);
      const pose = poses.get(move.t < move.plan.end / 2 ? move.turn.came : move.turn.popped);
      seen = pose ? [pose.x, pose.y + FACE, pose.z] : null;
    },
    /** Everybody is where the push was going to put them, and it is quiet again. */
    stop() {
      if (move) finish();
      wait = FIRST_S;
    },
    /** Put everybody where they stand, after the place or the figures changed. */
    rest,
  };
}
