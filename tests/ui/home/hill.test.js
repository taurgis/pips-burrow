/** Pip's hill as a screen: who is on it, what is said of them, and nothing that shows what is missing. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { hillOf } from '../../../src/ui/home/hill.js';
import { levels, open, upTo } from './harness.js';

/** The hill, opened from the start screen. */
function visit(state) {
  const at = open(state);
  at.home.open('start');
  at.tap('hill');
  return at;
}

const things = (at) => at.byClass('home-hill-thing').map((node) => node.textContent);
const line = (at) => at.byClass('home-say-words')[0].textContent;

test('the hill holds the guests of the finished parts and the treasures, and nothing else', () => {
  assert.deepEqual(hillOf({ levels: levels(200), solved: upTo(29), feats: [] }), { guests: ['bumblebee', 'kingfisher'], treasures: [] });
  const at = visit({ solved: upTo(30).filter((id) => id !== 15), feats: ['straight', 'own'] });
  assert.deepEqual(at.drawn.at(-1), ['showHill', { guests: ['bumblebee', 'cricket'], treasures: ['straight', 'own'] }]);
  assert.equal(things(at).length, 4);
});

test('a tap on one says who it is and what it was for, and it does its own thing', () => {
  const at = visit({ solved: upTo(20), feats: ['look'] });
  const picture = at.byClass('home-hill-stage')[0];
  const say = at.byClass('home-hill-say')[0];
  assert.equal(say.hidden, true);
  // The fake canvas has the marmot under a finger at the left.
  picture.click({ clientX: 40, clientY: 40 });
  assert.deepEqual(at.drawn.at(-1), ['act', 'marmot']);
  assert.equal(say.hidden, false);
  picture.click({ clientX: 200, clientY: 40 });
  at.tap('hill-kingfisher');
  assert.match(line(at), /ijsvogel.*11.*20|kingfisher.*11.*20/i);
  at.tap('hill-treasure:look');
  assert.match(line(at), /verrekijker|telescope/i);
  assert.ok(at.called('sfx').some(([, name]) => name === 'treasure'));
  at.tap('say');
  assert.equal(at.called('read').at(-1)[1], line(at));
});

test('three guests look finished: no count, no outline, no empty place', () => {
  const at = visit({ solved: upTo(30) });
  assert.equal(things(at).length, 3);
  const words = at.words().join(' ');
  assert.doesNotMatch(words, /\d+\s*(van|of|\/)\s*\d+|\?/);
});

test('the way back leads to the start screen, and the hill is put away', () => {
  const at = visit({ solved: upTo(10) });
  assert.equal(at.layers.length, 1);
  at.tap('back');
  assert.ok(at.find('play'));
  assert.equal(at.layers.length, 0);
});

test('without a canvas the buttons are the hill', () => {
  const at = open({ solved: upTo(10) }, { noStage: true });
  at.home.open('start');
  at.tap('hill');
  assert.ok(at.byClass('home-hill-list')[0].classList.contains('is-shown'));
  at.tap('hill-bumblebee');
  assert.match(line(at), /hommel|bumblebee/i);
});
