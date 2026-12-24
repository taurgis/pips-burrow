/**
 * @file What the two lasting rewards look like, instead of the ordinary card
 * (docs/design.md sections 8 and 9). A finished part of ten: a calm card on which
 * its guest moves into Pip's hill, with two ways on of the same size and colour.
 * The last part to be finished ends the journey: the whole hill is on it, and the
 * ways are home and the map. A treasure: the ordinary card with the treasure and
 * what the child did. Null gives the ordinary card (`card.js`).
 */

import './part-end.css';
import { t } from '../../i18n/index.js';
import { guestOfPart } from '../../shared/guests.js';
import { didLine, guestName } from '../base/hill-words.js';
import { el } from '../base/dom.js';
import { icon } from '../base/icons.js';
import { treasureArt } from '../base/treasure-art.js';
import { createCard } from './card.js';
import { createAdded, createMoreTime, createRest, createText } from './rest.js';

/**
 * @param {import('./card.js').Result} result
 * @param {import('./card.js').Words} words
 * @param {import('../../contracts.js').PlayCallbacks} callbacks
 * @returns {import('./card.js').Card | null}
 */
export function createPartEnd(result, words, callbacks) {
  const { earned } = result;
  if (earned && 'part' in earned) return callbacks.showPart ? partCard(result, earned.part, callbacks) : null;
  if (earned && 'feat' in earned) return treasureCard(result, earned.feat, words, callbacks);
  return null;
}

/** @returns {import('./card.js').Card} */
function treasureCard(result, feat, words, callbacks) {
  // With the day used up the card stays low: the treasure waits on the hill.
  if (result.rest === 'limit') return createCard(result, words, callbacks);
  const line = didLine(feat);
  const made = createCard(result, { title: t('hill.treasure'), line, picture: treasureArt(feat) }, callbacks);
  return Object.assign(made, { say: line });
}

/** @returns {import('./card.js').Card} */
function partCard(result, part, callbacks) {
  // Nothing is left to solve, and nothing more is coming.
  const end = result.last && !result.more;
  const title = t(end ? 'play.allDone' : 'hill.newHere');
  const line = end ? t('play.everyone') : guestName(guestOfPart(part)?.name ?? 'bumblebee');
  const picture = el('div', { class: 'play-picture', 'aria-hidden': 'true' });

  const way = (key, art, text, onClick) => el('button', { class: 'btn play-way', 'data-key': key, onClick }, [
    icon(art, 'play'), el('span', { class: 'play-word', text }),
  ]);

  /** What stands under the line. It changes when a grown-up adds time. */
  function content(rest, added) {
    const tired = rest === 'limit';
    const nodes = [];
    if (rest) nodes.push(createRest(rest, callbacks));
    else if (added) nodes.push(createAdded());
    if (result.last && result.more && !tired) nodes.push(createText(t('play.more'), callbacks));
    const home = way('home', 'home', t(tired ? 'play.home' : 'play.done'), () => callbacks.onHome());
    // Done for now comes first in reading order; neither is made to look like the thing to do.
    const on = tired ? null : way(result.last ? 'map' : 'next', result.last ? 'globe' : 'next', t(result.last ? 'play.map' : 'play.goOn'),
      () => (result.last ? callbacks.onMap() : callbacks.onNext()));
    nodes.push(el('div', { class: 'play-ways' }, on ? [home, on] : [home]));
    // At the end of the journey the child's own hills are another way on.
    if (result.last && !tired && callbacks.hasMine?.()) {
      nodes.push(el('div', { class: 'play-ways' }, [way('mine', 'spark', t('play.mineAll'), () => callbacks.onMine?.())]));
    }
    if (tired) nodes.push(createMoreTime(() => callbacks.onMoreTime(goOn)));
    return { nodes, primary: on ?? home };
  }

  let shown = content(result.rest, false);
  const node = el('div', { class: 'card play-card play-card--part', role: 'dialog', 'aria-label': title }, [
    el('h2', { text: title }), picture, createText(line, callbacks), ...shown.nodes,
  ]);

  let stop = null;
  let gone = false;
  const made = {
    node,
    primary: shown.primary,
    say: `${title} ${line}`,
    // Pip waves the newcomer in, and cheers at the end of the journey.
    mood: /** @type {import('../../contracts.js').PipMood} */ (end ? 'cheer' : 'wave'),
    dispose() {
      gone = true;
      stop?.();
      stop = null;
    },
  };

  // The picture needs its place on the page first.
  queueMicrotask(() => {
    if (!gone) stop = callbacks.showPart(picture, part, end);
  });

  /** The same card with the way on back. */
  function goOn() {
    for (const old of shown.nodes) old.remove();
    shown = content(null, true);
    node.append(...shown.nodes);
    made.primary = shown.primary;
    shown.primary.focus();
  }

  return made;
}
