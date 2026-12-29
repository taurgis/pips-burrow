/** docs/onboarding.md section 4, row by row, and the words of section 2. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LOCALE_IDS, setLocale, t } from '../../../src/i18n/index.js';
import '../../../src/ui/play/index.js';
import { openDialog } from '../../../src/ui/base/dialog.js';
import { installBrowser } from 'pips-engine/testing/fake-browser.js';
import { visit } from './coach-harness.js';
import { wordCount } from './words.js';

/** Level 7 is won by four pushes, so a child wanders after sixteen. To and fro on one side of the
 *  lower tunnel undoes itself, which is play; the same side again and again goes round. */
const LEFT = /** @type {[number, number]} */ ([0, 0]);
const RIGHT = /** @type {[number, number]} */ ([0, 1]);
const LOW = /** @type {[number, number]} */ ([1, 0]);

test('solved without help in at most three times the fewest pushes: its idea counts one more', () => {
  const at = visit(2);
  at.solve();
  assert.equal(at.saved.home, 1);
  const again = visit(2, { known: { home: 9 } });
  again.solve();
  assert.equal(again.saved.home, 9, 'never more than 9');
});

test('a level with help does not count, also with help that came by itself', () => {
  const tapped = visit(4);
  tapped.coach.askPip();
  tapped.solve();
  assert.equal(tapped.saved.home, undefined);
  const waited = visit(4);
  waited.wait(8.5);
  waited.solve();
  assert.equal(waited.saved.home, undefined);
});

test('a level that was kept over a reload shows no hand for the first push and does not count', () => {
  const at = visit(2, { isNew: true, resumed: true });
  assert.equal(at.hand(), null);
  at.solve();
  assert.equal(at.saved.home, undefined);
});

test('nor one that took more than three times the fewest pushes', () => {
  const at = visit(2);
  for (let i = 0; i < 5; i += 1) {
    at.push(LEFT);
    at.push(RIGHT);
  }
  at.solve();
  assert.equal(at.saved.home, undefined);
});

test('the same position for the third time: step 1 by itself, once, and the idea counts one less', () => {
  const at = visit(7, { known: { side: 1 } });
  // The same end of one tunnel comes round: the third time the position is the one of the start.
  for (let i = 0; i < 12 && !at.given.length; i += 1) {
    at.push(LOW);
    at.wait(2);
  }
  assert.deepEqual(at.steps(), [1]);
  assert.equal(at.saved.side, 0);
  assert.match(at.words(), /Look at this tunnel|wandered far/);
});

test('four times the fewest pushes is wandering too', () => {
  const at = visit(7);
  const ways = [[0, 0], [1, 0], [0, 0], [1, 1]];
  for (let i = 0; i < 15; i += 1) at.push(/** @type {[number, number]} */ (ways[i % 4]));
  // Sixteen pushes on a level of four.
  const before = at.given.length;
  at.push(LOW);
  at.wait(2);
  assert.ok(at.given.length >= Math.max(1, before), 'help has come');
  assert.equal(at.saved.side, 0);
});

test('six pushes more: step 2; after that the button pulses, and step 3 only comes at a tap', () => {
  const at = visit(7);
  for (let i = 0; i < 40; i += 1) {
    at.push(/** @type {[number, number]} */ ([i % 7 < 4 ? 0 : 1, i % 3 ? 0 : 1]));
    at.wait(2);
    if (at.session.solved) break;
  }
  assert.ok(!at.steps().includes(3), 'never unasked');
  assert.ok(at.steps().includes(2), 'the second step came');
  assert.equal(at.coach.pulse, 'help');
  assert.equal(at.saved.side, 0, 'once a level');
  const pushes = at.session.turns;
  for (let i = 0; i < 3 && at.session.turns === pushes; i += 1) {
    at.coach.askPip();
    at.wait(0.2);
  }
  assert.equal(at.steps().at(-1), 3, 'a tap gives the next step');
  assert.equal(at.session.turns, pushes + 1, 'and the third one is a push');
});

test('a tap on the help button always gives the next step', () => {
  const at = visit(7);
  at.coach.askPip();
  assert.equal(at.words(), 'Look at this tunnel.');
  at.coach.askPip();
  assert.equal(at.words(), 'From this side!');
  at.coach.askPip();
  assert.equal(at.words(), 'Look, I’ll show you.');
  assert.deepEqual(at.steps(), [1, 2, 3]);
});

