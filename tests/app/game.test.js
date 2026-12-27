/** The game screen as a child plays it (`game-harness.js`). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { ONE, TWO, THREE, TEN, PAIR, setUp, settled } from './game-harness.js';

test('level 1 is solved by two taps', async () => {
  const t = setUp();
  t.game.start(1);
  for (const push of ONE.plan) {
    t.tap(push);
    assert.equal(t.game.busy, true);
    await t.rest();
  }
  assert.equal(t.of('board.play').length, 2);
  assert.deepEqual(t.of('onSolved'), [[1]]);
  assert.equal(t.of('ui.solved').length, 0, 'the party comes first');
  t.card();
  assert.equal(t.of('ui.solved')[0][0].isNew, true);
  assert.equal(t.game.busy, false);
  assert.equal(t.game.running, false);
  assert.ok(t.sounds().includes('solved'));
});

test('level 3 is solved by holding and letting go, push for push', async () => {
  const t = setUp({ solved: [1, 2] });
  t.game.start(3);
  for (const push of THREE.plan) {
    t.down(push);
    t.slide(push);
    t.up(push);
    await t.rest();
  }
  assert.deepEqual(t.of('onSolved'), [[3]]);
});

test('a finger that holds shows what would happen; sliding changes it, sliding away ends it', () => {
  const t = setUp();
  t.game.start(2);
  const [left, right] = [{ way: 0, side: 0 }, { way: 0, side: 1 }];
  t.down(left);
  assert.deepEqual(t.of('board.lean').at(-1)[0], left);
  assert.equal(t.of('ui.held').at(-1)[0].ok, true);
  assert.equal(t.of('board.play').length, 0, 'holding pushes nothing');
  t.slide(left);
  assert.equal(t.of('board.lean').length, 1, 'the same half is not started again');
  t.slide(right);
  assert.deepEqual(t.of('board.lean').at(-1)[0], right);
  t.slide(null);
  assert.deepEqual(t.of('board.lean').at(-1), [null]);
  assert.deepEqual(t.of('ui.held').at(-1), [null, false], 'a finger slid away');
  t.up(null);
  assert.equal(t.of('board.play').length, 0);
  t.down(left);
  t.game.cancelFinger();
  assert.equal(t.of('board.play').length, 0, 'a finger the system took pushes nothing');
  assert.deepEqual(t.of('board.lean').at(-1), [null]);
  t.down(left);
  t.game.cancelFinger(true);
  assert.deepEqual(t.of('ui.held').at(-1), [null, true], 'the ring of the keys let go: nobody slid');
});

test('what holding shows is what letting go does', () => {
  const t = setUp();
  t.game.start(2);
  const push = { way: 1, side: 1 };
  t.down(push);
  const peek = t.of('ui.held').at(-1)[0];
  t.up(push);
  assert.equal(t.of('board.play')[0][0].popped, peek.popped);
});

test('a closed end is refused, with a sound and Pip’s reason', () => {
  const t = setUp({ levels: [PAIR] });
  t.game.start(1);
  t.tap({ way: 1, side: 1 });
  assert.equal(t.of('board.play').length, 0);
  assert.deepEqual(t.of('board.refuse'), [[{ way: 1, side: 1, who: 0 }, 'closed']]);
  assert.deepEqual(t.of('ui.refused'), [['closed']]);
  assert.ok(t.sounds().includes('no'));
});

test('with two outside, a tap chooses who goes in, and the push says who', () => {
  const t = setUp({ levels: [PAIR] });
  t.game.start(1);
  assert.deepEqual(t.of('board.choose'), [[0]], 'shown from the start');
  t.tap({ who: 1 });
  assert.deepEqual(t.of('ui.chosen'), [[1]]);
  t.tap({ way: 0, side: 0 });
  assert.equal(t.of('board.play')[0][0].push.who, 1);
});

test('a finger that lands while a push still moves hurries it, and is played when all rests', async () => {
  const t = setUp({ solved: [1, 2] });
  t.game.start(3);
  const [first, second] = THREE.plan;
  t.tap(first);
  const finished = t.of('board.finish').length;
  t.tap(second);
  assert.equal(t.of('board.finish').length, finished, 'no jump to the end');
  assert.equal(t.of('board.hurry').length, 1);
  assert.equal(t.of('board.play').length, 1);
  await t.rest();
  assert.equal(t.of('board.play').length, 2);
  assert.equal(t.of('ui.turned').length, 1);
  await t.rest();
  assert.equal(t.of('ui.turned').length, 2);
});

test('in a level that shows something new, the first push goes at its own pace', async () => {
  const t = setUp();
  t.game.start(1);
  t.tap(ONE.plan[0]);
  t.tap(ONE.plan[1]);
  assert.equal(t.of('board.hurry').length, 0);
  assert.equal(t.of('board.play').length, 1);
  await t.rest();
  assert.equal(t.of('board.play').length, 2);
});

test('Step back and Again wait for what still moves', async () => {
  const t = setUp({ solved: [1, 2] });
  t.game.start(3);
  t.tap(THREE.plan[0]);
  t.callbacks().onUndo();
  assert.equal(t.of('board.back').length, 0);
  await t.rest();
  assert.equal(t.of('board.back').length, 1);
});

test('in calm motion the card comes sooner', async () => {
  for (const [calm, shown] of [[false, 0], [true, 1]]) {
    const t = setUp({ calm });
    t.game.start(1);
    for (const push of ONE.plan) {
      t.tap(push);
      await t.rest();
    }
    t.game.update(0.4);
    assert.equal(t.of('ui.solved').length, shown);
  }
});

test('a solved level left during its party keeps no card for later', async () => {
  const t = setUp();
  t.game.start(1);
  for (const push of ONE.plan) {
    t.tap(push);
    await t.rest();
  }
  t.game.close();
  t.card();
  assert.equal(t.of('ui.solved').length, 0);
  assert.deepEqual(t.of('onSolved'), [[1]]);
});

test('in calm motion a finger that lands while a push still moves is answered at once', async () => {
  const t = setUp({ solved: [1, 2], calm: true });
  t.game.start(3);
  const [first, second] = THREE.plan;
  t.tap(first);
  assert.equal(t.game.busy, true);
  const finished = t.of('board.finish').length;
  t.tap(second);
  assert.equal(t.of('board.finish').length, finished + 1);
  assert.equal(t.of('ui.turned').length, 1, 'what the push brought is said at once');
  assert.equal(t.of('board.play').length, 2);
  await settled();
  assert.equal(t.of('ui.turned').length, 1, 'and only once');
});

test('Step back plays the push back; Again shows the start, and can be taken back', async () => {
  const t = setUp({ solved: [1, 2] });
  t.game.start(3);
  assert.equal(t.state().canUndo, false);
  t.tap(THREE.plan[0]);
  await t.rest();
  assert.equal(t.state().canUndo, true);
  t.callbacks().onUndo();
  assert.equal(t.state().canUndo, false);
  assert.deepEqual(t.of('board.back')[0][0].push, THREE.plan[0]);
  const names = t.calls.map(([name, what]) => (name === 'audio.sfx' ? `sfx ${what}` : name));
  assert.ok(names.lastIndexOf('sfx undo') < names.lastIndexOf('board.back'), 'the sound comes before the picture');
  await t.rest();
  t.callbacks().onRestart();
  assert.equal(t.of('board.show').length, 0, 'nothing to start again');
  t.tap(THREE.plan[0]);
  await t.rest();
  t.callbacks().onRestart();
  assert.equal(t.of('board.show').length, 1);
  t.callbacks().onUndo();
  assert.equal(t.of('board.back').length, 1, 'Again has no story');
  assert.equal(t.of('board.show').length, 2);
});

test('help comes in three steps, and the third is played', () => {
  const t = setUp();
  t.game.start(1);
  const { onHelp } = t.callbacks();
  assert.deepEqual([onHelp().step, onHelp().step], [1, 2]);
  assert.equal(t.of('board.play').length, 0);
  assert.equal(onHelp().step, 3);
  assert.equal(t.of('board.play').length, 1);
});

test('a tap on Pip asks for help', () => {
  const t = setUp();
  t.game.start(1);
  t.tap({ pip: true });
  assert.equal(t.of('ui.askPip').length, 1);
  assert.equal(t.of('board.help').some(([help]) => help?.step === 1), true);
});

test('a level that is left goes on where it was, until progress is reset', async () => {
  const t = setUp({ solved: [1, 2] });
  t.game.start(3);
  t.tap(THREE.plan[0]);
  await t.rest();
  t.game.close();
  t.game.start(3);
  assert.deepEqual(t.of('ui.start').at(-1).slice(1), [true, true]);
  assert.equal(t.state().canUndo, true);
  t.game.close();
  t.game.forget();
  t.game.start(3);
  assert.equal(t.state().canUndo, false);
});

test('a winning push is never lost, also when the child leaves at once', async () => {
  const t = setUp();
  t.game.start(1);
  t.tap(ONE.plan[0]);
  t.tap(ONE.plan[1]);
  t.game.close();
  assert.deepEqual(t.of('onSolved'), [[1]]);
  await settled();
  assert.deepEqual(t.of('ui.close').length, 1, 'the screen is gone');
});

test('a tap on a solved level brings its card at once, and ends the party', async () => {
  const t = setUp();
  t.game.start(1);
  for (const push of ONE.plan) {
    t.tap(push);
    await t.rest();
  }
  assert.equal(t.of('ui.solved').length, 0);
  assert.equal(t.callbacks().skip(), true);
  assert.equal(t.of('ui.solved').length, 1);
  assert.equal(t.callbacks().skip(), false);
});

test('another level is offered only when one is open besides the one on the screen', () => {
  const t = setUp({ solved: [1], levels: TEN });
  t.game.start(2);
  assert.equal(t.callbacks().canOther(), false, 'levels 1 to 4 open one at a time');
  const later = setUp({ solved: [1, 2, 3, 4], levels: TEN });
  later.game.start(6);
  assert.equal(later.callbacks().canOther(), true);
  later.callbacks().onOther();
  assert.equal(later.game.levelId, 7);
  later.callbacks().onOther();
  assert.notEqual(later.game.levelId, 7, 'never the level on the screen');
});

test('a finger that holds gives one soft creak; a quick tap gives none', async () => {
  const t = setUp();
  const way = { way: 0, side: 0 };
  const creaks = () => t.sounds().filter((name) => name === 'lean').length;
  t.game.start(1);
  t.down(way);
  t.game.update(0.1);
  t.up(way);
  await t.rest();
  assert.equal(creaks(), 0);
  t.down(way);
  t.game.update(0.1);
  t.game.update(0.15);
  assert.equal(creaks(), 1);
  t.slide({ way: 0, side: 1 });
  t.game.update(0.5);
  assert.equal(creaks(), 1, 'once for each finger');
});

test('a cue of the board is heard with who it is', async () => {
  const t = setUp();
  t.game.start(1);
  t.tap(ONE.plan[0]);
  const [, onCue] = t.of('board.play')[0];
  onCue('pop', { animal: 'rabbit' });
  onCue('home', { count: 1 });
  assert.deepEqual(t.of('audio.sfx').slice(-2), [['pop', { animal: 'rabbit' }], ['home', { count: 1 }]]);
});

test('in a queue a tap on the second one is answered "one at a time", and nothing is chosen', () => {
  const t = setUp({ levels: [{ ...PAIR, ends: ['', ''], queue: true }] });
  t.game.start(1);
  const before = t.of('board.choose').length;
  t.tap({ who: 1 });
  assert.deepEqual(t.of('board.refuse'), [[{ way: 0, side: 0, who: 1 }, 'queue']]);
  assert.deepEqual(t.of('ui.refused'), [['queue']]);
  assert.equal(t.of('board.choose').length, before, 'the ring stays under the front one');
  assert.equal(t.of('ui.chosen').length, 0);
  t.tap({ who: 0 });
  assert.deepEqual(t.of('board.choose').at(-1), [0], 'the front one waves');
  assert.equal(t.of('board.refuse').length, 1);
});

test('help that means the other one chooses that one, so that it is the one who goes', async () => {
  /** Level 91 of the reference: after the second one went left, the second one is meant again. */
  const level = { ...PAIR, rows: ['rmm', 'rmr'], out: 'ps', ends: ['', ''], plan: [] };
  const t = setUp({ levels: [level] });
  t.game.start(1);
  t.tap({ who: 1 });
  t.tap({ way: 0, side: 0 });
  await t.rest();
  t.tap({ who: 0 });
  t.game.update(0.5);
  const given = t.callbacks().onHelp();
  assert.deepEqual([given.step, given.who], [1, 1]);
  assert.deepEqual(t.of('board.choose').at(-1), [1], 'the ring is under who help means');
  assert.equal(t.of('ui.chosen').length, 2, 'Pip chose this one: the child did not');
  t.tap({ way: given.way, side: 0 });
  assert.equal(t.of('board.play').at(-1)[0].push.who, 1, 'and that one goes in');
});

