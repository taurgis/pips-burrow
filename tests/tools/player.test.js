/** @file The simulated player of the tools gets the numbers of the reference's player. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { graph, player, rng } from '../../docs/reference/rules/graph.mjs';
import { EXAMPLES, LEVELS } from '../../docs/reference/rules/levels.mjs';
import { read, start } from '../../docs/reference/rules/rules.mjs';
import { wins } from '../../tools/levels/player.js';
import { readLevel } from '../../src/shared/hill.js';

/**
 * The reference's check.mjs plays 200 tries, which by itself moves a number by up to seven points;
 * here its player plays 2000.
 */
const TRIES = 2000;

test('wins one and two pushes ahead are within five points of the reference', () => {
  const random = rng(41);
  let compared = 0;
  for (const level of [...LEVELS, ...EXAMPLES]) {
    const hill = read(level);
    const all = graph(hill, start(level));
    // levels 10 and 121 have too many positions for the reference
    if (!all) continue;
    const pushes = level.plan.length;
    for (const ahead of /** @type {(1|2)[]} */ ([1, 2])) {
      let won = 0;
      for (let t = 0; t < TRIES; t += 1) if (player(hill, all, 0, ahead, Math.max(2 * pushes, pushes + 3), random) !== null) won += 1;
      const mine = wins(readLevel(level), pushes, { ahead });
      assert.ok(Math.abs(mine - won / TRIES) <= 0.05, `level ${level.id}, ${ahead} ahead: ${mine} against ${won / TRIES}`);
    }
    compared += 1;
  }
  assert.ok(compared >= 20, `${compared} levels compared`);
});

test('the same hill gives the same number', () => {
  const hill = readLevel(LEVELS[6]);
  assert.equal(wins(hill, 4, { ahead: 1 }), wins(hill, 4, { ahead: 1 }));
});
