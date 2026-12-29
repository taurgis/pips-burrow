/** The cards over the start screen: today's time is up, and the question after a crash. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { setLocale } from '../../../src/i18n/index.js';
import { createPrompts } from '../../../src/ui/prompts/index.js';
import messages from '../../../src/ui/prompts/messages.js';
import { installDom } from 'pips-engine/testing/fake-dom.js';

function setUp() {
  const document = installDom();
  setLocale('en');
  const seen = { read: [], layers: [] };
  const prompts = createPrompts({
    onReadAloud: (text) => seen.read.push(text),
    canReadAloud: () => true,
    onLayer(kind) {
      seen.layers.push(kind);
      return () => seen.layers.splice(seen.layers.lastIndexOf(kind), 1);
    },
  });
  const all = () => [...document.body.walk()];
  const find = (key) => all().find((node) => node.getAttribute('data-key') === key) ?? null;
  return { prompts, seen, find };
}

test('the cards say this game\u2019s own words', () => {
  const ui = setUp();
  ui.prompts.tired({ onMoreTime() {} });
  ui.find('read-aloud').click();
  assert.deepEqual(ui.seen.read, [messages.en.tired]);
  assert.equal(messages.en.tired, 'Pip is tired. Rest now.');
});

test('Dutch and English have the same texts', () => {
  assert.deepEqual(Object.keys(messages.nl).sort(), Object.keys(messages.en).sort());
  assert.equal(Object.keys(messages).length, 16);
});
