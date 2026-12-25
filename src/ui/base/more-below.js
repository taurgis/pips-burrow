/**
 * @file A sign that a dialog goes on below its foot: a soft edge with an arrow
 * over it. A phone or tablet draws no scroll bar, so a card that ends between
 * two rows looks whole.
 */

import { iconMarkup } from './icons.js';

/** This little left below the foot is not worth a sign, in CSS px. */
const WORTH = 12;

/**
 * Lay the sign over the foot of `card`, in `overlay`, while there is more to
 * scroll to. Without a real page (the tests' stand-in) nothing happens.
 *
 * @param {HTMLElement} overlay what holds the card, and the sign over it
 * @param {HTMLElement} card what scrolls
 * @param {Document} doc
 * @returns {() => void} stop watching
 */
export function signMoreBelow(overlay, card, doc) {
  const win = doc.defaultView;
  if (!win?.requestAnimationFrame) return () => {};
  const sign = doc.createElement('div');
  sign.className = 'modal-more';
  sign.setAttribute('aria-hidden', 'true');
  sign.innerHTML = iconMarkup('chevronDown');
  sign.hidden = true;
  overlay.appendChild(sign);

  let frame = 0;
  function look() {
    frame = 0;
    sign.hidden = card.scrollHeight - card.clientHeight - card.scrollTop <= WORTH;
    if (sign.hidden) return;
    // By offsets, not by the box on screen: the card may still be growing into place.
    sign.style.left = `${card.offsetLeft + card.clientLeft}px`;
    sign.style.width = `${card.clientWidth}px`;
    sign.style.top = `${card.offsetTop + card.clientTop + card.clientHeight - sign.offsetHeight}px`;
  }
  const soon = () => {
    if (!frame) frame = win.requestAnimationFrame(look);
  };

  // A dialog draws itself again when it is used: after a tap or a key, and after a
  // page was scrolled back to its top.
  for (const type of ['scroll', 'click', 'keyup']) card.addEventListener(type, soon, { passive: true });
  win.addEventListener('resize', soon);
  doc.fonts?.ready.then(soon);
  // What the opener puts in the card is there by the next frame.
  soon();

  return () => {
    win.removeEventListener('resize', soon);
    if (frame) win.cancelAnimationFrame(frame);
  };
}