test('to and fro twice is play: nothing happens for ten pushes', () => {
  const at = visit(7);
  for (const push of [LEFT, RIGHT, LEFT, RIGHT]) at.push(push);
  for (let i = 0; i < 10; i += 1) at.push(i % 2 ? RIGHT : LEFT);
  at.wait(2);
  assert.deepEqual(at.steps(), []);
  assert.equal(at.saved.side, undefined);
});

test('three pushes without a look, twice, while looking is fresh: the finger that rests is shown once', () => {
  const at = visit(7);
  const ways = [LOW, LEFT, [1, 1], LOW, RIGHT, LOW];
  for (const push of ways) at.push(/** @type {[number, number]} */ (push));
  assert.equal(at.hands.filter((hand) => hand?.rest).length, 0, 'not before the next push');
  const before = at.words();
  at.push(LEFT);
  assert.equal(at.hand()?.rest, true);
  assert.ok('push' in at.hand(), 'on a way in');
  assert.ok(!/finger/i.test(at.words()) && !/finger/i.test(before), 'never in words');
  at.wait(5);
  assert.equal(at.hand(), null, 'and it goes by itself');
  for (let i = 0; i < 12; i += 1) at.push(i % 3 === 0 ? LEFT : LOW);
  assert.equal(at.hands.filter((hand) => hand?.rest).length, 1, 'once');
});

test('the ring of the keys or of a button that lets go is not a finger that slid away', () => {
  const at = visit(1);
  at.hold(LEFT, 0.6);
  const preview = at.words();
  // On to the next button, and then away from the hill: Pip says nothing about letting go.
  at.coach.held(null, true);
  at.hold(LEFT, 0.6);
  assert.equal(at.words(), preview);
  at.coach.held(null, true);
  at.wait(0.1);
  assert.equal(at.words(), preview);
  // A finger that slides away still hears it.
  at.hold(LEFT, 0.6);
  at.away();
  assert.notEqual(at.words(), preview);
});

test('a child that looks is not reminded', () => {
  const at = visit(7);
  for (const push of [LOW, LEFT, [1, 1], LOW, RIGHT, LOW, LEFT]) {
    at.hold(/** @type {[number, number]} */ (push), 0.6);
    at.coach.held(null);
    at.push(/** @type {[number, number]} */ (push));
  }
  assert.equal(at.hands.filter((hand) => hand?.rest).length, 0);
});

test('nobody touches the screen: a fresh idea gets step 1 after 8 seconds and step 2 after 16 more', () => {
  const at = visit(7);
  at.wait(7.8);
  assert.deepEqual(at.steps(), []);
  at.wait(0.4);
  assert.deepEqual(at.steps(), [1]);
  at.wait(15.6);
  assert.deepEqual(at.steps(), [1]);
  at.wait(0.6);
  assert.deepEqual(at.steps(), [1, 2]);
  at.wait(120);
  assert.deepEqual(at.steps(), [1, 2], 'and no more than that');
});

test('a known idea gets only step 1, after 30 seconds', () => {
  const at = visit(7, { known: { side: 2 } });
  at.wait(29.8);
  assert.deepEqual(at.steps(), []);
  at.wait(100);
  assert.deepEqual(at.steps(), [1]);
});

test('an open menu, a finger on the glass and a level that comes in are not silence', () => {
  const browser = installBrowser();
  const at = visit(7);
  at.coach.hold(true);
  at.wait(20);
  at.coach.hold(false);
  const menu = openDialog({ title: 'x', content: [], onClose() {} });
  at.wait(20);
  menu.close();
  /** @type {any} */ (browser.window).dispatch('pointerdown', { pointerId: 1 });
  at.wait(20);
  assert.deepEqual(at.steps(), []);
  at.coach.stop();
});

test('level 1 shows the hand at once, the child makes the tap, and the hand has done its work', () => {
  const at = visit(1);
  assert.deepEqual(at.hand(), { push: { way: 0, side: 0 } });
  at.push(LEFT);
  assert.equal(at.hand(), null);
  at.wait(10);
  assert.equal(at.hand(), null);
});

test('the hand comes back after a tap on nothing', () => {
  const browser = installBrowser();
  const at = visit(1);
  const finger = (type) => /** @type {any} */ (browser.window).dispatch(type, { pointerId: 1 });
  finger('pointerdown');
  // The game takes the hand off the hill under every finger (app/game.js).
  const shown = at.hands.length;
  at.wait(3);
  assert.equal(at.hands.length, shown, 'not under a finger');
  finger('pointerup');
  at.wait(1);
  assert.equal(at.hands.length, shown);
  at.wait(0.7);
  assert.deepEqual(at.hand(), { push: { way: 0, side: 0 } });
  assert.ok(at.hands.length > shown, 'it is put there again');
  at.coach.stop();
});

