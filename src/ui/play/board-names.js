/**
 * @file Every place on the hill that can be tapped now, with its name, for the
 * buttons over the board (switches, screen readers, Tab). A name says where the
 * place is, then what is there, then what it can do, and only what a child who
 * sees the hill can see: never what would solve it.
 */

import { registerMessages, t } from '../../i18n/index.js';
import { crewOf } from '../../shared/hill.js';
import messages from './board-messages.js';

registerMessages('board', messages);

/** @typedef {import('../../contracts.js').Hill} Hill */
/** @typedef {import('../../contracts.js').State} State */
/** @typedef {{ way: number, side: 0|1 } | { who: 0|1 }} Place */
/** @typedef {{ id: string, x: number, y: number, name: string, what: Place }} BoardStop */

/** The side of a way, in words: a tunnel has a left and a right, a bend and a ladder a top and a bottom. */
const sideOf = (/** @type {Hill['ways'][number]} */ way, /** @type {number} */ side) => (
  t(`board.${(way.kind === 'tunnel' ? ['left', 'right'] : ['top', 'bottom'])[side]}`));

/** An animal in words, a little one as such. */
export function animalName(/** @type {{ animal: string, little?: boolean }} */ figure) {
  const animal = t(`board.animal.${figure.animal}`);
  return figure.little ? t('board.little', { animal }) : animal;
}

/** Tunnels and bends are numbered from the top down, ladders from the left. */
function wayTitle(/** @type {Hill} */ hill, /** @type {number} */ index) {
  const ladder = hill.ways[index].kind === 'shaft';
  const n = hill.ways.slice(0, index + 1).filter((way) => (way.kind === 'shaft') === ladder).length;
  return t(ladder ? 'board.ladder' : 'board.tunnel', { n });
}

/**
 * What stands on a tunnel besides who is in it: the sign it has, the lamp that burns, the end
 * where nobody may go in.
 * @param {Hill} hill @param {number} index @param {0|1} side @param {readonly number[]} right
 */
function remarks(hill, index, side, right) {
  const way = hill.ways[index];
  const { level } = hill;
  const found = [];
  if (way.kind !== 'shaft' && !level.rooms) {
    const rows = [];
    for (let row = way.rows[0]; row <= way.rows[1]; row += 1) rows.push(row);
    for (const row of rows) {
      const sign = hill.homes[row]?.sign;
      if (sign) found.push(t('board.sign', { animal: t(`board.animal.${sign}`) }));
    }
    if (rows.every((row) => right.includes(row))) found.push(t('board.lamp'));
  }
  const other = side ? 0 : 1;
  if (!way.open[other]) found.push(t('board.noWay', { side: sideOf(way, other) }));
  return found;
}

/** Who stands outside, and what a press on them does.
 *  @param {Hill} hill @param {State} state @param {number} who @param {number} chosen
 *  @param {string} animal their name @param {boolean} pip */
function outsideName(hill, state, who, chosen, animal, pip) {
  const two = state.out.length > 1;
  if (two && hill.level.queue) return t(who ? 'board.second' : 'board.first', { animal });
  const parts = [t('board.outside', { animal })];
  if (!two || who === chosen) parts.push(t('board.next'));
  else parts.push(t('board.choose'));
  // Alone, a tap on Pip asks him for help.
  if (!two && pip) parts.push(t('board.help'));
  return parts.join(t('board.stop'));
}

/**
 * @param {Object} now
 * @param {Hill} now.hill
 * @param {State} now.state
 * @param {readonly number[]} now.right the homes that are right
 * @param {number} now.chosen who of the two outside goes in next
 * @param {(what: Place) => { x: number, y: number }} now.at where a place is on the screen
 * @returns {BoardStop[]} in reading order: the ways from the top down, then who is outside
 */
export function boardStops({ hill, state, right, chosen, at }) {
  const crew = crewOf(hill.level);
  const list = (/** @type {number[]} */ ids) => ids.map((id) => animalName(crew[id])).join(t('board.list'));
  const ways = hill.ways.flatMap((way, index) => /** @type {const} */ ([0, 1])
    .filter((side) => way.open[side])
    .map((side) => {
      const where = t('board.way', {
        way: wayTitle(hill, index), side: sideOf(way, side), who: list(way.spots.map((spot) => state.spots[spot])),
      });
      const what = { way: index, side };
      const { x, y } = at(what);
      return { id: `way-${index}-${side}`, x, y, what, name: [where, ...remarks(hill, index, side, right)].join(t('board.stop')) };
    }));
  const outside = state.out.map((id, who) => {
    const what = { who: /** @type {0|1} */ (who) };
    const { x, y } = at(what);
    const pip = crew[id].animal === 'pip';
    return { id: `out-${who}`, x, y, what, name: outsideName(hill, state, who, chosen, animalName(crew[id]), pip) };
  });
  return [...ways, ...outside];
}
