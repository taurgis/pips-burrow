/**
 * @file The badger on the board (docs/design.md section 4): broad and heavy, he
 * moves along but does not fit through the hole. A finger that rests where he
 * would have to come out sees him look out and shake his head, as a push there
 * does (BoardScene's `refuse`). When the row takes him along, he grumbles.
 */

import { Group } from 'three';
import { crewOf } from '../../../shared/hill.js';

/** @typedef {import('./index.js').BoardIdea} BoardIdea */

/** When in a push the row moves: about where `render/travel/` sets it off. */
const SHOVE = 0.42;

/** @type {BoardIdea} */
export const badger = {
  name: 'badger',
  uses: (level) => level.rows.join('').includes('#'),
  props(level, layout, preset, acts) {
    const badgers = crewOf(level).flatMap((figure, id) => (figure.animal === 'badger' ? [id] : []));
    /** Those who have shaken their head at the finger that is down now. */
    const said = new Set();
    return {
      object: new Group(),
      turn(turn, story) {
        const taken = badgers.some((id) => turn.line.some((spot) => turn.before.spots[spot] === id));
        if (taken) story.cue(story.end * SHOVE, 'badger');
      },
      update(picture) {
        for (const id of badgers) {
          // Only a lean makes him peek: he is the one a push would bring out, and it cannot.
          if (picture.poses.get(id)?.how !== 'peek') said.delete(id);
          else if (!said.has(id)) {
            said.add(id);
            acts.shake(id, 0);
          }
        }
      },
      dispose() {},
    };
  },
};
