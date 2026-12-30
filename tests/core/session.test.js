import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { EXAMPLES, LEVELS } from '../../docs/reference/rules/levels.mjs';
import { readLevel } from '../../src/shared/hill.js';
import { graph } from '../../src/core/graph.js';
import { nextHelp } from '../../src/core/help.js';
import { pushes, start } from '../../src/core/rules.js';
import { createSession } from '../../src/core/session.js';
import { everybodyThere } from './compare.mjs';
import { MIXES, random, randomLevel } from './hills.mjs';
import { casesOf, partOnly } from 'pips-engine/testing/part.mjs';

const drafts = (name) => JSON.parse(readFileSync(new URL(`../../docs/reference/level-variety/data/${name}.json`, import.meta.url), 'utf8'));
const ALL = [...LEVELS, ...EXAMPLES];
const look = (session) => { while (!session.look(4)); };

/** `n` pushes by chance. */
function wander(session, r, n) {
  for (let i = 0; i < n && !session.solved; i += 1) {
    const turn = session.play(r.pick(pushes(session.hill, session.state)));
    everybodyThere(turn.before, turn.state, `level ${session.level.id}`);
  }
}

test('a level starts where it says, with its homes and nothing to take back', () => {
  const session = createSession(LEVELS[4]);
  assert.deepEqual(session.state, start(session.hill));
  assert.equal(session.crew.length, 10);
  assert.deepEqual(session.right, [1]);
  assert.deepEqual([session.solved, session.canUndo, session.turns, session.helped], [false, false, 0, 0]);
  assert.equal(session.undo(), null);
  assert.equal(session.again(), false);
  // the plan of the level is known at once
  assert.deepEqual(session.best(), LEVELS[4].plan[0]);
});

test('playing the plan solves it, and then nothing more goes in', () => {
  for (const level of ALL) {
    const session = createSession(level);
    for (const push of level.plan) {
      assert.deepEqual(session.best(), push.who === undefined ? push : { ...push, who: push.who }, `level ${level.id}`);
      assert.ok(session.play(push), `level ${level.id}`);
    }
    assert.ok(session.solved, `level ${level.id}`);
    assert.equal(session.best(), null);
    assert.equal(session.help(), null);
    assert.equal(session.play(level.plan[0]), null);
  }
});

test('a push that is not possible changes nothing', () => {
  const session = createSession(EXAMPLES.find((level) => level.lesson.idea === 'ends'));
  const before = session.state;
  assert.deepEqual(session.peek({ way: 0, side: 1 }), { ok: false, why: 'closed' });
  assert.equal(session.play({ way: 0, side: 1 }), null);
  assert.equal(session.state, before);
  assert.equal(session.turns, 0);
});

test('in 1,000 games by chance, step back returns to the very same state, over Again too', () => {
  for (let seed = 0; seed < 1000; seed += 1) {
    const r = random(seed + 3);
    const session = createSession(randomLevel(seed, MIXES[seed % MIXES.length]));
    const states = [];
    const turns = [];
    for (let i = 0; i < 20; i += 1) {
      const before = session.state;
      if (r() < 0.08) {
        if (!session.again()) continue;
        turns.push(null);
      } else {
        const list = pushes(session.hill, session.state);
        if (session.solved || !list.length) break;
        turns.push(session.play(r.pick(list)));
      }
      states.push(before);
    }
    while (states.length) {
      assert.ok(session.canUndo);
      assert.equal(session.undo(), turns.pop(), `seed ${seed}`);
      assert.deepEqual(session.state, states.pop(), `seed ${seed}`);
    }
    assert.equal(session.canUndo, false);
  }
});

test('from every position of 200 random small hills it can still be solved', () => {
  let hills = 0;
  for (let seed = 0; hills < 200; seed += 1) {
    const level = randomLevel(seed * 3 + 1);
    const all = graph(readLevel(level), undefined, 2000);
    if (!all) continue;
    hills += 1;
    assert.equal(all.lost, 0, JSON.stringify(level));
  }
});

test('help comes a step further each time, and starts over after a push', () => {
  const session = createSession(LEVELS[8]);
  const first = LEVELS[8].plan[0];
  assert.deepEqual(session.help(), { step: 1, way: first.way });
  assert.deepEqual(session.help(), { step: 2, push: first });
  assert.deepEqual(session.help(), { step: 3, push: first });
  assert.deepEqual(session.help(), { step: 3, push: first });
  assert.equal(session.helped, 3);
  session.play(first);
  assert.equal(session.help().step, 1);
  assert.equal(session.helped, 3);
});

test('with two outside step 1 says with which one', () => {
  const level = EXAMPLES.find((one) => one.lesson.idea === 'two');
  assert.deepEqual(createSession(level).help(), { step: 1, way: 0, who: 0 });
});

test('off the plan, help waits until the way is found; without one it says a step back', () => {
  const session = createSession(LEVELS[9]);
  session.play({ way: 2, side: 0 });
  assert.equal(session.help(), null);
  assert.equal(session.best(), null);
  look(session);
  assert.equal(session.help().step, 1);
  assert.deepEqual(nextHelp(session.hill, session.state, null, 2), { back: true });
  assert.deepEqual(nextHelp(session.hill, session.state, [], 3), { back: true });
});

/** Milliseconds of processor time this thread has had. The clock on the wall also counts the time in
 *  which the other test files, or anything else on the machine, had the processor: that is no part of
 *  what a look costs. An older Node 22 knows only the time of the whole process, which is never less.
 *  This is milder on a busy machine: a look stops by the clock (core/solver.js), so it then does less
 *  work, and one that does a little too much may pass there. A quiet machine sees it. */
function busy() {
  const { user, system } = (process.threadCpuUsage ?? process.cpuUsage).call(process);
  return (user + system) / 1000;
}

/** Taps help until the push comes, and takes a step back when it says so, until the level is solved. */
function follow(session, say, tally) {
  for (let taps = 0; !session.solved; taps += 1) {
    assert.ok(taps < 600, `${say}: help goes round`);
    let ready = false;
    while (!ready) {
      const from = busy();
      ready = session.look(4);
      const ms = busy() - from;
      tally.looks += 1;
      tally.times.push(ms);
    }
    const help = session.help();
    if ('back' in help) {
      tally.backs += 1;
      assert.ok(session.undo() !== null || session.canUndo, `${say}: nothing to take back`);
    } else if (help.step === 3) assert.ok(session.play(help.push), `${say}: help cannot be done`);
  }
}

test('following help from anywhere reaches the end, after 0, 4, 10 and 40 pushes by chance', () => {
  const tally = { looks: 0, backs: 0, times: [] };
  for (const level of casesOf(import.meta.url, [...drafts('levels200'), ...drafts('families200')], 8)) {
    for (const n of [0, 4, 10, 40]) {
      const session = createSession(level);
      wander(session, random(level.id * 41 + n), n);
      follow(session, `level ${level.id} after ${n}`, tally);
    }
  }
  assert.ok(tally.looks > (partOnly(import.meta.url) ? 100 : 5000));
  // Times count only on a machine of our own (docs/lessons.md). A pause of the memory sweeper can
  // land in any picture, above all with 1,568 levels played one after the other, so the slowest one
  // in a hundred is left out.
  const slow = tally.times.sort((a, b) => a - b)[Math.floor(tally.times.length * 0.99)];
  if (!process.env.CI) assert.ok(slow <= 8, `one look in a hundred takes more than ${slow} ms`);
});
