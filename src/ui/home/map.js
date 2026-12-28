/**
 * @file The map: one winding path past the hills, through the places of the
 * journey. Every part of ten that can be played has a little hill with a hole, and
 * a lantern burns in it when all of it is solved. The path, the stops and the levels
 * behind them are the engine's (`ui/walk/map.js`); here is what is of this game.
 * Each stretch wears the picture of its place, made by `npm run map` of
 * pips-engine from tools/map-scenes.js.
 */

import 'pips-engine/ui/walk/walk.css';
import 'pips-engine/ui/walk/map.css';
import './places/places.css';
import './map.css';
import { createMap as createWalk } from 'pips-engine/ui/walk/map.js';
import { t } from '../../i18n/index.js';
import { partOf } from '../../shared/campaign.js';
import { el } from '../base/dom.js';
import { holeStop, lanternSign, mineSign } from './art.js';
import { partsOf, waitingLevel } from './progress.js';

/** From this level on a child can make hills of their own (docs/design.md section 9). */
const MINE_FROM = 10;

/**
 * @param {Object} deps
 * @param {import('../../contracts.js').HomeCallbacks} deps.callbacks
 * @param {HTMLElement} deps.back the button to the screen before
 */
export function createMap({ callbacks, back }) {
  const { levels, solved, newest } = callbacks.getState();
  const next = waitingLevel(levels, solved);
  // Once level 10 is solved, the way to the child's own hills. Nothing announces it.
  const mine = callbacks.onMine && solved.some((id) => id >= MINE_FROM) && el('button', {
    class: 'btn home-mine', 'data-key': 'mine', 'aria-label': t('home.mine'),
    onClick: () => {
      callbacks.onSfx('button');
      callbacks.onMine();
    },
  }, [mineSign()]);
  const map = createWalk({
    back,
    parts: partsOf(levels, solved),
    here: next === null ? null : partOf(next),
    fresh: newest && 'part' in newest ? newest.part : null,
    extras: mine ? [mine] : [],
    words: {
      title: t('home.mapTitle'),
      place: (place) => t(`home.place.${place}`),
      levels: (range) => t('home.levels', range),
      level: (number) => t('home.level', { number }),
      done: (number) => t('home.levelDone', { number }),
    },
    layers: ['edge', 'sand', 'middle'],
    stop: (part) => holeStop(part.finished),
    sign: lanternSign,
    onPlay: (id) => callbacks.onPlay(id),
    onLayer: callbacks.onLayer,
    onStop: () => callbacks.onSfx('button'),
  });
  if (mine) map.node.children[0].classList.add('has-mine');
  return map;
}
