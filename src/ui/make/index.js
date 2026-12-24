/**
 * @file Making a hill of one's own: the list of six and the maker over the board
 * (docs/design.md section 9). `app/make.js` says what is on them.
 */

import './make.css';
import { registerMessages } from '../../i18n/index.js';
import { createList } from './list.js';
import { createMaker } from './maker.js';
import messages from './messages.js';

registerMessages('make', messages);

/** Which drawing a letter of a hill gets. */
const KINDS = { r: 'rabbit', m: 'mole', h: 'hedgehog', t: 'toad', o: 'otter', d: 'shelduck', b: 'bat', '*': 'mouse', '#': 'badger' };
export const kindOf = (/** @type {string} */ letter) => KINDS[letter] ?? null;

/** @param {HTMLElement} root */
export function createMakeUi(root) {
  /** @type {{ node: HTMLElement }|null} */
  let shown = null;

  function close() {
    shown?.node.remove();
    shown = null;
  }

  function show(screen) {
    close();
    shown = screen;
    root.append(screen.node);
    return screen;
  }

  return {
    /** @param {Parameters<typeof createList>[0]} on */
    list: (on) => show(createList(on, kindOf)),
    /** @param {Parameters<typeof createMaker>[0]} on */
    maker: (on) => show(createMaker(on)),
    close,
  };
}
