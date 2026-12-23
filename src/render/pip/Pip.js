/**
 * @file Pip as this game uses him: the fox of Fox.js, in his scarf, with the
 * moods of the contract, and on his way through the hill (walk.js). Fox.js and
 * what it imports are the same in every Pip game, but for extras.js, which holds
 * what only this game's Pip has; change the others there first.
 */

import { Group, Vector3 } from 'three';
import { PIP_DETAIL } from '../engine/geo.js';
import { createPip as createFox } from './Fox.js';
import { pipGeometry, pipShapes } from './pipModel.js';
import { fitShape } from './shape.js';
import { createWalk } from './walk.js';

/** The camera looks straight at him, so his chin stays nearly level. */
const CHIN = -0.03;
/** The moods of the contract that have no pose of their own name. 'talk' keeps the pose he rests in. */
const POSE_OF = { cheer: 'jump' };
/** Seconds after which a short mood ends by itself, so that he goes on living. */
const LASTS = { oops: 3, point: 4, wave: 2.9, shake: 1.25 };
/** Seconds his mouth moves for one line. */
const TALK_S = 2.4;
/** How many leaps a cheer makes before it can be ended. */
const LEAPS = 2;

/** Shapes made ahead, waiting for their Pip. */
const ahead = new Map();

/**
 * The longest part of making Pip, in steps of one picture each. Run them all,
 * then `createPip` of the same quality takes what they made.
 * @param {import('../../contracts.js').QualityPreset} [preset]
 * @returns {(() => void)[]}
 */
export function pipSteps(preset = 'balanced') {
  const { steps, join } = pipShapes(PIP_DETAIL[preset]);
  return [...steps, () => { ahead.set(preset, join()); }];
}

/** @param {{ preset?: import('../../contracts.js').QualityPreset, seed?: number }} [options] */
export function createPip({ preset = 'balanced', seed } = {}) {
  const geometry = fitShape(ahead.get(preset) ?? pipGeometry(PIP_DETAIL[preset]));
  const fox = createFox({ preset, seed, chin: CHIN, geometry });
  ahead.delete(preset);
  // The caller places `group`; inside it he hops.
  const group = new Group();
  group.add(fox.group);
  const walk = createWalk(fox, group);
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
    fox.setPose(next);
    held = 0;
    ending = false;
  }

  return {
    group,
    bones: fox.bones,
    /** The gesture he is in, a pose of gestures.js. Not `pose`, which moves him in this game. */
    get gesture() { return fox.pose; },
    /** He needs every frame now: a leap or the start of a pose. */
    get busy() { return fox.busy || walk.moving; },
    get landed() { return fox.landed; },
    /** @param {import('../../contracts.js').PipMood|null} mood null is sitting as usual */
    setPose(mood) {
      const next = mood === null || mood === 'talk' ? rest : POSE_OF[mood] ?? mood;
      // Ending a cheer early would leave out a leap.
      if (mood === null && fox.pose === 'jump' && !calm && fox.landed < owed) {
        ending = true;
        return;
      }
      if (mood === 'talk') fox.say(TALK_S);
      if (next === 'jump' && fox.pose === 'jump') {
        ending = false;
        return;
      }
      if (next === 'jump') owed = fox.landed + LEAPS;
      // The same short mood again starts it again.
      if (next in LASTS && fox.pose === next) take(rest);
      take(next);
    },
    perk() { fox.perk(); },
    /** One hop on the spot. @param {number} [height] */
    hop(height) { fox.hop(height); },
    /** Move his mouth for so many seconds. @param {number} seconds */
    say(seconds) { fox.say(seconds); },
    /** Look at a point of the world, and point there. @param {[number, number, number]|null} at */
    look(at) { fox.look(at && spot.set(...at)); },
    /**
     * Where he is and how he moves through the hill; null gives him back to his
     * moods. A mood goes on in his face while he walks.
     * @param {import('../../contracts.js').Pose|null} at
     */
    pose(at) {
      walk.set(at);
      if (at?.look) fox.look(group.parent ? group.parent.localToWorld(spot.set(...at.look)) : spot.set(...at.look));
    },
    setCalm(next) {
      calm = Boolean(next);
      if (calm) ending = false;
      fox.setCalm(calm);
      walk.setCalm(calm);
    },
    /** @param {number} dt in seconds */
    update(dt) {
      held += dt;
      if ((ending && fox.landed >= owed) || held >= (LASTS[fox.pose] ?? Infinity)) take(rest);
      fox.update(dt);
      walk.update(dt);
    },
    dispose() {
      fox.dispose();
    },
  };
}
