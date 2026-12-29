/**
 * No picture may wait for a new shader program while a child plays (pips-engine's
 * test kit). Play is tapped at once, as a child does it.
 */
import { programsTests } from 'pips-engine/testing/browser/programs.mjs';
import { LEVELS } from '../../src/levels/index.js';
import { arrived, key, PORTRAIT, serveGame, solve } from './game.mjs';

const game = serveGame();

programsTests(game, {
  levels: LEVELS,
  ids: [1, 12, 60, 150],
  device: (before) => game.open(PORTRAIT, { quality: 'balanced', solved: before }),
  async enter(page, id) {
    await page.tap(key('play'));
    await arrived(page, id);
  },
  async play(page, level) {
    await solve(page, level);
    await page.waitForSelector('.play-card', { timeout: 60_000 });
  },
});
