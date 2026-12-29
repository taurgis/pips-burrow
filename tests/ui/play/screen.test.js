/** The buttons, the bubble, the offer and the states of the play screen (docs/plan.md, U1). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { setLocale } from '../../../src/i18n/index.js';
import { buttonsFor } from '../../../src/ui/play/index.js';
import { level, open, result, state, turn } from './harness.js';

const glows = (node) => node.classList.contains('is-glowing');
const bubble = (at) => at.byClass('play-bubble');

test('a button appears when it is first of use; a solved level shows them all', () => {
  // docs/onboarding.md section 2.
  const none = { undo: false, help: false, restart: false };
  assert.deepEqual(buttonsFor(level(1), true), none);
  assert.deepEqual(buttonsFor(level(2), true), { undo: true, help: false, restart: false });
  assert.deepEqual(buttonsFor(level(3), true), { undo: true, help: false, restart: false });
  assert.deepEqual(buttonsFor(level(4), true), { undo: true, help: true, restart: false });
  assert.deepEqual(buttonsFor(level(5), true), { undo: true, help: true, restart: true });
  assert.deepEqual(buttonsFor(level(1), false), { undo: true, help: true, restart: true });
});

test('level 1 has Home and nothing else, also after a push', () => {
  const at = open();
  at.ui.start(level(1), false, true);
  at.ui.sync(state());
  assert.ok(at.find('home'));
  for (const key of ['undo', 'restart', 'help']) assert.equal(at.away(key), true, key);
  assert.equal(at.words(at.byClass('play-label')), 'Level 1');
});

test('the order is Again, Step back and Help, and a button that is away keeps its place', () => {
  const at = open();
  at.ui.start(level(3), false, true);
  const keys = at.byClass('play-bar').children.map((node) => node.getAttribute('data-key'));
  assert.deepEqual(keys, ['restart', 'undo', 'help']);
  assert.equal(at.away('help'), true);
});

test('the help button has Pip’s face', () => {
  const at = open();
  at.ui.start(level(), false, false);
  assert.ok([...at.find('help').walk()].some((node) => node.getAttribute('class') === 'play-face'));
});

test('Step back and Again wait for something to take back', () => {
  const at = open();
  at.ui.start(level(), false, false);
  assert.equal(at.find('undo').disabled, true);
  assert.equal(at.find('restart').disabled, true);
  at.ui.sync(state());
  at.find('undo').click();
  at.find('restart').click();
  assert.equal(at.called('undo').length, 1);
  assert.equal(at.called('restart').length, 1);
});

test('Home, and Help by the button and by Pip', () => {
  const at = open();
  at.ui.start(level(), false, false);
  at.find('home').click();
  assert.equal(at.called('home').length, 1);
  at.find('help').click();
  at.ui.askPip();
  assert.equal(at.called('help').length, 2);
});

test('a tap that ends the party does nothing else', () => {
  const at = open({ skip: () => true });
  at.ui.start(level(), false, false);
  at.find('help').click();
  assert.equal(at.called('help').length, 0);
});

test('when help can only say to step back, Pip says so and Step back lights up', () => {
  const at = open({ help: () => ({ back: true }) });
  at.ui.start(level(), false, false);
  at.ui.sync(state());
  at.find('help').click();
  assert.match(at.words(bubble(at)), /One step back\?/);
  assert.equal(glows(at.find('undo')), true);
  at.find('undo').click();
  at.ui.sync(state());
  assert.equal(glows(at.find('undo')), false);
});

test('the way back that help speaks of is there before its level too', () => {
  const at = open({ help: () => ({ back: true }) });
  at.ui.start(level(1), false, true);
  at.ui.sync(state());
  at.ui.askPip();
  assert.equal(at.away('undo'), false);
});

test('what cannot be done gets Pip’s reason, again at every tap', () => {
  const at = open();
  at.ui.start(level(), false, false);
  for (const [why, words] of [['badger', /fit through/], ['closed', /No way in/], ['queue', /One at a time/]]) {
    at.ui.refused(why);
    assert.match(at.words(bubble(at)), words);
  }
  at.ui.refused('queue');
  assert.equal(at.called('say').length, 4);
  assert.equal(at.called('say').at(-1)[1], 'shake');
});

test('a push clears what Pip said', () => {
  const at = open();
  at.ui.start(level(), false, false);
  at.ui.refused('closed');
  at.ui.turned(turn, false);
  assert.equal(bubble(at).hidden, true);
});

test('after a long search another level is offered, and Pip says once that this one can wait', () => {
  const at = open();
  at.ui.start(level(7), false, true);
  at.ui.sync(state());
  // Six times the fewest pushes.
  for (let push = 1; push < 12; push += 1) at.ui.turned(turn, false);
  assert.equal(at.find('offer').hidden, true, 'eleven pushes are not yet long');
  at.ui.turned(turn, true);
  assert.equal(at.find('offer').hidden, false);
  assert.match(at.words(bubble(at)), /This one can wait/);
  at.ui.turned(turn, true);
  assert.equal(at.find('offer').hidden, false, 'it stays');
  assert.equal(at.called('say').filter(([text]) => text === 'This one can wait.').length, 1);
  at.find('offer').click();
  assert.equal(at.called('other').length, 1);
});

test('the screen’s own line about it goes by itself, so that the button is free', () => {
  const at = open();
  at.ui.start(level(7), false, true);
  for (let push = 0; push < 12; push += 1) at.ui.turned(turn, false);
  at.ui.update(3);
  assert.equal(bubble(at).hidden, false);
  at.ui.update(1.5);
  assert.equal(bubble(at).hidden, true);
  assert.equal(at.find('offer').hidden, false);
});

test('a step back is not a push, and the count goes on in a level that is taken up again', () => {
  const at = open();
  at.ui.start(level(7), false, true);
  for (let push = 0; push < 11; push += 1) at.ui.turned(turn, false);
  at.find('undo').click();
  at.ui.sync(state());
  assert.equal(at.find('offer').hidden, true);
  at.ui.close();
  at.ui.start(level(7), true, true);
  at.ui.turned(turn, false);
  assert.equal(at.find('offer').hidden, false);
  at.ui.close();
  at.ui.start(level(7), false, true);
  at.ui.turned(turn, false);
  assert.equal(at.find('offer').hidden, true, 'a new visit starts over');
});

test('there is no offer where no other level is open', () => {
  for (const [options, id] of [[{}, 4], [{ canOther: () => false }, 9]]) {
    const at = open(options);
    at.ui.start(level(id), false, true);
    for (let push = 0; push < 20; push += 1) at.ui.turned(turn, false);
    assert.equal(at.find('offer').hidden, true, String(id));
  }
});

test('the bubble: Pip says a new line once, and a tap chirps it again', () => {
  const at = open();
  at.ui.start(level(), false, false);
  assert.equal(bubble(at).hidden, true);
  at.ui.pipSays('play.lastOne', 'tired');
  at.ui.sync(state());
  assert.deepEqual(at.called('say'), [['This one, then we rest.', 'tired']]);
  bubble(at).click();
  assert.deepEqual(at.called('say').at(-1), ['This one, then we rest.', 'tired']);
  assert.equal(bubble(at).children[0].style.display, 'none', 'no voice, no speaker');
});

test('with a voice a tap on the bubble reads it aloud, in the language of the game', () => {
  const at = open({ read: true });
  setLocale('nl');
  at.ui.start(level(), false, false);
  at.ui.pipSays('play.lastOne');
  assert.equal(bubble(at).getAttribute('title'), 'Lees voor');
  bubble(at).click();
  assert.deepEqual(at.called('read'), [['Nog deze, dan rusten we.']]);
  setLocale('en');
});

test('with the sound off a struck-through speaker says why nothing is read', () => {
  const at = open({ silenced: true });
  at.ui.start(level(), false, false);
  at.ui.pipSays('play.lastOne');
  const [speaker, off] = bubble(at).children;
  assert.equal(speaker.style.display, 'none');
  assert.equal(off.style.display, '');
});

test('a level that comes in makes Pip wait', () => {
  const at = open();
  at.ui.start(level(), false, false);
  at.ui.hold(true);
  at.ui.pipSays('play.lastOne');
  assert.equal(bubble(at).hidden, true);
  assert.equal(at.called('say').length, 0);
  at.ui.hold(false);
  assert.equal(bubble(at).hidden, false);
});

test('left-handed turns the buttons round', () => {
  const at = open({ leftHanded: true });
  at.ui.start(level(), false, false);
  assert.ok(at.byClass('play').classList.contains('play--left'));
});

test('while everybody cheers the buttons make room', () => {
  const at = open();
  at.ui.start(level(), false, false);
  at.ui.partying(true);
  assert.equal(at.byClass('play-bar').hidden, true);
  at.ui.partying(false);
  assert.equal(at.byClass('play-bar').hidden, false);
});

test('close takes the screen away, and a second level starts clean', () => {
  const at = open();
  at.ui.start(level(), false, false);
  at.ui.close();
  assert.equal(at.byClass('play'), null);
  at.ui.start(level(8), false, false);
  assert.equal(at.byClass('play-bar').hidden, false);
  assert.equal(at.words(at.byClass('play-label')), 'Level 8');
});

/** A coach that keeps what it is told. */
function fakeCoach(extra = {}) {
  const heard = [];
  const note = (name) => (...args) => heard.push([name, ...args]);
  const coach = {
    line: null, pulse: null,
    say: note('say'), sayAfter: note('sayAfter'), start: note('start'), sync: note('sync'), held: note('held'),
    chosen: note('chosen'), turned: note('turned'), refused: note('refused'), offered: note('offered'),
    partying: note('partying'), hold: note('hold'), stop: note('stop'), askPip: note('askPip'),
    update: () => false, ...extra,
  };
  return { coach, heard };
}

