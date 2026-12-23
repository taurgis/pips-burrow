/**
 * @file Wiring only: build every module and connect the screens. A0's first
 * push: there is nothing to connect yet.
 */

import './polyfills.js';

// public/unsupported.js sets the flag on a browser that cannot run the game.
if (!window.__PIP_UNSUPPORTED__) document.getElementById('loading')?.classList.add('is-done');
