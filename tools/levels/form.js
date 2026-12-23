/**
 * @file The level data itself (rule 0), who stands outside (rule 1), what fits on a screen (rule 8)
 * and which ideas go together (rule 9). Rules by their numbers in docs/level-plan.md section 5.
 */
import { BADGER, FAMILIES, FRIEND, MOUSE, PIP, lettersOf } from '../../src/shared/hill.js';
import { LEVELS_PER_PART, PARTS, partOf, placeOf } from '../../src/shared/campaign.js';
import { TOOL_IDEAS, toolIdeasOf } from './ideas/index.js';
import { TWO_SHAFTS } from './ideas/shaft.js';
import { dotsOf, isThinking, roleOf } from './roles.js';

/** @typedef {import('../../src/contracts.js').Level} Level */

/** The first level of each animal, and of the fourth and fifth tunnel. */
export const FROM = Object.freeze({ r: 1, m: 1, h: 4, t: 41, o: 86, d: 106, b: 146, [MOUSE]: 61, [BADGER]: 81, [FRIEND]: 91 });
export const TUNNELS_FROM = Object.freeze({ 3: 4, 4: 41, 5: 121 });
export const MOST_ANIMALS = 18;

const GOALS = TOOL_IDEAS.filter((idea) => idea.goal).map((idea) => idea.name);
/** Pairs that never go together (level-plan.md section 3), besides two goals. */
const NEVER = [
  'badger ends', 'two queue', 'two bed', 'uneven nests', 'uneven rooms', 'bend nests', 'bend rooms', 'bend ends', 'bend shaft',
  'shaft nests', 'shaft rooms', 'signs two', 'signs queue', 'signs mixed', 'signs photos', 'signs bed', 'signs rooms',
  'badger bed', 'badger photos', 'mouse photos',
];

const together = (/** @type {string} */ a, /** @type {string} */ b) => a !== b && !(GOALS.includes(a) && GOALS.includes(b))
  && !NEVER.includes(`${a} ${b}`) && !NEVER.includes(`${b} ${a}`);

/** Hard with a second idea, so only where a child is to think (level-plan.md section 3). */
const HARD = ['bend', 'nests', 'rooms', 'photos'];

/** Why these two ideas cannot be in a level of this number, or null. */
export function pairFault(/** @type {string} */ a, /** @type {string} */ b, /** @type {number} */ id) {
  if (!together(a, b)) return `${a} and ${b} never go together`;
  const hard = [a, b].find((name) => HARD.includes(name));
  return hard && !isThinking(roleOf(id)) ? `${a} with ${b}: ${hard} takes a second idea only in a think or peak place` : null;
}

/** The idea that a level brings, when it is the first level of one. */
export const broughtAt = (/** @type {number} */ id) => (id === TWO_SHAFTS ? 'shaft' : TOOL_IDEAS.find((idea) => idea.from === id)?.name ?? null);

const places = (/** @type {string} */ row) => row.replaceAll('.', '').length;
const isList = (/** @type {any} */ value, /** @type {number} */ length, /** @type {(one: any) => boolean} */ fits) => Array.isArray(value)
  && value.length === length && value.every(fits);

