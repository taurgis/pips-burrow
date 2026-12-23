/**
 * Hills made by chance, with every idea and goal and every pair that goes together
 * (docs/level-plan.md section 3). A hill is filled as a solved one and then pushed away from there,
 * so that nearly all of them can be solved.
 */
import { readLevel } from '../../src/shared/hill.js';
import { codeOf, codesBefore } from '../../src/core/push.js';
import { start } from '../../src/core/rules.js';

/** The same chance for the same seed. */
export function random(seed) {
  let s = (seed % 2147483646) + 1;
  const next = () => (s = (s * 48271) % 2147483647) / 2147483647;
  const below = (n) => Math.floor(next() * n);
  return Object.assign(next, { below, pick: (list) => list[below(list.length)] });
}

export const IDEAS = ['signs', 'uneven', 'shaft', 'mixed', 'ends', 'mouse', 'photos', 'badger', 'two', 'nests', 'bend', 'bed', 'rooms', 'queue'];
const GOALS = ['mixed', 'photos', 'bed', 'queue'];
const HOMES = ['nests', 'rooms'];
/** docs/level-plan.md section 3, "Never". */
const NEVER = [
  ['badger', 'ends'], ['two', 'queue'], ['two', 'bed'], ['uneven', 'nests'], ['uneven', 'rooms'], ['nests', 'rooms'],
  ['bend', 'nests'], ['bend', 'rooms'], ['bend', 'ends'], ['bend', 'shaft'], ['shaft', 'nests'], ['shaft', 'rooms'],
  ['signs', 'two'], ['signs', 'queue'], ['signs', 'mixed'], ['signs', 'photos'], ['signs', 'bed'], ['signs', 'rooms'],
  ['badger', 'bed'], ['badger', 'photos'], ['mouse', 'photos'],
  ...GOALS.flatMap((goal, i) => [...GOALS.slice(i + 1), ...HOMES].map((other) => [goal, other])),
];
export const goTogether = (a, b) => !NEVER.some(([x, y]) => (x === a && y === b) || (x === b && y === a));

/** No idea, every idea alone, and every pair that goes together. */
export const MIXES = [[], ...IDEAS.map((idea) => [idea]), ...IDEAS.flatMap((a, i) => IDEAS.slice(i + 1).filter((b) => goTogether(a, b)).map((b) => [a, b]))];

/** The widths of the tunnels, as texts of letters to be filled and earth. */
function shape(r, has, large) {
  if (has('rooms')) return ['....', '....'];
  if (large && !has('nests') && !has('uneven')) {
    const rows = 2 + r.below(4);
    return Array(rows).fill('.'.repeat(rows > 3 ? 3 : 2 + r.below(3)));
  }
  if (has('nests')) return ['...', '...'];
  const rows = r() < 0.7 ? 2 : 3;
  if (has('uneven')) {
    const all = ['xx..', '.xx.', '..xx', 'xxx.', '.xxx', 'xx.', '.xx', 'xxx'];
    const list = Array.from({ length: rows }, () => r.pick(all).slice(0, 4).padEnd(4, '.').replaceAll('x', '?'));
    if (new Set(list.map((row) => row.split('?').length)).size === 1) list[0] = '????';
    return list;
  }
  return Array(rows).fill('.'.repeat(rows === 3 || r() < 0.5 ? 2 : 3));
}

/** A level with these ideas; `large`: up to five tunnels. */
export function randomLevel(seed, mix = MIXES[seed % MIXES.length], large = false) {
  const r = random(seed * 7 + 13);
  const has = (idea) => mix.includes(idea);
  const widths = shape(r, has, large).map((row) => row.replaceAll('.', has('uneven') ? '.' : '?'));
  const families = ['r', 'm', 'h', 't'];
  const extra = has('bed') ? [] : has('two') || has('queue') ? ['p', 's'] : ['p'];
  // the homes, as lists of places [row, column]
  const rowsOfPlaces = widths.map((row, y) => [...row].flatMap((c, x) => (c === '?' ? [[y, x]] : [])));
  const homes = has('rooms') ? [0, 1].map((side) => rowsOfPlaces.flatMap((row) => row.slice(side * 2, side * 2 + 2))) : rowsOfPlaces;
  const grid = widths.map((row) => [...row]);
  const owner = homes.map((_, h) => (r() < 0.25 ? families[r.below(3)] : families[h % 4]));
  if (has('rooms')) owner[1] = owner[0] === 'r' ? 'm' : 'r';
  homes.forEach((places, h) => {
    const shuffled = ['r', 'm', 'h', 't'].sort(() => r() - 0.5);
    places.forEach(([y, x], i) => { grid[y][x] = has('mixed') ? shuffled[i % 4] : owner[h]; });
    if (has('nests')) grid[places[1][0]][places[1][1]] = owner[h].toUpperCase();
  });
  const level = { id: 1000 + seed, place: 'meadow', rows: [], plan: [], role: 'easy', dots: 1 };
  const spare = () => r.pick(homes.flat().filter(([y, x]) => !'ps*#'.includes(grid[y][x]) && !(has('nests') && grid[y][x] === grid[y][x].toUpperCase())));
  if (has('mouse')) { const [y, x] = spare(); grid[y][x] = '*'; }
  if (has('badger')) { const [y, x] = spare(); grid[y][x] = '#'; }
  if (has('bed')) { const [y, x] = spare(); grid[y][x] = 'p'; level.bed = [y, x]; level.out = families[r.below(3)]; }
  else if (extra.length > 1) level.out = 'ps';
  level.rows = grid.map((row) => row.join(''));
  if (has('signs')) level.signs = owner.map((family) => (r() < 0.6 ? family : '.')).join('');
  if (has('shaft')) level.shafts = r() < 0.4 ? [0, (level.rows[0].length - 1)] : [r.below(level.rows[0].length)];
  if (level.shafts) level.shafts = level.shafts.filter((x) => level.rows.some((row) => row[x] !== '.'));
  if (has('mixed')) level.mixed = true;
  if (has('ends')) level.ends = level.rows.map(() => r.pick(['>', '<', '']));
  if (has('ends') && level.ends.every((e) => !e)) level.ends[0] = '>';
  if (has('photos')) {
    const taken = r.below(level.rows.length);
    level.photos = level.rows.map((row, y) => (y === taken || r() < 0.2 ? row.replaceAll('.', '') : ''));
  }
  if (has('nests')) level.nests = true;
  if (has('bend')) level.bends = level.rows.map((_, y) => (y === 0 ? r.pick(['right', 'left']) : ''));
  if (has('rooms')) level.rooms = true;
  if (has('queue')) level.queue = true;
  return scramble(level, r);
}

/** Walks back from the solved hill, so that the start can be solved. */
function scramble(level, r) {
  const hill = readLevel(level);
  let code = codeOf(hill, start(hill));
  for (let i = 0, n = 3 + r.below(14); i < n; i += 1) {
    const list = codesBefore(hill, code);
    if (list.length) code = r.pick(list);
  }
  let next = 0;
  level.rows = level.rows.map((row) => [...row].map((c) => (c === '.' ? '.' : code[next++])).join(''));
  level.out = code.slice(next);
  return level;
}
