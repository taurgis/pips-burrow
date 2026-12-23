/**
 * @file Which words Pip uses (docs/onboarding.md sections 2 to 5). The coach (`coach.js`) decides
 * when. The words of a later idea are in its file in `ideas/`, and come first.
 */

import { registerMessages } from '../../i18n/index.js';
import { crewOf, familyOfLetter, lettersOf, readLevel } from '../../shared/hill.js';
import messages from './coach-messages.js';

registerMessages('coach', messages);

/** @typedef {import('../../contracts.js').Level} Level */
/** @typedef {import('../../contracts.js').Turn} Turn */
/** @typedef {import('../../contracts.js').Peek} Peek */
/** @typedef {import('../../contracts.js').Help} Help */
/** @typedef {import('../../contracts.js').Why} Why */
/** @typedef {import('./ideas/index.js').CoachIdea} CoachIdea */
/** @typedef {import('./ideas/index.js').IdeaLine} IdeaLine */

/** The family of everybody in these spots, or null when they are not all of one. A mouse fits in any.
 * @param {string} letters @param {number[]} spots @param {number[]} state */
function familyIn(letters, spots, state) {
  let family = null;
  for (const spot of spots) {
    const letter = letters[state[spot]];
    if (letter === '*') continue;
    const mine = familyOfLetter(letter);
    if (!mine || (family && family !== mine)) return null;
    family = mine;
  }
  return family;
}

/** Whether only Pip is in the way: every home is full of one family but his, and his would be
 * without him. A sleepover, a photo, a nest and a bed ask something else.
 * @param {Level} level @param {string} letters @param {number[]} state */
function onlyPip(level, letters, state) {
  if (level.mixed || level.photos || level.nests || level.bed) return false;
  let his = false;
  return readLevel(level).homes.every(({ spots }) => {
    if (familyIn(letters, spots, state)) return true;
    const others = spots.filter((spot) => letters[state[spot]] !== 'p');
    if (his || others.length === spots.length) return false;
    his = true;
    return Boolean(familyIn(letters, others, state));
  }) && his;
}

/** @param {readonly CoachIdea[]} ideas */
export function createWords(ideas) {
  for (const idea of ideas) registerMessages(`pip-${idea.name}`, idea.messages);

  /** @returns {IdeaLine|null} */
  const own = (/** @type {CoachIdea} */ idea, /** @type {IdeaLine|null|undefined} */ line) => (
    line ? { ...line, key: `pip-${idea.name}.${line.key}` } : null);

  const uses = (/** @type {Level} */ level) => ideas.filter((idea) => idea.uses(level));

  /** The first answer of the ideas of this level that may be given, or null. */
  function fromIdeas(
    /** @type {Level} */ level,
    /** @type {(idea: CoachIdea) => IdeaLine|null|undefined} */ ask,
    /** @type {(name: string) => boolean} */ may = () => true,
  ) {
    for (const idea of uses(level)) {
      const line = may(idea.name) ? ask(idea) : null;
      if (line) return own(idea, line);
    }
    return null;
  }

  return {
    /** What the save counts help for: the level's lesson, else the newest idea in it, else nothing. */
    ideaOf: (/** @type {Level} */ level) => level.lesson?.idea ?? uses(level).at(-1)?.name ?? null,

    /** The line at the start or on the card: the level's own, else that of the idea it brings.
     * @returns {IdeaLine|null} */
    lesson(/** @type {Level} */ level, /** @type {'say'|'win'} */ moment) {
      const key = level.lesson?.[moment];
      if (key) return { key: `coach.${key}` };
      const idea = ideas.find((one) => one.name === level.lesson?.idea);
      return idea ? own(idea, idea[moment]?.(level)) : null;
    },

    /** What a finger sees while it rests, while looking is fresh.
     * @param {Level} level @param {Peek} peek @param {(idea: string) => boolean} fresh
     * @returns {IdeaLine|null} */
    held(level, peek, fresh) {
      const crew = crewOf(level);
      const special = fromIdeas(level, (idea) => idea.held?.(peek, level, crew), fresh);
      if (special) return special;
      return peek.ok && fresh('peek') ? { key: `coach.peek.${crew[peek.popped].animal}` } : null;
    },

    /**
     * The one remark after a push: the first that fits and is fresh.
     * @param {Level} level @param {Turn} turn
     * @param {(idea: string) => boolean} fresh @returns {IdeaLine|null}
     */
    remark(level, turn, fresh) {
      const crew = crewOf(level);
      const special = fromIdeas(level, (idea) => idea.turned?.(turn, level, crew), fresh);
      if (special) return special;
      if (fresh('home')) {
        const letters = lettersOf(level);
        if (turn.closed.length > 1) return { key: 'coach.twoHomes' };
        if (turn.closed.length) {
          const family = familyIn(letters, readLevel(level).homes[turn.closed[0]].spots, turn.state.spots);
          if (family) return { key: `coach.together.${family}` };
        }
        if (onlyPip(level, letters, turn.state.spots)) return { key: 'coach.stillInside' };
        if (crew[turn.popped].animal === 'pip') return { key: 'coach.outAgain' };
      }
      return turn.opened.length && fresh('plan') ? { key: 'coach.opened' } : null;
    },

    /** A push that cannot be: the words of its idea, else the screen's own.
     * @param {Level} level @param {Why} why @returns {IdeaLine} */
    refused(level, why) {
      return fromIdeas(level, (idea) => idea.refused?.(why, level)) ?? { key: `play.${why}` };
    },

    /** The words with a step of help. @param {Level} level @param {Exclude<Help, { back: true }>} help
     * @returns {IdeaLine} */
    help(level, help) {
      return fromIdeas(level, (idea) => idea.help?.(help, level))
        ?? { key: `coach.help.${['way', 'side', 'push'][help.step - 1]}` };
    },

    /** What a fresh idea adds for a child that waits before the first push, or null.
     * @param {Level} level @param {(idea: string) => boolean} fresh @returns {IdeaLine|null} */
    waiting: (level, fresh) => fromIdeas(level, (idea) => idea.waiting?.(level), fresh),
  };
}
