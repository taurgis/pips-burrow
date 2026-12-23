/** @file The levels there are: the parts in src/levels/, a file of one's own, the reference and the drafts. */
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { LEVELS_PER_PART, levelAt } from '../../src/shared/campaign.js';

/** @typedef {import('../../src/contracts.js').Level} Level */

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

/** A list that a file exports: `LEVELS`, or for `around` also `DRAWINGS`. @returns {Promise<any[]>} */
export async function listOf(/** @type {string} */ file, names = ['LEVELS']) {
  const module = await import(pathToFileURL(resolve(file)).href);
  const name = names.find((one) => Array.isArray(module[one]));
  if (!name) throw new Error(`${file} exports no list ${names.join(' or ')}`);
  return module[name];
}

/**
 * Every part-NN.js, live or not.
 * @returns {Promise<{ levels: Level[], files: number, faults: string[] }>} `faults`: a file that
 *   does not hold the ten levels of its part
 */
export async function loadParts(dir = join(ROOT, 'src/levels')) {
  const names = readdirSync(dir).filter((name) => /^part-\d\d\.js$/.test(name)).sort();
  /** @type {Level[]} */
  const levels = [];
  /** @type {string[]} */
  const faults = [];
  for (const name of names) {
    const part = Number(name.slice(5, 7));
    const found = await listOf(join(dir, name));
    const wanted = Array.from({ length: LEVELS_PER_PART }, (_, i) => levelAt(part, i + 1));
    if (found.map((level) => level.id).join() !== wanted.join()) faults.push(`${name} has to hold levels ${wanted[0]} to ${wanted.at(-1)}, in order`);
    levels.push(...found);
  }
  return { levels, files: names.length, faults };
}

/**
 * The drafts of the level research (docs/reference/level-variety/). A program chose them: they say
 * what a place can ask, and none of them is a level. They carry no plan.
 * @returns {(Level & { ideas: string[], moment: string, pushes: number })[]}
 */
export function loadDrafts() {
  return JSON.parse(readFileSync(join(ROOT, 'docs/reference/level-variety/data/levels200.json'), 'utf8'));
}
