/** @file One of the finder's workers: it does the numbered tries that it is given. */
import { parentPort, workerData } from 'node:worker_threads';
import { climb } from './climb.js';

const { ask, seed, others, until } = workerData;

parentPort?.on('message', (/** @type {number} */ k) => {
  parentPort?.postMessage(climb(ask, seed, k, others, () => Date.now() > until));
});
