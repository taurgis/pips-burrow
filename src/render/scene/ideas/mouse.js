/**
 * @file The mouse on the board (docs/design.md section 4): small, pink ears, and
 * it waves at everybody. It waves when a level comes in, and when a push has
 * given it new neighbours, with a little squeak. Its figure is in
 * render/figures/ and its way of going in render/travel/.
 */

import { Group } from 'three';
import { crewOf } from '../../../shared/hill.js';

/** @typedef {import('./index.js').BoardIdea} BoardIdea */

/** Seconds after a level is on the screen before it says hello: by then the hill has come in. */
const HELLO = 0.5;
/** It waves this much before a push has come to rest, so that the squeak is still heard. */
const BEFORE_END = 0.02;

/** @type {BoardIdea} */
export const mouse = {
  name: 'mouse',
  uses: (level) => level.rows.join('').includes('*') || Boolean(level.out?.includes('*')),
  props(level, layout, preset, acts) {
    const mice = crewOf(level).flatMap((figure, id) => (figure.animal === 'mouse' ? [id] : []));
    /** Seconds until hello; none left once it is said, or a push came first. */
    let hello = mice.length ? HELLO : 0;
    return {
      object: new Group(),
      update(_picture, _state, dt) {
        if (hello <= 0) return;
        hello -= dt;
        if (hello <= 0) acts.wave(mice[0]);
      },
      turn(turn, story) {
        hello = 0;
        // Somebody new beside it: it moved with the row, or it has just come out.
        const moved = mice.find((id) => turn.line.some((spot) => turn.state.spots[spot] === id) || turn.popped === id);
        if (moved === undefined) return;
        const at = Math.max(0, story.end - BEFORE_END);
        story.cue(at, 'mouse');
        story.at(at, () => acts.wave(moved));
      },
      dispose() {},
    };
  },
};