test('choosing the other one takes away what help pointed at', () => {
  const t = setUp({ levels: [PAIR] });
  t.game.start(1);
  t.tap({ who: 1 });
  assert.deepEqual(t.of('board.help').at(-1), [null]);
  const calls = t.of('board.help').length;
  t.tap({ who: 1 });
  assert.equal(t.of('board.help').length, calls, 'the same one again keeps it');
});

test('a hill of one’s own is played like a level and counts for nothing', async () => {
  const t = setUp();
  const calls = [];
  const made = { ...TWO, id: 33264005 };
  const own = { place: /** @type {any} */ ({ name: 'meadow' }), onShake: () => calls.push('shake'), onLeave: () => calls.push('leave'), tired: () => false };
  t.game.playOwn(made, own);
  assert.equal(t.of('ui.start')[0][3].title !== undefined, true);
  t.callbacks().onKnown('together', 3);
  for (const push of made.plan) {
    t.tap(push);
    await t.rest();
  }
  t.card();
  assert.deepEqual(t.of('onSolved'), []);
  assert.deepEqual(t.of('onKnown'), []);
  assert.equal(t.of('ui.solved')[0][0].own, true);
  assert.equal(t.of('ui.solved')[0][0].rest, null);
  assert.equal(t.game.running, false);
  // the card: again, shake, change
  t.callbacks().onAgain();
  assert.equal(t.game.running, true);
  assert.equal(t.state().canUndo, false);
  t.callbacks().onShake();
  t.callbacks().onChange();
  t.callbacks().onHome();
  assert.deepEqual(calls, ['shake', 'leave', 'leave']);
  t.game.close();
  // on a level of the journey it is remembered again
  t.game.start(1);
  t.callbacks().onKnown('together', 3);
  assert.deepEqual(t.of('onKnown'), [['together', 3]]);
});
