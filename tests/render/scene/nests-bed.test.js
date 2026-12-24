/**
 * The nests and Pip's bed on the board (`src/render/scene/ideas/{nests,bed}.js`): what they draw lies
 * where the gap test looks, nobody touches anybody with them on the hill, nobody goes through the
 * blanket, and the little one waves and Pip yawns when they should.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Vector3 } from 'three';
import { EXAMPLES } from '../../../docs/reference/rules/levels.mjs';
import families from '../../../docs/reference/level-variety/data/families200.json' with { type: 'json' };
import drafts from '../../../docs/reference/level-variety/data/levels200.json' with { type: 'json' };
import { act, start } from '../../../src/core/rules.js';
import { createSession } from '../../../src/core/session.js';
import { bed, blanketZ, UP } from '../../../src/render/scene/ideas/bed.js';
import { nests, nestSpots } from '../../../src/render/scene/ideas/nests.js';
import { createGoalBoard, PICTURE } from '../../../src/render/scene/goal-board.js';
import { crewOf, readLevel } from '../../../src/shared/hill.js';
import { layoutOf } from '../../../src/shared/layout.js';
import { good, reader, said } from './drawn.js';
import { cost, propsOf, SHARE } from './idea-checks.js';
import { outside } from './inside.js';
import { engine, FRAME, stage } from './stage.js';
import { walk } from './walk.js';

/** A draft with a plan: what the help plays from the start. */
function planned(level) {
  const session = createSession({ ...level, plan: [] });
  const plan = [];
  while (!session.solved && plan.length < 40) {
    session.look(1e9);
    const push = /** @type {import('../../../src/contracts.js').Push} */ (session.best());
    session.play(push);
    plan.push(push);
  }
  assert.ok(session.solved, `draft ${level.id} can be won`);
  return /** @type {any} */ ({ ...level, plan });
}

const example = (id) => /** @type {any} */ (EXAMPLES.find((level) => level.id === id));
const draft = (id, list = drafts) => planned(list.find((level) => level.id === id));
/** The same hill with rabbits where the otters are: the drawn otter dips into floors by itself. */
const noOtters = (level) => planned({ ...level, rows: level.rows.map((row) => row.replaceAll('o', 'r')) });

// The drafts with signs, with the mouse, with one way and with two outside are among them.
const NESTS = [example(111), ...[111, 112, 113, 114, 115, 117, 119, 120, 164].map((id) => draft(id)),
  ...[115, 120, 199].map((id) => draft(id, families))];
// With the mouse, a bend and a shaft; then a short tunnel and one way, which no draft has with a bed.
const BED = [example(141), ...[141, 142, 144, 145, 147, 149, 171, 181, 193, 194].map((id) => draft(id)),
  ...[186, 187].map((id) => noOtters(drafts.find((level) => level.id === id))),
  planned({ id: 901, place: 'evening', rows: ['rmr', 'pm.'], out: 'r', bed: [1, 0], role: 'show', dots: 1 }),
  planned({ ...drafts.find((level) => level.id === 194), id: 902, ends: ['>', '', '<'] })];

for (const [name, levels] of [['nests', NESTS], ['bed', BED]]) {
  test(`${name}: the example and the drafts, and nobody touches anybody or anything solid`, () => {
    for (const level of levels) {
      const { report, reports } = walk(level);
      assert.deepEqual(reports, [], `level ${level.id}`);
      assert.ok(good(report), `level ${level.id}: ${said(report)}`);
    }
  });

  test(`${name}: the board plays them on a screen on its side too`, () => {
    for (const level of levels) {
      const { board, reports } = stage(level, start(readLevel(level)), engine(667, 375));
      let state = start(readLevel(level));
      for (const push of level.plan) {
        const turn = act(readLevel(level), state, push);
        state = turn.state;
        board.play(turn);
        for (let t = 0; t < 6; t += FRAME) board.update(FRAME);
      }
      assert.deepEqual(reports, [], `level ${level.id}`);
      board.dispose();
    }
  });
}

const acts = { wave() {}, shake() {}, pip() {} };

test('what the two ideas put on the hill lies in the blocks of the layout', () => {
  for (const level of [...NESTS, ...BED]) {
    const layout = layoutOf(readLevel(level));
    for (const idea of [nests, bed].filter((one) => one.uses(level))) {
      for (const preset of /** @type {const} */ (['high', 'saver'])) {
        const props = idea.props(level, layout, preset, acts);
        // The blanket goes up only where Pip lies; it has its own test below.
        const cover = props.object.getObjectByName('bed blanket');
        cover?.removeFromParent();
        // Faces of the floors reach 0.005 past them: within what `outside` lets through.
        assert.deepEqual(outside(props.object, layout.solids), [], `level ${level.id}, ${idea.name}, ${preset}`);
        props.dispose();
      }
    }
  }
});

