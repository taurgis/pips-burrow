/** @file `find` and `around`: what they give passes, the same seed gives the same, a drawing stays. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { check, failed, report } from '../../tools/levels/check.js';
import { climb } from '../../tools/levels/climb.js';
import { find } from '../../tools/levels/find.js';
import { formatFile } from '../../tools/levels/format.js';
import { toolIdeasOf } from '../../tools/levels/ideas/index.js';
import { repaired } from '../../tools/levels/make.js';
import { sheetOf, stepsOf } from '../../tools/levels/picture.js';
import { rng } from '../../tools/levels/rng.js';

test('the same number of the same seed is the same hill', () => {
  const one = climb({ id: 37 }, 1, 3, []);
  const two = climb({ id: 37 }, 1, 3, []);
  assert.deepEqual(two.result?.level, one.result?.level);
  assert.equal(two.score, one.score);
});

test('a find passes the check and uses what was asked', async () => {
  // the time is no part of this: a small hill is found long before it runs out, however slow the machine
  const { found } = await find({ id: 33, ideas: ['shaft'] }, { others: [], count: 2, seconds: 600, workers: 2 });
  assert.equal(found.length, 2);
  for (const tried of found) {
    const level = /** @type {any} */ (tried.result).level;
    assert.deepEqual(failed(check([level])).flatMap(report), []);
    assert.deepEqual(toolIdeasOf(level).map((idea) => idea.name), ['shaft']);
  }
});

test('the first level of the little ones, the rooms and the queue is a show like any other', async () => {
  for (const [id, idea] of /** @type {[number, string][]} */ ([[111, 'nests'], [151, 'rooms'], [161, 'queue']])) {
    const { found } = await find({ id, ideas: [idea] }, { others: [], seconds: 600, workers: 2 });
    assert.equal(found.length, 1, idea);
    const { level } = /** @type {any} */ (found[0].result);
    assert.deepEqual(failed(check([level])).flatMap(report), []);
    assert.equal(level.excuse, undefined);
    assert.ok(level.rows.join('').includes('p'), 'Pip starts inside');
  }
});

test('around keeps who is decided', async () => {
  const drawing = { id: 27, rows: ['.rh.', '?mm?', '?r??'], ideas: ['uneven'] };
  const { found } = await find({ id: 27, drawing }, { others: [], seconds: 600, workers: 2 });
  assert.equal(found.length, 1);
  const { rows } = /** @type {any} */ (found[0].result).level;
  rows.forEach((/** @type {string} */ row, /** @type {number} */ r) => {
    [...drawing.rows[r]].forEach((letter, x) => {
      if (letter !== '?') assert.equal(row[x], letter, `row ${r}, column ${x}`);
    });
  });
});

test('a level is written as code, and drawn', async () => {
  const level = /** @type {any} */ (climb({ id: 93, ideas: ['two'] }, 1, 0, []).result).level;
  const code = formatFile([level], ['a comment']);
  const module = await import(`data:text/javascript,${encodeURIComponent(code)}`);
  assert.deepEqual(module.LEVELS, [level]);
  for (const svg of [stepsOf(level), stepsOf(level, { bare: true }), sheetOf([level], { captions: [['a', 'b']] })]) {
    assert.match(svg, /^<svg [^]*<\/svg>\n$/);
    assert.doesNotMatch(svg, /NaN|undefined/);
  }
});

test('a drawing whose count cannot work is repaired', () => {
  // five moles in two tunnels of three places: one of them has to give way
  const drawing = { id: 27, rows: ['mmm', 'mm?'] };
  const fit = repaired({ id: 27, drawing }, rng(1));
  assert.ok(fit);
  assert.ok(fit.opened.length > 0 && fit.opened.every((letter) => letter === 'm'), fit.opened.join());
});
