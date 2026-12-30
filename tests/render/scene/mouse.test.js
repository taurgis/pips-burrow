/** The mouse on the board: it waves at everybody when a level has come in and when it has new neighbours. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { EXAMPLES } from '../../../docs/reference/rules/levels.mjs';
import { act, pushes, start } from '../../../src/core/rules.js';
import { crewOf, readLevel } from '../../../src/shared/hill.js';
import { layoutOf } from '../../../src/shared/layout.js';
import { mouse } from '../../../src/render/scene/ideas/mouse.js';
import { boardPlays } from './drafts.js';
import { ten } from './i3-drafts.js';
import { casesOf } from 'pips-engine/testing/part.mjs';

const EXAMPLE = EXAMPLES.find((level) => level.id === 61);

function propsOf(level) {
  const waved = [];
  const layout = layoutOf(readLevel(level));
  const props = mouse.props(level, layout, 'balanced', { wave: (id) => waved.push(id), shake() {}, pip() {} });
  return { props, waved };
}

test('it says hello once, when the level has come in, unless a push comes first', () => {
  assert.ok(mouse.uses(EXAMPLE));
  assert.ok(!mouse.uses({ ...EXAMPLE, rows: ['rhr', 'hhr', 'rrh'] }));
  const id = crewOf(EXAMPLE).findIndex((figure) => figure.animal === 'mouse');
  const pictures = (props, count) => {
    for (let i = 0; i < count; i += 1) props.update(/** @type {any} */ ({}), /** @type {any} */ ({}), 0.1, false);
  };
  const { props, waved } = propsOf(EXAMPLE);
  pictures(props, 3);
  assert.deepEqual(waved, [], 'not while the hill comes in');
  pictures(props, 20);
  assert.deepEqual(waved, [id]);

  const hurried = propsOf(EXAMPLE);
  const hill = readLevel(EXAMPLE);
  const turn = act(hill, start(hill), EXAMPLE.plan[0]);
  hurried.props.turn(turn, { backwards: false, end: 4, cue() {}, at() {} });
  pictures(hurried.props, 20);
  assert.deepEqual(hurried.waved, []);
});

test('and at the end of a push that gives it new neighbours, with a squeak; not otherwise', () => {
  const hill = readLevel(EXAMPLE);
  const id = crewOf(EXAMPLE).findIndex((figure) => figure.animal === 'mouse');
  let seen = 0;
  for (const push of pushes(hill, start(hill))) {
    const turn = act(hill, start(hill), push);
    const { props, waved } = propsOf(EXAMPLE);
    const cues = [];
    const moments = [];
    props.turn(turn, {
      backwards: false, end: 4, cue: (at, cue) => cues.push([at, cue]), at: (at, run) => moments.push({ at, run }),
    });
    for (const moment of moments) {
      assert.ok(moment.at < 4 && moment.at > 3.9, 'just before it rests');
      moment.run();
    }
    const moved = turn.popped === id || turn.line.some((spot) => turn.state.spots[spot] === id);
    seen += moved ? 1 : 0;
    assert.deepEqual(waved, moved ? [id] : []);
    assert.deepEqual(cues.map(([, cue]) => cue), moved ? ['mouse'] : []);
  }
  assert.ok(seen > 0, 'some push of the start moves it');
});

test('the board plays the example and ten drafts, upright and on its side', () => {
  for (const level of casesOf(import.meta.url, [EXAMPLE, ...ten(mouse.uses)], 4)) boardPlays(level);
});
