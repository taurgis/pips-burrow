/** Pip's words for the bend and two rooms, on the examples of the reference. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LOCALE_IDS, setLocale, t } from '../../../src/i18n/index.js';
import '../../../src/ui/play/index.js';
import { IDEAS } from '../../../src/ui/play/ideas/index.js';
import { readLevel } from '../../../src/shared/hill.js';
import { EXAMPLES } from '../../../docs/reference/rules/levels.mjs';
import { installBrowser } from 'pips-engine/testing/fake-browser.js';
import { visit } from './coach-harness.js';
import { wordCount } from './words.js';

installBrowser();
const bent = EXAMPLES.find((level) => level.lesson?.idea === 'bend');
const roomed = EXAMPLES.find((level) => level.lesson?.idea === 'rooms');
const named = (name) => IDEAS.find((idea) => idea.name === name);

test('each idea speaks only for its own levels, at most six words, and never blames', () => {
  for (const [name, level] of [['bend', bent], ['rooms', roomed]]) {
    const idea = named(name);
    assert.ok(idea.uses(level));
    assert.equal(idea.uses(/** @type {any} */ ({})), false);
    assert.deepEqual(Object.keys(idea.messages).sort(), [...LOCALE_IDS].sort());
    assert.deepEqual(Object.keys(idea.messages.nl).sort(), Object.keys(idea.messages.en).sort());
    for (const lines of Object.values(idea.messages)) {
      for (const line of Object.values(lines)) {
        assert.ok(wordCount(line) <= 6, line);
        assert.doesNotMatch(line, /fout|wrong way|\bmis\b|bijna|almost/i);
      }
    }
  }
});

test('the first level of an idea: its words at the start, for a child that waits and on the card', () => {
  for (const [level, say, waiting, win] of [
    [bent, 'In at the top, out below!', 'These two are one long tunnel.', 'Nicely round the bend!'],
    [roomed, 'Here they live left and right.', 'One family left, another right.', 'Each room is full!'],
  ]) {
    const at = visit(level);
    assert.equal(at.words(), say);
    at.wait(9);
    assert.equal(at.words(), waiting, `level ${level.id}`);
    // the bend's example starts in the other tunnel: no hand beside words about the long one
    if (level === roomed) assert.deepEqual(at.hand(), { push: level.plan[0] });
    else assert.ok(!at.hand(), `${at.hand()}`);
    assert.equal(at.given.length, 0, 'no help yet');
    const card = at.coach.solved({ isNew: true });
    setLocale('en');
    assert.equal(t(card.line.key), win);
  }
});

test('the first step of help on the bend says that the two tunnels are one', () => {
  const at = visit(bent, { isNew: false });
  const bend = readLevel(bent).ways.findIndex((way) => way.kind === 'bend');
  const { help } = named('bend');
  assert.deepEqual(help({ step: 1, way: bend }, bent), { key: 'help' });
  assert.equal(help({ step: 1, way: 1 - bend }, bent), null);
  assert.equal(help({ step: 2, push: { way: bend, side: 0 } }, bent), null);
  assert.equal(help({ back: true }, bent), null);
  at.coach.askPip();
  assert.ok(at.given.length === 1);
});

test('the hand shows the first push when it goes round the bend', () => {
  const way = readLevel(bent).ways.findIndex((one) => one.kind === 'bend');
  const first = { way, side: 0 };
  assert.deepEqual(named('bend').waiting({ ...bent, plan: [first] }), { key: 'waiting', hand: { push: first } });
});
