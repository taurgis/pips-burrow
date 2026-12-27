/**
 * @file A push or a step back that plays. Every place and time comes from
 * render/travel/; here is only the clock, the moments that are heard, and the
 * end. `finish` puts an end to it at once, and the promise resolves: a finger
 * that lands while something moves is answered straight away.
 */

import { rightHomes } from '../../core/rules.js';
import { planBack, planPush } from '../travel/index.js';

/** @typedef {import('../../contracts.js').Turn} Turn */
/** @typedef {import('../../contracts.js').State} State */
/** @typedef {import('../../contracts.js').Cue} Cue */
/** @typedef {import('../../contracts.js').CueDetail} CueDetail */
/** @typedef {import('../../contracts.js').TravelPlan} TravelPlan */
/** @typedef {(cue: Cue, detail?: CueDetail) => void} OnCue */
/** @typedef {{ turn: Turn, backwards: boolean, from: State, to: State, plan: TravelPlan, t: number,
 *              cues: TravelPlan['cues'], moments: { at: number, run: () => void }[], onCue: OnCue,
 *              shoveAt: number, resolve: () => void }} Move */

/** A plan in which nobody moves, for when making one fails. */
const NOTHING = /** @type {TravelPlan} */ ({
  end: 0, cues: [], sample: () => ({ poses: new Map(), springs: [0, 0] }),
});

/** What a push leaves behind is heard at its end: a home that is right, or not any more. */
function after(hill, turn, backwards, to, end) {
  const [closed, opened] = backwards ? [turn.opened, turn.closed] : [turn.closed, turn.opened];
  if (closed.length) return [{ at: end, cue: /** @type {Cue} */ ('home'), detail: { count: rightHomes(hill, to).length } }];
  return opened.length ? [{ at: end, cue: /** @type {Cue} */ ('open') }] : [];
}

/** @param {ReturnType<typeof import('./guard.js').createGuard>} guard */
export function createMoves(guard) {
  /** @type {Move|null} */
  let move = null;

  function hear(/** @type {Move} */ it, /** @type {number} */ upTo) {
    const due = it.cues.filter((one) => one.at <= upTo);
    it.cues = it.cues.filter((one) => one.at > upTo);
    for (const one of due) guard.safely('cue', () => it.onCue(one.cue, one.detail));
    const done = it.moments.filter((one) => one.at <= upTo);
    it.moments = it.moments.filter((one) => one.at > upTo);
    for (const one of done) guard.safely('idea', one.run);
  }

  return {
    get current() { return move; },
    /** What an idea may add to the push that is about to play (ideas/index.js).
     *  @returns {import('./ideas/index.js').Story} */
    story() {
      const it = /** @type {Move} */ (move);
      return {
        backwards: it.backwards,
        end: it.plan.end,
        shoveAt: it.shoveAt,
        cue(at, cue) { it.cues.push({ at, cue }); },
        at(at, run) { it.moments.push({ at, run }); },
      };
    },
    /**
     * @param {{ hill: import('../../contracts.js').Hill, layout: import('../../contracts.js').Layout,
     *           crew: readonly import('../../contracts.js').Figure[] }} made
     * @param {Turn} turn
     * @param {{ backwards: boolean, calm: boolean, from?: Map<number, import('../../contracts.js').Pose>,
     *           onCue?: OnCue }} how
     * @returns {Promise<void>}
     */
    start({ hill, layout, crew }, turn, { backwards, calm, from, onCue = () => {} }) {
      const to = backwards ? turn.before : turn.state;
      const make = backwards ? planBack : planPush;
      const plan = guard.safely('plan', () => make(layout, turn, { crew, calm, from })) ?? NOTHING;
      return new Promise((resolve) => {
        move = {
          turn, backwards, to, from: backwards ? turn.state : turn.before, plan, t: 0, onCue,
          cues: [...plan.cues, ...after(hill, turn, backwards, to, plan.end)], moments: [],
          shoveAt: plan.cues.find((one) => one.cue === 'shove')?.at ?? plan.end / 3,
          resolve: () => resolve(undefined),
        };
      });
    },
    /** @param {number} dt @returns {boolean} it has come to its end and `finish` is due */
    step(dt) {
      if (!move) return false;
      move.t += dt;
      hear(move, move.t);
      return move.t >= move.plan.end;
    },
    /**
     * Ends it now. What the push brought is still heard, the sounds of the way are
     * not.
     * @returns {Move|null} what played; the caller paints its end and then resolves it
     */
    finish() {
      const done = move;
      if (!done) return null;
      move = null;
      done.cues = done.cues.filter((one) => one.cue === 'home' || one.cue === 'open');
      done.moments = [];
      hear(done, Infinity);
      return done;
    },
  };
}
