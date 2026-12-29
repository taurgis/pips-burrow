/**
 * @file Pip's coach: what he says and when he helps (docs/onboarding.md sections 2 to 4). The play
 * screen only shows it (`CoachForm` in `index.js`). The words are in `coach-words.js`, what is kept
 * of a visit in `coach-visit.js`, the hand in `coach-hand.js` and the finger that looks in
 * `coach-look.js`; pips-engine's `ui/play/fingers.js` sees a finger on the glass.
 *
 * Help is counted per idea, not per level. Below `KNOWN` unaided successes an idea is fresh: Pip
 * says what happens and help comes soon. A known one is left alone. A child that wanders or waits
 * gets a step of help; the third step, the push itself, only ever comes with a tap on Pip's button.
 */

import { lettersOf, readLevel } from '../../shared/hill.js';
import { isDialogOpen } from '../base/dialog.js';
import { createHand } from './coach-hand.js';
import { createLook } from './coach-look.js';
import { forgotToLook, KNOWN, newVisit, positionOf, QUIET, wander, WELL } from './coach-visit.js';
import { watchFingers } from 'pips-engine/ui/play/fingers.js';
import { createWords } from './coach-words.js';
import { IDEAS } from './ideas/index.js';

/** Seconds a remark stays, and a line that asks for something. */
const PASSING = 3.5;
const STAYING = 7;
/** Seconds before help comes by itself for wandering, so that what he says is heard. */
const HELP_AFTER = 1.5;
/** Seconds the reminder of the finger that rests stays. */
const REMIND_S = 4;

/** @typedef {import('../../contracts.js').Level} Level */
/** @typedef {import('../../contracts.js').PipMood} PipMood */
/** @typedef {import('../../contracts.js').Help} Help */
/** @typedef {{ key: string, vars?: Record<string, string|number>, mood?: PipMood }} CoachLine */

/**
 * @param {import('../../contracts.js').PlayCallbacks} callbacks
 * @param {{ ideas?: readonly import('./ideas/index.js').CoachIdea[] }} [parts] a test passes its own ideas
 */
