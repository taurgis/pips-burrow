/**
 * @file The card after a solved level: low and quick, with one large Next, a small
 * Again and, when there is one, the other open level. A break or a used-up day
 * adds its words (`rest.js`).
 */

import './card.css';
import { t } from '../../i18n/index.js';
import { el } from '../base/dom.js';
import { icon } from '../base/icons.js';
import { hillSign, mineSign } from '../base/signs.js';
import { createAdded, createMoreTime, createRest, createText } from './rest.js';

/** @typedef {Parameters<import('../../contracts.js').PlayUi['solved']>[0]} Result */
/** `title` is the heading, `line` what Pip says about this level, both already translated.
 *  `picture` stands between them. */
/** @typedef {{ title: string, line: string|null, picture?: Element|null }} Words */
/** `primary` takes the focus. `dispose` runs when the card goes. `say` and `mood`: what Pip says
 *  aloud with it, when that is not the line or the title. */
/** @typedef {{ node: HTMLElement, primary: HTMLElement, say?: string,
 *              mood?: import('../../contracts.js').PipMood, dispose?(): void }} Card */

/** One of two ways on that look alike (`part-end.css`).
 *  @param {string} key @param {Parameters<typeof icon>[0]|Node} art an icon, or a drawing @param {string} text
 *  @param {() => void} onClick */
export const createWay = (key, art, text, onClick) => el('button', { class: 'btn play-way', 'data-key': key, onClick }, [
  art instanceof Object ? art : icon(art, 'play'), el('span', { class: 'play-word', text }),
]);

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
  const button = (key, art, text, onClick, extra) => el('button', {
    class: `btn ${extra}`, 'data-key': key, onClick,
  }, [icon(art, 'play'), el('span', { class: 'play-word', text })]);

  /** What the card holds. It changes when a grown-up adds time. */
  function content(rest, added) {
    const tired = rest === 'limit';
    // A used-up day needs no cheer: "Pip is tired" says it, so that the card stays low.
    const nodes = /** @type {Element[]} */ (tired ? [] : [el('h2', { text: words.title })]);
    if (words.picture && !tired) nodes.push(words.picture);
    if (words.line && !tired) nodes.push(createText(words.line, callbacks));
    if (rest) nodes.push(createRest(rest, callbacks));
    else if (added) nodes.push(createAdded());
    if (result.last && !tired) nodes.push(createText(t('play.allDone'), callbacks));

    // When the day is used up there is only the way home. After the last level
    // the way on leads to the map.
    let primary;
    if (tired) primary = button('home', 'home', t('play.home'), () => callbacks.onHome(), 'btn--primary play-main');
    else if (result.last) primary = button('map', 'globe', t('play.map'), () => callbacks.onMap(), 'btn--primary play-main');
    else primary = button('next', 'next', t('play.next'), () => callbacks.onNext(), 'btn--primary play-main');
    const choices = [primary];
    if (!tired) {
      choices.unshift(button('replay', 'restart', t('play.again'), () => callbacks.onAgain(), 'btn--small play-small'));
      // Another level that is open: one that does not appeal never closes the game.
      if (!result.last && result.other !== null) {
        choices.push(button('other', 'chevronNext', t('play.level', { level: result.other }), () => callbacks.onOther(),
          'btn--small play-small'));
      }
    }
    nodes.push(el('div', { class: 'play-choices' }, choices));
    if (result.last && !tired) nodes.push(createEndWays(callbacks));
    // The sum for grown-ups comes first; then the card goes on.
    if (tired) nodes.push(createMoreTime(() => callbacks.onMoreTime(goOn)));
    return { nodes, primary };
  }

  let shown = content(result.rest, false);
  const node = el('div', {
    class: result.last ? 'card play-card play-card--end' : 'card play-card', role: 'dialog',
    'aria-label': result.rest === 'limit' ? t('play.tired') : words.title,
  }, shown.nodes);
  /** @type {Card} */
  const made = { node, primary: shown.primary };

  /** The same card with Next back. */
  function goOn() {
    for (const old of shown.nodes) old.remove();
    shown = content(null, true);
    node.append(...shown.nodes);
    node.setAttribute('aria-label', words.title);
    made.primary = shown.primary;
    shown.primary.focus();
  }

  return made;
}
