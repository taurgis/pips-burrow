/** @file What is on the screen while a level is played: built once per level. */

import { t } from '../../i18n/index.js';
import { el } from '../base/dom.js';
import { icon } from '../base/icons.js';
import { pipFace } from 'pips-engine/ui/pip-face/pip-face.js';

/**
 * @param {import('../../contracts.js').Level} level
 * @param {{ onHome(): void, onUndo(): void, onRestart(): void, onHelp(): void,
 *           onOther(): void, onBubble(): void }} on
 * @param {{ title: string }} [own] a hill of one's own: its heading, and Home leads back to its maker
 */
export function createHud(level, on, own) {
  const button = (key, onClick, extra, children) => /** @type {HTMLButtonElement} */ (
    el('button', { class: `btn ${extra}`, 'data-key': key, onClick }, children));
  const word = (key) => el('span', { class: 'play-word', text: t(`play.${key}`) });

  const home = button('home', on.onHome, 'btn--small play-home', [icon(own ? 'back' : 'home', 'play')]);
  home.setAttribute('aria-label', t(own ? 'play.back' : 'play.home'));
  const title = el('h1', { class: 'card play-label', text: own?.title ?? t('play.level', { level: level.id }) });
  // Only after a long search (index.js).
  const offer = button('offer', on.onOther, 'btn--small play-offer', [icon('chevronNext', 'play'), word('offer')]);
  offer.hidden = true;
  const top = el('div', { class: 'play-top' }, [home, title, offer]);

  const restart = button('restart', on.onRestart, 'play-again', [icon('restart', 'play'), word('restart')]);
  const undo = button('undo', on.onUndo, 'play-undo', [icon('undo', 'play'), word('undo')]);
  const help = button('help', on.onHelp, 'play-help', [pipFace({ className: 'play-face' }), word('help')]);
  const bar = el('div', { class: 'play-bar' }, [restart, undo, help]);

  const line = el('span', { class: 'play-line-text', 'aria-live': 'polite' });
  const speaker = icon('soundOn', 'play', 'play-speaker');
  const speakerOff = icon('soundOff', 'play', 'play-speaker');
  // The whole bubble reads aloud: a large target that takes no extra room.
  const bubble = el('button', { class: 'card play-bubble', 'data-key': 'bubble', onClick: on.onBubble },
    [speaker, speakerOff, line]);
  bubble.hidden = true;

  const node = el('main', { class: 'play' }, [top, bubble, bar]);
  return { node, offer, bar, restart, undo, help, bubble, line, speaker, speakerOff };
}
