#!/usr/bin/env node
/**
 * The level tools (docs/level-plan.md). What an idea needs from them is in tools/levels/ideas/.
 *
 *   npm run levels check                  every part in src/levels/ against the rules of section 5
 *   npm run levels show 37                a picture of each push of the plan
 *   npm run levels show 31-40             ten levels on one sheet, --bare without numbers and plan
 *   npm run levels draft 37               a draft in the form of the contract (--draft shows drafts)
 *   npm run levels around drawings.mjs    deals out who is not decided in drawings of one's own
 *   npm run levels find 37 -- --count 20  searches from nothing
 *   npm run levels compare                what is alike in all levels that exist (--drafts: in those)
 *
 * Options: --file f (levels from a file of one's own), --out dir (for pictures, outside the
 * repository), --ideas a,b or none, --moment kind, --just (also just outside the range of the role),
 * --seed 1, --seconds 60, --count 1, --all. Same seed, same answer.
 */
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { levelAt, partOf } from '../src/shared/campaign.js';
import { analyse } from './levels/analyse.js';
import { check, failed, report } from './levels/check.js';
import { compare } from './levels/compare.js';
import { find } from './levels/find.js';
import { formatLevel } from './levels/format.js';
import { ideaNamed, goalOf, toolIdeasOf } from './levels/ideas/index.js';
import { listOf, loadDrafts, loadParts } from './levels/load.js';
import { repaired } from './levels/make.js';
import { MOMENTS, NAMES } from './levels/moments.js';
import { outputDir, writePicture } from './levels/output.js';
import { sheetOf, stepsOf } from './levels/picture.js';
import { rng } from './levels/rng.js';
import { dotsOf, roleOf } from './levels/roles.js';

/** @typedef {import('../src/contracts.js').Level} Level */

const { values: options, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    file: { type: 'string' }, out: { type: 'string' }, ideas: { type: 'string' }, moment: { type: 'string' },
    seed: { type: 'string', default: '1' }, seconds: { type: 'string', default: '60' }, count: { type: 'string', default: '1' },
    just: { type: 'boolean' }, draft: { type: 'boolean' }, drafts: { type: 'boolean' }, bare: { type: 'boolean' }, all: { type: 'boolean' },
  },
});
const [command = 'check', ...rest] = positionals;

const say = (/** @type {string} */ words) => process.stdout.write(`${words}\n`);
const stop = (/** @type {string} */ words) => { throw new Error(words); };

/** A draft as a level: the plan is a shortest way, or empty when there is none. */
function fromDraft(/** @type {ReturnType<typeof loadDrafts>[number]} */ draft) {
  const { ideas: _ideas, moment: _moment, pushes: _pushes, sees1: _one, sees2: _two, ...data } = /** @type {any} */ (draft);
  const level = /** @type {Level} */ ({ ...data, plan: [], role: roleOf(draft.id), dots: dotsOf(draft.id) });
  analyse(level, { search: true, tries: 1 });
  return level;
}

/** The levels that there are: a file of one's own, or every part in src/levels/. */
async function levels() {
  if (options.file) return { levels: /** @type {Level[]} */ (await listOf(options.file)), faults: /** @type {string[]} */ ([]) };
  return loadParts();
}

/** `37` or `31-40`, as the list of numbers. */
function numbers(/** @type {string | undefined} */ words) {
  const [from, to = from] = (words ?? '').split('-').map(Number);
  if (!Number.isInteger(from) || !Number.isInteger(to) || from < 1 || to < from || to > levelAt(20, 10)) stop('give a level as 37, or levels as 31-40');
  return Array.from({ length: to - from + 1 }, (_, i) => from + i);
}

async function chosen(/** @type {number[]} */ ids) {
  const all = options.draft ? loadDrafts().filter((draft) => ids.includes(draft.id)).map(fromDraft) : (await levels()).levels;
  const found = ids.flatMap((id) => all.find((level) => level.id === id) ?? []);
  if (!found.length) stop(`no ${options.draft ? 'draft' : 'level'} ${ids.join(', ')}${options.draft ? '' : ' in src/levels/ (--draft shows the drafts)'}`);
  return found;
}

/** What stands beside a level on a sheet: shape, families, idea, goal and kind of moment. */
function caption(/** @type {Level} */ level) {
  const { facts, seen } = analyse(level, { search: !level.plan.length });
  const ideas = toolIdeasOf(level).map((idea) => idea.name).join(' + ') || 'no idea';
  if (!facts || !seen) return [ideas, 'cannot be read or won'];
  return [
    `${facts.pushes} pushes · ${NAMES[facts.moment]} · ${goalOf(level)}`,
    `${seen.shape} · ${seen.families} families`,
    ideas,
  ];
}

async function show() {
  const ids = numbers(rest[0]);
  const list = await chosen(ids);
  const bare = !!options.bare;
  const svg = list.length === 1 && ids.length === 1
    ? stepsOf(list[0], { bare, captions: bare ? [] : caption(list[0]) })
    : sheetOf(list, { bare, captions: bare ? [] : list.map(caption) });
  const name = `${options.draft ? 'draft' : 'level'}-${rest[0]}${bare ? '-bare' : ''}`;
  for (const file of await writePicture(join(outputDir(options.out), name), svg)) say(file);
}

