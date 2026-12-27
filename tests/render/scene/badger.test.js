/** The badger on the board: he shakes his head at a finger that would bring him out, and grumbles along. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { EXAMPLES } from '../../../docs/reference/rules/levels.mjs';
import { act, peek, pushes, start } from '../../../src/core/rules.js';
import { crewOf, readLevel } from '../../../src/shared/hill.js';
import { layoutOf } from '../../../src/shared/layout.js';
import { badger } from '../../../src/render/scene/ideas/badger.js';
import { boardPlays } from './drafts.js';
import { ten } from './i3-drafts.js';
import { run, stage } from './stage.js';

const EXAMPLE = EXAMPLES.find((level) => level.id === 81);
const ID = crewOf(EXAMPLE).findIndex((figure) => figure.animal === 'badger');

function propsOf() {
  const shaken = [];
  const props = badger.props(EXAMPLE, layoutOf(readLevel(EXAMPLE)), 'balanced',
    { wave() {}, shake: (id, out) => shaken.push([id, out]), pip() {} });
  return { props, shaken };
}

test('he shakes his head once for each time a finger rests where he would have to come out', () => {
  assert.ok(badger.uses(EXAMPLE));
  const { props, shaken } = propsOf();
  const picture = (how) => /** @type {any} */ ({ poses: new Map([[ID, { how }]]) });
  for (const how of ['stand', 'peek', 'peek', 'peek']) props.update(picture(how), /** @type {any} */ ({}), 0.03, false);
  assert.deepEqual(shaken, [[ID, 0]]);
  for (const how of ['stand', 'peek']) props.update(picture(how), /** @type {any} */ ({}), 0.03, false);
  assert.equal(shaken.length, 2);
});

test('on the board a finger does make him peek there, and nowhere else', () => {
  const hill = readLevel(EXAMPLE);
  let state = start(hill);
  const { board, scene } = stage(EXAMPLE, state);
  // He comes to the end of his tunnel, as far as the rules let him.
  const cannot = () => /** @type {const} */ ([0, 1]).flatMap((way) => [0, 1].map((side) => ({ way, side: /** @type {0|1} */ (side) })))
    .find((push) => { const seen = peek(hill, state, push); return !seen.ok && seen.why === 'badger'; });
  for (let i = 0; i < 6 && !cannot(); i += 1) {
    state = act(hill, state, pushes(hill, state)[0]).state;
    board.show(state);
  }
  const push = cannot();
  assert.ok(push, 'there is a way that he stops');
  const bones = () => scene.getObjectByName('animals').children.filter((child) => child.isBone);
  const head = () => bones()[crewOf(EXAMPLE).filter((f, i) => i < ID && f.animal !== 'pip').length].getObjectByName('head').rotation.y;
  run(board, 0.3);
  let turned = 0;
  board.lean(push, peek(hill, state, /** @type {any} */ (push)));
  for (let t = 0; t < 0.9; t += 1 / 30) {
    board.update(1 / 30);
    turned = Math.max(turned, Math.abs(head()));
  }
  assert.ok(turned > 0.2, `the head turns: ${turned.toFixed(2)}`);
  board.dispose();
});

test('when the row takes him along he grumbles, and otherwise not', () => {
  const hill = readLevel(EXAMPLE);
  for (const push of pushes(hill, start(hill))) {
    const turn = act(hill, start(hill), push);
    const { props } = propsOf();
    const cues = [];
    props.turn(turn, { backwards: false, end: 5, shoveAt: 2.1, cue: (at, cue) => cues.push([at, cue]), at() {} });
    const taken = turn.line.some((spot) => turn.before.spots[spot] === ID);
    assert.deepEqual(cues, taken ? [[2.1, 'badger']] : []);
  }
});

test('the board plays the example and ten drafts, upright and on its side', () => {
  for (const level of [EXAMPLE, ...ten(badger.uses)]) boardPlays(level);
});
