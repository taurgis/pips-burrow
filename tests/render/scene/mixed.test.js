/** The sleepover on the board. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Box3, Color, Group } from 'three';
import { EXAMPLES, LEVELS } from '../../../docs/reference/rules/levels.mjs';
import { act, pushes, start } from '../../../src/core/rules.js';
import { PICTURE } from '../../../src/render/scene/goal-board.js';
import { mixed } from '../../../src/render/scene/ideas/mixed.js';
import { crewOf, familyOf, readLevel } from '../../../src/shared/hill.js';
import { layoutOf } from '../../../src/shared/layout.js';
import { drafts } from '../../../tools/clip/boards.mjs';
import { boardPlays, draftsWith } from './drafts.js';
import { createReport, good, measure, reader, said } from './drawn.js';
import { drawnBy } from './idea-budget.js';
import { outside } from './inside.js';
import { stage } from './stage.js';
import { casesOf } from 'pips-engine/testing/part.mjs';

const example = EXAMPLES.find((one) => one.id === 46);
const slept = drafts().filter(mixed.uses);

/** The pillows of a level, or the picture above its hill. */
const propsOf = (level, preset, acts = /** @type {any} */ ({})) => (
  /** @type {NonNullable<typeof mixed.props>} */ (mixed.props)(level, layoutOf(readLevel(level)), preset, acts));
const goalOf = (level, preset) => /** @type {NonNullable<typeof mixed.goal>} */ (mixed.goal)(level, preset);

test('a pillow lies behind every place, inside its block', () => {
  assert.ok(slept.length >= 10);
  for (const level of [example, ...slept]) {
    const layout = layoutOf(readLevel(level));
    for (const preset of /** @type {const} */ (['high', 'saver'])) {
      const root = new Group();
      root.add(propsOf(level, preset).object);
      assert.deepEqual(outside(root, layout.solids), [], `level ${level.id}`);
    }
  }
  for (const level of LEVELS) assert.ok(!mixed.uses(level));
});

test('the picture above the hill fits on its board, and the whole idea keeps to its budget', () => {
  for (const level of [example, ...slept]) {
    const goal = goalOf(level, 'high').object;
    const { min, max } = new Box3().setFromObject(goal);
    assert.ok(min.x >= -PICTURE.width / 2 - 1e-6 && max.x <= PICTURE.width / 2 + 1e-6, `level ${level.id}: ${min.x} ${max.x}`);
    assert.ok(min.y >= -PICTURE.height / 2 && max.y <= PICTURE.height / 2, `level ${level.id}: ${min.y} ${max.y}`);
    assert.ok(min.z >= -1e-6 && max.z <= PICTURE.depth + 1e-6, `level ${level.id}: ${min.z} ${max.z}`);
    const [a, b] = [drawnBy(goal), drawnBy(propsOf(level, 'high').object)];
    assert.ok(a.calls + b.calls <= 6, `level ${level.id}: ${a.calls + b.calls} calls`);
    assert.ok(a.triangles + b.triangles <= 12_000, `level ${level.id}: ${a.triangles + b.triangles} triangles`);
  }
});

/** The props of a level with what they ask of the animals written down, and time that goes by. */
function watched(level) {
  /** @type {[number, number, number][]} */
  const asked = [];
  let time = 0;
  const props = propsOf(level, 'balanced', { face: (a, b) => asked.push([a, b, time]) });
  const go = (state, seconds) => {
    for (const end = time + seconds; time < end; time += 0.1) props.update?.(/** @type {any} */ ({}), state, 0.1, false);
  };
  return { asked, props, go };
}

test('when the level comes in, the two of a family in one tunnel look at each other, one pair after the other', () => {
  const state = start(readLevel(example));
  const crew = crewOf(example);
  const { asked, go } = watched(example);
  go(state, 8);
  assert.equal(asked.length, 2);
  for (const [a, b] of asked) assert.equal(familyOf(crew[a].animal), familyOf(crew[b].animal));
  assert.ok(asked[0][2] > 1 && asked[1][2] - asked[0][2] > 1.6, 'time to see each of them');
});

