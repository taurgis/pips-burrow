/**
 * @file The search for levels: numbered tries, spread over the processors, until there are enough or
 * the time is up. What is found is taken in the order of the numbers, so that the same seed gives the
 * same answer (as long as the time does not run out first).
 */
import { availableParallelism } from 'node:os';
import { Worker } from 'node:worker_threads';

/** @typedef {import('./make.js').Ask} Ask */
/** @typedef {import('./climb.js').Tried} Tried */

export const SECONDS = 60;
const MOST_TRIES = 100000;

/**
 * @param {Ask} ask
 * @param {{ others: import('./alike.js').Seen[], count?: number, seed?: number, seconds?: number,
 *   tries?: number, workers?: number }} options
 * @returns {Promise<{ found: Tried[], near: Tried | null, tries: number }>} `found`: at most `count`
 *   levels that pass, all different hills; `near`: the closest one that does not
 */
export function find(ask, { others, count = 1, seed = 1, seconds = SECONDS, tries = MOST_TRIES, workers = Math.max(1, availableParallelism() - 1) }) {
  const until = Date.now() + seconds * 1000;
  const workerData = { ask, seed, others: others.filter((seen) => seen.id !== ask.id), until };
  return new Promise((done, broke) => {
    /** @type {Tried[]} */
    const answers = [];
    let dealt = 0;
    let busy = 0;
    let finished = false;
    /** @type {Worker[]} */
    const pool = [];
    /** The passing hills of the tries `0..n` that are all back, in order. */
    const passing = () => {
      const seen = new Set();
      const list = [];
      for (let k = 0; k < answers.length && answers[k]; k += 1) {
        const picture = answers[k].result?.seen?.picture;
        if (!answers[k].score && picture && !seen.has(picture)) {
          seen.add(picture);
          list.push(answers[k]);
        }
      }
      return list;
    };
    const stop = () => {
      if (finished) return;
      finished = true;
      for (const worker of pool) worker.terminate();
      const all = answers.filter(Boolean);
      const found = Date.now() > until ? [...new Map(all.filter((t) => !t.score).map((t) => [t.result?.seen?.picture, t])).values()] : passing();
      const near = all.filter((t) => t.score && t.result).sort((a, b) => a.score - b.score || a.k - b.k)[0] ?? null;
      done({ found: found.slice(0, count), near, tries: all.length });
    };
    const give = (/** @type {Worker} */ worker) => {
      if (dealt < tries && Date.now() < until) {
        busy += 1;
        worker.postMessage(dealt++);
      } else if (!busy) stop();
    };
    for (let i = 0; i < workers; i += 1) {
      const worker = new Worker(new URL('./worker.js', import.meta.url), { workerData });
      worker.on('message', (/** @type {Tried} */ tried) => {
        if (finished) return;
        answers[tried.k] = tried;
        busy -= 1;
        if (passing().length >= count) stop();
        else give(worker);
      });
      worker.on('error', (error) => {
        finished = true;
        for (const other of pool) other.terminate();
        broke(error);
      });
      pool.push(worker);
      give(worker);
    }
  });
}
