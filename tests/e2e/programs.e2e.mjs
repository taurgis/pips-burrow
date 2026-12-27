/**
 * No picture may wait for a new shader program while a child plays: making one
 * holds up the screen, on an old tablet for a visible moment. Play is tapped at
 * once, as a child does it. Counted is every program that the browser links for
 * the board after the level is on the screen and then draws with, up to and
 * behind its end card. What is only made ahead for the next level is not drawn
 * with yet. The quality is fixed: a step down, which a slow runner brings about
 * by itself, takes the shadows away and needs other programs.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS } from '../../src/levels/index.js';
import { arrived, key, PORTRAIT, resume, serveGame, solve } from './game.mjs';

const game = serveGame();

for (const id of [1, 12, 60, 150]) {
  test(`level ${id} makes no program while it is played`, { timeout: 240_000 }, async () => {
    const before = LEVELS.filter((level) => level.id < id).map((level) => level.id);
    const { context, page, problems } = await game.open(PORTRAIT);
    await page.addInitScript(() => {
      window.__links = 0;
      window.__waited = 0;
      window.__fresh = null;
      const gl = window.WebGL2RenderingContext.prototype;
      const { linkProgram, useProgram } = gl;
      gl.linkProgram = function counted(program) {
        if (this.canvas.id === 'scene') {
          window.__links += 1;
          window.__fresh?.add(program);
        }
        return linkProgram.call(this, program);
      };
      gl.useProgram = function watched(program) {
        if (window.__fresh?.delete(program)) window.__waited += 1;
        return useProgram.call(this, program);
      };
    });
    await resume(page, before, { quality: 'balanced' });
    await page.tap(key('play'));
    await arrived(page, id);
    assert.ok(await page.evaluate(() => window.__links) > 0, 'the programs of the level were counted');
    await page.evaluate(() => { window.__fresh = new Set(); });
    await solve(page, LEVELS[id - 1]);
    await page.waitForSelector('.play-card', { timeout: 60_000 });
    // The family celebrates behind the end card.
    await page.waitForTimeout(1500);
    assert.equal(await page.evaluate(() => window.__waited), 0, 'programs a picture waited for');
    assert.deepEqual(problems, []);
    await context.close();
  });
}
