/**
 * @file My hills: six places for hills of the child's own. A hill shows who lives in it; an emptied
 * one can be put back until the child leaves.
 */

import { t } from '../../i18n/index.js';
import { el } from '../base/dom.js';
import { picture, sign } from './art.js';

/** A hill as it could be, in the first empty place: it shows what goes on here. */
const SKETCH = /** @type {import('../../contracts.js').OwnHill} */ (
  { rows: ['.rr.', 'mmm.', '.tt.'], place: 'meadow', shakes: 0, changed: 0 });

/**
 * @param {Object} on
 * @param {() => void} on.back
 * @param {(slot: number) => void} on.open
 * @param {(slot: number) => void} on.empty
 * @param {(slot: number) => void} on.restore
 * @param {(letter: string) => any} kindOf which drawing a letter of a row gets
 */
export function createList(on, kindOf) {
  const back = el('button', { class: 'btn make-round', 'data-key': 'back', 'aria-label': t('make.back'), onClick: on.back }, [sign('back')]);
  const grid = el('div', { class: 'make-grid' });
  const node = el('main', { class: 'make make-list' }, [el('header', { class: 'make-head' }, [back, el('h1', { text: t('make.title') })]), grid]);

  function tile(hill, slot, taken, invites) {
    const n = slot + 1;
    const open = el('button', {
      class: `btn make-hill${hill ? '' : ' make-hill--new'}${invites ? ' make-hill--first' : ''}`, 'data-key': `hill-${n}`,
      'aria-label': hill ? t('make.hill', { n }) : `${t('make.newHill')} ${n}`, onClick: () => on.open(slot),
    }, hill ? [picture(hill, kindOf)] : [...invites ? [picture(SKETCH, kindOf)] : [], sign('plus')]);
    const below = [];
    if (hill) {
      below.push(el('button', {
        class: 'btn make-under', 'data-key': `empty-${n}`, 'aria-label': t('make.empty', { n }), onClick: () => on.empty(slot),
      }, [sign('bin')]));
    } else if (taken) {
      below.push(el('button', { class: 'btn make-under', 'data-key': `restore-${n}`, onClick: () => on.restore(slot) },
        [sign('undo'), el('span', { text: t('make.restore') })]));
    }
    return el('div', { class: 'make-tile' }, [open, ...below]);
  }

  return {
    node,
    /** @param {(import('../../contracts.js').OwnHill|null)[]} hills @param {Set<number>} taken emptied in this visit */
    show(hills, taken) {
      const free = hills.findIndex((hill) => !hill);
      grid.replaceChildren(...hills.map((hill, slot) => tile(hill, slot, taken.has(slot), slot === free)));
    },
    /** @returns {HTMLElement} what takes the focus */
    first: (slot = 0) => /** @type {HTMLElement} */ (grid.children[slot]?.firstElementChild ?? back),
  };
}
