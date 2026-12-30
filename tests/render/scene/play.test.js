/**
 * Every reference level played through the board without a screen: after each
 * push everybody stands where the state says, also when a finger lands in the
 * middle of it, on random ways, and when an animation is broken.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { act, peek, pushes, start } from '../../../src/core/rules.js';
import { crewOf, readLevel } from '../../../src/shared/hill.js';
import { layoutOf } from '../../../src/shared/layout.js';
import { EXAMPLES, LEVELS } from '../../../docs/reference/rules/levels.mjs';
import { reader } from './drawn.js';
import { chance, FRAME, meant, resolved, run, stage, standing } from './stage.js';
import { casesOf } from 'pips-engine/testing/part.mjs';

const ALL = [...LEVELS, ...EXAMPLES];

/** A level with everything the tests ask of it. */
function open(level) {
  const hill = readLevel(level);
  const layout = layoutOf(hill);
  const state = start(hill);
  const made = stage(level, state);
  const crew = crewOf(level);
  // The figures as the reader gives them: everybody but Pip, then Pip.
  const ids = [...crew.keys()].filter((id) => crew[id].animal !== 'pip').concat(crew.findIndex((f) => f.animal === 'pip'));
  return { ...made, hill, layout, crew, state, ids, read: reader(made.scene, crew) };
}

/** Everybody is where the state has them, to the millimetre of the world. */
function at({ scene, layout, crew }, state, said) {
  const places = standing(scene, crew);
  for (const [id, want] of meant(layout, state, crew)) {
    const is = places.get(id);
    is.forEach((v, i) => assert.ok(Math.abs(v - want[i]) < 1e-6,
      `${said}: ${crew[id].animal} ${id} is at ${is.map((n) => n.toFixed(3))}, not ${want.map((n) => n.toFixed(3))}`));
  }
}

/** Plays a push to its end. */
async function through(board, turn) {
  const playing = board.play(turn);
  run(board, 5.2);
  assert.equal(await resolved(playing), true, 'the push ends within five seconds');
}

/** A breath moves less than this. */
const STILL = 0.03;

/** How far each figure's drawing is from how it was, by its number. */
function changed(made, was) {
  return made.read().map((figure, i) => [made.ids[i], figure.vertices.reduce((most, v) => Math.max(most,
    Math.hypot(figure.at[v * 3] - was[i][v * 3], figure.at[v * 3 + 1] - was[i][v * 3 + 1], figure.at[v * 3 + 2] - was[i][v * 3 + 2])), 0)]);
}

/** The vertices of everybody now, to compare with later. */
const drawnNow = (made) => made.read().map((figure) => Float64Array.from(figure.at));

/** A push of this state that can be, at random. */
const some = (list, random) => list[Math.floor(random() * list.length)];

test('the plans of all reference levels: after every push everybody is where the state says', async () => {
  for (const level of casesOf(import.meta.url, ALL, 8)) {
    const made = open(level);
    let { state } = made;
    at(made, state, `level ${level.id} at the start`);
    for (const [i, push] of level.plan.entries()) {
      const turn = act(made.hill, state, push);
      await through(made.board, turn);
      state = turn.state;
      at(made, state, `level ${level.id} push ${i + 1}`);
    }
    assert.deepEqual(made.reports, [], `level ${level.id}`);
    made.board.dispose();
  }
});

test('a finger at a random moment of a push is answered at once', async () => {
  const random = chance(7);
  for (const level of casesOf(import.meta.url, ALL, 8)) {
    const made = open(level);
    let { state } = made;
    for (const [i, push] of level.plan.entries()) {
      const turn = act(made.hill, state, push);
      const playing = made.board.play(turn);
      run(made.board, random() * 4);
      state = turn.state;
      // The finger lands: what moved is where it was going, and the lean is there in this very call.
      const was = drawnNow(made);
      const next = some(pushes(made.hill, state), random);
      made.board.lean(next, peek(made.hill, state, next));
      assert.equal(await resolved(playing), true);
      // What was drawn before the lean was mid push: compare with everybody at rest instead.
      made.board.lean(null);
      made.board.update(FRAME);
      was.splice(0, was.length, ...drawnNow(made));
      made.board.lean(next, peek(made.hill, state, next));
      made.board.update(FRAME);
      assert.ok(changed(made, was).some(([, far]) => far > STILL), `level ${level.id} push ${i + 1}: somebody leans in the first picture`);
      made.board.lean(null);
      run(made.board, 0.4);
      at(made, state, `level ${level.id} push ${i + 1}, cut off`);
    }
    made.board.dispose();
  }
});

