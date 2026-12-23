/** The game's rules beside docs/reference/rules/rules.mjs, position by position. */
import assert from 'node:assert/strict';
import * as ref from '../../docs/reference/rules/rules.mjs';
import { readLevel } from '../../src/shared/hill.js';
import { codeOf, codesAfter, codesBefore } from '../../src/core/push.js';
import { act, isWon, keyOf, peek, pushed, pushes, rightHomes, start, whyNot } from '../../src/core/rules.js';

const asCode = (s) => s.in + s.out;

/** Compares every position that can be reached, up to `most` of them; answers how many, and whether
 *  that was all of them. */
export function compare(level, most = 400) {
  const hill = readLevel(level);
  const theirs = ref.read(level);
  const say = `level ${level.id} ${JSON.stringify(level)}`;
  const seen = new Set([keyOf(hill, start(hill))]);
  const list = [[start(hill), ref.start(level)]];
  assert.equal(codeOf(hill, list[0][0]), asCode(list[0][1]), say);
  assert.equal(hill.homes.length, theirs.homes.length, say);
  let all = true;
  for (let i = 0; i < list.length; i += 1) {
    const [state, their] = list[i];
    assert.equal(keyOf(hill, state), ref.keyOf(theirs, their).replace('/', ''), say);
    assert.equal(isWon(hill, state), ref.won(theirs, their), `${say}: solved at ${asCode(their)}`);
    assert.deepEqual(rightHomes(hill, state), theirs.homes.map((_, h) => h).filter((h) => ref.homeDone(theirs, their, h)), `${say}: homes at ${asCode(their)}`);
    const goers = level.queue ? 1 : their.out.length;
    const possible = [];
    for (let who = 0; who < their.out.length; who += 1) {
      for (let way = 0; way < hill.ways.length; way += 1) {
        for (const side of [0, 1]) {
          const move = { way, side, who };
          const expected = ref.push(theirs, their, move);
          const next = pushed(hill, state, move);
          const at = `${say}: way ${way} side ${side} who ${who} at ${asCode(their)}`;
          assert.equal(next === null, expected === null, at);
          assert.equal(whyNot(hill, state, move) === null, expected !== null, at);
          if (!expected) {
            assert.deepEqual(peek(hill, state, move), { ok: false, why: whyNot(hill, state, move) }, at);
            continue;
          }
          assert.ok(who < goers, at);
          possible.push(state.out.length > 1 ? move : { way, side });
          assert.equal(codeOf(hill, next), asCode(expected), at);
          everybodyThere(state, next, at);
          const turn = act(hill, state, move);
          assert.equal(turn.popped, expected && whoCameOut(state, next, move, level), at);
          assert.equal(turn.came, state.out[who], at);
          assert.deepEqual(peek(hill, state, move), { ok: true, popped: turn.popped, closed: turn.closed, opened: turn.opened }, at);
          const key = keyOf(hill, next);
          if (seen.has(key)) continue;
          if (list.length >= most) { all = false; continue; }
          seen.add(key);
          list.push([next, expected]);
        }
      }
    }
    assert.deepEqual(pushes(hill, state), possible, say);
    // the search moves letters instead of figures: forward the same, and back again from each
    const taken = [];
    const here = codeOf(hill, state);
    const after = codesAfter(hill, here, taken);
    assert.deepEqual(taken, possible.map((push) => (state.out.length > 1 ? push : { way: push.way, side: push.side })), say);
    after.forEach((code, n) => {
      assert.equal(code, codeOf(hill, pushed(hill, state, taken[n])), say);
      assert.ok(codesBefore(hill, code).includes(here), `${say}: no way back from ${code} to ${here}`);
    });
    for (const before of codesBefore(hill, here)) assert.ok(codesAfter(hill, before).includes(here), `${say}: ${before} does not lead to ${here}`);
  }
  return { positions: list.length, all };
}

const whoCameOut = (before, after, move, level) => (level.queue ? after.out[after.out.length - 1] : after.out[move.who]);

/** Nobody is ever lost or on two spots. */
export function everybodyThere(before, after, say) {
  const list = [...after.spots, ...after.out].sort((a, b) => a - b);
  assert.deepEqual(list, [...before.spots, ...before.out].sort((a, b) => a - b), say);
  assert.equal(new Set(list).size, list.length, say);
  assert.equal(after.spots.length, before.spots.length, say);
}
