/** The card after a level (docs/design.md sections 8 and 9). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { level, open, result, state, turn } from './harness.js';

/** A level on the screen, solved with this. */
function solved(extra = {}, options = {}) {
  const at = open(options);
  at.ui.start(level(7), false, false);
  at.ui.sync(state());
  at.ui.solved(result(extra));
  return at;
}
const card = (at) => at.byClass('play-card');
const keys = (at) => [...card(at).walk()].map((node) => node.getAttribute('data-key')).filter(Boolean);

test('one large Next with a small Again, and the buttons of the level make room', () => {
  const at = solved();
  assert.deepEqual(keys(at), ['replay', 'next']);
  assert.ok(at.find('next').classList.contains('btn--primary'));
  assert.ok(at.find('replay').classList.contains('btn--small'));
  assert.equal(at.byClass('play-bar').hidden, true);
  assert.equal(at.browser.document.activeElement, at.find('next'));
  assert.match(at.words(card(at)), /Everybody is home!/);
  at.find('next').click();
  at.find('replay').click();
  assert.equal(at.called('next').length, 1);
  assert.equal(at.called('again').length, 1);
  assert.deepEqual(at.called('say').at(-1), ['Everybody is home!', 'cheer']);
});

test('another open level is offered small', () => {
  const at = solved({ other: 9 });
  assert.deepEqual(keys(at), ['replay', 'next', 'other']);
  assert.match(at.words(at.find('other')), /Level 9/);
  at.find('other').click();
  assert.equal(at.called('other').length, 1);
});

test('the card stays while a tap ends the party, and the offer goes with it', () => {
  const at = open();
  at.ui.start(level(7), false, true);
  for (let push = 0; push < 14; push += 1) at.ui.turned(turn, false);
  at.ui.partying(true);
  at.ui.solved(result());
  at.ui.partying(false);
  assert.equal(at.byClass('play-bar').hidden, true);
  assert.equal(at.find('offer').hidden, true);
  assert.equal(at.byClass('play-bubble').hidden, true);
});

test('after the last level: the map, the own hills and Pip’s hill, with words of its own', () => {
  const at = solved({ last: true });
  assert.deepEqual(keys(at), ['replay', 'map', 'mine', 'hill']);
  at.find('mine').click();
  at.find('hill').click();
  assert.equal(at.called('mine').length, 1);
  assert.equal(at.called('hill').length, 1);
  assert.match(at.words(card(at)), /The whole journey is done!/);
  at.find('map').click();
  assert.equal(at.called('map').length, 1);
});

test('a break is a nudge: a stretch, and playing goes on', () => {
  const at = solved({ rest: 'break' });
  assert.match(at.words(card(at)), /Stretch and drink some water!/);
  assert.ok(at.find('next'));
});

test('a used-up day: only home, and a grown-up can add time', () => {
  const at = solved({ rest: 'limit', other: 9 });
  assert.deepEqual(keys(at), ['home', 'more-time']);
  assert.match(at.words(card(at)), /Pip is tired/);
  assert.doesNotMatch(at.words(card(at)), /Everybody is home/);
  assert.deepEqual(at.called('say').at(-1), ['Pip is tired. Rest now.', 'tired']);
  at.find('more-time').click();
  assert.equal(at.called('moreTime').length, 1);
  at.called('moreTime')[0][0]();
  assert.deepEqual(keys(at), ['replay', 'next', 'other']);
  assert.match(at.words(card(at)), /Added \d+ minutes/);
  assert.equal(at.browser.document.activeElement, at.find('next'));
});

test('with a voice the lines of the card are read at a tap', () => {
  const at = solved({ rest: 'break' }, { read: true });
  at.find('read-aloud').click();
  assert.deepEqual(at.called('read'), [['Stretch and drink some water!']]);
});

test('the coach may give the card a heading and a line', () => {
  const coach = { line: null, say() {}, solved: () => ({ title: 'play.allDone', line: { key: 'play.lastOne', mood: 'wave' } }) };
  const at = solved({}, { coach: () => coach });
  assert.match(at.words(card(at)), /The whole journey is done!/);
  assert.match(at.words(card(at)), /This one, then we rest\./);
  assert.deepEqual(at.called('say').at(-1), ['This one, then we rest.', 'wave']);
});

test('the board is asked to stay clear of the card: below it upright, beside it on its side', () => {
  const at = solved();
  assert.equal(open().ui.covers(), null);
  const node = card(at);
  const play = at.byClass('play');
  Object.assign(play, { clientWidth: 375, clientHeight: 667 });
  Object.assign(node, { offsetTop: 480, offsetLeft: 8, offsetWidth: 359 });
  assert.deepEqual(at.ui.covers(), { bottom: 187 });
  Object.assign(play, { clientWidth: 1024, clientHeight: 768 });
  Object.assign(node, { offsetTop: 400, offsetLeft: 740, offsetWidth: 272 });
  assert.deepEqual(at.ui.covers(), { right: 284 });
  Object.assign(node, { offsetLeft: 8 });
  assert.deepEqual(at.ui.covers(), { left: 280 });
  // On the smallest phone on its side the card is wider than half the screen.
  Object.assign(play, { clientWidth: 568, clientHeight: 232 });
  Object.assign(node, { offsetTop: 80, offsetLeft: 263, offsetWidth: 295 });
  assert.deepEqual(at.ui.covers(), { right: 305 });
  Object.assign(node, { offsetLeft: 10 });
  assert.deepEqual(at.ui.covers(), { left: 305 });
});
