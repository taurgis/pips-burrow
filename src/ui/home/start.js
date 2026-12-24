/**
 * @file The start screen: Pip before a small hill in the light of the place of
 * the next level, the name, one large yellow Play and the small buttons. The top
 * row is the same as in the other Pip games: the language, then sound and
 * settings. Until it is answered, the sound button asks about sound.
 */

import { getLocale, t } from '../../i18n/index.js';
import { LOCALES } from '../../i18n/locale-list.js';
import { wordmark } from '../base/brand.js';
import { el } from '../base/dom.js';
import '../base/hill-words.js';
import { icon } from '../base/icons.js';
import { hillSign, mapSign, mineSign, placeSign } from './art.js';
import { guestsBeside, partsOf, waitingLevel } from './progress.js';

/**
 * @param {Object} deps
 * @param {import('../../contracts.js').HomeCallbacks} deps.callbacks
 * @param {(name: 'map'|'hill') => void} deps.go
 * @param {boolean} deps.hasHill there is a screen for Pip's hill
 * @param {ReturnType<typeof import('./stage.js').createStageHost>} deps.stage
 * @param {'start'|'map'|'hill'|null} deps.from the screen that was left, whose button gets the focus
 */
export function createStart({ callbacks, go, hasHill, stage: host, from }) {
  const { levels, solved, feats, newest, updateReady, quality } = callbacks.getState();
  // With every level solved there is no next one: Play leads to what stays new,
  // the child's own hills, in the light of where the journey ended.
  const next = waitingLevel(levels, solved);
  const { place } = next === null ? levels.at(-1) : levels.find((level) => level.id === next);
  const guests = guestsBeside(partsOf(levels, solved), newest);

  const play = el('button', {
    class: 'btn btn--primary home-play', 'data-key': 'play',
    onClick: () => {
      if (next !== null) callbacks.onPlay(next);
      else if (callbacks.onMine) callbacks.onMine();
      else go('map');
    },
  }, [
    icon('play', 'home'),
    el('span', { class: 'home-play-text' }, [
      el('span', { text: t('home.play') }),
      el('span', { class: 'home-play-level' }, next === null
        ? [mineSign(), el('span', { text: t('home.mine') })]
        : [placeSign(place), el('span', { text: t('home.level', { number: next }) })]),
    ]),
  ]);

  const small = (name, sign, label) => el('button', {
    class: `btn home-place home-place--${name}`, 'data-key': name,
    onClick: () => {
      callbacks.onSfx('button');
      go(name);
    },
  }, [sign, el('span', { text: label })]);
  const places = { map: small('map', mapSign(), t('home.map')) };
  // The hill is there once a guest or a treasure lives in it.
  if (hasHill && (guests.length || feats.length)) places.hill = small('hill', hillSign(), t('hill.title'));

  // The language in its own name, so that it is found by someone who reads no other.
  const language = LOCALES.find((locale) => locale.id === getLocale())?.name ?? '';
  const globe = el('button', {
    class: 'btn home-lang', 'data-key': 'language',
    'aria-label': `${t('home.language')}: ${language}`, onClick: () => callbacks.onLanguage(),
  }, [icon('globe', 'home'), el('span', { class: 'home-lang-name', text: language })]);

  const sound = el('button', { class: 'btn home-sound', 'data-key': 'sound' });
  function syncSound() {
    const { muted, soundChosen } = callbacks.getState();
    const asking = !soundChosen;
    sound.classList.toggle('is-asking', asking);
    if (asking) {
      sound.removeAttribute('aria-pressed');
      sound.removeAttribute('aria-label');
      sound.replaceChildren(icon('soundOn', 'home'), el('span', { text: t('home.askSound') }));
    } else {
      // A switch keeps its name; the drawing and `aria-pressed` show how it stands.
      sound.setAttribute('aria-pressed', String(!muted));
      sound.setAttribute('aria-label', t('home.soundOn'));
      sound.replaceChildren(icon(muted ? 'soundOff' : 'soundOn', 'home'));
    }
  }
  sound.addEventListener('click', () => {
    const { muted, soundChosen } = callbacks.getState();
    // A tap on the question is a yes.
    const silent = soundChosen ? !muted : false;
    callbacks.onSound(silent);
    // A hello, so that the child hears that it works.
    if (!silent) callbacks.onSfx('button');
    syncSound();
  });
  syncSound();

  const settings = el('button', {
    class: 'btn home-settings', 'data-key': 'settings', 'aria-label': t('home.settings'), onClick: () => callbacks.onSettings(),
  }, [icon('settings', 'home')]);

  const actions = [play, el('div', { class: 'home-places' }, Object.values(places))];
  if (updateReady) {
    actions.push(el('button', { class: 'btn btn--small home-update', 'data-key': 'update', onClick: () => callbacks.onUpdate() }, [
      icon('restart', 'home'), el('span', { text: t('home.update') }),
    ]));
  }

  const stage = el('div', { class: 'home-stage' });
  // The whole screen, behind all the rest: what goes past has the room for it.
  const open = el('div', { class: 'home-open', 'aria-hidden': 'true' });
  const node = el('main', { class: `home home--start home-at--${place}` }, [
    open,
    el('div', { class: 'home-top' }, [globe, el('div', { class: 'home-tools' }, [sound, settings])]),
    el('h1', { class: 'home-title', dir: 'ltr' }, [el('span', { class: 'brand-words', text: t('home.name') }), wordmark()]),
    stage,
    el('div', { class: 'home-actions' }, actions),
  ]);

  /** Pip and the little hill in the canvas: a tap on him or on a guest is answered. */
  function showPip() {
    if (!host.mount(open, (view) => view.showPip(place, guests), quality, stage)) return;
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