test('the coach hears everything that happens', () => {
  const { coach, heard } = fakeCoach();
  const at = open({ coach: () => coach });
  at.ui.start(level(3), false, true);
  assert.deepEqual(heard.find(([name]) => name === 'start')[2], { resumed: false, isNew: true, canHelp: false });
  at.ui.sync(state());
  at.ui.held(null);
  at.ui.chosen(1);
  at.ui.turned(turn, false);
  at.ui.refused('closed');
  at.ui.partying(true);
  at.ui.hold(true);
  at.ui.pipSays('play.lastOne', 'tired');
  at.ui.pipSaysAfter('play.lastOne', 'tired');
  at.ui.askPip();
  for (const name of ['sync', 'held', 'chosen', 'turned', 'refused', 'partying', 'hold', 'sayAfter', 'askPip']) {
    assert.ok(heard.some(([told]) => told === name), name);
  }
  assert.equal(at.called('help').length, 0, 'help goes through the coach');
});

test('the coach says the words for the offer itself', () => {
  const { coach, heard } = fakeCoach();
  const at = open({ coach: () => coach });
  at.ui.start(level(7), false, true);
  for (let push = 0; push < 14; push += 1) at.ui.turned(turn, false);
  assert.equal(heard.filter(([name]) => name === 'offered').length, 1);
  assert.equal(heard.some(([name, key]) => name === 'say' && key === 'play.canWait'), false);
});

