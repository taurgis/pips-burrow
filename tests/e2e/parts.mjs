/**
 * The later parts in the built game, one file for each place (`patch.e2e.mjs`
 * and so on): in every part the level that shows something, the hardest one and
 * the party are played by tapping their plans, and the card of the part follows.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS } from '../../src/levels/index.js';
import { LEVELS_PER_PART, levelAt } from '../../src/shared/campaign.js';
import { key, resume, rush, serveGame, shot, solved } from './game.mjs';

const PHONE = { width: 375, height: 667 };

/** All level numbers below this one. */
export const before = (id) => Array.from({ length: id - 1 }, (_, i) => i + 1);

/** @param {readonly number[]} parts the parts of one place */
export function playParts(parts) {
  const game = serveGame();
  for (const part of parts) {
    test(`part ${part}: what it shows, its hardest level and its party`, { timeout: 600_000 }, async () => {
      const { context, page, problems } = await game.open(PHONE);
      for (const n of [1, LEVELS_PER_PART - 1, LEVELS_PER_PART]) {
        const level = LEVELS[levelAt(part, n) - 1];
        const party = n === LEVELS_PER_PART;
        // Play opens the first unsolved level after the highest one solved; after
        // the hardest one, Next opens the party.
        if (!party) await resume(page, before(level.id));
        await page.tap(key(party ? 'next' : 'play'));
        await rush(page, level);
        await page.waitForSelector(party ? '.play-card--part .play-picture canvas' : key('replay'));
        await shot(page, `part-${part}-${level.id}`);
      }
      assert.deepEqual(await solved(page), before(levelAt(part + 1, 1)));
      assert.deepEqual(problems, []);
      await context.close();
    });
  }
}
