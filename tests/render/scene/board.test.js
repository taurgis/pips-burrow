/**
 * The stand-in board without a screen: it plays the levels, a finger lands where
 * the board says a thing is, and a push that is cut off ends in the right state.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { PerspectiveCamera, Scene } from 'three';
import { createSession } from '../../../src/core/session.js';
import { LEVELS } from '../../../src/levels/index.js';
import { PIP } from '../../../src/shared/hill.js';
import { createBoard } from '../../../src/render/scene/BoardScene.js';
import { placeFor } from '../../../src/render/places/index.js';
import { casesOf } from 'pips-engine/testing/part.mjs';

/** A screen of 375 by 667, with a camera and a scene and no renderer. */
function engine() {
  const camera = new PerspectiveCamera(22, 375 / 667, 1, 200);
  return {
    scene: new Scene(), camera, preset: 'balanced', width: 375, height: 667,
    canvas: { getBoundingClientRect: () => ({ left: 0, top: 0, width: 375, height: 667 }) },
    setBackground() {}, setQuality() {},
  };
}

const resolved = async (promise) => {
  let done = false;
  promise.then(() => { done = true; });
  await new Promise((resolve) => { setImmediate(resolve); });
  return done;
};

function setUp(level) {
  const board = createBoard(/** @type {any} */ (engine()));
  const session = createSession(level);
  board.load(level, session.state, placeFor(level.place));
  return { board, session };
}

const TARGETS = (session) => session.hill.ways.flatMap((way, index) => [0, 1].map((side) => ({ way: index, side })));

test('a finger on a thing is that thing: every way in, and Pip outside', () => {
  for (const level of casesOf(import.meta.url, LEVELS, 8)) {
    const { board, session } = setUp(level);
    for (const way of TARGETS(session)) {
      const at = board.screenOf(way);
      // A closed end has no arrow: a finger there means the other half (targets.js).
      const meant = session.hill.ways[way.way].open[way.side] ? way : { way: way.way, side: 1 - way.side };
      assert.deepEqual(board.at(at.x, at.y), meant, `level ${level.id} way ${way.way} side ${way.side}`);
      assert.ok(at.x > 0 && at.x < 375 && at.y > 0 && at.y < 667, 'on the screen');
    }
    // Pip alone outside is Pip; anybody else is who they are, by their place.
    const outside = board.screenOf({ who: 0 });
    assert.deepEqual(board.at(outside.x, outside.y), (level.out ?? PIP) === PIP ? { pip: true } : { who: 0 }, `level ${level.id}`);
    assert.ok(board.step > 20, 'a column is wide enough to see');
  }
});

test('the plans play through: each push resolves, with the cues of going in and coming out', async () => {
  for (const level of casesOf(import.meta.url, LEVELS, 8)) {
    const { board, session } = setUp(level);
    for (const push of level.plan) {
      const cues = [];
      const playing = board.play(session.play(push), (cue) => cues.push(cue));
      // a push takes up to five seconds
      for (let t = 0; t < 5.5; t += 1 / 30) board.update(1 / 30);
      assert.equal(await resolved(playing), true, `level ${level.id}`);
      assert.deepEqual(cues.filter((cue) => ['in', 'shove', 'pop', 'land'].includes(cue)), ['in', 'shove', 'pop', 'land']);
    }
    assert.equal(session.solved, true);
    board.party();
    board.update(0.1);
    board.dispose();
  }
});

test('finish ends a push at once, and a lean and a step back are shown', async () => {
  const { board, session } = setUp(LEVELS[1]);
  const [push] = LEVELS[1].plan;
  board.lean(push, session.peek(push));
  board.update(0.05);
  const turn = session.play(push);
  const playing = board.play(turn);
  board.finish();
  assert.equal(await resolved(playing), true);
  const back = board.back(session.undo());
  for (let t = 0; t < 3; t += 1 / 30) board.update(1 / 30);
  assert.equal(await resolved(back), true);
});