test('in the level that brings it, two who have just met look at each other, and nobody else again', () => {
  const hill = readLevel(example);
  const first = start(hill);
  const crew = crewOf(example);
  /** How many pairs of one family share a tunnel. */
  const pairs = (state) => hill.homes.reduce((sum, { spots }) => (
    sum + spots.length - new Set(spots.map((spot) => familyOf(crew[state.spots[spot]].animal))).size), 0);
  const turn = pushes(hill, first).map((push) => act(hill, first, push)).find((one) => pairs(one.state) > 0);
  assert.ok(turn);
  const { asked, props, go } = watched(example);
  go(first, 8);
  asked.length = 0;
  props.turn?.(turn, /** @type {any} */ ({ backwards: false, end: 2, at: (_at, run) => run(), cue() {} }));
  go(turn.state, 8);
  assert.ok(asked.length <= pairs(turn.state));
  for (const [a, b] of asked) assert.equal(familyOf(crew[a].animal), familyOf(crew[b].animal));
});

test('nobody drawn touches anybody or anything solid while two shrug', () => {
  for (const level of casesOf(import.meta.url, [example, ...draftsWith(mixed.uses)], 6)) {
    const layout = layoutOf(readLevel(level));
    const { board, scene, reports } = stage(level, start(readLevel(level)));
    const read = reader(scene, crewOf(level));
    const report = createReport();
    for (let t = 0; t < 9; t += 1 / 12) {
      board.update(1 / 12);
      measure(report, read(), layout, [0, 0], `shrug at ${t.toFixed(2)}`);
    }
    assert.deepEqual(reports, [], `level ${level.id}`);
    assert.ok(good(report), `level ${level.id}: ${said(report)}`);
    board.dispose();
  }
});

test('the board plays the example and ten drafts of the sleepover', () => {
  for (const level of casesOf(import.meta.url, [example, ...draftsWith(mixed.uses)], 6)) boardPlays(level);
});

test('the board plays sleepover together with every idea that the drafts put beside it', () => {
  const beside = /** @type {const} */ (['ends', 'shafts', 'bends', 'queue', 'mouse or badger']);
  const found = beside.flatMap((other) => {
    const level = drafts().find((one) => mixed.uses(one) && (other === 'mouse or badger'
      ? /[*#]/.test(one.rows.join('') + (one.out ?? '')) : other in one));
    return level ? [level] : [];
  });
  assert.ok(found.length >= 3, String(found.length));
  for (const level of casesOf(import.meta.url, found, 6)) boardPlays(level);
});

/** How light a colour is without its hue, as a ratio to compare (WCAG). */
const light = (colour) => 0.2126 * colour.r + 0.7152 * colour.g + 0.0722 * colour.b + 0.05;
const contrast = (a, b) => Math.max(light(a), light(b)) / Math.min(light(a), light(b));

test('the crossed-out pair on the board is read without colour: faces and cross on a pale wall', () => {
  const [wall, not, white] = ['#d8d1c8', '#b3232f', '#fffaf0'].map((hex) => new Color(hex));
  assert.ok(contrast(wall, not) >= 3.5, `the cross on the wall: ${contrast(wall, not).toFixed(1)}`);
  assert.ok(contrast(white, not) >= 4.5, `the cross on its edge: ${contrast(white, not).toFixed(1)}`);
  // And it is drawn: the colour of the cross stretches over most of the left slot.
  const xs = [];
  goalOf(example, 'high').object.traverse((node) => {
    if (!node.isMesh) return;
    const { position, color } = node.geometry.attributes;
    for (let i = 0; i < position.count; i += 1) {
      if (Math.hypot(color.getX(i) - not.r, color.getY(i) - not.g, color.getZ(i) - not.b) < 0.02) xs.push(position.getX(i));
    }
  });
  assert.ok(Math.max(...xs) - Math.min(...xs) > 0.45, 'the cross spans the pair');
});
