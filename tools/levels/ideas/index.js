/**
 * @file What the level tools know about each idea (docs/architecture.md section 3): how the check
 * plays without it, where the plan shows it, how the finder puts it on a hill and how a picture
 * draws it. In the order in which the journey brings them.
 */
import { signs } from './signs.js';
import { uneven } from './uneven.js';
import { shaft } from './shaft.js';
import { mixed } from './mixed.js';
import { ends } from './ends.js';
import { mouse, badger } from './guest.js';
import { photos } from './photos.js';
import { two } from './two.js';
import { nests } from './nests.js';
import { bend } from './bend.js';
import { bed } from './bed.js';
import { rooms } from './rooms.js';
import { queue } from './queue.js';

/** @typedef {import('./kit.js').ToolIdea} ToolIdea */

/** @type {ToolIdea[]} */
export const TOOL_IDEAS = [signs, uneven, shaft, mixed, ends, mouse, photos, badger, two, nests, bend, bed, rooms, queue];

/** The ideas that this level uses. */
export const toolIdeasOf = (/** @type {import('../../../src/contracts.js').Level} */ level) => TOOL_IDEAS.filter((idea) => idea.uses(level));

export function ideaNamed(/** @type {string} */ name) {
  const idea = TOOL_IDEAS.find((one) => one.name === name);
  if (!idea) throw new Error(`no idea "${name}": one of ${TOOL_IDEAS.map((one) => one.name).join(', ')}`);
  return idea;
}

/** What has to come true, in the words of the level plan: the goals and the two other kinds of home. */
export const goalOf = (/** @type {import('../../../src/contracts.js').Level} */ level) => toolIdeasOf(level).find((idea) => idea.goal)?.name ?? 'together';
