/**
 * @file The maker: buttons over the real board. A tap on a tunnel moves in whoever is chosen in the
 * tray; a tap on an end of a tunnel makes it a place longer or shorter. Shake is quiet until two
 * kinds of animals live in the hill, and a hand points at the tray.
 */

import { t } from '../../i18n/index.js';
import { el } from '../base/dom.js';
import { face, sign } from './art.js';

/** How wide and high an end button is, and how far a tunnel button reaches up from its floor. */
const END = 48;

/**
 * @typedef {Object} View
 * @property {string} tool who is chosen in the tray
 * @property {string[]} families those the child has met
 * @property {string[]} extras of 'shaft', 'mouse', 'badger'
 * @property {string|null} extra the one in the hill
 * @property {{ who: string|null, ends: [string|null, string|null] }[]} rows
 *   the family of every tunnel, and what its two ends can do
 * @property {boolean} canAdd there is room for another tunnel
 * @property {boolean} canRemove there is a tunnel to take away
 * @property {boolean} ready it can be shaken
 * @property {boolean} mixed there is a mix to play
 * @property {boolean} places more than one place to choose from
 */

/**
 * @param {Object} on
 * @param {() => void} on.back
 * @param {() => void} on.place
 * @param {(tool: string) => void} on.tool
 * @param {(row: number, x: number|null) => void} on.tunnel `x`: where the finger was, null from a key
 * @param {(row: number, side: 0|1) => void} on.end
 * @param {(by: 1|-1) => void} on.rows
 * @param {() => void} on.shake
 * @param {() => void} on.play
 */
