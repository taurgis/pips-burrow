/**
 * What every idea's board test asks: the board plays the example of the idea and ten drafts with it,
 * upright and on its side, and the drawn gap test holds with everything the idea puts on the hill.
 */
import assert from 'node:assert/strict';
import { act, pushes, start } from '../../../src/core/rules.js';
import { readLevel } from '../../../src/shared/hill.js';
import { drafts } from '../../../tools/clip/boards.mjs';
import { good, said } from './drawn.js';
import { chance, engine, run, stage } from './stage.js';
import { walk } from './walk.js';

/** A level with a few pushes to play, the same on every visit: the drafts have no plan. */
function planned(level, count = 4) {
  if (level.plan.length) return level;
  const hill = readLevel(level);
  const random = chance(level.id);
  let state = start(hill);
  const plan = [];
  for (let i = 0; i < count; i += 1) {
    const list = pushes(hill, state);
    plan.push(list[Math.floor(random() * list.length)]);
    state = act(hill, state, plan[i]).state;
  }
  return { ...level, plan };
}

/** The first `count` drafts that `uses` says yes to. @param {(level: any) => boolean} uses */
export function draftsWith(uses, count = 10) {
  const found = drafts().filter(uses).slice(0, count);
  assert.equal(found.length, count, 'there are drafts enough');
  return found;
}

/** Held, pushed and stepped back: nobody touches anybody or anything solid. Then played on its side. */
export function boardPlays(level) {
  const played = planned(level);
  const { report, reports } = walk(played);
  assert.deepEqual(reports, [], `level ${level.id}`);
  assert.ok(good(report), `level ${level.id}: ${said(report)}`);
  const hill = readLevel(played);
  let state = start(hill);
  const wide = stage(played, state, engine(667, 375));
  for (const push of played.plan) {
    const turn = act(hill, state, push);
    wide.board.play(turn);
    run(wide.board, 5.2);
    state = turn.state;
  }
  assert.deepEqual(wide.reports, [], `level ${level.id} on its side`);
  wide.board.dispose();
}
