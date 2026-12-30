/**
 * @file The settings, the language picker and the grown-ups corner (pips-engine),
 * with this game's words and look.
 */

import './settings.css';
import '../base/dialog.js';
import '../base/gate.js';
import 'pips-engine/ui/settings/volume.css';
import './corner.css';
import 'pips-engine/ui/settings/progress.css';
import { registerMessages } from '../../i18n/index.js';
import { createSettings as shared } from 'pips-engine/ui/settings/index.js';
import messages from './messages.js';

registerMessages('settings', messages);

/** On a low screen the tabs fill the card: what a tab opens comes up into view. */
function showHeading(card, body) {
  const heading = /** @type {HTMLElement|null} */ (body.querySelector('.settings-part'));
  if (heading && heading.offsetTop > card.scrollTop + card.clientHeight - 80) card.scrollTop = heading.offsetTop - 8;
}

/**
 * @param {Parameters<typeof shared>[0]} root
 * @param {Parameters<typeof shared>[1]} callbacks
 * @returns {ReturnType<typeof shared>}
 */
export const createSettings = (root, callbacks) => shared(root, callbacks, { partShown: showHeading, extraClear: true });
