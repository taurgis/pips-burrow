/**
 * @file The start screen: Pip before a small hill in the light of the place of
 * the next level, the name, one large yellow Play and the small buttons. The parts
 * that the Pip games share are pips-engine's; until it is answered, the sound
 * button asks about sound.
 */

import {
  languageButton, placeButton, playButton, playLine, settingsButton, soundButton, titleOf, topRow,
} from 'pips-engine/ui/home/parts.js';
import { updateBanner } from 'pips-engine/ui/update/index.js';
import { t } from '../../i18n/index.js';
import { wordmark } from '../base/brand.js';
import { el } from '../base/dom.js';
import '../base/hill-words.js';
import { hillSign, mapSign, mineSign, placeSign } from './art.js';
import { guestsBeside, partsOf, waitingLevel } from './progress.js';

/**
 * @param {Object} deps
 * @param {import('../../contracts.js').HomeCallbacks} deps.callbacks
 * @param {(name: 'map'|'hill') => void} deps.go
 * @param {boolean} deps.hasMore there is a screen for Pip's hill
 * @param {ReturnType<typeof import('pips-engine/ui/home/stage.js').createStageHost>} deps.stage
 * @param {'start'|'map'|'hill'|null} deps.from the screen that was left, whose button gets the focus
 */
export function createStart({ callbacks, go, hasMore, stage: host, from }) {
  const { levels, solved, feats, newest, updateReady, quality } = callbacks.getState();
  // With every level solved there is no next one: Play leads to what stays new,
  // the child's own hills, in the light of where the journey ended.
  const next = waitingLevel(levels, solved);
  const { place } = next === null ? levels.at(-1) : levels.find((level) => level.id === next);
  const guests = guestsBeside(partsOf(levels, solved), newest);

  const play = playButton({
    words: playLine(...(next === null
      ? [mineSign(), el('span', { text: t('home.mine') })]
      : [placeSign(place), el('span', { text: t('home.level', { number: next }) })])),
    onClick: () => {
      if (next !== null) callbacks.onPlay(next);
      else if (callbacks.onMine) callbacks.onMine();
      else go('map');
    },
  });

  const small = (name, sign, words) => placeButton(name, sign, words, () => {
    callbacks.onSfx('button');
    go(name);
  });
  const places = { map: small('map', mapSign(), t('home.map')) };
  // The hill is there once a guest or a treasure lives in it.
  if (hasMore && (guests.length || feats.length)) places.hill = small('hill', hillSign(), t('hill.title'));

  const stage = el('div', { class: 'home-stage' });
  // The whole screen, behind all the rest: what goes past has the room for it.
  const open = el('div', { class: 'home-open', 'aria-hidden': 'true' });
  const node = el('main', { class: `home home--start home-at--${place}` }, [
    open,
    topRow(languageButton(callbacks.onLanguage), soundButton(callbacks).node, settingsButton(callbacks.onSettings)),
    titleOf({ mark: wordmark(), words: t('home.name') }),
    stage,
    el('div', { class: 'home-actions' }, [play, el('div', { class: 'home-places' }, Object.values(places))]),
    ...(updateReady ? [updateBanner({ onUpdate: () => callbacks.onUpdate() })] : []),
  ]);

  /** Pip and the little hill in the canvas: a tap on him or on a guest is answered. */
  function showPip() {
    if (!host.mount(open, (view) => view.showPip(place, guests), { quality, room: stage })) return;
    stage.onclick = (event) => {
      const guest = host.at(event.clientX, event.clientY);
      host.act(guest ?? undefined);
      // A sound, so that with calm motion there is still an answer.
      callbacks.onSfx(guest ? 'guest-call' : 'button');
    };
  }

  return {
    node,
    /** Call once the node is on the page. @returns {HTMLElement} what to focus */
    draw() {
      showPip();
      return places[from] ?? play;
    },
  };
}
