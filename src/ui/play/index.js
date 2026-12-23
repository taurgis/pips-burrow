/**
 * @file The play screen. A stand-in from package A0: Home and the level, Again,
 * Step back and help, Pip's line and the card after a level. Package U1 makes the
 * screen (docs/plan.md).
 */

import './play.css';
import { registerMessages, t } from '../../i18n/index.js';
import { el } from '../base/dom.js';
import { guestLine, treasureLine } from '../base/hill-words.js';
import { createCoach } from './coach.js';
import messages from './messages.js';

registerMessages('play', messages);

/**
 * @param {HTMLElement} root
 * @param {import('../../contracts.js').PlayCallbacks} callbacks
 * @returns {import('../../contracts.js').PlayUi}
 */
export function createPlayUi(root, callbacks) {
  const coach = createCoach(callbacks);
  let parts = null;
  let takeAway = () => {};

  const button = (key, text, onClick, extra = 'btn--small') =>
    el('button', { class: `btn ${extra}`, 'data-key': key, text, onClick });

  function build(level) {
    const title = el('div', { class: 'card play-title', text: t('play.level', { level: level.id }) });
    const home = button('home', '⌂', callbacks.onHome);
    home.setAttribute('aria-label', t('play.home'));
    const again = button('restart', t('play.again'), callbacks.onRestart);
    const undo = button('undo', t('play.undo'), callbacks.onUndo);
    const help = button('help', t('play.help'), askForHelp);
    const bar = el('div', { class: 'play-bar' }, [again, undo, help]);
    const bubble = el('div', { class: 'card play-bubble', hidden: '' });
    const card = el('div', { class: 'card play-card', hidden: '' });
    const bottom = el('div', { class: 'play-bottom' }, [card, bar]);
    const node = el('div', { class: 'play' }, [el('div', { class: 'play-top' }, [home, title]), bubble, bottom]);
    root.append(node);
    parts = { node, again, undo, bar, bubble, card };
  }

  function say(key, mood) {
    coach.say(key, mood);
    if (!parts) return;
    parts.bubble.hidden = !coach.line;
    parts.bubble.textContent = coach.line ? t(coach.line) : '';
  }

  /** The next step of help; when no short way is found, Pip says to step back. */
  function askForHelp() {
    if (callbacks.skip()) return;
    const given = callbacks.onHelp();
    say(given && 'back' in given ? 'play.tryBack' : null);
  }

  function close() {
    takeAway();
    takeAway = () => {};
    coach.say(null);
    parts?.node.remove();
    parts = null;
  }

  return {
    start(level) {
      close();
      build(level);
    },
    sync({ canUndo }) {
      if (!parts) return;
      parts.undo.disabled = !canUndo;
      parts.again.disabled = !canUndo;
    },
    held() {},
    chosen() {},
    turned() {
      say(null);
    },
    refused(why) {
      say(null);
      say(`play.${why}`, 'shake');
    },
    partying(on) {
      if (!parts) return;
      parts.bar.hidden = on;
      if (on) say(null);
    },
    solved({ last, rest, earned, other }) {
      if (!parts) return;
      say(null);
      const { card, bar } = parts;
      bar.hidden = true;
      const lines = [el('strong', { text: t(rest ? 'play.rest' : 'play.solved') })];
      const picture = el('div');
      if (earned && 'feat' in earned) lines.push(el('p', { text: treasureLine(earned.feat) }));
      if (earned && 'part' in earned) {
        lines.push(el('p', { text: guestLine(earned.part) }));
        if (callbacks.showPart) takeAway = callbacks.showPart(picture, earned.part);
      }
      const ways = [picture];
      if (rest) ways.push(button('more-time', t('base.rest.more'), () => callbacks.onMoreTime(() => {
        card.querySelector('strong').textContent = t('play.solved');
        if (!last) card.prepend(button('next', t('play.next'), callbacks.onNext, ''));
      })));
      else if (!last) ways.push(button('next', t('play.next'), callbacks.onNext, ''));
      if (other !== null && !rest) ways.push(button('other', t('play.other'), callbacks.onOther));
      ways.push(button('replay', t('play.replay'), callbacks.onAgain), button('map', t('play.map'), callbacks.onMap));
      card.replaceChildren(...lines, ...ways);
      card.hidden = false;
    },
    pipSays: say,
    pipSaysAfter: say,
    askPip: askForHelp,
    pipAt() {},
    hold() {},
    covers() {
      const height = parts?.card.hidden === false ? parts.card.offsetHeight + 24 : 0;
      return height ? { bottom: height } : null;
    },
    update() {},
    close,
  };
}
