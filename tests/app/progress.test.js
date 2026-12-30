/** What the grown-ups corner says about the playing. The page itself is tested in pips-engine. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { progressOf } from '../../src/app/progress.js';
import messages from '../../src/app/progress-messages.js';
import { LOCALES, setLocale } from '../../src/i18n/index.js';
import { LEVELS_PER_PART, PARTS } from '../../src/shared/campaign.js';

setLocale('en');
const levels = (many) => Array.from({ length: many }, (_, i) => i + 1);
const road = (save) => progressOf(save).tiles.find(({ id }) => id === 'road');

test('nothing played: every level still to go, no moments, and the question of this game', () => {
  const { tiles, ask } = progressOf({ solved: [], feats: [] });
  assert.deepEqual(tiles.map(({ id, figure }) => [id, figure]), [['road', '0']]);
  assert.equal(ask.text, messages.en.ask);
});

test('the levels of each place, where the child is now, and the clever moments', () => {
  const save = { solved: levels(25), feats: ['own', 'crowd'] };
  const { tiles } = progressOf(save);
  assert.deepEqual(tiles.map(({ id, figure }) => [id, figure]), [['road', '25'], ['clever', '2']]);
  const { chips } = tiles[1].details[0];
  assert.ok(chips.every((line) => line && !line.includes('.did.') && !line.includes('.for.')), chips.join(' / '));
  // Twenty of the first place and five of the second: a place that was not reached is not listed as missing.
  const rows = road(save).details[0].rows;
  assert.deepEqual(rows.map(({ end, tick, mark }) => [end, tick, Boolean(mark)]), [['20 / 20', true, false], ['5 / 30', false, true]]);
});

test('with everything solved there is no place where the child is now', () => {
  const rows = road({ solved: levels(PARTS.length * LEVELS_PER_PART), feats: [] }).details[0].rows;
  assert.equal(rows.filter((row) => row.mark).length, 0);
  assert.ok(rows.every((row) => row.tick));
});

test('every language has the words about this game', () => {
  for (const { id } of LOCALES) {
    for (const key of Object.keys(messages.en)) assert.ok(messages[id]?.[key], `${id}: ${key}`);
  }
});
