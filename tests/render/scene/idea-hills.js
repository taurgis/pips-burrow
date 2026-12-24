/**
 * Hills for the tests of an idea: the reference, the drafts of
 * docs/reference/level-variety/ that the level check allows, and a hill from
 * `npm run levels find` for every other idea that may go with it.
 */
import { readFileSync } from 'node:fs';
import { act, start } from '../../../src/core/rules.js';
import { createStudy } from '../../../src/core/solver.js';
import { readLevel } from '../../../src/shared/hill.js';
import { EXAMPLES } from '../../../docs/reference/rules/levels.mjs';

const DRAFTS = JSON.parse(readFileSync(new URL('../../../docs/reference/level-variety/data/levels200.json', import.meta.url), 'utf8'));

/** @param {number[][]} pushes as [way, side] or [way, side, who] */
const plan = (...pushes) => pushes.map(([way, side, who]) => (who === undefined ? { way, side } : { way, side, who }));

/** Found by the level tools, one for each idea beside the bend. */
const WITH_BEND = [
  { id: 133, place: 'autumn', rows: ['rrd.', '*od.', 'dro.'], bends: ['left', '', ''], plan: plan([0, 0], [1, 0], [0, 1], [0, 1], [1, 0], [0, 0]) },
  { id: 135, place: 'autumn', rows: ['.mhh', 'pmm.', 'sdd.'], out: 'dh', bends: ['', 'right', ''], plan: plan([1, 1, 0], [0, 1, 1], [1, 0, 1], [1, 0, 0], [1, 1, 1]) },
  { id: 137, place: 'autumn', rows: ['ddr', 'rrm', 'mdm', 'rdm'], bends: ['', '', 'left', ''], mixed: true, plan: plan([0, 1], [1, 1], [2, 0], [0, 0]) },
  { id: 139, place: 'autumn', rows: ['hhh', 'hmh', 'mm#', 'mhm', 'hhh'], bends: ['left', '', '', '', ''], plan: plan([0, 0], [0, 0], [2, 0], [2, 0], [0, 1], [0, 1]) },
  { id: 163, place: 'evening', rows: ['mtt', 'mdm', 'hhh', 'ddt'], out: 'sp', bends: ['left', '', '', ''], queue: true, plan: plan([0, 0, 0], [0, 0, 0], [0, 1, 0], [2, 0, 0], [0, 1, 0], [0, 0, 0]) },
];

/** And beside two rooms, with a few of rooms alone. */
const WITH_ROOMS = [
  { id: 151, place: 'evening', rows: ['bbpt', 'ttbb'], out: 't', rooms: true, plan: plan([0, 0], [0, 0]) },
  { id: 152, place: 'evening', rows: ['opbo', 'bbob'], out: 'o', rooms: true, plan: plan([0, 1], [0, 1], [1, 0], [0, 0], [1, 1]) },
  { id: 153, place: 'evening', rows: ['o#ob', 'bbbo'], rooms: true, plan: plan([0, 0], [0, 0], [1, 0], [1, 0], [0, 1], [0, 1]) },
  { id: 155, place: 'evening', rows: ['oohh', 'hsph'], out: 'oo', rooms: true, plan: plan([1, 0, 0], [1, 0, 1], [1, 0, 1], [1, 1, 0]) },
  { id: 156, place: 'evening', rows: ['hhoo', 'oohh'], rooms: true, plan: plan([0, 0], [1, 1], [1, 1], [0, 1]) },
  { id: 157, place: 'evening', rows: ['oooo', 'tttt'], ends: ['', '>'], rooms: true, plan: plan([0, 0], [0, 0], [1, 0], [0, 1], [1, 0], [0, 1]) },
  { id: 159, place: 'evening', rows: ['bbbr', '*rrb'], rooms: true, plan: plan([0, 0], [0, 0], [1, 0], [1, 0], [0, 1], [0, 1]) },
];

/** A draft carries no plan: the search finds one, or null when the hill cannot be. */
function planned({ ideas: _ideas, moment: _moment, pushes: _pushes, sees1: _one, sees2: _two, ...level }) {
  const hill = readLevel(level);
  const study = createStudy(hill);
  study.from(start(hill));
  while (!study.run(50));
  return { ...level, plan: study.plan() };
}

/** @param {'bend'|'rooms'} idea @returns {import('../../../src/contracts.js').Level[]} */
export function hillsWith(idea) {
  const has = (level) => (idea === 'bend' ? level.bends?.some(Boolean) : level.rooms);
  // Drafts with a shaft beside two rooms are from before that pair was ruled out.
  const drafts = DRAFTS.filter((level) => has(level) && !(level.rooms && level.shafts)).map(planned);
  return [...EXAMPLES.filter(has), ...drafts, ...(idea === 'bend' ? WITH_BEND : WITH_ROOMS)];
}

/** The position before each push of the plan, and the push. @param {import('../../../src/contracts.js').Level} level */
export function turnsOf(level) {
  const hill = readLevel(level);
  let state = start(hill);
  return level.plan.map((push) => {
    const turn = act(hill, state, push);
    state = turn.state;
    return turn;
  });
}
