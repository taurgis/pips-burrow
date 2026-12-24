/**
 * @file What lies over the hill: the arrows of the ways in, the ring under who is
 * chosen, what help points at, the hand, the things of the ideas and the board of
 * a goal.
 */

import { createMarks } from '../figures/index.js';
import { freeScenery } from '../places/index.js';
import { createGoalBoard } from './goal-board.js';
import { createHelp } from './help.js';
import { BOARD_IDEAS } from './ideas/index.js';
import { arrowsOf } from './targets.js';

/** @typedef {import('../../contracts.js').Layout} Layout */
/** @typedef {import('../../contracts.js').Help} Help */
/** @typedef {import('../../contracts.js').Push} Push */

/**
 * @param {import('../../contracts.js').Engine} engine
 * @param {any} root
 * @param {import('./ideas/index.js').Acts} acts what an idea may ask of those in the hill
 * @param {readonly import('./ideas/index.js').BoardIdea[]} [ideas] a test passes its own
 */
export function createThings(engine, root, acts, ideas = BOARD_IDEAS) {
  /** @type {ReturnType<typeof createMarks>|null} */
  let marks = null;
  const help = createHelp(root);
  /** @type {ReturnType<typeof arrowsOf>} */
  let arrows = [];
  /** @type {import('./ideas/index.js').IdeaProps[]} */
  let props = [];

  function drop() {
    for (const one of props) {
      root.remove(one.object);
      freeScenery(one.object);
      one.dispose();
    }
    props = [];
  }

  return {
    /** @param {import('../../contracts.js').Level} level @param {Layout} layout */
    load(level, layout) {
      if (!marks) {
        marks = createMarks({ preset: engine.preset });
        root.add(marks.object);
      }
      arrows = arrowsOf(layout);
      drop();
      const used = ideas.filter((idea) => idea.uses(level));
      props = used.flatMap((idea) => (idea.props ? [idea.props(level, layout, engine.preset, acts)] : []));
      // A level has at most one goal, and its picture hangs above the hill.
      const goal = used.find((idea) => idea.goal);
      if (goal?.goal && layout.board) props.push(createGoalBoard(layout, goal.goal(level, engine.preset), engine.preset));
      for (const one of props) root.add(one.object);
    },
    /**
     * @param {{ layout: Layout, quiet: boolean, held: Push|null, help: Help|null, outside: number, chosen: number,
     *           hand: import('../../contracts.js').Marks['hand'] }} now `quiet`: something plays, and the signs
     *           of the ways in are away, so that none lies over somebody who comes out
     */
    show({ layout, quiet, held, help: given, outside, chosen, hand }) {
      const pointed = given && 'way' in given ? given.way : null;
      const push = given && 'push' in given ? given.push : null;
      const kindOf = (/** @type {{ way: number, side: number }} */ { way, side }) => {
        if (held && held.way === way && held.side === side) return 'on';
        if (pointed === way || (push && push.way === way && push.side === side)) return 'help';
        return 'soft';
      };
      const ringed = push?.who ?? (given && 'who' in given ? given.who : undefined) ?? chosen;
      marks?.set({
        arrows: quiet ? [] : arrows.map((arrow) => ({ at: arrow.at, way: arrow.points, kind: kindOf(arrow) })),
        ring: !quiet && outside > 1 ? layout.outside[ringed] : null,
        hand,
      });
      help.show(layout, pointed);
    },
    /** @param {import('../../contracts.js').Turn} turn @param {import('./ideas/index.js').Story} story */
    turn(turn, story) {
      for (const one of props) one.turn?.(turn, story);
    },
    /** @param {Push} push */
    refuse(push) {
      for (const one of props) one.refuse?.(push);
    },
    /** @param {import('./ideas/index.js').Picture} picture @param {import('../../contracts.js').State} state */
    update(picture, state, dt, calm) {
      marks?.update(dt, calm);
      help.update(dt, calm);
      for (const one of props) one.update?.(picture, state, dt, calm);
    },
    dispose() {
      drop();
      help.dispose();
      marks?.dispose();
      marks = null;
    },
  };
}
