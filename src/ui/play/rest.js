/**
 * @file Lines on a card that can be read aloud, and what a card says about
 * resting. A break is a nudge: a stretch and some water, and playing goes on. A
 * used-up day is "Pip is tired", with a grown-up's way to more time.
 */

import { t } from '../../i18n/index.js';
import { EXTRA_MINUTES } from '../../shared/play-time.js';
import { el } from '../base/dom.js';
import { icon } from '../base/icons.js';
import '../base/register.js';

/**
 * A line, with a tap that reads it where the device can.
 *
 * @param {string} text
 * @param {import('../../contracts.js').PlayCallbacks} callbacks
 * @param {(HTMLElement | SVGElement)[]} [before] a drawing in front of the words
 * @param {string} [look] class names
 */
export function createText(text, callbacks, before = [], look = '') {
  const words = el('span', { class: 'play-line-text', text });
  const kind = `play-line ${look}`.trim();
  if (!callbacks.canReadAloud()) return el('p', { class: kind }, [...before, words]);
  return el('button', {
    class: `${kind} play-line--read`, 'data-key': 'read-aloud', title: t('play.readAloud'),
    onClick: () => callbacks.onReadAloud(text),
  }, [...before, words, icon('soundOn', 'play')]);
}

/**
 * The drawing tells the two apart for a child who cannot read.
 *
 * @param {'limit'|'break'} rest
 * @param {import('../../contracts.js').PlayCallbacks} callbacks
 */
export function createRest(rest, callbacks) {
  const text = t(rest === 'limit' ? 'play.tired' : 'play.restBreak');
  return createText(text, callbacks, [icon(rest === 'limit' ? 'moon' : 'water', 'play')], `play-rest play-rest--${rest}`);
}

/** After the sum: what the grown-up just did. */
export function createAdded() {
  return el('p', { class: 'play-added', text: t('base.rest.added', { count: EXTRA_MINUTES }) });
}

/** @param {() => void} onClick asks the sum */
export function createMoreTime(onClick) {
  return el('button', { class: 'btn btn--small play-more', 'data-key': 'more-time', onClick }, [
    icon('lock', 'play'), el('span', { text: t('base.rest.more') }),
  ]);
}
