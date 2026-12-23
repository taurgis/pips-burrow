/**
 * @file A hill for the finder. First a solved one is made up (who lives where, with the ideas put
 * on), then everybody is dealt out over the free places. What a drawing fixes stays where it is.
 */
import { codesBefore } from '../../src/core/push.js';
import { PIP, readLevel } from '../../src/shared/hill.js';
import { placeOf } from '../../src/shared/campaign.js';
import { FROM, TUNNELS_FROM, broughtAt, pairFault } from './form.js';
import { TOOL_IDEAS, ideaNamed, toolIdeasOf } from './ideas/index.js';
import { pick, shuffled, int } from './rng.js';
import { JUST, ROLES, dotsOf, isEasy, isThinking, roleOf } from './roles.js';

/** @typedef {import('../../src/contracts.js').Level} Level */
/** @typedef {import('./ideas/kit.js').Bench} Bench */
/**
 * What is asked for. `drawing`: rows with letters for who is decided and `?` where anybody may come;
 * it may give `out`, the data of an idea (`shafts`, `ends`, `signs`, ...) and `families`.
 * @typedef {{ id: number, ideas?: string[], moment?: string, drawing?: any, just?: boolean }} Ask
 */

/** The data of the ideas that a drawing may give itself, by idea. */
const DATA = { signs: 'signs', shaft: 'shafts', mixed: 'mixed', ends: 'ends', photos: 'photos', nests: 'nests', bend: 'bends', bed: 'bed', rooms: 'rooms', queue: 'queue' };
/** Ideas in the order in which they are put on: the later ones need what the earlier ones made. */
const BEFORE_FILL = ['shape', 'way', 'home'];
const AFTER_FILL = ['crew', 'sign'];

/**
 * Three ideas change what has to come true so much that a hill with Pip outside at the start is too
 * hard for a first level, and with two rooms for any easy one. There Pip may start inside, as in
 * level 1 (level-plan.md section 4).
 */
const PIP_INSIDE = ['nests', 'rooms', 'queue'];

/** The ideas for a number, when nobody names them: the new one alone, else up to two that go together. */
function someIdeas(/** @type {number} */ id, /** @type {() => number} */ R) {
  const brought = broughtAt(id);
  if (brought) return [brought];
  const known = TOOL_IDEAS.filter((idea) => idea.from < id).map((idea) => idea.name);
  /** @type {string[]} */
  const ideas = [];
  const count = known.length ? pick([0, 1, 1, 2, 2], R) : 0;
  while (ideas.length < count) {
    const fit = known.filter((name) => ideas.every((other) => !pairFault(name, other, id)));
    if (!fit.length) break;
    ideas.push(pick(fit, R));
  }
  return ideas;
}

/** Tunnels of one length, sometimes set half a step apart. Level 1 has one tunnel. */
function someShape(/** @type {number} */ id, /** @type {string[]} */ ideas, /** @type {() => number} */ R) {
  const role = roleOf(id);
  const top = id === 1 ? 1 : Math.max(2, ...Object.entries(TUNNELS_FROM).filter(([, from]) => from <= id).map(([n]) => Number(n)));
  const all = Array.from({ length: top }, (_, i) => i + 1).filter((n) => n >= Math.min(2, top));
  let tunnels = role === 'feast' ? top : pick(role === 'small' || role === 'show' ? all.slice(0, 2) : all, R);
  // a shaft and a bend show best from three tunnels on
  if ((ideas.includes('shaft') || ideas.includes('bend')) && tunnels < 3 && top >= 3) tunnels = 3;
  let length = tunnels > 4 ? 3 : pick(role === 'small' || role === 'show' ? [2, 3, 3] : [3, 3, 4], R);
  if (ideas.includes('nests')) length = 3;
  const offsets = length < 4 && R() < 0.5;
  return Array.from({ length: tunnels }, () => (offsets && R() < 0.5 ? `.${'x'.repeat(length)}`.slice(0, 4) : `${'x'.repeat(length)}${offsets ? '.' : ''}`));
}

/** Who may live here, and how many of them: two to four families, each at least once. In the first
 *  level of the little ones also one, so that nothing but the little one is out of place. */
