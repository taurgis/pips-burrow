/**
 * @file The screens before a level: start, map and Pip's hill. The screens and
 * the way back are pips-engine's; what is on them is here.
 */

import './home.css';
import 'pips-engine/ui/update/update.css';
import { createHome as createScreens } from 'pips-engine/ui/home/index.js';
import { registerMessages } from '../../i18n/index.js';
import { createHillScreen } from './hill.js';
import { createMap } from './map.js';
import messages from './messages.js';
import { createStart } from './start.js';

registerMessages('home', messages);

/** @typedef {'start'|'map'|'hill'} ScreenName */

/**
 * @param {HTMLElement} root
 * @param {import('../../contracts.js').HomeCallbacks} callbacks
 * @param {{ hill?: import('./hill.js').HillScreen|null }} [screens] a test passes its own hill
 */
export function createHome(root, callbacks, { hill = createHillScreen } = {}) {
  const home = createScreens(root, callbacks, { start: createStart, map: createMap, more: { name: 'hill', create: hill } });
  // Without a screen for the hill there is no picture either.
  return hill ? home : { ...home, picture: () => () => {} };
}
