/** The privacy page in a real browser (pips-engine's test kit). */
import { privacyTests } from 'pips-engine/testing/browser/privacy.mjs';
import { passGate, serveGame } from './game.mjs';

const game = serveGame();

privacyTests(game, { name: 'Pip’s Burrow', device: (viewport) => game.open(viewport), gate: passGate });