async function checked() {
  const loaded = await levels();
  const results = check(loaded.levels);
  for (const fault of loaded.faults) say(fault);
  for (const result of results) for (const words of report(result)) say(words);
  const bad = failed(results).length + loaded.faults.length;
  const parts = new Set(loaded.levels.map((level) => partOf(level.id))).size;
  if (!loaded.levels.length) say('LEVELS: no parts in src/levels/ yet');
  else say(bad ? `LEVELS: ${failed(results).length} of ${results.length} levels do not pass` : `LEVELS OK: ${results.length} levels in ${parts} part(s)`);
  if (bad) process.exitCode = 1;
}

/** What the search is asked for besides the number. */
function asked() {
  if (options.moment && !MOMENTS.includes(/** @type {any} */ (options.moment))) stop(`--moment is one of ${MOMENTS.join(', ')}`);
  const ideas = options.ideas === undefined ? undefined : options.ideas === 'none' ? [] : options.ideas.split(',');
  ideas?.forEach(ideaNamed);
  return { ...(ideas ? { ideas } : {}), ...(options.moment ? { moment: options.moment } : {}), ...(options.just ? { just: true } : {}) };
}

/** Searches for one ask, and prints what it finds or what it could not meet. */
async function search(/** @type {import('./levels/make.js').Ask} */ ask, /** @type {import('./levels/alike.js').Seen[]} */ others, /** @type {string} */ name) {
  const started = Date.now();
  const result = await find(ask, { others, count: Number(options.count), seed: Number(options.seed), seconds: Number(options.seconds) });
  const took = `${((Date.now() - started) / 1000).toFixed(1)} s, ${result.tries} tries`;
  if (!result.found.length) {
    say(`level ${ask.id}: nothing that passes (${took})`);
    if (!result.near?.result) return say('  no hill could even be dealt: these ideas, families and shape do not go together here');
    say('  the nearest one:');
    say(formatLevel(result.near.result.level));
    for (const words of report(result.near.result)) say(`  ${words}`);
    return undefined;
  }
  say(`level ${ask.id}: ${result.found.length} found (${took})`);
  const hills = result.found.map((tried) => /** @type {import('./levels/analyse.js').Result} */ (tried.result));
  for (const { level, facts } of hills) {
    if (facts) say(formatLevel(level, `${facts.pushes} pushes, ${NAMES[facts.moment]}, wins ${Math.round(facts.wins1 * 100)}% and ${Math.round(facts.wins2 * 100)}%`));
  }
  const svg = sheetOf(hills.map((hill) => hill.level), { captions: hills.map((hill) => caption(hill.level)) });
  const files = await writePicture(join(outputDir(options.out), name), svg);
  say(`  picture: ${files.at(-1)}`);
  return undefined;
}

/** The levels that exist, as the likeness rules see them. */
const existing = async () => check((await levels()).levels).flatMap((result) => result.seen ?? []);

const commands = {
  check: checked,
  show,
  draft: async () => {
    options.draft = true;
    for (const level of await chosen(numbers(rest[0]))) say(formatLevel(level));
  },
  find: async () => {
    const others = await existing();
    for (const id of numbers(rest[0])) await search({ id, ...asked() }, others, `find-${id}`);
  },
  around: async () => {
    const [file, ...only] = rest;
    if (!file) stop('give a file that exports DRAWINGS');
    const drawings = await listOf(file, ['DRAWINGS', 'LEVELS']);
    const others = await existing();
    const extra = asked();
    for (const [i, drawing] of drawings.entries()) {
      if (only.length && !only.map(Number).includes(drawing.id)) continue;
      const rows = drawing.rows?.every((/** @type {unknown} */ row) => typeof row === 'string' && row.length === drawing.rows[0].length);
      if (!Number.isInteger(drawing.id) || !rows) stop(`drawing ${i + 1} needs an id, and rows of one length`);
      (drawing.ideas ?? []).forEach(ideaNamed);
      const ask = { id: drawing.id, drawing, ...(drawing.moment ? { moment: drawing.moment } : {}), ...(drawing.just ? { just: true } : {}), ...extra };
      const fit = repaired(ask, rng(Number(options.seed)));
      if (fit?.opened.length) say(`level ${drawing.id}: too many ${fit.opened.join(', ')} to make a hill, so ${fit.opened.length} of them are left open`);
      await search(fit?.ask ?? ask, others, `around-${drawing.id}-${i + 1}`);
    }
  },
  compare: async () => {
    const results = options.drafts
      ? loadDrafts().map((draft) => analyse(fromDraft(draft), { search: true, tries: 1 }))
      : check((await levels()).levels);
    for (const words of compare(results, { all: options.all })) say(words);
  },
};

try {
  const run = commands[/** @type {keyof typeof commands} */ (command)];
  if (!run) stop(`no command "${command}": ${Object.keys(commands).join(', ')}`);
  await run();
} catch (error) {
  console.error(`LEVELS: ${/** @type {Error} */ (error).message}`);
  process.exitCode = 1;
}
