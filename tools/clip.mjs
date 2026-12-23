/**
 * Does anybody go through anybody, or into a floor? The gap test of
 * docs/architecture.md section 2.
 *
 *   npm run clip            every level, the reference, the drafts and made-up hills of every size
 *   npm run clip 11-20      these levels of src/levels/
 *
 * Runs in as many processes as there are processors. It fails when two that can
 * be seen touch, or somebody is more than 0.02 into something solid. **The limits
 * are never loosened:** when it finds something, the way or the shape changes.
 */

import { cpus } from 'node:os';
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { LEVELS } from '../src/levels/index.js';
import { REFERENCE, drafts, sized } from './clip/boards.mjs';
import { good } from './clip/measure.mjs';
import { checkLevel, plain } from './clip/ways.mjs';

if (!isMainThread) {
  parentPort.on('message', ({ name, level }) => {
    const started = performance.now();
    const report = checkLevel(level);
    parentPort.postMessage({ name, ...report, seconds: (performance.now() - started) / 1000 });
  });
} else {
  const [from, to = from] = (process.argv[2] ?? '').split('-').map(Number);
  const named = (kind, list) => list.map((level) => ({ name: `${kind} ${level.id}`, level }));
  const jobs = from
    ? named('level', LEVELS.filter((level) => level.id >= from && level.id <= to))
    : [...named('level', LEVELS), ...named('reference', REFERENCE), ...named('draft', drafts()), ...named('hill', sized())];
  const todo = jobs.filter(({ level }) => plain(level));
  const results = [];
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(cpus().length, todo.length) }, () => new Promise((done, fail) => {
    const worker = new Worker(new URL(import.meta.url));
    const give = () => {
      if (next < todo.length) {
        worker.postMessage(todo[next++]);
        return;
      }
      worker.terminate();
      done();
    };
    worker.on('message', (result) => {
      results.push(result);
      give();
    });
    worker.on('error', fail);
    give();
  })));

  const bad = results.filter((result) => !good(result)).sort((a, b) => a.gap - b.gap);
  for (const result of bad.slice(0, 10)) {
    console.log(`BAD ${result.name}: gap ${result.gap.toFixed(3)}, depth ${result.depth.toFixed(3)}`);
    for (const { room, scenario, t, who } of result.closest.slice(0, 3)) console.log(`    ${room.toFixed(3)} at ${t.toFixed(2)} s, ${scenario}: ${who}`);
  }
  const least = Math.min(...results.map((result) => result.gap));
  const deepest = Math.max(...results.map((result) => result.depth));
  const slowest = results.reduce((a, b) => (a.seconds > b.seconds ? a : b));
  const nearest = results.reduce((a, b) => (a.gap < b.gap ? a : b));
  console.log(`closest: ${nearest.name}, ${nearest.closest[0]?.scenario} at ${nearest.closest[0]?.t.toFixed(2)} s: ${nearest.closest[0]?.who}`);
  console.log(`${todo.length} levels (${jobs.length - todo.length} with a shaft, bend or two outside left out), smallest gap ${least.toFixed(3)}, deepest ${deepest.toFixed(3)}, slowest ${slowest.name} ${slowest.seconds.toFixed(2)} s, ${bad.length} BAD`);
  process.exit(bad.length ? 1 : 0);
}
