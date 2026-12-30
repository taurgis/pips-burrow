/**
 * The bend on the board (docs/design.md section 4): nobody is seen in the turn,
 * the earth bulges where they are, and what is drawn stays where the travels
 * keep clear of it.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { start } from '../../../src/core/rules.js';
import { BOARD_IDEAS } from '../../../src/render/scene/ideas/index.js';
import { behind, bend, outlineOf, roundOf } from '../../../src/render/scene/ideas/bend.js';
import { planPush } from '../../../src/render/travel/index.js';
import { crewOf, readLevel } from '../../../src/shared/hill.js';
import { layoutOf } from '../../../src/shared/layout.js';
import { good, reader, said } from './drawn.js';
import { cost, FRAME, plays, propsOf, SCREENS, SHARE, stray } from './idea-checks.js';
import { hillsWith, turnsOf } from './idea-hills.js';
import { engine, stage } from './stage.js';
import { walk } from './walk.js';
import { casesOf, partOnly } from 'pips-engine/testing/part.mjs';

const HILLS = hillsWith('bend');

test('the board shows the bend only where a level has one', () => {
  assert.ok(BOARD_IDEAS.includes(bend));
  assert.equal(bend.uses(/** @type {any} */ ({ bends: ['', ''] })), false);
  assert.equal(bend.uses(/** @type {any} */ ({})), false);
  assert.ok(HILLS.length >= 16 && HILLS.every((level) => bend.uses(level) && level.plan), 'the example, the drafts and every pair');
});

test('the board plays every hill with a bend, upright and on its side', async () => {
  for (const level of casesOf(import.meta.url, HILLS, 6)) {
    for (const [width, height] of SCREENS) await plays(level, width, height);
  }
});

test('the round lies within the blocks that the travels keep clear of, in every quality', () => {
  for (const level of casesOf(import.meta.url, HILLS, 6)) {
    for (const preset of /** @type {const} */ (['high', 'balanced', 'saver'])) {
      const { layout, props } = propsOf(bend, level, preset);
      props.object.traverse((node) => { node.visible = true; });
      // The bumps wait out of sight until somebody is there; put them on the face of their round.
      const rounds = layout.bends.map((turn) => roundOf(layout, turn));
      props.object.children.filter((child) => child.name === 'bend bump').forEach((bump, i) => {
        for (const [u, y] of [[0.4, rounds[i].low + 0.4], [rounds[i].wide - 0.4, rounds[i].high - 0.4]]) {
          bump.position.set(rounds[i].x(u), y, 0.54);
          bump.scale.set(1.05, 1.05, 1);
          assert.deepEqual(stray(bump, layout), [], `level ${level.id} ${preset}`);
        }
        bump.position.set(rounds[i].x(0.6), rounds[i].high - 0.5, 0.54);
      });
      assert.deepEqual(stray(props.object, layout), [], `level ${level.id} ${preset}`);
      const { calls, triangles } = cost(props.object);
      assert.ok(calls <= 6 && triangles <= SHARE[preset], `level ${level.id} ${preset}: ${calls} calls, ${triangles} triangles`);
    }
  }
});

/** Whether a point is inside an outline. */
function within(points, x, y) {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i, i += 1) {
    const [ax, ay] = points[i];
    const [bx, by] = points[j];
    if ((ay > y) !== (by > y) && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
  }
  return inside;
}

test('nobody is seen in the turn: whatever is past the edge of a tunnel is behind the round', () => {
  let past = 0;
  for (const level of casesOf(import.meta.url, HILLS, 6)) {
    const layout = layoutOf(readLevel(level));
    const rounds = layout.bends.map((turn) => roundOf(layout, turn));
    const { board, scene } = stage(level, start(layout.hill));
    const read = reader(scene, crewOf(level));
    for (const turn of turnsOf(level)) {
      board.play(turn);
      const end = planPush(layout, turn, { crew: crewOf(level) }).end;
      for (let t = 0; t < end; t += FRAME * 2) {
        board.update(FRAME * 2);
        for (const figure of read()) {
          for (const v of figure.vertices) {
            const [x, y, z] = [figure.at[v * 3], figure.at[v * 3 + 1], figure.at[v * 3 + 2]];
            for (const round of rounds) {
              // Past the inner edge, and in the hill, not on the grass in front.
              if (round.side * (x - round.inner) <= 0.01 || z > 0.5 || y < round.low || y > round.high) continue;
              past += 1;
              assert.ok(within(outlineOf(round), x, y), `level ${level.id}: ${figure.name} shows at ${x.toFixed(2)} ${y.toFixed(2)} after ${t.toFixed(2)} s`);
            }
          }
        }
      }
      board.finish();
    }
    board.dispose();
  }
  assert.ok(past > (partOnly(import.meta.url) ? 1000 : 10000), `only ${past} vertices went past an edge`);
});

test('the earth bulges where somebody is, only while they are there, and calmly in calm motion', () => {
  const level = HILLS[0];
  const layout = layoutOf(readLevel(level));
  const rounds = layout.bends.map((turn) => roundOf(layout, turn));
  for (const calm of [false, true]) {
    const stageEngine = engine();
    const { board, scene } = stage(level, start(layout.hill), stageEngine);
    board.setCalm(calm);
    let seen = 0;
    for (const turn of turnsOf(level)) {
      board.play(turn);
      const through = layout.hill.ways[turn.push.way].kind === 'bend';
      const heights = [];
      const widths = new Set();
      for (let t = 0; t < 5.2; t += FRAME) {
        board.update(FRAME);
        const bump = scene.getObjectByName('bend bump');
        if (!bump.visible) continue;
        heights.push(bump.position.y);
        widths.add((bump.scale.x / bump.scale.z).toFixed(3));
        const u = rounds[0].side * (bump.position.x - rounds[0].inner);
        assert.ok(u > 0 && u < rounds[0].wide, 'on the round');
      }
      assert.equal(heights.length > 0, through, `level ${level.id}: a bulge only for a push through the bend`);
      if (through) {
        seen += 1;
        assert.ok(Math.max(...heights) - Math.min(...heights) > 0.8, 'it goes from one tunnel to the other');
        if (calm) assert.deepEqual([...widths], ['1.000'], 'no wobble');
        else assert.ok(widths.size > 1, 'it wobbles while somebody moves');
      }
      assert.equal(scene.getObjectByName('bend bump').visible, false, 'gone at rest');
    }
    assert.ok(seen > 0);
    board.dispose();
  }
});

test('somebody on the grass or in their own place raises no bulge', () => {
  const layout = layoutOf(readLevel(HILLS[0]));
  const round = roundOf(layout, layout.bends[0]);
  const at = (x, y, z) => behind(round, /** @type {any} */ ({ x, y, z }));
  assert.equal(at(round.inner - round.side * 0.52, round.upper, 0), 0, 'the last place');
  assert.equal(at(round.x(0.6), layout.lawn, 1.2), 0, 'on the grass');
  assert.equal(at(round.x(0.6), round.lower, 0), 1, 'in the turn');
});

test('nobody drawn touches anybody or the round: the gap test on the board', () => {
  for (const level of HILLS.slice(0, 3)) {
    const { report, reports } = walk(level);
    assert.deepEqual(reports, []);
    assert.ok(good(report), `level ${level.id}: ${said(report)}`);
  }
});
