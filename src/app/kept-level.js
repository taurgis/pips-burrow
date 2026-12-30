/**
 * @file A level that was left half way goes on where it was: in memory as it was
 * left, and in the save as the pushes that were made, so that it is still there,
 * Step back and all, after the page was closed, dropped or reloaded. The save
 * holds the last one only, as Pip's Wind-Ups does.
 */

import { createVisit } from '../core/feats.js';
import { codeOf } from '../core/push.js';
import { keyOf } from '../core/rules.js';
import { createSession } from '../core/session.js';

/** @typedef {import('../contracts.js').Level} Level */
/** @typedef {import('../contracts.js').Push} Push */
/** @typedef {import('../contracts.js').Halfway} Halfway */
/** A level on the screen: its session, what counts for a treasure, the positions it has had, and
 *  who of the two outside goes in next. */
/** @typedef {{ session: import('../contracts.js').Session, visit: ReturnType<typeof createVisit>,
 *              seen: Set<string>, who: 0|1 }} Play */

/** A kept move that is Again. A push is `way * 4 + side * 2 + who`. */
const AGAIN = -1;
const encode = (/** @type {Push|null} */ push) => (push ? push.way * 4 + push.side * 2 + (push.who ?? 0) : AGAIN);

/** A level at its start. @param {Level} level @param {boolean} replay @returns {Play} */
export function newPlay(level, replay) {
  const session = createSession(level);
  const seen = new Set([keyOf(session.hill, session.state)]);
  return { session, visit: createVisit(level, { replay }), seen, who: 0 };
}

/** Make one kept move again. @param {Play} play @param {number} move @returns {boolean} it could be made */
function redo({ session, visit, seen }, move) {
  if (move === AGAIN) {
    if (!session.again()) return false;
    visit.again();
    return true;
  }
  const two = session.state.out.length > 1;
  const who = /** @type {0|1} */ (move & 1);
  if (who && !two) return false;
  const side = /** @type {0|1} */ ((move >> 1) & 1);
  const turn = session.play(two ? { way: move >> 2, side, who } : { way: move >> 2, side });
  if (!turn) return false;
  visit.turned(turn);
  seen.add(keyOf(session.hill, session.state));
  return true;
}

/** The kept level made again, or null when the moves are of another level or no longer lead where
 *  they did. @param {Halfway|null} halfway @param {Level} level @param {boolean} replay */
function restored(halfway, level, replay) {
  if (halfway?.level !== level.id) return null;
  const play = newPlay(level, replay);
  const { session, visit } = play;
  const fits = halfway.moves.every((move) => redo(play, move));
  if (!fits || session.solved || codeOf(session.hill, session.state) !== halfway.at) return null;
  visit.restore(halfway.seen);
  if (session.state.out.length > 1 && !level.queue) play.who = halfway.who;
  return play;
}

/**
 * @param {{ get(): Halfway | null, set(halfway: Halfway | null): void }} store the save's `halfway`
 */
export function createKept(store) {
  /** The levels that were left since the page was opened. @type {Map<number, Play>} */
  const left = new Map();

  /** Nothing of this level is kept any more. @param {number} id */
  function done(id) {
    left.delete(id);
    if (store.get()?.level === id) store.set(null);
  }

  return {
    /** A level as it is to be opened. @param {Level} level @param {boolean} replay it was solved before */
    open(level, replay) {
      const found = left.get(level.id) ?? restored(store.get(), level, replay);
      return { play: found ?? newPlay(level, replay), resumed: Boolean(found) };
    },
    /** A level is left. @param {Play} play @param {boolean} done it was solved */
    leave(play, done) {
      const { session } = play;
      if (!done && (session.turns > 0 || session.helped > 0)) left.set(session.level.id, play);
      else left.delete(session.level.id);
    },
    /**
     * After every change of an open level: store what a reload must not lose. The push that solves it
     * is not stored: until the solving itself is (`done`), the level comes back one push before it.
     * @param {Play} play
     */
    note({ session, visit, who }) {
      const { id } = session.level;
      if (session.solved) return;
      if (!session.canUndo) return done(id);
      const moves = session.moves.map(encode);
      store.set({ level: id, moves, at: codeOf(session.hill, session.state), who, seen: visit.seen() });
    },
    done,
    clear() {
      left.clear();
    },
  };
}
