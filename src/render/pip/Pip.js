/**
 * @file Pip as this game uses him: the fox of all Pip games (pips-engine), with
 * the moods of the contract, on his way through the hill (fox/travel.js).
 */

import { createPip as createFox, pipSteps } from 'pips-engine/fox/Pip.js';
import { TRAVEL } from 'pips-engine/fox/travel-moves.js';
import { Vector3 } from 'three';

export { pipSteps };

/** `side`: which way he turns to cheer, 1 to his left (right on the screen), -1 to his right: where he
 *  has the most room for his nose.
 *  @param {{ preset?: import('../../contracts.js').QualityPreset, seed?: number, side?: number }} [options] */
export function createPip({ preset, seed, side } = {}) {
  // What he points at lies behind him: he stays sitting, as a fox that has spotted something.
  const pip = createFox({ preset, seed, side, sits: true, travel: TRAVEL, steady: true });
  const { group } = pip;
  const seen = new Vector3();

  return {
    group,
    bones: pip.bones,
    /** The gesture he is in, a pose of the engine's gestures.js. Not `pose`, which moves him in this game. */
    get gesture() { return pip.pose; },
    /** He needs every frame now: a leap or the start of a pose. */
    get busy() { return pip.busy; },
    get landed() { return pip.landed; },
    /** @param {import('../../contracts.js').PipMood|null} mood null is sitting as usual */
    setPose(mood) { pip.setPose(mood); },
    /** Prick up both ears, once per thing in a chain. */
    perk() { pip.perk(); },
    /** A finger on him: he answers it, three ways in turn. */
    poke() { pip.poke(); },
    /** While the child holds somebody back or along, he starts nothing by himself. @param {boolean} on */
    hush(on) { pip.hush(on); },
    /** One hop on the spot. @param {number} [height] */
    hop(height) { pip.hop(height); },
    /** Move his mouth for so many seconds. @param {number} seconds */
    say(seconds) { pip.say(seconds); },
    /** Look at a point of the world, and point there. @param {[number, number, number]|null} at */
    look(at) { pip.look(at); },
    /**
     * Where he is and how he moves through the hill; null gives him back to his
     * moods. A mood goes on in his face while he walks.
     * @param {import('../../contracts.js').Pose|null} at
     */
    pose(at) {
      pip.act(at?.how ?? null, at?.k, at ?? undefined);
      if (!at?.look) return;
      seen.set(...at.look);
      if (group.parent) group.parent.localToWorld(seen);
      pip.look([seen.x, seen.y, seen.z]);
    },
    /** @param {boolean} calm */
    setCalm(calm) { pip.setCalm(calm); },
    /** @param {number} dt in seconds */
    update(dt) { pip.update(dt); },
    dispose() { pip.dispose(); },
  };
}
