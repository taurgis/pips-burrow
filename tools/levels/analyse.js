/**
 * @file Rules 0 to 5, 8 and 9 of docs/level-plan.md section 5, for one level. Rules 6, 7, 10 and 11
 * compare levels (alike.js, journey.js). Rule 12, nobody passes through anybody, is `npm run clip`.
 */
import { graph } from '../../src/core/graph.js';
import { isWon } from '../../src/core/homes.js';
import { pushed, whyNot } from '../../src/core/push.js';
import { start } from '../../src/core/rules.js';
import { BADGER, lettersOf, readLevel } from '../../src/shared/hill.js';
import { idleIdeas } from './counts.js';
import { seenOf } from './alike.js';
import { broughtAt, fitFaults, formFaults, ideaFaults, isFirstPart } from './form.js';
import { toolIdeasOf } from './ideas/index.js';
import { declaredFault, momentOf, turnsOf } from './moments.js';
import { ROLES, roleFaults } from './roles.js';
import { wins } from './player.js';
import { shortestWays } from './ways.js';

/** @typedef {import('../../src/contracts.js').Level} Level */
/** @typedef {import('./alike.js').Seen} Seen */

/** The rules by the name that a fault carries: the number is the one of the level plan. */
export const RULES = {
  data: '0 the data', start: '1 the start', plan: '2 plan', lost: '3 nothing lost', idea: '4 every idea counts', role: '5 role',
  alike: '6 too alike', neighbour: '7 two in a row', fits: '8 fits', ideas: '9 ideas at once', goals: '10 goals', moment: '11 moments',
};
/** A hill with a badger in a queue is small enough to count below this. */
const COUNTED = 600000;

/**
 * `miss`: how far the finder still is. `facts` and `seen` are there when the hill can be won.
 * @typedef {{ rule: keyof typeof RULES, text: string, miss: number }} Fault
 * @typedef {{ pushes: number, wins1: number, wins2: number, firsts: number, moment: import('./moments.js').Moment,
 *   touched: number | null, ways: number }} Facts `touched`: the first push of the plan where an idea is seen
 * @typedef {{ id: number, level: Level, failures: Fault[], notes: string[], facts?: Facts, seen?: Seen }} Result
 */

/** The plan, played: what is wrong with it. */
function planFaults(/** @type {any} */ hill, /** @type {Level} */ level, /** @type {number | null} */ fewest) {
  let state = start(hill);
  for (let i = 0; i < level.plan.length; i += 1) {
    const push = level.plan[i];
    if (!push || !Number.isInteger(push.way) || (push.side !== 0 && push.side !== 1) || whyNot(hill, state, push)) {
      return [`push ${i + 1} of the plan is not possible`];
    }
    state = pushed(hill, state, push);
  }
  if (!isWon(hill, state)) return ['the plan does not win'];
  if (fewest !== null && level.plan.length !== fewest) return [`the shortest way has ${fewest} pushes, the plan ${level.plan.length}`];
  return [];
}

/** Rule 3: a push can only be for good where a badger meets a closed end, or in a queue. */
function lostFaults(/** @type {any} */ hill, /** @type {Level} */ level) {
  if (!lettersOf(level).includes(BADGER)) return [];
  if (level.ends?.some(Boolean)) return ['a badger and a tunnel with one way in: the badger can close it for good'];
  if (!level.queue) return [];
  const all = graph(hill, undefined, COUNTED);
  if (!all) return ['too many positions to count whether one is lost: make the hill smaller'];
  return all.lost ? [`${all.lost} of ${all.positions.length} positions are lost`] : [];
}

/**
 * @param {Level} level
 * @param {{ search?: boolean, tries?: number }} [options] `search`: for the finder. A shortest way is
 *   written into the level as its plan, and the slow rules wait until everything else is right.
 *   `tries` of the simulated player: fewer is faster and rougher.
 * @returns {Result}
 */