export function createCoach(callbacks, { ideas = IDEAS } = {}) {
  const words = createWords(ideas);
  /** @type {Map<number, ReturnType<typeof newVisit>>} */
  const visits = new Map();
  /** @type {Level|null} */
  let level = null;
  let letters = '';
  let visit = newVisit('');
  /** @type {string|null} */
  let idea = null;
  let isNew = false;

  /** @type {CoachLine|null} */
  let line = null;
  let left = 0;
  /** @type {CoachLine|null} */
  let after = null;
  /** @type {'undo'|'help'|null} */
  let pulse = null;
  /** A level comes in, or it is solved and everybody celebrates. */
  let arriving = false;
  let solved = false;
  /** Inside a call to the game's help: what happens then is Pip's doing, not the child's. */
  let asking = false;
  /** Seconds without a touch, and how many steps came for it. */
  let quiet = 0;
  let stage = 0;
  /** Help that comes by itself in a moment. @type {{ target: number, wait: number } | null} */
  let due = null;
  const look = createLook();
  /** @type {ReturnType<typeof watchFingers> | null} */
  let fingers = null;

  const known = (name) => callbacks.known(name) || 0;
  const isFresh = (name) => known(name) < KNOWN;

  /** What the lesson of the level has for the hand now. */
  function teaching() {
    const lesson = level?.lesson;
    if (!lesson?.hand || !isNew || arriving || solved || fingers?.down) return null;
    // Level 3 rests until the child has looked once, and goes along the plan with it.
    if (lesson.idea === 'peek') {
      const next = visit.along < 0 ? null : level.plan[visit.along];
      return next && !visit.looked ? { push: next, rest: true } : null;
    }
    return visit.moved ? null : { push: level.plan[0] };
  }

  const hand = createHand(callbacks, teaching);

  /** @param {CoachLine} next */
  function show(next, /** @type {PipMood} */ mood = 'talk', seconds = PASSING) {
    line = { ...next, mood };
    left = seconds;
  }

  function hush() {
    line = null;
  }

  const touched = () => {
    quiet = 0;
    stage = 0;
  };

  /* Help. */

  /** One step of the game's help, and Pip's words with it. @returns {Help|null} */
  function ask() {
    let help = null;
    asking = true;
    try {
      help = callbacks.onHelp();
    } finally {
      asking = false;
    }
    if (!help) return null;
    visit.helped = true;
    if ('back' in help) {
      show({ key: 'play.tryBack' }, 'talk', STAYING);
      pulse = 'undo';
      return help;
    }
    // The third step is a push: help starts over, and the picture of it is Pip's.
    visit.step = help.step === 3 ? 0 : help.step;
    if (help.step === 3) visit.pips = true;
    show(words.help(level, help), 'point', STAYING);
    pulse = null;
    return help;
  }

  /** Help that nobody asked for, up to this step. Never the third one.
   * @returns {boolean} false when the game could not give any yet */
  function helpByItself(/** @type {number} */ target) {
    const most = Math.min(2, target);
    for (let calls = 0; calls < most && visit.step < most; calls += 1) {
      const help = ask();
      if (!help) return false;
      if ('back' in help) break;
    }
    return true;
  }

  /** The finger rests or has slid away. @returns {boolean} there is something new to show */
  function looking(/** @type {number} */ dt) {
    const now = look.update(dt);
    if (!now) return false;
    if ('slid' in now) {
      if (!isFresh('peek')) return false;
      show({ key: 'coach.slide' });
      return true;
    }
    visit.looked = true;
    visit.lookedNow = true;
    hand.show();
    const said = words.held(level, now.rests, isFresh);
    if (said) show(said, 'talk', STAYING);
    return true;
  }

  /** A push that was not Pip's. @param {import('../../contracts.js').Turn} turn */
  function childPushed(turn) {
    const next = level.plan[visit.along];
    const along = next && next.way === turn.push.way && next.side === turn.push.side && (next.who ?? 0) === (turn.push.who ?? 0);
    visit.along = along ? visit.along + 1 : -1;
    const lowered = visit.wandering;
    const want = wander(visit, turn.push, positionOf(letters, turn.state), level.plan.length);
    // The first time it wanders, its idea counts one less.
    if (visit.wandering && !lowered && idea) callbacks.onKnown(idea, Math.max(0, known(idea) - 1));
    if (want === 'pulse') pulse = 'help';
    else if (want) due = { target: want, wait: HELP_AFTER };
    if (forgotToLook(visit) && isFresh('peek')) {
      const { open } = readLevel(level).ways[turn.push.way];
      const side = /** @type {0|1} */ (open[1 - turn.push.side] ? 1 - turn.push.side : turn.push.side);
      hand.remind({ push: { way: turn.push.way, side }, rest: true }, REMIND_S);
    }
  }

  function clear() {
    hush();
    after = null;
    pulse = null;
    due = null;
    look.clear();
  }

  function stop() {
    level = null;
    clear();
    fingers?.stop();
    fingers = null;
  }

  /** Nobody touches the screen. @returns {boolean} there is something new to show */
  function silence() {
    const waits = idea && isFresh(idea) ? QUIET.fresh : QUIET.known;
    if (stage >= waits.length || quiet < waits[stage]) return false;
    stage += 1;
    if (!visit.pushes) {
      const next = words.waiting(level, isFresh);
      if (next) {
        show(next, 'talk', STAYING);
        if (next.hand) hand.remind(next.hand, STAYING);
        hand.show();
        return true;
      }
    }
    return helpByItself(stage);
  }

  return {
    get line() { return line; },
    get pulse() { return pulse; },

    /** @param {Level} next @param {{ resumed: boolean, isNew: boolean }} info */
    start(next, info) {
      stop();
      level = next;
      isNew = info.isNew;
      idea = words.ideaOf(next);
      letters = lettersOf(next);
      // The position at the start: figures are numbered in the order of the letters.
      const places = readLevel(next).rows.flat().length;
      const ids = [...letters].map((_, id) => id);
      const before = info.resumed ? visits.get(next.id) : undefined;
      visit = before || newVisit(positionOf(letters, { spots: ids.slice(0, places), out: ids.slice(places) }));
      // Kept from before a reload: the level is off its start, so no hand shows the first push, and
      // nothing is known of how it went, so it does not count for its idea.
      if (info.resumed && !before) Object.assign(visit, { moved: true, along: -1, helped: true });
      visit.pips = false;
      visits.set(next.id, visit);
      arriving = false;
      solved = false;
      touched();
      fingers = watchFingers({
        onTouch() {
          touched();
          hand.taken();
        },
        onLift: touched,
      });
      const say = isNew ? words.lesson(next, 'say') : null;
      if (say) show(say, 'talk', STAYING);
      hand.show();
    },

    /** After every change: the position is another one. */
    sync() {
      if (!level) return;
      // It was a push or a button, not a finger that slid away.
      look.taken();
      visit.step = 0;
      due = null;
      if (!asking) touched();
      if (pulse === 'undo') pulse = null;
    },

    /** A finger rests on a way in, or has gone.
     *  @param {import('../../contracts.js').Peek|null} peek @param {boolean} [byRing] */
    held(peek, byRing) {
      if (!level) return;
      touched();
      look.held(peek, byRing);
    },

    /** The other one of the two: what Pip pointed at was meant for the one before. */
    chosen() {
      touched();
      if (line?.mood === 'point') hush();
    },

    /** The picture of a push has come to rest. @param {import('../../contracts.js').Turn} turn */
    turned(turn) {
      if (!level) return;
      touched();
      const pips = visit.pips;
      visit.pips = false;
      visit.pushes += 1;
      visit.moved = true;
      // Pip's own words about his push stay.
      if (!pips) hush();
      if (pips) visit.along = -1;
      if (turn.won) {
        due = null;
        hush();
        return;
      }
      if (!pips) {
        const remark = words.remark(level, turn, isFresh);
        if (remark) show(remark);
        childPushed(turn);
      }
      hand.show();
    },

    /** @param {import('../../contracts.js').Why} why */
    refused(why) {
      if (!level) return;
      touched();
      look.taken();
      show(words.refused(level, why), 'shake', STAYING);
    },

    /** "Another level" has just appeared: Pip says once that this one can wait. */
    offered() {
      if (level) show({ key: 'play.canWait' }, 'talk', PASSING);
    },

    /** @param {boolean} on everybody celebrates */
    partying(on) {
      if (!on) return;
      solved = true;
      due = null;
      hand.show();
    },

    /** What the card holds beside its usual words.
     * @param {{ isNew: boolean }} result @returns {{ line?: CoachLine }} */
    solved(result) {
      clear();
      if (!level) return {};
      solved = true;
      hand.show();
      visits.delete(level.id);
      // Without help, and not by trying everything.
      if (idea && !visit.helped && visit.pushes <= WELL * level.plan.length) callbacks.onKnown(idea, Math.min(9, known(idea) + 1));
      const win = result.isNew ? words.lesson(level, 'win') : null;
      return win ? { line: { ...win, mood: 'cheer' } } : {};
    },

    /** A tap on the help button: the next step, always. */
    askPip() {
      if (!level) return;
      touched();
      due = null;
      after = null;
      // While the search is still busy, the step comes as soon as it is done.
      if (!ask()) due = { target: 0, wait: 0 };
    },

    /** @param {string|null} key @param {PipMood} [mood] */
    say(key, mood) {
      if (key) show({ key }, mood);
      else hush();
    },
    /** A line for when nothing else has to be said. @param {string} key @param {PipMood} [mood] */
    sayAfter(key, mood = 'talk') {
      after = { key, mood };
    },
    /** A level comes in: the line waits, and so does the hand. @param {boolean} on */
    hold(on) {
      arriving = on;
      touched();
      hand.show();
    },

    /** @returns {boolean} the line or a button has changed */
    update(dt) {
      if (!level || arriving) return false;
      let changed = looking(dt);
      if (line && !look.resting) {
        left -= dt;
        if (left <= 0) {
          hush();
          changed = true;
        }
      }
      if (!line && after) {
        show(after, after.mood, STAYING);
        after = null;
        changed = true;
      }
      // A finger on the glass, an open menu and a party are not silence.
      if (solved || fingers?.down || isDialogOpen()) return changed;
      hand.update(dt);
      if (due) {
        due.wait -= dt;
        if (due.wait > 0) return changed;
        // Zero: the child asked, and the next step is what comes.
        const done = due.target ? helpByItself(due.target) : Boolean(ask());
        if (done) due = null;
        return done || changed;
      }
      quiet += dt;
      return silence() || changed;
    },

    stop,
  };
}
