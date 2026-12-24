/**
 * @file Those who make room in an own hill (render/travel/move-out.js), drawn apart from the board:
 * the board already has the new hill, and they are on their way off the grass. Each change brings its
 * own lot, which goes when it has come to the end of its way.
 */

import { Group } from 'three';
import { createAnimals } from '../figures/index.js';

/** @typedef {import('../../contracts.js').TravelPlan} TravelPlan */

/** @param {import('../../contracts.js').QualityPreset} preset */
export function createLeavers(preset) {
  const object = new Group();
  object.name = 'own leavers';
  /** @type {{ figures: import('../../contracts.js').Animals, plan: TravelPlan, t: number,
   *  cues: TravelPlan['cues'] }[]} */
  let lots = [];

  function paint(/** @type {typeof lots[number]} */ lot) {
    for (const [id, pose] of lot.plan.sample(lot.t).poses) lot.figures.set(id, pose);
  }

  function gone(/** @type {typeof lots[number]} */ lot) {
    object.remove(lot.figures.object);
    lot.figures.dispose();
  }

  return {
    object,
    /**
     * @param {TravelPlan} plan in which only those move
     * @param {readonly import('../../contracts.js').Figure[]} crew of the hill that they leave
     * @param {readonly number[]} ids who of them goes
     * @param {number} from seconds of the plan that the board has played already
     */
    add(plan, crew, ids, from) {
      // everybody keeps their number; those who stay are nobody here, and are not drawn
      const some = crew.map((figure, id) => (ids.includes(id) ? figure : /** @type {any} */ ({})));
      const lot = { figures: createAnimals(some, { preset }), plan, t: from, cues: plan.cues.filter((cue) => cue.at > from) };
      object.add(lot.figures.object);
      paint(lot);
      lot.figures.update(0, false);
      lots.push(lot);
    },
    /**
     * @param {number} dt @param {boolean} calm
     * @param {(cue: import('../../contracts.js').Cue, detail?: import('../../contracts.js').CueDetail) => void} onCue
     */
    update(dt, calm, onCue) {
      for (const lot of lots) {
        lot.t += dt;
        for (const { cue, detail } of lot.cues.filter((one) => one.at <= lot.t)) onCue(cue, detail);
        lot.cues = lot.cues.filter((one) => one.at > lot.t);
        paint(lot);
        lot.figures.update(dt, calm);
      }
      for (const lot of lots.filter((each) => each.t >= each.plan.end)) gone(lot);
      lots = lots.filter((each) => each.t < each.plan.end);
    },
    clear() {
      lots.forEach(gone);
      lots = [];
    },
    get moving() { return lots.length > 0; },
  };
}
