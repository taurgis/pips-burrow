/**
 * @file Coming and going in the maker of an own hill (docs/design.md section 9). After a change,
 * those who are new walk in, and whoever is in their way hops out and walks away meanwhile, drawn
 * apart from the board. Only when a tunnel goes away do the others move down to where they are: then
 * the board plays the hop first, and the new hill comes when they are on the grass.
 */

import { createLeavers } from '../render/scene/leavers.js';
import { planPush } from '../render/travel/index.js';
import { crewOf } from '../shared/hill.js';
import { waited } from 'pips-engine/app/guard.js';

/** @typedef {import('../contracts.js').Turn} Turn */
/** @typedef {typeof import('../core/own-hill.js').arrivals} arrivals */
/** @typedef {ReturnType<ReturnType<typeof import('./own-board.js').createOwnLevels>['of']>} Made */
/** @typedef {NonNullable<ReturnType<typeof import('./level-stage.js').createLevelStage>['stage']>['board']} Board */

/** A turn in which nobody pushes: some walk in, or some walk away. */
const walk = (/** @type {Made['state']} */ state, /** @type {Partial<Turn>} */ more) => /** @type {Turn} */ ({
  push: { way: 0, side: 0 }, before: state, state, line: [], came: -1, popped: -1, closed: [], opened: [], won: false, ...more,
});

/**
 * @param {Parameters<typeof createLeavers>[0]} preset
 * @param {(cue: import('../contracts.js').Cue, detail?: import('../contracts.js').CueDetail) => void} sound
 */
export function createOwnWalks(preset, sound) {
  const leavers = createLeavers(preset);
  /** What the board shows. @type {Made|null} */
  let shown = null;
  /** The new hill that waits until those leaving are on the grass. @type {{ left: number, run: () => void }|null} */
  let pending = null;
  /** Counts the changes, so that only the last walk says that it has ended. */
  let changes = 0;

  /** @param {Board} board @param {Made} made @param {ReturnType<arrivals>} coming
   *  @param {(walking: boolean) => void} say */
  function walkIn(board, made, coming, say) {
    const change = changes;
    say(coming.length > 0);
    if (!coming.length) return;
    const walkers = coming.map(({ spot, ...how }) => ({ id: made.state.spots[spot], ...how }));
    // Of an own hill the homes are its rows: a tunnel that is full now has its family cheer.
    const homes = [...new Set(coming.map(({ spot }) => made.layout.hill.at[spot][0]))].filter((r) => !made.level.rows[r].includes('_'));
    waited(() => board.play(walk(made.state, { came: walkers[0].id, closed: homes, moveIn: walkers }), sound)).then(() => {
      if (change === changes) say(false);
    });
  }

  return {
    object: leavers.object,
    /**
     * The new hill on the board, and everybody on their way.
     * @param {Board} board @param {Made} made
     * @param {{ coming: ReturnType<arrivals>, going: number[] }} who `coming` by spot of the new
     *   hill, `going` by spot of the one that is shown
     * @param {{ load(): void, walking(on: boolean): void }} then `load` puts the new hill on the board,
     *   `walking` says whether somebody is walking in
     */
    show(board, made, { coming, going }, then) {
      pending?.run();
      changes += 1;
      const was = shown;
      const load = () => {
        shown = made;
        then.load();
        walkIn(board, made, coming, then.walking);
      };
      if (!was || !going.length) {
        load();
        return;
      }
      const ids = going.map((spot) => was.state.spots[spot]);
      const crew = crewOf(was.level);
      const turn = walk(was.state, { came: ids[0], moveOut: ids });
      const plan = planPush(was.layout, turn, { crew, calm: board.calm });
      // the others come to where those who go are now: these leave before the new hill comes
      if (made.level.rows.length >= was.level.rows.length) {
        load();
        leavers.add(plan, crew, ids, 0);
        return;
      }
      board.play(turn, sound);
      const landed = Math.max(...plan.cues.filter((one) => one.cue === 'land').map((one) => one.at));
      pending = {
        left: landed,
        run() {
          pending = null;
          load();
          leavers.add(plan, crew, ids, landed);
        },
      };
    },
    /** A hill that still waits comes at once. */
    finish() {
      pending?.run();
    },
    /** @param {number} dt @param {boolean} calm */
    update(dt, calm) {
      leavers.update(dt, calm, sound);
      if (pending) {
        pending.left -= dt;
        if (pending.left <= 0) pending.run();
      }
    },
    /** Everybody who was leaving is gone, and nothing waits: the screen changes. */
    clear() {
      pending = null;
      leavers.clear();
    },
    get moving() { return leavers.moving || Boolean(pending); },
  };
}
