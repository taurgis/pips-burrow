/**
 * @file The card after a solved hill of one's own (docs/design.md section 9): again, shake it once
 * more, or go and change it. Nothing is counted, so there is no next level and no reward.
 */

import 'pips-engine/ui/play/card.css';
import './card.css';
import { t } from '../../i18n/index.js';
import { el } from '../base/dom.js';
import { icon } from '../base/icons.js';
import { createAdded, createMoreTime, createRest } from 'pips-engine/ui/play/rest.js';

/** A trowel for changing, and a hill that shakes. */
const OWN = {
  change: 'M14 4l6 6M4 20l1-5L16 4a2 2 0 0 1 3 0l1 1a2 2 0 0 1 0 3L9 19zM13 7l4 4',
  shake: 'M6 19h12M7 19a5 6 0 0 1 10 0M3 9l2 2-2 2M21 9l-2 2 2 2M9 6l1 2M15 6l-1 2M12 4v3',
};

function drawn(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', 'play-icon');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', OWN[name]);
  svg.append(path);
  return svg;
}

/**
 * @param {import('./card.js').Result} result
 * @param {import('./card.js').Words} words
 * @param {import('../../contracts.js').PlayCallbacks} callbacks
 * @returns {import('./card.js').Card}
 */
export function createOwnCard(result, words, callbacks) {
  const button = (key, art, text, onClick, extra) => el('button', { class: `btn ${extra}`, 'data-key': key, onClick },
    [art, el('span', { class: 'play-word', text })]);

  function content(rest, added) {
    const tired = rest === 'limit';
    const nodes = /** @type {Element[]} */ (tired ? [] : [el('h2', { text: words.title })]);
    if (rest) nodes.push(createRest(rest, callbacks));
    else if (added) nodes.push(createAdded());
    const home = () => button('home', icon('home', 'play'), t('play.home'), () => callbacks.onHome(), 'btn--primary play-main');
    const shake = () => button('shake', drawn('shake'), t('play.shake'), () => callbacks.onShake?.(), 'btn--primary play-main');
    const primary = tired ? home() : shake();
    const choices = tired ? [primary] : [
      button('replay', icon('again', 'play'), t('play.again'), () => callbacks.onAgain(), 'btn--small play-small'),
      primary,
      button('change', drawn('change'), t('play.change'), () => callbacks.onChange?.(), 'btn--small play-small'),
    ];
    nodes.push(el('div', { class: 'play-choices' }, choices));
    if (tired) nodes.push(createMoreTime(() => callbacks.onMoreTime(goOn)));
    return { nodes, primary };
  }

  let shown = content(result.rest, false);
  const node = el('div', { class: 'card play-card', role: 'dialog', 'aria-label': words.title }, shown.nodes);
  /** @type {import('./card.js').Card} */
  const made = { node, primary: shown.primary };

  function goOn() {
    for (const old of shown.nodes) old.remove();
    shown = content(null, true);
    node.append(...shown.nodes);
    made.primary = shown.primary;
    shown.primary.focus();
  }

  return made;
}