test('ten random ways in every level, with steps back and Again', async () => {
  const random = chance(11);
  for (const level of casesOf(import.meta.url, ALL, 8)) {
    const made = open(level);
    for (let way = 0; way < 10; way += 1) {
      let { state } = made;
      made.board.show(state);
      const turns = [];
      for (let i = 0; i < 6; i += 1) {
        const turn = act(made.hill, state, some(pushes(made.hill, state), random));
        // Every other one is cut off, as a quick finger does.
        if (random() < 0.5) {
          made.board.play(turn);
          run(made.board, random() * 2, 0.1);
          made.board.finish();
          made.board.update(FRAME);
        } else {
          const playing = made.board.play(turn);
          run(made.board, 5.2, 0.1);
          assert.equal(await resolved(playing), true);
        }
        state = turn.state;
        turns.push(turn);
        at(made, state, `level ${level.id} way ${way + 1} push ${i + 1}`);
      }
      const back = turns.at(-1);
      const playing = made.board.back(back);
      run(made.board, 2.7, 0.1);
      assert.equal(await resolved(playing), true, 'a step back takes half the time');
      at(made, back.before, `level ${level.id} way ${way + 1}, a step back`);
    }
    assert.deepEqual(made.reports, [], `level ${level.id}`);
    made.board.dispose();
  }
});

test('a broken animation is reported, and everybody still ends in the right place', async () => {
  const level = LEVELS[2];
  const made = open(level);
  const turn = act(made.hill, made.state, level.plan[0]);
  // No plan can be made of this: the way does not exist.
  const playing = made.board.play({ ...turn, push: { way: 99, side: 0 } });
  run(made.board, 0.1);
  assert.equal(await resolved(playing), true);
  at(made, turn.state, 'no plan');
  assert.equal(made.reports.length, 1);

  // What is heard throws: the picture goes on.
  const next = act(made.hill, turn.state, level.plan[1]);
  made.board.load(level, turn.state, (await import('../../../src/render/places/index.js')).placeFor(level.place));
  const heard = made.board.play(next, () => { throw new Error('no sound'); });
  run(made.board, 5.2);
  assert.equal(await resolved(heard), true);
  at(made, next.state, 'a broken sound');
  assert.equal(made.reports.length, 2);
  made.board.dispose();
});

test('a finger that holds shows the one who will come out, and lets them stand again', () => {
  for (const level of casesOf(import.meta.url, ALL, 8)) {
    const made = open(level);
    const { board, hill, state, layout, crew, scene } = made;
    run(board, 0.4);
    for (const push of pushes(hill, state)) {
      const seen = peek(hill, state, push);
      const was = drawnNow(made);
      board.lean(push, seen);
      run(board, 0.4);
      const said = `level ${level.id} way ${push.way} side ${push.side}`;
      assert.ok(changed(made, was).find(([id]) => id === (seen.ok && seen.popped))?.[1] > STILL, `${said}: who comes out shows it`);
      if (hill.ways[push.way].kind === 'tunnel') {
        const places = standing(scene, crew);
        const off = [...meant(layout, state, crew)].map(([id, want]) => [id, Math.abs(places.get(id)[0] - want[0])]);
        assert.equal(off.reduce((a, b) => (b[1] > a[1] ? b : a))[0], seen.ok && seen.popped, `${said}: and stands furthest out`);
      }
      assert.deepEqual(act(hill, state, push).popped, seen.ok && seen.popped, 'and letting go does just that');
      board.lean(null);
      run(board, 0.4);
      at(made, state, `level ${level.id} stood up`);
    }
    board.dispose();
  }
});

test('a hand that rests leans as a finger does, until it goes', () => {
  const made = open(LEVELS[2]);
  const { board, state, layout, crew, scene } = made;
  const [push] = LEVELS[2].plan;
  board.hand({ push, rest: true });
  run(board, 0.4);
  const places = standing(scene, crew);
  assert.ok([...meant(layout, state, crew)].some(([id, want]) => Math.abs(places.get(id)[0] - want[0]) > 0.1), 'somebody looks round the corner');
  board.hand(null);
  run(board, 0.4);
  at(made, state, 'the hand is gone');
  // A hand that only taps leans nobody.
  board.hand({ push });
  run(board, 0.4);
  at(made, state, 'a tapping hand');
  board.dispose();
});
