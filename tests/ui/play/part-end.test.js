/** The two lasting rewards (docs/design.md sections 8 and 9): a finished part of ten, and a treasure. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { level, open, result, state } from './harness.js';

const tick = () => new Promise((resolve) => queueMicrotask(resolve));

/** A level on the screen, solved with this; `shown` is what the stage was asked to show. */
function solved(extra = {}) {
  const shown = [];
  let stopped = 0;
  const at = open({
    showPart: (parent, part, everyone) => {
      shown.push([parent.className, part, everyone]);
      return () => { stopped += 1; };
    },
  });
  at.ui.start(level(10), false, false);
  at.ui.sync(state());
  at.ui.solved(result(extra));
  return { ...at, shown, stopped: () => stopped };
}
const card = (at) => at.byClass('play-card');
const keys = (at) => [...card(at).walk()].map((node) => node.getAttribute('data-key')).filter(Boolean);
/** A button of the card; the top row has one for home too. */
const button = (at, key) => [...card(at).walk()].find((node) => node.getAttribute('data-key') === key) ?? null;

test('a finished part shows its guest and two ways on, neither made more of than the other', async () => {
  const at = solved({ earned: { part: 1 } });
  await tick();
  assert.deepEqual(at.shown, [['play-picture', 1, false]]);
  assert.match(at.words(card(at)), /New in Pip’s hill!/);
  assert.match(at.words(card(at)), /The bumblebee/);
  assert.deepEqual(keys(at), ['home', 'next']);
  assert.equal(button(at, 'home').className, button(at, 'next').className);
  button(at, 'home').click();
  assert.equal(at.called('home').length, 1);
  button(at, 'next').click();
  assert.equal(at.called('next').length, 1);
  at.ui.close();
  assert.equal(at.stopped(), 1, 'the picture goes with the card');
});

test('a card that goes before its picture is there shows none', async () => {
  const at = solved({ earned: { part: 1 } });
  at.ui.close();
  await tick();
  assert.deepEqual(at.shown, []);
});

test('after the last part the whole hill is there, with the ways home, to the map and to both hills', async () => {
  const at = solved({ earned: { part: 20 }, last: true });
  await tick();
  assert.deepEqual(at.shown[0].slice(1), [20, true]);
  assert.match(at.words(card(at)), /Everybody lives with Pip now!/);
  assert.deepEqual(keys(at), ['home', 'map', 'mine', 'hill']);
  button(at, 'mine').click();
  button(at, 'hill').click();
  assert.equal(at.called('mine').length, 1);
  assert.equal(at.called('hill').length, 1);
});

test('with the day used up there is the guest and the way home', async () => {
  const at = solved({ earned: { part: 1 }, rest: 'limit' });
  await tick();
  assert.equal(at.shown.length, 1);
  assert.equal(button(at, 'next'), null);
  assert.ok(button(at, 'home'));
  button(at, 'more-time').click();
  at.called('moreTime')[0][0]();
  assert.ok(button(at, 'next'));
});

test('a treasure shows itself with what the child did, on the ordinary card', () => {
  const at = solved({ earned: { feat: 'own' } });
  assert.match(at.words(card(at)), /A treasure for the hill!/);
  assert.match(at.words(card(at)), /You did it your own way!/);
  assert.ok([...card(at).walk()].some((node) => /treasure-art--own/.test(node.getAttribute('class') ?? '')));
  assert.deepEqual(keys(at), ['replay', 'next']);
  assert.deepEqual(at.shown, []);
});

test('an ordinary level gives nothing: no treasure, no guest, no count', () => {
  const at = solved({ earned: null });
  assert.doesNotMatch(at.words(card(at)), /treasure|hill|\d+\s*\/\s*\d+/i);
  assert.deepEqual(at.shown, []);
});