function families(/** @type {Bench} */ bench, /** @type {import('../../src/contracts.js').Home[]} */ homes, /** @type {string | undefined} */ only, /** @type {() => number} */ R) {
  const known = [...(only ?? Object.keys(FROM).filter((letter) => 'rmhtodb'.includes(letter) && FROM[/** @type {'r'} */ (letter)] <= bench.id))];
  const longest = Math.max(...homes.map((home) => home.spots.length));
  if (bench.mixed) {
    const cast = shuffled(known, R).slice(0, Math.max(longest, pick([3, 4], R)));
    return cast.length >= longest ? homes.map((home) => shuffled(cast, R).slice(0, home.spots.length)) : null;
  }
  const count = Math.min(known.length, homes.length, only ? known.length : pick(bench.nests && roleOf(bench.id) === 'show' ? [1, 2] : [2, 3, 3, 4], R));
  const cast = shuffled(known, R).slice(0, count);
  const given = shuffled([...cast, ...Array.from({ length: homes.length - cast.length }, () => pick(cast, R))], R);
  return homes.map((home, h) => home.spots.map(() => given[h]));
}

/** Fills the homes of the bench with their families. */
function fill(/** @type {Bench} */ bench, /** @type {string | undefined} */ only, /** @type {() => number} */ R) {
  const rows = bench.shape.map((row) => row.replace(/x/g, 'r'));
  const hill = readLevel(/** @type {any} */ ({ rows, rooms: bench.rooms }));
  const given = families(bench, hill.homes, only, R);
  if (!given) return false;
  bench.spots = hill.at.map(() => 'r');
  hill.homes.forEach((home, h) => {
    home.spots.forEach((spot, i) => {
      // the one in the middle of a nest is the little one
      bench.spots[spot] = bench.nests && i === home.spots.length >> 1 ? given[h][i].toUpperCase() : given[h][i];
    });
  });
  bench.homes = hill.homes.map((home) => home.spots.map((spot) => bench.spots[spot]));
  return true;
}

/** Takes `letters` out of the crew; null when they are not all there. */
function without(/** @type {string[]} */ crew, /** @type {string[]} */ letters) {
  const rest = crew.slice();
  for (const letter of letters) {
    const at = rest.indexOf(letter);
    if (at < 0) return null;
    rest.splice(at, 1);
  }
  return rest;
}

/**
 * The free places as they are a few pushes before the solved hill, with who has to stand outside:
 * a hill that needs two or three pushes is hardly ever dealt by chance. Null when none is found.
 */
function walkedBack(/** @type {Level} */ solved, /** @type {string} */ startOut, /** @type {() => number} */ R, more = 0) {
  const hill = readLevel(solved);
  const [low, top] = ROLES[solved.role].pushes;
  const high = top + more;
  const open = startOut.includes('?');
  const wanted = [...startOut].sort().join();
  for (let tries = 0; tries < 40; tries += 1) {
    let code = hill.at.map((_, i) => solved.rows.join('').replaceAll('.', '')[i]).join('') + (solved.out ?? PIP);
    const been = new Set([code]);
    for (let n = low + int(high - low + 1, R); n > 0; n -= 1) {
      const options = codesBefore(hill, code).filter((other) => !been.has(other));
      if (!options.length) break;
      code = pick(options, R);
      been.add(code);
    }
    const out = code.slice(hill.at.length);
    if (open && !out.includes('#')) return [...code];
    if (solved.queue ? out === startOut : [...out].sort().join() === wanted) return [...code.slice(0, hill.at.length)];
  }
  return null;
}

/**
 * A dealt hill. `level(free)` writes the level with `free` on the free places in their order.
 * @typedef {{ free: string[], level: (free: string[]) => Level }} Deal
 */

