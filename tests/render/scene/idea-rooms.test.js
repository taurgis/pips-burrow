/**
 * Two rooms on the board (docs/design.md section 4): a post in the middle, each
 * half painted its own way, the lamps lighting a room, and everything drawn flat
 * where nobody comes.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { rightHomes } from '../../../src/core/rules.js';
import { BOARD_IDEAS } from '../../../src/render/scene/ideas/index.js';
import { halvesOf, rooms } from '../../../src/render/scene/ideas/rooms.js';
import { readLevel } from '../../../src/shared/hill.js';
import { HOLE, layoutOf } from '../../../src/shared/layout.js';
import { drafts } from '../../../tools/clip/boards.mjs';
import { good, said } from './drawn.js';
import { cost, plays, propsOf, SCREENS, SHARE, stray } from './idea-checks.js';
import { hillsWith, turnsOf } from './idea-hills.js';
import { walk } from './walk.js';

const HILLS = hillsWith('rooms');

test('the board paints the rooms only where a level has them', () => {
  assert.ok(BOARD_IDEAS.includes(rooms));
  assert.equal(rooms.uses(/** @type {any} */ ({})), false);
  assert.ok(HILLS.length >= 11 && HILLS.every((level) => rooms.uses(level) && level.plan), 'the example, the drafts and every pair');
});

test('the board plays every hill with two rooms, upright and on its side', async () => {
  for (const level of HILLS) {
    for (const [width, height] of SCREENS) await plays(level, width, height);
  }
});

test('the halves of the tunnels are the homes of the rules, so the lamps light a room', () => {
  for (const level of HILLS) {
    const layout = layoutOf(readLevel(level));
    const halves = halvesOf(layout);
    assert.equal(halves.length, 4);
    for (const [h, home] of layout.hill.homes.entries()) {
      for (const spot of home.spots) {
        const [x, y] = layout.spots[spot];
        const half = halves.find((one) => one.floor === y && x > one.from && x < one.to);
        assert.equal(half.side, h % 2, `level ${level.id}: place ${spot} is in the ${h % 2 ? 'right' : 'left'} room`);
      }
    }
    const last = turnsOf(level).at(-1).state;
    assert.equal(rightHomes(layout.hill, last).length, 2, `level ${level.id}: the plan fills both rooms`);
  }
});

test('the paint and the post are flat and within their blocks, in every quality', () => {
  for (const level of HILLS) {
    for (const preset of /** @type {const} */ (['high', 'balanced', 'saver'])) {
      const { layout, props } = propsOf(rooms, level, preset);
      assert.deepEqual(stray(props.object, layout), [], `level ${level.id} ${preset}`);
      const { calls, triangles } = cost(props.object);
      assert.ok(calls === 1 && triangles <= SHARE[preset], `level ${level.id} ${preset}: ${calls} calls, ${triangles} triangles`);
    }
  }
});

test('the blocks of the paint are far behind everybody, and only in a level with rooms', () => {
  const layout = layoutOf(readLevel(HILLS[0]));
  const bare = layoutOf(readLevel({ ...HILLS[0], rooms: undefined }));
  assert.equal(layout.solids.length, bare.solids.length + layout.hill.rows.length);
  for (const [from, to] of layout.solids.filter((block) => !bare.solids.some((one) => String(one) === String(block)))) {
    assert.ok(to[2] < -0.5, 'behind whoever stands in the tunnel');
    assert.ok(from[1] >= 0);
  }
});

test('nobody drawn touches anybody or the post: the gap test on the board', () => {
  for (const level of HILLS.slice(0, 3)) {
    const { report, reports } = walk(level);
    assert.deepEqual(reports, []);
    assert.ok(good(report), `level ${level.id}: ${said(report)}`);
  }
});

test('where a ladder passes there is no paint and no post', () => {
  // No level has both (tools/levels/form.js); the drafts that are measured for clipping still do.
  const both = drafts().filter((level) => level.rooms && level.shafts);
  assert.ok(both.length > 0);
  for (const level of both) {
    const { layout, props } = propsOf(rooms, level, 'high');
    const ladders = layout.hill.ways.flatMap((way, i) => (way.kind === 'shaft' ? [layout.mouths[i][0][0]] : []));
    const bare = layoutOf(readLevel({ ...level, rooms: undefined, rows: level.rows }));
    const painted = layout.solids.filter((block) => !bare.solids.some((one) => String(one) === String(block)));
    const xs = [];
    props.object.traverse((child) => {
      const at = /** @type {any} */ (child).geometry?.attributes.position;
      for (let i = 0; i < (at?.count ?? 0); i += 1) xs.push(at.getX(i));
    });
    for (const x of ladders) {
      assert.ok(painted.every(([from, to]) => to[0] <= x - HOLE + 1e-6 || from[0] >= x + HOLE - 1e-6), `level ${level.id}: blocks`);
      assert.ok(xs.every((at) => Math.abs(at - x) >= HOLE - 1e-6), `level ${level.id}: drawn`);
    }
  }
});