export function createMaker(on) {
  const button = (key, label, extra, children, onClick) => el('button', {
    class: `btn ${extra}`, 'data-key': key, ...(label ? { 'aria-label': label } : {}), onClick,
  }, children);

  const back = button('back', t('make.back'), 'make-round', [sign('back')], on.back);
  const place = button('place', t('make.place'), 'make-round make-place', [sign('place')], on.place);
  const title = el('h1', { class: 'card make-title', text: t('make.mine') });
  const top = el('div', { class: 'make-top' }, [back, title, place]);

  const over = el('div', { class: 'make-over' });
  const tray = el('div', { class: 'make-tray', role: 'group', 'aria-label': t('make.who') });
  const fewer = button('fewer', t('make.removeTunnel'), 'make-round', [sign('removeTunnel')], () => on.rows(-1));
  const more = button('more', t('make.addTunnel'), 'make-round', [sign('addTunnel')], () => on.rows(1));
  const play = button('play', null, 'make-go make-play', [sign('play'), el('span', { text: t('make.play') })], on.play);
  const shake = button('shake', null, 'make-go make-shake', [sign('shake'), el('span', { text: t('make.shake') })], on.shake);
  const actions = el('div', { class: 'make-actions' }, [el('div', { class: 'make-rows' }, [fewer, more]), play, shake]);
  const bottom = el('div', { class: 'make-bottom' }, [tray, actions]);
  const hand = el('span', { class: 'make-hand', 'aria-hidden': 'true' }, [sign('hand')]);
  const said = el('p', { class: 'make-said', 'aria-live': 'polite' });
  const node = el('div', { class: 'make make-over-board' }, [over, top, bottom, hand, said]);

  /** @type {HTMLElement[][]} the two ends and the tunnel of every row */
  const spots = [];
  let toolsKey = '';
  /** @type {View|null} */
  let view = null;

  function tools(next) {
    const all = [...next.families, ...next.extras];
    if (all.join() !== toolsKey) {
      toolsKey = all.join();
      tray.replaceChildren(...all.map((tool) => button(`tool-${tool}`, t(`make.${tool}`),
        `make-tool${next.extras.includes(tool) ? ' make-tool--extra' : ''}`, [face(/** @type {any} */ (tool))], () => on.tool(tool))));
    }
    for (const node_ of tray.children) {
      const tool = node_.getAttribute('data-key').slice(5);
      node_.setAttribute('aria-pressed', String(tool === next.tool));
    }
  }

  function rows(next) {
    while (spots.length > next.rows.length) spots.pop().forEach((one) => one.remove());
    while (spots.length < next.rows.length) {
      const r = spots.length;
      const tunnel = el('button', { class: 'make-tunnel', 'data-key': `tunnel-${r + 1}` });
      tunnel.addEventListener('click', (event) => on.tunnel(r, event.detail ? event.clientX : null));
      const ends = /** @type {const} */ ([0, 1]).map((side) => button(`end-${r + 1}-${side ? 'right' : 'left'}`, null,
        'make-end', [], () => on.end(r, side)));
      spots.push([ends[0], tunnel, ends[1]]);
      over.append(ends[0], tunnel, ends[1]);
    }
    next.rows.forEach((row, r) => {
      const [left, tunnel, right] = spots[r];
      tunnel.setAttribute('aria-label', t('make.tunnel', { n: r + 1, who: row.who ? t(`make.${row.who}`) : t('make.nobody') }));
      [left, right].forEach((end, side) => {
        const how = row.ends[side];
        end.hidden = !how;
        if (!how || end.dataset.how === how) return;
        end.dataset.how = how;
        end.setAttribute('aria-label', t(`make.${how}`, { n: r + 1 }));
        end.replaceChildren(sign(how === 'grow' ? 'plus' : 'minus'));
      });
    });
  }

  return {
    node,
    /** @param {View} next */
    update(next) {
      view = next;
      tools(next);
      rows(next);
      fewer.disabled = !next.canRemove;
      more.disabled = !next.canAdd;
      play.hidden = !next.mixed;
      // Quiet, not dead: a tap on it shows what is missing.
      shake.classList.toggle('is-quiet', !next.ready);
      shake.setAttribute('aria-disabled', String(!next.ready));
      if (next.ready) node.classList.remove('is-hinting');
    },
    /**
     * Lay the buttons over the board.
     * @param {{ left: {x: number, y: number}, right: {x: number, y: number} }[]} mouths of each row, on the screen
     */
    lay(mouths) {
      // The room one tunnel has, from the picture itself.
      const tall = mouths.length > 1 ? Math.abs(mouths[1].left.y - mouths[0].left.y) : 72;
      const size = Math.max(44, Math.min(END, tall - 4));
      const width = window.innerWidth;
      const inner = mouths.map(({ left, right }) => {
        // On a hill so narrow that no finger's width is left between them, the two stand apart.
        const short = Math.max(0, 44 - (right.x - left.x - size)) / 2;
        return {
          lx: Math.max(2, Math.min(left.x - size / 2 - short, width - size)),
          rx: Math.max(2, Math.min(right.x - size / 2 + short, width - size - 2)),
        };
      });
      // Tunnels closer together than a button is high: every other pair of buttons stands further
      // out, beside those of its neighbours and not on top of them.
      const crowded = tall < size;
      mouths.forEach(({ left, right }, r) => {
        const [before, tunnel, after] = spots[r] ?? [];
        if (!tunnel) return;
        const put = (element, x, y, width, height) => {
          element.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
          element.style.width = `${Math.round(width)}px`;
          element.style.height = `${Math.round(height)}px`;
        };
        const { lx, rx } = inner[r];
        const beside = [inner[r - 1], inner[r + 1]].filter(Boolean);
        const out = crowded && r % 2 === 1;
        put(before, out ? Math.max(2, Math.min(...beside.map((one) => one.lx)) - size - 2) : lx, left.y - size / 2, size, size);
        put(after, out ? Math.min(width - size - 2, Math.max(...beside.map((one) => one.rx)) + size + 2) : rx, right.y - size / 2, size, size);
        put(tunnel, lx + size, left.y - tall / 2, Math.max(44, rx - lx - size), tall - 4);
      });
    },
    /** Shake was asked for too soon: the hand points at the tray. */
    hint() {
      const first = /** @type {HTMLElement|undefined} */ (tray.firstElementChild);
      if (!first) return;
      const box = first.getBoundingClientRect();
      hand.style.left = `${Math.round(box.left + box.width / 2)}px`;
      hand.style.top = `${Math.round(box.top + box.height / 2)}px`;
      node.classList.remove('is-hinting');
      // Read, so that the hand starts its way again.
      void hand.offsetWidth;
      node.classList.add('is-hinting');
      said.textContent = '';
      said.textContent = t('make.needTwo');
    },
    /** Somebody is walking in: the buttons over the ends can still be tapped, but one sees through them. */
    walking(on_) {
      node.classList.toggle('is-walking', on_);
    },
    /** While the doors are closed nothing can be tapped but the way back. */
    busy(on_) {
      node.classList.toggle('is-busy', on_);
      for (const one of [...tray.children, fewer, more, play, shake, place, ...spots.flat()]) {
        /** @type {HTMLButtonElement} */ (one).disabled = on_;
      }
      if (on_) said.textContent = t('make.shaking');
      else if (view) {
        fewer.disabled = !view.canRemove;
        more.disabled = !view.canAdd;
      }
    },
    /** The room the buttons take from the board. */
    insets() {
      const wide = window.getComputedStyle(node).getPropertyValue('--make-sides').trim() === '1';
      const above = top.getBoundingClientRect().bottom;
      if (wide) {
        return { top: 8, bottom: 8, left: tray.getBoundingClientRect().right + 4, right: window.innerWidth - actions.getBoundingClientRect().left + 4 };
      }
      return { top: above + 4, bottom: window.innerHeight - bottom.getBoundingClientRect().top + 4, left: 0, right: 0 };
    },
  };
}