/** @returns {Deal | null} null when these dice give no hill that fits what is asked */
export function deal(/** @type {Ask} */ ask, /** @type {() => number} */ R) {
  const { id, drawing } = ask;
  const named = drawing ? drawing.ideas ?? ask.ideas ?? [] : ask.ideas ?? someIdeas(id, R);
  const shape = drawing ? drawing.rows.map((/** @type {string} */ row) => row.replace(/[^.]/g, 'x')) : someShape(id, named, R);
  // tunnels drawn with different lengths are short and long, whether or not the drawing says so
  const uneven = drawing && new Set(shape.map((/** @type {string} */ row) => row.replaceAll('.', '').length)).size > 1;
  const ideas = uneven && !named.includes('uneven') ? [...named, 'uneven'] : named;
  const bench = /** @type {Bench} */ ({ id, shape, out: PIP, homes: [], spots: [] });
  const given = drawing ? Object.values(DATA).filter((field) => drawing[field] !== undefined) : [];
  for (const field of given) bench[field] = drawing[field];
  const wanted = ideas.map(ideaNamed).filter((idea) => !given.includes(DATA[/** @type {'bed'} */ (idea.name)]) && !(drawing && idea.name === 'uneven'));
  const put = (/** @type {string[]} */ phases) => phases.every((phase) => wanted.every((idea) => idea.phase !== phase || !idea.put || idea.put(bench, R)));
  if (!put(BEFORE_FILL) || !fill(bench, drawing?.families, R) || !put(AFTER_FILL)) return null;

  // the start: what the drawing fixes, and Pip outside unless it says otherwise
  const solvedOut = [...bench.out];
  // Pip outside, with the squirrel where two stand there; where a child is to think, the second one
  // only matters when anybody may stand outside
  const open = ideas.includes('two') && isThinking(roleOf(id)) && R() < 0.8;
  const usual = open ? '??' : [...PIP, ...solvedOut.slice(1).map(() => 's')].join('');
  const inside = isEasy(roleOf(id)) && ideas.some((name) => PIP_INSIDE.includes(name)) && (roleOf(id) === 'show' || R() < 0.5);
  const startOut = drawing?.out ?? (inside ? bench.out.replace(/./g, '?') : bench.queue ? bench.out : usual);
  const template = drawing ? drawing.rows : bench.shape.map((row) => row.replace(/x/g, '?'));
  const flat = [...template.join(''), ...startOut].filter((c) => c !== '.');
  if (flat.length !== bench.spots.length + solvedOut.length) return null;
  const crew = without([...bench.spots, ...solvedOut], flat.filter((c) => c !== '?'));
  if (!crew) return null;

  const fields = Object.fromEntries(Object.values(DATA).filter((field) => bench[field] !== undefined).map((field) => [field, bench[field]]));
  const level = (/** @type {string[]} */ free, /** @type {string | undefined} */ outside = undefined) => {
    let next = 0;
    let at = 0;
    const who = flat.map((c) => (c === '?' ? free[next++] : c));
    const rows = template.map((/** @type {string} */ row) => [...row].map((c) => (c === '.' ? '.' : who[at++])).join(''));
    const out = outside ?? who.slice(at).join('');
    return /** @type {Level} */ ({
      id, place: placeOf(id), rows, ...(out === PIP ? {} : { out }), ...fields,
      ...(ask.moment === 'fits' || ask.moment === 'carrier' ? { moment: ask.moment } : {}),
      plan: [], role: roleOf(id), dots: dotsOf(id),
    });
  };
  // half of the hills without a drawing are walked back from the solved one
  const walked = !drawing && R() < 0.5 ? walkedBack(level([...bench.spots], solvedOut.join('')), startOut, R, ask.just ? JUST.pushes : 0) : null;
  const free = walked ?? shuffled(crew, R);
  const names = toolIdeasOf(level(free)).map((idea) => idea.name);
  return ideas.every((name) => names.includes(name)) && names.length === ideas.length ? { free, level } : null;
}

const TESTS = 200;

/**
 * A drawing whose count cannot work is repaired rather than refused: one by one a decided animal of
 * the family that there is most of is left open, until a hill can be dealt.
 * @returns {{ ask: Ask, opened: string[] } | null} `opened`: the letters that were left open
 */
export function repaired(/** @type {Ask} */ ask, /** @type {() => number} */ R) {
  let { drawing } = ask;
  /** @type {string[]} */
  const opened = [];
  for (;;) {
    for (let i = 0; i < TESTS; i += 1) if (deal({ ...ask, drawing }, R)) return { ask: { ...ask, drawing }, opened };
    const fixed = [...drawing.rows.join('')].filter((letter) => 'rmhtodbRMHTODB'.includes(letter));
    if (!fixed.length) return null;
    const often = (/** @type {string} */ letter) => fixed.filter((other) => other === letter).length;
    const most = fixed.reduce((a, b) => (often(b) > often(a) ? b : a));
    const r = drawing.rows.findLastIndex((/** @type {string} */ row) => row.includes(most));
    const x = drawing.rows[r].lastIndexOf(most);
    drawing = { ...drawing, rows: drawing.rows.map((/** @type {string} */ row, /** @type {number} */ i) => (i === r ? `${row.slice(0, x)}?${row.slice(x + 1)}` : row)) };
    opened.push(most);
  }
}

/** Another dealing of the same hill: two who are not the same change places. */
export function swapped(/** @type {string[]} */ free, /** @type {() => number} */ R) {
  const next = free.slice();
  const a = int(next.length, R);
  const others = next.map((letter, i) => (letter === next[a] ? -1 : i)).filter((i) => i >= 0);
  if (!others.length) return null;
  const b = pick(others, R);
  [next[a], next[b]] = [next[b], next[a]];
  return next;
}
