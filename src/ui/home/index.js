/**
 * @file The screens before a level: start, map and, from package R1 on, Pip's
 * hill. The map and the hill lie on the device's back button, which leads to the
 * start screen.
 */

import './home.css';
import { registerMessages, t } from '../../i18n/index.js';
import { isDialogOpen } from '../base/dialog.js';
import { el } from '../base/dom.js';
import { icon } from '../base/icons.js';
import { createHillScreen } from './hill.js';
import { createMap } from './map.js';
import messages from './messages.js';
import { createStageHost } from './stage.js';
import { createStart } from './start.js';

registerMessages('home', messages);

/** @typedef {'start'|'map'|'hill'} ScreenName */

/**
 * @param {HTMLElement} root
 * @param {import('../../contracts.js').HomeCallbacks} callbacks
 * @param {{ hill?: import('./hill.js').HillScreen|null }} [screens] a test passes its own hill
 */
export function createHome(root, callbacks, { hill = createHillScreen } = {}) {
  const stage = createStageHost(callbacks.createStage, callbacks.onSettled);
  let screen = null;
  /** @type {ScreenName|null} */
  let showing = null;
  let leaveLayer = null;

  function clear() {
    screen?.close?.();
    stage.stop();
    screen?.node.remove();
    screen = null;
    showing = null;
  }

  function leave() {
    leaveLayer?.();
    leaveLayer = null;
  }

  function backButton(from) {
    return el('button', {
      class: 'btn home-back', 'data-key': 'back', 'aria-label': t('home.back'),
      // A screen with a page of its own goes back to itself first.
      onClick: () => {
        callbacks.onSfx('button');
        if (!screen.back?.()) open('start', from);
      },
    }, [icon('back', 'home')]);
  }

  /** @param {ScreenName} [name] @param {ScreenName|null} [from] the screen that was left */
  function open(name = 'start', from = null) {
    // Without a screen for the hill there is only the start screen to show.
    if (name === 'hill' && !hill) name = 'start';
    clear();
    if (name === 'start') leave();
    else if (!leaveLayer) {
      leaveLayer = callbacks.onLayer(name, () => {
        leaveLayer = null;
        open('start', name);
      });
    }

    if (name === 'map') screen = createMap({ callbacks, back: backButton(name) });
    else if (name === 'hill') screen = hill({ callbacks, back: backButton(name), stage });
    else screen = createStart({ callbacks, go: open, hasHill: Boolean(hill), stage, from });
    root.append(screen.node);
    showing = name;
    const focus = screen.draw();
    // The map has no figures of its own: nothing to wait for.
    if (name === 'map') stage.none();
    // Behind a dialog the focus stays where it is.
    if (!isDialogOpen()) focus.focus({ preventScroll: true });
  }

  return {
    open,
    /**
     * The picture on the card at the end of a part, in the one canvas of these
     * screens: nothing until there is a hill to show.
     * @param {HTMLElement} parent already on the page
     * @param {(view: import('../../contracts.js').StageView) => void} setup
     * @param {'auto'|import('../../contracts.js').QualityPreset} [quality]
     * @returns {() => void} takes it away
     */
    picture(parent, setup, quality) {
      if (!hill) return () => {};
      stage.mount(parent, setup, quality);
      return () => stage.stop();
    },
    /**
     * The card at the end of a part while there is no hill to move into: Pip
     * before his little hill with the newcomer beside him, as the start screen
     * shows them from now on.
     * @param {HTMLElement} parent already on the page
     * @param {import('../../contracts.js').PlaceName} place @param {string[]} guests
     * @param {'auto'|import('../../contracts.js').QualityPreset} [quality]
     * @returns {(() => void) | null} takes it away; null when there is a hill
     */
    beside(parent, place, guests, quality) {
      if (hill) return null;
      stage.mount(parent, (view) => view.showPip(place, guests), quality);
      return () => stage.stop();
    },
    /** Draw again, after a choice or a new save. Where the child is on the other screens stays. */
    refresh() {
      if (showing === 'start') open('start');
    },
    close() {
      leave();
      clear();
    },
  };
}
