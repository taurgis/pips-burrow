/**
 * @file Pip's hill: every guest and treasure that was earned, and nothing else
 * (docs/design.md sections 8 and 9). A tap makes one do something of its own,
 * and the line under the hill says who it is and what it was for. No count,
 * outline or empty place anywhere. It gets the shared canvas through `stage`,
 * and the back button that is already on the device's back button.
 */

import './hill.css';
import { t } from '../../i18n/index.js';
import { partOf } from '../../shared/campaign.js';
import { guestOfPart } from '../../shared/guests.js';
import { guestLine, guestName, treasureLine } from '../base/hill-words.js';
import { el } from '../base/dom.js';
import { icon } from '../base/icons.js';
import { partsOf } from './progress.js';

/**
 * `draw` is called once the node is on the page and answers what to focus.
 * `back` says whether the back button had a page of its own to leave.
 * @typedef {(deps: {
 *   callbacks: import('../../contracts.js').HomeCallbacks,
 *   back: HTMLElement,
 *   stage: ReturnType<typeof import('pips-engine/ui/home/stage.js').createStageHost>,
 * }) => { node: HTMLElement, draw(): HTMLElement, close?(): void, back?(): boolean }} HillScreen
 */

/** Who and what is there. @param {ReturnType<import('../../contracts.js').HomeCallbacks['getState']>} state */
export function hillOf({ levels, solved, feats }) {
  const guests = partsOf(levels, solved).filter((part) => part.finished)
    .map((part) => guestOfPart(part.part)?.name).filter(Boolean);
  return { guests, treasures: [...feats] };
}

/** What is said of one of them. @param {string} key a guest, or `treasure:name` */
function lineOf(key, levels) {
  if (key.startsWith('treasure:')) return treasureLine(key.slice('treasure:'.length));
  const part = levels.map((level) => partOf(level.id)).find((number) => guestOfPart(number)?.name === key);
  return part ? guestLine(part) : guestName(key);
}

/** What the button of one is called. @param {string} key */
const nameOf = (key) => (key.startsWith('treasure:') ? t(`hill.thing.${key.slice('treasure:'.length)}`) : guestName(key));

/** @type {HillScreen} */
export function createHillScreen({ callbacks, back, stage: host }) {
  const state = callbacks.getState();
  const home = hillOf(state);
  const keys = [...home.guests, ...home.treasures.map((feat) => `treasure:${feat}`)];
  let mounted = false;

  const words = el('span', { class: 'home-say-words' });
  const speaker = icon('soundOn', 'home');
  // The line is there once something was tapped; it can be heard again.
  const say = el('button', { class: 'home-hill-say', 'data-key': 'say' }, [words, speaker]);
  say.hidden = true;
  say.addEventListener('click', () => {
    if (callbacks.canReadAloud()) callbacks.onReadAloud(words.textContent);
  });

  function tap(key) {
    words.textContent = lineOf(key, state.levels);
    speaker.style.display = callbacks.canReadAloud() ? '' : 'none';
    say.hidden = false;
    if (mounted) host.act(key);
    if (key.startsWith('treasure:')) callbacks.onSfx('treasure');
  }

  const picture = el('div', { class: 'home-hill-stage' });
  // For keys and a screen reader: one button each, seen when it has the focus.
  const list = el('div', { class: 'home-hill-list' }, keys.map((key) => el('button', {
    class: 'btn btn--small home-hill-thing', 'data-key': `hill-${key}`, text: nameOf(key), onClick: () => tap(key),
  })));

  const node = el('main', { class: 'home home--hill' }, [
    el('header', { class: 'home-head' }, [back, el('h1', { text: t('hill.title') })]),
    picture,
    el('div', { class: 'home-hill-foot' }, [say]),
    list,
  ]);

  return {
    node,
    /** Call once the node is on the page. @returns {HTMLElement} what to focus */
    draw() {
      mounted = Boolean(host.mount(picture, (/** @type {import('../../contracts.js').StageView} */ view) => view.showHill(home, (name) => callbacks.onSfx(`guest-${name}`)), { quality: state.quality }));
      // Without pictures the buttons are the hill.
      if (!mounted) list.classList.add('is-shown');
      else {
        picture.onclick = (event) => {
          const key = host.at(event.clientX, event.clientY);
          if (!key) return;
          // Pip only cheers; there is nothing to say about him here.
          if (key === 'pip') {
            host.act(key);
            callbacks.onSfx('button');
          } else tap(key);
        };
      }
      return back;
    },
  };
}