test('level 3 rests the hand on an arrow until the child has looked', () => {
  const at = visit(3);
  assert.deepEqual(at.hand(), { push: { way: 0, side: 0 }, rest: true });
  at.hold([0, 0], 0.6);
  assert.equal(at.hand(), null);
});

test('a level that was solved before gets no hand and no lines of the lesson', () => {
  const at = visit(1, { isNew: false });
  assert.equal(at.words(), '');
  assert.equal(at.hand(), null);
  assert.deepEqual(at.coach.solved({ isNew: false }), {});
});

test('every level says its line at the start and its line on the card', () => {
  const lines = [
    ['Help, I’m stuck! Push!', 'Pop! I’m out.'],
    ['Every family wants a tunnel of its own.', 'All at home together!'],
    ['Rest your finger. Who comes out?', 'Look first, then push. Clever!'],
    ['Hello hedgehogs! Where do you live?', 'Three families, three tunnels!'],
    ['The moles are home already.', 'They could stay right where they were.'],
    ['Push on until the right one comes.', 'Push, push, pop!'],
    ['Left or right? It matters.', 'You chose the right side!'],
    ['There’s one stranger in every tunnel.', 'Everyone in their place!'],
    ['A tricky one! Park somebody for a moment.', 'Wow, that was well planned!'],
    ['What a crowd! Party in the hill.', 'What a cosy hill!'],
  ];
  lines.forEach(([say, win], i) => {
    const at = visit(i + 1);
    assert.equal(at.words(), say, `level ${i + 1}`);
    const card = at.solve();
    assert.equal(t(card.line.key), win, `level ${i + 1}`);
  });
});

test('while a finger rests Pip says who would come, and that letting go does nothing', () => {
  const at = visit(2);
  at.hold([0, 0], 0.3);
  assert.equal(at.words(), 'Every family wants a tunnel of its own.', 'a tap is not yet a look');
  at.wait(0.3);
  assert.equal(at.words(), 'Then the mole comes out.');
  at.away();
  assert.equal(at.words(), 'Just let go. Nothing happens.');
});

test('a tap is never told that letting go does nothing', () => {
  const at = visit(2);
  at.push([0, 0]);
  at.wait(0.2);
  assert.notEqual(at.words(), 'Just let go. Nothing happens.');
});

test('a tunnel that is right, and Pip who is still inside', () => {
  const at = visit(2);
  at.push([0, 0]);
  at.push([1, 0]);
  assert.equal(at.words(), 'All the moles together!');
  const inside = visit(1);
  inside.push([0, 0]);
  assert.equal(inside.words(), 'I’m still inside!');
});

test('a push that wins gets no remark', () => {
  const at = visit(2);
  for (const push of at.level.plan) at.push(push);
  assert.equal(at.words(), '');
});

test('the lines of the table are there in every language, short, and never say a push was wrong', () => {
  const long = ['slide', 'outAgain', 'opened', 'tryBack'];
  for (const locale of LOCALE_IDS) {
    setLocale(locale);
    const keys = [];
    for (let n = 1; n <= 10; n += 1) keys.push(`coach.level${n}.say`, `coach.level${n}.win`);
    for (const name of ['rabbit', 'mole', 'hedgehog', 'toad', 'otter', 'shelduck', 'bat', 'squirrel', 'mouse', 'badger', 'pip']) {
      keys.push(`coach.peek.${name}`);
    }
    for (const name of ['rabbit', 'mole', 'hedgehog', 'toad', 'otter', 'shelduck', 'bat']) keys.push(`coach.together.${name}`);
    keys.push('coach.slide', 'coach.twoHomes', 'coach.stillInside', 'coach.outAgain', 'coach.opened', 'coach.help.way',
      'coach.help.side', 'coach.help.push', 'play.tryBack', 'play.canWait', 'play.badger', 'play.closed', 'play.queue');
    for (const key of keys) {
      const words = t(key);
      assert.notEqual(words, key, `${locale} ${key}`);
      const most = /level/.test(key) || long.some((name) => key.endsWith(name)) ? 12 : 6;
      assert.ok(wordCount(words) <= most, `${locale} ${key}: ${words}`);
      assert.doesNotMatch(words, /\b(fout|mis|bijna|wrong way|almost)\b/i, `${locale} ${key}`);
    }
  }
});
