/**
 * The game screen with the real rules, and a board, play screen, sound and
 * reader that only write down what they were asked.
 */
import { mock } from 'node:test';
import { createGame } from '../../src/app/game.js';

// The finger counts how long it rested.
mock.method(performance, 'now', () => clock);
let clock = 0;

/** Three small levels of the reference: the game's own tests stay when the levels change. */
export const ONE = { id: 1, place: 'meadow', rows: ['rpr'], out: 'r', plan: [{ way: 0, side: 0 }, { way: 0, side: 0 }], role: 'show', dots: 1 };
export const TWO = { id: 2, place: 'meadow', rows: ['rm', 'mr'], plan: [{ way: 0, side: 0 }, { way: 1, side: 0 }, { way: 0, side: 1 }], role: 'easy', dots: 1 };
export const THREE = { id: 3, place: 'meadow', rows: ['mmr', 'rrm'], plan: [{ way: 0, side: 0 }, { way: 1, side: 0 }, { way: 0, side: 1 }], role: 'easy', dots: 1 };
export const LEVELS = [ONE, TWO, THREE];
/** Ten in a row, for what needs more than one open level. */
export const TEN = Array.from({ length: 10 }, (_, i) => ({ ...TWO, id: i + 1 }));
/** Two stand outside, and the lower tunnel is closed on the right. */
export const PAIR = { id: 1, place: 'meadow', rows: ['rm', 'mr'], out: 'ps', ends: ['', '>'], plan: [], role: 'easy', dots: 1 };

/** Lets the promises of the pictures resolve. */
export const settled = () => new Promise((resolve) => { setImmediate(resolve); });

/** An object that records every call; `answers` gives what a call returns, `values` what is no call. */
function recorder(calls, name, answers = {}, values = {}) {
  return new Proxy({}, {
    get: (_target, method) => (method in values ? values[method] : (...args) => {
      calls.push([`${name}.${String(method)}`, ...args]);
      return answers[method]?.(...args);
    }),
  });
}

/** A finger touches what `target` says, and the picture of a push ends only when the test says so. */
export function setUp({ solved = [], levels = LEVELS, halfway, calm = false } = {}) {
  const calls = [];
  let target = null;
  let finishPlay = () => {};
  const pictured = () => new Promise((resolve) => { finishPlay = () => resolve(undefined); });
  const board = recorder(calls, 'board', {
    at: () => target,
    play: pictured,
    back: pictured,
    finish: () => finishPlay(),
    screenOf: () => ({ x: 0, y: 0 }),
    arrive: () => Promise.resolve(),
    rest: () => Promise.resolve(),
  }, { calm });
  let callbacks;
  // As the play screen does: a tap on Pip goes to the coach, which asks the game for help.
  const ui = recorder(calls, 'ui', { covers: () => null, askPip: () => callbacks.onHelp() });
  const done = [...solved];
  const game = createGame({
    root: /** @type {any} */ ({}),
    board: /** @type {any} */ (board),
    audio: /** @type {any} */ (recorder(calls, 'audio')),
    reader: /** @type {any} */ (recorder(calls, 'reader')),
    levels,
    placeFor: (name) => /** @type {any} */ ({ name }),
    onSolved(levelId) {
      const isNew = !done.includes(levelId);
      if (isNew) done.push(levelId);
      calls.push(['onSolved', levelId]);
      return { isNew, earned: null };
    },
    solved: () => done,
    restNow: () => null,
    onMoreTime: () => {},
    leftHanded: () => false,
    known: () => 0,
    onKnown: (idea, times) => calls.push(['onKnown', idea, times]),
    onHome: () => calls.push(['onHome']),
    onMap: () => calls.push(['onMap']),
    createUi: (_root, given) => {
      callbacks = given;
      return /** @type {any} */ (ui);
    },
    insets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
    prepareAhead: () => {},
    halfway,
  });

  const of = (name) => calls.filter(([what]) => what === name).map(([, ...args]) => args);
  /** A finger comes down on something; a slide rests first and goes on to another place. */
  let x = 0;
  const down = (what) => { target = what; x = 0; game.down(x, 0); };
  const slide = (what) => { target = what; x = 100; clock += 500; game.move(x, 0); };
  const up = (what) => { target = what; game.up(x, 0); };
  const tap = (what) => {
    down(what);
    up(what);
  };
  /** The picture of a push comes to rest. */
  const rest = async () => {
    finishPlay();
    await settled();
    game.update(0.02);
  };
  /** The party of a solved level goes by, and its card comes. */
  const card = () => game.update(1);
  return {
    game, calls, of, down, slide, up, tap, rest, card,
    callbacks: () => callbacks,
    sounds: () => of('audio.sfx').map(([name]) => name),
    state: () => of('ui.sync').at(-1)[0],
  };
}