test('a line of the coach with values is shown, and help shows where it points', () => {
  const { coach } = fakeCoach({ line: { key: 'play.level', vars: { level: 3 }, mood: 'point' }, pulse: 'help' });
  const at = open({ coach: () => coach });
  at.ui.start(level(1), false, true);
  at.ui.sync(state());
  assert.match(at.words(bubble(at)), /Level 3/);
  assert.equal(at.away('help'), false, 'also before level 4');
  assert.equal(glows(at.find('help')), true);
  assert.deepEqual(at.called('say'), [['Level 3', 'point']]);
});

test('the screen is what speaks: the coach gets no voice', () => {
  let given;
  const at = open({ coach: (callbacks) => { given = callbacks; return fakeCoach().coach; } });
  given.onPipSay('nothing', 'talk');
  assert.equal(at.called('say').length, 0);
});

test('a line that the coach ends by time goes away', () => {
  const { coach } = fakeCoach({ line: 'play.lastOne' });
  coach.update = () => { coach.line = null; return true; };
  const at = open({ coach: () => coach });
  at.ui.start(level(), false, false);
  at.ui.sync(state());
  assert.equal(bubble(at).hidden, false);
  at.ui.update(1);
  assert.equal(bubble(at).hidden, true);
});

test('a button that has just come waits a moment before a finger counts, Home does not', () => {
  const at = open();
  at.ui.start(level(), false, false);
  const waits = (key) => at.find(key).getAttribute('data-settling') === '';
  assert.equal(waits('home'), false);
  for (const key of ['restart', 'undo', 'help']) assert.equal(waits(key), true, key);
  at.ui.solved(result());
  for (const key of ['next', 'replay']) assert.equal(waits(key), true, key);
});
