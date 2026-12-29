/**
 * The very first visit: what the page had not loaded yet still comes without a
 * network (pips-engine's test kit).
 *
 * The name sorts last on purpose: GitHub deals the files out to its jobs in order,
 * and a new name in the middle put the heaviest ones together in one job.
 */
import { workerTests } from 'pips-engine/testing/browser/worker.mjs';

workerTests();
