/**
 * @file What lies over the hill: the arrows of the ways in, the ring under who is
 * chosen, what help points at, the hand, the things of the ideas and the board of
 * a goal.
 */

import { Group } from 'three';
import { createMarks } from '../figures/index.js';
import { freeScenery } from '../places/index.js';
import { createGoalBoard } from './goal-board.js';
import { createHelp } from './help.js';
import { BOARD_IDEAS } from './ideas/index.js';
import { arrowsOf, exitOf } from './targets.js';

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
  /** @typedef {import('./ideas/index.js').IdeaProps} IdeaProps */
  /** @typedef {{ key: string, holder: Group, list: IdeaProps[], todo: (() => IdeaProps)[] }} Props */
  /** What the ideas of the level on the screen put on the hill. @type {Props|null} */
  let shown = null;
  /** The same for a level to come, made ahead and hidden. @type {Props|null} */
  let ahead = null;
  /** As long as none of them has moved, what is shown can open again as it is. */
  let unused = false;

  const keyOf = (/** @type {import('../../contracts.js').Level} */ level) => `${level.id} ${engine.preset}`;

  /** @param {Props|null} made */
  function drop(made) {
    if (!made) return;
    for (const one of made.list) {
      made.holder.remove(one.object);
      freeScenery(one.object);
      one.dispose();
    }
    root.remove(made.holder);
  }

  /** An empty, hidden set in the scene, and what is to be made for it.
   *  @param {import('../../contracts.js').Level} level @param {Layout} layout @returns {Props} */
  function start(level, layout) {
    const used = ideas.filter((idea) => idea.uses(level));
    const todo = used.flatMap((idea) => (idea.props ? [() => idea.props(level, layout, engine.preset, acts)] : []));
    // A level has at most one goal, and its picture hangs above the hill.
    const goal = used.find((idea) => idea.goal);
    if (goal?.goal && layout.board) todo.push(() => createGoalBoard(layout, goal.goal(level, engine.preset), engine.preset));
    const holder = new Group();
    holder.name = 'props';
    holder.visible = false;
    root.add(holder);
    return { key: keyOf(level), holder, list: [], todo };
  }

  /** The next thing of a set. @param {Props} made */
  function make(made) {
    const one = made.todo.shift()();
    made.list.push(one);
    made.holder.add(one.object);
  }

  return {
    /**
     * The props of a level to come, in small steps.
     * @yields {() => unknown}
     * @param {import('../../contracts.js').Level} level @param {Layout} layout
     */
    *steps(level, layout) {
      const key = keyOf(level);
      if (ahead?.key === key || (unused && shown?.key === key)) return;
      drop(ahead);
      const made = start(level, layout);
      ahead = made;
      for (let left = made.todo.length; left > 0; left -= 1) {
        // What was taken or dropped meanwhile is not worked on.
        yield () => {
          if (ahead === made && made.todo.length) make(made);
        };
      }
    },
    /** @param {import('../../contracts.js').Level} level @param {Layout} layout */
    load(level, layout) {
      if (!marks) {
        marks = createMarks({ preset: engine.preset });
        root.add(marks.object);
      }
      arrows = arrowsOf(layout);
      // A level made ready behind a screen opens with what was made and drawn there.
      const key = keyOf(level);
      if (unused && shown?.key === key) return;
      drop(shown);
      const made = ahead?.key === key ? ahead : start(level, layout);
      if (made === ahead) ahead = null;
      // What was made ahead may not all be there yet: the rest is made now.
      while (made.todo.length) make(made);
      shown = made;
      made.holder.visible = true;
      unused = true;
    },
    /**
     * @param {{ layout: Layout, quiet: boolean, held: Push|null, comes: boolean, help: Help|null, outside: number,
     *           chosen: number, hand: import('../../contracts.js').Marks['hand'] }} now `quiet`: something plays, and
     *           the signs of the ways in are away, so that none lies over somebody who comes out. `comes`: the
     *           push that is held can be done, so the far mouth shows the way out
     */
    show({ layout, quiet, held, comes, help: given, outside, chosen, hand }) {
      const pointed = given && 'way' in given ? given.way : null;
      const push = given && 'push' in given ? given.push : null;
      /** @type {(arrow: { way: number, side: number }) => 'soft'|'on'|'help'} */
      const kindOf = ({ way, side }) => {
        if (held && held.way === way && held.side === side) return 'on';
        if (pointed === way || (push && push.way === way && push.side === side)) return 'help';
        return 'soft';
      };
      const ringed = push?.who ?? (given && 'who' in given ? given.who : undefined) ?? chosen;
      const exit = !quiet && held && comes ? exitOf(layout, held) : null;
      const isExit = (/** @type {{ way: number, side: number }} */ one) => one.way === exit?.way && one.side === exit.side;
      // The faces of pins.js stand where the arrow that is held and the way out would be.
      const signs = arrows.filter((arrow) => !isExit(arrow) && kindOf(arrow) !== 'on').map((arrow) => ({ at: arrow.at, way: arrow.points, kind: kindOf(arrow) }));
      for (const one of shown?.list ?? []) one.exit?.(exit);
      marks?.set({
        arrows: quiet ? [] : signs,
        ring: !quiet && outside > 1 ? layout.outside[ringed] : null,
        hand,
      });
      help.show(layout, pointed);
    },
    /** @param {import('../../contracts.js').Turn} turn @param {import('./ideas/index.js').Story} story */
    turn(turn, story) {
      unused = false;
      for (const one of shown?.list ?? []) one.turn?.(turn, story);
    },
    /** @param {Push} push */
    refuse(push) {
      unused = false;
      for (const one of shown?.list ?? []) one.refuse?.(push);
    },
    /** @param {import('./ideas/index.js').Picture} picture @param {import('../../contracts.js').State} state */
    update(picture, state, dt, calm) {
      marks?.update(dt, calm);
      help.update(dt, calm);
      unused = false;
      for (const one of shown?.list ?? []) one.update?.(picture, state, dt, calm);
    },
    dispose() {
      drop(shown);
      drop(ahead);
      shown = null;
      ahead = null;
      help.dispose();
      marks?.dispose();
      marks = null;
    },
  };
}
