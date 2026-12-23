/**
 * @file Pictures of levels as SVG: the hill seen from the front, the top tunnel on top, who stands
 * outside above it. A push of the plan is an arrow into one mouth and one out of the other. What an
 * idea adds is drawn by its own file (`draw`).
 */
import { codeOf, pushed } from '../../src/core/push.js';
import { start } from '../../src/core/rules.js';
import { readLevel } from '../../src/shared/hill.js';
import { partOf } from '../../src/shared/campaign.js';
import { toolIdeasOf } from './ideas/index.js';
import { animal } from './icons.js';
import { circle, INK, line, RED, rect, shape, text } from './svg.js';

/** @typedef {import('../../src/contracts.js').Level} Level */
/** @typedef {import('../../src/contracts.js').Hill} Hill */
/** @typedef {import('../../src/contracts.js').State} State */
/** @typedef {import('../../src/contracts.js').Way} Way */
/** @typedef {import('../../src/contracts.js').Push} Push */
/**
 * Where things are, for the drawing of an idea.
 * @typedef {{ sign(h: number, letter: string): string, shaft(way: Way): string, closed(way: Way, side: number): string,
 *   photo(h: number, photo: string): string, nest(spot: number): string, bend(way: Way): string,
 *   bed(spot: number): string, post(): string }} Geo
 */

/** One hill in a frame, in places of a tunnel. */
const ROW = 1.3;
const TOP = 1.5;
const SIDE = 1.4;
const EARTH = '#d9b98c';
const DARK = '#7a5636';

/** @param {Hill} hill */
function layout(hill) {
  const columns = hill.level.rows[0].length;
  const photos = hill.level.photos ? 0.5 : 0;
  const step = ROW + photos;
  const w = columns + 2 * SIDE;
  const h = TOP + hill.level.rows.length * step + 0.2;
  const x = (/** @type {number} */ column) => SIDE + column + 0.5;
  const y = (/** @type {number} */ row) => TOP + row * step + 0.6;
  const at = (/** @type {number} */ spot) => /** @type {[number, number]} */ ([x(hill.at[spot][1]), y(hill.at[spot][0])]);
  return { columns, w, h, x, y, at };
}

/** The mouth that `side` of a way is at, and which way somebody walks in there. */
function mouth(/** @type {Hill} */ hill, /** @type {Way} */ way, /** @type {number} */ side) {
  const { at } = layout(hill);
  const [x, y] = at(way.spots[side ? way.spots.length - 1 : 0]);
  if (way.kind === 'shaft') return { x, y: y + (side ? 0.62 : -0.62), dx: 0, dy: side ? -1 : 1 };
  // a bend has both mouths on the side that is not bent
  const left = way.kind === 'bend' ? hill.level.bends?.[way.rows[0]] === 'right' : !side;
  return { x: x + (left ? -0.72 : 0.72), y, dx: left ? 1 : -1, dy: 0 };
}

