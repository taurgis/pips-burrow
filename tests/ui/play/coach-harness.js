/** The coach on a real level and a real session, without a screen: what a child does goes in, what
 *  Pip says, what he asks of the game and what the save keeps come out. */
import { createSession } from '../../../src/core/session.js';
import { setLocale, t } from '../../../src/i18n/index.js';
import { LEVELS } from '../../../src/levels/part-01.js';
import { createCoach } from '../../../src/ui/play/coach.js';

/**
 * @param {number|import('../../../src/contracts.js').Level} which
 * @param {{ isNew?: boolean, resumed?: boolean, known?: Record<string, number> }} [options]
 */
export function visit(which, { isNew = true, resumed = false, known = {} } = {}) {
  setLocale('en');
  const level = typeof which === 'number' ? LEVELS[which - 1] : which;
  const session = createSession(level);
  const saved = { ...known };
  /** Every step of help the game gave, and every time the hand changed. */
  const given = [];
  const hands = [];
  /** A push that Pip made, whose picture is still to come. */
  let pips = null;

  const sync = () => coach.sync();
  const coach = createCoach(/** @type {any} */ ({
    known: (idea) => saved[idea] ?? 0,
    onKnown: (idea, times) => { saved[idea] = times; },
    onHand: (at) => hands.push(at),
    onHelp() {
      session.look(1e9);
      const help = session.help();
      if (help) given.push(help);
      if (help && 'step' in help && help.step === 3) {
        coach.held(null);
        pips = session.play(help.push);
        sync();
      }
      return help;
    },
  }));

  coach.start(level, { resumed, isNew });
  sync();

  const at = {
    coach,
    session,
    given,
    hands,
    saved,
    level,
    /** What stands in the bubble, in English. */
    words: () => (coach.line ? t(coach.line.key, coach.line.vars) : ''),
    hand: () => hands.at(-1) ?? null,
    steps: () => given.map((help) => ('back' in help ? 'back' : help.step)),
    /** So many seconds go by. */
    wait(seconds) {
      for (let left = seconds; left > 1e-9; left -= 0.1) {
        coach.update(0.1);
        if (pips) {
          const turn = pips;
          pips = null;
          coach.turned(turn);
        }
      }
    },
    /** A finger on a way in, for so long. @param {[number, number]} where */
    hold([way, side], seconds) {
      coach.held(session.peek({ way, side: /** @type {0|1} */ (side) }));
      at.wait(seconds);
    },
    away() {
      coach.held(null);
      at.wait(0.1);
    },
    /** A tap, as the game does it: the finger, the push, and then its picture.
     * @param {[number, number]|{ way: number, side: 0|1 }} where */
    push(where) {
      const push = Array.isArray(where) ? { way: where[0], side: /** @type {0|1} */ (where[1]) } : where;
      coach.held(session.peek(push));
      coach.held(null);
      const turn = session.play(push);
      sync();
      coach.turned(turn);
      return turn;
    },
    /** The plan from the start. */
    solve() {
      for (const push of level.plan) at.push(push);
      return at.coach.solved({ isNew });
    },
  };
  return at;
}
