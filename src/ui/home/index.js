/**
 * @file The screens before a level: start, map and Pip's hill. A stand-in from
 * package A0: plain buttons on the colour of the earth. Package H1 makes the
 * screens, the figures behind them included (docs/plan.md).
 */

import './home.css';
import { registerMessages, t } from '../../i18n/index.js';
import { isOpen, LEVELS_PER_PART, nextLevel, partOf } from '../../shared/campaign.js';
import { isDialogOpen } from '../base/dialog.js';
import { el } from '../base/dom.js';
import '../base/hill-words.js';
import messages from './messages.js';

registerMessages('home', messages);

/** @typedef {'start'|'map'|'hill'} ScreenName */

/** Something lives in Pip's hill: a part is finished or a treasure is earned. */
function hasHill({ solved, feats }) {
  const finished = (id) => solved.filter((other) => partOf(other) === partOf(id)).length === LEVELS_PER_PART;
  return feats.length > 0 || solved.some(finished);
}

/**
 * @param {HTMLElement} root
 * @param {import('../../contracts.js').HomeCallbacks} callbacks
 */
export function createHome(root, callbacks) {
  let node = null;
  /** @type {ScreenName|null} */
  let showing = null;
  let leaveLayer = null;
  let settled = false;

  const button = (key, text, onClick, extra = 'btn--small') => el('button', {
    class: `btn ${extra}`, 'data-key': key, text,
    onClick: () => {
      callbacks.onSfx('button');
      onClick();
    },
  });

  function leave() {
    leaveLayer?.();
    leaveLayer = null;
  }

  function start(state) {
    const next = nextLevel(state.solved, state.levels.length);
    const play = button('play', `${t('home.play')} · ${t('home.level', { level: next })}`,
      () => callbacks.onPlay(next), '');
    const sound = button('sound', t(state.muted ? 'home.soundOff' : 'home.soundOn'), () => {
      callbacks.onSound(!state.muted);
      draw();
    });
    const row = [
      button('map', t('home.map'), () => open('map')),
      ...(hasHill(state) ? [button('hill', t('hill.title'), () => open('hill'))] : []),
      button('language', t('home.language'), callbacks.onLanguage),
      sound,
      button('settings', t('home.settings'), callbacks.onSettings),
    ];
    if (state.updateReady) row.push(button('update', t('home.update'), callbacks.onUpdate));
    return { children: [el('h1', { text: t('home.title') }), play, el('div', { class: 'home-row' }, row)], focus: play };
  }

  function inside(name, state) {
    const back = button('back', t('home.back'), () => open('start'));
    if (name === 'hill') {
      const count = Math.floor(state.solved.length / LEVELS_PER_PART);
      return { children: [back, el('div', { class: 'card', text: t('home.guests', { count }) })], focus: back };
    }
    const levels = state.levels.filter(({ id }) => isOpen(id, state.solved))
      .map(({ id }) => button(`level-${id}`, t('home.level', { level: id }), () => callbacks.onPlay(id)));
    return { children: [back, el('div', { class: 'home-row' }, levels)], focus: back };
  }

  function draw() {
    if (!node) return;
    const state = callbacks.getState();
    const { children, focus } = showing === 'start' ? start(state) : inside(showing, state);
    node.replaceChildren(...children);
    // Behind a dialog the focus stays where it is.
    if (!isDialogOpen()) focus.focus({ preventScroll: true });
  }

  function clear() {
    node?.remove();
    node = null;
    showing = null;
  }

  /** @param {ScreenName} [name] */
  function open(name = 'start') {
    clear();
    if (name === 'start') leave();
    else if (!leaveLayer) {
      leaveLayer = callbacks.onLayer(name, () => {
        leaveLayer = null;
        open('start');
      });
    }
    node = el('div', { class: 'home' });
    root.append(node);
    showing = name;
    draw();
    // No figures to wait for yet.
    if (!settled) {
      settled = true;
      window.setTimeout(() => callbacks.onSettled?.());
    }
  }

  return {
    open,
    /**
     * The picture on a card: none yet.
     * @param {HTMLElement} _parent
     * @param {(view: import('../../contracts.js').StageView) => void} _setup
     * @param {string} [_quality]
     * @returns {() => void}
     */
    picture: (_parent, _setup, _quality) => () => {},
    refresh: draw,
    close() {
      clear();
      leave();
    },
  };
}