/** @param {Hill} hill @returns {Geo} */
function geoOf(hill) {
  const { at, x, y, columns } = layout(hill);
  const ends = (/** @type {number[]} */ spots) => [Math.min(...spots.map((s) => at(s)[0])), Math.max(...spots.map((s) => at(s)[0]))];
  return {
    sign: (h, letter) => {
      const [left] = ends(hill.homes[h].spots);
      const top = at(hill.homes[h].spots[0])[1];
      return rect(left - 1.3, top - 0.62, 0.62, 0.46, `rx="0.08" fill="#fff" stroke="${DARK}" stroke-width="0.04"`)
        + `<g transform="translate(${left - 0.99} ${top - 0.38}) scale(0.5)">${animal(0, 0, letter)}</g>`;
    },
    shaft: (way) => {
      const [top, bottom] = [mouth(hill, way, 0), mouth(hill, way, 1)];
      return line([[top.x, top.y], [bottom.x, bottom.y]], `stroke="${DARK}" stroke-width="0.34" stroke-dasharray="0.12 0.12" opacity="0.55"`);
    },
    closed: (way, side) => {
      const gate = mouth(hill, way, side);
      return rect(gate.x + gate.dx * 0.12 - 0.07, gate.y - 0.45, 0.14, 0.9, `fill="${INK}"`);
    },
    photo: (h, photo) => {
      const spots = hill.homes[h].spots;
      const [left] = ends(spots);
      const top = at(spots[0])[1] + 0.5;
      return rect(left - 0.45, top, photo.length, 0.52, 'rx="0.06" fill="#fff" stroke="#888" stroke-width="0.03"')
        + [...photo].map((letter, i) => `<g transform="translate(${left + i} ${top + 0.29}) scale(0.55)">${animal(0, 0, letter)}</g>`).join('');
    },
    nest: (spot) => {
      const [cx, cy] = at(spot);
      return circle(cx, cy, 0.47, 'fill="none" stroke="#e8a020" stroke-width="0.08" stroke-dasharray="0.1 0.08"');
    },
    bend: (way) => {
      const right = hill.level.bends?.[way.rows[0]] === 'right';
      const edge = (/** @type {number} */ row) => {
        const [left, far] = ends(hill.rows[row]);
        return right ? far + 0.45 : left - 0.45;
      };
      const [a, b] = way.rows;
      const out = right ? 0.55 : -0.55;
      return `<path d="M ${edge(a)} ${y(a)} C ${edge(a) + out} ${y(a)}, ${edge(b) + out} ${y(b)}, ${edge(b)} ${y(b)}" fill="none" stroke="${DARK}" stroke-width="0.6" opacity="0.8"/>`;
    },
    bed: (spot) => {
      const [cx, cy] = at(spot);
      return rect(cx - 0.48, cy + 0.22, 0.96, 0.24, 'rx="0.08" fill="#5b7bd5"') + rect(cx - 0.48, cy + 0.08, 0.26, 0.2, 'rx="0.08" fill="#fff" stroke="#5b7bd5" stroke-width="0.03"');
    },
    post: () => {
      const middle = x((columns - 1) / 2);
      return rect(middle - 0.06, y(0) - 0.65, 0.12, y(hill.level.rows.length - 1) - y(0) + 1.3, `fill="${INK}"`);
    },
  };
}

/** An arrow at a mouth, pointing in (`into`) or out. */
function arrow(/** @type {ReturnType<typeof mouth>} */ at, /** @type {boolean} */ into, label = '') {
  const [dx, dy] = into ? [at.dx, at.dy] : [-at.dx, -at.dy];
  const tip = /** @type {[number, number]} */ ([at.x + dx * 0.22, at.y + dy * 0.22]);
  const back = (/** @type {number} */ to) => /** @type {[number, number]} */ ([at.x - dx * 0.2 + dy * to, at.y - dy * 0.2 + dx * to]);
  return shape([tip, back(0.24), back(-0.24)], into ? `fill="${RED}"` : `fill="#fff" stroke="${RED}" stroke-width="0.06"`)
    + (label ? text(at.x - dx * 0.34, at.y - dy * 0.34 + 0.1, 0.3, label, `fill="${RED}" font-weight="bold"`) : '');
}

/** One hill in one position. `over`: what is drawn on top of it. */
function board(/** @type {Hill} */ hill, /** @type {State} */ state, over = '') {
  const { w, h, at } = layout(hill);
  const code = codeOf(hill, state);
  const geo = geoOf(hill);
  const tunnels = hill.rows.map((spots) => {
    const [left, y] = at(spots[0]);
    return rect(left - 0.55, y - 0.52, spots.length + 0.1, 1.04, `rx="0.45" fill="#f6e7cd" stroke="${DARK}" stroke-width="0.07"`);
  }).join('');
  const who = hill.at.map((_, spot) => animal(...at(spot), code[spot])).join('');
  const outside = [...code.slice(hill.at.length)].map((letter, i) => animal(w / 2 - 0.5 + i * 0.9 - (code.length - hill.at.length - 1) * 0.2, 0.75, letter)).join('');
  return [
    `<path d="M 0 ${h} L 0 ${TOP + 0.4} Q ${w / 2} ${TOP - 1.1} ${w} ${TOP + 0.4} L ${w} ${h} Z" fill="${EARTH}"/>`,
    tunnels,
    ...toolIdeasOf(hill.level).map((idea) => idea.draw?.(hill, geo) ?? ''),
    who,
    outside,
    over,
  ].join('');
}

