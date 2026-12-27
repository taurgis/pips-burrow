/**
 * A step that throws in the board or the sound never ends a level: the whole of
 * level 1 is played over a board and a sound of which everything fails.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../../src/app/game.js';
import { LEVELS } from '../../src/levels/index.js';

const settled = () => new Promise((resolve) => { setImmediate(resolve); });

test('a board and a sound that always fail do not end a level', async (t) => {
  // A fault is thrown again outside the game's steps, for the crash reports: caught here.
  const reported = [];
  t.mock.method(globalThis, 'setTimeout', (throwIt) => reported.push(throwIt));
  const fail = () => { throw new Error('broken on purpose'); };
  let target = null;
  /** What the game needs an answer from still answers; everything that only shows or sounds fails. */
  const board = {
    load() {}, at: () => target, screenOf: () => ({ x: 0, y: 0 }),
    ...Object.fromEntries([
      'setInsets', 'show', 'play', 'back', 'finish', 'lean', 'refuse', 'choose', 'help', 'hand', 'party', 'arrive', 'rest', 'hurry', 'poke',
    ].map((name) => [name, fail])),
  };
  const solved = [];
  const game = createGame({
    root: /** @type {any} */ ({}),
    board: /** @type {any} */ (board),
    audio: /** @type {any} */ ({ sfx: fail, scene: fail, pipSay: fail }),
    reader: /** @type {any} */ ({ stop() {}, speak: fail, canSpeak: () => false, silenced: () => true }),
    levels: LEVELS,
    placeFor: (name) => /** @type {any} */ ({ name }),
    onSolved(levelId) {
      solved.push(levelId);
      return { isNew: true, earned: null };
    },
    solved: () => solved,
    restNow: () => null,
    onMoreTime: () => {},
    leftHanded: () => false,
    known: () => 0,
    onKnown: () => {},
    onHome: () => {},
    onMap: () => {},
    createUi: () => /** @type {any} */ (new Proxy({}, { get: (_t, name) => () => (name === 'covers' ? null : undefined) })),
    insets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
    prepareAhead: () => {},
  });

  game.start(1);
  for (const push of LEVELS[0].plan) {
    target = push;
    game.down(0, 0);
    game.up(0, 0);
    await settled();
  }
  for (let i = 0; i < 4; i += 1) {
    game.update(0.02);
    await settled();
  }
  assert.deepEqual(solved, [1]);
  assert.ok(reported.length > 0, 'and the faults are reported');
});