/** What is wrong with the shape of the data, so that it cannot be read at all. */
function unreadable(/** @type {any} */ level) {
  const count = PARTS.length * LEVELS_PER_PART;
  if (!Number.isInteger(level.id) || level.id < 1 || level.id > count) return [`the number is not 1 to ${count}`];
  const { rows } = level;
  if (!Array.isArray(rows) || !rows.length || rows.some((row) => typeof row !== 'string' || row.length !== rows[0].length)) {
    return ['the rows have to be texts of one length'];
  }
  const faults = [];
  const odd = [...rows.join(''), ...(level.out ?? PIP)].filter((letter) => !'rmhtodbRMHTODBps*#.'.includes(letter));
  if (odd.length) faults.push(`"${odd[0]}" stands for nobody`);
  if (rows.some((row) => !/^\.*[^.]+\.*$/.test(row))) faults.push('the places of a tunnel are beside each other, and each tunnel has some');
  const out = level.out ?? PIP;
  if (typeof out !== 'string' || out.length < 1 || out.length > 2 || out.includes('.')) faults.push('out names one or two who stand outside');
  if (!Array.isArray(level.plan)) faults.push('no plan');
  for (const flag of ['mixed', 'nests', 'rooms', 'queue']) if (level[flag] !== undefined && level[flag] !== true) faults.push(`${flag} is true or left out`);
  if (level.signs !== undefined && !(typeof level.signs === 'string' && level.signs.length === rows.length && [...level.signs].every((c) => c === '.' || 'rmhtodb'.includes(c)))) {
    faults.push('signs has a family or . for each tunnel');
  }
  if (level.ends !== undefined && !isList(level.ends, rows.length, (end) => ['', '>', '<'].includes(end))) faults.push('ends has >, < or nothing for each tunnel');
  if (level.photos !== undefined && !isList(level.photos, rows.length, (photo) => typeof photo === 'string')) faults.push('photos has a text for each tunnel');
  if (level.shafts !== undefined && !(Array.isArray(level.shafts) && level.shafts.every((x) => Number.isInteger(x) && x >= 0 && x < rows[0].length))) {
    faults.push('shafts names columns of the rows');
  }
  if (level.bends !== undefined && !(Array.isArray(level.bends) && level.bends.length <= rows.length && level.bends.every((b) => ['', 'right', 'left'].includes(b)))) {
    faults.push('bends has right, left or nothing for a tunnel');
  }
  if (level.bed !== undefined && !(Array.isArray(level.bed) && rows[level.bed[0]]?.[level.bed[1]] && rows[level.bed[0]][level.bed[1]] !== '.')) {
    faults.push('the bed is not on a place');
  }
  return faults;
}

/** Who is in the level, and whether that fits its ideas. */
function crewFaults(/** @type {Level} */ level) {
  const faults = [];
  const letters = [...lettersOf(level)];
  const out = level.out ?? PIP;
  const count = (/** @type {string} */ letter) => letters.filter((one) => one === letter).length;
  if (count(PIP) !== 1) faults.push('there is exactly one Pip');
  if (count(FRIEND) !== (out.length === 2 ? 1 : 0)) faults.push('the squirrel is there when two stand outside, and only then');
  if (level.queue && out.length !== 2) faults.push('a queue has two outside');
  if (out.includes(BADGER)) faults.push('the badger never stands outside');
  if (letters.some((letter) => letter !== letter.toLowerCase()) && !level.nests) faults.push('a little one is only there with nests');
  if (level.photos && !level.photos.some(Boolean)) faults.push('photos asks for no tunnel: leave it out');
  if (level.photos && level.photos.filter(Boolean).length > 2) faults.push('one tunnel, or two, has a photo');
  level.photos?.forEach((photo, r) => {
    if (photo && photo.length !== places(level.rows[r])) faults.push(`the photo of tunnel ${r + 1} does not have one animal for each place`);
  });
  if (level.shafts && new Set(level.shafts).size !== level.shafts.length) faults.push('two shafts are in two columns');
  if (level.shafts?.some((x) => level.rows.filter((row) => row[x] !== '.').length < 2)) faults.push('a shaft goes through two tunnels or more');
  if (level.shafts && level.shafts.length > 2) faults.push('at most two shafts');
  level.bends?.forEach((side, r) => {
    if (!side) return;
    const [a, b] = [level.rows[r], level.rows[r + 1]];
    if (b === undefined) faults.push('the last tunnel has nobody below to bend into');
    else if (level.bends[r + 1]) faults.push('a bend joins two tunnels, not three');
    else {
      const edge = (/** @type {string} */ row) => (side === 'right' ? row.replace(/\.+$/, '').length : row.search(/[^.]/));
      if (edge(a) !== edge(b)) faults.push('two tunnels that bend into each other end in one column at that side');
    }
  });
  return faults;
}

