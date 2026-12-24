/**
 * @file Pip's words for the ideas of later parts: one file here for each, and one line in the list
 * below (docs/architecture.md section 3). The common words are the coach's (`../coach-messages.js`);
 * a file here only adds what its idea changes. The Dutch lines and the English ones are in
 * docs/onboarding.md section 5.
 *
 * `name` is the idea's name, the same as a level's `lesson.idea`; the save counts help under it.
 * `messages` holds the idea's own texts, one block for each language, registered under
 * `pip-<name>`. Every hook gives a line whose `key` is a key of those messages, or null to leave it
 * to the common words. The coach decides when.
 *
 * - `say` and `win`: at the start and on the card of the level that brings the idea. A key in that
 *   level's own `lesson` comes first.
 * - `held`: a finger rests on a way in and `peek` is what would happen. Only while the idea is fresh.
 * - `turned`: after a push. Only while the idea is fresh, and one remark for a push: the first idea
 *   that has one, before the common words.
 * - `refused`: a push that cannot be, such as a closed end or the badger.
 * - `help`: with a step of help, when it is about this idea.
 * - `waiting`: nobody has pushed yet and the child waits, while the idea is fresh. `hand` is where a
 *   hand taps with the line, or rests (`contracts.js`, `PlayCallbacks.onHand`).
 *
 * `crew` turns the numbers of a Turn or a Peek into animals: `crew[turn.popped].animal`. A line is at
 * most six words, or twelve where Pip explains, and never says that a push was not good.
 *
 * @typedef {{ key: string, vars?: Record<string, string|number>,
 *             hand?: import('../../../contracts.js').PlayCallbacks['onHand'] extends (at: infer At) => void ? At : never }} IdeaLine
 */
import { bed } from './bed.js';
import { bend } from './bend.js';
import { mixed } from './mixed.js';
import { nests } from './nests.js';
import { photos } from './photos.js';
import { rooms } from './rooms.js';
import { shaft, shafts } from './shaft.js';
import { signs } from './signs.js';
import { uneven } from './uneven.js';
import { badger } from './badger.js';
import { ends } from './ends.js';
import { mouse } from './mouse.js';
import { queue } from './queue.js';
import { two } from './two.js';

/** @typedef {import('../../../contracts.js').Level} Level */
/** @typedef {readonly import('../../../contracts.js').Figure[]} Crew */
/**
 * @typedef {{
 *   name: string,
 *   uses: (level: Level) => boolean,
 *   messages: Record<string, Record<string, any>>,
 *   say?: (level: Level) => IdeaLine|null,
 *   win?: (level: Level) => IdeaLine|null,
 *   held?: (peek: import('../../../contracts.js').Peek, level: Level, crew: Crew) => IdeaLine|null,
 *   turned?: (turn: import('../../../contracts.js').Turn, level: Level, crew: Crew) => IdeaLine|null,
 *   refused?: (why: import('../../../contracts.js').Why, level: Level) => IdeaLine|null,
 *   help?: (help: import('../../../contracts.js').Help, level: Level) => IdeaLine|null,
 *   waiting?: (level: Level) => IdeaLine|null,
 * }} CoachIdea
 */

/** In the order in which a child meets them. @type {CoachIdea[]} */
export const IDEAS = [signs, uneven, shaft, mixed, ends, mouse, photos, badger, two, shafts, nests, bend, bed, rooms, queue];
