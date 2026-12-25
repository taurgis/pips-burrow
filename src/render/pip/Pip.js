/**
 * @file Pip as this game uses him: a fox on four legs (fox/), in his scarf, with
 * the moods of the contract, and on his way through the hill (fox/moves.js).
 * His moods are those of the figure of all Pip games (motion.js, gestures.js),
 * which are the same there; change them there first.
 */

import { Group, Vector3 } from 'three';
import { createFigure } from './fox/figure.js';
import { createMoves } from './fox/moves.js';
import { pipGeometry, pipShapes, SIZE } from './fox/shape.js';
import { createMotion } from './motion.js';

/** The moods of the contract that have no pose of their own name. 'talk' keeps the pose he rests in. */
const POSE_OF = { cheer: 'jump' };
/** Seconds after which a short mood ends by itself, so that he goes on living. */
const LASTS = { oops: 3, point: 4, wave: 2.9, shake: 1.25 };
/** Seconds his mouth moves for one line. */
const TALK_S = 2.4;
/** How many leaps a cheer makes before it can be ended. */
const LEAPS = 2;
/** His eyes, over the floor, as he sits. */
const EYES = 0.55;

/** Shapes made ahead, waiting for their Pip. */
const ahead = new Map();

/**
 * The longest part of making Pip, in steps of one picture each. Run them all,
 * then `createPip` of the same quality takes what they made.
 * @param {import('../../contracts.js').QualityPreset} [preset]
 * @returns {(() => void)[]}
 */
export function pipSteps(preset = 'balanced') {
  const { steps, join } = pipShapes(preset);
  return [...steps, () => { ahead.set(preset, join()); }];
}

/** `side`: which way he turns to cheer, 1 to his left (right on the screen), -1 to his right: where he
 *  has the most room for his nose.
 *  @param {{ preset?: import('../../contracts.js').QualityPreset, seed?: number, side?: number }} [options] */
export function createPip({ preset = 'balanced', seed, side } = {}) {
  const figure = createFigure({ preset, geometry: ahead.get(preset) ?? pipGeometry(preset) });
  ahead.delete(preset);
  const motion = createMotion({ seed, side });
  // The caller places `group`; inside it he hops.
  const group = new Group();
  group.add(figure.group);
  const moves = createMoves(figure, motion, group);
  const spot = new Vector3();

  let calm = false;
  /** The pose he goes back to. */
  const rest = 'idle';
  /** Seconds the present pose has been held. */
  let held = 0;
  /** A cheer that was ended before its leaps were made. */
  let owed = 0;
  let ending = false;

  /** @param {any} next a pose of gestures.js */
  function take(next) {
    motion.setPose(next);
    held = 0;
    ending = false;
  }

  /** Look at a place in the world: from his own eyes, how far left (+) and down (+). */
  function look(place) {
    if (!place) {
      motion.look(null);
      motion.aim(null);
      return;
    }
    group.updateWorldMatrix(true, false);
    group.worldToLocal(spot.copy(place));
    spot.y -= EYES * SIZE;
    motion.look(Math.atan2(spot.x, Math.max(0.2, spot.z)), -Math.atan2(spot.y, Math.hypot(spot.x, spot.z)));
    spot.y += 0.26 * SIZE;
    const { x, y, z } = spot.normalize();
    motion.aim([x, y, z]);
  }
  const seen = new Vector3();

  // Sitting, before anybody asks anything of him.
  moves.update(0);

  return {
    group,
    bones: figure.bones,
    /** The gesture he is in, a pose of gestures.js. Not `pose`, which moves him in this game. */
    get gesture() { return motion.pose; },
    /** He needs every frame now: a leap or the start of a pose. */
    get busy() { return motion.busy || moves.moving; },
    get landed() { return motion.landed; },
    /** @param {import('../../contracts.js').PipMood|null} mood null is sitting as usual */
    setPose(mood) {
      const next = mood === null || mood === 'talk' ? rest : POSE_OF[mood] ?? mood;
      // Ending a cheer early would leave out a leap.
      if (mood === null && motion.pose === 'jump' && !calm && motion.landed < owed) {
        ending = true;
        return;
      }
      if (mood === 'talk') motion.say(TALK_S);
      if (next === 'jump' && motion.pose === 'jump') {
        ending = false;
        return;
      }
      if (next === 'jump') owed = motion.landed + LEAPS;
      // The same short mood again starts it again.
      if (next in LASTS && motion.pose === next) take(rest);
      take(next);
    },
    /** Prick up both ears, once per thing in a chain. */
    perk() { motion.perk(); },
    /** One hop on the spot. @param {number} [height] */
    hop(height) { motion.hop(height); },
    /** Move his mouth for so many seconds. @param {number} seconds */
    say(seconds) { motion.say(seconds); },
    /** Look at a point of the world, and point there. @param {[number, number, number]|null} at */
    look(at) { look(at && seen.set(...at)); },
    /**
     * Where he is and how he moves through the hill; null gives him back to his
     * moods. A mood goes on in his face while he walks.
     * @param {import('../../contracts.js').Pose|null} at
     */
    pose(at) {
      moves.set(at);
      if (at?.look) look(group.parent ? group.parent.localToWorld(seen.set(...at.look)) : seen.set(...at.look));
    },
    setCalm(next) {
      calm = Boolean(next);
      if (calm) ending = false;
      motion.setCalm(calm);
      moves.setCalm(calm);
      moves.update(0);
    },
    /** @param {number} dt in seconds */
    update(dt) {
      held += dt;
      if ((ending && motion.landed >= owed) || held >= (LASTS[motion.pose] ?? Infinity)) take(rest);
      motion.step(dt);
      moves.update(dt);
    },
    dispose() {
      figure.dispose();
    },
  };
}