/** @typedef {{ body: string, w: number, h: number, head: string, foot: string[] }} Frame */

const HEAD = 0.75;
const LINE = 0.46;

/** Hills side by side, each with a line above and some below. */
function sheet(/** @type {Frame[]} */ frames, columns = Math.min(5, frames.length)) {
  const lines = Math.max(0, ...frames.map((frame) => frame.foot.length));
  const head = frames.some((frame) => frame.head) ? HEAD : 0;
  const w = Math.max(...frames.map((frame) => frame.w), lines ? 6.4 : 0) + 0.3;
  const h = Math.max(...frames.map((frame) => frame.h)) + head + lines * LINE + 0.3;
  const rows = Math.ceil(frames.length / columns);
  const size = frames.length > 1 ? 40 : 64;
  const inner = frames.map((frame, i) => {
    const middle = (w - 0.3) / 2;
    return `<g transform="translate(${(i % columns) * w + 0.15} ${Math.floor(i / columns) * h + 0.15})">`
      + text(middle, head - 0.2, 0.42, frame.head, `fill="${INK}" font-weight="bold"`)
      + `<g transform="translate(${middle - frame.w / 2} ${head})">${frame.body}</g>`
      + frame.foot.map((words, k) => text(middle, head + frame.h + (k + 0.8) * LINE, 0.32, words)).join('')
      + '</g>';
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(columns * w * size)}" height="${Math.round(rows * h * size)}" viewBox="0 0 ${columns * w} ${rows * h}"><rect width="100%" height="100%" fill="#fff"/>${inner.join('')}</svg>\n`;
}

const title = (/** @type {Level} */ level) => `${level.id} · part ${partOf(level.id)} · ${level.role} ${'●'.repeat(level.dots ?? 0)}`;

function framed(/** @type {Hill} */ hill, /** @type {State} */ state, head = '', /** @type {string[]} */ foot = [], over = '') {
  const { w, h } = layout(hill);
  return { body: board(hill, state, over), w, h, head, foot };
}

/** The two arrows of a push, on the position before it. */
function arrows(/** @type {Hill} */ hill, /** @type {State} */ state, /** @type {Push} */ push) {
  const way = hill.ways[push.way];
  const who = push.who ?? 0;
  const goes = state.out.length > 1 ? codeOf(hill, state)[hill.at.length + who] : '';
  return arrow(mouth(hill, way, push.side), true, goes) + arrow(mouth(hill, way, 1 - push.side), false);
}

/**
 * One level: a picture for every push of its plan, the arrows on the hill as it is before the push,
 * and the hill at the end.
 * @param {Level} level @param {{ bare?: boolean, captions?: string[] }} [options] `bare`: the start alone
 */
export function stepsOf(level, { bare = false, captions = [] } = {}) {
  const hill = readLevel(level);
  let state = start(hill);
  if (bare) return sheet([framed(hill, state)]);
  const frames = level.plan.map((push, i) => {
    const one = framed(hill, state, i ? `push ${i + 1}` : title(level), i ? [] : captions, arrows(hill, state, push));
    state = pushed(hill, state, push) ?? state;
    return one;
  });
  frames.push(framed(hill, state, level.plan.length ? 'after the plan' : title(level), level.plan.length ? [] : captions));
  return sheet(frames);
}

/**
 * Several levels side by side.
 * @param {Level[]} levels @param {{ bare?: boolean, captions?: string[][] }} [options] `bare`: no
 *   numbers and no words, to see whether a child would see ten different starts
 */
export function sheetOf(levels, { bare = false, captions = [] } = {}) {
  return sheet(levels.map((level, i) => {
    const hill = readLevel(level);
    return framed(hill, start(hill), bare ? '' : title(level), bare ? [] : captions[i] ?? []);
  }));
}