/** Whether everything in the level has come by its number, and its role and place are those of its number. */
function timeFaults(/** @type {Level} */ level) {
  const faults = [];
  const { id } = level;
  if (level.place !== placeOf(id)) faults.push(`the place of level ${id} is ${placeOf(id)}, not ${level.place}`);
  const role = roleOf(id);
  if (level.role !== role) faults.push(`level ${id} is a ${role}, not a ${level.role}`);
  else if (level.dots !== dotsOf(id)) faults.push(`a ${role} has ${dotsOf(id)} dot(s)`);
  for (const letter of new Set(lettersOf(level).toLowerCase())) {
    if (FROM[letter] > id) faults.push(`"${letter}" comes at level ${FROM[letter]}`);
  }
  const tunnels = level.rows.length;
  if (TUNNELS_FROM[tunnels] > id) faults.push(`${tunnels} tunnels come at level ${TUNNELS_FROM[tunnels]}`);
  if ((level.shafts?.length ?? 0) > 1 && id < TWO_SHAFTS) faults.push(`two shafts come at level ${TWO_SHAFTS}`);
  const ideas = toolIdeasOf(level);
  for (const idea of ideas) if (id < idea.from) faults.push(`${idea.name} comes at level ${idea.from}`);
  const brought = broughtAt(id);
  if (brought) {
    if (!ideas.some((idea) => idea.name === brought) || ideas.length > 1) faults.push(`level ${id} brings ${brought}: that idea alone`);
    if (id === TWO_SHAFTS && level.shafts?.length !== 2) faults.push(`level ${id} brings the second shaft`);
  }
  return faults;
}

/** Rule 8. */
export function fitFaults(/** @type {Level} */ level) {
  const faults = [];
  const { rows } = level;
  const long = rows.map(places);
  if (rows.length > 5 || (rows.length < 2 && level.id !== 1)) faults.push(`${rows.length} tunnels; a hill has two to five`);
  if (long.some((n) => n < 2 || n > 4)) faults.push('a tunnel has two to four places');
  if (rows[0].length > 4) faults.push('a hill has at most four columns');
  if (rows.length === 5 && long.some((n) => n > 3)) faults.push('with five tunnels each has at most three places');
  if (level.nests && long.some((n) => n % 2 === 0)) faults.push('with nests each tunnel has an uneven number of places');
  if (level.rooms && (rows.length !== 2 || long.some((n) => n !== 4))) faults.push('two rooms are two tunnels of four places');
  const animals = [...lettersOf(level)].filter((letter) => letter !== PIP);
  const families = new Set(animals.map((letter) => letter.toLowerCase()).filter((letter) => 'rmhtodb'.includes(letter)));
  if (families.size > 4) faults.push(`${families.size} families; at most ${Math.min(4, FAMILIES.length)}`);
  if (animals.length > MOST_ANIMALS) faults.push(`${animals.length} animals besides Pip; at most ${MOST_ANIMALS}`);
  return faults;
}

/** Rule 9. */
export function ideaFaults(/** @type {Level} */ level) {
  const names = toolIdeasOf(level).map((idea) => idea.name);
  const faults = [];
  if (names.length > 2) faults.push(`${names.length} ideas (${names.join(', ')}); at most two, the goal counted`);
  names.forEach((a, i) => names.slice(i + 1).forEach((b) => {
    const fault = pairFault(a, b, level.id);
    if (fault) faults.push(fault);
  }));
  return faults;
}

/**
 * `fatal`: the level cannot be read, so nothing else can be said about it.
 * @returns {{ fatal: string[], data: string[] }}
 */
export function formFaults(/** @type {Level} */ level) {
  const fatal = unreadable(level);
  if (fatal.length) return { fatal, data: [] };
  return { fatal, data: [...crewFaults(level), ...timeFaults(level)] };
}

/** The part of a level, for the messages of other rules. */
export const isFirstPart = (/** @type {number} */ id) => partOf(id) === 1;