test('nobody goes through the blanket, and it is up when Pip has been pushed to bed', () => {
  const point = new Vector3();
  for (const level of BED) {
    const hill = readLevel(level);
    const layout = layoutOf(hill);
    const [bx, floor] = layout.spots[/** @type {number} */ (hill.bed)];
    let state = start(hill);
    const { board, scene } = stage(level, state);
    const read = reader(scene, crewOf(level));
    const cover = /** @type {any} */ (scene.getObjectByName('bed blanket'));
    let [highest, through] = [0, ''];
    const look = () => {
      if (!cover.visible) return;
      const k = cover.scale.y;
      highest = Math.max(highest, k);
      for (const figure of read()) {
        for (const i of figure.vertices) {
          point.fromArray(figure.at, i * 3);
          const up = (point.y - floor) / k;
          if (Math.abs(point.x - bx) < 0.42 && up > 0 && up < UP && point.z > blanketZ(up) - 0.005) {
            through = `${figure.name} at ${point.toArray().map((v) => v.toFixed(3))}`;
          }
        }
      }
    };
    for (const push of level.plan) {
      const turn = act(hill, state, push);
      state = turn.state;
      board.play(turn);
      for (let t = 0; t < 6; t += FRAME) {
        board.update(FRAME);
        look();
      }
    }
    // The party, and Pip's wave at the end of a part.
    for (let t = 0; t < 4; t += FRAME) {
      if (t === 0) board.party();
      board.update(FRAME);
      look();
    }
    board.rest();
    for (let t = 0; t < 4; t += FRAME) {
      board.update(FRAME);
      look();
    }
    assert.equal(through, '', `level ${level.id}`);
    assert.ok(cover.visible && highest > 0.99, `level ${level.id}: the blanket is up`);
    board.dispose();
  }
});

/** What the idea does with one turn: what it cues, and what it asks of the animals. */
function turned(idea, level, push, state = start(readLevel(level))) {
  const hill = readLevel(level);
  const done = [];
  const props = idea.props(level, layoutOf(hill), 'saver', {
    wave: (id) => done.push(['wave', id]), shake() {}, pip: (mood) => done.push(['pip', mood]),
  });
  const turn = act(hill, state, push);
  /** @type {(() => void)[]} */
  const later = [];
  props.turn?.(turn, { backwards: false, end: 3, cue: (at, cue) => done.push([cue]), at: (at, run) => later.push(run) });
  later.forEach((run) => run());
  props.dispose();
  return { done, turn };
}

test('the little one waves when it comes into a nest, and only then', () => {
  const level = /** @type {any} */ ({ id: 1, place: 'autumn', rows: ['Rrr', 'Rrp'], out: 'r', nests: true, plan: [] });
  assert.equal(nestSpots(layoutOf(readLevel(level))).length, 2);
  const { done, turn } = turned(nests, level, { way: 0, side: 0 });
  assert.deepEqual(done, [['nest'], ['wave', turn.state.spots[1]]]);
  const again = turned(nests, level, { way: 0, side: 0 }, turn.state);
  assert.deepEqual(again.done, [], 'it moved on, out of the nest');
});

test('Pip yawns beside its bed, not in it', () => {
  const level = example(141);
  const first = turned(bed, level, level.plan[0]);
  assert.deepEqual(first.done, [['pip', 'tired']]);
  const into = turned(bed, level, { way: 1, side: 1 }, first.turn.state);
  assert.deepEqual(into.done, []);
});

test('the picture of the bed fits its board', () => {
  const { object } = bed.goal?.(example(141), 'high') ?? assert.fail('no goal picture');
  object.geometry.computeBoundingBox();
  const { min, max } = object.geometry.boundingBox;
  assert.ok(max.x - min.x <= PICTURE.width && max.y - min.y <= PICTURE.height, 'within the board');
  assert.ok(min.z >= 0 && max.z <= PICTURE.depth, 'on the face of it');
});

test('the fullest drafts with a nest or a bed are within their half of the budget', () => {
  for (const preset of /** @type {const} */ (['high', 'balanced', 'saver'])) {
    for (const [idea, levels] of [[nests, NESTS], [bed, BED]]) {
      for (const level of levels) {
        const { layout, props } = propsOf(idea, level, preset);
        const board = idea.goal ? createGoalBoard(layout, idea.goal(level, preset), preset) : null;
        const [own, goal] = [cost(props.object), board ? cost(board.object) : { calls: 0, triangles: 0 }];
        const [calls, triangles] = [own.calls + goal.calls, own.triangles + goal.triangles];
        assert.ok(calls && calls <= 6 && triangles <= SHARE[preset], `level ${level.id} ${preset}: ${calls} calls, ${triangles} triangles`);
        props.dispose();
      }
    }
  }
});