export function analyse(level, { search = false, tries } = {}) {
  /** @type {Result} */
  const result = { id: level.id, level, failures: [], notes: [] };
  const fail = (/** @type {keyof typeof RULES} */ rule, /** @type {string} */ text, miss = 1) => {
    result.failures.push({ rule, text, miss });
  };
  const form = formFaults(level);
  for (const text of form.fatal) fail('data', text, 1000);
  if (form.fatal.length) return result;
  for (const text of form.data) fail('data', text, 100);
  for (const text of fitFaults(level)) fail('fits', text, 50);
  for (const text of ideaFaults(level)) fail('ideas', text, 50);

  const hill = readLevel(level);
  if (isWon(hill, start(hill))) {
    fail('start', 'it is solved at the start', 100);
    return result;
  }
  // first what can be seen without solving: this pair is refused at once
  for (const text of lostFaults(hill, level)) fail('lost', text, 50);
  const deepest = search ? ROLES[level.role].pushes[1] + 2 : undefined;
  const ways = shortestWays(hill, { deepest });
  if (ways.pushes === null) {
    fail('plan', ways.far ? 'no shortest way was found: too far, or too many solved hills' : 'it cannot be won', ways.far ? 40 : 60);
    return result;
  }
  if (search) level.plan = ways.ways[0];
  for (const text of planFaults(hill, level, ways.pushes)) fail('plan', text, 20);
  if (result.failures.some((f) => f.rule === 'plan' && !search)) return result;

  const turns = ways.ways.map((way) => turnsOf(hill, way));
  const plan = turnsOf(hill, level.plan);
  const declared = declaredFault(hill, turns, ways.solved);
  if (declared) fail('moment', declared, 2);
  const first = isFirstPart(level.id);
  // the player is slow: the finder does not ask it about a hill that is far too short or too long
  const [low, high] = ROLES[level.role].pushes;
  const far = search ? Math.max(0, low - ways.pushes, ways.pushes - high) : 0;
  const measured = far <= 1;
  const facts = {
    pushes: ways.pushes,
    wins1: measured ? wins(hill, ways.pushes, { ahead: 1, tries }) : NaN,
    wins2: measured ? wins(hill, ways.pushes, { ahead: 2, tries }) : NaN,
    firsts: ways.firsts.length,
    moment: !declared && level.moment ? level.moment : momentOf(hill, turns, plan),
    touched: touchedAt(hill, level, plan),
    ways: ways.ways.length,
  };
  result.facts = facts;
  // part 1 keeps the approved levels as they are, but what is searched for it fits its place
  if (!first || search) {
    let excused = false;
    const faults = measured ? roleFaults(level.role, facts) : [{ text: `${ways.pushes} pushes; a ${level.role} has ${low} to ${high}`, miss: far, just: false }];
    for (const fault of faults) {
      if (level.excuse && fault.just) {
        result.notes.push(`just outside, and stays: ${fault.text} (${level.excuse})`);
        excused = true;
      } else fail('role', fault.text, fault.miss);
    }
    if (level.excuse && !excused) result.notes.push('says why it is outside its range, but is not just outside: take `excuse` away');
  }
  result.seen = seenOf(level, hill, facts, plan);
  // docs/onboarding.md: the first or second push of a first level shows its idea
  if (broughtAt(level.id) && facts.touched !== null && (facts.touched === 0 || facts.touched > 2)) {
    result.notes.push(facts.touched ? `brings an idea that the plan shows only with push ${facts.touched}` : 'brings an idea that its plan never shows');
  }

  // rule 4 solves the hill again, so the finder asks it last
  if (search && result.failures.length) {
    fail('idea', 'not looked at yet', 0.5);
    return result;
  }
  for (const name of idleIdeas(level, hill, ways, turns)) fail('idea', `without ${name} it goes the same way`, 2);
  return result;
}

/** The number of the first push of the plan where one of the ideas is seen. */
function touchedAt(/** @type {any} */ hill, /** @type {Level} */ level, /** @type {any[]} */ plan) {
  const ideas = toolIdeasOf(level).filter((idea) => idea.touches);
  if (!ideas.length) return null;
  const at = plan.findIndex((turn) => ideas.some((idea) => idea.touches?.(hill, turn)));
  return at < 0 ? 0 : at + 1;
}
