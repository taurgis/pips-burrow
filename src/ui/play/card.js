/**
 * @file The card after a solved level, from pips-engine (`ui/play/card.js`): low
 * and quick, with one large Next, a small Again and, when there is one, the other
 * open level. A break or a used-up day adds its words. After the last level of
 * the journey there are two more ways on.
 */

import 'pips-engine/ui/play/card.css';
import './card.css';
import { createCard as engineCard } from 'pips-engine/ui/play/card.js';
import { createWay } from 'pips-engine/ui/play/part-end.js';
import { t } from '../../i18n/index.js';
import { el } from '../base/dom.js';
import { hillSign, mineSign } from '../base/signs.js';

export { createWay };

/** @typedef {Parameters<import('../../contracts.js').PlayUi['solved']>[0]} Result */
/** `title` is the heading, `line` what Pip says about this level, both already translated.
 *  `picture` stands between them. */
/** @typedef {import('pips-engine/ui/play/card.js').Words} Words */
/** `primary` takes the focus. `dispose` runs when the card goes. `say` and `mood`: what Pip says
 *  aloud with it, when that is not the line or the title. */
/** @typedef {{ node: HTMLElement, primary: HTMLElement, say?: string,
 *              mood?: import('../../contracts.js').PipMood, dispose?(): void }} Card */

/** After the last level of the journey: what stays new, and where everybody lives.
 *  @param {import('../../contracts.js').PlayCallbacks} callbacks */
export const createEndWays = (callbacks) => el('div', { class: 'play-ways' }, [
  // The signs of the map and the start screen: a child knows the two hills by them.
  createWay('mine', mineSign(), t('play.mineAll'), () => callbacks.onMine?.()),
  createWay('hill', hillSign(), t('hill.title'), () => callbacks.onHill?.()),
]);

/**
 * @param {Result} result
 * @param {Words} words
 * @param {import('../../contracts.js').PlayCallbacks} callbacks
 * @returns {Card}
 */
export function createCard(result, words, callbacks) {
  return engineCard(result, words, callbacks, {
    againKey: 'replay',
    level: (level) => ({ level }),
    classOf: ({ last }) => (last ? 'card play-card play-card--end' : 'card play-card'),
    ends: createEndWays,
  });
}
