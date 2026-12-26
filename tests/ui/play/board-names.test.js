/** What the buttons over the hill are called (ui/play/board-names.js). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { LOCALE_IDS, setLocale, t } from '../../../src/i18n/index.js';
import { LEVELS } from '../../../src/levels/index.js';
import { createSession } from '../../../src/core/session.js';
import { boardStops } from '../../../src/ui/play/board-names.js';
import messages from '../../../src/ui/play/board-messages.js';

const at = () => ({ x: 0, y: 0 });
const stopsOf = (level, { chosen = 0 } = {}) => {
  const { hill, state, right } = createSession(level);
  return boardStops({ hill, state, right, chosen, at });
};
const names = (level, more) => stopsOf(level, more).map((stop) => stop.name);
const level = (over) => ({ id: 900, place: 'meadow', rows: ['rpr', 'mmm'], out: 'r', plan: [], ...over });

test('a name says where, then who is there, in reading order', () => {
  setLocale('en');
  assert.deepEqual(names(level()), [
    'Tunnel 1, left: rabbit, Pip, rabbit',
    'Tunnel 1, right: rabbit, Pip, rabbit',
    'Tunnel 2, left: mole, mole, mole. Lamp on',
    'Tunnel 2, right: mole, mole, mole. Lamp on',
    'Outside: rabbit. Goes in next',
  ]);
  setLocale('nl');
  assert.equal(names(level())[0], 'Tunnel 1, links: konijn, Pip, konijn');
});

test('every place that can be tapped has an id of its own that stays', () => {
  const ids = stopsOf(level()).map((stop) => stop.id);
  assert.deepEqual(ids, ['way-0-0', 'way-0-1', 'way-1-0', 'way-1-1', 'out-0']);
});

test('a closed end gets no button, and the other side says so', () => {
  setLocale('en');
  const found = names(level({ ends: ['<', ''] }));
  assert.equal(found[0], 'Tunnel 1, right: rabbit, Pip, rabbit. No way in: left');
  assert.equal(found.length, 4);
});

test('a ladder has a top and a bottom, and a sign is named', () => {
  setLocale('en');
  const found = names(level({ shafts: [0], signs: ['m', ''] }));
  assert.match(found[0], /^Tunnel 1, left: rabbit, Pip, rabbit\. Sign: mole$/);
  assert.ok(found.includes('Ladder 1, top: rabbit, mole'));
  assert.ok(found.includes('Ladder 1, bottom: rabbit, mole'));
});

test('two outside say who goes next, a queue says who is first', () => {
  setLocale('en');
  const two = level({ out: 'rp' });
  assert.deepEqual(names(two).slice(-2), ['Outside: rabbit. Goes in next', 'Outside: Pip. Press to go first']);
  assert.deepEqual(names(two, { chosen: 1 }).slice(-2), ['Outside: rabbit. Press to go first', 'Outside: Pip. Goes in next']);
  assert.deepEqual(names(level({ out: 'rp', queue: true })).slice(-2), ['Outside, in front: rabbit', 'Outside, behind: Pip']);
  assert.equal(names(level({ rows: ['rrr', 'mmm'], out: 'p' })).at(-1), 'Outside: Pip. Goes in next. Press for help');
});

test('every level has names in every language, with nothing left unfilled', () => {
  const same = Object.keys(messages.nl).sort();
  for (const locale of LOCALE_IDS) {
    setLocale(locale);
    assert.deepEqual(Object.keys(messages[locale]).sort(), same, locale);
    assert.deepEqual(Object.keys(messages[locale].animal).sort(), Object.keys(messages.nl.animal).sort(), locale);
    assert.notEqual(t('board.board'), 'board.board');
    for (const one of LEVELS) {
      for (const name of names(one)) assert.doesNotMatch(name, /[{}]|board\./, `${locale} level ${one.id}: ${name}`);
    }
  }
  setLocale('nl');
});
